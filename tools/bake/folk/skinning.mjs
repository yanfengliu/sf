// Bone weights for the helper joints. A joint that bends between two bones gets a third, half-way bone in the middle, and twist is spread along the forearm and upper arm.
import { B, COUNT, MOVED, SIDE } from '../../../src/world/assets/folk/rig.js'; import { strongest } from '../../../src/world/assets/folk/mesh.js';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export function skinning(p) {
  const { n, P, wt, bind } = p, W = new Float32Array(n * COUNT), at = i => [bind[i * 3], bind[i * 3 + 1], bind[i * 3 + 2]];
  const along = (v, a, b) => { const A = at(a), D = at(b).map((x, c) => x - A[c]), l = D[0] ** 2 + D[1] ** 2 + D[2] ** 2; return ((P[v * 3] - A[0]) * D[0] + (P[v * 3 + 1] - A[1]) * D[1] + (P[v * 3 + 2] - A[2]) * D[2]) / l; };
  const half = (w, a, b, h) => { const x = w[a], y = w[b], s = x + y; if (x <= 0 || y <= 0) return; const t = y / s; if (t < .5) { w[a] = s * (1 - 2 * t); w[h] += s * 2 * t; w[b] = 0; } else { w[a] = 0; w[h] += s * (2 - 2 * t); w[b] = s * (2 * t - 1); } };
  for (let v = 0; v < n; v++) { const w = W.subarray(v * COUNT, v * COUNT + COUNT); w.set(wt[v].subarray ? wt[v].subarray(0, MOVED) : wt[v]);
    for (const s of SIDE) {
      const cl = B['clav' + s], a = B['arm' + s], f = B['fore' + s], h = B['hand' + s], tA = B['armTwist' + s], tF = B['foreTwist' + s]; const chest = w[B.spine2] + w[cl]; half(w, a, f, B['elbow' + s]);
      if (w[f]) { const k = ease(.18, .95, along(v, f, h)); w[tF] += w[f] * k; w[f] *= 1 - k; }
      if (w[a]) { const t = along(v, a, f), k = 1 - ease(.12, .72, t); w[tA] += w[a] * k; w[a] *= 1 - k; if (chest > 0 && w[tA]) { const m = Math.min(w[tA], chest), g = m * .9; w[tA] -= g; for (const q of [cl, B.spine2]) w[q] -= g * (w[q] / chest); w[B['shoulder' + s]] += g * 2; } } // shoulder: half-way between collarbone and arm
      half(w, B['thigh' + s], B['shin' + s], B['knee' + s]); { const t = B['thigh' + s], q = w[B.pelvis] + w[B.spine]; if (w[t] > 0 && q > 0) { const m = Math.min(w[t], q) * .9; w[t] -= m; for (const g of [B.pelvis, B.spine]) w[g] -= m * (w[g] / q); w[B['hip' + s]] += m * 2; } }
    } }
  return strongest(W, COUNT, n);
}
