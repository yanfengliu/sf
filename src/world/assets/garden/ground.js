// What lies under the plants: bark mulch and bare soil on uneven ground, fallen leaves, and mown lawn.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { BLADE, Veg } from './veg.js';
import { GOLD, TAU, add, area, clamp, edge, frame, lerp, norm, rng, smooth } from './math.js';

// Outline cut along a square grid: whole squares inside, clipped pieces along the edge. Two neighbours cut the same line at the same point, so there are no cracks. heightAt is asked five times per corner, about 25 times per square metre.
export function sheetOver(outline, heightAt, { lift = 0.02, step = 0.5, sink = 0.01, rim = 0.06, loose = false } = {}) {
  const V = [], T = [], ids = new Map(), id = (x, z) => { const k = Math.round(x * 1024) * 67108864 + Math.round(z * 1024); let i = ids.get(k); if (i === undefined) { i = V.length; V.push([x, z]); ids.set(k, i); } return i; };
  const cut = (p, q, v, s) => { const o = []; for (let i = 0, n = p.length; i < n; i++) { const a = p[i], b = p[(i + 1) % n], u = (a[q] - v) * s, w = (b[q] - v) * s; if (u >= 0) o.push(a); if (u * w < 0) { const t = u / (u - w), c = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; c[q] = v; o.push(c); } } return o; }, turn = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  const span = (p, q) => { let l = Infinity, h = -Infinity; for (const c of p) { l = Math.min(l, c[q]); h = Math.max(h, c[q]); } return [Math.floor(l / step), Math.ceil(h / step)]; }, side = area(outline) > 0 ? 1 : -1, [j0, j1] = span(outline, 1);
  for (let j = j0; j < j1; j++) { const row = cut(cut(outline, 1, j * step, 1), 1, (j + 1) * step, -1); if (row.length < 3) continue; const [i0, i1] = span(row, 0); for (let i = i0; i < i1; i++) {
    const c = cut(cut(row, 0, i * step, 1), 0, (i + 1) * step, -1).filter((p, k, l) => { const q = l[(k + 1) % l.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-3; }), n = c.length; if (n < 3) continue; const r = c.map(p => id(p[0], p[1])); let round = true; for (let k = 0; k < n && round; k++) round = turn(c[k], c[(k + 1) % n], c[(k + 2) % n]) * side > -1e-7;
    if (round) for (let k = 1; k + 1 < n; k++) T.push(r[0], r[k], r[k + 1]); else for (const t of THREE.ShapeUtils.triangulateShape(c.map(p => new THREE.Vector2(p[0], p[1])), [])) T.push(r[t[0]], r[t[1]], r[t[2]]); } }
  const n = V.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), E = new Float32Array(n).fill(1), e = 0.12, whole = x => Math.abs(x / step - Math.round(x / step)) < 1e-9; // corners of the grid lie inside, every other point on the outline
  V.forEach(([x, z], i) => { const d = !whole(x) || !whole(z) ? 0 : loose ? Math.max(0, edge(outline, x, z).d) : 1; if (loose) E[i] = d; P[i * 3] = x; P[i * 3 + 1] = heightAt(x, z) + lift - (lift + sink) * (loose ? 0.3 : 1) * smooth(rim, 0, d); P[i * 3 + 2] = z; const gx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e), gz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); N[i * 3] = -gx / l; N[i * 3 + 1] = 1 / l; N[i * 3 + 2] = -gz / l; });
  const I = []; for (let t = 0; t < T.length; t += 3) { const a = T[t], b = T[t + 1], c = T[t + 2], up = (V[b][1] - V[a][1]) * (V[c][0] - V[a][0]) - (V[b][0] - V[a][0]) * (V[c][1] - V[a][1]); if (up > 1e-7) I.push(a, b, c); else if (up < -1e-7) I.push(a, c, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aE', new THREE.BufferAttribute(E, 1)); g.setIndex(new THREE.BufferAttribute(new (n > 65535 ? Uint32Array : Uint16Array)(I), 1)); g.computeBoundingSphere(); return g;
}
const MESH = `in vec3 position; in vec3 normal; in float aE; out float vE; void main() { vE = aE; emit(position, position, normal); }`;
export function mulchMaterial(sheet) {
  return gMaterial({ name: 'mulch', vert: MESH, uniforms: { tA: { value: sheet.mulch.alb }, tN: { value: sheet.mulch.nor } }, frag: /* glsl */`uniform sampler2D tA, tN; in float vE;
void main() { // two turned copies of the bark, traded by height; bare soil where the mulch has thinned out
  vec2 p = vWorld.xz; if (vE < 0.02 + 0.13 * (0.65 * vnoise(p * 8.0) + 0.35 * vnoise(p * 29.0))) discard; vec2 q = p * 1.16, q2 = vec2(p.x * 0.80 - p.y * 0.60, p.x * 0.60 + p.y * 0.80) * 0.97 + 0.31; vec4 a = texture(tA, q, uMipBias), b = texture(tA, q2, uMipBias), n1 = texture(tN, q, uMipBias), n2 = texture(tN, q2, uMipBias); vec2 t2 = n2.xy * 2.0 - 1.0; t2 = vec2(t2.x * 0.80 + t2.y * 0.60, -t2.x * 0.60 + t2.y * 0.80);
  float w = smoothstep(-0.12, 0.12, fbm(p * 1.3) - 0.5 + 0.6 * (a.a - b.a)); vec3 c = mix(b.rgb * b.rgb, a.rgb * a.rgb, w); vec2 t = mix(t2, n1.xy * 2.0 - 1.0, w); float ao = mix(n2.a, n1.a, w), h = mix(b.a, a.a, w);
  float m = fbm(p * 0.55 + 11.0), fine = vnoise(p * 60.0) * 0.6 + vnoise(p * 170.0) * 0.4, bare = 0.85 * smoothstep(0.56, 0.70, m + 0.45 * (0.5 - h)); vec4 cr = texture(tA, p * 3.7 + 0.21, uMipBias); vec3 soil = vec3(0.066, 0.048, 0.033) * (0.45 + 0.35 * fine + 2.6 * lum(cr.rgb * cr.rgb) / 0.09 * 0.18); c = mix(c * 0.92, soil, bare); t = mix(t, (texture(tN, p * 3.7 + 0.21, uMipBias).xy * 2.0 - 1.0) * 0.8 + vec2(vnoise(p * 48.0) - 0.5, vnoise(p * 48.0 + 19.0) - 0.5) * 0.4, bare); ao = mix(ao, 0.75 + 0.25 * fine, bare); c *= 0.80 + 0.36 * vnoise(p * 2.1);
  writeG(c, perturb(normalize(vN), vWorld, p, vec3(t * 0.9, sqrt(max(0.05, 1.0 - dot(t, t))))), 0.95, 0.0, 0.0, 0.0, ao); }` });
}
// Mown grass from a distance: mottled, with clippings, worn spots and a nap that catches the light. Blade patches stand on it near the camera.
export function lawnMaterial() {
  return gMaterial({ name: 'lawn', vert: MESH, frag: /* glsl */`
in float vE; void main() { vec2 p = vWorld.xz; float px = length(fwidth(p)), near = sat(1.0 - px * 45.0), big = fbm(p * 0.35 + 3.0), mid = fbm(p * 1.9), s = mix(0.5, vnoise(vec2(p.x * 150.0 + 3.0 * vnoise(p * 30.0), p.y * 26.0)) * 0.5 + vnoise(vec2(p.x * 31.0, p.y * 170.0)) * 0.5, near), dry = smoothstep(0.52, 0.80, big * 0.6 + mid * 0.5);
  vec3 c = mix(vec3(0.052, 0.079, 0.018), vec3(0.090, 0.108, 0.027), 0.35 * big + 0.5 * mid + 0.3 * (s - 0.5)); c = mix(c, vec3(0.135, 0.118, 0.052), dry * 0.45); c *= 0.62 + 0.62 * s; c = mix(c, vec3(0.058, 0.052, 0.024) * (0.5 + s), 0.55 * near); vec3 N = normalize(vN + vec3(vnoise(p * 40.0) - 0.5, 0.0, vnoise(p * 40.0 + 9.0) - 0.5) * 0.35);
  writeG(c, N, 0.95, 0.5, ${FLAG.FOLIAGE}.0, 0.30, 0.86 - 0.3 * near); }` });
}
export const LAWN = 0.5; // side of the largest patch of blades; halves and quarters fill in along the edges
export function lawnPatch(A, side = LAWN, seed = 81) {
  const make = (n, w) => { const g = new Veg(n * 4), r = rng(seed); for (let i = 0; i < n; i++) { const x = ((i * 0.7548776662 + 0.1) % 1 - 0.5) * side * 1.02, z = ((i * 0.5698402910 + 0.7) % 1 - 0.5) * side * 1.02, a = r() * TAU, h = 0.026 + 0.020 * r() + (r() < 0.05 ? 0.018 : 0), lean = 0.15 + 0.65 * r(), o = [Math.cos(a), 0, Math.sin(a)], s = [-o[2] * w / 2, 0, o[0] * w / 2], top = [x + o[0] * h * lean, h, z + o[2] * h * lean], N = norm([-o[0] * 0.5, 0.9, -o[2] * 0.5]), hue = r() < 0.04 ? 0.90 : 0.25 + 0.60 * r(), ph = r(), uv = (u, v) => A.uv('st0', u, v), b = g.n;
    g.vert([x - s[0], 0, z - s[2]], N, ...uv(-0.05, -0.3), BLADE, 0.42, 0, ph, hue); g.vert([x + s[0], 0, z + s[2]], N, ...uv(0.05, -0.3), BLADE, 0.42, 0, ph, hue); g.vert([top[0] + s[0] * 0.45, top[1], top[2] + s[2] * 0.45], N, ...uv(0.05, 0.1), BLADE, 1, 0.12, ph, hue); g.vert([top[0] - s[0] * 0.45, top[1], top[2] - s[2] * 0.45], N, ...uv(-0.05, 0.1), BLADE, 1, 0.12, ph, hue); g.quad(b, b + 1, b + 2, b + 3); } return g; };
  const k = side * side / LAWN / LAWN; return [make(Math.round(1700 * k), 0.0040), make(Math.round(460 * k), 0.0085)];
}
// A handful of fallen leaves over a square metre: curled, on edge, some upside down.
export function litter(A, seed = 83, n = 15) {
  const g = new Veg(n * 9), r = rng(seed); for (let i = 0; i < n; i++) { const L = 0.045 + 0.065 * r(), up = norm([(r() - 0.5) * 1.1, 1, (r() - 0.5) * 1.1]), a = r() * TAU, m = frame([(r() - 0.5) * 1.05, 0.006 + 0.012 * r(), (r() - 0.5) * 1.05], [Math.cos(a), 0, Math.sin(a)], up, L), cell = 'dr' + Math.floor(r() * 4), b = g.n, curl = 0.25 + 0.75 * r(), bend = (r() - 0.35) * 1.2, hue = 0.3 + 0.4 * r();
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const u = k - 1, v = j / 2, z = curl * u * u * 0.22 + bend * (v - 0.5) * (v - 0.5), p = [u * 0.27, v - 0.5, z]; g.vert([m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9], Math.max(0.003, m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10]), m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]], norm([m[6] - m[0] * u * curl * 0.8, m[7] - m[1] * u * curl * 0.8, m[8] - m[2] * u * curl * 0.8]), ...A.uv(cell, u * 0.28, -0.47 + v * 0.94), BLADE, 0.9, 0, 0.5, hue); } for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) { const q = b + j * 3 + k; g.quad(q, q + 1, q + 4, q + 3); } } return g;
}
