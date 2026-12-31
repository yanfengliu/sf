// A pose of a cat as one row of numbers, and the quick way from there to where every bone is. Poses in this form can be mixed and moved on by a movement (moves.js) for every picture without making new objects. No three.js.
//   row(description)     a pose of pose.js as such a row
//   solve(row, frame, floor)   fills frame.P (joints, mm) and frame.Q (turns) for all bones; answers how many mm the paws miss their places. floor: how high the ground is that the tail may lie on
//   bring(g, frame, small, out)   from the bones as a cat was grown (g.P, g.Q) to that frame, with the small movements of stir.js on top: eight numbers a bone as look.js reads them
import { B, BONES, PARENT, REST as J, about, inv, mul, turn, unit, ypr } from './bones.js';
import { put } from './pose.js';
import { stir } from './stir.js';

const { sqrt, abs, min, max, hypot, sin, cos } = Math, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], jt = b => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]];
// Where what stands in a row. LEG + 17 for every leg (left and right in front, left and right behind): the joint of the toes (3), the turn of the paw (4), where elbow or knee looks (3), how far the toes are bent (1), the shoulder blade: turned (3) and pushed (3)
export const HIPS = 0, HIPQ = 3, CHEST = 7, CHESTQ = 10, ARCH = 14, HEAD = 16, HEADQ = 19, NECK = 23, LEG = 26, TAIL = 94, ALL = 134, TOE = 0, PAW = 3, BEND = 7, CURL = 10, SWING = 11, SLIDE = 14, LEGS = ['foreL', 'foreR', 'hindL', 'hindR'];
export const legAt = i => LEG + i * 17;
const D = Math.PI / 180, OFF = new Float64Array(BONES * 3); for (let b = 0; b < BONES; b++) if (PARENT[b] >= 0) for (let k = 0; k < 3; k++) OFF[b * 3 + k] = J[b * 3 + k] - J[PARENT[b] * 3 + k];
const NODS = about(1, 0, 0, -0.2), CH = [0, 180, 90], EYES = [0, 235.5, 231.5], SPINE = [B.loinB, B.loinF, B.ribB, B.ribF], ON = [0.22, 0.5, 0.78, 1], KA = [0.8, 0.45, -0.45, 0], NECKS = [B.neck1, B.neck2, B.neck3, B.head], FACE = ['jaw', 'earL', 'earR', 'eyeL', 'eyeR', 'upL', 'upR', 'lowL', 'lowR'].map(n => B[n]), TAILS = Array.from({ length: 10 }, (_, i) => B['tail' + i]);

export function row(o) {
  const S = put(o), d = new Float64Array(ALL), chest = ypr(...o.chest.turn), hips = ypr(...o.hips.turn); d.set(S.P[B.pelvis], HIPS); d.set(hips, HIPQ); d.set(S.at('ribF', CH), CHEST); d.set(chest, CHESTQ); d.set(o.arch ?? [0, 0], ARCH); d.set(o.head.at, HEAD); d.set(mul(ypr(...o.head.turn), NODS), HEADQ); d.set(o.neck ?? [0, 0.35, 0], NECK);
  LEGS.forEach((n, i) => { const l = o[n], a = legAt(i), m = i & 1 ? -1 : 1, s = i & 1 ? 'R' : 'L', hind = i > 1; d.set(S.P[B[(hind ? 'toesH' : 'toesF') + s]], a + TOE); d.set(S.Q[B[(hind ? 'met' : 'palm') + s]], a + PAW); d.set(l ? l.bend ?? turn(hind ? hips : chest, hind ? [m * 0.35, 0.2, 1] : [m * 0.3, -0.2, -1]) : LIMB[i].looks, a + BEND); d[a + CURL] = (l?.toes ?? 0) * D; if (!hind) { const w = l?.swing ?? [0, 0, 0], z = l?.slide ?? [0, 0, 0]; d.set([w[0] * D, m * (w[1] ?? 0) * D, m * (w[2] ?? 0) * D, m * z[0], z[1], z[2]], a + SWING); } });
  TAILS.forEach((b, i) => d.set(mul(inv(S.Q[PARENT[b]]), S.Q[b]), TAIL + i * 4)); return d;
}

// ---- small sums that write into rows
function rot(o, a, Q, q, x, y, z) { const X = Q[q], Y = Q[q + 1], Z = Q[q + 2], W = Q[q + 3], tx = 2 * (Y * z - Z * y), ty = 2 * (Z * x - X * z), tz = 2 * (X * y - Y * x); o[a] = x + W * tx + Y * tz - Z * ty; o[a + 1] = y + W * ty + Z * tx - X * tz; o[a + 2] = z + W * tz + X * ty - Y * tx; }
function times(o, a, P, p, Q, q) { const x = P[p], y = P[p + 1], z = P[p + 2], w = P[p + 3], X = Q[q], Y = Q[q + 1], Z = Q[q + 2], W = Q[q + 3]; o[a] = w * X + x * W + y * Z - z * Y; o[a + 1] = w * Y - x * Z + y * W + z * X; o[a + 2] = w * Z + x * Y - y * X + z * W; o[a + 3] = w * W - x * X - y * Y - z * Z; }
function euler(o, a, yaw, nod, lean) { const sy = sin(yaw / 2), cy = cos(yaw / 2), sx = sin(nod / 2), cx = cos(nod / 2), sz = sin(lean / 2), cz = cos(lean / 2), x = cy * sx, y = sy * cx, z = -sy * sx, w = cy * cx; o[a] = x * cz + y * sz; o[a + 1] = y * cz - x * sz; o[a + 2] = w * sz + z * cz; o[a + 3] = w * cz - z * sz; }
export function mixTurn(o, i, a, ai, b, bi, t) { const s = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3] < 0 ? -t : t, r = 1 - t, x = a[ai] * r + b[bi] * s, y = a[ai + 1] * r + b[bi + 1] * s, z = a[ai + 2] * r + b[bi + 2] * s, w = a[ai + 3] * r + b[bi + 3] * s, l = 1 / (sqrt(x * x + y * y + z * z + w * w) || 1); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l; }
// The turn that brings z on to (zx zy zz) with y towards (ux uy uz)
function look(o, a, zx, zy, zz, ux, uy, uz) {
  let l = 1 / (sqrt(zx * zx + zy * zy + zz * zz) || 1); zx *= l; zy *= l; zz *= l; let xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx; l = 1 / (sqrt(xx * xx + xy * xy + xz * xz) || 1); xx *= l; xy *= l; xz *= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, t = xx + yy + zz; let s;
  if (t > 0) { s = sqrt(t + 1) * 2; o[a] = (yz - zy) / s; o[a + 1] = (zx - xz) / s; o[a + 2] = (xy - yx) / s; o[a + 3] = s / 4; } else if (xx > yy && xx > zz) { s = sqrt(1 + xx - yy - zz) * 2; o[a] = s / 4; o[a + 1] = (yx + xy) / s; o[a + 2] = (zx + xz) / s; o[a + 3] = (yz - zy) / s; } else if (yy > zz) { s = sqrt(1 + yy - xx - zz) * 2; o[a] = (yx + xy) / s; o[a + 1] = s / 4; o[a + 2] = (zy + yz) / s; o[a + 3] = (zx - xz) / s; } else { s = sqrt(1 + zz - xx - yy) * 2; o[a] = (zx + xz) / s; o[a + 1] = (zy + yz) / s; o[a + 2] = s / 4; o[a + 3] = (xy - yx) / s; }
}
const back = (o, i, a, ai) => { o[i] = -a[ai]; o[i + 1] = -a[ai + 1]; o[i + 2] = -a[ai + 2]; o[i + 3] = a[ai + 3]; };

// ---- what never changes: how the legs and the neck lie at rest
const frameAt = (z, u) => { const q = [0, 0, 0, 1]; look(q, 0, z[0], z[1], z[2], u[0], u[1], u[2]); return inv(q); };
// How long a leg is when it is all but straight: quite straight makes the knee snap
export const LONG = i => (LIMB[i].l1 + LIMB[i].l2) * 0.972;
const LIMB = LEGS.map((n, i) => { const s = i & 1 ? 'R' : 'L', hind = i > 1, a = B[(hind ? 'fem' : 'arm') + s], b = B[(hind ? 'tib' : 'fore') + s], c = B[(hind ? 'met' : 'palm') + s], t = B[(hind ? 'toesH' : 'toesF') + s], ja = jt(a), jb = jt(b), jc = jt(c), ru = unit(sub(jc, ja)), e = sub(jb, ja), ed = e[0] * ru[0] + e[1] * ru[1] + e[2] * ru[2], looks = unit(sub(e, ru.map(v => v * ed))), x0 = cross(ru, looks), f = v => { const u = unit(v); return Float64Array.from(frameAt(u, cross(u, x0))); }; return { a, b, c, t, scap: hind ? -1 : B['scap' + s], l1: hypot(...e), l2: hypot(...sub(jc, jb)), fa: f(e), fb: f(sub(jc, jb)), foot: sub(jt(t), jc), looks }; });
const NLEN = [0, 1, 2].map(i => hypot(...sub(jt(NECKS[i + 1]), jt(NECKS[i])))), NSUM = NLEN[0] + NLEN[1] + NLEN[2], NREST = [0, 1, 2].map(i => Float64Array.from(frameAt(sub(jt(NECKS[i + 1]), jt(NECKS[i])), [0, 1, 0]))), HOFF = sub(EYES, jt(B.head)), T = new Float64Array(32), NP = new Float64Array(12);

export class Frame { constructor() { this.P = new Float64Array(BONES * 3); this.Q = new Float64Array(BONES * 4); } }
// Puts the joint of bone b where its parent carries it
function hang(P, Q, b) { const u = PARENT[b], i = b * 3; rot(P, i, Q, u * 4, OFF[i], OFF[i + 1], OFF[i + 2]); P[i] += P[u * 3]; P[i + 1] += P[u * 3 + 1]; P[i + 2] += P[u * 3 + 2]; }

// The spine from the hips to the chest, then all of it to where the chest is
function spine(d, { P, Q }) {
  const p0 = B.pelvis; for (let k = 0; k < 3; k++) P[p0 * 3 + k] = d[HIPS + k]; for (let k = 0; k < 4; k++) Q[p0 * 4 + k] = d[HIPQ + k];
  for (let i = 0; i < 4; i++) { const b = SPINE[i]; hang(P, Q, b); mixTurn(T, 0, d, HIPQ, d, CHESTQ, ON[i]); if (i < 3) { euler(T, 4, d[ARCH + 1] * KA[i] * D, d[ARCH] * KA[i] * D, 0); times(Q, b * 4, T, 0, T, 4); } else for (let k = 0; k < 4; k++) Q[b * 4 + k] = T[k]; }
  const r = B.ribF; rot(T, 0, Q, r * 4, CH[0] - J[r * 3], CH[1] - J[r * 3 + 1], CH[2] - J[r * 3 + 2]); for (let k = 0; k < 3; k++) { const m = d[CHEST + k] - T[k] - P[r * 3 + k]; P[p0 * 3 + k] += m; for (let i = 0; i < 4; i++) P[SPINE[i] * 3 + k] += m; }
}
// The shoulder blade of a fore leg, then the joint its leg hangs from
function hip(d, { P, Q }, L, a) { if (L.scap >= 0) { const b = L.scap; hang(P, Q, b); rot(T, 0, d, CHESTQ, d[a + SLIDE], d[a + SLIDE + 1], d[a + SLIDE + 2]); for (let k = 0; k < 3; k++) P[b * 3 + k] += T[k]; euler(T, 4, d[a + SWING + 1], d[a + SWING], d[a + SWING + 2]); times(Q, b * 4, Q, PARENT[b] * 4, T, 4); } hang(P, Q, L.a); }
// For each leg the way from the hip or the shoulder to the heel or the wrist: out[i * 3 ..] (mm). Lays out no more of the cat than it needs
export function spans(d, S, out) { spine(d, S); for (let i = 0; i < 4; i++) { const L = LIMB[i], a = legAt(i); hip(d, S, L, a); rot(T, 0, d, a + PAW, L.foot[0], L.foot[1], L.foot[2]); for (let k = 0; k < 3; k++) out[i * 3 + k] = d[a + k] - T[k] - S.P[L.a * 3 + k]; } return out; }

export function solve(d, S = new Frame(), floor = -1e9) {
  const { P, Q } = S; let miss = 0; spine(d, S);
  // the head is where it was asked to be, the neck reaches for it
  hang(P, Q, NECKS[0]); rot(T, 0, d, HEADQ, HOFF[0], HOFF[1], HOFF[2]); const n1 = NECKS[0] * 3, ax = P[n1], ay = P[n1 + 1], az = P[n1 + 2]; let zx = d[HEAD] - T[0], zy = d[HEAD + 1] - T[1], zz = d[HEAD + 2] - T[2]; const dx = zx - ax, dy = zy - ay, dz = zz - az, far = sqrt(dx * dx + dy * dy + dz * dz) || 1; let s = 0; NP[0] = ax; NP[1] = ay; NP[2] = az;
  for (let i = 0; i < 3; i++) { s += NLEN[i]; const t = s / NSUM, w = NSUM * t * (1 - t) * 2; NP[i * 3 + 3] = ax + dx * t + d[NECK] * w; NP[i * 3 + 4] = ay + dy * t + d[NECK + 1] * w; NP[i * 3 + 5] = az + dz * t + d[NECK + 2] * w; } if (far > NSUM) { const k = NSUM / far; zx = ax + dx * k; zy = ay + dy * k; zz = az + dz * k; }
  for (let q = 0; q < 14; q++) { NP[9] = zx; NP[10] = zy; NP[11] = zz; for (let i = 2; i >= 0; i--) { const a = i * 3, x = NP[a] - NP[a + 3], y = NP[a + 1] - NP[a + 4], z = NP[a + 2] - NP[a + 5], l = NLEN[i] / (sqrt(x * x + y * y + z * z) || 1); NP[a] = NP[a + 3] + x * l; NP[a + 1] = NP[a + 4] + y * l; NP[a + 2] = NP[a + 5] + z * l; } NP[0] = ax; NP[1] = ay; NP[2] = az; for (let i = 0; i < 3; i++) { const a = i * 3, x = NP[a + 3] - NP[a], y = NP[a + 4] - NP[a + 1], z = NP[a + 5] - NP[a + 2], l = NLEN[i] / (sqrt(x * x + y * y + z * z) || 1); NP[a + 3] = NP[a] + x * l; NP[a + 4] = NP[a + 1] + y * l; NP[a + 5] = NP[a + 2] + z * l; } }
  for (let i = 0; i < 3; i++) { const b = NECKS[i], a = i * 3; for (let k = 0; k < 3; k++) P[b * 3 + k] = NP[a + k]; mixTurn(T, 0, d, CHESTQ, d, HEADQ, (i + 0.5) / 3.2); rot(T, 4, T, 0, 0, 1, 0); look(T, 8, NP[a + 3] - NP[a], NP[a + 4] - NP[a + 1], NP[a + 5] - NP[a + 2], T[4], T[5], T[6]); times(Q, b * 4, T, 8, NREST[i], 0); }
  const h = NECKS[3]; for (let k = 0; k < 3; k++) P[h * 3 + k] = NP[9 + k]; for (let k = 0; k < 4; k++) Q[h * 4 + k] = d[HEADQ + k]; for (const b of FACE) { hang(P, Q, b); for (let k = 0; k < 4; k++) Q[b * 4 + k] = d[HEADQ + k]; }
  // legs: from shoulder blade or hip to where the paw stands
  for (let i = 0; i < 4; i++) {
    const L = LIMB[i], a = legAt(i); hip(d, S, L, a); const A = L.a * 3, E = L.b * 3, C = L.c * 3; rot(T, 0, d, a + PAW, L.foot[0], L.foot[1], L.foot[2]); let ux = d[a] - T[0] - P[A], uy = d[a + 1] - T[1] - P[A + 1], uz = d[a + 2] - T[2] - P[A + 2]; const l = sqrt(ux * ux + uy * uy + uz * uz) || 1, w = min(max(l, abs(L.l1 - L.l2) * 1.02), (L.l1 + L.l2) * 0.999); ux /= l; uy /= l; uz /= l; miss = max(miss, abs(l - w));
    const k0 = (L.l1 * L.l1 + w * w - L.l2 * L.l2) / (2 * w), hh = sqrt(max(0, L.l1 * L.l1 - k0 * k0)); let nx = d[a + BEND], ny = d[a + BEND + 1], nz = d[a + BEND + 2]; const pd = nx * ux + ny * uy + nz * uz; nx -= ux * pd; ny -= uy * pd; nz -= uz * pd; const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    P[E] = P[A] + ux * k0 + nx * hh; P[E + 1] = P[A + 1] + uy * k0 + ny * hh; P[E + 2] = P[A + 2] + uz * k0 + nz * hh; P[C] = P[A] + ux * w; P[C + 1] = P[A + 1] + uy * w; P[C + 2] = P[A + 2] + uz * w;
    const hx = uy * nz - uz * ny, hy = uz * nx - ux * nz, hz = ux * ny - uy * nx; for (const [q, f, b, l0, r0] of [[A, E, L.a, L.l1, L.fa], [E, C, L.b, L.l2, L.fb]]) { const gx = (P[f] - P[q]) / l0, gy = (P[f + 1] - P[q + 1]) / l0, gz = (P[f + 2] - P[q + 2]) / l0; look(T, 8, gx, gy, gz, gy * hz - gz * hy, gz * hx - gx * hz, gx * hy - gy * hx); times(Q, b * 4, T, 8, r0, 0); }
    for (let k = 0; k < 4; k++) Q[L.c * 4 + k] = d[a + PAW + k]; hang(P, Q, L.t); euler(T, 4, 0, d[a + CURL], 0); times(Q, L.t * 4, Q, L.c * 4, T, 4);
  }
  for (let i = 0; i < 10; i++) { const b = TAILS[i], q = b * 4, p = b * 3; hang(P, Q, b); times(Q, q, Q, PARENT[b] * 4, d, TAIL + i * 4); // the tail lies on the ground, not in it
    rot(T, 0, Q, q, 0, -9.5, -25.5); const low = floor + 9.5 - i * 0.4 - P[p + 1]; if (T[1] >= low) continue; const y = max(-27, min(27, low)), h = sqrt(T[0] * T[0] + T[2] * T[2]) || 1, k = sqrt(740.5 - y * y) / h, x = T[0] * k, z = T[2] * k, w = 740.5 + T[0] * x + T[1] * y + T[2] * z, ax = T[1] * z - T[2] * y, ay = T[2] * x - T[0] * z, az = T[0] * y - T[1] * x, l = 1 / (sqrt(ax * ax + ay * ay + az * az + w * w) || 1); T[4] = ax * l; T[5] = ay * l; T[6] = az * l; T[7] = w * l; for (let j = 0; j < 4; j++) T[8 + j] = Q[q + j]; times(Q, q, T, 4, T, 8); }
  return miss;
}

// The bones as grown (g) carried to where they are now (S), the small movements of a resting cat on top
const R1 = new Float64Array(4), T1 = new Float64Array(3), T2 = new Float64Array(3);
export function bring(g, S, small, out) {
  stir(S.P, S.Q, small, out); for (let b = 0; b < BONES; b++) { const i = b * 8, q = b * 4, p = b * 3; back(T, 0, g.Q, q); times(R1, 0, S.Q, q, T, 0); rot(T1, 0, R1, 0, g.P[p], g.P[p + 1], g.P[p + 2]); for (let k = 0; k < 3; k++) T1[k] = S.P[p + k] - T1[k]; rot(T2, 0, out, i, T1[0], T1[1], T1[2]); times(T, 4, out, i, R1, 0); for (let k = 0; k < 4; k++) out[i + k] = T[4 + k]; for (let k = 0; k < 3; k++) out[i + 4 + k] += T2[k]; } return out;
}
