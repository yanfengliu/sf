// The extension of 2016: ten floors in a skin of white panels that ripples like the bay. Its long north-east front bulges and steps back twice, the side above the brick building is pressed in, the north end leans.
import { face } from '../transit/skin.js';
import { BACK, EAST, PALE, line } from './plan.js';

// how far the north-east front stands out, by height and place, read out of the laser points: up to the first ledge, up to the second, up to the roof
const XS = [-31, -24, -18, -12, -6, 0, 6, 12, 18, 24, 30, 36, 44, 52, 60, 68, 77.3];
const NE = [
  [[8, [-75, -75.5, -76, -76.5, -76.8, -77.2, -77.7, -77.9, -78, -77.9, -77.5, -76.9, -76.1, -75.5, -74.8, -74.1, -73.5]], [23, [-76.4, -76.9, -77.4, -77.9, -78.1, -78.5, -79, -79.2, -79.3, -79.2, -78.8, -78.2, -77.4, -76.7, -75.9, -75.1, -74.2]], [32, [-77.3, -77.9, -78.2, -78.5, -79, -79.4, -79.9, -80.1, -80.1, -80, -79.8, -79.4, -78.4, -77.4, -76.5, -75.6, -74.4]],
    [39, [-76.7, -77.2, -77.7, -78.1, -78.5, -78.9, -79.2, -79.3, -79.4, -79.3, -79.1, -78.6, -77.7, -76.8, -75.8, -74.9, -73.7]], [40, [-74.9, -75.9, -76.8, -77.6, -78.2, -78.8, -79, -79.2, -79.2, -79.1, -78.9, -78.4, -77.5, -76.8, -75.8, -75, -73.9]], [46.4, [-73, -74.6, -75.6, -76.5, -77.4, -77.8, -78.3, -78.5, -78.4, -78.2, -78.1, -77.6, -77, -76.3, -75.6, -75, -74.2]]],
  [[46.4, [-72.9, -74.5, -75.5, -76.4, -77.3, -77.5, -77, -76, -75, -74, -73.2, -72.9, -72.8, -72.8, -72.8, -72.8, -72.7]], [50, [-72.4, -73.8, -74.6, -75.4, -76.3, -76.8, -76.2, -75.2, -74.2, -73.3, -72.7, -72.6, -72.5, -72.6, -72.7, -72.7, -72.5]], [54.6, [-71.9, -72.7, -73.3, -73.8, -74.3, -74.8, -74.5, -74, -73.5, -73, -72.6, -72.5, -72.5, -72.5, -72.5, -72.5, -72.4]]],
  [[54.6, [-67.9, -68.5, -69.1, -69.5, -69.9, -70.4, -70.9, -71.4, -71.9, -72.15, -72.2, -72.2, -72.2, -72.2, -72.2, -72.2, -72.1]], [62, [-66.7, -67.3, -67.8, -68.3, -68.8, -69.3, -69.8, -70.3, -70.8, -71, -71, -71, -71, -71, -71, -71, -70.9]], [70.7, [-65, -65.2, -65.5, -65.8, -66.1, -66.4, -67, -67.7, -68.3, -68.8, -69.1, -69.2, -69.2, -69.2, -69.2, -69.2, -69.1]]],
].map(T => (x, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), f = r => line(XS.map((v, j) => [v, r[j]]), x); return f(a[1]) * (1 - k) + f(b[1]) * k; });
const FLOOR = [46.4, 54.6], DECK = 53.5, TOP = 70.7; // the two ledges, the terrace above the brick building, the flat roof
const west = y => line([[8, -31], [38, -30.9], [43, -29.6], [48, -28.5], [53, -27.5], [58, -26.5], [63, -25.6]], y), east = () => EAST, seam = y => 23 + 0.41 * (y - DECK); // both ends; on the south-west side the ripples end at a slanting line
const south = x => line([[-27.5, BACK], [-26, BACK], [-12, -52.9], [-8, -53.8], [-5, -54], [-2, -53.7], [4, -52.7], [22.9, BACK], [24, BACK]], x), rise = x => Math.min(TOP, 63 + (x + 25.6) * 0.1436), brow = x => x < -4 ? 63 : rise(x);
const BENDS = [-40, -19, -12, -8, -5, -2, 4, 13, 22.9, 40]; // places of the bends in that side, open at both ends
const hump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), steps = (a, b, m) => Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m);

const WAVE = [[0, 0, 0], [0.22, 0.5, 3.7], [0.42, 1, 0], [0.71, 0.5, -2.7]]; // a ripple in four cuts: place, how far out, how steep

export function wing(G, near, use) {
  // ---- the skin, one softly shaded surface. A ripple swells out quickly from below and sinks back slowly; the lines wander, close up and part again, and every crest rises and dies away in its own place. From afar they are lines on a smooth wall
  const sway = (q, i) => 0.3 * Math.sin(13.2 * q + 0.9 * i) + 0.2 * Math.sin(5 * q - 0.5 * i);
  const skin = (S, out, xa, xb, y0, top, m, rows, crest, cuts = near ? WAVE : [[0, 0, 0]], at = null) => { // at: columns at fixed places, so that a coarse wall keeps its bends
    const wavy = cuts.length > 1; use(PALE, wavy ? 'moFrp' : 'moFar'); const X = (j, y) => at ? Math.min(xb(y), Math.max(xa(y), at[j])) : xa(y) + (xb(y) - xa(y)) * j / m, Q = steps(0, 1, m).map((q, j) => at ? (X(j, y0) - xa(y0)) / (xb(y0) - xa(y0)) : q), heads = Q.map((q, j) => { let y = top(X(j, y0)); for (let k = 0; k < 3; k++) y = top(X(j, y)); return y; });
    const Y = (j, i) => y0 + (heads[j] - y0) * (i + (wavy && i && i < rows ? sway(Q[j], i) : 0)) / rows, n = rows * cuts.length, base = G.n;
    for (let r = 0; r <= n; r++) for (let j = 0; j <= m; j++) {
      const i = Math.min(rows - 1, Math.floor(r / cuts.length)), [f, d, t] = r === n ? [1, 0, 0] : r ? cuts[r % cuts.length] : [0, 0, 0], a = Y(j, i), h = Y(j, i + 1) - a, y = a + h * f, x = X(j, y), c = wavy ? crest(x, i) : 0;
      const gx = S(x + 0.5, y) - S(x - 0.5, y), gy = (S(x, y + 0.3) - S(x, y - 0.3)) / 0.6 + out * c * t / h, l = Math.hypot(gx, gy, 1); G.v(x, y, S(x, y) + out * c * d, -out * gx / l, -out * gy / l, out / l, x, y);
    }
    for (let r = 0; r < n; r++) for (let j = 0; j < m; j++) { const a = base + r * (m + 1) + j, b = a + 1, c = b + m + 1, d = c - 1; if (out > 0) { G.t(a, b, c); G.t(a, c, d); } else { G.t(a, c, b); G.t(a, d, c); } }
  };
  const m = near ? 54 : 18, rough = (x, i) => 0.04 + 0.12 * (0.5 + 0.5 * Math.sin(0.085 * x + 0.7 * i)) * (0.6 + 0.4 * Math.sin(0.21 * x - 1.9 * i));
  skin(NE[0], -1, west, east, 8, () => FLOOR[0], m, near ? 37 : 5, rough); skin(NE[1], -1, west, east, FLOOR[0], () => FLOOR[1], m, near ? 8 : 2, rough); skin(NE[2], -1, west, east, FLOOR[1], brow, m, near ? 15 : 3, rough);
  skin(south, 1, west, seam, DECK, rise, near ? 40 : BENDS.length - 1, 16, (x, i) => 0.012 + 0.125 * Math.max(hump(x, -17 + 9 * Math.sin(2.4 * i), 7 + 3 * Math.sin(1.7 * i)), i > 11 ? 0.8 * hump(x, 15 + 5 * Math.sin(2 * i), 8) : 0.3 * hump(x, 12 + 6 * Math.sin(i), 6)), near ? WAVE : [WAVE[1], WAVE[3]], near ? null : BENDS);
  // ---- smooth walls: the lower south-west side with all of its east half, the two ends
  use(PALE, 'moPanel'); const quad = (a, b, c, d, w, k) => face(G, a, b, c, d, w, [a, b, c, d].flatMap(p => [p[k], p[1]])), runs = (Y, f) => { for (let i = 0; i + 1 < Y.length; i++) f(Y[i], Y[i + 1]); };
  runs([8, 23, 38, 43, 48, DECK], (a, b) => quad([west(a), a, BACK], [EAST, a, BACK], [EAST, b, BACK], [west(b), b, BACK], [0, 0, 1], 0)); quad([seam(DECK), DECK, BACK], [EAST, DECK, BACK], [EAST, TOP, BACK], [seam(TOP), TOP, BACK], [0, 0, 1], 0);
  [[8, 23, 32, 39, 40, 46.4], [46.4, 50, 54.6], [54.6, 62, 63]].forEach((Y, p) => runs(Y, (a, b) => quad([west(a), a, NE[p](west(a), a)], [west(a), a, BACK], [west(b), b, BACK], [west(b), b, NE[p](west(b), b)], [-1, 0, 0], 2)));
  [[16.8, 23, 32, 39, 40, 46.4], [46.4, 50, 54.6], [54.6, 62, TOP]].forEach((Y, p) => runs(Y, (a, b) => quad([EAST, a, BACK], [EAST, a, NE[p](EAST, a)], [EAST, b, NE[p](EAST, b)], [EAST, b, BACK], [1, 0, 0], 2)));

  // ---- ledges, terrace, roof and what stands on it
  const strip = (X, y, za, zb, w = [0, 1, 0]) => runs(X, (a, b) => face(G, [a, y(a), za(a)], [b, y(b), za(b)], [b, y(b), zb(b)], [a, y(a), zb(a)], w)), k = near ? 30 : 14;
  use(0x9d9a93, 'concrete'); FLOOR.forEach((y, p) => strip(steps(west(y), EAST, k), () => y, x => NE[p](x, y), x => NE[p + 1](x, y))); strip(steps(west(DECK), seam(DECK), k), () => DECK, () => BACK, south);
  use(0xa9a69f, 'roof'); strip(steps(west(63), -4, 6), () => 63, south, x => NE[2](x, 63)); strip(steps(-4, 28, 8), rise, south, x => NE[2](x, brow(x))); strip(steps(28, EAST, 6), () => TOP, () => BACK, x => NE[2](x, TOP));
  use(PALE, 'moPanel'); runs(steps(west(63), -4, 6), (a, b) => { const q = (x, y, d) => [x, y, south(x) - d]; face(G, q(a, 63, 0.35), q(b, 63, 0.35), q(b, rise(b), 0.35), q(a, rise(a), 0.35), [0, 0, -1]); face(G, q(a, rise(a), 0), q(b, rise(b), 0), q(b, rise(b), 0.35), q(a, rise(a), 0.35), [0, 1, 0]); }); quad([-4, 63, south(-4)], [-4, 63, NE[2](-4, 63)], [-4, rise(-4), NE[2](-4, 66)], [-4, rise(-4), south(-4)], [-1, 0, 0], 2);
  use(0x55585a, 'roof'); G.cap2([[43.4, -52], [76.4, -52], [76.4, -66.6], [43.4, -66.6]], TOP + 0.04); use(0x8f9696, 'metal'); for (const [a, b, c, d, y] of [[58, -66, 66.4, -60.6, 72.6], [46, -64, 56.5, -57.5, 72], [30, -57.5, 42, -55, 72.4], [68, -62, 75, -56, 71.9]]) G.box(a, TOP, b, c, y, d);

  // ---- glass: long bands on both sides and round the north end, single windows, the long window and the hall at Howard Street
  const pane = () => use(0x9db4ae, 'moGlass', { rough: 0.2 });
  const band = (S, out, x0, x1, ...Y) => {
    const y0 = Y[0], y1 = Y.at(-1), rows = Math.max(1, Math.round((y1 - y0) / 2.3)), v = y => (y - y0) / (y1 - y0) * rows, e = 0.18, p = (x, y, d) => [x, y, S(x, y) + out * d];
    runs(steps(x0, x1, Math.max(1, Math.round((x1 - x0) / (near || S === south ? 4 : 8)))), (a, b) => { pane(); runs(Y, (c, d) => face(G, p(a, c, e), p(b, c, e), p(b, d, e), p(a, d, e), [0, 0, out], [a / 1.65, v(c), b / 1.65, v(c), b / 1.65, v(d), a / 1.65, v(d)])); use(PALE, 'smooth'); for (const [y, w] of [[y1, 1], [y0, -1]]) face(G, p(a, y, -0.2), p(b, y, -0.2), p(b, y, e + 0.04), p(a, y, e + 0.04), [0, w, 0]); });
    runs(Y, (c, d) => { for (const [x, s] of [[x0, -1], [x1, 1]]) face(G, p(x, c, -0.2), p(x, c, e), p(x, d, e), p(x, d, -0.2), [s, 0, 0]); });
  };
  band(south, 1, -15, 22, 58.4, 60.7); band(south, 1, 2.7, 26.8, 62.5, 64.8);
  for (const [p, ...w] of [[1, 2, 74, 47.5, 50.2], [2, 29, 72, 54.95, 56.9], [2, -25, 18, 55.1, 56.7], [2, -18, 67, 58.7, 60.5], [2, 45, 77, 63, 65.2], [0, 40, 48, 40.2, 43.5], [0, 45, 51, 33, 36], [0, 30, 35, 25, 29], [0, 19, 23, 25, 28.5, 32, 35.5, 39, 40, 44], [0, -7, -2.5, 40.5, 44], [0, -7, -2.5, 33, 36], [0, -7, -2.5, 25.4, 27.6]]) band(NE[p], -1, ...w);
  // the windows of the terrace under a lip that rises to the right
  { const h = x => 54.7 + (x + 5.1) * 0.02, p = (x, y, d) => [x, y, south(x) + d]; runs(steps(-5.1, 22.9, near ? 10 : 5), (a, b) => { use(0x23282a, 'moSlit', { rough: 0.3 }); face(G, p(a, DECK + 0.02, 0.18), p(b, DECK + 0.02, 0.18), p(b, h(b), 0.18), p(a, h(a), 0.18), [0, 0, 1], [a / 1.4, 0, b / 1.4, 0, b / 1.4, 1, a / 1.4, 1]); use(PALE, 'smooth'); const e = x => Math.min(0.8, BACK + 0.35 - south(x)); face(G, p(a, h(a), 0), p(b, h(b), 0), p(b, h(b), e(b)), p(a, h(a), e(a)), [0, -1, 0]); face(G, p(a, h(a), e(a)), p(b, h(b), e(b)), p(b, h(b) + 0.35, 0), p(a, h(a) + 0.35, 0), [0, 1, 0.3]); }); const x = 22.9, e = BACK + 0.35 - south(x); face(G, p(x, h(x), 0), p(x, h(x), e), p(x, h(x) + 0.35, 0), p(x, h(x) + 0.35, 0), [1, 0, 0]); }
  pane(); for (const [a, b] of [[54.9, 56.9], [58.7, 60.9]]) face(G, [west(a) - 0.05, a, -67], [west(a) - 0.05, a, -56], [west(b) - 0.05, b, -56], [west(b) - 0.05, b, -67], [-1, 0, 0], [0, 0, 7, 0, 7, 1, 0, 1]); face(G, [EAST + 0.06, 20.3, -53.4], [EAST + 0.06, 20.3, -69], [EAST + 0.06, 23, -69], [EAST + 0.06, 23, -53.4], [1, 0, 0], [0, 0, 9, 0, 9, 1, 0, 1]);
  use(0x7c8b86, 'moBase', { rough: 0.25 }); G.wall(EAST - 0.8, -50.4, EAST - 0.8, -73.4, 9.2, 16.8, 0, 0, 10, 1); use(PALE, 'moPanel'); G.box(EAST - 0.8, 7.8, -50.4, EAST, 16.8, BACK, 'b'); G.box(EAST - 1, 7.8, -73.4, EAST, 9.22, -50.4, 'b'); face(G, [EAST - 0.8, 16.8, -73.5], [EAST, 16.8, -73.5], [EAST, 16.8, BACK], [EAST - 0.8, 16.8, BACK], [0, -1, 0]);
  // the bridge to the neighbour at the back, the green wall above the terrace of the third floor
  use(PALE, 'moPanel'); G.box(-16.6, 30.4, -84, -12.4, 37, -77.5, ''); use(0x34452a, 'concrete', { rough: 0.95 }); G.box(36, 23.6, BACK, 76.6, 32.6, BACK + 0.25, 'k');
}
