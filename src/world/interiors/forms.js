// Forms that follow a line, for whatever is bent: handles, spouts, hooks, wires, straps, cables. Drawn with the pen of the furniture (pen.js), in the frame it stands in; metres.
const { PI, cos, sin, abs, min, max, hypot, sign } = Math;
const x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }, list = (v, n) => (Array.isArray(v) ? v : Array(n).fill(v));

// A line through points, evenly bent. pts: any numbers side by side; n: steps between two of them.
export function through(pts, n = 6) { const out = [], k = pts.length; for (let i = 0; i + 1 < k; i++) { const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(k - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, u = t * t, w = u * t; out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * w))); } } out.push(pts.at(-1)); return out; }
// The same line with its corners taken off: a bend of a few degrees becomes part of a curve, a sharp corner an edge as soft as c. The ends stay.
export function eased(P, c = 0.004, m = 4) {
  if (P.length < 3) return P; const out = [P[0]], to = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  for (let i = 1; i + 1 < P.length; i++) { const a = P[i - 1], b = P[i], d = P[i + 1], u = a.map((v, k) => b[k] - v), w = b.map((v, k) => d[k] - v), l = hypot(...u), n = hypot(...w); if (l < 1e-6 || n < 1e-6) { out.push(b); continue; } const turn = Math.acos(max(-1, min(1, u.reduce((s, v, k) => s + v * w[k], 0) / l / n))); if (turn < 0.03) { out.push(b); continue; } const A = to(b, a, turn < 0.75 ? 0.5 : min(0.45, c / l)), D = to(b, d, turn < 0.75 ? 0.5 : min(0.45, c / n)), k = max(2, Math.ceil(m * min(1.6, turn / 0.6))); for (let j = 0; j <= k; j++) { const t = j / k; out.push(to(to(A, b, t), to(b, D, t), t)); } }
  out.push(P.at(-1)); return out.filter((p, i) => !i || hypot(...p.map((v, k) => v - out[i - 1][k])) > 1e-7);
}
// A round bar that follows a line without joints. r: thickness, or one for every point; flat: how much wider than thick
export function tube(pen, pts, r, n = 10, flat = 1) {
  const k = pts.length, R = list(r, k), T = pts.map((_, i) => { const a = pts[max(0, i - 1)], b = pts[min(k - 1, i + 1)]; return unit(b.map((v, j) => v - a[j])); }); n = pen.seg(n, max(...R));
  let U = unit(x3(T[0], abs(T[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), l = 0; const B = pen.n; for (let i = 0; i < k; i++) { const V = unit(x3(T[i], U)); U = unit(x3(V, T[i])); if (i) l += hypot(...pts[i].map((v, j) => v - pts[i - 1][j])); const q = R[i]; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, c = cos(a), s = sin(a); pen.v(...pts[i].map((v, m) => v + (U[m] * c * flat + V[m] * s) * q), ...U.map((u, m) => u * c / flat + V[m] * s), l, a * q); } }
  for (let i = 0; i + 1 < k; i++) for (let j = 0; j < n; j++) pen.four(B + i * (n + 1) + j, B + i * (n + 1) + j + 1, B + (i + 1) * (n + 1) + j + 1, B + (i + 1) * (n + 1) + j); return pen;
}
// A flat bar with soft edges that follows a line. side: which way its width lies; w, t: half its width and half its thickness, or one for every point; e: how square its edges are (2 = oval)
export function strap(pen, pts, side, w, t, { n = 14, e = 4, caps = true } = {}) {
  const k = pts.length, W = list(w, k), H = list(t, k), T = pts.map((_, i) => { const a = pts[max(0, i - 1)], b = pts[min(k - 1, i + 1)]; return unit(b.map((v, j) => v - a[j])); }), S = unit(side), B = pen.n, ends = []; n = pen.fine && !pen.lod ? max(n, 28) : pen.seg(n); let l = 0;
  for (let i = 0; i < k; i++) { const N = unit(x3(S, T[i])); if (i) l += hypot(...pts[i].map((v, j) => v - pts[i - 1][j])); for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, c = cos(a), s = sin(a), u = sign(c) * abs(c) ** (2 / e) * W[i], v = sign(s) * abs(s) ** (2 / e) * H[i], nu = sign(c) * abs(c) ** (2 - 2 / e) / max(W[i], 1e-5), nv = sign(s) * abs(s) ** (2 - 2 / e) / max(H[i], 1e-5); pen.v(...pts[i].map((q, m) => q + S[m] * u + N[m] * v), ...S.map((q, m) => q * nu + N[m] * nv), l, u); } if (!i || i === k - 1) ends.push(N); }
  for (let i = 0; i + 1 < k; i++) for (let j = 0; j < n; j++) pen.four(B + i * (n + 1) + j, B + i * (n + 1) + j + 1, B + (i + 1) * (n + 1) + j + 1, B + (i + 1) * (n + 1) + j);
  if (caps) for (const [i, f] of [[0, -1], [k - 1, 1]]) { if (W[i] < 2e-4) continue; const m = T[i].map(q => q * f), o = pen.v(...pts[i], ...m), b = pen.n, N = ends[f < 0 ? 0 : 1]; for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI, c = cos(a), s = sin(a), u = sign(c) * abs(c) ** (2 / e) * W[i], v = sign(s) * abs(s) ** (2 / e) * H[i]; pen.v(...pts[i].map((q, z) => q + S[z] * u + N[z] * v), ...m, u, v); } for (let j = 0; j < n; j++) pen.tri(o, b + j, b + j + 1); }
  return pen;
}
// The head of a screw, seen from the front (z): a shallow dome with a slot, or a cross. r: its radius, a: how the slot stands
export function screw(pen, x, y, z, r, a = 0.4, cross = false) {
  if (pen.lod) return; const n = pen.seg(12, r), R = [1, 0.8, 0.5, 0], H = [0, 0.16, 0.28, 0.34], c = cos(a), s = sin(a), B = pen.n; for (let i = 0; i < 4; i++) for (let j = 0; j <= n; j++) { const q = j / n * 2 * PI; pen.v(x + cos(q) * r * R[i], y + sin(q) * r * R[i], z + H[i] * r, cos(q) * R[i] * 0.55, sin(q) * R[i] * 0.55, 1); } for (let i = 0; i < 3; i++) for (let j = 0; j < n; j++) pen.four(B + i * (n + 1) + j, B + i * (n + 1) + j + 1, B + (i + 1) * (n + 1) + j + 1, B + (i + 1) * (n + 1) + j);
  const { c: was, id, s: S } = pen, k = S.slice(); pen.mat(id, was.map(v => v * 0.16), ...k); for (const q of cross ? [0, 1] : [0]) { const C = q ? -s : c, Z = q ? c : s, p = (u, v) => [x + C * u - Z * v, y + Z * u + C * v, z + r * 0.36]; pen.quad(p(-r * 0.8, -r * 0.12), p(r * 0.8, -r * 0.12), p(r * 0.8, r * 0.12), p(-r * 0.8, r * 0.12), [0, 0, 1]); } pen.mat(id, was, ...k);
}
