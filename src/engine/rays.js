// Rays for a film: light that bounces, the true shade of the sun, and mirror images of what really stands around, worked out in shaders of our own. Live play never loads this file. How it all hangs together: docs/work/rays.md.
//   const rays = new Rays(engine); await rays.gather({ eye, half, draw, sort }); rays.photos.take(...); await rays.ready(); rays.start()
import * as THREE from 'three';
import { Pass, rt, linked } from './common.js';
import { VIEW, GBUF } from './renderer.js';
import { Capture } from './rays/capture.js';
import { Photos, PHOTOS } from './rays/photos.js';
import { TRACE, LUCK, NODE_ROW, TRI_ROW } from './rays/trace.js';
import { ROOMS } from './rays/rooms.js';
import { grown } from './rays/grove.js';
import { NAMES, STRUCK } from './rays/glass.js';

// Where the surface of a pixel lies, counted from the middle of the shot, and how it is turned.
const SPOT = VIEW + GBUF + /* glsl */`
uniform vec3 uEye, uSunAt; uniform float uReach; uniform vec3 uHalf; in vec2 vUv; out vec4 o; // uHalf: half the size of the box the tree holds
struct Spot { vec3 p, N, V; float Z, rough, metal; int flag; };
bool spot(ivec2 q, out Spot s) { float d = texelFetch(tDepth, q, 0).r; if (d <= 0.0) return false; uvec4 Q = texelFetch(tG, q, 0); vec4 B = gB(Q); vec3 w = rayAt((vec2(q) + 0.5) / uRes); s.Z = linZ(d); s.p = uEye + w * s.Z; s.V = -normalize(w); s.N = octDec(B.xy); s.rough = B.z; s.metal = B.w; s.flag = int(Q.x >> 24); return true; }
vec3 lifted(Spot s) { return s.p + (s.N + s.V) * (0.0006 + 0.0003 * s.Z); } // a little off the surface, or it would stand in its own light
`, HERE = SPOT + TRACE + LUCK;
const SKY = PHOTOS + /* glsl */`
uniform sampler2D tEnv; vec3 envAt(vec3 d, float rough) { float el = asin(clamp(d.y, -1.0, 1.0)); return textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), el / PI + 0.5), rough * 7.0).rgb; }
// What a ray brings home.
vec3 brings(vec3 p, vec3 d, Hit h, float lod) { if (h.tri < 0) { vec4 b = beyond(p, d, uReach * 0.8, lod); return b.a > 0.5 ? b.rgb : envAt(vec3(d.x, max(d.y, 0.01), d.z), lod * 0.1); } return seenAt(p + d * h.t, lod).rgb; }
`;
// The sun. Leaves are left to the shadow maps, which know their shapes. What stands outside the box is asked of the widest of those maps, which holds everything: for a place in the box where its ray leaves it, for a place outside right there.
const SUN = HERE + /* glsl */`uniform sampler2D tShadow; uniform mat4 uShM[4]; uniform vec4 uShP[4];
float widest(vec3 p, vec2 j) { vec4 s = uShM[3] * vec4(p + uAt, 1.0); s.xy += j / (0.5 * vec2(textureSize(tShadow, 0))); if (any(greaterThan(abs(s.xy - 0.5), vec2(0.49))) || s.z < 0.0 || s.z > uShP[3].y) return 1.0; float there = (1.0 - texelFetch(tShadow, ivec2((s.xy * 0.5 + 0.5) * vec2(textureSize(tShadow, 0))), 0).r) * uShP[3].y; return step(s.z - uShP[3].x * 1.5 - 0.1, there); } // j: moved by so many of its pixels, for an edge without steps
float outside(vec3 p, vec3 d, vec2 j) { vec3 e = (sign(d) * uHalf - p) / mix(d, vec3(1e-6), lessThan(abs(d), vec3(1e-6))); return widest(p + d * max(min(e.x, min(e.y, e.z)), 0.0), j); }
void main() { ivec2 q = ivec2(gl_FragCoord.xy); Spot s; if (!spot(q, s)) { o = vec4(0.0); return; } vec2 j = dice(q, 0, 1, 2) - 0.5; if (any(greaterThan(abs(s.p), uHalf))) { o = vec4(widest(s.p + s.N * uShP[3].x * 1.5, j)); return; } bool solid = s.flag == 0 || s.flag == 2 || s.flag == 3 || s.flag == 10; if (solid && dot(s.N, uSunAt) <= 0.0) { o = vec4(0.0); return; } vec2 u = disc(dice(q, 0, 1, 1)) * 0.00465; mat3 m = upon(uSunAt); vec3 p = solid ? lifted(s) : s.p + uSunAt * 0.02 + s.V * 0.0006 * s.Z, d = normalize(uSunAt + m[0] * u.x + m[1] * u.y); Hit h = run(p, d, uReach * 3.0, true, -0.001 - 0.99 * dice(q, 0, 1, 7).x); o = vec4(h.tri < 0 ? outside(p, d, j) : 0.0, h.seen / 255.0, 0.0, 1.0); }`;
const LIGHT = HERE + SKY + /* glsl */`void main() { ivec2 q = ivec2(gl_FragCoord.xy); Spot s; if (!spot(q, s) || s.flag == 1 || s.flag == 5) { o = vec4(0.0); return; } if (any(greaterThan(abs(s.p), uHalf))) { o = vec4(0.0); return; } vec3 p = lifted(s), d = dome(s.N, dice(q, 0, 1, 3)); Hit h = run(p, d, uReach, false, dice(q, 0, 1, 4).x); o = vec4(brings(p, d, h, 3.0), h.tri < 0 ? 1.0 : 1.0 - clamp(1.6 - h.t / (1.0 + s.Z * 0.012), 0.0, 1.0)); }`; // fourth number: how open the place is, measured as the engine's own occlusion is (pAO in renderer.js)
const SHINE = HERE + SKY + /* glsl */`void main() { ivec2 q = ivec2(gl_FragCoord.xy); Spot s; if (!spot(q, s) || !(s.flag == 2 && s.rough < 0.42 || s.flag == 3 || (s.flag == 0 || s.flag == 10) && s.rough < 0.2)) { o = vec4(0.0); return; }
  float a = s.flag == 3 ? 0.0 : s.rough * s.rough; vec2 u = dice(q, 0, 1, 5); float r = a * sqrt(u.x / max(1.0 - u.x, 0.02)); vec3 H = normalize(upon(s.N) * vec3(r * cos(6.283185 * u.y), r * sin(6.283185 * u.y), 1.0)), p = lifted(s), d = reflect(-s.V, H); if (dot(d, s.N) < 0.0) d = reflect(d, s.N); Hit h = run(p, d, uReach, false, dice(q, 0, 1, 6).x); o = vec4(brings(p, d, h, 0.0), 1.0); }`;
// Light without the colour of the surface is smooth: neighbours on the same plane share what they have found. uStep: how far apart they are, twice as far each time.
const SMOOTH = SPOT + /* glsl */`uniform sampler2D tIn; uniform int uStep; void main() { ivec2 q = ivec2(gl_FragCoord.xy), m = ivec2(uRes) - 1; Spot s; if (!spot(q, s)) { o = vec4(0.0); return; } vec4 sum = texelFetch(tIn, q, 0) * 0.25; float all = 0.25, tol = 0.0015 + 0.5 * s.Z * float(uStep) / (uProj.y * uRes.y);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue; ivec2 k = q + ivec2(x, y) * uStep; if (any(lessThan(k, ivec2(0))) || any(greaterThan(k, m))) continue; Spot t; if (!spot(k, t) || t.flag == 1 || t.flag == 5) continue; float w = (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25) * pow(max(dot(s.N, t.N), 0.0), 24.0) * exp(-abs(dot(s.N, t.p - s.p)) / tol); sum += texelFetch(tIn, k, 0) * w; all += w; } o = sum / all; }`;

export class Rays {
  constructor(engine) {
    this.e = engine; this.on = false; this.photos = new Photos(engine); this.middle = [0, 0, 0]; const v = value => ({ value });
    this.u = { ...engine.view, ...engine.g, ...this.photos.u, tNode: v(null), tTri: v(null), uMoves: v(-1), uAt: v(new THREE.Vector3()), uEye: v(new THREE.Vector3()), uSunAt: v(new THREE.Vector3()), uReach: v(100), uHalf: v(new THREE.Vector3(100, 100, 100)), ...engine.shadows.uniforms, uDraw: v(new THREE.Vector3(0, 0, 16)), tEnv: v(engine.sky.env.texture) };
    this.pass = { sun: new Pass(SUN, this.u, { name: 'rays sun' }), light: new Pass(LIGHT, this.u, { name: 'rays light' }), shine: new Pass(SHINE, this.u, { name: 'rays shine' }), smooth: new Pass(SMOOTH, { ...this.u, tIn: v(null), uStep: v(1) }, { name: 'rays smooth' }) }; for (const p of Object.values(this.pass)) Pass.all.delete(p); // nobody else compiles these
    this.t = { sun: v(null), light: v(null), shine: v(null) };
  }
  // Everything that stands in the box goes into the tree. draw(camera): renders it; sort: see capture.js; let: share of rays that kind number k lets through.
  async gather({ eye, middle = eye, half, fov, draw, sort, let: through = [] }) {
    const t0 = performance.now(), cap = this.cap ??= new Capture(this.e.r), { T, kind, n } = cap.take({ middle, half, eye: new THREE.Vector3(...eye), fov, sort, draw }), t1 = performance.now(); this.middle = [...middle]; this.u.uAt.value.set(...middle); this.u.uReach.value = Math.hypot(half[0], half[2]); this.u.uHalf.value.set(...half);
    const g = await grown({ T, kind, n, let: through }); cap.T = cap.kind = null; const t2 = performance.now();
    this.put(g.nodes, g.tri); return this.count = { triangles: n, nodes: g.count, MB: Math.round((g.nodes.byteLength + g.tri.byteLength) / 1e6), caught: Math.round(t1 - t0), built: Math.round(t2 - t1), sent: Math.round(performance.now() - t2) };
  }
  put(nodes, tri) {
    const r = this.e.r, make = (data, wide, format, type, inner) => { const h = Math.max(1, Math.ceil(data.length / 4 / wide)), full = new data.constructor(wide * h * 4); full.set(data); const t = new THREE.DataTexture(full, wide, h, format, type); t.internalFormat = inner; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 4; t.needsUpdate = true; r.initTexture(t); t.image.data = null; return t; };
    this.u.tNode.value?.dispose(); this.u.tTri.value?.dispose(); this.u.tNode.value = make(nodes, NODE_ROW * 5, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI'); this.u.tTri.value = make(tri, TRI_ROW * 3, THREE.RGBAFormat, THREE.FloatType, 'RGBA32F');
  }
  // The light pass once more, for pictures with rays: what it reckons about shade, sky and mirrors is taken from the rays instead. Written as changes to the code that exists, and it says so loudly if that code has become another one.
  lit() {
    const over = (this.e.mirrors ?? []).map(m => m.name).join(); if (this.parts && this.over === over) return this.parts; for (const p of (this.parts ?? []).slice(1)) if (!this.e.pLight.parts.includes(p)) p.material.dispose(); this.over = over; // a fountain that came later wants to be seen in the water too
    const U = { tRaySun: this.t.sun, tRayLight: this.t.light, tRayShine: this.t.shine, uRayAt: this.u.uAt, uRayHalf: this.u.uHalf }, put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('the light pass has changed, rays.js no longer knows: ' + a.slice(0, 60)); return s.replace(a, () => b); };
    return this.parts = this.e.pLight.parts.map((p, i) => { if (i < 1) return p; let s = p.material.fragmentShader;
      if (i === 1) { // Water sends its rays from here, two a picture, each from another face of the waves. engine.mirrors: [{ name, glsl, uniforms }], things without a surface that want to be seen in it, like the jet of a fountain: vec4 name(from, direction, how far) gives the light they add and the share of the rest they let through
        const seen = this.e.mirrors ?? [], over = seen.map(m => `{ vec4 q = ${m.name}(wp, R, h.a > 0.5 ? gStruck : 1e9); h = h.a > 0.5 ? vec4(q.rgb + h.rgb * q.a, h.a) : vec4(q.rgb / max(1.0 - q.a, 1e-3), 1.0 - q.a); }`).join(' ');
        s = put(s, 'vec3 seaLight(', 'uniform vec3 uHalf;\n' + STRUCK + seen.map(m => m.glsl).join('\n') + '\nvec3 seaLight('); s = put(s, 'vec4 h = mirrored(wp, R, Z, fract(ns * 5.7 + j * 0.5), lake);', 'vec4 h; vec3 rim = abs(wp - uAt) / uHalf; if (max(rim.x, max(rim.y, rim.z)) < 1.0) { h = struck(wp, R, vec3(0.0, 1.0, 0.0), fract(ns * 3.7 + j * 0.5)); ' + over + ' } else h = mirrored(wp, R, Z, fract(ns * 5.7 + j * 0.5), lake);');
        const q = new Pass('', { ...p.uniforms, uHalf: this.u.uHalf, ...Object.fromEntries(NAMES.map(k => [k, this.u[k]])), ...Object.assign({}, ...seen.map(m => m.uniforms)) }, { name: p.material.name + ' rays' }); q.material.fragmentShader = s; Pass.all.delete(q); return q; }
      s = put(s, 'in vec2 vUv; out vec4 o; uniform sampler2D tEnv;', 'in vec2 vUv; out vec4 o; uniform sampler2D tRaySun, tRayLight, tRayShine; uniform vec3 uRayAt, uRayHalf; uniform sampler2D tEnv;');
      s = put(s, 'bool room = flag == 10, visitor = room && metal > 0.5;', 'bool room = flag == 10, visitor = room && metal > 0.5; ' + ROOMS);
      s = put(s, 'if (flag == 6) sh *= aux; vec3 sun = uSunCol * sh', 'sh = min(sh, texelFetch(tRaySun, ivec2(gl_FragCoord.xy), 0).r); if (flag == 6) sh *= aux; vec3 sun = uSunCol * sh');
      s = put(s, 'vec3 amb = (E * vis + bounce) * mb, c = vec3(0.0);', 'if (!leaf && !visitor) { vec4 rl = texelFetch(tRayLight, ivec2(gl_FragCoord.xy), 0); vec3 rim = abs(wp - uRayAt) / uRayHalf; float in1 = smoothstep(1.0, 0.85, max(rim.x, max(rim.y, rim.z))); rl.rgb *= min((ao + 0.06) / max(rl.a, 0.06), 1.0); rl.a = in1; if (mine && in1 <= 0.0) rl = vec4(vec3(0.015), 1.0); if (flesh) { E = mix(E, rl.rgb / max(vis, 0.15), rl.a); bounce *= 1.0 - rl.a; } else if (rl.a > 0.0) { E = mix(E * vis + bounce, rl.rgb + lampE, rl.a); vis = 1.0; bounce = vec3(0.0); mb = mix(vec3(mb), vec3(mine ? 1.0 : cav), rl.a); aoT = mix(aoT, cav, rl.a); } } vec3 amb = (E * vis + bounce) * mb, c = vec3(0.0);');
      s = s.replace(/rf = mirror\(wp, N, R, [^;]*?, ns\);/, 'rf = texelFetch(tRayShine, ivec2(gl_FragCoord.xy), 0);');
      s = put(s, 'vec3 spec = mix(er * so, rf.rgb', 'if (!leaf && !visitor && !flesh) er = E; vec3 spec = mix(er * so, rf.rgb'); // what is dull mirrors about the light that falls on it
      s = put(s, 'vec3 ins, tr; aerial(uCam, dir, dist, ins, tr);', 'c += extra * uGain; vec3 ins, tr; aerial(uCam, dir, dist, ins, tr);');
      const q = new Pass('', { ...p.uniforms, ...U }, { name: p.material.name + ' rays' }); q.material.fragmentShader = s; Pass.all.delete(q); return q; });
  }
  size() { const { w, h } = this.e; if (this.w === w && this.h === h) return; for (const t of this.all ?? []) t.dispose(); this.w = w; this.h = h; const N = { filter: THREE.NearestFilter }; this.sun = rt(w, h, { type: THREE.UnsignedByteType, ...N }); this.light = [rt(w, h, N), rt(w, h, N)]; this.shine = rt(w, h, N); this.all = [this.sun, ...this.light, this.shine]; this.t.sun.value = this.sun.texture; this.t.light.value = this.light[0].texture; this.t.shine.value = this.shine.texture; }
  async ready() { this.size(); const L = this.lit(); await linked(this.e.r, ...Object.values(this.pass), ...L.slice(2)); await linked(this.e.r, L[1]).catch(err => { console.error('[sf] rays: water keeps its old mirror images', err.message.slice(0, 900)); L[1] = this.e.pLight.parts[1]; }); }
  // A pass in tiles: Windows takes the card away from whoever asks for more than about two seconds at once.
  tiled(p, to, n = this.tiles ?? 4) { const gl = this.e.r.getContext(), { width: w, height: h } = to, b = Math.ceil(h / n); to.scissorTest = true; for (let y = 0; y < h; y += b) { to.scissor.set(0, y, w, Math.min(b, h - y)); p.render(this.e.r, to); gl.flush(); } to.scissorTest = false; to.scissor.set(0, 0, w, h); }
  trace() {
    const e = this.e, u = this.u, c = e.camera.position, [x, y, z] = this.middle, s = e.shutter, n = s?.raw ? s.n : 16; this.size(); u.uEye.value.set(c.x - x, c.y - y, c.z - z); u.uSunAt.value.copy(e.sky.light); u.uDraw.value.set(s?.raw ? s.i : e.frameNo % 16, this.seed ?? 0, 2 ** Math.ceil(Math.log2(n))); u.tEnv.value = e.sky.env.texture;
    this.tiled(this.pass.sun, this.sun); this.tiled(this.pass.light, this.light[0]); this.tiled(this.pass.shine, this.shine); let k = 0; for (const step of this.steps ?? [1, 2, 4, 8]) { const m = this.pass.smooth.uniforms; m.tIn.value = this.light[k].texture; m.uStep.value = step; this.pass.smooth.render(e.r, this.light[k ^= 1]); } this.t.light.value = this.light[k].texture;
  }
  // From now on pictures are drawn with rays, until off().
  // soft(object): whether the shade of something is left to the shadow maps: leaves, and whatever moves. In the near maps everything else is left out, for the rays know it better.
  start(soft = null) { const l = this.e.pLight; if (this.was) return; const S = this.e.shadows; if (soft) { const draw = S.draw, wide = S.radii[2]; S.draw = function (list, c, what) { return draw.call(S, c < 3 ? list.filter(soft) : list, c, what); }; S.radii[2] = Math.min(wide, 0.8 * Math.min(this.u.uHalf.value.x, this.u.uHalf.value.z)); S.force = true; this.maps = () => { delete S.draw; S.radii[2] = wide; S.force = true; }; } this.was = l.render; const self = this; l.render = function (r, to, near) { if (!self.on) return self.was.call(l, r, to, near); self.trace(); for (const p of self.lit()) p.render(r, to); }; this.on = true; }
  off() { this.maps?.(); this.maps = null; if (this.was) this.e.pLight.render = this.was; this.was = null; this.on = false; }
  dispose() { this.off(); for (const t of this.all ?? []) t.dispose(); this.photos.dispose(); this.cap?.dispose(); this.u.tNode.value?.dispose(); this.u.tTri.value?.dispose(); this.w = 0; }
}
