// The finest relief of a face in four small pictures that repeat, made by arithmetic in a helper: cheek, nose, forehead and neck, lips. In each spot: slope to the right, slope upwards, how deep it lies in a pore or a line, a soft blotch for the colour.
// All measures are millimetres of a grown man's skin. How much of it somebody has, and where on the face which of the four, says zones.js.
import { SIZE, dice, field, cells, waves, creases } from '../leather.js';
const { exp, max, min, hypot, round, floor, PI, cos, sin } = Math, ease = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const KIND = { CHEEK: 0, NOSE: 1, LINED: 2, LIPS: 3 }, COVERS = [33, 27, 37, 24], STEEP = 1.2, LEVELS = 10; // millimetres each picture covers; the steepest slope it holds; how many sizes of it there are

// Pores, one in each square of a loose grid: funnels with a soft rim, a little longer one way. put(o, depth): what one of them takes away there.
function pores(R, mm, { apart, wide, deep, long = 1.35, miss = .12 }, put) {
  const n = SIZE, px = n / mm, k = round(mm / apart), a = mm / k; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
    const x = (i + .5 + (R() - .5) * .86) * a * px, y = (j + .5 + (R() - .5) * .86) * a * px, big = R(), r = (wide[0] + (wide[1] - wide[0]) * big * big) * px, d = deep[0] + (deep[1] - deep[0]) * big, t = R() * PI, l = 1 + (long - 1) * R(), c = cos(t), s = sin(t); if (R() < miss) continue; const m = Math.ceil(r * l * 2.6);
    for (let v = -m; v <= m; v++) for (let u = -m; u <= m; u++) { const p = floor(x) + u + .5 - x, q = floor(y) + v + .5 - y, e = hypot((p * c + q * s) / l, q * c - p * s) / r; if (e < 2.6) put(((floor(y) + v) % n + n) % n * n + ((floor(x) + u) % n + n) % n, d, e); } } }
// The fine net between them: narrow lines along the borders of small cells, missing here and there.
function net(R, mm, { cell, wide, deep, part, bend = .010 }, put) {
  const n = SIZE, k = round(mm / cell), c = cells(k, R), wx = waves(11, 13, R), wy = waves(13, 11, R), much = field(6, R); for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) { const u = x / n, v = y / n, [e, , w] = c(u + wx(u, v) * bend, v + wy(u, v) * bend), t = ease(1 - part, 1.3 - part, w) * (.4 + .6 * much(u, v)); if (t > 0) put(o, deep * t * exp(-((e * mm / k / wide) ** 1.5))); } }
function relief(R, mm, { holes = [], nets = [], swell = [], top }) {
  const n = SIZE, h = new Float32Array(n * n), low = new Float32Array(n * n), dig = (o, d) => { low[o] = max(low[o], d); };
  for (const q of holes) pores(R, mm, q, (o, d, e) => { dig(o, d * exp(-(e ** 2.4))); h[o] += d * .20 * exp(-(((e - 1.55) / .5) ** 2)); }); for (const q of nets) net(R, mm, q, dig);
  const soft = swell.map(([cell, d]) => { const k = round(mm / cell); return [waves(k, k + 1, R), d]; }); for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) { h[o] -= low[o]; for (const [f, d] of soft) h[o] += d * f(x / n, y / n); } return { h, low, top }; }
const lines = (R, mm, o) => { const q = creases(R, o, mm); return q; };

// How much of the slope each smaller size of a picture has lost: the mean of its square there, both ways together. A glossy surface seen from so far away is that much duller.
function lost(sx, sy) {
  const out = new Float32Array(LEVELS); let n = SIZE, a = sx, b = sy, all = 0; for (let o = 0; o < n * n; o++) all += a[o] * a[o] + b[o] * b[o]; all /= n * n;
  for (let k = 1; k < LEVELS; k++) { const m = n >> 1, c = new Float32Array(m * m), d = new Float32Array(m * m); let s = 0; for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const i = (y * n + x) * 2, o = y * m + x; c[o] = (a[i] + a[i + 1] + a[i + n] + a[i + n + 1]) / 4; d[o] = (b[i] + b[i + 1] + b[i + n] + b[i + n + 1]) / 4; s += c[o] * c[o] + d[o] * d[o]; } out[k] = all - s / (m * m); n = m; a = c; b = d; } return out; }

// -> { data: SIZE x SIZE x 4 pictures of 4 bytes, lost: LEVELS numbers for each }
export function relieves(seed = 23) {
  const R = dice(seed), n = SIZE, F = [
    relief(R, COVERS[0], { top: .060, holes: [{ apart: 1.12, wide: [.085, .19], deep: [.018, .062] }, { apart: .62, wide: [.05, .08], deep: [.008, .020], miss: .4 }], nets: [{ cell: .74, wide: .060, deep: .017, part: .75 }], swell: [[2.7, .055], [1.1, .016]] }),
    relief(R, COVERS[1], { top: .085, holes: [{ apart: 1.18, wide: [.13, .27], deep: [.035, .092], long: 1.2, miss: .06 }, { apart: .72, wide: [.06, .10], deep: [.010, .026], miss: .35 }], swell: [[2.3, .060], [1.0, .012]] }),
    lines(R, COVERS[2], { lines: [[4, 20, .030, .10, .55], [6, 38, .018, .075, .60]], nets: [[26, 34, .026, .075, .74], [58, 66, .013, .050, .84]], soft: [[11, 14, .085]] }),
    lines(R, COVERS[3], { lines: [[2, 14, .150, .17, .82], [3, 22, .080, .12, .78], [4, 40, .030, .08, .70]], nets: [[22, 40, .022, .06, .70]], soft: [[3, 12, .16], [6, 26, .05]] })];
  const small = relief(R, COVERS[2], { top: .034, holes: [{ apart: 1.25, wide: [.075, .14], deep: [.012, .036] }] }); for (let o = 0; o < n * n; o++) { F[2].h[o] += small.h[o]; F[2].low[o] = max(F[2].low[o], small.low[o]); } // the forehead has pores between its lines
  const data = new Uint8Array(n * n * 16), away = new Float32Array(LEVELS * 4), code = x => min(255, max(0, round((x / STEEP * .5 + .5) * 255)));
  F.forEach(({ h, low, top }, k) => { const s = n / COVERS[k] / 2, sx = new Float32Array(n * n), sy = new Float32Array(n * n), blot = [waves(6, 7, R), waves(13, 12, R), waves(27, 29, R)]; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const o = y * n + x, q = (k * n * n + o) * 4, u = x / n, v = y / n; sx[o] = max(-STEEP, min(STEEP, (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * s)); sy[o] = max(-STEEP, min(STEEP, (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * s)); data[q] = code(sx[o]); data[q + 1] = code(sy[o]); data[q + 2] = min(255, low[o] / top * 255); data[q + 3] = max(0, min(255, 127.5 + 127.5 * (blot[0](u, v) * .9 + blot[1](u, v) * .7 + blot[2](u, v) * .5))); } away.set(lost(sx, sy), k * LEVELS); });
  return { data, lost: away }; }
