// The waterline of the cliffs, for the surf (surf.js). Only numbers, no three.js.
import { BOX, SEA } from './place.js';

export const WIDE = 30, GO = [0.965, -0.262]; // metres of water the band of surf covers; where the swell runs to
const { x0: X0, z0: Z0, w: W, h: H } = BOX, STEP = 2, { min, max, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Where the water is, out of the surveyed heights (a number every metre). -> places (x, z), and for each: metres from the waterline, how much of the swell it gets, the way out to sea.
export function shore(h) {
  const n = W * H, d = new Float32Array(n).fill(1e9), of = new Int32Array(n).fill(-1), dry = i => h[i] > SEA + 0.05; for (let i = 0; i < n; i++) if (dry(i)) { d[i] = 0; of[i] = i; }
  // the nearest dry metre, in two sweeps, each place asking its neighbours for theirs
  const ask = (i, k, p, q) => { if (p < 0 || q < 0 || p >= W || q >= H) return; const t = of[q * W + p]; if (t < 0) return; const o = k * W + i, e = hypot(i - t % W, k - (t / W | 0)); if (e < d[o]) { d[o] = e; of[o] = t; } };
  for (let k = 0; k < H; k++) { for (let i = 0; i < W; i++) { ask(i, k, i - 1, k); ask(i, k, i, k - 1); ask(i, k, i - 1, k - 1); ask(i, k, i + 1, k - 1); } for (let i = W - 1; i >= 0; i--) ask(i, k, i + 1, k); } for (let k = H - 1; k >= 0; k--) { for (let i = W - 1; i >= 0; i--) { ask(i, k, i + 1, k); ask(i, k, i, k + 1); ask(i, k, i + 1, k + 1); ask(i, k, i - 1, k + 1); } for (let i = 0; i < W; i++) ask(i, k, i - 1, k); }
  // the share of land within 28 m: little on a point, much in a cove
  const S = new Float64Array((W + 1) * (H + 1)); for (let k = 0; k < H; k++) for (let i = 0, r = 0; i < W; i++) { r += dry(k * W + i) ? 1 : 0; S[(k + 1) * (W + 1) + i + 1] = S[k * (W + 1) + i + 1] + r; } const land = (i, k) => { const a = max(0, i - 28), b = min(W, i + 29), c = max(0, k - 28), e = min(H, k + 29); return (S[e * (W + 1) + b] - S[c * (W + 1) + b] - S[e * (W + 1) + a] + S[c * (W + 1) + a]) / ((b - a) * (e - c)); };
  const w = W / STEP, v = H / STEP, at = [], say = [], no = new Int32Array((w + 1) * (v + 1)).fill(-1), index = [];
  const point = (i, k) => { const o = k * (w + 1) + i; if (no[o] >= 0) return no[o]; const u = min(W - 2, i * STEP), q = min(H - 2, k * STEP), g = q * W + u, t = of[g], m = min(u, W - 1 - u, H - 1 - q, 40) / 40, D = (d[g] + d[g + 1] + d[g + W] + d[g + W + 1]) / 4; let gx = u - t % W, gz = q - (t / W | 0), l = hypot(gx, gz); if (l < 1) { gx = d[g + 1] - d[g]; gz = d[g + W] - d[g]; l = hypot(gx, gz) || 1; } gx /= l; gz /= l;
    const face = clamp((-(gx * GO[0] + gz * GO[1]) + 0.6) / 1.1, 0, 1), much = clamp(1.45 - 1.3 * land(t % W, t / W | 0), 0.25, 1) * (0.25 + 0.75 * face * face * (3 - 2 * face)) * clamp(m * 2, 0, 1); at.push(X0 + i * STEP, Z0 + k * STEP, 0); say.push(D, much, gx, gz); return no[o] = at.length / 3 - 1; };
  for (let k = 0; k < v; k++) for (let i = 0; i < w; i++) { let any = false; for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const g = min(H - 1, (k + q) * STEP) * W + min(W - 1, (i + p) * STEP); if (of[g] >= 0 && d[g] < WIDE && h[g] < SEA + 1.4) any = true; } if (!any) continue; const a = point(i, k), b = point(i + 1, k), c = point(i, k + 1), e = point(i + 1, k + 1); index.push(a, c, b, b, c, e); }
  return { at: new Float32Array(at), say: new Float32Array(say), index: new Uint32Array(index) };
}
