// What stands at the edges of a road that lies on the ground, told from four measured numbers of the recipe: the kind of edge, how tall the thing there is, and how high the ground lies right behind it and 2.4 m farther.
//   1 a wall holds the slope behind it back     2 a wall holds the road up     3 a sound wall     0 a barrier or nothing
// Adds to the recipe for every station and both edges: hold (these numbers) and high (the wall's top over the edge of the road).
import { EDGE, EVERY } from './recipe.js';
export const HOLD = { none: 0, slope: 1, road: 2, sound: 3 };
export function walls(F) {
  const { D } = F, hold = D.hold = new Uint8Array(F.total * 2), high = D.high = new Float32Array(F.total * 2); for (const r of F.roads) if (r) for (const f of [0, 1]) {
    const at = i => (r.first + i) * 2 + f, tall = i => D.et[at(i)] / 20, bank = i => D.bank[at(i)] / 10, lip = i => D.lip[at(i)] / 20, H = new Uint8Array(r.n), T = new Float32Array(r.n);
    for (let i = 0; i < r.n; i++) {
      const k = D.ek[at(i)], st = D.stand[r.first + i], t = tall(i), b = bank(i), c = lip(i); if (st & 6 || k === EDGE.seam || D.rim?.[at(i)]) continue; const wall = k === EDGE.wall && t > 1.6;
      if (st & 1) { if (wall && t < 6.5) { H[i] = 3; T[i] = t; } continue; }
      if (b > 1.5 || c > 1.1 && b > 0.9 || wall && b > 0.4 * t && b > 0.8) { H[i] = 1; T[i] = wall && t < b + 2.5 ? Math.max(t, b) : Math.max(b, Math.min(c, b + 0.6)) + 0.25; } else if (b < -2.2 && k !== EDGE.soil) H[i] = 2; else if (wall && t < 6.5) { H[i] = 3; T[i] = t; }
    }
    // short pieces are leaves and signs, short gaps are not gaps
    for (const [v, most] of [[1, 3], [2, 3], [3, 5]]) for (let i = 0; i < r.n;) {
      if (H[i] !== v) { i++; continue; } let j = i; while (j < r.n && H[j] === v) j++; let k = j; while (k < r.n && k - j < 4 && H[k] !== v) k++;
      if (k < r.n && k > j && k - j < 4 && H[k] === v) { let ok = true; for (let q = j; q < k; q++) if (D.ek[at(q)] === EDGE.seam || D.stand[r.first + q] & 6) ok = false; if (ok) { for (let q = j; q < k; q++) { H[q] = v; T[q] = T[j - 1] + (T[k] - T[j - 1]) * (q - j + 1) / (k - j + 1); } continue; } }
      if (j - i < most) H.fill(0, i, j); i = j;
    }
    // tops run evenly; a wall that holds a slope begins as low as the barrier in front of it, unless it comes out of a tunnel
    for (let i = 0; i < r.n;) {
      const v = H[i]; if (!v) { i++; continue; } let j = i; while (j < r.n && H[j] === v) j++; for (let q = i; q < j; q++) hold[at(q)] = v;
      if (v !== 2) {
        const m = [], free = k => k >= 0 && k < r.n && !(D.stand[r.first + k] & 2); for (let q = i; q < j; q++) { const l = []; for (let k = Math.max(i, q - 3); k <= Math.min(j - 1, q + 3); k++) l.push(T[k]); l.sort((a, b) => a - b); m.push(l[l.length >> 1]); }
        for (let q = i; q < j; q++) { let s = 0, n = 0; for (let k = Math.max(i, q - 2); k <= Math.min(j - 1, q + 2); k++) { s += m[k - i]; n++; } let t = s / n; if (v === 1) t = Math.max(Math.min(t, 0.95 + 0.5 * EVERY * Math.min(free(i - 1) ? q - i : 99, free(j) ? j - 1 - q : 99)), bank(q) - 0.7); high[at(q)] = t; }
      }
      i = j;
    }
  }
  return F;
}
