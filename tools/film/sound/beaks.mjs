// The beak of a parrot that calls: how far it is open at which second, so that the picture moves with what one hears. Out of the same calls and the same course of the bill as the sound.
//   node tools/film/sound/beaks.mjs <film.json>    prints them as keys for pose.beak in the cast of the film (docs/work/film.md), and how large the bird is in the picture just then. The film file stays as it is.
import fs from 'node:fs'; import path from 'node:path';
import { sceneOf } from './scene.mjs'; import { calls } from './layers/calls.mjs';
const { max, round } = Math, EARLY = 0.05, LATE = 0.07; // it opens a little before one hears anything and is shut again a little after

export async function beaks(film) {
  const S = await sceneOf(film), all = {}; S.said = []; await calls(S);
  for (const q of S.said.sort((a, b) => a.t - b.t)) {
    if (!S.cast[q.who]?.path) continue; const m = S.lensAt(q.t + q.long / 2), p = S.bird(q.who)(q.t + q.long / 2).at, d = [0, 1, 2].map(k => p[k] - m[k]), [right, up, ahead] = [3, 6, 9].map(k => d[0] * m[k] + d[1] * m[k + 1] + d[2] * m[k + 2]), wide = 2 * ahead * 18 / S.lens(q.t); // metres the picture shows across at the bird
    const L = all[q.who] ??= { keys: [], seen: [] }, last = L.keys.at(-1), start = q.t - EARLY; if (last && last[0] > start - 0.04) L.keys.pop(); else L.keys.push([start, 0]);
    for (const u of [0.05, 0.2, 0.35, 0.5, 0.7, 0.9]) L.keys.push([q.t + u * q.long, q.mouth(u)]); L.keys.push([q.t + q.long + LATE, 0]);
    L.seen.push({ t: q.t, kind: q.kind, long: q.long, far: q.far, inside: ahead > 0 && Math.abs(right) < wide / 2 && Math.abs(up) < wide * 9 / 32, share: ahead > 0 ? 0.33 / max(0.1, wide) : 0 }); }
  for (const L of Object.values(all)) L.keys = L.keys.map(([t, v]) => [round(t * 1000) / 1000, round(v * 100) / 100]); return all;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const all = await beaks(JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))); for (const [who, { keys, seen }] of Object.entries(all)) { for (const q of seen) console.log(`// ${who} ${q.t.toFixed(2)} s: ${q.kind}, ${q.long.toFixed(2)} s long, ${q.far.toFixed(1)} m away, ${q.inside ? `in the picture, the bird ${(q.share * 100).toFixed(0)} percent of its width` : 'not in the picture'}`); console.log(`${who}: beak: ${JSON.stringify(keys)}`); }
}
