// What stands round a vehicle, as its paint, its chrome and its panes mirror it: two pictures of the whole city, taken once while nobody looks, one from a place beside its left side and one from beside its right, each with how far away everything is.
//   const A = new Around(sf);   await A.take(M, { out, up, back, hour, day, stop })     M: where the vehicle stands (Matrix4). out, up, back: how far beside its middle, above its road and behind its middle the pictures are taken, metres. Without an hour in the light of the moment. stop: { now: true } ends it before the next of the ten directions: then there are no pictures, A.ready stays false, and camera and hour are as they were
//   A.uniforms    for materials that write MIRRORED into their text (shell.js) and then ask mirrored(place in the city, direction, its steps to the next pixel, …)
//   A.on(false)   as if there were no pictures; A.dispose()
// Why two: whatever leaves a side of a car leaves it to that side, and from beside it one sees all of that, also the road at its foot with the shade of the car on it. What goes up, ahead and back is in both, and there one goes over into the other.
// Why distances: a hedge a metre away stands elsewhere in the door than in the wing. A ray is followed through the picture until it reaches what is there, so near things are mirrored where they belong and slide along the car as it rolls by.
// The engine draws five directions for each place on the canvas of the page, with everything that belongs to a picture, as for the eye of a bird (../../birds/sight.js). They are laid into a round map: its middle is straight out from the side, a place q in it is the direction that makes the half angle asin |q| with that. Every spot of the map covers as much of the city as every other.
import * as THREE from 'three';
import { Pass, compiled, rt } from '../../../engine/common.js';

const FACES = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], REACH = 0.8; // how far the map goes: 106 degrees from its middle to the middle of an edge
const ROUND = /* glsl */`
#define REACH ${REACH.toFixed(3)}
`;
// Text for a fragment shader. mirrored(): p: a place in the city, R: the direction in which it is looked at from there, dpx, dpy, dRx, dRy: how both change to the next pixel; soft: how much wider than a pixel (radians). side: the right of the vehicle, in the city
export const MIRRORED = ROUND + /* glsl */`
uniform sampler2D tRound, tFar; uniform vec3 uRoundAt[2], uRoundSide; uniform mat3 uRoundM[2]; uniform vec4 uRound; // uRound.x: 1 when there are pictures. What they hold is without the gain of the night (uGain)
vec2 roundQ(int s, vec3 d) { vec3 m = uRoundM[s] * normalize(d); return m.xy / sqrt(max(2.0 + 2.0 * m.z, 0.04)); }
vec2 roundUv(int s, vec2 q) { q = clamp(q / REACH, -0.99, 0.99) * 0.5 + 0.5; return vec2((q.x + float(s)) * 0.5, q.y); }
vec3 roundAt(int s, vec3 o, vec3 R, vec3 dpx, vec3 dpy, vec3 dRx, vec3 dRy, float soft) {
  float t0 = 0.0, t = 0.10; bool hit = false;
  for (int i = 0; i < 13; i++) { vec3 x = o + R * t; float l = length(x), near = textureLod(tFar, roundUv(s, roundQ(s, x)), 0.0).r; // one over the distance, 0: nothing but sky
    if (near * l > 1.02 && (uRoundM[s] * x).z > -0.12 * l && distance(x / (near * l), o) > 0.07) { hit = true; break; } /* a pole does not mirror itself */ t0 = t; t *= 1.62; }
  if (hit) { for (int i = 0; i < 6; i++) { float m = 0.5 * (t0 + t); vec3 x = o + R * m; if (textureLod(tFar, roundUv(s, roundQ(s, x)), 0.0).r * length(x) > 1.0) t = m; else t0 = m; }
    vec3 x = o + R * t; if (textureLod(tFar, roundUv(s, roundQ(s, x)), 0.0).r * length(x) > 1.25) t = 300.0; } // it went by behind something thin
  else t = 300.0;
  vec3 x = o + R * t; vec2 q = roundQ(s, x), a = roundQ(s, x + dpx + dRx * t) - q, b = roundQ(s, x + dpy + dRy * t) - q; vec2 k = vec2(0.25, 0.5) / REACH; float w = soft * 0.5; // on the map a radian is half as long as on the ball
  a += normalize(a + 1e-9) * w; b += normalize(b + 1e-9) * w; return textureGrad(tRound, roundUv(s, q), a * k, b * k).rgb; }
vec3 mirrored(vec3 p, vec3 R, vec3 dpx, vec3 dpy, vec3 dRx, vec3 dRy, float soft) {
  float r = smoothstep(-0.08, 0.08, dot(R, uRoundSide)); vec3 c = vec3(0.0); if (r < 1.0) c += (1.0 - r) * roundAt(0, p - uRoundAt[0], R, dpx, dpy, dRx, dRy, soft); if (r > 0.0) c += r * roundAt(1, p - uRoundAt[1], R, dpx, dpy, dRx, dRy, soft); return c; }
`;
// One direction of one picture laid into its half of the map. The brightness is what the engine worked out, without its gain; the disc of the sun is cut off, for whoever mirrors it draws it sharp and with its own shade.
const LAY = ROUND + /* glsl */`uniform sampler2D tIn; uniform highp sampler2D tD; uniform mat3 uFace; uniform vec2 uDz; uniform vec3 uK; in vec2 vUv; out vec4 o; // uK: gain, cap, 1 for distances
void main() { vec3 c = vec3(0.0); vec2 size = vec2(dFdx(vUv.x), dFdy(vUv.y)) * 2.0; for (int i = 0; i < 16; i++) { vec2 q = (vUv * 2.0 - 1.0 + (vec2(i & 3, i >> 2) - 1.5) * 0.25 * size) * REACH; float l2 = dot(q, q); if (l2 > 0.98) { q *= sqrt(0.98 / l2); l2 = 0.98; } vec3 d = uFace * vec3(2.0 * sqrt(1.0 - l2) * q, 1.0 - 2.0 * l2), a = abs(d); // d: seen from the camera, z behind it
    if (d.z >= 0.0 || a.z < a.x || a.z <= a.y) continue; vec2 uv = d.xy / a.z * 0.5 + 0.5; if (uK.z > 0.5) { float z = textureLod(tD, uv, 0.0).r; c += z <= 0.0 ? 0.0 : (z + uDz.y) / uDz.x * a.z; } else c += min(textureLod(tIn, uv, 0.0).rgb / uK.x, vec3(uK.y)); }
  o = vec4(c / 16.0, 1.0); }`;

export class Around {
  constructor(sf) {
    this.sf = sf; const two = make => ({ value: [make(), make()] }); this.uniforms = { tRound: { value: null }, tFar: { value: null }, uRoundAt: two(() => new THREE.Vector3()), uRoundM: two(() => new THREE.Matrix3()), uRoundSide: { value: new THREE.Vector3(1, 0, 0) }, uRound: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.pass = new Pass(LAY, { tIn: null, tD: null, uFace: { value: new THREE.Matrix3() }, uDz: { value: new THREE.Vector2() }, uK: { value: new THREE.Vector3(1, 1.5, 0) } }, { name: 'around', blending: THREE.AdditiveBlending });
  }
  get ready() { return this.uniforms.uRound.value.x > 0; }
  on(is) { this.uniforms.uRound.value.x = is && this.tex ? 1 : 0; }
  async take(M, { out = 1.32, up = 1.05, back = -0.2, hour, day, size = 2560, frames = 12, stop } = {}) {
    const { sf, uniforms: U } = this, e = sf.engine, c = e.camera, V = THREE.Vector3, over = () => this.gone || stop?.now; await compiled(e.r, this.pass); if (over()) return this;
    const was = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, aspect: c.aspect, near: c.near, macro: e.macro, shutter: e.shutter, hour: sf.time, day: sf.day, eye: sf.eye, view: c.view && { ...c.view }, debug: e.debug, jitter: e.jitter };
    this.tex ??= rt(size * 2, size, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, mips: true }); this.tex.texture.anisotropy = 8; this.far ??= rt(1536, 768, { type: THREE.HalfFloatType, format: THREE.RedFormat }); this.on(false);
    const right = new V(1, 0, 0).transformDirection(M); right.y = 0; right.normalize(); U.uRoundSide.value.copy(right);
    const stand = at => { e.macro = null; e.shutter = null; e.debug = 0; e.jitter = true; sf.eye = undefined; if (c.view?.enabled) c.clearViewOffset(); c.position.copy(at); c.near = 0.05; c.fov = 90; c.aspect = 1; };
    try {
      stand(new V(-out, up, back).applyMatrix4(M)); c.updateProjectionMatrix(); this.taking = true; const light = hour !== undefined || day !== undefined; if (light) sf.setTime(hour ?? sf.time, day ?? sf.day); await sf.settle?.(); if (over()) return this; if (light) { e.bounce?.relight(3); e.afar.relight(true); }
      const clear = e.r.autoClear, m = new THREE.Matrix4(), O = new V(), to = new V(), upwards = new V(), u = this.pass.uniforms; for (const t of [this.tex, this.far]) { t.scissorTest = false; e.r.setRenderTarget(t); e.r.setClearColor(0, 0); e.r.clear(true, false, false); }
      for (const s of [0, 1]) {
        const at = U.uRoundAt.value[s].set(s ? out : -out, up, back).applyMatrix4(M), Z = right.clone().multiplyScalar(s ? 1 : -1), X = new V(0, 1, 0).cross(Z).normalize(), Y = new V().crossVectors(Z, X), Q = U.uRoundM.value[s].set(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z) /* the city → the map */, city = Q.clone().transpose(); stand(at);
        for (const f of FACES) {
          if (s || f !== FACES[0]) { await new Promise(ok => setTimeout(ok)); if (over()) return this; stand(at); } // a click gets its turn between two of them
          to.set(...f).applyMatrix3(city); upwards.set(...f[1] ? [0, 0, -f[1]] : [0, 1, 0]).applyMatrix3(city); m.lookAt(O.set(0, 0, 0), to, upwards); c.quaternion.setFromRotationMatrix(m); c.updateProjectionMatrix(); e.reset(); for (let i = 0; i < frames; i++) e.render(1 / 60, sf.clock);
          u.tIn.value = e.hist[e.frameNo & 1].texture; u.tD.value = e.gb.depthTexture; u.uDz.value.set(c.projectionMatrix.elements[14], c.projectionMatrix.elements[10]); u.uFace.value.setFromMatrix4(m).transpose().multiply(city); e.r.autoClear = false; for (const [t, far] of [[this.tex, 0], [this.far, 1]]) { u.uK.value.set(e.sky.gain, 1.5, far); const { width: w, height: h } = t; t.viewport.set(s * w / 2, 0, w / 2, h); t.scissor.set(s * w / 2, 0, w / 2, h); t.scissorTest = true; this.pass.render(e.r, t); t.scissorTest = false; t.viewport.set(0, 0, w, h); } e.r.autoClear = clear;
        }
      }
      u.tIn.value = u.tD.value = null; U.tRound.value = this.tex.texture; U.tFar.value = this.far.texture; this.on(true); this.hour = sf.time; this.day = sf.day;
    } finally {
      this.taking = false; e.debug = was.debug; e.jitter = was.jitter; if (!this.gone) /* whoever took the vehicle away in the meantime has put camera and hour where they want them */ { e.macro = was.macro; e.shutter = was.shutter; sf.eye = was.eye; c.position.copy(was.p); c.quaternion.copy(was.q); c.fov = was.fov; c.aspect = was.aspect; c.near = was.near; if (was.view?.enabled) { const v = was.view; c.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); } c.updateProjectionMatrix(); if (sf.time !== was.hour || sf.day !== was.day) { sf.setTime(was.hour, was.day); e.bounce?.relight(3); e.afar.relight(true); } } e.r.setRenderTarget(null); e.reset();
    }
    return this;
  }
  dispose() { this.gone = true; this.on(false); this.tex?.dispose(); this.far?.dispose(); this.tex = this.far = this.uniforms.tRound.value = this.uniforms.tFar.value = null; this.pass.material.dispose(); Pass.all.delete(this.pass); }
}
