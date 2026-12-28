import { beam, cross, delta, edge, join, lane, mouth, plaza, posts, radius, slope, steps, terrace, toe, upper, west, yAt } from './china-plan.js';
import { benches } from './china-site.js';
import { bulb, charcoal, enamel, glaze, joint, lift, liftGlass, nickel, rail, roof, slab, steel, stone, strip } from './kit.js';

function paving(T) {
  const { G, F } = T, f = steps[0], a = lane[1], start = f.start, stop = toe(f);
  const point = t => [delta(t), cross(t, delta(t))], other = t => [a, cross(t, a)];
  G.use(0xb4ae9f, joint);
  slab(G, [[west, upper], ...mouth, point(start), other(start), [a, -1.45], [west, -1.45]], 39.89, plaza);
  for (let i = 1; i < f.n; i++) {
    const t = start + i * f.width;
    slab(G, [other(t - f.width), point(t - f.width), point(t), other(t)], 39.89, yAt(f, i));
  }
  slab(G, [other(stop), point(stop), [edge(join), join], [west, join], [west, 6.68], [a, 6.68]], 39.89, terrace);
  G.quad(west, terrace, 6.68, a, terrace, 6.68, a, plaza, -1.45, west, plaza, -1.45, 0, 0, 1.72, 8.13);
  G.quad(a, 39.89, 6.68, a, 39.89, -1.45, a, plaza, -1.45, a, terrace, 6.68);
  G.quad(west, 39.89, -1.45, west, 39.89, 6.68, west, terrace, 6.68, west, plaza, -1.45);
  G.quad(west, 39.89, -1.45, a, 39.89, -1.45, a, 39.89, 6.68, west, 39.89, 6.68);
  rail(T, [a, plaza, -1.42], [a, terrace, 6.68], 0.95);
  rail(T, [-1.17, plaza, -1.42], [-1.17, terrace, 6.68], 0.95);
  if (F) {
    F.use(0x6d675c, steel);
    for (let i = 0; i < f.n; i++) {
      const t = start + i * f.width, y = yAt(f, i) + 0.005;
      strip(F, [a, y, cross(t, a) - 0.042], [delta(t), y, cross(t, delta(t)) - 0.042], 0.039, 0.01);
    }
  }
}

// A red lattice, open in the middle of the day as in the 2023 survey.
// Two concentric fascia strips conceal the ends of the narrow slats.
function canopy(T) {
  const { ctx, G, F, W, line, place } = T, [x, z] = beam, sides = F ? 96 : 28;
  const vermilion = 0xad222a, strong = 0x8d1d23, lacquer = 0xc52e30;
  G.use(vermilion, enamel);
  for (const [u, v] of posts) {
    G.lathe(u, v, [[0.126, plaza], [0.126, 41.21], [0.097, 41.24], [0.097, 44.39]], F ? 20 : 7, { smooth: true });
    if (F) {
      F.use(0x6d1a20, enamel);
      F.cbox(u, 44.36, v, 0.29, 0.079, 0.31);
      F.use(0x8c7a69, steel);
      for (const dx of [-0.11, 0.11]) for (const dz of [-0.11, 0.11]) F.cbox(u + dx, 44.29, v + dz, 0.028, 0.048, 0.028);
    }
  }
  const band = (r, h, k, width) => G.lathe(x, z, [[r - width, h], [r, h], [r, k], [r - width, k], [r - width, h]], sides);
  band(radius, 44.19, 44.53, 0.095);
  G.use(lacquer, enamel);
  band(radius - 0.015, 44.595, 44.685, 0.084);
  G.use(strong, enamel);
  for (const u of [posts[0][0], posts[1][0]]) G.cbox(u, 44.59, z, 0.29, 0.34, 6.92);
  for (const v of [posts[0][1], -11.76, -7.38, posts[2][1]]) {
    const l = Math.sqrt(radius ** 2 - (v - z) ** 2) * 2;
    G.cbox(x, 44.58, v, l, 0.33, 0.27);
  }
  const n = F ? 55 : 17;
  G.use(vermilion, enamel);
  for (let i = 1; i <= n; i++) {
    const d = (2 * i / (n + 1) - 1) * (radius - 0.07), l = 2 * Math.sqrt((radius - 0.049) ** 2 - d * d);
    G.cbox(x + d, 44.47, z, F ? 0.093 : 0.31, 0.27, l);
  }
  if (F) {
    F.use(lacquer, enamel);
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI / 24;
      F.cbox(x + Math.cos(a) * (radius - 0.08), 44.56, z + Math.sin(a) * (radius - 0.08), 0.05, 0.16, 0.05);
    }
    F.use(0xddcbb4, bulb);
    W.use(0xdbad89);
    for (const u of [2.9, 8.2]) {
      line([u, 44.38, -12.48], [u, 44.38, -6.51], 0.01);
      for (const v of [-12.01, -9.51, -7]) F.cbox(u, 44.31, v, 0.16, 0.11, 0.23);
    }
  }
  ctx.flood(place.w(x, 44.25, z), place.w(x, 41.09, z), { cd: 550, wide: 1.02, tone: 1, reach: 6.8 });
}

// Seating occupies the small clusters of returns about 40 cm over the
// two terraces. The folded outlines are original approximations.
function seats({ G, F }) {
  benches.forEach(([x, z], i) => {
    const y = z < 0 ? plaza : terrace, n = F ? 12 : 6;
    const flower = (d, turn) => Array.from({ length: n }, (_, j) => {
      const a = 0.24 * i + turn - j * 2 * Math.PI / n, r = d * (j % 2 ? 0.72 : 1);
      return [x + Math.cos(a) * r, z + Math.sin(a) * r * 0.96];
    });
    const lip = flower(0.82, 0);
    G.use(0x292a2e, enamel);
    G.loft(flower(0.45, 0.23), y, lip, y + 0.41);
    G.use(0x44464a, stone);
    G.prism(lip, y + 0.41, y + 0.45);
  });
}

function bamboo({ G, F, W, line }) {
  // Long trough beside the western ramp. Give short trunks and branches
  // different angles, with plenty of open air between the lower stems.
  let k = 516;
  const random = () => (k = (Math.imul(1664525, k) + 1013904223) >>> 0) / 4294967296;
  const leaves = [0x445e32, 0x5a762f, 0x7a913b, 0x52632d, 0x98a458];
  for (let i = 0; i < 22; i++) {
    const z = -4.98 + i * 0.805, h = slope(z), tip = h + 1.99 + random() * 0.58;
    G.use(0xa8a396, stone);
    G.box(-1.65, h - 0.28, z - 0.404, -1.26, h + 0.41, z + 0.402);
    G.use(leaves[i % 4], stone);
    G.box(-1.57, h + 0.42, z - 0.404, -1.36, tip - (F ? 0.36 : 0.1), z + 0.402);
    if (!F) continue;
    W.use(0x666932);
    for (let f = 0; f < 5; f++) {
      const a = z - 0.36 + f * 0.15, b = a + (random() - 0.5) * 0.28, x = -1.36 + random() * 0.09;
      line([x, h + 0.41, a], [x, tip, b], 0.01);
      for (let r = 0; r < 5; r++) {
        const y = h + 0.64 + r / 4 * (tip - h - 0.59) + 0.09 * random(), dz = 0.23 * (r % 2 ? -1 : 1);
        line([x, y - 0.08, b], [x + 0.11, y + 0.02, b + dz], 0.004);
        for (let j = 0; j < 11; j++) {
          const X = x + 0.14 * random(), Z = b + dz * random(), d = 0.26 * (random() - 0.5), w = 0.02 + 0.032 * random();
          const Y = y + random() * 0.08, H = Y + 0.31 * (random() - 0.42);
          F.use(leaves[Math.floor(random() * leaves.length)], stone);
          const P = [X, Y, Z], Q = [X + 0.06, Y + w, Z + d * 0.32], R = [X + 0.12, H, Z + d];
          F.tri(...P, ...Q, ...R);
          F.tri(...R, ...Q, ...P);
        }
      }
    }
  }
}

// A stone kerb, narrow green glass edges and a stainless top rail.
// Clear portions of the parapet let the street be seen through it.
function rim(T) {
  const { G, F, W, line } = T, P = [[west, upper], ...mouth, [edge(join), join]];
  for (let j = 1; j < P.length; j++) {
    const a = P[j - 1], b = P[j], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.ceil(d / 1.38), y = j === P.length - 1 ? terrace : plaza;
    const m = (t, h) => [a[0] + (b[0] - a[0]) * t, h, a[1] + (b[1] - a[1]) * t];
    G.use(0x3a4242, steel);
    strip(G, m(0, y + 0.098), m(1, y + 0.098), 0.105, 0.196);
    W.use(nickel);
    const H = j === P.length - 1 ? 41.9 : 42.45;
    line(m(0, H), m(1, H), 0.036);
    if (F) {
      F.use(0x406564, glaze);
      strip(F, m(0, H - 0.043), m(1, H - 0.043), 0.029, 0.042);
      W.use(0x60817e);
      for (let i = 0; i <= n; i++) line(m(i / n, y + 0.09), m(i / n, H - 0.024), 0.009);
    }
  }
}

export function upperPlaza(T) {
  const { G, F } = T;
  paving(T);
  G.use(0x639c9b, glaze);
  G.box(-3.91, 41.04, -13.56, -0.402, 46.46, -5.43);
  G.use(charcoal, roof);
  G.box(-3.97, 46.46, -13.62, -0.28, 46.56, -5.37);
  liftGlass(T, -0.352, plaza, 46.46, -13.56, -5.43, true);
  for (const v of [-11.53, -7.59]) lift(G, F, v, -0.27, plaza, 2.6);
  canopy(T);
  seats(T);
  rim(T);
  bamboo(T);
}
