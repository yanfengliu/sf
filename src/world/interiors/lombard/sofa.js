// The sofa of the flat and what lies on it: thirty years old, covered with tweed in a dull olive brown, its seat hollow where grandfather sits. Drawn in the frame of the piece, metres: x to the right of somebody who looks at it, y up, z to its front.
// Whoever sits on it relies on three numbers: the top of the seat is 45 cm above the floor in the middle, the cushions of the back begin 5 cm behind the middle of the piece, the seat ends 43 cm before it
import { draped } from '../draped.js';
import { tube } from '../forms.js';
import { M, byte, pack } from '../looks.js';
import { cloth } from '../pieces.js';
import { cord, seam, skinOf, uneven } from '../upholstery.js';
import { folded } from './paper.js';
import { LIVING } from './plan.js';

const { PI, sin, cos, tan, abs, min, max, hypot, exp, sqrt, round, atan2 } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (x, w) => exp(-((x / w) ** 2));
const COVER = '#857a5c', THREAD = '#b69255', KIND = 7; // tweed: olive brown with a lighter, yellower yarn in it

// The lighter yarn where less light gets to: it has a colour of its own and would glow in the gaps if only the ground of the cloth grew darker
const YARN = [[0.90, THREAD], [0.72, '#926d55'], [0.52, '#6d6d55'], [0.36, '#494955'], [0, '#242400']].map(([d, c]) => [d, pack(c)]), yarn = d => YARN.find(q => d >= q[0])?.[1] ?? YARN[4][1];
// A piece of padding like stuffed() in ../upholstery.js, but only the sides somebody can see, and each as fine as it needs to be. sides: 0 to 5, left, right, below, above, behind, before; cell: metres between two corners; dim(x, y, z): how light the cloth is there, from the middle of the piece; cut: nothing reaches further to the front, where another piece is sewn on
function pad(pen, [x0, y0, z0, x1, y1, z1], { r = 0.04, sides = [0, 1, 3, 5], cell = 0.02, dim = null, cut = Infinity, ...more } = {}) {
  const h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], f = skinOf(h, r, more), R = min(r, ...h) * 0.999, m = pen.lod > 1 ? 1 : pen.lod ? 2 : pen.fine ? 6 : 3, step = pen.lod > 1 ? 1 : pen.lod ? 0.12 : pen.fine ? cell : 0.05, C = pen.c, S0 = pen.s;
  const line = k => { const L = [], a = (h[k] - R) / h[k], n = max(1, round(2 * a * h[k] / step)); for (let i = m; i > 0; i--) L.push(-(a + R / h[k] * tan(i / m * PI / 4))); for (let i = 0; i <= n; i++) L.push(-a + 2 * a * i / n); for (let i = 1; i <= m; i++) L.push(a + R / h[k] * tan(i / m * PI / 4)); return L; }, X = [0, 1, 2].map(line);
  for (const k of sides) { const a = k >> 1, S = X[a === 0 ? 2 : 0], Q = X[a === 1 ? 2 : 1], B = pen.n; for (const t of Q) for (const s of S) { const p = f(k, s, t); if (p[2] + c[2] > cut) p.splice(2, 4, cut - c[2], 0, 0, 1); const l = hypot(p[3], p[4], p[5]) || 1; if (dim) { const d = dim(p[0], p[1], p[2]); pen.c = C.map(v => min(255, v * d)); pen.s = [S0[0], S0[1], yarn(d + 0.05 * sin(p[0] * 211 + p[1] * 173 + p[2] * 157)), S0[3]]; } pen.v(p[0] + c[0], p[1] + c[1], p[2] + c[2], p[3] / l, p[4] / l, p[5] / l, a === 0 ? p[2] : p[0] + 0.37 * k, a === 1 ? p[2] : p[1]); } for (let j = 0; j + 1 < Q.length; j++) for (let i = 0; i + 1 < S.length; i++) { const v = B + j * S.length + i; pen.four(v, v + 1, v + S.length + 1, v + S.length); } }
  pen.c = C; pen.s = S0; return { f, c, h };
}
// The creases of a seat that has been sat on for thirty years: from the hollow in its middle towards the corners, each with a low ridge on both sides
const creases = (hx, hz, seed, much) => (x, z) => { let v = 0; for (const [a, b, i] of [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]]) for (const k of [0, 1]) { const q = atan2(b * hz, a * hx) + (k ? 0.24 : -0.05) * sin(seed * 3.1 + i * 2.3), c = cos(q), s = sin(q), l = x * c + z * s; if (l < 0) continue; const e = abs(x * s - z * c + 0.007 * sin(l * 26 + seed + i)), L = hypot(hx, hz); v -= (k ? 0.55 : 1) * ease(0.10, 0.19, l) * (1 - ease(L * 0.66, L * 0.90, l)) * (bump(e, 0.0085) - 0.42 * bump(e - 0.023, 0.012)); } return v * much; };

export const SOFA = {
  flatsofa(b) {
    const { pen, w, d, R } = b, lo = pen.lod, near = pen.fine && !lo, W = w / 2, arm = 0.16, s1 = W - arm, mat = () => cloth(b, COVER, KIND, THREAD), F = 0.424; mat();
    // Underneath: a rail covered with the same cloth, six short turned feet
    const old = y => 0.74 + 0.26 * ease(0.08, 0.20, y); pad(pen, [-s1 - 0.01, 0.085, -d / 2 + 0.04, s1 + 0.01, 0.30, F - 0.018], { r: 0.014, sides: [5], cell: 0.03, swell: (x, y) => 0.003 * sin(x * 9) * sin(y * 20), dim: (x, y) => old(y + 0.19) * (0.62 + 0.38 * (1 - ease(0.02, 0.10, y))) }); if (near) cord(pen, Array.from({ length: 61 }, (_, i) => [-s1 + 2 * s1 * i / 60, 0.0975 + 0.0008 * sin(i), F - 0.0165, 0, -0.7, 0.7]), 0.0040, 0.3);
    { const C = pen.c; pen.c = C.map(v => v * 0.20); pen.box(-s1, 0.25, -d / 2 + 0.05, s1, 0.297, F - 0.040, { skip: 'LRDB' }); pen.c = C; } // what is seen between two cushions
    pad(pen, [-W + 0.015, 0.085, -d / 2, W - 0.015, 0.775, -d / 2 + 0.17], { r: 0.05, sides: [0, 1, 3, 4, 5], cell: 0.05, swell: uneven(3, 0.004) });
    pen.mat(M.WOOD, '#3f2a1d', byte(R()), 120); if (lo < 2) for (const x of [-W + 0.085, 0, W - 0.085]) for (const z of [-d / 2 + 0.10, F - 0.085]) pen.lathe(x, z, [[0.0165, 0], [0.0205, 0.003], [0.0225, 0.012], [0.0300, 0.032], [0.0345, 0.050], [0.0320, 0.064], [0.0230, 0.071], [0.0270, 0.077], [0.0360, 0.084], [0.0360, 0.087]], { n: 22 }); mat();

    // The arms: panels below, a padded roll of their own on top, hollow where elbows lie and light where hands let go of it
    for (const e of [-1, 1]) {
      const X0 = e > 0 ? s1 : -W, X1 = X0 + arm, seed = e * 2.7 + 4, hollow = (x, y, zz) => { const z = zz + 0.024, q = ease(0, 0.03, y); return q * (-0.0135 * bump(z - 0.11, 0.115) - 0.0075 * bump(z + 0.17, 0.10) + 0.0035 * bump(z - 0.33, 0.05)) + uneven(seed, 0.0022)(x, y, z); };
      pad(pen, [X0 + 0.010, 0.085, -d / 2 + 0.03, X1 - 0.010, 0.575, F - 0.008], { r: 0.018, sides: [0, 1], cell: 0.026, swell: uneven(seed + 1, 0.0035), dim: (x, y) => old(y + 0.33) * (x * e < 0 ? 0.50 + 0.50 * ease(0.10, 0.21, y) : 1) });
      const T = pad(pen, [X0 - 0.003, 0.536, -d / 2 + 0.02, X1 + 0.003, 0.632, F + 0.047], { cut: F - 0.007, r: 0.0465, sides: [0, 1, 3], cell: 0.012, puff: 0.004, swell: hollow, dim: (x, y, z) => 0.90 + 0.10 * ease(-0.04, 0.02, y) + 0.17 * ease(0.005, 0.045, y) * (bump(z - 0.096, 0.13) + 0.7 * bump(z - 0.376, 0.05)) * (0.8 + 0.2 * sin(x * 90 + z * 70)) });
      if (near) for (const k of [0, 1]) cord(pen, Array.from({ length: 49 }, (_, i) => { const p = T.f(k, (k ? -1 : 1) * (0.90 - 1.84 * i / 48), -0.72); p[2] = min(p[2], F - 0.006 - T.c[2]); return [p[0] + T.c[0], p[1] + T.c[1], p[2] + T.c[2], k ? 0.9 : -0.9, -0.3, 0]; }), 0.0036, 0.1);
      armFront(b, X0 - 0.002, X1 + 0.002, 0.087, 0.630, F - 0.004, seed, old);
    }

    // Three cushions to sit on. The middle one has been sat through, the others stand up at their seams a little out of line
    const A = -s1 + 0.008, each = 2 * (s1 - 0.008) / 3; for (let i = 0; i < 3; i++) {
      const a = A + each * i + 0.005, e = A + each * (i + 1) - 0.005, hx = (e - a) / 2, mid = i === 1, top = mid ? 0.462 : 0.466, hz = (F + 0.25) / 2, hy = (top - 0.295) / 2, crease = creases(hx, hz, i * 1.9 + 1, mid ? 0.0068 : 0.0030), push = [0.006, 0, 0.009][i];
      const swell = (x, y, z) => { const q = ease(0.2, 0.9, y / hy), crown = max(0, 1 - (x / hx) ** 2) * max(0, 1 - (z / hz) ** 2); return q * (mid ? 0.010 * crown - 0.0325 * exp(-(((x / 0.185) ** 2 + ((z + 0.03) / 0.175) ** 2) ** 1.25)) - 0.011 * (bump(x - 0.095, 0.065) + bump(x + 0.095, 0.065)) * ease(-0.02, 0.10, z) * (1 - 0.35 * ease(0.27, hz, z)) + crease(x, z) : 0.021 * crown ** 0.8 + crease(x, z) - 0.010 * bump(x - 0.07, 0.11) * bump(z - 0.04, 0.13)) + 0.0022 * (1 - q) * sin(x * 31 + i) * ease(0.15, 0.32, z) + 0.6 * uneven(i * 3 + 2, 0.0026)(x, y, z); };
      const dim = (x, y, z) => { const side = ease(hx - 0.02, hx - 0.004, abs(x)), down = hy - y, gap = mix(1, 0.20 + 0.80 * max(1 - ease(0.004, 0.045, down), 0.9 * ease(hz - 0.06, hz - 0.004, z)), side), rear = 0.45 + 0.55 * ease(0.16, 0.25, z + hz); return gap * rear * (1 + 0.17 * bump(hypot(y - hy + 0.010, z - hz + 0.010), 0.024) * (0.80 + 0.12 * sin(x * 23 + i * 2) + 0.08 * sin(x * 131 + z * 90)) + (mid ? 0.07 * bump(x, 0.2) * bump(z - 0.03, 0.2) * (y > 0 ? 1 : 0) : 0)) * (y < 0 && z > hz - 0.05 ? 0.80 + 0.20 * ease(-hy, 0, y) : 1); };
      pen.at({ p: [(a + e) / 2, 0, (F - 0.25) / 2 + push], yaw: [0.012, 0.002, -0.014][i] }, () => { const C = pad(pen, [-hx, 0.295, -hz, hx, top, hz], { r: 0.030, sides: [0, 1, 3, 5], cell: 0.0088, puff: 0.006, swell, dim }); if (near) for (const k of [3, 2]) cord2(pen, C, k, k > 2 ? SEEN : [0, 1, 3], 0.0045); pen.small(-hx + 0.02, 0.31, -hz + 0.02, hx - 0.02, top - 0.034, hz - 0.03); });
    }
    // Three for the back, and no two alike: one has slid down, the middle one keeps the shape of a back
    for (let i = 0; i < 3; i++) {
      const hx = each / 2 + [-0.002, 0.004, 0][i], hy = [0.196, 0.190, 0.200][i], mid = i === 1, [yaw, roll, lean, dx, dz] = [[0.035, 0.022, -0.02, 0.002, 0.004], [-0.008, -0.012, 0, 0, 0.007], [-0.045, 0.030, 0.035, -0.004, 0.010]][i], dents = mid ? [[0, -0.01, 0.20, 0.15, 0.030]] : i ? [[-0.09, 0.05, 0.12, 0.09, 0.016], [0.13, -0.05, 0.10, 0.08, 0.010]] : [[0.07, 0.03, 0.14, 0.10, 0.018]];
      const swell = (x, y, z) => { const q = z > 0 ? 1 : 0.4, up = ease(hy * 0.5, hy, y); let v = 0; for (const [a, c, p, r, k] of dents) v -= k * exp(-(((x - a) / p) ** 2 + ((y - c) / r) ** 2)) * q; /* slumped: the top hangs between its corners, the foot is fat */ return v * ease(0, 0.05, abs(z)) - 0.020 * up * (1 - (x / hx) ** 2) * (1 + 0.5 * sin(x * 7 + i * 2)) + 0.012 * bump(y + hy * 0.55, 0.08) * q * (1 - (x / hx) ** 4) + 0.0042 * sin(x * 38 + 1.4 * sin(y * 13 + i) + i) * bump(y - hy + 0.05, 0.05) * q + uneven(i * 5 + 1, 0.0030)(x, y, z); };
      const dim = (x, y, z) => { const side = ease(hx - 0.03, hx - 0.006, abs(x)); return mix(1, 0.28 + 0.72 * ease(0.01, 0.075, z), side) * (0.52 + 0.48 * ease(-hy, -hy + 0.085, y)) * (1 + 0.10 * bump(y - hy, 0.05) * (z > -0.02 ? 1 : 0)); };
      pen.at({ p: [A + each * (i + 0.5) + dx, 0.4, -d / 2 + 0.25 + dz], yaw, tilt: -0.16 + lean, roll }, () => { const C = pad(pen, [-hx, 0.050, -0.020, hx, 0.050 + 2 * hy, 0.142], { r: 0.058, sides: [0, 1, 3, 5], cell: 0.0105, puff: 0.020, swell, dim }); if (near) for (const k of [5, 4]) cord2(pen, C, k, [0, 1, 2], 0.0043); pen.small(-hx + 0.03, 0.08, 0.005, hx - 0.03, 2 * hy, 0.10); });
    }
    pen.block(-W, 0.1, -d / 2, W, 0.43, F).block(-W, 0.43, -d / 2, W, 0.80, -d / 2 + 0.24).block(-W, 0.43, -d / 2, -s1, 0.60, F).block(s1, 0.43, -d / 2, W, 0.60, F);
    if (lo < 2) lying(b);
  },
};
const mix = (a, b, t) => a + (b - a) * t, SEEN = [1, 2, 3];
// The cord sewn into the edge of a cushion on three of the four sides of a face; what lies against another cushion behind is left out
function cord2(pen, { f, c }, side, edges, r) { for (const g of edges) seam(pen, f, c, side, { r, out: 0.30, from: g / 4, to: (g + 1) / 4, n: 44 }); }

// The front of an arm: a panel of its own with a cord round it, its cloth gathered under the curve of the top, rubbed light at the edge where legs and hands pass
function armFront(b, x0, x1, y0, y1, z, seed, old) {
  const { pen } = b, hw = (x1 - x0) / 2, cx = (x0 + x1) / 2, r = hw * 0.70, cy = y1 - r, C = pen.c, top = x => cy + sqrt(max(0, r * r - max(0, abs(x - cx) - (hw - r)) ** 2)), near = pen.fine && !pen.lod;
  const edge = (x, y) => { const u = abs(x - cx) - (hw - r), v = y - cy; return min(u > 0 && v > 0 ? r - hypot(u, v) : min(hw - abs(x - cx), y1 - y), y - y0); };
  const f = (s, t) => { const x = x0 + (x1 - x0) * s, y = y0 + (top(x) - y0) * t, q = max(0, edge(x, y)), a = atan2(x - cx, y - cy + r * 0.25), g = ease(0.5 * r, 1.05 * r, hypot(x - cx, y - cy + r * 0.25)) * (y > cy - r * 0.25 ? 1 : 0) * ease(0, 0.004, q); return [x, y, z + 0.0125 * (1 - exp(-q / 0.013)) + 0.0028 * sin(a * 15 + seed + 1.3 * sin(a * 5 + seed)) * g + 0.0022 * sin(y * 21 + seed) * sin(x * 30) * ease(0.01, 0.04, q)]; };
  pen.sheet(f, near ? 46 : pen.lod ? 6 : 14, near ? 84 : pen.lod ? 6 : 20, { uv: (s, t) => [s * (x1 - x0), t * (y1 - y0)], dim: (s, t) => { const [x, y] = f(s, t), q = edge(x, y); return old(y) * (1 + (0.20 * bump(q - 0.004, 0.011) + 0.13 * bump(q, 0.034)) * ease(0.26, 0.56, y) * (0.86 + 0.14 * sin(y * 47 + seed) * sin(x * 75))) * (0.80 + 0.20 * ease(0, 0.006, q)); } });
  if (!near) return; const P = []; for (let i = 0; i <= 24; i++) P.push([x0, y0 + (cy - y0) * i / 24, -1, 0]); for (let i = 1; i <= 16; i++) { const a = i / 16 * PI / 2; P.push([x0 + r - r * cos(a), cy + r * sin(a), -cos(a), sin(a)]); } for (let i = 0; i <= 16; i++) { const a = i / 16 * PI / 2; P.push([x1 - r + r * sin(a), cy + r * cos(a), sin(a), cos(a)]); } for (let i = 1; i <= 24; i++) P.push([x1, cy - (cy - y0) * i / 24, 1, 0]);
  pen.c = C.map(v => min(255, v * 1.06)); cord(pen, P.map(([x, y, nx, ny]) => [x, y, z + 0.0012, nx * 0.8, ny * 0.8, 0.6]), 0.0043, 0.25); pen.c = C;
}

// A cushion that is filled with feathers: full in the middle, flat and pulled out at its four corners, its seam drawn in between them. front(f): draws its front from the function of its skin, or none for the cloth that is set; piped: with a cord
function pillow(b, w, h, k, { seed = 1, front = null, back = null, piped = true } = {}) {
  const { pen } = b, near = pen.fine && !pen.lod, f = (side, o = 0) => (u, v) => { const s = u * 2 - 1, t = v * 2 - 1, X = w / 2 * s * (1 - 0.085 * (1 - t * t) * abs(s)), Y = h / 2 * t * (1 - 0.085 * (1 - s * s) * abs(t)), e = max(0, (1 - s * s) * (1 - t * t)), D = [w / 2 * (1 - abs(s)), h / 2 * (1 - abs(t))], q = min(...D); let z = k / 2 * e ** 0.47 * (1 + 0.16 * -t + 0.05 * sin(s * 3 + seed)); // fuller below
    for (const a of [-1, 1]) for (const c of [-1, 1]) { const dx = w / 2 * (1 - a * s), dy = h / 2 * (1 - c * t), r = hypot(dx, dy), g = atan2(dy, dx); z += 0.0040 * sin(g * 10 + seed * 2 + a + c * 2 + side) * ease(0.02, 0.06, r) * (1 - ease(0.09, 0.19, r)); } z += 0.0016 * sin((abs(s) > abs(t) ? t * h : s * w) * 95 + seed + side) * exp(-q / 0.018) * ease(0, 0.006, q); return [X, Y, side * (z + o)]; };
  const nu = near ? 56 : pen.lod ? 8 : 20, dim = (u, v) => 0.80 + 0.20 * ease(0, 0.10, min(u, 1 - u, v, 1 - v)); if (front) front(f(1)); else pen.sheet(f(1), nu, nu, { uv: (u, v) => [u * w, v * h], dim }); back?.(); pen.sheet(f(-1), nu >> 1, nu >> 1, { turn: -1, uv: (u, v) => [u * w, v * h], dim: () => 0.7 });
  if (!near) return; const P = []; for (const [a, c] of [[u => u, () => 0], [() => 1, u => u], [u => 1 - u, () => 1], [() => 0, u => 1 - u]]) for (let i = 0; i < 24; i++) P.push(f(1)(a(i / 24), c(i / 24))); P.push(P[0]); tube(pen, P, piped ? 0.0036 : 0.0016, 8); pen.small(-w * 0.36, -h * 0.36, -k * 0.26, w * 0.36, h * 0.36, k * 0.26);
}
// Pieces of old dresses and shirts, five by five, each of its own cloth: grandmother has sewn for a living
const SCRAPS = [['#3d4f6b', 0], ['#b9a684', 1, '#7a4a3a'], ['#8a4a42', 3, '#dcc9a0'], ['#d9cfb8', 4, '#6a7a8a'], ['#5f6b4c', 2, '#b9b08c'], ['#c9b48a', 0], ['#6d5a6a', 1, '#cbb9a4'], ['#9a6a4a', 2, '#e0d2b0'], ['#7f97a3', 3, '#efe6cf'], ['#e4dac2', 0], ['#4a5a58', 4, '#c9b98a'], ['#b5786a', 0]];
const patched = (b, n, w, h) => f => { const { pen } = b, near = pen.fine && !pen.lod; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [col, kind, c2] = SCRAPS[(i * 5 + j * 7 + (i * j) % 3) % SCRAPS.length]; cloth(b, col, kind, c2 ?? col); const g = (s, t) => { const u = (i + s) / n, v = (j + t) / n, p = f(u, v), q = min(s, 1 - s, t, 1 - t) * w / n, e = min(u, 1 - u, v, 1 - v); p[2] += (0.0016 * (1 - exp(-q / 0.005)) - 0.0008) * ease(0, 0.03, e); return p; }; pen.sheet(g, near ? 12 : 4, near ? 12 : 4, { uv: (s, t) => [(i + s) / n * w + i * 0.31, (j + t) / n * h + j * 0.17], dim: (s, t) => (0.80 + 0.20 * ease(0, 0.10, min((i + s) / n, 1 - (i + s) / n, (j + t) / n, 1 - (j + t) / n))) * (0.72 + 0.28 * ease(0, 0.10, min(s, 1 - s, t, 1 - t))) }); } };

// What lies on it: two cushions in the corner by the window, no pair, a throw over the arm, and the page with the puzzles, one corner over the edge of the seat, where grandfather left it when he went to the table
function lying(b) {
  if (b.bare) return; const { pen } = b; pen.at({ p: [0.690, 0.668, -0.022], yaw: -0.30, tilt: -0.40, roll: -0.05 }, () => { pillow(b, 0.44, 0.44, 0.15, { seed: 1.7, front: patched(b, 5, 0.44, 0.44), back: () => cloth(b, '#3a4459') }); });
  cloth(b, '#7288a0', 0, '#8fa1b3'); pen.at({ p: [0.345, 0.620, 0.046], yaw: -0.10, tilt: -0.72, roll: 0.11 }, () => pillow(b, 0.40, 0.38, 0.13, { seed: 4.1 }));
  pen.at({ p: [0.415, 0.4815, 0.312], tilt: 0.06 }, () => folded(b, 'puzzle', 0, 0, 0, 0.44, true));
  const T = draped('throw'); if (!T) return; cloth(b, '#d8cbb0', 6, '#bfb091'); T.draw(pen); 
}

export function furnish({ in_, near }) {
  const p = near(in_(LIVING), 'sofa', 3193, 1049); if (p) Object.assign(p, { kind: 'flatsofa', near: 2.4e-4 });
}
