/* Cloudflare: liefert das Spiel aus (assets) und führt je Partie ein Durable Object als Spielraum */
import { DurableObject } from 'cloudflare:workers';
import { RoomLogic, MAX_BYTES, KEEP_DAYS } from './room.mjs';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // ohne I, O, 0 und 1
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => ALPHABET[b % ALPHABET.length]).join('');
const json = ({ status, body }) => Response.json(body, { status });

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.logic = new RoomLogic(ctx.storage);
  }

  /* Jede Nutzung verschiebt das Aufräumen */
  keep() { return this.ctx.storage.setAlarm(Date.now() + KEEP_DAYS * 86_400_000); }
  async alarm() { await this.ctx.storage.deleteAll(); }

  async create(data) {
    const r = await this.logic.create(data);
    if (r.status === 200) await this.keep();
    return r;
  }
  info() { return this.logic.info(); }
  async join(data) {
    const r = await this.logic.join(data);
    if (r.status === 200) {
      await this.keep();
      this.send({ t: 'room', room: await this.logic.view(await this.logic.room()) });
    }
    return r;
  }

  async remove(data) {
    const r = await this.logic.remove(data);
    if (r.status === 200) {
      await this.ctx.storage.deleteAlarm();
      for (const ws of this.ctx.getWebSockets()) try { ws.close(4004, 'gelöscht'); } catch { /* schon zu */ }
    }
    return r;
  }

  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);                    // mit Ruhezustand: kostet nichts, solange niemand zieht
    return new Response(null, { status: 101, webSocket: client });
  }

  send(msg, except) {
    const text = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except || !ws.deserializeAttachment()) continue;
      try { ws.send(text); } catch { /* schon zu */ }
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_BYTES) return ws.close(1009, 'zu groß');
    let msg;
    try { msg = JSON.parse(raw); } catch { return ws.close(1003, 'kein JSON'); }
    const me = ws.deserializeAttachment();
    if (!me) {                                           // zuerst sagt der Gast, wer er ist
      const seat = msg.t === 'hello' ? await this.logic.seatOf(msg.token) : -1;
      if (seat < 0) return ws.close(4001, 'unbekannter Platz');
      ws.serializeAttachment({ seat });
      await this.keep();
      ws.send(JSON.stringify(await this.logic.welcome(seat)));
      return this.sendWaits();
    }
    const out = await this.logic.message(me.seat, msg);
    if (out.reply) ws.send(JSON.stringify(out.reply));
    if (out.others) { this.send(out.others, ws); await this.keep(); }
    if (out.all) this.send(out.all);
    if (out.others || out.all) await this.sendWaits();
  }

  async sendWaits() { this.send({ t: 'wait', wait: await this.logic.waits() }); }

  /* War das die letzte offene Verbindung des Platzes, gilt er als weg */
  async drop(ws) {
    const seat = ws.deserializeAttachment()?.seat;
    if (seat === undefined || this.ctx.getWebSockets().some((o) => o !== ws && o.readyState === 1 && o.deserializeAttachment()?.seat === seat)) return;
    await this.logic.gone(seat);
    await this.sendWaits();
  }

  async webSocketClose(ws, code) {
    try { ws.close(code); } catch { /* schon zu */ }
    await this.drop(ws);
  }
  async webSocketError(ws) { await this.drop(ws); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/rooms(?:\/([A-Z2-9]{6})(\/join|\/ws|\/delete)?)?$/);
    if (!match) return url.pathname.startsWith('/api/') ? json({ status: 404, body: { error: 'unbekannt' } }) : env.ASSETS.fetch(request);
    const [, code, action] = match;
    const key = request.headers.get('CF-Connecting-IP') || 'lokal';
    const allowed = async (limiter) => (await limiter.limit({ key })).success;
    if (!await allowed(env.API_LIMIT) || (!code && request.method === 'POST' && !await allowed(env.CREATE_LIMIT)))
      return json({ status: 429, body: { error: 'Zu viele Anfragen. Bitte warte eine Minute.' } });
    const body = request.method === 'POST' ? await request.json().catch(() => null) : null;

    if (!code) {
      if (request.method !== 'POST') return new Response(null, { status: 405 });
      const fresh = newCode();
      const r = await env.ROOM.getByName(fresh).create(body);
      return json(r.status === 200 ? { status: 200, body: { code: fresh, ...r.body } } : r);
    }
    const room = env.ROOM.getByName(code);
    if (action === '/ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response(null, { status: 426 });
      /* nur das eigene Spiel darf sich verbinden */
      const origin = request.headers.get('Origin');
      if (origin && new URL(origin).host !== url.host) return new Response(null, { status: 403 });
      return room.fetch(request);
    }
    if (action === '/join') return request.method === 'POST' ? json(await room.join(body)) : new Response(null, { status: 405 });
    if (action === '/delete') return request.method === 'POST' ? json(await room.remove(body)) : new Response(null, { status: 405 });
    return json(await room.info());
  },
};
