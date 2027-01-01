/* Klickt sich durch die echte Oberfläche und sammelt Fehler. Nur zum Testen, wird nicht ausgeliefert (test/).
   Im Browser: eval(await (await fetch('test/uibot.js')).text()); uibot(60) */
window.E = window.E || [];
if (!window.uibotOn) {
  window.uibotOn = true;
  const slow = window.setTimeout; window.setTimeout = (f, ms, ...a) => slow(f, (ms || 0) / 8, ...a);   // Pausen kürzen
  addEventListener('error', (e) => E.push(`${e.message} ${e.filename}:${e.lineno}`));
  addEventListener('unhandledrejection', (e) => E.push('rej ' + (e.reason?.stack || e.reason)));
}
window.uibot = async function (seconds = 60) {
  const $ = (q) => [...document.querySelectorAll(q)].filter((b) => !b.disabled && b.offsetParent !== null);
  const any = (l) => l[Math.floor(Math.random() * l.length)], wait = (ms) => new Promise((r) => setTimeout(r, ms * 8));
  const dlg = document.querySelector('#dlg'), cv = document.querySelector('#board'), until = Date.now() + seconds * 1000;
  window.seen = window.seen || {};
  const note = (s) => { s = s.replace(/\d+/g, '#').slice(0, 60); seen[s] = (seen[s] || 0) + 1; };
  const bad = (root) => { const t = root.innerText; const m = t.match(/.{0,40}(undefined|NaN|\[object|null).{0,40}/); if (m && !E.includes('TEXT ' + m[0])) E.push('TEXT ' + m[0]); };
  let n = 0;
  while (Date.now() < until) {
    await wait(60);
    bad(document.body);
    if (/Partie beendet/.test(document.querySelector('#actions').innerText)) return { ende: dlg.innerText.slice(0, 1500), E };
    if (dlg.open) {
      const h = dlg.querySelector('h2')?.innerText || '';
      if (/Partie beendet|gewonnen|verloren|Sieg|Ende/i.test(h) && /Punkte/.test(dlg.innerText) && !/Regeln/.test(h) && /Revanche|Neue Partie|Nochmal|neue/i.test(dlg.innerText)) return 'ENDE ' + dlg.innerText.slice(0, 1500);
      const list = $('#dlg button:not(.x):not([data-x=save]):not([data-x=share]):not([data-x=copy])'), x = $('#dlg .x');
      const b = any(list) || x[0];
      if (!b) { dlg.dispatchEvent(new Event('cancel')); continue; }
      note('D ' + h + ' | ' + b.innerText.split('\n')[0]); b.click(); continue;
    }
    const fast = $('[data-fast]'); if (fast.length) fast[0].click();
    const go = $('#actions [data-go], #actions .card [data-plans]'); if (go.length) { go[0].click(); continue; }
    const acts = $('#actions [data-t], #actions [data-c], #actions [data-ride]'), end = $('#actions [data-end]'), pass = $('#actions [data-pass]');
    const r = Math.random(), tip = $('#pixel [data-tip]');
    if (tip.length && r < 0.12) { tip[0].click(); continue; }
    if (acts.length && r < 0.45) { const b = any(acts.filter((x) => x.dataset.t).length ? acts.filter((x) => x.dataset.t) : acts); note('A ' + b.innerText.split('\n')[0]); b.click(); await wait(150); continue; }
    if (r < 0.6) { const m = any($('#actions [data-m], #actions [data-tab], #actions [data-w]')); if (m) m.click(); }
    if (r < 0.93 && $('#actions [data-m="fly"]').length) {
      const c = cv.getBoundingClientRect();
      cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: c.left + c.width * (0.25 + Math.random() * 0.5), clientY: c.top + c.height * (0.15 + Math.random() * 0.6) }));
      continue;
    }
    if (++n % 3 === 0) { const b = end[0] || (acts.length ? null : pass[0]); if (b) { b.click(); await wait(100); } }
  }
  const s = JSON.parse(localStorage.getItem('aether.save') || 'null');
  return { runde: s?.G?.round, over: s?.G?.over, E };
};
