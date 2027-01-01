/* Der Spielraum kennt die Regeln nicht: Er vergibt Plätze, verwahrt den neuesten Stand mit fortlaufender
   Nummer und verteilt ihn. Wer als Nächstes schreiben darf, sagt der Schreibende mit (turn).
   Ohne Cloudflare-Bezug, damit auch test/devserver.mjs und test/room.mjs ihn benutzen. */

export const HEROES = ['kaelen', 'gideon', 'rox', 'brida'];
const LOOKS = ['f', 'm'];
export const MAX_BYTES = 300_000;                       // gemessen: ein Stand samt Verlauf bleibt unter 60.000
export const KEEP_DAYS = 60;                            // so lange bleibt ein verlassener Raum bestehen

/* Nr. 36: so lange muss jemand weg bzw. untätig sein, bevor der Einlader an die KI übergeben darf */
export const AWAY_MS = 2 * 60_000;
export const IDLE_MS = 5 * 60_000;

const fail = (status, error) => ({ status, body: { error } });

function seatFrom(data) {
  if (!HEROES.includes(data?.hero) || !LOOKS.includes(data?.look)) return null;
  const picks = Array.isArray(data.picks) ? data.picks.filter((p) => typeof p === 'string' && /^[a-z]{1,12}$/.test(p)).slice(0, 1) : [];   // Blaupause, mit der Brida beginnt
  return { hero: data.hero, look: data.look, picks };
}

export class RoomLogic {
  /* store: { get(key), put(key, value), deleteAll() } wie ctx.storage */
  constructor(store, token = () => crypto.randomUUID(), now = () => Date.now()) {
    this.store = store;
    this.token = token;
    this.now = now;
  }

  async room() { return (await this.store.get('room')) || null; }
  async state() { return (await this.store.get('state')) || { n: 0, G: null, turn: [] }; }

  /* Was alle sehen dürfen: keine Platzschlüssel */
  view(room) {
    return { started: room.seats.every(Boolean), v: room.v, size: room.seats.length,
      seats: room.seats.map((s) => s && { hero: s.hero, look: s.look, picks: s.picks, kind: s.kind, host: !!s.host }) };
  }

  async create(data) {
    if (await this.room()) return fail(409, 'belegt');
    const seat = seatFrom(data);
    if (!seat || !Number.isInteger(data.v)) return fail(400, 'ungültig');
    const token = this.token();
    const size = data.size === 3 ? 3 : 2;
    const room = { v: data.v, seats: [{ ...seat, kind: 'human', host: true, token }, ...Array(size - 1).fill(null)] };
    await this.store.put('room', room);
    return { status: 200, body: { seat: 0, token, ...this.view(room) } };
  }

  async info() {
    const room = await this.room();
    if (!room) return fail(404, 'Diesen Raum gibt es nicht (mehr).');
    const { n, turn, round, over } = await this.state();
    return { status: 200, body: { ...this.view(room), n, turn, round, over } };
  }

  /* Ein Mensch nimmt einen freien Platz */
  async join(data) {
    const room = await this.room();
    if (!room) return fail(404, 'Diesen Raum gibt es nicht (mehr).');
    if (data?.v !== room.v) return fail(409, 'Andere Spielversion. Bitte die Seite neu laden.');
    const at = room.seats.indexOf(null);
    if (at < 0) return fail(409, 'Alle Plätze sind schon besetzt.');
    const seat = seatFrom(data);
    if (!seat) return fail(400, 'ungültig');
    if (room.seats.some((s) => s?.hero === seat.hero)) return fail(409, 'Dieser Champion ist schon vergeben.');
    const token = this.token();
    room.seats[at] = { ...seat, kind: 'human', token };
    await this.store.put('room', room);
    return { status: 200, body: { seat: at, token, ...this.view(room) } };
  }

  async seatOf(token) {
    const room = await this.room();
    return room && token ? room.seats.findIndex((s) => s && s.token === token) : -1;   // KI-Plätze haben keinen Schlüssel
  }

  /* Den Raum endgültig löschen: nur der Einlader. Ist er schon weg, ist das auch recht. */
  async remove(data) {
    const room = await this.room();
    if (!room) return { status: 200, body: {} };
    if (!room.seats[await this.seatOf(data?.token)]?.host) return fail(403, 'Löschen kann nur, wer eingeladen hat.');
    await this.store.deleteAll();
    return { status: 200, body: {} };
  }

  /* Wer seit wann weg (away) oder wieder da (back) ist */
  async seen() { return (await this.store.get('seen')) || { away: {}, back: {} }; }
  async here(seat) {
    const seen = await this.seen();
    delete seen.away[seat];
    seen.back[seat] = this.now();
    await this.store.put('seen', seen);
  }
  /* Die letzte Verbindung eines Platzes ist zu */
  async gone(seat) {
    if (!await this.room()) return;                     // gelöschte Räume nicht wiederbeleben
    const seen = await this.seen();
    seen.away[seat] = this.now();
    await this.store.put('seen', seen);
  }

  /* Je Mensch, auf den gewartet wird: Millisekunden, bis die KI ihn ablösen darf.
     Als Dauer statt Uhrzeit, damit falsch gehende Geräteuhren nicht stören */
  async waits() {
    const room = await this.room(), cur = await this.state(), seen = await this.seen(), now = this.now(), out = {};
    for (const i of room && cur.n ? cur.turn : []) {
      if (room.seats[i]?.kind !== 'human') continue;
      const idle = Math.max(cur.at || 0, seen.back[i] || 0) + IDLE_MS;
      const away = seen.away[i] === undefined ? Infinity : seen.away[i] + AWAY_MS;
      out[i] = Math.max(0, Math.min(idle, away) - now);
    }
    return out;
  }

  /* Erste Nachricht nach dem Verbinden */
  async welcome(seat) {
    await this.here(seat);
    return { t: 'welcome', seat, room: this.view(await this.room()), ...(await this.state()) };
  }

  /* Nachricht eines Platzes: { reply } geht zurück, { others } an alle anderen, { all } an alle */
  async message(seat, msg) {
    const room = await this.room();
    if (!room?.seats[seat]) return {};
    const cur = await this.state();

    if (msg.t === 'state') {
      const stale = { reply: { t: 'stale', ...cur } };
      if (!room.seats.every(Boolean) || msg.n !== cur.n + 1) return stale;
      if (cur.n > 0 && !cur.turn.includes(seat)) return stale;
      if (!msg.G || typeof msg.G !== 'object' || !Array.isArray(msg.turn)) return {};
      const turn = msg.turn.filter((i) => Number.isInteger(i) && room.seats[i]?.kind === 'human');
      const actor = room.seats[msg.actor] ? msg.actor : null;   // wessen Entscheidung ansteht
      const next = { n: msg.n, G: msg.G, turn, actor, round: msg.G.round, over: !!msg.G.over, at: this.now() };
      await this.store.put('state', next);
      return { reply: { t: 'ok', n: next.n }, others: { t: 'state', from: seat, ...next } };
    }

    if (msg.t === 'ai') {
      const target = room.seats[msg.seat];
      if (!target) {                                    // freien Platz mit der KI füllen: nur der Einlader
        if (!room.seats[seat].host || room.seats[msg.seat] !== null || !msg.on) return {};
        const pick = seatFrom(msg);
        if (!pick || room.seats.some((s) => s?.hero === pick.hero)) return {};
        room.seats[msg.seat] = { ...pick, kind: 'ai' };
      } else {                                          // einen Platz übergeben (Einlader) oder zurückholen (selbst)
        if (!target.token) return {};                   // von Anfang an KI: bleibt KI
        if (msg.on ? !room.seats[seat].host || msg.seat === seat : msg.seat !== seat) return {};
        if (msg.on && cur.n && (await this.waits())[msg.seat] !== 0) return {};   // Nr. 36: noch zu früh oder gar nicht dran
        if (!msg.on) await this.here(seat);
        target.kind = msg.on ? 'ai' : 'human';
      }
      await this.store.put('room', room);
      /* Das Schreibrecht neu vergeben: an den, um dessen Entscheidung es geht, ist das die KI, an jeden Menschen */
      const humans = room.seats.flatMap((s, i) => (s?.kind === 'human' ? [i] : []));
      if (cur.n) {
        cur.turn = humans.includes(cur.actor) ? [cur.actor] : humans;
        await this.store.put('state', cur);
      }
      return { all: { t: 'room', room: this.view(room), turn: cur.turn } };
    }
    return {};
  }
}
