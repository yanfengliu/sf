// What stands on a golf course, in metres round its foot: near and far of each. Sorts (field.js): 3 the paint of the copy, 5 the cloth of a flag, 15 a thin thing seen from far.
import { Shape } from '../field.js';
const POLE = 0xd9d6c9, DARK = 0x16181a, CUP = 0x0b0c0b, WOOD = 0x8d6c45, HEAD = 0x24272a;
export const flag = near => {
  const s = new Shape();
  if (near) { s.use(POLE).bar([0, -0.1, 0], [0, 2.13, 0], 0.011, 7, 0.009, true); s.use(CUP); const n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (t, r) => [Math.cos(t) * r, 0.004, Math.sin(t) * r]; s.quad(p(a, 0.012), p(b, 0.012), p(b, 0.054), p(a, 0.054)); } s.use(POLE); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (t, r) => [Math.cos(t) * r, 0.005, Math.sin(t) * r]; s.quad(p(a, 0.054), p(b, 0.054), p(b, 0.062), p(a, 0.062)); } }
  else s.use(POLE, 15).bar([0, -0.1, 0], [0, 2.13, 0], 0.012, 3, 0.012, false);
  const n = near ? 10 : 2, y0 = 1.78, y1 = 2.11, L = 0.46;
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; s.use(0, 3 + 16).quad([u * L, y0 + u * 0.05, 0], [v * L, y0 + v * 0.05, 0], [v * L, y1 - v * 0.04, 0], [u * L, y1 - u * 0.04, 0]); }
  return s;
};
export const mark = near => { const s = new Shape(), m = near ? 12 : 5, k = near ? 6 : 3, R = 0.085, V = []; s.use(0, 3); for (let j = 0; j <= k; j++) { const b = j / k * Math.PI * 0.75; V.push(Array.from({ length: m + 1 }, (_, i) => { const a = i / m * Math.PI * 2, q = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return s.v(q[0] * R, 0.062 + q[1] * R * 0.85, q[2] * R, ...q); })); } for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) s.tri(V[j][i], V[j + 1][i + 1], V[j + 1][i]).tri(V[j][i], V[j][i + 1], V[j + 1][i + 1]); return s; };
export const rake = near => {
  const s = new Shape(); s.use(WOOD).bar([-0.85, 0.03, 0], [0.8, 0.035, 0], 0.016, near ? 7 : 3, 0.016, true); s.use(HEAD).box(0.79, 0.015, -0.27, 0.85, 0.05, 0.27);
  if (near) for (let i = 0; i < 11; i++) { const z = -0.25 + i * 0.05; s.box(0.805, -0.035, z - 0.007, 0.835, 0.02, z + 0.007, false); }
  return s;
};
export const sign = near => { const s = new Shape().use(DARK); for (const x of [-0.24, 0.24]) s.box(x - 0.025, -0.15, -0.025, x + 0.025, 0.72, 0.025); s.use(0x2c4a2f).box(-0.34, 0.5, -0.02, 0.34, 0.98, 0.035); if (near) { s.use(0xe6e1cf).quad([-0.29, 0.54, 0.037], [0.29, 0.54, 0.037], [0.29, 0.94, 0.037], [-0.29, 0.94, 0.037]); s.use(0x33522f); for (let i = 0; i < 4; i++) s.quad([-0.24, 0.6 + i * 0.075, 0.039], [0.24 - 0.09 * (i % 3), 0.6 + i * 0.075, 0.039], [0.24 - 0.09 * (i % 3), 0.625 + i * 0.075, 0.039], [-0.24, 0.625 + i * 0.075, 0.039]); } return s; };
export const post = near => { const s = new Shape(), n = near ? 10 : 4; s.use(POLE).bar([0, -0.15, 0], [0, 0.72, 0], 0.05, n); s.use(0, 3).bar([0, 0.72, 0], [0, 0.92, 0], 0.052, n, 0.052, true); return s; };
export const SURFACE = /* glsl */`
const vec3 CLOTH[4] = vec3[4](vec3(0.72, 0.035, 0.02), vec3(0.82, 0.62, 0.02), vec3(0.75, 0.76, 0.72), vec3(0.02, 0.09, 0.40));
const vec3 RANK[4] = vec3[4](vec3(0.015, 0.016, 0.018), vec3(0.02, 0.10, 0.38), vec3(0.74, 0.74, 0.70), vec3(0.55, 0.03, 0.02));
void surface(inout vec3 c, inout vec3 n, inout float rough, inout float ao) {
  int paint = vSort & 15, k = int(vSeed);
  if (paint == 3) { bool cloth = vSort >= 16; c = cloth ? CLOTH[k & 3] : RANK[k & 3]; rough = cloth ? 0.75 : 0.35; }
  c *= 0.9 + 0.2 * vnoise((vL.xz + vL.yy) * 43.0 + vSeed * 17.0);
  ao = mix(0.7, 1.0, smoothstep(-0.02, 0.2, vL.y));
}`;
export const MOVE = /* glsl */`
void move(inout vec3 p, inout vec3 n, float t, float seed, int sort) {
  if (sort >= 16) { float u = p.x / 0.46, a = u * 6.0 - t * 6.5 + seed * 2.3, g = 0.75 + 0.25 * sin(t * 0.9 + seed * 5.0);
    p.z += sin(a) * 0.05 * u * g; p.y -= (0.05 + 0.02 * sin(t * 1.3 + seed)) * u * u; n = normalize(vec3(-cos(a) * 0.65 * u * g, 0.0, 1.0)); }
}`;
