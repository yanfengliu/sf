import { STY, plain } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { boulder, dice } from '../../src/world/assets/landmarks/rocks.js';
import { BASIN, C, FAR, LIP, NEAR, PIERS, R, ROUND, at as w, slope, steps } from './yerba.plan.js';

// The waterfall of the Martin Luther King, Jr. Memorial: ten piers of rough granite, blocks hung between them, and the pool above spilling through the gaps. Place and heights by the laser scan of 2023; piers, blocks and boulders by eye after six photographs on Commons.
plain('yerbaWall', 'stone', { joint: [1.2, 0.6, 0.01, 0.5], weather: [0.25, 0.3, 0.1, 0] });
const ROUGH = 0x8f8d88, WET = 0x67686a, DARK = 0x17191b, PALE = 0xa29f97, STEEL = 0x74787a;

// The two pipes follow the sloping cheeks of each flight. Turn their
// ends down to the last post, clear of anyone walking around the landing.
function handrails(W) {
  for (const { line: [[x, z], [u, v]], wide, foot, head, n } of steps) {
    const length = Math.hypot(u - x, v - z), dx = (u - x) / length, dz = (v - z) / length;
    const first = foot + (head - foot) / n, count = Math.ceil(length / 1.38);
    for (const side of [-1, 1]) {
      const offset = side * (wide / 2 + 0.09);
      const point = (t, h) => [x + dx * t * length - dz * offset, first + (head - first) * t + h, z + dz * t * length + dx * offset];
      for (let j = 0; j <= count; j++) W.seg(...point(j / count, 0.02), ...point(j / count, 1.02), 0.024);
      W.path([point(0, 1.02), point(1, 1.02)], 0.025);
      W.path([point(0, 0.59), point(1, 0.59)], 0.016);
    }
  }
}

export default (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), W = ctx.thin(), P = frame(...C, R), rnd = dice(41); P(G); P(F);
  // one hewn block: its corners a little out of square, so that no two faces catch the light alike
  const block = (x0, x1, y0, y1, z0, z1, col, k = 0.035) => { const j = () => (rnd() - 0.5) * 2 * k, q = []; for (const y of [y0, y1]) for (const [x, z] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]) q.push([x + j(), y + (y === y1 ? j() * 2 : 0), z + j()]); G.use(col, { sty: STY.boulder, rough: 0.92, seed: (rnd() * 250) | 0 }); const f = (a, b, c, e) => G.quad(...q[a], ...q[b], ...q[c], ...q[e], 0, 0, 1, 1); f(0, 1, 5, 4); f(1, 2, 6, 5); f(3, 0, 4, 7); f(4, 5, 6, 7); };
  for (const [a, b, top, out, cut] of PIERS) { const s = (rnd() - 0.5) * 0.08; block(a + s, b + s, 9.6, cut, -1.5, out, ROUGH); block(a, b, cut, top, -1.5, out - 0.10 + 0.14 * rnd(), ROUGH); }
  // blocks hung between the piers, wet where the water runs over them; below them it falls free before a dark walk
  for (let i = 1; i < PIERS.length; i++) { const a = PIERS[i - 1][1] - 0.05, b = PIERS[i][0] + 0.05; block(a, b, 13.55 + 0.5 * rnd(), LIP - 0.01, -1.5, -0.05, WET, 0.015); }
  G.use(DARK, { sty: STY.yerbaWall, seed: 7 }); G.quad(-7.2, 9.6, -1.42, 7.2, 9.6, -1.42, 7.2, 14.2, -1.42, -7.2, 14.2, -1.42, 0, 0, 14.4, 4.6);
  // slabs and boulders in the basin
  const stones = [[-6.2, 1.6, 0.9, 0.28, 0.6, 0.3], [-4.1, 2.3, 1.2, 0.22, 0.7, -0.3], [-2.0, 1.7, 0.8, 0.35, 0.55, 0.9], [0.2, 2.6, 0.7, 0.36, 0.5, 0.2], [2.0, 1.8, 1.3, 0.2, 0.75, 0.5], [3.6, 2.9, 0.9, 0.26, 0.6, -0.6], [5.6, 1.7, 1.1, 0.4, 0.7, 0.1], [6.6, 3.0, 0.6, 0.34, 0.5, 1.1], [-5.4, 3.4, 0.55, 0.3, 0.45, 0.7]];
  stones.forEach(([x, z, a, b, c, rot], i) => boulder(G, x, BASIN - 0.02 + b * 0.35, z, a, b, c, { rot, seed: 60 + i, level: near ? 2 : 1, cuts: 12, col: i % 3 ? 0x9b988f : 0x86857f, dent: 0.08 }));
  // the round balconies: a drum under each, its underside in shade, and railings along edges and ramps
  const g = ctx.geo(); for (const [c, r, y] of [[FAR, ROUND[1], 14.8], [NEAR, ROUND[0], 14.2]]) { g.use(PALE, { sty: STY.concrete, seed: 9 }); g.lathe(c[0], c[1], [[r + 0.02, y - 0.62], [r + 0.10, y - 0.55], [r + 0.10, y + 0.10], [r - 0.08, y + 0.10]], 40); }
  W.use(STEEL); const fence = (pts, up = 1.06, posts = 1.5) => { const top = pts.map(([x, y, z]) => [x, y + up, z]); W.path(top, 0.024); W.path(pts.map(([x, y, z]) => [x, y + 0.14, z]), 0.014); let left = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]); let s = left; for (; s < l; s += posts) { const t = s / l, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; W.seg(x, y, z, x, y + up, z, 0.018); } left = s - l; } for (const h of [0.36, 0.58, 0.8]) W.path(pts.map(([x, y, z]) => [x, y + h, z]), 0.007); };
  const arc = (c, r, a0, a1, y, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [c[0] + Math.cos(a) * r, y, c[1] + Math.sin(a) * r]; });
  fence(arc(FAR, ROUND[1] - 0.05, 160, 345, 14.88)); fence(arc(NEAR, ROUND[0] - 0.05, 105, 300, 14.28)); const at = (s, o, y) => { const [x, z] = slope(s, o); return [x, y, z]; }; fence([at(1, -0.55, 17.06), at(35.5, -0.55, 17.06)], 0.9);
  ctx.put('yerba', G); ctx.put('yerba-rounds', g);
  if (near) { handrails(W); ctx.wires('yerba-rails', W, { round: true }); }
  // after dark: lamps in the basin shine up the piers
  for (const [a, b, top] of PIERS.filter((_, i) => i % 2)) { const x = (a + b) / 2; ctx.flood(w(x, BASIN + 0.25, 1.9), w(x, top - 1.6, 0.2), { cd: 210, tone: 0, wide: 0.75, reach: 11 }); }
};
