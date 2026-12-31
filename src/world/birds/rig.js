// The joints of a bird. A pose is a list of some seventy numbers (angles, the places of the feet and the head); solve() turns it into the joints the shaders draw with, and spot() says where a part of the body is.
// Plain arithmetic without three.js, so that Node (tools/birdtest.mjs), helpers and the page run the same code. The shader that places feathers (look.js) follows fan(), joint() and blade() line by line.
//   const R = rigOf(kind)            the measurements of a kind in metres and radians
//   const p = new Pose(); …          a pose, filled in by moves.js
//   solve(R, bird, p, out)           bird: { at, ahead, up, size, perch: half the thickness of the branch, 0 for something flat, along: which way it runs }; out: Float32Array(TEXELS * 4)
//   spot(R, bird, out, 'eye')        → { at, ahead, up } in the world
// Turns are quaternions [x, y, z, w]; places in `out` are in metres for a bird of size 1, seen from `at`.
import { KINDS } from './kinds.js';

const D = Math.PI / 180, MM = 0.001, { sin, cos, sqrt, abs, min, max, hypot, acos } = Math;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// ---- one state of a bird in texels of four numbers
export const BODY = 2, BONES = 7, LEGS = BODY + BONES * 2, TOES = LEGS + 12, EYES = TOES + 2, WING = EYES + 2, WINGS = 12, TEXELS = WING + WINGS * 2;
// Bones of the body, given as the way from the resting place (the bird as shape.js builds it: lying flat, the head bent down by kinds.js head.pitch) to where they are now.
export const BONE = { trunk: 0, neck1: 1, neck2: 2, neck3: 3, head: 4, jaw: 5, tail: 6 };
// Bones of the legs, given as they are: a turn with y up along the bone, and the place of its upper joint (the knee, the ankle; for the foot its middle).
export const LEG = { tibia: 0, tarsus: 1, foot: 2 };

// ---- quaternions
const V = () => new Float64Array(4), T = Array.from({ length: 16 }, V);
export function mul(o, a, b) { const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3]; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; }
export function turnX(o, a, t) { const s = sin(t / 2), c = cos(t / 2), x = a[0], y = a[1], z = a[2], w = a[3]; o[0] = x * c + w * s; o[1] = y * c + z * s; o[2] = z * c - y * s; o[3] = w * c - x * s; return o; }
export function turnY(o, a, t) { const s = sin(t / 2), c = cos(t / 2), x = a[0], y = a[1], z = a[2], w = a[3]; o[0] = x * c - z * s; o[1] = y * c + w * s; o[2] = z * c + x * s; o[3] = w * c - y * s; return o; }
export function turnZ(o, a, t) { const s = sin(t / 2), c = cos(t / 2), x = a[0], y = a[1], z = a[2], w = a[3]; o[0] = x * c + y * s; o[1] = y * c - x * s; o[2] = z * c + w * s; o[3] = w * c - z * s; return o; }
export function back(o, a) { const w = a[3]; o[0] = -a[0]; o[1] = -a[1]; o[2] = -a[2]; o[3] = w; return o; }
export function rot(o, q, x, y, z) { const a = q[0], b = q[1], c = q[2], w = q[3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), n = 2 * (a * y - b * x); o[0] = x + w * u + b * n - c * v; o[1] = y + w * v + c * u - a * n; o[2] = z + w * n + a * v - b * u; return o; }
// From a to b, the shorter way round, or, with s = 1 or -1, always by the same side of the circle.
export function slerp(o, a, b, t, s = 0) { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], k, l; if (!s) s = d < 0 ? -1 : 1; d *= s; if (d > 0.9995) { k = 1 - t; l = t; } else { const w = acos(clamp(d, -1, 1)), n = sin(w) || 1e-9; k = sin((1 - t) * w) / n; l = sin(t * w) / n; } l *= s; const x = a[0] * k + b[0] * l, y = a[1] * k + b[1] * l, z = a[2] * k + b[2] * l, w = a[3] * k + b[3] * l, n = 1 / (hypot(x, y, z, w) || 1); o[0] = x * n; o[1] = y * n; o[2] = z * n; o[3] = w * n; return o; }
// The turn that takes z to `ahead` and y as near as possible to `up`.
export function facing(o, ahead, up) {
  let zx = ahead[0], zy = ahead[1], zz = ahead[2], n = 1 / (hypot(zx, zy, zz) || 1); zx *= n; zy *= n; zz *= n; let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; n = hypot(xx, xy, xz); if (n < 1e-6) { xx = zz; xy = 0; xz = -zx; n = hypot(xx, xz); if (n < 1e-6) { xx = 1; xz = 0; n = 1; } } xx /= n; xy /= n; xz /= n;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, t = xx + yy + zz;
  if (t > 0) { const s = sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (yz - zy) / s; o[1] = (zx - xz) / s; o[2] = (xy - yx) / s; } else if (xx > yy && xx > zz) { const s = sqrt(1 + xx - yy - zz) * 2; o[3] = (yz - zy) / s; o[0] = s / 4; o[1] = (yx + xy) / s; o[2] = (zx + xz) / s; }
  else if (yy > zz) { const s = sqrt(1 + yy - xx - zz) * 2; o[3] = (zx - xz) / s; o[0] = (yx + xy) / s; o[1] = s / 4; o[2] = (zy + yz) / s; } else { const s = sqrt(1 + zz - xx - yy) * 2; o[3] = (xy - yx) / s; o[0] = (zx + xz) / s; o[1] = (zy + yz) / s; o[2] = s / 4; } return o;
}

// ---- a pose
const NAMES = ['pitch', 'yaw', 'roll', 'x', 'y', 'z', 'hx', 'hy', 'hz', 'hyaw', 'hpitch', 'hroll', 'level', 'jaw', 'tpitch', 'tyaw', 'troll', 'spread', 'tbend', 'ruffle', 'crown', 'air', 'puff', 'stall',
  ...['l', 'r'].flatMap(s => ['flap', 'lean', 'sweep', 'side', 'arm', 'hand', 'lift', 'twist', 'load', 'blind', 'alula', 'quiver'].map(n => s + n)),
  ...['l', 'r'].flatMap(s => ['fx', 'fy', 'fz', 'fyaw', 'fpitch', 'flean', 'curl', 'tuck', 'toes'].map(n => s + n))];
// pitch, yaw, roll: of the trunk against the way ahead: nose up, to the left, left side up. x y z: the middle of the trunk seen from `at`. hx … hroll: the joint of the head and how it is turned, the same way. level: 1 the head keeps to the horizon however the body banks. jaw 0…1. t…: tail.
// Each wing (l, r): flap: raised by this angle. lean: front edge up. sweep: the whole wing back. side: 0 spread flat, 1 against the flank. arm, hand: 0 stretched, 1 shut. lift: hand bent up against the arm. twist: front edge of the hand up. load: air pressing from below, 1 bends the tips up. blind: quills turned open like slats. alula 0…1. stall (both wings): 1 the small feathers on top are lifted, as when the air no longer follows the wing. quiver: how much the quills tremble.
// Each foot: its place and turn seen from `at`; flean: how far the shank leans back; curl of the toes: 0 straight, 1 round the perch; tuck: 1 drawn up under the tail; toes: how far they are spread.
export const P = Object.fromEntries(NAMES.map((n, i) => [n, i])), POSE = NAMES.length;
export class Pose extends Float64Array { constructor() { super(POSE); } }
export const both = (p, name, v, w = v) => { p[P['l' + name]] = v; p[P['r' + name]] = w; };

// ---- measurements of a kind in metres and radians, and the resting place of its bones
const made = [], m3 = a => a.map(v => v * MM), rad = a => a.map(v => v * D);
export function rigOf(kind) {
  if (made[kind]) return made[kind]; const K = KINDS[kind], h = K.head, shape = s => ({ arm: rad(s.arm), roll: s.roll * D, lean: s.lean * D, fan: rad(s.fan) }), R = made[kind] = { K, kind, neck: m3(K.neck), shoulder: m3(K.shoulder), hip: m3(K.hip), tail: m3(K.tail), head: m3(h.at), bow: h.pitch * D, eye: m3(h.eye), gaze: rad(h.gaze), jaw: m3(h.jaw), tip: m3(h.tip), arm: m3(K.arm), leg: m3(K.leg), open: shape(K.open), shut: shape(K.shut), wrap: { from: K.wrap.from * MM, to: K.wrap.to * MM, side: m3(K.wrap.side), round: m3(K.wrap.round), top: m3(K.wrap.top), hang: K.wrap.hang * MM, front: m3(K.wrap.front) }, tilt: K.tilt * D, quills: quillsOf(K), big: K.big ?? 1, tuck: K.tuck && { at: m3(K.tuck.at), hip: m3(K.tuck.hip) }, clench: K.tuck?.clench ?? 150 / (K.big ?? 1), heel: K.tuck ? K.tuck.heel * D : 2.55, rest: [] };
  const f = sheet(R, R.shoulder[2]); R.folded = [f[2], f[3], R.shoulder[2]]; const q0 = [0, 0, 0, 1], qh = turnX(V(), q0, -R.bow); R.rest[0] = { q: q0, p: [0, 0, 0] }; for (let j = 1; j <= 3; j++) R.rest[j] = neckAt(R, q0, [0, 0, 0], qh, R.head, j / 4, 0, { q: V(), p: V() }); R.rest[4] = { q: qh, p: R.head }; R.rest[5] = { q: qh, p: inHead(R, R.jaw) }; R.rest[6] = { q: q0, p: R.tail };
  for (const b of R.rest) b.i = back(V(), b.q); return R;
}
// A place given in the head's own directions (kinds.js) as a place on the resting bird.
export function inHead(R, p) { const r = rot(V(), turnX(V(), [0, 0, 0, 1], -R.bow), p[0], p[1], p[2]); return [r[0] + R.head[0], r[1] + R.head[1], r[2] + R.head[2]]; }
// The quills of one wing from the body to the tip. u: its place in the fan, see fan(). w: where it is rooted, as shares of shoulder, elbow, wrist and the end of the hand.
function quillsOf(K) {
  const s = K.secondaries, p = K.primaries, t = K.tertials, n = s.long.length, m = p.long.length, l = t.long.length, o = []; for (let i = l - 1; i >= 0; i--) { const h = t.reach ? 0.05 + (t.reach - 0.05) * i / (l - 1) : 0.10 + 0.15 * i; o.push({ what: 't', i, long: t.long[i] * MM, wide: t.wide[i] * MM, u: t.reach ? 0.09 * (1 - i / (l - 1)) : 0.03 * (l - 1 - i), w: [h, 1 - h, 0, 0] }); } // reach: how far they go up the upper arm
  for (let i = n - 1; i >= 0; i--) { const f = i / (n - 1), g = 0.97 - 0.93 * f; o.push({ what: 's', i, long: s.long[i] * MM, wide: s.wide[i] * MM, u: 0.47 - 0.37 * f, w: [0, 1 - g, g, 0] }); } for (let i = 0; i < m; i++) { const f = i / (m - 1), g = 0.03 + 0.97 * f ** 0.92; o.push({ what: 'p', i, long: p.long[i] * MM, wide: p.wide[i] * MM, u: 0.53 + 0.47 * f, w: [0, 0, 1 - g, g] }); } return o;
}
const a0 = V(), a1 = V(), a2 = V();
// A place along the neck, 0 at the shoulders, 1 at the joint of the head: a soft curve that leaves the trunk along the spine and enters the head from behind.
function neckAt(R, qT, pT, qH, pH, t, side, o) {
  rot(a0, qT, R.neck[0], R.neck[1], R.neck[2]); a0[0] += pT[0]; a0[1] += pT[1]; a0[2] += pT[2]; const k = hypot(pH[0] - a0[0], pH[1] - a0[1], pH[2] - a0[2]); rot(a1, qT, 0, 0.30 * k, 0.95 * k); rot(a2, qH, 0, 0.15 * k, 0.99 * k);
  const u = t * t, w = u * t, h0 = 2 * w - 3 * u + 1, h1 = w - 2 * u + t, h2 = 3 * u - 2 * w, h3 = w - u; for (let c = 0; c < 3; c++) o.p[c] = a0[c] * h0 + a1[c] * h1 + pH[c] * h2 + a2[c] * h3; slerp(o.q, qT, qH, t * t * (3 - 2 * t) * 0.5 + t * 0.5, side); return o;
}

// ---- from a pose to joints
const [F, HF, qT, qH, q1, q2, q3, qa, qp, qh, qf, qw, qs, tq, tr, tu] = T, FF = V(), qg = V(), pT = V(), pH = V(), v0 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), UP = [0, 1, 0], ONE = [0, 0, 0, 1], nk = { q: V(), p: V() };
const L_ = P.lflap, R_ = P.rflap, FL = P.lfx, FR = P.rfx;
function bone(R, o, j, q, p) { const b = R.rest[j], k = (BODY + j * 2) * 4; mul(tq, q, b.i); rot(v0, tq, b.p[0], b.p[1], b.p[2]); o[k] = tq[0]; o[k + 1] = tq[1]; o[k + 2] = tq[2]; o[k + 3] = tq[3]; o[k + 4] = p[0] - v0[0]; o[k + 5] = p[1] - v0[1]; o[k + 6] = p[2] - v0[2]; o[k + 7] = 0; }
export function solve(R, bird, p, o) {
  const i = 1 / (bird.size || 1); facing(F, bird.ahead, bird.up); if (p[P.level] > 0) { facing(HF, bird.ahead, UP); slerp(HF, F, HF, p[P.level]); } else HF.set(F);
  // The toes close round the branch: the feet stand along it, whichever way the bird looks
  const l = bird.along; if (l) { rot(v0, F, 1, 0, 0); const s = l[0] * v0[0] + l[1] * v0[1] + l[2] * v0[2] < 0 ? -1 : 1, u = bird.up, z = [s * (l[1] * u[2] - l[2] * u[1]), s * (l[2] * u[0] - l[0] * u[2]), s * (l[0] * u[1] - l[1] * u[0])]; facing(FF, z, [s * (z[1] * l[2] - z[2] * l[1]), s * (z[2] * l[0] - z[0] * l[2]), s * (z[0] * l[1] - z[1] * l[0])]); } else FF.set(F);
  o[0] = p[P.ruffle]; o[4] = p[P.spread]; o[5] = p[P.tbend]; o[6] = p[P.air]; o[7] = p[P.crown]; const x = EYES * 4; o[x] = p[P.lquiver]; o[x + 1] = p[P.rquiver]; o[x + 2] = p[P.puff]; o[x + 5] = p[P.lside]; o[x + 6] = p[P.rside]; o[x + 7] = p[P.stall]; // lids and pupil, the rest of the first texel, come from whoever calls (draw.js), and so does the phase of the trembling (EYES + 1)
  turnY(qT, F, p[P.yaw]); turnX(qT, qT, -p[P.pitch]); turnZ(qT, qT, p[P.roll]); rot(pT, F, p[P.x] * i, p[P.y] * i, p[P.z] * i); bone(R, o, 0, qT, pT);
  turnY(qH, HF, p[P.hyaw]); turnX(qH, qH, -p[P.hpitch]); turnZ(qH, qH, p[P.hroll]); rot(pH, F, p[P.hx] * i, p[P.hy] * i, p[P.hz] * i);
  let side = 0; if (abs(p[P.hyaw]) > 1.9) { back(q1, qT); mul(q1, q1, qH); side = q1[1] * p[P.hyaw] >= 0 ? 1 : -1; } // looking back over its shoulder: the neck goes round by that shoulder
  for (let j = 1; j <= 3; j++) { neckAt(R, qT, pT, qH, pH, j / 4, side, nk); bone(R, o, j, nk.q, nk.p); } bone(R, o, 4, qH, pH);
  rot(v1, qH, R.jaw[0], R.jaw[1], R.jaw[2]); for (let c = 0; c < 3; c++) v1[c] += pH[c]; turnX(q1, qH, p[P.jaw] * 0.5); bone(R, o, 5, q1, v1);
  rot(v1, qT, R.tail[0], R.tail[1], R.tail[2]); for (let c = 0; c < 3; c++) v1[c] += pT[c]; turnY(q1, qT, p[P.tyaw]); turnX(q1, q1, -p[P.tpitch]); turnZ(q1, q1, p[P.troll]); bone(R, o, 6, q1, v1);
  wing(R, p, L_, 1, o, WING * 4); wing(R, p, R_, -1, o, (WING + WINGS) * 4); leg(R, p, FL, 1, o, LEGS * 4, TOES * 4, i, bird.perch); leg(R, p, FR, -1, o, (LEGS + 6) * 4, (TOES + 1) * 4, i, bird.perch); return o;
}
// Turn q (of a left wing, seen from the trunk) into the world, mirrored for the right one, and write it down.
function put(o, k, q, m) { if (m > 0) mul(tr, qT, q); else { tu[0] = q[0]; tu[1] = -q[1]; tu[2] = -q[2]; tu[3] = q[3]; mul(tr, qT, tu); } o[k] = tr[0]; o[k + 1] = tr[1]; o[k + 2] = tr[2]; o[k + 3] = tr[3]; }
function set(o, k, v, m, w) { rot(v5, qT, v[0] * m, v[1], v[2]); o[k] = v5[0] + pT[0]; o[k + 1] = v5[1] + pT[1]; o[k + 2] = v5[2] + pT[2]; o[k + 3] = w; }
// Texels of a wing: 0 shoulder (load), 1 elbow (how far the arm is shut), 2 wrist (alula), 3 end of the hand (how far the hand is shut), 4…6 turns of upper arm, forearm, hand: x along the bone, y out of the back of the wing, z to its front edge. 7…11: how a quill lies at five places from the innermost to the outermost, x along its shaft. All turns of a right wing are mirrored, so what hangs on them is built with x reversed.
function wing(R, p, a, m, o, k) {
  const flap = p[a], lean = p[a + 1], sweep = p[a + 2], side = p[a + 3], arm = p[a + 4], hand = p[a + 5], lift = p[a + 6], twist = p[a + 7], blind = p[a + 9], A = R.open, B = R.shut, S = R.shoulder, S2 = R.folded, N = R.arm;
  turnZ(qs, ONE, mix(A.roll, B.roll, side) + flap); turnX(qs, qs, -(mix(A.lean, B.lean, side) + lean));
  turnY(qh, qs, mix(A.arm[0], B.arm[0], arm) + sweep); const f = mix(A.arm[1], B.arm[1], arm) + sweep; turnY(qf, qs, f); turnX(qf, qf, -twist * 0.25); const w = mix(A.arm[2], B.arm[2], hand) + sweep; turnY(qw, qs, w); turnZ(qw, qw, lift); turnX(qw, qw, -twist);
  for (let c = 0; c < 3; c++) v0[c] = mix(S[c], S2[c], side); rot(v1, qh, N[0], 0, 0); rot(v2, qf, N[1], 0, 0); rot(v3, qw, N[2], 0, 0); for (let c = 0; c < 3; c++) { v1[c] += v0[c]; v2[c] += v1[c]; v3[c] += v2[c]; }
  set(o, k, v0, m, p[a + 8]); set(o, k + 4, v1, m, arm); set(o, k + 8, v2, m, p[a + 10]); set(o, k + 12, v3, m, hand); put(o, k + 16, qh, m); put(o, k + 20, qf, m); put(o, k + 24, qw, m);
  turnY(qp, qw, -w); turnY(qa, qf, -f); for (let j = 0; j < 5; j++) { const c = j < 2 ? arm : j === 2 ? (arm + hand) / 2 : hand; turnY(q2, j < 2 ? qa : j === 2 ? slerp(q3, qa, qp, 0.5) : qp, mix(A.fan[j], B.fan[j], c) + sweep); turnX(q2, q2, -(R.tilt + blind * (j < 2 ? 0.25 : j === 2 ? 0.6 : 1))); put(o, k + 28 + j * 4, q2, m); }
}
// Hip, knee and ankle from where the foot is. The thigh hides in the body, so the hip gives way when the foot is too far off.
function leg(R, p, a, m, o, k, t, i, perch) {
  const tuck = p[a + 7], [femur, tibia, tarsus] = R.leg; slerp(qg, FF, F, tuck); rot(v1, qg, p[a] * i, p[a + 1] * i, p[a + 2] * i); turnY(q1, qg, p[a + 3]); turnX(q1, q1, -p[a + 4]);
  if (tuck > 0) { const K = R.tuck?.at; if (K) rot(v2, qT, m * K[0], K[1], K[2]); else rot(v2, qT, m * R.hip[0] * 0.82, R.hip[1] - 0.5 * femur, R.hip[2] - 0.94 * femur); for (let c = 0; c < 3; c++) v1[c] = mix(v1[c], v2[c] + pT[c], tuck); turnX(q2, qT, R.heel); slerp(q1, q1, q2, tuck); } // drawn up: the shank along the belly, the toes shut and pointing back
  const e = mix(p[a + 5], 1.15, tuck); turnX(q2, q1, -e); rot(v2, q2, 0, tarsus, 0); for (let c = 0; c < 3; c++) v2[c] += v1[c]; // ankle
  const H = R.hip, J = R.tuck?.hip ?? H; rot(v3, qT, m * mix(H[0], J[0], tuck), mix(H[1], J[1], tuck), mix(H[2], J[2], tuck)); let x = v3[0] + pT[0] - v2[0], y = v3[1] + pT[1] - v2[1], z = v3[2] + pT[2] - v2[2], d = hypot(x, y, z) || 1e-9; x /= d; y /= d; z /= d; d = clamp(d, abs(tibia - femur) + 0.05 * femur, tibia + femur - 0.03 * femur);
  const g = (tibia * tibia + d * d - femur * femur) / (2 * tibia * d), h = sqrt(max(0, 1 - g * g)); rot(v4, qT, m * mix(0.35, -0.12, tuck), -0.25, 1); const n = v4[0] * x + v4[1] * y + v4[2] * z; let nx = v4[0] - n * x, ny = v4[1] - n * y, nz = v4[2] - n * z; const l = 1 / (hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l; // the knee points ahead
  v0[0] = tibia * (x * g + nx * h); v0[1] = tibia * (y * g + ny * h); v0[2] = tibia * (z * g + nz * h); stand(q3, v0, v4); write(o, k, q3, v0[0] + v2[0], v0[1] + v2[1], v0[2] + v2[2]); write(o, k + 8, q2, v2[0], v2[1], v2[2]); write(o, k + 16, q1, v1[0], v1[1], v1[2]);
  const c = mix(perch === 0 ? 5 * p[a + 6] / R.big /* flat ground: the toes lie on it */ : p[a + 6] / ((perch ?? R.K.grip * MM) * i + 0.0018 * R.big), R.clench, tuck); o[t] = o[t + 1] = c; o[t + 2] = c; o[t + 3] = mix(p[a + 8], 0.2, tuck);
}
function write(o, k, q, x, y, z) { o[k] = q[0]; o[k + 1] = q[1]; o[k + 2] = q[2]; o[k + 3] = q[3]; o[k + 4] = x; o[k + 5] = y; o[k + 6] = z; o[k + 7] = 0; }
const ya = V(); // y along `y`, z as near as possible to `z`
function stand(o, y, z) { const n = 1 / hypot(y[0], y[1], y[2]); ya[0] = y[0] * n; ya[1] = y[1] * n; ya[2] = y[2] * n; const d = z[0] * ya[0] + z[1] * ya[1] + z[2] * ya[2]; v3[0] = z[0] - d * ya[0]; v3[1] = z[1] - d * ya[1]; v3[2] = z[2] - d * ya[2]; return facing(o, v3, ya); }

// ---- what the shader does with them, for spot() and the tests
const at4 = (o, k) => [o[k], o[k + 1], o[k + 2], o[k + 3]];
// The turn of a quill, u from 0 (innermost) to 1 (outermost); side 0 left, 1 right.
export function fan(o, side, u, out = V()) { const k = (WING + side * WINGS + 7) * 4, f = clamp(u, 0, 1) * 4, j = min(3, Math.floor(f)), t = f - j, a = k + j * 4, b = a + 4; let d = 0; for (let c = 0; c < 4; c++) d += o[a + c] * o[b + c]; const s = d < 0 ? -1 : 1; let n = 0; for (let c = 0; c < 4; c++) { out[c] = o[a + c] * (1 - t) + o[b + c] * t * s; n += out[c] * out[c]; } n = 1 / sqrt(n); for (let c = 0; c < 4; c++) out[c] *= n; return out; }
// A place on the arm: shares of shoulder, elbow, wrist and end of the hand.
export function joint(o, side, w) { const k = (WING + side * WINGS) * 4, r = [0, 0, 0]; for (let j = 0; j < 4; j++) for (let c = 0; c < 3; c++) r[c] += o[k + j * 4 + c] * w[j]; return r; }
// A shut wing is bent round the body. The sheet it lies on, z ahead of the middle: how tightly it is bent, the turn at the height of the shoulder, and the place it has there. → [radius, turn, x, y]
export function sheet(R, z) { const W = R.wrap, s = smooth(W.from, W.to, z), r = mix(W.round[0], W.round[1], s), x = mix(W.side[0], W.side[1], s) - r - W.front[2] * smooth(W.front[0], W.front[1], z), y = mix(W.top[0], W.top[1], s) - sqrt(max(0, r * r - x * x)), t = W.hang / r; return [r, t, x + r * cos(t), y + r * sin(t)]; }
// Takes a place on the flat wing (seen from `at`) to where it lies when the wing is shut by the share in EYES + 1. The shader does the same (look.js, round_).
export function round(R, o, side, p) {
  const k = o[EYES * 4 + 5 + side]; if (!(k > 0.001)) return p; const S = R.folded, m = side ? -1 : 1, b = BODY * 4, q = at4(o, b), v = rot(V(), [-q[0], -q[1], -q[2], q[3]], p[0] - o[b + 4], p[1] - o[b + 5], p[2] - o[b + 6]), [r, t, x, y] = sheet(R, v[2]), c = k / r, a = k * t, h = 1 / c + v[0] * m - S[0], f = a + c * (v[1] - S[1]), g = rot(V(), q, m * (mix(S[0], x, k) + h * cos(f) - cos(a) / c), mix(S[1], y, k) + h * sin(f) - sin(a) / c, v[2]); return [g[0] + o[b + 4], g[1] + o[b + 5], g[2] + o[b + 6]];
}
// The line of a bent feather: `s` of its length L along, bent down by `rest` radians in all and up by `load`. → [along, out of its back]
export function blade(L, rest, load, s) { const a = rest * s - load * s * s, y = rest * s * s / 2 - load * s * s * s / 3; return [L * s * (1 - a * a / 6), -L * y]; }
const boneOf = (o, j, p) => { const k = (BODY + j * 2) * 4, r = rot(V(), at4(o, k), p[0], p[1], p[2]); return [r[0] + o[k + 4], r[1] + o[k + 5], r[2] + o[k + 6]]; };
export const legAt = (side, j) => (LEGS + side * 6 + j * 2) * 4;
export const REST = 0.42; // how much of its curve a quill keeps when the wing is shut (look.js uses the same number)
export const FLEX = 0.34; // how far a full load bends the longest quill, in radians at its tip (look.js uses the same number)
// Where a part is: at, ahead and up in the world. `eye` is the right one. wing-…: over the roots of the primaries, ahead: out along them. tip-…: end of the longest primary.
export function spot(R, bird, o, part) {
  const s = bird.size || 1, out = (p, q, ax, up) => { const f = rot(V(), q, ax[0], ax[1], ax[2]), u = rot(V(), q, up[0], up[1], up[2]); return { at: [bird.at[0] + p[0] * s, bird.at[1] + p[1] * s, bird.at[2] + p[2] * s], ahead: [f[0], f[1], f[2]], up: [u[0], u[1], u[2]] }; }, on = (j, p, ax = [0, 0, 1], up = [0, 1, 0]) => out(boneOf(o, j, p), at4(o, (BODY + j * 2) * 4), ax, up), way = v => { const r = rot(V(), R.rest[4].q, v[0], v[1], v[2]); return [r[0], r[1], r[2]]; };
  if (part === 'eye' || part === 'eye-left' || part === 'eye-right') { const m = part === 'eye-left' ? 1 : -1, [x, y, z] = R.eye, [a, b] = R.gaze; return on(4, inHead(R, [m * x, y, z]), way([m * cos(a) * cos(b), sin(b), sin(a) * cos(b)]), way([-m * cos(a) * sin(b), cos(b), -sin(a) * sin(b)])); }
  if (part === 'head') return on(4, inHead(R, [0, R.eye[1], R.eye[2] * 0.4]), way([0, 0, 1]), way([0, 1, 0])); if (part === 'beak') return on(4, inHead(R, R.tip), way([0, 0, 1]), way([0, 1, 0]));
  const t = R.K.trunk, lie = y => { const [, d, c] = R.K.sleek; return mix(y, c + (y - c) * d, o[6]) * MM; }; if (part === 'back') return on(0, [0, lie(t.back), 0]); if (part === 'breast') return on(0, [0, lie(-t.breast * 0.7), t.breast * 0.9 * MM]); if (part === 'tail') return on(6, [0, R.tail[1], R.tail[2] - R.K.tailFeathers.long[0] * MM * 0.5]); if (part === 'tail-tip') return on(6, [0, R.tail[1], R.tail[2] - R.K.tailFeathers.long[0] * MM]);
  if (part === 'feet') { const a = legAt(0, 2), b = legAt(1, 2), q = slerp(V(), at4(o, a), at4(o, b), 0.5); return out([0, 1, 2].map(c => (o[a + 4 + c] + o[b + 4 + c]) / 2), q, [0, 0, 1], [0, 1, 0]); }
  const w = /^(wing|tip)-(left|right)$/.exec(part); if (w) { const side = w[2] === 'left' ? 0 : 1, m = side ? -1 : 1, list = R.quills; let b = list[0]; for (const q of list) if (w[1] === 'tip' ? q.long > b.long : q.what === 'p' && q.i <= 3) b = q; const q = fan(o, side, b.u), p = joint(o, side, b.w), [x, y] = w[1] === 'tip' ? blade(b.long, R.K.curve * D * mix(1, REST, o[(WING + side * WINGS + 3) * 4 + 3]), o[(WING + side * WINGS) * 4 + 3] * FLEX, 1) : [b.long * 0.3, 0.004], f = rot(V(), q, m * x, y, 0); return out(round(R, o, side, [p[0] + f[0], p[1] + f[1], p[2] + f[2]]), q, [m, 0, 0], [0, 1, 0]); }
  return on(0, [0, 0, 0]);
}
