// From a sketch to a body. An act says for a moment: where the feet stand, where the hips are, how the trunk bends, what the hands hold and where the eyes look. The rest follows here:
// weight comes over the feet, the trunk helps an arm that is too short, collar bones and elbows go along, fingers close, the head turns towards the work.
// Everything in a sketch is in body space: metres from the place of the person, x to their left, y up from the ground under their feet (from the surface, for someone lying), z ahead.
import { B, MOVED } from '../rig.js'; import * as K from '../pose.js'; import { Reel } from '../reel.js'; import { settle } from '../motion.js'; import { attend, animate } from '../face.js';
import { limbs, bend, shoulder, middle, unit, off } from './limbs.js'; import { grip, close } from './grips.js'; import { drift } from './track.js'; import { frame as SKY } from '../../../../engine/materials.js';
const { Q, T, I } = K, { sin, cos, hypot, min, max, abs, sqrt, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, D = PI / 180, quat = () => { const q = new Float64Array(4); q[3] = 1; return q; };
const V = new Float64Array(3), q0 = quat(), q1 = quat(), q2 = quat(), YAW = quat(), QW = quat(), QT = quat(), E1 = [0, 0, 1], E2 = [0, 0, 1], G = new Float64Array(3), M = new Float64Array(3), NONE = -1;

// ---- what an act fills in. One of these is reused for everybody.
class Arm {
  constructor() { this.at = new Float64Array(3); this.q = quat(); this.pole = new Float64Array(3); this.at2 = new Float64Array(3); this.q2 = quat(); this.fing = new Float64Array(8); this.clear(); }
  // w: how far the hand goes along with all this (0: it does what the clip does). at, q: where the middle of the grip is and how the hand is turned. g, close: the grip and how far it is closed; pre: the shape of the open hand.
  // own: how strongly the elbow lies behind the hand. pole: a push for the elbow. table, edge: the forearm stays above this height beyond this line. bone, at2, q2, share: a second place, on a bone (mouth, thigh, the other hand).
  clear() { this.w = 0; this.g = null; this.pre = null; this.close = 1; this.own = .8; this.table = null; this.edge = 0; this.bone = NONE; this.share = 0; this.lift = 1; this.keys = false; this.miss = 0; this.pole.fill(0); return this; }
  to(x, y, z) { this.at[0] = x; this.at[1] = y; this.at[2] = z; return this; }
}
class Foot { constructor() { this.k = [0, 0, 1]; this.clear(); } clear() { this.x = this.y = this.z = this.yaw = this.pitch = this.toe = 0; this.on = 1; this.free = false; this.kw = 0; return this; } set(x, z, yaw = 0, y = 0, pitch = 0, toe = 0) { this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.pitch = pitch; this.toe = toe; return this; } knee(x, y, z) { this.k[0] = x; this.k[1] = y; this.k[2] = z; this.kw = 1; return this; } }
export class Sketch {
  constructor() { this.foot = [new Foot(), new Foot()]; this.arm = [new Arm(), new Arm()]; this.things = Array.from({ length: 8 }, () => ({ id: null, bone: NONE, m: new Float32Array(12), tint: 0 })); this.eye = new Float64Array(3); this.nose = new Float64Array(3); this.reset(); }
  reset() {
    // x, y, z: the hips (y null: as high as the legs allow, less `crouch` leg lengths). pitch, yaw, roll: how they are turned. bend, turn, side: the trunk above them. nod, shake, tilt: the head. on: share of the weight on the left foot. load: kilograms in the hands.
    this.x = this.z = 0; this.y = null; this.crouch = .02; this.pitch = this.yaw = this.roll = this.bend = this.turn = this.side = this.nod = this.shake = this.tilt = 0; this.on = .5; this.sway = 1; this.load = 0; this.help = 1; this.balance = 1; this.still = 1; for (const f of this.foot) f.clear(); for (const a of this.arm) a.clear();
    this.n = 0; this.look = 0; this.head = .75; this.near = 0; this.mood = null; this.voice = false; this.shut = 0; this.chew = 0; this.effort = 0; this.face = null; this.first = 0; this.over = this.base = this.loose = null; return this;
  }
  // Eyes on a point. share: how much of the way the head goes along; near: how lively the eyes are there.
  see(x, y, z, share = .75, near = 1.2) { this.look = 1; const e = this.eye, n = this.nose; e[0] = n[0] = x; e[1] = n[1] = y; e[2] = n[2] = z; this.head = share; this.near = near; return this; }
}
export const S = new Sketch();

// ---- the place of the body: fills M with a point of body space in the world
let FX = 0, FY = 0, FZ = 0, CY = 1, SY = 0;
export function stand(x, y, z, yaw) { FX = x; FY = y; FZ = z; CY = cos(yaw); SY = sin(yaw); YAW[1] = sin(yaw / 2); YAW[3] = cos(yaw / 2); }
const W = (x, y, z, o) => { o[0] = FX + CY * x + SY * z; o[1] = FY + y; o[2] = FZ - SY * x + CY * z; return o; };
export const inside = (x, y, z, o = [0, 0, 0]) => { const dx = x - FX, dz = z - FZ; o[0] = CY * dx - SY * dz; o[1] = y - FY; o[2] = SY * dx + CY * dz; return o; }; // and back
export const boneAt = (i, o = [0, 0, 0]) => inside(T[i * 3], T[i * 3 + 1], T[i * 3 + 2], o);

// ---- hands
export const lin = (h, v) => [0, 1, 2].map(c => h.F[c] * v[0] + h.S[c] * v[1] + h.N[c] * v[2]);
// What a grip needs again and again: its middle, the direction of what is held and its near side, in the frame of the resting hand.
const ready = g => { if (!g.at3) { g.at3 = lin(g.hand, g.at); g.a3 = unit(lin(g.hand, g.axis)); g.u3 = off(lin(g.hand, g.up), g.a3); const t = off(lin(g.hand, abs(g.axis[0]) > .8 ? [0, 0, 1] : [1, 0, 0]), g.a3); K.basis(q0, ...g.a3, ...t); g.inv = new Float64Array([-q0[0], -q0[1], -q0[2], q0[3]]); const b = g.b; g.lp = [0, 1, 2].map(c => b.b[I.hand[g.i] * 3 + c] + g.at3[c] / b.k); } return g; };
// Attitude of a hand whose grip axis runs along y (towards the thumb) and whose fingers point as nearly along f as that allows.
export function along(g, y0, y1, y2, f0, f1, f2, o) { ready(g); let l = 1 / (hypot(y0, y1, y2) || 1); y0 *= l; y1 *= l; y2 *= l; const d = f0 * y0 + f1 * y1 + f2 * y2; f0 -= y0 * d; f1 -= y1 * d; f2 -= y2 * d; l = 1 / (hypot(f0, f1, f2) || 1); K.basis(q1, y0, y1, y2, f0 * l, f1 * l, f2 * l); K.mul(o, 0, q1, 0, g.inv, 0); return o; }
// The same from the direction of the fingers and that of the thumb side.
export function facing(g, f0, f1, f2, u0, u1, u2, o) { const h = g.hand; if (!h.inv) { K.basis(q0, ...h.F, ...h.S); h.inv = new Float64Array([-q0[0], -q0[1], -q0[2], q0[3]]); } let l = 1 / (hypot(f0, f1, f2) || 1); f0 *= l; f1 *= l; f2 *= l; const d = f0 * u0 + f1 * u1 + f2 * u2; u0 -= f0 * d; u1 -= f1 * d; u2 -= f2 * d; l = 1 / (hypot(u0, u1, u2) || 1); K.basis(q1, f0, f1, f2, u0 * l, u1 * l, u2 * l); K.mul(o, 0, q1, 0, h.inv, 0); return o; }

// And from the directions of fingers and palm.
export const palm = (g, f, n, o) => { const s = g.i ? -1 : 1; return facing(g, f[0], f[1], f[2], s * (n[1] * f[2] - n[2] * f[1]), s * (n[2] * f[0] - n[0] * f[2]), s * (n[0] * f[1] - n[1] * f[0]), o); };
export const heading = (x, y, z) => [CY * x - SY * z, y, SY * x + CY * z]; // a direction of the world, seen from the body

// ---- rotations laid over the clip
export const spin = (L, i, x, y, z, a) => { if (abs(a) < 1e-5) return; K.about(q0, x, y, z, a); K.mul(q1, 0, q0, 0, L, i * 4); L[i * 4] = q1[0]; L[i * 4 + 1] = q1[1]; L[i * 4 + 2] = q1[2]; L[i * 4 + 3] = q1[3]; };
export const TRUNK = [[B.spine, .26], [B.spine1, .38], [B.spine2, .36]], NECK = [[B.neck, .45], [B.head, .55]];
export const curl = (L, chain, bd, tn, sd) => { for (const [i, w] of chain) { spin(L, i, 0, 0, 1, sd * w); spin(L, i, 1, 0, 0, bd * w); spin(L, i, 0, 1, 0, tn * w); } };
const slide = (dx, dz) => { const x = CY * dx + SY * dz, z = -SY * dx + CY * dz; for (let i = 0; i < MOVED; i++) { T[i * 3] += x; T[i * 3 + 2] += z; } };

// Where the hips must be for the weight to rest on the feet. Shares of the body after de Leva (1996): head 7, trunk 43, one arm 5, one leg 20 per cent.
const BAL = [0, 0]; function over(p, S, time, X, Z) {
  const f = S.foot, on = S.on, k = p.b.k, s = p.seed, tx = f[0].x * on + f[1].x * (1 - on), tz = f[0].z * on + f[1].z * (1 - on) + .045 * k, wob = S.sway * .006, bx = i => CY * (T[i * 3] - FX) - SY * (T[i * 3 + 2] - FZ), bz = i => SY * (T[i * 3] - FX) + CY * (T[i * 3 + 2] - FZ); let mx = bx(B.head) * .069 + (bx(B.spine2) + bx(0)) * .2175, mz = (bz(B.head) + .02) * .069 + (bz(B.spine2) + bz(0) + .04 * k) * .2175, m = .504; const add = (x, z, w) => { mx += x * w; mz += z * w; m += w; };
  for (let i = 0; i < 2; i++) { const a = S.arm[i], w = a.bone >= 0 ? a.w * (1 - a.share) : a.w, hx = lerp(bx(I.hand[i]), a.at[0], w), hz = lerp(bz(I.hand[i]), a.at[2], w); add(bx(I.arm[i]) * .55 + hx * .45, bz(I.arm[i]) * .55 + hz * .45, .049); if (S.load) add(hx, hz, S.load / 140); add(lerp(bx(0), f[i].x, .42), lerp(bz(0), f[i].z + .03, .42), .201); }
  BAL[0] = (tx + wob * drift(s + 3, time * .31) - mx / m) * 1.16 * S.balance; BAL[1] = (tz + wob * drift(s + 4, time * .37) - mz / m) * 1.16 * S.balance; return BAL;
}
// The wrist that goes with a grip at a point, turned by q (body space): moves the point in place, leaves the world attitude in QW.
const wrist = (g, q, o) => { K.mul(QW, 0, YAW, 0, q, 0); if (g) { const v = ready(g).at3; K.rot(QW, 0, v[0], v[1], v[2], V); o[0] -= V[0]; o[1] -= V[1]; o[2] -= V[2]; } return o; };
// How far a hand's place lies beyond its arm: [x, y, z] towards the shoulder by which to bring it nearer, or null.
export function beyond(b, S, i, share = .985) { const a = S.arm[i], c = I.arm[i] * 3; W(a.at[0], a.at[1], a.at[2], M); wrist(a.g, a.q, M); const dx = T[c] - M[0], dy = T[c + 1] - M[1], dz = T[c + 2] - M[2], d = hypot(dx, dy, dz), e = (d - b.limbs.A * share) / d; return e > 0 ? [(CY * dx - SY * dz) * e, dy * e, (SY * dx + CY * dz) * e] : null; }
export function reach(p, b, S, L, i) {
  const a = S.arm[i], l = b.limbs.arm[i], H = I.hand[i]; if (a.w <= .002) { if (a.g) fingers(p, b, L, a, i); return; } const w0 = G; W(a.at[0], a.at[1], a.at[2], w0); wrist(a.g, a.q, w0); QT[0] = QW[0]; QT[1] = QW[1]; QT[2] = QW[2]; QT[3] = QW[3];
  if (a.bone >= 0 && a.share > 0) { const c = a.bone, v2 = a.at2; K.rot(Q, c * 4, v2[0], v2[1], v2[2], V); let x = T[c * 3] + V[0], y = T[c * 3 + 1] + V[1], z = T[c * 3 + 2] + V[2]; K.mul(q2, 0, Q, c * 4, a.q2, 0); if (a.g) { const v = ready(a.g).at3; K.rot(q2, 0, v[0], v[1], v[2], V); x -= V[0]; y -= V[1]; z -= V[2]; } const s = a.share; w0[0] += (x - w0[0]) * s; w0[1] += (y - w0[1]) * s; w0[2] += (z - w0[2]) * s; K.mix(QT, 0, QT, 0, q2, 0, s); }
  if (a.w < 1) { for (let c = 0; c < 3; c++) w0[c] = lerp(T[H * 3 + c], w0[c], a.w); K.mix(QT, 0, Q, H * 4, QT, 0, a.w); }
  const m = l.lo * 3, A = l.up * 3, bx = T[m] - T[A], by = T[m + 1] - T[A + 1], bz = T[m + 2] - T[A + 2]; if (a.lift) shoulder(b, L, i, w0[0], w0[1], w0[2], a.lift * a.w); const s = i ? -1 : 1, F = (a.g ?? grip(b, i, 'rest')).hand.F; K.rot(QT, 0, F[0], F[1], F[2], V); // elbows hang down and a little out, and lie behind the hand they belong to
  let ex = CY * s * .42 - SY * .30 - V[0] * a.own, ey = -1 - V[1] * a.own, ez = -SY * s * .42 - CY * .30 - V[2] * a.own; const q = a.pole; ex += CY * q[0] + SY * q[2]; ey += q[1]; ez += -SY * q[0] + CY * q[2]; if (a.w < 1) { const k = 3 * (1 - a.w); ex = ex * a.w + bx * k; ey = ey * a.w + by * k; ez = ez * a.w + bz * k; }
  if (a.table !== null) { // over the edge of a table the forearm must clear it: the elbow goes out and up as far as that takes
    const top = FY + a.table + .038 * b.k, x0 = FX + SY * a.edge, z0 = FZ + CY * a.edge, lx = CY * s, lz = -SY * s, clear = u => { middle(l, w0[0], w0[1], w0[2], ex * (1 - u) + lx * u, ey * (1 - u) + .15 * u, ez * (1 - u) + lz * u, V); const dz = (V[0] - x0) * SY + (V[2] - z0) * CY, wz = (w0[0] - x0) * SY + (w0[2] - z0) * CY; return (dz >= 0 ? V[1] : lerp(w0[1], V[1], clamp(wz / max(1e-3, wz - dz)))) - top; }; if (clear(0) < 0) { let lo = 0, hi = 1; for (let k = 0; k < 7; k++) { const u = (lo + hi) / 2; if (clear(u) < 0) lo = u; else hi = u; } ex = ex * (1 - hi) + lx * hi; ey = ey * (1 - hi) + .15 * hi; ez = ez * (1 - hi) + lz * hi; }
  }
  a.miss = bend(l, w0[0], w0[1], w0[2], ex, ey, ez); Q[H * 4] = QT[0]; Q[H * 4 + 1] = QT[1]; Q[H * 4 + 2] = QT[2]; Q[H * 4 + 3] = QT[3]; fingers(p, b, L, a, i);
}
function fingers(p, b, L, a, i) {
  if (!(p.far > 60)) { if (a.g) { if (a.pre && a.close < 1) { close(L, a.pre, 1); close(L, a.g, a.close); } else close(L, a.g, a.close * (a.w > .5 ? 1 : a.w * 2)); } if (a.keys) for (let f = 0; f < 4; f++) { const h = (a.g ?? grip(b, i, 'rest')).hand.finger[f], u = a.fing[f], v = a.fing[f + 4], k = h.bone[0] * 4, k2 = h.bone[1] * 4; if (u) { K.about(q0, h.root[0], h.root[1], h.root[2], u); K.mul(q1, 0, q0, 0, L, k); L[k] = q1[0]; L[k + 1] = q1[1]; L[k + 2] = q1[2]; L[k + 3] = q1[3]; } if (v) { K.about(q0, h.hinge[0], h.hinge[1], h.hinge[2], v); K.mul(q1, 0, L, k2, q0, 0); L[k2] = q1[0]; L[k2 + 1] = q1[1]; L[k2 + 2] = q1[2]; L[k2 + 3] = q1[3]; } } }
  K.below(b, L, I.hand[i]);
}
// Ankle and sole of one foot. A pitched foot turns about its ball (heel up) or its heel (toes up), whichever stays on the ground.
export function step(b, f, i, yaw0) {
  const g = b.foot[i], yaw = yaw0 + f.yaw, e = -f.pitch, up = e > 0 && e < 1.45, a = f.free ? 0 : up ? g.ball - g.ball * cos(e) + (g.h - g.th) * sin(e) : e < 0 ? -g.heel + g.heel * cos(e) + g.h * sin(e) : 0, h = f.free ? 0 : up ? g.th + g.ball * sin(e) + (g.h - g.th) * cos(e) : e < 0 ? g.heel * sin(-e) + g.h * cos(e) : g.h; W(f.x + sin(f.yaw) * a, f.y + h, f.z + cos(f.yaw) * a, M); let ax, ay, az;
  if (f.kw) { const k = f.k; ax = CY * k[0] + SY * k[2]; ay = k[1]; az = -SY * k[0] + CY * k[2]; } else { K.rot(Q, I.thigh[i] * 4, 0, 0, 1, V); ax = (V[0] + sin(yaw)) * .5; ay = V[1] * .5; az = (V[2] + cos(yaw)) * .5; } f.miss = bend(b.limbs.leg[i], M[0], M[1], M[2], ax, ay, az); K.sole(b, i, yaw, f.pitch, f.toe, 0, 1, 0);
}
// Head and eyes. Without a place to look at they wander as they like, or go to whoever the caller named.
export function look(C, p, b, S, L, time) {
  const e = I.eye[0] * 3, f = I.eye[1] * 3; if (S.look) { let ex = (T[e] + T[f]) / 2, ey = (T[e + 1] + T[f + 1]) / 2, ez = (T[e + 2] + T[f + 2]) / 2; W(S.nose[0], S.nose[1], S.nose[2], V); E2[0] = V[0] - ex; E2[1] = V[1] - ey; E2[2] = V[2] - ez; if (S.head) C.head(p, b, E2, S.head, L); W(S.eye[0], S.eye[1], S.eye[2], V); ex = (T[e] + T[f]) / 2; ey = (T[e + 1] + T[f + 1]) / 2; ez = (T[e + 2] + T[f + 2]) / 2; const x = V[0] - ex, y = V[1] - ey, z = V[2] - ez, l = 1 / (hypot(x, y, z) || 1); E1[0] = x * l; E1[1] = y * l; E1[2] = z * l; } else { attend(p, time, E1, E2); if (S.head) C.head(p, b, E2, S.head, L); }
}
const MODE = { screen: 0, aim: E1, mood: null, near: 0, effort: 0, voice: false };
export function features(p, S, time) {
  if (p.far > 45 || p.matrix && !(p.far < 14)) { p.face = p.lids = null; return; } MODE.mood = S.mood; MODE.aim = E1; MODE.voice = S.voice; MODE.effort = S.effort; MODE.near = S.look ? S.near : 0; animate(p, time, MODE, p.matrix ? null : SKY.uSunDir.value); const it = p.v.it, f = p.face; if (!f || !it.shape) return; const put = (n, w) => { const i = it.shape[n]; if (i !== undefined) f[i] = w * it.shapes[i].k; };
  if (S.shut) { put('blinkL', S.shut); put('blinkR', S.shut); if (p.lids) p.lids = [S.shut, S.shut]; } if (S.chew) { put('jaw', .10 * S.chew); put('press', .22 * (1 - S.chew)); } if (S.face) for (const n in S.face) put(n, S.face[n]);
}

// ---- things. Each is kept as a frame on a bone (of the resting body, in its own size), so it stays in the hand however the pose is blended. y runs along the shaft, z is the side away from the palm.
const frameOn = (m, x, y, z, Y, Z0, o, k) => { const d = Y[0] * Z0[0] + Y[1] * Z0[1] + Y[2] * Z0[2]; let zx = Z0[0] - Y[0] * d, zy = Z0[1] - Y[1] * d, zz = Z0[2] - Y[2] * d; const l = 1 / (hypot(zx, zy, zz) || 1); zx *= l; zy *= l; zz *= l; const xx = Y[1] * zz - Y[2] * zy, xy = Y[2] * zx - Y[0] * zz, xz = Y[0] * zy - Y[1] * zx; if (o) { x += (xx * o[0] + Y[0] * o[1] + zx * o[2]) * k; y += (xy * o[0] + Y[1] * o[1] + zy * o[2]) * k; z += (xz * o[0] + Y[2] * o[1] + zz * o[2]) * k; } m[0] = xx * k; m[1] = Y[0] * k; m[2] = zx * k; m[3] = x; m[4] = xy * k; m[5] = Y[1] * k; m[6] = zy * k; m[7] = y; m[8] = xz * k; m[9] = Y[2] * k; m[10] = zz * k; m[11] = z; };
// A thing in hand i, held by grip g. o: where its own middle lies, seen from the grip, along its own axes; roll turns it about its shaft; flip points it the other way.
Sketch.prototype.inHand = function (id, i, g, o = null, roll = 0, flip = false, tint = 0) { const t = this.things[this.n++]; ready(g); t.id = id; t.bone = I.hand[i]; t.tint = tint; const s = flip ? -1 : 1, Y = g.a3, Y1 = flip ? [Y[0] * s, Y[1] * s, Y[2] * s] : Y; let Z = g.u3; if (roll) { const c = cos(roll), n = sin(roll), X = [Y1[1] * Z[2] - Y1[2] * Z[1], Y1[2] * Z[0] - Y1[0] * Z[2], Y1[0] * Z[1] - Y1[1] * Z[0]]; Z = [Z[0] * c + X[0] * n, Z[1] * c + X[1] * n, Z[2] * c + X[2] * n]; } frameOn(t.m, g.lp[0], g.lp[1], g.lp[2], Y1, Z, o, 1 / g.b.k); return t; };
// A thing somewhere in body space, or (bone given) on a bone: at in metres from the bone, axes as when standing at rest. size: how much bigger than drawn.
Sketch.prototype.put = function (id, at, Y = [0, 1, 0], Z = [0, 0, 1], tint = 0, size = 1) { const t = this.things[this.n++]; t.id = id; t.bone = NONE; t.tint = tint; frameOn(t.m, at[0], at[1], at[2], Y, Z, null, size); return t; };
Sketch.prototype.onBone = function (id, b, bone, at, Y = [0, 1, 0], Z = [0, 0, 1], tint = 0) { const t = this.things[this.n++], k = 1 / b.k; t.id = id; t.bone = bone; t.tint = tint; frameOn(t.m, b.b[bone * 3] + at[0] * k, b.b[bone * 3 + 1] + at[1] * k, b.b[bone * 3 + 2] + at[2] * k, Y, Z, null, k); return t; };
// Hands the things of a sketch to a person; the kit draws them from there.
export function things(p, S) { if (!S.n || p.far > 70) { p.items = null; return; } const l = p.store ??= [], fr = p.place ??= new Float64Array(6); fr[0] = FX; fr[1] = FY; fr[2] = FZ; fr[3] = CY; fr[4] = SY; for (let n = 0; n < S.n; n++) { const t = S.things[n], a = l[n] ??= { id: null, bone: NONE, m: new Float32Array(12), tint: 0, was: new Float32Array(12), seen: -9 }; if (a.id !== t.id) a.seen = -9; a.id = t.id; a.bone = t.bone; a.tint = t.tint; a.m.set(t.m); } p.count = S.n; p.items = l; }

// ---- somebody at one place, doing one thing
export const CALM = { stand: [[/^idle_(breathe_0[23]|neutral_0[1-5])$/, 1]], sit: [[/^sit_chair_(breathe_01|idle_neutral_0\d)$/, 1]] };
const L = new Float64Array(MOVED * 4), P = [0, 0, 0];
export class Body {
  // def: the act. Holds what one person needs to go through it at any time.
  constructor(crowd, p, def, name, on) { const b = p.b, it = p.v.it; limbs(b); Object.assign(this, { C: crowd, p, b, it, def, name, on, sit: def.body === 'sit', stands: def.body === 'stand', size: b.k * (b.p.bind[B.pelvis * 3 + 1] / (it.sex === 'f' ? .923 : .895)), fit: crowd.acts.fits(p) }); this.base = new Reel(crowd.M, def.calm ?? CALM[this.sit ? 'sit' : 'stand'], it.sex, p.seed, 5); this.st = def.make ? def.make(this) : null; }
  get drop() { return this.p.drop ?? .45; }
  get rise() { return .105 * this.b.k; } // the hip joints above a seat
  pose(time, out, o) {
    const { b, p, def, C } = this, l = b.limbs, t = time + (p.phase ?? 0) + p.seed * 3.7; S.reset(); stand(p.x, p.y - (this.sit ? this.drop : 0), p.z, p.yaw); def.at(this, S, this.st, t, time); (S.base ?? this.base).at(t, L, P); if (S.over) S.over(L, t, time); settle(L); C.shape(p, L); if (S.loose) S.loose(L, t);
    const free = !this.stands, k = this.size * S.still; let X = S.x + (free ? P[0] * k : 0), Z = S.z + (free ? P[2] * k : 0); const Y = S.y ?? (this.sit ? this.drop + this.rise : b.pelvisY - S.crouch * b.L);
    spin(L, 0, 0, 0, 1, S.roll); spin(L, 0, 1, 0, 0, S.pitch); spin(L, 0, 0, 1, 0, S.yaw); if (S.bend || S.turn || S.side) curl(L, TRUNK, S.bend, S.turn, S.side); if (S.nod || S.shake || S.tilt) curl(L, NECK, S.nod, S.shake, S.tilt); W(X, Y, Z, V); K.forward(b, L, V[0], V[1], V[2], p.yaw); if (this.stands && S.balance) { const d = over(p, S, time, X, Z); X += d[0]; Z += d[1]; slide(d[0], d[1]); }
    // The trunk helps when an arm is too short: the hips bend, the back rounds, the shoulder on that side comes forward.
    if (S.help) { let bd = 0, tn = 0; for (let i = 0; i < 2; i++) { const a = S.arm[i]; if (a.w < .05 || a.bone >= 0 && a.share > .5) continue; W(a.at[0], a.at[1], a.at[2], M); wrist(a.g, a.q, M); const c = I.arm[i] * 3, dx = M[0] - T[c], dy = M[1] - T[c + 1], dz = M[2] - T[c + 2], d = hypot(dx, dy, dz), e = d - .95 * l.A; if (e > -.05) { const m = a.w * (e > .05 ? e : (e + .05) * (e + .05) / .2), ahead = (SY * dx + CY * dz) / d; bd += m * 1.7 * max(.2, ahead) * (dy < 0 ? 1 : .5); tn += m * 1.5 * (i ? 1 : -1) * max(0, ahead); } } bd = min(.7, bd * S.help); tn = clamp(tn * S.help, -.5, .5); if (bd > .002 || abs(tn) > .002) { if (this.stands || this.sit) spin(L, 0, 1, 0, 0, bd * .45); curl(L, TRUNK, bd * .55, tn, 0); W(X, Y, Z, V); K.forward(b, L, V[0], V[1], V[2], p.yaw); if (this.stands && S.balance) { const d = over(p, S, time, X, Z); slide(d[0], d[1]); } } }
    for (let i = 0; i < 2; i++) if (S.foot[i].on) step(b, S.foot[i], i, p.yaw); look(C, p, b, S, L, time); for (let n = 0; n < 2; n++) reach(p, b, S, L, S.first ? 1 - n : n); features(p, S, time); things(p, S); K.finish(b, out, o); p.thing = p.grasp = null; this.S = S;
  }
}
export { L, P, E1, E2, W }; void sqrt; void D;
