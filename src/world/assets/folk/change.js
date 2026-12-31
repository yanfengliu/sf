// How somebody goes over from one thing to the next, and who they are until the plan for what they do (act/) is worked out: whoever has no plan yet already stands or sits there.
// p.was holds what they did before (role); the crowd shows it alone as long as the plan is missing, then lets it dissolve into what comes: every bone turns from one attitude to the other,
// so that limbs keep their length, and the body is held up where knees or feet would sink into the ground on the way.
// Whoever is new has done nothing before: they are only made to stand there (made). As long as nobody has seen them so (seen), nothing dissolves either: they are at it from the first moment on. Whoever paints their own picture over that attitude says p.was.seen = false (life/athome.js).
import { B, MOVED } from './rig.js'; import * as K from './pose.js'; import { Reel, DOING } from './reel.js';
const { ROW, I } = K, { abs, max, min } = Math, lerp = (a, b, t) => a + (b - a) * t, ROLE = ['clip', 'reel', 'sits', 'drop', 'x', 'y', 'z', 'yaw', 'pole', 'pole2', 'phase', 'body', 'on', 'look', 'hand'], S = [new Float64Array(ROW), new Float64Array(ROW)], qa = new Float64Array(4), qb = new Float64Array(4);
export const role = p => { const r = {}; for (const n of ROLE) r[n] = p[n]; if (p.matrix) { r.x = p.lx; r.y = p.ly; r.z = p.lz; } return r; };
// Standing there, or sitting on that seat, as everybody does.
export function standIn(M, p, sits) { const clip = sits ? 'sit' : 'idle'; return { ...role(p), clip, sits, body: null, pole: null, pole2: null, made: true, reel: new Reel(M, clip, p.v.it.sex, p.seed) }; }
export const waits = p => !DOING[p.clip] && p.done !== p.clip;
// Draws them as they were.
function before(C, p, time, out, o) { const w = p.was, now = {}; for (const n of ROLE) { now[n] = p[n]; p[n] = w[n]; } try { C.still(p, time, out, o); } finally { for (const n of ROLE) { w[n] = p[n]; p[n] = now[n]; } } }
export function show(C, p, time, out, o) {
  const w = p.was; if (!w) { if (waits(p)) { out.fill(0, o, o + ROW); return false; } C.still(p, time, out, o); return true; } if (waits(p)) { w.seen = true; before(C, p, time, out, o); return true; }
  if (w.made && !w.seen) { p.was = null; C.still(p, time, out, o); return true; }
  w.from ??= time; const u = (time - w.from) / (w.span ?? 1); if (!(u >= 0 && u < 1)) { p.was = null; C.still(p, time, out, o); return true; }
  const k = u * u * u * (10 + u * (6 * u - 15)), late = k > .5, [A, Z] = S; if (!late) C.still(p, time, Z, 0); before(C, p, time, A, 0); if (late) C.still(p, time, Z, 0); /* what is in the hands and on the face belongs to whichever is the stronger */ w.span ??= .55 + 1.1 * abs(spot(p.b, A, 0, 1) - spot(p.b, Z, 0, 1)); dissolve(p.b, A, Z, k, out, o, w.ways ??= []); if (p.thing) along(p.b, late ? Z : A, out, o); return true;
}
// Coordinate c of the joint at bone n in a finished pose; its attitude.
const spot = (b, M, n, c) => { const i = n * 12 + c * 4, a = b.b; return M[i] * a[n * 3] + M[i + 1] * a[n * 3 + 1] + M[i + 2] * a[n * 3 + 2] + M[i + 3]; }, turned = (q, M, i, k) => K.basis(q, M[i] / k, M[i + 4] / k, M[i + 8] / k, M[i + 1] / k, M[i + 5] / k, M[i + 9] / k), LOW = [0, ...I.shin, ...I.foot, ...I.toe, ...I.hand];
// From pose A to pose Z by the share w. ways: which way round every bone turns, kept from the first moment on; two attitudes nearly half a turn apart would otherwise change their minds.
const along2 = (q, W, j) => { const u = W[j] ??= Float64Array.from(q), d = u[0] * q[0] + u[1] * q[1] + u[2] * q[2] + u[3] * q[3] < 0 ? -1 : 1; for (let c = 0; c < 4; c++) u[c] = q[c] *= d; };
export function dissolve(b, A, Z, w, out, o, ways = []) {
  for (let i = 0; i < MOVED; i++) { turned(qa, A, i * 12, b.k); turned(qb, Z, i * 12, b.k); along2(qa, ways, i); if (!ways[MOVED + i] && qa[0] * qb[0] + qa[1] * qb[1] + qa[2] * qb[2] + qa[3] * qb[3] < 0) for (let c = 0; c < 4; c++) qb[c] = -qb[c]; along2(qb, ways, MOVED + i); for (let c = 0; c < 4; c++) K.Q[i * 4 + c] = lerp(qa[c], qb[c], w); K.norm(K.Q, i * 4); } for (let c = 0; c < 3; c++) K.T[c] = lerp(spot(b, A, 0, c), spot(b, Z, 0, c), w); for (let i = 1; i < MOVED; i++) K.place(b, i);
  let a = 1e9, z = 1e9, y = 1e9; for (const n of LOW) { a = min(a, spot(b, A, n, 1)); z = min(z, spot(b, Z, n, 1)); y = min(y, K.T[n * 3 + 1]); } const up = max(0, lerp(a, z, w) - y); if (up > 0) for (let i = 0; i < MOVED; i++) K.T[i * 3 + 1] += up; K.finish(b, out, o);
}
// A phone or a cup of the captured clips stays in the hand it was in.
function along(b, M, out, o) { const h = B.handR * 12, n = B.propR * 12, k = 1 / (b.k * b.k), m = M.subarray(n, n + 12), r = new Float64Array(12); for (let c = 0; c < 4; c++) for (let j = 0; j < 3; j++) { let s = 0; for (let e = 0; e < 3; e++) s += M[h + e * 4 + j] * (m[e * 4 + c] - (c === 3 ? M[h + e * 4 + 3] : 0)); r[j * 4 + c] = s * k; } for (let i = 0; i < 3; i++) for (let c = 0; c < 4; c++) { let s = c === 3 ? out[o + h + i * 4 + 3] : 0; for (let e = 0; e < 3; e++) s += out[o + h + i * 4 + e] * r[e * 4 + c]; out[o + n + i * 4 + c] = s; } }
