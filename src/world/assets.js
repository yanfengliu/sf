import * as THREE from 'three';
import { gMaterial, FLAG } from '../engine/materials.js';
import { COMMON } from '../engine/common.js';
import { VIEW } from '../engine/renderer.js';
import { SKY_SAMPLE, AERIAL, LUX } from '../engine/sky.js';
import { KELVIN, PHOTOCELL } from '../engine/lamps.table.js';
import { EITHER } from '../engine/macro.js';
import { KIND } from './kit.js';
import { decalTexture } from './decals.js';
import { LED, LED_GLSL } from './headsigns.js';
import { aim, outside, merge, layoutOf, release, Group, CopyData, COPIES, EXT } from '../engine/batch.js';

// Material for everything built with the kit. Surface kind picks the finish; noise is in object space so it sticks to moving things.
const VERT = /* glsl */`${PHOTOCELL}
in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec3 aUv;
#ifdef INSTANCED
${COPIES}
#else
uniform mat4 uPrevModel, modelViewMatrix; uniform vec4 uTint;
#endif
#ifndef SHADOW
out vec4 vCol; out vec4 vTint; flat out vec4 vMat; out vec3 vUv; out vec3 vObj; out vec3 vObjN; flat out float vSeed;
#endif
flat out float vFade;
void main() {
#ifdef INSTANCED
  copyIn(); mat4 M = instanceMatrix; vec4 tint = iTint;
  #ifdef MOVING
  mat4 P = iPrev;
  #else
  mat4 P = M;
  #endif
#else
  mat4 M = modelMatrix, P = uPrevModel; vec4 tint = uTint;
#endif
  float fleetNo = tint.g; if (tint.b > 1.5) { fleetNo = floor(tint.b * 0.5); tint.b -= 2.0 * fleetNo; } // a vehicle whose tint is a paint carries its number in the third part: blue + 2 x number
  vFade = tint.a; vec3 w = (M * vec4(position, 1.0)).xyz, n = normalize(mat3(M) * normal.xyz);
#ifndef SHADOW
  vCol = aCol; vTint = tint; vMat = aMat; if (abs(aMat.z - ${KIND.LAMP}.0) < 0.5) {
    #ifdef MOVING
    vMat.w *= lampOn(-3.0); /* a lamp on the move has no place of its own to go by */
    #else
    vMat.w *= lampOn(M[3].xz); if (abs(aMat.y - 1.0) < 0.5 && lampOld(M[3].xz)) vMat.y = 2.0;
    #endif
  }
  vUv = aUv; vObj = position; vObjN = normal.xyz; vSeed = hash12(floor(M[3].xz * 7.0));
  if (aUv.z > 0.25) { // a licence plate: one of 32, eight in a row (cars/parts.js); a car on the move keeps its own by its paint
    #ifdef MOVING
    float k = floor(hash12(tint.rg * 91.7 + tint.b * 13.1) * 32.0);
    #else
    float k = floor(hash12(tint.rg * 91.7 + floor(M[3].xz * 7.0)) * 32.0);
    #endif
    vUv.xy += vec2(mod(k, 8.0), -floor(k / 8.0)) * vec2(192.0, 96.0) / 4096.0; }
  else if (aUv.z < 0.0 && aUv.z > -0.45 && fleetNo > 1.5) { // one figure of a fleet number (vehicles/bus/letters.js): tint.g is the number, or what the paint brings along; the third part says which figure it is and what stands there without one; 0 to 9 follow each other on the sheet, 27 dots apart
    float q = floor(-aUv.z * 100.0 - 0.5), p = floor(q / 10.0); vUv.x += (mod(floor(fleetNo / pow(10.0, p) + 0.001), 10.0) - mod(q, 10.0)) * 27.0 / 4096.0; }
#endif
  emit(w, (P * vec4(position, 1.0)).xyz, n); if (uMacro.w > 0.5) { // looked at from very near: straight from the camera and not by way of the city's metres, which step by up to a tenth of a millimetre
#ifdef INSTANCED
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (mat3(M) * position + relTo(M[3].xyz)) + uMacro.xyz, 1.0);
#else
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
  }
}`;
const FADE = /* glsl */`flat in float vFade; bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return vFade > 0.0 ? n > vFade : n < -vFade; }`;
const FRAG = /* glsl */`
in vec4 vCol; in vec4 vTint; flat in vec4 vMat; in vec3 vUv; in vec3 vObj; in vec3 vObjN; flat in float vSeed; uniform sampler2D tDecal; ${FADE}
${LED_GLSL}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void main() {
  if (vFade < 0.999 && faded(uFrameNo)) discard;
  int kind = int(vMat.z + 0.5); float rough = vMat.x / 255.0, metal = vMat.y / 255.0, aux = vMat.w / 255.0, flag = 0.0, oaux = 0.0, ao = 1.0; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 c = lin(mix(vCol.rgb, vTint.rgb, vCol.a)); if (vUv.z > -0.5) { vec4 t = texture(tDecal, vUv.xy, uMipBias); c = mix(c, t.rgb, t.a); }
  vec3 q = vObj + vSeed * 31.7; float n1 = vnoise3(q * 3.1), n2 = vnoise3(q * 23.0), px = length(fwidth(vObj)), fine = sat(1.0 - px * 60.0);
  float up = sat(N.y);
  if (kind == ${KIND.PAINT}) { flag = ${FLAG.PAINT}.0; float dust = sat(0.10 * up + 0.35 * sat(0.55 - vObj.y) * (0.5 + n1)); c = mix(c, vec3(0.22, 0.20, 0.17), dust * 0.55); rough = mix(0.42, 0.75, dust); }
  else if (kind == ${KIND.GLASS}) { flag = ${FLAG.GLASS}.0; rough = 0.04; }
  else if (kind == ${KIND.RUBBER}) { c *= 0.8 + 0.5 * n1; c = mix(c, vec3(0.10, 0.095, 0.085), 0.35 * n1); rough = 0.86; }
  else if (kind == ${KIND.WOOD}) { float g = vnoise3(q * vec3(38.0, 5.0, 5.0) + n1 * 2.0) * 0.6 + vnoise3(q * vec3(5.0, 38.0, 38.0)) * 0.4; c *= 0.78 + 0.44 * mix(0.5, g, fine); rough = sat(rough + 0.2 * (g - 0.5)); }
  else if (kind == ${KIND.METAL}) { c *= 0.88 + 0.24 * n1; rough = sat(rough * (0.8 + 0.5 * n1) + 0.10 * (n2 - 0.5) * fine); }
  else if (kind == ${KIND.FABRIC}) { float w = sin(vObj.x * 900.0) * sin(vObj.y * 900.0); c *= 0.86 + 0.22 * n1 + 0.10 * w * sat(1.0 - px * 900.0); rough = 0.92; }
  else if (kind == ${KIND.SKIN}) { flag = ${FLAG.SKIN}.0; c *= 0.92 + 0.16 * n1; rough = 0.55; }
  else if (kind == ${KIND.LIGHT}) { oaux = aux * 24.0; rough = 0.3; }
  else if (kind == ${KIND.LAMP}) { metal = 0.0; if (aux > 0.0) { const vec3 T[6] = vec3[6](${[...KELVIN, [1, 1, 1]].map(c => `vec3(${c.map(v => (v / Math.max(...c)).toFixed(4)).join(', ')})`).join(', ')}); int t = int(vMat.y + 0.5); if (t < 5) c = mix(c, T[t], sat(aux * 8.0)); else if (t == 7) c *= vec3(1.0, 0.86, 0.66); oaux = min(aux * aux * ${(50000 * LUX).toFixed(4)} / (t > 5 ? 1.0 : max(lum(c), 0.02)), 60.0); } } // glass of a street lamp: aux is the root of its brightness, 1 = 50,000 candela per square metre, metal the number of its colour (5: its own). 6 and 7: a surface under the white or warm lamps of its own room; the brightness is then that of something white there
  else if (kind == ${KIND.SCREEN}) { vec3 s = signLamps(vUv.xy, int(vTint.r + 0.5), aux); c = c * s.x + vec3(0.004); oaux = s.x > 0.004 ? s.y : 0.0; rough = 0.12; } // rows of lamps behind a dark pane; tint.r is the number of the text
  else if (kind == ${KIND.LEAF}) { flag = ${FLAG.FOLIAGE}.0; oaux = aux; c *= 0.8 + 0.4 * n1; rough = 0.55; }
  else if (kind == ${KIND.CONCRETE}) { c *= 0.80 + 0.26 * n1 + 0.16 * (n2 - 0.5) * fine; c *= 1.0 - 0.18 * sat(1.0 - up) * smoothstep(0.35, 0.8, vnoise(vec2(q.x * 6.0 + q.z * 6.0, q.y * 0.7))); rough = 0.93; }
  else if (kind == ${KIND.INTERIOR}) { ao = 0.24; }
  else { c *= 0.93 + 0.14 * n1; rough = sat(rough + 0.12 * (n1 - 0.5)); }
  writeG(c, N, rough, metal, flag, oaux, ao);
}`;
const cache = {};
// A material whose vertex shader uses COPIES needs the extension line on top and the two textures among its uniforms.
export function copied(o, on = true) { const m = gMaterial({ ...o, uniforms: { ...o.uniforms, tCopy: { value: null }, tList: { value: null } } }); if (on) for (const x of [m.main, m.shadow]) x.vertexShader = EXT + x.vertexShader; return m; }
export function assetMaterial({ instanced = false, moving = false } = {}) {
  const k = `${instanced}${moving}`; return cache[k] ??= copied({ name: 'asset' + (instanced ? '-inst' : ''), vert: VERT, frag: FRAG, side: THREE.DoubleSide, defines: { ...(instanced ? { INSTANCED: 1 } : {}), ...(moving ? { MOVING: 1 } : {}) }, uniforms: { tDecal: { value: decalTexture() }, tLed: LED, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }} }, instanced);
}
// Transparent glass, drawn forward over the lit scene: tinted transmission plus sky, sun and Fresnel reflection.
let glassMat = {};
export function glassMaterial(engine, { instanced = false, moving = false } = {}) {
  const k = `${instanced}${moving}`; if (glassMat[k]) return glassMat[k];
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'glass', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, defines: { ...(instanced ? { INSTANCED: 1 } : {}), ...(moving ? { MOVING: 1 } : {}) },
    uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.shadows.uniforms, ...engine.nearby, tEnv: { value: engine.sky.env.texture }, uPrevModel: { value: new THREE.Matrix4() }, uTint: { value: new THREE.Vector4(1, 1, 1, 1) }, tCopy: { value: null }, tList: { value: null } },
    vertexShader: `${instanced ? EXT : ''}precision highp float; in vec3 position; in vec4 normal; in vec4 aCol; uniform mat4 projectionMatrix, viewMatrix, modelMatrix, modelViewMatrix; uniform vec4 uMacro; uniform vec3 uCam, uCamLo;
#ifdef INSTANCED
${COPIES}
#endif
out vec3 vW; out vec3 vN; out vec3 vC; flat out float vFade; void main() {
#ifdef INSTANCED
  copyIn(); mat4 M = instanceMatrix; vFade = abs(iTint.a);
#else
  mat4 M = modelMatrix; vFade = 1.0;
#endif
  vec4 w = M * vec4(position, 1.0); vW = w.xyz; vN = mat3(M) * normal.xyz; vC = aCol.rgb; gl_Position = projectionMatrix * viewMatrix * w; if (uMacro.w > 0.5) {
#ifdef INSTANCED
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (mat3(M) * position + ((M[3].xyz - uCam) - uCamLo)), 1.0);
#else
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
#endif
  } }`,
    fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + EITHER + /* glsl */`in vec3 vW; in vec3 vN; in vec3 vC; flat in float vFade; out vec4 o; uniform sampler2D tEnv; uniform vec4 uMacro; uniform mat3 uRay;
void main() { float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; if (d > gl_FragCoord.z * 1.0002) discard; vec3 v = uMacro.w > 0.5 ? uRay * vec3(gl_FragCoord.xy, 1.0) / gl_FragCoord.w : vW - uCam; float dist = length(v); vec3 V = -v / dist, N = normalize(vN); if (dot(N, V) < 0.0) N = -N; vec3 R = reflect(-V, N); float nv = sat(dot(N, V)), F = 0.045 + 0.955 * pow(1.0 - nv, 5.0);
  vec3 r = textureLod(tEnv, vec2(atan(R.z, R.x) / (2.0 * PI), asin(clamp(abs(R.y) * 0.9 + 0.02, 0.0, 1.0)) / PI + 0.5), 1.0).rgb; if (R.y < 0.05) r *= mix(0.25, 1.0, sat(R.y * 8.0 + 0.6)); float sh = sunOn(v, vW, N, uSun, ign(gl_FragCoord.xy, uFrame)); float sp = pow(sat(dot(R, uSun)), 14000.0) * 420.0; vec3 c = r * F + uSunCol * sh * sp * F + vC * vC * 0.006 * uSunCol * sh * sat(dot(N, uSun)); vec3 ins, tr; aerial(uCam, -V, dist, ins, tr); float T = mix(0.10, 0.72, vC.g) * (1.0 - F); o = vec4(c * tr * vFade, mix(1.0, T, vFade)); }` });
  return glassMat[k] = m;
}

// Copies of a model with levels of detail. Every camera (main view and each shadow cascade) picks its own copies and levels.
// All sets that share a material and vertex layout and were made before the same frame end up on one shelf, which draws them in one call per pass.
// Nothing goes before it is too small to be missed: about two pixels tall on a screen of 1080 lines. Radii to the distance where that is so.
export const TINY = 1100;

// The near level's sphere may not include windows or coarser meshes.
// Skip wall rejection if any part lacks bounds, without scanning vertices.
function wallRadius(lods, center) {
  let r = 0;
  for (const { geo, glass } of lods) {
    const a = geo.boundingSphere, b = glass?.boundingSphere;
    if (!a || (glass && !b)) return 0;
    r = Math.max(r, a.radius + center.distanceTo(a.center));
    if (b) r = Math.max(r, b.radius + center.distanceTo(b.center));
  }
  return r;
}

// The largest absolute row sum of MᵀM bounds its largest eigenvalue.
// This includes all three axes, even for sheared or sloping copies.
function copyRadius(s, i) {
  const m = s.M, k = i * 16;
  const a = m[k], b = m[k + 1], c = m[k + 2];
  const d = m[k + 4], e = m[k + 5], f = m[k + 6];
  const g = m[k + 8], h = m[k + 9], j = m[k + 10];
  const xy = Math.abs(a * d + b * e + c * f), xz = Math.abs(a * g + b * h + c * j), yz = Math.abs(d * g + e * h + f * j);
  return s.wallRadius * Math.sqrt(Math.max(a * a + b * b + c * c + xy + xz,
    d * d + e * e + f * f + xy + yz, g * g + h * h + j * j + xz + yz));
}
export class LodSet {
  // lods: [{ geo, mat: {main, shadow}, far, glass, shadow: bool }], instances: [{ m: Matrix4, tint: [r,g,b] }], fade: share of the distance over which two levels dissolve. zoom: distances were tuned for this vertical field of view. loose: copies are handed out again as the camera moves, so the set has no fixed place. finer: in the recording of a film its nearer levels stand from engine.finer times as far away.
  constructor(engine, lods, instances, { radius, center = [0, 0, 0], fade = 0.12, shadowBias = 1, moving = false, far = lods.at(-1).far, shadowFar = 900, zoom = 50, loose = false, finer = false } = {}) {
    Object.assign(this, { engine, lods, moving, loose, finer, fade, shadowBias, far, shadowFar, F: lods.map(l => l.far), wide: Math.tan(zoom * Math.PI / 360), widest: zoom < 50 ? 9 : 1 }); const n = this.n = instances.length; this.M = new Float32Array(n * 16); this.T = new Float32Array(n * 4); this.P = moving ? new Float32Array(n * 16) : null; this.c = new Float32Array(n * 4);
    const g0 = lods[0].geo; if (!g0.boundingSphere) g0.computeBoundingSphere(); this.r0 = radius ?? g0.boundingSphere.radius; this.c0 = radius ? new THREE.Vector3(...center) : g0.boundingSphere.center.clone();
    // Only the rigid kit shader. Other shelves can move vertices, e.g. moored boats.
    this.wallRadius = lods[0].mat === cache[`true${moving}`] || lods[0].mat.rigid ? wallRadius(lods, this.c0) : 0;
    // Pool entries standing at zero size are unassigned. Keep the occupied prefix for culling.
    this.limit = loose ? 0 : n;
    instances.forEach((it, i) => this.set(i, it.m, it.tint)); if (!loose) { let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, this.c[i * 4 + 3]); const last = Math.max(this.far, Math.min(5000, r * TINY)); if (this.F.at(-1) === this.far) this.F[this.F.length - 1] = last; this.far = last; } this.shelve();
  }
  shelve() { shelves(this.engine).add(this); }
  set(i, m, tint) { this.M.set(m.elements, i * 16); if (tint) this.T.set([tint[0], tint[1], tint[2], 1], i * 4); const e = m.elements, s = Math.hypot(e[0], e[1], e[2]), c = _c.copy(this.c0).applyMatrix4(m); this.c.set([c.x, c.y, c.z, this.r0 * Math.max(s, Math.hypot(e[4], e[5], e[6]))], i * 4);
    if (this.loose) {
      if (this.c[i * 4 + 3] !== 0) this.limit = Math.max(this.limit, i + 1);
      else if (i + 1 === this.limit) while (this.limit && this.c[this.limit * 4 - 1] === 0) this.limit--;
    }
    if (this.shelf) this.shelf.stale = true;
  }
}
const _c = new THREE.Vector3();
class Shelf {
  constructor(engine, mat, sets) {
    Object.assign(this, { engine, sets, moving: sets[0].moving, stale: true }); const solid = new Map(), glass = new Map(), id = (m, g) => { if (!m.has(g)) m.set(g, m.size); return m.get(g); }; let n = 0; const inst = { instanced: true, moving: this.moving };
    for (const s of sets) { s.shelf = this; s.base = n; n += s.n; s.solid = s.lods.map(l => id(solid, l.geo)); s.cast = s.lods.map((l, i) => l.shadow === false ? -1 : s.solid[i]); s.pane = s.lods.map(l => l.glass ? id(glass, l.glass) : -1); if (!s.moving && !s.loose) { let a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < s.n; i++) for (let k = 0; k < 3; k++) { const v = s.c[i * 4 + k], r = s.c[i * 4 + 3]; a[k] = Math.min(a[k], v - r); a[k + 3] = Math.max(a[k + 3], v + r); } s.ball = [(a[0] + a[3]) / 2, (a[1] + a[4]) / 2, (a[2] + a[5]) / 2, Math.hypot(a[3] - a[0], a[4] - a[1], a[5] - a[2]) / 2]; } }
    this.data = new CopyData(n, this.moving); const own = { tCopy: this.data.uniform }, group = (scene, g, m, name) => new Group(engine, scene, g.geo, m, g, { uniforms: own, name });
    const S = merge([...solid.keys()], engine); this.view = group(engine.opaque, S, mat.main, mat.main.name); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, S, mat.shadow, mat.shadow.name + i)); if (!S.supply) release(S.geo); if (glass.size) { const G = merge([...glass.keys()]); this.panes = group(engine.forward, G, mat.pane?.(engine, inst) ?? glassMaterial(engine, inst), 'glass'); release(G.geo); }
    if (this.moving) for (const g of this.casts) g.moves = true; for (const s of sets) s.lods = null; // merged by now
  }
  send() { if (!this.stale) return; this.stale = false; const D = this.data; for (const s of this.sets) for (let i = 0; i < s.n; i++) { const k = s.base + i; D.set(k, s.M, i * 16); D.tint(k, s.T, i * 4); if (s.P) D.was(k, s.P, i * 16); } D.send(); }
  main(eye, wide) {
    this.send(); const G = this.view, W = this.panes; G.begin(); W?.begin();
    const mask = this.engine.opaque.roomMask;
    for (const s of this.sets) {
      const { c, solid, pane, base, far, fade } = s, more = s.finer ? this.engine.finer ?? 1 : 1, F = more > 1 ? s.F.map((f, i, a) => i < a.length - 1 ? Math.min(f * more, a.at(-1) * 0.8) : f) : s.F, L = F.length, zoom = Math.min(s.widest, wide / s.wide), b = s.ball; if (b && (outside(b[0], b[1], b[2], b[3]) || (Math.sqrt((b[0] - eye.x) ** 2 + (b[1] - eye.y) ** 2 + (b[2] - eye.z) ** 2) - b[3]) * zoom > far)) continue;
      for (let i = 0; i < s.limit; i++) {
        const x = c[i * 4], y = c[i * 4 + 1], z = c[i * 4 + 2], r = c[i * 4 + 3], dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) * zoom; if (d > far || r <= 0 || outside(x, y, z, r)) continue;
        if (mask && s.wallRadius && mask.hides(x, y, z, copyRadius(s, i))) continue;
        let l = 0; while (l < L && d > F[l]) l++; if (l >= L) continue; const t = (F[l] - d) / (F[l] * fade), k = base + i; // t runs 1 -> 0 across the band in which this level dissolves into the next
        if (t >= 1) { G.put(solid[l], k, 1); if (pane[l] >= 0) W.put(pane[l], k, 1); continue; } const f = Math.max(0.001, t); G.put(solid[l], k, f); if (pane[l] >= 0) W.put(pane[l], k, f); if (l + 1 < L) { G.put(solid[l + 1], k, -f); if (pane[l + 1] >= 0) W.put(pane[l + 1], k, 1 - f); }
      }
    } G.end(); W?.end();
  }
  shadow(n, eye, least) {
    this.send(); const G = this.casts[n]; for (const g of this.casts) g.visible = false;
    if (!G) return;
    G.begin();
    for (const s of this.sets) {
      const { c, F, cast, base, shadowBias: q, shadowFar } = s, L = F.length, b = s.ball; if (b && (outside(b[0], b[1], b[2], b[3]) || Math.sqrt((b[0] - eye.x) ** 2 + (b[1] - eye.y) ** 2 + (b[2] - eye.z) ** 2) * q - b[3] > shadowFar)) continue;
      for (let i = 0, end = least > 0 ? s.limit : s.n; i < end; i++) { const x = c[i * 4], y = c[i * 4 + 1], z = c[i * 4 + 2], r = c[i * 4 + 3]; if (r < least || outside(x, y, z, r)) continue; const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) * q; if (d - r > shadowFar) continue; let l = 0; while (l < L && d > F[l]) l++; if (l < L && cast[l] >= 0) G.put(cast[l], base + i, 1); }
    } G.end();
  }
}
class Shelves {
  constructor(engine) { this.engine = engine; this.bins = new Map(); this.done = []; this.moves = 'some'; (engine.sets ??= []).push(this); }
  add(set) { const { mat, geo } = set.lods[0], k = mat.main.id + layoutOf(geo); if (!this.bins.has(k)) this.bins.set(k, []); this.bins.get(k).push(set); }
  flush() { if (!this.bins.size) return; const bins = [...this.bins.values()]; this.bins.clear(); for (const sets of bins) { const live = sets.filter(s => s.n); if (live.length) this.done.push(new Shelf(this.engine, live[0].lods[0].mat, live)); } }
  // All shelves in this pass use the same camera. Read it again on every pass, even when reusing its object.
  main(cam) {
    this.flush(); aim(cam);
    const wide = Math.tan(cam.fov * Math.PI / 360);
    for (const s of this.done) s.main(cam.position, wide);
  }
  movers(f) { for (const s of this.done) if (s.moving) for (const t of s.sets) for (let i = 0; i < t.n; i++) if (t.c[i * 4 + 3] > 0) f(t.c[i * 4], t.c[i * 4 + 1], t.c[i * 4 + 2], t.c[i * 4 + 3]); }
  // what: 'still' or 'moving' for only that half, see lamps.shadows.js.
  shadow(cam, eye, what) {
    this.flush();
    const { cams, size } = this.engine.shadows, n = cams.indexOf(cam);
    if (n >= 0) aim(cam);
    const least = n < 0 ? 0 : (cam.right - cam.left) / size * 1.2; // what is smaller than a texel casts nothing
    for (const s of this.done) if (!what || s.moving === (what === 'moving')) s.shadow(n, eye, least);
  }
}
const all = new WeakMap(), shelves = engine => { let s = all.get(engine); if (!s) all.set(engine, s = new Shelves(engine)); return s; };
// A single object that moves: remembers last frame's matrix so motion vectors are right. still: it is set down once, so street lamps may keep its shadow.
export function mover(engine, geo, { glass = null, tint = [1, 1, 1], still = false } = {}) {
  const m = assetMaterial(), o = new THREE.Mesh(geo, m.main), s = new THREE.Mesh(geo, m.shadow), g = glass && new THREE.Mesh(glass, glassMaterial(engine)), prev = new THREE.Matrix4(); const t = new THREE.Vector4(...tint, 1);
  const hook = (mesh, mat) => { mesh.onBeforeRender = () => { mat.uniforms.uPrevModel.value = prev; mat.uniforms.uTint.value = t; mat.uniformsNeedUpdate = true; }; }; hook(o, m.main); hook(s, m.shadow); for (const x of [o, s, g]) if (x) { x.matrixAutoUpdate = false; x.frustumCulled = true; } engine.opaque.add(o); engine.casters.add(s); if (g) engine.forward.add(g); let first = true;
  if (!still) { if (!geo.boundingSphere) geo.computeBoundingSphere(); const b = geo.boundingSphere, c = new THREE.Vector3(); s.moves = true; (engine.sets ??= []).push({ moves: true, main() {}, shadow() {}, movers(f) { if (s.visible && !first) { c.copy(b.center).applyMatrix4(s.matrixWorld); f(c.x, c.y, c.z, b.radius); } } }); }
  return { mesh: o, prev, setMatrix(M, dt) { if (first || dt === 0) prev.copy(M); else prev.copy(o.matrixWorld); first = false; for (const x of [o, s, g]) if (x) { x.matrix.copy(M); x.matrixWorld.copy(M); } }, set visible(v) { for (const x of [o, s, g]) if (x) x.visible = v; } };
}
