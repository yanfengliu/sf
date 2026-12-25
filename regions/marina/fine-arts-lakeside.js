import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { KERB, LAKESIDE, W } from './palace-plan.js';
import { away, length, pieces, skin, walk, wave } from './palace-shore.js';
import { clump, dice, gunnera, mix, papyrus, settle } from './plants.js';

// The side of Baker Street of the lagoon of the Palace of Fine Arts: sedges between the wall in the water and the path, giant rhubarb (gunnera), papyrus.
// Places: palace-plan.js. Shapes and colours: photographs (notes.md). The bank lies 2.0 to 2.2 m high (laser scan of 2023), the water at 1.64 m.
const TAU = 2 * Math.PI, { cos, sin, min, max, floor, round } = Math, PARTS = 4;
// x, z, height of the ground, width, height, number of leaves or stems
const RHUBARB = [[-42.6, 107.2, 2.12, 1.7, 1.75, 22], [-38.8, 105.4, 2.14, 1.4, 1.6, 17], [-101, 93, 2.1, 1.2, 1.4, 13], [-69.4, 111.9, 2.3, 1.4, 1.5, 15], [-13.2, 104.6, 2.12, 1.2, 1.5, 13], [-11, 108.6, 2.12, 1.1, 1.4, 11], [-37.6, -8.6, 2.4, 1.5, 1.6, 16], [37.4, -5, 2.4, 1.3, 1.6, 13], [-39.4, 6.8, 2.35, 1.2, 1.5, 11]], REEDS = [[-30.4, 101, 1.5, 48], [-25.6, 99.3, 1.3, 40], [-66.8, 104.4, 1, 26], [57.6, 102.4, 1, 24]];
const GOLD = [0x4f5c28, 0x7f843d, 0xb0a25c], RUST = [0x5c4a2a, 0x86613a, 0xa87c48], DEW = [0x4c6030, 0x75894a, 0x9aa766];
const LAWN = (x, z) => x > -41 && x < -9 && z < 111, rusty = x => x < -44 && x > -62; // the small peninsula where grass comes down to the wall; the bay with the two benches

function sedges(Gs) {
  const R = dice(23), L = length(KERB); let c = 0;
  walk(KERB, 0.6, (x, z, nx, nz, s) => {
    const G = Gs[min(PARTS - 1, floor(s / L * PARTS))], put = (o, q) => { const j = 0.22 * (R() - 0.5), [X, Z] = W(x + nx * o + nz * j, z + nz * o - nx * j); clump(G, R, X, Z, 2.1, q); };
    if (LAWN(x, z)) { if (R() < 0.75) put(0.45 + 0.4 * R(), { high: 0.62, wide: 0.8, n: 46, thick: 0.006, cols: R() < 0.7 ? GOLD : DEW }); return; }
    const room = away(LAKESIDE, x, z); if (room < 0.62 || room > 4.5) return; const n = max(1, round((min(room, 2.4) - 0.35) / 0.62));
    for (let i = 0; i < n; i++) if (R() < 0.94) put(0.42 + i * 0.62 + 0.14 * R(), rusty(x) ? { high: 0.5, wide: 0.95, n: 46, thick: 0.0052, cols: RUST, bow: 0.95 } : { high: 0.62 + 0.22 * sin(x * 0.2) ** 2, wide: 1.15, n: 52, thick: 0.0064, cols: (c++ % 7) < 6 ? GOLD : DEW, bow: 0.85 });
  });
}
// The same plants from afar.
function rows(step) {
  const L = []; walk(KERB, step, (x, z, nx, nz, s) => {
    const lawn = LAWN(x, z), room = lawn ? 1.3 : away(LAKESIDE, x, z); if (room < 0.62 || room > 4.5) { L.push(null); return; }
    const rust = rusty(x), h = (lawn ? 0.36 : rust ? 0.34 : 0.55 + 0.26 * sin(x * 0.2) ** 2) * (0.9 + 0.24 * wave(s * 1.3, s * 0.7)), b = min(2.4, room + 0.12), a = lawn ? 0.1 : -0.02, col = mix(...(rust ? [0x7a5732, 0x946c40] : [0x73793a, 0x908f49]), wave(s, s * 0.37)), y = 2.08;
    L.push([[a, -0.2, 0.5], [a + 0.12, h * 0.82, 0.85], [(a + b) / 2, h, 1], [b - 0.1, h * 0.82, 0.85], [b, -0.2, 0.5]].map(([o, k, l]) => [x + nx * o, z + nz * o, y + k, shade(col, l), l]));
  }); return L;
}
function domes(G) {
  const dome = (x, z, y, r, h, a, b, n) => { const T = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU, q = 0.92 + 0.12 * sin(t * 3 + x); T.push([[1, -0.1, 0.55], [1.02, 0.5, 0.85], [0.72, 0.86, 1], [0, 1, 1]].map(([k, u, l], j) => [x + r * q * k * cos(t), z + r * q * k * sin(t), y + h * u, mix(a, b, wave(i * 2.1 + j, j * 1.7)), l])); } skin(G, T); };
  for (const [x, z, y, w, h] of RHUBARB) dome(x, z, y, w + 0.4, h * 1.02, 0x3a5a28, 0x5f8437, 9); for (const [x, z, w] of REEDS) dome(x, z, 1.9, w + 0.32, 1.8, 0x6a7a38, 0x8a8c48, 8);
}

export default (ctx, near) => {
  const put = (name, G, o) => ctx.put(name, settle(G), o);
  const S = rows(2.6), D = ctx.geo(); domes(D); if (!near) { const M = ctx.geo(); for (const Q of pieces(S, PARTS)) skin(M, Q); put('sedges from afar', M); put('gunnera and papyrus from afar', D); return; }
  const C = ctx.geo(), R = dice(3), P = Array.from({ length: PARTS }, () => ctx.geo()); for (const [x, z, y, ...o] of RHUBARB) { const [X, Z] = W(x, z); gunnera(C, R, X, Z, y, ...o); } for (const [x, z, w, n] of REEDS) { const [X, Z] = W(x, z); papyrus(C, R, X, Z, 2.0, w, n); } sedges(P);
  P.forEach((G, i) => { const M = ctx.geo(); skin(M, pieces(S, PARTS)[i]); put('sedges from afar ' + i, M, { until: 13 }); put('sedges ' + i, G, { feature: 0.064 }); }); put('gunnera and papyrus from afar', D, { until: 7 }); put('gunnera and papyrus', C, { feature: 0.12 });
};
