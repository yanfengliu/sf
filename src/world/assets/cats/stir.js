// The small movements of a cat that stays as it lies: breath, lids, ears, a nod, the tip of the tail. They are turns of single bones against the pose the cat was grown in (grow.js). No three.js.
//   stir(P, Q, s, o)   P, Q: the bones as grown, one after the other. s: { breath, open: [left, right], ear: [[turn, tilt, fold], [...]], head: [turn, nod, lean], jaw, tail: [side, up], gaze: [side, up], look: [to its left, down] with the whole neck, toes: [fore left, fore right, hind left, hind right] }, degrees; breath, open: 0 .. 1, breath more for one that breathes deep
//                      o: Float32Array(BONES * 8): for every bone a turn and a shift that carry a grown corner to where it is now, and how far the flesh there swells, in mm
import { B, BONES, PARENT, about, dirOfHead, inv, mul, turn, ypr } from './bones.js';
import { OPEN, earAxes, eyeAxes } from './face.js';

const D = Math.PI / 180, SWELL = { ribF: 0.9, ribB: 2, loinF: 1.9, loinB: 0.8, neck1: 0.3 }, swell = new Float64Array(BONES); for (const [n, v] of Object.entries(SWELL)) swell[B[n]] = v;
const NECK = new Float64Array(BONES); NECK[B.neck1] = 0.16; NECK[B.neck2] = 0.24; NECK[B.neck3] = 0.25; NECK[B.head] = 0.35; // how a look round is shared along the neck
const TOES = ['toesFL', 'toesFR', 'toesHL', 'toesHR'], LID = [1, -1].map(m => { const x = dirOfHead(...eyeAxes(m).x); return x.map(v => -v * m); }), EARS = [1, -1].map(m => { const a = earAxes(m); return { a: dirOfHead(...a.a), s: dirOfHead(...a.s), o: dirOfHead(...a.o) }; });
// How far the two lids of an eye stand from the line where they meet (angles). They go with the look: whoever looks up lifts the upper one with it, and the lower one follows
export const lids = (s, i) => { const w = s.open?.[i] ?? 0, g = (s.gaze?.[1] ?? 0) * D * w; return { up: Math.max(0, OPEN.up * w + 0.42 * g), low: Math.max(0, OPEN.low * w - 0.4 * g) }; };
export function stir(P, Q, s, o = new Float32Array(BONES * 8)) {
  const L = new Array(BONES), set = (n, q) => { L[B[n]] = q; }; const { open = [0, 0], ear = [[0, 0, 0], [0, 0, 0]], head, jaw, tail, gaze, look, toes } = s, up = look && (look[0] || look[1]) ? NECK : null;
  [0, 1].forEach(i => { const S = i ? 'R' : 'L', m = i ? -1 : 1, x = LID[i], w = open[i] ?? 0; if (w) { const { up, low } = lids(s, i); set('up' + S, about(...x, up)); set('low' + S, about(...x, -low)); } const e = ear[i], A = EARS[i]; if (e && (e[0] || e[1] || e[2])) set('ear' + S, mul(mul(about(...A.a, m * e[0] * D), about(...A.s, -m * (e[1] ?? 0) * D)), about(...A.o, -m * (e[2] ?? 0) * D))); });
  if (head) set('head', ypr(...head)); if (jaw) set('jaw', ypr(0, jaw, 0)); if (gaze) for (const S of ['L', 'R']) set('eye' + S, ypr(gaze[0], -gaze[1], 0));
  if (toes) TOES.forEach((n, i) => { if (toes[i]) set(n, ypr(0, toes[i], 0)); });
  if (tail) for (let i = 3; i < 10; i++) { const k = (i - 2) / 7; set('tail' + i, ypr((tail[0] ?? 0) * k / 2.5, (tail[1] ?? 0) * k / 2.5, 0)); }
  const R = new Array(BONES), T = new Array(BONES);
  for (let b = 0; b < BONES; b++) { const u = PARENT[b], r = u < 0 ? [0, 0, 0, 1] : R[u], t = u < 0 ? [0, 0, 0] : T[u], n = up ? up[b] : 0; if (L[b] || n) { const q = [Q[b * 4], Q[b * 4 + 1], Q[b * 4 + 2], Q[b * 4 + 3]]; let w = L[b] ? mul(mul(q, L[b]), inv(q)) : [0, 0, 0, 1]; if (n) w = mul(mul(about(0, 1, 0, look[0] * D * n), about(...turn(q, [1, 0, 0]), look[1] * D * n)), w); const p = [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], c = turn(w, p), d = turn(r, [p[0] - c[0], p[1] - c[1], p[2] - c[2]]); R[b] = mul(r, w); T[b] = [d[0] + t[0], d[1] + t[1], d[2] + t[2]]; } else { R[b] = r; T[b] = t; } const i = b * 8; o[i] = R[b][0]; o[i + 1] = R[b][1]; o[i + 2] = R[b][2]; o[i + 3] = R[b][3]; o[i + 4] = T[b][0]; o[i + 5] = T[b][1]; o[i + 6] = T[b][2]; o[i + 7] = swell[b] * (s.breath ?? 0); }
  return o;
}
// A grown place carried along by one bone
export const carry = (o, b, p) => { const i = b * 8, r = turn([o[i], o[i + 1], o[i + 2], o[i + 3]], p); return [r[0] + o[i + 4], r[1] + o[i + 5], r[2] + o[i + 6]]; };
