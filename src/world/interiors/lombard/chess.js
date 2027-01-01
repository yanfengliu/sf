// Two games of the living room: Chinese chess in the middle of being played, and the heap of clamp bricks beside the boy.
import { rng } from '../../buildings/geo.js';
import { through, tube } from '../forms.js';
import { M, byte } from '../looks.js';
import { inkOf, printed, sizeOf, uvOf } from './prints.js';

const { PI, sin, cos, min, max, abs, hypot, sqrt, floor, ceil, round } = Math;

// A frame given by its three axes (each [x, y, z] in the frame of now) and its origin
export function posed(pen, X, Y, Z, o, f) { const m = pen.M, A = [X, Y, Z, o], N = A.flatMap((a, j) => [0, 1, 2].map(i => m[i] * a[0] + m[3 + i] * a[1] + m[6 + i] * a[2] + (j === 3 ? m[9 + i] : 0))); pen.stack.push(m); pen.M = N; f(pen); pen.M = pen.stack.pop(); }

// ---- Chinese chess -------------------------------------------------------------------------------------------------
// A real middle game (cannon in the centre against two horses that screen it), red to move. [which character, line from red's left to right 0 to 8, row from red's side 0 to 9]
const RED = [[0, 4, 0], [1, 3, 0], [1, 5, 0], [2, 2, 0], [2, 6, 0], [3, 0, 0], [3, 6, 6], [4, 2, 2], [4, 4, 6], [5, 1, 2], [5, 4, 2], [6, 0, 3], [6, 4, 5], [6, 8, 3]];
const BLACK = [[0, 4, 9], [1, 4, 8], [1, 5, 9], [2, 6, 9], [2, 4, 7], [3, 2, 9], [3, 7, 1], [4, 6, 7], [5, 1, 7], [5, 6, 8], [6, 0, 6], [6, 8, 6], [6, 2, 4], [6, 6, 3]];
const STEP = [0.037, 0.037]; // from line to line on the print of the board, along it and across

// One piece: turned from light wood, a little round at its side, its character cut in and painted. a: which way the one who owns it sits
function man(b, name, x, y, z, a, lean = null) {
  const { pen, R } = b, r = 0.0150, h = 0.0112; if (pen.lod > 1) return; const body = () => {
    pen.mat(M.WOOD, ['#cfa878', '#c89f6c', '#d3b084'][floor(R() * 3)], byte(R()), 120); pen.lathe(0, 0, [[0, 0], [r - 0.0022, 0], [r - 0.0007, 0.0012], [r, 0.0040], [r, 0.0070], [r - 0.0006, 0.0098], [r - 0.0020, h], [r - 0.0032, h + 0.0001]], { n: 22 });
    inkOf(b, name, { gloss: 0.34 }); const uv = uvOf(b, name), n = 24, q = r - 0.0017, c = pen.v(0, h + 0.00012, 0, 0, 1, 0, ...uv(0.5, 0.5)), B = pen.n; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI; pen.v(cos(t) * q, h + 0.00005, -sin(t) * q, 0, 1, 0, ...uv(0.5 + 0.47 * cos(t), 0.5 + 0.47 * sin(t))); } for (let i = 0; i < n; i++) pen.tri(c, B + i, B + i + 1);
    for (const [u, v] of [[0.93, 0.34], [0.68, 0.68], [0.34, 0.93]]) pen.small(-r * u, 0.0036, -r * v, r * u, h - 0.0006, r * v); };
  if (lean) pen.at({ p: [x, y, z], yaw: lean[0] }, () => pen.at({ p: [0, lean[2] ?? 0, 0], tilt: lean[1] }, () => pen.at({ yaw: a - lean[0] }, body))); else pen.at({ p: [x, y, z], yaw: a }, body);
}
// The board with its game. x, y, z: its middle on the table, yaw: how it lies. Red sits at the back (-z), black at the front.
export function chess(b, x, y, z, yaw) {
  const { pen, R } = b; if (pen.lod > 1) return; const [W, H] = sizeOf('chessboard')[0] > 0.2 ? sizeOf('chessboard') : [0.34, 0.38], t = 0.0115, X = W / 2 + 0.007, Z = H / 2 + 0.007;
  pen.at({ p: [x, y, z], yaw }, () => {
    for (const e of [-1, 1]) { pen.mat(M.WOOD, '#a9793f', byte(R()), 90); const q = [e * 0.0005, e * Z]; pen.box(-X, 0, min(...q), X, t, max(...q), { r: 0.0016 }); pen.small(-X + 0.002, 0.0036, min(...q), X - 0.002, t - 0.001, max(...q)); } // two halves that fold at the river
    pen.mat(M.METAL, '#a88a4e', 7, 90); for (const u of [-0.11, 0.11]) pen.box(u - 0.014, t - 0.0006, -0.0045, u + 0.014, t + 0.0004, 0.0045, { r: 0.0004, skip: 'D' });
    for (const e of [0, 1]) { const g = 0.0011; inkOf(b, 'chessboard', { gloss: 0.30, tint: '#d2b594' }); const uv = uvOf(b, 'chessboard'), v0 = e ? 0.5 + g / H : 0, v1 = e ? 1 : 0.5 - g / H; pen.sheet((s, v) => [W / 2 - s * W, t + 0.0003, -H / 2 + (v0 + (v1 - v0) * v) * H], pen.fine ? 84 : 8, pen.fine ? 48 : 5, { turn: 1, uv: (s, v) => uv(s, v0 + (v1 - v0) * v) }); }
    const Y = t + 0.0004, off = k => (R() - 0.5) * k, put = (c, side) => { for (const [k, i, j] of c) man(b, `chess-${side}${k}`, (4 - i) * STEP[0] + off(0.0050), Y, (j - 4.5) * STEP[1] + off(0.0050), (side === 'r' ? PI : 0) + off(0.42)); }; put(RED, 'r'); put(BLACK, 'b'); });
}
// Pieces that have been taken, in a little heap. list: [name, x, z, height of its foot, turned by, [which way it leans, how much, lift]]
export function taken(b, x, y, z, list) { for (const [name, u, v, h, a, lean] of list) man(b, name, x + u, y + h, z + v, a, lean); }

// ---- Clamp bricks --------------------------------------------------------------------------------------------------
const P = 0.008, STUD = 0.0017, CELL = 0.0016; // from knob to knob, how high a knob is, cells of the height field
const COLS = { red: '#b5281e', dark: '#5b5f63', grey: '#a3a6a4', white: '#e6e3da', yellow: '#e2b13c', blue: '#2b5fa3', green: '#3f7d4c', black: '#26272a' };
// Which bricks there are and how often: [knobs along, across, height, how often, kind]
const SORT = [[4, 2, 0.0096, 30], [2, 2, 0.0096, 26], [4, 1, 0.0096, 16], [2, 1, 0.0096, 20], [3, 2, 0.0096, 16], [1, 1, 0.0096, 6], [6, 2, 0.0032, 5], [4, 2, 0.0032, 12], [2, 2, 0.0032, 10], [4, 1, 0.0032, 9], [6, 1, 0.0032, 6], [8, 1, 0.0096, 4], [2, 2, 0.0096, 10, 'slope'], [3, 2, 0.0096, 6, 'slope'], [2, 2, 0.0072, 6, 'wheel']];
const TINTS = ['red', 'red', 'red', 'grey', 'grey', 'dark', 'dark', 'white', 'white', 'white', 'yellow', 'yellow', 'blue', 'blue', 'green', 'black'];
const POSE = { up: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], down: [[1, 0, 0], [0, -1, 0], [0, 0, -1]], side: [[1, 0, 0], [0, 0, 1], [0, -1, 0]], other: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], end: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]] };

// Axes of a brick that has been turned by yaw and lies on a plane with the slopes a, c
function axesOf(pose, yaw, a, c) { const l = hypot(a, 1, c), Y = [-a / l, 1 / l, -c / l], u = [cos(yaw), 0, -sin(yaw)], d = u[0] * Y[0] + u[2] * Y[2]; let X = [u[0] - d * Y[0], -d * Y[1], u[2] - d * Y[2]]; const m = hypot(...X); X = X.map(v => v / m); const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; return POSE[pose].map(e => [0, 1, 2].map(i => X[i] * e[0] + Y[i] * e[1] + Z[i] * e[2])); }
// The lowest and the highest point of a box over the spot (dx, dz) from its middle, or null beside it
const span = [0, 0]; function over(A, h, dx, dz) { let lo = -1, hi = 1; for (let i = 0; i < 3; i++) { const s = dx * A[i][0] + dz * A[i][2], v = A[i][1]; if (abs(v) < 1e-5) { if (abs(s) > h[i]) return false; continue; } const p = (-h[i] - s) / v, q = (h[i] - s) / v; if (p < q) { if (p > lo) lo = p; if (q < hi) hi = q; } else { if (q > lo) lo = q; if (p < hi) hi = p; } if (lo > hi) return false; } span[0] = lo; span[1] = hi; return true; }

// What already lies there, as heights over a grid
class Ground {
  constructor(x0, z0, x1, z1) { this.x0 = x0; this.z0 = z0; this.nx = ceil((x1 - x0) / CELL); this.nz = ceil((z1 - z0) / CELL); this.h = new Float32Array(this.nx * this.nz); }
  each(x, z, r, f) { const i0 = max(0, floor((x - r - this.x0) / CELL)), i1 = min(this.nx - 1, ceil((x + r - this.x0) / CELL)), j0 = max(0, floor((z - r - this.z0) / CELL)), j1 = min(this.nz - 1, ceil((z + r - this.z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(this.x0 + (i + 0.5) * CELL - x, this.z0 + (j + 0.5) * CELL - z, j * this.nx + i); }
  top(x, z) { const i = floor((x - this.x0) / CELL), j = floor((z - this.z0) / CELL); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? 0 : this.h[j * this.nx + i]; }
  // How high the middle of a box stands when it touches what lies there
  height(A, h, x, z, r) { let c = 0; this.each(x, z, r, (dx, dz, k) => { if (over(A, h, dx, dz)) { const v = this.h[k] - span[0]; if (v > c) c = v; } }); return c; }
  // Drops a box at (x, z): it turns until its middle lies as low as it can, and slides on where it is too steep to lie
  drop(pose, h, yaw, x, z) { const r = hypot(...h); for (let n = 0; n < 9; n++) { let a = 0, c = 0, A = axesOf(pose, yaw, 0, 0), y = this.height(A, h, x, z, r); for (let s = 0.20; s > 0.008; s *= 0.5) for (let go = true, k = 0; go && k < 6; k++) { go = false; for (const [u, v] of [[s, 0], [-s, 0], [0, s], [0, -s], [s, s], [-s, -s], [s, -s], [-s, s]]) { const B = axesOf(pose, yaw, a + u, c + v), q = this.height(B, h, x, z, r); if (q < y - 1e-6) { y = q; a += u; c += v; A = B; go = true; break; } } } const steep = hypot(a, c); if (steep < 0.50) return { A, at: [x, y, z], steep }; x -= a / steep * 0.007; z -= c / steep * 0.007; } return null; }
  lay(A, h, [x, y, z]) { this.each(x, z, hypot(...h), (dx, dz, k) => { if (over(A, h, dx, dz)) { const v = y + span[1]; if (v > this.h[k]) this.h[k] = v; } }); }
}

// The place of the boy and of what he builds, in the plan (metres): where he kneels, which way he looks, where the bridge begins and ends
export const BOY = { at: [2.185, 4.483], look: [-0.535, -0.845], side: [0.845, -0.535], bridge: [[1.709, 4.312], [2.233, 3.980]] };
const TUB = { r0: 0.084, r1: 0.103, l: 0.186, wall: 0.0016 }; // the pail the bricks live in: radius at its bottom and at its mouth, length
let known = null;
// Where every brick lies: worked out once. (x, z) from the middle of the heap, as the piece has it in the plan: x with the plan's x, z with its z
function settled() {
  if (known) return known; const R = rng(4711), O = [2.383, 4.097], to = ([x, z]) => [x - O[0], z - O[1]], at = (u, v) => to([BOY.at[0] + BOY.look[0] * u + BOY.side[0] * v, BOY.at[1] + BOY.look[1] * u + BOY.side[1] * v]), G = new Ground(-0.50, -0.56, 0.50, 0.60), list = [], [e0, e1] = BOY.bridge.map(to);
  const fromBridge = (x, z) => { const d = [e1[0] - e0[0], e1[1] - e0[1]], t = max(0, min(1, ((x - e0[0]) * d[0] + (z - e0[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return hypot(x - e0[0] - d[0] * t, z - e0[1] - d[1] * t); };
  // The pail lies on its side beyond the heap, its mouth towards it: what it keeps free, and the round floor inside it
  const base = at(0.425, 0.735), aim = at(0.235, 0.470), l = hypot(aim[0] - base[0], aim[1] - base[1]), dir = [(aim[0] - base[0]) / l, (aim[1] - base[1]) / l], tub = { base, dir }; G.each(0, 0, 0.6, (x, z, k) => { const s = (x - base[0]) * dir[0] + (z - base[1]) * dir[1], q = -(x - base[0]) * dir[1] + (z - base[1]) * dir[0]; if (s < -0.006 || s > TUB.l + 0.004) return; const r = TUB.r0 + (TUB.r1 - TUB.r0) * s / TUB.l, i = r - TUB.wall; if (abs(q) > r + 0.004) return; G.h[k] = s > 0.006 && abs(q) < i * 0.86 ? r - sqrt(i * i - q * q) : 0.25; });
  const lid = { at: at(0.545, 0.475), r: 0.1065 }; G.each(...lid.at, 0.12, (x, z, k) => { if (hypot(x, z) < lid.r) G.h[k] = max(G.h[k], 0.0105); });
  const sum = SORT.reduce((a, s) => a + s[3], 0), one = (tint = null) => { let k = R() * sum, s = SORT[0]; for (const q of SORT) { k -= q[3]; if (k < 0) { s = q; break; } } const [n, m, h, , kind] = s; return { n, m, h, kind, col: kind === 'wheel' ? 'black' : tint ?? TINTS[floor(R() * TINTS.length)] }; };
  const put = (q, x, z, pose, free = true) => { const H = [q.n * P / 2, (q.h + STUD) / 2, q.m * P / 2], r = hypot(H[0], H[2]); if (free && fromBridge(x, z) < 0.128 + r) return false; const p = G.drop(q.kind === 'wheel' ? (pose === 'side' ? 'side' : 'up') : pose, H, R() * 2 * PI, x, z); if (!p || p.at[1] > 0.066 || free && fromBridge(p.at[0], p.at[2]) < 0.122 + r) return false; G.lay(p.A, H, p.at); list.push({ ...q, ...p, pose }); return true; }, how = () => { const k = R(); return k < 0.46 ? 'up' : k < 0.66 ? 'down' : k < 0.83 ? 'side' : k < 0.97 ? 'other' : 'end'; };
  // The heap: an oval along the way he looks, thick in the middle, one brick deep at its rim; the side towards him and the bridge is where he takes from
  const mid = [0.205, 0.478]; for (let i = 0, n = 0; n < 186 && i < 900; i++) { const a = R() * 2 * PI, k = sqrt(R()) ** (n < 70 ? 1 : 1.55), u = mid[0] + cos(a) * k * 0.178 + 0.02 * sin(a * 3), v = mid[1] + sin(a) * k * 0.128; if (v < 0.335 + 0.25 * max(0, u - 0.16)) continue; if (put(one(), ...at(u, v), how())) n++; }
  for (let i = 0, n = 0; n < 15 && i < 120; i++) { const s = 0.05 + R() * 0.15, q = (R() - 0.5) * 0.07; if (put(one(), base[0] + dir[0] * s - dir[1] * q, base[1] + dir[1] * s + dir[0] * q, how(), false)) n++; } // those that stayed in the pail
  for (const [u, v, pose] of [[0.02, 0.520, 'up'], [-0.055, 0.455, 'down'], [0.10, 0.655, 'up'], [0.18, 0.690, 'side'], [-0.02, 0.620, 'up'], [-0.16, 0.560, 'up'], [0.485, 0.452, 'up'], [0.40, 0.535, 'other'], [0.60, 0.620, 'up'], [-0.10, 0.700, 'down'], [0.565, 0.455, 'up'], [0.30, 0.800, 'up']]) put(one(), ...at(u, v), pose); // strays
  return known = { list, G, tub, lid };
}
// One brick, its middle at the origin: a box with soft edges, knobs on top, hollow below. seen: its under side is
function brick(b, { n, m, h, kind, col }, seen) {
  const { pen, R } = b, X = n * P / 2 - 0.0001, Z = m * P / 2 - 0.0001, y0 = -(h + STUD) / 2, y1 = y0 + h, c = COLS[col], lo = pen.lod; pen.mat(M.PLASTIC, c, byte(R()), 165);
  if (kind === 'wheel') { const r = X, t = 0.0072; pen.mat(M.PLASTIC, '#232426', 9, 40); pen.lathe(0, 0, [[r * 0.56, y0], [r * 0.86, y0], [r, y0 + 0.0012], [r, y0 + t - 0.0012], [r * 0.86, y0 + t], [r * 0.56, y0 + t], [r * 0.54, y0 + t - 0.0012]], { n: 20 }); pen.mat(M.PLASTIC, '#c9cac6', 9, 150); pen.lathe(0, 0, [[0, y0 + 0.0008], [r * 0.56, y0 + 0.0008]], { n: 14, hard: true, inside: true }); pen.disc(0, y0 + t - 0.0012, 0, r * 0.56, 1, 14); pen.cyl(0, 0, y0 + t - 0.0012, y0 + t + 0.0006, 0.0024, 0.0024, { n: 10, caps: 'U' }); return; }
  if (kind === 'slope') { const k = -X + P, e = y0 + 0.0016, s = [y1 - e, X - k], l = hypot(...s), nn = [s[0] / l, s[1] / l, 0]; pen.quad([-X, y1, -Z], [k, y1, -Z], [k, y1, Z], [-X, y1, Z], [0, 1, 0]); pen.quad([k, y1, -Z], [X, e, -Z], [X, e, Z], [k, y1, Z], nn); pen.quad([X, y0, -Z], [X, e, -Z], [X, e, Z], [X, y0, Z], [1, 0, 0]); pen.quad([-X, y0, -Z], [-X, y1, -Z], [-X, y1, Z], [-X, y0, Z], [-1, 0, 0]); for (const z of [-Z, Z]) { const f = [0, 0, Math.sign(z)], v = [[-X, y0], [X, y0], [X, e], [k, y1], [-X, y1]].map(p => pen.v(p[0], p[1], z, ...f)); pen.tri(v[0], v[1], v[2]); pen.tri(v[0], v[2], v[3]); pen.tri(v[0], v[3], v[4]); } } else pen.box(-X, y0, -Z, X, y1, Z, { r: 0.00045, skip: 'D' });
  if (!lo) for (let i = 0; i < (kind === 'slope' ? 1 : n); i++) for (let j = 0; j < m; j++) pen.cyl((i - (n - 1) / 2) * P, (j - (m - 1) / 2) * P, y1 - 0.0001, y1 + STUD, 0.00242, 0.00238, { n: 10, caps: 'U' });
  if (!seen) return; const t = 0.0013, x = X - t, z = Z - t, y = y1 - 0.0011, q = (a, d, e, f, k) => pen.quad(a, d, e, f, k); q([-X, y0, -Z], [X, y0, -Z], [X, y0, -z], [-X, y0, -z], [0, -1, 0]); q([-X, y0, Z], [X, y0, Z], [X, y0, z], [-X, y0, z], [0, -1, 0]); q([-X, y0, -z], [-x, y0, -z], [-x, y0, z], [-X, y0, z], [0, -1, 0]); q([X, y0, -z], [x, y0, -z], [x, y0, z], [X, y0, z], [0, -1, 0]);
  const was = pen.c, dark = k => { pen.c = was.map(v => v * k); }; dark(0.62); q([-x, y0, -z], [x, y0, -z], [x, y, -z], [-x, y, -z], [0, 0, 1]); q([-x, y0, z], [x, y0, z], [x, y, z], [-x, y, z], [0, 0, -1]); q([-x, y0, -z], [-x, y0, z], [-x, y, z], [-x, y, -z], [1, 0, 0]); q([x, y0, -z], [x, y0, z], [x, y, z], [x, y, -z], [-1, 0, 0]); dark(0.40); q([-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z], [0, -1, 0]); dark(0.85);
  if (!lo && m > 1) for (let i = 1; i < n; i++) { const u = (i - n / 2) * P; pen.lathe(u, 0, [[0.00240, y], [0.00240, y0]], { n: 10 }); pen.lathe(u, 0, [[0.00325, y0], [0.00325, y]], { n: 10 }); for (let k = 0; k < 10; k++) { const a = k * PI / 5, e = a + PI / 5, p = (r, w) => [u + cos(w) * r, y0, sin(w) * r]; q(p(0.0024, a), p(0.00325, a), p(0.00325, e), p(0.0024, e), [0, -1, 0]); } } pen.c = was;
}
// The heap, the pail it came out of, its lid, and what has rolled away
export function bricks(b) {
  const { pen } = b; if (pen.lod > 1) return; const { list, G, tub, lid } = settled(), F = pen.M;
  for (const q of list) { const H = [q.n * P / 2, (q.h + STUD) / 2, q.m * P / 2], n0 = pen.n; posed(pen, ...q.A, q.at, () => brick(b, q, q.pose !== 'up'));
    // Deep in the heap it is dark: how much of the sky each corner of a brick still sees over what lies round it
    for (let i = n0; i < pen.n; i++) { const d = [0, 1, 2].map(k => pen.pos[i * 3 + k] - F[9 + k]), x = F[0] * d[0] + F[1] * d[1] + F[2] * d[2], y = d[1], z = F[6] * d[0] + F[7] * d[1] + F[8] * d[2]; let s = 0; for (let k = 0; k < 6; k++) { const c = cos(k * PI / 3 + 0.3), e = sin(k * PI / 3 + 0.3); let t = 0; for (const r of [0.006, 0.013, 0.026]) t = max(t, (G.top(x + c * r, z + e * r) - y) / r); s += t <= 0 ? 1 : 1 - t / sqrt(1 + t * t); } const k = 0.34 + 0.66 * (s / 6) ** 0.9; for (let j = 0; j < 3; j++) pen.col[i * 4 + j] = round(pen.col[i * 4 + j] * k); } }
  // What the heap takes from the rug in light: pillars that end well below its skin
  if (pen.fine) { const T = 0.020; for (let j = -28; j < 30; j++) for (let i = -25; i < 25; i++) { const x = i * T, z = j * T; let h = 1, n = 0; for (let u = 0.1; u < 1; u += 0.2) for (let v = 0.1; v < 1; v += 0.2) { const t = G.top(x + u * T, z + v * T); h = min(h, t); if (t > 0.004) n++; } if (h > 0.005 && h < 0.2) pen.small(x + 0.001, 0.0036, z + 0.001, x + T - 0.001, max(0.0046, h - 0.004), z + T - 0.001); } for (const q of list) if (G.top(q.at[0], q.at[2]) < 0.013) { const r = min(q.n, q.m) * P * 0.42; pen.small(q.at[0] - r, 0.0036, q.at[2] - r, q.at[0] + r, max(0.0046, q.at[1]), q.at[2] + r); } }
  pail(b, tub); cap(b, lid);
}
// An old ice cream pail of white plastic, on its side; a wire for a handle
function pail(b, { base, dir }) {
  const { pen, R } = b, { r0, r1, l, wall } = TUB, k = (r1 - r0) / l, c = 1 / hypot(1, k), Y = [dir[0] * c, k * c, dir[1] * c], X = [-dir[1], 0, dir[0]], Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], L = l / c;
  posed(pen, X, Y, Z, [base[0], r0 * c + 0.0006, base[1]], () => {
    pen.mat(M.PLASTIC, '#e3e0d4', byte(R()), 70); pen.lathe(0, 0, [[0, 0.003], [r0 - 0.010, 0.003], [r0 - 0.008, 0.0004], [r0 - 0.002, 0.0006], [r0, 0.003], [r0 + (r1 - r0) * 0.88, L * 0.88], [r1 + 0.0026, L * 0.885], [r1 + 0.0028, L * 0.90], [r1 - 0.0008, L * 0.905], [r1 - 0.0004, L - 0.004], [r1 + 0.0014, L - 0.002], [r1 + 0.0008, L], [r1 - 0.0012, L]], { n: 56 });
    pen.hollow(() => pen.lathe(0, 0, [[r1 - 0.0012, L], [r1 - 0.0020, L - 0.003], [r0 - wall, 0.0055], [r0 - 0.006, 0.0034], [0, 0.0034]], { n: 56, dim: (r, y) => 0.42 + 0.58 * max(0, min(1, y / L)) ** 0.8 }));
    for (const [a, e, col] of [[0.16, 0.24, '#3f7f93'], [0.26, 0.58, '#c9dcd8'], [0.60, 0.68, '#3f7f93']]) { const r = t => r0 + (r1 - r0) * t + 0.00035; pen.mat(M.PLASTIC, col, 5, 60); pen.lathe(0, 0, [[r(a), L * a], [r(e), L * e]], { n: 56 }); } // what was printed on it, faded
    pen.mat(M.METAL, '#b9bcbb', 5, 70); tube(pen, through([[r1 + 0.004, L * 0.93, 0], [r1 + 0.003, L * 1.02, 0.030], [r1 * 0.72, L * 1.10, 0.078], [0, L * 1.13, 0.104], [-r1 * 0.72, L * 1.10, 0.078], [-r1 - 0.003, L * 1.02, 0.030], [-r1 - 0.004, L * 0.93, 0]], 7), 0.0011, 6);
    for (let i = 0; i < 4; i++) pen.can([0, L * i / 4 + 0.01, 0], [0, L * (i + 1) / 4, 0], r0 * 0.84, 1); });
}
function cap(b, { at: [x, z], r }) { const { pen, R } = b; pen.mat(M.PLASTIC, '#3f7f93', byte(R()), 70); pen.lathe(x, z, [[r - 0.002, 0], [r, 0.001], [r, 0.0100], [r - 0.0018, 0.0112], [r - 0.006, 0.0112], [r - 0.008, 0.0088], [r - 0.030, 0.0086], [r - 0.032, 0.0098], [0, 0.0098]], { n: 56 }); for (const [u, v] of [[0.92, 0.36], [0.68, 0.68], [0.36, 0.92]]) pen.small(x - r * u, 0.0036, z - r * v, x + r * u, 0.0084, z + r * v); }
