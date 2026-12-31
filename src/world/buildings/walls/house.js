// What the near walls need of one house: its bricks, its stucco, boards and shingles and its painted wood and iron (cut.js) and where its windows are, for the light that falls out of them. Runs in the helper and in Node.
import { build } from '../house.js';
import { openings } from '../openings.js';
import { styleOf } from '../style.js';
import { bricks, painted, plain } from './cut.js';

export function wallsOf(r) {
  const st = styleOf(r), g = build(r, 0), c = Math.cos(r.a), s = Math.sin(r.a), parts = { brick: r.gone ? null : bricks(g, r, st), trim: r.gone ? null : painted(g, r), plain: r.gone ? null : plain(g, r) }, panes = [];
  // the panes of rooms where people live or work: a corner, the way along and the height, all in the world; what decides whether a light is on (../lights.js)
  if (!r.gone) for (const w of openings(r)) { if (w.kind !== 'window' || w.y1 - w.y0 < 0.3) continue; const at = q => [r.o[0] + q[0] * c + q[1] * s, r.o[1] - q[0] * s + q[1] * c], a = at(w.a), b = at(w.b); panes.push({ p: [a[0], r.y + w.y0, a[1]], u: [b[0] - a[0], 0, b[1] - a[1]], h: w.y1 - w.y0, n: [w.n[0] * c + w.n[1] * s, 0, -w.n[0] * s + w.n[1] * c], seed: w.seed, late: w.late, cover: w.cover }); }
  return { parts, panes };
}
