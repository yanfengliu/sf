// The woodwork of the film's flat (lombard/joinery.js): every piece keeps to the room it was given, so that doors turn and the lens gets through; every corner looks somewhere; and the dark behind a bookcase does not reach out beside it. node tools/bake/interiors/check-joinery.mjs
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { cell, place } from '../../../src/world/interiors/cell.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { joinery } from '../../../src/world/interiors/lombard/joinery.js';
import { Pen } from '../../../src/world/interiors/pen.js';

const WHITE = { trim: { col: '#eae3d3', old: joinery.old }, door: { col: '#eae3d3' } }, said = [];
// Draws one piece and says how far it reaches and how many corners it has.
const drawn = (name, most, f) => {
  const pen = new Pen(0); pen.mat(1, '#eae3d3', 0, 0, 0); f(pen); assert.ok(pen.n > 100 && pen.n < most, `${name}: ${pen.n} corners, at most ${most} allowed`); const a = [9, 9, 9], b = [-9, -9, -9];
  for (let v = 0; v < pen.n; v++) { const n = pen.nor.subarray(v * 3, v * 3 + 3), l = Math.hypot(...n); assert.ok(l > 0.98 && l < 1.02, `${name}: corner ${v} looks nowhere (${[...n].join()})`); for (let i = 0; i < 3; i++) { const p = pen.pos[v * 3 + i]; assert.ok(Number.isFinite(p), `${name}: corner ${v} is nowhere`); a[i] = Math.min(a[i], p); b[i] = Math.max(b[i], p); } }
  said.push(`${name} ${pen.n}`); return { a, b };
};
const within = (name, { a, b }, lo, hi) => { for (let i = 0; i < 3; i++) assert.ok(a[i] > lo[i] - 1e-5 && b[i] < hi[i] + 1e-5, `${name} reaches from ${a.map(v => v.toFixed(4))} to ${b.map(v => v.toFixed(4))}, allowed ${lo} to ${hi}`); };

// The frame of a doorway 0.9 m wide: 27 mm before the wall, 45 mm at its head, 31 mm into the opening with the stop, and not a hair beyond the middle of the wall that is not the stop's.
for (const stop of [false, true]) within('frame', drawn('frame', 26000, pen => joinery.frame(pen, { a: 1, c: 1.9, L: 0.885, R: 2.015, y1: 2.05, half: 0.062, j: 0.02, cw: 0.115, cap: 0.12, seed: 0.3, stop })), [0.885 - 0.0205, 0, -0.0641], [2.015 + 0.0205, 2.05 + 0.1461, 0.0451]);
// Board at the foot and panels of a wall of 2.4 m: 32 mm and 34 mm deep, their ends cut to fit a corner.
const wall = { l: 2.4, k0: 1, k1: -1, B: 0.19, seed: 0.6, free: () => [[0, 2.4]] }; within('foot', drawn('foot', 20000, pen => joinery.foot(pen, wall)), [0, 0, 0], [2.4 + 0.033, 0.1952, 0.0321]);
within('panels', drawn('panels', 24000, pen => joinery.panels(pen, { ...wall, h: 0.98, low: () => 99, near: [[0.5, 0.9]] })), [0, 0.19, 0], [2.4 + 0.035, 0.9801, 0.0345]);
// A glazed leaf: 36 mm thick, plate and knob 60 mm before its faces, hinges 10 mm beside its edge.
for (const no of [0, 1]) within('leaf', drawn('leaf', 32000, pen => joinery.leaf(pen, 0.72, 2.02, WHITE, 0.4, { pin: 0.021, no })), [-0.0095, -0.0001, -0.0786], [0.7266, 2.0201, 0.0786]);
// Nobody gets another door because of it: the same call draws the same corners.
{ const two = [0, 1].map(() => { const pen = new Pen(0); joinery.leaf(pen, 0.72, 2.02, WHITE, 0.4, {}); return pen; }); assert.deepEqual(two[0].pos.slice(0, two[0].n * 3), two[1].pos.slice(0, two[1].n * 3)); assert.deepEqual(two[0].col.slice(0, two[0].n * 4), two[1].col.slice(0, two[1].n * 4)); }

// Living room: the bookcase beside the glass doors (its front at x 4.552, plan metres) leaves the panel next to it in the light of the windows right up to its edge, and keeps it from what lies behind.
const r = records()[77], L = layout(r, openings(r), facts()[77]), c = cell(L, 9), o = place(L.P, 0, 0), ex = place(L.P, 1000, 0).map((v, i) => v - o[i]), ez = place(L.P, 0, 1000).map((v, i) => v - o[i]), y0 = r.y + L.P.zones[9].y, case_ = L.F.pieces.filter(p => p.room === 9 && p.kind === 'flatshelf').reduce((a, p) => (Math.hypot(p.at[0] - 4702, p.at[1] - 5884) < Math.hypot(a.at[0] - 4702, a.at[1] - 5884) ? p : a)), edge = (case_.at[0] - case_.d / 2) / 1000, end = Math.max(...L.W.get(9).segs.flatMap(s => [s.a[1], s.b[1]])) / 1000;
let lit = 0, dark = 0; for (let v = 0; v < c.n; v++) { const dx = c.position[v * 3] - o[0], dz = c.position[v * 3 + 2] - o[1], x = dx * ex[0] + dz * ex[1], z = end - dx * ez[0] - dz * ez[1], y = c.position[v * 3 + 1] - y0; if (z < 0.001 || z > 0.013 || y < 0.3 || y > 0.9 || Math.abs(x - edge) > 0.05 || c.aN[v * 4] * ez[0] + c.aN[v * 4 + 2] * ez[1] > -120) continue; // those that look into the room
  const sees = Math.max(...c.aVis.subarray(v * 4, v * 4 + 4)); if (x < edge - 0.002) { assert.ok(sees > 60, `beside the bookcase (x ${x.toFixed(3)}, ${y.toFixed(2)} m up) it is dark`); lit++; } else if (x > edge + 0.01) { assert.ok(sees < 100, `behind the bookcase (x ${x.toFixed(3)}) it is light`); dark++; } }
assert.ok(lit > 20 && dark > 5, `${lit} corners beside the bookcase, ${dark} behind it`);
console.log(`Woodwork of the flat: ${said.join(', ')} corners; the panel beside the bookcase is in the light (${lit} corners), behind it is dark (${dark}): passed.`);
