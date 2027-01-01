// The beak of a bird that calls: how far it is open at which second, so that the picture moves with what one hears. When and how long comes out of the same calls as the sound. The bill itself opens in one go, stays open, dips a little where two syllables meet, and shuts.
//   node tools/film/sound/beaks.mjs <film.json>            prints it, and how large the bird is in the picture just then
//   node tools/film/sound/beaks.mjs <film.json> --write    writes tools/film/beaks.json (for films/showcase-calm.json: beaks-calm.json), out of which route.mjs (calm.mjs) puts it into the film. When the route moves the calls: this first, then the route once more
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { sceneOf } from './scene.mjs'; import { calls, gulls } from './layers/calls.mjs';
const { abs, max, min, round } = Math;
export const beaksOf = file => fileURLToPath(new URL(`../beaks${path.basename(file, '.json').replace(/^showcase/, '')}.json`, import.meta.url)); // each film has its own
const EARLY = 0.05, OPEN = 0.04, SHUT = 0.06, LATE = 0.07, // seconds: it begins to open so long before one hears anything and is open so long after; it begins to shut so long before the end and is shut so long after
  BREAK = 0.18, FAST = 2; // seconds between two calls below which it does not shut altogether; and where the city runs faster than that, no dip between syllables: nobody could follow it

// All calls of one bird, one after the other → [[second, how far open], …]
export function course(L) {
  const K = [[L[0].t - EARLY, 0]]; for (const [i, { t: a, long, wide, seam, fast }] of L.entries()) {
    const b = a + long, s = a + seam * long, next = L[i + 1], gap = next ? next.t - b : 1e9;
    if (long < OPEN + SHUT + 0.02) K.push([a + long / 2, wide]); else K.push([a + OPEN, wide * (seam && !fast ? 0.92 : 1)], ...(seam && !fast ? [[s, wide * 0.8], [s + 0.07, wide]] : []), [b - SHUT, wide * 0.96]);
    if (gap < BREAK) K.push([b + gap / 2, min(wide, next.wide) * 0.65 * (1 - (gap / BREAK) ** 2)]); else { K.push([b + LATE, 0]); if (next) K.push([next.t - EARLY, 0]); }
  }
  return K.map(([t, v]) => [round(t * 1000) / 1000, round(v * 100) / 100]);
}
// When it opens: the middle of every rise by more than least, so without the dips between syllables
export function openings(K, least = 0.25) { const L = []; let low = K[0]; for (let i = 1; i < K.length; i++) { const [t, v] = K[i]; if (v < K[i - 1][1]) { low = K[i]; continue; } if (K[i + 1]?.[1] >= v) continue; if (v - low[1] > least) { const half = (v + low[1]) / 2; let j = i; while (K[j - 1][1] > half) j--; const [t0, v0] = K[j - 1], [t1, v1] = K[j]; L.push(t0 + (t1 - t0) * (half - v0) / (v1 - v0)); } low = K[i]; } return L; }

// name of the bird → { keys, seen: its calls }. Only birds that are in the film one by one; whoever half sleeps with the bill all but shut is left out
export async function beaks(film, S = null) {
  S = { ...(S ?? await sceneOf(film)), said: [] }; await calls(S); gulls(S); const all = {};
  for (const q of S.said.sort((a, b) => a.t - b.t)) {
    if (!S.cast[q.who]?.path || q.wide < 0.2) continue; const mid = q.t + q.long / 2, m = S.lensAt(mid), p = S.bird(q.who)(mid).at, d = [0, 1, 2].map(k => p[k] - m[k]), [right, up, ahead] = [3, 6, 9].map(k => d[0] * m[k] + d[1] * m[k + 1] + d[2] * m[k + 2]), across = 2 * ahead * 18 / S.lens(q.t); // metres the picture shows from side to side where the bird is
    (all[q.who] ??= { seen: [] }).seen.push({ ...q, fast: max(...[q.t, mid, q.t + q.long].map(S.speed)) > FAST, inside: ahead > 0 && abs(right) < across / 2 && abs(up) < across * 9 / 32, share: ahead > 0 ? (S.cast[q.who].kind === 'gull' ? 0.62 : 0.33) / max(0.1, across) : 0 }); }
  for (const L of Object.values(all)) L.keys = course(L.seen); return all;
}
// What does not fit in the keys somebody else holds, a file for instance: a call without an opening within 0.05 s of its beginning, an opening without a call
export const amiss = (who, keys, seen) => { const L = keys?.length ? openings(keys, 0.2) : []; return [...seen.filter(q => !L.some(t => abs(t - q.t) <= 0.05)).map(q => `${who} calls at ${q.t.toFixed(2)} s with its beak shut`), ...L.filter(t => !seen.some(q => t > q.t - 0.05 && t < q.t + q.long + 0.05)).map(t => `${who} opens its beak at ${t.toFixed(2)} s and says nothing`)]; };
// Writes the file, always the same for the same calls → whether anything in it changed; if not, it stays untouched
export function save(all, file) { const s = text(all); if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') === s) return false; fs.writeFileSync(file, s); return true; }
const text = all => `{\n${Object.entries(all).map(([who, { keys }]) => `  ${JSON.stringify(who)}: ${JSON.stringify(keys)}`).join(',\n')}\n}\n`;

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const film = process.argv.slice(2).find(a => !a.startsWith('--')), file = beaksOf(film), all = await beaks(JSON.parse(fs.readFileSync(film, 'utf8')));
  for (const [who, { keys, seen }] of Object.entries(all)) { for (const q of seen) console.log(`${who} ${q.t.toFixed(2)} s: ${q.kind}, ${q.long.toFixed(2)} s long${q.fast ? ', the city runs fast' : ''}, ${q.far.toFixed(1)} m away, ${q.inside ? `in the picture, the bird ${(q.share * 100).toFixed(0)} percent of its width` : 'not in the picture'}`); console.log(`  ${JSON.stringify(keys)}`); }
  if (process.argv.includes('--write')) console.log(save(all, file) ? `tools/film/${path.basename(file)} written: now the route once more, so that the film knows it` : `tools/film/${path.basename(file)} says so already`);
}
