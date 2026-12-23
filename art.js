/* Gezeichnetes für die Dialoge: Porträts der Stadtleute und ein Bild je Ereignis */
(function (root) {
  'use strict';

  /* Porträts: gleicher Aufbau wie die Anführer in card.js; ring = Rahmenfarbe */
  const beard = (c) => `<path d="M27 43c2 18 9 24 13 24s12-6 13-24c-6 5-9 2-13 2s-7 3-13-2z" fill="${c}"/>`;
  const specs = '<g fill="#bfe8ff44" stroke="#e9b95b" stroke-width="1.8"><circle cx="33" cy="37" r="6"/><circle cx="47" cy="37" r="6"/><path d="M39 37h2"/></g>';
  const FOLK = {
    turm: { ring: '#8fb4ff', skin: '#e3b592', coat: '#4b3f7a', back: '<circle cx="40" cy="16" r="9" fill="#8d8798"/>',
      front: `<path d="M24 36c0-13 7-18 16-18s16 5 16 18c-5-8-9-10-16-10s-11 2-16 10z" fill="#8d8798"/>${specs}` },
    denkmal: { ring: '#d8c9a0', skin: '#d6a585', coat: '#5a5248', back: '',
      front: `${beard('#e8e4da')}<path d="M22 31c2-6 5-9 8-10-3 4-3 8-4 12zM58 31c-2-6-5-9-8-10 3 4 3 8 4 12z" fill="#e8e4da"/><path d="M29 32l8 1M43 33l8-1" stroke="#e8e4da" stroke-width="2.5"/>` },
    taverne: { ring: '#ffb46b', skin: '#e6a67f', coat: '#8c4b2c', back: '<circle cx="40" cy="30" r="22" fill="#b4552f"/>',
      front: '<path d="M22 31c2-20 34-20 36 0-10-7-26-7-36 0z" fill="#efe6d2"/><circle cx="30" cy="44" r="3" fill="#e0705f88"/><circle cx="50" cy="44" r="3" fill="#e0705f88"/>' },
    handel: { ring: '#e9b95b', skin: '#c99571', coat: '#6a2f6e', back: '',
      front: '<path d="M22 28c4-16 32-16 36 0z" fill="#2f6a5a"/><path d="M19 28h42" stroke="#e9b95b" stroke-width="3"/><path d="M30 45q5-3 10 1q5-4 10-1q-4 6-10 2q-6 4-10-2z" fill="#3a2a1c"/>' },
    rat: { ring: '#b9b2e0', skin: '#efc6a6', coat: '#2f3350', back: '',
      front: `<path d="M25 33c-1-11 6-16 15-16s17 5 15 17c-8-1-13-6-15-10-3 5-8 8-15 9z" fill="#5c3b22"/>${specs}<path d="M55 30l15-22c2 8-3 17-12 24z" fill="#efe6d2"/>` },
    viertel: { ring: '#7fe08a', skin: '#b97f5c', coat: '#4f7a3a', back: '<path d="M22 34c-6 14-3 26 4 30l6-8zM58 34c6 14 3 26-4 30l-6-8z" fill="#2a1c14"/>',
      front: '<path d="M24 34c0-12 7-17 16-17s16 5 16 17c-7-6-12-7-16-7s-9 1-16 7z" fill="#2a1c14"/><path d="M40 17c0-9 6-11 11-10-1 7-5 10-11 10z" fill="#7fe08a"/>' },
    kai: { ring: '#7ff3ff', skin: '#e8b08a', coat: '#3d6a80', back: '',
      front: '<path d="M22 30c0-18 34-18 36-2l10 3c-12 4-20-4-46-1z" fill="#a8262a"/><path d="M24 31l5 9 3-8z" fill="#c9862f"/><g fill="#b9764f"><circle cx="31" cy="43" r="1"/><circle cx="35" cy="44" r="1"/><circle cx="46" cy="44" r="1"/><circle cx="50" cy="43" r="1"/></g>' },
  };

  /* Ereignisbilder, 240×110, Reihenfolge wie A.EVENTS */
  const isle = '<path d="M20 84h200l-30 16-40 8H86l-42-10z" fill="#4a352a"/><path d="M20 84c40-10 160-10 200 0-40 8-160 8-200 0z" fill="#5c9a58"/>';
  const rock = (c) => `<path d="M30 92l40-50 30 18 26-34 44 40 40 26z" fill="${c}"/>`;
  const gems = (list) => list.map(([x, y, h]) => `<path d="M${x} ${y}l9-${h}l9 ${h}l-9 8z" fill="#6ff0ff" stroke="#d8ffff"/>`).join('');
  const SCENES = [
    `${isle}<path d="M52 84c10-30 2-52-14-66M190 84c-8-34 6-48 18-62" stroke="#6b4a32" stroke-width="7" fill="none"/><rect x="92" y="54" width="58" height="34" rx="4" fill="#8a5a36"/><path d="M92 66h58M106 54v34M136 54v34" stroke="#b7863f" stroke-width="4"/><circle cx="121" cy="68" r="6" fill="#ffd98a"/><path d="M156 46l10-8M160 58h13M150 38l4-12" stroke="#ffd98a" stroke-width="2.5"/>`,
    `${isle}<g fill="#c77dff"><path d="M60 62a26 18 0 0 1 52 0z"/><path d="M128 72a20 14 0 0 1 40 0z"/></g><path d="M82 62h9v24h-9zM144 72h8v14h-8z" fill="#efe6d2"/><g fill="#7ff3ff" font-size="20"><text x="118" y="38">♪</text><text x="160" y="50">♫</text><text x="46" y="36">♫</text></g>`,
    `${rock('#4b4668')}<path d="M118 34l-12 24 14 4-16 30" stroke="#4fc3ff" stroke-width="7" fill="none"/><path d="M118 34l-12 24 14 4-16 30" stroke="#e8fbff" stroke-width="2" fill="none"/><path d="M60 40l14 8M70 24l10 12M176 36l-14 10" stroke="#c9c6d4" stroke-width="3"/>`,
    `${isle}<path d="M120 86c-4-18 6-24 0-36" stroke="#3f7a3a" stroke-width="9" fill="none"/><path d="M120 54C80 52 74 22 92 10c2 18 14 20 28 20s26-2 28-20c18 12 12 42-28 44z" fill="#d8456b"/><path d="M96 27l7 11 7-9 10 12 10-12 7 9 7-11" stroke="#fff" stroke-width="3" fill="none"/><path d="M178 8v34h16" stroke="#b59a6c" stroke-width="4" fill="none"/>`,
    `${rock('#3f3a55')}<g transform="rotate(160 130 52)"><path d="M82 44h96l-14 26H100z" fill="#8a5a36"/><path d="M130 44V6M112 44V18" stroke="#5d3a22" stroke-width="5"/><path d="M132 8l30 16-30 10z" fill="#d8cfb8"/></g>`,
    `<path d="M96 108V46l14 10 8-26 14 20 12-8v66z" fill="#6c6488"/><path d="M110 66h10v14h-10zM128 84h10v14h-10z" fill="#ffd98a"/><g fill="#efe6d2" stroke="#8d7fd0"><path d="M42 34q12-8 24 0q-12-4-24 0z"/><path d="M168 22q14-9 28 0q-14-4-28 0z"/><path d="M180 70q11-7 22 0q-11-3-22 0z"/><path d="M50 76q9-6 18 0q-9-3-18 0z"/></g>`,
    `${isle}<path d="M70 86l26-34 26 34z" fill="#d8cfb8"/><path d="M96 66l-7 20h14z" fill="#3a2a1c"/><path d="M150 86l12-10 12 10z" fill="#ff9f43"/><g fill="#cfc8d8" opacity=".75"><circle cx="164" cy="60" r="7"/><circle cx="174" cy="44" r="10"/><circle cx="160" cy="24" r="14"/></g>`,
    `${isle}${gems([[76, 80, 30], [104, 82, 46], [132, 80, 34]])}<g fill="#2a1c3a"><path d="M120 22c-20-18-44-14-58 0 20-4 34 2 48 10-14 0-28 6-34 14 18-8 34-8 44-6 10-2 26-2 44 6-6-8-20-14-34-14 14-8 28-14 48-10-14-14-38-18-58 0z"/></g><circle cx="115" cy="24" r="2" fill="#ff6b5e"/><circle cx="125" cy="24" r="2" fill="#ff6b5e"/>`,
    `${isle}<g fill="#a8773c" stroke="#e9b95b" stroke-width="2"><rect x="96" y="44" width="48" height="40" rx="8"/><rect x="102" y="16" width="36" height="28" rx="10"/><path d="M96 52l-20 30M144 52l20 30" stroke-width="7" fill="none"/></g><circle cx="112" cy="30" r="4" fill="#7ff3ff"/><circle cx="128" cy="30" r="4" fill="#7ff3ff"/><circle cx="120" cy="64" r="9" fill="#4fe3d0"/>`,
    `${isle}<path d="M62 86V52M120 86V44M178 86V54" stroke="#6b4a32" stroke-width="7"/><g fill="#3f8a4a"><circle cx="62" cy="44" r="23"/><circle cx="120" cy="34" r="28"/><circle cx="178" cy="46" r="22"/></g><g fill="#ffb347"><circle cx="52" cy="40" r="5"/><circle cx="72" cy="50" r="5"/><circle cx="108" cy="32" r="5"/><circle cx="132" cy="26" r="5"/><circle cx="124" cy="48" r="5"/><circle cx="170" cy="40" r="5"/><circle cx="188" cy="52" r="5"/></g>`,
  ];
  /* Fällt ein neues Ereignis ohne Bild an, nimmt es das letzte */
  const scene = (i) => `<svg class="scene" viewBox="0 0 240 110" aria-hidden="true">${SCENES[i] || SCENES[SCENES.length - 1]}</svg>`;

  /* Würfel mit Augen 1–6 */
  const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const die = (n) => `<svg class="die" viewBox="0 0 60 60" role="img" aria-label="Würfel ${n}"><rect x="3" y="3" width="54" height="54" rx="12" fill="#efe6d2" stroke="#e9b95b" stroke-width="3"/>${PIPS[n - 1].map((p) => `<circle cx="${15 + (p % 3) * 15}" cy="${15 + Math.floor(p / 3) * 15}" r="5" fill="#3a2a1c"/>`).join('')}</svg>`;

  root.AetherArt = { FOLK, scene, die };
})(window);
