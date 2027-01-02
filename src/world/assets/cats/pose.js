// Puts the skeleton of a cat (bones.js) into a pose. A pose is said the way one would tell a cat's keeper: where the hips are and how they are turned, how the chest is turned, where the head lies and looks, where the paws are, how the tail runs. The spine, the neck and the joints between follow. No three.js.
// Millimetres in the frame of the cat: x to its left, y up, z ahead, y = 0 is what it lies or stands on.
import { B, REST, Stand, about, blend, frame, inv, mul, turn, unit, ypr } from './bones.js';
import { nest } from './nest.js';

const { min, max, hypot, abs } = Math, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], jt = n => [REST[B[n] * 3], REST[B[n] * 3 + 1], REST[B[n] * 3 + 2]], NECK = ['neck1', 'neck2', 'neck3', 'head'], TAIL = Array.from({ length: 10 }, (_, i) => 'tail' + i);
// A row of joints with fixed distances between them is laid from `a` to `z`; `lean` pulls its middle that way.
function chain(a, z, lens, lean) { const n = lens.length, sum = lens.reduce((x, y) => x + y, 0), d = sub(z, a), l = hypot(...d), p = [a]; let s = 0; for (let i = 0; i < n; i++) { s += lens[i]; const t = s / sum; p.push(add(add(a, d, t), lean, sum * t * (1 - t) * 2)); } for (let r = 0; r < 24; r++) { p[n] = l > sum ? add(a, d, sum / l) : z; for (let i = n - 1; i >= 0; i--) { const u = unit(sub(p[i], p[i + 1])); p[i] = add(p[i + 1], u, lens[i]); } p[0] = a; for (let i = 0; i < n; i++) { const u = unit(sub(p[i + 1], p[i])); p[i + 1] = add(p[i], u, lens[i]); } } return p; }
// A smooth line through points, asked for by its length from the start.
export function line(pts) { const P = [], n = pts.length; for (let i = 0; i + 1 < n; i++) { const a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(n - 1, i + 2)]; for (let j = 0; j < 12; j++) { const t = j / 12, u = t * t, v = u * t; P.push([0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } } P.push(pts[n - 1]); const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + hypot(...sub(P[i], P[i - 1]))); return { long: s[s.length - 1], at(l) { l = max(0, min(l, s[s.length - 1])); let i = 1; while (i < s.length - 1 && s[i] < l) i++; const t = (l - s[i - 1]) / (s[i] - s[i - 1] || 1); return P[i - 1].map((v, k) => v + (P[i][k] - v) * t); } }; }

// o: { hips: { at, turn: [yaw, nod, lean] }, chest: { turn }, arch: [nod, sideways] more bend in the middle of the back,
//      head: { at: middle between the eyes, turn }, neck: lean of the neck, foreL.. hindR: { paw: wrist or heel, way: where the paw points, up, bend: pole, toes, slide: moves the shoulder blade }, tail: [points] }
export function put(o, S = new Stand()) {
  const hips = ypr(...o.hips.turn), chest = ypr(...o.chest.turn), n = ['loinB', 'loinF', 'ribB', 'ribF'], bend = o.arch ?? [0, 0]; S.P[B.pelvis] = o.hips.at.slice(); S.Q[B.pelvis] = hips;
  n.forEach((b, i) => { const t = [0.22, 0.5, 0.78, 1][i], q = blend(hips, chest, t), k = [0.8, 0.45, -0.45, 0][i]; S.aim(b, i < 3 ? mul(q, ypr(bend[1] * k, bend[0] * k, 0)) : q); });
  if (o.chest.at) { const d = sub(o.chest.at, S.at('ribF', [0, 180, 90])); for (const b of ['pelvis', ...n]) S.P[B[b]] = add(S.P[B[b]], d); }
  // neck and head: the head is where it was asked to be, the neck reaches for it
  const hq = ypr(...o.head.turn), eyes = [0, 235.5, 231.5], hj = jt('head'), tilt = about(1, 0, 0, -0.2), Q = mul(hq, tilt), off = turn(Q, sub(eyes, hj)), want = sub(o.head.at, off), a = S.carry(B.neck1), len = [0, 1, 2].map(i => hypot(...sub(jt(NECK[i + 1]), jt(NECK[i])))), p = chain(a, want, len, o.neck ?? [0, 0.35, 0]);
  for (let i = 0; i < 3; i++) { const b = NECK[i], t = (i + 0.5) / 3.2, up = turn(blend(chest, Q, t), [0, 1, 0]), rest = sub(jt(NECK[i + 1]), jt(b)); S.P[B[b]] = p[i]; S.Q[B[b]] = mul(frame(sub(p[i + 1], p[i]), up), inv(frame(rest, [0, 1, 0]))); } S.P[B.head] = p[3]; S.Q[B.head] = Q; for (const b of ['jaw', 'earL', 'earR', 'eyeL', 'eyeR', 'upL', 'upR', 'lowL', 'lowR']) S.aim(b, Q); if (o.jaw) S.set('jaw', ypr(0, o.jaw, 0));
  for (const [s, m] of [['L', 1], ['R', -1]]) { const e = o['ear' + s]; if (e) S.set('ear' + s, mul(ypr(m * e[0], 0, 0), ypr(0, e[1] ?? 0, m * (e[2] ?? 0)))); }
  for (const [s, m] of [['L', 1], ['R', -1]]) {
    const f = o['fore' + s], h = o['hind' + s]; if (f) { S.set('scap' + s, ypr(m * (f.swing?.[1] ?? 0), f.swing?.[0] ?? 0, m * (f.swing?.[2] ?? 0))); if (f.slide) S.P[B['scap' + s]] = add(S.P[B['scap' + s]], turn(chest, [m * f.slide[0], f.slide[1], f.slide[2]])); S.reach('arm' + s, 'fore' + s, 'palm' + s, f.paw, f.bend ?? turn(chest, [m * 0.3, -0.2, -1])); paw(S, 'palm' + s, 'toesF' + s, f, [0, -19, 15]); }
    if (h) { S.reach('fem' + s, 'tib' + s, 'met' + s, h.paw, h.bend ?? turn(hips, [m * 0.35, 0.2, 1])); paw(S, 'met' + s, 'toesH' + s, h, [0, -48, 33]); }
  }
  if (o.tail) { const l = line([S.carry(B.tail0), ...o.tail]), step = hypot(9.5, 25.5), q0 = hips; let from = S.carry(B.tail0); TAIL.forEach((b, i) => { S.P[B[b]] = from; const to = l.at(step * (i + 1)), d = sub(to, from); const dir = hypot(...d) > 4 ? unit(d) : turn(S.Q[B[TAIL[max(0, i - 1)]]], unit([0, -9.5, -25.5])), prev = i ? S.Q[B[TAIL[i - 1]]] : q0, was = turn(prev, unit([0, -9.5, -25.5])), c = was[0] * dir[0] + was[1] * dir[1] + was[2] * dir[2], ax = [was[1] * dir[2] - was[2] * dir[1], was[2] * dir[0] - was[0] * dir[2], was[0] * dir[1] - was[1] * dir[0]]; S.Q[B[b]] = hypot(...ax) < 1e-6 ? prev : mul(about(...ax, Math.acos(max(-1, min(1, c)))), prev); from = add(from, dir, step); }); } else for (const b of TAIL) S.set(b, [0, 0, 0, 1]);
  return S;
}
// A paw: from the wrist or the heel it points along `way`, its back looks `up`; toes: how far they are bent down (degrees)
function paw(S, b, toes, o, rest) { const r = unit(rest), way = unit(o.way ?? [0, -0.8, 0.6]), up = o.up ?? [0, 1, 0.3]; S.Q[B[b]] = mul(frame(way, up), inv(frame(r, [0, r[2], -r[1]]))); S.set(toes, ypr(0, o.toes ?? 0, 0)); }

// ---- the poses
// The top of the back of an armchair: hollow in the middle, domed across, round at its rear edge (x = 120) and at its front edge
const CREST = [776, 777, 780.5, 784.5, 789, 791, 791].map(v => v - 776), crest = z => { const t = min(5.999, abs(z) / 50), i = t | 0; return CREST[i] + (CREST[i + 1] - CREST[i]) * (t - i); };
export const chairTop = (x, y, z) => { const top = crest(z) - abs(x) * 0.1, X = x - 17, r = 50, qx = abs(X) - (103 - r), qy = y - top + r; return qx > 0 && qy > 0 ? hypot(qx, qy) - r : max(qx, qy) - r; };
// Along the top of the back of an armchair, seen from behind it: the chest on the top, the chin laid on one arm over the edge to the left, the other arm hanging down, the hips rolled over so that the hind paws look the same way, the tail hanging with its tip lifted.
export const drape = {
  bed: { at: chairTop, gap: 2.5, sag: 8, spread: { ribF: [1.1, 1.02, 1], ribB: [1.24, 1.03, 1, 2, -4, 0], loinF: [1.46, 1.1, 1.08, 4, -13, 3], loinB: [1.36, 1.1, 1.05, 3, -9, 0], pelvis: [1.12, 1.04, 1] }, legs: { femL: [1.5, 1.22, 1.3, 4, 2, 8] } }, // the belly sinks to the side it lies on, the thigh is one round form from the back to the knee
  hips: { at: [-12, 78, -72], turn: [-6, -4, 54] }, chest: { turn: [10, -2, 30] }, arch: [3, -10], // the trunk is 1.3 times as high as the head, measured on photographs of cats that lie on walls, sills and chairs; the chest looks ahead: turned to the left it would bury the cheek in the shoulder
  head: { at: [98, 44, 202], turn: [82, 15, -7] }, neck: [-0.1, 0.35, 0.25], // no farther than the neck reaches, or the head slips back into the shoulder
  foreL: { paw: [140, -62, 124], way: [0.22, -0.97, 0.1], up: [1, 0.24, 0.12], bend: [0.05, 0.4, -0.9], toes: 16, swing: [-8, 0, 0] }, // its elbow lies on the edge, the forearm hangs
  foreR: { paw: [108, -1, 212], way: [0.9, -0.72, 0.04], up: [0.62, 1, 0], bend: [0.3, 0.1, -0.95], toes: 24 }, // the elbow under the neck
  hindL: { paw: [74, 25, -109], way: [0.44, -0.36, 0.82], up: [0.1, 0.9, 0.36], bend: [0.55, -0.35, 0.76], toes: 14 },
  hindR: { paw: [52, 9, -140], way: [0.72, -0.2, 0.62], up: [-0.3, 0.9, 0.3], bend: [0.5, 0, 1], toes: 10 },
  tail: [[24, 67, -152], [62, 35, -174], [101, 9, -186], [129, -28, -187], [135, -74, -181], [140, -108, -169], [152, -112, -149], [160, -96, -139]],
  earL: [0, 0, 0], earR: [0, 0, 0] };
// The same pose with left and right exchanged
export const mirrored = o => {
  const flip = v => v && [-v[0], ...v.slice(1)], turned = v => v && [-v[0], v[1], -v[2]], limb = f => f && { ...f, paw: flip(f.paw), ...(f.way && { way: flip(f.way) }), ...(f.up && { up: flip(f.up) }), ...(f.bend && { bend: flip(f.bend) }) }, other = n => n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n;
  const flesh = m => m && Object.fromEntries(Object.entries(m).map(([n, v]) => [other(n), v.map((q, i) => i === 3 ? -q : q)])), { bed, hips, chest, arch, head, neck, tail, ...more } = o, out = {};
  if (bed) { out.bed = { ...bed, at: (x, y, z) => bed.at(-x, y, z) }; if (bed.spread) out.bed.spread = flesh(bed.spread); if (bed.legs) out.bed.legs = flesh(bed.legs); }
  Object.assign(out, { hips: { at: flip(hips.at), turn: turned(hips.turn) }, chest: { turn: turned(chest.turn), ...(chest.at && { at: flip(chest.at) }) }, head: { at: flip(head.at), turn: turned(head.turn) } }); if (arch) out.arch = [arch[0], -arch[1]]; if (neck) out.neck = flip(neck); if (tail) out.tail = tail.map(flip);
  for (const [n, v] of Object.entries(more)) out[/^(fore|hind|ear)[LR]$/.test(n) ? other(n) : n] = /^(fore|hind)/.test(n) ? limb(v) : v; return out;
};
// On the same chair, but its chin and its arm over the front edge. Its middle then lies 34 mm nearer to the rear of the chair
export const drapeR = mirrored(drape);
// Standing still, as the skeleton is laid out
export const stand = { hips: { at: [0, 215, -97], turn: [0, 0, 0] }, chest: { turn: [0, 0, 0] }, head: { at: [0, 235.5, 231.5], turn: [0, 11.459, 0] } };
// On the ground: how far above it a place is
const flat = (x, y, z) => y, both = f => ({ L: f(1), R: f(-1) });
// The loaf: on the breast, the fore paws folded in under it, the hind legs folded beside the belly, the tail along the body
const folded = both(m => ({ paw: [m * 24, 17, 141], way: [-m * 0.55, -0.1, -1], up: [0, -1, 0.1], bend: [m * 0.22, -0.3, -1], toes: 20, slide: [3, 0, -4] })), tucked = both(m => ({ paw: [m * 46, 15, -122], way: [m * 0.1, -0.12, 1], up: [m * 0.1, 1, 0.1], bend: [m * 0.4, 0.3, 1], toes: 46 })); // the hind foot lies on the ground from the heel to the toes
export const loaf = {
  bed: { at: flat, gap: 2, sag: 9, spread: { ribF: [1.12, 1, 1], ribB: [1.3, 0.98, 1], loinF: [1.5, 0.96, 1], loinB: [1.5, 1, 1], pelvis: [1.35, 1, 1] } },
  hips: { at: [0, 92, -78], turn: [0, -15, 0] }, chest: { turn: [0, 10, 0], at: [0, 60, 84] }, arch: [-8, 0],
  head: { at: [0, 180, 192], turn: [0, 6, 0] }, neck: [0, 0.3, 0.1], foreL: folded.L, foreR: folded.R, hindL: tucked.L, hindR: tucked.R,
  tail: [[12, 38, -172], [44, 13, -190], [84, 10, -168], [104, 10, -114], [108, 10, -50], [104, 10, 10], [94, 10, 60]] };
// Sitting upright, the tail round the paws
const straight = both(m => ({ paw: [m * 18, 30, 66], way: [0, -0.79, 0.62], up: [0, 1, 0.5], bend: [m * 0.35, -0.2, -1], toes: 0 })), crouched = both(m => ({ paw: [m * 36, 15, -150], way: [m * 0.2, -0.1, 1], up: [0, 1, 0.1], bend: [m * 0.4, 0.6, 0.6], toes: 47 }));
export const sit = {
  bed: { at: flat, gap: 2, sag: 5, spread: { loinF: [1.12, 1, 1], loinB: [1.25, 1, 1], pelvis: [1.25, 1, 1] } },
  hips: { at: [0, 62, -95], turn: [0, -44, 0] }, chest: { turn: [0, -38, 0], at: [0, 157, 36] }, arch: [-8, 0],
  head: { at: [0, 276, 122], turn: [0, 4, 0] }, neck: [0, 0, 0.25], foreL: straight.L, foreR: straight.R, hindL: crouched.L, hindR: crouched.R,
  tail: [[10, 14, -178], [52, 10, -178], [84, 10, -134], [94, 10, -70], [86, 10, -4], [58, 10, 60], [20, 10, 100]] };
// Washing: it sits, the right fore paw is lifted to the mouth
export const wash = { ...sit, head: { at: [0, 268, 126], turn: [-4, 24, 0] }, neck: [0, 0.1, 0.25], foreR: { paw: [-29, 178, 172], way: [0.06, 0.97, 0.23], up: [-0.1, 0.24, -0.97], bend: [-0.28, -0.85, 0.5], toes: 20, swing: [-11, 0, 0] } };
// Asleep on its side, stretched out
export const side = {
  bed: { at: flat, gap: 2, sag: 6 },
  hips: { at: [0, 46, -100], turn: [6, 0, 84] }, chest: { turn: [-4, 0, 80] }, arch: [6, 0],
  head: { at: [44, 46, 214], turn: [30, 6, 72] }, neck: [-0.2, 0, 0.1],
  foreR: { paw: [168, 15, 92], way: [1, -0.05, 0.25], up: [-0.2, 0.25, 1], bend: [0.2, 0, -1], toes: 18 },
  foreL: { paw: [152, 34, 128], way: [1, -0.4, 0.2], up: [-0.1, 0.5, 1], bend: [0.2, 0.2, -1], toes: 22 },
  hindR: { paw: [104, 14, -178], way: [1, 0, 0.35], up: [-0.3, 0.2, 1], bend: [0.6, 0, 1], toes: 10 },
  hindL: { paw: [112, 30, -142], way: [1, -0.25, 0.3], up: [-0.3, 0.4, 1], bend: [0.6, 0.2, 1], toes: 12 },
  tail: [[8, 22, -196], [34, 11, -236], [76, 10, -262], [122, 10, -266], [166, 10, -250], [196, 10, -222]] };
// Asleep in a ring, the nose on the hind paws, the tail round it
export const curl = {
  bed: { at: flat, gap: 2, sag: 7 },
  hips: { at: [-20, 58, -84], turn: [-62, 0, 62] }, chest: { turn: [62, 2, 60] }, arch: [10, 0],
  head: { at: [98, 46, 2], turn: [180, 18, 30] }, neck: [0.6, 0, 0.6],
  foreR: { paw: [62, 16, -26], way: [0.5, -0.1, -1], up: [0, 1, 0], bend: [-1, 0.25, 0.2], toes: 16 },
  foreL: { paw: [100, 18, -46], way: [0.1, -0.15, -1], up: [0, 1, 0], bend: [-1, -0.1, -0.1], toes: 18 },
  hindR: { paw: [46, 14, -92], way: [1, 0, 0.5], up: [0, 1, 0.2], bend: [0.2, 0.1, 1], toes: 8 },
  hindL: { paw: [60, 24, -106], way: [1, -0.1, 0.4], up: [0, 1, 0.2], bend: [0.4, 0.4, 1], toes: 8 },
  tail: [[24, 26, -146], [72, 12, -152], [120, 10, -124], [146, 10, -70], [150, 10, -8], [132, 10, 46]] };
// Asleep in a ring on a blanket that gives way (nest.js): on its right side, the back a round arc away from whoever looks from its left, the head on the blanket between the fore paws with the face outwards, the hind feet before the belly, the tail round them with its tip on a foot. y = 0 is the blanket where nobody lies
export const ring = {
  asleep: true, flesh: { paws: [0.7, 0.86], soles: false, muzzle: 0.9, ruff: 1.16 },
  bed: { at: (x, y, z) => y + nest(x, z), gap: 2, sag: 7, apart: true },
  hips: { at: [-20, 38, -66], turn: [-74, 0, 60] }, chest: { turn: [40, 4, 46] }, arch: [10, 0],
  head: { at: [116, 38, 78], turn: [102, 15, 15] }, neck: [0.4, 0.15, 0.6],
  foreR: { paw: [92, 9, 119], way: [1, -0.06, 0.02], up: [0, 1, 0], bend: [-0.5, 0.1, -0.8], toes: 7 },
  foreL: { paw: [99, 12, 33], way: [1, -0.13, 0.03], up: [0, 1, 0.1], bend: [-1, 0.05, 0.1], toes: 9, slide: [1, -1, 0] },
  hindR: { paw: [92, 9, -72], way: [0.28, -0.03, 0.95], up: [0, 1, 0.1], bend: [0.5, -0.2, 1], toes: 8 },
  hindL: { paw: [70, 23, -96], way: [0.66, -0.16, 0.73], up: [0.1, 1, 0.1], bend: [0.4, -0.1, 1], toes: 10 },
  tail: [[46, 30, -112], [74, 22, -128], [104, 14, -118], [126, 10, -86], [134, 10, -46], [130, 14, -12], [115, 27, 5]] };
export const POSES = { stand, drape, drapeR, loaf, sit, wash, side, curl, ring };
