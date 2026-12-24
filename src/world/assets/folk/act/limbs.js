// Arms and legs solved the way the skeleton is built. Elbows and knees are hinges: in all captured clips the forearm and the shin turn about one fixed axis of the bone above them. So the whole
// attitude of a limb follows from three things: where it begins, where it ends and to which side the middle joint points. Nothing twists that cannot twist in a body.
//   const l = limbs(b)                        measures of one person, worked out once
//   bend(l.arm[i], x, y, z, px, py, pz)       wrist (or ankle) to a point; elbow (knee) towards direction p. Returns how much of the way was too far (metres)
//   shoulder(b, L, i, x, y, z, w)             the collar bone goes along with a hand that is far out or high up
import { B } from '../rig.js'; import * as K from '../pose.js';
const { Q, T, I } = K, { hypot, sqrt, acos, atan2, max } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const unit = v => { const l = 1 / (hypot(v[0], v[1], v[2]) || 1); return [v[0] * l, v[1] * l, v[2] * l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], off = (a, n) => { const d = dot(a, n); return unit([a[0] - n[0] * d, a[1] - n[1] * d, a[2] - n[2] * d]); };
const conj = q => { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; return q; };
// Hinges on the left side, measured in the clips; the right side is their mirror image.
const ELBOW = [-.684, -.715, -.144], KNEE = [.961, .040, -.275];
export function limbs(b) {
  if (b.limbs) return b.limbs; const at = n => [0, 1, 2].map(c => b.b[B[n] * 3 + c] * b.k), sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
  const make = (i, up, lo, end, axis, least) => { const s = i ? 'R' : 'L', a = sub(at(lo + s), at(up + s)), f = sub(at(end + s), at(lo + s)), u = unit(a), v = unit(f), h = off(i ? [axis[0], -axis[1], -axis[2]] : axis, u), q = new Float64Array(4); K.basis(q, ...u, ...h); return { up: B[up + s], lo: B[lo + s], end: B[end + s], L1: hypot(...a), L2: hypot(...f), h, inv: conj(q), rest: atan2(dot(cross(u, v), h), dot(u, v)), least: least * (hypot(...a) + hypot(...f)), bent: 0 }; };
  const l = b.limbs = { arm: [0, 1].map(i => make(i, 'arm', 'fore', 'hand', ELBOW, .25)), leg: [0, 1].map(i => make(i, 'thigh', 'shin', 'foot', KNEE, .20)) }; l.A = l.arm[0].L1 + l.arm[0].L2; l.L = l.leg[0].L1 + l.leg[0].L2; return l;
}
const q0 = new Float64Array(4), q1 = new Float64Array(4), V = new Float64Array(3);
export function bend(l, x, y, z, px, py, pz) {
  const A = l.up * 3, M = l.lo * 3, E = l.end * 3, { L1, L2, h } = l; let dx = x - T[A], dy = y - T[A + 1], dz = z - T[A + 2]; const d = hypot(dx, dy, dz) || 1e-6, D = clamp(d, l.least, (L1 + L2) * .9990); dx /= d; dy /= d; dz /= d;
  let k = px * dx + py * dy + pz * dz, ex = px - dx * k, ey = py - dy * k, ez = pz - dz * k, l0 = hypot(ex, ey, ez); if (l0 < 1e-4) { ex = dy; ey = -dx; ez = 0; k = ex * dx + ey * dy; ex -= dx * k; ey -= dy * k; ez -= dz * k; l0 = hypot(ex, ey, ez) || 1; } ex /= l0; ey /= l0; ez /= l0;
  const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = sqrt(1 - ca * ca), ux = dx * ca + ex * sa, uy = dy * ca + ey * sa, uz = dz * ca + ez * sa, vx = (dx * D - ux * L1) / L2, vy = (dy * D - uy * L1) / L2, vz = (dz * D - uz * L1) / L2;
  K.basis(q0, ux, uy, uz, ey * dz - ez * dy, ez * dx - ex * dz, ex * dy - ey * dx); K.mul(Q, l.up * 4, q0, 0, l.inv, 0); l.bent = acos(clamp(ux * vx + uy * vy + uz * vz, -1, 1)); K.about(q1, h[0], h[1], h[2], l.bent - l.rest); K.mul(Q, l.lo * 4, Q, l.up * 4, q1, 0);
  T[M] = T[A] + ux * L1; T[M + 1] = T[A + 1] + uy * L1; T[M + 2] = T[A + 2] + uz * L1; T[E] = T[M] + vx * L2; T[E + 1] = T[M + 1] + vy * L2; T[E + 2] = T[M + 2] + vz * L2; return d - D;
}
// The shoulder joint sits on the collar bone, which rises once the arm is lifted beyond some thirty degrees and swings forward with a long reach: about a third of what the arm does.
export function shoulder(b, L, i, x, y, z, w = 1) {
  const a = I.arm[i], c = I.clav[i], s = i ? -1 : 1, l = b.limbs, dx = x - T[a * 3], dy = y - T[a * 3 + 1], dz = z - T[a * 3 + 2], d = hypot(dx, dy, dz) || 1, S = B.spine2 * 4;
  K.rot(Q, S, 0, 1, 0, V); const ux = V[0], uy = V[1], uz = V[2]; K.rot(Q, S, 0, 0, 1, V); const fx = V[0], fy = V[1], fz = V[2], up = (dx * ux + dy * uy + dz * uz) / d, fw = (dx * fx + dy * fy + dz * fz) / d, far = d / l.A;
  const lift = w * (.42 * ease(-.35, .95, up) + .10 * ease(.80, 1.12, far)), fore = w * (.30 * max(0, fw) * ease(.62, 1.08, far) - .22 * max(0, -fw)); if (lift < 1e-3 && Math.abs(fore) < 1e-3) return;
  K.about(q0, fx, fy, fz, s * lift); K.about(q1, ux, uy, uz, -s * fore); K.turn(c, q0); K.turn(c, q1); K.below(b, L, c);
}
// Elbow (or knee) of a limb whose end lies at x, y, z, for a direction p: only the place, to try out attitudes cheaply.
export function middle(l, x, y, z, px, py, pz, o) {
  const A = l.up * 3, { L1, L2 } = l; let dx = x - T[A], dy = y - T[A + 1], dz = z - T[A + 2]; const d = hypot(dx, dy, dz) || 1e-6, D = clamp(d, l.least, (L1 + L2) * .999); dx /= d; dy /= d; dz /= d; const k = px * dx + py * dy + pz * dz; let ex = px - dx * k, ey = py - dy * k, ez = pz - dz * k; const n = 1 / (hypot(ex, ey, ez) || 1), ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = sqrt(1 - ca * ca) * n; o[0] = T[A] + (dx * ca + ex * sa) * L1; o[1] = T[A + 1] + (dy * ca + ey * sa) * L1; o[2] = T[A + 2] + (dz * ca + ez * sa) * L1; return o;
}
