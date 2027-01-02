// What a hundred years and one law have left on the brick walls of old houses, up to 170 m from the eye: the plates of the ties that hold walls and floors together since the city asked for them in 1992, with the rust that has run from them, and the ghost of a painted sign on a blank piece of wall.
// house.js calls it last of all, when everything that stands before a wall is there, with chances of its own, so that everything else stays where it was. Shares are estimates from photographs of Grant Avenue, Jackson Square and South of Market: two of three old brick houses show plates, one of three large blank walls a ghost.
import { MAT, clamp, rng } from './geo.js';
import { shade } from './parts.js';

const { min, max, floor, ceil, round, abs, cos, sin, PI } = Math, C = 0.1; // side of a cell, metres
const lin = v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, byte = v => clamp(round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)), 0, 255);
export const KEPT = 0.45; // how much of the paint of an old sign is still there on average; walls/brick.js spreads it over bricks and joints
// The colour a wall shows where so much of a paint is left on it.
export const faded = (wall, paint) => paint.map((v, i) => byte(lin(wall[i]) + (lin(v) - lin(wall[i])) * KEPT));

// Where a wall is bare: cells of 10 cm, set where something stands before it or an opening lies.
function field(F, L, y0, y1, holes) {
  const g = F.g, P = g.pos, W = max(1, round(L / C)), H = max(1, ceil((y1 - y0) / C)), on = new Uint8Array(W * H), [ax, az] = F.a, [tx, tz] = F.t, [nx, nz] = F.n;
  const set = (s0, s1, a, b) => { const i0 = max(0, floor(s0 / C)), i1 = min(W - 1, floor(s1 / C)), j1 = min(H - 1, floor((b - y0) / C)); for (let j = max(0, floor((a - y0) / C)); j <= j1; j++) on.fill(1, j * W + i0, j * W + i1 + 1); };
  for (let k = 0; k < g.m; k += 3) {
    let a = 1e9, b = -1e9, s0 = 1e9, s1 = -1e9, d0 = 1e9, d1 = -1e9; for (let q = 0; q < 3; q++) { const i = g.idx[k + q] * 3, x = P[i] - ax, z = P[i + 2] - az, y = P[i + 1], s = x * tx + z * tz, d = x * nx + z * nz - F.d0; if (y < a) a = y; if (y > b) b = y; if (s < s0) s0 = s; if (s > s1) s1 = s; if (d < d0) d0 = d; if (d > d1) d1 = d; }
    if (d1 > 0.012 && d0 < 1.4 && s1 > 0 && s0 < L && b > y0 && a < y1) set(s0, s1, a, b);
  }
  for (const h of holes) set(h.s0 - 0.06, h.s1 + 0.06, h.y0 - 0.08, h.y1 + 0.06);
  return { W, H, on, y0, free(s0, s1, a, b) { const i0 = floor(s0 / C), i1 = floor(s1 / C), j0 = floor((a - y0) / C), j1 = floor((b - y0) / C); if (i0 < 0 || i1 >= W || j0 < 0 || j1 >= H) return false; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (on[j * W + i]) return false; return true; } };
}
// The best bare rectangle of a field: as large as possible, but nobody paints higher than 3 m or wider than 11.
function best({ W, H, on, y0 }, top, least = [2.2, 0.7]) {
  const up = new Int32Array(W + 1), high = Float32Array.from({ length: W }, (_, i) => top((i + 0.5) * C) - 0.12); let win = null; for (let j = 0; j < H; j++) {
    const st = []; for (let i = 0; i <= W; i++) { if (i < W) up[i] = on[j * W + i] || y0 + (j + 1) * C > high[i] ? 0 : up[i] + 1; let from = i; while (st.length && st[st.length - 1][1] > (i < W ? up[i] : 0)) { const [k, h] = st.pop(), w = (i - k) * C, t = h * C; from = k; if (w < least[0] || t < least[1]) continue; const score = min(w, 11) * min(t, 3); if (!win || score > win.score) win = { score, s0: k * C, s1: i * C, y0: y0 + (j + 1 - h) * C, y1: y0 + (j + 1) * C }; } if (i < W && up[i] && (!st.length || st[st.length - 1][1] < up[i])) st.push([from, up[i]]); }
  } return win;
}

// ---- letters: the block capitals of sign painters, all strokes of one width, round ones with their corners cut off. Every letter is a list of pieces with four corners in a box 1 high.
const T = 0.17, K = 0.21, I = K + 0.414 * T, S_ = 0.195; // stroke; cut corner outside and inside; stroke of a slanted leg, measured level
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], leg = (x0, y0, x1, y1) => [[x0, y0], [x0 + S_, y0], [x1 + S_, y1], [x1, y1]];
// Parts of a ring w wide from a to b: l r t b its sides, 1 to 4 its corners from the upper left one with the clock. sq: its left side is square.
function ring(w, a, b, which, sq = false) {
  const o = []; for (const c of which) o.push(c === 'l' ? [[0, a + K], [T, a + I], [T, b - I], [0, b - K]] : c === 'r' ? [[w - T, a + I], [w, a + K], [w, b - K], [w - T, b - I]] : c === 't' ? [[sq ? T : I, b - T], [w - I, b - T], [w - K, b], [sq ? T : K, b]] : c === 'b' ? [[sq ? T : K, a], [w - K, a], [w - I, a + T], [sq ? T : I, a + T]]
    : c === '1' ? [[0, b - K], [T, b - I], [I, b - T], [K, b]] : c === '2' ? [[w - I, b - T], [w - T, b - I], [w, b - K], [w - K, b]] : c === '3' ? [[w - K, a], [w, a + K], [w - T, a + I], [w - I, a + T]] : [[0, a + K], [K, a], [I, a + T], [T, a + I]]); return o;
}
const W1 = 0.62, m = 0.5, u = m - T / 2, v = m + T / 2, stem = box(0, 0, T, 1);
export const GLYPH = {
  A: [0.70, [leg(0, 0, (0.70 - S_) / 2, 1), leg(0.70 - S_, 0, (0.70 - S_) / 2, 1), box(0.19, 0.22, 0.51, 0.22 + T * 0.85)]],
  B: [W1, [stem, ...ring(W1, u, 1, 't2r3b', true), ...ring(W1, 0, v, '2r3b', true)]],
  C: [W1, [...ring(W1, 0, 1, 'l1t24b3'), [[W1 - T, 1 - I], [W1 - T, 0.68], [W1, 0.68], [W1, 1 - K]], [[W1 - T, 0.32], [W1 - T, I], [W1, K], [W1, 0.32]]]],
  D: [W1 + 0.02, [stem, ...ring(W1 + 0.02, 0, 1, 't2r3b', true)]],
  E: [0.54, [stem, box(T, 1 - T, 0.54, 1), box(T, u, 0.47, v), box(T, 0, 0.54, T)]],
  F: [0.52, [stem, box(T, 1 - T, 0.52, 1), box(T, u - 0.03, 0.45, v - 0.03)]],
  G: [W1 + 0.02, [...ring(W1 + 0.02, 0, 1, 'l1t24b3'), [[W1 + 0.02 - T, 1 - I], [W1 + 0.02 - T, 0.70], [W1 + 0.02, 0.70], [W1 + 0.02, 1 - K]], [[W1 + 0.02 - T, 0.48], [W1 + 0.02 - T, I], [W1 + 0.02, K], [W1 + 0.02, 0.48]], box(0.34, 0.48 - T * 0.9, W1 + 0.02 - T, 0.48)]],
  H: [W1, [stem, box(W1 - T, 0, W1, 1), box(T, u, W1 - T, v)]],
  I: [T, [stem]],
  K: [0.66, [stem, [[T, 0.34], [T, 0.57], [0.66 - S_ * 1.15, 1], [0.66, 1]], leg(0.66 - S_, 0, 0.27, 0.56)]],
  L: [0.50, [stem, box(T, 0, 0.50, T)]],
  M: [0.80, [stem, box(0.80 - T, 0, 0.80, 1), [[0.31, 0.22], [0.49, 0.22], [T + 0.06, 1], [T, 1]], [[0.31, 0.22], [0.49, 0.22], [0.80 - T, 1], [0.74 - T, 1]]]],
  N: [0.66, [stem, box(0.66 - T, 0, 0.66, 1), [[0.66 - T - 0.07, 0], [0.66 - T, 0], [T + 0.07, 1], [T, 1]]]],
  O: [W1 + 0.02, ring(W1 + 0.02, 0, 1, 'l1t2r3b4')],
  P: [W1 - 0.02, [stem, ...ring(W1 - 0.02, u - 0.05, 1, 't2r3b', true)]],
  R: [W1, [stem, ...ring(W1, u - 0.02, 1, 't2r3b', true), leg(W1 - S_, 0, 0.27, u + 0.01)]],
  S: [W1 - 0.02, [...ring(W1 - 0.02, u, 1, 't1l42'), ...ring(W1 - 0.02, 0, v, '2r3b4'), [[K, u], [W1 - 0.02 - I, u], [W1 - 0.02 - K, v], [I, v]], [[W1 - 0.02 - T, 1 - I], [W1 - 0.02 - T, 0.69], [W1 - 0.02, 0.69], [W1 - 0.02, 1 - K]], [[0, K], [T, I], [T, 0.31], [0, 0.31]]]],
  T: [0.58, [box(0, 1 - T, 0.58, 1), box(0.29 - T / 2, 0, 0.29 + T / 2, 1 - T)]],
  U: [W1, [[[0, K], [T, I], [T, 1], [0, 1]], [[W1 - T, I], [W1, K], [W1, 1], [W1 - T, 1]], ...ring(W1, 0, 1, '4b3')]],
  V: [0.68, [leg((0.68 - S_) / 2, 0, 0, 1), leg((0.68 - S_) / 2, 0, 0.68 - S_, 1)]],
  W: [0.98, [leg(0.20, 0, 0, 1), leg(0.20, 0, (0.98 - S_) / 2, 1), leg(0.78 - S_, 0, (0.98 - S_) / 2, 1), leg(0.78 - S_, 0, 0.98 - S_, 1)]],
  Y: [0.68, [leg((0.68 - S_) / 2, 0.40, 0, 1), leg((0.68 - S_) / 2, 0.40, 0.68 - S_, 1), box(0.34 - T / 2, 0, 0.34 + T / 2, 0.42)]],
};
const GAP = 0.13, BLANK = 0.36; export const wide = s => [...s].reduce((a, c) => a + (c === ' ' ? BLANK : GLYPH[c][0] + GAP), -GAP); // width of a word whose letters are 1 high
// Trades of the years when these walls were blank and near the tracks and the wharves; no firm, no name.
export const PHRASES = ['FURNISHED ROOMS', 'HOTEL', 'DRY GOODS', 'LAUNDRY', 'HARDWARE', 'FURNITURE', 'CARPETS', 'STORAGE', 'STABLES', 'COAL WOOD', 'HAY GRAIN', 'PAINTS OILS', 'MACARONI', 'BATHS', 'CIGARS', 'BAKERY', 'STOVES RANGES', 'TRUNKS', 'HARNESS', 'TEAS COFFEES', 'BOOTS SHOES', 'SODA WORKS', 'IRON WORKS', 'ROOMS BATHS', 'MACHINE SHOP', 'SILKS TEAS', 'FRESH FISH', 'WINES SPIRITS', 'PLUMBING', 'PRINTING', 'WAGONS', 'TINWARE', 'STEAM LAUNDRY', 'RICE TEA', 'COFFEE SPICES', 'LODGING', 'PRODUCE'];
// How a phrase fills a rectangle: in one line or in two, every line as wide as the other or as high as may be. -> its lines with their height
function fill(phrase, w, h) { const two = phrase.split(' '), ways = [[phrase], ...(two.length > 1 ? [two] : [])]; let top = null; for (const lines of ways) { const cap = lines.map(l => min(w / wide(l), h / (lines.length * 1.32 - 0.32), 1.5)), all = cap.reduce((a, c) => a + c, 0) + 0.3 * min(...cap) * (lines.length - 1), k = min(1, h / all), area = lines.reduce((a, l, i) => a + wide(l) * (cap[i] * k) ** 2, 0); if (!top || area > top.area) top = { area, lines: lines.map((l, i) => [l, cap[i] * k]), high: all * k, gap: 0.3 * min(...cap) * k }; } return top; }

function ghost(F, w, spot, R, skin) {
  const g = F.g, W = spot.s1 - spot.s0 - 0.5, H = spot.y1 - spot.y0 - 0.24, wall = skin.col.map(lin), pale = wall[0] * 0.3 + wall[1] * 0.6 + wall[2] * 0.1 > 0.30, list = PHRASES.map(p => [p, fill(p, W, H), R()]).filter(([, f]) => f.lines.every(([, c]) => c > 0.36)).sort((a, b) => b[1].area * (0.4 + b[2]) - a[1].area * (0.4 + a[2])); if (!list.length) return false;
  const { lines, high, gap } = list[0][1], dark = !pale && R() < 0.42, mix = c => c.map((v, i) => byte(wall[i] + (lin(v) - wall[i]) * KEPT)), cream = [[222, 214, 192], [206, 204, 196], [214, 190, 128]][floor(R() * 3)], ink = pale ? [[44, 44, 52], [94, 38, 30], [36, 58, 60]][floor(R() * 3)] : cream, sd = w.seed & 255, kind = w.front ? 4 : 5;
  const piece = (q, d) => g.quad(...q.map(([s, y]) => F.p(s, y, d)), F.out, q.map(([s, y]) => [s + F.s0, y, F.over(s, y, skin.gnd), skin.hi - y])), long = max(...lines.map(([l, c]) => wide(l) * c)), mid = (spot.s0 + spot.s1) / 2, y0 = spot.y0 + 0.12 + (H - high) * 0.45, y1 = y0 + high;
  if (dark) { g.pen(MAT.BRICK, mix([[36, 40, 50], [30, 48, 42], [70, 28, 24]][floor(R() * 3)]), sd, kind); const a = max(spot.s0 + 0.04, mid - long / 2 - 0.22), b = min(spot.s1 - 0.04, mid + long / 2 + 0.22); piece(box(a, max(spot.y0 + 0.03, y0 - 0.17), b, min(spot.y1 - 0.03, y1 + 0.17)), 0.0030); }
  g.pen(MAT.BRICK, mix(ink), sd, kind); let y = y1; for (const [text, cap] of lines) { let x = mid - wide(text) * cap / 2; y -= cap; for (const c of text) { if (c === ' ') { x += BLANK * cap; continue; } const [adv, parts] = GLYPH[c]; for (const q of parts) piece(q.map(([a, b]) => [2 * mid - x - a * cap, y + b * cap]), 0.0042); /* whoever stands before a wall sees s grow to the left */ x += (adv + GAP) * cap; } y -= gap; }
  return true;
}

// A plate of cast iron or steel with the nut of its tie. form 0 square, 1 the same on its corner, 2 round.
function plate(F, s, y, form, r, col, sd, lod, bolt) {
  const g = F.g, n = form === 2 ? 10 : 4, turn = form === 0 ? PI / 4 : 0, at = (k, q, d, m = n, t = turn) => F.p(s + cos(t + k / m * 2 * PI) * q, y + sin(t + k / m * 2 * PI) * q, d), dir = (k, m, up, t = turn) => { const a = t + (k + 0.5) / m * 2 * PI, c = cos(a), l = Math.hypot(1, up); return [(F.t[0] * c + F.n[0] * up) / l, sin(a) / l, (F.t[1] * c + F.n[1] * up) / l]; }, R = form === 2 ? r : r * 1.35; g.pen(MAT.METAL, col, sd);
  if (lod) { g.quad(...[0, 1, 2, 3].map(k => at(k, R, 0.014, 4)), F.out); return; }
  if (n === 4) g.quad(at(0, R * 0.95, 0.013), at(1, R * 0.95, 0.013), at(2, R * 0.95, 0.013), at(3, R * 0.95, 0.013), F.out); else g.poly(Array.from({ length: n }, (_, k) => at(k, R * 0.92, 0.015)), F.out);
  for (let k = 0; k < n; k++) g.quad(at(k, R, 0.001), at(k + 1, R, 0.001), at(k + 1, R * (n === 4 ? 0.95 : 0.92), n === 4 ? 0.013 : 0.015), at(k, R * (n === 4 ? 0.95 : 0.92), n === 4 ? 0.013 : 0.015), dir(k, n, n === 4 ? 0.7 : 1));
  const a = s * 7; g.c = shade(col, 0.9); for (const [m, q, d0, d1] of [[6, 0.027, 0.012, 0.034], ...(bolt ? [[5, 0.0115, 0.034, 0.050]] : [])]) { for (let k = 0; k < m; k++) g.quad(at(k, q, d0, m, a), at(k + 1, q, d0, m, a), at(k + 1, q, d1, m, a), at(k, q, d1, m, a), dir(k, m, 0, a)); g.poly(Array.from({ length: m }, (_, k) => at(k, q, d1, m, a)), F.out); }
}
// Rust that has run down from it: dark at the plate, gone at its edges and at its foot.
function run(F, s, y, half, long, col, tone, skin, sd, kind) {
  const g = F.g, n = F.out; g.pen(MAT.BRICK, col, sd, kind); const at = (s, y, c) => { g.c = c; const p = F.p(s, y, 0.003); return g.v(p[0], p[1], p[2], n[0], n[1], n[2], s + F.s0, y, F.over(s, y, skin.gnd), skin.hi - y); }, a = at(s - half, y, col), b = at(s, y, tone), e = at(s + half, y, col), f = at(s + half * 0.5, y - long, col), h = at(s, y - long, col), i = at(s - half * 0.5, y - long, col); for (const t of [[a, b, h], [a, h, i], [b, e, f], [b, f, h]]) g.tri(...t); g.c = col;
}

// w: { front: it faces the street, L, lo(s): the ground or the neighbour's roof, top(s): upper edge of the wall, from: where the shop below ends, holes: every opening, floors: height of every floor, seed, year, lod, painted: one paint over all bricks, signs: which sides of the house have an old sign already, one object for all its walls }. F.skin: the pieces of wall that house.js has drawn on this side.
export function brickwork(F, w) {
  const { L, lo, top, seed, lod } = w, skins = (F.skin ?? []).filter(k => k.mat === MAT.BRICK); if (L < 2.6 || w.year > 1935 || !skins.length) return;
  const A = rng(seed * SALT + 1), tied = A() < 0.68, a = A(), form = a < 0.56 ? 0 : a < 0.80 ? 1 : 2, r = 0.078 + 0.03 * A(), tint = A(), R = rng(seed * SALT + round(L * 17) + (w.front ? 3 : 8)), sd = seed & 255, kind = w.painted ? 6 : w.front ? 2 : 3, sign = R() < (w.front ? 0.24 : 0.36) && !w.painted && !w.signs[kind]; if (!tied && !sign) return;
  const y0 = max(w.from ?? -9, min(lo(0.3), lo(L / 2), lo(L - 0.3))) + 0.1, y1 = max(top(0.3), top(L * 0.25), top(L / 2), top(L * 0.75), top(L - 0.3)), at = y => skins.find(k => y > k.y0 + 0.15 && (y < k.y1 - 0.15 || k === skins[skins.length - 1])); if (y1 - y0 < 1) return; const cells = field(F, L, y0, y1, w.holes);
  // the sign first: it needs the largest place
  if (sign) { const spot = best(cells, top), skin = spot && at((spot.y0 + spot.y1) / 2); if (skin && spot.y0 > skin.y0 && min(lo(spot.s0), lo(spot.s1)) + (w.front ? 2.2 : 0.8) < spot.y0 + 1 && ghost(F, w, spot, R, skin)) w.signs[kind] = true; } // plates may stand on it, as they do in life: the sign was there first
  if (!tied) return; const col = tint < 0.45 ? shade(skins[0].col, 0.84) : tint < 0.75 ? [62, 60, 58] : [98, 68, 52], pitch = (w.front ? 1.35 : 2.2) + 0.65 * A(), n = max(2, round((L - 0.7) / pitch)), rows = w.floors.map(f => f - 0.17).filter(y => y > y0 + 0.3 && y < y1 - 0.5).slice(0, 4); let left = w.front ? 32 : 24;
  const place = i => 0.35 + (L - 0.7) * (i + 0.5) / n, open = (s, y) => cells.free(s - r - 0.05, s + r + 0.05, y - r - 0.05, y + r + 0.05);
  for (const f of rows) { // a little lower where a ledge runs along the floor
    const y = [0, -0.20, -0.36].map(d => f + d).sort((p, q) => { let a = 0; for (let i = 0; i < n; i++) a += open(place(i), q) - open(place(i), p); return a; })[0]; for (let i = 0; i < n && left; i++) { const s = place(i), skin = at(y); if (!skin || y > top(s) - 0.4) continue; for (const o of [0, 0.14, -0.14, 0.28, -0.28, 0.42, -0.42]) { if (!open(s + o, y)) continue; plate(F, s + o, y, form, r, col, sd, lod, w.front); left--; if (!lod && R() < 0.72) { const k = 0.25 + 0.45 * R(), c = skin.col, x = s + o + (R() - 0.5) * r * 0.5, half = 0.018 + 0.05 * R(), from = y - r * 0.55, fall = w.holes.reduce((a, h) => h.s0 < x + half && h.s1 > x - half && h.y0 < from ? min(a, from - h.y1 - 0.01) : a, 9), long = min(fall, skin.y0 < from ? from - skin.y0 : 0, 0.22 + 0.75 * R() ** 2); if (long > 0.08) run(F, x, from, half, long, c, [c[0] * (1 - 0.34 * k), c[1] * (1 - 0.62 * k), c[2] * (1 - 0.80 * k)].map(round), skin, sd, kind); } break; } }
  }
}
const SALT = 893; // any number would do; with this one the house that the film passes at arm's length has a sign and square plates
