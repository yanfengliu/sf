// Clipped hedging, box or ivy, along any 3D line; a fourth number per point is the hedge's height there: one continuous body, displaced by world noise so nothing repeats, and instanced sprigs over its faces.
import * as THREE from 'three';
import { BODY, CARD, STEM, Veg } from './veg.js';
import { tips } from './plants.js';
import { GOLD, TAU, add, clamp, cross, frame, lerp, noise3, norm, resample, rng, smooth } from './math.js';

const FOOT = 0.06; // the leaves start this far above the ground
// Rounds corners tighter than a hedge can be clipped and returns even samples with horizontal tangents.
export function hedgePath(points, { closed = false, width = 0.5, step = 0.22 } = {}) {
  let P = resample(points, step, closed).points.map(q => q.p.slice()), n = P.length; const turns = Math.round(clamp(width / 0.5, 0.6, 2) * 5);
  for (let k = 0; k < turns; k++) P = P.map((p, i) => { if (!closed && (i === 0 || i === n - 1)) return p; const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return p.map((x, j) => x * 0.5 + (a[j] + b[j]) * 0.25); });
  let s = 0; const out = P.map((p, i) => { const a = P[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; if (i) s += Math.hypot(p[0] - P[i - 1][0], p[2] - P[i - 1][2]); return { p, t: [dx / l, dz / l], g: dy / l, s }; });
  const total = closed ? s + Math.hypot(P[0][0] - P[n - 1][0], P[0][2] - P[n - 1][2]) : s; if (closed) out.push({ ...out[0], s: total }); return { q: out, total, closed };
}
const worn = (x, z, y, h) => smooth(0.60, 0.80, noise3(x * 1.15 + 3, 1.7, z * 1.15)) * smooth(0.62, 0.05, (y - FOOT) / (h - FOOT)), bulge = (x, y, z) => 0.075 * (noise3(x * 0.55 + 4, y * 0.7, z * 0.55) - 0.62) + 0.034 * (noise3(x * 1.45, y * 1.6 + 9, z * 1.45) - 0.5) + 0.012 * (noise3(x * 5.1, y * 5.1, z * 5.1 + 4) - 0.5);

function section(W, H, round) {
  const a = W / 2, r = round ? Math.min(round, W * 0.4) : Math.min(0.075, W * 0.16), y = t => lerp(FOOT, H, t), half = [[-a + 0.085, FOOT - 0.01], [-a + 0.016, FOOT + 0.030], [-a + 0.002, y(0.28)], [-a, y(0.55)], [-a + 0.004, H - r * 1.5], [-a + r * 0.12, H - r * 0.62], [-a + r * 0.62, H - r * 0.12], [-a + r * 1.5, H], [-a * 0.30, H + 0.006]], sec = [...half, ...half.map(([x, y]) => [-x, y]).reverse()], m = sec.length, V = [0]; for (let j = 1; j < m; j++) V.push(V[j - 1] + Math.hypot(sec[j][0] - sec[j - 1][0], sec[j][1] - sec[j - 1][1]));
  const nrm = sec.map((p, j) => { const b = sec[Math.max(0, j - 1)], c = sec[Math.min(m - 1, j + 1)], dx = c[0] - b[0], dy = c[1] - b[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; }); return { sec, V, nrm, m, a };
}
// The leaves' picture lies flat on the top (by position) and runs along each side by that side's own length, so a sharp bend neither stretches nor squeezes it. The two upper edges are therefore drawn twice.
const COL = [0, 1, 2, 3, 4, 5, 6, 6, 7, 8, 9, 10, 11, 11, 12, 13, 14, 15, 16, 17, 0], CUT = [6, 12], ROW = COL.length, onTop = k => k > CUT[0] && k <= CUT[1];
function body(path, W, H0, round = 0) {
  const g = new Veg((path.q.length + 4) * ROW + 120), a = W / 2, Q = path.q, open = !path.closed, O = Q[0].p, run = [[0, 0]]; let last = null;
  for (let i = 1; i < Q.length; i++) { const at = (q, s) => [q.p[0] + q.t[1] * a * s, q.p[1], q.p[2] - q.t[0] * a * s], d = s => { const u = at(Q[i], s), v = at(Q[i - 1], s); return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); }; run.push([run[i - 1][0] + d(-1), run[i - 1][1] + d(1)]); }
  const ring = (q, U, shrink = 0, back = 0) => {
    const H = q.p[3] ?? H0, { V, nrm, sec } = section(W, H, round), [tx, tz] = q.t, lx = tz, lz = -tx, first = g.n; last = sec;
    COL.forEach((j, k) => {
      let [x, yy] = sec[j]; if (shrink) { x *= 1 - shrink; yy = lerp(yy, H * 0.55, shrink); } let X = q.p[0] + lx * x + tx * back, Y = q.p[1] + yy + q.g * back, Z = q.p[2] + lz * x + tz * back; const w = worn(X, Z, yy, H), [nx, ny] = nrm[j], d = bulge(X, Y, Z) - 0.055 * w * (Math.abs(nx) > 0.7 ? 1 : 0); X += lx * nx * d; Z += lz * nx * d; Y += ny > 0 ? ny * d : 0; const t = clamp((yy - FOOT) / (H - FOOT)), side = Math.abs(nx) > 0.7, wrap = k === ROW - 1, top = onTop(k);
      g.vert([X, Y, Z], [lx * nx, ny, lz * nx], top ? X - O[0] : U[k > CUT[1] && !wrap ? 1 : 0] + back, top ? Z - O[2] : wrap ? V[17] + W - 0.2 : V[j], BODY, j === 0 || j === 17 ? 0.10 : side ? lerp(0.66, 1, smooth(0, 0.5, t)) : 1, 0, side ? 0.55 * smooth(0.45, 1, t) : 0.62 + 0.38 * noise3(X * 2.3, 5, Z * 2.3), w);
    }); return first;
  };
  const strip = (a, b) => { for (let k = 0; k < ROW - 1; k++) if (!CUT.includes(k)) g.quad(a + k, b + k, b + k + 1, a + k + 1); };
  const cap = (f, start) => { const c = g.n, P = g.P, n = ROW - 1; let x = 0, y = 0, z = 0; for (let k = 0; k < n; k++) { x += P[(f + k) * 3]; y += P[(f + k) * 3 + 1]; z += P[(f + k) * 3 + 2]; } g.vert([x / n, y / n, z / n], [0, 0, 0], 0, last[8][1] * 0.55, BODY, 0.8, 0, 0.4, 0); const b = g.n; for (let k = 0; k <= n; k++) { const i = f + (k % n), q = last[COL[k % n]]; g.vert([g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]], [0, 0, 0], q[0], q[1], BODY, g.D[i * 4], 0, g.D[i * 4 + 2], 0); } for (let k = 0; k < n; k++) if (start) g.tri(c, b + k, b + k + 1); else g.tri(c, b + k + 1, b + k); };
  let prev = -1; const E = run.at(-1); if (open) { const f = ring(Q[0], run[0], 0.14, -0.012); cap(f, true); prev = ring(Q[0], run[0], 0.035, 0.012); strip(f, prev); }
  Q.forEach((q, i) => { let U = run[i]; if (open && (i === 0 || i === Q.length - 1)) { const e = i ? -0.05 : 0.05; q = { ...q, p: [...add(q.p, [q.t[0], q.g, q.t[1]], e), q.p[3]] }; U = U.map(v => v + e); } const f = ring(q, U); if (prev >= 0) strip(prev, f); prev = f; });
  if (open) { const f = ring(Q.at(-1), E, 0.035, -0.012), e = ring(Q.at(-1), E, 0.14, 0.012); strip(prev, f); strip(f, e); cap(e, false); }
  return g.shade();
}

// A panel of sprigs over 0.60 x 0.45 m of clipped face: x along the hedge, y up it (or across the top), z out of it.
export const PX = 0.60, PY = 0.45;
function sprigs(A, seed, { n, size, wear = 0, top = false, stray = 0 }) {
  const g = new Veg(n * 5 + 60), r = rng(seed), shoot = (x, y, z, s, out, lean) => { const u = norm([(r() - 0.5) * lean, (r() - 0.5) * lean + out[1], out[2]]); g.card(A.rect('by' + (r() < 0.5 ? 0 : 1)), frame([x, y, z], u, [r() - 0.5, r() - 0.5, 0.2]), { w: s, h: s, foot: 0.22, crown: norm(add(out, [0, 0, 1], 0.8)), ao: 0.9, ao0: 0.45, sway: 0.5, sway0: 0.1, phase: r(), hue: 0.30 + 0.45 * r(), bend: 0.1 }); };
  for (let i = 0; i < n; i++) { // low-discrepancy spots, so no holes open up
    const x = ((i * 0.7548776662 + seed * 0.37) % 1 - 0.5) * PX, v = (i * 0.5698402910 + seed * 0.61) % 1, y = (v - 0.5) * PY; if (wear && r() < wear * smooth(0.62, 0.12, v + 0.12 * Math.sin(x * 19 + seed))) continue; const lip = top ? smooth(0.36, 0.5, Math.abs(v - 0.5)) * Math.sign(v - 0.5) : 0, s = size * (0.85 + 0.35 * r()), wild = top ? (i % 5 === 0 ? 0.7 : 0.35) : i % 5 === 0 ? 1.3 : 0.6, out = norm([(r() - 0.5) * wild, (r() - 0.5) * wild + lip * 1.0, 1]), a = r() * TAU;
    g.card(A.rect('bx' + Math.floor(r() * 4)), frame([x, y, (top ? 0.015 + 0.018 * r() : 0.008 + 0.016 * r()) - 0.028 * Math.abs(lip)], cross(out, [Math.cos(a), Math.sin(a), 0]), out), { w: s, h: s, bend: 0.25, crown: norm([out[0] * 0.5, out[1] * 0.5 + lip * 0.6, 1]), ao: (top ? 0.66 : 0.76) + 0.2 * r(), sway: 0.3, phase: r(), hue: 0.18 + 0.60 * r() });
  }
  for (let i = 0; i < stray * (top ? 4 : 1); i++) shoot((r() - 0.5) * PX, (r() - 0.5) * PY * 0.95, -0.004, 0.036 + 0.026 * r() + (r() < 0.05 ? 0.04 : 0), top ? [0, 0, 1] : [0, 1, 0.45], 0.9);
  if (top) for (const s of [-1, 1]) for (let i = 0; i < stray * 3; i++) shoot(((i + r()) / stray / 3 - 0.5) * PX, s * PY * 0.485, -0.020, 0.036 + 0.026 * r(), [0, s * 0.55, 0.9], 0.8); return g;
}
// The same panel for the last few metres. Pictures of sprigs laid on a face are cut into straight-edged scraps by it; here every leaf is a piece of its own, on shoots that stand out of the hedge.
function clipped(A, seed, { n = 520, wear = 0, top = false, stray = 3 }) {
  const g = sprigs(A, seed, { n: 0, size: 0, top, stray }), T = tips(A), r = rng(seed + 20); g.need(n * 24, n * 36); for (let i = 0; i < n; i++) {
    const x = ((i * 0.7548776662 + seed * 0.37) % 1 - 0.5) * PX, v = (i * 0.5698402910 + seed * 0.61) % 1, y = (v - 0.5) * PY; if (wear && r() < wear * smooth(0.62, 0.12, v + 0.12 * Math.sin(x * 19 + seed))) continue;
    const e = (PY / 2 - Math.abs(y)) * 1.11, drop = top ? 0.046 * Math.pow(clamp((0.11 - e) / 0.10), 3) : 0, lip = top ? smooth(0.085, 0.01, e) * Math.sign(y) : 0, a = r() * TAU, up = norm([(r() - 0.5) * 1.1, (r() - 0.5) * 1.1 + lip * 1.2 + (top ? 0 : 0.10), 1]);
    g.add(T[Math.floor(r() * T.length)], frame([x, y, (top ? 0.018 : 0.010) + 0.022 * r() - drop], up, [Math.cos(a), Math.sin(a), 0.2], 0.85 + 0.35 * r()), { ao: 0.80 + 0.2 * r(), sway: 0.2, flex: 0, phase: r(), hue: 0.20 + 0.5 * r(), spread: 0.4, crown: norm([0, lip * 0.6, 1]), soft: 0.15 }); }
  return g;
}
function legs(seed, seg, n) { const g = new Veg(200), r = rng(seed); for (let i = 0; i < n; i++) { const x = (i + r()) / n * PX - PX / 2, z = (r() - 0.5) * 0.24, rad = 0.006 + 0.009 * r(), k = (r() - 0.5) * 0.12; g.limb([[x, -0.03, z], [x + k * 0.6, 0.07, z + (r() - 0.5) * 0.05], [x + k, 0.16, z + (z > 0 ? 0.05 : -0.05)], [x + k * 2.2, 0.27, z * 1.5]], rad, rad * 0.55, seg, { ao: 0.45, hue: 0.9, hue1: 0.7 }); } return g; }
export function hedgeParts(A) {
  // Further off the body itself carries the leaves. What is left stands out of it: a share of the same tips as close up, so nothing changes place.
  const L = (o, seed, close) => [close ?? clipped(A, seed, o), clipped(A, seed, { ...o, n: 120 }), clipped(A, seed, { ...o, n: 34, stray: 1 })], side = L({}, 1), top = L({ top: true }, 6);
  return { side: [side, L({}, 2, side[0])], worn: [L({ wear: 1.05 }, 4)], top: [top, L({ top: true }, 7, top[0])], legs: [[legs(9, 5, 4), legs(9, 3, 4)]] };
}
// Everything one hedge needs: its body and where its panels go. put(kind, variant, matrix, tint) receives the instances.
export function layHedge(points, { width = 0.5, height = 0.6, closed = false, seed = 1, tint = [1, 1, 1], leaf = 'box', round = 0 } = {}, put) {
  const path = hedgePath(points, { closed, width }), r = rng(seed), W = width, ivy = leaf === 'ivy', n = Math.max(1, Math.round(path.total / (PX * 0.93))), Q = path.q; let k = 0;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n * path.total; while (k < Q.length - 2 && Q[k + 1].s < s) k++; const a = Q[k], b = Q[k + 1], f = clamp((s - a.s) / (b.s - a.s || 1)), p = a.p.map((x, j) => lerp(x, b.p[j], f)), [tx, tz] = norm([lerp(a.t[0], b.t[0], f), 0, lerp(a.t[1], b.t[1], f)]).filter((_, j) => j !== 1), gr = lerp(a.g, b.g, f), H = p[3] ?? height, rise = p[3] == null ? 0 : (b.p[3] - a.p[3]) / (b.s - a.s || 1), T = [tx, gr, tz], sx = path.total / n / PX * 1.06;
    const m = (x, y, z, o) => new THREE.Matrix4().set(x[0], y[0], z[0], o[0], x[1], y[1], z[1], o[1], x[2], y[2], z[2], o[2], 0, 0, 0, 1), mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
    for (const side of [1, -1]) { // vertical faces, sheared to follow the slope
      const N = [tz * side, 0, -tx * side], dir = [N[2], 0, -N[0]], along = dir[0] * T[0] + dir[2] * T[2] > 0 ? 1 : -1, x3 = mul([T[0], T[1] + rise * 0.6, T[2]], along * sx), rows = Math.max(1, Math.round((H - FOOT) / PY)), sy = (H - FOOT) / rows / PY;
      for (let q = 0; q < rows; q++) { const h = FOOT + (q + 0.5) * sy * PY, c = [p[0] + N[0] * W / 2, p[1] + h, p[2] + N[2] * W / 2], low = q === 0 && !ivy ? worn(c[0], c[2], FOOT + 0.1, H) : 0, d = bulge(c[0], c[1], c[2]) - 0.02 * low, da = bulge(c[0] + T[0] * 0.25 * along, c[1], c[2] + T[2] * 0.25 * along) - bulge(c[0] - T[0] * 0.25 * along, c[1], c[2] - T[2] * 0.25 * along), du = bulge(c[0], c[1] + 0.18, c[2]) - bulge(c[0], c[1] - 0.18, c[2]); const half = r() < 0.5 && low < 0.45 ? -1 : 1, y3 = mul(add([0, sy, 0], N, du / 0.36 * sy), half), xx = mul(add(x3, N, da / 0.5 * sx), half), z3 = norm(cross(xx, y3)), dark = lerp(0.82, 1.0, (q + 0.6) / rows) * (0.96 + 0.08 * r()); put(ivy ? 'ivySide' : low > 0.45 ? 'worn' : 'side', low > 0.45 ? 0 : Math.floor(r() * 2), m(xx, y3, z3, add(c, N, d)), tint.map((t, j) => t * dark * (1 + (r() - 0.5) * [0.07, 0.04, 0.05][j]))); }
    }
    { const c = [p[0], p[1] + H, p[2]], d = bulge(...c), flip = r() < 0.5 ? 1 : -1, slope = (ax, az, e) => (bulge(c[0] + ax * e, c[1], c[2] + az * e) - bulge(c[0] - ax * e, c[1], c[2] - az * e)) / (2 * e), x3 = mul(add(T, [0, 1, 0], slope(tx, tz, 0.24) + rise), sx * flip), y3 = mul([tz, slope(tz, -tx, W * 0.34), -tx], W / PY * flip), z3 = norm(cross(x3, y3)), up = z3[1] < 0; const young = 1.0 + 0.32 * noise3(c[0] * 2.3, 5, c[2] * 2.3); put(ivy ? 'ivyTop' : 'top', Math.floor(r() * 2), m(x3, up ? mul(y3, -1) : y3, up ? mul(z3, -1) : z3, add(c, [0, 1, 0], d)), tint.map((t, j) => t * young * [1.08, 1.03, 0.94][j] * (0.95 + 0.1 * r()))); }
    if (!ivy) put('legs', 0, m(mul(T, sx), [0, 1, 0], [-tz * W / 0.5, 0, tx * W / 0.5], p), [1, 1, 1]);
  }
  return body(path, W, height, round);
}
// Ivy grown over a hedge: overlapping sprays on the same panels, a few of them hanging loose.
export function ivyParts(A) {
  const make = (seed, top, n, size, k) => { const g = new Veg(n * 9 + 20), r = rng(seed); for (let i = 0; i < n; i++) { const x = ((i * 0.7548776662 + seed * 0.37) % 1 - 0.5) * PX, y = ((i * 0.5698402910 + seed * 0.61) % 1 - 0.5) * PY, lip = top ? smooth(0.30, 0.5, Math.abs(y / PY)) * Math.sign(y) : 0, o = norm([(r() - 0.5) * 0.85, (r() - 0.5) * 0.85 + (top ? lip * 0.9 : 0.22), 1]), s = size * (0.8 + 0.4 * r()), w = r() * TAU; g.card(A.rect('iv' + i % 3), frame([x, y, 0.012 + 0.05 * r() - 0.05 * Math.abs(lip)], cross(o, [Math.cos(w), Math.sin(w), 0]), o), { w: s, h: s, bend: 0.3, nx: k, ny: k, crown: norm([o[0] * 0.6, o[1] * 0.6 + lip * 0.5, 1]), ao: 0.70 + 0.3 * r(), sway: 0.35, phase: r(), hue: 0.10 + 0.75 * r(), flip: r() < 0.5 }); } return g; };
  const L = (seed, top) => [make(seed, top, 26, 0.225, 2), make(seed, top, 13, 0.30, 1), make(seed + 9, top, 5, 0.46, 1)]; return { side: [L(1, false), L(2, false)], top: [L(6, true), L(7, true)] };
}
