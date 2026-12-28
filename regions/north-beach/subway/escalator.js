import { run } from './flight.js';
import { bulb, charcoal, enamel, nickel, steel, strip } from './kit.js';

// The origin is at the first moving riser, x downhill. The running
// surface itself belongs to movingSteps and is shared by both versions.
export function escalator({ G, F, place, W, near }, f) {
  const H = f.y - 0.016, B = H - f.drop, stop = run(f.drop), a = -f.turn * Math.PI / 180;
  for (const g of [G, F]) if (g) g.at(f.x, 0, f.z, a);
  const wire = (x, y, z) => G.place(x, y, z);
  const comb = F ?? G;
  comb.use(0x7c7c78, steel);
  for (const [l, r, y] of [[f.top - 0.92, f.top + 0.003, H], [f.foot - 0.003, f.foot + 0.86, B]]) {
    comb.box(l, y - 0.17, f.left, r, y + 0.013, f.right);
    if (F) {
      W.use(0x50514f);
      for (let i = 1; i < 62; i++) {
        const z = f.left + (f.right - f.left) * i / 62;
        W.seg(...wire(l, y + 0.017, z), ...wire(r, y + 0.017, z), 0.0035);
      }
    }
  }
  for (const sign of [-1, 1]) {
    const z = sign < 0 ? f.left - 0.12 : f.right + 0.12, L = -1.05, R = f.foot + 0.35;
    const path = [[L, H], [0, H], [stop, B], [R, B]];
    // Side panels are vertical slices. The black handrail follows a
    // semicircle back under the landing at both ends of the band.
    G.use(0xa5a8a2, steel);
    for (let j = 0; j < path.length - 1; j++) {
      const [x, y] = path[j], [u, h] = path[j + 1];
      const p = z - 0.122, q = z + 0.122;
      G.quad(x, y - 0.26, q, u, h - 0.26, q, u, h + 0.95, q, x, y + 0.95, q);
      G.quad(u, h - 0.26, p, x, y - 0.26, p, x, y + 0.95, p, u, h + 0.95, p);
      G.quad(x, y + 0.95, q, u, h + 0.95, q, u, h + 0.95, p, x, y + 0.95, p);
      if (F) {
        F.use(0x474c4c, enamel);
        strip(F, [x, y + 0.1, z - sign * 0.122], [u, h + 0.1, z - sign * 0.122], 0.02, 0.08);
        F.use(0xc2dcdb, bulb);
        strip(F, [x, y + 0.88, z - sign * 0.126], [u, h + 0.88, z - sign * 0.126], 0.014, 0.019);
      }
    }
    const ends = near ? 15 : 4;
    const end = (x, y, s) => Array.from({ length: ends + 1 }, (_, k) => {
      const t = k / ends * Math.PI;
      return [x + s * Math.sin(t) * 0.44, y + 0.54 + 0.44 * Math.cos(t), z];
    });
    const P = [...end(L, H, -1).reverse(), [0, H + 0.98, z], [stop, B + 0.98, z], ...end(R, B, 1)];
    G.use(charcoal, enamel);
    for (let k = 1; k < P.length; k++) {
      if (k <= ends || k > P.length - ends - 1) {
        // A vertical tangent is safe with the cross-axis as the beam's up.
        G.beam(...P[k - 1], ...P[k], 0.061, 0.086, 0, 0, 1);
      } else strip(G, P[k - 1], P[k], 0.086, 0.061);
    }
    for (const [x, y] of [[L, H], [R, B]]) {
      G.use(nickel, steel);
      G.tube(x, y + 0.54, z - 0.12, x, y + 0.54, z + 0.12, 0.432, 0.432, near ? 28 : 6, true);
      G.box(x - 0.15, y - 0.04, z - 0.124, x + 0.15, y + 0.54, z + 0.124);
      if (F) {
        F.use(0x2c2e2f, enamel);
        F.cbox(x, y + 0.26, z, 0.86, 0.32, 0.22);
        F.use(f.down === (x === L) ? 0x48b188 : 0xd24831, bulb);
        F.cbox(x + (x === L ? -0.431 : 0.431), y + 0.28, z, 0.008, 0.035, 0.105);
      }
    }
  }
  place(G);
  if (F) place(F);
}
