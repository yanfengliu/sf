import { STY } from '../../src/world/assets/landmarks/styles.js';
import '../../src/world/assets/landmarks/kit.js';

// Peace Pagoda in Japantown. Heights and radii of the roofs from the laser scan, everything below them from photographs (data/raw/photos/landmarks/pagoda).
// Twelve radial fins carry five round roofs; under every roof twelve beams run out to the rim and end in a pair of blocks. On top nine rings, a flame and a ball.
const G0 = 46.95, FOOT = 48.2, N = 12, TAU = Math.PI * 2, WHITE = 0xd9d4c4, SOFFIT = 0xcfc9b8, COPPER = 0x868b78, STEP = 0x4b4a49, STONE = 0x8d8b84, GOLD = 0xb07a2c, BRONZE = 0x5f7567;
// Upper side of each roof from the rim inward [r, y], how far out the fins below it reach.
const ROOFS = [
  { p: [[7.35, 51.8], [6.5, 51.87], [5.5, 52.07], [5, 52.19], [4.2, 52.48], [3.5, 52.88], [2.95, 53.36], [2.68, 53.68]], fin: 2.66 },
  { p: [[6.75, 55.38], [6, 55.44], [5, 55.68], [4.5, 55.8], [3.8, 56.05], [3.2, 56.4], [2.75, 56.8], [2.52, 57.1]], fin: 2.5 },
  { p: [[6.2, 58.66], [5.5, 58.77], [4.5, 59.02], [4, 59.14], [3.4, 59.4], [2.9, 59.74], [2.55, 60.08], [2.38, 60.32]], fin: 2.36 },
  { p: [[5.85, 61.93], [5, 62.03], [4.5, 62.16], [4, 62.33], [3.4, 62.6], [2.8, 62.98], [2.45, 63.3], [2.24, 63.56]], fin: 2.22 },
  { p: [[5.45, 65.33], [4.5, 65.48], [3.5, 65.8], [2.5, 66.17], [1.5, 66.58], [1.05, 66.82]], fin: 2.08 }];

export default (ctx, near) => {
  const G = ctx.geo(), [X, Z] = [-896.6, 1828.35], turn = k => G.at(X, 0, Z, -k * TAU / N), seg = near ? 72 : 24, soffit = (r, p) => { for (let i = 0; i + 1 < p.length; i++) { const [a, ya] = p[i], [b, yb] = p[i + 1]; if (r <= a && r >= b) return ya + (yb - ya) * (a - r) / (a - b) - 0.17; } return p.at(-1)[1] - 0.17; };
  G.at(X, 0, Z);
  // Terrace of three steps and the dark twelve-sided foot.
  G.use(STONE, { sty: STY.stone, rough: 0.9 }); for (const [r, y] of [[11.3, 46.62], [10.95, 46.8], [10.6, 46.98]]) G.lathe(0, 0, [[r, 46.2], [r, y], [0, y]], seg);
  G.use(STEP, { sty: STY.stone, rough: 0.8 }); for (const [r, y] of [[5.5, 47.4], [4.95, 47.82], [4.35, FOOT]]) G.lathe(0, 0, [[r, 46.9], [r, y], [0, y]], N, { a0: Math.PI / N, a1: TAU + Math.PI / N });
  ROOFS.forEach(({ p: full, fin }, i) => {
    const p = near ? full : full.filter((_, j) => j % 2 === 0 || j === full.length - 1), [R, Y] = p[0], [q, top] = p.at(-1), y0 = i ? ROOFS[i - 1].p.at(-1)[1] - 0.3 : FOOT, last = i === 4;
    // Copper with a seam over every second half beam, the white rim, the soffit and the collar at the foot of the next storey.
    G.use(COPPER, { sty: STY.patina, rough: 0.6, seed: i }); G.lathe(0, 0, p, seg, { smooth: true });
    G.use(WHITE, { sty: STY.paint, rough: 0.75 }); G.lathe(0, 0, [[R - 0.02, Y - 0.17], [R + 0.02, Y - 0.17], [R + 0.02, Y + 0.015], [R - 0.1, Y + 0.02]], seg);
    G.use(SOFFIT, { sty: STY.concrete, rough: 0.9, ao: 0.8 }); G.lathe(0, 0, [...p.filter(([r]) => r > 1.4)].reverse().map(([r, y]) => [r, y - 0.17]), seg);
    if (!last) { G.use(WHITE, { sty: STY.paint, rough: 0.75 }); G.lathe(0, 0, [[q + 0.06, top - 0.12], [q + 0.06, top + 0.16], [q - 0.35, top + 0.16]], seg); }
    for (let k = 0; k < N; k++) { turn(k);
      // A fin: a plate standing on edge, white in front and at its sides, with the knee that carries the beam.
      const o = 1.62 - i * 0.1, w = 0.19 - i * 0.008, yb = soffit(fin, p) - 0.42; G.use(WHITE, { sty: STY.paint, rough: 0.78, seed: 3 + k }); G.box(o, y0, -w, fin, yb + 0.5, w, 'bt');
      const B = [[fin - 0.05, yb - 0.55, yb + 0.55], [fin + 0.75, soffit(fin + 0.75, p) - 0.38, soffit(fin + 0.75, p)], [(fin + R) / 2 + 0.3, soffit((fin + R) / 2 + 0.3, p) - 0.29, soffit((fin + R) / 2 + 0.3, p)], [R - 0.12, Y - 0.36, Y - 0.17]]; if (!near) B.splice(2, 1); // the beam from below: distance, lower and upper edge
      for (let j = 0; j + 1 < B.length; j++) { const [a, l0, u0] = B[j], [b, l1, u1] = B[j + 1], s = w * 0.86; for (const z of [s, -s]) z > 0 ? G.quad(a, l0, z, b, l1, z, b, u1, z, a, u0, z, a, l0, b, u0) : G.quad(b, l1, z, a, l0, z, a, u0, z, b, u1, z, b, l0, a, u0); G.quad(a, l0, -s, b, l1, -s, b, l1, s, a, l0, s, a, 0, b, 2 * s); }
      if (near) for (const z of [-0.15, 0.15]) G.cbox(R - 0.02, Y - 0.17, z, 0.36, 0.36, 0.15); else G.cbox(R, Y - 0.17, 0, 0.32, 0.36, 0.42, 'l');
      if (near) { // the ring of short beams between the long ones, and the seams of the copper above
        const a = TAU / N / 2, c = Math.cos(a), r = (fin + R) / 2 - 0.35, y = soffit(r, p); G.at(X, 0, Z, -(k + 0.5) * TAU / N); G.use(WHITE, { sty: STY.paint, rough: 0.78 }); const h = r * Math.sin(a); G.box(r * c - 0.09, y - 0.24, -h, r * c + 0.09, y + 0.1, h, 'tlrfk'); G.quad(r * c - 0.09, y - 0.24, -h, r * c - 0.09, y - 0.24, h, r * c - 0.09, y + 0.1, h, r * c - 0.09, y + 0.1, -h); G.quad(r * c + 0.09, y - 0.24, h, r * c + 0.09, y - 0.24, -h, r * c + 0.09, y + 0.1, -h, r * c + 0.09, y + 0.1, h);
      } }
    G.at(X, 0, Z);
  });
  // The spire: a bowl, nine rings round a mast, the flame of four cut plates, two balls.
  G.at(X, 0, Z).use(BRONZE, { sty: STY.patina, rough: 0.6 }); G.lathe(0, 0, [[1.1, 66.6], [1.1, 67.05], [0.98, 67.1], [0.98, 67.25], [0.86, 67.55], [0.62, 67.72], [0.62, 67.85], [0.92, 68.1], [0.5, 68.14], [0.24, 68.2]], near ? 28 : 12, { smooth: false }); G.cyl(0, 0, 0.16, 68.1, 73.7, near ? 12 : 6);
  for (let i = 0; i < 9; i++) { const y = 68.62 + i * 0.585, r = 0.86 - i * 0.021; G.lathe(0, 0, near ? [[r - 0.3, y - 0.04], [r - 0.06, y - 0.1], [r, y], [r - 0.02, y + 0.12], [r - 0.12, y + 0.17], [r - 0.3, y + 0.12]] : [[r - 0.2, y - 0.08], [r, y], [r - 0.2, y + 0.15]], near ? 28 : 10, { smooth: near }); if (near) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; G.beam(0, y + 0.03, 0, Math.cos(a) * (r - 0.25), y + 0.03, Math.sin(a) * (r - 0.25), 0.07); } }
  G.use(GOLD, { sty: STY.metal, rough: 0.4 }); const flame = [[0.1, 73.75], [0.5, 74.05], [0.66, 74.45], [0.7, 74.95], [0.55, 75.35], [0.6, 75.62], [0.42, 75.5], [0.4, 75.85], [0.22, 75.72], [0.12, 76.2], [0, 76.2]];
  for (let k = 0; k < 4; k++) { G.at(X, 0, Z, k * Math.PI / 2); for (let i = 0; i + 1 < flame.length; i++) { const [a, ya] = flame[i], [b, yb] = flame[i + 1]; for (const z of [0.03, -0.03]) z > 0 ? G.quad(0, ya, z, a, ya, z, b, yb, z, 0, yb, z) : G.quad(a, ya, z, 0, ya, z, 0, yb, z, b, yb, z); } }
  G.at(X, 0, Z); G.cyl(0, 0, 0.07, 73.7, 77.1, near ? 8 : 5); const ball = (y, r, n) => { const P = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; P.push([Math.max(0, r * Math.cos(a)), y + r * Math.sin(a)]); } G.lathe(0, 0, P, near ? 20 : 8, { smooth: true }); }; ball(77.3, 0.3, near ? 10 : 4);
  ctx.put('peace pagoda', G);
  if (near) { // seams of the copper roofs, conduit and floodlights
    const F = ctx.geo(), S = 48; ROOFS.forEach(({ p }, i) => { F.use(COPPER, { sty: STY.patina, rough: 0.6, seed: i }); for (let k = 0; k < S; k++) { F.at(X, 0, Z, -(k + 0.5) * TAU / S); for (let j = 0; j + 1 < p.length; j++) F.beam(p[j][0], p[j][1] + 0.01, 0, p[j + 1][0], p[j + 1][1] + 0.01, 0, 0.045, 0.07); } }); { const s8 = v => v << 24 >> 24; for (let i = 0; i < F.n; i++) { const n = F.N[i], x = s8(n & 255) * 0.5, y = s8(n >> 8 & 255) * 0.5 + 108, z = s8(n >> 16 & 255) * 0.5, l = 127 / Math.hypot(x, y, z); F.N[i] = (Math.round(x * l) & 255 | (Math.round(y * l) & 255) << 8 | (Math.round(z * l) & 255) << 16 | 127 << 24) >>> 0; } } // tilted upwards, so that the floodlights under a roof do not light the seams on top of it
    ctx.put('peace pagoda seams', F, { feature: 0.12 });
    const L = ctx.geo(); L.use(0x9aa0a6, { sty: STY.metal, rough: 0.5 }); for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) { L.at(X, 0, Z, -(k + 0.5) * Math.PI / 2 - TAU / N / 2); const y = i ? ROOFS[i - 1].p.at(-1)[1] + 0.45 : FOOT + 0.35, r = ROOFS[i].fin + 0.28; L.cbox(r, y, 0, 0.22, 0.26, 0.34); L.box(r - 0.03, y - 0.45, -0.03, r + 0.03, y - 0.1, 0.03); } L.at(X, 0, Z); L.use(0x26211c, { sty: STY.metal, rough: 0.5 }); G.at(0, 0, 0); ctx.put('peace pagoda lamps', L, { feature: 0.25 });
  }
  // At night every roof is lit from below.
  for (let i = 0; i < 5; i++) { const y = i ? ROOFS[i - 1].p.at(-1)[1] + 0.6 : FOOT + 0.7; for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2 + TAU / N / 2, r = ROOFS[i].fin + 0.35; ctx.flood([X + Math.cos(a) * r, y, Z + Math.sin(a) * r], [X + Math.cos(a) * (r + 1.7), ROOFS[i].p[0][1], Z + Math.sin(a) * (r + 1.7)], { cd: 420, tone: 1, wide: 1.6, reach: 8 }); } }
  ctx.flood([X + 7.6, 53.2, Z], [X, 71, Z], { cd: 5000, tone: 1, wide: 0.2, reach: 26 });
};
