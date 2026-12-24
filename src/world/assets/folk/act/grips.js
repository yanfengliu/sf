// Fingers that close round things of any size. Every bone of a finger lies along the tangent of what is held, as in a real grip; the thumb closes the ring from the other side.
// A hand has a frame of its own: F along the fingers, S to the thumb side, N out of the palm, all from the wrist (hold.js, palms). Lengths are metres of this hand.
//   const g = grip(b, i, 'bar', .014)     → { q: rotations of the fifteen finger bones, at: middle of the grip in the hand's frame, axis: direction of what is held, towards the thumb, up: which way its near side faces }
//   close(L, g, w)                        writes them over the finger rotations in L by share w
import { B } from '../rig.js'; import * as K from '../pose.js'; import { palms } from '../hold.js'; import { unit, cross, dot, off } from './limbs.js';
const D = Math.PI / 180, { cos, sin, hypot, atan2, asin, min, max } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x, NAMES = ['index', 'mid', 'ring', 'pinky'];
// Hinges of the two outer joints of each finger, and of the thumb, in the right hand's frame as measured in the clips. Bent fingers lean towards the root of the thumb.
const HINGE = [[-.02, .98, .21], [.09, 1, -.05], [.14, .98, -.12], [.20, .96, -.19]], THUMB = [.46, .32, -.83], FAT = [.0098, .0088, .0078], THUMB_FAT = .0100;
const quat = () => new Float64Array(4), lin = (h, v) => [0, 1, 2].map(c => h.F[c] * v[0] + h.S[c] * v[1] + h.N[c] * v[2]);
export function hands(b) {
  if (b.hands) return b.hands; const P = palms(b); return b.hands = [0, 1].map(i => {
    const s = i ? 'R' : 'L', { F, S, N } = P[i], at = n => [0, 1, 2].map(c => (b.b[B[n + s] * 3 + c] - b.b[B['hand' + s] * 3 + c]) * b.k), loc = v => [dot(v, F), dot(v, S), dot(v, N)], sg = i ? 1 : -1, axis = v => unit(lin({ F, S, N }, v).map(x => x * sg)); // a rotation axis changes its sign in a mirror
    const h = { i, F, S, N, k: b.k, finger: [], bones: [] }, joint = (n, j) => loc(at(n + j)); h.size = joint('mid', 1)[0] / .095; const u = h.size;
    NAMES.forEach((n, j) => { const a = joint(n, 1), c = joint(n, 2), e = joint(n, 3), d1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d2 = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], tip = [.0205, .0190, .0185, .0148][j] * u, rise = [.33, .52, .42, .52][j]; h.finger.push({ a, l: [hypot(d1[0], d1[2]), hypot(d2[0], d2[2]), tip * 1.08], rest: [atan2(d1[2], d1[0]), atan2(d2[2], d2[0]), rise], root: axis([0, 1, 0]), side: axis([0, 0, 1]), hinge: axis(HINGE[j]), bone: [1, 2, 3].map(q => B[n + q + s]) }); });
    const t = [1, 2, 3].map(j => at('thumb' + j)), d1 = unit(t[1].map((x, c) => x - t[0][c])), d2 = unit(t[2].map((x, c) => x - t[1][c])), dt = unit(lin({ F, S, N }, [.86, .18, .50])); let H = off(axis(THUMB), d1); if (dot(cross(d1, d2), H) < 0) H = H.map(x => -x); const ang = (p, q) => atan2(dot(cross(p, q), H), dot(p, q));
    h.thumb = { a: loc(t[0]), l: [hypot(...t[1].map((x, c) => x - t[0][c])), hypot(...t[2].map((x, c) => x - t[1][c])), .0245 * u], rest: [ang(d1, d2), ang(d2, dt)], d1, H, bone: [1, 2, 3].map(q => B['thumb' + q + s]) }; return h;
  });
}
// Bends of one finger (from F towards N, each bone against the hand) round a bar of radius r whose middle is c = [f, n] in the finger's plane.
function lay(f, u, c, r, least = 0) {
  let x = f.a[0], y = f.a[2], was = -10 * D; const o = []; for (let k = 0; k < 3; k++) { const dx = c[0] - x, dy = c[1] - y, d = hypot(dx, dy), R = r + FAT[k] * u, low = k === 0 ? -8 * D : was + (k === 2 ? least * (was - (o[0] ?? 0)) : 0), high = k === 0 ? 88 * D : was + (k === 1 ? 108 : 72) * D; let g = atan2(dy, dx); if (g < was - 1.2) g += 2 * Math.PI; const a = clamp(g - asin(min(1, R / d)), low, high); o.push(a); was = a; x += cos(a) * f.l[k]; y += sin(a) * f.l[k]; } return o;
}
const bones = (h, bends, spread = [0, 0, 0, 0]) => { const q = []; h.finger.forEach((f, j) => { const b = bends[j]; for (let k = 0; k < 3; k++) { const a = quat(); K.about(a, ...(k ? f.hinge : f.root), k ? (b[k] - b[k - 1]) - (f.rest[k] - f.rest[k - 1]) : b[0] - f.rest[0]); if (!k && spread[j]) { const s = quat(), o = quat(); K.about(s, ...f.side, spread[j]); K.mul(o, 0, s, 0, a, 0); a.set(o); } q.push([f.bone[k], a]); } }); return q; };
// Thumb with its end at p, its joints bulging towards `out` (both in the hand's frame).
function oppose(h, p, out, ratio = .85) {
  const t = h.thumb, [l1, l2, l3] = t.l, e = unit([p[0] - t.a[0], p[1] - t.a[1], p[2] - t.a[2]]), D0 = hypot(p[0] - t.a[0], p[1] - t.a[1], p[2] - t.a[2]), o = off(out, e), end = b => { const a = b, c = b * (1 + ratio); return [l1 + l2 * cos(a) + l3 * cos(c), l2 * sin(a) + l3 * sin(c)]; }; let lo = 0, hi = 78 * D; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (hypot(...end(m)) > D0) lo = m; else hi = m; } const b = (lo + hi) / 2, [x, y] = end(b), g = atan2(y, x), E = lin(h, e), O = lin(h, o);
  const d1 = E.map((v, c) => v * cos(g) + O[c] * sin(g)), n = unit(cross(O, E)), A = quat(), C = quat(), q1 = quat(), q2 = quat(), q3 = quat(); K.basis(A, ...d1, ...n); K.basis(C, ...t.d1, ...t.H); C[0] = -C[0]; C[1] = -C[1]; C[2] = -C[2]; K.mul(q1, 0, A, 0, C, 0); K.about(q2, ...t.H, b - t.rest[0]); K.about(q3, ...t.H, b * ratio - t.rest[1]); return [[t.bone[0], q1], [t.bone[1], q2], [t.bone[2], q3]];
}
// Where a point of a finger lies once bent: f 0..3 or 4 for the thumb; back: metres from the tip towards the last joint, under: metres out of the bone towards the pad.
export function pad(h, q, f, back = .006, under = .007) {
  const T0 = f === 4, g = T0 ? h.thumb : h.finger[f], at = T0 ? 12 : f * 3, rel = quat(), v = new Float64Array(3); let p = lin(h, g.a); rel[3] = 1; const straight = k => T0 ? null : lin(h, [cos(g.rest[k]), 0, sin(g.rest[k])]);
  let dir = null, w = quat(); for (let k = 0; k < 3; k++) { K.mul(w, 0, rel, 0, q[at + k][1], 0); rel.set(w); let d; if (T0) { const a = k === 0 ? 0 : k === 1 ? g.rest[0] : g.rest[0] + g.rest[1], c = cross(g.H, g.d1); d = g.d1.map((x, j) => x * cos(a) + c[j] * sin(a)); } else d = straight(k); K.rot(rel, 0, ...d, v); dir = [v[0], v[1], v[2]]; const l = g.l[k] - (k === 2 ? back * h.size : 0); p = p.map((x, j) => x + dir[j] * l); }
  const n0 = T0 ? cross(g.H, g.d1).map((x, j) => x * cos(g.rest[0] + g.rest[1]) - g.d1[j] * sin(g.rest[0] + g.rest[1])) : lin(h, [-sin(g.rest[2]), 0, cos(g.rest[2])]); K.rot(rel, 0, ...n0, v); p = p.map((x, j) => x + v[j] * under * h.size); return [dot(p, h.F), dot(p, h.S), dot(p, h.N)];
}
// Thumb with its pad on a point: tried, measured and moved until it fits.
function meet(h, q, p, out, ratio) { let t = p, r = null; for (let k = 0; k < 6; k++) { r = [...q, ...oppose(h, t, out, ratio)]; const w = pad(h, r, 4, .009, .0095); t = t.map((x, c) => x + p[c] - w[c]); } return r; }
// The same against the pad of finger f, with something 2 r thick between them.
const against = (h, q, r, f = 0, out = [0, 1, .4], slip = [0, 0, 0]) => { const a = pad(h, q, f, .006, .0078), n = unit(a.map((x, c) => x - pad(h, q, f, .006, 0)[c])); return meet(h, q, a.map((x, c) => x + n[c] * 2 * r + slip[c] * h.size), out); };
const mid = (a, b, t = .5) => a.map((x, i) => x + (b[i] - x) * t), dir = (a, b) => unit(b.map((x, i) => x - a[i])), deg = L => L.map(f => { let s = 0; return f.map(a => (s += a) * D); }); // bends given joint by joint
// A whole-hand grip. tilt: how far the bar lies across the palm towards the fingertips on the thumb side; low: how far down the fingers it sits; gap: thumb against the bar (0) or over the fingers.
function round(h, r, { tilt = 14 * D, f = null, beta = null, along = .020, press = .003, least = .25 } = {}) {
  const u = h.size, a = [sin(tilt), cos(tilt), 0], F0 = (f ?? clamp(.084 - .35 * r, .062, .086)) * u, N0 = (.0205 - press) * u + r, c = [F0, 0, N0], cut = s => { const t = s / a[1]; return [c[0] + a[0] * t, c[2] + a[2] * t]; }, E = h.finger.map(x => lay(x, u, cut(x.a[1]), r, least)), q = bones(h, E);
  const over = clamp((.026 - r) / .010, 0, 1), be = beta ?? (-48 + 72 * over) * D, R = r + over * .0165 * u, m = cut(along * u), p = [m[0] + sin(be) * R, along * u, m[1] + cos(be) * R]; return { q: meet(h, q, p, [(h.thumb.a[0] + p[0]) / 2 - m[0], .012, max(.1 * r, (h.thumb.a[2] + p[2]) / 2 - m[1])]), at: c, axis: a, up: [0, 0, 1], bends: E };
}
const shape = (bends, thumb, out, make, spread) => h => { const u = h.size, q0 = bones(h, deg(bends), spread), q = typeof thumb === 'function' ? thumb(h, q0) : [...q0, ...oppose(h, thumb.map(x => x * u), out)]; const g = { q, at: [.09 * u, 0, .03 * u], axis: [0, 1, 0], up: [0, 0, 1] }; return make ? Object.assign(g, make(h, q, u)) : g; };
// All the ways to hold something. Each is a function of the hand and, for bars, of the radius.
export const GRIPS = {
  bar: (h, r = .014, o) => round(h, r, o), // broom, handle, saddle grip, rail
  hammer: (h, r = .015) => round(h, r, { tilt: 24 * D }), hook: (h, r = .008) => round(h, r, { tilt: 2 * D, f: .098, beta: 20 * D, least: .4 }), // bag handles hang in the bent fingers
  cup: (h, r = .037) => round(h, r, { tilt: 4 * D, f: .070, along: .026, least: .1 }), glass: (h, r = .034) => round(h, r, { tilt: 6 * D, f: .078, press: -.004, along: .030, least: .1 }), wheel: (h, r = .014) => round(h, r, { tilt: 12 * D, beta: -20 * D, along: .034 }),
  rest: shape([[18, 26, 14], [22, 30, 16], [26, 32, 18], [30, 34, 18]], [.098, .036, .040], [0, 1, .3]), flat: shape([[3, 7, 3], [2, 6, 3], [3, 7, 3], [5, 9, 4]], [.092, .062, .018], [-.2, 1, .1], null, [.05, .01, -.04, -.10]), lap: shape([[16, 20, 8], [18, 22, 9], [19, 23, 9], [20, 24, 10]], [.086, .062, .030], [-.2, 1, .2]), fist: shape([[62, 88, 50], [68, 92, 52], [72, 94, 52], [76, 90, 50]], [.106, .010, .052], [.1, .6, 1]), point: shape([[6, 8, 4], [66, 90, 50], [72, 94, 52], [76, 90, 50]], [.104, .004, .050], [.1, .6, 1]), claw: shape([[38, 52, 34], [40, 56, 36], [42, 58, 36], [44, 56, 34]], [.094, .040, .062], [0, 1, .5]),
  // Three fingers on a slim shaft that rests in the fork of the thumb: pen, brush, needle, thermometer.
  pen: shape([[42, 46, 16], [50, 56, 28], [58, 64, 34], [62, 66, 34]], (h, q) => against(h, q, .0042), 0, (h, q, u) => { const a = mid(pad(h, q, 0, .004, .006), pad(h, q, 4, .004, .006)), c = [.070 * u, .038 * u, .024 * u]; return { at: a, axis: dir(a, c), up: [0, 0, 1] }; }),
  // Fork and spoon towards the mouth: the shaft lies on the side of the middle finger, under the thumb, its end over the fork of the thumb.
  fork: shape([[38, 52, 20], [52, 60, 30], [62, 70, 36], [66, 72, 36]], (h, q) => against(h, q, .0035, 0, [0, 1, .4], [-.004, .002, 0]), 0, (h, q, u) => { const a = mid(pad(h, q, 0, .006, .005), pad(h, q, 4, .006, .005), .5), c = [.078 * u, .036 * u, .016 * u]; return { at: a, axis: dir(a, c), up: [0, 0, 1] }; }),
  // Table or kitchen knife: handle in the hand, forefinger along the back of the blade.
  knife: h => { const g = round(h, .011, { tilt: 30 * D, f: .088 }), q = bones(h, [deg([[34, 22, 10]])[0], g.bends[1], g.bends[2], g.bends[3]]); g.q.splice(0, 12, ...q); return g; },
  // Hand in hand: palm on palm, the fingers across the other palm and over its edge to the back of that hand, the thumb over it from the other side. r: size of the other hand against this one.
  clasp: (h, r = 1) => { const m = (1 - r) * 62; return shape([[12 + m, 82, 52], [12 + m, 86, 54], [14 + m, 86, 54], [17 + m, 82, 52]], r > 1.12 ? [.080, .041, .011] : [.082, .040, .036 + .024 * r], r > 1.12 ? [0, 1, .2] : [-.1, .7, 1], (h2, q, u) => ({ at: [.088 * u, 0, .0185 * u] }))(h); },
  // Something thin between the side of the forefinger and the thumb: card, key, letter, plate rim, page.
  card: shape([[46, 62, 26], [52, 68, 30], [56, 70, 32], [58, 70, 32]], (h, q) => against(h, q, .0006, 0, [0, 1, .5], [-.006, .004, 0]), 0, (h, q, u) => { const a = mid(pad(h, q, 0, .010, .004), pad(h, q, 4, .006, .006)); return { at: a, axis: [0, 0, 1], up: unit([0, 1, -.2]) }; }),
  pinch: shape([[44, 48, 22], [40, 44, 20], [42, 46, 22], [44, 48, 24]], (h, q) => against(h, q, .005), 0, (h, q) => ({ at: mid(pad(h, q, 0, .003, .007), pad(h, q, 4, .003, .008)), axis: [0, 1, 0], up: [0, 0, 1] })),
  // A flat thing lying on the fingers with the thumb on top: plate, book, tray, tablet.
  plate: shape([[24, 14, 6], [22, 14, 6], [20, 14, 6], [20, 12, 6]], [.092, .030, .058], [0, 1, .6], (h, q, u) => ({ at: [.120 * u, 0, .046 * u], axis: [0, 1, 0], up: [0, 0, 1] })), palm: shape([[10, 14, 6], [8, 12, 6], [8, 12, 6], [10, 14, 8]], [.084, .066, .020], [-.2, 1, .1], null, [.10, .02, -.08, -.18]),
};
export function grip(b, i, name, r) { const c = b.grips ??= new Map(), k = `${name}${i}${r ?? ''}`; let g = c.get(k); if (!g) { const h = hands(b)[i], f = GRIPS[name]; if (!f) throw new Error('no such grip: ' + name); g = r === undefined ? f(h) : f(h, r); g.hand = h; g.b = b; g.i = i; c.set(k, g); } return g; }
export function close(L, g, w) { if (w >= .999) { for (const [k, q] of g.q) { const o = k * 4; L[o] = q[0]; L[o + 1] = q[1]; L[o + 2] = q[2]; L[o + 3] = q[3]; } } else for (const [k, q] of g.q) K.mix(L, k * 4, L, k * 4, q, 0, w); }
