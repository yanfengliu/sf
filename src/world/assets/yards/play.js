// What the page and the bake agree on: the version of public/world/yards.bin (a page that finds another one there hangs no washing) and how many pictures of the cloth there are in a second.
export const VERSION = 1, RATE = 24;
// The wind of the hour makes the movement smaller or larger than it was worked out. Not while a piece lies on itself: its layers would come through each other. folds: [[from, to], …], such moments in pictures of a loop of T. -> 0 far from them, 1 within
export function foldedAt(folds, T, t) { let m = 0; if (folds) for (const [a, b] of folds) { let d = ((t - a) % T + T) % T; d = d <= b - a ? 0 : Math.min(d - (b - a), T - d); m = Math.max(m, 1 - d / RATE); } return m * m * (3 - 2 * m); }
// How far off a spot is, at worst, without shape k and all that come after it, in metres: tails()[k]. it: { n spots, shapes, step, top, much: how much of each shape, picture by picture }; all: the shapes from spot `at` on, the mean first, four whole numbers to a spot (the fourth is nothing).
// A whole number of a shape is `step` metres, one of `much` is top[k] / 2047. The spot that moves most is asked, and three times what it is off on the average
export function tails(it, all, at) {
  const K = it.shapes, n = it.n, T = it.much.length / K, t = new Float32Array(K + 1), off = new Float32Array(n);
  for (let k = K; k > 0; k--) { let w = 0, most = 0; for (let j = k - 1; j < T * K; j += K) w += it.much[j] ** 2; w *= (it.top[k - 1] / 2047 * it.step) ** 2 / T; for (let i = 0, q = (at + k * n) * 4; i < n; i++, q += 4) { const e = off[i] += (all[q] ** 2 + all[q + 1] ** 2 + all[q + 2] ** 2) * w; if (e > most) most = e; } t[k - 1] = 3 * Math.sqrt(most); } return t;
}
// How much of each shape there is at a second of the loop: a smooth curve through the pictures before and after. a: Int16Array of T pictures with K numbers each
export function mixAt(a, K, T, top, t, out, o = 0) {
  const u = ((t % T) + T) % T, i = Math.floor(u), f = u - i, p = (i + T - 1) % T * K, q = i % T * K, r = (i + 1) % T * K, s = (i + 2) % T * K, f2 = f * f, f3 = f2 * f, A = -0.5 * f3 + f2 - 0.5 * f, B = 1.5 * f3 - 2.5 * f2 + 1, C = -1.5 * f3 + 2 * f2 + 0.5 * f, D = 0.5 * f3 - 0.5 * f2;
  for (let k = 0; k < K; k++) out[o + k] = (A * a[p + k] + B * a[q + k] + C * a[r + k] + D * a[s + k]) * top[k] / 2047; return out;
}
