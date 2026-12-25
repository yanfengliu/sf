// Small helpers of the work vehicles on top of the mesh tools of the buses.
import { Buf, face, drawn, spin, flatFill, lift, label, ring, outline, dress, E, area, mixd } from '../bus/mesh.js';
import { L } from './look.js';

export const G = E.GAP;
// Edge of a panel at a gap: a small rounding, then down into the dark.
export const GAPS = { [G]: [[0.0006, -0.0010, 0.5, 0.86, -1], [0.0050, -0.0085, 0.7, 0.7, L.dark]] };
export const quad = (b, P, n) => { const id = P.map(p => b.v(p[0], p[1], p[2], n[0], n[1], n[2])); face(b, id[0], id[1], id[2]); if (id.length > 3) face(b, id[0], id[2], id[3]); return id; };
// A flat piece with the normal its corners give, turned to the side `up` points to.
export function fold(b, Q, up) { const [p, q, r] = Q, a = q.map((x, i) => x - p[i]), c = r.map((x, i) => x - p[i]); let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = (Math.hypot(...n) || 1) * (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0 ? -1 : 1); n = n.map(x => x / l); const id = Q.map(x => b.v(x[0], x[1], x[2], n[0], n[1], n[2])); for (let i = 1; i < id.length - 1; i++) face(b, id[0], id[i], id[i + 1]); }
// Flat charts: a wall on the side (z, y), one across (x, y), one lying (x, z). `wave`: how much the sheet ripples (only its normals move).
export const wallX = (sg, x, wave = 0, seed = 0) => { const H = new Float64Array(6); return { at(z, y) { let ny = 0, nz = 0; if (wave) { nz = wave * (Math.sin(z * 3.9 + seed + y * 1.9) + 0.7 * Math.sin(z * 9.7 - y * 4.7 + seed * 2)); ny = wave * (1.1 * Math.sin(y * 7.3 + z * 1.2 + seed) + 0.6 * Math.sin(z * 5.3 + y * 10.9 - seed)); } const l = 1 / Math.sqrt(1 + ny * ny + nz * nz); H[0] = sg * x; H[1] = y; H[2] = z; H[3] = sg * l; H[4] = ny * l; H[5] = nz * l; return H; } }; };
export const wallZ = (g, z, wave = 0, seed = 0) => { const H = new Float64Array(6); return { at(x, y) { let nx = 0, ny = 0; if (wave) { nx = wave * (Math.sin(x * 3.9 + seed + y * 1.9) + 0.7 * Math.sin(x * 9.7 - y * 4.7 + seed * 2)); ny = wave * Math.sin(y * 7.3 + x * 1.2 + seed); } const l = 1 / Math.sqrt(1 + nx * nx + ny * ny); H[0] = x; H[1] = y; H[2] = z; H[3] = nx * l; H[4] = ny * l; H[5] = g * l; return H; } }; };
export const deck = (y, g = 1) => ({ at: (x, z) => [x, typeof y === 'function' ? y(x, z) : y, z, 0, g, 0] });
// A section [[z, y, material?], …] drawn across the vehicle from x0 to x1; its outside lies on the right when walking along it with z to the right and y up.
const TURN = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0];
export function across(b, sec, x0, x1, m, opt = {}) { const t = new Buf(256, 768); t.use(m, b.s); drawn(t, sec, opt.X ?? [x0, x1], { m, crease: 0.75, ...opt }); b.add(t, TURN); }
export const loop = (C, d = 0, seg = 3) => outline(C, d, seg).map(p => [p[0], p[1], 0]);
export const flag = (L, f = G) => L.map(p => [p[0], p[1], f]);
export const flip = (P, g) => { if (g > 0) return P; const n = P.length, r = P.map((_, i) => { const p = P[n - 1 - i], q = P[(2 * n - 2 - i) % n]; return [-p[0], p[1], q[2] ?? 0]; }); return area(r) < 0 ? r.reverse() : r; };
// Corners from the lower middle up the right side to the upper middle, completed on the left: counter-clockwise.
export const both = R => [...R, ...R.slice().reverse().filter(p => Math.abs(p[0]) > 1e-6).map(p => [-p[0], ...p.slice(1)])];
export const patch = (b, S, a0, a1, y0, y1, m, h = 0.002, o = {}) => { b.use(m, o.s); label(b, h ? lift(S, h) : S, a0, a1, y0, y1, o.R ?? null, o); };
// A pad with a rounded outline that stands h above its ground: rows of a soft edge, then the face.
export function pad(b, S, C, h, m, { seg = 2, r = 0.004, face: f = m, da = 9, db = 9, s = 128 } = {}) { ring(b, S, C, [[0, -0.002, -1, 0.1, m, s], [r * 0.25, h - r * 0.7, -0.8, 0.6, m, s], [r, h, 0, 1, m, s]], seg); b.use(f, s); flatFill(b, lift(S, h), [loop(C, r, seg)], da, db); }
// A hole with a floor.
export function pocket(b, S, C, d, m, floor = m, { seg = 2, r = 0.004, s = 128, lip = 0 } = {}) { ring(b, S, C, [[-r * 0.3, lip, 0.3, 0.95, m, s], [r * 0.4, lip - r * 0.6, 0.8, 0.6, m, s], [r, -d, 0.95, 0.3, m, s]], seg); b.use(floor, s); flatFill(b, lift(S, -d), [loop(C, r, seg)], 9, 9); }
export const rivets = (b, S, list, r, m, n = 6, s = 128) => { b.use(m, s); for (const [a, y] of list) { const H = S.at(a, y), p = [H[0], H[1], H[2]], N = [H[3], H[4], H[5]], u = Math.abs(N[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]], id = []; for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2 + 0.5, c = Math.cos(w), s = Math.sin(w), d = [0, 1, 2].map(k => x[k] * c + u[k] * s); id.push(b.v(p[0] + d[0] * r + N[0] * 0.0028, p[1] + d[1] * r + N[1] * 0.0028, p[2] + d[2] * r + N[2] * 0.0028, N[0] + d[0] * 0.6, N[1] + d[1] * 0.6, N[2] + d[2] * 0.6)); } for (let i = 1; i < n - 1; i++) face(b, id[0], id[i], id[i + 1]); } };
// A turned part about the axis n through c: profile [[along n, radius], …]; where the radius shrinks its face looks along n.
export function turnedAt(b, c, n, prof, seg, m, mats = null) { const t = new Buf(256, 768); t.use(m, b.s); spin(t, prof, seg, { mats }); const l = Math.hypot(...n), a = n.map(v => v / l), u = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d = a[0] * u[0] + a[1] * u[1] + a[2] * u[2]; let p = u.map((v, i) => v - a[i] * d); const k = Math.hypot(...p); p = p.map(v => v / k); const q = [a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]]; b.add(t, [a[0], p[0], q[0], c[0], a[1], p[1], q[1], c[1], a[2], p[2], q[2], c[2]]); }
export const shift = (b, x, y, z, from = 0) => { for (let i = from; i < b.nv; i++) { b.P[i * 3] += x; b.P[i * 3 + 1] += y; b.P[i * 3 + 2] += z; } return b; };
// Everything from vertex `from` on turned about a vertical axis through (x, z); positive turns what looks back (+z) to the right (+x).
export const turnY = (b, from, x, z, a) => { const c = Math.cos(a), s = Math.sin(a); for (let i = from * 3; i < b.nv * 3; i += 3) { const p = b.P[i] - x, q = b.P[i + 2] - z, u = b.N[i], w = b.N[i + 2]; b.P[i] = x + p * c + q * s; b.P[i + 2] = z + q * c - p * s; b.N[i] = u * c + w * s; b.N[i + 2] = w * c - u * s; } };
// A loop made to run counter-clockwise; the mark of an edge stays with its edge.
export const ccw = P => { if (area(P) >= 0) return P; const n = P.length; return P.map((_, i) => { const p = P[n - 1 - i], q = P[(2 * n - 2 - i) % n]; return [p[0], p[1], q[2] ?? 0]; }); };
export { dress, mixd };
