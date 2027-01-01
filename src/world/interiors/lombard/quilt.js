// The quilt on the wall of the living room. When the boy was born, his grandmother asked friends and neighbours for a piece of cloth each, as is the custom (百家被), and sewed seventy-seven of them round a golden pig, the animal of his year: the ones of a colour lie in rings, and the four next to the middle say 長命百歲, read like an old coin: above, below, right, left. It hangs from a round stick by a pocket on its back. The cloths are on walls.webp (tools/bake/interiors/prints/cloth.mjs).
// A builder as in ../pieces.js: x to the right of a piece as somebody sees it who looks at it, y up, z to the front, metres; the wall behind it is at z = -d / 2.
import { tube } from '../forms.js';
import { M, byte, pack } from '../looks.js';
import { inkOf, uvOf } from './prints.js';

const { PI, abs, exp, max, min, sin } = Math, NX = 11, NY = 7, Q = 0.093, EDGE = 0.048, W = NX * Q + 2 * EDGE, H = NY * Q + 2 * EDGE; // patches across and up, how large they are, how wide the edge is
// The cloths of each ring, from the middle out, and the colour they have from far away
const RINGS = [[28], [24, 25, 26, 27], [1, 11], [17, 2, 9], [8, 20, 13], [4, 18, 16], [21, 7, 15, 12], [6, 14, 19, 10], [3]], FAR = ['#a8452f', '#ddd0b4', '#2c3959', '#b3c0c4', '#b9735c', '#cba55a', '#6d8a74', '#54483f', '#a8453b'];
// How the whole of it hangs, without its padding: nearly flat under the stick, in slow waves further down, its lower corners a little away from the wall
const hang = (x, y) => { const u = x / W, v = 1 - y / H, e = abs(2 * u - 1); return [x - W / 2 + 0.0022 * (2 * u - 1) * sin(y * 17 + 1) - 0.003 * (2 * u - 1) * v * (1 - v), y + 0.0024 * sin(u * 19 + 2) * v - 0.0016 * sin(u * PI * 3) ** 2 * (1 - v), 0.021 + v * (0.0036 * sin(u * 15 + 0.7) + 0.0026 * v * sin(u * 29 + 2.1)) + 0.0012 * sin(u * 8 + v * 5) + 0.008 * v ** 3 * e ** 5]; };
// Cuts of a patch: close together at the seam and at the stitch eight millimetres inside it
const CUTS = [0, 0.035, 0.085, 0.135, 0.25, 0.41, 0.59, 0.75, 0.865, 0.915, 0.965, 1], at = (s, L = CUTS) => { const q = min(L.length - 1.0001, max(0, s * (L.length - 1))), i = Math.floor(q); return L[i] + (L[i + 1] - L[i]) * (q - i); };
// How high the padding stands at s across a patch: a low ridge between seam and stitch, a full cushion inside it
const puff = s => { const m = min(s, 1 - s); return 0.30 * (1 - exp(-m / 0.018)) + 0.70 * (1 - exp(-((max(0, m - 0.06) / 0.13) ** 1.3))) - 0.10 * exp(-(((m - 0.085) / 0.022) ** 2)); };
const TURN = [(s, t) => [s, t], (s, t) => [t, 1 - s], (s, t) => [1 - s, 1 - t], (s, t) => [1 - t, s]];

export function quilt(b) {
  const { pen, d, R } = b, wall = -d / 2, lo = pen.lod, P = (x, y, z = 0) => { const p = hang(x, y); p[2] += wall + z; return p; };
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { // j from below
    const di = (b.flip ? -1 : 1) * (i - (NX - 1) / 2), dj = j - (NY - 1) / 2, r = abs(di) + abs(dj), L = RINGS[r], x0 = EDGE + i * Q, y0 = EDGE + j * Q, chance = R(), high = 0.0058 + 0.0034 * R(), tip = R() - 0.5;
    if (lo > 1) { pen.mat(M.CLOTH, FAR[r], byte(chance), 0, 0, 90); pen.quad(P(x0, y0), P(x0 + Q, y0), P(x0 + Q, y0 + Q), P(x0, y0 + Q), [0, 0, 1]); continue; }
    const k = r === 1 ? (dj > 0 ? 0 : dj < 0 ? 1 : di > 0 ? 2 : 3) : (abs(di) + (r === 6 && dj > 0 ? 1 : 0)) % L.length, name = 'quilt' + L[k], turn = TURN[r < 2 ? 0 : Math.floor(chance * 4)]; inkOf(b, name, { gloss: 0.02 }); const U = uvOf(b, name), n = lo ? 3 : CUTS.length - 1;
    pen.sheet((s, t) => { const u = lo ? s : at(s), v = lo ? t : at(t); return P(x0 + Q * u, y0 + Q * v, lo ? 0.004 : high * puff(u) * puff(v) * (1 + 0.5 * tip * (u - v))); }, n, n, { uv: (s, t) => U(...turn(lo ? s : at(s), lo ? t : at(t))), dim: lo ? null : (s, t) => { const m = min(at(s), 1 - at(s), at(t), 1 - at(t)); return 0.66 + 0.34 * min(1, m / 0.07); } });
  }
  if (lo > 1) { pen.mat(M.CLOTH, '#2b3752', 40, 0, 0, 90); for (const [x0, y0, x1, y1] of [[0, 0, W, EDGE], [0, H - EDGE, W, H], [0, EDGE, EDGE, H - EDGE], [W - EDGE, EDGE, W, H - EDGE]]) pen.quad(P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), [0, 0, 1]); return; }
  // The edge: two strips from side to side, two between them. Each is a row of pieces of one print, every second one the other way round, so that its stitches run on
  const C = [0, 0.05, 0.145, 0.24, 0.5, 0.76, 0.855, 0.95, 1], U = uvOf(b, 'quiltrim'), swell = v => 0.0040 * sin(PI * v) ** 0.55 - 0.0009 * (exp(-(((v - 0.145) / 0.035) ** 2)) + exp(-(((v - 0.855) / 0.035) ** 2))); inkOf(b, 'quiltrim', { gloss: 0.02 });
  for (const [long, side] of [[1, 0], [1, 1], [0, 0], [0, 1]]) { const len = long ? W : H - 2 * EDGE, n = Math.round(len / 0.096); for (let i = 0; i < n; i++) pen.sheet((s, t) => { const a = (i + s) / n * len, v = lo ? t : at(t, C), c = side ? (long ? H : W) - EDGE + EDGE * v : EDGE * v, z = lo ? 0.002 : swell(v) * (0.86 + 0.28 * abs(sin(a * 31 + side * 2 + long))) * (long ? 1 - (1 - min(1, min(a, W - a) / 0.014)) ** 2 : 1); return long ? P(a, c, z) : P(c, EDGE + a, z); }, lo ? 2 : 6, lo ? 1 : C.length - 1, { turn: long ? 1 : -1, uv: (s, t) => U(i & 1 ? 1 - s : s, lo ? t : at(t, C)), dim: lo ? null : (s, t) => 0.72 + 0.28 * min(1, min(at(t, C), 1 - at(t, C)) / 0.10) }); }
  // Bound in dark red, by hand, in one piece from the middle of the upper edge right round: it swells and thins from stitch to stitch
  { const g = 0.001, q = 0.005, N = lo ? 8 : 60, ring = [], run = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) ring.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); }, bend = (x, y, a0) => { const n = lo ? 2 : 5; for (let i = 0; i < n; i++) { const a = a0 - i / n * PI / 2; ring.push([x + q * Math.cos(a), y + q * sin(a)]); } }, l = g + q, r = W - g - q, t = H - g - q;
    run(W / 2, H - g, r, H - g, N >> 1); bend(r, t, PI / 2); run(W - g, t, W - g, l, N); bend(r, l, 0); run(r, g, l, g, N); bend(l, l, -PI / 2); run(g, l, g, t, N); bend(l, t, PI); run(l, H - g, W / 2, H - g, N >> 1); ring.push([W / 2, H - g]);
    pen.mat(M.CLOTH, '#74261f', byte(R()), 0, pack('#ffffff'), 60); tube(pen, ring.map(([x, y]) => P(x, y, -0.0015)), ring.map((_, i) => 0.0052 + 0.0005 * sin(i * 2.1)), lo ? 5 : 10); }
  // The stick and the two blocks of wood that hold it
  const y = H - 0.016, z = wall + 0.0115, X = W / 2; pen.mat(M.WOOD, '#54341f', byte(R()), 70); pen.rod([-X - 0.050, y, z], [X + 0.050, y, z], 0.0085, { n: 16 }); for (const e of [-1, 1]) { pen.at({ p: [e * (X + 0.049), y, z], roll: -e * PI / 2 }, () => pen.lathe(0, 0, [[0.0085, 0], [0.0098, 0.0015], [0.0098, 0.004], [0.0078, 0.006], [0.0118, 0.011], [0.0136, 0.0175], [0.0118, 0.024], [0.0060, 0.0285], [0, 0.0295]], { n: 24 })); pen.box(e * (X + 0.030) - 0.0085, y - 0.027, wall, e * (X + 0.030) + 0.0085, y + 0.017, wall + 0.0165, { r: 0.0022, skip: 'B', g: 1 }); }
  pen.small(-X + 0.006, 0.006, wall + 0.008, X - 0.006, H - 0.006, wall + 0.0175); pen.small(-X - 0.070, y - 0.006, wall + 0.006, X + 0.070, y + 0.006, wall + 0.017);
}
quilt.size = [W, H];
