/* Verbindung zum Spielraum: Räume anlegen und beitreten, dann ein WebSocket, der sich selbst wieder verbindet */
(function (root) {
  'use strict';
  /* Je Spielerzahl; bei jeder Regeländerung erhöhen: alte Geräte bleiben draußen, laufende Einladungen zum Duell gelten weiter */
  const RULES = { 2: 20, 3: 21 };

  async function call(path, body) {
    let res, data;
    try {
      res = await fetch('/api/rooms' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, v: RULES[body.size] }) } : undefined);
      data = await res.json();
    } catch { throw new Error('Der Spielraum ist nicht erreichbar.'); }
    if (!res.ok) throw new Error(data.error || 'Der Spielraum ist nicht erreichbar.');
    return data;
  }

  const create = (pick, size) => call('', { ...pick, size });
  const info = (code) => call('/' + code);
  const join = (code, pick, size) => call(`/${code}/join`, { ...pick, size });

  const remove = (code, token) => call(`/${code}/delete`, { token });

  /* onMessage bekommt alles vom Raum, onStatus meldet 'online', 'offline', 'denied' oder 'deleted' */
  function connect(code, token, onMessage, onStatus) {
    let ws = null, closed = false, wait = 500, ready = false, timer = null;
    const open = () => {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${code}/ws`);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', token }));
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.t === 'welcome') { ready = true; wait = 500; onStatus('online'); }
        onMessage(msg);
      };
      ws.onclose = (e) => {
        ready = false;
        if (closed) return;
        if (e.code === 4001) return onStatus('denied');
        if (e.code === 4004) return onStatus('deleted');
        onStatus('offline');
        timer = setTimeout(open, wait);
        wait = Math.min(wait * 2, 15000);
      };
    };
    open();
    return {
      ready: () => ready,
      send: (msg) => { if (ready) ws.send(JSON.stringify(msg)); return ready; },
      close: () => { closed = true; clearTimeout(timer); ws.close(); },
    };
  }

  root.AetherNet = { RULES, create, info, join, remove, connect };
})(window);
