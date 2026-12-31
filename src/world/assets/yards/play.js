// What the page and the bake agree on: the version of public/world/yards.bin (a page that finds another one there hangs no washing) and how many pictures of the cloth there are in a second.
export const VERSION = 1, RATE = 24;
// How much of each shape there is at a second of the loop: a smooth curve through the pictures before and after. a: Int16Array of T pictures with K numbers each
export function mixAt(a, K, T, top, t, out, o = 0) {
  const u = ((t % T) + T) % T, i = Math.floor(u), f = u - i, p = (i + T - 1) % T * K, q = i % T * K, r = (i + 1) % T * K, s = (i + 2) % T * K, f2 = f * f, f3 = f2 * f, A = -0.5 * f3 + f2 - 0.5 * f, B = 1.5 * f3 - 2.5 * f2 + 1, C = -1.5 * f3 + 2 * f2 + 0.5 * f, D = 0.5 * f3 - 0.5 * f2;
  for (let k = 0; k < K; k++) out[o + k] = (A * a[p + k] + B * a[q + k] + C * a[r + k] + D * a[s + k]) * top[k] / 2047; return out;
}
