/* Eigene Zeichen statt Emojis. Die Texte im Spiel dürfen weiter Emojis tragen:
   Alles, was im Fenster erscheint, wird hier gegen ein gemaltes SVG getauscht. */
(function () {
  'use strict';
  const INK = '#2a1a10';
  const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
  const c = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`;
  const l = (d, col, w = 2.4) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  const BRASS = '#e9b95b', STEEL = '#c9ced8', WOOD = '#a86a3c', PAPER = '#f2e3bd', RED = '#d9543f', GREEN = '#5fbf6a', ETHER = '#7fe3ee', VIOLET = '#b48cff';

  const house = p('M5 11h14v10H5z', PAPER) + p('M2 12 12 3l10 9z', RED) + p('M10 15h4v6h-4z', WOOD);
  const hall = p('M3 9 12 3l9 6z', BRASS) + p('M5 10h3v8H5zM10.5 10h3v8h-3zM16 10h3v8h-3z', PAPER) + p('M3 18h18v3H3z', BRASS);
  const swords = l('M4 4l13 13M20 4 7 17', STEEL, 2.8) + l('M13 20l7-7M4 13l7 7', BRASS, 2.8);
  const book = p('M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1z', PAPER) + l('M12 6v14', INK, 1.4) + l('M5 9l5 .8M5 13l5 .8M19 9l-5 .8M19 13l-5 .8', WOOD, 1.2);
  const hammer = l('M5 20 15 9', WOOD, 3.2) + p('M11 5l4-3 7 7-3 4-3-2-3-3z', STEEL);
  const flame = p('M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 0 2 1 3 2 3 2-3 0-6 2-9z', '#f08a2c') + p('M12 12c3 3 4 4 4 6a4 4 0 0 1-8 0c0-2 2-3 4-6z', '#ffd45c');
  const dot = (col) => c(12, 12, 9, col) + c(9, 9, 3, '#fff6', ' stroke="none"');

  const ICONS = {
    '⭐': p('M12 2l3 6.5 7 .8-5.2 4.8 1.5 7-6.3-3.6-6.3 3.6 1.5-7L2 9.3l7-.8z', '#ffd45c'),
    '★': p('M12 2l3 6.5 7 .8-5.2 4.8 1.5 7-6.3-3.6-6.3 3.6 1.5-7L2 9.3l7-.8z', '#ffd45c'),
    '🪙': c(12, 12, 9.5, BRASS) + c(12, 12, 6, '#f7d88a') + l('M12 8v8', '#8a5f1c', 2),
    '💰': p('M9 3h6l-2 4h-2z', WOOD) + p('M11 7h2c5 3 8 7 8 10 0 4-4 5-9 5s-9-1-9-5c0-3 3-7 8-10z', WOOD) + c(12, 15, 3.6, BRASS),
    '📘': p('M5 3h13a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2z', '#3f6fc4') + p('M7 17h13v3H7z', PAPER) + p('M12 6l3 4-3 4-3-4z', BRASS),
    '📚': p('M3 16h17v5H3z', '#3f6fc4') + p('M5 10h16v5H5z', RED) + p('M4 4h15v5H4z', GREEN),
    '📖': book,
    '🌲': p('M12 1l6 8h-3l5 7h-6v1h-4v-1H4l5-7H6z', GREEN) + p('M10 16h4v6h-4z', WOOD),
    '⛰️': p('M1 21 9 6l4 6 3-4 7 13z', '#9aa3b8') + p('M9 6l3 4.5-2 1-1.5-1.5-2 1.5z', '#fff'),
    '💥': p('M12 1l2.5 6 6-3-2.5 6 5 3-6 2 2 6-5.5-3-3 5-1.5-6-6 1 4-5-5-4 6.5-.5L6 3l5 4z', '#ff8a3c') + c(12, 12, 3, '#ffe27a'),
    '🔥': flame,
    '⏳': p('M6 4h12c0 5-4 6-4 8s4 3 4 8H6c0-5 4-6 4-8s-4-3-4-8z', PAPER) + p('M8 19c1-3 3-3 4-5 1 2 3 2 4 5z', BRASS) + l('M4 3h16M4 21h16', WOOD),
    '▶': p('M6 3l15 9-15 9z', BRASS),
    '⚠️': p('M12 2 23 21H1z', '#ffc247') + l('M12 9v6', INK, 2.6) + c(12, 18, 1.4, INK, ' stroke="none"'),
    '❗': p('M9.5 2h5L13.5 15h-3z', '#ffd45c') + c(12, 20, 2.6, '#ffd45c'),
    '🔮': p('M6 19h12l2 3H4z', BRASS) + c(12, 11, 8.5, VIOLET) + c(9, 8, 2.6, '#fff8', ' stroke="none"'),
    '🔍': l('M15 15l6 6', WOOD, 3.6) + c(10, 10, 7, '#bfe8ff', ` stroke="${BRASS}" stroke-width="2.6"`),
    '💣': c(10, 15, 7.5, '#4a4f5e') + l('M15 10l3-3', BRASS, 3) + p('M20 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1z', '#ffd45c'),
    '🪨': p('M3 17l3-9 7-4 7 5 2 8-5 4H7z', '#9aa3b8') + p('M6 8l7-4 2 7-6 2z', '#bcc3d4'),
    '🪝': c(12, 4, 2.4, 'none', ` stroke="${BRASS}" stroke-width="2"`) + l('M12 6v10a5 5 0 0 1-9 2v-4M12 16a5 5 0 0 0 9 2v-4', STEEL, 2.6),
    '⚓': c(12, 4.5, 2.6, 'none', ` stroke="${BRASS}" stroke-width="2"`) + l('M12 7v14M7 10h10M3 14c1 5 5 7 9 7s8-2 9-7', BRASS, 2.6),
    '🏛️': hall, '🏛': hall,
    '🏠': house,
    '🏘️': `<g transform="translate(-1 5) scale(.66)">${house}</g><g transform="translate(9 1) scale(.66)">${house}</g><g transform="translate(5 9) scale(.66)">${house}</g>`,
    '🏚️': house + l('M14 4l-4 7 4 3-3 7', INK, 2),
    '🏰': p('M3 21V5h3v3h2V5h3v3h2V5h3v3h2V5h3v16z', '#b9b0c8') + p('M10 21v-5a2 2 0 0 1 4 0v5z', WOOD),
    '⚔️': swords,
    '🔬': p('M9 3h6M10 3v6L4 19q0 2 2 2h12q2 0 2-2L14 9V3z', '#dff4ff') + p('M7.5 15h9L19 19q0 1-1 1H6q-1 0-1-1z', GREEN),
    '🎈': l('M8 14l1 5M16 14l-1 5', PAPER, 1.4) + p('M9 18h6v4H9z', WOOD) + '<ellipse cx="12" cy="9" rx="10" ry="7.5" fill="#d9543f"/>' + l('M12 1.5v15M6 3q-3 6 0 12M18 3q3 6 0 12', BRASS, 1.4),
    '👥': c(16, 8, 3.5, '#d9a27c') + p('M11 21c0-10 10-10 11 0z', '#2b5d94') + c(8, 9, 4, '#e8b58c') + p('M1 21c0-11 13-11 14 0z', '#2f7d5c'),
    '📜': p('M6 3h13v15a3 3 0 0 1-3 3H5z', PAPER) + p('M3 18h11a3 3 0 0 0 6 0v0 0a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z', BRASS) + l('M9 8h7M9 11h7M9 14h5', WOOD, 1.3),
    '✅': c(12, 12, 10, '#3f9a55') + l('M7 12l4 4 6-8', '#fff', 2.8),
    '✔': l('M4 13l5 5L20 6', GREEN, 3.6),
    '▫️': p('M6 6h12v12H6z', 'none', ` stroke="${BRASS}" stroke-width="2"`),
    '✨': p('M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', ETHER) + p('M18 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM18 15l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1z', '#fff'),
    '💬': p('M3 4h18v12H11l-6 5v-5H3z', PAPER) + l('M7 10h.1M12 10h.1M17 10h.1', INK, 2.6),
    '✈️': p('M1 11 23 2l-5 19-6-5-4 5v-7z', PAPER) + l('M8 14 23 2', WOOD, 1.2),
    '🌿': l('M4 21C9 17 12 12 14 4', '#3f7f46', 2) + p('M14 4c6 0 7 6 5 9-4 0-7-3-5-9zM10 13c-6-3-8 1-7 5 3 1 7 0 7-5zM11 14c6-1 8 3 7 6-4 1-7-1-7-6z', GREEN),
    '🌱': l('M12 21v-9', '#3f7f46', 2.4) + p('M12 13C11 6 6 5 2 6c1 6 5 8 10 7zM12 11c1-7 6-8 10-7-1 6-5 8-10 7z', GREEN) + p('M5 20h14v2H5z', WOOD),
    '🛡️': p('M12 2l9 3c0 9-3 14-9 17-6-3-9-8-9-17z', STEEL) + p('M12 5l6 2c0 6-2 10-6 12z', '#3f6fc4'),
    '🧭': c(12, 12, 10, BRASS) + c(12, 12, 7.5, PAPER) + p('M16 7l-2 6-4-2z', RED) + p('M8 17l2-6 4 2z', '#4a4f5e'),
    '💨': l('M2 8h11a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3M2 18h8', ETHER, 2.4),
    '🌪️': l('M3 4h18M5 8h15M8 12h11M9 16h7M11 20h3', '#cfd6e6', 2.6),
    '🎲': p('M4 4h16v16H4z', PAPER, ' stroke-linejoin="round"') + l('M8 8h.1M16 8h.1M12 12h.1M8 16h.1M16 16h.1', INK, 3),
    '🔇': p('M3 9h4l6-5v16l-6-5H3z', PAPER) + l('M16 9l6 6M22 9l-6 6', RED),
    '🔊': p('M3 9h4l6-5v16l-6-5H3z', PAPER) + l('M16 9q2 3 0 6M19 6q4 6 0 12', BRASS),
    '🕯️': p('M9 11h6v11H9z', PAPER) + p('M12 1c4 4 3 8 0 8s-4-4 0-8z', '#ffb43c'),
    '🍲': p('M3 11h18c0 6-3 10-9 10s-9-4-9-10z', '#6a6f7e') + l('M2 11h20', STEEL) + l('M8 8q-2-2 0-5M13 8q-2-2 0-5M18 8q-2-2 0-5', PAPER, 1.6),
    '⚖️': l('M12 3v17M5 6h14M8 21h8', BRASS) + l('M5 6l-3 7M5 6l3 7M19 6l-3 7M19 6l3 7', STEEL, 1.2) + p('M1.500 13h7a3.500 3 0 0 1-7 0zM15.500 13h7a3.500 3 0 0 1-7 0z', BRASS),
    '🪶': p('M20 2C9 4 5 11 6 18c8 0 13-6 14-16z', PAPER) + l('M3 22 16 7', WOOD, 1.8),
    '🪢': l('M2 16c6 0 8-10 13-9s3 9-2 8-5-9 9-8', '#d9b77c', 3),
    '🛠️': l('M19 20 9 9', STEEL, 3) + p('M4 2l3 4 3-1 1-3q3 3 0 7t-7 1Q1 6 4 2z', STEEL) + l('M5 20 15 10', WOOD, 3) + p('M13 5l3-3 6 6-3 3z', '#8a909e'),
    '🔨': hammer,
    '🔧': l('M5 20 14 11', STEEL, 3.6) + p('M13 3q5-3 8 1l-4 3 1 3 4-2q0 8-8 6-4-4-1-11z', STEEL),
    '📦': p('M3 7l9-4 9 4v11l-9 4-9-4z', WOOD) + l('M3 7l9 4 9-4M12 11v11', PAPER, 1.6),
    '☄️': l('M2 2l9 9M8 2l6 7M2 9l7 6', '#ffd45c') + c(15.500, 15.500, 6.500, '#f08a2c'),
    '🐉': p('M3 20c-2-9 3-15 10-15l3-4 1 5 5 3-1 4-6-1c-5 1-4 5 0 5 3 0 5-1 7-2-2 8-15 11-19 5z', '#7a4fc0') + c(16, 8.500, 1.3, '#ffe27a', ' stroke="none"'),
    '🦑': p('M12 2c6 3 7 9 5 13H7C5 11 6 5 12 2z', '#c05f9a') + l('M8 15q0 5-4 6M11 15q1 5-1 7M13 15q-1 5 1 7M16 15q0 5 4 6', '#c05f9a') + c(9.500, 10, 1.3, INK) + c(14.500, 10, 1.3, INK),
    '🏆': p('M6 3h12v5c0 5-3 7-6 7s-6-2-6-7z', '#ffd45c') + l('M6 5H2q0 6 5 6M18 5h4q0 6-5 6', BRASS, 1.8) + p('M10 15h4v4h3v3H7v-3h3z', BRASS),
    '🗝️': c(7, 8, 5, 'none', ` stroke="${BRASS}" stroke-width="3"`) + l('M10 11l11 11M16 17l3-3M19 20l3-3', BRASS),
    '🍺': p('M4 7h12v14H4z', '#e9a52c') + l('M16 10h3q3 4 0 8h-3', STEEL, 2) + p('M3 8c-1-5 4-6 6-4 2-3 7-2 7 1 2 0 2 3 0 3z', '#fff'),
    '🏁': l('M4 22V3', WOOD) + p('M5 3h16v11H5z', PAPER) + p('M5 3h4v4H5zM13 3h4v4h-4zM9 7h4v4H9zM17 7h4v4h-4zM5 11h4v3H5zM13 11h4v3h-4z', INK, ' stroke="none"'),
    '🔴': dot(RED), '🟢': dot(GREEN),
    '🗺️': p('M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2z', PAPER) + l('M8 3v15M16 6v15', WOOD, 1.2) + l('M5 14q3-6 7-3t6-2', RED, 1.6),
    '❓': c(12, 12, 10, BRASS) + l('M9 9q0-3 3-3t3 3q0 2-3 3.5v1.5', INK, 2.6) + c(12, 18, 1.5, INK, ' stroke="none"'),
    '🔄': l('M19 9a8 8 0 0 0-14 1M5 15a8 8 0 0 0 14-1', BRASS, 3) + p('M21 3v8h-8zM3 21v-8h8z', BRASS),
  };

  /* mit und ohne Varianten-Zeichen U+FE0F gleich behandeln */
  const BY = {};
  for (const [k, v] of Object.entries(ICONS)) BY[k.replace('\uFE0F', '')] = v;
  const FIND = new RegExp('(' + Object.keys(BY).sort((a, b) => b.length - a.length).join('|') + ')\uFE0F?', 'gu');

  function icon(key) {
    const t = document.createElement('template');
    t.innerHTML = `<svg class="ico" viewBox="0 0 24 24" role="img" aria-label="${key}" stroke="${INK}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">${BY[key]}</svg>`;
    return t.content.firstChild;
  }

  function swap(node) {
    const parent = node.parentNode, text = node.data;
    FIND.lastIndex = 0;
    if (!parent || parent.namespaceURI !== 'http://www.w3.org/1999/xhtml' || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(parent.tagName) || !FIND.test(text)) return;
    /* Eigener Elementname: So bleibt es in Flex-Kästen ein Stück, und kein "span"-Stil greift. */
    const box = document.createElement('x-t');
    text.split(FIND).forEach((part, k) => { if (part) box.append(k % 2 ? icon(part) : part); });
    node.replaceWith(box);
  }

  function walk(root) {
    if (root.nodeType === 3) return swap(root);
    if (root.nodeType !== 1) return;
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), found = [];
    while (it.nextNode()) found.push(it.currentNode);
    found.forEach(swap);
  }

  /* Für die Zeichenfläche: dieselben Zeichen als Bilder, Text in Stücke zerlegt */
  const IMG = {};
  for (const k of Object.keys(BY)) {
    IMG[k] = new Image();
    IMG[k].src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="-1 -1 26 26" stroke="${INK}" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">${BY[k]}</svg>`);
  }
  window.AetherIcons = {
    parts: (str) => String(str).split(FIND).map((part, k) => (k % 2 ? { img: IMG[part] } : { text: part })).filter((x) => x.img || x.text),
  };

  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') swap(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  walk(document.body);
})();
