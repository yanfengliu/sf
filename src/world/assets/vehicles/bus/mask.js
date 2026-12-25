// Shape of the Xcelsior's two ends: for every height a curve seen from above, a flat bow that turns through a round corner into the side wall.
// Chart: s = way along that curve from the middle (right positive), y = height. The front was measured in photographs of 5759, 8806, 8942 and 5852, the rear in one of 8004.
import { curve } from './mesh.js';
import { wallX } from './plan.js';

// X: half width of the vehicle at a height. zc: where the middle lies, k: how much the bow bulges, r: radius of the corners; g -1 for the front, +1 for the rear.
export function bow({ Z, K, R, g, X = wallX }) {
  let ly = NaN, zc, k, r, xw, xt, zt, th, st, se, za;
  function plan(y) { ly = y; zc = Z(y); k = K(y); r = R(y); xw = X(y); // the arc touches the bow at xt and the wall at za
    xt = xw - r * 0.8; for (let i = 0; i < 4; i++) { th = Math.atan(2 * k * xt); xt = xw - r + r * Math.sin(th); } zt = zc - g * k * xt * xt; st = xt * (1 + 2 / 3 * k * k * xt * xt); se = st + r * (Math.PI / 2 - th); za = zt - g * r * Math.cos(th); }
  // Point of the bare shape; `o` receives x, y, z.
  const bare = (s, y, o) => { if (y !== ly) plan(y); const a = Math.abs(s), q = s < 0 ? -1 : 1; let x, z; if (a < st) { x = a * (1 - 2 / 3 * k * k * a * a); z = zc - g * k * x * x; } else if (a < se) { const w = th + (a - st) / r; x = xw - r + r * Math.sin(w); z = za + g * r * Math.cos(w); } else { x = xw; z = za - g * (a - se); } o[0] = q * x; o[1] = y; o[2] = z; return o; };
  const edge = y => { if (y !== ly) plan(y); return { st, se, za, xw, xt, zt }; };
  // s of a point with that x (face and corner) or that z on the wall.
  const ofX = (x, y) => { if (y !== ly) plan(y); const a = Math.abs(x), q = x < 0 ? -1 : 1; if (a < xt) return q * a * (1 + 2 / 3 * k * k * a * a); return q * (st + r * (Math.asin(Math.min(1, (a - xw + r) / r)) - th)); };
  const ofZ = (z, y) => { if (y !== ly) plan(y); return se + g * (za - z); };
  const a0 = [0, 0, 0], a1 = [0, 0, 0], b0 = [0, 0, 0], b1 = [0, 0, 0], H = new Float64Array(6), e = 1.5e-3;
  // Surface with an optional relief: h(s, y) metres outwards.
  const surface = (h = null) => {
    const put = (s, y, o) => { bare(s, y, o); if (h) { const d = h(s, y); if (d) { const a = Math.abs(s); if (y !== ly) plan(y); const w = a < st ? th * a / st : a < se ? th + (a - st) / r : Math.PI / 2; o[0] += Math.sin(w) * d * (s < 0 ? -1 : 1); o[2] += g * Math.cos(w) * d; } } return o; };
    return { at(s, y) { put(s - e, y, a0); put(s + e, y, a1); put(s, y - e, b0); put(s, y + e, b1); const ux = a1[0] - a0[0], uy = 0, uz = a1[2] - a0[2], vx = b1[0] - b0[0], vy = b1[1] - b0[1], vz = b1[2] - b0[2]; put(s, y, a0); H[0] = a0[0]; H[1] = a0[1]; H[2] = a0[2]; const nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux, l = -g * Math.hypot(nx, ny, nz); H[3] = nx / l; H[4] = ny / l; H[5] = nz / l; return H; } };
  };
  return { bare, edge, ofX, ofZ, surface };
}
const FRONT = bow({ g: -1, Z: curve([[0.3, -5.690], [0.64, -5.692], [0.9, -5.692], [1.1, -5.688], [1.29, -5.680], [1.6, -5.655], [2.0, -5.609], [2.37, -5.553], [2.45, -5.522], [2.6, -5.448], [2.79, -5.342], [2.86, -5.312]]), K: curve([[0.3, 0.075], [1.0, 0.080], [2.4, 0.072], [2.8, 0.066]]), R: curve([[0.3, 0.150], [1.2, 0.150], [2.4, 0.155], [2.8, 0.20]]) });
export const { bare, edge, ofX, ofZ, surface: mask } = FRONT;
export const REAR = bow({ g: 1, Z: curve([[0.3, 6.588], [0.9, 6.588], [1.7, 6.588], [1.96, 6.586], [2.2, 6.578], [2.43, 6.565], [2.55, 6.545], [2.73, 6.520], [2.9, 6.490], [2.96, 6.478]]), K: curve([[0.3, 0.008], [2.0, 0.008], [2.9, 0.016]]), R: curve([[0.3, 0.115], [1.7, 0.120], [2.5, 0.135], [2.9, 0.150]]) });
