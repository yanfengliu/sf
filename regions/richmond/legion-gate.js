import { mould, shift, arc, ribbon, dentils } from '../../src/world/assets/landmarks/kit.js';
import { hoop } from '../../src/world/assets/landmarks/parts.js';
import { ashlar, holed, net, mix, tint, rnd } from './kit.js';
import { STY, C, Y } from './legion-stone.js';
import { stone, roundel } from './legion-walls.js';

// The gateway between drive and court: two piers with a doorway through each of them, columns at the corners of the passage, a coffered vault, the attic. Right half (x > 0), at rest.
// Measured in photographs from the drive and in the laser scan: courses 0.277 m, doorway 1.22 × 3.1 m between 47.975 and 49.195, its surround up to the tenth joint, a shell of 0.573 m radius over it.
const VAULT = { r: 2.35, c: 123.15, z0: 46.58, z1: 50.6 }, H = 0.305;
const ATTIC = [[0, 126.6], [0.03, 126.63], [0.06, 126.7], [0.085, 126.72], [0.085, 126.87], [0.36, 126.87], [0.37, 126.86], [0.37, 126.97], [0.39, 126.98]], ATTICTOP = [[0.39, 126.98], [0.47, 127.07], [0.49, 127.11], [0.045, 127.14]];
const FOOT = 117.07, PH = 0.277, DOOR = { z: 48.585, w: 0.61, top: FOOT + 9 * PH, y: 116.6 }, SHELL = FOOT + 13.5 * PH;
export function gateway(G, D, near) {
  const { r, c, z0, z1 } = VAULT; near ? pier(G, D) : farPier(G);
  G.use(C.carved, { sty: STY.lhCarved, seed: 84 }); const a0 = z0 + 0.04, a1 = z1 - 0.04; G.quad(2.36, Y.soffit, z0, 3.13, Y.soffit, z0, 3.13, Y.soffit, z1, 2.36, Y.soffit, z1); G.quad(4.87, Y.soffit, z0, 4.89, Y.soffit, z0, 4.89, Y.soffit, z1, 4.87, Y.soffit, z1); for (const [a, b] of [[z0, a0 + 0.01], [a1 - 0.01, z1]]) G.quad(3.13, Y.soffit, a, 4.87, Y.soffit, a, 4.87, Y.soffit, b, 3.13, Y.soffit, b); if (near) { D.use(C.carved, { sty: STY.lhCarved }); for (const x of [2.42, 3.06]) D.box(x - 0.03, Y.soffit - 0.03, z0 + 0.62, x + 0.03, Y.soffit, z1 - 0.62, 't'); }
  // faces over the impost, stepped behind the archivolt
  const S = 123.0, T = 126.62, step = (k) => { const y0 = S + k * H - c, y1 = y0 + H, a = Math.sqrt(Math.max(0, 2.38 ** 2 - y0 * y0)), b = Math.sqrt(Math.max(0, 2.88 ** 2 - y1 * y1)); return y0 > 2.38 ? 0 : (a + Math.max(a, b)) / 2; }, E = Array.from({ length: 12 }, (_, k) => step(k));
  for (const side of [1, -1]) { G.use(C.stone, { sty: STY.lhStone, seed: 85 }); if (near) for (let k = 0; k < 12; k++) { const y0 = S + k * H, y1 = Math.min(T, y0 + H), e = E[k], P = side > 0 ? [[e, z1], [4.88, z1]] : [[4.88, z0], [e, z0]]; ashlar(G, ...P, y0, y1, [], { foot: S, u: side > 0 ? e : 0 }); } else { const U = arc(0, c, r, r, 0, 90, 8); for (let i = 0; i < 8; i++) { const [x0, y0] = U[i + 1], [x1, y1] = U[i]; side > 0 ? G.quad8(x0, y0, z1, x1, y1, z1, x1, T, z1, x0, T, z1, x0, y0 - S, x1, y1 - S, x1, T - S, x0, T - S) : G.quad8(x1, y1, z0, x0, y0, z0, x0, T, z0, x1, T, z0, x1, y1 - S, x0, y0 - S, x0, T - S, x1, T - S); } side > 0 ? G.quad(r, S, z1, 4.88, S, z1, 4.88, T, z1, r, T, z1, r, 0, 4.88, T - S) : G.quad(4.88, S, z0, r, S, z0, r, T, z0, 4.88, T, z0, r, 0, 4.88, T - S); } }
  stone(G, near, [4.88, z1], [4.88, z0], S, T, S, [], 88);
  for (const f of [0, Math.PI]) archivolt(G, D, f, near);
  // vault
  G.use(0x857f70, { sty: STY.lhCarved, seed: 91 }); { const n = near ? 20 : 6, U = arc(0, c, r, r, 90, 0, n); for (let i = 0; i < n; i++) { const [x0, y0] = U[i], [x1, y1] = U[i + 1]; G.quad(x0, y0, z1, x0, y0, z0, x1, y1, z0, x1, y1, z1); } G.use(C.carved, { sty: STY.lhCarved, seed: 91 }); G.quad(r, c, z1, r, c, z0, r, S, z0, r, S, z1); }
  if (near) vault(D);
  // cornice, attic with a sunk roof
  const P = [[0, z1], [4.88, z1], [4.88, z0], [0, z0]]; G.use(C.carved, { sty: STY.lhCarved, seed: 92 }); mould(G, P, near ? ATTIC : [[0, 126.6], [0.085, 126.72], [0.085, 126.87], [0.37, 126.86], [0.39, 126.98]]); if (near) dentils(G, shift(P, 0.085), 126.735, 0.1, 0.13, 0.1, 0.165); G.use(C.stain, { sty: STY.lhStain, seed: 93 }); mould(G, P, ATTICTOP); if (near) { G.use(0x99948a, { sty: STY.lhStone, seed: 94 }); const Q = shift(P, 0.045), h = 0.2867; for (let i = 0; i < 3; i++) ashlar(G, Q[i], Q[i + 1], 127.14, 128, [], { foot: 127.14, uv: [1, 0.305 / h] }); } else { G.use(0x99948a, { sty: STY.lhStain, seed: 94 }); mould(G, P, [[0.045, 127.13], [0.045, 128]]); } G.use(C.top, { sty: STY.lhStain }); mould(G, P, [[0.045, 128], [-0.32, 128]]); G.use(C.shade, { sty: STY.lhStain }); mould(G, P, [[-0.32, 128], [-0.32, 127.1]]); G.use(C.felt, { sty: STY.roof, seed: 95 }); G.quad(0, 127.23, z1 - 0.3, 4.6, 127.2, z1 - 0.3, 4.6, 127.2, z0 + 0.3, 0, 127.23, z0 + 0.3);
}
function farPier(G) { const { z0, z1 } = VAULT, a = z0 + 0.04, b = z1 - 0.04; G.use(C.plinth, { sty: STY.lhStone, seed: 81 }); G.box(2.135, 115.2, z0 - 0.08, 4.95, 116.77, z1 + 0.08, 'b'); for (const [p, q, s, t] of [[3.12, b, 4.88, b], [4.88, b, 4.88, a], [4.88, a, 3.12, a], [3.12, a, 3.12, b]]) { G.use(C.stone, { sty: STY.lhStone, seed: 82 }); G.wall(p, q, s, t, 116.7, Y.soffit, 0, 0, Math.hypot(s - p, t - q), 5); } }
// ---- a pier ----
function pier(G, D) {
  const { z0, z1 } = VAULT, a = z0 + 0.04, b = z1 - 0.04, d0 = DOOR.z - DOOR.w, d1 = DOOR.z + DOOR.w;
  // blocks under the columns, foot of the pier beside the doorway
  G.use(C.foot, { sty: STY.lhCarved, seed: 81 }); G.box(2.135, 115.2, 49.71, 3.13, 116.77, z1 + 0.08, 'b'); G.box(2.135, 115.2, z0 - 0.08, 3.13, 116.77, 47.52, 'b'); G.use(C.foot, { sty: STY.lhStone, seed: 81 }); G.box(3.12, 115.2, d1 + 0.225, 4.92, FOOT, z1, 'b'); G.box(3.12, 115.2, z0, 4.92, FOOT, d0 - 0.225, 'b');
  // four faces in courses; doorways to both sides, the shell on the side of the passage
  const face = (p, q, s, t, holes) => { G.use(C.stone, { sty: STY.lhChannel, seed: 82 }); const S = G.C, n0 = G.n; for (let k = 0; k < 17; k++) { G.C = tint(S, 1 + ((k * 7 % 5) - 2) * 0.01); holed(G, [p, q], [s, t], FOOT + k * PH, Math.min(Y.soffit, FOOT + (k + 1) * PH), holes, { foot: FOOT }); } for (let i = n0; i < G.n; i++) G.U[i * 2 + 1] *= H / PH; G.C = S; };
  face(3.12, b, 4.88, b, []); face(4.88, a, 3.12, a, []); face(4.88, b, 4.88, a, [[b - d1, b - d0, 116, DOOR.top]]); face(3.12, a, 3.12, b, [[d0 - a, d1 - a, 116, DOOR.top], [DOOR.z - 0.85 - a, DOOR.z + 0.85 - a, FOOT + 10 * PH - 0.0005, Y.soffit]]);
  // shell over the doorway
  G.at(3.12, 0, DOOR.z, -Math.PI / 2); D.at(3.12, 0, DOOR.z, -Math.PI / 2); roundel(G, D, 0, SHELL, 0, { p: PH, seed: 67 }); G.at(); D.at();
  // surrounds of the doorway on both sides, its reveals, the small room in the pier
  const T = [[0.277, 0], [0.277, 0.02], [0.238, 0.022], [0.235, 0.008], [0.178, 0.008], [0.176, 0.034], [0.167, 0.034], [0.165, 0.026], [0.155, 0.026], [0.153, 0.032], [0.062, 0.03], [0.06, 0.018], [0.052, 0.018], [0.05, 0.026], [0.042, 0.026], [0.04, 0.012], [0, 0.01], [0, -0.01]], w = DOOR.w, y0 = 116.3;
  for (const [x, rot] of [[3.12, -Math.PI / 2], [4.88, Math.PI / 2]]) {
    D.at(x, 0, DOOR.z, rot); D.use(C.light, { sty: STY.lhCarved, seed: 97 }); for (let i = 0; i + 1 < T.length; i++) { const [e, p] = T[i], [f, q] = T[i + 1], X0 = w + e, X1 = w + f, A = DOOR.top + e, B = DOOR.top + f; D.quad(-X0, y0, p, -X1, y0, q, -X1, B, q, -X0, A, p); D.quad(X1, y0, q, X0, y0, p, X0, A, p, X1, B, q); D.quad(-X1, B, q, X1, B, q, X0, A, p, -X0, A, p); }
    // eggs and darts between them, light eggs in dark hollows
    if (x < 4) { const E = [[0.235, 0.01], [0.206, 0.04], [0.178, 0.014]], g = (k, j) => j === 1 ? (k % 2 ? 1.06 : 0.62) : 0.55, out = (k, j) => E[j][1] - (k % 2 ? 0 : 0.012 * (j === 1)), n = 76, m = 34, h0 = 116.62, X = j => w + E[j][0]; for (const s of [-1, 1]) net(D, 2, n, (i, k) => { const j = s < 0 ? i : 2 - i; return [s * X(j), mix(h0, DOOR.top + E[j][0], k / n), out(k, j)]; }, { tone: (i, k) => g(k, i) }); net(D, m, 2, (k, i) => { const j = 2 - i; return [mix(-X(j), X(j), k / m), DOOR.top + E[j][0], out(k, j)]; }, { tone: (k, i) => g(k, i) }); }
    G.at(x, 0, DOOR.z, rot); G.use(0xa8a294, { sty: STY.lhCarved, seed: 98 }); const d = -0.35; G.quad(-w, y0, 0, -w, y0, d, -w, DOOR.top, d, -w, DOOR.top, 0); G.quad(w, y0, d, w, y0, 0, w, DOOR.top, 0, w, DOOR.top, d); G.quad(-w, DOOR.top, d, w, DOOR.top, d, w, DOOR.top, 0, -w, DOOR.top, 0); }
  G.at(); D.at(); const x0 = 3.47, x1 = 4.53, r0 = 47.7, r1 = 49.47, top = 120.02; G.use(0x9c9584, { sty: STY.lhCarved, seed: 99 }); G.wall(x0, r0, x1, r0, 116.5, top); G.wall(x1, r1, x0, r1, 116.5, top); for (const [p, s] of [[x0, 1], [x1, -1]]) { const W = (u, v, l, m) => s > 0 ? G.wall(p, v, p, u, l, m) : G.wall(p, u, p, v, l, m); W(r0, d0, 116.5, top); W(d1, r1, 116.5, top); W(d0, d1, DOOR.top, top); }
  G.use(0x847d6d, { sty: STY.lhCarved }); G.quad(x0, top, r0, x1, top, r0, x1, top, r1, x0, top, r1); for (const [o, l, m] of [[0.09, 119.92, top], [0.05, 119.82, 119.92], [0.025, 119.66, 119.82]]) { G.use(0xa39c8a, { sty: STY.lhCarved }); G.box(x0, l, r0, x1, m, r0 + o, 'klrt'); G.box(x0, l, r1 - o, x1, m, r1, 'flrt'); G.box(x0, l, r0, x0 + o, m, r1, 'lfkt'); G.box(x1 - o, l, r0, x1, m, r1, 'rfkt'); }
  G.use(C.pave, { sty: STY.lhStain, seed: 100 }); G.quad(3.09, DOOR.y, d1, 4.6, DOOR.y, d1, 4.6, DOOR.y, d0, 3.09, DOOR.y, d0); G.quad(x0, DOOR.y - 0.005, r1, x1, DOOR.y - 0.005, r1, x1, DOOR.y - 0.005, r0, x0, DOOR.y - 0.005, r0); G.wall(3.09, d0, 3.09, d1, 116.2, DOOR.y); G.wall(4.6, d0, 4.6, d1, DOOR.y - 0.02, Y.floor); G.quad(4.6, Y.floor, d1, 4.95, Y.floor, d1, 4.95, Y.floor, d0, 4.6, Y.floor, d0);
}
// ---- the vault: lozenges between broad ribs with two kinds of flowers, a sunk border of paired leaves at both ends ----
const NA = 5, NZ = 4, EDGE = 0.6;
function vault(D) {
  const { r, c, z0, z1 } = VAULT, d = (z1 - z0 - 2 * EDGE) / NZ, P = (a, z, h) => { const q = a * Math.PI / 2, k = r - h; return [k * Math.sin(q), c + k * Math.cos(q), z]; }, len = Math.PI / 2 * r; // a: 0 crown … 1 springing
  const rib = (a, za, b, zb, w, h0, h1) => { const lx = (b - a) * len, lz = zb - za, l = Math.hypot(lx, lz), ea = lz / l * w / len, ez = -lx / l * w, V = (q, z, k, h) => P(q + ea * k, z + ez * k, h); const a0 = V(a, za, 1, h1), a1 = V(a, za, -1, h1), b0 = V(b, zb, 1, h1), b1 = V(b, zb, -1, h1); D.quad(...a0, ...b0, ...b1, ...a1); D.quad(...V(a, za, 1.25, h0), ...V(b, zb, 1.25, h0), ...b0, ...a0); D.quad(...a1, ...b1, ...V(b, zb, -1.25, h0), ...V(a, za, -1.25, h0)); };
  D.use(0xb6ab93, { sty: STY.lhCarved, seed: 96 }); for (let i = 0; i < NA; i++) for (let j = 0; j < NZ; j++) for (const [p, q] of [[0, 1], [1, 0]]) { const za = z0 + EDGE + (j + p) * d, zb = z0 + EDGE + (j + q) * d, h = p ? 0.057 : 0.06; rib(i / NA, za, (i + 0.5) / NA, (za + zb) / 2, 0.05, 0, h); rib((i + 0.5) / NA, (za + zb) / 2, (i + 1) / NA, zb, 0.05, 0, h); }
  for (const [z, w] of [[0.045, 0.045], [0.45, 0.04], [0.55, 0.045]]) for (const e of [z0 + z, z1 - z]) for (let i = 0; i < 12; i++) rib(i / 12, e, (i + 1) / 12, e, w, 0, z === 0.45 ? 0.045 : 0.065);
  // a flower at (a, z): petals of two triangles with a ridge, a button in the middle
  const C0 = D.C, at = (a, z, q, w, h) => P(a + q * Math.sin(w) / len, z + q * Math.cos(w), h), petal = (a, z, w, r0, r1, half, h0, h1) => { const A = at(a, z, r0, w, h0), B = at(a, z, r1, w, h1), L = at(a, z, (r0 + r1) * 0.55, w - half, h0 * 0.4), R = at(a, z, (r0 + r1) * 0.55, w + half, h0 * 0.4); D.tri(...A, ...B, ...L); D.tri(...A, ...R, ...B); };
  const flowers = []; for (let i = 0; i < NA; i++) { for (let j = 0; j < NZ; j++) flowers.push([i / NA, z0 + EDGE + (j + 0.5) * d, 0]); for (let j = 1; j < NZ; j++) flowers.push([(i + 0.5) / NA, z0 + EDGE + j * d, 1]); }
  for (const [a, z, kind] of flowers) { const half = w => a || Math.sin(w) > -0.01; D.C = tint(C0, 0.95); if (kind) for (let k = 0; k < 4; k++) for (const e of [-0.32, 0.32]) petal(a, z, k * 1.5708 + 0.7854 + e, 0.045, 0.21, 0.34, 0.06, 0.015); else for (let k = 0; k < 10; k++) if (half(k * 0.62832)) petal(a, z, k * 0.62832, 0.05, 0.2, 0.3, 0.055, 0.02); D.C = tint(C0, 1.05); for (let k = 0; k < 6; k++) if (half(k * 1.0472 + 0.5236)) D.tri(...at(a, z, 0, 0, 0.085), ...at(a, z, 0.062, k * 1.0472 + 1.0472, 0.04), ...at(a, z, 0.062, k * 1.0472, 0.04)); }
  D.C = tint(C0, 0.92); for (const e of [z0 + 0.25, z1 - 0.25]) for (let i = 0; i < 10; i++) { const a = (i + 0.62) / 10; for (const s of [-1, 1]) { const A = P(a + 0.035, e, 0.045), B = P(a - 0.05, e + s * 0.13, 0.03), L = P(a + 0.012, e + s * 0.13, 0.005), R = P(a - 0.03, e + s * 0.03, 0.005); s > 0 ? (D.tri(...A, ...B, ...R), D.tri(...A, ...L, ...B)) : (D.tri(...A, ...R, ...B), D.tri(...A, ...B, ...L)); } }
  D.C = C0;
}
// ---- archivolt on one face (f: 0 towards the drive, PI towards the court): plain band, dark leaf moulding, beads, two flat bands with a fret between them; widths from a photograph taken in the court ----
const LEAVES = 40; // on a quarter
function archivolt(G, D, f, near) {
  const { c, z0, z1 } = VAULT, S = 123, Z = f ? -z0 : z1, s = f ? -1 : 1, from = f ? Math.PI / 2 : 0, to = from + Math.PI / 2, n = near ? 20 : 6;
  const band = L => { hoop(G, 0, c, L.map(([r, z]) => [r, Z + z]), n, from, to); for (let i = 0; i + 1 < L.length; i++) { const [p, u] = L[i], [q, v] = L[i + 1]; s > 0 ? G.quad(q, S, Z + v, p, S, Z + u, p, c, Z + u, q, c, Z + v) : G.quad(-p, S, Z + u, -q, S, Z + v, -q, c, Z + v, -p, c, Z + u); } };
  G.at(0, 0, 0, f); G.use(C.carved, { sty: STY.lhCarved, seed: 89 }); if (!near) { band([[2.9, 0], [2.88, 0.07], [2.36, 0.03], [2.35, 0]]); G.at(); return; }
  band([[2.9, 0], [2.9, 0.078], [2.833, 0.08]]); G.use(0x5a5548, { sty: STY.lhCarved }); band([[2.833, 0.08], [2.831, 0.045], [2.737, 0.028]]); G.use(C.light, { sty: STY.lhCarved, seed: 90 }); band([[2.737, 0.028], [2.69, 0.034], [2.532, 0.036], [2.53, 0.048], [2.482, 0.046], [2.48, 0.028], [2.355, 0.026], [2.35, 0]]); G.at();
  D.at(0, 0, 0, f); D.use(C.carved, { sty: STY.lhCarved, seed: 90 }); const ang = t => from + Math.PI / 2 * t, on = (r, t, z) => [r * Math.cos(ang(t)), c + r * Math.sin(ang(t)), Z + z];
  net(D, 2, LEAVES * 3, (i, j) => on([2.739, 2.786, 2.829][i], j / LEAVES / 3, j % 3 ? [0.034, 0.066, 0.07][i] : [0.03, 0.036, 0.046][i]), { tone: (i, j) => j % 3 ? [0.6, 0.98, 0.8][i] : 0.36 });
  net(D, 2, LEAVES * 2, (i, j) => on([2.692, 2.712, 2.733][i], j / LEAVES / 2, i === 1 ? (j % 2 ? 0.066 : 0.046) : 0.034), { tone: (i, j) => i === 1 ? (j % 2 ? 1.06 : 0.5) : 0.6 });
  D.use(0x6f695c, { sty: STY.lhCarved }); for (let k = 0; k < 60; k++) { const a = (k + 0.25) / 60, b = (k + 0.75) / 60; D.quad(...on(2.492, b, 0.052), ...on(2.492, a, 0.052), ...on(2.52, a, 0.053), ...on(2.52, b, 0.053)); } D.at();
}
// ---- the gate: two leaves of zinc-coated flat bars on each side, parked one behind the other through the doorways, wheels under the free ends ----
export function gate(D) {
  const L = 1.07, foot = 116.56, top = 118.87, rot = Math.atan2(-(48.4 - 47.86), 4.12 - 1.94), c = Math.cos(rot), s = Math.sin(rot);
  for (const [o, first] of [[0, true], [L + 0.05, false]]) {
    D.at(1.94 + o * c, 0, 47.86 - o * s, rot); D.use(0x8b9193, { sty: STY.smooth, rough: 0.45, seed: 401 }); const box = (x0, y0, x1, y1, t = 0.007) => D.box(x0, y0, -t, x1, y1, t, '');
    box(0, foot - 0.04, 0.05, top, 0.025); box(L - 0.05, foot - 0.04, L, top - 0.02, 0.025); box(0.05, foot, L - 0.05, foot + 0.24); box(0.05, 117.7, L - 0.05, 117.81, 0.016);
    for (let k = 0; k < 7; k++) { const x = 0.05 + (k + 0.7) * (L - 0.1) / 7.4, w = 0.022, t = 0.0065; for (const f of [1, -1]) D.quad(x - w * f, foot + 0.24, t * f, x + w * f, foot + 0.24, t * f, x + w * f, top - 0.03 - 0.03 * f, t * f, x - w * f, top - 0.03 + 0.03 * f, t * f); for (const f of [1, -1]) D.quad(x + w * f, foot + 0.24, t * f, x + w * f, foot + 0.24, -t * f, x + w * f, top - 0.06 + (f < 0 ? 0.06 : 0), -t * f, x + w * f, top - 0.06 + (f < 0 ? 0.06 : 0), t * f); D.quad(x - w, top, t, x + w, top - 0.06, t, x + w, top - 0.06, -t, x - w, top, -t); }
    D.use(0x232426, { sty: STY.paint, rough: 0.5 }); const x = first ? L - 0.13 : 0.05; D.box(x, 117.64, -0.05, x + 0.08, 117.85, 0.05, ''); if (first) for (const z of [-0.05, 0.05]) { const q = i => [0.09 + 0.062 * Math.cos(i * Math.PI / 5), foot - 0.012 + 0.062 * Math.sin(i * Math.PI / 5)]; for (let i = 0; i < 10; i++) { const [a, b] = q(i), [e, f] = q(i + 1); D.quad(a, b, z + 0.02, a, b, z - 0.02, e, f, z - 0.02, e, f, z + 0.02); z > 0 ? D.tri(0.09, foot - 0.012, z + 0.02, a, b, z + 0.02, e, f, z + 0.02) : D.tri(0.09, foot - 0.012, z - 0.02, e, f, z - 0.02, a, b, z - 0.02); } } }
  D.at();
}
// Bronze plaque on the court side of one pier.
export function plaque(D) { D.at(0, 0, 0, Math.PI); D.use(0x4a4a40, { sty: STY.lhBronze, rough: 0.45 }); const x0 = -4.4, x1 = -3.4, y0 = 117.9, y1 = 118.45, z = -46.592, e = 0.03; D.box(x0, y0, -46.62, x1, y1, z, 'k');
  D.use(0x6b6654, { sty: STY.lhBronze, rough: 0.4 }); for (const [a, b, c, d] of [[x0, y0, x1, y0 + e], [x0, y1 - e, x1, y1], [x0, y0 + e, x0 + e, y1 - e], [x1 - e, y0 + e, x1, y1 - e]]) D.box(a, b, z, c, d, z + 0.011, 'k');
  D.use(0x8a8064, { sty: STY.lhBronze, rough: 0.34 }); [[0.62, 0.034], [0.44, 0.022], [0.8, 0.017], [0.74, 0.017], [0.78, 0.017], [0.36, 0.022]].forEach(([w, h], r) => { const y = y1 - 0.105 - r * 0.071 - h / 2; let x = (x0 + x1 - w) / 2, n = 0; const end = x + w; while (x < end - h * 0.4) { const l = h * (0.42 + 0.3 * rnd(r, n, 31)); if (rnd(r, n, 32) > 0.17) D.box(x, y, z, Math.min(x + l, end), y + h, z + 0.005, 'kb'); x += l + h * 0.22; n++; } }); D.at(); } // letters one cannot read, as from three metres away
