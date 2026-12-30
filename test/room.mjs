// Spielraum: Plätze, Nummern und Schreibrecht. Aufruf: node test/room.mjs
import assert from 'node:assert';
import { RoomLogic, AWAY_MS, IDLE_MS } from '../server/room.mjs';

const memory = () => {
  const m = new Map();
  return { get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); }, deleteAll: async () => m.clear() };
};
let count = 0;
let clock = 1_000_000;
const now = () => clock;
const room = new RoomLogic(memory(), () => 'token' + count++, now);
const pick = (hero) => ({ hero, look: 'f', picks: [], v: 1 });
const G = (round = 1) => ({ round, over: false });

assert.strictEqual((await room.info()).status, 404);
assert.strictEqual((await room.create(pick('niemand'))).status, 400);
assert.strictEqual((await room.create(pick('rox'))).body.seat, 0);
assert.strictEqual((await room.create(pick('rox'))).status, 409, 'Code nur einmal');
assert.strictEqual((await room.info()).body.started, false);
assert(!JSON.stringify((await room.info()).body).includes('token'), 'keine Schlüssel nach außen');

// Solange ein Platz frei ist, gibt es keinen Spielstand
assert.strictEqual((await room.message(0, { t: 'state', n: 1, G: G(), turn: [0] })).reply.t, 'stale');
assert.strictEqual((await room.join(pick('rox'))).status, 409, 'Champion vergeben');
assert.strictEqual((await room.join({ ...pick('gideon'), v: 2 })).status, 409, 'andere Spielversion');
assert.strictEqual((await room.join(pick('gideon'))).body.seat, 1);
assert.strictEqual((await room.join(pick('kaelen'))).status, 409, 'voll');
assert.strictEqual(await room.seatOf('token1'), 1);
assert.strictEqual(await room.seatOf('falsch'), -1);

// Den ersten Stand bestimmt, wer zuerst schreibt
assert.strictEqual((await room.message(1, { t: 'state', n: 1, G: G(), turn: [0] })).reply.t, 'ok');
assert.strictEqual((await room.message(0, { t: 'state', n: 1, G: G(), turn: [0] })).reply.t, 'stale');
// Schreiben darf nur, wer dran ist, und nur mit der nächsten Nummer
assert.strictEqual((await room.message(1, { t: 'state', n: 2, G: G(), turn: [1] })).reply.t, 'stale');
assert.strictEqual((await room.message(0, { t: 'state', n: 3, G: G(), turn: [1] })).reply.t, 'stale');
const sent = await room.message(0, { t: 'state', n: 2, G: G(2), turn: [1], actor: 1 });
assert.strictEqual(sent.others.turn[0], 1);
assert.strictEqual((await room.welcome(1)).n, 2);
assert.strictEqual((await room.info()).body.round, 2);

// Übergeben darf nur der Einlader, zurückholen nur der Platz selbst
assert.deepStrictEqual(await room.message(1, { t: 'ai', seat: 0, on: true }), {});
// Nr. 36: erst nach 5 Minuten ohne Zug oder 2 Minuten ohne Verbindung
const early = () => room.message(0, { t: 'ai', seat: 1, on: true });
assert.strictEqual((await room.waits())[1], IDLE_MS);
clock += IDLE_MS - 1;
assert.deepStrictEqual(await early(), {}, 'noch keine 5 Minuten');
await room.welcome(1);
assert.strictEqual((await room.waits())[1], IDLE_MS, 'Wiederverbinden setzt die Frist zurück');
await room.gone(1);
assert.strictEqual((await room.waits())[1], AWAY_MS);
clock += AWAY_MS - 1;
assert.deepStrictEqual(await early(), {}, 'noch keine 2 Minuten weg');
await room.welcome(1);
await room.gone(1);
clock += AWAY_MS;
assert.strictEqual((await room.waits())[1], 0);
assert.strictEqual((await room.waits())[0], undefined, 'nur für die, auf die gewartet wird');
const taken = await room.message(0, { t: 'ai', seat: 1, on: true });
assert.strictEqual(taken.all.room.seats[1].kind, 'ai');
assert.deepStrictEqual(taken.all.turn, [0], 'war der Übergebene dran, schreibt der Einlader weiter');
const back = await room.message(1, { t: 'ai', seat: 1, on: false });
assert.strictEqual(back.all.room.seats[1].kind, 'human');
assert.deepStrictEqual(back.all.turn, [1], 'zurück am Platz darf er auch wieder schreiben');

// Freien Platz mit der KI füllen
const solo = new RoomLogic(memory(), () => 'x');
await solo.create(pick('brida'));
assert.deepStrictEqual(await solo.message(0, { t: 'ai', seat: 1, on: true, ...pick('brida') }), {}, 'kein Champion doppelt');
const filled = await solo.message(0, { t: 'ai', seat: 1, on: true, ...pick('rox') });
assert(filled.all.room.started);
assert.strictEqual((await solo.join(pick('kaelen'))).status, 409);
assert.deepStrictEqual(await solo.message(0, { t: 'ai', seat: 1, on: false }), {}, 'von Anfang an KI bleibt KI');

// Zu dritt: erst mit dem letzten Platz geht es los, die KI kann jeden freien Platz füllen
const trio = new RoomLogic(memory(), () => 'trio' + count++, now);
assert.strictEqual((await trio.create({ ...pick('rox'), size: 3 })).body.size, 3);
assert.strictEqual((await trio.join(pick('gideon'))).body.started, false);
assert.strictEqual((await trio.message(0, { t: 'state', n: 1, G: G(), turn: [0] })).reply.t, 'stale', 'ein Platz ist noch frei');
assert.deepStrictEqual(await trio.message(1, { t: 'ai', seat: 2, on: true, ...pick('kaelen') }), {}, 'nur der Einlader');
assert.deepStrictEqual(await trio.message(0, { t: 'ai', seat: 2, on: true, ...pick('gideon') }), {}, 'kein Champion doppelt');
assert.strictEqual((await trio.message(0, { t: 'ai', seat: 2, on: true, ...pick('kaelen') })).all.room.started, true);
assert.strictEqual((await trio.join(pick('brida'))).status, 409, 'voll');
assert.strictEqual((await trio.message(1, { t: 'state', n: 1, G: G(), turn: [0, 1, 2], actor: 2 })).others.turn.length, 2, 'die KI schreibt nicht selbst');
assert.strictEqual((await trio.message(0, { t: 'state', n: 2, G: G(), turn: [1], actor: 1 })).reply.t, 'ok', 'KI-Züge darf jeder Mensch schicken');
assert.deepStrictEqual(await trio.message(0, { t: 'ai', seat: 1, on: true }), {}, 'sofort geht es nicht');
clock += IDLE_MS;
assert.deepStrictEqual((await trio.message(0, { t: 'ai', seat: 1, on: true })).all.turn, [0]);
assert.strictEqual((await new RoomLogic(memory()).create({ ...pick('rox'), size: 9 })).body.size, 2, 'nur 2 oder 3 Plätze');

// Löschen darf nur der Einlader, danach ist alles weg
const gone = new RoomLogic(memory(), () => 'weg' + count++);
const hostToken = (await gone.create({ ...pick('rox'), size: 3 })).body.token, guestToken = (await gone.join(pick('gideon'))).body.token;
await gone.message(0, { t: 'ai', seat: 2, on: true, ...pick('kaelen') });
await gone.message(0, { t: 'state', n: 1, G: G(), turn: [0] });
assert.strictEqual(await gone.seatOf(undefined), -1, 'ohne Schlüssel kein Platz, auch nicht der der KI');
for (const data of [{ token: guestToken }, { token: 'falsch' }, {}, null]) assert.strictEqual((await gone.remove(data)).status, 403);
assert.strictEqual((await gone.info()).body.n, 1, 'noch da');
assert.strictEqual((await gone.remove({ token: hostToken })).status, 200);
assert.strictEqual((await gone.info()).status, 404);
assert.strictEqual((await gone.state()).G, null);
assert.deepStrictEqual(await gone.message(1, { t: 'state', n: 2, G: G(), turn: [0] }), {}, 'niemand belebt ihn wieder');
assert.strictEqual((await gone.remove({ token: hostToken })).status, 200, 'zweimal schadet nicht');

console.log('Spielraum ok');
