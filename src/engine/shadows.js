import * as THREE from 'three';
import { AFAR } from './afar.js';
import { frame } from './materials.js';
import { depthSheet } from './common.js';

// Four stable cascades in one depth atlas. The nearest is drawn every frame. The others take turns, whichever is most out of date, so no frame pays for all of them.
// That holds for what stands still. Whatever moves (o.moves) is drawn into a copy of those in every frame: a car on a freeway half a kilometre away would otherwise be seven metres ahead of its own shadow.
// A map knows only what is on top. Where a hill hides the sun it hides the edge of the roof under it as well, and with one width of half-shade for both, light would fall on the wall below the roof. So the nearest map holds only what stands within BACK metres; for everything farther away the next one is asked, and either has its own half-shade.
// The sun is half a degree wide: ten metres under a leaf its half-shade is nine centimetres wide, and among them the light falls in round spots of that size, pictures of the sun.
// beyond: the same maps for a picture taken from very near (macro.js). They then speak only for what stands farther towards the sun than shSkip metres; everything nearer is in that picture's own map.
const BACK = 40, OVER = 3; // OVER: so far the two maps know the same things, or the edge between them would let a line of light through
const lookup = beyond => AFAR + /* glsl */`
float shSkip = 0.0; // what stands less than this over a spot is somebody else's business
uniform sampler2D tShadow; uniform mat4 uShM[4]; uniform vec4 uShP[4]; uniform vec2 uShC[4]; uniform float uShOn;
// SUN_FIND, SUN_TAPS: how often the map is asked for what stands in the way, and for how much of the sun it hides
#ifndef SUN_TAPS
#define SUN_FIND 8
#define SUN_TAPS 14
#endif
// uShP: texel size in metres, depth range, atlas scale, validity. uShC: where in its map the middle of each cascade ought to be now
const vec2 ATL[4] = vec2[4](vec2(0.0), vec2(0.5, 0.0), vec2(0.0, 0.5), vec2(0.5, 0.5));
float shDepth(int c, vec2 uv) { return (1.0 - texelFetch(tShadow, ivec2((uv * 0.5 + ATL[c]) * vec2(textureSize(tShadow, 0))), 0).r) * uShP[c].y; }
// One of n places spread evenly over a disc, all of them turned by some angle. at: its cosine and sine. uLooks: which way each of them lies, see looks(). uEven: 1 while a picture is added up from many moments whose dots are evenly apart (shutter.js)
uniform vec2 uLooks[36]; uniform float uEven, uSunWide; // uSunWide: how much wider a half-shade gets with every metre behind the edge that throws it, see BROAD
vec2 turned(float a) { return vec2(cos(a), sin(a)); }
vec2 vogel(int i, int n, vec2 at) { vec2 d = uLooks[i]; return sqrt((float(i) + 0.5) / float(n)) * vec2(d.x * at.x - d.y * at.y, d.x * at.y + d.y * at.x); }
// SUN_AWAY: only for finished pictures of a film, in a program of their own (renderer.js); it takes the driver half as long again to build.
// A ridge or a tower half a mile towards the sun lets it go within many metres, not within one: seen from there the sun is a disc as wide as that. Such things are looked for in as wide a circle, and it is counted how much of the disc they cover; whatever stands less than AWAY metres off keeps the half-shade further down. The second map is too small for that circle, it asks the third.
// A map knows only the first thing in every line, so below the edge of a ridge, where part of the sun still looks over it, it knows nothing of the posts and walls nearby. They are asked for a little higher up, just over the ridge: awayUp, metres.
#ifdef SUN_AWAY
#define CLOSE_BY(d) && d > z - most
const float AWAY = 200.0; float awayUp = 0.0, most = 1.0e9;
float awaySun(int c, vec3 p, float phi) {
  vec4 s = uShM[c] * vec4(p, 1.0); float tx = uShP[c].x, ext = tx * float(textureSize(tShadow, 0).x) * 0.5, R = min(2600.0 * uSunWide, 12.5) / ext, far = 0.0, n = 0.0, hid = 0.0; vec2 at = turned(phi + 2.6); awayUp = 0.0;
  for (int i = 0; i < 14; i++) { vec2 o = vogel(i, 14, at) * R; float D = s.z - shDepth(c, s.xy + o); if (D > AWAY && length(o) * ext < D * uSunWide * 1.1 + tx) { far += D; n += 1.0; } }
  if (n < 0.5) return 1.0;
  for (int i = 0; i < 8; i++) { awayUp = float(i) * 1.8; if (s.z - shDepth(c, s.xy + vec2(0.0, (awayUp - 1.3 * tx) / ext)) < AWAY) break; }
  float pen = far / n * uSunWide / ext; at = turned(phi + 3.9); for (int i = 0; i < 14; i++) hid += step(AWAY, s.z - shDepth(c, s.xy + vogel(i, 14, at) * pen)); return 1.0 - hid / 14.0;
}
#else
#define CLOSE_BY(d)
#endif
// Do the four cells round a place let the sun through to depth z, each by how near it lies? In a room one sees a hundredth of the sun, through a few gaps between leaves far away, and that is as bright as all the rest: with the same number of reads such light comes out two to three times as even as by asking one cell at a time.
float shSoft(int c, vec2 uv, float z) { vec2 q = (uv * 0.5 + ATL[c]) * vec2(textureSize(tShadow, 0)) - 0.5, f = fract(q); ivec2 i = ivec2(floor(q)); vec4 d = (1.0 - vec4(texelFetch(tShadow, i, 0).r, texelFetch(tShadow, i + ivec2(1, 0), 0).r, texelFetch(tShadow, i + ivec2(0, 1), 0).r, texelFetch(tShadow, i + ivec2(1, 1), 0).r)) * uShP[c].y, l = step(vec4(z), d);
#ifdef SUN_AWAY
  l = max(l, step(d, vec4(z - most)));
#endif
  vec2 m = mix(l.xz, l.yw, f.x); return mix(m.x, m.y, f.y); }
float shadowAt(int c, vec3 wp, vec3 N, vec3 L, float noise, float softScale) {
  float tx = uShP[c].x, nl = sat(dot(N, L)); vec3 p = wp + N * tx * (1.2 + 1.6 * sqrt(1.0 - nl * nl)) + L * tx * 0.4;
  vec4 s = uShM[c] * vec4(p, 1.0); float z = s.z, ext = tx * float(textureSize(tShadow, 0).x) * 0.5; float phi = noise * 6.2831853, away = 1.0; vec2 at = turned(phi);
#ifdef SUN_AWAY
  most = 1.0e9; if (c > 0) { most = AWAY; away = awaySun(max(c, 2), p, phi); if (away <= 0.0) return 0.0; s.y = min(s.y + awayUp / ext, max(s.y, 0.985)); z -= awayUp * min(L.y / max(length(L.xz), 0.05), 1.0); } // a wall that looks at the sun comes nearer to it with every metre up
#endif
  float bias = max(tx * 0.35 + 0.004, shSkip), sr = clamp(max(0.35, shSkip * 0.019) * softScale, tx * 2.0, 0.9) / ext, sum = 0.0, n = 0.0;
  for (int i = 0; i < SUN_FIND; i++) { vec2 o = vogel(i, SUN_FIND, at) * sr; float d = shDepth(c, s.xy + o); if (d < z - bias CLOSE_BY(d) && length(o) * ext < (z - d) * 0.024 * softScale + tx * 1.5) { sum += d; n += 1.0; } } // whatever is too close to spread its shade this far does not count
  at = turned(phi + 0.8); for (int i = 0; i < 4; i++) { float d = shDepth(c, s.xy + vogel(i, 4, at) * tx * 1.2 / ext); if (d < z - bias CLOSE_BY(d)) { sum += d; n += 1.0; } }
#if SUN_TAPS > 20
  const bool sure = true;
#else
  bool sure = uEven > 0.5;
#endif
  if (n < 0.5) { if (!sure || shSkip > 10.0) return away; sum = z - 6.0; n = 1.0; } // a leaf that the search has missed still throws its shade: on people, who come near, and in a film, where nobody waits
  float pen = clamp((z - sum / n) * uSunWide * softScale, tx * mix(1.7, 0.9, smoothstep(0.08, 0.45, nl)) /* where the light grazes, one cell of the map covers metres of a roof: its corners would show like the teeth of a comb */, 0.9) / ext, lit = 0.0;
  at = turned(phi + 1.7); z -= bias + pen * ext * 0.25;
  if (uEven > 0.5 && pen * ext > tx * 2.5) for (int i = 0; i < SUN_TAPS; i++) lit += shSoft(c, s.xy + vogel(i, SUN_TAPS, at) * pen, z);
#ifdef SUN_AWAY
  else for (int i = 0; i < SUN_TAPS; i++) { float d = shDepth(c, s.xy + vogel(i, SUN_TAPS, at) * pen); lit += d < z CLOSE_BY(d) ? 0.0 : 1.0; }
#else
  else for (int i = 0; i < SUN_TAPS; i++) lit += step(z, shDepth(c, s.xy + vogel(i, SUN_TAPS, at) * pen));
#endif
  return away * lit / float(SUN_TAPS);
}
float ${beyond ? 'sunBeyond' : 'sunShadow'}(vec3 wp, vec3 N, vec3 L, float noise) {
  if (uShOn < 0.5) return 1.0; float lit = 1.0, turn = uEven > 0.5 ? 1.0 : 7.31, edge = uEven > 0.5 ? fract(noise * 3.0) : noise;${beyond ? '' : ' shSkip = 0.0;'}
  // One map gives way to the next over a fifth of its width, about a middle that glides with the camera: the maps themselves are drawn anew only now and then, and a border tied to them would jump with them.
  for (int c = 0; c < 4; c++) { vec4 s = uShM[c] * vec4(wp, 1.0); vec2 e = abs(s.xy - 0.5), g = abs(s.xy - uShC[c]); if (max(e.x, e.y) < 0.492 && max(g.x, g.y) < 0.46 - 0.10 * edge && s.z > 0.0 && s.z < uShP[c].y) { lit *= shadowAt(c, wp, N, L, fract(noise * turn), 1.0); if (c > 0 || lit <= 0.0) return lit; shSkip = max(shSkip, s.z - ${OVER.toFixed(1)}); if (uEven < 0.5) turn = 11.48; } }
  return lit * farSun(wp, N, L);
}
`;
export const SHADOW = lookup(false), BEYOND = lookup(true);
// Half the width of the sun, seen from a metre away: a visitor's city has always had shade twice as soft as that, a film picture has it as it is.
const BROAD = [0.0095, 0.00465];
// Which way the places on that disc lie, each by the golden angle from the one before. The moments of a film picture turn all of them by even parts of a circle; and as the golden angle is almost three eighths of one, those of 8 moments would all stand in 8 spokes. So for n moments each is moved on within its part, and together they leave no gap: that halves the grain of soft shade.
export function looks(n = 1) { return Array.from({ length: 36 }, (_, i) => { const a = 2 * Math.PI * (n > 1 ? (Math.floor(i * 0.381966 * n) + i * 0.618034 % 1) / n : i * 0.3819660); return new THREE.Vector2(Math.cos(a), Math.sin(a)); }); }

const P = new THREE.Vector3();
export class Shadows {
  constructor(renderer, size = 2048, far = {}) {
    this.r = renderer; this.size = size; const N = size * 2;
    this.rt = new THREE.WebGLRenderTarget(N, N, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.rt.depthTexture = new THREE.DepthTexture(N, N, THREE.UnsignedShortType); this.rt.depthTexture.minFilter = this.rt.depthTexture.magFilter = THREE.NearestFilter;
    this.radii = [11, 42, 150, 520]; this.period = [0, 1 / 60, 1 / 22, 1 / 4]; this.last = [-9, -9, -9, -9]; this.cams = this.radii.map(() => new THREE.OrthographicCamera()); this.lamp = new THREE.PerspectiveCamera(); this.lamp.left = -49; this.lamp.right = 49; this.cams.push(this.lamp); // the fifth looks from a street lamp (lamps.shadows.js); left and right say how fine its pictures are, as with the others
    this.uniforms = { tShadow: { value: this.rt.depthTexture }, uShM: { value: this.radii.map(() => new THREE.Matrix4()) }, uShP: { value: this.radii.map(() => new THREE.Vector4()) }, uShC: { value: this.radii.map(() => new THREE.Vector2(0.5, 0.5)) }, uShOn: { value: 1 }, uLooks: { value: looks() }, uEven: { value: 0 }, uSunWide: { value: BROAD[0] }, ...far }; this.moments = 1; this.part = [0, 0];
    this.kept = new THREE.WebGLRenderTarget(size, size * 3, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.kept.depthTexture = new THREE.DepthTexture(size, size * 3, THREE.UnsignedShortType); this.kept.depthTexture.minFilter = this.kept.depthTexture.magFilter = THREE.NearestFilter; this.kept.scissorTest = this.rt.scissorTest = true; // the outer three without whatever moves, one above the other
    this.some = new THREE.Scene(); this.some.matrixWorldAutoUpdate = false; this.still = []; this.movers = []; this.lastSun = new THREE.Vector3(); this.centers = this.radii.map(() => new THREE.Vector3(1e9, 0, 0)); this.force = true;
  }
  // n: how many moments the picture is added up from, 1 for the ordinary ones that come by themselves; i: which of them comes now. The nearest map is drawn anew for each of them, every time moved by a part of a cell: so the cells, which stood as teeth along an edge of light, blend into each other.
  many(n, i = 0) { this.part = n > 1 ? [0.5698403, 0.7548777].map(k => (i * k + 0.5) % 1 - 0.5) : [0, 0]; if (n === this.moments) return; this.moments = n; this.uniforms.uLooks.value = looks(n); this.uniforms.uEven.value = n > 1 ? 1 : 0; this.uniforms.uSunWide.value = BROAD[n > 1 ? 1 : 0]; }
  // `ground(x, z)` keeps each cascade centred on what is visible rather than on empty air.
  update(scene, camera, sun, invalidate = false, time = 0) {
    const r = this.r, dt = Math.min(0.1, Math.max(0, time - (this.time ?? time))), up = Math.abs(sun.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const moved = this.lastSun.distanceToSquared(sun) > 1e-9; this.lastSun.copy(sun); this.uniforms.uShOn.value = sun.y > -0.01 ? 1 : 0; if (sun.y <= -0.01) return;
    const L = sun.clone().normalize(), X = new THREE.Vector3().crossVectors(up, L).normalize(), Y = new THREE.Vector3().crossVectors(L, X), fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
    const oldClear = r.autoClear; r.autoClear = false; this.time = time; const want = this.radii.map((R, c) => camera.position.clone().addScaledVector(fwd, R * (c === 3 ? 0.55 : 0.8))), all = moved || invalidate || this.force;
    // How far out of date each cascade is, by age and by how far the view has moved since. At 120 frames a second one of the outer three is drawn per frame, at 60 two.
    const late = this.radii.map((R, c) => Math.max((time - this.last[c]) / (this.period[c] || 1e-9), this.centers[c].distanceTo(want[c]) / (R * 0.05))), turn = [0, ...[1, 2, 3].filter(c => late[c] > 0.9).sort((a, b) => late[b] - late[a]).slice(0, dt > 0.0125 ? 2 : 1)];
    this.still.length = this.movers.length = 0; for (const o of scene.children) (o.moves ? this.movers : this.still).push(o);
    frame.uBeam.value.set(L.x, L.y, L.z, 0); for (let c = 0; c < 4; c++) {
      if (!all && !turn.includes(c)) { this.move(c); continue; } const R = this.radii[c], tx = 2 * R / this.size, ctr = want[c], [px, py] = c ? [0, 0] : this.part; this.centers[c].copy(ctr); this.last[c] = time;
      const a = (Math.round(ctr.dot(X) / tx) + px) * tx, b = (Math.round(ctr.dot(Y) / tx) + py) * tx, back = [BACK, 900, 900, 2600][c], range = back + R + [BACK, 500, 500, 1500][c];
      // Keep the world on the same depth steps when the eye moves.
      const step = range / 65535, d = Math.round(ctr.dot(L) / step) * step;
      const cam = this.cams[c]; cam.left = -R; cam.right = R; cam.top = R; cam.bottom = -R; cam.near = 0; cam.far = range;
      cam.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(L, d + back); cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, L)); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
      if (c) { this.onto(this.kept, 0, (c - 1) * this.size); r.clear(true, true, false); this.draw(this.still, c, 'still'); this.move(c); } else { this.onto(this.rt, 0, 0); r.clear(true, true, false); this.draw(scene.children, c); }
      // World -> (u, v, metres from the light plane).
      const m = this.uniforms.uShM.value[c], o = cam.position; m.set(X.x / (2 * R), X.y / (2 * R), X.z / (2 * R), 0.5 - X.dot(o) / (2 * R), Y.x / (2 * R), Y.y / (2 * R), Y.z / (2 * R), 0.5 - Y.dot(o) / (2 * R), -L.x, -L.y, -L.z, L.dot(o), 0, 0, 0, 1);
      this.uniforms.uShP.value[c].set(tx, range, 0.5, 1);
    }
    want.forEach((p, c) => { const q = P.copy(p).applyMatrix4(this.uniforms.uShM.value[c]); this.uniforms.uShC.value[c].set(q.x, q.y); });
    this.force = false; r.autoClear = oldClear;
  }
  onto(t, x, y) { const s = this.size; t.viewport.set(x, y, s, s); t.scissor.set(x, y, s, s); depthSheet(this.r, t); this.r.setRenderTarget(t); }
  draw(list, c, what) { const cam = this.cams[c]; this.onCascade?.(c, cam, what); this.some.children = list; this.r.render(this.some, cam); }
  // Cascade c as it was last drawn, and on top of it whatever moves, where it is now.
  move(c) {
    const { r, size: s } = this, gl = r.getContext(), x = (c & 1) * s, y = (c >> 1) * s, k = (c - 1) * s, fb = t => r.properties.get(t).__webglFramebuffer; this.onto(this.rt, x, y); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(this.kept)); gl.blitFramebuffer(0, k, s, k + s, x, y, x + s, y + s, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(this.rt)); this.draw(this.movers, c, 'moving');
  }
}
