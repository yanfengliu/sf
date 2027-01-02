// The government headstone: white marble, 13 in wide, 4 in thick, about 25 in above the grass, its head a low arch. Lettering that nobody can read (no names),
// the emblem's ring, rain streaks, lichen, splashed soil at the foot. Measures: the usual government stone (13 in wide, 4 in thick, about 2 ft above ground; from memory, not looked up); the weathering is guessed.
import { Shape } from '../../grounds/field.js';
const W = 0.33, T = 0.102, H = 0.64, RISE = 0.045, R = ((W / 2) ** 2 + RISE ** 2) / (2 * RISE), A = Math.asin(W / 2 / R), WHITE = 0xcbc8bd;
// the outline of the face, from the right foot over the head to the left foot, drawn in by d
const outline = (n, d, foot = -0.18) => [[W / 2 - d, foot], ...Array.from({ length: n + 1 }, (_, i) => { const a = A - 2 * A * i / n; return [(R - d) * Math.sin(a), H - R + (R - d) * Math.cos(a)]; }), [-(W / 2 - d), foot]];
export function upright(n, bevel) {
  const s = new Shape().use(WHITE, 1), t = T / 2, O = outline(n, 0), I = bevel ? outline(n, bevel) : O, z = bevel ? t - bevel : t;
  for (const e of [1, -1]) { // the two faces and their rounded edges
    const c = s.v(0, H / 2, e * t, 0, 0, e), ring = I.map(([x, y]) => s.v(x, y, e * t, 0, 0, e));
    for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; e > 0 ? s.tri(c, ring[i], ring[j]) : s.tri(c, ring[j], ring[i]); } // (the last closes the face along the foot)
    if (bevel) for (let i = 0; i + 1 < I.length; i++) { const q = [[...I[i], e * t], [...O[i], e * z], [...O[i + 1], e * z], [...I[i + 1], e * t]]; s.quad(...(e > 0 ? q : [q[1], q[0], q[3], q[2]])); }
  }
  for (let i = 0; i + 1 < O.length; i++) s.quad([...O[i], z], [...O[i], -z], [...O[i + 1], -z], [...O[i + 1], z]);
  return s;
}
// From far: one flat face and a sliver of the head, never thinner than a pixel.
export function distant() {
  const s = new Shape().use(WHITE, 15), y = H - RISE, i = [[-W / 2, -0.05], [W / 2, -0.05], [W / 2, y], [0, H], [-W / 2, y]].map(([x, h]) => s.v(x, h, 0, 0, 0, 1));
  s.tri(i[0], i[1], i[2]).tri(i[0], i[2], i[3]).tri(i[0], i[3], i[4]); s.quad([-W / 2, y + 0.02, T / 2], [W / 2, y + 0.02, T / 2], [W / 2, y + 0.02, -T / 2], [-W / 2, y + 0.02, -T / 2]); return s;
}
// A marker flush with the grass, granite, 24 by 12 in.
export function marker() { return new Shape().use(0x8d8a85, 2).box(-0.305, -0.06, -0.152, 0.305, 0.022, 0.152); }

export const SURFACE = /* glsl */`
float word(vec2 f, float y, float h, float half_, float seed) {
  vec2 q = vec2(f.x + half_, (f.y - y) / h + 0.5); if (q.y < 0.0 || q.y > 1.0 || q.x < 0.0 || q.x > 2.0 * half_) return 0.0;
  float w = h * 0.74, i = floor(q.x / w), r = fract(sin((i + 1.0) * 91.3 + seed * 417.0 + y * 913.0) * 4373.7); if (r < 0.17) return 0.0; float x = fract(q.x / w);
  float bar = step(abs(q.y - (r > 0.62 ? 0.9 : r > 0.4 ? 0.5 : 0.1)), 0.11) * step(0.12, x) * step(x, 0.78), stem = step(abs(x - 0.18), 0.10), other = r > 0.5 ? step(abs(x - 0.70), 0.09) : 0.0;
  return max(max(stem, other), bar) * step(0.05, q.y) * step(q.y, 0.97);
}
void surface(inout vec3 c, inout vec3 n, inout float rough, inout float ao) {
  float h1 = fract(vSeed * 91.7), h2 = fract(vSeed * 17.31), h3 = fract(vSeed * 53.17);
  if (vSort == 2) { // a flat marker: speckled granite, letters cut in its face
    c *= (0.85 + 0.3 * vnoise(vL.xz * 180.0 + vSeed * 31.0)) * (0.9 + 0.2 * h1); rough = 0.55;
    if (vLN.y > 0.9) c *= 1.0 - 0.45 * max(word(vec2(vL.x, vL.z), -0.07, 0.042, 0.22, vSeed), word(vec2(vL.x, vL.z), 0.01, 0.03, 0.17, vSeed)) * (1.0 - smoothstep(0.002, 0.006, fwidth(vL.x)));
    return; }
  vec2 q = vec2(vL.x + vL.z * 2.7, vL.y); float top = smoothstep(0.3, 0.64, vL.y);
  c *= mix(vec3(0.90, 0.91, 0.94), vec3(1.07, 1.05, 0.99), h1) * (0.93 + 0.12 * h2); // no two alike: newer and whiter, older and greyer
  c *= 1.0 - 0.07 * smoothstep(0.52, 0.78, vnoise(vec2(q.x * 11.0 + q.y * 7.0, q.y * 3.0) + vSeed * 40.0)); // grey veins
  c *= 1.0 - (0.06 + 0.20 * h3) * top * smoothstep(0.42, 0.82, vnoise(vec2(q.x * 55.0 + vSeed * 13.0, q.y * 5.0))); // rain draws the dirt of the head down the face
  float near_ = 1.0 - smoothstep(0.004, 0.018, fwidth(vL.x) + fwidth(vL.y));
  float moss = vnoise(q * 21.0 + vSeed * 71.0) * 0.62 + vnoise(q * 67.0 + 3.0) * 0.38, lich = smoothstep(0.66 - 0.10 * step(0.75, h2), 0.74, moss) * (0.25 + 0.75 * top) * step(0.4, h3);
  c = mix(c, vec3(0.17, 0.19, 0.13), mix(0.10 * step(0.4, h3) * top, lich * 0.7, near_)); rough = 0.52 + 0.35 * lich;
  if (h1 > 0.84) c = mix(c, vec3(0.42, 0.27, 0.04), smoothstep(0.74, 0.80, vnoise(q * 48.0 + 9.0)) * top * near_); // spots of orange lichen on a few
  float foot = 1.0 - smoothstep(0.015, 0.10 + 0.08 * vnoise(q * 31.0), vL.y); c = mix(c, vec3(0.15, 0.14, 0.08), foot * (0.35 + 0.35 * vnoise(q * 95.0)));
  ao = mix(0.5, 1.0, smoothstep(-0.02, 0.09, vL.y));
  if (vLN.z > 0.9 && vSort == 1) { // the face with the cutting
    vec2 f = vL.xy; float r = length(f - vec2(0.0, 0.535)), ring = 1.0 - smoothstep(0.0025, 0.0045, abs(r - 0.034));
    float cross_ = step(r, 0.024) * max(step(abs(f.x), 0.0042), step(abs(f.y - 0.537), 0.0042));
    float cut = max(max(ring, cross_), max(max(word(f, 0.468, 0.026, 0.10 + 0.04 * h2, vSeed), word(f, 0.430, 0.022, 0.07 + 0.05 * h3, vSeed)), max(max(word(f, 0.388, 0.017, 0.06 + 0.04 * h1, vSeed), word(f, 0.335, 0.017, 0.11, vSeed)), word(f, 0.302, 0.017, 0.05 + 0.04 * h2, vSeed))));
    float soft = smoothstep(0.0016, 0.0050, fwidth(f.x)), area = step(abs(f.x), 0.11) * step(0.29, f.y) * step(f.y, 0.57);
    c *= 1.0 - mix(0.40 * cut, 0.07 * area, soft); }
}`;
