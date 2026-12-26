import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win, ball } from '../../src/world/assets/landmarks/kit.js';

// Holy Virgin Cathedral: axes, surfaces, colours and the shapes that repeat.
// Drawn at rest: the axis of the great dome stands at 0, x runs east along Geary Boulevard, z south towards it, y metres above the sea. Sizes from the laser scan of 2023 and from three photographs whose standpoints were computed from it. Colours as they are since the repainting of 2015: white, with red bands.
export const PLACE = frame(-5859.22, 2381.70, 3.6 * Math.PI / 180), TAU = Math.PI * 2;

// ---- surfaces and colours (in even light) ----
plain('hvPlaster', 'concrete', { weather: [0.05, 0.08, 0.04, 0] });
plain('hvRoof', 'concrete', { joint: [1.5, 0, 0.03, 0.1], weather: [0.14, 0.05, 0.12, 0] });
plain('hvMosaic', 'brick', { joint: [0.05, 0.05, 0.005, 0.3], weather: [0.06, 0.04, 0.05, 0] });
plain('hvWood', 'concrete', { weather: [0.12, 0.2, 0.1, 0] });
plain('hvStep', 'stone', { joint: [1.45, 0, 0.012, 0.25], weather: [0.12, 0.1, 0.08, 0] });
plain('hvBlock', 'brick', { joint: [0.41, 0.103, 0.01, 0.1], weather: [0.12, 0.2, 0.16, 0] });
// Little tiles of glass with gold leaf, each laid a trace out of line: that is why the domes glitter.
win('hvGold', { cell: [0.07, 0.07], open: [0.05, 0.05, 0.95, 0.95], depth: 0, bar: [0, 0], glass: '#dcb648', shine: 0.4, frame: '#dcb648', blinds: 0, lit: 0, tilt: 0.3, rough: 0.52, kind: 'metal', weather: [0.05, 0, 0, 0] });
win('hvGilt', { cell: [1, 1], open: [0, 0, 1, 1], depth: 0, bar: [0, 0], glass: '#d8b352', shine: 0.38, frame: '#d8b352', blinds: 0, lit: 0, tilt: 0, rough: 0.45, kind: 'metal', weather: [0, 0, 0, 0] });
win('hvGlass', { cell: [0.6, 0.62], open: [0.045, 0.045, 0.955, 0.955], depth: 0.02, bar: [0, 0], glass: '#36414f', shine: 0.12, frame: '#b9b8b2', blinds: 0, lit: 0, tilt: 0.02, rough: 0.5, kind: 'metal', weather: [0.03, 0.05, 0, 0] });
win('hvHopper', { cell: [0.8, 0.5], open: [0.05, 0.07, 0.95, 0.95], depth: 0.04, bar: [0, 0], glass: '#15191b', frame: '#4b3f36', blinds: 0, lit: 0, tilt: 0.05, rough: 0.45, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
win('hvScreen', { cell: [0.3, 0.3], open: [0.16, 0.16, 0.84, 0.84], depth: 0.12, bar: [0, 0], panes: [1, 1], glass: '#2b2c28', frame: '#8f8c84', arch: -0.42, blinds: 0, lit: 0, tilt: 0, rough: 0.95, kind: 'concrete', weather: [0.1, 0.12, 0.1, 0] });
export const C = { wall: 0xdedbd2, red: 0xa05243, roof: 0x5a7567, tile: 0x8a6c2c, gilt: 0xd8b352, teal: 0x9cb8a7, earth: 0x9c5b41, edge: 0xa86a2c, green: 0x24443a, wood: 0x6b452e, dark: 0x1c1a18, step: 0xa38a7c, block: 0xb8b3a8, cap: 0xc4c0b6, iron: 0x22392f, bar: 0xc9c7c1, sash: 0x3c312a };
export const plaster = (G, c = C.wall, seed = 1) => G.use(c, { sty: STY.hvPlaster, rough: 0.9, seed }), red = (G, seed = 2) => plaster(G, C.red, seed), gilt = G => G.use(C.gilt, { sty: STY.hvGilt, rough: 0.4 }), iron = (G, c = C.dark) => G.use(c, { sty: STY.smooth, rough: 0.55 }), mosaic = (G, c, seed = 5) => G.use(c, { sty: STY.hvMosaic, rough: 0.55, seed });

// ---- arches ----
// Path of an arch in the plane of a wall, from its left foot over the crown to its right foot: [x, y, outward x, outward y, share of the little point at the crown]. foot: null leaves out the straight legs.
export const arch = (x, foot, spring, r, seg, { tip = 0 } = {}) => {
  const A = []; for (let i = 0; i <= seg; i++) A.push(180 - 180 * i / seg); if (tip) for (const d of [3, 8]) for (const s of [-d, d]) if (!A.some(a => Math.abs(a - 90 - s) < 2)) A.push(90 + s); A.sort((a, b) => b - a);
  const P = A.map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [x + r * c, spring + r * s, c, s, tip ? Math.max(0, 1 - Math.abs(c) / tip) ** 1.8 : 0]; }); return foot === null ? P : [[x - r, foot, -1, 0, 0], ...P, [x + r, foot, 1, 0, 0]];
};
// A moulding along such a path. prof: [out, z, height of the point, how much flatter at the crown] from the inner edge outward as seen from the front; round along the path, with edges across it.
export function sweep(G, P, prof) {
  const at = (p, q) => [p[0] + p[2] * q[0], p[1] + p[3] * (q[0] - (q[3] ?? 0)) + p[4] * (q[2] ?? 0), q[1]];
  for (let k = 0; k + 1 < prof.length; k++) { const a = prof[k], b = prof[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = -(b[1] - a[1]) / l, z = (b[0] - a[0]) / l, s = G.n; for (const p of P) { const n = [p[2] * o, p[3] * o, z]; G.v(...at(p, a), ...n, 0, 0); G.v(...at(p, b), ...n, 1, 0); } for (let i = 0; i + 1 < P.length; i++) { const q = s + 2 * i; G.t(q, q + 2, q + 3); G.t(q, q + 3, q + 1); } }
}
// Wall between an arch and the height y1 above it, from x0 to x1; beside the arch it begins at y0.
export function above(G, P, x0, x1, y0, y1, z) { const f = typeof y1 === 'function' ? y1 : () => y1, q = (a, b, c, d) => { if (c - a > 1e-4) G.quad8(a, b, z, c, d, z, c, f(c), z, a, f(a), z, a, b, c, d, c, f(c), a, f(a)); }; q(x0, y0, P[0][0], y0); for (let i = 0; i + 1 < P.length; i++) q(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); q(P.at(-1)[0], y0, x1, y0); }
// Field below an arch down to y0.
export function under(G, P, y0, z) { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; if (b[0] - a[0] > 1e-4) G.quad8(a[0], y0, z, b[0], y0, z, b[0], b[1], z, a[0], a[1], z, a[0], y0, b[0], y0, b[0], b[1], a[0], a[1]); } }
// Front frame between two outlines of as many points each: prof [share of the way from A to B, z].
export function between(G, A, B, prof) { const at = (i, [s, z]) => [A[i][0] + (B[i][0] - A[i][0]) * s, A[i][1] + (B[i][1] - A[i][1]) * s, z]; for (let k = 0; k + 1 < prof.length; k++) for (let i = 0; i + 1 < A.length; i++) G.quad(...at(i, prof[k]), ...at(i + 1, prof[k]), ...at(i + 1, prof[k + 1]), ...at(i, prof[k + 1])); }

// One bay of the scalloped walls: a niche with a round head between half ribs, the parapet above it with its little point. o: x middle, h half width of the bay, r niche, spring, R outline of the scallop, tip, foot, zf face, zb back of the niche, zp back of the parapet, yr roof behind it.
export function scallop(G, near, { x, h, r, spring, R, tip, foot, zf, zb, zp, yr, reveal = C.red }) {
  const P = arch(x, null, spring, r, near ? 14 : 6, { tip: near ? 0.45 : 0 }), top = u => spring + Math.sqrt(Math.max(0, R * R - (u - x) ** 2)) + tip * Math.max(0, 1 - Math.abs(u - x) / 0.4) ** 1.8, X = [x - h, ...P.map(p => p[0]), x + h], b = near ? 0.05 : 0;
  plaster(G); above(G, P, x - h, x + h, foot, u => top(u) - b, zf);
  for (let i = 0; i + 1 < X.length; i++) { const a = X[i], c = X[i + 1], p = top(a), q = top(c); if (b) G.quad(a, p - b, zf, c, q - b, zf, c, q, zf - b, a, p, zf - b); G.quad(a, p, zf - b, c, q, zf - b, c, q, zp, a, p, zp); G.quad8(c, yr, zp, a, yr, zp, a, p, zp, c, q, zp, c, yr, a, yr, a, p, c, q); }
  under(G, P, foot, zb); plaster(G, reveal); sweep(G, [[x - r, foot, -1, 0, 0], ...P, [x + r, foot, 1, 0, 0]], [[0, zb], [0, zf]]);
}

// ---- domes ----
// An onion of little gold tiles; prof [[radius, height], …] from its foot.
export function onion(G, x, z, prof, seg) {
  G.use(C.tile, { sty: STY.hvGold, rough: 0.6, seed: Math.round(Math.abs(x * 7 + z * 3)) }); const n = prof.map(([r, y], i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }); let v = 0;
  for (let k = 0; k + 1 < prof.length; k++) { const [r, y] = prof[k], [q, h] = prof[k + 1], l = Math.hypot(q - r, h - y), m = Math.max(8, Math.round(Math.PI * (r + q) / 0.07)), o = G.n; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, s = Math.sin(a), c = Math.cos(a), u = i / seg * m; G.v(x + r * s, y, z + r * c, s * n[k][0], n[k][1], c * n[k][0], u, v / 0.07); G.v(x + q * s, h, z + q * c, s * n[k + 1][0], n[k + 1][1], c * n[k + 1][0], u, (v + l) / 0.07); if (i) { const p = o + 2 * i - 2; G.t(p, p + 2, p + 3); G.t(p, p + 3, p + 1); } } v += l; }
}
// Orthodox cross, its arms along x: a short bar at the top, the long one, a slanting one below whose left end stands higher as seen from the street. y: middle of the ball at its foot, k: size.
export function rood(G, near, x, y, z, k) {
  gilt(G); if (near) ball(G, x, y, z, 0.18 * k, 12); const t = 0.085 * k, d = 0.05 * k, b = y + 0.1 * k, h = y + 2.78 * k, bar = (w, m, e) => G.box(x - w * k, m - e * k, z - d - 0.004, x + w * k, m + e * k, z + d + 0.004, ''); G.box(x - t, b, z - d, x + t, h, z + d); bar(0.78, h - 0.7 * k, 0.09); if (near) bar(0.31, h - 0.31 * k, 0.07);
  const w = 0.25 * k, r = 0.2 * k, e = 0.075 * k, m = b + 0.62 * k, f = z + d + 0.006, g = z - d - 0.006, Q = [[x - w, m + r - e], [x + w, m - r - e], [x + w, m - r + e], [x - w, m + r + e]]; G.quad(...Q[0], f, ...Q[1], f, ...Q[2], f, ...Q[3], f); G.quad(...Q[1], g, ...Q[0], g, ...Q[3], g, ...Q[2], g); if (near) for (let i = 0; i < 4; i++) { const p = Q[i], q = Q[(i + 1) % 4]; G.quad(...p, g, ...q, g, ...q, f, ...p, f); }
}
