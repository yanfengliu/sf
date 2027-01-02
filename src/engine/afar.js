import * as THREE from 'three';
import { Pass, rt, depthSheet } from './common.js';
import { frame } from './materials.js';
import { stretch } from './batch.js';

// Shade and sky for the whole city, beyond the reach of the shadow maps.
// Everything that stands is measured once from straight above, trees included. From those heights follow two numbers for every spot: how high one has to be to see the sun,
// and how high the surroundings are on average. Both stay valid until the sun moves, so a frame pays for one or two lookups.
export const AFAR = /* glsl */`
uniform sampler2D tFar0, tFar1; uniform vec4 uFar0, uFar1; uniform float uFarOn; // west, north, size, texel: 4 to 5 km around Russian Hill, then the whole city
// Sea and far land sink with the curve of the earth from eight kilometres on (src/world/water.js, bay.js), the measured heights do not: whatever lies below the sea is asked for at its level.
vec3 afloat(vec3 p) { return vec3(p.x, max(p.y, 0.95), p.z); }
bool farAt(vec3 p, vec2 n, out vec2 s, out float tx) {
  tx = uFar0.w; vec2 q = (p.xz + n * tx * 1.4 - uFar0.xy) / uFar0.z; vec2 e = min(q, 1.0 - q); if (min(e.x, e.y) > 0.004) { s = textureLod(tFar0, vec2(q.x, 1.0 - q.y), 0.0).rg; return true; }
  tx = uFar1.w; q = (p.xz + n * tx * 0.8 - uFar1.xy) / uFar1.z; e = min(q, 1.0 - q); if (min(e.x, e.y) > 0.004) { s = textureLod(tFar1, vec2(q.x, 1.0 - q.y), 0.0).rg; return true; } return false; }
// Leaves ask with the way to the sun in place of a normal. The heights know a crown as a solid pillar, and in the shade of itself all of it but the top would be black. So a leaf asks from where its ray has left its own crown, some metres on towards the sun: that side of a tree is light and the other dark, and houses and other trees shade it as before.
// The sun is half a degree wide. Behind a house it goes within a hand's breadth, behind a hill two kilometres away it takes twenty metres of height from the first bit of it to the last: the third number of the wide level says how many (half of them).
float farSun(vec3 p, vec3 N, vec3 L) { vec2 s; float tx; if (dot(N, L) > 0.9995) { p += L * min(7.0 / max(length(L.xz), 0.3), 20.0); N = vec3(0.0); } if (uFarOn < 0.5 || !farAt(p, N.xz, s, tx)) return 1.0; p = afloat(p); float h = p.y - s.x, w = 0.0; if (abs(h) < 26.0) { vec2 q = (p.xz - uFar1.xy) / uFar1.z; w = textureLod(tFar1, vec2(q.x, 1.0 - q.y), 0.0).b; } return smoothstep(min(-0.15 - 0.62 * tx, -w), max(0.05, w), h); }
// Share of the sky a surface sees between the houses around it: a street is about as deep as they are high on average.
float farSky(vec3 p, vec3 N) { vec2 s; float tx; if (uFarOn < 0.5 || !farAt(p, N.xz * 2.0, s, tx)) return 1.0; p = afloat(p); float m = max(s.y - p.y, 0.0) / 4.6; return inversesqrt(1.0 + m * m); }
`;
const LEVELS = [{ box: [-2560, -2560, 5120], px: 4096, reach: 10 }, { box: [-9600, -3600, 15360], px: 3072, reach: 10, soft: true }]; // soft: knows how far away it is what hides the sun

export class Afar {
  constructor(engine) {
    this.e = engine; const R = { format: THREE.RedFormat }, RG = { format: THREE.RGFormat }; this.levels = LEVELS.map(({ box: [x, z, s], px, reach, soft }) => ({ x, z, s, px, reach, soft, tx: s / px, h: rt(px, px, RG) /* heights; and where a crown is the highest thing, that height once more: mirrors show it as leaves */, out: rt(px, px, soft ? {} : RG), mean: rt(px / 4, px / 4, R) }));
    this.u = { tFar0: { value: this.levels[0].out.texture }, tFar1: { value: this.levels[1].out.texture }, uFar0: { value: new THREE.Vector4(...LEVELS[0].box, this.levels[0].tx) }, uFar1: { value: new THREE.Vector4(...LEVELS[1].box, this.levels[1].tx) }, uFarOn: { value: 0 } };
    this.pH = new Pass(`uniform sampler2D tD0; uniform vec2 uCam0; out vec4 o; void main() { o = vec4(max(uCam0.x - (1.0 - texelFetch(tD0, ivec2(gl_FragCoord.xy), 0).r) * uCam0.y, 0.95), -999.0, 0.0, 1.0); }`, { tD0: { value: null }, uCam0: { value: new THREE.Vector2() } }, { name: 'far height' });
    const src = { tS: { value: null } }; this.pFirst = new Pass(`in vec2 vUv; uniform sampler2D tS; uniform vec4 uGo; out vec4 o; void main() { o = vec4(textureLod(tS, vUv + uGo.xy, 0.0).r - uGo.z, uGo.w, 0.0, 1.0); }`, { ...src, uGo: { value: new THREE.Vector4() } }, { name: 'far shade start' });
    // Twice the distance with every pass: the best view of the sun from here, or from as far ahead as has been looked already. Beside it how far away that is.
    this.pStep = new Pass(`in vec2 vUv; uniform sampler2D tS; uniform vec4 uGo; out vec4 o; void main() { vec2 q = vUv + uGo.xy, a = textureLod(tS, vUv, 0.0).rg; if (q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0) { vec2 b = textureLod(tS, q, 0.0).rg + vec2(-uGo.z, uGo.w); if (b.x > a.x) a = b; } o = vec4(a, 0.0, 1.0); }`, { tS: { value: null }, uGo: { value: new THREE.Vector4() } }, { name: 'far shade' });
    this.pMean = new Pass(`in vec2 vUv; uniform sampler2D tS; uniform vec3 uGo; out vec4 o; void main() { float s = 0.0, w = 0.0; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.0); s += textureLod(tS, vUv + uGo.xy * float(i), 0.0).r * k; w += k; } o = vec4(s / w); }`, { tS: { value: null }, uGo: { value: new THREE.Vector3() } }, { name: 'far mean' });
    this.pUp = new Pass(`in vec2 vUv; uniform sampler2D tS, tLow, tFlat; out vec4 o; void main() { o = vec4(textureLod(tLow, vUv, 0.0).r + textureLod(tS, vUv, 0.0).r - textureLod(tFlat, vUv, 0.0).r); }`, { tS: { value: null }, tLow: { value: null }, tFlat: { value: null } }, { name: 'far up' });
    this.pOut = new Pass(`in vec2 vUv; uniform sampler2D tS, tM; uniform float uRise; out vec4 o; void main() { vec2 s = textureLod(tS, vUv, 0.0).rg; o = vec4(s.x, textureLod(tM, vUv, 0.0).r, s.y * 0.00465 * (1.0 + uRise * uRise), 1.0); }`, { tS: { value: null }, tM: { value: null }, uRise: { value: 0 } }, { name: 'far done' });
  }
  // skip(mesh): bridges and wires would throw the shade of a solid wall. ground(mesh): the land itself. trees: { n, C, D, columns? } as kept by the forest (centre and radius, foot).
  measure(skip, trees, ground) { this.how = { skip, trees, ground }; for (const _ of this.steps(true)) void _; }
  // Much has been put up since: everything is measured once more, a step with every frame, and then the shade follows (relight). Until that is done the old numbers stay in force.
  again() { if (this.ready) this.redo = this.steps(false); }
  *steps(first) {
    const { skip, trees, ground } = this.how, e = this.e, r = e.r, was = new THREE.Vector3(), sc = r.autoClear, pause = () => { frame.uCam.value.copy(was); r.setRenderTarget(null); }; let dots = null; was.copy(frame.uCam.value);
    if (first) { for (const s of e.sets) s.flush?.(); e.settle?.(); } else for (let n = 0; n < 90 && e.sets.some(s => s.dissolving?.()); n++) yield; // a house that is just dissolving into view would have holes
    if (trees?.n) {
      // The forest already has every foot on the graphics card in survey order.
      // Other sets of trees can still supply their centres and feet alone.
      const { C, D, n, positions } = trees, image = positions?.texture?.image;
      const { step = 12, foot = 1 } = trees.columns ?? {};
      const packed = image && image.width === positions.across * positions.stride && image.height * positions.across >= n;
      const a = new Float32Array(n * (packed ? 2 : 5));
      for (let i = 0, j = 0, k = foot, p = 0; i < n; i++, j += 4, k += step) {
        const H = (C[j + 1] - D[k]) * 2, q = C[j + 3] / 1.05;
        if (!packed) { a[p++] = C[j]; a[p++] = D[k]; a[p++] = C[j + 2]; }
        a[p++] = H; a[p++] = Math.sqrt(Math.max(1, q * q - H * H / 4));
      }
      const g = new THREE.BufferGeometry();
      if (packed) { g.setAttribute('size', new THREE.BufferAttribute(a, 2)); g.setDrawRange(0, n); }
      else {
        const b = new THREE.InterleavedBuffer(a, 5);
        g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0));
        g.setAttribute('size', new THREE.InterleavedBufferAttribute(b, 2, 3));
      }
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
      const coord = packed ? 'uniform highp usampler2D tTree; uniform ivec2 uRows;' : 'in vec3 position;';
      const lookup = packed ? 'int y = gl_VertexID / uRows.x; vec3 position = uintBitsToFloat(texelFetch(tTree, ivec2((gl_VertexID - y * uRows.x) * uRows.y, y), 0).xyz); ' : '';
      const m = this[packed ? 'crownMaterial' : 'dotMaterial'] ??= new THREE.RawShaderMaterial({ name: packed ? 'tree crowns' : '', glslVersion: THREE.GLSL3, uniforms: { uB: { value: new THREE.Vector4() }, tTree: { value: null }, uRows: { value: new THREE.Vector2() } }, vertexShader: `precision highp float; ${coord} in vec2 size; uniform vec4 uB; flat out vec2 vS; void main() { ${lookup}vec2 q = (position.xz - uB.xy) / uB.z; gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.5, 1.0); gl_PointSize = max(2.0 * size.y / uB.w, 1.0); vS = vec2(position.y, size.x); }`, fragmentShader: `precision highp float; flat in vec2 vS; out vec4 o; void main() { vec2 c = gl_PointCoord * 2.0 - 1.0; float d = dot(c, c); if (d > 1.0) discard; o = vec4(vS.x + vS.y * (0.62 + 0.38 * sqrt(1.0 - d)) - 0.4); }`, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
      if (packed) {
        m.uniforms.tTree.value = positions.texture;
        m.uniforms.uRows.value.set(positions.across, positions.stride);
        m.uniformsNeedUpdate = true;
      }
      dots = new THREE.Points(g, m); dots.frustumCulled = false; }
    for (const L of this.levels) {
      if (!first) { yield; was.copy(frame.uCam.value); } const Y = 2000, range = 2050, cam = new THREE.OrthographicCamera(-L.s / 2, L.s / 2, L.s / 2, -L.s / 2, 0, range); cam.position.set(L.x + L.s / 2, Y, L.z + L.s / 2); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0))); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
      const look = (px, to, wants) => { // heights of everything wanted, seen from above
        const t = new THREE.WebGLRenderTarget(px, px, { format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(px, px, THREE.FloatType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter;
        const all = e.casters.children.map(o => [o, o.visible]); for (const [o, v] of all) o.visible = v && wants(o); depthSheet(r, t); r.setRenderTarget(t); r.clear(true, true, false); r.render(e.casters, cam); for (const [o, v] of all) o.visible = v;
        const u = this.pH.uniforms; u.tD0.value = t.depthTexture; u.uCam0.value.set(Y, range); this.pH.render(r, to); t.dispose();
      };
      frame.uCam.value.copy(cam.position); frame.uBeam.value.set(0, 1, 0, 0); for (const s of e.sets) s.shadow?.(cam, cam.position); look(L.px, L.h, o => !skip(o));
      if (dots) { dots.material.uniforms.uB.value.set(L.x, L.z, L.s, L.tx); const s = new THREE.Scene(); s.add(dots); r.autoClear = false; r.setRenderTarget(L.h); r.render(s, cam); r.autoClear = sc; }
      if (!first) { pause(); yield; was.copy(frame.uCam.value); frame.uCam.value.copy(cam.position); }
      // How high things stand on average within some 25 m, put on top of the land right here: a hillside does not hide the sky from its own foot. From a quarter of the resolution.
      const q = L.px / 4, R = { format: THREE.RedFormat }, a = rt(q, q, R), mean = rt(q, q, R), low = rt(q, q, R), flat = rt(q, q, R), m = this.pMean.uniforms, d = Math.max(1.6 * L.tx * 4, 6.5) / L.s, blur = (from, to) => { m.tS.value = from.texture; m.uGo.value.set(d, 0, 0); this.pMean.render(r, a); m.tS.value = a.texture; m.uGo.value.set(0, d, 0); this.pMean.render(r, to); };
      look(q, low, ground); blur(L.h, mean); blur(low, flat); const u = this.pUp.uniforms; u.tS.value = mean.texture; u.tLow.value = low.texture; u.tFlat.value = flat.texture; this.pUp.render(r, L.mean); for (const t of [a, mean, low, flat]) t.dispose(); pause();
    }
    if (dots) dots.geometry.dispose(); if (first) e.first = this.ready = true;
  }
  // Something large has been put up since: only its own heights are added. list: [[geometry, starts, counts], …], stretches of its index.
  more(list) {
    const e = this.e, r = e.r, sc = r.autoClear, scene = new THREE.Scene(); if (!this.ready) return;
    const m = this.heightMaterial ??= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uB: { value: new THREE.Vector4() } }, vertexShader: 'precision highp float; in vec3 position; uniform vec4 uB; out float vY; void main() { vec2 q = (position.xz - uB.xy) / uB.z; gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.5, 1.0); vY = position.y; }', fragmentShader: 'precision highp float; in float vY; out vec4 o; void main() { o = vec4(vY, -999.0, 0.0, 1.0); }', depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    for (const [g, s, n] of list) scene.add(stretch(g, m, s, n)); const cam = new THREE.OrthographicCamera(); r.autoClear = false; for (const L of this.levels) { m.uniforms.uB.value.set(L.x, L.z, L.s, L.tx); m.uniformsNeedUpdate = true; r.setRenderTarget(L.h); r.render(scene, cam); } r.autoClear = sc; r.setRenderTarget(null); this.relight();
  }
  // The sun has moved. now: finish at once instead of a few passes per frame.
  relight(now = false) { if (!this.ready) return; if (!this.work) this.work = this.levels.map(L => [0, 1].map(() => rt(L.px, L.px, { format: L.soft ? THREE.RGFormat : THREE.RedFormat }))); this.job = { l: 0, k: -1 }; if (now) while (this.job) this.advance(); }
  advance() {
    if (this.redo) { if (this.redo.next().done) { this.redo = null; this.relight(); } return; } if (!this.job) return; const r = this.e.r, sun = this.e.sky.light;
    for (let n = 0; n < 3 && this.job; n++) {
      const j = this.job, L = this.levels[j.l], W = this.work[j.l], flat = Math.hypot(sun.x, sun.z) || 1e-4, dx = sun.x / flat, dz = sun.z / flat, rise = Math.max(sun.y, 0.012) / flat, go = (u, t) => u.uGo.value.set(dx * t / L.s, -dz * t / L.s, t * rise, t);
      if (j.k < 0) { const u = this.pFirst.uniforms; u.tS.value = L.h.texture; go(u, 0.8 * L.tx); this.pFirst.render(r, W[0]); j.k = 0; }
      else if (j.k < L.reach) { const u = this.pStep.uniforms; u.tS.value = W[j.k & 1].texture; go(u, L.tx * 2 ** j.k); this.pStep.render(r, W[(j.k + 1) & 1]); j.k++; }
      else { const u = this.pOut.uniforms; u.tS.value = W[j.k & 1].texture; u.tM.value = L.mean.texture; u.uRise.value = rise; this.pOut.render(r, L.out); for (const t of W) t.dispose(); if (++j.l < this.levels.length) j.k = -1; else { this.job = null; this.u.uFarOn.value = 1; this.work = null; } }
    }
    r.setRenderTarget(null);
  }
}
