// Veins of a petal. The lamina is a mosaic of small fields, and the veins are the seams between them. Sap takes the shortest way to every seam from the foot of the petal; where much of it passes, the seam grows thick and lies straight, and the next sap prefers it. After a few rounds the main veins stand out by themselves, all of them tied into one net.
// Kept as a small picture per petal: how far each spot is from the edge of the nearest vein, and how thick that vein is. Lengths are those of petal.js: 1 is the size s of the petal, about 21 mm.
import { FOOT, HALF, LONG, outline } from './petal.js';
import { rng } from '../math.js';

const { hypot, min, max, abs, floor, atan2, cos, sqrt } = Math;
export const SIZE = 512, X0 = -0.62, Y0 = -0.06, SPAN = 1.28, REACH = 0.05; // the picture covers SPAN x SPAN from (X0 , Y0); distances are kept up to REACH
const FIELD = 0.046, TALL = 1.45; // width of a field (about a millimetre), and how much longer than wide it is
export function venation(c) {
  const r = rng(c * 97 + 5), seeds = [], grid = new Map(), cell = FIELD * 1.2, key = (x, y) => floor(x / cell) * 4096 + floor(y / cell) + 9999999, inside = (x, y, k) => { const v = (y - FOOT) / LONG; return v > 0 && v < 1 && abs(x) < HALF * outline(v, c) * k; };
  // The middles of the fields, in a plane squeezed along the petal: rows like a honeycomb, each moved at random
  const Yn = (LONG + 0.25) / TALL, row = FIELD * 0.866; for (let j = -3; j * row < Yn; j++) for (let i = -16; i <= 16; i++) { const p = [(i + (j & 1) * 0.5 + (r() - 0.5) * 0.92) * FIELD, (j + (r() - 0.5) * 0.92) * row + FOOT / TALL]; if (abs(p[0]) > 0.70) continue; const k = key(...p); (grid.get(k) ?? grid.set(k, []).get(k)).push(seeds.length); seeds.push(p); }
  // Each field is what is left of a square after cutting halfway to every neighbour. A corner is known by the three fields that meet there, so corners of neighbours are the same corner.
  const at = new Map(), P = [], E = new Map(), corner = (a, b, d, x, y) => { const k = [a, b, d].sort((p, q) => p - q).join(); let i = at.get(k); if (i === undefined) { at.set(k, i = P.length); P.push([x, y * TALL]); } return i; };
  seeds.forEach(([sx, sy], a) => {
    const near = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const q of grid.get(key(sx + i * cell, sy + j * cell)) ?? []) if (q !== a) near.push([hypot(seeds[q][0] - sx, seeds[q][1] - sy), q]); near.sort((p, q) => p[0] - q[0]);
    const B = 3 * FIELD; let poly = [[sx - B, sy - B, -1], [sx + B, sy - B, -2], [sx + B, sy + B, -3], [sx - B, sy + B, -4]]; // corners, each with the number of the seam that begins there
    for (const [d, q] of near) { if (d > 2 * max(...poly.map(p => hypot(p[0] - sx, p[1] - sy)))) break; const nx = (seeds[q][0] - sx) / d, ny = (seeds[q][1] - sy) / d, s = p => (p[0] - sx) * nx + (p[1] - sy) * ny - d / 2, out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], z = poly[(i + 1) % poly.length], u = s(p), v = s(z); if (u <= 0) out.push(p); if ((u <= 0) !== (v <= 0)) { const t = u / (u - v); out.push([p[0] + (z[0] - p[0]) * t, p[1] + (z[1] - p[1]) * t, u <= 0 ? q : p[2]]); } } poly = out; }
    for (let i = 0; i < poly.length; i++) { const p = poly[i], z = poly[(i + 1) % poly.length], w = poly[(i + poly.length - 1) % poly.length]; if (p[2] < a || w[2] < 0 || z[2] < 0) continue; const i0 = corner(a, w[2], p[2], p[0], p[1]), i1 = corner(a, p[2], z[2], z[0], z[1]); if (i0 !== i1) E.set(i0 < i1 ? i0 * 65536 + i1 : i1 * 65536 + i0, 1); }
  });
  // only what lies on the petal; near its rim the seams end or close in loops
  const n = P.length, on = P.map(p => inside(p[0], p[1], 0.975) && (p[1] - FOOT) / LONG < 0.985), way = Array.from({ length: n }, () => []); let S = []; for (const k of E.keys()) { const a = floor(k / 65536), b = k % 65536; if (!on[a] || !on[b]) continue; const e = { a, b, d: hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]), luck: 0.8 + 0.4 * r(), sap: 0 }; S.push(e); way[a].push(e); way[b].push(e); }
  let root = 0, best = 9; P.forEach((p, i) => { const d = hypot(p[0], (p[1] - FOOT) * 1.5); if (on[i] && way[i].length && d < best) { best = d; root = i; } });
  // Sap: the cheapest way from the root to every corner. Seams that run the way of the petal are cheap, used ones cheaper.
  let from = [], order = []; const fan = (x, y) => atan2(x, y + 0.22 - 0.30 * max(0, y - 0.55)); // the way the petal opens out at a spot, from its long axis
  for (const e of S) { const [ax, ay] = P[e.a], [bx, by] = P[e.b], f = fan((ax + bx) / 2, (ay + by) / 2), g = atan2(bx - ax, by - ay); e.dear = e.d * e.luck * (1 + 1.5 * (1 - abs(cos(f - g)))); }
  for (let round = 0; round < 6; round++) {
    const D = new Float64Array(n).fill(1e9), heap = [[0, root]]; from = new Array(n).fill(null); order = []; const done = new Uint8Array(n); D[root] = 0;
    const push = q => { heap.push(q); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (a + 1 < heap.length && heap[a + 1][0] < heap[m][0]) m = a + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    while (heap.length) { const [d, i] = pop(); if (done[i]) continue; done[i] = 1; order.push(i); for (const e of way[i]) { const j = e.a === i ? e.b : e.a, w = d + e.dear / (1 + 0.55 * e.sap ** 0.30); if (w < D[j]) { D[j] = w; from[j] = e; push([w, j]); } } }
    const load = new Float64Array(n).fill(1); for (const e of S) e.sap = 0; for (let k = order.length - 1; k > 0; k--) { const i = order[k], e = from[i], j = e.a === i ? e.b : e.a; load[j] += load[i]; e.sap = load[i]; }
  }
  // Thick veins pull themselves straight and take their neighbours along
  const heir = new Int32Array(n).fill(-1), sap = new Float64Array(n); for (const i of order) { const e = from[i]; if (!e) continue; const j = e.a === i ? e.b : e.a; sap[i] = e.sap; if (heir[j] < 0 || e.sap > sap[heir[j]]) heir[j] = i; }
  const pull = Array.from(sap, s => s > 5 ? min(0.55, 0.16 * Math.log(s / 4)) : 0); for (let k = 0; k < 14; k++) { const Q = P.map(p => [...p]); for (const i of order) { const e = from[i], h = heir[i]; if (!e) continue; const j = e.a === i ? e.b : e.a; if (pull[i] && h >= 0) { for (const q of [0, 1]) Q[i][q] += pull[i] * ((P[j][q] + P[h][q]) / 2 - P[i][q]); } else { let x = 0, y = 0; for (const w of way[i]) { const o = w.a === i ? w.b : w.a; x += P[o][0]; y += P[o][1]; } const m = way[i].length; if (m > 1) { Q[i][0] += 0.12 * (x / m - P[i][0]); Q[i][1] += 0.12 * (y / m - P[i][1]); } } } for (let i = 0; i < n; i++) P[i] = Q[i]; }
  const wide = s => 0.00055 + 0.00072 * min(s, 420) ** 0.32; const out = [];
  // each seam as a line, the thick ones bent smoothly through their corners
  for (const e of S) { if (!on[e.a] || (!from[e.a] && e.a !== root)) continue; let { a, b } = e; const w = wide(e.sap); if (e.sap > 5 && from[a] === e) [a, b] = [b, a]; const up = from[a] && e.sap > 5 ? (from[a].a === a ? from[a].b : from[a].a) : -1, dn = e.sap > 5 ? heir[b] : -1, p0 = up >= 0 ? P[up] : P[a], p1 = P[a], p2 = P[b], p3 = dn >= 0 ? P[dn] : P[b], m = up >= 0 || dn >= 0 ? 4 : 1; let was = p1; for (let k = 1; k <= m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, now = [0, 1].map(q => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t3)); out.push([...was, ...now, w]); was = now; } }
  // five or so thick bundles come in at the foot side by side
  const [rx, ry] = P[root]; for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) out.push([u * 0.040, FOOT - 0.01, rx + u * 0.028, ry, 0.0036]); void sqrt; return out;
}
// Two bytes a spot: distance to the vein's edge (0 inside it .. 255 = REACH), half the thickness of that vein (255 = 0.006)
export function picture(c, size = SIZE) {
  const S = venation(c), D = new Float32Array(size * size).fill(REACH), W = new Uint8Array(size * size), k = size / SPAN; for (const [ax, ay, bx, by, w] of S) {
    const x0 = (min(ax, bx) - REACH - w - X0) * k, x1 = (max(ax, bx) + REACH + w - X0) * k, y0 = (min(ay, by) - REACH - w - Y0) * k, y1 = (max(ay, by) + REACH + w - Y0) * k, ux = bx - ax, uy = by - ay, uu = ux * ux + uy * uy || 1e-9; for (let j = max(0, floor(y0)); j <= min(size - 1, y1); j++) for (let i = max(0, floor(x0)); i <= min(size - 1, x1); i++) { const px = (i + 0.5) / k + X0 - ax, py = (j + 0.5) / k + Y0 - ay, t = min(1, max(0, (px * ux + py * uy) / uu)), d = max(0, hypot(px - ux * t, py - uy * t) - w), o = j * size + i; if (d < D[o] || (d === D[o] && w * 42500 > W[o])) { D[o] = d; W[o] = min(255, w * 42500); } } }
  const out = new Uint8Array(size * size * 2); for (let i = 0; i < D.length; i++) { out[i * 2] = Math.round(D[i] / REACH * 255); out[i * 2 + 1] = W[i]; } return out;
}
