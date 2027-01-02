// The pieces of a playground in metres round their middle, y up from the ground, z the way one faces on a swing or slides down: near and far of each.
// The kit follows what stands on the city's playgrounds (timber and steel towers with tube slides, belt swings, rope pyramids, spring riders); sizes are usual ones, no piece copies a maker's.
// Sorts (field.js): 0 as drawn, 3 and 4 the two paints of the copy, 5 hangs from the swing beam, 8 wood, 9 rope, 10 stretched to the length of its panel, +16 rocks on its spring.
import { Shape } from '../field.js';
const STEEL = 0x8e9496, DARK = 0x272b2e, WOOD = 0x93714e, ROPE = 0x2f5570, RUBBER = 0x1b1e21, CONCRETE = 0x9d998f;
const roof = (s, x, y0, y1, a) => { const t = [x, y1, 0], C = [[-a, a], [a, a], [a, -a], [-a, -a]].map(([i, j]) => [x + i, y0, j]); for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4], u = q.map((v, k) => v - p[k]), w = t.map((v, k) => v - p[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n), I = [p, q, t].map(c => s.v(...c, n[0] / l, n[1] / l, n[2] / l)); s.tri(...I); } };
// A deck of height h at x: posts, boards, roof, a panel at the sides named, the slide to the front, steps behind.
function deck(s, x, h, near, sides, ladder = true) {
  const n = near ? 8 : 4, w = 0.62, e = h + 1.7;
  s.use(0, 3); for (const i of [-1, 1]) for (const j of [-1, 1]) s.bar([x + i * w, -0.35, j * w], [x + i * w, e, j * w], 0.055, n, 0.055, true);
  s.use(WOOD, 8).box(x - 0.68, h - 0.08, -0.68, x + 0.68, h, 0.68);
  s.use(0, 4); roof(s, x, e - 0.04, h + 2.45, 0.86);
  for (const i of sides) { const X = x + i * w; s.use(0, 4).box(X - 0.018, h + 0.12, -0.55, X + 0.018, h + 0.74, 0.55); if (near) { s.use(DARK).bar([X - 0.022, h + 0.43, 0], [X + 0.022, h + 0.43, 0], 0.15, 12, 0.15, true); } }
  s.use(0, 3); for (const i of [-1, 1]) if (!sides.includes(i)) for (const y of [h + 0.45, h + 0.82]) s.bar([x + i * w, y, -w], [x + i * w, y, w], 0.02, near ? 6 : 3);
  // the chute
  const k = h / 1.25, P = [[h + 0.02, 0.66], [h, 0.98], [h * 0.8, 0.98 + 0.5 * k], [h * 0.44, 0.98 + 1.2 * k], [h * 0.24, 0.98 + 1.7 * k], [0.26, 0.98 + 2.25 * k], [0.24, 1.2 + 2.25 * k]], r = 0.24;
  for (let i = 0; i + 1 < P.length; i++) { const [y0, a] = P[i], [y1, b] = P[i + 1]; s.use(0, 4).quad([x - r, y0, a], [x - r, y1, b], [x + r, y1, b], [x + r, y0, a]); for (const e of [-1, 1]) { s.quad([x + e * r, y0, a], [x + e * r, y1, b], [x + e * (r + 0.06), y1 + 0.18, b], [x + e * (r + 0.06), y0 + 0.18, a]); if (near) s.bar([x + e * (r + 0.07), y0 + 0.18, a], [x + e * (r + 0.07), y1 + 0.18, b], 0.028, 6); } }
  s.use(0, 3).bar([x, -0.3, P[5][1] - 0.15], [x, 0.22, P[5][1] - 0.15], 0.04, n); if (near) { s.bar([x - 0.3, h, 0.68], [x - 0.3, h + 0.85, 0.68], 0.022, 6).bar([x - 0.3, h + 0.85, 0.68], [x + 0.3, h + 0.85, 0.68], 0.022, 6).bar([x + 0.3, h + 0.85, 0.68], [x + 0.3, h, 0.68], 0.022, 6); }
  if (!ladder) return;
  const N = Math.round(h / 0.2), z0 = -0.68, z1 = z0 - h * 0.72; for (let i = 1; i < N; i++) { const u = i / N, z = z1 + (z0 - z1) * u; s.use(WOOD, 8).box(x - 0.42, h * u - 0.04, z - 0.11, x + 0.42, h * u, z + 0.11); }
  s.use(0, 3); for (const e of [-0.45, 0.45]) { s.bar([x + e, -0.25, z1 - 0.1], [x + e, h - 0.03, z0], 0.034, near ? 6 : 3); if (near) { s.bar([x + e, -0.2, z1 - 0.08], [x + e, 0.75, z1 - 0.02], 0.022, 6).bar([x + e, 0.75, z1 - 0.02], [x + e, h + 0.78, z0 + 0.06], 0.022, 6); } }
}
export const tower = near => { const s = new Shape(); deck(s, 0, 1.25, near, [-1, 1]); return s; };
export const castle = near => {
  const s = new Shape(), A = -2.15, B = 2.15; deck(s, A, 1.6, near, [], true); deck(s, B, 1.25, near, [1], false);
  const x0 = A + 0.68, x1 = B - 0.68, y = x => 1.6 - 0.35 * (x - x0) / (x1 - x0) - 0.09 * Math.sin((x - x0) / (x1 - x0) * Math.PI), n = near ? 14 : 2;
  for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * (i + 0.07) / n, b = x0 + (x1 - x0) * (i + 0.93) / n; s.use(WOOD, 8).quad([a, y(a), 0.42], [b, y(b), 0.42], [b, y(b), -0.42], [a, y(a), -0.42]); if (near) s.quad([a, y(a) - 0.05, 0.42], [b, y(b) - 0.05, 0.42], [b, y(b), 0.42], [a, y(a), 0.42]); }
  const m = near ? 10 : 2; for (const z of [-0.46, 0.46]) for (let i = 0; i < m; i++) { const a = x0 + (x1 - x0) * i / m, b = x0 + (x1 - x0) * (i + 1) / m; s.use(0, 3).bar([a, y(a) + 0.78, z], [b, y(b) + 0.78, z], 0.024, near ? 6 : 3); if (near) { s.use(ROPE, 9).bar([a, y(a), z], [(a + b) / 2, y((a + b) / 2) + 0.76, z], 0.011, 4).bar([(a + b) / 2, y((a + b) / 2) + 0.76, z], [b, y(b), z], 0.011, 4); } }
  // a wall to climb on the far side of the lower deck, with its holds
  s.use(0, 3).quad([B + 0.7, 0.06, -1.55], [B - 0.7, 0.06, -1.55], [B - 0.62, 1.22, -0.72], [B + 0.62, 1.22, -0.72]);
  if (near) for (let i = 0; i < 14; i++) { const u = 0.12 + 0.76 * ((i * 0.618) % 1), v = 0.1 + 0.82 * ((i * 0.414) % 1), x = B - 0.6 + 1.2 * u, yy = 0.06 + 1.16 * v, z = -1.55 + 0.83 * v - 0.04; s.use([0xd7a72a, 0xb8432f, 0x2f7a4f, 0x2c5c9a][i % 4]).box(x - 0.055, yy - 0.03, z - 0.035, x + 0.055, yy + 0.03, z + 0.02); }
  return s;
};
const frame = bays => near => { const s = new Shape(), L = bays * 1.6, y = 2.45; s.use(0, 3).bar([-L - 0.12, y, 0], [L + 0.12, y, 0], 0.056, near ? 9 : 4, 0.056, true); for (let i = 0; i <= bays; i++) { const x = -L + i * 3.2; for (const e of [-1, 1]) s.bar([x, -0.35, e * 1.15], [x, y, 0], 0.044, near ? 7 : 3); if (near) s.bar([x, 0.95, -0.7], [x, 0.95, 0.7], 0.028, 6); } return s; };
export const swings2 = frame(2), swings1 = frame(1);
export const seat = near => { const s = new Shape(); for (const x of [-0.23, 0.23]) { s.use(STEEL, 5).bar([x, 0.54, 0], [x * 0.92, 2.41, 0], near ? 0.009 : 0.006, near ? 5 : 3); } s.use(RUBBER, 5).box(-0.26, 0.5, -0.095, 0.26, 0.545, 0.095); if (near) { s.use(STEEL, 5); for (const x of [-0.23, 0.23]) s.bar([x, 0.54, -0.07], [x, 0.68, 0], 0.007, 4).bar([x, 0.54, 0.07], [x, 0.68, 0], 0.007, 4); } return s; };
export const web = near => {
  const s = new Shape(), n = 8, H = 3.15, R = 2.35, P = (i, h) => { const a = i / n * Math.PI * 2, r = R * (1 - h / (H + 0.05)); return [r * Math.cos(a), h, r * Math.sin(a)]; };
  s.use(0, 3).bar([0, -0.4, 0], [0, H + 0.1, 0], 0.075, near ? 10 : 5, 0.06, true); s.use(0, 4).bar([0, H + 0.08, 0], [0, H + 0.24, 0], 0.11, near ? 10 : 4, 0.05, true);
  for (let i = 0; i < n; i += near ? 1 : 2) { s.use(ROPE, 9).bar(P(i, 0.08), [0, H, 0], 0.017, near ? 5 : 3); s.use(CONCRETE).box(P(i, 0)[0] - 0.1, -0.2, P(i, 0)[2] - 0.1, P(i, 0)[0] + 0.1, 0.07, P(i, 0)[2] + 0.1); }
  if (near) for (const h of [0.55, 1.15, 1.75, 2.35]) for (let i = 0; i < n; i++) { s.use(ROPE, 9).bar(P(i, h), P(i + 1, h), 0.012, 4); if (h < 2) s.bar(P(i + 0.5, h * 0.96), P(i + 0.5, h + 0.58), 0.012, 4); }
  else for (const h of [1.15, 2.1]) for (let i = 0; i < n; i += 2) s.use(ROPE, 9).bar(P(i, h), P(i + 2, h), 0.014, 3);
  return s;
};
export const rider = near => {
  const s = new Shape(), n = near ? 10 : 5;
  s.use(CONCRETE).box(-0.22, -0.2, -0.22, 0.22, 0.02, 0.22);
  if (near) for (let k = 0; k < 22; k++) { const a = k / 5 * Math.PI * 2, b = (k + 1) / 5 * Math.PI * 2, h = 0.02 + k * 0.016; s.use(DARK).bar([0.095 * Math.cos(a), h, 0.095 * Math.sin(a)], [0.095 * Math.cos(b), h + 0.016, 0.095 * Math.sin(b)], 0.017, 4); } else s.use(DARK).bar([0, 0, 0], [0, 0.38, 0], 0.09, 5);
  s.use(0, 20).bar([-0.42, 0.53, 0], [0.24, 0.55, 0], 0.11, n, 0.16, true).bar([0.24, 0.55, 0], [-0.42, 0.53, 0], 0.16, n, 0.11, true).bar([0.2, 0.6, 0], [0.4, 0.9, 0], 0.085, n, 0.065).bar([0.34, 0.9, 0], [0.56, 0.87, 0], 0.1, n, 0.055, true).bar([0.56, 0.87, 0], [0.34, 0.9, 0], 0.055, n, 0.1, true);
  s.use(0, 19).bar([-0.42, 0.55, 0], [-0.56, 0.74, 0], 0.035, 5, 0.015, true); for (const z of [-0.06, 0.06]) s.bar([0.37, 0.96, z], [0.35, 1.07, z * 1.4], 0.032, 5, 0.006, true);
  s.use(RUBBER, 16).box(-0.22, 0.64, -0.1, 0.08, 0.69, 0.1); s.use(STEEL, 16).bar([0.24, 0.8, -0.2], [0.24, 0.8, 0.2], 0.016, 5, 0.016, true); for (const z of [-0.16, 0.16]) s.bar([0.14, 0.36, z], [0.14, 0.36, z * 1.6], 0.02, 5, 0.02, true);
  if (near) for (const z of [-0.105, 0.105]) { s.use(DARK, 16).bar([0.45, 0.93, z * 0.8], [0.45, 0.93, z], 0.018, 6, 0.018, true); }
  return s;
};
export const mound = near => { const s = new Shape().use(0, 4), m = near ? 24 : 10, n = near ? 6 : 2, R = 1.25, H = 0.5, ring = []; for (let j = 0; j <= n + 1; j++) { const q = Math.min(1, j / n), y = j > n ? -0.15 : H * (1 - q * q); ring.push(Array.from({ length: m + 1 }, (_, i) => { const a = i / m * Math.PI * 2, ny = 1 / Math.hypot(1, 2 * H * q / R); return s.v(Math.cos(a) * q * R, y, Math.sin(a) * q * R, Math.cos(a) * 2 * H * q / R * ny, ny, Math.sin(a) * 2 * H * q / R * ny); })); } for (let j = 0; j + 1 < ring.length; j++) for (let i = 0; i < m; i++) s.tri(ring[j][i], ring[j + 1][i + 1], ring[j + 1][i]).tri(ring[j][i], ring[j][i + 1], ring[j + 1][i + 1]); return s; };
export const bench = near => {
  const s = new Shape(); for (let k = 0; k < 3; k++) s.use(WOOD, 8).box(-0.9, 0.43, -0.2 + k * 0.135, 0.9, 0.47, -0.085 + k * 0.135); for (const y of [0.62, 0.78]) s.box(-0.9, y, -0.245, 0.9, y + 0.11, -0.215);
  s.use(DARK); for (const x of [-0.72, 0.72]) { s.bar([x, -0.3, -0.2], [x, 0.92, -0.26], 0.028, near ? 6 : 3); s.bar([x, -0.3, 0.18], [x, 0.43, 0.18], 0.028, near ? 6 : 3); s.bar([x, 0.41, -0.22], [x, 0.41, 0.2], 0.024, near ? 6 : 3); if (near) s.bar([x, 0.64, -0.2], [x, 0.62, 0.19], 0.02, 5); }
  return s;
};
export const tap = near => { const s = new Shape(), n = near ? 12 : 5; s.use(CONCRETE).box(-0.42, -0.15, -0.42, 0.42, 0.025, 0.42); s.use(STEEL).bar([0, 0, 0], [0, 0.82, 0], 0.06, n, 0.05); s.bar([0, 0.82, 0], [0, 0.93, 0], 0.07, n, 0.17, true); s.use(DARK).bar([0.09, 0.93, 0], [0.09, 1.02, 0], 0.012, 5).bar([0.09, 1.02, 0], [0.01, 1.04, 0], 0.012, 5); if (near) s.bar([-0.06, 0.66, 0], [-0.11, 0.66, 0], 0.025, 8, 0.025, true); return s; };
// what is left lying in the sand: a pail, a spade, a ball
export const toys = near => { const s = new Shape(), n = near ? 12 : 5; s.use(0, 4).bar([0, 0, 0], [0, 0.19, 0], 0.085, n, 0.115); s.use(STEEL); if (near) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, b = (i + 1) / 6 * Math.PI; s.bar([0.115 * Math.cos(a), 0.19 + 0.09 * Math.sin(a), 0], [0.115 * Math.cos(b), 0.19 + 0.09 * Math.sin(b), 0], 0.005, 3); } s.use(0, 3).bar([-0.3, 0.02, 0.18], [-0.16, 0.06, 0.28], 0.012, 5).box(-0.4, 0.0, 0.1, -0.29, 0.015, 0.2);
  const m = near ? 12 : 6, k = near ? 8 : 4, V = []; s.use(0, 3); for (let j = 0; j <= k; j++) { const b = j / k * Math.PI; V.push(Array.from({ length: m + 1 }, (_, i) => { const a = i / m * Math.PI * 2, q = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; return s.v(0.3 + q[0] * 0.11, 0.11 + q[1] * 0.11, -0.16 + q[2] * 0.11, ...q); })); } for (let j = 0; j < k; j++) for (let i = 0; i < m; i++) s.tri(V[j][i], V[j + 1][i + 1], V[j + 1][i]).tri(V[j][i], V[j][i + 1], V[j + 1][i + 1]); return s; };
// a panel of the fence, 2 m long before it is stretched to its piece of the outline
export const fence = near => { const s = new Shape().use(DARK, 10); for (const x of [-1, 1]) s.box(x - 0.028, -0.4, -0.028, x + 0.028, 1.1, 0.028); for (const y of [0.16, 0.98]) s.box(-1, y, -0.012, 1, y + 0.04, 0.012); if (near) for (let i = 1; i < 16; i++) { const x = -1 + i / 8; s.box(x - 0.007, 0.16, -0.007, x + 0.007, 1.02, 0.007, false); } return s; };
export const gate = near => { const s = new Shape(); s.use(0, 3); for (const x of [-1, 1]) s.box(x - 0.055, -0.4, -0.055, x + 0.055, 1.3, 0.055); const c = Math.cos(1.1), t = Math.sin(1.1), q = u => [-0.94 + c * u, t * u]; for (const y of [0.16, 0.98]) { const a = q(0), b = q(1.75); s.bar([a[0], y, a[1]], [b[0], y, b[1]], 0.022, near ? 6 : 3); } for (let i = 0; i <= (near ? 14 : 2); i++) { const [x, z] = q(1.75 * i / (near ? 14 : 2)); s.bar([x, 0.14, z], [x, 1.02, z], 0.009, 4); } return s; };

export const SURFACE = /* glsl */`
const vec3 PAINT_A[7] = vec3[7](vec3(0.047, 0.105, 0.065), vec3(0.028, 0.100, 0.242), vec3(0.235, 0.182, 0.098), vec3(0.097, 0.112, 0.125), vec3(0.072, 0.054, 0.139), vec3(0.025, 0.138, 0.150), vec3(0.160, 0.040, 0.035));
const vec3 PAINT_B[7] = vec3[7](vec3(0.46, 0.27, 0.036), vec3(0.36, 0.040, 0.025), vec3(0.028, 0.195, 0.155), vec3(0.44, 0.120, 0.022), vec3(0.105, 0.175, 0.030), vec3(0.64, 0.43, 0.065), vec3(0.050, 0.160, 0.36));
void surface(inout vec3 c, inout vec3 n, inout float rough, inout float ao) {
  int paint = vSort & 15, k = int(fract(vSeed * 7.31) * 6.999);
  if (paint == 3) { c = PAINT_A[k]; rough = 0.45; } else if (paint == 4) { c = PAINT_B[k]; rough = 0.34; }
  float w = vnoise((vL.xz + vL.yy) * 37.0 + vSeed * 91.0);
  if (paint == 8) { c *= 0.74 + 0.48 * vnoise(vec2(vL.x * 5.0 + vL.y * 3.0, (vL.z + vL.y) * 70.0)); rough = 0.78; }
  else if (paint == 9) { c *= 0.7 + 0.6 * vnoise(vec2((vL.x + vL.y + vL.z) * 130.0, 3.0)); rough = 0.9; }
  else c *= 0.92 + 0.16 * w; // scuffed and faded, no two places alike
  ao = mix(0.62, 1.0, smoothstep(-0.02, 0.32, vL.y));
}`;
export const MOVE = /* glsl */`
void move(inout vec3 p, inout vec3 n, float t, float seed, int sort) {
  if (sort == 5) { float a = (0.05 + 0.07 * fract(seed * 3.7)) * sin(t * 2.3 + seed * 40.0) + 0.02 * sin(t * 0.7 + seed * 7.0), d = 2.42 - p.y; p.z += sin(a) * d; p.y += (1.0 - cos(a)) * d; }
  else if (sort >= 16) { float a = 0.028 * sin(t * 2.1 + seed * 23.0); p.z += a * max(0.0, p.y - 0.06); }
  else if (sort == 10) p.x *= seed;
}`;
