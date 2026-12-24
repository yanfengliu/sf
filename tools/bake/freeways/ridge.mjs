// Every painted line on a rolled-out road, wherever it runs: bright ridges in the ink, followed from place to place. Lanes come out of it later; nothing here knows how many there are.
import { FINE, FL, FS, REACH } from './strip.mjs';
export const NODE = 2; const RN = NODE / FS, H = 15, SL = 8, SD = 0.02; // a node every 2 m; windows of 7.5 m both ways hold one whole dash; slopes from -16 to 16 cm a metre
const lOf = j => -REACH + (j + 0.5) * FL;
// Ridge points of all nodes: [column, slope, strength].
export function ridges(ink, rows, least = 0.5) {
  const nb = Math.floor(rows / RN), soft = new Float32Array(ink.length), out = new Array(nb); for (let r = 0; r < rows; r++) { const o = r * FINE; for (let j = 1; j < FINE - 1; j++) { const a = ink[o + j], b = 0.7 * Math.max(ink[o + j - 1], ink[o + j + 1]), v = a > b ? a : b; soft[o + j] = v >= 5 ? 1 : v / 5; } }
  const shift = []; for (let k = -SL; k <= SL; k++) { const s = new Int32Array(2 * H + 1); for (let r = -H; r <= H; r++) s[r + H] = Math.round(k * SD * r * FS / FL); shift.push(s); }
  const R = new Float32Array(FINE), S = new Int8Array(FINE), col = new Float32Array(FINE);
  for (let b = 0; b < nb; b++) { const c = b * RN + (RN >> 1), r0 = Math.max(0, c - H), r1 = Math.min(rows - 1, c + H), m = r1 - r0 + 1; col.fill(0); for (let r = r0; r <= r1; r++) { const o = r * FINE; for (let j = 0; j < FINE; j++) col[j] += soft[o + j]; } let near = 0; const W = 25; for (let j = 0; j < W; j++) near += col[j]; R.fill(0);
    for (let j = 1; j < FINE - 1; j++) { if (j + W < FINE) near += col[j + W]; if (j - W - 1 >= 0) near -= col[j - W - 1]; if (near < 0.8 * least * m) continue; let best = 0, bk = 0; for (let k = 0; k <= 2 * SL; k++) { const s = shift[k]; let v = 0; for (let r = r0; r <= r1; r++) { const q = j + s[r - c + H]; if (q > 0 && q < FINE) v += soft[r * FINE + q]; } v -= Math.abs(k - SL) * 0.02; if (v > best) { best = v; bk = k; } } R[j] = best / m; S[j] = bk - SL; }
    const p = []; for (let j = 3; j < FINE - 3; j++) { const v = R[j]; if (v < least || v < R[j - 1] || v <= R[j + 1] || v < R[j - 2] || v < R[j + 2] || v < R[j - 3] || v < R[j + 3]) continue; const a = R[j - 1], e = R[j + 1], d = a - 2 * v + e; p.push([j + (d ? 0.5 * (a - e) / d : 0), S[j] * SD, v]); } out[b] = p; }
  return out;
}
// Points joined to tracks. A track may skip a few nodes; it ends where nothing goes on in its direction.
export function tracks(pts, { skip = 4, least = 7 } = {}) {
  const nb = pts.length, done = []; let open = []; for (let b = 0; b < nb; b++) { const P = pts[b], pair = []; open.forEach((t, i) => { const g = b - t.b, want = t.l + t.v * g * NODE / FL; P.forEach((p, k) => { const d = Math.abs(p[0] - want), lim = 2.2 + 0.8 * g; if (d < lim && Math.abs(p[1] - t.v) < 0.09) pair.push([d + 10 * Math.abs(p[1] - t.v) + (g - 1), i, k]); }); }); pair.sort((a, c) => a[0] - c[0]); const ui = new Set(), uk = new Set();
    for (const [, i, k] of pair) { if (ui.has(i) || uk.has(k)) continue; ui.add(i); uk.add(k); const t = open[i], p = P[k], g = b - t.b; for (let q = 1; q < g; q++) t.at.push(t.l + (p[0] - t.l) * q / g); t.at.push(p[0]); t.sum += p[2]; t.hits++; const v = (p[0] - t.l) * FL / (g * NODE); t.v += (0.5 * v + 0.5 * p[1] - t.v) * 0.35; t.l = p[0]; t.b = b; }
    open = open.filter(t => { if (b - t.b < skip) return true; done.push(t); return false; }); P.forEach((p, k) => { if (!uk.has(k)) open.push({ b0: b, b, l: p[0], v: p[1], at: [p[0]], sum: p[2], hits: 1 }); }); }
  return [...done, ...open].filter(t => t.at.length >= least && t.hits >= 0.6 * t.at.length).map(t => ({ b0: t.b0, b1: t.b0 + t.at.length, at: Float32Array.from(t.at, j => lOf(j)), power: t.sum / t.hits }));
}
// Two tracks that are one line, hidden for a while under a bridge or behind a truck.
export function mend(list, seen, { far = 45 } = {}) {
  const dir = (t, end) => { const n = t.at.length, k = Math.min(8, n - 1); return end ? (t.at[n - 1] - t.at[n - 1 - k]) / (k * NODE) : (t.at[k] - t.at[0]) / (k * NODE); }; let L = [...list], again = true; while (again) { again = false; const pair = []; for (const a of L) for (const b of L) { if (a === b) continue; const g = b.b0 - a.b1 + 1; if (g < 0 || g > far) continue; const u = dir(a, 1), v = dir(b, 0), x = a.at.at(-1), y = b.at[0], m = (u + v) / 2 * g * NODE, off = Math.abs(y - x - m); if (off > 0.35 + g * 0.018 || Math.abs(u - v) > 0.07) continue; let dark = 0; for (let k = 1; k < g; k++) dark += seen(a.b1 - 1 + k, x + (y - x) * k / g) ? 0 : 1; if (g > 6 && dark < 0.6 * (g - 1)) continue; pair.push([off + g * 0.02, a, b, g]); }
    pair.sort((p, q) => p[0] - q[0]); const used = new Set(); for (const [, a, b, g] of pair) { if (used.has(a) || used.has(b)) continue; used.add(a); used.add(b); const at = [...a.at]; const x = a.at.at(-1), y = b.at[0]; for (let k = 1; k < g; k++) at.push(x + (y - x) * k / g); if (g === 0) at.pop(); at.push(...b.at); L = L.filter(t => t !== a && t !== b); L.push({ b0: a.b0, b1: a.b0 + at.length, at: Float32Array.from(at), power: Math.max(a.power, b.power) }); again = true; } } return L;
}
