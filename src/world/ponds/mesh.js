// Builds the surface of every lake and pond in one go, off the main thread: triangles between the shores, each corner knowing how far the shore is, how much open water lies upwind and what the water looks like.
import Delaunator from 'delaunator';
import C from '@kninnug/constrainautor';
import { Lines } from '../ground/plan.js';
import { Inside, ponds } from './list.js';

const Constrain = C.default?.default || C.default || C, WIND = [0.93, -0.367]; // as in water.js
export const FAR = 60; // metres from the shore that a corner can tell

// Metres of open water upwind on a grid over one lake, a little to both sides of the wind: ripples need room to grow. The first metres lie in the lee of bank and trees.
function reach(o, inn) {
  const [x0, z0, x1, z1] = o.box, r = Math.max(2, Math.sqrt((x1 - x0) * (z1 - z0)) / 110), W = Math.ceil((x1 - x0) / r) + 2, H = Math.ceil((z1 - z0) / r) + 2, X = x0 - r, Z = z0 - r, wet = new Uint8Array(W * H), sum = new Float32Array(W * H), base = Math.atan2(-WIND[1], -WIND[0]); let ws = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) wet[j * W + i] = inn.has(X + (i + 0.5) * r, Z + (j + 0.5) * r) ? 1 : 0;
  for (const off of [-0.6, 0, 0.6]) { const w = Math.cos(off) ** 2, dx = Math.cos(base + off), dz = Math.sin(base + off), F = new Float32Array(W * H), wide = Math.abs(dx) >= Math.abs(dz), A = wide ? W : H, B = wide ? H : W, da = wide ? dx : dz, sl = (wide ? dz : dx) / Math.abs(da), step = r / Math.abs(da), sg = da > 0 ? 1 : -1; ws += w; for (let s = 0; s < A; s++) { const a = sg > 0 ? A - 1 - s : s, pa = a + sg; for (let b = 0; b < B; b++) { const q = wide ? b * W + a : a * W + b; if (!wet[q]) continue; let v = -step; if (pa >= 0 && pa < A) { const pb = Math.min(B - 1.001, Math.max(0, b + sl)), b0 = Math.floor(pb), f = pb - b0, i0 = wide ? b0 * W + pa : pa * W + b0; v = F[i0] * (1 - f) + F[i0 + (wide ? W : 1)] * f; } F[q] = v + step; } } for (let i = 0; i < F.length; i++) sum[i] += F[i] * w; }
  return (x, z) => { const i = Math.max(0, Math.min(W - 1, Math.floor((x - X) / r))), j = Math.max(0, Math.min(H - 1, Math.floor((z - Z) / r))); return Math.max(0, sum[j * W + i] / ws - 6); };
}

// items: ponds.bin unpacked -> { list, position, aP, aB, index }. aP: distance to the shore (root), open water upwind (as water.js codes it), share covered by leaves, kind. aB: colour of the water (root).
export function surfaces(items) {
  const list = ponds(items), P = [], A = [], B = [], I = []; const part = [];
  for (const o of list) {
    const inn = new Inside(o.rings), [x0, z0, x1, z1] = o.box, L = new Lines([x0 - 1, z0 - 1, x1 + 1, z1 + 1], Math.max(1, Math.min(24, Math.sqrt(o.area) / 12))), xs = [], zs = [], con = [], open = reach(o, inn), at = P.length / 3, from = I.length;
    for (const r of o.rings) { const first = xs.length; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; xs.push(p[0]); zs.push(p[1]); con.push([first + i, first + (i + 1) % r.length]); L.add(...p, ...q); } } const shore = xs.length;
    // Points in between: close together near the shore, where the water changes most, far apart in the middle.
    for (const s of [3.5, 9, 24, 60]) for (let k = Math.floor(z0 / s), j = 0; k * s < z1; k++, j++) for (let i = Math.floor(x0 / s); i * s < x1; i++) { const x = (i + (j & 1) * 0.5 + 0.25 * Math.sin(i * 12.9 + k * 78.2)) * s, z = (k + 0.25 * Math.sin(i * 39.3 + k * 11.1)) * s; if (!inn.has(x, z)) continue; L.near(x, z, s * 3.2); if (L.d > s * 0.6 && L.d < s * 1.9 || s === 60 && L.d > s * 1.5) { xs.push(x); zs.push(z); } }
    const pts = new Float64Array(xs.length * 2); xs.forEach((x, i) => { pts[i * 2] = x; pts[i * 2 + 1] = zs[i]; }); const del = new Delaunator(pts), c = new Constrain(del); for (const [a, b] of con) try { c.constrainOne(a, b); } catch { /* two corners on one spot */ }
    const body = o.body.map(v => Math.round(Math.sqrt(Math.min(1, v)) * 255)), cover = Math.round((o.cover ?? 0) * 255);
    for (let i = 0; i < xs.length; i++) { if (i >= shore) L.near(xs[i], zs[i], FAR); P.push(xs[i], o.level, zs[i]); A.push(i < shore ? 0 : Math.round(Math.sqrt(Math.min(1, L.d / FAR)) * 255), Math.min(255, Math.round(Math.log2(1 + open(xs[i], zs[i]) / 8) / 10 * 255)), cover, o.kind); B.push(...body, 0); }
    const T = del.triangles; for (let t = 0; t < T.length; t += 3) { const a = T[t], b = T[t + 1], d = T[t + 2]; if (!inn.has((xs[a] + xs[b] + xs[d]) / 3, (zs[a] + zs[b] + zs[d]) / 3)) continue; if ((xs[b] - xs[a]) * (zs[d] - zs[a]) - (zs[b] - zs[a]) * (xs[d] - xs[a]) < 0) I.push(at + a, at + b, at + d); else I.push(at + a, at + d, at + b); }
    part.push([from, I.length - from]);
  }
  return { part, position: Float32Array.from(P), aP: Uint8Array.from(A), aB: Uint8Array.from(B), index: Uint32Array.from(I) };
}

// The coarse ground beyond the streets is lowered under the lakes, so that water, not a plain at the same height, is seen from afar. F: heights every res metres, row by row.
// Places where a region lays its own ground lower than the wide survey thinks: the drawn ground goes down by `by` metres inside the rings.
export const LOWER = [{ by: 1.5, rings: [ // Fort Point: its shore from the boulders to the foot of the hill (EDGE and FOOT in regions/presidio/fort-shore-lines.js), and the fort itself
  [[-4985, -904], [-4985, -916], [-4986, -927], [-4987, -939], [-4991, -955], [-4995, -969], [-5000, -985], [-5004, -998], [-5008, -1006], [-5014, -1014], [-5021, -1021], [-5034, -1027], [-5055, -1036], [-5070, -1039], [-5102, -1040], [-5122, -1036], [-5144, -1029], [-5146, -1003], [-5141, -991], [-5137, -978], [-5134, -969], [-5048, -947], [-5045, -944], [-5031, -935], [-5024, -929], [-5019, -924], [-5016, -918], [-5013, -910], [-5013, -904]],
  [[-5094, -934], [-5042, -968], [-5043, -985], [-5036, -1000], [-5050, -999], [-5062, -1003], [-5094, -985], [-5100, -970]]] }];
export function sink(F, { x0, z0, res, W, H }, list) {
  for (const { by, rings } of LOWER) { const inn = rings.map(r => new Inside([r])), X = rings.flatMap(r => r.map(p => p[0])), Z = rings.flatMap(r => r.map(p => p[1])); for (let k = Math.max(0, Math.floor((Math.min(...Z) - z0) / res)); k <= Math.min(H - 1, Math.ceil((Math.max(...Z) - z0) / res)); k++) for (let i = Math.max(0, Math.floor((Math.min(...X) - x0) / res)); i <= Math.min(W - 1, Math.ceil((Math.max(...X) - x0) / res)); i++) if (inn.some(q => q.has(x0 + (i + 0.5) * res, z0 + (k + 0.5) * res))) F[k * W + i] -= by; }
  for (const o of list) { if (o.area < 150) continue; const inn = new Inside(o.rings), i0 = Math.max(0, Math.floor((o.box[0] - x0) / res)), i1 = Math.min(W - 1, Math.ceil((o.box[2] - x0) / res)), k0 = Math.max(0, Math.floor((o.box[1] - z0) / res)), k1 = Math.min(H - 1, Math.ceil((o.box[3] - z0) / res)); for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + 0.5) * res, z = z0 + (k + 0.5) * res; if (inn.has(x, z)) F[k * W + i] = Math.min(F[k * W + i], o.level - 2.2); } }
}
