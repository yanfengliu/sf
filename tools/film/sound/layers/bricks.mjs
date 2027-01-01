// A tower of toy bricks that a child knocks over on a floor of oak boards, where the city keeps its own time. What one hears is the fall one sees: src/world/interiors/close/topple.js works out where each brick is at any moment, and wherever one of them suddenly changes its way it has hit something, the floor or another brick, as hard as its speed has changed.
// A brick of beech has no note of its own that would last: it clicks, above four thousand hertz, for two hundredths of a second. What makes it wood on a floor is the floor, whose boards answer deep and short, each at its own place a little differently. Two bricks that meet in the air only clack.
import { TAU, clamp, dice, white, band, high, span, add, secs, curveOf, times, ring, pluck, product } from '../dsp.mjs'; import { place, stereo, Hall } from '../space.mjs'; import { fall, BRICKS, RATE as KEPT } from '../../../../src/world/interiors/close/topple.js';
const { abs, hypot, min, sin } = Math;

export const STRUCK = 0.31; // so many seconds of the city before the second `bricks` of the film the tower is touched (FALL in src/app/film/cast.js)
// Every knock of the fall: { t: seconds after the touch, i: which brick, v: by how many metres a second its way changes, floor: whether it hits the floor, p: where, in metres from the foot of the tower }
export function knocks() {
  const D = fall(), n = BRICKS.length, m = D.length / n / 7, at = (f, i) => [0, 1, 2].map(k => D[(f * n + i) * 7 + k]), low = (f, i) => { const o = (f * n + i) * 7, [x, y, z, w] = [3, 4, 5, 6].map(k => D[o + k]), [a, b, c] = BRICKS[i]; return D[o + 1] - abs(a * 2 * (x * y + z * w)) - abs(b * (1 - 2 * (x * x + z * z))) - abs(c * 2 * (y * z - x * w)); }, L = []; // low: how high its lowest corner is above the floor
  for (let i = 0; i < n; i++) { let last = null; for (let f = 2; f < m - 1; f++) { const a = at(f - 1, i), b = at(f, i), c = at(f + 1, i), v = hypot(...b.map((q, k) => (a[k] + c[k] - 2 * q) * KEPT + (k === 1 ? 9.81 / KEPT : 0))); if (v < 0.18) continue; const floor = min(low(f - 1, i), low(f, i), low(f + 1, i)) < 0.004; if (last && f / KEPT - last.end < 0.013) { last.v += 0.7 * v; last.end = f / KEPT; last.floor ||= floor; } else L.push(last = { t: f / KEPT, end: f / KEPT, i, v, floor, p: b }); } }
  return L.sort((a, b) => a.t - b.t || a.i - b.i);
}

export function bricks(S) {
  const { N, M, cast } = S, out = stereo(N), child = cast.flat?.homes?.flatMap(h => h.people ?? []).find(p => p.clip === 'bricks'); if (!M.plain || M.bricks === null || !child?.faces) return out; const d = dice('bricks'), room = new Hall(N, { size: 5.2, time: 0.55, high: 0.5, bright: 3800, low: 0.9, seed: 55 }), foot = child.faces, t0 = S.back(S.city(M.bricks) - STRUCK), o = { near: 0.5, fall: 0.85, veil: false, bend: 0, hall: [room, 0.34, 0.45] };
  // it falls to the left of whoever kneels behind it
  const l = hypot(foot[0] - child.at[0], foot[2] - child.at[2]), ahead = [(foot[0] - child.at[0]) / l, (foot[2] - child.at[2]) / l], X = [ahead[1], -ahead[0]], where = p => [foot[0] + X[0] * p[0] + ahead[0] * p[2], foot[1] + p[1], foot[2] + X[1] * p[0] + ahead[1] * p[2]];
  const boards = [[96, 0.20, 0.09], [148, 0.36, 0.085], [214, 0.5, 0.075], [306, 0.6, 0.062], [428, 0.62, 0.050], [610, 0.60, 0.040], [870, 0.56, 0.031], [1240, 0.5, 0.024], [1790, 0.44, 0.018], [2600, 0.36, 0.013]], wood = ([a, b, c]) => { const s = [a, b, c].sort((p, q) => p - q); return s[0] < 0.02 ? [[4650, 1, 0.026], [7700, 0.55, 0.018]] : s[2] > 0.04 ? [[6600, 0.8, 0.018], [9300, 0.5, 0.013]] : [[8300, 0.6, 0.014], [11200, 0.35, 0.010]]; }; // a plank bends and rings deepest, a cube hardly at all
  for (const k of knocks()) {
    const B = BRICKS[k.i], mass = clamp(B[0] * B[1] * B[2] / 9e-5 /* 1: a long brick */, 0.4, 1.2), hard = (k.v / 2) ** 0.9 * mass ** 0.6, L = 0.2, n = secs(0.012), y = ring([...k.floor ? boards.map(([f, g, s]) => [d.near(f, 0.07), g * d.between(0.35, 1), s * d.between(0.8, 1.2), d() * TAU]) : [[d.near(1380, 0.1), 0.35, 0.022], [d.near(2150, 0.1), 0.55, 0.018], [d.near(3250, 0.08), 0.5, 0.013]], ...wood(B).map(([f, g, s]) => [d.near(f, 0.05), g * (k.floor ? 0.42 : 0.5) * clamp(k.v / 2, 0.4, 1.3), s, d() * TAU])], L, 0.0005);
    add(y, product(band(white(n, d), k.floor ? 2500 : 3100, 0.55), pluck(n, 0.0003, k.floor ? 0.0014 : 0.0011)), 0, k.floor ? 1.15 : 0.95); place(S, out, y, t0 + k.t + d.between(-0.0015, 0.0015), where(k.p), { ...o, gain: 0.17 * hard * (k.floor ? 1 : 0.7) }); }
  // while we are still outside it puts one brick onto another: a small dry knock from within, twice
  for (const [dt, g] of [[-1.78, 1], [-1.70, 0.35], [-1.16, 0.8]]) { const y = ring([[1420, 0.6, 0.026], [2230, 0.8, 0.020], [3350, 0.5, 0.014], [6600, 0.3, 0.010], [520, 0.35, 0.03]].map(([f, a, s]) => [d.near(f, 0.03), a, s, d() * TAU]), 0.08, 0.0006); place(S, out, y, t0 + dt, where([0.02, 0.44, 0]), { ...o, gain: 0.040 * g }); }
  // before the first of them lands the upper ones slide off those below
  { const n = secs(0.34), x = white(n, d), y = add(band(x, 1250, 1.1), band(x, 2900, 1.2), 0, 0.5); times(y, curveOf(n, (t, i) => span(t, 0.10, 0.25, 0.09, 0.05) * (0.6 + 0.4 * sin(i * 2.1) * sin(i * 0.77)))); place(S, out, high(y, 500, 0.6), t0, where([0.05, 0.3, 0]), { ...o, gain: 0.010 }); }
  room.run(out, 0.75); return out;
}
