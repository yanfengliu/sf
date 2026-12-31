// Puts the skeleton of a cat (bones.js) into a pose. A pose is said the way one would tell a cat's keeper: where the hips are and how they are turned, how the chest is turned, where the head lies and looks, where the paws are, how the tail runs. The spine, the neck and the joints between follow. No three.js.
// Millimetres in the frame of the cat: x to its left, y up, z ahead, y = 0 is what it lies or stands on.
import { B, REST, Stand, about, blend, frame, inv, mul, turn, unit, ypr } from './bones.js';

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
  bed: { at: chairTop, gap: 2.5, sag: 5 },
  hips: { at: [-12, 60, -81], turn: [-6, 4, 50] }, chest: { turn: [24, 5, 15] }, arch: [-4, -10],
  head: { at: [86, 62, 231], turn: [82, 15, -7] }, neck: [-0.1, 0.35, 0.25],
  foreL: { paw: [131, -58, 145], way: [0.1, -1, 0.12], up: [1, 0.1, 0.1], bend: [0.5, 0.5, -0.2], toes: 14, swing: [-24, -4, 4], slide: [2, 4, 4] },
  foreR: { paw: [108, -1, 212], way: [0.9, -0.72, 0.04], up: [0.62, 1, 0], bend: [-0.62, 0.42, 0.7], toes: 24, swing: [-14, 4, 0], slide: [0, 2, -10] },
  hindL: { paw: [66, 32, -113], way: [1, -0.28, 0.4], up: [0.25, 0.9, 0.45], bend: [0.3, 0.2, 1], toes: 12 },
  hindR: { paw: [56, 8, -141], way: [1, -0.2, 0.1], up: [0.15, 0.8, 0.6], bend: [0.6, 0, 1], toes: 14 },
  tail: [[26, 40, -159], [66, 18, -179], [104, 4, -189], [130, -30, -191], [135, -74, -185], [140, -108, -173], [152, -112, -153], [160, -96, -143]],
  earL: [0, 0, 0], earR: [0, 0, 0] };
// Standing still, as the skeleton is laid out
export const stand = { hips: { at: [0, 215, -97], turn: [0, 0, 0] }, chest: { turn: [0, 0, 0] }, head: { at: [0, 235.5, 231.5], turn: [0, 11.459, 0] } };
export const POSES = { stand, drape };
