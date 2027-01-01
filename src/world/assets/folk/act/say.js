// A few quiet words over what one does, or only a nod. Nothing else goes along, least of all the hands; nobody laughs.
//   on.says  [[from, to], …], seconds of the city's clock: lips, jaw and a little of the head move as if speaking. Only where a voice is heard: lips that move in silence look wrong
//   on.nods  [[from, to], …]: the head goes down a little and comes back once in each span, as in agreement; the lips rest
import { talk } from '../face.js'; import { drift } from './track.js';
const { max, min, sin, PI } = Math, rise = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); };
// face: what the act itself wants of the face (S.add). Gives back what S.add shall be.
export function says(me, S, time, face, loud = .55) {
  for (const [a, b] of me.on.nods ?? []) if (time > a && time < b) S.nod += .060 * sin(PI * (time - a) / (b - a)) ** 2;
  let on = 0; for (const [a, b] of me.on.says ?? []) on = max(on, rise((time - a) / .2) * rise((b - time) / .25)); if (on <= 0) return face;
  const n = me.p.seed, W = {}; talk(n + 5, time, W, loud * on); delete W.breath; S.nod += .020 * on * drift(n + 71, time * 1.15); S.tilt += .026 * on * drift(n + 72, time * .7); S.shake += .020 * on * drift(n + 73, time * .8);
  const A = { ...face, browUpL: .16 * on * max(0, drift(n + 74, time * 1.2)), browUpR: .16 * on * max(0, drift(n + 74, time * 1.2)) }; if (A.press) A.press *= 1 - on; for (const k in W) A[k] = max(A[k] ?? 0, W[k]); return A;
}
