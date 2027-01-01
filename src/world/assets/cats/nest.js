// The hollow a cat makes in the blanket it sleeps on, asleep in a ring (pose.js, ring). Whoever makes that blanket takes the same numbers, so that wool and cat fit to the millimetre. No three.js, needs nothing.
const { hypot, exp, max, min, cos, sin } = Math, soft = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
// Where its weight rests, in its own frame (millimetres: x to its left, where the face and the paws look, z ahead): [x, z, how far round that, how deep]. Most of it lies on haunch, flank and shoulder; head, paws and tail are light
const TRUNK = [[8, -72, 62], [-34, -42, 58], [-46, 8, 56], [-36, 58, 54], [-4, 88, 46], [42, -14, 42]], LIGHT = [[108, 78, 34, 7], [122, 124, 16, 3.5], [126, 26, 18, 4], [104, -30, 22, 3], [110, -112, 16, 2], [138, -60, 15, 2]];
export const DEEP = 21; // as deep as the haunch sinks: wool gives way by about a centimetre, the padding of the seat by as much again
// How far the blanket gives way at a place (mm). Just outside the cat the wool is pushed up a little: there it is less than nought
export function nest(x, z) {
  let s = 0; for (const [a, b, r] of TRUNK) s += exp(-(hypot(x - a, z - b) - r) / 9); const d = -9 * Math.log(s + 1e-9); // how far outside the trunk, inside less than nought
  let deep = DEEP * soft((26 - d) / 52) - 2.6 * exp(-(((d - 40) / 17) ** 2)); for (const [a, b, r, t] of LIGHT) { const k = t * soft((r + 14 - hypot(x - a, z - b)) / 28); deep = max(deep, 0) < k ? k + max(deep, 0) * 0.25 : deep + k * 0.25; } return deep;
}
// The same for a seat: metres from the middle of the seat, x to the right of whoever stands before the chair, z to its front; at: [x, z] of the cat on the seat in the same metres, turn: radians it lies turned to the left of whoever looks down at it from the front
export const press = (x, z, { at = [0, 0], turn = 0 } = {}) => { const a = x - at[0], b = z - at[1], c = cos(turn), s = sin(turn), X = a * c - b * s, Z = a * s + b * c; return nest(Z * 1000, -X * 1000) / 1000; };
void min;
