// The wind of the plant shaders once more, worked out in JavaScript: whoever sits on a flower or a branch has to know where it is at any second of the city's clock.
// Every line follows its twin in GLSL: gust and windAt in src/world/foliage.js, gust and limbSway in trees/shaders.js, vnoise in src/engine/common.js. tools/smalltest.mjs holds them side by side.
import { tNoise } from '../../../../engine/common.js';

const D = tNoise.value.image.data, TAU = Math.PI * 2;
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  const o = ((j & 255) * 256 + (i & 255)) * 4, a = D[o] + (D[o + 1] - D[o]) * u, b = D[o + 2] + (D[o + 3] - D[o + 2]) * u; return (a + (b - a) * v) / 255;
}
// wind: x, z of its direction and its strength, the uniform uWind
export const gust = (x, z, t, wind) => { const q = x * 0.021 - wind.x * t * 0.16, r = z * 0.021 - wind.y * t * 0.16; return 0.35 + 0.9 * vnoise(q, r) + 0.35 * vnoise(q * 2.7 + 9.1, r * 2.7 + 9.1); };

// How a plant of the garden moves: w is the resting place of the spot, root the foot of the plant, the rest is what the mesh carries (garden/veg.js). -> how far it is out of place
export function windAt(w, root, weight, phase, leaf, h, t, wind) {
  const g = gust(root[0], root[2], t, wind) * wind.z, ph = phase * 6.2831853 + root[0] * 0.37 + root[2] * 0.51, dx = wind.x, dz = wind.y, sx = -wind.y, sz = wind.x;
  const slow = Math.sin(t * 0.9 + ph * 0.35), mid = Math.sin(t * 2.1 + ph) * 0.6 + Math.sin(t * 3.4 + ph * 1.7) * 0.4, bend = 0.0011 * h * h / (1 + 0.05 * h);
  const a = g * bend * (0.8 + 0.45 * slow), b = g * bend * 0.35 * Math.sin(t * 0.7 + ph * 0.2), k = weight * g * 0.075, along = 0.45 + 0.55 * mid, across = 0.5 * mid;
  const o = [dx * a + sx * b + (dx * along + sx * across) * k, 0.35 * mid * k, dz * a + sz * b + (dz * along + sz * across) * k];
  if (leaf > 0) {
    const fast = Math.sin(t * 7.3 + ph * 3.1 + w[0] * 2.1 + w[1] * 1.3 + w[2] * 1.7) * 0.6 + Math.sin(t * 11.9 + ph * 5 + w[0] * 3.7 + w[1] * 2.9 + w[2] * 4.1) * 0.4, f = fast * weight * leaf * g * 0.018;
    o[0] += (dx * 0.4 + sx * 0.6) * f; o[1] += 0.7 * f; o[2] += (dz * 0.4 + sz * 0.6) * f;
  }
  return o;
}

// How the limb of a tree moves, taken apart: lean goes with the height above the foot (leanAt), mid with the weight of the limb. foot: x, z of the tree, stir: what its kind makes of the wind, seed: the tree's own chance number, phase: the limb's.
export function limbAt(foot, stir, seed, phase, t, wind) {
  const g = gust(foot[0], foot[1], t, wind) * wind.z * stir, a = seed * TAU, ph = phase * TAU + a, dx = wind.x, dz = wind.y, sx = -wind.y, sz = wind.x;
  const mid = Math.sin(t * 1.35 + ph) * 0.6 + Math.sin(t * 2.17 + ph * 1.7) * 0.4, m2 = Math.sin(t * 1.71 + ph * 2.3 + 1), p = g * (0.8 + 0.4 * Math.sin(t * 0.8 + a)), q = g * 0.3 * Math.sin(t * 0.63 + a * 1.3), k = g * 0.045;
  return { g, lean: [dx * p + sx * q, 0, dz * p + sz * q], mid: [(dx * (0.4 + 0.6 * mid) + sx * 0.5 * m2) * k, 0.35 * mid * k, (dz * (0.4 + 0.6 * mid) + sz * 0.5 * m2) * k] };
}
export const leanAt = h => 0.0010 * h * h / (1 + 0.09 * h);
