import * as THREE from 'three';
import { depthSheet } from './common.js';
import { frame } from './materials.js';
import { BEYOND } from './shadows.js';

// Pictures of something small or far away: 1 to 60 cm wide from very near, an eye, a finger, a bee, the stitches of a steering wheel; or through a long lens, the top of a bridge from five kilometres. The ordinary maps of the sun's shade lie round the camera and know neither.
//   engine.macro = { x, y, z, r }     the point in focus and how far round it things are looked at, in metres (r 0.02 to 300; three quarters of the width of the picture is about right). Set it again for every picture, or whenever the point moves. k: strength, 0 to 1
//   engine.macro = null               everything ordinary: nothing of this file is drawn, compiled or kept up to date
//   await engine.readyMacro()         beforehand, while nobody looks: has the shaders for it built, which would otherwise hold up the first picture that asks
// Three things change while it is set. The sun's shade comes from maps of its own: one for the ball of radius r round that point, with cells of about r / 2000, and one for a larger ball behind it, both with depths in 32 bits; farther out the ordinary maps go on. Shade in corners is gathered over the height of the picture instead of over a room. And corners are placed from the camera, not from the middle of the city (see uMacro in materials.js).
// Everything that throws a shadow in the ordinary maps throws one here, through the same pass and in its finest form (engine.shadows.fine is true meanwhile). What stands farther towards the sun than the maps reach, two metres or three times r, is left to the ordinary ones.
// Glass and whatever else lights itself: write FINE where SHADOW was in the text of the shader and add ...engine.nearby to its uniforms. sunShadow() is still called the same; it then asks these maps first. glassMaterial() in ../world/assets.js shows how a pane finds its place from the camera without the rounding of the city's metres.

const SUN = 0.00465, STEP = 1.6; // SUN: half the width of the sun, as a slope
// uFineM turns the city so that z points at the sun. For each of the two maps: uFineO: the camera in that frame, from the middle of the map, and the width of a cell. uFineR: half the width of the map, its upper end, its depth, the radius it is good for. uFineB: how many steps towards the sun, how high the first one reaches, how much longer each next one is, strength. uFineCam, uFineLo: the camera once more, for whoever knows only a place in the city.
export const FINE = BEYOND + /* glsl */`
uniform sampler2D tFine; uniform mat3 uFineM; uniform vec4 uFineO[2], uFineR[2], uFineB[2]; uniform vec3 uFineCam, uFineLo;
#ifndef FINE_RAYS
#define FINE_RAYS 6
#endif
#define SKIN_RAYS 12
// The topmost thing over a place of map l. at: the middle of the cell that was asked
float fineTop(int l, vec4 R, vec2 q, out vec2 at) {
  int n = textureSize(tFine, 0).y; float w = float(n); vec2 i = floor((q / R.x * 0.5 + 0.5) * w); at = ((i + 0.5) / w * 2.0 - 1.0) * R.x;
  return min(i.x, i.y) < 0.0 || max(i.x, i.y) >= w ? -1e3 : R.y - (1.0 - texelFetch(tFine, ivec2(i) + ivec2(l * n, 0), 0).r) * R.z; }
// Does a ray from q see its point s of the sun's disc? Up to the height at which a ray has moved by one cell a single look is enough; from there on each step is as much longer than the one before as B.z says, and what is found counts only where its height is the height of the ray. So an edge that touches is sharp and one a metre away a centimetre wide, both at the same spot.
// j: how far beside q to begin, in the plane of the spot (slope), or level with it where the plane falls: the next facet need not fall as steeply. own: what stands lower than this over the spot is taken for a part of the thing itself.
float fineRay(int l, vec4 R, vec4 B, vec3 q, vec2 slope, vec2 j, vec2 s, float bias, float own, float u) {
  vec2 at; float t0 = bias, t1 = B.y, go = pow(B.z, u), lo = 1e3, hi = 0.0, h = fineTop(l, R, q.xy + j, at) - q.z - max(dot(slope, at - q.xy), 0.0);
  if (h > bias) { if (h < t1) return 0.0; lo = bias; hi = t1; }
  for (float b = 0.0; b < B.x; b += 1.0) { t0 = t1; t1 *= B.z; h = fineTop(l, R, q.xy + j + s * t0 * go, at) - q.z - max(dot(slope, at - q.xy), 0.0);
    if (h >= t1) { lo = min(lo, t0); hi = t1; } // something higher hides what may stand here
    else if (h >= max(t0, own) || (h < hi && h > lo)) return 0.0; } // in the way; or it comes out from under what hid it, and reaches in under it as well
  return 1.0; }
// Share of the sun that a spot sees, for red, green and blue. n: the plane it lies in, in the frame of the map. skin: light that falls beside the spot comes up here too, red from a millimetre away, blue hardly at all, so the edge of a shadow is red and soft on skin. Skin is not flat: what rises no higher beside the spot than it is away from it counts as the same skin.
vec3 fineSun(int l, vec3 q, vec3 n, float own, bool skin, float noise) {
  vec4 R = uFineR[l], B = uFineB[l]; float cell = uFineO[l].w, phi = noise * 6.2831853, steep = n.z > 0.0 ? min(length(n.xy) / max(n.z, 1e-3), 40.0) : 0.0, bias = max(own, cell * (0.5 + 0.08 * steep + 0.02 * steep * steep)); vec2 slope = -normalize(n.xy + 1e-9) * steep;
#ifdef FINE_SKIN
  if (skin) { vec3 sum = vec3(0.0), all = vec3(1e-9);
    for (int k = 0; k < SKIN_RAYS; k++) { float t = (float(k) + fract(noise * 5.3)) / float(SKIN_RAYS), r = 3.2 * t * t, a = float(k) * 2.399963 + phi; vec3 w = sqrt(r) * r * exp(-r * r / vec3(2.0, 0.4, 0.09)) * vec3(1.0, 5.0, 22.0); // millimetres
      float seen = fineRay(l, R, B, q, slope, r * 0.001 * vec2(cos(a), sin(a)) + vogel(k, SKIN_RAYS, phi + 4.0) * 0.8 * cell, vogel(k, SKIN_RAYS, phi * 1.7 + 2.0) * ${SUN}, bias + r * 0.0012 * (1.0 + min(steep, 4.0)), own, fract(noise * 11.7 + float(k) * 0.618034)); sum += w * seen; all += w; }
    return sum / all; }
#endif
  float lit = 0.0; for (int k = 0; k < FINE_RAYS; k++) lit += fineRay(l, R, B, q, slope, vogel(k, FINE_RAYS, phi * 1.7 + 2.0) * 0.8 * cell, vogel(k, FINE_RAYS, phi) * ${SUN}, bias, own, fract(noise * 11.7 + float(k) * 0.618034));
  return vec3(lit / float(FINE_RAYS)); }
// Width of a cell of the finest map that knows this spot, 0 where only the ordinary ones do.
float fineCell(vec3 rel) { for (int i = 0; i < 2; i++) if (uFineB[i].w > 0.0 && length(uFineM * rel + uFineO[i].xyz) < 0.9 * uFineR[i].w) return uFineO[i].w; return 0.0; }
// rel: the spot from the camera; lift: how far to move it first; F: the facet it lies on. wp, N: the same for the ordinary maps. At the edge of a ball two maps take turns from pixel to pixel.
// own: how thick the slices are that flat facets cut off a round thing, in metres. A facet turned away from the sun under a smooth normal that still sees it would lie in the shade of the thing's own edge, and the edge of light on a finger or a wheel would run from corner to corner.
vec3 sunNear(vec3 rel, vec3 lift, vec3 F, float own, bool skin, vec3 wp, vec3 N, vec3 L, float noise) {
  if (uShOn < 0.5) return vec3(1.0); vec3 q = vec3(0.0), s = vec3(1.0); float turn = fract(noise * 7.7 + 0.31); int l = -1;
  for (int i = 0; i < 2; i++) if (l < 0) { vec3 p = uFineM * rel + uFineO[i].xyz; if (uFineB[i].w * (1.0 - smoothstep(0.8, 1.0, length(p) / uFineR[i].w)) > turn) { l = i; q = p; } }
  shSkip = 0.0; if (l >= 0) { s = fineSun(l, q + uFineM * lift, uFineM * F, own * (1.0 - smoothstep(0.03, 0.15, dot(F, L))), skin, noise); if (s.r <= 0.0) return s; shSkip = uFineR[l].y - q.z; }
  float far = sunBeyond(wp, N, L, noise); return s * (skin ? pow(vec3(far), vec3(0.62, 0.88, 1.0)) : vec3(far)); }
float sunShadow(vec3 wp, vec3 N, vec3 L, float noise) { return sunNear((wp - uFineCam) - uFineLo, vec3(0.0), N, 0.0, false, wp, N, L, noise).b; }
`;

// What the shaders are told of the maps. The engine keeps one set (engine.nearby); with strengths of 0 nobody looks at them.
export function nearby() { const two = () => ({ value: [0, 1].map(() => new THREE.Vector4(0, 0, 0, 0)) }); return { tFine: { value: null }, uFineM: { value: new THREE.Matrix3() }, uFineO: two(), uFineR: two(), uFineB: two(), uFineCam: frame.uCam, uFineLo: frame.uCamLo, uMacro: frame.uMacro, uCamLo: frame.uCamLo, uRay: frame.uRay }; }

const X = new THREE.Vector3(), Y = new THREE.Vector3(), L = new THREE.Vector3(), UP = new THREE.Vector3(), C = new THREE.Vector3(), O = new THREE.Vector3(), _m = new THREE.Matrix4(), { min, max, ceil, log, tan, round } = Math;
export class Macro {
  constructor(engine, size = 4096) {
    this.e = engine; this.size = size; this.u = engine.nearby ?? nearby(); this.k = 1; this.cams = [0, 1].map(() => { const c = new THREE.OrthographicCamera(); c._reversedDepth = true; return c; });
  }
  sheet() {
    if (this.rt) return this.rt; const T = THREE, n = this.size, t = this.rt = new T.WebGLRenderTarget(n * 2, n, { depthBuffer: true, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); t.scissorTest = true;
    t.depthTexture = new T.DepthTexture(n * 2, n, T.FloatType); t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter; this.u.tFine.value = t.depthTexture; return t;
  }
  // The maps for the picture that is about to be drawn. turn: number of the moment within a finished picture; each lays the cells another way, so that together they have none. Without it they stay where they are in the city.
  draw({ x, y, z, r, k = 1 }, turn = null) {
    const { e, u } = this, a = (turn ?? 0) * 2.3999632, c = Math.cos(a), s = Math.sin(a), r0 = max(0.005, r), r1 = max(min(3, r0 * 8), r0 * 3), back = max(2, r0 * 3);
    L.copy(e.sky.light).normalize(); UP.set(0, 1, 0); if (Math.abs(L.y) > 0.99) UP.set(1, 0, 0); X.crossVectors(UP, L).normalize(); Y.crossVectors(L, X); if (turn !== null) { O.copy(X); X.multiplyScalar(c).addScaledVector(Y, s); Y.multiplyScalar(c).addScaledVector(O, -s); }
    u.uFineM.value.set(X.x, X.y, X.z, Y.x, Y.y, Y.z, L.x, L.y, L.z); frame.uBeam.value.set(L.x, L.y, L.z, 0);
    const g = e.r, clear = g.autoClear, S = e.shadows, was = S.cams[0], t = this.sheet(); g.autoClear = false; S.fine = true; depthSheet(g, t);
    // The sets know their places for the nearest of the ordinary maps. These take its place for a moment.
    try { for (const [i, R] of [r0, r1].entries()) { this.aim(i, C.set(x, y, z), R, back, k, turn); t.viewport.set(i * this.size, 0, this.size, this.size); t.scissor.copy(t.viewport); g.setRenderTarget(t); g.clear(true, true, false); S.cams[0] = this.cams[i]; this.from(this.cams[i]); S.draw(e.casters.children, 0); } }
    finally { S.cams[0] = was; S.fine = false; g.autoClear = clear; this.from(null); }
  }
  // Map i looks at a ball of radius R round C from the sun. back: how far in front of the ball it begins.
  aim(i, C, R, back, k, turn) {
    const { e, u, size } = this, cam = this.cams[i], top = R + back, high = top + R, half = R + high * SUN + R * 0.01, cell = 2 * half / size, range = high + R * 0.02, slide = (v, d) => C.addScaledVector(v, d);
    if (turn === null) { slide(X, round(C.dot(X) / cell) * cell - C.dot(X)); slide(Y, round(C.dot(Y) / cell) * cell - C.dot(Y)); } else { slide(X, (turn * 0.7548777 % 1 - 0.5) * cell); slide(Y, (turn * 0.5698403 % 1 - 0.5) * cell); }
    cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 0; cam.far = range; cam.position.copy(C).addScaledVector(L, top); cam.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, L)); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
    frame.uFineAt.value.set(C.x, C.y, C.z, R); this.k = k; O.copy(e.camera.position).sub(C); u.uFineO.value[i].set(O.dot(X), O.dot(Y), O.dot(L), cell); u.uFineR.value[i].set(half, top, range, R); const first = cell / SUN, n = max(0, ceil(log(high / first) / log(STEP))); u.uFineB.value[i].set(n, n ? first : high, n ? (high / first) ** (1 / n) : 1, k);
  }
  // Corners are placed from the camera of the picture from now on, seen by the camera that draws; null: from the middle of the city again.
  from(cam) { const v = frame.uMacro.value; if (!cam) { v.set(0, 0, 0, 0); return; } if (cam === this.e.camera) { v.set(0, 0, 0, 1 + min(1, max(0, this.k * 5 - 4))); return; } O.copy(this.e.camera.position).applyMatrix4(cam.matrixWorldInverse); v.set(O.x, O.y, O.z, 1); }
  // How far the shade in corners reaches: the height of the picture where it is sharp.
  reach({ x, y, z }) { const c = this.e.camera; return 2 * tan(c.fov * Math.PI / 360) * max(0.005, c.position.distanceTo(C.set(x, y, z))); }
  dispose() { this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.rt = null; this.u.tFine.value = null; }
}
