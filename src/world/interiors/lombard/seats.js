// The armchair of the cat, the lamp beside the sofa, the rugs, and the scroll beside the chimney.
import { blanket } from '../../assets/cats/blanket.js';
import { Draped } from '../draped.js';
import { through, tube } from '../forms.js';
import { M, byte, pack } from '../looks.js';
import { PIECES, cloth } from '../pieces.js';
import { walked } from '../parlour.js';
import { LIVING } from './plan.js';
import { printed, sizeOf } from './prints.js';

const { PI, abs, cos, max, sin } = Math, wood = (b, c, g) => b.pen.mat(M.WOOD, c, byte(b.R()), g), metal = (b, c, r) => b.pen.mat(M.METAL, c, byte(b.R()), r);
export const SEATS = {
  // The cat's armchair: tartan, square arms, and on its seat a folded wool blanket with the hollow the cat has made in it. The cat's own file (tools/film/housecat.mjs) relies on the middle of the seat (9 cm before the middle of the chair) and on its height (45.2 cm)
  catchair(b) { const { pen, p, t } = b; b.p = { ...p, places: 1, cloth: ['#26323f', '#2a2408'] /* night blue wool with a dark stripe */ }; b.t = { ...t, hue: t.hue2 + 0.37, style: 'modern' }; PIECES.sofa(b); b.p = p; b.t = t; if (pen.lod > 1) return; const B = blanket({ mid: [0, 0.09], top: 0.452, w: 0.46, d: 0.47 }); cloth(b, '#3f5a4a', 2, '#24352f'); new Draped(B, B.P, B.light).draw(pen); },
  // The lamp beside the sofa is on: a stem of brass gone dull, a shade of pleated linen with a braid at both ends, a cord to pull
  flatlamp(b) {
    const { pen, R } = b, H = 1.50, lo = pen.lod, L = b.lamp([0, H + 0.05, 0], 0.13, '#ffd7a0', b.p.bright ?? 1, 2); metal(b, '#8f7440', 85); pen.lathe(0, 0, [[0, 0.0005], [0.150, 0.0005], [0.152, 0.006], [0.146, 0.012], [0.110, 0.019], [0.052, 0.028], [0.026, 0.040], [0.016, 0.060], [0.012, 0.085]], { n: lo ? 20 : 56 }); pen.lathe(0, 0, [[0.0110, 0.08], [0.0110, 0.62], [0.0165, 0.632], [0.0165, 0.648], [0.0105, 0.66], [0.0105, 1.18], [0.0170, 1.195], [0.0190, 1.215], [0.0125, 1.235], [0.0095, 1.26], [0.0095, H - 0.02]], { n: lo ? 12 : 28 });
    const y0 = H - 0.105, y1 = H + 0.185, N = 96, r = t => 0.222 - 0.082 * t - 0.006 * sin(PI * t), f = (s, t, o = 0) => { const a = s * 2 * PI, q = r(t) + 0.0017 * cos(a * N) * (lo ? 0 : 1) - 0.006 * max(0, cos(a - 0.9)) ** 12 * sin(PI * t) + o; return [cos(a) * q, y0 + (y1 - y0) * t, sin(a) * q]; }; if (lo > 1) { pen.mat(M.GLOW, '#eddcb6', 3, L, 150); pen.lathe(0, 0, [[0.22, y0], [0.14, y1]], { n: 12 }); return; }
    pen.mat(M.GLOW, '#e6d2a6', byte(R()), L, 120, 2); pen.sheet((s, t) => f(s, t), lo ? 48 : N * 5, 9, { turn: -1, uv: (s, t) => [s * 1.15, t * 0.29], dim: (s, t) => (0.74 + 0.26 * sin(PI * (0.12 + 0.76 * t))) * (0.90 + 0.10 * cos(s * 2 * PI * N)) }); pen.mat(M.GLOW, '#f3e4c0', byte(R()), L, 168, 2); pen.sheet((s, t) => f(s, t, -0.0022), lo ? 32 : 96, 4, { turn: 1, uv: (s, t) => [s * 1.15, t * 0.29] });
    for (const [t, k] of [[0.012, 0.0032], [0.988, 0.0026]]) { cloth(b, '#a58a5a', 0, '#a58a5a'); tube(pen, Array.from({ length: 73 }, (_, i) => f(i / 72 + 0.001, t, 0.0016)), k, 8); }
    pen.mat(M.GLOW, '#fff2d8', 1, L, 255); pen.ball(0, H + 0.045, 0, 0.030, { n: lo ? 8 : 20, ry: 0.042 }); if (lo) return; metal(b, '#8f7440', 85); for (let i = 0; i < 3; i++) { const a = 0.4 + i * 2 * PI / 3; pen.rod([0, y1 - 0.010, 0], [cos(a) * (r(1) - 0.003), y1 - 0.006, sin(a) * (r(1) - 0.003)], 0.0016, { n: 6 }); } pen.ball(0, y1 + 0.004, 0, 0.008, { n: 14 }); tube(pen, through([[0.045, H - 0.03, 0.05], [0.046, H - 0.10, 0.051], [0.045, H - 0.19, 0.052]], 6), 0.0011, 6); pen.ball(0.045, H - 0.196, 0.052, 0.0056, { n: 12 });
  },
  // The old carpet under the low table: indigo and cream once, faded by forty years of afternoon sun
  flatcarpet(b) { const { pen, w, d, R } = b, W = w / 2, D = d / 2, c = '#36465c'; pen.mat(M.RUG, c, byte(R()), 5, pack('#dbdbaa'), pack('#b69255')); if (pen.fine) return void walked(b, w, d, c); pen.quad([-W, 0.011, -D], [W, 0.011, -D], [W, 0.011, D], [-W, 0.011, D], [0, 1, 0], [[-W, -D], [W, -D], [W, D], [-W, D]], W, D); },
  // A flat-woven rug, thin, with fringes at both ends: what the boy plays on
  flatkilim(b) {
    const { pen, w, d, R } = b, W = w / 2, D = d / 2, y = (x, z) => 0.0056 + 0.0011 * sin(x * 7.3 + z * 2.1) * sin(z * 5.1 - x), bow = (x, z) => 0.006 * sin(z * 3.7 + 0.4) * (x / W) + 0.004 * sin(x * 4.1); pen.mat(M.RUG, '#80604f', byte(R()), 2, pack('#b6b6aa'), pack('#494955')); if (pen.lod) return void pen.quad([-W, 0.006, -D], [W, 0.006, -D], [W, 0.006, D], [-W, 0.006, D], [0, 1, 0], [[-W, -D], [W, -D], [W, D], [-W, D]], W, D);
    pen.sheet((s, t) => { const x = -W + w * s, z = -D + d * t; return [x + bow(x, z), y(x, z), z + bow(z, x) * 0.6]; }, 30, 36, { turn: -1, uv: (s, t) => [-W + w * s, -D + d * t, W, D] }); pen.mat(M.CLOTH, '#5d3a31', 3, 0, 0, 160); for (const e of [-1, 1]) { pen.sheet((s, t) => { const z = -D + d * s, x = e * W; return [x + bow(x, z) + e * 0.0004, y(x, z) * (1 - t), z + bow(z, x) * 0.6]; }, 36, 1, { two: true }); pen.sheet((s, t) => { const x = -W + w * s, z = e * D; return [x + bow(x, z), y(x, z) * (1 - t), z + bow(z, x) * 0.6 + e * 0.0004]; }, 30, 1, { two: true }); }
    pen.mat(M.CLOTH, '#cdbf9f', 5, 0, 0, 120); const n = Math.round(w / 0.013), c = i => { const v = sin(i * 91.7) * 4375.85; return v - Math.floor(v); }; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const x = -W + (i + 0.5) * w / n, l = 0.036 + 0.014 * c(i + e * 300), a = (c(i * 3 + e * 77) - 0.5) * 1.1, z = e * D + bow(e * D, x) * 0.6; tube(pen, [[x, 0.0052, z - e * 0.001], [x + sin(a) * l * 0.35, 0.0040, z + e * l * 0.5], [x + sin(a) * l, 0.0022, z + e * l * cos(a)]], [0.0016, 0.0018, 0.0021], 5); }
  },
  // A hanging scroll: the picture on silk, a thin stick at its head with a cord to a nail, a round stick of dark wood at its foot that keeps it straight. Paper and silk have taken a slight roll of their own
  flatscroll(b) {
    const { pen, d, R } = b, z = -d / 2, [W, H] = sizeOf('scroll'); if (pen.lod > 1) return; const f = (s, t) => [(s - 0.5) * W, 0.020 + H * t, z + 0.0075 + 0.0035 * sin(PI * t * 2.2 + 0.4) * (1 - t) + 0.0045 * abs(2 * s - 1) ** 3 * sin(PI * t) + 0.0045 * (1 - t) ** 3]; printed(b, 'scroll', f, pen.lod ? 6 : 16, pen.lod ? 12 : 44, { gloss: 0.10 }); wood(b, '#2c1a12', 130);
    const X = W / 2; pen.rod([-X - 0.004, 0.0135, z + 0.0155], [X + 0.004, 0.0135, z + 0.0155], 0.0120, { n: 26 }); for (const e of [-1, 1]) { pen.rod([e * (X + 0.003), 0.0135, z + 0.0155], [e * (X + 0.030), 0.0135, z + 0.0155], 0.0140, { n: 26 }); pen.rod([e * (X + 0.029), 0.0135, z + 0.0155], [e * (X + 0.034), 0.0135, z + 0.0155], 0.0115, { n: 26 }); } wood(b, '#4a2e1e', 90); pen.rod([-X - 0.002, H + 0.022, z + 0.0085], [X + 0.002, H + 0.022, z + 0.0085], 0.0062, { n: 16 });
    pen.mat(M.CLOTH, '#7d6a4a', byte(R()), 0, 0, 60); const top = H + 0.135; tube(pen, through([[-0.105, H + 0.027, z + 0.010], [-0.050, H + 0.084, z + 0.007], [-0.002, top, z + 0.005]], 8), 0.0011, 6); tube(pen, through([[0.105, H + 0.027, z + 0.010], [0.050, H + 0.084, z + 0.007], [0.002, top, z + 0.005]], 8), 0.0011, 6); metal(b, '#8d8a80', 90); pen.rod([0, top - 0.001, z - 0.001], [0, top + 0.002, z + 0.011], 0.0013, { n: 8 }); pen.ball(0, top + 0.002, z + 0.011, 0.0030, { n: 10 });
    for (let i = 0; i < 6; i++) pen.small(-X, 0.02 + H * i / 6, z + 0.002, X, 0.02 + H * (i + 1) / 6, z + 0.010); pen.small(-X - 0.03, 0.001, z + 0.003, X + 0.03, 0.026, z + 0.028);
  },
};
export function furnish({ add, in_, near, seat }) {
  // It stands aslant beside the chimney, where the low sun of the afternoon comes in, and nobody else sits there
  Object.assign(seat(near(in_(LIVING), 'armchair', 2327, 2493), [1796, 2711], [-0.3518, -0.9361]), { kind: 'catchair', w: 780, d: 800, h: 720, cat: true, nest: true });
  Object.assign(near(in_(LIVING), 'floorlamp', 3193, 2384), { kind: 'flatlamp', at: [3500, 2430], lamp: true, tint: [1.44, 0.94, 0.50] }); near(in_(LIVING), 'lamp', 2524, 2990).off = true; // the lamp under the ceiling stays dark by day
  near(in_(LIVING), 'rug', 2293, 1349).kind = 'flatcarpet'; add(LIVING, 'flatkilim', [3990, 4250], [0, 1], 1350, 1760, 8, { flat: true });
}
