// Tools the railcars are made with: curves through measured points, skins with openings cut into them, rubber and frames that follow an opening, bent tube.
// A skin is a function S(s, y) → [x, y, z]: s runs along the car (z on the straight part), y up. Outward is to the right of travel towards +s seen from above, i.e. d/dy × d/ds.
export const { PI, sin, cos, tan, abs, min, max, sqrt, hypot, floor, round, sign, atan2 } = Math;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (p, ...q) => { const o = [p[0], p[1], p[2]]; for (let i = 0; i < q.length; i += 2) for (let k = 0; k < 3; k++) o[k] += q[i][k] * q[i + 1]; return o; }, mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
export const hash = (a, b = 0) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - floor(s); }, span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// Soft bumps of a few millimetres: sheet metal is never flat
export const wave = (a, b) => { const i = floor(a), j = floor(b), u = smooth(a - i), v = smooth(b - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };

// Curve through a table of measured values [[t, a, b, …], …] that never overshoots; t outside the table keeps the end value. Returns t → [a, b, …], or a number when there is one column.
export function table(T) {
  const n = T.length, k = T[0].length - 1, one = k === 1, H = [], M = Array.from({ length: k }, () => []);
  for (let i = 0; i < n - 1; i++) H.push(T[i + 1][0] - T[i][0]);
  for (let c = 0; c < k; c++) { const d = H.map((h, i) => (T[i + 1][c + 1] - T[i][c + 1]) / h); for (let i = 0; i < n; i++) { if (i === 0) M[c].push(d[0]); else if (i === n - 1) M[c].push(d[n - 2]); else { const p = d[i - 1], q = d[i]; if (p * q <= 0) M[c].push(0); else { const w1 = 2 * H[i] + H[i - 1], w2 = H[i] + 2 * H[i - 1]; M[c].push((w1 + w2) / (w1 / p + w2 / q)); } } } }
  const val = (t, c) => { if (t <= T[0][0]) return T[0][c + 1]; if (t >= T[n - 1][0]) return T[n - 1][c + 1]; let i = 0; while (t > T[i + 1][0]) i++; const h = H[i], u = (t - T[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * T[i][c + 1] + (u3 - 2 * u2 + u) * h * M[c][i] + (3 * u2 - 2 * u3) * T[i + 1][c + 1] + (u3 - u2) * h * M[c][i + 1]; };
  return one ? t => val(t, 0) : t => M.map((_, c) => val(t, c));
}
// Smooth curve through points (any dimension), travelled at even speed: { len, at(0..1) }. Centripetal, so that tight corners stay where they were measured.
export function track(P, { loop = false, steps = 24 } = {}) {
  const n = P.length, D = P[0].length, seg = loop ? n : n - 1, g = i => loop ? P[(i + n) % n] : i < 0 ? P[0].map((v, c) => 2 * v - P[1][c]) : i >= n ? P[n - 1].map((v, c) => 2 * v - P[n - 2][c]) : P[i];
  const kn = (a, b) => max(1e-6, hypot(...a.map((v, c) => v - b[c])) ** 0.5), K = Array.from({ length: seg }, (_, i) => { const p = [g(i - 1), g(i), g(i + 1), g(i + 2)], a = kn(p[0], p[1]), b = kn(p[1], p[2]), c = kn(p[2], p[3]); return { p, m1: p[1].map((_, k) => (p[2][k] - p[1][k]) + b * ((p[1][k] - p[0][k]) / a - (p[2][k] - p[0][k]) / (a + b))), m2: p[1].map((_, k) => (p[2][k] - p[1][k]) + b * ((p[3][k] - p[2][k]) / c - (p[3][k] - p[1][k]) / (b + c))) }; });
  const raw = t => { const i = min(seg - 1, floor(t)), u = t - i, { p, m1, m2 } = K[i], u2 = u * u, u3 = u2 * u, o = new Array(D); for (let k = 0; k < D; k++) o[k] = (2 * u3 - 3 * u2 + 1) * p[1][k] + (u3 - 2 * u2 + u) * m1[k] + (3 * u2 - 2 * u3) * p[2][k] + (u3 - u2) * m2[k]; return o; };
  const N = seg * steps, L = new Float64Array(N + 1); let q = raw(0); for (let i = 1; i <= N; i++) { const r = raw(i / steps); let d = 0; for (let k = 0; k < D; k++) d += (r[k] - q[k]) ** 2; L[i] = L[i - 1] + sqrt(d); q = r; } const len = L[N];
  return { len, at: t => { const w = clamp(t) * len; let a = 0, b = N; while (b - a > 1) { const c = (a + b) >> 1; if (L[c] <= w) a = c; else b = c; } return raw((a + (L[b] > L[a] ? (w - L[a]) / (L[b] - L[a]) : 0)) / steps); } };
}
// Polyline with rounded corners: each inner corner gets an arc of radius r. For bent tube.
export function bend(P, r, n = 4) {
  const o = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = unit(sub(P[i - 1], P[i])), b = unit(sub(P[i + 1], P[i])), c = clamp(dot(a, b), -1, 1), h = Math.acos(c) / 2, R = typeof r === 'number' ? r : r[i - 1]; if (h > 1.55 || R <= 0) { o.push(P[i]); continue; } const d = min(R / tan(h), hypot(...sub(P[i - 1], P[i])) * 0.49, hypot(...sub(P[i + 1], P[i])) * 0.49), rr = d * tan(h), m = unit(add(a, b, 1)), C = add(P[i], m, rr / sin(h)), s = add(P[i], a, d), e = add(P[i], b, d), u = unit(sub(s, C)), v = unit(sub(e, C)), w = Math.acos(clamp(dot(u, v), -1, 1)); for (let k = 0; k <= n; k++) { const t = k / n; o.push(add(C, u, rr * sin((1 - t) * w) / sin(w), v, rr * sin(t * w) / sin(w))); } }
  o.push(P[P.length - 1]); return o;
}

// Outlines of openings: closed loops [[s, y], …], counter-clockwise when s points right and y up, starting at the middle of the right side.
export function rounded(w, h, r, k = 4, at = [0, 0]) { // r: one radius, or four from the lower right corner counter-clockwise: [lr, ur, ul, ll]
  const R = (typeof r === 'number' ? [r, r, r, r] : r).map(v => min(v, w / 2 - 1e-4, h / 2 - 1e-4)), x = w / 2, y = h / 2, C = [[x - R[1], y - R[1], R[1], 0], [-x + R[2], y - R[2], R[2], 1], [-x + R[3], -y + R[3], R[3], 2], [x - R[0], -y + R[0], R[0], 3]], o = [];
  for (const [cx, cy, q, i] of C) { const n = q < 0.004 ? 0 : k; for (let j = 0; j <= n; j++) { const a = (i + (n ? j / n : 0.5)) * PI / 2; o.push(n ? [at[0] + cx + cos(a) * q, at[1] + cy + sin(a) * q] : [at[0] + cx + sign(cos(a)) * q, at[1] + cy + sign(sin(a)) * q]); } } return o.filter((p, i) => { const r = o[(i + o.length - 1) % o.length]; return hypot(p[0] - r[0], p[1] - r[1]) > 1e-3; });
}
export const stadium = (w, h, k = 5, at = [0, 0]) => rounded(w, h, h / 2, k, at);
// The same loop moved outwards by d in its own plane
export function grow(L, d) { const n = L.length, N = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = hypot(x, y) || 1; return [y / l, -x / l]; }; return L.map((p, i) => { const a = L[(i + n - 1) % n], b = L[(i + 1) % n], u = N(a, p), v = N(p, b), k = 1 + u[0] * v[0] + u[1] * v[1], m = d / max(0.3, k); return [p[0] + (u[0] + v[0]) * m, p[1] + (u[1] + v[1]) * m]; }); }
// Loop with sides split so that no edge is longer than l
export const split = (L, l) => { const o = []; L.forEach((p, i) => { const q = L[(i + 1) % L.length], n = max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / l)); for (let k = 0; k < n; k++) o.push([lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); }); return o; };

const E = 2e-3;
export const normal = (S, s, y) => { const a = S(s, y - E), b = S(s, y + E), c = S(s - E, y), d = S(s + E, y); return unit(cross(sub(b, a), sub(d, c))); };
// Vertex on a skin. `rough` bends the normal a little for dented sheet.
export function onSkin(m, S, s, y, { rough = 0, u = 0, v = 0, flip = 1, lift = 0 } = {}) {
  let p = S(s, y), n = normal(S, s, y); if (rough) { const e = 0.25; n = unit([n[0], n[1] + rough * (wave(s * 2.1 + 7, y * 2.7 + e) - wave(s * 2.1 + 7, y * 2.7 - e)), n[2] + rough * (wave(s * 2.1 + e, y * 2.7) - wave(s * 2.1 - e, y * 2.7))]); } if (lift) p = add(p, n, lift); return m.vert(p, flip < 0 ? n.map(q => -q) : n, u, v);
}
// Even sheet over the rows Y (heights, or functions of s) and the columns C of a skin. Seen from outside +s is on the left on the right-hand side of the car.
export function sheet(m, S, C, Y, o = {}) {
  const n = C.length, id = Y.map((y, j) => C.map((s, i) => onSkin(m, S, s, typeof y === 'function' ? y(s) : y, { ...o, u: i / (n - 1), v: j / (Y.length - 1) })));
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i]; if (o.flip < 0) { m.face(a, b, c); m.face(a, c, d); } else { m.face(a, c, b); m.face(a, d, c); } }
  return m;
}
// Joins two rows of vertices of equal length. A is the inner (or lower) row; the pair is wound so that the front faces the reader of a counter-clockwise loop.
export function lace(m, A, B, { loop = true, flip = false } = {}) { const n = A.length, e = loop ? n : n - 1; for (let i = 0; i < e; i++) { const j = (i + 1) % n, a = A[i], b = B[i], c = B[j], d = A[j]; if (flip) { m.face(a, c, b); m.face(a, d, c); } else { m.face(a, b, c); m.face(a, c, d); } } return m; }
// A rectangle [s0, s1] × [y0, y1] of a skin with one opening (a loop). `rings` rows between the opening and the edge. Outside is where the loop turns clockwise on the right side of the car; `flip` for the inner lining.
export function pierced(m, S, [s0, s1], [y0, y1], L, { rings = 1, flip = 1, rough = 0, ease = 1 } = {}) {
  const n = L.length, cs = L.reduce((a, p) => a + p[0], 0) / n, cy = L.reduce((a, p) => a + p[1], 0) / n;
  const out = L.map(([s, y]) => { const ds = s - cs, dy = y - cy, ts = ds > 0 ? (s1 - cs) / ds : ds < 0 ? (s0 - cs) / ds : 1e9, ty = dy > 0 ? (y1 - cy) / dy : dy < 0 ? (y0 - cy) / dy : 1e9, t = min(ts, ty); return [clamp(cs + ds * t, s0, s1), clamp(cy + dy * t, y0, y1)]; });
  for (const c of [[s1, y1], [s0, y1], [s0, y0], [s1, y0]]) { const W = (s1 - s0) / 2, H = (y1 - y0) / 2, aim = atan2((c[1] - cy) / H, (c[0] - cs) / W); let k = 0, best = 9; out.forEach((p, i) => { let d = abs(atan2((p[1] - cy) / H, (p[0] - cs) / W) - aim); d = min(d, 2 * PI - d); if (d < best) { best = d; k = i; } }); out[k] = c; }
  let prev = null; for (let r = 0; r <= rings; r++) { const t = (r / rings) ** ease, row = L.map((p, i) => { const q = out[i]; return onSkin(m, S, lerp(p[0], q[0], t), lerp(p[1], q[1], t), { rough, flip }); }); if (prev) lace(m, prev, row, { flip: flip > 0 }); prev = row; } return m;
}
// Local frames along an opening: p on the skin, n outward, o away from the opening within the skin
export function frames(S, L, { depth = 0 } = {}) {
  const n = L.length, P = L.map(([s, y]) => S(s, y)), N = L.map(([s, y]) => normal(S, s, y));
  return P.map((p, i) => { const t = unit(sub(P[(i + 1) % n], P[(i + n - 1) % n])), o = unit(cross(N[i], t)), a = L[(i + n - 1) % n], b = L[(i + 1) % n], c = L[i], u = [b[0] - a[0], b[1] - a[1]], out = [u[1], -u[0]]; void c; const probe = S(L[i][0] + out[0] * 1e-3, L[i][1] + out[1] * 1e-3), q = dot(sub(probe, p), o) < 0 ? o.map(v => -v) : o, u1 = unit(sub(p, P[(i + n - 1) % n])), u2 = unit(sub(P[(i + 1) % n], p)), k = 1 / max(0.5, sqrt(max(0, (1 + dot(u1, u2)) / 2))); return { p: depth ? add(p, N[i], -depth) : p, n: N[i], o: k > 1.03 ? q.map(v => v * k) : q }; }); // at a corner o is longer, so that strips keep their width around it
}
// Frames for a flat loop given in 3D with one normal
export function flatFrames(P, n) { const k = P.length, c = P.reduce((a, p) => add(a, p, 1 / k), [0, 0, 0]); return P.map((p, i) => { const t = unit(sub(P[(i + 1) % k], P[(i + k - 1) % k])); let o = unit(cross(n, t)); if (dot(o, sub(p, c)) < 0) o = o.map(v => -v); return { p, n, o }; }); }
// Runs a section [[a, b], …] around a loop of frames: a away from the opening, b outward. Corners sharper than `crease` get hard edges.
export function run(m, F, sec, { loop = true, crease = 0.7, flip = false, uv = null } = {}) {
  const k = sec.length, dir = []; for (let i = 0; i < k - 1; i++) { const x = sec[i + 1][0] - sec[i][0], y = sec[i + 1][1] - sec[i][1], l = hypot(x, y) || 1; dir.push([x / l, y / l]); }
  // on a counter-clockwise loop seen from outside, a section drawn from the opening (small a) outwards (large a) over the top faces outwards
  const row = (i, e) => F.map((f, j) => { const [a, b] = sec[i], nn = e.reduce((q, d) => [q[0] - d[1], q[1] + d[0]], [0, 0]), l = hypot(...nn) || 1; return m.vert(add(f.p, f.o, a, f.n, b), add([0, 0, 0], f.o, nn[0] / l, f.n, nn[1] / l), uv ? j / F.length : 0, uv ? i / (k - 1) : 0); });
  let A = row(0, [dir[0]]); for (let i = 1; i < k; i++) { const last = i === k - 1, d = dir[i - 1], e = dir[i], soft = !last && d[0] * e[0] + d[1] * e[1] > cos(crease), B = row(i, soft ? [d, e] : [d]); strip(m, F, A, B, loop, flip); A = last || soft ? B : row(i, [e]); } return m;
}
function strip(m, F, A, B, loop, flip) { const n = A.length, e = loop ? n : n - 1; let turn = 0; for (let i = 0; i < e; i++) turn += dot(cross(F[i].o, sub(F[(i + 1) % n].p, F[i].p)), F[i].n); const ccw = turn > 0; for (let i = 0; i < e; i++) { const j = (i + 1) % n, a = A[i], b = B[i], c = B[j], d = A[j]; if (ccw !== flip) { m.face(a, b, c); m.face(a, c, d); } else { m.face(a, c, b); m.face(a, d, c); } } }
// Fills a convex loop of points with one flat, slightly uneven pane
export function pane(m, P, n, { bulge = 0, flip = false } = {}) { const k = P.length, c = P.reduce((a, p) => add(a, p, 1 / k), [0, 0, 0]), o = m.vert(c, n, 0.5, 0.5), id = P.map(p => { const d = unit(sub(p, c)); return m.vert(p, bulge ? unit(add(n, d, bulge)) : n, 0, 0); }), ccw = P.reduce((s, p, i) => s + dot(cross(sub(p, c), sub(P[(i + 1) % k], c)), n), 0) > 0; for (let i = 0; i < k; i++) { const a = id[i], b = id[(i + 1) % k]; if (ccw !== flip) m.face(o, a, b); else m.face(o, b, a); } return m; }
// Rows of points of equal length joined to one smooth skin whose normals come from the points themselves. `out`: a direction (or p → direction) that tells which side is the front; `fix`: { row: [normals] } for rows whose normals are known
export function weave(m, R, { loop = false, out = [0, 1, 0], fix = {} } = {}) {
  const r = R.length, n = R[0].length, g = (q, i) => q[loop ? (i + n) % n : clamp(i, 0, n - 1)], N = R.map((q, j) => q.map((_, i) => cross(sub(g(q, i + 1), g(q, i - 1)), sub(R[min(r - 1, j + 1)][i], R[max(0, j - 1)][i])))); let s = 0; R.forEach((q, j) => q.forEach((p, i) => { s += dot(N[j][i], typeof out === 'function' ? out(p) : out); })); const k = s < 0 ? -1 : 1;
  const id = R.map((q, j) => q.map((p, i) => m.vert(p, fix[j] ? fix[j][i] : unit(N[j][i].map(v => v * k)), i / (n - 1), j / (r - 1)))), e = loop ? n : n - 1; for (let j = 0; j < r - 1; j++) for (let i = 0; i < e; i++) { const h = (i + 1) % n, a = id[j][i], b = id[j][h], c = id[j + 1][h], d = id[j + 1][i]; if (k > 0) { m.face(a, b, c); m.face(a, c, d); } else { m.face(a, c, b); m.face(a, d, c); } } return m;
}
// Bent tube through points; r may be one radius
export const pipe = (m, P, r, seg = 6, { bends = 0.05, k = 3, caps = false } = {}) => m.tube(bends ? bend(P, bends, k) : P, r, seg, { caps, up: abs(P[P.length - 1][1] - P[0][1]) > hypot(P[P.length - 1][0] - P[0][0], P[P.length - 1][2] - P[0][2]) * 2 ? [0.02, 0.01, 1] : [0, 1, 0] });
// Bent tube that does not twist: its section is turned after the plane in which the path lies
export const hose = (m, P, r, seg = 6, opt = {}) => { let n = [0, 0, 0]; for (let i = 1; i < P.length - 1; i++) n = add(n, cross(sub(P[i], P[0]), sub(P[i + 1], P[0])), 1); const l = hypot(...n), d = sub(P[P.length - 1], P[0]); return m.tube(P, r, seg, { up: l > 1e-7 ? n.map(v => v / l) : abs(d[1]) > hypot(d[0], d[2]) ? [0.02, 0.01, 1] : [0, 1, 0], ...opt }); };
// Row of round rivet heads: positions with a normal each
export function rivets(m, R, r = 0.008, h = 0.004, seg = 5) { for (const [p, n] of R) { const t = unit(cross(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), b = cross(n, t), top = m.vert(add(p, n, h), n), id = []; for (let i = 0; i < seg; i++) { const a = i / seg * 2 * PI, d = add([0, 0, 0], t, cos(a), b, sin(a)); id.push(m.vert(add(p, d, r), unit(add(d, n, 0.55)))); } for (let i = 0; i < seg; i++) m.face(top, id[i], id[(i + 1) % seg]); } return m; }
// Turns a function (x, y, z) → colour factor onto the vertices added since index `from`
export function shadeFrom(m, from, f) { for (let i = from; i < m.count; i++) { const k = f(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]); for (let c = 0; c < 3; c++) m.col[i * 4 + c] = clamp(round(m.col[i * 4 + c] * k), 0, 255); } return m; }
// Polygon with rounded corners in the plane: points in order, one radius each
export function roundPoly(P, R, k = 4) { const n = P.length, o = []; for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n], r = typeof R === 'number' ? R : R[i], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u), lv = hypot(...v); u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv; const h = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2, d = min(r / tan(h), lu * 0.49, lv * 0.49), q = d * tan(h); if (r <= 0) { o.push(p); continue; } const m = [u[0] + v[0], u[1] + v[1]], lm = hypot(...m), c = [p[0] + m[0] / lm * q / sin(h), p[1] + m[1] / lm * q / sin(h)], s = [p[0] + u[0] * d - c[0], p[1] + u[1] * d - c[1]], e = [p[0] + v[0] * d - c[0], p[1] + v[1] * d - c[1]], w = Math.acos(clamp((s[0] * e[0] + s[1] * e[1]) / (q * q), -1, 1)); for (let j = 0; j <= k; j++) { const t = j / k; o.push([c[0] + (s[0] * sin((1 - t) * w) + e[0] * sin(t * w)) / sin(w), c[1] + (s[1] * sin((1 - t) * w) + e[1] * sin(t * w)) / sin(w)]); } } return o; }
// Disc or dome with its axis along a direction: profile [[radius, along the axis], …] from the outer rim to the middle
export function round3(m, at, axis, prof, seg = 16, { squash = 1 } = {}) { const n = unit(axis), t = unit(cross(abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b = cross(n, t), k = prof.length, dn = prof.map((p, i) => { const a = prof[max(0, i - 1)], c = prof[min(k - 1, i + 1)], dr = c[0] - a[0], dz = c[1] - a[1], l = hypot(dr, dz) || 1; return [dz / l, -dr / l]; }); let prev = null; prof.forEach(([r, z], i) => { const row = r < 1e-6 ? [m.vert(add(at, n, z), n, 0.5, 0.5)] : Array.from({ length: seg }, (_, j) => { const a = j / seg * 2 * PI, d = add([0, 0, 0], t, cos(a), b, sin(a) * squash); return m.vert(add(at, d, r, n, z), unit(add([0, 0, 0], d, dn[i][0], n, dn[i][1])), 0.5 + cos(a) * r / (prof[0][0] * 2), 0.5 + sin(a) * r / (prof[0][0] * 2)); }); if (prev && (r !== prof[i - 1][0] || z !== prof[i - 1][1])) for (let j = 0; j < seg; j++) { if (prev.length === 1) { if (row.length > 1) m.face(prev[0], row[(j + 1) % seg], row[j]); continue; } const a = prev[j], c = prev[(j + 1) % seg]; if (row.length === 1) m.face(a, c, row[0]); else { const d = row[(j + 1) % seg], e = row[j]; m.face(a, c, d); m.face(a, d, e); } } prev = row; }); return m; }
// Box with softened edges for 44 triangles: flat faces, edge strips whose normals turn from one face to the next, corner triangles
export function brick(m, w, h, d, { at = [0, 0, 0], bevel = 0 } = {}) {
  if (!bevel) return m.box(w, h, d, { at }); const H = [w / 2, h / 2, d / 2], b = min(bevel, H[0] * 0.95, H[1] * 0.95, H[2] * 0.95), id = {}, key = (k, s) => k * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0), S = [-1, 1];
  for (let k = 0; k < 3; k++) for (const x of S) for (const y of S) for (const z of S) { const s = [x, y, z], n = [0, 0, 0]; n[k] = s[k]; id[key(k, s)] = m.vert([0, 1, 2].map(a => at[a] + s[a] * (H[a] - (a === k ? 0 : b))), n); }
  const put = (a, b_, c, f) => (f ? m.face(a, b_, c) : m.face(a, c, b_)), v = (k, i, j, s, p, q) => { const o = [0, 0, 0]; o[k] = s; o[i] = p; o[j] = q; return o; };
  for (let k = 0; k < 3; k++) { const i = (k + 1) % 3, j = (k + 2) % 3; for (const s of S) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, r]) => id[key(k, v(k, i, j, s, p, r))]); put(q[0], q[1], q[2], s > 0); put(q[0], q[2], q[3], s > 0); } for (const p of S) for (const r of S) { const a0 = id[key(i, v(k, i, j, -1, p, r))], a1 = id[key(i, v(k, i, j, 1, p, r))], b0 = id[key(j, v(k, i, j, -1, p, r))], b1 = id[key(j, v(k, i, j, 1, p, r))], f = p * r > 0; put(a0, a1, b1, !f); put(a0, b1, b0, !f); } }
  for (const x of S) for (const y of S) for (const z of S) { const s = [x, y, z]; put(id[key(0, s)], id[key(1, s)], id[key(2, s)], x * y * z > 0); } return m;
}
// Grid over a surface fn(u, v) → point whose normals come from the function itself, which must also be defined a little beyond the edges. The front is where d/du × d/dv points; `flip` turns it. `skip(i, j)` leaves cells out.
export function surf(m, fn, U, V, { flip = false, eu = 2e-3, ev = 2e-3, lift = 0, dent = 0, skip = null } = {}) {
  const nu = U.length - 1, nv = V.length - 1, way = ((U[nu] < U[0]) !== (V[nv] < V[0])) !== flip, id = V.map((v, j) => U.map((u, i) => { let p = fn(u, v), n = unit(cross(sub(fn(u + eu, v), fn(u - eu, v)), sub(fn(u, v + ev), fn(u, v - ev)))); if (way) n = n.map(q => -q); if (dent) n = unit([n[0] + dent * wave(p[2] * 2.3 + 11, p[1] * 2.9), n[1] + dent * wave(p[2] * 2.3 + p[0] + 5, p[1] * 2.9 + 3), n[2] + dent * wave(p[0] * 2.3 + 2, p[1] * 2.9 + 9)]); if (lift) p = add(p, n, lift); return m.vert(p, n, (u - U[0]) / (U[nu] - U[0]), (v - V[0]) / (V[nv] - V[0])); }));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (skip?.(i, j)) continue; const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], d = id[j + 1][i]; if (flip) { m.face(a, c, b); m.face(a, d, c); } else { m.face(a, b, c); m.face(a, c, d); } } return m;
}
// A flat piece on a wall that looks towards +x: front with bevelled edges and four sides, no back (18 triangles). h along y, w along z
export function pad(m, d, h, w, { at = [0, 0, 0], bevel = 0.004 } = {}) { const [X, Y, Z] = at, x = X + d / 2, y = h / 2, z = w / 2, b = bevel, P = (p, k) => [X + p[0], Y + p[1] * (y - k), Z + p[2] * (z - k)], C = [[-1, 1], [-1, -1], [1, -1], [1, 1]], q = (d, k) => C.map(([a, c]) => P([d, a, c], k)), A = q(d / 2, b), B = q(d / 2 - b, 0), E = q(-d / 2, 0); void x; m.quad(...A, [1, 0, 0]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, n = [[0, -1, 0], [0, 0, -1], [0, 1, 0], [0, 0, 1]][i]; m.quad(B[i], B[j], A[j], A[i], unit([1, n[1], n[2]])); m.quad(E[i], E[j], B[j], B[i], n); } return m; }
// Puts a finished mesh into another one, turned and moved as a whole (no scale, no mirror). Does the work of the kit's `add` in a fifth of the time, which counts because every vertex of a car passes through here
export function join(m, o, M) { const e = M ? M.elements : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], P = o.pos, N = o.nor, p = m.pos, n = m.nor, b = p.length / 3; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], u = N[i], v = N[i + 1], w = N[i + 2]; p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); n.push(e[0] * u + e[4] * v + e[8] * w, e[1] * u + e[5] * v + e[9] * w, e[2] * u + e[6] * v + e[10] * w); }
  for (const k of ['col', 'mat', 'uv']) { const A = m[k], B = o[k]; for (let i = 0; i < B.length; i++) A.push(B[i]); } for (let i = 0; i < o.idx.length; i++) m.idx.push(o.idx[i] + b); return m; }
