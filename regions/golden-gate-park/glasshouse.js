import * as THREE from 'three';
import { hex, shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain, win } from '../../src/world/assets/landmarks/styles.js';
import { pierce, ribbon } from '../../src/world/assets/landmarks/kit.js';

// Tools for a Victorian glasshouse: curved roofs of whitewashed panes between bars and ribs, walls of tall arched lights, lattices, cut-out cresting and scrolls.
// Everything is written in the building's own axes (x along the house, z towards its front, y above the sea), may be mirrored, and is moved to its place at the end by settle().

// Whitewashed glass: v counts the rows of panes, and the shader draws the dark line where one pane laps over the next, as fine as the distance asks for. The bars between the panes are made of triangles.
plain('cfPane', 'concrete', { joint: [1, 2, 0.085, 0.62], weather: [0.045, 0.03, 0.05, 0] });
// The tall lights of the walls: u counts the lights, a dark seam on both sides of every bar.
plain('cfLight', 'concrete', { joint: [1, 0, 0.19, 0.46], weather: [0.045, 0.05, 0.04, 0] });
plain('cfWood', 'concrete', { weather: [0.035, 0.05, 0.03, 0] });
// Clear glass with the plants behind it, and the coloured glass of the friezes.
win('cfClear', { cell: [0.4, 1], open: [0, 0, 1, 1], depth: 0.004, bar: [0, 0], glass: '#59655b', shine: 0.11, frame: '#d9d6cc', blinds: 0, lit: 0.9, tilt: 0.01, rough: 0.07, kind: 'metal', weather: [0, 0, 0, 0] });
plain('cfStain', 'glass');

export const WHITE = 0xdad7ce, GLASS = 0xcdd2d3, BRICK = 0x6c4a42, LEAD = 0x9a9b98;
const h2 = (a, b, c = 0) => { let n = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 31, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const chance = h2;

// ---- the whole mesh: mirrored, moved ----
// Copies what was written since corner n0 and index m0 to the other side of x = 0.
export function mirror(G, n0 = 0, m0 = 0) {
  const n1 = G.n, m1 = G.m, d = n1 - n0; while (G.cap < n1 + d) G.grow(G.cap * 2); while (G.icap < 2 * m1 - m0) G.growI(G.icap * 2); const { P, N, U, K, S, I } = G;
  for (let i = n0; i < n1; i++) { const j = i + d; P[j * 3] = -P[i * 3]; P[j * 3 + 1] = P[i * 3 + 1]; P[j * 3 + 2] = P[i * 3 + 2]; N[j] = ((N[i] & 0xffffff00) | (-(N[i] << 24 >> 24) & 255)) >>> 0; U[j * 2] = U[i * 2]; U[j * 2 + 1] = U[i * 2 + 1]; K[j] = K[i]; S[j] = S[i]; }
  for (let k = m0; k < m1; k += 3) { const q = m1 + k - m0; I[q] = I[k] + d; I[q + 1] = I[k + 2] + d; I[q + 2] = I[k + 1] + d; } G.n = n1 + d; G.m = 2 * m1 - m0; return G;
}
// From the building's axes to the world: origin X, Z and turn (radians, counter-clockwise seen from above).
export function settle(G, X, Z, turn) {
  const c = Math.cos(turn), s = Math.sin(turn), { P, N } = G; for (let i = 0; i < G.n; i++) { const x = P[i * 3], z = P[i * 3 + 2], n = N[i], a = n << 24 >> 24, b = n << 8 >> 24; P[i * 3] = X + x * c + z * s; P[i * 3 + 2] = Z - x * s + z * c; N[i] = ((n & 0xff00ff00) | (Math.round(a * c + b * s) & 255) | ((Math.round(-a * s + b * c) & 255) << 16)) >>> 0; } return G;
}

// ---- curves ----
// n + 1 points at equal steps along a smooth curve through P.
export function steps(P, n) {
  const Q = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, u = t * t, w = u * t; Q.push([0, 1].map(e => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * w))); } } Q.push(P.at(-1));
  const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); let j = 0;
  return Array.from({ length: n + 1 }, (_, i) => { const s = L.at(-1) * i / n; while (j + 2 < L.length && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j] || 1); return [Q[j][0] + (Q[j + 1][0] - Q[j][0]) * t, Q[j][1] + (Q[j + 1][1] - Q[j][1]) * t]; });
}
// Height of a profile [[z, y], …] at z.
export const height = (R, z) => { for (let i = 0; i + 1 < R.length; i++) { const [a, p] = R[i], [b, q] = R[i + 1]; if ((z - a) * (z - b) <= 0) return p + (q - p) * (z - a) / (b - a || 1); } return Math.abs(z - R[0][0]) < Math.abs(z - R.at(-1)[0]) ? R[0][1] : R.at(-1)[1]; };

// ---- curved roofs ----
const clip = (P, f) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], p = f(a), q = f(b); if (p >= 0) out.push(a); if (p * q < 0) { const t = p / (p - q); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; };
// A curved face in the writer's frame: R = [[z, y], …] from the eave up, between the lines x = a(z) and x = b(z); panes pw wide counted from xr. near: every pane by itself, a little out of line and of its own tone.
export function glass(G, R, a, b, { pw = 0.383, xr = 0, near = true, col = GLASS, rough = 0.24, seed = 0, ex = 0, skip = null } = {}) {
  G.use(col, { sty: STY.cfPane, rough, seed, ex }); for (let j = 0; j + 1 < R.length; j++) {
    const [z0, y0] = R[j], [z1, y1] = R[j + 1], l = Math.hypot(z1 - z0, y1 - y0), ny = (z0 - z1) / l, nz = (y1 - y0) / l, a0 = a(z0), a1 = a(z1), b0 = b(z0), b1 = b(z1), U = x => (x - xr) / pw;
    if (!near) { if (b0 - a0 > 1e-3 || b1 - a1 > 1e-3) G.quad8(a0, y0, z0, b0, y0, z0, b1, y1, z1, a1, y1, z1, U(a0), 2 * j, U(b0), 2 * j, U(b1), 2 * j + 2, U(a1), 2 * j + 2); continue; }
    const lo = Math.min(a0, a1), hi = Math.max(b0, b1); for (let i = Math.floor((lo - xr) / pw + 1e-6); xr + i * pw < hi - 1e-6; i++) {
      const x0 = xr + i * pw, x1 = x0 + pw; if (skip?.((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)) continue; let P = [[x0, 0], [x1, 0], [x1, 1], [x0, 1]]; if (x0 < Math.max(a0, a1)) P = clip(P, ([x, t]) => x - a0 - (a1 - a0) * t); if (x1 > Math.min(b0, b1)) P = clip(P, ([x, t]) => b0 + (b1 - b0) * t - x); if (P.length < 3) continue;
      const k = 0.985 + (h2(i, j, seed) - 0.5) * 0.075, tx = (h2(i, j, seed + 50) - 0.5) * 0.026, ty = (h2(i, j, seed + 90) - 0.5) * 0.026, C = [hex(shade(col, k * 0.955), rough), hex(shade(col, Math.min(1.06, k * 1.012)), rough)], o = G.n;
      for (const [x, t] of P) { G.C = C[t > 0.5 ? 1 : 0]; G.v(x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, tx, ny + ty * nz, nz - ty * ny, U(x), 2 * (j + t)); } for (let q = 1; q + 1 < P.length; q++) G.t(o, o + q, o + q + 1); } }
}
// The pieces of the curve at x that lie on such a face: [z, y, z', y', ny, nz].
const track = (R, a, b, x) => { const S = []; for (let j = 0; j + 1 < R.length; j++) { const [z0, y0] = R[j], [z1, y1] = R[j + 1]; let t0 = 0, t1 = 1; for (const [p, q] of [[x - a(z0), x - a(z1)], [b(z0) - x, b(z1) - x]]) { if (p < 0 && q < 0) t1 = -1; else if (p < 0) t0 = Math.max(t0, p / (p - q)); else if (q < 0) t1 = Math.min(t1, p / (p - q)); } if (t1 - t0 < 0.02) continue; const l = Math.hypot(z1 - z0, y1 - y0), Z = t => z0 + (z1 - z0) * t, Y = t => y0 + (y1 - y0) * t; S.push([Z(t0), Y(t0), Z(t1), Y(t1), (z0 - z1) / l, (y1 - y0) / l]); } return S; };
// Bars between the panes, each with a ridge along its middle; every `major`-th line is left to a rib.
export function bars(G, R, a, b, { pw = 0.383, xr = 0, major = 0, first = 0, w = 0.014, h = 0.012, skip = null } = {}) {
  const lo = Math.min(a(R[0][0]), a(R.at(-1)[0])), hi = Math.max(b(R[0][0]), b(R.at(-1)[0])); for (let i = Math.ceil((lo - xr) / pw - 1e-6); xr + i * pw < hi; i++) { if (major && (i - first) % major === 0) continue; const x = xr + i * pw; for (const [z0, y0, z1, y1, ny, nz] of track(R, a, b, x)) { if (skip?.(x, (y0 + y1) / 2, (z0 + z1) / 2)) continue; const Y = ny * h, Z = nz * h; G.quad(x - w, y0, z0, x, y0 + Y, z0 + Z, x, y1 + Y, z1 + Z, x - w, y1, z1); G.quad(x, y0 + Y, z0 + Z, x + w, y0, z0, x + w, y1, z1, x, y1 + Y, z1 + Z); } }
}
// A rib w wide standing h over the glass along points [x, y, z, nx, ny, nz].
export function rib(G, P, w, h, foot = 0.02) {
  const m = P.length, L = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = p.slice(3); let s = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]]; const l = Math.hypot(...s) || 1; s = s.map(q => q / l * w / 2); return [[-1, -foot], [-1, h], [1, h], [1, -foot]].map(([e, u]) => [p[0] + s[0] * e + n[0] * u, p[1] + s[1] * e + n[1] * u, p[2] + s[2] * e + n[2] * u]); });
  for (let i = 0; i + 1 < m; i++) for (let k = 0; k < 3; k++) G.quad(...L[i][k], ...L[i][k + 1], ...L[i + 1][k + 1], ...L[i + 1][k]);
  G.quad(...L[0][0], ...L[0][3], ...L[0][2], ...L[0][1]);
}
// Points for a rib at x on a face, and along the edge x = k z where two faces meet.
export const straight = (R, x, a = () => -1e9, b = () => 1e9) => { const S = track(R, a, b, x), P = []; S.forEach(([z0, y0, z1, y1, ny, nz], i) => { const p = S[i - 1]; let n = p ? [(p[4] + ny) / 2, (p[5] + nz) / 2] : [ny, nz]; P.push([x, y0, z0, 0, ...n]); if (i === S.length - 1) P.push([x, y1, z1, 0, ny, nz]); }); return P; };
export const edge = (R, k, x0 = 0) => { const q = Math.hypot(1, k), N = R.slice(1).map(([z1, y1], j) => { const dr = (z1 - R[j][0]) * q, dy = y1 - R[j][1], l = Math.hypot(dr, dy); return [dy / l, -dr / l]; }); return R.map(([z, y], j) => { const a = N[Math.max(0, j - 1)], b = N[Math.min(N.length - 1, j)], r = (a[0] + b[0]) / 2, u = (a[1] + b[1]) / 2; return [x0 + k * z, y, z, r * k / q, u, r / q]; }); };

// ---- walls ----
const boxf = (G, x0, y0, z0, x1, y1, z1, skip = 'k') => G.box(x0, y0, z0, x1, y1, z1, skip);
// Wall of tall lights with arched heads in the plane z = 0, glass d behind it. cross: heights of the glazing bars that run across. pane: 'white' or 'clear'. low(x): where the lights end below (for walls that stand on a roof).
export function lights(G, W, x0, x1, n, sill, top, { cross = [], near = true, clear = false, rise = 0.115, t = 0.036, d = 0.045, z = 0, seed = 0, ex = 0, low = null, seg = 6 } = {}) {
  const pw = (x1 - x0) / n, g = z - d, floor = x => Math.max(sill, low ? low(x) : -1e9);
  if (!near) { if (clear) { G.use(GLASS, { sty: STY.cfClear, rough: 0.2, seed, ex }); G.quad(x0, sill, z - 0.01, x1, sill, z - 0.01, x1, top, z - 0.01, x0, top, z - 0.01, 0, 0, n, cross.length + 1); G.use(WHITE, { sty: STY.cfWood, rough: 0.6 }); for (let i = 0; i <= n; i += 2) boxf(G, x0 + i * pw - 0.03, sill, z - 0.01, x0 + i * pw + 0.03, top, z); return; } G.use(shade(GLASS, 1.03), { sty: STY.cfLight, rough: 0.3, seed, ex }); G.quad8(x0, floor(x0), z - 0.01, x1, floor(x1), z - 0.01, x1, top, z - 0.01, x0, top, z - 0.01, 0, 0, n, 0, n, 1, 0, 1); return; }
  const Y = [sill, ...cross, top]; for (let i = 0; i < n; i++) for (let j = 0; j + 1 < Y.length; j++) { const a = x0 + i * pw, b = a + pw, la = Math.max(Y[j], floor(a)), lb = Math.max(Y[j], floor(b)), u = Y[j + 1]; if (la >= u && lb >= u) continue;
    if (clear) { G.use(GLASS, { sty: STY.cfClear, rough: 0.2, seed: seed + i, ex }); G.quad(a, la, g, b, lb, g, b, u, g, a, u, g, 0, 0, 1, 1); } else { const k = 0.985 + (h2(i, j, seed + 7) - 0.5) * 0.06; G.use(shade(GLASS, k), { sty: STY.cfLight, rough: 0.24, seed, ex }); G.quad8(a, Math.min(la, u), g, b, Math.min(lb, u), g, b, u, g, a, u, g, 0, 0, 1, 0, 1, 1, 0, 1); } }
  W.use(WHITE, { sty: STY.cfWood, rough: 0.6 }); for (let i = 1; i < n; i++) { const x = x0 + i * pw; W.box(x - t / 2, floor(x), g, x + t / 2, top - rise, z - 0.006, 'kbt'); } for (const y of cross) { let a = x0, b = x1; if (low) { while (a < b && low(a) > y) a += 0.05; while (b > a && low(b) > y) b -= 0.05; } if (b - a > 0.1) W.box(a, y - 0.014, g, b, y + 0.014, z - 0.02, 'klr'); }
  pierce(W, x0, x1, top - rise - 0.05, top + 0.06, z - 0.008, Array.from({ length: n }, (_, i) => ({ x: x0 + (i + 0.5) * pw, w: pw - t, sill: top - rise - 0.05, spring: top - rise, rise, point: 0, seg })), { depth: d - 0.008 });
}
// Low wall of n panels with three blind arches each, white boards, in the plane z = 0; the arches go into the writer S of the ornaments.
export function dado(W, S, x0, x1, y0, y1, n, { near = true, arches = 3, z = 0 } = {}) {
  const w = (x1 - x0) / n, q = (g, k, d) => { g.use(shade(WHITE, k), { sty: STY.cfWood, rough: 0.62 }); g.quad(x0, y0, z - d, x1, y0, z - d, x1, y1, z - d, x0, y1, z - d, x0, y0, x1, y1); }; q(W, near ? 0.93 : 0.95, near ? 0.028 : 0); if (!near) return;
  S.use(WHITE, { sty: STY.cfWood, rough: 0.6 }); const holes = []; for (let i = 0; i < n; i++) { const a = x0 + i * w + 0.075, p = (w - 0.15) / arches; for (let k = 0; k < arches; k++) holes.push({ x: a + (k + 0.5) * p, w: p - 0.04, sill: y0 + 0.055, spring: y1 - 0.175, rise: 0.12, point: 0, seg: 6 }); } pierce(S, x0, x1, y0, y1, z, holes, { depth: 0.027 });
  for (let i = 0; i <= n; i++) { const x = x0 + i * w; S.box(Math.max(x0, x - 0.045), y0, z, Math.min(x1, x + 0.045), y1, z + 0.022, 'kb'); }
}
// Frieze of coloured glass behind crossed laths, n panels from x0 to x1.
const STAIN = [0x4a1216, 0x14361f, 0x141f45, 0x5c3a10, 0x3c0f1c, 0x101a30];
export function frieze(G, W, x0, x1, y0, y1, n, { near = true, z = 0, seed = 0, ex = 0, xs = 3, post = 0.09 } = {}) {
  const w = (x1 - x0) / n, r = 0.05; if (!near) { G.use(0x5d5350, { sty: STY.cfWood, rough: 0.5, seed, ex }); for (let i = 0; i < n; i++) { const a = x0 + i * w + post / 2, b = a + w - post; G.quad(a, y0 + r, z - 0.012, b, y0 + r, z - 0.012, b, y1 - r, z - 0.012, a, y1 - r, z - 0.012, a, y0, b, y1); } W.use(WHITE, { sty: STY.cfWood, rough: 0.6 }); W.quad(x0, y0, z - 0.03, x1, y0, z - 0.03, x1, y1, z - 0.03, x0, y1, z - 0.03, x0, y0, x1, y1); return; }
  W.use(WHITE, { sty: STY.cfWood, rough: 0.6 }); pierce(W, x0, x1, y0, y1, z, Array.from({ length: n }, (_, i) => ({ x: x0 + (i + 0.5) * w, w: w - post, sill: y0 + r, spring: y1 - r, rise: 0 })), { depth: 0.06 });
  for (let i = 0; i < n; i++) { const a = x0 + i * w + post / 2, b = a + w - post, q = (b - a) / xs, l = y0 + r, u = y1 - r, m = (l + u) / 2; for (let k = 0; k < xs; k++) { const p = a + k * q, c = p + q / 2, e = p + q, pick = s => G.use(STAIN[Math.floor(h2(i * 8 + s, seed) * 6)], { sty: STY.cfStain, rough: 0.08, seed, ex }); const g = z - 0.05;
    pick(k); G.tri(p, l, g, c, m, g, p, u, g); pick(k + 1); G.tri(e, u, g, c, m, g, e, l, g); pick(k + 10); G.tri(p, l, g, e, l, g, c, m, g); pick(k + 20); G.tri(p, u, g, c, m, g, e, u, g); W.use(WHITE, { sty: STY.cfWood, rough: 0.6 });
    for (const [ya, yb] of [[l, u], [u, l]]) { const L = Math.hypot(q, yb - ya), nx = -(yb - ya) / L * 0.013, ny = q / L * 0.013, f = z - 0.018 - (ya > yb ? 0.006 : 0); W.quad(p - nx, ya - ny, f, e - nx, yb - ny, f, e + nx, yb + ny, f, p + nx, ya + ny, f); W.quad(p + nx, ya + ny, f, e + nx, yb + ny, f, e + nx, yb + ny, g, p + nx, ya + ny, g); W.quad(p - nx, ya - ny, g, e - nx, yb - ny, g, e - nx, yb - ny, f, p - nx, ya - ny, f); } } }
}

// ---- what is cut out of boards ----
const cut = new Map(), turn = P => P.reduce((s, [a, b], i) => { const [c, d] = P[(i + 1) % P.length]; return s + a * d - b * c; }, 0), bend = (P, f) => Object.assign(P.map(f), { h: P.h?.map(q => q.map(f)) }), holed = (P, ...h) => Object.assign(P, { h });
// A board with the outline P = [[x, y], …] (hollows allowed, holes in P.h) between z0 and z1, all sides drawn.
export function board(G, P, z0, z1, { x = 0, y = 0, k = 1, flip = 1, back = true } = {}) {
  let T = cut.get(P); if (!T) { if (turn(P) < 0) P.reverse(); const H = P.h ?? []; for (const q of H) if (turn(q) > 0) q.reverse(); const A = [...P, ...H.flat()], v = q => q.map(([a, b]) => new THREE.Vector2(a, b)); T = THREE.ShapeUtils.triangulateShape(v(P), H.map(v)).map(([a, b, c]) => (A[b][0] - A[a][0]) * (A[c][1] - A[a][1]) - (A[b][1] - A[a][1]) * (A[c][0] - A[a][0]) > 0 ? [a, b, c] : [a, c, b]); cut.set(P, T); }
  const at = ([a, b]) => [x + a * k * flip, y + b * k], rings = [P, ...(P.h ?? [])].map(q => q.map(at)), Q = rings.flat(), face = (z, s) => { const o = G.n; for (const [a, b] of Q) G.v(a, b, z, 0, 0, s, a, b); for (const [a, b, c] of T) s * flip > 0 ? G.t(o + a, o + b, o + c) : G.t(o + a, o + c, o + b); }; face(z1, 1); if (back) face(z0, -1);
  for (const q of rings) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; flip > 0 ? G.quad(a[0], a[1], z1, a[0], a[1], z0, b[0], b[1], z0, b[0], b[1], z1) : G.quad(b[0], b[1], z1, b[0], b[1], z0, a[0], a[1], z0, a[0], a[1], z1); }
}
const both = R => [...R, ...R.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // right half of an outline from the foot to the tip, and its mirror image
// Cresting along x on a ridge at height y: a row of spear leaves, each between two curled lobes, on a board.
const LEAF = both([[0.5, -0.03], [0.5, 0.055], [0.34, 0.08], [0.2, 0.17], [0.22, 0.215], [0.29, 0.195], [0.385, 0.28], [0.32, 0.37], [0.17, 0.39], [0.105, 0.68], [0, 0.785]]);
export function crest(G, x0, x1, y, { near = true, unit = 0.32, t = 0.04, z = 0, k = 1 } = {}) {
  G.use(WHITE, { sty: STY.cfWood, rough: 0.6 }); G.box(x0, y - 0.08, z - 0.045, x1, y + 0.03, z + 0.045, 'b'); if (near) G.box(x0, y + 0.03, z - 0.06, x1, y + 0.05, z + 0.06, ''); const n = Math.max(1, Math.round((x1 - x0) / unit)), u = (x1 - x0) / n; if (!near) { G.box(x0, y + 0.03, z - t / 2, x1, y + 0.05 + 0.115 * k, z + t / 2, 'b'); return; }
  for (let i = 0; i < n; i++) board(G, LEAF, z - t / 2, z + t / 2, { x: x0 + (i + 0.5) * u, y: y + 0.05, k: u });
}
// The curled feathers at the end of a ridge, seen from the side (x outwards), in metres; traced like the other boards from close photographs.
export const SHELL = holed([[0.047, 0.000], [0.016, 0.033], [0.036, 0.068], [0.042, 0.096], [0.033, 0.129], [0.011, 0.164], [-0.016, 0.205], [-0.027, 0.238], [-0.030, 0.274], [-0.022, 0.296], [-0.003, 0.304], [0.019, 0.301], [0.014, 0.318], [-0.003, 0.334], [-0.025, 0.340], [-0.052, 0.332], [-0.074, 0.318], [-0.090, 0.296], [-0.099, 0.277], [-0.118, 0.285], [-0.137, 0.288], [-0.159, 0.279], [-0.175, 0.263], [-0.184, 0.238], [-0.205, 0.238], [-0.225, 0.230], [-0.238, 0.208], [-0.241, 0.181], [-0.238, 0.171], [-0.263, 0.164], [-0.277, 0.148], [-0.279, 0.126], [-0.268, 0.099], [-0.249, 0.079], [-0.219, 0.063], [-0.192, 0.058], [-0.167, 0.074], [-0.178, 0.055], [-0.178, 0.036], [-0.200, 0.022], [-0.219, 0.000]], [[-0.112, 0.225], [-0.110, 0.241], [-0.101, 0.245], [-0.093, 0.236], [-0.085, 0.205], [-0.077, 0.181], [-0.052, 0.153], [-0.088, 0.189], [-0.107, 0.211]], [[-0.185, 0.195], [-0.178, 0.205], [-0.170, 0.203], [-0.156, 0.181], [-0.137, 0.159], [-0.085, 0.132], [-0.142, 0.153], [-0.173, 0.175]], [[-0.216, 0.134], [-0.208, 0.142], [-0.195, 0.134], [-0.178, 0.118], [-0.118, 0.101], [-0.164, 0.110], [-0.200, 0.118]]);
// Scrolls that climb a gable: [distance from the middle, height over the slope]; the first pair beside the ridge, the second over the eaves, its x counted from the end.
const CLIMB = holed([[0.061, -0.000], [0.061, 0.124], [0.049, 0.198], [0.076, 0.220], [0.106, 0.218], [0.121, 0.193], [0.144, 0.217], [0.182, 0.240], [0.220, 0.249], [0.250, 0.244], [0.273, 0.264], [0.269, 0.277], [0.292, 0.265], [0.288, 0.228], [0.269, 0.191], [0.273, 0.150], [0.250, 0.112], [0.277, 0.084], [0.303, 0.077], [0.333, 0.090], [0.337, 0.131], [0.386, 0.163], [0.409, 0.198], [0.432, 0.215], [0.447, 0.210], [0.436, 0.184], [0.455, 0.164], [0.485, 0.166], [0.500, 0.154], [0.489, 0.124], [0.481, 0.100], [0.508, 0.100], [0.538, 0.113], [0.568, 0.144], [0.598, 0.150], [0.606, 0.135], [0.583, 0.108], [0.614, 0.096], [0.644, 0.087], [0.659, 0.065], [0.705, 0.049], [0.708, 0.029], [0.758, 0.011], [0.780, -0.019], [0.061, -0.019]], [[0.117, 0.148], [0.136, 0.174], [0.167, 0.191], [0.189, 0.179], [0.189, 0.154], [0.167, 0.133], [0.155, 0.143], [0.129, 0.128]], [[0.121, 0.114], [0.148, 0.115], [0.189, 0.093], [0.174, 0.076], [0.144, 0.088]]);
const PERCH = holed([[-0.765, -0.007], [-0.705, 0.041], [-0.659, 0.059], [-0.614, 0.059], [-0.576, 0.091], [-0.583, 0.102], [-0.553, 0.132], [-0.527, 0.125], [-0.519, 0.093], [-0.492, 0.080], [-0.455, 0.079], [-0.409, 0.090], [-0.383, 0.119], [-0.386, 0.135], [-0.409, 0.129], [-0.386, 0.155], [-0.356, 0.166], [-0.341, 0.192], [-0.314, 0.210], [-0.322, 0.181], [-0.311, 0.166], [-0.295, 0.149], [-0.269, 0.164], [-0.258, 0.152], [-0.280, 0.118], [-0.273, 0.094], [-0.235, 0.094], [-0.197, 0.129], [-0.205, 0.167], [-0.212, 0.199], [-0.182, 0.237], [-0.155, 0.252], [-0.129, 0.284], [-0.091, 0.302], [-0.068, 0.307], [-0.045, 0.345], [-0.015, 0.372], [0.008, 0.371], [-0.023, 0.325], [-0.038, 0.281], [-0.038, 0.231], [-0.027, 0.187], [-0.038, 0.138], [-0.053, 0.101], [-0.038, 0.081], [-0.045, 0.027], [-0.068, -0.014]], [[-0.182, 0.209], [-0.167, 0.224], [-0.155, 0.216], [-0.159, 0.193], [-0.129, 0.159], [-0.114, 0.132], [-0.144, 0.165], [-0.174, 0.191]], [[-0.121, 0.249], [-0.106, 0.261], [-0.098, 0.240], [-0.098, 0.212], [-0.076, 0.174], [-0.076, 0.146], [-0.098, 0.183], [-0.117, 0.223]]);
const TOOTH = [[-1, 0], [-1, -0.55], [-1.35, -0.75], [-1.35, -1.45], [0, -2.6], [1.35, -1.45], [1.35, -0.75], [1, -0.55], [1, 0]];
// Front board of a small gable, in the plane z facing out: h(x) is the line of the roof, e the half width. Slots that grow towards the middle, a rounded bead along the arch below them, hanging teeth; on the slopes the climbing scrolls, on the ridge a small post with the feathers.
export function gable(W, S, h, e, z, { near = true, shell = 1, span = 1.05 } = {}) {
  const wood = g => g.use(WHITE, { sty: STY.cfWood, rough: 0.6 }), T = x => h(Math.abs(x)) - 0.02, c = span, mid = T(0) - 0.31, end = T(c) - 0.07, sag = mid - end, A = x => mid - sag * Math.min(1, x * x / (c * c)), m = 27, p = 2 * c / m; wood(W);
  if (!near) { const X = [-e, -c, 0, c, e]; for (let i = 0; i < 4; i++) { const a = X[i], b = X[i + 1], ya = Math.abs(a) > c ? T(a) - 0.12 : A(a) - 0.07, yb = Math.abs(b) > c ? T(b) - 0.12 : A(b) - 0.07; W.quad8(a, ya, z, b, yb, z, b, T(b) + 0.09, z, a, T(a) + 0.09, z, a, ya, b, yb, b, T(b), a, T(a)); W.quad8(b, yb, z - 0.03, a, ya, z - 0.03, a, T(a) + 0.09, z - 0.03, b, T(b) + 0.09, z - 0.03, a, ya, b, yb, b, T(b), a, T(a)); } return; }
  const f = z, k = z - 0.035, q = (a, b, ya, yb, ua, ub) => { W.quad8(a, ya, f, b, yb, f, b, ub, f, a, ua, f, a, ya, b, yb, b, ub, a, ua); W.quad8(b, yb, k, a, ya, k, a, ua, k, b, ub, k, b, yb, a, ya, a, ua, b, ub); };
  for (let i = 0; i < m; i++) { const a = -c + i * p, b = a + p, x = a + p / 2, l = x - 0.014, r = x + 0.014, s = A(x) + 0.03, u = T(x) - 0.045; if (u - s < 0.03) { q(a, b, A(a), A(b), T(a), T(b)); continue; } q(a, l, A(a), A(l), T(a), T(l)); q(r, b, A(r), A(b), T(r), T(b)); q(l, r, A(l), A(r), s, s); q(l, r, u, u, T(l), T(r)); W.quad(l, s, f, l, s, k, l, u, k, l, u, f); W.quad(r, s, k, r, s, f, r, u, f, r, u, k); W.quad(l, s, k, l, s, f, r, s, f, r, s, k); }
  for (const s of [-1, 1]) board(W, [[c, T(c)], [c, A(c) - 0.03], [c + 0.05, A(c) - 0.06], [c + 0.12, A(c) - 0.03], [c + 0.14, T(c + 0.14) - 0.09], [c + 0.2, T(c + 0.2) - 0.05], [c + 0.3, T(c + 0.3) - 0.09], [e, T(e) - 0.1], [e, T(e)]], k, f, { flip: s });
  wood(S); for (let i = 0; i < m; i++) { const x = -c + (i + 0.5) * p; board(S, TOOTH, k + 0.004, f - 0.004, { x, y: A(x) + 0.004, k: p * 0.33 }); } for (let i = 0; i < 12; i++) { const a = -c + i * c / 6, b = a + c / 6; S.tube(a, A(a), f, b, A(b), f, 0.017, 0.017, 5); }
  wood(W); for (const s of [-1, 1]) for (const [y, o, d] of [[0, 0.03, 0.03], [0.03, 0.05, 0.035]]) W.beam(0, T(0) + y + d / 2, f - 0.03 + o / 2, s * e, T(e) + y + d / 2, f - 0.03 + o / 2, o + 0.03, d, 0, 1, 0, true);
  wood(S); const C = bend(CLIMB, ([x, y]) => [x, T(x) + 0.06 + y]), D = bend(PERCH, ([x, y]) => [x + e + 0.06, T(Math.min(e, x + e + 0.06)) + 0.06 + y]); for (const s of [-1, 1]) { board(S, C, f - 0.05, f - 0.012, { flip: s }); board(S, D, f - 0.05, f - 0.012, { flip: s }); }
  wood(W); W.box(-0.045, T(0) - 0.09, f - 0.05, 0.045, T(0) + 0.19, f + 0.045, ''); W.box(-0.058, T(0) + 0.19, f - 0.058, 0.058, T(0) + 0.225, f + 0.058, ''); if (shell) upright(W, 0, f - 0.055, () => board(W, SHELL, -0.022, 0.022, { x: 0.0, y: T(0) + 0.1, k: shell }));
}
// Side of a porch seen from its left, x outwards: the great bracket under the roof, and the scroll foot that carries the post.
export const BRACKET = holed([[0.000, 0.000], [0.631, 0.010], [0.624, -0.057], [0.594, -0.059], [0.580, -0.050], [0.556, -0.044], [0.534, -0.046], [0.520, -0.054], [0.514, -0.067], [0.520, -0.079], [0.530, -0.081], [0.549, -0.067], [0.546, -0.093], [0.551, -0.121], [0.554, -0.150], [0.549, -0.186], [0.537, -0.214], [0.517, -0.229], [0.494, -0.231], [0.477, -0.221], [0.463, -0.200], [0.477, -0.204], [0.489, -0.197], [0.496, -0.179], [0.489, -0.153], [0.474, -0.136], [0.451, -0.121], [0.420, -0.114], [0.384, -0.111], [0.349, -0.121], [0.306, -0.143], [0.270, -0.171], [0.241, -0.207], [0.220, -0.250], [0.209, -0.307], [0.206, -0.364], [0.209, -0.421], [0.217, -0.471], [0.231, -0.507], [0.246, -0.521], [0.260, -0.516], [0.266, -0.500], [0.259, -0.481], [0.277, -0.483], [0.294, -0.496], [0.303, -0.519], [0.300, -0.543], [0.280, -0.561], [0.256, -0.571], [0.220, -0.576], [0.206, -0.590], [0.184, -0.607], [0.163, -0.604], [0.151, -0.586], [0.160, -0.543], [0.141, -0.547], [0.113, -0.571], [0.091, -0.614], [0.084, -0.650], [0.080, -0.679], [0.056, -0.714], [0.049, -0.764], [0.046, -0.829], [0.030, -0.871], [0.000, -0.920]], [[0.074, -0.050], [0.184, -0.043], [0.284, -0.044], [0.299, -0.057], [0.291, -0.076], [0.234, -0.107], [0.199, -0.143], [0.170, -0.200], [0.134, -0.217], [0.080, -0.214], [0.067, -0.200], [0.063, -0.150], [0.064, -0.067]], [[0.067, -0.286], [0.080, -0.267], [0.103, -0.261], [0.127, -0.269], [0.139, -0.293], [0.139, -0.421], [0.127, -0.447], [0.106, -0.459], [0.080, -0.450], [0.069, -0.424]]);
export const SPRING = [[0, 0.33], [0, 0], [0.03, -0.02], [0.13, 0], [0.26, 0.05], [0.38, 0.15], [0.44, 0.27], [0.45, 0.36], [0.31, 0.36], [0.3, 0.27], [0.24, 0.17], [0.16, 0.13], [0.11, 0.17], [0.12, 0.24], [0.08, 0.31]];
// Lattice board from x0 to x1: a column of n crossings in a frame, open all through, in the plane z facing out.
export function lattice(G, x0, x1, y0, y1, n, z, t = 0.04) {
  const b = 0.045, i0 = x0 + b, i1 = x1 - b, k = (y1 - y0 - 2 * b) / n; for (const [a, c, d, e] of [[x0, y0, i0, y1], [i1, y0, x1, y1], [i0, y0, i1, y0 + b], [i0, y1 - b, i1, y1]]) G.box(a, c, z - t, d, e, z, '');
  for (let i = 0; i < n; i++) { const l = y0 + b + i * k, u = l + k; ribbon(G, [[i0, l], [i1, u]], 0.055, z - 0.002, t - 0.004, { back: true }); ribbon(G, [[i1, l], [i0, u]], 0.055, z - 0.006, t - 0.012, { back: true }); }
}
// Door leaf from x0 to x1 in the plane z: a raised panel below, above it three long lights with round ends and a thin bar across. cut: foot, middle and head of the lights above y0.
export function leaf(G, W, x0, x1, y0, y1, z, { ex = 0, hinge = 1, cut = [0.62, 1.3, 1.98] } = {}) {
  const wood = () => W.use(WHITE, { sty: STY.cfWood, rough: 0.6 }), [a, c, b] = cut.map(q => y0 + q), l = x0 + 0.13, r = x1 - 0.13, p = (r - l) / 3, d = 0.04; wood(); const up = [0, 1, 2].map(i => ({ w: p - 0.05, rise: 0.09, point: 0, seg: 6, x: l + (i + 0.5) * p, sill: c, spring: b - 0.09 })); pierce(W, x0, x1, c, y1, z, up, { depth: d });
  const n0 = W.n, m0 = W.m; pierce(W, x0, x1, c, 2 * c - y0, z, up.map(h => ({ ...h, spring: 2 * c - a - 0.09 })), { depth: d }); upend(W, n0, m0, c); W.box(l, c - 0.013, z - d, r, c + 0.013, z - 0.012, 'klr'); G.use(GLASS, { sty: STY.cfClear, rough: 0.2, seed: 9, ex }); for (let i = 0; i < 3; i++) G.quad(l + i * p, a, z - d, l + (i + 1) * p, a, z - d, l + (i + 1) * p, b, z - d, l + i * p, b, z - d, i, 0, i + 1, 1);
  wood(); W.box(l, y0 + 0.13, z, r, a - 0.12, z + 0.016, 'k'); W.use(0x2b2b2a, { sty: STY.cfWood, rough: 0.35 }); const x = hinge > 0 ? x0 + 0.06 : x1 - 0.06; W.box(x - 0.016, c - 0.14, z, x + 0.016, c + 0.1, z + 0.035, 'k'); wood();
}
// Turns what was written since corner n0 and index m0 upside down about the height y.
export function upend(G, n0, m0, y) { const [, Y] = G.place(0, y, 0), { P, N, I } = G; for (let i = n0; i < G.n; i++) { P[i * 3 + 1] = 2 * Y - P[i * 3 + 1]; const n = N[i]; N[i] = ((n & 0xffff00ff) | ((-(n << 16 >> 24) & 255) << 8)) >>> 0; } for (let k = m0; k < G.m; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
// Scroll consoles: outline in the plane of the bracket, x away from the wall, y from the top down to -1.
export const CONSOLE = [[0, -1], [0.2, -1], [0.3, -0.93], [0.22, -0.8], [0.4, -0.7], [0.46, -0.58], [0.34, -0.48], [0.3, -0.36], [0.62, -0.26], [0.92, -0.17], [1, -0.06], [0.96, 0], [0, 0]];
export const VOLUTE = [[0, 0], [0.62, 0], [0.78, 0.07], [0.8, 0.2], [0.66, 0.27], [0.55, 0.2], [0.42, 0.24], [0.3, 0.42], [0.3, 0.6], [0.42, 0.72], [0.4, 0.86], [0.26, 0.92], [0.14, 0.86], [0.08, 1], [0, 1]];
export const LEAN = [[0, 0], [0.5, 0], [0.62, 0.06], [0.6, 0.17], [0.44, 0.2], [0.36, 0.34], [0.44, 0.46], [0.4, 0.58], [0.26, 0.62], [0.2, 0.78], [0.12, 1], [0, 1]];
// A console under a gutter: h high, d deep, t thick, its back on the plane z = 0 of the writer at x.
export const corbel = (G, x, top, h, d, t, { near = true, z = 0, P = CONSOLE } = {}) => { const o = G.n; if (!near) { G.box(x - t / 2, top - h * 0.45, z, x + t / 2, top, z + d * 0.7, 'k'); return; } upright(G, x, z, () => board(G, P.map(([a, b]) => [a * d, b * h]), -t / 2, t / 2, { y: top })); return o; };
// Runs fn with the writer turned so that its x points out of the wall (local z), at the place x, z of the present frame.
export function upright(G, x, z, fn) { const { ox, oy, oz, c, s } = G, [X, Y, Z] = G.place(x, 0, z); G.ox = X; G.oy = Y; G.oz = Z; const r = Math.atan2(s, c) - Math.PI / 2; G.c = Math.cos(r); G.s = Math.sin(r); fn(); Object.assign(G, { ox, oy, oz, c, s }); }
// n boards standing round an upright axis, in planes through it; outline [r, y].
export function round(G, n, P, t, { a0 = 0, cx = 0, cz = 0 } = {}) { const { ox, oy, oz, c, s } = G, [X, Y, Z] = G.place(cx, 0, cz), r0 = Math.atan2(s, c); for (let i = 0; i < n; i++) { G.ox = X; G.oy = Y; G.oz = Z; const r = r0 + a0 + i / n * Math.PI * 2; G.c = Math.cos(r); G.s = Math.sin(r); board(G, P, -t / 2, t / 2); } Object.assign(G, { ox, oy, oz, c, s }); }
// Turned finial h high.
export const turned = (G, x, y, z, h, seg = 8, k = 1) => G.lathe(x, z, [[0.09, 0], [0.09, 0.06], [0.05, 0.1], [0.05, 0.17], [0.1, 0.24], [0.1, 0.3], [0.045, 0.34], [0.045, 0.4], [0.085, 0.44], [0.085, 0.48], [0.04, 0.52], [0.028, 0.86], [0.045, 0.9], [0.03, 0.96], [0, 1]].map(([r, q]) => [r * k, y + q * h]), seg, { smooth: true });
// The pale rods and roof bars of the house that show through clear glass: crossed diagonals and a rail over a field.
export function behindGlass(G, x0, x1, y0, y1, z, n = 1) { G.use(0x98a297, { sty: STY.cfWood, rough: 0.7, ex: 8 }); const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const a = x0 + i * w, b = a + w; ribbon(G, [[a, y0], [b, y1]], 0.022, z, 0.003); ribbon(G, [[b, y0], [a, y1]], 0.022, z - 0.001, 0.002); } ribbon(G, [[x0, (y0 + y1) / 2 + 0.11], [x1, (y0 + y1) / 2 + 0.11]], 0.035, z - 0.0015, 0.002); }
