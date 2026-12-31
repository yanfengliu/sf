// What a family has round it in the evening: a low lamp over the table, a small one under the cupboards, photographs and pictures close together on a wall, a red paper cut in the window, what stands on a worktop. Builders as in pieces.js: x to the right, y up, z to the front, metres. Nothing here has a name on it, and none of the pictures copies a real one.
import { tube } from './forms.js';
import { food } from './food.js';
import { M, byte } from './looks.js';
import { blend, tone } from './pen.js';
import { ARTS, INK, KIDS, PAINT, PHOTOS, Sheet } from './pictures.js';
import { LIVED } from './lived.js';
import { tableLamp } from './pieces.js';

const { PI, sin, cos, min, max, floor } = Math, TAU = 2 * PI;
const enamel = (b, c, gloss = 200) => b.pen.mat(M.PAINT, c, byte(b.R()), gloss), brass = (b, r = 70) => b.pen.mat(M.METAL, '#a88f55', byte(b.R()), r), dark = (b, c = '#22201f', gloss = 120) => b.pen.mat(M.PLASTIC, c, byte(b.R()), gloss), china = (b, c, s = 30) => b.pen.mat(M.CHINA, c, byte(b.R()), s);

// ---- lamps; y 0 is the ceiling
// A cap of enamelled steel on a long cord, low over a table: its light stays on the table and on the faces round it, the walls get what comes back from there. p.hang: how high over the floor its rim is, millimetres; p.wide: how wide it is; p.col: its colour outside; p.from: [x, z] millimetres, where its cord leaves the ceiling, if not straight above
export function lampCap(b) {
  const { pen, p, R } = b, r = (p.wide ?? 430) / 2000, h = r * 0.88, y = (p.hang ?? 1580) / 1000 - p.room3, L = b.lamp([0, y + 0.035, 0], 0.085, '#ffdba8', 1, 1), prof = [[0.026, h], [0.036, h - 0.004], [0.050, h - 0.016], [r * 0.40, h * 0.76], [r * 0.62, h * 0.52], [r * 0.82, h * 0.25], [r * 0.95, h * 0.06], [r, 0]].reverse().map(q => [q[0], y + q[1]]), n = pen.lod ? 28 : 72;
  enamel(b, p.col ?? '#23463a', 215); pen.lathe(0, 0, prof, { n }); enamel(b, '#e9e2cf', 200); pen.lathe(0, 0, [[r, y], [r + 0.0022, y - 0.0012], [r + 0.0022, y - 0.0034], [r - 0.0005, y - 0.0046], [r - 0.0022, y - 0.003]], { n });
  pen.mat(M.GLOW, '#f6eedb', byte(R()), L, 150); pen.lathe(0, 0, prof.map(q => [max(0, q[0] - 0.0022), q[1] - 0.0012]), { n, inside: true }); pen.mat(M.GLOW, '#fff4dc', 1, L, 255); pen.ball(0, y + h * 0.38, 0, 0.030, { n: 14, ry: 0.036 });
  brass(b); pen.lathe(0, 0, [[0.026, y + h - 0.001], [0.029, y + h + 0.004], [0.024, y + h + 0.012], [0.015, y + h + 0.030], [0.013, y + h + 0.048], [0.005, y + h + 0.054]], { n: 26 }); const f = (p.from ?? [0, 0]).map(v => v / 1000), top = -0.016, a = [0, y + h + 0.05, 0]; dark(b, '#3a2c22', 30);
  if (f[0] || f[1]) { const l = Math.hypot(f[0], f[1]), P = [], q = -0.075; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([0, a[1] + (q - a[1]) * t, 0]); } tube(pen, P, 0.0032, 7); const S = []; for (let i = 0; i <= 18; i++) { const t = i / 18; S.push([f[0] * t, q + (top - q) * t - 0.16 * l * 4 * t * (1 - t) * 0.6, f[1] * t]); } tube(pen, S, 0.0032, 7); brass(b); pen.rod([0, 0, 0], [0, q - 0.004, 0], 0.0022, { n: 7 }); } else tube(pen, Array.from({ length: 9 }, (_, i) => [0, a[1] + (top - a[1]) * i / 8, 0]), 0.0032, 7);
  brass(b); pen.at({ p: [f[0], 0, f[1]] }, () => pen.lathe(0, 0, [[0.006, -0.022], [0.030, -0.018], [0.046, -0.009], [0.050, 0]], { n: 26 }));
}
// A ball of milk glass on a rod: it shines to all sides, brightest on what stands close below. p.hang: how high over the floor its middle is, millimetres
export function lampBall(b) {
  const { pen, p, R } = b, r = 0.135, y = (p.hang ?? 2050) / 1000 - p.room3, n = pen.lod ? 24 : 72, L = b.lamp([0, y, 0], r, '#ffe2bb', 1), k = 1.02, P = []; pen.mat(M.GLOW, '#f7efdf', byte(R()), L, 205); for (let i = 0; i <= 26; i++) { const a = -PI / 2 + (PI * 0.915) * i / 26; P.push([max(0, r * k * cos(a)), y + r * 0.96 * sin(a)]); } pen.lathe(0, 0, P, { n });
  const t = P.at(-1), c = t[1]; brass(b); pen.lathe(0, 0, [[t[0] + 0.0015, c - 0.004], [t[0] + 0.008, c - 0.001], [t[0] + 0.009, c + 0.010], [t[0] + 0.003, c + 0.022], [t[0] * 0.72, c + 0.034], [0.014, c + 0.044], [0.011, c + 0.062], [0.0065, c + 0.068]], { n: pen.lod ? 16 : 44 }); pen.rod([0, c + 0.06, 0], [0, -0.02, 0], 0.0062, { n: pen.lod ? 6 : 16 }); pen.lathe(0, 0, [[0.0075, -0.040], [0.016, -0.034], [0.044, -0.020], [0.060, -0.008], [0.062, 0]], { n: pen.lod ? 14 : 40 });
  if (!pen.lod) for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4, x = cos(a), z = sin(a), q = t[0] + 0.009; pen.rod([x * q, c + 0.004, z * q], [x * (q + 0.009), c + 0.004, z * (q + 0.009)], 0.0021, { n: 8 }); pen.ball(x * (q + 0.011), c + 0.004, z * (q + 0.011), 0.0036, { n: 10 }); }
}
// A short lamp under a wall cupboard
export function underLamp(b) { const { pen, R } = b, L = b.lamp([0, -0.055, 0.02], 0.05, '#ffd9a4', b.p.power === undefined ? 0.12 : 1, 1); /* the power of a piece is counted in cell.js */ enamel(b, '#e6e2d8', 120); pen.box(-0.24, -0.026, -0.035, 0.24, 0, 0.035, { r: 0.006, skip: 'D' }); pen.mat(M.GLOW, '#fff4dc', byte(R()), L, 235); pen.box(-0.232, -0.034, -0.028, 0.232, -0.024, 0.028, { r: 0.005, skip: 'U' }); }

// ---- on a worktop, each with its middle at x, z on the height y
const bottle = (b, x, y, z, r, h, glass, lid, label, fill = 1) => {
  const { pen } = b, n = pen.lod ? 14 : 40, neck = r * 0.34, s = h * 0.62; china(b, glass, 12); pen.lathe(x, z, [[0, y + 0.001], [r * 0.9, y], [r, y + 0.004], [r, y + s], [r * 0.93, y + s + r * 0.35], [r * 0.62, y + s + r * 0.95], [neck * 1.08, y + s + r * 1.45], [neck, y + s + r * 1.9], [neck, y + h - 0.018]], { n }); void fill;
  dark(b, lid, 150); pen.lathe(x, z, [[neck * 1.25, y + h - 0.020], [neck * 1.30, y + h - 0.018], [neck * 1.30, y + h - 0.002], [neck * 1.18, y + h], [0, y + h + 0.0004]], { n: pen.lod ? 10 : 28 }); if (label && pen.lod < 2) { pen.mat(M.PAPERS, label[0], byte(b.R()), 0, 0); pen.lathe(x, z, [[r + 0.0004, y + h * 0.14], [r + 0.0004, y + h * 0.50]], { n }); pen.mat(M.PAPERS, label[1], byte(b.R()), 0, 0); for (const [u, v] of [[0.155, 0.185], [0.455, 0.485], [0.27, 0.38]]) pen.lathe(x, z, [[r + 0.0007, y + h * u], [r + 0.0007, y + h * v]], { n }); } pen.can([x, y, z], [x, y + h, z], r * 0.9, 1);
};
export const GOODS = {
  // A small lamp with a shade of cloth; the piece it belongs to says lamp: true
  lamp(b, x, y, z, s = 0.8) { tableLamp(b, x, y, z, s); },
  // A rice cooker keeping warm: a cream body with a round shoulder, a lid with a knob, a switch and its small light
  ricecooker(b, x, y, z) { const { pen } = b, n = pen.lod ? 20 : 60, r = 0.128, h = 0.175; dark(b, '#5a4a3c', 60); pen.lathe(x, z, [[r * 0.86, y], [r * 0.88, y + 0.012]], { n }); dark(b, '#ece3cd', 150); pen.lathe(x, z, [[r * 0.90, y + 0.010], [r * 0.985, y + 0.016], [r, y + 0.030], [r, y + h - 0.012], [r * 1.01, y + h - 0.004], [r * 1.01, y + h + 0.002], [r * 0.97, y + h + 0.004]], { n }); pen.mat(M.METAL, '#c9c9c6', byte(b.R()), 60); pen.lathe(x, z, [[r * 0.965, y + h + 0.003], [r * 0.955, y + h + 0.008], [r * 0.80, y + h + 0.026], [r * 0.5, y + h + 0.038], [r * 0.2, y + h + 0.043], [0, y + h + 0.0435]], { n }); dark(b, '#1f1c1a', 150); pen.lathe(x, z, [[0.012, y + h + 0.042], [0.010, y + h + 0.050], [0.019, y + h + 0.058], [0.020, y + h + 0.064], [0.014, y + h + 0.069], [0, y + h + 0.070]], { n: 26 });
    for (const e of [-1, 1]) { dark(b, '#1f1c1a', 120); pen.box(x + e * r * 0.985 - 0.012, y + h - 0.050, z - 0.034, x + e * (r + 0.026) + 0.004 * e, y + h - 0.030, z + 0.034, { r: 0.006 }); } dark(b, '#d8ceb6', 120); pen.box(x - 0.034, y + 0.018, z + r - 0.014, x + 0.034, y + 0.088, z + r + 0.010, { r: 0.005 }); dark(b, '#1f1c1a', 160); pen.box(x - 0.014, y + 0.024, z + r + 0.008, x + 0.014, y + 0.040, z + r + 0.020, { r: 0.004 }); pen.mat(M.GLOW, '#ff8a2a', 3, 0, 255, 1); pen.at({ p: [x, y + 0.068, z + r + 0.0104], tilt: PI / 2 }, () => pen.disc(0, 0, 0, 0.0042, 1, 16)); pen.can([x, y, z], [x, y + h + 0.05, z], r, 1); pen.block(x - r, y, z - r, x + r, y + h, z + r); },
  // Oil, soy sauce, vinegar and sesame oil on a tray of tin
  oils(b, x, y, z) { const { pen } = b; pen.mat(M.METAL, '#8f8a80', byte(b.R()), 110); pen.box(x - 0.175, y, z - 0.055, x + 0.175, y + 0.0035, z + 0.055, { r: 0.0015 }); const q = y + 0.004; bottle(b, x - 0.122, q, z - 0.004, 0.042, 0.292, '#c9962a', '#c33a26', ['#efe3b6', '#b3302a']); bottle(b, x - 0.030, q, z + 0.006, 0.033, 0.252, '#1c0b06', '#b52a22', ['#e8dcc0', '#8a1f1c']); bottle(b, x + 0.046, q, z - 0.010, 0.031, 0.236, '#3a1408', '#2a2622', ['#e6c65a', '#3a2a1a']); bottle(b, x + 0.121, q, z + 0.004, 0.027, 0.186, '#5a2a10', '#c9a94a', ['#d9462f', '#f0dca0']); },
  // A tall flask for tea, enamelled, with a steel cap
  thermos(b, x, y, z, col = '#a8302a') { const { pen } = b, n = pen.lod ? 18 : 48, r = 0.062, h = 0.300; enamel(b, col, 215); pen.lathe(x, z, [[r * 0.94, y], [r, y + 0.006], [r, y + h * 0.78], [r * 0.92, y + h * 0.86], [r * 0.66, y + h * 0.92], [r * 0.62, y + h * 0.94]], { n }); pen.mat(M.METAL, '#c6c6c3', byte(b.R()), 45); pen.lathe(x, z, [[r * 0.64, y + h * 0.935], [r * 0.66, y + h * 0.945], [r * 0.60, y + h + 0.040], [r * 0.52, y + h + 0.046], [0, y + h + 0.047]], { n }); pen.lathe(x, z, [[r + 0.0012, y + 0.002], [r + 0.0016, y + 0.010], [r + 0.0008, y + 0.014]], { n }); enamel(b, '#f0e2c0', 215); for (const k of [0.16, 0.70]) pen.lathe(x, z, [[r + 0.0003, y + h * k], [r + 0.0003, y + h * k + 0.006]], { n }); dark(b, '#26221f', 90); tube(pen, Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + PI * i / 12; return [x + r * 0.92 + 0.034 * cos(a), y + h * 0.50 + 0.074 * sin(a), z]; }), 0.0062, 8); pen.can([x, y, z], [x, y + h, z], r, 1); },
  // Chopsticks, a ladle and a slotted spoon in a jar of glazed clay
  chopsticks(b, x, y, z) { const { pen, R } = b, n = pen.lod ? 14 : 40; china(b, '#5f7f86', 40); pen.lathe(x, z, [[0.036, y], [0.043, y + 0.004], [0.047, y + 0.050], [0.044, y + 0.110], [0.046, y + 0.124], [0.0445, y + 0.126]], { n }); pen.hollow(() => { china(b, '#dfe3dc', 40); pen.lathe(x, z, [[0.0425, y + 0.126], [0.040, y + 0.108], [0.043, y + 0.050], [0, y + 0.012]], { n, inside: true, dim: (_, v) => 0.4 + 0.6 * min(1, (v - y) / 0.12) }); }); for (let i = 0; i < 11; i++) { const a = R() * TAU, k = 0.018 * R(), u = [cos(a) * k, sin(a) * k], v = [cos(a + 0.6) * (0.030 + 0.012 * R()), sin(a + 0.6) * (0.030 + 0.012 * R())], h = 0.215 + 0.03 * R(); pen.mat(M.WOOD, i % 3 ? '#b98a52' : '#7a1f1a', byte(R()), 90); pen.rod([x + u[0], y + 0.014, z + u[1]], [x + v[0], y + h, z + v[1]], 0.0024, { r1: 0.0036, n: 6, caps: true }); } pen.can([x, y, z], [x, y + 0.12, z], 0.044, 1); },
  // Mandarins on a plate
  oranges(b, x, y, z) { food.bowl(b, x, y, z, 0.125, [['orange', -0.36, 0.17, 0.22, 0.86, [0.4, 1, 0.3]], ['orange', 0.36, 0.17, 0.20, 0.84, [0.9, 2.2, -0.4]], ['orange', 0.02, 0.17, -0.40, 0.88, [-0.6, 0.4, 0.5]], ['orange', -0.40, 0.17, -0.30, 0.82, [0.2, 0.4, 1.5]], ['orange', 0.04, 0.58, 0.02, 0.86, [-0.2, 0.9, 0.5]]]); },
  // Bowls one in the other
  bowls(b, x, y, z) { const { pen } = b; for (let i = 0; i < 4; i++) { const q = y + i * 0.0155; china(b, '#edeae0'); pen.lathe(x, z, [[0.027, q], [0.029, q + 0.005], [0.040, q + 0.012], [0.055, q + 0.034], [0.063, q + 0.056], [0.0645, q + 0.060], [0.0630, q + 0.0612], [0.053, q + 0.036], [0.030, q + 0.014], [0, q + 0.010]], { n: pen.lod ? 18 : 48 }); china(b, '#2f5a8f'); pen.lathe(x, z, [[0.0625, q + 0.0525], [0.0641, q + 0.0560], [0.0638, q + 0.0580]], { n: pen.lod ? 18 : 48 }); } pen.can([x, y, z], [x, y + 0.10, z], 0.060, 1); },
};

export const FAMILY = {
  // Things on a worktop or a sideboard, its height is the y of the piece. p.list: [[name, x, z millimetres, turned by], …]
  goods(b) { if (b.pen.lod > 1) return; for (const [name, x, z, a = 0, ...more] of b.p.list) b.pen.at({ p: [x / 1000, 0, z / 1000], yaw: a }, () => GOODS[name](b, 0, 0, 0, ...more)); },
  // Pictures close together on a wall. p.set: [[x of the middle, y of the middle, w, h, what, colour of the frame, askew], …] from the middle of its foot, millimetres; what: a name in ARTS or PHOTOS (pictures.js)
  photowall(b) {
    const { pen, p, d } = b; if (pen.lod > 1) return; for (const [x, y, w, h, what, col = '#4a3020', a = 0] of p.set) pen.at({ p: [x / 1000, (y - h / 2) / 1000, 0] }, () => LIVED.snapshot({ ...b, w: w / 1000, h: h / 1000, d, p: { ...p, a, col, art: what } }));
  },
  // A round paper cut in red, stuck to the inside of a pane: seen from both sides, with the evening behind it
  papercut(b) {
    const { pen, w, R } = b; if (pen.lod > 1) return; const r = w / 2, c = b.p.col ?? '#c0201c';
    for (const f of [1, -1]) { const s = new Sheet(pen, (u, v, k) => [u, r + v, f * (0.0002 + k * 0.05), 0, 0, f], R, { fine: pen.fine ? 1 : 0.6, ink: 0, lift: 0.00002 }), ring = (q, t, wave = 0, m = 0) => { const P = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU; P.push([cos(a) * (q + wave * cos(a * m)), sin(a) * (q + wave * cos(a * m))]); } s.stroke(P, t, c, { ink: 0, step: 0.006 }); };
      ring(r * 0.93, r * 0.055, r * 0.035, 16); ring(r * 0.80, r * 0.030); ring(r * 0.30, r * 0.040); s.round(0, 0, r * 0.085, c, 0); const at = (q, a) => [cos(a) * q * r, sin(a) * q * r];
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; for (const e of [-1, 1]) { s.stroke([at(0.31, a + e * 0.02), at(0.46, a + e * 0.26), at(0.62, a + e * 0.25), at(0.79, a)], [r * 0.040, r * 0.062, r * 0.050, r * 0.026], c, { ink: 0 }); s.stroke([at(0.10, a), at(0.18, a + e * 0.30), at(0.29, a + e * 0.05)], [r * 0.030, r * 0.040, r * 0.024], c, { ink: 0 }); } s.stroke([at(0.36, a), at(0.50, a), at(0.66, a)], [r * 0.020, r * 0.052, r * 0.014], c, { ink: 0 }); const m = a + TAU / 16; s.stroke([at(0.44, m), at(0.58, m - 0.10), at(0.70, m), at(0.80, m)], [r * 0.022, r * 0.036, r * 0.044, r * 0.026], c, { ink: 0 }); s.round(...at(0.865, m), r * 0.036, c, 0, undefined, 18); s.round(...at(0.52, m), r * 0.024, c, 0, undefined, 14); }
    }
  },
};
// Notes, drawings and magnets on the door of a refrigerator. list: [[what, x, y millimetres from the middle of its foot, w, h, askew], …], what: a drawing in KIDS, or note, list, bill; z: the face of the door
export function pinned(b, z, list) {
  const { pen, R } = b, S = ['#c0392b', '#2f6fb0', '#e0b23a', '#3f8a55', '#22201f', '#e8e4da']; list.forEach(([what, X, Y, W, H, a = 0], i) => { const x = X / 1000, y = Y / 1000, w = W / 1000, h = H / 1000, c = cos(a), q = sin(a), curl = (u, v) => 0.0016 * (1 + sin(u * 31 + i)) + 0.006 * max(0, -v / h - 0.1) ** 2 * 4, s = new Sheet(pen, (u, v, k) => [x + u * c - v * q, y + u * q + v * c, z + 0.0008 + curl(u, v) + k, 0, 0, 1], R, { fine: pen.fine ? 1 : 0.35, bend: 0.03, seed: byte(R()) });
    s.paper(w, h, what === 'bill' ? '#d9e6d2' : what === 'list' ? '#f0e3a8' : '#f2efe6', what in KIDS ? 0 : 1, 6, 8); if (what in KIDS && !pen.lod) KIDS[what](s, w, h); const m = [x - (h / 2 - 0.014) * -q, y + (h / 2 - 0.014) * c]; pen.at({ p: [m[0], m[1], z + 0.004], tilt: PI / 2 }, () => { dark(b, S[(i * 5 + floor(R() * 6)) % 6], 130); pen.lathe(0, 0, [[0.0125, 0], [0.0125, 0.0045], [0.0105, 0.0062], [0, 0.0066]], { n: pen.lod ? 10 : 26 }); }); });
}
void ARTS; void INK; void PAINT; void blend; void tone;
