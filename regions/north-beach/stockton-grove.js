import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { dice, hedge, leaf } from '../golden-gate-park/garden.js';
import { plaza } from './stockton-plan.js';
import { beds, trees } from './stockton-site.js';

const metal = { sty: STY.metal, rough: 0.69 }, bark = { sty: STY.timber, rough: 0.96 };
const tau = 2 * Math.PI;
const colour = [0x587137, 0x536d32, 0x53682f, 0x627239, 0x687e38];

// Small trees in a regular grid, clipped underneath to leave headroom.
// Draw the undersides too. A seated visitor sees them from below.
function tree(G, F, T, x, z, i) {
  const random = dice(i + 7301), h = 3.45 + 0.37 * random(), r = 0.91 + 0.19 * random();
  const H = 0.91 + 0.33 * random(), base = plaza + h, tint = colour[i % colour.length];
  G.use(0x41443b, metal);
  G.cbox(x, plaza - 0.009, z, 0.82, 0.039, 0.82, 'b');
  G.use(shade(0x746251, 0.85 + 0.17 * Math.sin(i * 5)), bark);
  G.tube(x, plaza, z, x, base - 0.64, z, 0.103, 0.051, F ? 10 : 5);
  for (let j = 0; j < 3; j++) {
    const a = Math.PI * i / 7 + tau * j / 3, X = x + 0.39 * Math.sin(a), Z = z + 0.39 * Math.cos(a);
    G.tube(x, base - 1.67, z, X, base - 0.29, Z, 0.056, 0.029, F ? 7 : 3);
    if (!F) continue;
    F.use(0x705b43, bark);
    F.tube(x * 0.3 + X * 0.7, base - 0.67, z * 0.3 + Z * 0.7,
      X + 0.32 * Math.sin(a + 0.8), base - 0.23, Z + 0.32 * Math.cos(a + 0.8), 0.032, 0.018, 6);
  }
  const surface = (a, b, s) => {
    const D = (1 + (0.093 * Math.sin(5 * a + 3 * b + i) + 0.051 * Math.cos(8 * a - i)) * Math.cos(b) + 0.059 * Math.cos(5 * b - i)) * s;
    return [x + r * Math.cos(a) * Math.cos(b) * D, base + H * Math.sin(b) * D, z + r * Math.sin(a) * Math.cos(b) * D];
  };
  const body = (g, n, m, s) => {
    for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) {
      const p = (u, v) => surface(tau * u / n, Math.PI * (v / m - 0.5), s);
      const a = p(k, j), b = p(k, j + 1), c = p(k + 1, j + 1), d = p(k + 1, j);
      g.use(shade(tint, (0.49 + j / m * 0.66) * (g === T.mean ? 1.12 : 0.73)), { sty: STY.ggLeaf, rough: 0.96 });
      if (j + 1 < m) g.tri(...a, ...b, ...c);
      if (j) g.tri(...a, ...c, ...d);
    }
  };
  body(T.mean, 14, 6, 1.056);
  if (!F) return;
  body(T.dark, 13, 7, 0.922);
  for (let j = 0; j < 880; j++) {
    const a = tau * random(), b = Math.asin(random() * 2 - 1), v = random() * 2 - 1;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const l = 0.095 + 0.071 * random(), w = l * (0.48 + 0.23 * random());
    const u = Math.sqrt(1 - v * v);
    T.leaf.use(shade(tint, (0.73 + 0.75 * random()) * (0.9 + 0.27 * sb)), { sty: STY.ggLeaf, rough: 0.82 });
    leaf(T.leaf, ...surface(a, b, 0.918 + random() * 0.151), -sa * u - ca * sb * v, cb * v, ca * u - sa * sb * v,
      ca * cb, sb, sa * cb, l, w);
  }
  F.use(0x706f63, metal);
  for (let j = 0; j < 7; j++) {
    const u = x + 0.11 * (j - 3);
    F.cbox(u, plaza + 0.013, z, 0.039, 0.011, 0.73, 'b');
  }
  F.use(0xe1c798, { sty: STY.glass, ex: 6 });
  F.cyl(x + 0.23, z + 0.2, 0.062, plaza + 0.01, plaza + 0.023, 12);
}

export function grove(G, F, T) {
  trees.forEach(([x, z], i) => tree(G, F, T, x, z, i));
  beds.forEach(([a, b, x, z, y], i) => {
    const side = i < 2 ? 1 : -1, face = side === 1 ? z : b, first = i === 1 ? 25 : i === 4 ? 24.23 : plaza - 0.16;
    G.use(0x878d82, { sty: STY.stone, rough: 0.78 });
    G.box(a, first, b, x, y - 0.12, z, 'bt');
    G.use(0xb5b7aa, { sty: STY.concrete, rough: 0.76 });
    G.box(a - 0.014, y - 0.12, b - 0.016, x + 0.014, y, z + 0.016);
    G.use(0xc5b999, { sty: STY.glass, ex: 4 });
    G.cbox((x + a) / 2, y - 0.139, face + side * 0.004, x - a - 0.042, 0.029, 0.013);
    const wide = i < 2 ? 0.4 : 0.93;
    const v = face - side * (wide / 2 + 0.119);
    hedge(T, [[a + 0.19, v, y], [x - 0.19, v, y]], {
      wide, high: i < 2 ? 0.63 : 0.88, foot: 0.01, size: 0.115, slim: 0.63, many: 151, seed: 870 + i,
      wave: 0.05, turned: i < 2 ? 0.077 : 0.16, step: 0.24, side: [0x384725, 0x6a8040], top: [0x506630, 0x83944a],
    });
  });
}
