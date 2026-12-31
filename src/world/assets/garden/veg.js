// Geometry and material for garden plants. Same vertex layout, wind and shadow behaviour as foliage.js, with more kinds of surface.
import * as THREE from 'three';
import { FLAG } from '../../../engine/materials.js';
import { COPIES } from '../../../engine/batch.js';
import { copied } from '../../assets.js';
import { WIND } from '../../foliage.js';
import { TAU, clamp, cross, norm } from './math.js';

// Third uv component. CARD: a photograph of several leaves, shaded with the outward normal of the plant. BLADE and PETAL carry their own normals. DOME: petals wrapped on a flower head.
// PATCH: leaves and flowers in one photograph, for the far level. BODY: the inside of a clipped hedge, textured in world space.
export const STEM = 0, CARD = 1, BLADE = 2, PETAL = 3, DOME = 4, PATCH = 5, BODY = 6;

// Growing typed arrays: position, normal, uv + kind, data (occlusion, sway weight, phase, hue).
export class Veg {
  constructor(v = 1024) { this.P = new Float32Array(v * 3); this.N = new Float32Array(v * 3); this.U = new Float32Array(v * 3); this.D = new Float32Array(v * 4); this.I = new Uint32Array(v * 6); this.n = 0; this.ni = 0; }
  get tris() { return this.ni / 3; }
  need(v, i) { if ((this.n + v) * 4 <= this.D.length && (this.n + v) * 3 <= this.P.length && this.ni + i <= this.I.length) return; const grow = (a, n) => { if (n <= a.length) return a; const b = new a.constructor(Math.max(n, a.length * 2)); b.set(a); return b; }; const n = this.n + v; this.P = grow(this.P, n * 3); this.N = grow(this.N, n * 3); this.U = grow(this.U, n * 3); this.D = grow(this.D, n * 4); this.I = grow(this.I, this.ni + i); }
  vert(p, n, u, v, k, ao = 1, sway = 0, phase = 0.5, hue = 0.5) { this.need(1, 0); const i = this.n++, a = i * 3, d = i * 4; this.P[a] = p[0]; this.P[a + 1] = p[1]; this.P[a + 2] = p[2]; this.N[a] = n[0]; this.N[a + 1] = n[1]; this.N[a + 2] = n[2]; this.U[a] = u; this.U[a + 1] = v; this.U[a + 2] = k; this.D[d] = ao; this.D[d + 1] = sway; this.D[d + 2] = phase; this.D[d + 3] = hue; return i; }
  tri(a, b, c) { this.need(0, 3); this.I[this.ni++] = a; this.I[this.ni++] = b; this.I[this.ni++] = c; }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // Copy a piece through an affine map. sway: weight at the foot, flex: how much of the piece's own tip weight is added. hue replaces the piece's hue unless spread is given.
  add(o, m, { ao = 1, sway = 0, flex = 1, phase = 0.5, hue = 0.5, spread = 0, crown = null, soft = 0 } = {}) {
    this.need(o.n, o.ni); const { P, N, U, D, I } = this, b = this.n, s = 1 / (Math.hypot(m[0], m[1], m[2]) || 1), k = crown ? soft : 0, q = 1 - k;
    for (let i = 0; i < o.n; i++) {
      const a = i * 3, c = (b + i) * 3, d = i * 4, e = (b + i) * 4, x = o.P[a], y = o.P[a + 1], z = o.P[a + 2], u = o.N[a], v = o.N[a + 1], w = o.N[a + 2];
      P[c] = m[0] * x + m[3] * y + m[6] * z + m[9]; P[c + 1] = m[1] * x + m[4] * y + m[7] * z + m[10]; P[c + 2] = m[2] * x + m[5] * y + m[8] * z + m[11];
      let nx = (m[0] * u + m[3] * v + m[6] * w) * s, ny = (m[1] * u + m[4] * v + m[7] * w) * s, nz = (m[2] * u + m[5] * v + m[8] * w) * s; if (k) { nx = nx * q + crown[0] * k; ny = ny * q + crown[1] * k; nz = nz * q + crown[2] * k; } const l = Math.hypot(nx, ny, nz) || 1; N[c] = nx / l; N[c + 1] = ny / l; N[c + 2] = nz / l;
      U[c] = o.U[a]; U[c + 1] = o.U[a + 1]; U[c + 2] = o.U[a + 2]; D[e] = o.D[d] * ao; D[e + 1] = sway + o.D[d + 1] * flex; D[e + 2] = phase; D[e + 3] = hue + (o.D[d + 3] - 0.5) * spread;
    }
    let j = this.ni; for (let i = 0; i < o.ni; i++) I[j++] = o.I[i] + b; this.ni = j; this.n += o.n; return this;
  }
  // Tapered stem. hue picks between the two stem colours of the material.
  limb(path, r0, r1, seg = 4, { ao = 1, ao1 = ao, sway = 0, sway1 = sway, phase = 0.5, hue = 0.5, hue1 = hue } = {}) {
    let ref = [0.13, 0.05, 1], prev = -1; const n = path.length; for (let i = 0; i < n; i++) { const p = path[i], a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let x = cross(t, ref); if (Math.hypot(...x) < 1e-3) x = cross(t, [1, 0, 0]); x = norm(x); const y = cross(x, t); ref = [-y[0], -y[1], -y[2]]; const f = i / (n - 1), r = r0 + (r1 - r0) * f, first = this.n; for (let k = 0; k <= seg; k++) { const w = k / seg * TAU, c = Math.cos(w), s = Math.sin(w), d = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s]; this.vert([p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r], d, k / seg, f, STEM, ao + (ao1 - ao) * f, sway + (sway1 - sway) * f, phase, hue + (hue1 - hue) * f); } if (prev >= 0) for (let k = 0; k < seg; k++) this.quad(prev + k, first + k, first + k + 1, prev + k + 1); prev = first; } return this;
  }
  // Photograph on a slightly bent card. m places a unit square: x across, y up from the foot, z towards the viewer. crown: outward normal for soft shading.
  card(rect, m, { w = 1, h = 1, nx = 1, ny = 1, bend = 0.12, foot = 0.5, crown = [0, 1, 0], kind = CARD, ao = 1, ao0 = ao, sway = 0.4, sway0 = sway, phase = 0.5, hue = 0.5, flip = false, own = false } = {}) {
    const b = this.n, f = own ? norm([m[6], m[7], m[8]]) : crown; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, x = (u - 0.5) * w, y = (v - foot) * h, z = -bend * w * (2 * (u - 0.5) * (u - 0.5) + 0.5 * (v - foot) * (v - foot) * 2); this.vert([m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]], f, rect[0] + (rect[2] - rect[0]) * (flip ? 1 - u : u), rect[1] + (rect[3] - rect[1]) * v, kind, ao0 + (ao - ao0) * v, sway0 + (sway - sway0) * v, phase, hue); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; this.quad(a, a + 1, a + nx + 2, a + nx + 1); } return this;
  }
  // Smooth normals from the triangles themselves, for pieces modelled point by point.
  shade() { const { P, N, I } = this; N.fill(0, 0, this.n * 3); for (let t = 0; t < this.ni; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { N[i] += x; N[i + 1] += y; N[i + 2] += z; } } for (let i = 0; i < this.n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return this; }
  build() { return this.geo ??= this.make(); }
  make() {
    const g = new THREE.BufferGeometry(), n = this.n, nn = new Int8Array(n * 4), dd = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) nn[i * 4 + k] = Math.round(this.N[i * 3 + k] * 127); for (let k = 0; k < 4; k++) dd[i * 4 + k] = Math.round(clamp(this.D[i * 4 + k]) * 255); }
    g.setAttribute('position', new THREE.BufferAttribute(this.P.slice(0, n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(this.U.slice(0, n * 3), 3)); g.setAttribute('aData', new THREE.BufferAttribute(dd, 4, true)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? this.I.slice(0, this.ni) : Uint16Array.from(this.I.subarray(0, this.ni)), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

// How near the lens the leaves and stems of hydrangeas are left to small/foliage.js: all of them up to x metres, none from y on, and up to z they throw no shade here. 0: that is not open.
export const nearer = { value: new THREE.Vector3() };
// Heads that are drawn elsewhere and leaves and stems that are out of the way, see small/blooms.js and small/foliage.js: one small table for all materials of the garden, which goes to the graphics card only when something in it has changed.
// begin(); put(p, r, phase, f, leaf) for each: where it rests and how far its corners reach, its phase as the mesh carries it, how far the finer one has come (0 to 1), 0 for a head and 1 for a leaf or a stem; end()
export const AWAY = 64, away = {
  n: { value: 0 }, map: { value: new THREE.DataTexture(new Float32Array(AWAY * 8), AWAY, 2, THREE.RGBAFormat, THREE.FloatType) }, at: 0, new: true,
  begin() { this.at = 0; }, end() { this.n.value = this.at; if (this.new) this.map.value.needsUpdate = true; this.new = false; },
  put(p, r, phase, f, leaf) { if (this.at >= AWAY) return; const T = this.map.value.image.data, o = this.at++ * 4, set = (i, x) => { x = Math.fround(x); if (T[i] !== x) { T[i] = x; this.new = true; } }; for (let k = 0; k < 3; k++) set(o + k, p[k]); set(o + 3, r * r); set(AWAY * 4 + o, phase); set(AWAY * 4 + o + 1, f); set(AWAY * 4 + o + 2, leaf); },
};
away.end();
const VERT = /* glsl */`
#ifdef SHADOW
#define ELSEWHERE 0.5
#else
#define ELSEWHERE 0.999
#endif
in vec3 position; in vec4 normal; in vec3 aUv; in vec4 aData; ${COPIES} uniform vec4 uV; uniform highp sampler2D tAway; uniform int uAways; ${WIND}
out vec3 vUv; flat out float vFade;
#ifndef SHADOW
out vec4 vD; out float vOut; flat out vec4 vI;
#else
out float vNear;
#endif
// Hedge bodies, soil and climbing stems are built where they stand and have no root of their own: height must not make them lean.
void main() {
  copyIn(); vFade = iTint.a; vUv = aUv; mat3 M = mat3(instanceMatrix); vec3 w = (instanceMatrix * vec4(position, 1.0)).xyz, root = instanceMatrix[3].xyz; vec3 N = normalize(mat3(cross(M[1], M[2]), cross(M[2], M[0]), cross(M[0], M[1])) * normal.xyz);
  float leaf = aUv.z < 0.5 ? 0.0 : aUv.z < 2.5 ? 1.0 : abs(aUv.z - 5.0) < 0.5 ? 0.35 : 0.0, h = dot(root, root) < 1e-6 ? 0.0 : max(0.0, w.y - root.y) * uV.x, wt = aData.y * uV.x; vec3 now = w + windAt(w, root, wt, aData.z, leaf, h, uTime);
#ifndef SHADOW
  vD = aData; vI = vec4(iTint.rgb, hash12(floor(root.xz * 5.0) + 3.0)); emit(now, w + windAt(w, root, wt, aData.z, leaf, h, uPrevTime), N);
#else
  emit(now, now, N); vNear = aUv.z < 0.5 || abs(aUv.z - 2.0) < 0.5 ? distance(now, uCam) : 1e6;
#endif
  // A head that small/blooms.js draws with all its petals goes from here: the finer one comes in the pixels this one leaves. A stem is longer than the place it is taken from, so there every pixel decides.
  float out1 = 0.0;
  if (uAways > 0 && aUv.z < 4.5 && abs(aUv.z - 1.0) > 0.4) for (int i = 0; i < uAways; i++) { vec4 at = texelFetch(tAway, ivec2(i, 0), 0); vec3 q = w - at.xyz; if (dot(q, q) >= at.w) continue; vec3 by = texelFetch(tAway, ivec2(i, 1), 0).xyz; if (abs(aData.z - by.x) < 0.002 && (by.z > 0.5) == (aUv.z < 2.5)) { if (by.z > 0.5) out1 = 1.0; else { vFade = -by.y; if (by.y > ELSEWHERE) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); } } }
#ifndef SHADOW
  vOut = out1;
#else
  if (out1 > 0.5) vNear = -1.0;
#endif
}`;
export const YOUNG = 0.955; // ages above this mean a head that has just opened
// How the petals of every flower take their colour and the light: also for the heads that small/blooms.js draws petal by petal.
export const BLOOM = /* glsl */`
// The colour of one head on a bush: a little lighter, darker, redder than the next, and where the soil changes some run from pink over to purple. phase: the shoot's own number.
vec3 ofHead(vec3 t, float phase, float soil) {
  vec3 j = fract(vec3(phase * 7.13, phase * 13.7, phase * 29.1)) - 0.5; float top = max(t.r, max(t.g, t.b)), rich = smoothstep(0.35, 0.75, 1.0 - min(t.r, min(t.g, t.b)) / max(top, 0.01)), p = 0.5 * (t.r + t.b);
  t = mix(t, vec3(p * 0.93, min(t.g + 0.03, 0.6 * p), p * 1.06), soil * rich * smoothstep(0.30, 1.0, fract(phase * 5.3 + 0.17))); return t * (1.0 + vec3(0.24 * j.x, 0.03 - 0.16 * abs(j.y), 0.26 * j.z));
}
// Late-season flower colour. t: the plant's fresh colour, age 0..1, r: this floret, rim: how close to the petal's edge.
vec3 bloom(vec3 t, float age, float r, float rim) {
  if (age > ${YOUNG.toFixed(3)}) return mix(mix(vec3(0.30, 0.40, 0.115), vec3(0.50, 0.54, 0.24), sat(r)), t, 0.10 + 0.22 * r + 0.30 * rim); // just opened: small, greenish, the colour comes in from the edges
  float g = sat(age + (r - 0.5) * 0.36 * smoothstep(0.06, 0.45, age)), l = lum(t); vec3 dusty = mix(vec3(l * 0.95 + 0.04), t, 0.62) * vec3(0.93, 0.84, 0.76), green = mix(vec3(0.37, 0.355, 0.145), t, 0.25), paper = mix(vec3(0.30, 0.205, 0.120), t, 0.12);
  vec3 c = mix(t, dusty, smoothstep(0.12, 0.42, g)); c = mix(c, mix(dusty * 0.86, green, 0.85 * smoothstep(0.20, 0.85, r)), smoothstep(0.36, 0.60, g)); /* one flower a little ahead of the other, but no two colours side by side: that looks like confetti from near */ c = mix(c, paper * (0.75 + 0.5 * r), smoothstep(0.62, 0.90, g)); return mix(c, paper * 0.62, rim * smoothstep(0.22, 0.60, g) * 0.75);
}
`;
export const PETALS = BLOOM + /* glsl */`
// Petals are thin and packed: turn the normal so the shaded side still glows, without the green cast that leaf translucency has.
vec3 face(vec3 N);
vec3 thin(vec3 N) { float s = dot(N, uSunDir), k = s > 0.0 ? 0.14 + 0.86 * s : 0.14 - 0.28 * s; vec3 T = N - uSunDir * s; return normalize(T * (sqrt(max(0.0, 1.0 - k * k)) / max(length(T), 1e-3)) + uSunDir * k); }
// Petals out of the sun are lit by their neighbours: that light has passed through or off petals, so it is warmer and deeper in colour than the sky, and pale petals pass on more of it.
#ifndef MARK
#define MARK 0.0, 0.0
#endif
#ifndef ROUGH
#define ROUGH 0.84
#endif
void petals(vec3 c, vec3 N, float ao) { float s = dot(N, uSunDir), lit = smoothstep(-0.10, 0.70, s) * smoothstep(0.20, 0.80, ao); float top = max(max(c.r, max(c.g, c.b)), 0.05), warm = smoothstep(-0.15, 0.25, (c.r - c.b) / top); vec3 full = c * mix(vec3(1.0), c / top, 0.48 * (1.0 - smoothstep(0.45, 0.80, 1.0 - min(c.r, min(c.g, c.b)) / top))) * 0.95; /* in full light the sun goes through the colour twice, in and out, so pale petals stay lilac or pink */ vec3 deep = min(c * mix(vec3(1.0), c / top, 0.30 * warm) * vec3(1.0, 1.0 - 0.20 * mix(0.25, 1.0, warm) * smoothstep(0.02, 0.22, (c.b - c.g) / top), 1.0 + 0.06 * warm) * mix(vec3(0.97, 0.95, 0.92), vec3(1.25, 1.06, 0.92), smoothstep(0.22, -0.12, s)), vec3(0.93)); float open = min(1.0, ao / (1.0 - 0.8 * lum(c) * (1.0 - ao)) + 0.16 * (1.0 - ao)); writeG(mix(deep, full, lit), face(thin(N)), ROUGH, 0.0, MARK, open); }
// Soft plant normals can end up pointing away from the eye, where the lighting would see a mirror-like edge. Keep them on this side.
vec3 face(vec3 N) { vec3 V = normalize(uCam - vWorld); float d = dot(N, V); return d < 0.25 ? normalize(N + V * (0.25 - d)) : N; }
`;
const FRAG = /* glsl */`
in vec3 vUv; in vec4 vD; in float vOut; flat in vec4 vI; flat in float vFade; uniform sampler2D tAlb, tNor, tSkinA, tSkinN, tTwigA, tTwigN; uniform vec3 uStemA, uStemB; uniform vec4 uP, uV; uniform vec3 uLook; uniform vec3 uNear; uniform float uLens; // uV: wind, tinted, age of flowers in far photographs, mass. uLook: how far the leaves of the plants that turn yellow have got, strength of patches along a hedge, how far the heads of one bush drift from pink to purple
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
${PETALS}vec3 leafTint(vec3 c, float hue, float plant) { // most leaves drift between blue and yellow green, the last tenth have turned
  float d = min(hue / 0.88, 1.0) * 2.0 - 1.0, p = plant * 2.0 - 1.0, t0 = 0.88 - uLook.x * smoothstep(0.50, 1.0, plant), turn = sat((hue - t0) / (1.0 - t0)); c *= vec3(1.0 + (0.85 * d + 0.55 * p) * uP.z, 1.0 + (0.35 * d + 0.20 * p) * uP.z, 1.0 - (0.35 * d + 0.25 * p) * uP.z);
  return turn > 0.0 ? mix(c, lum(c) * mix(vec3(2.35, 1.90, 0.26), vec3(1.75, 0.84, 0.32), turn), smoothstep(0.0, 0.35, turn) * 0.85) : c;
}
vec3 patchy(vec3 c) { float k = 1.2 * vnoise(vWorld.xz * 0.45 + 5.0) + 0.8 * vnoise(vWorld.xz * 1.4 + 17.0) - 1.0; return c * (1.0 + uLook.y * k * vec3(1.15, 1.0, 0.65)); }
// How much one pixel averages many leaves at all angles: the lighting pass softens and scatters more as this grows.
float crowd() { return uV.w * mix(0.30, 0.85, smoothstep(2.0, 40.0, distance(uCam, vWorld))); }
// Looking towards the sun, the lighting pass gives even the roughest surface the sheen of a flat sheet at a grazing angle, which turns a clipped face white. A crowd of leaves has no such sheen: turn it out of the sun as that grows.
vec3 calm(vec3 N, float k) { vec3 V = normalize(uCam - vWorld); float nl = dot(N, uSunDir), s = k * smoothstep(0.02, 0.20, pow(1.0 - sat(dot(V, normalize(V + uSunDir))), 5.0)); return nl > 0.0 ? normalize(N - uSunDir * nl * 0.88 * s) : N; }
// What lies between leaves near the eye stands in their shade: turn it out of the sun, towards the viewer.
vec3 shy(vec3 N, float k) { vec3 V = normalize(uCam - vWorld); return normalize(mix(N, normalize(V - uSunDir * dot(V, uSunDir) + N * 0.02) - uSunDir * 0.12, k)); }
const vec3 LIFT = vec3(2.36, 2.13, 2.9); // leaves of low plants, set by the overcast drone photograph of the crooked block: the lighting pass takes the shine off a leaf's colour first, and these leaves are photographed darker than the trees' are
void main() {
  float n = dn(uFrameNo); if (vOut > 0.5 || vFade < 0.999 && (vFade > 0.0 ? n > vFade : n < -vFade) || (uMacro.w < 0.5 && n > smoothstep(0.15, 0.6, distance(vWorld, uCam) * uLens))) discard; int k = int(vUv.z + 0.5); if (uNear.y > 0.0 && (k == 0 || k == 2) && n < 1.0 - smoothstep(uNear.x, uNear.y, distance(vWorld, uCam))) discard;
  if (k == 0) { float g = vnoise(vec2(vUv.x * 9.0, vUv.y * 23.0 + vD.z * 40.0)); writeG(mix(uStemA, uStemB, vD.w) * (0.72 + 0.5 * g), normalize(vN), 0.78, 0.0, 0.0, 0.0, vD.x); return; }
  if (k == 6) { // the body of a clipped hedge under its sprigs. Two copies of the skin, turned and shifted against each other, so it never repeats; worn through to twigs where the data says so
    vec2 q = vUv.xy * 3.1, q2 = vec2(-q.y, q.x) * 0.91 + 0.37, qt = vUv.xy * 1.9; vec4 s1 = texture(tSkinA, q, uMipBias), s2 = texture(tSkinA, q2, uMipBias), n1 = texture(tSkinN, q, uMipBias), n2 = texture(tSkinN, q2, uMipBias); n2.xy = vec2(n2.y, 1.0 - n2.x);
    float w = smoothstep(-0.10, 0.10, vnoise(vUv.xy * 2.1 + 7.0) - 0.5 + 0.4 * (s1.a - s2.a)), h = mix(s2.a, s1.a, w); vec3 c = mix(s2.rgb * s2.rgb, s1.rgb * s1.rgb, w); vec4 nn = mix(n2, n1, w); c = patchy(leafTint(c, 0.12 + 0.66 * vnoise3(vWorld * 1.7), vI.w)) * mix(vec3(1.0), vec3(1.58, 1.46, 1.05), vD.z) * mix(0.50, 1.14, smoothstep(0.25, 0.92, h));
    vec4 ta = texture(tTwigA, qt, uMipBias), tn = texture(tTwigN, qt, uMipBias); float b = smoothstep(0.30, 0.62, vD.w + 0.42 * (ta.a - h)); c = mix(c * vI.rgb, ta.rgb * ta.rgb, b); nn = mix(nn, tn, b); vec2 t = (nn.xy * 2.0 - 1.0) * 1.35; vec3 g = normalize(vN); if (!gl_FrontFacing) g = -g;
    float far = distance(uCam, vWorld), close = 1.0 - smoothstep(1.0, 4.5, far), gap = close * (1.0 - smoothstep(0.70, 1.0, h + 0.12 * b)), under = mix(0.74, 1.0, smoothstep(3.4, 5.5, far)); c *= mix(1.0, 1.16, smoothstep(3.4, 9.0, far) * (1.0 - b)); // near the camera sprigs stand over it and take the light; at arm's length only its highest leaves still catch the sun
    writeG(c * LIFT * mix(under, 1.0, 0.45), shy(calm(face(normalize(mix(perturb(g, fromCam(), vUv.xy, vec3(t, sqrt(max(0.05, 1.0 - dot(t, t))))), g, 0.25))), 1.0), gap), 0.97, crowd(), ${FLAG.FOLIAGE}.0, 0.22 * (1.0 - b) * (1.0 - gap), vD.x * nn.a * under * (1.0 - 0.35 * gap)); return; }
  vec4 a = texture(tAlb, vUv.xy, uMipBias), m = texture(tNor, vUv.xy, uMipBias); float al = a.a, w = max(fwidth(al), 1e-3); al = sat((al - 0.5) / w + 0.5); if (al < 0.06 + 0.88 * n) discard;
  bool own = k >= 2 && k <= 4; float s = gl_FrontFacing ? 1.0 : -1.0; vec3 B = own ? normalize(vN) * s : normalize(cross(dFdx(fromCam()), dFdy(fromCam()))); if (!own && dot(B, uCam - vWorld) < 0.0) B = -B;
  vec2 t = (m.xy * 2.0 - 1.0) * s; if (k == 2) t *= 1.35; vec3 N = perturb(B, fromCam(), vUv.xy, vec3(t, sqrt(max(0.05, 1.0 - dot(t, t))))), c = a.rgb * a.rgb; float ao = vD.x * m.w;
  if (k == 3 || k == 4) { float q = vD.w * 63.75 + 0.03, r = k == 3 ? fract(q) * 1.3 : vnoise(vUv.xy * 420.0 + vD.z * 90.0), age = k == 3 ? floor(q) / 63.0 : vD.w; if (uLook.z > 0.0) { float l = lum(vI.rgb), pale = smoothstep(0.15, 0.55, l), back = 1.0 - smoothstep(0.38, 0.60, vD.x); if (k == 4) { c *= mix(mix(0.27 + 0.42 * l, 1.0, smoothstep(0.30, 0.80, vD.x)), 1.15, pale * back); ao = max(ao, 0.66 * pale * back); } else c *= mix(0.52 + 0.34 * l, 1.0, smoothstep(0.22, 0.80, vD.x)); } /* what lies deeper in a head stands in the shade of its flowers, finer than the shadow maps know; pale flowers let more light in, and throw it from one to the other until the gaps between them glow */ petals(c * 1.16 * (0.86 + 0.28 * r) * bloom(ofHead(vI.rgb, vD.z, uLook.z), age, r, m.z), N, ao); return; }
  if (!own) N = normalize(mix(N, normalize(vN), uP.y)); N = face(N); c = uLook.y > 0.0 ? patchy(leafTint(c, vD.w, 0.5)) : leafTint(c, vD.w, vI.w);
  if (k == 5) { // petals hold translucency at 0 in this photograph, so the mask survives mipmapping
    float tx = length(fwidth(vUv.xy)) * 2048.0, q = sat(1.0 - m.z / mix(0.58, 0.80, smoothstep(2.0, 7.0, tx))); vec3 base = vec3(0.066, 0.097, 0.012) * m.w; vec3 pet = max(a.rgb * a.rgb - base * (1.0 - q), 0.0) * smoothstep(0.03, 0.15, q); float r = vnoise(vWorld.xz * 6.0 + vWorld.y * 5.0); c = max(c - pet, 0.0) + pet * 1.16 * bloom(vI.rgb, (0.04 + 0.95 * r * r * r * r) * uV.z, r, 0.0); if (q > n) { petals(c, N, ao); return; } }
  if (!own) N = calm(N, sat(crowd() * 1.6)); c = (uV.y > 0.5 ? c * vI.rgb : c) * LIFT; if (uLook.z > 0.0) c = mix(c * 0.79 + 0.006, c, smoothstep(3.0, 12.0, distance(uCam, vWorld))); /* the same green as the leaves of small/foliage.js where those take over */ writeG(c, N, mix(uP.x, 1.0, smoothstep(3.0, 22.0, distance(uCam, vWorld))), crowd(), ${FLAG.FOLIAGE}.0, m.z * uP.w, ao);
}`;
const SHADE = /* glsl */`in vec3 vUv; in float vNear; uniform vec3 uNear; uniform sampler2D tAlb; out vec4 o; void main() { if (vNear < uNear.z || vUv.z > 0.5 && vUv.z < 5.5 && texture(tAlb, vUv.xy).a < 0.42) discard; o = vec4(1.0); }`;

// stem: two linear colours the limbs run between. hue: how far leaves drift. soft: weight of the outward normal on cards. wind: scale. tinted: the instance colour multiplies the leaves instead of colouring flowers. mass: how far the lighting treats it as a crowd of leaves. turn: how far leaves yellow on the third of the plants that go first. patchy: tone drifting along a hedge or across a lawn instead of from plant to plant. soil: how far the flower heads of one plant drift from pink to purple, as they do where the soil changes. near: small/foliage.js draws the leaves nearest to the lens.
// What stands right in front of the lens dissolves. A film that goes into a flower brings the near plane of its camera closer, and this distance shrinks with it.
export const lens = { value: 1 }, before = cam => { lens.value = Math.max(1, 0.12 / cam.near); };
export function gardenMaterial(sheet, { stem = [[0.075, 0.095, 0.028], [0.13, 0.095, 0.060]], rough = 0.92, soft = 0.40, hue = 0.16, trans = 1, wind = 1, tinted = false, fade = 1, mass = 1, turn = 0, patchy = 0, soil = 0, near = false } = {}) {
  const v = a => new THREE.Vector3(...a); return copied({ name: 'garden', vert: VERT, frag: FRAG, shadowFrag: SHADE, side: THREE.DoubleSide, uniforms: { tAlb: { value: sheet.alb }, tNor: { value: sheet.nor }, tSkinA: { value: sheet.skin.alb }, tSkinN: { value: sheet.skin.nor }, tTwigA: { value: sheet.twig.alb }, tTwigN: { value: sheet.twig.nor }, uStemA: { value: v(stem[0]) }, uStemB: { value: v(stem[1]) }, uP: { value: new THREE.Vector4(rough, soft, hue, trans) }, uV: { value: new THREE.Vector4(wind, tinted ? 1 : 0, fade, mass) }, uLook: { value: new THREE.Vector3(turn, patchy, soil) }, uLens: lens, uNear: near ? nearer : { value: new THREE.Vector3() }, uAways: away.n, tAway: away.map } });
}
// Petal data packs the head's age and the floret's own random number into one byte: 64 ages, 4 shades.
export const petalHue = (age, r) => (Math.min(63, Math.floor(clamp(age) * 63.99)) + Math.floor(clamp(r) * 3.99) * 0.25) / 63.75;
