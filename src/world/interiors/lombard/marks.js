// What a wall keeps of forty years in the flat of the film: a switch whose plate the painters went round and over, the hole of a nail with the pencil line somebody measured it by, a place that was filled and painted over, a crack that came back. And the dirt that gathers where a room is used: fat over the range, dust in the warm air behind the refrigerator, hands around the switch and at the corner of the chimney.
import { M, byte } from '../looks.js';
import { IRON, bell, chip, clamp, mix, patchy, soiled, stroke, tint } from './wear.js';

const { PI, sin, cos, min, max, hypot, exp, abs } = Math, TAU = 2 * PI, [FAT, DUST, HAND] = tint('#b8924f', '#8a8172', '#a08a66');
const cloud = (a, b) => 0.6 * patchy(a * 2.3, b * 2.1, 5) + 0.4 * patchy(a * 6.9, b * 5.7, 9);

// Colour of a wall of the kitchen at [x, z] (mm in the plan), y metres up (L.grime, see shell() in ../solids.js)
export const cooked = (x, z, y, c) => {
  const o = c.slice(), a = (x + z) / 1000, k = cloud(a, y);
  if (x > 7800) { const up = y - 1.74, u = (z - 10160) / 1000; mix(o, DUST, 0.34 * clamp(up / 0.08) * exp(-max(0, up) / 0.62) * bell(u / (0.34 + 0.30 * max(0, up))) * (0.45 + 0.95 * k) + 0.05 * k); } // the refrigerator has stood there for thirty years
  else if (x < 3900) { const u = (z - 10010) / 1000; mix(o, FAT, 0.36 * bell(u / 0.72) * clamp((y - 1.30) / 0.5) * (0.40 + 0.95 * k)); mix(o, DUST, 0.05 * k); } // what the hood does not take
  else mix(o, DUST, 0.07 * k); return o;
};
// The living room: SWITCH is its middle
const SWITCH = [1140, 1.220];
export const handled = (x, z, y, c) => {
  const o = c.slice(), k = cloud((x + z) / 1000, y); mix(o, DUST, 0.05 * k); if (z < 1950 || z > 2020 || x > 1290 || x < 400) return o; const u = (SWITCH[0] - x) / 1000, v = y - SWITCH[1];
  mix(o, HAND, 0.30 * exp(-((hypot(u / 0.062, (v + 0.012) / 0.085)) ** 2.2)) * (0.55 + 0.8 * k)); mix(o, HAND, 0.24 * exp(-max(0, 1270 - x) / 20) * bell((y - 1.28) / 0.36) * (0.35 + 1.1 * patchy(y * 19, 3, 7))); return o;
};

// A line that wanders, pointed at both ends. P: its points [x, y]; w: half as wide (metres); col, g: colour and gloss
function crack(pen, P, w, col, R, z = 0.0002) {
  const q = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], l = hypot(c - a, d - b), n = max(1, Math.round(l / 0.009)); for (let j = i ? 1 : 0; j <= n; j++) { const e = (R() - 0.5) * 0.0045, t = j / n; q.push([a + (c - a) * t - (d - b) / l * e, b + (d - b) * t + (c - a) / l * e]); } }
  pen.mat(M.PAINT, col, byte(R()), 8); const B = pen.n, N = q.length; q.forEach(([x, y], i) => { const a = q[max(0, i - 1)], c = q[min(N - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, k = w * min(1, 6 * i / N + 0.1, 6 * (N - 1 - i) / N + 0.1) * (0.55 + 0.9 * R()), u = -(c[1] - a[1]) / l * k, v = (c[0] - a[0]) / l * k; pen.v(x + u, y + v, z, 0, 0, 1, x, y); pen.v(x - u, y - v, z, 0, 0, 1, x, y); }); for (let i = 0; i + 1 < N; i++) pen.four(B + 2 * i, B + 2 * i + 1, B + 2 * i + 3, B + 2 * i + 2);
}
// A place that was painted over, with the uneven edge the roller leaves. rx, ry: half its size
function patch(pen, x, y, rx, ry, col, g, seed, z = 0.00012, e = 6) { pen.mat(M.PAINT, col, seed, g, 150); const n = 120, c = pen.v(x, y, z, 0, 0, 1, x + 3, y + 2), B = pen.n; for (let i = 0; i <= n; i++) { const a = (i % n) / n * TAU, C = cos(a), S = sin(a), k = (abs(C) ** e + abs(S) ** e) ** (-1 / e) * (0.965 + 0.05 * patchy(C * 9 + 20, S * 9 + 20, seed) + 0.03 * patchy(C * 31 + 50, S * 31 + 50, seed)), X = x + C * k * rx, Y = y + S * k * ry; pen.v(X, Y, z, 0, 0, 1, X + 3, Y + 2); } for (let i = 0; i < n; i++) pen.tri(c, B + i, B + i + 1); }

export const MARKS = {
  // Ivory switch of the fifties, its plate bedded in paint. The middle of its foot lies on the wall
  flatswitch(b) {
    const { pen, w, h, d, R } = b; if (pen.lod > 1) return; const W = w / 2, z = -d / 2, H = h / 2, t = 0.0042; if (pen.lod) { pen.mat(M.PLASTIC, '#d9cdae', 5, 110); pen.box(-W, 0, z, W, h, z + t, { r: 0.002, skip: 'B' }); return; }
    const plate = () => { // a plate pressed from one piece: flat in the middle, falling away towards its edge
      pen.mat(M.PLASTIC, '#ddd2b4', 5, 150); const n = 34, m = 52, B = pen.n, f = (x, y) => { const q = min(W - abs(x), H - abs(y - H)); return z + t * Math.sqrt(1 - (1 - clamp(q / 0.0075)) ** 2) * 0.86 + t * 0.14 * clamp(q / 0.02); }, e = 2e-4, warp = k => { const v = 2 * k - 1; return Math.sign(v) * (1 - (1 - abs(v)) ** 1.7); }; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = W * warp(i / n), y = H + H * warp(j / m), gx = (f(min(W, x + e), y) - f(max(-W, x - e), y)) / (2 * e), gy = (f(x, min(h, y + e)) - f(x, max(0, y - e))) / (2 * e); pen.v(x, y, f(x, y), -gx, -gy, 1, x, y); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = B + j * (n + 1) + i; pen.four(a, a + 1, a + n + 2, a + n + 1); } };
    soiled(pen, (x, y, _, C, S) => { const r = hypot(x / 0.016, (y - H) / 0.022), k = patchy(x * 260, y * 190, 3); mix(C, HAND, 0.50 * exp(-((r / 1.25) ** 2)) * (0.5 + 0.7 * k) + 0.30 * exp(-(min(W - abs(x), H - abs(y - H))) / 0.0014)); S[1] = 150 - 70 * k * exp(-((r / 2) ** 2)); }, plate);
    // the paint of the wall on its edge: every painter went round it, none quite cleanly
    { const n = 220, P = []; for (let i = 0; i <= n; i++) { const s = (i % n) / n * (2 * w + 2 * h); let x, y, nx, ny; if (s < w) [x, y, nx, ny] = [-W + s, 0, 0, -1]; else if (s < w + h) [x, y, nx, ny] = [W, s - w, 1, 0]; else if (s < 2 * w + h) [x, y, nx, ny] = [W - (s - w - h), h, 0, 1]; else [x, y, nx, ny] = [-W, h - (s - 2 * w - h), -1, 0]; P.push([x, y, nx, ny, (i % n) / n]); } pen.mat(M.PAINT, '#e3d8bf', 77, 46); const B = pen.n; for (const [x, y, nx, ny, s] of P) { const over = 0.0006 + 0.0024 * patchy(s * 60, 1, 5) ** 2 + 0.0030 * clamp(patchy(s * 17, 2, 6) * 3 - 2.1), out = 0.0011 + 0.0008 * patchy(s * 43, 4, 7); pen.v(x + nx * out, y + ny * out, z + 0.0001, nx * 0.5, ny * 0.5, 0.8, s, 0); pen.v(x + nx * 0.0002, y + ny * 0.0002, z + 0.0013, nx * 0.9, ny * 0.9, 0.5, s, 0.001); pen.v(x - nx * over, y - ny * over, z + 0.0004 + t * Math.sqrt(1 - (1 - clamp(over / 0.0075)) ** 2) * 0.86, nx * 0.4, ny * 0.4, 0.9, s, 0.002); } for (let i = 0; i < n; i++) for (const k of [0, 1]) { const a = B + 3 * i + k; pen.four(a, a + 3, a + 4, a + 1); } }
    // two screws, filled with paint, and the lever in its collar: up is on
    for (const [y, a] of [[H + 0.0300, 0.5], [H - 0.0300, -0.9]]) pen.at({ p: [0, y, z + t], roll: a }, () => { pen.at({ tilt: PI / 2 }, () => { pen.mat(M.METAL, '#b7a982', 7, 96); pen.lathe(0, 0, [[0.0036, -0.0004], [0.0036, 0.0002], [0.0030, 0.0008], [0.0016, 0.0011], [0, 0.0012]], { n: 40 }); }); pen.mat(M.PAINT, '#6b5f49', 5, 10); pen.box(-0.0029, -0.00042, 0.0008, 0.0029, 0.00042, 0.00128, { skip: 'B' }); });
    pen.mat(M.PLASTIC, '#cfc2a0', 5, 130); { const a = 0.0074, c = 0.0135, q = 0.0021; for (const e of [-1, 1]) { pen.box(e * a - q / 2, H - c, z + t - 0.0006, e * a + q / 2, H + c, z + t + 0.0011, { r: 0.0007, skip: 'B' }); pen.box(-a, H + e * c - q / 2, z + t - 0.0006, a, H + e * c + q / 2, z + t + 0.0011, { r: 0.0007, skip: 'B' }); } pen.mat(M.PAINT, '#241f18', 5, 10); pen.quad([-a, H - c, z + t + 0.0001], [a, H - c, z + t + 0.0001], [a, H + c, z + t + 0.0001], [-a, H + c, z + t + 0.0001], [0, 0, 1]); }
    pen.at({ p: [0, H + 0.0012, z + t - 0.0030], tilt: -0.50 }, () => { pen.mat(M.PLASTIC, '#cdbd94', 5, 190); const s = [[0, 0.0034, 0.0030], [0.006, 0.0034, 0.0029], [0.0125, 0.0040, 0.0031], [0.0155, 0.0042, 0.0030], [0.0172, 0.0036, 0.0023], [0.0178, 0.0018, 0.0011]], n = 36, B = pen.n; s.forEach(([q, u, v], j) => { for (let i = 0; i <= n; i++) { const a = i / n * TAU, C = cos(a), S = sin(a), k = (abs(C) ** 3.6 + abs(S) ** 3.6) ** (-1 / 3.6); pen.v(C * k * u, S * k * v, q, C, S, j < 3 ? 0 : (j - 2) * 0.55, i / n * 0.02, q); } }); for (let j = 0; j + 1 < s.length; j++) for (let i = 0; i < n; i++) { const a = B + j * (n + 1) + i; pen.four(a, a + 1, a + n + 2, a + n + 1); } const o = pen.v(0, 0, 0.0180, 0, 0, 1), c = B + (s.length - 1) * (n + 1); for (let i = 0; i < n; i++) pen.tri(o, c + i, c + i + 1); }); void R;
  },
  // Beside it a picture hung once: its nail is gone, the line of the pencil stayed; a second hole was filled and touched up with a white that was left over. Its foot: the middle of the line
  nailhole(b) {
    const { pen, d, R } = b; if (pen.lod) return; pen.at({ p: [0, 0, -d / 2] }, () => { patch(pen, 0.118, -0.052, 0.024, 0.017, '#e9e0cc', 52, 31, 0.0001, 2.4); chip(b, 0.112, -0.050, 0.0002, 0.0021, 0.0019, [['#d9ceb5', 1, 20], ['#cabd9f', 0.6, 12]], 0.3); chip(b, 0.004, 0.003, 0, 0.0034, 0.0030, [['#efe8d8', 1, 24], ['#c9ba98', 0.74, 8], ['#2a221a', 0.44, 4]], 0.7); stroke(pen, -0.006, 0.0012, 0.083, 0.00028, 0.011, '#9a9284', 20); stroke(pen, 0.0042, 0.0010, 0.0105, 0.00030, PI / 2 - 0.06, '#8f8779', 20); stroke(pen, -0.030, 0.0006, 0.0072, 0.00026, PI / 2 + 0.05, '#a29a8b', 20); });
  },
  // High on the long wall over refrigerator and cupboards: a crack from the ceiling, filled and painted over where it gaped most, and come back on both sides since. Its foot: the middle of the patch
  oldcrack(b) {
    const { pen, d, R } = b; if (pen.lod) return; pen.at({ p: [0, 0, -d / 2] }, () => { crack(pen, [[-0.66, 0.60], [-0.57, 0.43], [-0.45, 0.36], [-0.37, 0.21], [-0.25, 0.14]], 0.00105, '#a99d84', R); crack(pen, [[-0.45, 0.36], [-0.36, 0.40], [-0.27, 0.52], [-0.20, 0.70]], 0.0007, '#b9ad95', R); patch(pen, 0, 0, 0.29, 0.185, '#f4eddd', 62, 90, 0.00012, 3.4); crack(pen, [[0.25, -0.05], [0.40, -0.09], [0.48, -0.20], [0.63, -0.24], [0.79, -0.40]], 0.0009, '#aca087', R); crack(pen, [[-0.13, 0.05], [0.02, 0.01], [0.12, -0.04]], 0.00045, '#d3c9b4', R, 0.0003); });
  },
};
void IRON;
