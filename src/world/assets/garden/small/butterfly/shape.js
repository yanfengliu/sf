// An anise swallowtail (Papilio zelicaon), the big yellow and black butterfly of the city's gardens: its wings with their picture, its body, head, feelers and legs. Pure numbers, no three.js, so the worker can build it.
// Wings lie flat in the plane in which they are born: x outwards from the hinge, y towards the head, in millimetres; ./look.js turns them about the hinge. The picture of a wing says how many of the scales in a place are yellow, blue and orange, the rest is black, and where the veins run. From near every scale takes one of these colours, as on a real wing; from afar they mix.
import { add, cross, norm, rng } from '../../math.js';

const { sin, cos, min, max, abs, PI, sqrt, hypot, round, floor } = Math, TAU = 2 * PI, sat = x => max(0, min(1, x)), ramp = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const SPAN = 40, PIC = { w: 512, h: 384 }, PART = { BODY: 0, FORE: 1, HIND: 2 }; // SPAN: millimetres that the largest number of a corner stands for
export const HINGE = { fore: [2.0, 1.5, -1.6], hind: [1.9, 1.2, 1.3] }; // of the right side; x right, y up, z behind, from the middle of the chest
// The edge of a wing, once round from the front of the hinge
const FORE = [[-0.3, 1.6], [3.8, 5.2], [9.2, 10.1], [15.4, 14.2], [21.5, 16.8], [26.9, 18.0], [30.4, 18.1], [32.1, 17.3], [32.2, 16.0], [31.4, 12.7], [29.8, 8.8], [27.9, 5.0], [25.5, 1.2], [22.9, -1.9], [20.4, -3.5], [17.7, -3.9], [13.8, -3.6], [7.7, -2.7], [1.5, -1.7], [-0.2, -1.3]];
const HIND = [[0.8, 0.8], [4.5, 1.2], [9.1, 1.0], [13.3, -0.2], [15.8, -1.5], [17.1, -2.9], [18.0, -4.3], [18.1, -5.2], [19.0, -6.4], [19.3, -7.8], [18.6, -8.9], [19.6, -10.2], [19.6, -11.7], [18.0, -12.8], [18.4, -14.3], [17.8, -15.8], [16.2, -16.9], [16.9, -18.6], [18.0, -21.0], [18.9, -23.4], [19.4, -25.3], [19.2, -26.4], [18.5, -26.3], [17.2, -24.5], [16.0, -22.8], [15.0, -21.5], [13.8, -20.9], [12.8, -20.9], [11.9, -21.5], [11.2, -22.5], [10.0, -23.0], [8.9, -22.6], [8.4, -21.3], [7.6, -19.5], [6.6, -17.5], [5.4, -15.1], [4.3, -12.4], [2.9, -8.6], [1.6, -5.2], [0.4, -2.1], [-0.1, -0.9]];
export const FRAME = { fore: [-1.5, -5.5, 35, 26.25], hind: [-1.5, -27.5, 38.7, 29.0] }; // corner and size of the picture in the plane of the wing
// Veins, from the inside to the edge. Between two of them lies a cell with its own spots.
const VF = [[[15.0, 13.0], [30.6, 17.9]], [[18.6, 13.4], [31.7, 15.2]], [[19.0, 11.6], [31.0, 12.9]], [[18.4, 9.6], [30.3, 10.6]], [[16.8, 7.7], [29.3, 8.1]], [[14.6, 5.7], [28.0, 5.4]], [[12.2, 3.8], [26.4, 2.7]], [[10.0, 1.9], [24.5, -0.2]], [[3.0, 0.4], [21.6, -3.0]]];
const VH = [[[5.0, 0.6], [17.4, -3.3]], [[7.2, -2.6], [18.1, -5.2]], [[11.5, -5.2], [18.6, -8.9]], [[11.0, -6.8], [18.0, -12.8]], [[10.0, -7.9], [16.2, -16.9], [19.4, -26.2]], [[8.7, -8.2], [12.9, -20.9]], [[6.6, -7.7], [8.3, -20.3]]];
const CELLS = { fore: [[[1.0, 0.6], [15.0, 13.0], [18.6, 13.4]], [[18.6, 13.4], [19.0, 11.6], [18.4, 9.6], [16.8, 7.7], [14.6, 5.7], [12.2, 3.8], [10.0, 1.9], [1.0, 0.2]]], hind: [[[1.2, -0.6], [7.2, -2.6], [11.5, -5.2], [11.0, -6.8], [10.0, -7.9], [8.7, -8.2], [6.6, -7.7], [1.2, -1.4]]] };

const seg = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = sat(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y)); return [hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t), t]; }, line = (p, L) => { let d = 1e9; for (let i = 0; i + 1 < L.length; i++) d = min(d, seg(p, L[i], L[i + 1])[0]); return d; };
const side = (p, a, b) => ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / hypot(b[0] - a[0], b[1] - a[1]); // above 0: in front of the line
// A spot: an ellipse at c, half its length l along the direction a, half its breadth w, with a soft rim of e
const spot = (p, c, l, w, a, e = 0.22) => { const x = p[0] - c[0], y = p[1] - c[1], u = (x * cos(a) + y * sin(a)) / l, v = (-x * sin(a) + y * cos(a)) / w; return 1 - ramp(1 - e, 1 + e, sqrt(u * u + v * v)); };
function noise(seed) { const T = Float32Array.from({ length: 4096 }, rng(seed)), at = (x, y) => T[((x & 63) + (y & 63) * 64)]; return (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); }; }
const N = noise(91);
// In which cell a place lies: its number, where between its two veins (0 front, 1 back) and how many millimetres from the edge of the wing
function cell(p, V) { for (let k = 0; k + 1 < V.length; k++) { const A = V[k], B = V[k + 1], a = A[1], b = B[1], s0 = -side(p, A[0], a), s1 = side(p, B[0], b); if (s0 < 0 || s1 < 0) continue; const c = s0 / (s0 + s1 + 1e-6), m = [mix(a[0], b[0], c), mix(a[1], b[1], c)], i = [mix(A[0][0], B[0][0], c), mix(A[0][1], B[0][1], c)], d = hypot(m[0] - i[0], m[1] - i[1]), q = ((m[0] - p[0]) * (m[0] - i[0]) + (m[1] - p[1]) * (m[1] - i[1])) / d; return { k, c, q, d }; } return null; }

// Yellow, blue, orange and vein (0 to 1) at a place of the forewing. under: the side one sees when the wings are closed; there more of it is yellow
function fore(p, under) {
  let y = 0, b = 0, o = 0; const dust = N(p[0] * 2.3, p[1] * 2.3), w = cell(p, VF), grow = under ? 1.2 : 1; // yellow bars and patches between the veins, shorter towards the tip
  if (w) { const { k, c, q } = w, L = [[7.4, 9.2, 0.5], [6.6, 11.2, 0.85], [7.4, 10.6, 1], [7.6, 12.6, 1], [7.4, 13.2, 1], [7.0, 14.4, 1], [6.8, 15.4, 1], [6.6, 14.0, 1]][k]; if (L) { const m = sin(PI * c), e = 0.45, a = L[0] - (under ? 1.2 : 0) + 0.5 * (1 - m), z = L[1] * (under ? 1.05 : 1) - 0.9 * (1 - m) * (1 - m); y = max(y, ramp(a - e, a + e, q) * (1 - ramp(z - e, z + e, q)) * ramp(0.05, 0.16, min(c, 1 - c)) * L[2]); }
    // the row of spots along the edge; from below they run together to a band
    const s = under ? ramp(0.8, 1.3, q) * (1 - ramp(3.2, 3.9, q)) * ramp(0.04, 0.15, min(c, 1 - c)) : k < 8 ? 1 - ramp(0.75, 1.2, hypot((c - 0.5) / 0.30, (q - 2.0) / 0.85)) : 0; y = max(y, s); if (under) b = 0.55 * ramp(4.4, 5.0, q) * (1 - ramp(5.6, 6.4, q)) * ramp(0.1, 0.3, min(c, 1 - c)); }
  y = max(y, spot(p, [11.9, 7.8], 2.4 * grow, 1.0 * grow, 2.05), spot(p, [16.4, 10.7], 2.1 * grow, 1.05 * grow, 2.0), spot(p, [20.6, 14.8], 1.75 * grow, 1.0 * grow, 0.42));
  const edge = ramp(0.4, 0.9, line(p, FORE)); y *= edge; const base = 1 - ramp(9, 17, hypot(p[0], p[1])), tip = ramp(22, 27, p[0]) * ramp(11, 15, p[1]); y = max(y, (under ? 0.10 : 0.13) * base * (0.4 + dust), 0.20 * tip * dust); // yellow dust over the black at the base and near the tip
  return [y, b, o, max(...VF.map(L => 1 - ramp(0.10, 0.26, line(p, L))), ...CELLS.fore.map(L => 1 - ramp(0.10, 0.28, line(p, L))))];
}
// Black outside of this line, yellow inside; blue dust on the black band, half moons along the edge, an eye in the corner by the body
const BAND = [[13.4, 0.8], [12.7, -3.4], [12.5, -6.2], [12.1, -9.6], [11.2, -11.8], [10.0, -14.4], [7.6, -16.4], [5.8, -16.9]], MOONS = [[16.0, -3.4, -0.9], [17.4, -7.0, -1.2], [17.5, -11.1, -1.5], [16.1, -15.2, -1.9], [14.9, -20.0, -2.6], [11.2, -20.6, -3.0]], BLUES = [[13.9, -2.2, 1.0], [14.0, -5.2, 1.3], [14.0, -8.2, 1.45], [13.9, -11.7, 1.5], [12.8, -15.0, 1.55], [9.9, -16.1, 1.6], [7.2, -16.9, 1.1]], EYE = [7.7, -18.7];
function hind(p, under) {
  let y = 0, b = 0, o = 0, out = -1e9; for (let i = 0; i + 1 < BAND.length; i++) { const [d, t] = seg(p, BAND[i], BAND[i + 1]), s = side(p, BAND[i], BAND[i + 1]); if (d < abs(out)) out = s > 0 ? d : -d; void t; } // above 0: outside
  const inner = under ? 1 : ramp(-0.5, 0.9, side(p, [1.0, -1.2], [6.2, -9.0]) * 1 + 0.2) * ramp(-0.4, 1.4, side(p, [5.2, -7.8], [6.6, -18.0]) + 0.2), dust = N(p[0] * 2.1 + 9, p[1] * 2.1); y = (1 - ramp(-0.35, 0.35, out + 0.25 * (dust - 0.5))) * inner;
  for (const [x, z, a] of MOONS) { const u = spot(p, [x, z], 1.75, 1.05, a, 0.16), v = spot(p, [x + 0.95 * sin(a) * 0.9, z - 0.95 * cos(a) * 0.9], 1.6, 0.95, a, 0.2); y = max(y, u * (1 - (under ? 0.4 : 0.85) * v)); }
  for (const [x, z, r] of BLUES) b = max(b, (under ? 0.92 : 0.72) * (1 - ramp(0.25, 1.15, hypot(p[0] - x, (p[1] - z) * 0.85) / r))); b *= 1 - y; if (under) for (const i of [2, 3, 4]) { const [x, z] = BLUES[i]; o = max(o, spot(p, [x - 1.9, z + 0.5], 1.25, 0.75, -1.1)); }
  const e = hypot(p[0] - EYE[0], (p[1] - EYE[1]) * 0.86); o = max(o * (1 - b), (1 - ramp(1.15, 1.5, e)) * ramp(0.42, 0.62, e)); y *= 1 - max(o, 1 - ramp(1.4, 1.9, e)); b *= 1 - (1 - ramp(1.3, 1.7, e)); const edge = ramp(0.25, 0.6, line(p, HIND)); y *= edge; o *= edge;
  return [y, b, o, max(...VH.map(L => 1 - ramp(0.10, 0.28, line(p, L))), ...CELLS.hind.map(L => 1 - ramp(0.12, 0.30, line(p, L))))];
}
// Four pictures: forewing from above and from below, hindwing from above and from below
export function pictures() {
  const { w, h } = PIC, out = new Uint8Array(w * h * 4 * 4); let i = 0; for (const [f, F, L] of [[fore, FRAME.fore, FORE], [hind, FRAME.hind, HIND]]) for (const under of [0, 1]) for (let y = 0; y < h; y++) { const Y = F[1] + (y + 0.5) / h * F[3], X = L.flatMap((a, j) => { const b = L[(j + 1) % L.length]; return abs(a[1] - Y) < 1.2 ? [a[0]] : (a[1] > Y) !== (b[1] > Y) ? [mix(a[0], b[0], (Y - a[1]) / (b[1] - a[1]))] : []; }), x0 = min(...X) - 1, x1 = max(...X) + 1; for (let x = 0; x < w; x++, i += 4) { const q = F[0] + (x + 0.5) / w * F[2]; if (!(q > x0 && q < x1)) continue; const v = f([q, Y], under); for (let k = 0; k < 4; k++) out[i + k] = round(sat(v[k]) * 255); } } return out; // nothing is painted far outside of the edge
}

// ---- The mesh: every corner with where it is while it sits (P) and while it flies (Q), which part it belongs to, the way it faces (N, M) and its colour. For a wing P is its place in the plane of the wing, for the right side; the left one is its mirror.
const round2 = L => { const n = L.length, C = []; for (let i = 0; i < n; i++) C.push(L[i]); return C; };
function along(L, step) { const out = [L[0]]; for (let i = 0; i + 1 < L.length; i++) { const p = L[max(0, i - 1)], a = L[i], b = L[i + 1], q = L[min(L.length - 1, i + 2)], k = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 1; j <= k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(c => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t2 + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t3))); } } return out; } // a smooth line through all points
export const outline = (name, step = 1.2) => along(round2(name === 'fore' ? FORE : HIND), step);
export function mesh(fine = 1) {
  const P = [], Q = [], K = [], M = [], C = [], I = []; let n = 0; const put = (p, q, a, b, part, more, c) => { P.push([...p, part / 4]); Q.push([...q, more]); K.push([...a, 0]); M.push([...b, 0]); C.push(c); return n++; };
  for (const [part, name] of [[PART.FORE, 'fore'], [PART.HIND, 'hind']]) for (const s of [1, -1]) {
    const L = outline(name, (fine ? 1.1 : 2.4) * (part === PART.HIND ? 0.7 : 1)), rows = fine ? [0.03, 0.12, 0.24, 0.36, 0.48, 0.60, 0.72, 0.83, 0.92, 1] : [0.03, 0.3, 0.6, 0.85, 1], w = L.length; const id = rows.map(r => L.map(p => put([p[0] * r, p[1] * r, 0], [p[0] * r, p[1] * r, 0], [0, 1, 0], [0, 1, 0], part, s, [0.5, 0.5, 0.5])));
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < w; i++) { const q = [id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]]; if (s < 0) q.reverse(); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  }
  // Tubes: a row of rings, each with its middle, breadth and height, in both postures; colour(i, a) for ring i and the way round a (0 at the top)
  const NU = fine ? 12 : 6, tube = (rings, colour, { nu = NU, close = true } = {}) => {
    const id = [], both = rings.map(r => r.length > 3 ? [[r[0], r[1], r[2]], [r[3], r[1], r[2]]] : [r, r]), dir = [0, 1].map(k => both.map((_, i) => norm(add(both[min(rings.length - 1, i + 1)][k][0], both[max(0, i - 1)][k][0], -1))));
    both.forEach((r, i) => { const row = []; for (let j = 0; j < nu; j++) { const a = j / nu * TAU, [p, q] = [0, 1].map(k => { const t = dir[k][i], x = norm(cross([0, 1, 0.001], t)), y = cross(t, x), [c, w, h] = r[k], v = add(x.map(e => e * sin(a) * w), y, cos(a) * h), m = norm(add(x.map(e => e * sin(a) * h), y, cos(a) * w)); return [add(c, v), m]; }); row.push(put(p[0], q[0], p[1], q[1], PART.BODY, 0, colour(i, a))); } id.push(row); });
    for (let i = 0; i + 1 < id.length; i++) for (let j = 0; j < nu; j++) { const k = (j + 1) % nu; I.push(id[i][j], id[i + 1][j], id[i + 1][k], id[i][j], id[i + 1][k], id[i][k]); } if (close) for (const e of [0, id.length - 1]) for (let j = 1; j + 1 < nu; j++) e ? I.push(id[e][0], id[e][j], id[e][j + 1]) : I.push(id[e][0], id[e][j + 1], id[e][j]);
  };
  const BLACK = [0.022, 0.017, 0.013], FUR = [0.075, 0.056, 0.030], GOLD = [0.62, 0.46, 0.13], CREAM = [0.66, 0.56, 0.30], ring = (at, r, h = r) => [at, r, h];
  // chest: black fur with a yellow stripe on each side from the head to the wings; belly: black along the back, yellow along the sides, a black line in between
  tube([[-3.9, 0.7], [-3.5, 1.5], [-2.4, 2.25], [-0.8, 2.6], [1.0, 2.5], [2.6, 2.0], [3.6, 1.3]].map(([z, r]) => ring([0, 0.35 - 0.02 * z * z, z], r * 0.95, r * 1.02)), (i, a) => abs(sin(a)) > 0.78 && cos(a) > -0.2 && i < 4 ? GOLD : cos(a) < -0.55 ? CREAM : FUR);
  const belly = Array.from({ length: 10 }, (_, i) => { const t = i / 9, z = 3.0 + 12.6 * t, r = 1.75 * sqrt(sin(PI * (0.16 + 0.80 * t))) * (1 - 0.30 * t) + 0.12 * (i & 1), sag = 0.05 + 0.10 * t; return [[0, 0.1 - 2.6 * t * t, z], r, r * (1.02 - sag), [0, 0.2 - 0.9 * t * t, z]]; }); tube(belly, (i, a) => { const s = abs(sin(a)), c = cos(a); return c > 0.62 ? BLACK : s > 0.75 && c > -0.35 ? CREAM : c > -0.75 ? BLACK : CREAM; });
  // head, eyes, feelers with their clubs, and the tongue it drinks with
  tube([[-6.1, 0.35], [-5.7, 1.05], [-4.9, 1.35], [-4.1, 1.15], [-3.7, 0.7]].map(([z, r]) => ring([0, 0.35, z], r, r * 0.95)), (_, a) => abs(sin(a)) > 0.6 && cos(a) > 0 ? GOLD : FUR);
  for (const s of [-1, 1]) {
    tube([[0.35, 0.35], [0.75, 0.80], [1.15, 0.92], [1.55, 0.78], [1.85, 0.30]].map(([x, r]) => ring([s * x, 0.42, -5.15], r, r)), () => [0.030, 0.021, 0.015], { nu: fine ? 10 : 6 });
    const f = t => [s * (0.45 + 6.4 * t ** 0.85), 1.2 + 4.8 * t - 1.0 * t * t, -5.8 - 11.4 * t + 1.6 * t * t], T = fine ? [0, 0.15, 0.32, 0.5, 0.68, 0.82, 0.88, 0.94, 0.98, 1] : [0, 0.4, 0.8, 0.92, 1]; tube(T.map(t => ring(f(t), 0.085 + 0.27 * ramp(0.80, 0.93, t) * (1 - ramp(0.965, 1.02, t)))), i => T[i] > 0.985 ? [0.30, 0.17, 0.06] : BLACK, { nu: fine ? 5 : 3 });
    // legs: hip, knee, heel, toes; in the air they are folded under the chest
    for (const [z, hip, knee, heel, toe] of [[-2.2, 1.0, [2.6, -1.9, -4.6], [3.2, -5.2, -6.4], [3.6, -7.4, -8.4]], [0.0, 1.2, [3.9, -1.2, 0.4], [5.2, -5.0, 1.6], [6.2, -7.4, 2.4]], [1.8, 1.0, [3.4, -1.4, 4.2], [4.6, -5.2, 6.6], [5.4, -7.4, 8.4]]]) { const a = [s * hip, -1.7, z], fold = [[s * 1.5, -3.0, z + 1.2], [s * 0.9, -3.4, z + 4.0], [s * 0.7, -3.2, z + 6.4]]; const pts = [a, knee, heel, toe].map((p, i) => i ? [s * p[0], p[1], p[2]] : p), up = [a, ...fold]; tube(pts.map((p, i) => [p, [0.22, 0.20, 0.13, 0.08][i], [0.22, 0.20, 0.13, 0.08][i], up[i]]), () => BLACK, { nu: fine ? 5 : 3 }); }
  }
  tube([[0, 0], [0.4, 0.22], [1, 1]].map(([t]) => { const p = [0, -0.5 - 6.6 * t, -5.9 - 1.6 * sin(PI * t * 0.9)], a = t * 5.2; return [p, 0.10, 0.10, [0, -0.75 - 0.55 * sin(a), -6.0 - 0.55 * (1 - cos(a))]]; }), () => BLACK, { nu: 3 });
  const g = { n, P: new Int16Array(n * 4), Q: new Int16Array(n * 4), N: new Int8Array(n * 4), M: new Int8Array(n * 4), C: new Uint8Array(n * 4), I: Uint16Array.from(I) }, S = (v, k) => round(max(-1, min(1, v)) * k); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { g.P[i * 4 + k] = S(P[i][k] / SPAN, 32767); g.Q[i * 4 + k] = S(Q[i][k] / SPAN, 32767); g.N[i * 4 + k] = S(K[i][k], 127); g.M[i * 4 + k] = S(M[i][k], 127); g.C[i * 4 + k] = round(sqrt(C[i][k]) * 255); } g.P[i * 4 + 3] = S(P[i][3], 32767); g.Q[i * 4 + 3] = S(Q[i][3], 32767); g.C[i * 4 + 3] = 255; } return g;
}
