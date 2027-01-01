// The skeleton of a cat and how it is put into a pose. No three.js: runs in a worker and in Node.
// Millimetres. The cat stands with its paws on y = 0: x to its left, y up, z ahead; it is 250 mm high at the shoulder. Every bone turns about its joint; at rest nothing is turned.
export const NAMES = ['pelvis', 'loinB', 'loinF', 'ribB', 'ribF', 'neck1', 'neck2', 'neck3', 'head', 'jaw', 'earL', 'earR', ...Array.from({ length: 10 }, (_, i) => 'tail' + i), ...['L', 'R'].flatMap(s => ['scap', 'arm', 'fore', 'palm', 'toesF', 'fem', 'tib', 'met', 'toesH'].map(n => n + s)), 'eyeL', 'eyeR', 'upL', 'upR', 'lowL', 'lowR']; // up, low: the lids, they turn about the middle of the eyeball
export const B = Object.fromEntries(NAMES.map((n, i) => [n, i])), BONES = NAMES.length;
const J = new Float64Array(BONES * 3), UP = new Int8Array(BONES).fill(-1), put = (n, up, x, y, z) => { J.set([x, y, z], B[n] * 3); UP[B[n]] = up === null ? -1 : B[up]; };
put('pelvis', null, 0, 215, -97); put('loinB', 'pelvis', 0, 215, -97); put('loinF', 'loinB', 0, 220, -48); put('ribB', 'loinF', 0, 221, 2); put('ribF', 'ribB', 0, 215, 58);
put('neck1', 'ribF', 0, 190, 122); put('neck2', 'neck1', 0, 197, 145); put('neck3', 'neck2', 0, 213, 164); put('head', 'neck3', 0, 231, 180);
for (let i = 0; i < 10; i++) put('tail' + i, i ? 'tail' + (i - 1) : 'pelvis', 0, 210 - i * 9.5, -146 - i * 25.5);
for (const [s, m] of [['L', 1], ['R', -1]]) {
  put('scap' + s, 'ribF', m * 22, 214, 112); put('arm' + s, 'scap' + s, m * 32, 170, 148); put('fore' + s, 'arm' + s, m * 36, 117, 80); put('palm' + s, 'fore' + s, m * 34, 30, 92); put('toesF' + s, 'palm' + s, m * 34, 11, 107);
  put('fem' + s, 'pelvis', m * 23, 193, -126); put('tib' + s, 'fem' + s, m * 36, 118, -72); put('met' + s, 'tib' + s, m * 30, 60, -164); put('toesH' + s, 'met' + s, m * 30, 12, -131); }
// The head has a frame of its own: middle between the eyes, z towards the nose. At rest it hangs down by TILT.
export const TILT = 0.2, EYES = [0, 235.5, 231.5];
export const ofHead = (x, y, z) => [x + EYES[0], y * Math.cos(TILT) - z * Math.sin(TILT) + EYES[1], y * Math.sin(TILT) + z * Math.cos(TILT) + EYES[2]], dirOfHead = (x, y, z) => [x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)];
// Below the nose the face is drawn longer than it was laid out: lips, chin and jowls hang by as much lower. undeep(): back again, for whatever is painted on it
export const LONG = 1.45, deep = y => y < -16 ? -16 + (y + 16) * LONG : y, undeep = y => y < -16 ? -16 + (y + 16) / LONG : y;
export const EYE = [21.3, 0, -3.5], EYE_R = 10.8, LID_R = 12.1, EYE_BIG = 1.12 /* ball, cornea, iris and lids are that much larger than their own millimetres say: an eye is a fifth of the face wide */, EAR = [29.5, 26.5, -28];
for (const [s, m] of [['L', 1], ['R', -1]]) { for (const n of ['eye', 'up', 'low']) put(n + s, 'head', ...ofHead(m * EYE[0], EYE[1], EYE[2])); put('ear' + s, 'head', ...ofHead(m * EAR[0], EAR[1] - 3, EAR[2])); } put('jaw', 'head', ...ofHead(0, -16, -20));
export const REST = J, PARENT = UP;

// ---- turning. A turn is [x, y, z, w]
export const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const inv = a => [-a[0], -a[1], -a[2], a[3]], about = (x, y, z, a) => { const l = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; };
export const turn = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const unit = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); }, blend = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -t : t; return unit(a.map((v, i) => v * (1 - t) + b[i] * s)); };
// Nod (nose up is negative x-turn), turn to the left, lean to the left: in degrees
const D = Math.PI / 180; export const ypr = (yaw = 0, pitch = 0, roll = 0) => mul(mul(about(0, 1, 0, yaw * D), about(1, 0, 0, pitch * D)), about(0, 0, 1, roll * D));
// The turn that brings the frame (z, y) of one bone on to the frame given by an ahead and an up
export const frame = (ahead, up) => { const z = unit(ahead), x = unit([up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]), y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], t = x[0] + y[1] + z[2]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; };

// One pose worked out: where every bone is (P) and how it is turned (Q). A point of the standing cat goes to P + turn(Q, point - joint).
export class Stand {
  constructor() { this.P = Array.from({ length: BONES }, (_, b) => [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]]); this.Q = Array.from({ length: BONES }, () => [0, 0, 0, 1]); }
  joint(b) { return [J[b * 3], J[b * 3 + 1], J[b * 3 + 2]]; }
  // where the joint of `b` is, going by its parent
  carry(b) { const u = UP[b]; if (u < 0) return this.P[b]; const j = turn(this.Q[u], [J[b * 3] - J[u * 3], J[b * 3 + 1] - J[u * 3 + 1], J[b * 3 + 2] - J[u * 3 + 2]]); return [this.P[u][0] + j[0], this.P[u][1] + j[1], this.P[u][2] + j[2]]; }
  // q: turn against the parent
  set(name, q) { const b = B[name], u = UP[b]; this.P[b] = this.carry(b); this.Q[b] = u < 0 ? q : mul(this.Q[u], q); return this; }
  // q: turn against the world
  aim(name, q) { const b = B[name]; this.P[b] = this.carry(b); this.Q[b] = q; return this; }
  at(name, p) { const b = B[name], r = turn(this.Q[b], [p[0] - J[b * 3], p[1] - J[b * 3 + 1], p[2] - J[b * 3 + 2]]); return [r[0] + this.P[b][0], r[1] + this.P[b][1], r[2] + this.P[b][2]]; }
  // Two bones reach for a place: a from its joint to that of b, b on to the joint of c. pole: the way the bend looks. Lengths stay; what is out of reach is only pointed at.
  reach(a, b, c, to, pole) {
    const ia = B[a], ib = B[b], ic = B[c], ja = this.joint(ia), jb = this.joint(ib), jc = this.joint(ic), S = this.P[ia] = this.carry(ia), l1 = Math.hypot(jb[0] - ja[0], jb[1] - ja[1], jb[2] - ja[2]), l2 = Math.hypot(jc[0] - jb[0], jc[1] - jb[1], jc[2] - jb[2]); let d = [to[0] - S[0], to[1] - S[1], to[2] - S[2]], L = Math.hypot(...d); const far = Math.min(Math.max(L, Math.abs(l1 - l2) * 1.02), (l1 + l2) * 0.999); d = d.map(v => v / (L || 1));
    const k = (l1 * l1 + far * far - l2 * l2) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), pd = pole[0] * d[0] + pole[1] * d[1] + pole[2] * d[2], n = unit([pole[0] - d[0] * pd, pole[1] - d[1] * pd, pole[2] - d[2] * pd]), E = [0, 1, 2].map(i => S[i] + d[i] * k + n[i] * h), T = [0, 1, 2].map(i => S[i] + d[i] * far);
    // the side of the bend at rest: from the line a-c to b
    const rest = [jc[0] - ja[0], jc[1] - ja[1], jc[2] - ja[2]], rl = Math.hypot(...rest), ru = rest.map(v => v / rl), e = [jb[0] - ja[0], jb[1] - ja[1], jb[2] - ja[2]], ed = e[0] * ru[0] + e[1] * ru[1] + e[2] * ru[2], rn = unit([e[0] - ru[0] * ed, e[1] - ru[1] * ed, e[2] - ru[2] * ed]), side = v => [v[0][1] * v[1][2] - v[0][2] * v[1][1], v[0][2] * v[1][0] - v[0][0] * v[1][2], v[0][0] * v[1][1] - v[0][1] * v[1][0]];
    const go = (from, to2, x0, x1) => { const f = unit(from), g = unit(to2), q0 = frame(f, side([f, x0])), q1 = frame(g, side([g, x1])); return mul(q1, inv(q0)); }, x0 = side([ru, rn]), x1 = side([d, n]); // x: the axis of the hinge
    this.Q[ia] = go(e, [E[0] - S[0], E[1] - S[1], E[2] - S[2]], x0, x1); this.P[ib] = E; this.Q[ib] = go([jc[0] - jb[0], jc[1] - jb[1], jc[2] - jb[2]], [T[0] - E[0], T[1] - E[1], T[2] - E[2]], x0, x1); this.P[ic] = T; return Math.max(0, L - far);
  }
}
