// Where somebody at the wheel looks who has a bee in the car. The eyes go to it, the head hardly: eyes 25 degrees to a side and 12 up or down at the most, the head a fifth of that way besides. Only what is within reach of an arm draws them; further off, or behind their head, the road has them.
// All of it follows from the place alone and not from what was before, so moments can come in any order.
const { hypot, atan2, asin, abs, sign, tanh, sin, cos, min, max, PI } = Math, D = PI / 180, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const NOD = 0.2, SIDE = 30 * D, UP = 14.4 * D, REACH = [0.62, 0.95], BEHIND = [135 * D, 165 * D], DOWN = -0.045; // share of the head; eyes and head together, to a side and up or down; metres; degrees from straight ahead; the road lies a little below the eyes
// Up to seven tenths of what is allowed it is followed exactly, from there on less and less.
export const soft = (x, most) => { const a = abs(x), s = most * 0.7; return a < s ? x : sign(x) * (s + (most - s) * tanh((a - s) / (most - s))); };
// at: the bee, eye: the point between the eyes, both in metres of the vehicle; bend: where the road leads, radians to the right. Writes the place that is looked at into out.
export function glance(at, eye, bend, out = [0, 0, 0]) {
  const x = at[0] - eye[0], y = at[1] - eye[1], z = at[2] - eye[2], l = hypot(x, y, z) || 1e-6, side = atan2(x, -z), up = asin(clamp(y / l, -1, 1)), w = (1 - smooth(...REACH, l)) * (1 - smooth(...BEHIND, abs(side))), a = bend + w * soft(side - bend, SIDE), b = DOWN + w * soft(up - DOWN, UP), d = 1 / (w / max(l, 0.2) + (1 - w) / 25); // both eyes meet where they look: near for the bee, far for the road
  out[0] = eye[0] + sin(a) * cos(b) * d; out[1] = eye[1] + sin(b) * d; out[2] = eye[2] - cos(a) * cos(b) * d; return out;
}
// How far lids are down at second t that are shut for a moment at each of these seconds: .075 s down, .025 shut, .19 up again, as people blink (../folk/face.js).
export const lids = (t, at) => { let c = 0; for (const s of at) { const u = t - s + 0.0875; if (u > 0 && u < 0.29) c = max(c, u < 0.075 ? smooth(0, 0.075, u) : u < 0.10 ? 1 : 1 - smooth(0.10, 0.29, u)); } return c; };
