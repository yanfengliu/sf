// How the ground runs along the foot of each wall of the first area, as the fine laser scan saw it. A straight line between the two corners of a wall misses terraces, steps between two yards and stairs cut into a slope, and then a door stands in a pit or in the air.
// footLines(r, J): J = lidar('J3', 'ground.f32') -> for each wall null (the straight line between r.g of its corners is good enough, or too little was seen) or [s, h, s, h, …]: metres from the start of the wall, height above r.y. Read by `footOf` in src/world/buildings/levels.js.
import { seenShare } from '../seen.mjs';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 0.5;
// The ground before one place of a wall: the nearest strip outside of it that was seen. -> height above the sea or null
function before(J, x, z, nx, nz) {
  for (const strip of [[0.25, 0.4, 0.55, 0.7], [0.85, 1.05, 1.25], [1.5, 1.8, 2.1]]) { let a = 0, w = 0; for (const d of strip) { const px = x + nx * d, pz = z + nz * d, s = seenShare(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2); if (s < 0.08) continue; const y = J.at(px, pz); if (y === null || !(y > -20)) continue; a += y * s; w += s; } if (w > 0.12) return a / w; }
  return null;
}
// Without what is narrow and stands out by more than 0.25 m: a parked car or a bush up to two metres wide, a hole of a metre.
function level(v) { const w = v.slice(), n = v.length; for (const [most, k] of [[4, 1], [2, -1]]) for (let l = 1; l <= most; l++) for (let q = 1; q + l < n; q++) { const a = w[q - 1], b = w[q + l], edge = Math.max(a * k, b * k) + 0.25; let out = true; for (let i = q; i < q + l; i++) if (w[i] * k < edge) out = false; if (out) for (let i = q; i < q + l; i++) w[i] = a + (b - a) * (i - q + 1) / (l + 1); } return w; }
// The fewest points of a line that tell it to `off` metres.
function thin(P, off) { const keep = new Set([0, P.length - 1]), cut = (a, b) => { let far = off, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.abs(P[i][1] - (P[a][1] + (P[b][1] - P[a][1]) * (P[i][0] - P[a][0]) / (P[b][0] - P[a][0]))); if (d > far) { far = d; k = i; } } if (k > 0) { keep.add(k); cut(a, k); cut(k, b); } }; cut(0, P.length - 1); return [...keep].sort((a, b) => a - b).map(i => P[i]); }
export function footLines(r, J) {
  const c = Math.cos(r.a), s = Math.sin(r.a), n = r.ring.length, W = r.ring.map(([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]);
  return r.e.map((e, i) => {
    if (e.k === 'p') return null; const a = W[i], b = W[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), front = e.k === 'f'; if (L < 0.35) return null;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = [t[1], -t[0]], m = clamp(Math.round(L / STEP), 1, 90), y = []; let seen = 0;
    for (let q = 0; q <= m; q++) { const d = clamp(L * q / m, Math.min(0.25, L / 2), Math.max(L - 0.25, L / 2)), h = before(J, a[0] + t[0] * d, a[1] + t[1] * d, N[0], N[1]); y.push(h === null ? null : h - r.y); if (h !== null) seen++; }
    if (seen < 2 || seen < (m + 1) * 0.3) return null; // too little to say anything
    const v = y.map((h, q) => { if (h !== null) return h; let p = q, k = q; while (p >= 0 && y[p] === null) p--; while (k <= m && y[k] === null) k++; return p < 0 ? y[k] : k > m ? y[p] : y[p] + (y[k] - y[p]) * (q - p) / (k - p); });
    const w = level(v), g0 = r.g[i], g1 = r.g[(i + 1) % n];
    if (!w.some((h, q) => Math.abs(h - (g0 + (g1 - g0) * q / m)) > (front ? 0.12 : 0.5))) return null;
    return thin(w.map((h, q) => [L * q / m, h]), front ? 0.08 : 0.3).flatMap(([d, h]) => [Math.round(d * 10) / 10, front ? Math.round(h * 50) / 50 : Math.round(h * 10) / 10]);
  });
}
