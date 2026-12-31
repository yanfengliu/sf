// Things of a morning, good enough for a camera ten centimetres away: what stands on a breakfast table and beside the stove. Builders like those in pieces.js: x to the right, y up, z to the front, metres.
import { M, byte } from './looks.js';
import { blend, tone } from './pen.js';

export const MORNING = {
  // A butcher's table: a thick top of upright maple blocks, four square legs, a rail with a drawer, a slatted shelf below.
  block(b) {
    const { pen, w, d, h, R } = b, X = w / 2, Z = d / 2, t = 0.068, e = 0.036, leg = (x, z) => pen.box(x - e, 0, z - e, x + e, h - t, z + e, { r: 0.004, skip: 'U', g: 1 });
    const n = pen.lod ? 1 : 12, W = w / n; for (let i = 0; i < n; i++) { pen.mat(M.WOOD, pen.lod ? '#ba966b' : blend('#c9a77c', '#a98258', R()), byte(R()), 70); pen.box(-X + W * i, h - t, -Z, -X + W * (i + 1), h, Z, { g: 2, u: R() * 7, skip: n > 1 ? (i ? 'L' : '') + (i < n - 1 ? 'R' : '') : '', r: 0 }); }
    pen.mat(M.PAINT, '#5f7a80', byte(R()), 90); for (const x of [-1, 1]) for (const z of [-1, 1]) leg(x * (X - 0.05), z * (Z - 0.05)); const y0 = h - t - 0.12, y1 = h - t; pen.box(-X + 0.086, y0, Z - 0.066, X - 0.086, y1, Z - 0.044, { skip: 'U' }).box(-X + 0.086, y0, -Z + 0.044, X - 0.086, y1, -Z + 0.066, { skip: 'U' }).box(-X + 0.044, y0, -Z + 0.086, -X + 0.066, y1, Z - 0.086, { skip: 'U' }).box(X - 0.066, y0, -Z + 0.086, X - 0.044, y1, Z - 0.086, { skip: 'U' });
    if (pen.lod < 2) { pen.mat(M.PAINT, tone('#5f7a80', 1.06), byte(R()), 90); pen.box(-0.2, y0 + 0.012, Z - 0.046, 0.2, y1 - 0.01, Z - 0.03, { r: 0.004, skip: 'B' }); pen.mat(M.METAL, '#8d7a4e', byte(R()), 60); pen.ball(0, (y0 + y1) / 2, Z - 0.016, 0.014, { n: 18 }); for (const z of [-Z + 0.05, Z - 0.05]) { pen.mat(M.PAINT, '#5f7a80', byte(R()), 90); pen.box(-X + 0.086, 0.17, z - 0.016, X - 0.086, 0.21, z + 0.016, { r: 0.003 }); } const k = pen.lod ? 4 : 9; for (let i = 0; i < k; i++) { const x = -X + 0.06 + (w - 0.12) * (i + 0.5) / k, q = (w - 0.12) / k * 0.42; pen.box(x - q, 0.21, -Z + 0.03, x + q, 0.226, Z - 0.03, { r: 0.002, g: 2 }); } }
    pen.block(-X, h - t, -Z, X, h, Z).block(-X + 0.03, 0.2, -Z + 0.03, X - 0.03, 0.225, Z - 0.03, 0.9);
  },
};
