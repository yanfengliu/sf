// What lies about where a family sits in the evening, as it was left the night before: on the low table an open book face down, glasses, the other half of the newspaper, a hydrangea from the garden in a jug; logs in a basket beside the fireplace; a rug people walk on. Builders as in pieces.js: x to the right, y up, z to the front, metres.
import { food } from './food.js';
import { through, tube } from './forms.js';
import { lay } from './laid.js';
import { M, byte } from './looks.js';
import { books } from './lived.js';
import { blend, tone } from './pen.js';

const { PI, sin, cos, min, max, sqrt, abs } = Math, TAU = 2 * PI, soft = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const enamel = (b, c, gloss = 200) => b.pen.mat(M.PAINT, c, byte(b.R()), gloss), paper = (b, c, kind = 0) => b.pen.mat(M.PAPERS, c, byte(b.R()), kind, 0), bound = (b, c) => b.pen.mat(M.CLOTH, c, byte(b.R()), 0, 0, 45);

// An open book, face down: its boards slope from the back to both sides, the leaves show at head and foot. col: its cloth, mark: colour of what is printed on it
export function bookDown(b, x, y, z, yaw, { w = 0.142, h = 0.108, col = '#2f5d62', mark = '#e6d3a1' } = {}) {
  const { pen } = b, n = pen.lod ? 4 : 14, rise = 0.027, T0 = 0.0024, up = s => { const q = abs(s); return 0.0030 + rise * (1 - q) ** 0.82 * (0.75 + 0.25 * q) - (q < 0.055 ? 0.0016 * (1 - q / 0.055) : 0); }; // s: -1..1 from edge to edge, h: half as long as the back
  pen.at({ p: [x, y, z], yaw }, () => {
    bound(b, col); pen.sheet((s, t) => [(s * 2 - 1) * w, up(s * 2 - 1), (t * 2 - 1) * h], n * 2, 2, { turn: -1 });
    for (const e of [-1, 1]) { pen.sheet((s, t) => [(s * 2 - 1) * w, up(s * 2 - 1) - T0 * t, e * h], n * 2, 1, { turn: e }); pen.sheet((s, t) => [e * w, up(1) - T0 * t, (s * 2 - 1) * h], 2, 1, { turn: -e }); }
    paper(b, '#e9dfc8'); for (const e of [-1, 1]) pen.sheet((s, t) => { const q = (s * 2 - 1) * 0.965; return [q * w, max(0.0002, (up(q) - T0) * (1 - t) + 0.0002), e * (h - 0.0035)]; }, n * 2, 1, { turn: e, uv: (s, t) => [s * 0.004, t * 0.03] });
    if (pen.lod) return; const patch = (s0, s1, t0, t1, c, lift = 0.00025) => { paper(b, c); pen.sheet((s, t) => { const q = s0 + (s1 - s0) * s; return [q * w, up(q) + lift, (t0 + (t1 - t0) * t) * h]; }, 6, 2, { turn: -1 }); };
    // On the front: a sun over two lines; on the back small type; on the spine two bands
    patch(0.16, 0.90, 0.44, 0.50, mark); patch(0.16, 0.90, -0.80, -0.76, mark); paper(b, mark); pen.sheet((s, t) => { const a = s * TAU, r = 0.17 * (0.02 + 0.98 * t), q = 0.53 + r * cos(a); return [q * w, up(q) + 0.0003, (-0.20 + r * sin(a) * w / h) * h]; }, 28, 3, { turn: 1 });
    patch(0.24, 0.82, 0.60, 0.66, tone(mark, 0.9)); patch(0.34, 0.72, 0.72, 0.75, tone(mark, 0.9)); patch(-0.045, 0.045, 0.62, 0.66, mark); patch(-0.045, 0.045, -0.66, -0.62, mark); for (let i = 0; i < 5; i++) patch(-0.86, -0.20 - (i === 4 ? 0.3 : 0), -0.30 + i * 0.09, -0.275 + i * 0.09, tone(mark, 0.8));
  }); pen.small(x - w * 0.8, y, z - h * 0.8, x + w * 0.8, y + 0.014, z + h * 0.8);
}
// A pair of glasses, folded, lying on the rims
export function glasses(b, x, y, z, yaw, c = '#3a2417') {
  const { pen } = b; if (pen.lod > 1) return; pen.at({ p: [x, y, z], yaw }, () => { pen.mat(M.PLASTIC, c, byte(b.R()), 190); const ring = e => Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU, k = abs(cos(a)) ** 0.72 * Math.sign(cos(a)), m = abs(sin(a)) ** 0.80 * Math.sign(sin(a)); return [e * 0.0335 + 0.0238 * k, 0.0215 + 0.0185 * m, 0.0016 * k * e]; });
    pen.at({ tilt: 1.30 }, () => { for (const e of [-1, 1]) tube(pen, ring(e), 0.0017, 7, 0.75); tube(pen, through([[-0.0105, 0.026, 0], [-0.004, 0.0300, 0.0012], [0.004, 0.0300, 0.0012], [0.0105, 0.026, 0]], 4), 0.0018, 7); for (const [e, d] of [[-1, 0.0050], [1, 0.0095]]) tube(pen, through([[e * 0.0590, 0.032, 0], [e * 0.0600, 0.0325, -d], [e * 0.020, 0.0300, -d - 0.001], [-e * 0.045, 0.026, -d], [-e * 0.064, 0.014, -d]], 4), 0.0015, 6, 1.5); });
  });
}
// One head of a hydrangea: many small flowers of four petals each, leaning away from its middle. c: middle, r: how big, cols: from its edge to its crown
function mophead(b, c, r, cols, seed) {
  const { pen } = b, N = pen.lod ? 26 : pen.fine ? 132 : 60, R = i => { const v = sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 1.62, q = sqrt(max(0, 1 - y * y)), a = i * 2.399963 + seed, n = [q * cos(a), y, q * sin(a)], k = r * (0.95 + 0.09 * R(i)), p = n.map((v, j) => c[j] + v * k * (j === 1 ? 0.80 : 1)), s = r * (0.150 + 0.045 * R(i + 500)) * (pen.lod ? 1.7 : pen.fine ? 1 : 1.35);
    let u = [-n[2], 0, n[0]], l = Math.hypot(...u) || 1; u = u.map(v => v / l); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], turn = R(i + 900) * PI, at = (g, h, up) => p.map((w, j) => w + u[j] * g + v[j] * h + n[j] * up);
    pen.mat(M.LEAF, blend(cols[0], cols[1], min(1, max(0, 0.5 + 0.5 * y + 0.35 * (R(i + 300) - 0.5)))), byte(R(i + 77)), 0, 0); const m = pen.fine ? 3 : 1;
    for (let e = 0; e < 4; e++) { const f = turn + e * PI / 2, cf = cos(f), sf = sin(f); pen.sheet((g, h) => { const o = h * s, w = s * 0.60 * sin(PI * min(0.93, 0.10 + h * 0.80)) * (2 * g - 1), z = s * (0.10 + 0.30 * h * h + 0.22 * (2 * g - 1) ** 2 * h); return at(o * cf - w * sf, o * sf + w * cf, z); }, m, m, { two: true }); }
  }
  if (pen.fine) { pen.mat(M.LEAF, tone(cols[0], 1.25), 4, 0, 0); for (let i = 0; i < N; i += 2) { const y = 1 - (i + 0.5) / N * 1.62, q = sqrt(max(0, 1 - y * y)), a = i * 2.399963 + seed; pen.ball(c[0] + q * cos(a) * r * 0.985, c[1] + y * r * 0.80, c[2] + q * sin(a) * r * 0.985, r * 0.016, { n: 6 }); } }
  pen.can([c[0], c[1] - r * 0.4, c[2]], [c[0], c[1] + r * 0.5, c[2]], r * 0.78, 2);
}
// A leaf from a to its tip t, w wide, folded along the middle and bent down
function leaf(b, a, t, w, col, sag = 0.02) { const { pen } = b, d = t.map((v, i) => v - a[i]), l = Math.hypot(...d), s = [d[2] / l, 0, -d[0] / l], k = Math.hypot(...s) || 1, n = pen.fine ? 10 : 4; pen.mat(M.LEAF, col, byte(b.R()), 0, 0); pen.sheet((u, v) => { const e = 2 * u - 1, q = w * max(0, sin(PI * v ** 0.80)) ** 0.9 * (1 + (pen.fine ? 0.05 * sin(v * 60) : 0)), o = -sag * 4 * v * (v - 0.35) + 0.22 * q * abs(e); return a.map((c, i) => c + d[i] * v + s[i] / k * e * q + (i === 1 ? o : 0)); }, pen.fine ? 6 : 2, n, { two: true }); }
// A jug of enamel with two heads of hydrangea in it
function hydrangea(b, x, y, z) {
  const { pen } = b, n = pen.lod ? 20 : 60; enamel(b, '#ece8dc', 215); pen.lathe(x, z, through([[0.043, y], [0.046, y + 0.003], [0.055, y + 0.040], [0.054, y + 0.075], [0.042, y + 0.112], [0.040, y + 0.128], [0.047, y + 0.148]], pen.lod ? 1 : 4), { n }); pen.hollow(() => pen.lathe(x, z, [[0.0455, y + 0.147], [0.0385, y + 0.128], [0.040, y + 0.105], [0, y + 0.100]], { n, inside: true, dim: (_, v) => 0.35 + 0.65 * max(0, min(1, (v - y - 0.10) / 0.045)) })); enamel(b, '#2f5277', 215); tube(pen, Array.from({ length: 41 }, (_, i) => [x + 0.0466 * cos(i / 40 * TAU), y + 0.148, z + 0.0466 * sin(i / 40 * TAU)]), 0.0017, 8);
  if (!pen.lod) { enamel(b, '#ece8dc', 215); tube(pen, through([[0.043, 0.128, 0], [0.066, 0.134, 0], [0.084, 0.108, 0], [0.078, 0.066, 0], [0.054, 0.046, 0]], 6).map(q => [x + q[0] * cos(2.2), y + q[1], z + q[0] * sin(2.2)]), 0.0042, 10, 1.5); }
  if (pen.lod > 1) { pen.mat(M.LEAF, '#7f93c4', 3, 0, 0); pen.ball(x, y + 0.23, z, 0.095, { n: 8 }); return; }
  pen.mat(M.PLASTIC, '#5f7a3c', 4, 40); for (const [q, e] of [[-0.030, -0.02], [0.045, 0.03]]) pen.rod([x, y + 0.10, z], [x + q, y + 0.20, z + e], 0.0030, { n: 8 });
  for (const [a, l, h, w] of [[0.5, 0.135, 0.125, 0.042], [2.0, 0.120, 0.150, 0.038], [3.5, 0.140, 0.118, 0.044], [5.1, 0.110, 0.140, 0.036]]) leaf(b, [x + 0.030 * cos(a), y + 0.142, z + 0.030 * sin(a)], [x + l * cos(a), y + h, z + l * sin(a)], w, a > 3 ? '#4f7a3a' : '#5c8742', 0.022);
  mophead(b, [x - 0.040, y + 0.232, z - 0.022], 0.082, ['#8f86cf', '#6f97d6'], 1.7); mophead(b, [x + 0.062, y + 0.208, z + 0.040], 0.072, ['#c48bc0', '#8c8fd4'], 4.1);
  pen.small(x - 0.04, y, z - 0.04, x + 0.04, y + 0.14, z + 0.04);
}
// Books lying on each other: [how thick, how tall, cloth, marker]
const pile = (b, x, y, z, yaw, list) => { let q = y; for (const [t, h, c, mark] of list) { b.pen.at({ p: [x, q, z], yaw: yaw + 0.10 * sin(q * 900) }, () => b.pen.at({ p: [h / 2, 0, 0.07], roll: PI / 2 }, () => books(b, 0, 0, 0, [[t, h, c, 0, mark]]))); q += t + 0.0008; } return q; };

export const PARLOUR = {
  bricktower() { /* close/bricks.js draws it; the plan keeps its place free */ },
  // The low table: whoever sat here last has read. The lens comes from its right end (x > 0); somebody sits behind it (z < 0)
  table(b) {
    const { h } = b; bookDown(b, 0.240, h, 0.085, 0.42); glasses(b, 0.395, h, -0.075, 0.5); food.news(b, 0.080, h, -0.135, 1.32); pile(b, -0.330, h, 0.060, PI / 2 - 0.22, [[0.034, 0.262, '#7a3b2c'], [0.026, 0.238, '#d6c48f'], [0.019, 0.214, '#35564f', '#e9c9b4']]);
    hydrangea(b, -0.085, h, 0.120); lay.plate(b, 0.075, h, 0.185, 0.072, '#e6e2d4'); food.crumbs(b, 0.075, h + 0.0058, 0.185, 0.040, 40); lay.cup(b, -0.150, h, -0.110, 0.9, { kind: 'mug', col: '#b8593a', what: 'coffee', fill: 0.42 });
  },
  // Logs in a basket of willow
  logs(b) {
    const { pen, R } = b, r = b.w / 2, h = b.h, n = pen.lod ? 20 : 56; pen.mat(M.WICKER, '#a07a48', byte(R()), 0); pen.lathe(0, 0, through([[r * 0.80, 0], [r * 0.90, h * 0.30], [r * 0.99, h * 0.75], [r, h]], 4), { n }); pen.hollow(() => pen.lathe(0, 0, [[r - 0.012, h], [r * 0.95 - 0.012, h * 0.7], [r * 0.80 - 0.012, h * 0.2], [0, h * 0.2]], { n, inside: true, dim: (_, v) => 0.25 + 0.75 * max(0, min(1, v / h)) })); tube(pen, Array.from({ length: 49 }, (_, i) => [(r - 0.004) * cos(i / 48 * TAU), h, (r - 0.004) * sin(i / 48 * TAU)]), 0.0125, 10);
    if (pen.lod < 2) for (const e of [0, PI]) tube(pen, through([[r - 0.010, h - 0.01, -0.07], [r + 0.012, h + 0.065, -0.045], [r + 0.014, h + 0.082, 0], [r + 0.012, h + 0.065, 0.045], [r - 0.010, h - 0.01, 0.07]], 5).map(q => [q[0] * cos(e) - q[2] * sin(e), q[1], q[0] * sin(e) + q[2] * cos(e)]), 0.0085, 8);
    for (const [x, z, l, q, lean, a] of [[-0.075, 0.035, 0.36, 0.047, 0.16, 2.6], [0.055, 0.075, 0.33, 0.041, 0.13, 1.0], [0.080, -0.045, 0.39, 0.050, 0.12, 5.6], [-0.030, -0.085, 0.35, 0.044, 0.15, 4.3], [-0.115, -0.045, 0.30, 0.035, 0.10, 3.4], [0.010, 0.000, 0.41, 0.038, 0.05, 0.4]]) { const o = [x, 0.055, z], e = [x + sin(lean) * cos(a) * l, 0.055 + cos(lean) * l, z + sin(lean) * sin(a) * l], d = e.map((v, i) => v - o[i]), k = Math.hypot(...d), t = d.map(v => v / k); pen.mat(M.WOOD, tone('#6a5440', 0.8 + 0.35 * R()), byte(R()), 8, 0); pen.rod(o, e, q, { n: pen.lod ? 9 : 22, r1: q * 0.95 });
      if (!pen.lod) { const s = [t[1], -t[0], 0], m = Math.hypot(...s), u = s.map(v => v / m), v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; for (const [g, c, up] of [[q * 0.95, '#d8b98a', 0.0004], [q * 0.70, '#c9a271', 0.0007], [q * 0.44, '#d3b181', 0.0010], [q * 0.20, '#b98d5c', 0.0013]]) { pen.mat(M.WOOD, c, byte(R()), 10, 0); pen.sheet((i, j) => e.map((w, y) => w + t[y] * up + g * j * (u[y] * cos(i * TAU) + v[y] * sin(i * TAU)) * (1 + 0.05 * sin(i * 19 + x * 90))), 22, 1, { two: true }); } } }
    pen.can([0, 0, 0], [0, h, 0], r * 0.95, 2);
  },
};
// A rug that lies as rugs do: it has a thickness, low waves where people walk, one corner that has been kicked up, and threads at both its narrow ends. Drawn with whatever the pen holds; edge: the colour of its rim. p.kick [z, reach]: where the end at -x has been pushed up by those who come in
export function walked(b, w, d, edge) {
  const { pen } = b, K = b.p.kick, W = w / 2, D = d / 2, rise = (x, z) => { const near = min(W - abs(x), D - abs(z)), q = Math.hypot(W + x, D - z), up = soft(0.30, 0.0, q) ** 1.6; return 0.0085 + 0.0030 * (sin(x * 4.3 + z * 2.1 + 0.6) + 0.7 * sin(x * 2.2 - z * 6.4 + 2.0)) * soft(0, 0.12, near) + 0.034 * up + (K ? 0.044 * soft(K[1], 0, abs(z - K[0])) * soft(0.30, 0, W + x) ** 1.4 : 0); }, n = 44, m = 32;
  pen.sheet((s, t) => { const x = -W + w * s, z = -D + d * t; return [x, rise(x, z), z]; }, n, m, { turn: -1, uv: (s, t) => [-W + w * s, -D + d * t, W, D] });
  pen.mat(M.CLOTH, tone(edge, 0.75), 3, 0, 0, 200); const under = y => max(0.0004, y - (y > 0.014 ? 0.0085 : 0.0145)); for (const e of [-1, 1]) { pen.sheet((s, t) => { const x = -W + w * s, y = rise(x, e * D); return [x, y + (under(y) - y) * t, e * (D + 0.0004)]; }, n, 1, { two: true }); pen.sheet((s, t) => { const z = -D + d * s, y = rise(e * W, z); return [e * (W + 0.0004), y + (under(y) - y) * t, z]; }, m, 1, { two: true }); }
  pen.sheet((s, t) => { const x = -W + 0.42 * s, z = D - 0.42 * t; return [x, rise(x, z) - 0.0062, z]; }, 10, 10, { turn: -1 }); // the back of the corner that is up
  if (K) pen.sheet((s, t) => { const x = -W + 0.30 * s, z = K[0] + K[1] * (1 - 2 * t); return [x, max(0.0003, rise(x, z) - 0.0062), z]; }, 8, 10, { turn: -1 });
  pen.mat(M.CLOTH, '#e3d9c0', 5, 0, 0, 120); const k = Math.round(d / 0.0125), R = i => { const v = sin(i * 91.7) * 4375.85; return v - Math.floor(v); }; for (const e of [-1, 1]) for (let i = 0; i < k; i++) { const z = -D + (i + 0.5) * d / k, l = 0.046 + 0.012 * R(i + e * 300), a = (R(i * 3 + e * 77) - 0.5) * 0.9, y0 = rise(e * W, z) - 0.003, mid = [e * (W + l * 0.5), min(y0, 0.0045), z + sin(a) * l * 0.35], end = [e * (W + l * cos(a)), 0.0022, z + sin(a) * l + 0.006 * (R(i + 9) - 0.5)]; tube(pen, [[e * (W - 0.001), y0, z], mid, end], [0.0019, 0.0021, 0.0024], 5); }
}
