// Jedes Emoji in den Spieldateien braucht ein eigenes Zeichen in icons.js (Regel 7 in UI-DESIGN.md).
import { readFile, readdir } from 'node:fs/promises';

const dir = new URL('../', import.meta.url), read = (f) => readFile(new URL(f, dir), 'utf8');
const bare = (s) => s.replaceAll('\uFE0F', '');
const EMOJI = /\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const known = new Set([...(await read('icons.js')).matchAll(/'([^'\s\w]+)': ?/gu)].map((m) => bare(m[1])));
const missing = {};
for (const f of await readdir(dir)) {
  if (!/\.(js|html)$/.test(f) || f === 'icons.js' || f === 'schiff.html') continue;   // schiff.html ist eine eigene Probe
  for (const [e] of (await read(f)).matchAll(EMOJI)) if (!known.has(bare(e))) (missing[e] ??= new Set()).add(f);
}
for (const [e, files] of Object.entries(missing)) console.error(`${e} ohne eigenes Zeichen: ${[...files].join(', ')}`);
console.log(`${known.size} Zeichen bekannt, ${Object.keys(missing).length} fehlen`);
process.exit(Object.keys(missing).length ? 1 : 0);
