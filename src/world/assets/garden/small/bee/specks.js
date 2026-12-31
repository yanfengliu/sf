// Draws the bees of the city that are further than an arm's length away: two small meshes (./speck.js), one honeybee and one bumblebee, as often as they are needed.
//   const d = await openSpecks(engine, got)     got: { honey, bumble }, built by ../build.worker.js
//   d.draw([{ kind, load, fade, now, was }])    once a picture, before it is drawn; now and was: { C, A, air } this moment and one picture ago
//   d.casts(near)                               see ../flock.js
// Where a bee is thinner than a pixel it is drawn a pixel thick and left out in as many pictures as it is too thick.
import * as THREE from 'three';
import { gMaterial } from '../../../../../engine/materials.js';
import { compiled } from '../../../../../engine/common.js';
import { Flock, body, placed } from '../flock.js';
import { PART, SPAN } from './speck.js';

const KINDS = ['honey', 'bumble'];
const VERT = /* glsl */`
in vec4 aP, aQ, aN, aM, aC, iC, iY, iZ, jC, jY, jZ; uniform mat4 uClip, uNow, uWas; uniform vec3 uAt, uEye; uniform float uPix; out vec3 vTint, vAt; out vec2 vLook; flat out float vPart;
// C: middle of the chest and how much of it is there; Y: what is above it and how far it is in the air; Z: what is behind it and how big its load is
void main() {
  float part = floor(aP.w * 8.0 + 0.5), air = iY.w, shows = part == ${PART.FOLDED}.0 ? 1.0 - step(0.5, air) : part == ${PART.HAZE}.0 ? step(0.5, air) : part == ${PART.LOAD}.0 ? step(0.05, iZ.w) : 1.0, wide = max(1.0, 1.35 * uPix * length(iC.xyz - uEye) / 0.0046);
  vec3 q = mix(aP.xyz, aQ.xyz, air) * ${(SPAN / 1000).toFixed(4)} * wide * shows, n = normalize(mix(aN.xyz, aM.xyz, air)), p = iC.xyz + cross(iY.xyz, iZ.xyz) * q.x + iY.xyz * q.y + iZ.xyz * q.z, was = jC.xyz + cross(jY.xyz, jZ.xyz) * q.x + jY.xyz * q.y + jZ.xyz * q.z;
  vTint = aC.rgb * aC.rgb; vAt = mix(aP.xyz, aQ.xyz, air) * ${SPAN}.0; vPart = part; vLook = vec2(aQ.w * 8.0, iC.w * (part == ${PART.HAZE}.0 ? aN.w : part == ${PART.FOLDED}.0 ? 0.42 : 1.0) / (wide * wide)); 
#ifndef SHADOW
  vWorld = uAt + p; vN = cross(iY.xyz, iZ.xyz) * n.x + iY.xyz * n.y + iZ.xyz * n.z; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#endif
  gl_Position = uClip * vec4(p, 1.0);
}`;
const FRAG = /* glsl */`
in vec3 vTint, vAt; in vec2 vLook; flat in float vPart; uniform float uBig;
float fuzz(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
void main() {
  if (dn(uFrameNo) >= vLook.y) discard; vec3 c = vTint, N = normalize(vN); if (!gl_FrontFacing) N = -N; float rough = 0.75;
  if (vPart == ${PART.RINGS}.0) { // bands: a honeybee's rings are amber or felted in front and dark behind, a bumblebee has one yellow ring near the end
    float r = vLook.x, k = floor(r), t = r - k, w = clamp(fwidth(r) * 1.4, 0.0, 1.0); if (uBig > 0.5) c = mix(vec3(0.016, 0.013, 0.012), vec3(0.46, 0.335, 0.090), smoothstep(2.9, 3.05, r) * (1.0 - smoothstep(3.9, 4.1, r)));
    else { vec3 dark = vec3(0.036, 0.022, 0.014), front = k < 0.5 ? vec3(0.22, 0.115, 0.036) : k < 2.5 ? vec3(0.33, 0.165, 0.050) : vec3(0.26, 0.195, 0.115); c = mix(mix(front, dark, smoothstep(0.42, 0.72, t)), mix(front, dark, 0.45), w); } rough = 0.55; }
  if (vPart == ${PART.FOLDED}.0 || vPart == ${PART.HAZE}.0) { vec3 V = normalize(uCam - vWorld); N = normalize(N + V * 0.4); rough = 0.35; }
  else { // fur: tufts that let one look into the dark between them, at least from near
    vec3 q = vAt * 2.6, f = fract(q), i = floor(q); f = f * f * (3.0 - 2.0 * f); float px = length(fwidth(vAt)), a = mix(mix(mix(fuzz(i), fuzz(i + vec3(1, 0, 0)), f.x), mix(fuzz(i + vec3(0, 1, 0)), fuzz(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(fuzz(i + vec3(0, 0, 1)), fuzz(i + vec3(1, 0, 1)), f.x), mix(fuzz(i + vec3(0, 1, 1)), fuzz(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    c *= mix(0.92, 0.55 + 0.75 * a, 1.0 - smoothstep(0.15, 0.6, px)); rough = 0.9; }
  float under = clamp(vAt.y * 0.22 + 0.75, 0.30, 1.0) * mix(0.62, 1.0, smoothstep(0.0, 0.9, abs(vAt.z - 1.9))); writeG(c, N, rough, 0.0, 0.0, 0.0, vPart == ${PART.RINGS}.0 || vPart == 0.0 ? under : 1.0);
}`;

const SHADE = /* glsl */`in vec2 vLook; uniform float uFrameNo; out vec4 o; void main() { if (hash12(gl_FragCoord.xy + 13.7 * mod(uFrameNo, 61.0)) >= vLook.y) discard; o = vec4(1.0); }`; // wings let light through, whether they lie folded or beat

class Specks {
  async open(engine, got) {
    const uniforms = { ...placed(), uBig: { value: 0 } }, { main: mat, shadow: shade } = gMaterial({ name: 'bee-far', vert: VERT, frag: FRAG, shadowFrag: SHADE, uniforms, side: THREE.DoubleSide }), ready = compiled(engine.r, mat, shade);
    this.kinds = await Promise.all(KINDS.map((kind, big) => { const s = got[kind]; return new Flock(engine, { name: 'bee-far', most: 16, rows: ['iC', 'iY', 'iZ', 'jC', 'jY', 'jZ'], mat, shade, uniforms, before: u => { u.uBig.value = big; } }).open({ attributes: { aP: [s.P, 4, true], aQ: [s.Q, 4, true], aN: [s.N, 4, true], aM: [s.M, 4, true], aC: [s.C, 4, true] }, index: s.I }); })); await ready; return this;
  }
  draw(list) { this.kinds.forEach((k, i) => k.draw(list.filter(b => b.kind === KINDS[i]), (D, i, b, O) => { body(D, i, b.now, O, b.fade, b.now.air, b.load); body(D, i + 12, b.was, O, b.fade, b.was.air, b.load); })); }
  casts(near) { for (const k of this.kinds) k.casts(near); }
  hide() { for (const k of this.kinds) k.hide(); }
}
export const openSpecks = (engine, got) => new Specks().open(engine, got);
