import { DECK, IO } from './plan.js';
import { CRADLES } from './work.js';
import { bar, box, paint, rail, spin } from './parts.js';

// The platforms the painters hang from the tower, with their hoists, their paint and a rope that hangs down. Built in the helper (close.worker.js), in the frame of the south tower.
const ALU = 0xb3b5b0, STEEL = 0x77766f;
export const cradles = (G, L) => { for (const c of CRADLES) cradle(G, L, c); };
function cradle(G, L, { s, wide: w, t: [a, b], floor: y, top, wall, pots }) {
  const e2 = [1, -1]; paint(G, 0, 0.45, ALU);
  for (const e of e2) { bar(G, [s + e * (w / 2 - 0.02), y - 0.06, a], [s + e * (w / 2 - 0.02), y - 0.06, b], 0.045, 0.12); box(G, [s + e * w / 2 - 0.006, y, a], [s + e * w / 2 + 0.006, y + 0.15, b]); } for (const z of [a, b]) box(G, [s - w / 2, y - 0.12, z - 0.012], [s + w / 2, y + 0.15, z + 0.012]);
  paint(G, 1, 0.75, 0x8d8a80); box(G, [s - w / 2 + 0.02, y - 0.045, a + 0.02], [s + w / 2 - 0.02, y, b - 0.02]);
  L.use(ALU); const P = [[s + w / 2, y, a], [s - w / 2, y, a], [s - w / 2, y, b], [s + w / 2, y, b]]; rail(L, P, { at: [1.07, 0.56], r: 0.021, post: 0.021, gap: 1.2, h: 1.07 }); rail(L, [[s + w / 2, y, a], [s + w / 2, y, b]], { at: [0.72], r: 0.021, post: 0.021, gap: 1.2, h: 0.72, ends: false });
  // At each end a hoist that climbs its wire, a second wire that catches it, and a roller against the wall.
  for (const z of [a + 0.17, b - 0.17]) {
    paint(G, 2, 0.4, 0xc7a31c); box(G, [s - 0.13, y + 0.42, z - 0.1], [s + 0.13, y + 0.92, z + 0.1]); paint(G, 0, 0.4, STEEL); spin(G, [s - 0.13, y + 0.62, z], [-1, 0, 0], [[0, 0.085], [0.2, 0.085], [0.22, 0.07], [0.22, 0]], 14); box(G, [s - 0.09, y + 0.1, z - 0.06], [s + 0.09, y + 0.42, z + 0.06]);
    L.use(0x4c4a46); L.seg(s, y + 0.9, z, s, top, z, 0.0055); L.seg(s - 0.07, y + 0.9, z, s - 0.05, top, z, 0.0055); L.use(ALU); L.seg(s, y + 1.05, z, s, y + 1.75, z, 0.024); L.seg(s - 0.2, y + 1.07, z, s, y + 1.72, z, 0.014); L.seg(s + 0.2, y + 0.72, z, s, y + 1.72, z, 0.014);
    L.seg(s + w / 2, y + 0.3, z, wall - 0.09, y + 0.3, z, 0.016); paint(G, 0, 0.8, 0x2b2a28); spin(G, [wall - 0.09, y + 0.3, z - 0.05], [0, 0, 1], [[0, 0], [0, 0.085], [0.1, 0.085], [0.1, 0]], 14);
  }
  // Paint, a bucket that stands open, a rolled sheet, and a rope that hangs down.
  const pot = (x, z, h, r, col, lid) => { paint(G, 3, 0.5, col); spin(G, [x, y, z], [0, 1, 0], [[0, 0], [0, r * 0.9], [h, r], [h, r + 0.008], [h + 0.012, r + 0.008], [h + 0.012, 0]], 16); if (lid) { paint(G, 3, 0.35, lid); spin(G, [x, y + h + 0.01, z], [0, 1, 0], [[0, 0], [0, r - 0.012], [0.004, r - 0.012], [0.004, 0]], 16); } };
  const m = pots > 0 ? z => a + z : z => b - z; pot(s - 0.17, m(0.62), 0.36, 0.145, 0xd9d6cb); pot(s - 0.18, m(0.98), 0.36, 0.145, 0xd9d6cb, IO); pot(s - 0.2, m(b - a - 0.75), 0.2, 0.1, 0x8a8881, IO); paint(G, 4, 0.8, 0xc9c1ae); spin(G, [s - 0.24, y + 0.09, m(b - a - (pots > 0 ? 1.75 : 1)) - (pots > 0 ? 0 : 0.95)], [0, 0, 1], [[0, 0], [0, 0.085], [0.95, 0.085], [0.95, 0]], 10);
  L.use(0xb9a77d); for (const z of [b - 0.06]) L.path([[s - w / 2 - 0.02, y + 1.07, z], [s - w / 2 - 0.05, y + 0.2, z + 0.01], [s - w / 2 - 0.03, y - 2.6, z + 0.03], [s - w / 2 - 0.06, y - 5.2, z]], 0.008);
  // The rope each of them is hooked to as well, all the way up. Where there is no frame, two arms on the gallery carry the wires.
  L.use(0xb9a77d); L.path([[s - w / 2 - 0.1, top, a + 1.2], [s - w / 2 - 0.1, y - 3.4, a + 1.2]], 0.008); if (top < DECK) return;
  paint(G, 5, 0.5, 0x9a4a34); for (const z of [a + 0.17, b - 0.17]) { bar(G, [-3.62, top + 0.05, z], [s - 0.16, top + 0.05, z], 0.07, 0.1); box(G, [-3.78, top - 0.12, z - 0.12], [-3.6, top + 0.24, z + 0.12]); } bar(G, [s - w / 2 - 0.16, top + 0.13, a + 0.1], [s - w / 2 - 0.16, top + 0.13, b - 0.1], 0.06, 0.06); for (const z of [a + 0.17, b - 0.17]) bar(G, [s, top + 0.1, z], [s - w / 2 - 0.19, top + 0.1, z], 0.05, 0.06);
}
