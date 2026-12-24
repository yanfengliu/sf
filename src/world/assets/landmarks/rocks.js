// Walls of rough stone for landmarks: rubble, cut arch stones and loose boulders. Runs in the helpers, writes into a Geo (mesh.js) in its present local frame.
// A face lies in the plane z = z0 and looks along +z (side 1) or -z (side -1); x runs along it, y up. Every stone is a solid lump with a rim, a shoulder and a crown of its own, so that joints are real gaps and the light catches real edges.
import { shade } from './mesh.js';
import { noise } from './kit.js';
import { STY, plain } from './styles.js';
plain('boulder', 'rock', { weather: [0.16, 0.06, 0.18, 0] }); // rough rock (material.js): no joints of its own, relief down to a centimetre

export const dice = seed => { let s = (seed * 7919 + 13) % 2147483647; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
const cut = (P, a, b, c) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], d = a * p[0] + b * p[1] - c, e = a * q[0] + b * q[1] - c; if (d <= 0) o.push(p); if (d < 0 !== e < 0) { const t = d / (d - e); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; }; // the part of a convex outline with a x + b y <= c
const size = P => { let a = 0, x = 0, y = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const k = P[j][0] * P[i][1] - P[i][0] * P[j][1]; a += k; x += (P[j][0] + P[i][0]) * k; y += (P[j][1] + P[i][1]) * k; } return a ? [a / 2, x / (3 * a), y / (3 * a)] : [0, 0, 0]; };

// One stone from its convex outline [[x, y], …] (counter-clockwise). joint: half the gap to its neighbours, out: how far it stands out, fine: longest piece of its rim; 0: a plain flat plate, for versions seen from afar.
export function stone(G, P, z0, side, rnd, { joint = 0.02, out = 0.12, fine = 0.3, flat = 0.3 } = {}) {
  const [A, cx, cy] = size(P); if (A < 0.008) return; const r = Math.sqrt(A / Math.PI), k = Math.max(0.55, 1 - joint / r), R = [];
  if (!fine) { const z = z0 + side * out * 0.8, Q = P.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k, z]); for (let i = 1; i + 1 < Q.length; i++) side > 0 ? G.tri(...Q[0], ...Q[i], ...Q[i + 1]) : G.tri(...Q[0], ...Q[i + 1], ...Q[i]); return; }
  // the rim: corners rounded, edges a little wavy
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.03) continue; const n = Math.max(2, Math.ceil(l / fine)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, w = 1 - 0.10 * rnd() * (n > 2 ? 1 : 0.4); R.push([cx + (a[0] + (b[0] - a[0]) * t - cx) * k * w, cy + (a[1] + (b[1] - a[1]) * t - cy) * k * w]); } }
  const n = R.length; if (n < 3) return; const tx = (rnd() - 0.5) * flat, ty = (rnd() - 0.5) * flat, h = out * (0.7 + 0.6 * rnd()), lift = (x, y, s) => h * s + (tx * (x - cx) + ty * (y - cy)), ring = (q, s, j) => R.map(([x, y]) => { const u = cx + (x - cx) * q, v = cy + (y - cy) * q; return [u, v, z0 + side * Math.max(0.01, lift(u, v, s) + (rnd() - 0.5) * j * h)]; });
  const a = R.map(([x, y]) => [x, y, z0 - side * 0.05]), b = ring(0.96, 0.62, 0.35), c = ring(0.60, 1.0, 0.5), m = [cx + (rnd() - 0.5) * r * 0.3, cy + (rnd() - 0.5) * r * 0.3, z0 + side * Math.max(0.02, h * (0.95 + 0.3 * rnd()))], T = (p, q, s) => side > 0 ? G.tri(...p, ...q, ...s) : G.tri(...p, ...s, ...q);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; T(a[i], a[j], b[j]); T(a[i], b[j], b[i]); if ((i + n) % 2) { T(b[i], b[j], c[j]); T(b[i], c[j], c[i]); } else { T(b[i], b[j], c[i]); T(b[j], c[j], c[i]); } T(c[i], c[j], m); }
}

// A face of rubble between x0 and x1. low(x), high(x): its lower and upper edge. arches: [{ x, y, rx, ry }] half ellipses (outer edge of their stones) that stay free. size: [width, height] of a usual stone. colours: list of [colour, share].
export function rubble(G, x0, x1, low, high, z0, side, { arches = [], size: [w, h] = [0.8, 0.5], joint = 0.02, out = 0.12, fine = 0.3, colours, seed = 1, rough = 0.95 } = {}) {
  const rnd = dice(seed), S = []; let y0 = 1e9, y1 = -1e9; for (let x = x0; x <= x1; x += 0.25) { y0 = Math.min(y0, low(x)); y1 = Math.max(y1, high(x)); }
  for (let y = y0 - h * 0.3, k = 0; y < y1 + h; y += h * 0.92, k++) for (let x = x0 - w * (0.2 + 0.5 * (k % 2)); x < x1 + w; x += w * (0.75 + 0.5 * rnd())) S.push([x + (rnd() - 0.5) * w * 0.3, y + (rnd() - 0.5) * h * 0.55]);
  const pick = () => { let u = rnd() * colours.reduce((a, c) => a + c[1], 0); for (const [c, s] of colours) if ((u -= s) <= 0) return c; return colours[0][0]; };
  for (const [sx, sy] of S) {
    let P = [[sx - 2 * w, sy - 2 * h], [sx + 2 * w, sy - 2 * h], [sx + 2 * w, sy + 2 * h], [sx - 2 * w, sy + 2 * h]]; P = cut(cut(P, -1, 0, -x0), 1, 0, x1);
    for (const [qx, qy] of S) { const dx = qx - sx, dy = qy - sy; if ((dx || dy) && Math.abs(dx) < 3 * w && Math.abs(dy) < 4 * h && P.length) P = cut(P, dx, dy, (qx * qx + qy * qy - sx * sx - sy * sy) / 2); } if (P.length < 3) continue;
    const e = 0.2, s0 = (low(sx + e) - low(sx - e)) / (2 * e), s1 = (high(sx + e) - high(sx - e)) / (2 * e); P = cut(P, s0, -1, s0 * sx - low(sx)); if (P.length > 2) P = cut(P, -s1, 1, high(sx) - s1 * sx); // the slanting lower and upper edge
    for (const a of arches) { if (P.length < 3) break; const [, cx, cy] = size(P); if (Math.abs(cx - a.x) > a.rx + w || cy > a.y + a.ry + h) continue; const X = (cx - a.x) / a.rx, Y = Math.max(0, cy - a.y) / a.ry, l = Math.hypot(X, Y) || 1; if (l < 0.93) { P = []; break; } const ux = X / l / a.rx, uy = Y / l / a.ry; P = cut(P, -ux, -uy, -(ux * a.x + uy * a.y + 1)); } // outside the tangent of the arch nearest to it
    if (P.length < 3) continue; G.use(shade(pick(), 0.82 + 0.36 * rnd()), { sty: STY.boulder, rough, seed: Math.floor(rnd() * 255) }); stone(G, P, z0, side, rnd, { joint, out, fine });
  }
}

// The ring of cut stones round a half ellipse: { x, y, rx, ry } its inner edge, t: thickness, n: number of stones; plain: their fronts only, for versions seen from afar.
export function voussoirs(G, { x, y, rx, ry }, z0, side, { t = 0.6, n = 15, out = 0.07, col = 0x8f897b, joint = 0.012, seed = 3, seg = 2, plain = false } = {}) {
  const rnd = dice(seed), at = (a, r) => { const c = Math.cos(a), s = Math.sin(a), nx = c / rx, ny = s / ry, l = Math.hypot(nx, ny); return [x + rx * c + nx / l * r, y + ry * s + ny / l * r]; };
  const L = [0]; for (let i = 1; i <= 200; i++) { const a = at(Math.PI * (i - 1) / 200, 0), b = at(Math.PI * i / 200, 0); L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const ang = l => { let i = 1; while (i < 200 && L[i] < l) i++; return Math.PI * (i - 1 + (l - L[i - 1]) / (L[i] - L[i - 1])) / 200; }; // even steps along the curve
  for (let i = 0; i < n; i++) { const a0 = ang(L[200] * i / n) + joint / rx, a1 = ang(L[200] * (i + 1) / n) - joint / rx, r = t * (i % 2 ? 0.86 : 1.04) * (0.94 + 0.12 * rnd()), P = [];
    for (let j = 0; j <= seg; j++) P.push(at(a0 + (a1 - a0) * j / seg, 0)); for (let j = seg; j >= 0; j--) P.push(at(a0 + (a1 - a0) * j / seg, r)); // clockwise, seen from the front: turned round below
    G.use(shade(col, 0.85 + 0.3 * rnd()), { sty: STY.boulder, rough: 0.92, seed: Math.floor(rnd() * 255) }); const z = z0 + side * out * (0.75 + 0.5 * rnd()), Q = P.slice().reverse(), m = [Q.reduce((s, p) => s + p[0], 0) / Q.length, Q.reduce((s, p) => s + p[1], 0) / Q.length], T = (p, q, s) => side > 0 ? G.tri(...p, ...q, ...s) : G.tri(...p, ...s, ...q); if (plain) { for (let j = 1; j + 1 < Q.length; j++) T([...Q[0], z], [...Q[j], z], [...Q[j + 1], z]); continue; }
    for (let j = 0; j < Q.length; j++) { const p = Q[j], q = Q[(j + 1) % Q.length], f = 0.93; const pi = [m[0] + (p[0] - m[0]) * f, m[1] + (p[1] - m[1]) * f, z], qi = [m[0] + (q[0] - m[0]) * f, m[1] + (q[1] - m[1]) * f, z]; T([...p, z - side * 0.025], [...q, z - side * 0.025], qi); T([...p, z - side * 0.025], qi, pi); T([...p, z0 - side * 0.05], [...q, z0 - side * 0.05], [...q, z - side * 0.025]); T([...p, z0 - side * 0.05], [...q, z - side * 0.025], [...p, z - side * 0.025]); T(pi, qi, [...m, z + side * 0.012]); } }
}

// A loose boulder in the box round (x, y, z) of half sizes a, b, c (turned by rot): a ball cut flat by random planes and dented. level 1: 80 triangles, 2: 320; lying: it lies on something, so its underside is left out.
const BALLS = []; function sphere(level) {
  if (BALLS[level]) return BALLS[level]; const g = (1 + Math.sqrt(5)) / 2; let V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(v => v / l); }), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let i = 0; i < level; i++) { const M = new Map(), mid = (a, b) => { const k = Math.min(a, b) * 4096 + Math.max(a, b); if (!M.has(k)) { const p = V[a].map((v, j) => v + V[b][j]), l = Math.hypot(...p); M.set(k, V.push(p.map(v => v / l)) - 1); } return M.get(k); }; F = F.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [b, e, d], [c, f, e], [d, e, f]]; }); }
  return BALLS[level] = { V, F }; }
export function boulder(G, x, y, z, a, b, c, { rot = 0, seed = 1, level = 2, cuts = 9, col = 0x9a9488, rough = 0.95, dent = 0.14, lying = true } = {}) {
  const rnd = dice(seed), { V, F } = sphere(level), co = Math.cos(rot), si = Math.sin(rot), K = Array.from({ length: cuts }, () => { const u = rnd() * 2 - 1, f = rnd() * 6.2832, s = Math.sqrt(1 - u * u); return [s * Math.cos(f), u * 0.8, s * Math.sin(f), 0.70 + 0.24 * rnd()]; });
  const W = V.map(p => { let r = 1; for (const k of K) { const d = p[0] * k[0] + p[1] * k[1] + p[2] * k[2]; if (d > 0.05) r = Math.min(r, k[3] / d); } r *= 1 + dent * (noise(p[0] * 2.3 + seed * 1.7, p[1] * 2.3 + 5, p[2] * 2.3 - seed) - 0.5) + (level > 1 ? 0.05 * (rnd() - 0.5) : 0); const q = [Math.sign(p[0]) * Math.abs(p[0]) ** 0.8, Math.sign(p[1]) * Math.abs(p[1]) ** 0.8, Math.sign(p[2]) * Math.abs(p[2]) ** 0.8], u = q[0] * r * a, w = q[2] * r * c; return [x + u * co + w * si, y + q[1] * r * b, z - u * si + w * co]; });
  G.use(col, { sty: STY.boulder, rough, seed: seed & 255 }); for (const [i, j, k] of F) if (!lying || Math.max(V[i][1], V[j][1], V[k][1]) > -0.32) G.tri(...W[i], ...W[j], ...W[k]);
}
