// Peter Witt car from Milan at four levels: near (inside and out), across the street, down the road, a coloured shape far away.
import { Mesher } from '../../../kit.js';
import { TRUCK } from './milan.shape.js';
import { finishes } from './milan.look.js';
import { shell } from './milan.body.js';
import { leaf, KINDS, raised, lowered, hang } from './milan.doors.js';
import { ends } from './milan.ends.js';
import { canvas, gear, pole, ROPE } from './milan.roof.js';
import { truck, rolling, below } from './milan.truck.js';
import { room, cab } from './milan.inside.js';
import { marks, stickers } from './milan.marks.js';
import { middle, away } from './milan.far.js';
import { wheel } from './bogie.js';
import { lightField, applyLight } from './bake.js';
import { wear } from './wear.js';
import { PI, abs, wave, smooth, max } from './shape.js';
import { marks as rectangles } from '../rail.decals.js';
const pack = f => { const m = new Mesher(); f(m); return tidy(m); }, BOX = [[-1.36, 1.36], [0, 3.72], [-7.15, 7.15]]; let field = null;
// Triangles without area are left out
const tidy = m => { const P = m.pos, I = m.idx, o = []; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if (abs(uy * vz - uz * vy) + abs(uz * vx - ux * vz) + abs(ux * vy - uy * vx) > 1e-9) o.push(I[t], I[t + 1], I[t + 2]); } m.idx = o; return m; };
// Light that bounces around in the cabin: the field only knows the first bounce
const lift = (x, y, z) => (y > 0.76 && y < 3.19 && x > -1.1 && x < 1.1 && z > -6.6 && z < 6.58 ? 2.8 : 1);
// Dust and age (see wear.js). Plates: thick over the trucks and along the skirt, every panel a little different; white: grey along the sills; varnish: each board its own tone, bare and grey at the foot; iron: dust on top
const old = (m, F, seed = 0, k = 1) => wear(m, [
  [[F.low, F.post], (x, y, z) => { const s = x > 0 ? 7 : 0, truck = smooth(1 - abs(abs(z) - TRUCK) / 1.5), bow = abs(z) > 6.5 ? 0.4 : 1; /* the bumpers get wiped */ return [1 + 0.035 * wave(z * 0.62 + s, 2.5) + 0.02 * wave(z * 2.7, y * 4 + s), k * (0.05 + (0.24 + 0.14 * truck) * smooth((1.16 - y) / 0.42)) * bow * (0.8 + 0.45 * wave(z * 1.7 + s, y * 2.2))]; }],
  [[F.up], (x, y, z) => [1 + 0.018 * wave(z * 0.8 + x, 5), max(0, 0.13 * smooth((1.72 - y) / 0.09)) + 0.03 * smooth((y - 2.7) / 0.2)]],
  [[F.wood, F.kick], (x, y, z) => [1 + 0.17 * wave(y * 1.7 + seed * 3.1, z * 17 + seed) + 0.05 * wave(y * 5 + seed, z * 40), 0.26 * smooth((0.34 - y) / 0.34) + 0.05]],
  [[F.cast, F.coil, F.lid, F.under, F.beam, F.strap], (x, y, z, ny) => [1 + 0.12 * wave(z * 5, y * 7), y > 1 ? 0 : 0.10 + 0.32 * max(0, ny)]],
]);
export function build(lod, scheme = 'yellow') {
  const q = Math.min(1, lod), F = finishes(scheme), d = rectangles('milan');
  if (lod > 1) return { sections: [pack(m => old(lod > 2 ? away(m, F) : middle(m, F, d), F, 0, 0.45))], wheel: lod > 2 ? null : pack(m => wheel(m, 2, { w: 0.04 })), leaves: [], pole: lod > 2 ? null : pack(m => pole(m, 1, F, {})) };
  const D = { ...d, wharf: d.mwharf, reed: d.mreed, rack: d.mrack, cards: [0, 1, 2, 3, 4].map(i => d['card' + i]), uscita: d.mgo, uscita2: d.mway, exits: d.mexits, sostegni: d.mhold, safety: d.msafe, danger: d.mdanger, gauge: d.mgauge, mirror: d.mmirror, bell: d.mbell };
  const m = pack(m => { shell(m, q, F); ends(m, q, F, D); canvas(m, q, F); gear(m, q, F); for (const s of [-1, 1]) m.at({ p: [0, 0, s * TRUCK], r: [0, s < 0 ? PI : 0, 0] }, () => truck(m, q, F)); below(m, q, F); room(m, q, F, D); cab(m, q, D); marks(m, q, F, D); }); old(m, F);
  // leaves 0 to 3 front door, 4 to 7 middle door, 8 and 9 the step board shut and open, 10 to 13 rear door: like the front door, but with notices
  const one = (k, i) => pack(m => { leaf(k, q, F)(m); if (!q && i > 3) stickers(m, i % 10, F, D); old(m, F, i + 1); }), L = [...KINDS.map(one), pack(raised(q, F)), pack(lowered(q, F)), ...KINDS.slice(0, 4).map((k, i) => one(k, i + 10))], H = hang().flatMap(d => [...d.leaves, ...d.step]), at = i => H.find(l => l[0] === i)?.[1];
  field ??= lightField([m], BOX); applyLight(m, field, { lift, warm: 1 }); L.forEach((l, i) => { const a = at(i); if (a) applyLight(l, field, { at: a, lift, warm: 1 }); });
  return { sections: [m], wheel: pack(m => { rolling(m, q); for (let i = 0; i < m.count; i++) for (let k = 0; k < 3; k++) m.col[i * 4 + k] = Math.round(m.col[i * 4 + k] * 0.72); }), leaves: L, pole: pack(m => pole(m, q, F, { rope: ROPE })) };
}
