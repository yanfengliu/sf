import { hex } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain, win } from '../../src/world/assets/landmarks/styles.js';

// The copper skin of the de Young Museum. Measured on photographs taken from known places: sheets 3.05 m long and 64 cm high, every course shifted by a fifth of a sheet against the one below. The outer screen
// is pierced, nine rows of holes to a course, 7.1 cm apart. The sheets that lie on a wall are pressed: six rows to a course, by turns outwards and inwards, so that lit from above light and dark spots stand like
// the fields of a chessboard. Which places are pressed and how large the holes are changes like light under a tree, which is what the architects drew it from.
export const PITCH = 0.0709, ROW = 9 * PITCH, STEP = 43 * PITCH / 5, SEAM = 81.95;
const SPOT = ROW / 6, COLUMN = 5 * STEP / 29;

const weather = [0.09, 0.14, 0.2, 0], R = [0.12, 0.175, 0.225, 0.275, 0.325, 0.38], D = [0.22, 0.3], DARK = 0.13, LIGHT = 2.4, SHADE = 0.36;
const share = r => Math.PI * r * r; // of its field that a round opening takes up
R.forEach((r, i) => win(`dyHole${i}`, { cell: [PITCH, PITCH], open: [0.5 - r, 0.5 - r, 0.5 + r, 0.5 + r], arch: -r, depth: 0.003, row: [0, 0], infill: DARK, bar: [0, 0], blinds: 0, lit: 0, tilt: 0, kind: 'metal', weather }));
D.forEach((r, i) => win(`dyDimple${i}`, { cell: [SPOT * Math.SQRT2, SPOT * Math.SQRT2], open: [0.5 - r, 0.5 - r, 0.5 + r, 0.5 + r], arch: -r, depth: 0.001, row: [0, 0.5], glass: '#443c3c', rough: 0.85, infill: LIGHT, bar: [0, 0], blinds: 0, lit: 0, tilt: 0, kind: 'metal', weather })); // on every other field a boss, one half of it in the light, the other in shade
plain('dyCopper', 'metal', { weather });
const HOLE = R.map(r => (1 - share(r) * (1 - DARK)) ** (1 / 2.2)), PRESSED = D.map(r => (1 + share(r) * ((LIGHT + SHADE) / 2 - 1)) ** (-1 / 2.2)); // what a grid of holes looks like from afar; how much darker the ground between the bosses is
const size = k => Math.max(0, Math.min(R.length - 1, Math.floor(k * R.length)));

// ---- noise ----
const h2 = (a, b, c = 0) => { let n = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 31, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const chance = h2;
export function cloud(x, y, k) { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h2(i, j, k) * (1 - f) + h2(i + 1, j, k) * f) * (1 - g) + (h2(i, j + 1, k) * (1 - f) + h2(i + 1, j + 1, k) * f) * g; }
export const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How large the holes are, 0 to 1: soft clouds of a few metres with smaller ones in them.
export const canopy = (s, t, k = 0) => ramp(0.24, 0.8, 0.5 * cloud(s / 5.2, t / 3.4, 11 + k) + 0.32 * cloud(s / 1.9, t / 1.5, 12 + k) + 0.18 * cloud(s / 0.8, t / 0.8, 13 + k));

// ---- colours ---- albedo in even light
const BROWN = [74, 62, 62], GREY = [85, 84, 87], PALE = [115, 116, 121], RED = [89, 69, 68], DEEP = [56, 49, 47], RUST = [84, 51, 40], MOSS = [70, 69, 65], STEEL = [77, 84, 91], out = [0, 0, 0], sum = [0, 0, 0];
const mix = (a, b, t) => { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; }, pull = (b, t) => { out[0] += (b[0] - out[0]) * t; out[1] += (b[1] - out[1]) * t; out[2] += (b[2] - out[2]) * t; };
// Patina at a place: brown where the metal is young, grey and pale where the fog has worked on it, green on the smooth sheets of the lower walls and red where they are pressed, dark where water runs. b: 0 to 1, differs from sheet to sheet; z: pressed or not. The number returned says how red the seams are.
const TINT = {
  // The sheets that lie on the wall in the west, for s = u + 74: bluish and smooth in the middle, more and more like the rest towards the entrance, red at the foot.
  front: (s, t, k, b, z) => { mix(BROWN, GREY, ramp(0.25, 0.7, 0.65 * cloud(s / 6, t / 3.4, 36 + k) + 0.35 * b)); pull(STEEL, (z ? 0.5 : 0.95) * ramp(84, 46, s) * ramp(0.3, 0.62, 0.7 * cloud(s / 5, t / 3, 37 + k) + 0.3 * b)); pull(PALE, 0.45 * ramp(0.5, 0.85, 0.6 * cloud(s / 0.7, t / 2.4, 38 + k) + 0.4 * cloud(s / 3, t / 2, 39 + k))); pull(DEEP, 0.4 * ramp(0.55, 0.92, cloud(s / 0.75, t / 3, 40 + k))); pull(RED, 0.75 * ramp(78.8, 76.4, t + 1.2 * cloud(s / 2.4, t / 1.4, 42 + k) - 0.6)); return 0.25; },
  upper: (s, t, k, b) => { mix(BROWN, GREY, ramp(0.28, 0.72, 0.65 * cloud(s / 4.6, t / 2.8, 21 + k) + 0.35 * b)); pull(PALE, 0.5 * ramp(0.46, 0.82, 0.45 * cloud(s / 3.1, t / 2.3, 22 + k) + 0.45 * cloud(s / 0.75, t / 1.9, 34 + k) + 0.1 * b)); pull(DEEP, 0.5 * ramp(0.52, 0.9, 0.85 * cloud(s / 0.65, t / 2.9, 23 + k) + 0.15 * (1 - b))); return 0.2; },
  lower: (s, t, k, b, z) => { mix(RED, BROWN, ramp(0.25, 0.8, 0.75 * cloud(s / 5.5, t / 2.6, 24 + k) + 0.25 * b)); pull(z ? RED : MOSS, z ? 0.25 : 0.55); pull(GREY, 0.35 * ramp(0.55, 0.85, cloud(s / 2.6, t / 1.6, 25 + k))); pull(DEEP, 0.35 * ramp(0.55, 0.92, cloud(s / 0.9, t / 3, 26 + k))); pull(RED, 0.5 * ramp(77.4, 76.2, t)); return 0.42; },
  red: (s, t, k, b, z) => { mix(RED, RUST, 0.3 + 0.55 * cloud(s / 2, t / 2, 27 + k)); if (!z) pull(MOSS, 0.3); pull(DEEP, 0.4 * cloud(s / 0.8, t / 4, 28 + k)); return 0.2; },
  tower: (s, t, k, b) => { mix(GREY, BROWN, 0.1 + 0.4 * cloud(s / 7, t / 6, 29 + k) + 0.2 * b); pull(PALE, 0.35 + 0.4 * ramp(0.45, 0.85, 0.85 * cloud(s / 3.4, t / 4, 30 + k) + 0.15 * b)); pull(DEEP, 0.3 * ramp(0.5, 0.9, cloud(s / 1.4, t / 9, 31 + k))); return 0.16; },
  // The room of the side entrance, where only light from the sky comes in: the copper there has kept its colour.
  cave: (s, t, k, b, z) => { mix([122, 76, 58], [98, 72, 60], 0.75 * cloud(s / 1.7, t / 1.3, 47 + k) + 0.25 * b); if (!z) pull(MOSS, 0.2); pull(DEEP, 0.35 * cloud(s / 0.7, t / 4, 48 + k)); return 0.3; },
  under: (s, t, k) => { mix(BROWN, DEEP, 0.3 + 0.6 * cloud(s / 5, t / 5, 32 + k)); return 0.15; } };
const byte = x => Math.max(0, Math.min(255, Math.round(x))), col = (f, rough) => hex((byte(out[0] * f) << 16) | (byte(out[1] * f) << 8) | byte(out[2] * f), rough);
// The mean of what lies in the quarter of a large cell next to its corner q: how the far version gets the colours of the near one.
function mean(look, seed, a, b, c, d, q) { const s0 = q === 0 || q === 3 ? a : b, t0 = q < 2 ? c : d; sum.fill(0); for (const i of [0.09, 0.26, 0.43]) for (const j of [0.13, 0.38]) { const s = s0 + (a + b - 2 * s0) * i, t = t0 + (c + d - 2 * t0) * j, [kind, tint, k] = look(s, t), e = TINT[tint](s, t, seed, 0.5, kind === 'dimples' && k > 0.12); pull(RED, e * 0.22); const h = kind === 'holes' ? HOLE[size(k)] : 1; for (let n = 0; n < 3; n++) sum[n] += out[n] * h / 6; } mix(sum, sum, 0); }
// The colour of the patina at one place, for single pieces.
export const patina = (tint, s, t, { seed = 0, f = 1, rough = 0.85 } = {}) => { TINT[tint](s, t, seed, 0.5, true); return col(f, rough); };

// Marks on a line: every multiple of `step` from `from`, and the edges in `more`.
export const marks = (a, b, step, from, more = []) => { const L = [a, b]; for (let x = from + Math.ceil((a - from) / step + 1e-4) * step; x < b - 1e-4; x += step) L.push(x); for (const m of more) if (m > a && m < b) L.push(m); L.sort((p, q) => p - q); return L.filter((x, i) => !i || x - L[i - 1] > 0.004); };
const fn = f => typeof f === 'number' ? () => f : f, whole = (s, phase) => phase + Math.round((s - phase) / PITCH) * PITCH; // the nearest line between two holes
const across = (len, step, phase, edges) => { const E = [0, len, ...edges.filter(e => e > 0.004 && e < len - 0.004)], L = [...E]; for (let i = Math.ceil(-phase / step); phase + i * step < len; i++) { const x = whole(phase + i * step, phase); if (!E.some(e => Math.abs(e - x) < 0.03)) L.push(x); } return L.sort((p, q) => p - q).filter((x, i) => x >= 0 && x <= len && (!i || x - L[i - 1] > 0.004)); };

/* A wall of copper. at(s, t): where the point s metres along (left to right as seen from outside) and t up lies; for an upright wall t is the height. foot and top: numbers, or functions of s and of the middle of the piece in question.
   holes: [s0, s1, t0, t1]. zero: the height of one of its joints. For a wall that nobody sees from close by: fine: false, grain: pieces of so many steps. look: (s, t) => [kind, tint, k] with kind 'holes', 'dimples' or 'plain'; k: 0 to 1, how large, dimples below 0.12 are not there. ao(s, t): share of the sky that reaches the place. washed(s, t): 0 to 1, how often chalk has run down beside an upright joint. bent: the surface is curved, so every corner has its own direction. */
export function skin(G, near, { at, len, foot, top, holes = [], cuts = [], look, seed = 0, phase = 0, bent = false, rough = 0.85, wide = 5, high = 4, ao = null, fine = true, grain = 1, zero = SEAM, washed = null }) {
  const lo = fn(foot), hi = fn(top), S = across(len, STEP * (near ? grain : wide), phase, [...holes.flatMap(h => [h[0], h[1]]), ...cuts]); let a0 = 1e9, b0 = -1e9; for (let i = 0; i + 1 < S.length; i++) { const m = (S[i] + S[i + 1]) / 2; a0 = Math.min(a0, lo(S[i], m), lo(S[i + 1], m)); b0 = Math.max(b0, hi(S[i], m), hi(S[i + 1], m)); }
  const T = marks(a0, b0, near ? ROW : ROW * high, zero, holes.flatMap(h => [h[2], h[3]])), flat = bent ? null : dir(at, len / 2, (a0 + b0) / 2); G.seed = seed & 255;
  // One piece in one style: s from a to b, t from c0 and c1 to d0 and d1 at its two ends; L, M: its left or right edge is a joint.
  const piece = (a, b, c0, c1, d0, d1, [kind, tint, k], z, tone, own, L, M, y0, sheet, row) => {
    let sty = STY.dyCopper, f = tone, pressed = false; if (kind === 'holes') sty = STY[`dyHole${size(z)}`]; else if (kind === 'dimples' && k > 0.12) { const i = z < 0.45 ? 0 : 1; sty = STY[`dyDimple${i}`]; f *= PRESSED[i]; pressed = true; } G.sty = sty; G.tag(); const n = G.n;
    for (let q = 0; q < 4; q++) { const s = q === 0 || q === 3 ? a : b, t = q === 0 ? c0 : q === 1 ? c1 : q === 2 ? d1 : d0, w = at(s, t), N = flat ?? dir(at, s, t), g = t - zero, e = TINT[tint](s, t, seed, own, pressed); if ((L && (q === 0 || q === 3)) || (M && (q === 1 || q === 2))) { const j = q === 0 || q === 3 ? sheet : sheet + 1, r = h2(j, row, 52 + seed); if (washed && r < washed(s, t)) pull(PALE, 0.35 + 0.5 * h2(j, row, 53 + seed)); else pull(RED, e * (0.4 + own)); } G.C = col(f * (1.06 - 0.12 * Math.min(1, Math.max(0, (t - y0) / ROW))), rough); if (ao) G.ao = Math.round(127 * Math.max(0, Math.min(1, ao(s, t))));
      if (pressed) G.v(w[0], w[1], w[2], N[0], N[1], N[2], ((s - phase) / COLUMN + g / SPOT) / 2, (g / SPOT - (s - phase) / COLUMN + 1) / 2); else G.v(w[0], w[1], w[2], N[0], N[1], N[2], (s - phase) / PITCH, g / PITCH); }
    if (d1 - c1 > 0.003) G.t(n, n + 1, n + 2); if (d0 - c0 > 0.003) G.t(n, n + 2, n + 3); };
  for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], m = (a + b) / 2, la = lo(a, m), lb = lo(b, m), ha = hi(a, m), hb = hi(b, m), n5 = Math.floor((m - phase) / STEP);
    for (let j = 0; j + 1 < T.length; j++) { const c = T[j], d = T[j + 1], y = (c + d) / 2; if (holes.some(h => m > h[0] && m < h[1] && y > h[2] && y < h[3])) continue;
      const c0 = Math.max(c, la), c1 = Math.max(c, lb), d0 = Math.max(c0, Math.min(d, ha)), d1 = Math.max(c1, Math.min(d, hb)); if (d0 - c0 < 0.004 && d1 - c1 < 0.004) continue;
      if (!near) { G.sty = STY.dyCopper; G.tag(); const n = G.n; for (let q = 0; q < 4; q++) { const s = q === 0 || q === 3 ? a : b, t = q === 0 ? c0 : q === 1 ? c1 : q === 2 ? d1 : d0, w = at(s, t), N = flat ?? dir(at, s, t); mean(look, seed, a, b, c, d, q); G.C = col(1, rough); if (ao) G.ao = Math.round(127 * Math.max(0, Math.min(1, ao(s, t)))); G.v(w[0], w[1], w[2], N[0], N[1], N[2], s, t); } if (d1 - c1 > 0.003) G.t(n, n + 1, n + 2); if (d0 - c0 > 0.003) G.t(n, n + 2, n + 3); continue; }
      const kind = look(m, y), row = Math.floor((y - zero) / ROW), step = grain < 5 ? ((n5 - row) % 5 + 5) % 5 : 2, sheet = Math.floor((n5 - row) / 5), own = h2(sheet, row, 44 + seed), tone = (0.94 + 0.12 * h2(sheet, row, 41 + seed)) * (0.965 + 0.07 * h2(n5, row, 45 + seed)), y0 = zero + row * ROW, dither = 0.16 * (h2(n5, row, 43 + seed) - 0.5);
      // Where pressed and smooth metal meet inside a piece, or large and small holes, it falls into nine.
      if (fine && c0 === c && c1 === c && d0 === d && d1 === d && d - c > 0.6 && b - a > 0.5) { const K = []; for (let q = 0; q < 9; q++) K.push(look(a + (b - a) * (q % 3 + 0.5) / 3, c + (d - c) * (Math.floor(q / 3) + 0.5) / 3)); const sort = q => q[0] === 'holes' ? 2 + size(q[2]) : q[0] === 'dimples' && q[2] > 0.12 ? 1 : 0, first = sort(K[0]); if (K.some(q => sort(q) !== first)) { const X = [a, whole(a + (b - a) / 3, phase), whole(a + (b - a) * 2 / 3, phase), b]; K.forEach((q, r) => { const u = r % 3, v = Math.floor(r / 3), g = c + (d - c) * v / 3, o = c + (d - c) * (v + 1) / 3; piece(X[u], X[u + 1], g, g, o, o, q, q[2] + (q[0] === 'holes' ? 0.2 * (h2(n5 * 3 + u, row * 3 + v, 46 + seed) - 0.5) : dither), tone, own, step === 0 && u === 0, step === 4 && u === 2, y0, sheet, row); }); continue; } }
      piece(a, b, c0, c1, d0, d1, kind, kind[2] + dither, tone, own, step === 0, step === 4, y0, sheet, row); } }
  G.ao = 127; return G;
}
export function dir(at, s, t) { const e = 0.02, p = at(s, t), a = at(s + e, t), b = at(s, t + e), X = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], Y = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], n = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }

// Its joints, for close by: along every course a pale edge below a fine dark line, dark upright joints between the sheets, here and there a pale drip. The same arguments as skin().
export function seams(G, { at, len, foot, top, holes = [], cuts = [], seed = 0, phase = 0, bent = false, out: off = 0.006, ao = null, zero = SEAM }) {
  const lo = fn(foot), hi = fn(top), S = marks(0, len, STEP * 5, phase, [...holes.flatMap(h => [h[0], h[1]]), ...cuts]), blocked = (s, t) => holes.some(h => s > h[0] && s < h[1] && t > h[2] + 0.01 && t < h[3] - 0.01); let a0 = 1e9, b0 = -1e9; for (let i = 0; i + 1 < S.length; i++) { const m = (S[i] + S[i + 1]) / 2; a0 = Math.min(a0, lo(S[i], m), lo(S[i + 1], m)); b0 = Math.max(b0, hi(S[i], m), hi(S[i + 1], m)); }
  const flat = bent ? null : dir(at, len / 2, (a0 + b0) / 2), k0 = Math.ceil((a0 - zero) / ROW + 0.02), k1 = Math.floor((b0 - zero) / ROW + 1), BLACK = [31, 26, 24], EDGE = [104, 98, 91], RUN = [101, 104, 97], face = n => { G.t(n, n + 1, n + 2); G.t(n, n + 2, n + 3); };
  const put = (s, t, N) => { const w = at(s, t); if (ao) G.ao = Math.round(127 * Math.max(0, Math.min(1, ao(s, t)))); G.v(w[0] + N[0] * off, w[1] + N[1] * off, w[2] + N[2] * off, N[0], N[1], N[2], s, t); }; G.sty = STY.dyCopper; G.seed = seed & 255; G.tag();
  for (let k = k0; k < k1; k++) { const t = zero + k * ROW; for (let i = 0; i + 1 < S.length; i++) { const a = S[i], b = S[i + 1], m = (a + b) / 2; if (t < Math.max(lo(a, m), lo(b, m)) + 0.02 || t > Math.min(hi(a, m), hi(b, m)) - 0.02 || blocked(m, t)) continue; const N = flat ?? dir(at, m, t), n = G.n;
      mix(BROWN, EDGE, 0.15 + 0.75 * h2(i, k, 51 + seed)); G.C = col(1, 0.8); put(a, t - 0.016, N); put(b, t - 0.016, N); mix(BLACK, EDGE, 0.2); G.C = col(1, 0.8); put(b, t + 0.004, N); put(a, t + 0.004, N); face(n);
      if (h2(i, k, 55 + seed) < 0.16) { const s = a + (b - a) * h2(i, k, 56 + seed), w = 0.004 + 0.005 * h2(i, k, 57 + seed), l = 0.08 + 0.3 * h2(i, k, 59 + seed); if (t - l > lo(s, m) + 0.02 && !blocked(s, t - 0.02) && !blocked(s, t - l)) { const N = flat ?? dir(at, s, t), n = G.n; mix(GREY, RUN, 0.2 + 0.6 * h2(i, k, 58 + seed)); G.C = col(1, 0.85); put(s - w, t - l, N); put(s + w, t - l, N); put(s + w, t - 0.018, N); put(s - w, t - 0.018, N); face(n); } } } }
  for (let k = k0 - 1; k < k1; k++) { const c = zero + k * ROW, d = c + ROW; for (let j = ((k % 5 + 5) % 5) - 5 * Math.ceil(phase / (5 * STEP)); phase + j * STEP < len; j += 5) { const s = whole(phase + j * STEP, phase); if (s < 0.05 || s > len - 0.05 || blocked(s, (c + d) / 2)) continue; const p = Math.max(c, lo(s, s)), q = Math.min(d, hi(s, s)); if (q - p < 0.1) continue; const N = flat ?? dir(at, s, (p + q) / 2), n = G.n; mix(BLACK, RED, 0.3); G.C = col(1, 0.8); put(s - 0.005, p, N); put(s + 0.005, p, N); put(s + 0.005, q, N); put(s - 0.005, q, N); face(n); } }
  G.ao = 127; return G;
}
