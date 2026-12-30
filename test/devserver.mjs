// Ersatz für Cloudflare beim Ausprobieren ohne Installation: Dateien, /api/rooms und WebSocket, Räume nur im Speicher.
// Aufruf: node test/devserver.mjs [Port]   (nicht für den Betrieb: keine Begrenzungen, nur dieser Rechner)
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { RoomLogic } from '../server/room.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
const rooms = new Map();                                 // code -> { logic, sockets }

function makeRoom() {
  const m = new Map();
  const logic = new RoomLogic({ get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, deleteAll: async () => m.clear() });
  return { logic, sockets: new Set() };
}
const broadcast = (room, msg, except) => { for (const s of room.sockets) if (s !== except) s.send(msg); };

const sendWaits = async (room) => broadcast(room, { t: 'wait', wait: await room.logic.waits() });

const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const reply = ({ status, body }) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  const api = path.match(/^\/api\/rooms(?:\/([A-Z2-9]{6})(\/join|\/delete)?)?$/);
  if (api) {
    let text = '';
    for await (const chunk of req) text += chunk;
    const body = text ? JSON.parse(text) : null;
    const [, code, action] = api;
    if (!code) {
      const fresh = [...randomBytes(6)].map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
      const room = makeRoom(), r = await room.logic.create(body);
      if (r.status === 200) rooms.set(fresh, room);
      return reply(r.status === 200 ? { status: 200, body: { code: fresh, ...r.body } } : r);
    }
    const room = rooms.get(code);
    if (!room) return reply({ status: 404, body: { error: 'Diesen Raum gibt es nicht (mehr).' } });
    if (!action) return reply(await room.logic.info());
    if (action === '/delete') {
      const r = await room.logic.remove(body);
      if (r.status === 200) { rooms.delete(code); for (const s of room.sockets) s.close(4004); }
      return reply(r);
    }
    const r = await room.logic.join(body);
    if (r.status === 200) broadcast(room, { t: 'room', room: room.logic.view(await room.logic.room()) });
    return reply(r);
  }
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (!/^(fonts\/)?[\w.-]+\.(html|js|css|woff2)$/.test(file)) { res.writeHead(404); return res.end(); }
  try {
    const data = await readFile(join(ROOT, file));
    res.writeHead(200, { 'Content-Type': `${TYPES[file.split('.').pop()]}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});

/* WebSocket in klein: Textnachrichten in einem Stück, wie der Browser sie hier schickt */
function frame(opcode, payload) {
  const n = payload.length;
  const head = n < 126 ? Buffer.from([0x80 | opcode, n]) : n < 65536 ? Buffer.alloc(4) : Buffer.alloc(10);
  if (n >= 126) { head[0] = 0x80 | opcode; head[1] = n < 65536 ? 126 : 127; if (n < 65536) head.writeUInt16BE(n, 2); else head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, payload]);
}
server.on('upgrade', (req, socket) => {
  const match = req.url.match(/^\/api\/rooms\/([A-Z2-9]{6})\/ws$/);
  if (!match) return socket.destroy();
  const room = rooms.get(match[1]) || makeRoom();         // wie bei Cloudflare: unbekannter Raum, unbekannter Platz
  const accept = createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  let buffer = Buffer.alloc(0), seat = null, queue = Promise.resolve();
  const client = { send: (msg) => socket.write(frame(1, Buffer.from(JSON.stringify(msg)))), close: (code) => socket.end(frame(8, Buffer.from([code >> 8, code & 255]))) };
  const receive = async (msg) => {
    if (seat === null) {
      const at = await room.logic.seatOf(msg.token);
      if (at < 0) return client.close(4001);
      seat = client.seat = at; room.sockets.add(client);
      client.send(await room.logic.welcome(seat));
      return sendWaits(room);
    }
    const out = await room.logic.message(seat, msg);
    if (out.reply) client.send(out.reply);
    if (out.others) broadcast(room, out.others, client);
    if (out.all) broadcast(room, out.all);
    if (out.others || out.all) await sendWaits(room);
  };
  socket.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    for (;;) {
      if (buffer.length < 2) return;
      let n = buffer[1] & 127, at = 2;
      if (n === 126) { if (buffer.length < 4) return; n = buffer.readUInt16BE(2); at = 4; }
      else if (n === 127) { if (buffer.length < 10) return; n = Number(buffer.readBigUInt64BE(2)); at = 10; }
      if (buffer.length < at + 4 + n) return;
      const opcode = buffer[0] & 15, mask = buffer.subarray(at, at + 4);
      const data = Buffer.from(buffer.subarray(at + 4, at + 4 + n)).map((b, i) => b ^ mask[i % 4]);
      buffer = buffer.subarray(at + 4 + n);
      if (opcode === 8) return socket.end(frame(8, data));
      if (opcode === 1) queue = queue.then(() => receive(JSON.parse(data.toString()))).catch((e) => console.error(e));
    }
  });
  const drop = () => {
    if (!room.sockets.delete(client) || [...room.sockets].some((s) => s.seat === seat)) return;
    queue = queue.then(async () => { await room.logic.gone(seat); await sendWaits(room); }).catch((e) => console.error(e));
  };
  socket.on('close', drop);
  socket.on('error', drop);
});

const port = +process.argv[2] || 8766;
server.listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
