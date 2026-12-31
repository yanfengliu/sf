// Cloth at an open window: how it moves with the draught, as a pure function of the city's clock. The vertex shader of the rooms (material.js) works it out for every corner of a net or a drape; the same sums stand here in JavaScript for the tests, and for whoever has to know how low a net hangs at a given second.
// The air streams in below the raised sash. A net is so light that it lies on top of that stream: from the rail it leans into the room, its lower end trails on the air, and waves run down it to the hem. It is pinned at the rail, so the weight of every wave grows with the way from there.
//   k   how hard the air pulls: 0 nothing moves, 0.3 a net that breathes, lifts and falls back, 1 a net that flies (a window open on either side of the house). Kept in steps of 0.16
//   u   for strong air: it fails for a few seconds in every SPELL, the net sinks and is thrown up again. u is the second of the spell, 0 to SPELL, in which it starts to rise
//   q   chance number of the window, 0 to 1      t   the city's clock in seconds
//   s   metres below the rail, along the cloth   L   its whole length      x   metres along the rail
// Answer of blown: [how far into the room, how far below the rail, angle to the plumb line at that place]
export const SPELL = 16, UP = 1.3, DOWN = 11.6; // after UP seconds a net in strong air is up, from DOWN on it sinks
const STEPS = 12, { sin, cos, exp, pow } = Math;
// Strength and second of the rise in one byte of the corners, and back.
export const packed = (k, u = 0) => Math.max(k > 0.01 ? 1 : 0, Math.min(7, Math.round(k / 0.16))) + 8 * (Math.round(u * 32 / SPELL) & 31), unpacked = b => [(b & 7) * 0.16, (b >> 3) * SPELL / 32];
const smooth = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); };
export const flying = k => smooth(0.6, 0.94, k);
// One gust after the other, 0 to 1. Weak air rests between them, strong air only fails now and then.
export function gust(k, q, t, u = 0) {
  const g = 0.5 + 0.5 * sin(t * 0.71 + q * 40 + 0.9 * sin(t * 0.23 + q * 17)), f = flying(k), v = ((t - u) / SPELL % 1 + 1) % 1 * SPELL, up = 1 - exp(-v * 3.4) * cos(v * 3.0), on = smooth(0, 0.25, v) * (1 - smooth(DOWN, DOWN + 1.7, v));
  return g * g * (1 - f) + f * (0.16 + 0.10 * g + (0.77 - 0.05 * g) * on * up);
}
function lean(s, L, x, k, q, t, g) {
  const v = s / L, pin = 1 - exp(-s / 0.05), trail = smooth(0.36, 0.80, v), w = k * (0.25 + 0.75 * g) * pow(v, 1.4);
  return pin * (k * g * (0.86 + 0.60 * trail) + w * (0.15 * sin(9.1 * s - 7.3 * t + 1.7 * x + q * 31) + 0.10 * sin(15.7 * s - 12.1 * t - 3.3 * x + q * 57) + 0.045 * sin(27.0 * s - 21.0 * t + 7.9 * x + q * 11)));
}
export function blown(s, L, x, k, q, t, u = 0) { let z = 0, y = 0; const h = s / STEPS, g = gust(k, q, t, u); for (let i = 0; i < STEPS; i++) { const a = lean((i + 0.5) * h, L, x, k, q, t, g); z += h * sin(a); y += h * cos(a); } return [z, y, lean(s, L, x, k, q, t, g)]; }
// The lowest a cloth of length L hangs below its rail between seconds t0 and t1, anywhere along its hem.
export function lowest(L, k, q, t0, t1 = t0, u = 0, W = 1) { let low = 0; for (let t = t0; t <= t1 + 1e-9; t += 0.05) for (let x = -W / 2; x <= W / 2 + 1e-6; x += W / 4) for (let s = L; s > L * 0.6; s -= L * 0.05) low = Math.max(low, blown(s, L, x, k, q, t, u)[1]); return low; }

export const DRAUGHT = /* glsl */`
float gustOf(float k, float q, float t, float u) {
  float g = 0.5 + 0.5 * sin(t * 0.71 + q * 40.0 + 0.9 * sin(t * 0.23 + q * 17.0)), f = smoothstep(0.6, 0.94, k), v = fract((t - u) / ${SPELL}.0) * ${SPELL}.0, up = 1.0 - exp(-v * 3.4) * cos(v * 3.0), on = smoothstep(0.0, 0.25, v) * (1.0 - smoothstep(${DOWN}, ${DOWN + 1.7}, v));
  return g * g * (1.0 - f) + f * (0.16 + 0.10 * g + (0.77 - 0.05 * g) * on * up); }
float leanOfCloth(float s, float L, float x, float k, float q, float t, float g) {
  float v = s / L, w = k * (0.25 + 0.75 * g) * pow(v, 1.4);
  return (1.0 - exp(-s / 0.05)) * (k * g * (0.86 + 0.60 * smoothstep(0.36, 0.80, v)) + w * (0.15 * sin(9.1 * s - 7.3 * t + 1.7 * x + q * 31.0) + 0.10 * sin(15.7 * s - 12.1 * t - 3.3 * x + q * 57.0) + 0.045 * sin(27.0 * s - 21.0 * t + 7.9 * x + q * 11.0))); }
vec3 blown(float s, float L, float x, float k, float q, float t, float u) { vec2 o = vec2(0.0); float h = s / ${STEPS}.0, g = gustOf(k, q, t, u); for (int i = 0; i < ${STEPS}; i++) { float a = leanOfCloth((float(i) + 0.5) * h, L, x, k, q, t, g); o += h * vec2(sin(a), cos(a)); } return vec3(o, leanOfCloth(s, L, x, k, q, t, g)); }
`;
