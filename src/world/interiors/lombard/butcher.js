// The butcher's table in the kitchen of the flat of the film: a thick top of maple strips glued edge to edge, on four square legs with a drawer and a slatted shelf, all painted blue-green long ago. For thirty years everything has been cut on it: cuts lie close together where the cook stands, a hot pan has left its ring, the edges are round and dark from hands and oil, and the paint below has gone from the corners.
// Frame as in ../pieces.js: x to the right, y up, z to the front, metres. The strips run along z, so their sawn ends show in front.
import { M, byte } from '../looks.js';
import { blend, rgb, tone } from '../pen.js';
import { N, even, run, section } from './joinery.js';
import { bell, clamp, step } from './wear.js';

const { PI, hypot, min, max, abs, sign, exp } = Math, TEAL = '#5f7a80', BARE = [126, 94, 62], UNDER = [193, 187, 160], GRIME = [0.52, 0.44, 0.32], OIL = [0.60, 0.50, 0.38], r = 0.0068;
const TOP = 1, SAWN = 2; // third byte of the wood in such a home: full of cuts, and sawn across (../worn.js)

// Distances from a worn edge at which a face needs corners
const bend = [0, 0.4, 0.72, 1].map(v => v * r);
function top(b, X, Z, h, t) {
  const { pen, R } = b, W = [], oil = C => OIL; for (let s = 0; s < 2 * X - 1e-6;) { let q = 0.034 + 0.017 * R(); if (2 * X - s - q < 0.03) q = 2 * X - s; W.push([s - X, s + q - X, R(), byte(R()), R() * 7]); s += q; }
  // The nearest place of a box that is smaller by r all round and from there r outwards; knocked flat here and there along its edges, hollow where the cook stands
  const put = (x, y, z, u, w, c, lean = 0, aside = 0) => { const a = clamp(x, -X + r, X - r), e = min(y, h - r), q = clamp(z, -Z + r, Z - r); let i = x - a, j = y - e, k = z - q; const l = hypot(i, j, k) || 1; i /= l; j /= l; k /= l; const edge = clamp((1 - max(abs(i), j, abs(k))) / 0.29), hit = edge * clamp((N(a * 23 + 9, q * 23 + 5, 3) - 0.66) / 0.2) * 0.0026, low = j > 0.5 ? 0.0021 * bell(hypot((x + 0.04) / 0.24, (z - 0.12) / 0.22)) : 0, s = r - hit;
    const near = min(X - abs(x), Z - abs(z)), dirt = 0.30 * exp(-max(near, 0) / 0.022) + 0.16 * clamp((N(x * 6, z * 6, 8) - 0.5) * 3) + 0.5 * hit / 0.0026 + (j < 0.5 ? 0.16 : 0), pale = 0.16 * bell(hypot((x + 0.05) / 0.22, (z - 0.11) / 0.20)); pen.c = c.map((v, m) => v * (1 - clamp(dirt) * (1 - OIL[m])) * (1 + pale)); pen.v(a + i * s, e + j * s - low, q + k * s, i + lean, j, k, u, w, x + aside, z); };
  const net = (n, m, f) => { const B = pen.n; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) f(i, j); for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) { const q = B + j * n + i; pen.four(q, q + 1, q + n + 1, q + n); } };
  const zs = [...bend.map(v => -Z + v), ...even(-Z + r, Z - r, 0.0125).slice(1, -1), ...bend.toReversed().map(v => Z - v)], down = [...[1, 0.72, 0.4].map(v => h - r + v * r * 0.999), ...even(h - r, h - t, 0.016)];
  W.forEach(([x0, x1, k, seed, u], i) => {
    const first = !i, last = i === W.length - 1, m = (x0 + x1) / 2, col = rgb(blend('#b6956a', '#94714a', k)), D = col.map((v, m) => v * [0.50, 0.44, 0.38][m]), w = x1 - x0; // dark along the joints, where the glue and the dirt of years sit; each strip has swollen a little
    const xs = [...(first ? bend.map(v => [x0 + v, 0]) : [[x0, 1], [x0 + 0.0007, 0.25], [x0 + 0.003, 0]]), ...even(x0 + 0.008, x1 - 0.008, 0.012).map(v => [v, 0]), ...(last ? bend.toReversed().map(v => [x1 - v, 0]) : [[x1 - 0.003, 0], [x1 - 0.0007, 0.25], [x1, 1]])];
    pen.mat(M.WOOD, null, seed, 9, TOP); net(xs.length, zs.length, (a, c) => { const [x, g] = xs[a]; put(x, h, zs[c], zs[c] + u, x - m, g ? col.map((v, j) => v + (D[j] - v) * g) : col, (x - m) / w * 0.035 + (k - 0.5) * 0.012); });
    for (const s of [first ? -1 : 0, last ? 1 : 0]) if (s) net(down.length, zs.length, (a, c) => put(s * X, down[a], zs[c], zs[c] + u, s * (X + h - down[a]) - m, col, 0, 5 /* nobody cuts anything on the side */));
    pen.mat(M.WOOD, null, seed, 7, SAWN); const ends = xs.map(v => v[0]).filter((v, j, l) => !j || v - l[j - 1] > 5e-4), pale = col.map((v, j) => v * [0.84, 0.76, 0.66][j]); for (const s of [-1, 1]) net(ends.length, down.length, (a, c) => { const x = ends[a], g = first && x < x0 + r || last && x > x1 - r ? 0 : max(0, 1 - min(x - x0, x1 - x) / 0.0012); put(x, down[c], s * Z, x - m, down[c] - h + t / 2, pale.map(v => v * (1 - 0.45 * g))); });
  });
}

// ---- below the top: bars of soft wood under two coats of paint
const square = (w, e, q = 0.004) => section().to(-w + q, e, w - q, e).round(w - q, e - q, q, 90, 0).to(w, e - q, w, -e + q).round(w - q, -e + q, q, 0, -90).to(w - q, -e, -w + q, -e).round(-w + q, -e + q, q, -90, -180).to(-w, -e + q, -w, e - q).round(-w + q, e - q, q, 180, 90).P;
// A bar along y, x or z through (a, c); S: where it has corners; knocked: how much its edges have had to take at a place along it
function bar(b, axis, a, c, w, e, S, knocked, { q = 0.004, dirt = () => 0, col = TEAL, gloss = 74 } = {}) {
  const { pen, R } = b, k = byte(R()), C = rgb(col), at = { y: { p: (s, u, v) => [a + u, s, c + v], n: (u, v) => [u, 0, v] }, x: { p: (s, u, v) => [s, a + u, c + v], n: (u, v) => [0, u, v] }, z: { p: (s, u, v) => [a + u, c + v, s], n: (u, v) => [u, v, 0] } }[axis]; pen.mat(M.PAINT, null, k, gloss, 250);
  run(pen, at, square(w, e, q), S, (s, p) => { const x = p[0] * 9 + p[1] * 13 + a * 5 + c * 3, n = 0.6 * N(s * 71 + 3, x * 9, k) + 0.4 * N(s * 190, x * 31, k + 4), g = clamp(dirt(s) * (0.5 + N(s * 9, x * 3, k + 7)) + 0.10 * N(s * 4, x, k + 2)); if (p[5]) { const wear = p[5] * knocked(s); if (n > 1.0 - wear * 0.75) return BARE; if (n > 0.93 - wear * 0.75) return UNDER; } const o = 1 + 0.07 * (N(s * 2.3, x * 0.7, k + 1) - 0.5); return C.map((v, i) => v * o * (1 - g * (1 - GRIME[i]))); }, { ends: [axis !== 'y', axis !== 'y'] });
}
function frame(b, X, Z, h, t) {
  const { pen, R } = b, y1 = h - t, y0 = y1 - 0.12, x = X - 0.05, z = Z - 0.05, e = 0.036, low = y => 0.12 + 0.62 * exp(-y / 0.07) + 0.42 * bell((y - 0.24) / 0.09) + 0.34 * bell((y - y1 + 0.02) / 0.09) + 0.20 * bell((y - 0.55) / 0.12), up = []; for (let y = 0; y < y1 - 1e-4;) { up.push(y); y += low(y) > 0.3 ? 0.007 : 0.014; } up.push(y1);
  for (const a of [-x, x]) for (const c of [-z, z]) bar(b, 'y', a, c, e, e, up, low, { dirt: y => 0.75 * exp(-y / 0.06) + 0.15 * bell((y - y1) / 0.05) });
  const some = v => 0.20 + 0.25 * N(v * 7, 2, 5), lx = even(-x + e, x - e, 0.011), lz = even(-z + e, z - e, 0.011), m = (y0 + y1) / 2, half = 0.06; for (const s of [-1, 1]) { bar(b, 'z', s * (x + 0.013), m, 0.011, half, lz, some, { q: 0.002 }); if (s < 0) bar(b, 'x', m, -z - 0.013, half, 0.011, lx, some, { q: 0.002 }); }
  // the front: a drawer between two short pieces of the rail, never quite shut
  for (const s of [-1, 1]) bar(b, 'x', m, z + 0.013, half, 0.011, even(min(s * 0.206, s * (x - e)), max(s * 0.206, s * (x - e)), 0.011), some, { q: 0.002 }); pen.mat(M.PAINT, '#14110e', 3, 0); pen.quad([-0.206, y0, z + 0.006], [0.206, y0, z + 0.006], [0.206, y1, z + 0.006], [-0.206, y1, z + 0.006], [0, 0, 1]); pen.at({ p: [0, m, z + 0.019], yaw: 0.012 }, () => { bar(b, 'x', 0, 0, half - 0.004, 0.010, even(-0.2015, 0.2015, 0.008), v => 0.30 + 0.35 * bell(v / 0.07), { q: 0.0035, col: tone(TEAL, 1.05), dirt: v => 0.55 * bell(v / 0.055) }); pen.mat(M.METAL, '#8d7a4e', byte(R()), 62); pen.at({ p: [0, 0, 0.0095], tilt: PI / 2 }, () => pen.lathe(0, 0, [[0.0125, 0], [0.0125, 0.0016], [0.0052, 0.0034], [0.0050, 0.0110], [0.0122, 0.0152], [0.0150, 0.0205], [0.0128, 0.0258], [0.0060, 0.0282], [0, 0.0286]], { n: 30 })); });
  for (const s of [-1, 1]) bar(b, 'x', 0.19, s * z, 0.020, 0.016, lx, () => 0.45, { q: 0.003 }); // what the slats of the shelf lie on
  const k = 9, span = 2 * X - 0.12; for (let i = 0; i < k; i++) { const a = -X + 0.06 + span * (i + 0.5) / k, q = span / k * 0.42, mid = N(i * 3.1, 7, 2); bar(b, 'z', a, 0.218, q, 0.008, even(-Z + 0.03, Z - 0.03, 0.013), v => 0.35 + 0.35 * mid * bell(v / 0.2), { q: 0.0022, dirt: v => 0.22 + 0.30 * bell((v - 0.1) / 0.25) * mid, gloss: 50 }); }
}

export const BUTCHER = {
  block(b) {
    const { pen, w, d, h, R } = b, X = w / 2, Z = d / 2, t = 0.068; pen.block(-X, h - t, -Z, X, h, Z).block(-X + 0.03, 0.2, -Z + 0.03, X - 0.03, 0.225, Z - 0.03, 0.9); if (pen.fine) { top(b, X, Z, h, t); frame(b, X, Z, h, t); return; }
    const n = pen.lod ? 1 : 12, W = w / n, e = 0.036, y0 = h - t - 0.12, y1 = h - t; for (let i = 0; i < n; i++) { pen.mat(M.WOOD, n > 1 ? blend('#b6956a', '#94714a', R()) : '#9a7c58', byte(R()), 9); pen.box(-X + W * i, h - t, -Z, -X + W * (i + 1), h, Z, { g: 2, u: R() * 7, skip: n > 1 ? (i ? 'L' : '') + (i < n - 1 ? 'R' : '') : '' }); }
    pen.mat(M.PAINT, TEAL, byte(R()), 74); for (const x of [-1, 1]) for (const z of [-1, 1]) pen.box(x * (X - 0.05) - e, 0, z * (Z - 0.05) - e, x * (X - 0.05) + e, y1, z * (Z - 0.05) + e, { r: 0.004, skip: 'U', g: 1 }); for (const s of [-1, 1]) pen.box(-X + 0.086, y0, s * (Z - 0.055) - 0.011, X - 0.086, y1, s * (Z - 0.055) + 0.011, { skip: 'U' }).box(s * (X - 0.055) - 0.011, y0, -Z + 0.086, s * (X - 0.055) + 0.011, y1, Z - 0.086, { skip: 'U' });
    if (pen.lod > 1) return; pen.box(-0.2, y0 + 0.004, Z - 0.046, 0.2, y1 - 0.004, Z - 0.03, { r: 0.004, skip: 'B' }); pen.mat(M.METAL, '#8d7a4e', byte(R()), 60); pen.ball(0, (y0 + y1) / 2, Z - 0.016, 0.014, { n: 18 }); pen.mat(M.PAINT, TEAL, byte(R()), 74); for (const s of [-1, 1]) pen.box(-X + 0.086, 0.17, s * (Z - 0.05) - 0.016, X - 0.086, 0.21, s * (Z - 0.05) + 0.016, { r: 0.003 }); const k = pen.lod ? 4 : 9; for (let i = 0; i < k; i++) { const x = -X + 0.06 + (w - 0.12) * (i + 0.5) / k, q = (w - 0.12) / k * 0.42; pen.box(x - q, 0.21, -Z + 0.03, x + q, 0.226, Z - 0.03, { r: 0.002, g: 2 }); }
  },
};
