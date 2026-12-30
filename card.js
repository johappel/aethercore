/* Charakterkarte: kleine Karte in der Seitenleiste und große Ansicht mit allen Plätzen.
   Jeder Platz sagt, was er ist und wie man ihn füllt. */
(function (root) {
  'use strict';
  const A = root.Aether;

  /* Champions: harte Gesichter aus einer kaputten Zeit, mit Narben, Implantaten und Neonlicht.
     Gezeichnet wird: Hinterkopf, Mantel, Hals, Gesicht mit Schlagschatten, dann alles Eigene. */
  const JAW = { m: 'M24 22Q40 12 56 22L57 42L50 55L43 59H37L30 55L23 42Z', f: 'M25 23Q40 13 55 23L55 41L47 53L40 57L33 53L25 41Z',
    kid: 'M25 26Q40 14 55 26L54 42Q50 55 40 56Q30 55 26 42Z' };
  const eye = (x) => `<path d="M${x - 5} 36l5-2 5 2-5 2.6z" fill="#efe6d2"/><circle cx="${x}" cy="36.2" r="1.8" fill="#161019"/>`;
  const cyber = (x, c) => `<circle cx="${x}" cy="36" r="5.6" fill="#14101c" stroke="#9a94a8" stroke-width="1.6"/><circle cx="${x}" cy="36" r="2.4" fill="${c}"/><circle cx="${x}" cy="36" r="4" fill="none" stroke="${c}" opacity=".5"/>`;
  const brows = (c, w) => `<path d="M25 30l12 2.6M55 30l-12 2.6" stroke="${c}" stroke-width="${w}"/>`;
  const nose = '<path d="M40 36l-2.6 10 4.6 1" stroke="#00000055" stroke-width="1.5" fill="none"/>';
  const mouth = (c) => `<path d="M34 51.5l4-1.2h6l3 1.6" stroke="${c}" stroke-width="2" fill="none"/>`;
  const stubble = '<path d="M25 43l5 12 7 4h6l7-4 5-12-7 5-8-1-8 1z" fill="#1d1620" opacity=".3"/>';

  const HERO = {
    'kaelen-f': { skin: '#c99274', coat: '#1f4a3c', neon: '#5fffc0', jaw: 'f',
      back: '<path d="M54 20c16 6 12 26 22 38-12-2-18-10-20-20z" fill="#8c2f24"/>',
      face: eye(32) + cyber(48, '#5fffc0') + brows('#3c120e', 2.4) + nose + mouth('#6d2a2c')
        + '<path d="M23 34C20 14 34 9 46 11c9 2 14 9 12 22l-5-12c-9 3-17 2-22-3l-4 8z" fill="#b23a2a"/><path d="M29 14l-4 14M36 12l-3 9" stroke="#e06a3c" stroke-width="1.6"/>'
        + '<path d="M27 41l8 9" stroke="#f0c4b4" stroke-width="1.4"/><path d="M55 36l3 1v9l-6 4" stroke="#5fffc0" stroke-width="1.2" fill="none"/>' },
    'kaelen-m': { skin: '#c08a68', coat: '#1f4a3c', neon: '#5fffc0', jaw: 'm', back: '',
      face: stubble + eye(32) + cyber(48, '#5fffc0') + brows('#3c120e', 3.2) + nose + mouth('#5a2a24')
        + '<path d="M23 27c1-7 5-10 9-11l-2 9zM57 27c-1-7-5-10-9-11l2 9z" fill="#5a2418" opacity=".6"/><path d="M33 22L31 6l6 8 2-11 5 10 7-6-4 15c-5-3-10-2-14 0z" fill="#b23a2a"/>'
        + '<path d="M28 24l6 16" stroke="#f0c4b4" stroke-width="1.4"/><path d="M55 36l3 1v9l-7 6" stroke="#5fffc0" stroke-width="1.2" fill="none"/>' },
    'gideon-m': { skin: '#b88a70', coat: '#5c1d25', neon: '#ff5a4a', jaw: 'm', back: '',
      face: cyber(32, '#ff5a4a') + eye(48) + brows('#d9d6e4', 3.4) + nose + mouth('#4a2420')
        + '<path d="M23 30c-1-13 7-18 17-18s18 5 17 18l-4-9c-8-3-18-3-26 0z" fill="#a9a6b8"/>'
        + '<path d="M26 45l8 3 6-2 6 2 8-3-4 12-6 6h-8l-6-6z" fill="#cfccdc"/><path d="M33 52h14" stroke="#6a667a" stroke-width="1.8"/>'
        + '<path d="M51 26l-3 8M50 39l-2 7" stroke="#8a3a34" stroke-width="1.8"/><path d="M23 33h4v12l-3-2z" fill="#6d6a7c"/>' },
    'gideon-f': { skin: '#8a5f4a', coat: '#5c1d25', neon: '#ff5a4a', jaw: 'f',
      back: '<path d="M22 30c-8 10-6 24-2 30l8-6zM58 30c8 10 6 24 2 30l-8-6z" fill="#a9a6b8"/>',
      face: cyber(32, '#ff5a4a') + eye(48) + brows('#2a1c1c', 2.4) + nose + mouth('#4a1c24')
        + '<path d="M24 32c-3-15 6-21 16-21s19 6 16 21c-3-9-8-12-16-12s-13 3-16 12z" fill="#cfccdc"/><path d="M29 17c7-4 15-4 22 0M32 13c5-2 11-2 16 0" stroke="#8a869c" fill="none"/>'
        + '<path d="M51 27l-3 7M50 39l-4 9" stroke="#d9a090" stroke-width="1.6"/><path d="M23 38l5 1v10l-3-3z" fill="#6d6a7c"/><circle cx="25.5" cy="42" r="1.3" fill="#ff5a4a"/>' },
    'rox-m': { skin: '#a8765a', coat: '#1d3a5e', neon: '#5ab4ff', jaw: 'm', back: '',
      face: stubble + brows('#1a1230', 3) + nose
        + '<path d="M22 31h36v10l-7 1-5-3h-12l-5 3-7-1z" fill="#14101c" stroke="#8a86a0" stroke-width="1.4"/><path d="M26 36h10M44 36h10" stroke="#5ab4ff" stroke-width="3"/>'
        + '<path d="M29 47l11-3 11 3-3 11-8 3-8-3z" fill="#3a3748" stroke="#8a86a0" stroke-width="1.4"/><circle cx="34" cy="52" r="3" fill="#14101c"/><circle cx="46" cy="52" r="3" fill="#14101c"/><path d="M31 54c-6 4-8 10-8 16M49 54c6 4 8 10 8 16" stroke="#55516a" stroke-width="3" fill="none"/>'
        + '<path d="M26 21c4-9 24-9 28 0" stroke="#3a2c52" stroke-width="3" fill="none"/><path d="M34 16l-1 8M40 15v9M46 16l1 8" stroke="#5ab4ff" stroke-width="1"/>' },
    'rox-f': { skin: '#d3a184', coat: '#1d3a5e', neon: '#5ab4ff', jaw: 'f',
      back: '<path d="M54 18c14 4 16 22 12 36-8-6-12-16-14-26z" fill="#2b2350"/>',
      face: eye(32) + cyber(48, '#5ab4ff') + brows('#1a1230', 2.4) + nose + mouth('#3c2a6a')
        + '<path d="M22 44C18 18 30 9 43 11c12 2 17 10 14 21-8-2-17-8-20-14-3 8-8 16-15 26z" fill="#2b2350"/><path d="M38 14c4 7 10 11 17 13M28 19c-3 5-5 11-5 17" stroke="#5ab4ff" stroke-width="1.6" fill="none"/>'
        + '<path d="M26 45h10l2 4" stroke="#5ab4ff" stroke-width="1.2" fill="none"/><path d="M29 49l7 2" stroke="#2c2430" stroke-width="2.6"/><circle cx="56" cy="44" r="2.6" fill="none" stroke="#e9b95b" stroke-width="1.4"/>' },
    /* Brida: Lederschürze, Messwinkel, Baupläne unterm Arm */
    'brida-f': { skin: '#b9805c', coat: '#6b4a26', neon: '#ffc14d', jaw: 'f',
      back: '<path d="M24 22c-12 8-12 30-6 40l10-8zM56 22c12 8 12 30 6 40l-10-8z" fill="#5a3418"/><circle cx="40" cy="11" r="8" fill="#5a3418"/>',
      face: eye(32) + eye(48) + brows('#3a2010', 2.4) + nose + mouth('#6a2c28')
        + '<path d="M24 31c-2-16 7-20 16-20s18 4 16 20c-6-8-11-10-16-10s-10 2-16 10z" fill="#5a3418"/><path d="M24 24q16-9 32 0" stroke="#ffc14d" stroke-width="3" fill="none"/>'
        + '<path d="M27 45l7 1" stroke="#2c2430" stroke-width="2" opacity=".6"/>'
        + '<path d="M28 58l5 20h14l5-20-6 6H34z" fill="#8a5a30" stroke="#3a2410" stroke-width="1.2"/>'
        + '<path d="M12 52l8-3 10 26-8 3z" fill="#dfe8ff"/><path d="M14 55l7-2.5M17 63l7-2.5M20 71l7-2.5" stroke="#3a6ea8" stroke-width="1"/>'
        + '<path d="M57 60v16h14z" fill="none" stroke="#e9b95b" stroke-width="2.6"/>' },
    'brida-m': { skin: '#a87050', coat: '#6b4a26', neon: '#ffc14d', jaw: 'm', back: '',
      face: eye(32) + eye(48) + brows('#2a180c', 3.2) + nose + mouth('#4a2018')
        + '<path d="M23 30c-1-13 7-19 17-19s18 6 17 19l-5-8c-8-3-16-3-24 0z" fill="#4a2a14"/><path d="M23 23q17-10 34 0" stroke="#ffc14d" stroke-width="3" fill="none"/>'
        + '<path d="M25 43l6 3 9-2 9 2 6-3-4 13-7 5h-8l-7-5z" fill="#4a2a14"/><path d="M34 51h12" stroke="#c9906c" stroke-width="2"/>'
        + '<path d="M28 60l5 18h14l5-18-6 5H34z" fill="#8a5a30" stroke="#3a2410" stroke-width="1.2"/>'
        + '<path d="M12 52l8-3 10 26-8 3z" fill="#dfe8ff"/><path d="M14 55l7-2.5M17 63l7-2.5M20 71l7-2.5" stroke="#3a6ea8" stroke-width="1"/>'
        + '<path d="M57 60v16h14z" fill="none" stroke="#e9b95b" stroke-width="2.6"/>' },
  };

  function head(f, big) {
    const jaw = JAW[f.jaw];
    return `<svg class="face${big ? ' big' : ''}" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#17122a"/><path d="M8 26h64M4 36h72" stroke="${f.neon}" opacity=".16" stroke-width="3"/>${f.back}
      <path d="M10 76c2-17 14-22 30-22s28 5 30 22z" fill="${f.coat}"/><path d="M33 46h14v14l-7 5-7-5z" fill="${f.skin}"/><path d="M33 50l7 6 7-6v5l-7 6-7-6z" fill="#00000055"/>
      <path d="${jaw}" fill="${f.skin}"/><path d="M40 17Q50 17 56 23L56 42L49 54L40 58Z" fill="#00000030"/>${f.face}
      <path d="M17 72l3-20 13 10zM63 72l-3-20-13 10z" fill="${f.coat}" stroke="${f.neon}" stroke-width="1"/>
      <circle cx="40" cy="40" r="38" fill="none" stroke="${f.neon}" stroke-width="2.5"/></svg>`;
  }

  /* Leute der Turmstadt: dieselbe raue Welt, jede Figur mit eigenem Flickwerk */
  const lines = (d, c = '#00000055') => `<path d="${d}" stroke="${c}" stroke-width="1.1" fill="none"/>`;
  const FOLK = {
    /* Archivarin Olla: alt, Lupenlinsen am Gestänge, Datenkabel */
    turm: { skin: '#c59a80', coat: '#342c5c', neon: '#8fb4ff', jaw: 'f',
      back: '<circle cx="40" cy="12" r="9" fill="#8d8798"/><path d="M33 8l14 8M47 8l-14 8" stroke="#c99a4e" stroke-width="1.4"/>',
      face: eye(32) + eye(48) + brows('#6d6878', 1.8) + nose + mouth('#6a3438')
        + '<path d="M24 33c-2-16 7-22 16-22s18 6 16 22c-4-9-9-13-16-13s-12 4-16 13z" fill="#8d8798"/>'
        + '<g fill="#8fb4ff33" stroke="#c99a4e" stroke-width="1.6"><circle cx="32" cy="36" r="6.5"/><circle cx="48" cy="36" r="6.5"/><path d="M38.5 36h3M54 34l6-8" fill="none"/></g><circle cx="61" cy="25" r="2.4" fill="#8fb4ff"/>'
        + lines('M27 43l4 4M53 43l-4 4M31 24h18M33 56h14') + '<path d="M56 40c6 8 2 18 6 26" stroke="#8fb4ff" stroke-width="1.4" fill="none"/>' },
    /* Der alte Hemm: Veteran, Augenklappe aus Blech, grauer Vollbart */
    denkmal: { skin: '#b0876e', coat: '#4a443c', neon: '#d8c9a0', jaw: 'm', back: '',
      face: eye(48) + brows('#d9d5c8', 3.6) + nose
        + '<path d="M23 27l34 5" stroke="#3a3532" stroke-width="2"/><path d="M26 31h13v10l-7 3-6-4z" fill="#6d665c" stroke="#3a3532" stroke-width="1.2"/><g fill="#d8c9a0"><circle cx="29" cy="34" r="1"/><circle cx="36" cy="34" r="1"/></g>'
        + '<path d="M24 43l9 3 7-3 7 3 9-3-3 15-8 10-5-4-5 4-8-10z" fill="#d9d5c8"/><path d="M33 51q7-4 14 0" stroke="#8d877a" stroke-width="2.2" fill="none"/>'
        + lines('M30 21h20M33 17h14M50 39l5 3') + '<path d="M51 22l4 9" stroke="#e8c4b0" stroke-width="1.4"/><path d="M23 30c-1-8 3-14 8-16l-3 8zM57 30c1-8-3-14-8-16l3 8z" fill="#d9d5c8"/>' },
    /* Mutter Gräte: Wirtin, Kopftuch, Brandnarbe, Stahlkiefer */
    taverne: { skin: '#c88c6a', coat: '#7a3d22', neon: '#ffb46b', jaw: 'm',
      back: '<path d="M24 24C10 34 12 54 20 62l8-10zM56 24c14 10 12 30 4 38l-8-10z" fill="#9a4628"/>',
      face: eye(32) + eye(48) + brows('#6a2a18', 2.6) + nose
        + '<path d="M29 47l11 3 11-3-2 9-6 3h-6l-6-3z" fill="#77727e" stroke="#3a3540" stroke-width="1.2"/><g fill="#d8d4e0"><circle cx="31" cy="50" r="1"/><circle cx="49" cy="50" r="1"/></g>' + mouth('#3a1c1c')
        + '<path d="M22 30C20 8 60 8 58 30c-11-7-25-7-36 0z" fill="#c9bfa6"/><path d="M56 22l12-4-6 10z" fill="#c9bfa6"/>' + lines('M28 17l6 9M44 13l-2 10', '#8a7f68')
        + '<path d="M51 40c6 1 5 8 0 9s-4-7 0-9z" fill="#a8564488"/>' },
    /* Tibbo, der Krämer: Zylinderrest, Messaugen, Goldzahn */
    handel: { skin: '#a97a5c', coat: '#4a1f50', neon: '#e9b95b', jaw: 'f', back: '',
      face: eye(32) + cyber(48, '#e9b95b') + brows('#1d130e', 2) + nose
        + '<path d="M33 50q7 5 15-2" stroke="#3a1c14" stroke-width="2.2" fill="none"/><path d="M42 51.5l3-.8v3z" fill="#ffd54a"/>'
        + '<path d="M40 47q-7-2-13 2M40 47q7-2 13-4" stroke="#1d130e" stroke-width="2" fill="none"/>'
        + '<path d="M28 26l2-19 22 2v17z" fill="#24303a"/><path d="M28 22h24v4H28z" fill="#e9b95b"/><path d="M18 27l44-1" stroke="#24303a" stroke-width="4"/>'
        + lines('M25 41l5 3', '#00000077') + '<circle cx="24" cy="43" r="2.4" fill="none" stroke="#e9b95b" stroke-width="1.4"/>' },
    /* Schreiber Quill: hager, kahl, Schnittstelle an der Schläfe */
    rat: { skin: '#d0a892', coat: '#232842', neon: '#b9b2e0', jaw: 'f', back: '',
      face: eye(32) + eye(48) + brows('#4a3a34', 1.6) + nose + mouth('#7a4a48')
        + '<path d="M25 24c2-9 8-12 15-12s13 3 15 12c-9-5-21-5-30 0z" fill="#00000022"/>'
        + '<path d="M26 33h12v7H26zM42 33h12v7H42z" fill="#b9b2e022" stroke="#b9b2e0" stroke-width="1.2"/><path d="M38 35h4" stroke="#b9b2e0"/>'
        + '<g fill="#14101c" stroke="#9a94a8"><circle cx="55" cy="28" r="3"/></g><path d="M55 28l7-5v-9" stroke="#b9b2e0" stroke-width="1.2" fill="none"/>'
        + lines('M28 45l4 7M52 45l-4 7M34 19h12') },
    /* Nachbarin Nele: Gärtnerin, Dreadlocks, Atemfilter am Hals, ein Keimling */
    viertel: { skin: '#8a5a40', coat: '#3c5c2c', neon: '#7fe08a', jaw: 'f',
      back: '<path d="M26 20c-12 10-10 34-12 42M30 18c-8 14-4 32-6 44M54 20c12 10 10 34 12 42M50 18c8 14 4 32 6 44" stroke="#1d1410" stroke-width="5" fill="none" stroke-linecap="round"/>',
      face: eye(32) + eye(48) + brows('#1d1410', 2.4) + nose + mouth('#4a1c20')
        + '<path d="M23 31c0-15 8-20 17-20s17 5 17 20l-5-7c-8-3-16-3-24 0z" fill="#1d1410"/><path d="M24 24h32" stroke="#7fe08a" stroke-width="3"/>'
        + '<path d="M40 12c0-9 6-11 11-10-1 7-5 10-11 10z" fill="#7fe08a"/><path d="M27 42l6 1M27 45l6 1" stroke="#7fe08a" stroke-width="1.2"/>'
        + '<path d="M32 59h16v7l-8 4-8-4z" fill="#3a3748" stroke="#7fe08a"/>' },
    /* Hafenjunge Fips: Kind, viel zu große Schweißerbrille, Ruß und Sommersprossen */
    kai: { skin: '#d9a07c', coat: '#2c4a5c', neon: '#7ff3ff', jaw: 'kid', back: '',
      face: eye(33) + eye(47) + '<path d="M29 32l8-1M43 31l8 1" stroke="#5a2a18" stroke-width="1.6"/>'
        + '<path d="M38 43l3 1" stroke="#00000055" stroke-width="1.4"/><path d="M34 49q6 4 13-1" stroke="#6a2c24" stroke-width="1.8" fill="none"/>'
        + '<path d="M23 31c-4-16 8-23 18-22 11 0 19 8 16 22l-6-9-5 5-4-7-6 7-3-5z" fill="#a8322a"/>'
        + '<g fill="#14101c" stroke="#c99a4e" stroke-width="2"><circle cx="32" cy="22" r="6"/><circle cx="48" cy="22" r="6"/></g><path d="M38 22h4M26 22h-4M54 22h4" stroke="#c99a4e" stroke-width="2"/><g fill="#7ff3ff"><circle cx="30" cy="20" r="1.6"/><circle cx="46" cy="20" r="1.6"/></g>'
        + '<g fill="#8a4a34"><circle cx="29" cy="43" r="1"/><circle cx="33" cy="44" r="1"/><circle cx="47" cy="44" r="1"/><circle cx="51" cy="43" r="1"/></g><path d="M47 49l6-3 1 4z" fill="#00000044"/>' },
  };

  function portrait(who, big) { return head(HERO[who] || FOLK[who], big); }

  /* Dieselben Bauten wie auf dem Plan: Wohnhaus, Werkstatt, Labor, freier Platz auf einer Plattform */
  const ART = {
    haus: '<path d="M15 20h22v17H15z" fill="#f0e0c0"/><path d="M11 22 26 8l15 14z" fill="#b8432f"/><path d="M32 9h4v8h-4z" fill="#7d5446"/><path d="M23 28h6v9h-6z" fill="#4a3020"/><path d="M17 25h4v5h-4zM31 25h4v5h-4z" fill="#ffd98a"/>',
    werk: '<path d="M14 23h28v14H14z" fill="#a4532f"/><path d="M13 20h30v4H13z" fill="#3a3230"/><path d="M16 5h6v16h-6z" fill="#a4532f"/><path d="M15 8h8v2h-8z" fill="#3a3230"/><circle cx="24" cy="3" r="2.5" fill="#cfc8d8"/><circle cx="33" cy="30" r="6" fill="none" stroke="#e9b95b" stroke-width="3"/><circle cx="33" cy="30" r="9" fill="none" stroke="#e9b95b" stroke-width="2.5" stroke-dasharray="3 4"/>',
    labor: '<path d="M17 24h20v13H17z" fill="#e9e4f5"/><path d="M17 24a10 11 0 0 1 20 0z" fill="#4fe3d0"/><path d="M27 13V5" stroke="#8a86a0" stroke-width="1.5"/><circle cx="27" cy="4" r="2.5" fill="#ffd98a"/><path d="M15 23h24v2H15z" fill="#c99a4e"/><path d="M21 28h3v5h-3zM30 28h3v5h-3z" fill="#e0a840"/>',
    frei: '<path d="M25 9h2v26h-2z" fill="#c9a37a"/><path d="M27 10h14l-4 5 4 5H27z" fill="currentColor"/>',
    neu: '<path d="M24 17h5v7h7v5h-7v7h-5v-7h-7v-5h7z" fill="#a49cc8"/>',
  };
  const plate = (kind) => `<svg viewBox="0 0 52 54" aria-hidden="true">${kind === 'neu' ? '' : '<path d="M4 38l8 13h28l8-13z" fill="#6b4f3a"/>'}<path class="rim" d="M2 38l10-7h28l10 7-10 7H12z"/>${ART[kind]}</svg>`;
  /* Luftschiff von der Seite: Hülle mit Bahnen, Leitwerk, Propeller und Ätherkern, darunter die Takelage */
  const balloon = `<svg class="balloon" viewBox="0 0 340 118" aria-hidden="true">
    <defs>
      <radialGradient id="shade" cx=".42" cy=".22" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
      <radialGradient id="core"><stop offset="0" stop-color="#eaffff"/><stop offset=".45" stop-color="#5ff0d0"/><stop offset="1" stop-color="#0f7f72"/></radialGradient>
    </defs>
    <path d="M70 82 52 118M122 93l-10 25M218 93l10 25M270 82l18 36M122 93l24 25M218 93l-24 25" stroke="#8d7a58" stroke-width="1.6" fill="none"/>
    <path d="M44 30 8 10q-6 22 8 40zM44 64 8 86q-6-22 8-40z" fill="var(--cloth)" stroke="#c99a4e" stroke-width="2"/>
    <path id="hulltop" d="M22 48C40 14 104 3 176 3s132 20 156 45c-24 27-84 47-156 47S40 82 22 48z" fill="var(--cloth)"/>
    <path d="M22 48C40 14 104 3 176 3s132 20 156 45c-24 27-84 47-156 47S40 82 22 48z" fill="url(#shade)" stroke="#000a" stroke-width="1.5"/>
    <g fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1.5"><path d="M26 40q150-24 303 5M28 60q148 26 299-7"/></g>
    <g fill="none" stroke="#c99a4e" stroke-width="3.5"><path d="M84 11q-20 37 0 75M176 3v92M268 14q20 34 0 68"/></g>
    <path d="M312 30q22 18 20 18t-20 20q10-20 0-38z" fill="#c99a4e"/>
    <g stroke="#c99a4e" stroke-width="3" fill="#d9c59a"><path d="M14 48H4"/><ellipse cx="4" cy="36" rx="3" ry="12"/><ellipse cx="4" cy="60" rx="3" ry="12"/></g>
    <circle cx="176" cy="48" r="20" fill="#1b2130" stroke="#c99a4e" stroke-width="4"/><circle cx="176" cy="48" r="12" fill="url(#core)"/>
    <g fill="#e8c985"><circle cx="176" cy="31" r="1.8"/><circle cx="176" cy="65" r="1.8"/><circle cx="159" cy="48" r="1.8"/><circle cx="193" cy="48" r="1.8"/></g>
  </svg>`;
  const CANNON = '<svg class="cannon" viewBox="0 0 40 28" aria-hidden="true"><path d="M5 9 32 4q5 4 1 11L8 18q-7-3-3-9z" fill="#8b93a6" stroke="#0d111c"/><path d="M29 4.5l6-1q3 6 0 12l-6 .8zM12 8l3-.5 1 9.800-3 .4z" fill="#c99a4e"/><circle cx="14" cy="21" r="6" fill="#6b4a2e" stroke="#c99a4e" stroke-width="2"/><circle cx="14" cy="21" r="1.800" fill="#c99a4e"/></svg>';

  const stat = (icon, value, label, key) => `<div class="stat" data-stat="${key}" title="${label}"><span>${icon}</span><b>${value}</b><small>${label}</small></div>`;
  const stats = (P) => `<div class="stats">${stat('⭐', P.fame, 'Ruf', 'fame')}${stat('🪙', P.gold, 'Gold', 'gold')}${stat('📘', P.lore, 'Wissen', 'lore')}</div>`;

  /* Lagerbestand als große Kacheln */
  const depot = (s, label = 'Im Lager', where = 'im Lager') => `<div class="depot">${label ? `<h4>${label}</h4>` : ''}${[['🌲', s.wood, 'Holz'], ['⛰️', s.stone, 'Stein']].map(([icon, n, name]) => `<div class="stat" title="${n} ${name} ${where}"><span>${icon}</span><b>${n}</b><small>${name}</small></div>`).join('')}</div>`;

  /* Frachtraum: beschädigte Plätze fallen von hinten weg */
  function hold(P) {
    const list = [...Array(P.cargo.wood).fill('🌲'), ...Array(P.cargo.stone).fill('⛰️')];
    const size = A.hull(P);
    return Array.from({ length: size }, (_, k) => (k >= size - P.damage ? '💥' : list[k] || ''));
  }

  /* je Fähnchen ein Wimpel, ab 7 als Zahl */
  const pennants = (n, color) => (n > 6 ? `<i class="pennant" style="--pennant:${color}"></i> ×${n}` : `<i class="pennant" style="--pennant:${color}"></i>`.repeat(n));
  const flagLine = (G, i, color) => `<div class="line" title="Jedes Fähnchen: Lohn beim nächsten öffentlichen Bau, am Ende ${A.FLAG_FAME} Punkte"><span>Fähnchen</span><span>${G.flags[i] ? pennants(G.flags[i], color) : '–'}</span></div>`;

  /* seen: angezeigte Wertung, solange noch gezählt wird */
  let me = 0;                                              // der eigene Platz
  const seat = (n) => { me = n; };

  function small(G, i, turn, seen) {
    const P = G.players[i], h = A.heroOf(P);
    const cargo = seen ? { wood: seen.cargoWood, stone: seen.cargoStone } : P.cargo;
    const stock = seen ? { wood: seen.stockWood, stone: seen.stockStone } : P.stock;
    const left = P.workers.filter((w) => !w.used || A.again(P, w)).length;
    return `<div class="card hero ${turn ? (i !== me ? 'acting' : 'mine') : 'idle'}" data-card="${i}" role="button" tabindex="0" style="--who:${h.color}" title="Anklicken: große Ansicht">
      <div class="head">${portrait(A.faceOf(P))}<div><h3>${i === me ? 'Du · ' : ''}${h.name}</h3><div class="dim">${h.title}</div>${turn ? `<div class="turn">${i !== me ? '⏳' : '▶'} am Zug</div>` : ''}</div></div>
      ${stats(seen || P)}
      <div class="line"><span>Schiff</span><span class="mini${A.hull(P) > A.HULL ? ' long' : ''}">${hold({ cargo, damage: P.damage, holds: P.holds }).map((x) => `<i class="${x ? 'full' : ''}">${x}</i>`).join('')}</span></div>
      ${depot(stock)}
      ${flagLine(G, i, h.color)}
      <div class="line"><span>Viertel</span><span class="plates">${[...Array(P.houses).fill('haus'), ...Array(P.works).fill('werk'), ...Array(P.labs).fill('labor'), ...Array(P.plots).fill('frei')].map(plate).join('')}${Object.values(P.broken).some(Boolean) ? ` <span title="beschädigte Gebäude">⚠️ ${Object.values(P.broken).reduce((a, b) => a + b, 0)} beschädigt</span>` : ''}${A.shieldLeft(P) ? ` <span title="Ätherschild">🔮 ${A.shieldLeft(P)}</span>` : ''}${A.gunLeft(G, P) ? ` <span title="Stadtgeschütz">💥 ${A.gunLeft(G, P)}</span>` : ''}${P.spent?.shield ? ' <span title="Ätherschild vom Wyrm leergeschossen, neu laden">🔮 leer</span>' : ''}${P.spent?.gun ? ` <span title="Stadtgeschütz vom Wyrm leergeschossen, neu laden">💥 ${P.spent.gun} leer</span>` : ''}</span></div>
      ${P.finds.length ? `<div class="line"><span>Funde</span><span>${P.finds.map((id) => `<span title="${A.FINDS[id].name}: ${A.FINDS[id].text}">${A.FINDS[id].icon} ${A.FINDS[id].name}</span>`).join(' ')}</span></div>` : ''}
      ${P.vouchers.hire || P.vouchers.trade ? `<div class="line"><span>Gutscheine</span><span>${Object.entries(A.VOUCHERS).filter(([id]) => P.vouchers[id]).map(([id, v]) => `🎟️ ${v.name}${P.vouchers[id] > 1 ? ` ×${P.vouchers[id]}` : ''}`).join(' ')}</span></div>` : ''}
      ${P.errands.length ? `<div class="line"><span>Versprochen</span><span>${P.errands.map((id) => `<span title="Erfüllt sich im Hafen">${A.ERRANDS[id].icon} ${A.ERRANDS[id].name}</span>`).join(' ')}</span></div>` : ''}
      <div class="dim">${A.inPort(P) ? 'im Hafen' : 'im Äther'} · Ebene ${A.LEVELS[P.level]} · Arbeiter frei ${left} 🔍</div>
    </div>`;
  }

  /* ---------- Große Ansicht ---------- */
  function sheet(G, i) {
    const P = G.players[i], h = A.heroOf(P), own = i === me;
    const info = [];
    /* state: full = gefüllt, open = jetzt ausbaubar, locked = Voraussetzung fehlt */
    const slot = (state, icon, label, title, text, needs = []) => {
      const id = info.push({ title, text, needs }) - 1;
      return `<button class="slot ${state}" data-info="${id}" title="${title}"><span>${icon}</span><small>${label}</small></button>`;
    };
    const has = (ok, text) => ({ ok: !!ok, text });
    const group = (title, slots, note) => `<h4>${title}${note ? ` <span class="dim">${note}</span>` : ''}</h4><div class="slots ${title.split(' ')[1].toLowerCase()}">${slots.join('')}</div>`;

    /* Schiff */
    const crashText = `Ab ${A.HULL - 1} Schaden stürzt das Schiff ab: Notschlepp in den Hafen, die Fracht ist weg${P.hero === 'rox' ? ', das Geschleppte rettet Rox' : ', das Geschleppte auch'}.`;
    const hookText = `Der Enterhaken selbst geht nie kaputt.${P.hero === 'rox' ? '' : ' Nur beim Absturz geht das Geschleppte verloren.'}`;
    const cargo = hold(P).map((x) => {
      if (x === '💥') return slot('broken', '💥', 'Schaden', 'Beschädigter Laderaum',
        `Jeder Schaden kostet einen Frachtplatz. ${crashText}`, [has(A.inPort(P), 'In den Hafen fliegen: 1 Material je Schaden, je Werkstatt einer frei')]);
      if (x) return slot('full', x, x === '🌲' ? 'Holz' : 'Stein', x === '🌲' ? 'Holz an Bord' : 'Stein an Bord',
        'Zählt erst, wenn es entladen ist. Im Hafen wandert die Fracht ins Lager.', [has(A.inPort(P), 'Zum Entladen in den Hafen fliegen')]);
      return slot('open', '📦', 'frei', 'Freier Frachtplatz', 'Hier passt ein Holz oder Stein hinein.',
        [has(false, 'Neben eine bewachsene Insel auf gleicher Ebene fliegen'), has(false, 'Mit Matrose oder Anführer „Ernten“')]);
    });
    const guns = [0, 1, 2].map((k) => (k < P.cannons
      ? slot('full', CANNON, '+1 Kampf', 'Kanone', 'Erhöht deine Kampfkraft gegen Bestien und Schiffe um 1.')
      : slot(G.built.handel && P.gold >= 3 ? 'open' : 'locked', CANNON, 'Kanone', 'Freier Geschützplatz', 'Jede Kanone gibt +1 Kampfkraft.',
        [has(G.built.handel, 'Das Handelshaus steht'), has(P.gold >= 3, `3 Gold (du hast ${P.gold})`), has(false, 'Stadtaktion „Kanone kaufen“')])));
    const hooks = Array.from({ length: P.harpoons }, (_, k) => (k < P.towed.length
      ? slot('full', '🪨', 'im Schlepp', 'Bruchstück im Schlepp', `Im Hafen wird daraus ein Bauplatz in deinem Viertel. ${hookText}`, [has(A.inPort(P), 'In den Hafen fliegen')])
      : slot('open', '🪝', 'frei', 'Freie Harpune', `Damit schleppst du kahle Inseln ab. ${hookText}`,
        [has(false, 'Neben eine kahle Insel fliegen'), has(false, 'Arbeiterwert mindestens so hoch wie ihr Widerstand ⬡'), has(false, 'Aktion „Entern“')])));
    if (P.harpoons < 2) hooks.push(slot(G.built.handel && P.gold >= 4 ? 'open' : 'locked', '🪝', 'Harpune', 'Platz für eine zweite Harpune',
      'Zwei Haken schleppen zwei kahle Inseln zugleich: zwei Bauplätze mit einer Heimreise.',
      [has(G.built.handel, 'Das Handelshaus steht'), has(P.gold >= 4, `4 Gold (du hast ${P.gold})`), has(false, 'Stadtaktion „Zweite Harpune kaufen“')]));

    /* Personal */
    const names = { hero: ['★', 'Anführer'], sailor: ['⚓', 'Matrose'], clerk: ['🏛', 'Angestellter'] };
    /* Kampf und Abfangen weichen vom Ätherwert ab: ohne Werkstätten, Raufbold nur im Kampf */
    const fightNote = (w) => {
      if (w.kind === 'clerk') return '';
      const hit = A.fightValue(w), guard = A.baseValue(w);
      if (hit !== guard) return `Im Kampf zählt Wert ${hit}, beim Abfangen ${guard}. `;
      return hit !== w.ether ? `Im Kampf und beim Abfangen zählt Wert ${hit}. ` : '';
    };
    const crew = P.workers.map((w) => {
      const [icon, role] = names[w.kind];
      const skill = A.SKILLS[w.skill], name = w.kind === 'sailor' ? w.name : role;
      const value = w.kind === 'hero' ? `Äther ${w.ether} · Stadt ${w.city}` : (w.ether ?? w.city);
      const where = w.kind === 'hero' ? `Äther ${w.ether}, Stadt ${w.city}. Im Hafen wählst du: Äther oder Stadtaktion. Draußen arbeitet er nur im Äther.` : w.kind === 'sailor' ? `Arbeitet im Äther mit Wert ${w.ether}.` : `Arbeitet in der Stadt mit Wert ${w.city}.`;
      const can = w.kind === 'clerk' ? 'Kann: bauen, liefern, reparieren, handeln, anheuern, Einfluss.'
        : `Kann: fliegen, ernten, entern, kämpfen, abfangen${w.kind === 'hero' ? ', im Hafen auch Stadtaktionen' : ''}.`;
      const extra = w.kind === 'hero' ? h.text : skill ? `${skill.icon} ${skill.name}: ${A.skillText(w)}.` : w.kind === 'sailor' ? 'Ohne besondere Fähigkeit.' : '';
      return slot(w.used && !A.again(P, w) ? 'full used' : 'full', skill ? icon + skill.icon : icon, `${name}<em class="val">${value}</em>`, w.kind === 'sailor' ? `${name}, Matrose` : name,
        `${where} ${can} ${extra} ${A.again(P, w) ? `Schon eingesetzt (${w.did}), hat diese Runde noch einen Einsatz.` : w.used ? `Diese Runde schon eingesetzt (${w.did}).` : 'Noch frei.'} ${fightNote(w)}Werkstätten geben +1, nur nicht im Kampf und beim Abfangen.`);
    });
    for (const id of P.staff) { const s = A.STAFF[id]; crew.push(slot('full', s.icon, s.name, s.name, `Fachkraft: ${s.text}. Wirkt von selbst, braucht keinen Zug.`)); }
    for (const s of P.sailors.filter((x) => x.waiting)) crew.push(slot('full used', '⚓', `${s.name}<em class="val">${s.v}</em>`, `${s.name}, Matrose`, `${s.skill ? A.SKILLS[s.skill].name : 'Ohne besondere Fähigkeit'}. Wartet im Hafen und geht an Bord, sobald dein Schiff einläuft.`));
    const hire = A.hireFee(3, P), maxSailors = A.sailorRoom(P);
    for (let k = P.sailors.length; k < maxSailors; k++) crew.push(slot(G.built.taverne ? 'open' : 'locked', '⚓', 'Matrose', 'Platz für einen Matrosen',
      `Ein weiterer Arbeiter für den Äther mit Fähigkeit. In der Taverne warten: ${G.tavern.map((s) => `${s.name} (Wert ${s.v} +${s.plus} ${A.SKILLS[s.skill].name})`).join(', ')}.`,
      [has(G.built.taverne, 'Die Taverne steht'), has(P.gold >= hire, `ab ${hire} Gold, je nach Wert deines Arbeiters und Art des Matrosen (du hast ${P.gold})`), has(false, 'Stadtaktion „Matrosen anheuern“')]));
    if (!A.crewFull(P)) crew.push(slot(P.plots > 0 ? 'open' : 'locked', '👥', 'mehr Leute', 'Noch mehr Personal',
      'Das 1., 3. und 5. Wohnhaus bringt einen Angestellten, das 2., 4. und 6. Platz für einen weiteren Matrosen. Höchstens 8 Leute samt Anführer.', [has(P.plots > 0, 'Ein freier Bauplatz'), has(false, 'Wohnhaus bauen')]));
    const open = Object.entries(A.STAFF).filter(([id]) => !P.staff.includes(id));
    if (open.length) crew.push(slot(G.built.taverne ? 'open' : 'locked', '🤝', 'Fachleute', 'Fachleute anstellen',
      open.map(([, s]) => `${s.icon} ${s.name} (${s.gold} Gold): ${s.text}.`).join(' '),
      [has(G.built.taverne, 'Die Taverne steht'), has(false, 'Stadtaktion „… anstellen“')]));

    /* Viertel */
    const build = (id, icon) => {
      const b = A.BUILDINGS[id];
      const c = A.buildCost(P, id, 2);
      return [has(P.plots > 0, `Freier Bauplatz (du hast ${P.plots})`), has(P.stock.wood >= c.wood, `${c.wood} Holz im Lager (${P.stock.wood})`),
        has(P.stock.stone >= c.stone, `${c.stone} Stein im Lager (${P.stock.stone})`), ...(b.lore ? [has(P.lore >= b.lore, `${b.lore} Wissen (${P.lore})`)] : []),
        has(false, `Stadtaktion „${b.name} bauen“ ${icon}`)];
    };
    const houses = [];
    const put = (n, icon, id) => { for (let k = 0; k < n; k++) houses.push(slot('full', icon, A.BUILDINGS[id].name, A.BUILDINGS[id].name, A.BUILDINGS[id].text)); };
    put(P.houses, plate('haus'), 'haus'); put(P.works, plate('werk'), 'werk'); put(P.labs, plate('labor'), 'labor');
    for (let k = 0; k < P.plots; k++) houses.push(slot('open', plate('frei'), 'Bauplatz', 'Freier Bauplatz',
      'Hier kannst du eines bauen: Wohnhaus (2 Holz, 1 Stein), Werkstatt (1 Holz, 2 Stein, höchstens zwei) oder Labor (1 Holz, 2 Stein, 1 Wissen). Ein Stadtarbeiter ab Wert 3 spart 1 Material.',
      build('haus', '🏠')));
    houses.push(slot('locked', plate('neu'), 'neuer Platz', 'Neuen Bauplatz holen', 'Bauplätze sind geenterte, kahle Inseln, die du in den Hafen schleppst.',
      [has(P.towed.length, 'Ein kahles Bruchstück entern'), has(false, 'Mit dem Bruchstück in den Hafen fliegen')]));

    /* Einfluss */
    const at = G.players.indexOf(P), points = A.score(G, at).parts, foes = A.rivals(G, at).map((k) => G.players[k]);
    const icons = { militaer: '⚔️', wirtschaft: '💰', forschung: '🔬' };
    const tracks = Object.entries(A.TRACKS).map(([id, name]) => {
      const n = P.tracks[id];
      const done = n ? ` Du hast: ${A.LEVEL_TEXT[id].slice(0, n).map((t, k) => `${k + 1}. ${t}`).join(' · ')}.` : '';
      const next = n < A.MAX_LEVEL ? ` Nächste Stufe: ${A.LEVEL_TEXT[id][n]} (${A.swingText(G, A.trackSwing(G, at, id))}).` : '';
      const now = id === 'militaer' && n ? ` ${A.gunStatus(G, P)}` : '';
      return slot(n ? 'full' : G.built.rat ? 'open' : 'locked', icons[id], `${name}<em class="pips">${Array.from({ length: A.MAX_LEVEL }, (_, k) => `<b class="${k < n ? 'on' : ''}"></b>`).join('')}</em><em class="val">${points[name]} P.</em>`, `Einfluss: ${name}`,
        `Endwertung: Stufe ${n} gegen ${A.listText(foes.map((R) => R.tracks[id]))} = ${points[name]} Punkte (${foes.length > 1 ? A.TRIO_TEXT : `höhere Stufe ${A.CONTEST}, Gleichstand ${A.CONTEST / 2}`}).${next}${done}${now}`,
        n >= A.MAX_LEVEL ? [] : [has(G.built.rat, 'Der Regierungssitz steht'), has(P.gold >= A.trackGold(P, id) || P.lore >= A.trackLore(P, id), `${A.trackGold(P, id)} Gold oder ${A.trackLore(P, id)} Wissen`), has(false, `Stadtaktion „Einfluss: ${name}“`)]);
    });

    const html = `<div class="sheet" style="--who:${h.color}">
      <div class="head">${portrait(A.faceOf(P))}<div><h2>${own ? 'Du · ' : ''}${h.name}</h2><div class="dim">${h.title}</div><p>${h.text}</p></div>${stats(P)}</div>
      ${depot(P.stock)}
      ${flagLine(G, i, h.color)}
      ${P.finds.length ? `<p>${P.finds.map((id) => `${A.FINDS[id].icon} <b>${A.FINDS[id].name}</b>: ${A.FINDS[id].text}.`).join(' ')}</p>` : ''}
      <div class="cols">
        <section><h4>🎈 Luftschiff <span class="dim">${A.cargoFree(P)} Frachtplätze frei</span></h4>
          <p class="dim">🪝 Harpune: kahle Insel abschleppen. 💥 Absturz ab ${A.HULL - 1} Schaden (jetzt ${P.damage}).</p>
          <div class="ship" style="--cloth:${['#a8262a', '#6d2f9e', '#1f5fc0'][i]}">${balloon}
            <div class="hull"><div class="bow"><small>Bug</small>${hooks.join('')}</div><div class="hold"><small>Frachtraum</small><div>${cargo.join('')}</div></div></div>
            <div class="ports"><small>Geschütze</small>${guns.join('')}</div>
          </div></section>
        <section><div class="quarter">${group('🏘️ Viertel', houses)}</div>${group('👥 Personal', crew)}${group('📜 Einfluss', tracks)}</section>
      </div>
      <div class="explain" role="status" hidden></div>
    </div>`;

    const explain = (n) => {
      const x = info[n];
      return `<h4>${x.title}</h4><p>${x.text}</p>` + (x.needs.length ? '<div class="dim">So geht’s:</div><ul>' +
        x.needs.map((s) => `<li class="${s.ok ? 'ok' : ''}">${s.ok ? '✅' : '▫️'} ${s.text}</li>`).join('') + '</ul>' : '');
    };
    return { html, explain };
  }

  root.AetherCard = { seat, ring: (id) => FOLK[id].neon, small, sheet, portrait, depot };
})(window);
