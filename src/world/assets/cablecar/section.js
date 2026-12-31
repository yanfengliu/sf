// The open part of a Powell car for a lens at a hand's breadth: oak posts, white grab poles in their ball sockets, wrought brackets, the lettered beams, the two slatted benches back to back, the floor with its grating over the pit. body.js has the same things for the street; near(number, { bare: true }) leaves them out.
//   section(f, C)     adds all of it to the Fine mesh f, in the metres of the car. C: finishes()
import { D } from './util.js';
import { steps, move, turnX, turnY, turnZ, chain, oblong, chance, clamp, smooth, bell } from '../cars/fine.js';
import { board, cutout, flat, screw, nut, socket, chamfered, fillet, bend, H } from './pieces.js';

const { sin, cos, abs, PI } = Math, FRONT = -4.10, BACK = D.cabF, UP = turnZ(H), LONG = turnY(-H); // a board stands upright, or lies along the car
export const HATCH = [0.25, -3.10, -2.10]; // the opening in the floor: half its width, from, to
const BENCH = [-3.93, -1.80], POST = D.postX - 0.036, LEAN = 0.17;

// ---- posts, poles, brackets
function post(f, C, z, no) {
  f.now = C.oak; f.at(move(POST, 0, z), () => chamfered(f, [[0.745, 0.036, 0.040, 0.0016], [0.7462, 0.036, 0.040, 0.0016], [0.80, 0.036, 0.040, 0.0016], [0.880, 0.036, 0.040, 0.0018], [0.892, 0.036, 0.040, 0.0045], [0.904, 0.036, 0.040, 0.0100], [0.918, 0.036, 0.040, 0.0120], ...steps(1.0, 1.96, 12).map(y => [y, 0.036, 0.040, 0.0120]), [1.996, 0.036, 0.040, 0.0120], [2.010, 0.036, 0.040, 0.0100], [2.022, 0.036, 0.040, 0.0045], [2.034, 0.036, 0.040, 0.0018], [2.070, 0.036, 0.040, 0.0016], [2.0755, 0.036, 0.040, 0.0016], [2.0772, 0.0352, 0.0392, 0.0016], [2.0800, 0.0338, 0.0375, 0.0018], [2.0865, 0.0310, 0.0335, 0.0022], [2.0950, 0.0290, 0.0302, 0.0024], [2.1050, 0.0282, 0.0288, 0.0024], [2.115, 0.0280, 0.0285, 0.0024], ...steps(2.18, 2.45, 4).map(y => [y, 0.0280, 0.0285, 0.0024]), [2.512, 0.0280, 0.0285, 0.0024]],
    { no, worn: (x, y, z, e) => e * (0.55 + 0.45 * smooth(1.05, 1.35, y) * (1 - smooth(1.7, 2.0, y))) + 0.42 * smooth(1.12, 1.42, y) * (1 - smooth(1.62, 1.92, y)) * (0.75 + 0.5 * chance(no, Math.round(y * 9))) })); // pale where hands and shoulders come by
  f.now = C.brass; for (const y of [0.80, 0.86, 1.245, 1.905]) f.at(chain(move(POST + 0.0361, y, z), turnY(H)), () => screw(f, 0.0062, { turn: 0.4 + y * 7 + no })); for (const s of [-1, 1]) for (const y of [0.83, 1.12, 1.52, 1.875]) f.at(chain(move(POST + 0.004 * s, y + 0.006 * s, z + s * 0.0401), turnY(s > 0 ? 0 : PI)), () => screw(f, 0.0058, { turn: 1.1 + y * 11 + no + s })); for (const y of [1.30, 1.80]) f.at(chain(move(POST - 0.0361, y, z), turnY(-H)), () => screw(f, 0.0058, { turn: 2.3 + y * 5 + no }));
}
function grab(f, C, x, z, y0, y1, arm, { low = true, seed = 1 } = {}) {
  const r = 0.0185, d = x - arm, Y = [y0 + 0.012, y0 + 0.045, y0 + 0.07, ...steps(y0 + 0.14, y1 - 0.14, 7), y1 - 0.07, y1 - 0.045, y1 - 0.012]; f.now = C.enamel; f.at(move(x, 0, z), () => f.lathe(Y.map(y => [r, y]), 44, { wear: j => j < 2 || j > Y.length - 3 ? 0.62 : 0.06 + 0.42 * bell(Y[j] - 1.48 - 0.2 * chance(seed, 50), 0.16) + 0.10 * chance(seed, j) }));
  f.at(move(x, y1, z), () => socket(f, C, d, -1, { seed: seed * 7 + 1 })); f.at(move(x, y0, z), () => socket(f, C, d, 1, { brass: low, seed: seed * 7 + 2 }));
}
function bracket(f, C, z, d) {
  const x = 1.018, R = 0.375, zc = z + d * (0.034 + R), yb = 2.19, h = 0.329, P = [[x, yb - 0.062, z + d * 0.0335], [x, yb - 0.030, z + d * 0.0338], ...steps(0, 1, 18).map(t => [x, yb + h * sin(t * H), zc - d * R * cos(t * H)]), [x, yb + h + 0.001, zc + d * 0.010]]; f.now = C.black; flat(f, P, 0.020, 0.009, [1, 0, 0], { worn: 0.7 });
  const c = [x, 2.450, z + d * 0.104]; flat(f, steps(0, 1, 40).slice(0, 40).map(t => [x, c[1] + sin(t * 2 * PI) * 0.057, c[2] + cos(t * 2 * PI) * 0.057]), 0.016, 0.007, [1, 0, 0], { ring: true, worn: 0.6 });
  f.at(move(x, 2.440, z + d * 0.0318), () => f.box(0.020, 0.142, 0.0064, 0.0016, { brim: 0.003 })); f.at(move(x, 2.5164, z + d * 0.140), () => f.box(0.020, 0.0064, 0.215, 0.0016, { brim: 0.003 })); for (const [y, k] of [[2.385, 0.100], [2.466, 0.176]]) f.at(move(x, y, z + d * k), () => f.ball(0.0088, 20));
  f.now = C.steel; for (const y of [2.392, 2.478]) f.at(chain(move(x, y, z + d * 0.0349), turnY(d > 0 ? 0 : PI)), () => screw(f, 0.0055, { turn: y * 30 + d + z })); for (const k of [0.060, 0.222]) f.at(chain(move(x, 2.5133, z + d * k), turnX(H)), () => screw(f, 0.0055, { turn: k * 30 + z }));
}
function beam(f, C) {
  const l = BACK - FRONT - 0.02, zc = (BACK + FRONT + 0.02) / 2; f.now = C.oak; f.at(chain(move(1.0375, 2.5425, zc), LONG), () => board(f, l, 0.065, 0.075, { r: 0.004, step: 0.15, no: 31, worn: (x, y, z, e) => e * 0.6 })); f.now = C.maroon; f.at(chain(move(1.1125, 2.5315, zc), LONG), () => board(f, l + 0.02, 0.053, 0.0752, { r: 0.004, step: 0.3, no: 32, worn: (x, y, z, e) => e * 0.6 }));
  f.now = C.steel; for (const z of D.posts) f.at(chain(move(1.0000, 2.5425, z), turnY(-H)), () => nut(f, 0.0085, { turn: z * 3, thread: 0.35, h: 0.6 }));
}

// ---- benches: they stand back to back, and whoever sits there looks out to the side
function bench(f, C) {
  const [b0, b1] = BENCH, l = b1 - b0, zc = (b0 + b1) / 2, S = [b0 + 0.03, b0 + l * 0.265, zc, b1 - l * 0.265, b1 - 0.03], turn = (i, j) => 0.3 + 2.8 * chance(i * 13 + j, 5);
  for (let i = 0; i < 8; i++) { const x = 0.424 + i * 0.0535, y = 1.143 - 0.012 * sin(i / 7 * PI), M = chain(move(x, y, zc), turnZ((i - 3.5) * 0.02)); f.now = C.slat; f.at(chain(M, LONG), () => board(f, l + 0.03, 0.020, 0.0462, { r: 0.0052, step: 0.12, no: 40 + i, crown: 0.0006, worn: (a, b, c, e) => (e * 0.62 + (b > 0.008 ? 0.10 + 0.16 * abs(sin(a * 5.7 + i)) : 0)) * (0.55 + 0.45 * sin(a * 11.8 + 1.1) ** 2) })); f.now = C.brass; for (const [j, z] of S.entries()) f.at(chain(M, move(0, 0.0104, z - zc), turnX(-H)), () => screw(f, 0.0046, { turn: turn(i, j), sides: 8, high: 0.32 })); }
  for (let i = 0; i < 8; i++) { const M = chain(move(0.398 - i * 0.009, 1.212 + i * 0.0545, zc), turnZ(LEAN)); f.now = C.slat; f.at(chain(M, LONG), () => board(f, l, 0.0462, 0.0160, { r: 0.0046, step: 0.12, no: 50 + i, worn: (a, b, c, e) => e * (0.45 + 0.35 * sin(a * 11.8 + 0.4) ** 2) + (c < -0.006 ? 0.10 + 0.05 * i / 7 : 0.03) })); f.now = C.brass; for (const [j, z] of S.entries()) f.at(chain(M, move(0.0080, 0, z - zc), turnY(H)), () => screw(f, 0.0044, { turn: turn(i, j + 9), sides: 8, high: 0.30 })); }
  // The rail on top: thirty hands an hour have been on it
  f.now = C.rail; f.at(chain(move(0.325, 1.648, zc), LONG), () => board(f, l + 0.062, 0.034, 0.050, { r: 0.0118, seg: 6, step: 0.06, brim: 0.004, no: 61, crown: 0.0016, worn: (a, y, z, e) => (0.30 + 0.45 * e) * (0.42 + 0.58 * smooth(-0.006, 0.012, y)) * (0.62 + 0.38 * sin(a * 5.9 + 0.8) ** 2) }));
  f.now = C.brass; for (const [j, z] of S.entries()) f.at(chain(move(0.325, 1.6662, z), turnX(-H)), () => screw(f, 0.0056, { turn: turn(3, j), high: 0.25 }));
  for (const [j, z] of S.entries()) { f.now = C.oak; f.at(chain(move(0.3545, 1.405, z), turnZ(LEAN), UP), () => board(f, 0.462, 0.0238, 0.036, { r: 0.0035, step: 0.10, no: 65 + j, worn: (a, y, c, e) => e * 0.75 })); }
  // Both ends, an arm of steel tube on each, and the panelled front below the seat
  const E = fillet([[0.395, D.floor], [0.790, D.floor], [0.790, 1.130], [0.838, 1.168], [0.806, 1.216], [0.450, 1.258], [0.348, 1.662], [0.300, 1.662], [0.385, 1.130]], [0.006, 0.006, 0.030, 0.021, 0.016, 0.050, 0.011, 0.011, 0.060]); f.now = C.oak; for (const [k, z] of [[0, b0 - 0.028], [1, b1]]) f.at(move(0, 0, z), () => cutout(f, E, 0.028, { r: 0.0045, no: 70 + k, grain: 'y' }));
  for (const z of [b0 + 0.020, b1 - 0.020]) { f.now = C.steel; f.tube(bend([[0.793, 1.158, z], [0.800, 1.345, z], [0.432, 1.362, z]], 0.075, 9), 0.011, { sides: 28, caps: 'none', wear: 0.5, up: [0, 0, 1] }); for (const M of [move(0.793, 1.1535, z), chain(move(0.4080, 1.3630, z), turnZ(-H - 0.046))]) f.at(M, () => { f.lathe([[0.0215, -0.0003], [0.0215, 0.0034], [0.0206, 0.0043], [0.0128, 0.0050], [0.0116, 0.0085]], 32, { wear: () => 0.4 }); for (const k of [-1, 1]) f.at(chain(move(0, 0.0042, k * 0.0162), turnX(-H)), () => screw(f, 0.0034, { sides: 8, turn: k + z })); }); }
  f.now = C.slat; f.at(chain(move(0.7600, 0.9315, zc), LONG), () => board(f, l, 0.393, 0.010, { r: 0.001, step: 0.3, no: 75 })); f.now = C.oak; for (const [k, ya, yb] of [[0, D.floor, 0.800], [1, 1.065, 1.130]]) f.at(chain(move(0.7780, (ya + yb) / 2, zc), LONG), () => board(f, l, yb - ya, 0.024, { r: 0.004, step: 0.2, no: 76 + k, worn: (a, y, z, e) => e * 0.8 + (k ? 0 : 0.35 * (1 - smooth(-0.03, 0.01, y))) })); // kicked by heels
  for (let i = 0; i <= 5; i++) f.at(chain(move(0.7775, 0.9325, b0 + 0.036 + (l - 0.072) * i / 5), UP), () => board(f, 0.265, 0.023, 0.070, { r: 0.004, step: 0.13, no: 78 + i }));
}

// ---- floor
// How bare a spot of the floor is: where the gripman stands, and along the middle
const trodden = (x, z) => clamp(0.18 + 0.62 * smooth(0.34, 0.12, abs(x)) * smooth(-2.12, -1.98, z) * smooth(-1.20, -1.55, z) + 0.30 * smooth(0.22, 0.05, abs(x)), 0, 1);
function floor(f, C) {
  const T = D.floor, [hw, h0, h1] = HATCH, lay = (x, w, z0, z1, no) => { f.now = C.plank; f.at(chain(move(x, T - 0.0110, (z0 + z1) / 2), LONG), () => board(f, z1 - z0, 0.022, w - 0.0032, { r: 0.0016, seg: 2, step: 0.10, brim: 0.004, no, worn: (a, y, c, e) => y < 0 ? 0.2 : trodden(x - c, (z0 + z1) / 2 + a) + 0.45 * e })); f.now = C.worn; for (const z of [z0 + 0.03, z1 - 0.03]) for (const k of [-1, 1]) f.at(chain(move(x + k * w * 0.27, T - 0.0004, z), turnX(-H)), () => screw(f, 0.0045, { sides: 8, turn: x * 40 + z * 9 + k, high: 0.18 })); };
  for (let i = 0; i < 10; i++) { const x = -0.37575 + i * 0.0835; if (abs(x) < hw) { lay(x, 0.0835, FRONT, h0 - 0.004, 100 + i); lay(x, 0.0835, h1 + 0.004, BACK - 0.001, 110 + i); } else lay(x, 0.0835, FRONT, BACK - 0.001, 120 + i); }
  for (const s of [-1, 1]) for (const k of [0, 1]) { lay(s * (0.8345 + k * 0.0870), 0.0870, FRONT, BACK - 0.001, 130 + s * 3 + k); f.now = C.plank; f.at(chain(move(s * (0.4800 + k * 0.2080), T - 0.0125, (FRONT + BACK) / 2), LONG), () => board(f, BACK - FRONT - 0.006, 0.020, 0.204, { r: 0.0016, seg: 1, step: 0.8, no: 150 + s * 3 + k })); }
  // The frame round the pit and its walls
  f.now = C.bar; for (const s of [-1, 1]) f.at(move(s * (hw - 0.0045), T - 0.0165, (h0 + h1) / 2), () => f.box(0.009, 0.033, h1 - h0, 0.0014, { brim: 0.002 })); for (const z of [h0 + 0.0045, h1 - 0.0045]) f.at(move(0, T - 0.0165, z), () => f.box(hw * 2 - 0.018, 0.033, 0.009, 0.0014, { brim: 0.002 }));
  f.now = C.plank; for (const s of [-1, 1]) f.at(chain(move(s * (hw + 0.004), T - 0.075, (h0 + h1) / 2), LONG), () => board(f, h1 - h0, 0.10, 0.012, { seg: 1, no: 141 + s })); for (const z of [h0 - 0.004, h1 + 0.004]) f.at(move(0, T - 0.075, z), () => board(f, hw * 2 + 0.016, 0.10, 0.012, { seg: 1, no: 145 }));
  // In front a chequered plate that the brakes and the pedal come up through; behind it the plate with the slot for the grip, and a grating on either side: flat bars on edge, a rod through them every ten centimetres
  const w = 0.066, g0 = -2.786, slot = (x, z, a, b) => (cx, cz) => oblong(a, b, a / 2 - 0.0001, 7).map(([u, v]) => [u + x - cx, -(v + z - cz)]).reverse(), lid = (x, z, a, b, r, S) => { f.now = C.worn; f.at(chain(move(x, T, z), turnX(-H), move(0, 0, -0.0105)), () => f.slab(oblong(a, b, r, 3), 0.0105, { r: 0.0012, back: 0, holes: S.map(q => q(x, z)) })); };
  { const a = h0 + 0.010, b = g0 - 0.001, zc = (a + b) / 2; lid(0, zc, hw * 2 - 0.020, b - a, 0.004, [slot(0.15, -2.945, 0.026, 0.118), slot(-0.13, -2.985, 0.026, 0.110), slot(0.02, -2.978, 0.044, 0.090)]); f.now = C.worn; for (let i = 0; i < 19; i++) for (let j = 0; j < 12; j++) { const x = -0.2205 + i * 0.0245, z = a + 0.018 + j * (b - a - 0.036) / 11; if ([[0.15, -2.945, 0.026, 0.118], [-0.13, -2.985, 0.026, 0.110], [0.02, -2.978, 0.044, 0.090]].some(([u, v, p, q]) => abs(x - u) < p / 2 + 0.016 && abs(z - v) < q / 2 + 0.010)) continue; f.at(chain(move(x, T - 0.0001, z), turnY((i + j) % 2 ? 0.785 : -0.785)), () => f.sheet([-1, -0.6, 0, 0.6, 1], [-1, -0.7, -0.35, 0, 0.35, 0.7, 1], (u, v) => [u * 0.0034 * Math.sqrt(1 - v * v * 0.98), 0.0015 * (1 - u * u) * (1 - v * v), v * 0.0125], { toward: [0, 1, 0], wear: (u, v) => 1 - abs(v) * 0.5 })); } }
  const len = h1 - 0.010 - g0, mid = (h1 - 0.010 + g0) / 2; lid(0, mid, w * 2 - 0.002, len, 0.003, [slot(0, D.truckF, 0.030, 0.330)]);
  f.now = C.bar; for (const s of [-1, 1]) { const x0 = w + 0.004, x1 = hw - 0.012, n = 8; for (let i = 0; i < n; i++) f.at(move(s * (x0 + 0.0015 + (x1 - x0 - 0.003) * i / (n - 1)), T - 0.0125, mid), () => f.box(0.0032, 0.022, len, 0.0007, { seg: 2, brim: 0.0008 })); for (let k = 0; k < 7; k++) f.at(chain(move(s * (x0 + x1) / 2, T - 0.0045, g0 + 0.045 + k * (len - 0.09) / 6), turnZ(H)), () => f.lathe([[0.0024, -(x1 - x0) / 2], [0.0024, (x1 - x0) / 2]], 10)); }
  f.now = C.steel; for (const s of [-1, 1]) for (const [x, z] of [[0.048, h1 - 0.030], [0.222, h0 + 0.026], [0.222, g0 - 0.016]]) f.at(chain(move(s * x, T, z), turnX(-H)), () => screw(f, 0.0068, { turn: z * 20 + s, high: 0.3 }));
}

export function section(f, C) {
  f.twin(() => { for (const [i, z] of D.posts.entries()) { post(f, C, z, 10 + i); grab(f, C, D.poleX, z, 1.335, 2.137, D.postX, { seed: 3 + i }); bracket(f, C, z, 1); bracket(f, C, z, -1); } bracket(f, C, BACK - 0.004, -1); grab(f, C, D.poleX + 0.012, BACK - 0.012, 1.30, 2.15, 1.10, { low: false, seed: 9 }); beam(f, C); bench(f, C); }); floor(f, C); return f;
}
