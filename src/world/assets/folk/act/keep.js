// Somebody who stays with what their hands do. Between two seconds of the city's clock head and eyes leave it for nothing, whatever else the round of their act would have them look at: no window, no glance at whoever sits behind them. A film asks for it, because a look across the room goes to whoever watches as well.
//   on.keeps   [from, to], seconds of the city's clock; left out: they look about as people do
import { rnd } from '../walk.js'; import { spell } from '../face.js';
const { min, max } = Math, smooth = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, O = {}, P = [0, 0, 0], CALM = .92; // how still neck and head are meanwhile: the captured clip under every pose looks round the room, and the head would go along
// How far that counts at this moment, 0 to 1. It comes in the second and a half before and goes as slowly afterwards.
export const keeps = (me, time) => { const k = me.on.keeps; return k ? smooth((time - k[0]) / 1.5 + 1) * smooth((k[1] - time) / 1.5 + 1) : 0; };
// Where the eyes rest meanwhile: one of these places for some `len` seconds, then another one that lies close by, with a jump as eyes make it.
export function rests(seed, time, places, len = 1.8) {
  const at = k => places[min(places.length - 1, rnd(seed, k * 5 + 3) * places.length | 0)], { k, a } = spell(seed, time, len, O), p = at(k), q = at(k - 1), e = smooth((time - a) / .06); for (let c = 0; c < 3; c++) P[c] = q[c] + (p[c] - q[c]) * e; return P;
}
// The head alone: the nose stays on a place, by the share w, and goes `share` of the way there; the eyes do as before.
export function level(S, w, nose, share) { if (w <= 0) return; S.quiet = max(S.quiet, CALM * w); for (let c = 0; c < 3; c++) S.nose[c] += (nose[c] - S.nose[c]) * w; S.was[0] *= 1 - w; S.head += (share - S.head) * w; S.free *= 1 - w; if (S.peek) S.peek = null; }
// Head and eyes, laid over whatever they are at (S, hand.js): the nose on `nose`, the eyes on `eye`. near: how far the eyes hop about in that place (face.js).
export function stay(S, w, nose, eye, share, near) {
  if (w <= 0) return; if (!S.look) { S.see(...eye, share, near); S.nose.set(nose); S.was[0] = S.was[1] = S.free = 0; } level(S, w, nose, share); for (let c = 0; c < 3; c++) S.eye[c] += (eye[c] - S.eye[c]) * w; S.was[1] *= 1 - w; S.near += (near - S.near) * w;
}
