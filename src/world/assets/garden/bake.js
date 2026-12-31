// Photographs of modelled leaves, petals and sprigs, taken on the GPU at load. Like bakeSheet in foliage.js (same two-texture encoding), with three additions:
// veins, teeth and blemishes are drawn per pixel while the photograph is taken, crevices are darkened from the real depth, and every cell keeps its own coverage in each mip.
// The films exist from the start, blank, so that materials can point at them; the pictures are taken once the Darkroom's shaders have compiled in the background.
import * as THREE from 'three';
import { COMMON, Pass, rt } from '../../../engine/common.js';
import { ID, TAU, mul, put, fan } from './math.js';

// What a surface is while it is being photographed.
export const LEAF = 1, SMOOTH = 2, PETAL = 3, STRAP = 4, PLAIN = 5, PALM = 6, DRY = 7, CHIP = 8;
const STRIDE = 19;

// Collects the geometry of one photograph. Units: the longer side of the cell is 1, the camera looks down -z.
export class Cut {
  constructor() { this.v = new Float32Array(STRIDE * 90000); this.n = 0; this.i = new Uint32Array(480000); this.ni = 0; this.m = ID; this.s = 1; }
  at(m, fn) { const o = this.m, s = this.s; this.m = mul(o, m); this.s = s * Math.hypot(m[0], m[1], m[2]); fn(); this.m = o; this.s = s; return this; }
  move(p, r, s, fn) { return this.at(put(p, r, s), fn); }
  // f(u, v) gives [x, y, z, lateral] for u in -1..1 and v in 0..1. c: linear colour. L: length that turns pattern units into real ones.
  grid(nu, nv, f, { c = [0.2, 0.2, 0.2], k = PLAIN, aux = 0, p1 = 0, p2 = 0, seed = 0, age = 0, L = 1 } = {}) {
    const m = this.m, w = nu + 1, T = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) T.push(f(i / nu * 2 - 1, j / nv));
    const need = (this.n + T.length) * STRIDE; if (need > this.v.length) { const b = new Float32Array(Math.max(need, this.v.length * 2)); b.set(this.v); this.v = b; } if (this.ni + nu * nv * 6 > this.i.length) { const b = new Uint32Array(this.i.length * 2); b.set(this.i); this.i = b; }
    const V = this.v, base = this.n; let o = base * STRIDE;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = T[j * w + i], a = T[j * w + Math.max(0, i - 1)], b = T[j * w + Math.min(nu, i + 1)], d = T[Math.max(0, j - 1) * w + i], e = T[Math.min(nv, j + 1) * w + i];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - d[0], vy = e[1] - d[1], vz = e[2] - d[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * nx + ny * ny + nz * nz < 1e-16) { nx = ny = 0; nz = 1; }
      V[o++] = m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9]; V[o++] = m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10]; V[o++] = m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11]; V[o++] = L * this.s;
      V[o++] = m[0] * nx + m[3] * ny + m[6] * nz; V[o++] = m[1] * nx + m[4] * ny + m[7] * nz; V[o++] = m[2] * nx + m[5] * ny + m[8] * nz;
      V[o++] = c[0]; V[o++] = c[1]; V[o++] = c[2]; V[o++] = age; V[o++] = i / nu * 2 - 1; V[o++] = j / nv; V[o++] = p[3] ?? i / nu * 2 - 1; V[o++] = seed; V[o++] = k; V[o++] = aux; V[o++] = p1; V[o++] = p2;
    }
    this.n += T.length; const I = this.i; let q = this.ni; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * w + i, b = a + 1, c2 = a + w, d = c2 + 1; I[q++] = a; I[q++] = b; I[q++] = d; I[q++] = a; I[q++] = d; I[q++] = c2; } this.ni = q; return this;
  }
  // A leaf or petal: base at the origin, growing along +y, upper face to +z. shape(v) is the half width (0..1) along the blade.
  blade({ L = 1, W = 0.3, shape, nu = 4, nv = 8, fold = 0, droop = 0, curl = 0, wave = 0, bow = 0, ...s }) {
    const Y = [0], Z = [0]; for (let j = 1; j <= nv; j++) { const v = (j - 0.5) / nv, a = droop * v + curl * v * v * v; Y.push(Y[j - 1] + Math.cos(a) * L / nv); Z.push(Z[j - 1] - Math.sin(a) * L / nv); } const sd = (s.seed || 0) * 6.283;
    return this.grid(nu, nv, (u, v) => { const j = Math.round(v * nv), w = Math.max(shape(v), 0.004) * W, x = u * w, a = droop * v, up = fold * Math.abs(x) - bow * x * x / W + wave * L * Math.sin(v * 9 + sd + (u > 0 ? 1.3 : 0)) * u * u; return [x * Math.cos(Math.min(1.2, Math.abs(fold))), Y[j] + Math.sin(a) * up, Z[j] + Math.cos(a) * up, x / L]; }, { ...s, L });
  }
  // Round stem through points, drawn as the half that faces the camera.
  stem(pts, r0, r1, s = {}) { const n = pts.length - 1; return this.grid(2, n, (u, v) => { const j = Math.round(v * n), a = pts[Math.max(0, j - 1)], b = pts[Math.min(n, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, r = r0 + (r1 - r0) * v, x = u * r; return [pts[j][0] + dy / l * x, pts[j][1] - dx / l * x, pts[j][2] + r * (1 - u * u), u]; }, { k: PLAIN, ...s }); }
  bead(p, r, s = {}) { return this.grid(4, 4, (u, v) => { const x = u * 0.98, y = (v * 2 - 1) * 0.98, k = Math.max(Math.abs(x), Math.abs(y)) / (Math.hypot(x, y) || 1), X = x * k, Y = y * k; return [p[0] + X * r, p[1] + Y * r, p[2] + r * Math.sqrt(Math.max(0, 1 - X * X - Y * Y)), u]; }, { k: PLAIN, ...s }); }
  // Four broad sepals around a small bead: one hydrangea floret, facing +z.
  floret(s, rnd, { c = [0.86, 0.86, 0.86], cup = 0.25, heart = [0.62, 0.64, 0.5], nu = 2, nv = 3, n = 4, rim = 1 } = {}) {
    const a0 = rnd() * 6.283; for (let i = 0; i < n; i++) { const t = cup * (0.2 + 1.2 * rnd()) - 0.12, g = 0.86 + 0.2 * rnd(); this.at(fan(a0 + i * TAU / n + (rnd() - 0.5) * 0.25, t, [0, 0, (i & 1) * s * 0.07]), () => this.blade({ L: s * (0.9 + 0.22 * rnd()), W: s * 0.55, shape: SEPAL, nu, nv, bow: 0.35 * (rnd() - 0.2), droop: 0.5 * (rnd() - 0.35), fold: 0.12 * (rnd() - 0.5), c: c.map(x => x * g), k: PETAL, aux: rim, seed: rnd() })); }
    this.bead([0, 0, s * 0.05], s * 0.085, { c: heart });
  }
  geometry() { const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(this.v.subarray(0, this.n * STRIDE), STRIDE), at = (n, c, o) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(b, c, o)); at('position', 4, 0); at('normal', 3, 4); at('aCol', 4, 7); at('aQ', 4, 11); at('aK', 4, 15); g.setIndex(new THREE.BufferAttribute(this.i.subarray(0, this.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10); return g; }
}
export const SEPAL = v => Math.pow(Math.sin(Math.PI * Math.min(1, 0.10 + 0.90 * Math.pow(v, 0.9))), 0.62) * (0.42 + 0.58 * Math.min(1, v * 2.4));

const VS = `precision highp float; in vec4 position; in vec3 normal; in vec4 aCol, aQ, aK; uniform mat4 projectionMatrix, viewMatrix, modelMatrix; out vec3 vN; out vec4 vC, vQ, vK, vP; void main() { vN = normal; vC = aCol; vQ = aQ; vK = aK; vP = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position.xyz, 1.0); }`;
const FS = COMMON + /* glsl */`
out vec4 o; uniform float uWhich; in vec3 vN; in vec4 vC, vQ, vK, vP;
vec3 bump(vec3 n, float h) { vec3 dx = dFdx(vP.xyz), dy = dFdy(vP.xyz), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }
void main() {
  vec3 n = normalize(vN), c = vC.rgb; bool under = n.z < 0.0; if (under) n = -n; int k = int(vK.x + 0.5); float aux = vK.y, u = vQ.x, v = vQ.y, x = vQ.z, sd = vQ.w, au = abs(u), ax = abs(x), side = u < 0.0 ? 0.5 : 0.0, age = vC.a, h = 0.0; vec2 q = vec2(x, v);
  float mott = vnoise(q * 9.0 + sd * 37.0), fine = vnoise(q * 64.0 + sd * 91.0);
  if (k == 1) { // toothed blade with quilted side veins: hydrangea, rose
    float w = ax / max(au, 1e-3), row = v * vK.z + 0.9 * vnoise(vec2(v * vK.z * 0.42 + sd * 31.0, side * 9.0 + 3.0)) + side * 0.7 + sd, saw = fract(row), big = 0.50 + 1.0 * fract(sin((floor(row) + side * 57.0 + sd * 91.0) * 12.9898) * 43758.5453); if (au > 1.0 - vK.w * (0.12 + big * (1.0 - saw)) / max(w, 0.03)) discard;
    float t = (v - ax * (1.25 - 1.2 * ax)) * 8.0 + side * 0.4, f = fract(t), dv = min(f, 1.0 - f) / 8.0, vw = mix(0.0062, 0.0018, sat(ax * 3.4));
    float vein = (1.0 - smoothstep(vw * 0.5, vw * 1.7, dv)) * smoothstep(1.0, 0.82, au), mid = 1.0 - smoothstep(0.35, 1.0, ax / mix(0.014, 0.004, v)), bulge = pow(max(sin(PI * f), 0.0), 0.6) * smoothstep(0.0, 0.04, ax);
    float net = vnoise(vec2(ax * 46.0, t * 7.0) + sd * 13.0), cell = smoothstep(0.30, 0.55, abs(net - 0.5) * 2.0);
    h = 0.013 * bulge * (1.0 - 0.55 * au * au) + 0.0046 * net - 0.005 * mid;
    c *= (0.80 + 0.26 * mott + 0.12 * fine) * (0.86 + 0.18 * bulge); c = mix(c, c * vec3(1.75, 1.45, 1.50) + 0.016, sat(vein * 0.80 + mid * 0.95)); c *= 1.0 - 0.10 * cell;
    if (under) c = c * 0.75 + vec3(0.040, 0.052, 0.028) + 0.02 * vein;
    if (age > 0.0) { float e = au * 0.60 + 0.30 * v * v + 0.42 * vnoise(q * 7.0 + sd * 5.0) + 0.22 * vnoise(q * 21.0 + sd * 8.0) - 0.64, y = smoothstep(0.62 - 0.9 * age, 1.0 - 0.6 * age, e + 0.28), d = smoothstep(0.86 - 0.72 * age, 0.96 - 0.72 * age, e + 0.30); c = mix(c, c * vec3(1.9, 1.35, 0.6), y * 0.7); c = mix(c, vec3(0.135, 0.075, 0.034) * (0.5 + 0.9 * vnoise(q * 23.0 + sd * 3.0)), d); aux *= 1.0 - 0.75 * d; h += 0.006 * d * fine; }
    aux *= 1.0 - 0.45 * max(vein, mid);
  } else if (k == 2) { // smooth-edged leaf
    float t = (v - ax * 0.95) * 9.0 + side * 0.4, f = fract(t), vein = (1.0 - smoothstep(0.02, 0.11, min(f, 1.0 - f))) * smoothstep(1.0, 0.6, au), mid = 1.0 - smoothstep(0.3, 1.0, ax / mix(0.026, 0.006, v));
    c *= 0.82 + 0.26 * mott + 0.08 * fine; if (vK.z > 0.0) c = mix(c, vec3(0.44, 0.43, 0.24), smoothstep(1.0 - vK.z - 0.14 * mott, 1.0 - vK.z * 0.55, au)); c = mix(c, c * vec3(1.5, 1.4, 1.35) + 0.012, mid * 0.75 + vein * 0.16);
    if (under) c = c * 0.7 + vec3(0.038, 0.046, 0.030); h = -0.010 * mid - 0.002 * vein + vK.w * vnoise(vec2(x * 11.0, v * 9.0) + sd * 7.0);
    if (age > 0.0) { float e = vnoise(q * 5.0 + sd * 3.0) * 0.6 + 0.5 * au * v; c = mix(c, vec3(0.20, 0.10, 0.04) * (0.6 + 0.6 * fine), smoothstep(1.0 - age, 1.15 - age, e)); } aux *= 1.0 - 0.4 * mid;
  } else if (k == 3) { // petal: faint fan of veins, pale heart. aux 1 stores how close the rim is, for browning later
    float fan = u * 4.5 + sin(v * 4.0 + sd * 6.0) * 0.25, vein = 1.0 - smoothstep(0.05, 0.17, abs(fract(fan) - 0.5)); c *= 0.90 + 0.14 * mott; c *= 1.0 - 0.13 * vein * smoothstep(0.05, 0.3, v); c *= 0.84 + 0.20 * smoothstep(0.25, 0.95, max(au, v)); c = mix(c, c * vec3(0.84, 0.95, 0.70), smoothstep(0.26, 0.04, v)); if (vK.z > 0.5) c *= mix(1.0, 0.62, smoothstep(0.36, 0.05, v)); // p1 1: a petal of a hydrangea, dark towards the middle of its flower
    
    h = -0.0045 * vein + 0.050 * vnoise(vec2(u * 1.3, v * 2.6) + sd * 19.0); aux = aux > 0.5 ? max(smoothstep(0.70, 1.0, au), smoothstep(0.76, 1.0, v)) * (0.55 + 0.45 * mott) : aux;
  } else if (k == 4) { // strap: parallel veins, sometimes a margin stripe (p1 veins, p2 margin width)
    float l = fract(u * vK.z + sd), s = vnoise(vec2(u * vK.z * 1.3 + sd * 7.0, v * 2.2)); c *= 0.80 + 0.30 * s + 0.08 * fine; c = mix(c, c * 1.35 + 0.008, 0.45 * (1.0 - smoothstep(0.0, 0.22, abs(l - 0.5)))); if (vK.w > 0.0) c = mix(c, vec3(0.36, 0.33, 0.13), smoothstep(1.0 - vK.w, 1.0 - vK.w * 0.7, au));
    c = mix(c, vec3(0.23, 0.15, 0.07) * (0.7 + 0.6 * s), smoothstep(1.0 - age, 1.02 - age * 0.75, v + 0.16 * (s - 0.5))); h = 0.010 * abs(l - 0.5);
  } else if (k == 6) { // palmate veins: ivy. u is the angle around the stalk, v the distance from it. Five veins that bow a little and thin out to the tips, with side veins between them, only somewhat lighter than the leaf: white straight ones make a star of every leaf
    float w = 0.0, near = 9.0; for (int i = 0; i < 5; i++) { float A = float(i - 2); A = sign(A) * (abs(A) * 0.40 + 0.02 * A * A) + 0.050 * v * sin(v * 4.0 + sd * 40.0 + float(i) * 2.4); float d = abs(u - A) * v * 1.7, b = mix(0.017, 0.005, v); near = min(near, d); w = max(w, (1.0 - smoothstep(b * 0.5, b * 1.7, d)) * smoothstep(1.0, 0.70, v)); }
    float t = fract((v - near * 1.15) * 7.0 + sd), z = (1.0 - smoothstep(0.03, 0.13, min(t, 1.0 - t))) * smoothstep(0.95, 0.6, v); w = max(w, 0.32 * z);
    float s = vnoise(vec2(u * 16.0, v * 11.0) + sd * 9.0); c *= 0.78 + 0.26 * mott + 0.14 * s; c = mix(c, c * vec3(2.3, 1.95, 2.4) + vec3(0.012, 0.014, 0.008), w * 0.70); if (under) c = c * 0.75 + vec3(0.035, 0.046, 0.026); h = -0.010 * w + 0.012 * s; aux *= 1.0 - 0.4 * w;
  } else if (k == 7) { float w = vnoise(vec2(abs(u) * 2.0 - v * 9.0, v * 2.0) + sd * 11.0); c *= 0.55 + 0.55 * mott + 0.45 * w * fine; h = 0.03 * w; }
  else if (k == 8) { float g = vnoise(vec2(u * 7.0 + sd * 19.0, v * 1.6)), g2 = vnoise(vec2(u * 23.0 + sd * 7.0, v * 3.0)); c *= 0.60 + 0.52 * g + 0.30 * g2; h = 0.05 * g + 0.03 * g2; }
  else { c *= 0.86 + 0.28 * vnoise(vec2(u * 2.0, v * 14.0) + sd * 9.0); }
  n = bump(n, h * vP.w); if (n.z < 0.05) n = normalize(vec3(n.xy, 0.05)); o = uWhich < 0.5 ? vec4(max(c, 0.0), 1.0) : vec4(n.xy * 0.5 + 0.5, aux, vP.z);
}`;
// Crevice shading from the depth of the photograph. r: search radius, zk: depth units per uv unit.
const AO = `in vec2 vUv; out vec4 o; uniform sampler2D tA, tB; uniform vec2 uR; uniform float uPx; void main() { float k = textureLod(tA, vUv, 1.0).a; if (k < 0.01) { o = vec4(0.0); return; } float z0 = textureLod(tB, vUv, 1.0).w / k, s = 0.0; vec2 nn = textureLod(tB, vUv, 3.0).xy / max(textureLod(tA, vUv, 3.0).a, 1e-3) * 2.0 - 1.0; vec2 sl = -nn / sqrt(max(0.12, 1.0 - dot(nn, nn))); for (int i = 0; i < 40; i++) { float t = (float(i) + 0.5) / 40.0, r = uR.x * (0.04 + 0.96 * t * t), an = float(i) * 2.399963; vec2 e = vec2(cos(an), sin(an)), q = vUv + r * e; float L = max(0.0, log2(r * uPx * 0.30)), c = textureLod(tA, q, L).a, z = textureLod(tB, q, L).w / max(c, 1e-3); s += c * sat(((z - z0) * uR.y / r - dot(sl, e)) * 0.85 - 0.12); } o = vec4(sat(1.0 - s / 40.0 * 1.55) * k, k, 0.0, 1.0); }`;
const DOWN = `in vec2 vUv; out vec4 o; uniform sampler2D tA, tB, tO, tG; uniform float uLod, uFirst, uWhich; uniform vec3 uQ; void main() { float k = textureLod(tA, vUv, uLod).a, L = uLod; vec4 c = textureLod(tA, vUv, L), d = textureLod(tB, vUv, L); for (int i = 0; i < 7; i++) { if (c.a > 0.02) break; L += 1.0; c = textureLod(tA, vUv, L); d = textureLod(tB, vUv, L); } float w = max(c.a, 1e-3); vec2 q = textureLod(tO, vUv, max(0.0, L - uFirst)).rg; float ao = q.r / max(q.g, 1e-3); if (q.g < 1e-3) ao = 0.7;
  float g = texelFetch(tG, ivec2((uQ.xy + vUv * uQ.z) * float(textureSize(tG, 0).x)), 0).r; o = uWhich < 0.5 ? vec4(sqrt(sat(c.rgb / w * mix(0.52, 1.0, ao))), sat(k * g)) : vec4(sat(d.xyz / w), ao); }`;

const TILE = `in vec2 vUv; out vec4 o; uniform sampler2D tA, tB, tO; uniform float uFirst, uWhich; void main() { vec4 c = textureLod(tA, vUv, uFirst), d = textureLod(tB, vUv, uFirst); vec2 q = textureLod(tO, vUv, 0.0).rg; float w = max(c.a, 1e-3), ao = q.r / max(q.g, 1e-3); o = uWhich < 0.5 ? vec4(sqrt(sat(c.rgb / w * mix(0.55, 1.0, ao))), sat(d.w / w * 8.0 + 0.5)) : vec4(d.xyz / w, ao); }`;
// The shaders behind every photograph. Asking for one that is still compiling blocks the page, for seconds when the driver is busy with a whole city, so they compile in the background and `ready` tells when.
// Resolves when the graphics queue is empty. The first use of a program waits for all that anybody has queued before it, so taking pictures any earlier would mean waiting for other people's work.
const drained = gl => new Promise(ok => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), look = () => { if (gl.clientWaitSync(f, gl.SYNC_FLUSH_COMMANDS_BIT, 0) === gl.TIMEOUT_EXPIRED) return setTimeout(look, 8); gl.deleteSync(f); ok(); }; look(); });
export class Darkroom {
  constructor(engine) {
    const r = this.r = engine.r, pass = (frag, names) => new Pass(frag, Object.fromEntries(names.split(' ').map(n => [n, { value: null }])), { name: 'garden-bake' });
    this.photo = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uWhich: { value: 0 } }, side: THREE.DoubleSide, name: 'garden-photo' }); this.ao = pass(AO, 'tA tB uR uPx'); this.show = pass('in vec2 vUv; out vec4 o; uniform sampler2D tA; uniform float uLod; void main() { o = vec4(textureLod(tA, vUv, uLod).a); }', 'tA uLod'); this.down = pass(DOWN, 'tA tB tO tG uLod uFirst uWhich uQ'); this.tile = pass(TILE, 'tA tB tO uFirst uWhich');
    this.passes = [this.ao, this.show, this.down, this.tile]; const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BufferGeometry(), this.photo)); this.ready = Promise.all([s, ...this.passes.map(p => p.scene)].map(x => r.compileAsync(x, Pass.camera))).then(() => drained(r.getContext()));
  }
  close() { this.photo.dispose(); for (const p of this.passes) { p.material.dispose(); Pass.all.delete(p); } }
}
// Colour first, then normal, light through the leaf and depth. Two passes, because ANGLE compiles a shader with two outputs a second time at its first draw, and that time everybody waits.
const plates = (S, opt = {}) => [0, 1].map(() => rt(S, S, { mips: true, depth: true, ...opt })), expose = (room, src, scene, cam) => src.forEach((t, i) => { room.photo.uniforms.uWhich.value = i; room.r.setRenderTarget(t); room.r.clear(true, true, false); room.r.render(scene, cam); });
const load = (p, o) => { for (const k in o) p.uniforms[k].value = o[k]; return p; };
const shoot = (room, scene, cut, offsets = [[0, 0]]) => { const geo = cut.geometry(); for (const [x, y] of offsets) { const o = new THREE.Mesh(geo, room.photo); o.frustumCulled = false; o.position.set(x, y, 0); scene.add(o); } return () => geo.dispose(); };
const film = (size, wrap = THREE.ClampToEdgeWrapping) => new THREE.WebGLRenderTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace, anisotropy: 8, wrapS: wrap, wrapT: wrap });
const guard = (r, fn) => { const c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), t = r.getRenderTarget(), l = r.getActiveCubeFace(), m = r.getActiveMipmapLevel(); r.setClearColor(0, 0); fn(); r.setRenderTarget(t, l, m); r.setClearColor(c, a); };

// All cells share one square sheet of `units` x `units` tiles of `px` pixels. Cells are packed as they are added.
export class Atlas {
  constructor(units = 16, px = 128) { const size = units * px, out = [film(size), film(size)]; Object.assign(this, { units, px, size, cells: [], by: {}, used: new Uint8Array(units * units), out, alb: out[0].texture, nor: out[1].texture }); }
  // paint(cut, rnd) models the subject. w, h in tiles; local x and y reach half the cell's side, with the longer side equal to 1.
  cell(name, w, h, paint) {
    const U = this.units, H = U / 2, free = (x, y) => { if ((x / H | 0) !== ((x + w - 1) / H | 0) || (y / H | 0) !== ((y + h - 1) / H | 0) || x + w > U || y + h > U) return false; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (this.used[j * U + i]) return false; return true; };
    for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) if (free(x, y)) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.used[j * U + i] = this.cells.length + 1; const m = Math.max(w, h), c = { name, x, y, w, h, paint, id: this.cells.length, cx: (x + w / 2) / U, cy: (y + h / 2) / U, s: m / U * 0.985, hw: w / m / 2, hh: h / m / 2 }; this.cells.push(c); return this.by[name] = c; }
    throw new Error('garden sheet is full at ' + name);
  }
  get rects() { return this.cells.map(c => this.rect(c.name)); }
  bake(room, rand, over = 2) {
    const r = room.r, U = this.units, cut = new Cut(), t0 = performance.now(); this.cells.forEach(c => cut.at([c.s, 0, 0, 0, c.s, 0, 0, 0, c.s, c.cx, c.cy, 0], () => c.paint(cut, rand(c.id * 31 + 7)))); this.verts = cut.n; const t1 = performance.now();
    const half = this.size / 2, S = half * over, first = Math.log2(over), levels = Math.log2(half) + 1, scene = new THREE.Scene(), done = shoot(room, scene, cut), src = plates(S), occ = rt(half, half, { mips: true, type: THREE.UnsignedByteType }), P = half / 2, probe = rt(P, P, { type: THREE.UnsignedByteType }), px = new Uint8Array(P * P * 4), out = this.out;
    const gain = new Float32Array(U * U).fill(1), tG = new THREE.DataTexture(gain, U, U, THREE.RedFormat, THREE.FloatType); tG.needsUpdate = true; const [A, B] = src.map(t => t.texture);
    const pAO = load(room.ao, { tA: A, tB: B, uR: new THREE.Vector2(1.1 / U, 2), uPx: S }), show = load(room.show, { tA: A, uLod: first + 1 }), down = load(room.down, { tA: A, tB: B, tO: occ.texture, tG, uLod: 0, uFirst: first, uWhich: 0, uQ: new THREE.Vector3() });
    guard(r, () => { for (let qy = 0; qy < 2; qy++) for (let qx = 0; qx < 2; qx++) {
      const mine = this.cells.filter(c => (c.x >= U / 2 ? 1 : 0) === qx && (c.y >= U / 2 ? 1 : 0) === qy); if (!mine.length) continue; const cam = new THREE.OrthographicCamera(qx / 2, (qx + 1) / 2, (qy + 1) / 2, qy / 2, -2, 2);
      expose(room, src, scene, cam); pAO.render(r, occ); show.render(r, probe); r.readRenderTargetPixels(probe, 0, 0, P, P, px); const gains = this.gains(mine, px, P, qx, qy, levels);
      for (const which of [0, 1]) for (let l = 0; l < levels; l++) {
        const t = out[which], w = half >> l; if (w < 1) break; if (which === 0) { gain.set(gains[l]); tG.needsUpdate = true; } t.viewport.set(qx * w, qy * w, w, w); t.scissor.set(qx * w, qy * w, w, w); t.scissorTest = true; const u = down.uniforms; u.uWhich.value = which; u.uLod.value = first + l; u.uQ.value.set(qx / 2, qy / 2, 0.5); down.render(r, t, 0, l); t.texture.generateMipmaps = false; }
    } });
    done(); src.forEach(t => t.dispose()); occ.dispose(); probe.dispose(); tG.dispose(); this.ms = [t1 - t0, performance.now() - t1]; return this;
  }
  // For every cell and mip, the factor that keeps as many texels above the alpha test as there are in the sharpest one.
  gains(cells, px, P, qx, qy, levels) {
    const U = this.units, T = P / (U / 2), out = Array.from({ length: levels }, () => new Float32Array(U * U).fill(1)); let a = new Float32Array(P * P); for (let i = 0; i < P * P; i++) a[i] = px[i * 4]; const want = new Map();
    for (let l = 1, w = P; l < levels; l++) {
      const t = T / (P / w); if (l > 1) { const b = new Float32Array((w / 1) * (w / 1)); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = y * 2 * w * 2 + x * 2; b[y * w + x] = (a[i] + a[i + 1] + a[i + w * 2] + a[i + w * 2 + 1]) / 4; } a = b; }
      for (const c of cells) { const x0 = Math.floor((c.x - qx * U / 2) * t), y0 = Math.floor((c.y - qy * U / 2) * t), x1 = Math.max(x0 + 1, Math.round((c.x - qx * U / 2 + c.w) * t)), y1 = Math.max(y0 + 1, Math.round((c.y - qy * U / 2 + c.h) * t)), H = new Uint32Array(256); let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { H[a[y * w + x] | 0]++; n++; }
        let g = 1; if (l === 1) { let k = 0; for (let v = 128; v < 256; v++) k += H[v]; want.set(c.id, k / n); } else { const goal = want.get(c.id) * n; let k = 0, v = 255; while (v > 8 && k + H[v] <= goal) k += H[v--]; g = clampGain(127.5 / v); } for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) out[l][y * U + x] = g; }
      if (l >= 1) w >>= 1; if (w < 1) break;
    } return out;
  }
  uv(name, x, y) { const c = this.by[name]; return [c.cx + x * c.s, c.cy + y * c.s]; }
  rect(name) { const c = this.by[name]; return [c.cx - c.hw * c.s, c.cy - c.hh * c.s, c.cx + c.hw * c.s, c.cy + c.hh * c.s]; }
}
const clampGain = g => Math.max(0.6, Math.min(5, g));

// A square texture that repeats: everything painted is copied across the edges. Alpha holds height.
export const blank = size => { const out = [film(size, THREE.RepeatWrapping), film(size, THREE.RepeatWrapping)]; return { size, out, alb: out[0].texture, nor: out[1].texture }; };
export function bakeTile(room, { size, out }, paint, rnd, { over = 2, radius = 0.06 } = {}) {
  const r = room.r, cut = new Cut(); paint(cut, rnd); const scene = new THREE.Scene(), off = []; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) off.push([x, y]); const done = shoot(room, scene, cut, off), S = size * over, first = Math.log2(over), R = THREE.RepeatWrapping, src = plates(S, { wrap: R }), occ = rt(size, size, { mips: true, type: THREE.UnsignedByteType, wrap: R }), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -2, 2), [A, B] = src.map(t => t.texture);
  const pAO = load(room.ao, { tA: A, tB: B, uR: new THREE.Vector2(radius, 1), uPx: S }), down = load(room.tile, { tA: A, tB: B, tO: occ.texture, uFirst: first, uWhich: 0 });
  guard(r, () => { expose(room, src, scene, cam); pAO.render(r, occ); for (const w of [0, 1]) { down.uniforms.uWhich.value = w; down.render(r, out[w]); out[w].texture.generateMipmaps = false; } }); done(); src.forEach(t => t.dispose()); occ.dispose();
}
