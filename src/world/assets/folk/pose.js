// From local bone rotations (motion clips) to skinning matrices, with legs solved onto given footprints and hands onto given targets.
// Everything lives in flat arrays and quaternions, in world space: metres, y up. One pose costs about ten microseconds.
import { B, PARENT, COUNT, MOVED, SIDE } from './rig.js';
export const ROW = COUNT * 12; // floats per pose: three rows of [R | t] for every bone
export const Q = new Float64Array(COUNT * 4), T = new Float64Array(COUNT * 3);
const pair = n => SIDE.map(s => B[n + s]); export const I = Object.fromEntries(['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'foot', 'toe', 'shoulder', 'armTwist', 'elbow', 'foreTwist', 'hip', 'knee', 'eye', 'prop'].map(n => [n, pair(n)]));
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, V = new Float64Array(3), U = new Float64Array(3), q0 = new Float64Array(4), q1 = new Float64Array(4), q2 = new Float64Array(4);

// --- quaternions in flat arrays: o[oi] = a[ai] * b[bi] ----------------------------------------------------------------------------------------------------------
export function mul(o, oi, a, ai, b, bi) { const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3], bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3]; o[oi] = aw * bx + ax * bw + ay * bz - az * by; o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx; o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw; o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz; }
export function rot(q, i, x, y, z, o) { const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x); o[0] = x + w * tx + b * tz - c * ty; o[1] = y + w * ty + c * tx - a * tz; o[2] = z + w * tz + a * ty - b * tx; return o; }
export function norm(q, i) { const l = 1 / (Math.hypot(q[i], q[i + 1], q[i + 2], q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; }
export function mix(o, oi, a, ai, b, bi, t) { const d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3], s = d < 0 ? -t : t, u = 1 - t; for (let k = 0; k < 4; k++) o[oi + k] = a[ai + k] * u + b[bi + k] * s; norm(o, oi); }
export const about = (o, x, y, z, a) => { const s = Math.sin(a / 2); o[0] = x * s; o[1] = y * s; o[2] = z * s; o[3] = Math.cos(a / 2); return o; }; // rotation about a unit axis
// Shortest rotation taking unit vector a to unit vector b.
export function swing(o, ax, ay, az, bx, by, bz) { const d = ax * bx + ay * by + az * bz; if (d < -.99999) { o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0; return o; } o[0] = ay * bz - az * by; o[1] = az * bx - ax * bz; o[2] = ax * by - ay * bx; o[3] = 1 + d; norm(o, 0); return o; }
// Quaternion of the matrix whose columns are a, h and a x h (orthonormal).
export function basis(o, ax, ay, az, hx, hy, hz) {
  const cx = ay * hz - az * hy, cy = az * hx - ax * hz, cz = ax * hy - ay * hx, t = ax + hy + cz; let s;
  if (t > 0) { s = .5 / Math.sqrt(t + 1); o[3] = .25 / s; o[0] = (hz - cy) * s; o[1] = (cx - az) * s; o[2] = (ay - hx) * s; } else if (ax > hy && ax > cz) { s = 2 * Math.sqrt(1 + ax - hy - cz); o[3] = (hz - cy) / s; o[0] = .25 * s; o[1] = (hx + ay) / s; o[2] = (cx + az) / s; } else if (hy > cz) { s = 2 * Math.sqrt(1 + hy - ax - cz); o[3] = (cx - az) / s; o[0] = (hx + ay) / s; o[1] = .25 * s; o[2] = (cy + hz) / s; } else { s = 2 * Math.sqrt(1 + cz - ax - hy); o[3] = (ay - hx) / s; o[0] = (cx + az) / s; o[1] = (cy + hz) / s; o[2] = .25 * s; } return o;
}
const conj = (o, a, i) => { o[0] = -a[i]; o[1] = -a[i + 1]; o[2] = -a[i + 2]; o[3] = a[i + 3]; return o; };

export const STAND = [...[0, 1].flatMap(i => [[I.shoulder[i], I.arm[i]], [I.armTwist[i], I.arm[i]], [I.elbow[i], I.fore[i]], [I.foreTwist[i], I.fore[i]], [I.hip[i], I.thigh[i]], [I.knee[i], I.shin[i]], [I.prop[i], I.hand[i]]]), [B.hair, B.head], [B.bag, B.spine2]]; // helpers sit on the joint they help

// --- one person's proportions -----------------------------------------------------------------------------------------------------------------------------------
export class Build {
  // p: { bind: flat bone positions, H: height, foot: length of the sole, girth }, k: how much taller or shorter this one is
  constructor(p, k = 1) {
    this.p = p; this.k = k; this.H = p.H * k; const b = this.b = Float64Array.from(p.bind); for (const [i, j] of STAND) for (let c = 0; c < 3; c++) b[i * 3 + c] = b[j * 3 + c]; const off = this.off = new Float64Array(COUNT * 3), at = (n, c) => b[B[n] * 3 + c] * k, vec = (m, n) => [0, 1, 2].map(c => at(n, c) - at(m, c)), len = v => Math.hypot(...v), unit = v => { const l = len(v) || 1; return v.map(x => x / l); }; for (let i = 0; i < COUNT; i++) if (PARENT[i] >= 0) for (let c = 0; c < 3; c++) off[i * 3 + c] = (b[i * 3 + c] - b[PARENT[i] * 3 + c]) * k;
    this.leg = SIDE.map(s => ({ L1: len(vec('thigh' + s, 'shin' + s)), L2: len(vec('shin' + s, 'foot' + s)) })); this.arm = SIDE.map(s => ({ L1: len(vec('arm' + s, 'fore' + s)), L2: len(vec('fore' + s, 'hand' + s)), a: unit(vec('arm' + s, 'fore' + s)), f: unit(vec('fore' + s, 'hand' + s)) }));
    // Feet as the footstep planner wants them: heights of ankle and ball, how far the sole reaches forwards and back.
    this.foot = SIDE.map(s => { const t = vec('foot' + s, 'toe' + s), fl = Math.hypot(t[0], t[2]), f = [t[0] / fl, 0, t[2] / fl], S = p.sole * k, q = new Float64Array(4), c = new Float64Array(4); basis(q, ...f, 0, 1, 0); conj(c, q, 0); return { h: at('foot' + s, 1), ball: fl, th: at('toe' + s, 1), heel: .27 * S, tip: .70 * S - fl, f, c }; });
    this.L = this.leg[0].L1 + this.leg[0].L2; this.A = this.arm[0].L1 + this.arm[0].L2; this.ankle = this.foot[0].h; this.hipX = Math.abs(at('thighL', 0)); this.hipY = at('thighL', 1); this.pelvisY = at('pelvis', 1); this.halfHip = (p.girth ?? .19) * k; this.eyeY = at('eyeL', 1);
  }
}

// --- forward ----------------------------------------------------------------------------------------------------------------------------------------------------
// L: rotation of every moved bone relative to its parent (4 numbers each). The person stands at x, y, z turned by yaw; the pelvis is there itself.
const YAW = new Float64Array(4);
export function place(b, i) { const p = PARENT[i], o = b.off; rot(Q, p * 4, o[i * 3], o[i * 3 + 1], o[i * 3 + 2], V); T[i * 3] = T[p * 3] + V[0]; T[i * 3 + 1] = T[p * 3 + 1] + V[1]; T[i * 3 + 2] = T[p * 3 + 2] + V[2]; }
export function forward(b, L, x, y, z, yaw) { YAW[1] = Math.sin(yaw / 2); YAW[3] = Math.cos(yaw / 2); mul(Q, 0, YAW, 0, L, 0); T[0] = x; T[1] = y; T[2] = z; for (let i = 1; i < MOVED; i++) { mul(Q, i * 4, Q, PARENT[i] * 4, L, i * 4); place(b, i); } }
// Recomputes everything below bone i after its rotation changed. Bones come parents first.
const mark = new Uint8Array(COUNT);
export function below(b, L, i) { mark.fill(0, i, MOVED); mark[i] = 1; for (let k = i + 1; k < MOVED; k++) if (mark[PARENT[k]] && PARENT[k] >= i) { mark[k] = 1; mul(Q, k * 4, Q, PARENT[k] * 4, L, k * 4); place(b, k); } }
export function turn(i, q) { mul(q2, 0, q, 0, Q, i * 4); Q[i * 4] = q2[0]; Q[i * 4 + 1] = q2[1]; Q[i * 4 + 2] = q2[2]; Q[i * 4 + 3] = q2[3]; } // rotate bone i by q, given in world space

// Two bones a -> b -> c: put the end at x, y, z, keeping the way the middle joint bends. pole: optional direction for the middle joint.
function reach(a, m, e, L1, L2, x, y, z, px, py, pz) {
  const A = a * 3, M = m * 3, E = e * 3; let dx = x - T[A], dy = y - T[A + 1], dz = z - T[A + 2], d = Math.hypot(dx, dy, dz) || 1e-6; const D = clamp(d, Math.abs(L1 - L2) + .03, (L1 + L2) * .9992); dx /= d; dy /= d; dz /= d; let k = px * dx + py * dy + pz * dz, ex = px - dx * k, ey = py - dy * k, ez = pz - dz * k; const l = 1 / (Math.hypot(ex, ey, ez) || 1); ex *= l; ey *= l; ez *= l;
  const ca = clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca), ux = dx * ca + ex * sa, uy = dy * ca + ey * sa, uz = dz * ca + ez * sa, mx = T[A] + ux * L1, my = T[A + 1] + uy * L1, mz = T[A + 2] + uz * L1, gx = T[A] + dx * D, gy = T[A + 1] + dy * D, gz = T[A + 2] + dz * D;
  swing(q0, (T[M] - T[A]) / L1, (T[M + 1] - T[A + 1]) / L1, (T[M + 2] - T[A + 2]) / L1, ux, uy, uz); turn(a, q0); swing(q0, (T[E] - T[M]) / L2, (T[E + 1] - T[M + 1]) / L2, (T[E + 2] - T[M + 2]) / L2, (gx - mx) / L2, (gy - my) / L2, (gz - mz) / L2); turn(m, q0); T[M] = mx; T[M + 1] = my; T[M + 2] = mz; T[E] = gx; T[E + 1] = gy; T[E + 2] = gz;
}
// Ankle of leg i to a point. Knees keep pointing the way they did, blended towards `ky` (a heading) by `kw`.
export function leg(b, i, x, y, z, ky = 0, kw = 0) { const t = I.thigh[i], g = b.leg[i]; rot(Q, t * 4, 0, 0, 1, U); let px = U[0], py = U[1], pz = U[2]; if (kw) { px += (Math.sin(ky) - px) * kw; py *= 1 - kw; pz += (Math.cos(ky) - pz) * kw; } reach(t, I.shin[i], I.foot[i], g.L1, g.L2, x, y, z, px, py, pz); }
// Foot i flat on ground with normal n, heading yaw, pitched up by `pitch` about its own side axis; the toes have their own pitch.
export function sole(b, i, yaw, pitch, toe, nx, ny, nz) {
  const f = b.foot[i], sy = Math.sin(yaw), cy = Math.cos(yaw), q = sy * nx + cy * nz; let gx = sy - nx * q, gy = -ny * q, gz = cy - nz * q; const l = 1 / Math.hypot(gx, gy, gz); gx *= l; gy *= l; gz *= l; for (const [j, a] of [[I.foot[i], pitch], [I.toe[i], toe]]) { const c = Math.cos(a), s = Math.sin(a); basis(q0, gx * c + nx * s, gy * c + ny * s, gz * c + nz * s, nx * c - gx * s, ny * c - gy * s, nz * c - gz * s); mul(Q, j * 4, q0, 0, f.c, 0); } place(b, I.toe[i]);
}
// Wrist of arm i to a point, elbow towards direction p; then the hand and fingers follow.
export function hand(b, L, i, x, y, z, px, py, pz) { const a = I.arm[i], g = b.arm[i]; reach(a, I.fore[i], I.hand[i], g.L1, g.L2, x, y, z, px, py, pz); }

// --- helper joints and output -----------------------------------------------------------------------------------------------------------------------------------
const setT = (i, j) => { T[i * 3] = T[j * 3]; T[i * 3 + 1] = T[j * 3 + 1]; T[i * 3 + 2] = T[j * 3 + 2]; };
// Part `w` of the twist of bone c about axis a, measured against bone p; o = p * twist^w (or p * swing * twist^w).
function twist(o, p, c, a, w, withSwing) { conj(q0, Q, p * 4); mul(q1, 0, q0, 0, Q, c * 4); const d = q1[0] * a[0] + q1[1] * a[1] + q1[2] * a[2], A = 2 * Math.atan2(d, q1[3]), h = Math.atan2(Math.sin(A), Math.cos(A)); if (withSwing) { about(q2, a[0], a[1], a[2], -h * (1 - w)); mul(Q, o * 4, Q, c * 4, q2, 0); } else { about(q2, a[0], a[1], a[2], h * w); mul(Q, o * 4, Q, p * 4, q2, 0); } }
// The sleeve over a bent elbow is a handful of triangles that meet in one corner. b.blunt: metres by which that corner is drawn into the bend at a right angle, for whoever a lens sees from a metre (a guest of a film); the rest of the sleeve stays
const blunt = (e, a, f, h, k) => { const u = [0, 0, 0]; for (const j of [a, h]) { let l = 0; for (let c = 0; c < 3; c++) l += (T[j * 3 + c] - T[f * 3 + c]) ** 2; l = Math.sqrt(l) || 1; for (let c = 0; c < 3; c++) u[c] += (T[j * 3 + c] - T[f * 3 + c]) / l; } for (let c = 0; c < 3; c++) T[e * 3 + c] += .7 * k * u[c]; };
export function helpers(b) { for (let i = 0; i < 2; i++) {
  const g = b.arm[i], A = I.arm[i], F = I.fore[i], H = I.hand[i]; twist(I.armTwist[i], I.clav[i], A, g.a, .35, true); setT(I.armTwist[i], A); mix(Q, I.shoulder[i] * 4, Q, I.clav[i] * 4, Q, I.armTwist[i] * 4, .5); setT(I.shoulder[i], A); mix(Q, I.elbow[i] * 4, Q, A * 4, Q, F * 4, .5); setT(I.elbow[i], F); if (b.blunt) blunt(I.elbow[i], A, F, H, b.blunt); twist(I.foreTwist[i], F, H, g.f, .85, false); setT(I.foreTwist[i], F);
  mix(Q, I.hip[i] * 4, Q, 0, Q, I.thigh[i] * 4, .5); setT(I.hip[i], I.thigh[i]); mix(Q, I.knee[i] * 4, Q, I.thigh[i] * 4, Q, I.shin[i] * 4, .5); setT(I.knee[i], I.shin[i]); } }
// One bone as three rows [k R | t - k R bind].
export function write(b, i, out, o) { const k = b.k, x = Q[i * 4], y = Q[i * 4 + 1], z = Q[i * 4 + 2], w = Q[i * 4 + 3], a = k * (1 - 2 * (y * y + z * z)), c = k * 2 * (x * y - z * w), d = k * 2 * (x * z + y * w), e = k * 2 * (x * y + z * w), f = k * (1 - 2 * (x * x + z * z)), g = k * 2 * (y * z - x * w), h = k * 2 * (x * z - y * w), j = k * 2 * (y * z + x * w), l = k * (1 - 2 * (x * x + y * y)), n = b.b, u = n[i * 3], v = n[i * 3 + 1], m = n[i * 3 + 2]; o += i * 12; out[o] = a; out[o + 1] = c; out[o + 2] = d; out[o + 3] = T[i * 3] - a * u - c * v - d * m; out[o + 4] = e; out[o + 5] = f; out[o + 6] = g; out[o + 7] = T[i * 3 + 1] - e * u - f * v - g * m; out[o + 8] = h; out[o + 9] = j; out[o + 10] = l; out[o + 11] = T[i * 3 + 2] - h * u - j * v - l * m; }
const HAIR = B.hair, BAG = B.bag, HEAD = B.head, CHEST = B.spine2;
// Somebody near the camera keeps their pose in 64 bits as well (p.exact): in metres of the city the 32 bits of the table know a place only to 0.12 mm at x = 1230 and to 0.24 mm at x = 2200, and a lens 40 cm away sees that as shaking. It counts as long as the table still holds the same pose (the places of all bones tell): whoever writes something else there need not know about it.
export function exact(p, out) { const E = p.exact, o = p.row * ROW; if (!E) return null; for (let i = 3; i < ROW; i += 4) if (out[o + i] !== Math.fround(E[i])) return null; return E; }
export function finish(b, out, o) { helpers(b); for (const [i, p] of [[HAIR, HEAD], [BAG, CHEST], [I.prop[0], I.hand[0]], [I.prop[1], I.hand[1]]]) { for (let c = 0; c < 4; c++) Q[i * 4 + c] = Q[p * 4 + c]; rot(Q, p * 4, (b.b[i * 3] - b.b[p * 3]) * b.k, (b.b[i * 3 + 1] - b.b[p * 3 + 1]) * b.k, (b.b[i * 3 + 2] - b.b[p * 3 + 2]) * b.k, V); T[i * 3] = T[p * 3] + V[0]; T[i * 3 + 1] = T[p * 3 + 1] + V[1]; T[i * 3 + 2] = T[p * 3 + 2] + V[2]; } for (let i = 0; i < COUNT; i++) write(b, i, out, o); }
