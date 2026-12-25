// Arms that hang. The people who were filmed for the clips hold them some nine degrees off the body, in one straight line from shoulder to hand, with nearly straight fingers: from three metres that looks like a doll. Here every
// arm that hangs, of whoever stands or walks, comes to rest as arms do: the upper arm close to the vertical, the elbow a little bent, the forearm turned inwards, the palm towards the thigh, the fingers loosely curled.
//   hang(p, L)     once a person and frame (Crowd.shape), before the skeleton is worked out: turns the arms in L, against the own body's surface; an arm that does something keeps what was captured, by and by.
//   relax(clip)    once a clip, when it is unpacked (Clips.get in motion.js): the fingers of hanging hands.
// The sides of all bodies (sides.js) are measured from their meshes: node tools/folktest.mjs --sides
import * as K from '../pose.js'; import { B, MOVED } from '../rig.js'; import { SIDES } from './sides.js';
const { mul, rot, I } = K, { sqrt, max, min, atan2, acos, PI } = Math, D = PI / 180, ease = (a, b, x) => { x = (x - a) / (b - a); return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); };
// Directions in the pose everybody was built in, left side; the right one is the mirror image. Upper arm, forearm, elbow hinge, thigh.
const both = (x, y, z) => [Float64Array.of(x, y, z), Float64Array.of(-x, y, z)], ARM = both(.7200, -.6936, .0216), FORE = both(.6330, -.6803, .3695), HINGE = [Float64Array.of(-.6843, -.7148, -.1440), Float64Array.of(-.6843, .7148, .1440)], THIGH = both(.0529, -.9978, .0408);
// How an arm rests, angles for all who stand and walk.
//   out, usual, keep   the upper arm off the vertical; what the clips have on average instead, and how much of what they do beside it is left. An arm that hangs further inwards stays there; the change begins softly (round).
//   bend               the least bend of the elbow (seven tenths of it for walkers).
//   inwards, turn      the forearm is turned about the upper arm until it points inwards by such a share of its length, but no further than `turn`. per: metres of width that take a radian of it from people whose hips are wide. back: it may
//                      go outwards by so much where the hand needs room.
//   palm, like, with   the palm looks backwards from the thigh by so much; so much is left of what the clip does beside that, and of the forearm's turn. fore, show: the hand is never rolled by more than this forwards and backwards, a palm
//                      that is shown stays shown.
//   swing, gone        for walkers the body falls away in front and behind by this share of what was measured, and by `gone` with the fourth power of the distance, so that a swinging hand is led around it without a jerk and left alone far from it.
//   share, soft        of the room a hand needs so much comes from turning the forearm, the rest from the whole arm; metres before the skin in which a walker's hand begins to give way.
export const REST = { out: 3.2 * D, usual: 9 * D, keep: .35, round: 2 * D, bend: 17 * D, inwards: .16, turn: 18 * D, per: .075, back: -12 * D, palm: 10 * D, like: .4, with: .25, fore: 40 * D, show: 18 * D, swing: .2, gone: 30, share: .85, soft: .03 };
// A loosely closed hand is nearly a ball: its middle in the hand's own axes, from the wrist, and its radius, metres for somebody of usual size; fitted to the fingers below. And where the palm looks in the pose of the build.
const BALL = [.0407, -.0637, .0297, .054], PALM = Float64Array.of(-.758, -.654, .041);
// The surface of a body beside its arms. SIDES: for heights from .54 arm's lengths above the hip joint down to .36 below it, in steps of .18, [how far out, at which depth, how fast it falls away in front, behind]; then forearm and elbow with their sleeves, from the bone to the skin on the side of the body. Millimetres. To these come how large the hand is, and how far the forearm may turn inwards: whose hips are wide against the shoulders keeps the elbows at the waist and lets the forearms go outwards.
const ROWS = 6, TOP = .54, STEP = .18, known = new Map();
export function side(it) { let s = known.get(it.id); if (s) return s; const a = SIDES[it.id], g = (it.girth ?? .19) * 1000, l = a ?? [...[.86, .82, .90, 1, 1, 1].flatMap(f => [g * f, 5, 70, 60]), 42, 60]; s = new Float64Array(ROWS * 4 + 4); l.forEach((x, i) => { s[i] = i >= ROWS * 4 ? x / 1000 : i % 4 < 2 ? x / 1000 : x / 10; }); s[ROWS * 4 + 2] = Math.hypot(...[0, 1, 2].map(c => it.bind[B.mid1L * 3 + c] - it.bind[B.handL * 3 + c])) / .0947;
  const lack = max(s[12], s[16]) + .062 * s[26] - it.bind[B.armL * 3] - .03; s[27] = max(REST.back, min(REST.turn, REST.turn - lack / REST.per)); known.set(it.id, s); return s; }
// How far out it is at height h and depth z; below the hip joint the thigh may stand ahead of the hips or behind them by m, and all between the two counts.
function surface(S, h, z, m, g) {
  h = (TOP - h) / STEP; h = h < 0 ? 0 : h > ROWS - 1.001 ? ROWS - 1.001 : h; const j = h | 0, f = h - j, a = j * 4, u = m > 0 ? m : 0, v = m < 0 ? m : 0; let d = z - S[a + 1], e = z - S[a + 5]; d = d > u ? d - u : d < v ? d - v : 0; e = e > u ? e - u : e < v ? e - v : 0;
  const m4 = REST.gone * (1 - g); d *= d * (g * S[d > 0 ? a + 2 : a + 3] + m4 * d * d); e *= e * (g * S[e > 0 ? a + 6 : a + 7] + m4 * e * e); return (S[a] - d) * (1 - f) + (S[a + 4] - e) * f;
}

const four = () => new Float64Array(4), q1 = four(), q2 = four(), Q3 = four(), QC = four(), QA = four(), QF = four(), QH = four(), RA = four(), RF = four(), V = new Float64Array(3), U = new Float64Array(3), F = new Float64Array(3), AX = new Float64Array(3), Z = Float64Array.of(0, 0, 1);
const about = (o, a, t) => { const h = t / 2, h2 = h * h, n = h * (1 - h2 / 6 * (1 - h2 / 20)); o[0] = a[0] * n; o[1] = a[1] * n; o[2] = a[2] * n; o[3] = 1 - h2 / 2 * (1 - h2 / 12 * (1 - h2 / 30)); }; // a turn by less than a radian
const soft = (x, e) => (x + sqrt(x * x + e * e)) / 2; // x where it is positive, nothing where it is negative, without a corner: a hand must not feel where it begins to be pushed
const first = (L, k, q) => { mul(q2, 0, q, 0, L, k); L[k] = q2[0]; L[k + 1] = q2[1]; L[k + 2] = q2[2]; L[k + 3] = q2[3]; }, wider = (L, i, out) => { about(q1, Z, i ? -out : out); first(L, I.arm[i] * 4, q1); }; // arms that do something keep clear of wider hips
// All in the axes of the hips, as the sides of a body go with them: C the middle of the chest, X to the left, Y up and Z ahead the axes of the ground turned like the hips, T how the thighs lean outwards and ahead.
const C = new Float64Array(3), G = new Float64Array(9), T = new Float64Array(4), HY = I.thigh[0] * 3 + 1;
// How far a ball of radius r at x (outwards), y, z is inside the body, metres of somebody of usual size.
function deep(S, i, x, y, z, r, k, ka, g) { const d = y < 0 ? -y / k : 0; return surface(S, y * ka, z / k, d * T[i * 2 + 1], g) + d * T[i * 2] + r - x / k; }
// hangs: false for whoever sits, lies or rides.
export function hang(p, L, hangs = true) {
  if (!hangs) { if (p.out > .01) { wider(L, 0, p.out); wider(L, 1, p.out); } return; }
  const b = p.b, o = b.off; let up = 0; for (let i = 0; i < 2; i++) { const a = THIGH[i]; rot(L, I.thigh[i] * 4, a[0], a[1], a[2], V); const y = -V[1], d = y > .35 ? y : .35; if (y > up) up = y; T[i * 2] = (i ? -V[0] : V[0]) / d - .053; T[i * 2 + 1] = V[2] / d - .041; } const stands = ease(.45, .75, up); if (!stands) { wider(L, 0, p.out); wider(L, 1, p.out); return; } // both thighs are up: that is sitting too
  const l = 1 / sqrt(L[1] * L[1] + L[3] * L[3] + 1e-12), ty = L[1] * l, tw = L[3] * l, x = tw * L[0] - ty * L[2], z = tw * L[2] + ty * L[0], w = 2 * (tw * L[3] + ty * L[1]); G[0] = 1 - 2 * z * z; G[1] = -w * z; G[2] = 2 * x * z; G[3] = w * z; G[4] = 1 - 2 * (x * x + z * z); G[5] = -w * x; G[6] = G[2]; G[7] = w * x; G[8] = 1 - 2 * x * x;
  rot(L, 4, o[6], o[7], o[8], V); C[0] = o[3] + V[0]; C[1] = o[4] + V[1]; C[2] = o[5] + V[2]; mul(q2, 0, L, 4, L, 8); rot(q2, 0, o[9], o[10], o[11], V); C[0] += V[0]; C[1] += V[1]; C[2] += V[2]; mul(Q3, 0, q2, 0, L, 12); b.side ??= side(p.v.it); arm(p, b, L, 0, 1, stands); if (p.w && p.carry && !p.load) wider(L, 1, p.out); else arm(p, b, L, 1, -1, stands); // what walkers carry in the right hand is put in its place by hold.js
}
function arm(p, b, L, i, sd, stands) {
  const o = b.off, c = I.clav[i] * 3, j = I.arm[i] * 3, a = I.arm[i] * 4, f = I.fore[i] * 4, h = I.hand[i] * 4, l1 = b.arm[i].L1, l2 = b.arm[i].L2, A = ARM[i], E = FORE[i]; rot(Q3, 0, o[c], o[c + 1], o[c + 2], V); let sx = C[0] + V[0], sy = C[1] + V[1], sz = C[2] + V[2]; mul(QC, 0, Q3, 0, L, I.clav[i] * 4); rot(QC, 0, o[j], o[j + 1], o[j + 2], V); sx += V[0]; sy += V[1]; sz += V[2];
  mul(QA, 0, QC, 0, L, a); rot(QA, 0, A[0], A[1], A[2], U); mul(QF, 0, QA, 0, L, f); rot(QF, 0, E[0], E[1], E[2], F);
  // How much it hangs: wholly with the upper arm within some forty degrees of the vertical, thirty to the side, and the elbow bent by less than fifty; not at all beyond sixty, fifty and eighty-five: such a hand does something.
  const down = -(U[0] * G[3] + U[1] * G[4] + U[2] * G[5]), cb = min(1, U[0] * F[0] + U[1] * F[1] + U[2] * F[2]), was = atan2(sd * (U[0] * G[0] + U[1] * G[1] + U[2] * G[2]), down), w = stands * ease(.50, .80, down) * ease(.09, .66, cb) * (1 - ease(.50, .86, was)), wide = p.out * (1 - w); if (wide > .001) wider(L, i, wide); if (w < .001) return;
  const more = w * soft((p.w ? .7 : 1) * REST.bend - acos(cb), p.w ? .2 : .1), bent = sqrt(1 - cb * cb) * (1 - more * more / 2) + cb * more, ahead = (U[0] * G[6] + U[1] * G[7] + U[2] * G[8]) * l1 + (F[0] * G[6] + F[1] * G[7] + F[2] * G[8]) * l2;
  let out = -w * soft((1 - REST.keep) * was + REST.keep * REST.usual - REST.out, REST.round), turn = w * min(b.side[27], REST.inwards / max(.1, bent)) * ease(-.26, .16, ahead / b.k); // hands swing straight back, but inwards when they come forward
  // The arm like that: a turn about the axis that points ahead, then one about the arm's own.
  if (more > 1e-4) { about(q1, HINGE[i], more); first(L, f, q1); } if (wide > .001) mul(QA, 0, QC, 0, L, a); AX[0] = G[6]; AX[1] = G[7]; AX[2] = G[8]; about(q1, AX, sd * out); mul(q2, 0, q1, 0, QA, 0); about(RA, A, sd * turn); mul(QA, 0, q2, 0, RA, 0); rot(QA, 0, A[0], A[1], A[2], U); mul(QF, 0, QA, 0, L, f); rot(QF, 0, E[0], E[1], E[2], F); mul(QH, 0, QF, 0, L, h); rot(QH, 0, sd * PALM[0], PALM[1], PALM[2], V);
  const palm = atan2(-(V[0] * G[6] + V[1] * G[7] + V[2] * G[8]), -sd * (V[0] * G[0] + V[1] * G[1] + V[2] * G[2])); let roll = palm - REST.palm - REST.like * (palm - turn - REST.palm) - REST.with * turn; { const l = roll > 0 ? REST.fore : REST.show; roll *= w / sqrt(1 + roll * roll / l / l); } about(RF, F, -sd * roll);
  // What of it would be inside the body: elbow and forearm, whose sleeves and the shirt press into each other, then the hand.
  const S = b.side, k = b.k, ka = 1 / b.A, hy = o[HY], hz = o[HY + 1], gap = p.w ? -.004 : 0, g = p.w ? REST.swing : 1, lever = (y, z) => max(.12, G[8] * (sy - y) + G[7] * (z - sz)), ex = sx + U[0] * l1, ey = sy + U[1] * l1, ez = sz + U[2] * l1, fx = ex + F[0] * l2 * .55, fy = ey + F[1] * l2 * .55, fz = ez + F[2] * l2 * .55;
  const n1 = k * deep(S, i, sd * ex, ey - hy, ez - hz, S[25] * .64, k, ka, g) / lever(ey, ez), n2 = k * deep(S, i, sd * fx, fy - hy, fz - hz, S[24] * .70, k, ka, g) / lever(fy, fz), need = soft(n2 + soft(n1 - n2, .04), p.w ? .04 : .015);
  mul(q1, 0, RF, 0, QH, 0); const kh = k * S[26]; rot(q1, 0, sd * BALL[0] * kh, BALL[1] * kh, BALL[2] * kh, V); const x = ex + F[0] * l2 + V[0], y = ey + F[1] * l2 + V[1], z = ez + F[2] * l2 + V[2];
  // The hand makes room by a turn of the forearm as far as that goes, the rest with the whole arm.
  const far = lever(y, z), wind = max(0, U[2] * (y - ey) - U[1] * (z - ez)), e = soft(k * deep(S, i, sd * x, y - hy, z - hz, BALL[3] * S[26] + gap, k, ka, g) - need * far, p.w ? REST.soft : .01), most = turn - REST.back * w, t = REST.share * e * wind / (wind * wind + .006), s = w * t * most / (t + most + 1e-9); out += w * (need + (e - s * wind) / far); turn -= s; roll -= s * (1 - REST.with);
  // The arm as it will be: the axis ahead as the collar bone sees it.
  { const x = -QC[0], y = -QC[1], z = -QC[2], w = QC[3], u = 2 * (y * G[8] - z * G[7]), v = 2 * (z * G[6] - x * G[8]), t = 2 * (x * G[7] - y * G[6]); AX[0] = sd * (G[6] + w * u + y * t - z * v); AX[1] = sd * (G[7] + w * v + z * u - x * t); AX[2] = sd * (G[8] + w * t + x * v - y * u); }
  about(q1, AX, out); first(L, a, q1); about(RA, A, sd * turn); mul(q1, 0, L, a, RA, 0); L[a] = q1[0]; L[a + 1] = q1[1]; L[a + 2] = q1[2]; L[a + 3] = q1[3]; about(RF, E, -sd * roll); first(L, h, RF);
}

// ---- fingers. Bends of the three joints of each in a hand that hangs loosely, degrees, and where the thumb's three bones point: shares of the direction of the hand, the thumb's side, the palm's side. More towards the little finger. Estimates, by looking at resting hands.
const LOOSE = { index: [21, 31, 15], mid: [27, 37, 17], ring: [32, 40, 18], pinky: [36, 38, 18] }, THUMB = [[.80, .46, .40], [.90, .20, .38], [.94, .02, .36]];
const HAND = { F: [.6290, -.7140, .3080], S: [-.170, .259, .951] }, BONE = { index: [[.423, -.856, .298], [.258, -.932, .253]], mid: [[.361, -.896, .257], [.234, -.937, .260]], ring: [[.283, -.921, .269], [.186, -.944, .271]], pinky: [[.114, -.964, .240], [.071, -.967, .246]], thumb: [[-.057, -.741, .669], [.052, -.858, .510]] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = 1 / sqrt(dot(a, a)); return [a[0] * l, a[1] * l, a[2] * l]; };
const S1 = unit(HAND.S.map((x, c) => x - HAND.F[c] * dot(HAND.S, HAND.F))), N1 = cross(HAND.F, S1), FINGERS = [[], []]; // per side [bone, rotation]
{ const add = (n, q) => { FINGERS[0].push([B[n + 'L'], q]); FINGERS[1].push([B[n + 'R'], Float64Array.of(q[0], -q[1], -q[2], q[3])]); }; let prev = null;
  for (const n in LOOSE) { const [a, c] = BONE[n], ang = v => atan2(dot(v, N1), dot(v, HAND.F)) / D, own = [ang(a), ang(c) - ang(a), 0]; [a, c, c].forEach((d, j) => { const q = four(); K.about(q, ...unit(cross(d, N1)), (LOOSE[n][j] - own[j]) * D); add(n + (j + 1), q); }); }
  THUMB.forEach(([f, t, m], j) => { const R = four(), q = four(); K.swing(R, ...BONE.thumb[min(1, j)], ...unit([0, 1, 2].map(c => HAND.F[c] * f + S1[c] * t + N1[c] * m))); if (prev) { q1[0] = -prev[0]; q1[1] = -prev[1]; q1[2] = -prev[2]; q1[3] = prev[3]; mul(q, 0, q1, 0, R, 0); } else q.set(R); add('thumb' + (j + 1), q); prev = R; }); }
const plain = /^(idle|gestic|walk|hold_bag|drink|cell_phone|take_picture|wave)/;
export function relax(c) {
  if (!plain.test(c.name)) return c; const R = c.rot, kind = c.name.length * 7 + (c.n % 13); // hands of different clips and of both sides differ a little
  for (let f = 0; f < c.n; f++) { const o = f * MOVED * 4; mul(q1, 0, R, o, R, o + 4); mul(q2, 0, q1, 0, R, o + 8); mul(Q3, 0, q2, 0, R, o + 12); for (let i = 0; i < 2; i++) { mul(QC, 0, Q3, 0, R, o + I.clav[i] * 4); mul(QA, 0, QC, 0, R, o + I.arm[i] * 4); rot(QA, 0, ...ARM[i], U); mul(QF, 0, QA, 0, R, o + I.fore[i] * 4); rot(QF, 0, ...FORE[i], F); const w = ease(.60, .82, -(U[1] + F[1]) / 2) * (.82 + .12 * ((kind + i * 5) % 7) / 6); if (w > .001) for (const [b, q] of FINGERS[i]) K.mix(R, o + b * 4, R, o + b * 4, q, 0, w); } } return c;
}
