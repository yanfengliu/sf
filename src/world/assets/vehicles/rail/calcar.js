// California Street cable car at four levels: near (inside and out), across the street, down the road, a coloured shape far away. One half is built and put in twice, the second time turned by half a turn.
import { Matrix4 } from 'three';
import { Mesher, KIND } from '../../../kit.js';
import { FIN as F, ROOM as I } from './calcar.look.js';

import { ends } from './calcar.ends.js';
import { roof } from './calcar.roof.js';
import { flankwall, doorwall, slider } from './calcar.body.js';
import { open, sill } from './calcar.open.js';
import { under, net, rolling } from './calcar.under.js';
import { inside } from './calcar.inside.js';
import { marks } from './calcar.marks.js';
import { middle, away } from './calcar.far.js';
import { wheel } from './bogie.js';
import { lightField, applyLight } from './bake.js';
import { wear } from './wear.js';
import { join, abs, max, wave, smooth } from './shape.js';
import { marks as rectangles } from '../rail.decals.js';
const TURN = new Matrix4().makeRotationY(Math.PI), BOX = [[-1.34, 1.34], [0, 3.42], [-4.76, 4.76]]; let field = null;
const tidy = m => { const P = m.pos, I = m.idx, o = []; for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if (abs(uy * vz - uz * vy) + abs(uz * vx - ux * vz) + abs(ux * vy - uy * vx) > 1e-9) o.push(I[t], I[t + 1], I[t + 2]); } m.idx = o; return m; }, pack = f => { const m = new Mesher(); f(m); return tidy(m); };
// The headlight burns in front only, the red lamps at both ends, as on car 58 at dusk
const twice = f => { const h = pack(f), m = new Mesher(); join(m, h); join(m, h, TURN); for (let i = 0; i < m.count; i++) { const y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], M = m.mat; if (M[i * 4 + 2] === KIND.LAMP && M[i * 4 + 1] === 5 && z > 4.3 && y > 0.8) M[i * 4 + 3] = 0; } return m; };
// Light that bounces between the wooden walls of the cabin, and a little under the roof of the open ends
const lift = (x, y, z) => (y < 0.77 || y > 3.06 || abs(x) > 1.1 ? 1 : abs(z) < 1.6 ? 2.6 : 1.5);
// Dust and age (see wear.js): enamel and varnish a little uneven, dust along the sill, steps trodden grey, iron with dust on top
const old = (m, k = 1) => wear(m, [
  [[F.maroon], (x, y, z) => [1 + 0.04 * wave(z * 0.9 + x * 1.7, y * 2.2), k * (0.03 + 0.10 * smooth((1.02 - y) / 0.26))]],
  [[F.blue, F.strap], (x, y, z) => [1 + 0.03 * wave(z * 1.2 + x, y * 4), k * (0.05 + 0.24 * smooth((0.88 - y) / 0.26) * (0.8 + 0.4 * wave(z * 1.9, x)))]],
  [[F.white], (x, y, z) => [1 + 0.015 * wave(z * 1.3 + x, y * 3), k * (0.02 + (y > 1.5 ? 0.14 * smooth((1.68 - y) / 0.09) : 0.05))]],
  [[F.ochre, F.ochre2], (x, y, z) => [1 + 0.05 * wave(y * 1.9 + x * 3.1, z * 2.3 + x), k * (0.03 + 0.14 * smooth((1.0 - y) / 0.25))]],
  [[F.seat], (x, y, z) => [1 + 0.07 * wave(y * 21 + x * 17, z * 0.8) + 0.03 * wave(z * 9, y * 30), 0.02]],
  [[F.pit], (x, y, z) => [1 + 0.10 * wave(y * 8.7, z * 0.7), 0.10 * smooth((1.1 - y) / 0.35)]],
  [[F.edge, F.riser, F.fender], (x, y, z, ny) => [1 + 0.06 * wave(z * 2.3 + x * 3, y * 11), 0.12 + 0.16 * smooth(0.5 + 0.5 * wave(z * 3.1 + x * 4, y * 5)) + 0.10 * max(0, ny)]],
  [[F.tread, F.floor, F.mat], (x, y, z) => [1 + 0.12 * wave(z * 1.9 + x, x * 7), 0.10 + 0.16 * smooth(0.5 + 0.5 * wave(z * 1.4, x * 5))]],
  [[F.deck, F.canvas], (x, y, z) => [1 + 0.07 * wave(x * 2.1 + z * 0.7, z * 1.3) + 0.04 * wave(x * 8, z * 7), 0]],
  [[F.cast, F.beam, F.coil, F.under, F.iron, F.wire, F.pine, F.bumper], (x, y, z, ny) => [1 + 0.10 * wave(z * 5, y * 7 + x), y > 0.8 ? 0 : 0.10 + 0.30 * max(0, ny)]],
]);
export function build(lod) {
  const q = Math.min(1, lod), d = rectangles('calcar'); if (lod > 1) return { sections: [old(twice(h => (lod > 2 ? away(h, F) : middle(h, F, d))), 0.7)], wheel: lod > 2 ? null : pack(m => wheel(m, 2, { r: 0.28, w: 0.036 })), leaves: [], pole: null };
  const D = { ...d, cards: [0, 1, 2, 3, 4].map(i => d['card' + i]) }, m = old(twice(h => { ends(h, q, F, D); roof(h, q, F); flankwall(h, q, F); doorwall(h, q, F); slider(h, q, F, I); open(h, q, F); sill(h, q, F); under(h, q, F); net(h, q, F); inside(h, q, F, D, I); marks(h, q, F, D, I); }));
  field ??= lightField([m], BOX); applyLight(m, field, { lift, warm: 1 });
  return { sections: [m], wheel: pack(w => rolling(w, q)), leaves: [], pole: null };
}
