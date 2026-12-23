// Small numeric helpers for the garden: seeded randomness, vectors as plain arrays, affine maps, profiles and polygons.
export const TAU = Math.PI * 2, GOLD = 2.399963229728653;
export function rng(seed = 1) { let s = Math.imul(seed | 0, 7919) + 13 | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// Value noise on the CPU, matching nothing on the GPU: only used to place and shape things.
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise2(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b); }
export const noise3 = (x, y, z) => (noise2(x + 7.3 * Math.floor(z), y - 3.1 * Math.floor(z)) * (1 - (z - Math.floor(z))) + noise2(x + 7.3 * Math.floor(z + 1), y - 3.1 * Math.floor(z + 1)) * (z - Math.floor(z)));

// Affine maps are 12 numbers: x, y and z columns, then the origin.
export const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
export function mul(a, b) { const o = new Array(12); for (let c = 0; c < 4; c++) { const x = b[c * 3], y = b[c * 3 + 1], z = b[c * 3 + 2], w = c === 3 ? 1 : 0; for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * x + a[3 + r] * y + a[6 + r] * z + a[9 + r] * w; } return o; }
// Rotation in YXZ order (yaw, then pitch, then roll about the piece's own axis), as in the kit.
export function put(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]), [a, b, c] = typeof s === 'number' ? [s, s, s] : s;
  return [(cy * cz + sy * sx * sz) * a, cx * sz * a, (-sy * cz + cy * sx * sz) * a, (-cy * sz + sy * sx * cz) * b, cx * cz * b, (sy * sz + cy * sx * cz) * b, sy * cx * c, -sx * c, cy * cx * c, p[0], p[1], p[2]];
}
// Lean by `tilt` towards +z, then turn by `a` in the plane: how petals and leaves sit around a stem that points at the viewer.
export function fan(a, tilt = 0, p = [0, 0, 0], s = 1) { const c = Math.cos(a) * s, q = Math.sin(a) * s, ct = Math.cos(tilt), st = Math.sin(tilt); return [c, q, 0, -q * ct, c * ct, st * s, q * st, -c * st, ct * s, p[0], p[1], p[2]]; }
// Frame with y along `up` and z as close to `face` as it can be.
export function frame(p, up, face, s = 1, roll = 0) {
  const y = norm(up); let x = cross(y, face); if (len(x) < 1e-5) x = cross(y, Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); x = norm(x); let z = cross(x, y);
  if (roll) { const c = Math.cos(roll), q = Math.sin(roll), X = x; x = add([X[0] * c, X[1] * c, X[2] * c], z, -q); z = add([z[0] * c, z[1] * c, z[2] * c], X, q); }
  return [x[0] * s, x[1] * s, x[2] * s, y[0] * s, y[1] * s, y[2] * s, z[0] * s, z[1] * s, z[2] * s, p[0], p[1], p[2]];
}
export const apply = (m, p) => [m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10], m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]];

// Smooth curve through [x, y] control points, used for leaf outlines and pot profiles.
export function profile(pts) {
  const n = pts.length, m = []; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; m.push((b[1] - a[1]) / ((b[0] - a[0]) || 1)); }
  return x => { let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++; const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = x1 - x0, t = clamp((x - x0) / h), t2 = t * t, t3 = t2 * t; return Math.max(0, (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * m[i + 1]); };
}

// Polygons are [[x, z], ...].
export function area(p) { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
export function inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
// Distance to the outline, positive inside, with the nearest edge and the inward direction there. s: 1 or -1 if the side is known already.
export function edge(p, x, z, s = inside(p, x, z) ? 1 : -1) {
  let best = 1e18, e = 0, qx = 0, qz = 0; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)), ex = a[0] + dx * t, ez = a[1] + dz * t, d = (x - ex) * (x - ex) + (z - ez) * (z - ez); if (d < best) { best = d; e = i; qx = ex; qz = ez; } }
  const d = Math.sqrt(best); return { d: d * s, e, n: d > 1e-6 ? [(x - qx) / d * s, (z - qz) / d * s] : [0, 0], q: [qx, qz] };
}
// The same outline with fewer points: leaves out every one that lies within tol of the line past it.
export function slim(p, tol = 0.015) { const out = [p[0]], n = p.length; let a = 0; for (let i = 1; i < n; i++) { const u = p[a], v = p[(i + 1) % n], x = v[0] - u[0], z = v[1] - u[1], l = Math.hypot(x, z) || 1; let off = 0; for (let k = a + 1; k <= i; k++) off = Math.max(off, Math.abs((p[k][0] - u[0]) * z - (p[k][1] - u[1]) * x) / l); if (off > tol) { out.push(p[i]); a = i; } } return out; }
// Even spacing along a polyline of 2 or 3 numbers per point. Returns points with their distance along it.
export function resample(pts, step, closed = false) {
  const P = closed ? [...pts, pts[0]] : pts, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(...P[i].map((x, k) => x - P[i - 1][k]))); const total = L.at(-1), n = Math.max(1, Math.round(total / step)), out = []; let k = 0;
  for (let i = 0; i <= n - (closed ? 1 : 0); i++) { const s = total * i / n; while (k < P.length - 2 && L[k + 1] < s) k++; const t = clamp((s - L[k]) / (L[k + 1] - L[k] || 1)); out.push({ p: P[k].map((x, q) => lerp(x, P[k + 1][q], t)), s }); } return { points: out, total, step: total / n };
}
// Move an outline inwards by `d` (positive), rounding what would cross.
export function inset(p, d) { const s = area(p) > 0 ? 1 : -1, n = p.length; return p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], e = (u, v) => { const x = v[0] - u[0], z = v[1] - u[1], l = Math.hypot(x, z) || 1; return [-z / l * s, x / l * s]; }, n1 = e(a, q), n2 = e(q, b), k = 1 + n1[0] * n2[0] + n1[1] * n2[1], m = Math.min(1.6, 1 / Math.max(0.35, k)); return [q[0] + (n1[0] + n2[0]) * m * d, q[1] + (n1[1] + n2[1]) * m * d]; }); }
