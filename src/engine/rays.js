// Rays for a film: light that bounces, the true shade of the sun, and mirror images of what really stands around, worked out in shaders of our own. Live play never loads this file. How it all hangs together: docs/work/rays.md.
//   const rays = new Rays(engine); await rays.gather({ eye, half, draw, sort }); rays.photos.take(...); await rays.ready(); rays.start()
import * as THREE from 'three';
import { Pass, rt, linked, compiled } from './common.js';
import { frame } from './materials.js';
import { VIEW, GBUF } from './renderer.js';
import { Shadows } from './shadows.js';
import { Capture } from './rays/capture.js';
import { Photos, PHOTOS } from './rays/photos.js';
import { TRACE, LUCK, NODE_ROW, TRI_ROW } from './rays/trace.js';
import { ROOMS, opened, restored, windows } from './rays/rooms.js';
import { grown } from './rays/grove.js';
import { NAMES, STRUCK, glazed, plain } from './rays/glass.js';

// Where the surface of a pixel lies, counted from the middle of the shot, and how it is turned.
const SPOT = VIEW + GBUF + /* glsl */`
uniform vec3 uEye, uSunAt; uniform float uReach; uniform vec3 uHalf; in vec2 vUv; out vec4 o; // uHalf: half the size of the box the tree holds
struct Spot { vec3 p, N, V; float Z, rough, metal; int flag; };
bool bronze(Spot s) { return s.flag == 0 && s.metal > 0.5 && s.rough >= 0.2 && s.rough < 0.6; } // metal that is not polished: its mirror image is blurred, but it is all one sees of it
bool spot(ivec2 q, out Spot s) { float d = texelFetch(tDepth, q, 0).r; if (d <= 0.0) return false; uvec4 Q = texelFetch(tG, q, 0); vec4 B = gB(Q); vec3 w = rayAt((vec2(q) + 0.5) / uRes); s.Z = linZ(d); s.p = uEye + w * s.Z; s.V = -normalize(w); s.N = octDec(B.xy); s.rough = B.z; s.metal = B.w; s.flag = int(Q.x >> 24); return true; }
vec3 lifted(Spot s) { return s.p + (s.N + s.V) * (0.0006 + 0.0003 * s.Z); } // a little off the surface, or it would stand in its own light
`, HERE = SPOT + TRACE + LUCK;
// What stands outside the box is asked of the widest of the shadow maps, which holds everything: for a place in the box where its ray to the sun leaves it, for a place outside right there.
const WIDE = /* glsl */`uniform sampler2D tShadow; uniform mat4 uShM[4]; uniform vec4 uShP[4]; uniform vec3 uSunCol;
float widest(vec3 p, vec2 j) { vec4 s = uShM[3] * vec4(p + uAt, 1.0); s.xy += j / (0.5 * vec2(textureSize(tShadow, 0))); if (any(greaterThan(abs(s.xy - 0.5), vec2(0.49))) || s.z < 0.0 || s.z > uShP[3].y) return 1.0; float there = (1.0 - texelFetch(tShadow, ivec2((s.xy * 0.5 + 0.5) * vec2(textureSize(tShadow, 0))), 0).r) * uShP[3].y; return step(s.z - uShP[3].x * 1.5 - 0.1, there); } // j: moved by so many of its pixels, for an edge without steps
float outside(vec3 p, vec3 d, vec2 j) { vec3 e = (sign(d) * uHalf - p) / mix(d, vec3(1e-6), lessThan(abs(d), vec3(1e-6))); return widest(p + d * max(min(e.x, min(e.y, e.z)), 0.0), j); }
`;
const SKY = PHOTOS + WIDE + /* glsl */`
uniform sampler2D tEnv; vec3 envAt(vec3 d, float rough) { float el = asin(clamp(d.y, -1.0, 1.0)); return textureLod(tEnv, vec2(atan(d.z, d.x) / (2.0 * PI), el / PI + 0.5), rough * 7.0).rgb; }
// What a ray brings home that leaves p towards d. first, face: how far it gets before it hits something, and how that is turned. sharp: for a mirror; else for light that bounces.
// Where it hits something that no picture sees it goes on: the sun is asked for by a ray to it, everything else by one more ray thrown at random. What is there is taken for grey; in a mirror it has the hue of what stands near it, and half of its light, or what no picture sees would stand in the mirror image as a dark patch with a sharp edge. After two such places it is dark.
vec3 brings(vec3 p, vec3 d, ivec2 q, bool sharp, out float first, out vec3 face) {
  vec3 sum = vec3(0.0), part = vec3(1.0), N = vec3(0.0, 1.0, 0.0); bool sun = false; int deep = 0; float lod = sharp ? 0.0 : dull(); first = 1e9; face = -d;
  for (int k = 0; k < 5; k++) {
    Hit h = run(p, sun ? uSunAt : d, uReach, sun, sun ? -0.5 : dice(q, 0, 1, 20 + deep).x); if (k == 0 && h.tri >= 0) { first = h.t; face = h.n; }
    if (sun) { sun = false; if (h.tri < 0) sum += part * uSunCol * max(dot(N, uSunAt), 0.0) / PI * outside(p, uSunAt, vec2(0.0)); continue; }
    if (h.tri < 0) { vec4 b = beyond(p, d, uReach * 0.8, lod); sum += part * (b.a > 0.5 ? b.rgb : envAt(vec3(d.x, max(d.y, 0.01), d.z), lod * 0.1)); break; }
    vec3 at = p + d * h.t; vec4 s = seenAt(at, h.n, lod); if (s.a > 0.95) { sum += part * s.rgb; break; } if (deep == 2) break;
    if (sharp && deep == 0) { sum += part * s.rgb * 0.5; part *= 0.5; } part *= sharp && deep == 0 ? clamp(s.rgb / max(dot(s.rgb, vec3(0.2126, 0.7152, 0.0722)), 1e-3), 0.0, 2.0) * 0.4 : vec3(0.5); deep++; lod = dull(); N = h.n; p = at + N * 0.003; d = dome(N, dice(q, 0, 1, 30 + deep)); sun = dot(N, uSunAt) > 0.0;
  }
  return sum; }
`;
// The sun. Leaves are left to the shadow maps, which know their shapes.
const SUN = HERE + WIDE + /* glsl */`void main() { ivec2 q = ivec2(gl_FragCoord.xy); Spot s; if (!spot(q, s)) { o = vec4(0.0); return; } vec2 j = dice(q, 0, 1, 2) - 0.5; if (any(greaterThan(abs(s.p), uHalf))) { o = vec4(widest(s.p + s.N * uShP[3].x * 1.5, j)); return; } bool solid = s.flag == 0 || s.flag == 2 || s.flag == 3 || s.flag == 10; if (solid && dot(s.N, uSunAt) <= 0.0) { o = vec4(0.0); return; } vec2 u = disc(dice(q, 0, 1, 1)) * 0.00465; mat3 m = upon(uSunAt); vec3 p = solid ? lifted(s) : s.p + uSunAt * 0.02 + s.V * 0.0006 * s.Z, d = normalize(uSunAt + m[0] * u.x + m[1] * u.y); Hit h = run(p, d, uReach * 3.0, true, -0.001 - 0.99 * dice(q, 0, 1, 7).x); o = vec4(h.tri < 0 ? outside(p, d, j) : 0.0, h.seen / 255.0, 0.0, 1.0); }`;
// Light that comes from all sides. In a room most of it comes from a few bright places, the windows and the spots where the sun falls in, and rays thrown at random seldom meet them: that is what makes grain. So a share of them (toSky) is aimed at the windows, another (toSun) goes in at a window with the sun and from there to the place that asks, and each ray counts the less the likelier all three ways together were to send one just there. The mean is the same as without, see tools/raystest.mjs --stage.
// uPort: three for each window: its middle, half its height | half its width as an arrow, its area | the way into the room, how much sun comes in
const PORTS = 12, LIGHT = HERE + SKY + /* glsl */`uniform vec4 uPort[${PORTS * 3}]; uniform int uPorts;
float shows(int i, vec3 p, vec3 N) { vec3 v = uPort[i * 3].xyz - p; float A = uPort[i * 3 + 1].w, r2 = dot(v, v), r = sqrt(r2) + 1e-4, e = sqrt(A) * 0.5; return A * max(dot(v, N) / r + e / (r + e), 0.0) * max(-dot(v, uPort[i * 3 + 2].xyz) / r, 0.0) / (r2 + A); } // about how much of it a place sees
float sunny(int i, vec3 p) { vec3 v = uPort[i * 3].xyz - p; return uPort[i * 3 + 2].w / (dot(v, v) + 4.0); }
bool inside(int i, vec3 p, vec3 d, out float t, out float c) { vec4 C = uPort[i * 3], B = uPort[i * 3 + 1]; vec3 m = uPort[i * 3 + 2].xyz; c = -dot(d, m); if (c < 1e-3) return false; t = -dot(C.xyz - p, m) / c; vec3 h = p + d * t - C.xyz; return t > 0.0 && abs(h.y) < C.w && abs(dot(h, B.xyz)) < dot(B.xyz, B.xyz); } // does the way from p towards d go out of window i?
vec4 ray(ivec2 q, Spot s, vec3 p, float w[${PORTS}], float W, float S, int k0) { // one ray; k0: which one of this pixel
  vec3 d, n; vec2 u = dice(q, 0, 1, k0 == 0 ? 3 : 59 + k0); float far = 0.0, t, c; float toSky = W > 0.0 ? 0.45 * min(W * 30.0, 1.0) : 0.0, toSun = 0.3 * smoothstep(0.03, 0.25, S); int way = u.x < toSky ? 1 : u.x < toSky + toSun ? 2 : 0; u.x = way == 1 ? u.x / toSky : way == 2 ? (u.x - toSky) / toSun : (u.x - toSky - toSun) / (1.0 - toSky - toSun); // one throw decides which way, which window and where in it: with a throw for each the places would no longer be spread evenly
  if (way == 0) d = dome(s.N, u); else { float z = u.y * (way == 1 ? W : S); int k = 0; for (int i = 0; i < uPorts; i++) { float g = way == 1 ? w[i] : sunny(i, p); if (g <= 0.0) continue; k = i; u.y = min(z / g, 1.0); z -= g; if (z < 0.0) break; }
    vec3 at = uPort[k * 3].xyz + uPort[k * 3 + 1].xyz * (u.x * 2.0 - 1.0) + vec3(0.0, uPort[k * 3].w * (u.y * 2.0 - 1.0), 0.0); if (way == 2) { Hit h = run(at, -uSunAt, 40.0, false, dice(q, 0, 1, 8 + k0).x); if (h.tri < 0) return vec4(0.0); at -= uSunAt * h.t; far = distance(at, p); } d = normalize(at - p); }
  float up = dot(s.N, d); if (up <= 0.0) return vec4(0.0); vec3 L = brings(p, d, q, false, t, n); if (way == 2 && abs(t - far) > 0.01 + 0.004 * far) return vec4(0.0); // something stands between
  float all = (1.0 - toSky - toSun) * up / PI, e; if (toSky > 0.0) for (int i = 0; i < uPorts; i++) if (w[i] > 0.0 && inside(i, p, d, e, c)) all += toSky * w[i] / W * e * e / (uPort[i * 3 + 1].w * c);
  if (toSun > 0.0 && t < 1e8 && dot(n, uSunAt) > 1e-3) { vec3 x = p + d * t; for (int i = 0; i < uPorts; i++) if (uPort[i * 3 + 2].w > 0.0 && inside(i, x, uSunAt, e, c)) all += toSun * sunny(i, p) / S * c / (uPort[i * 3 + 1].w * dot(n, uSunAt)) * t * t / max(-dot(n, d), 1e-3); }
  return vec4(L, 1.0 - clamp(1.6 - t / (1.0 + s.Z * 0.012), 0.0, 1.0)) * (up / PI / all); } // fourth number: how open the place is, measured as the engine's own occlusion is (pAO in renderer.js)
// A strip a few pixels wide has nobody to share its light with. It sends four rays instead of one.
bool lonely(ivec2 q, Spot s) { ivec2 m = ivec2(uRes) - 1; int n = 0; float tol = 0.002 + 4.0 * s.Z / (uProj.y * uRes.y); for (int i = 0; i < 8; i++) { ivec2 k = q + ivec2(i < 4 ? vec2(3.0) : vec2(7.0)) * ivec2((i & 1) * 2 - 1, (i >> 1 & 1) * 2 - 1); Spot t; if (any(lessThan(k, ivec2(0))) || any(greaterThan(k, m)) || !spot(k, t)) continue; if (dot(s.N, t.N) > 0.95 && abs(dot(s.N, t.p - s.p)) < tol) n++; } return n < 4; }
void main() { ivec2 q = ivec2(gl_FragCoord.xy); Spot s; o = vec4(0.0); if (!spot(q, s) || s.flag == 1 || s.flag == 5) return; if (any(greaterThan(abs(s.p), uHalf))) return;
  vec3 p = lifted(s); float w[${PORTS}], W = 0.0, S = 0.0; for (int i = 0; i < uPorts; i++) { w[i] = shows(i, p, s.N); W += w[i]; S += sunny(i, p); }
  int n = lonely(q, s) ? 4 : 1; for (int k = 0; k < n; k++) o += ray(q, s, p, w, W, S, k); o /= float(n); }`;
const SHINE = HERE + SKY + /* glsl */`void main() { ivec2 q = ivec2(gl_FragCoord.xy); Spot s; if (!spot(q, s) || !(s.flag == 2 && s.rough < 0.42 || s.flag == 3 || (s.flag == 0 || s.flag == 10) && s.rough < 0.2 || bronze(s))) { o = vec4(0.0); return; }
  float a = s.flag == 3 ? 0.0 : s.rough * s.rough; vec2 u = dice(q, 0, 1, 5); float r = a * sqrt(u.x / max(1.0 - u.x, 0.02)); vec3 H = normalize(upon(s.N) * vec3(r * cos(6.283185 * u.y), r * sin(6.283185 * u.y), 1.0)), p = lifted(s), d = reflect(-s.V, H); if (dot(d, s.N) < 0.0) d = reflect(d, s.N); float t; vec3 n; o = vec4(brings(p, d, q, true, t, n), 1.0); }`;
// Light without the colour of the surface is smooth: neighbours on the same plane share what they have found. uStep: how far apart they are, twice as far each time. The widest steps only count where nothing stands close, and between places that are about as open: the shade at the foot of a thing stays as narrow as it is. uDull: the same for the blurred mirror images on bronze.
const SMOOTH = SPOT + /* glsl */`uniform sampler2D tIn; uniform int uStep, uDull; void main() { ivec2 q = ivec2(gl_FragCoord.xy), m = ivec2(uRes) - 1; Spot s; if (!spot(q, s)) { o = vec4(0.0); return; } if (uDull > 0 && !bronze(s)) { o = texelFetch(tIn, q, 0); return; } vec4 sum = texelFetch(tIn, q, 0) * 0.25; float all = 0.25, tol = 0.0015 + 0.5 * s.Z * float(uStep) / (uProj.y * uRes.y);
  vec4 own = sum * 4.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { if (x == 0 && y == 0) continue; ivec2 k = q + ivec2(x, y) * uStep; if (any(lessThan(k, ivec2(0))) || any(greaterThan(k, m))) continue; Spot t; if (!spot(k, t) || t.flag == 1 || t.flag == 5 || uDull > 0 && !bronze(t)) continue; vec4 c = texelFetch(tIn, k, 0); float w = (x == 0 ? 0.5 : 0.25) * (y == 0 ? 0.5 : 0.25) * pow(max(dot(s.N, t.N), 0.0), 24.0) * exp(-abs(dot(s.N, t.p - s.p)) / tol); if (uStep > 8) w *= exp(-abs(c.a - own.a) * 12.0) * smoothstep(0.35, 0.6, own.a); sum += c * w; all += w; } o = sum / all; }`;

const MOST = 9e6; // triangles: with more the box becomes smaller, for the page has to hold them all for a moment
export class Rays {
  constructor(engine) {
    this.e = engine; this.on = false; this.photos = new Photos(engine); this.middle = [0, 0, 0]; this.fresh = new Set(); this.changed = new Set(); const v = value => ({ value });
    this.u = { ...engine.view, ...engine.g, ...this.photos.u, tNode: v(null), tTri: v(null), uMoves: v(-1), uAt: v(new THREE.Vector3()), uEye: v(new THREE.Vector3()), uSunAt: v(new THREE.Vector3()), uReach: v(100), uHalf: v(new THREE.Vector3(100, 100, 100)), ...engine.shadows.uniforms, uDraw: v(new THREE.Vector3(0, 0, 16)), tEnv: v(engine.sky.env.texture), uSunCol: engine.skyU.uSunCol, uGain: frame.uGain, uPort: v(Array.from({ length: PORTS * 3 }, () => new THREE.Vector4())), uPorts: v(0) };
    this.pass = { sun: new Pass(SUN, this.u, { name: 'rays sun' }), light: new Pass(LIGHT, this.u, { name: 'rays light' }), shine: new Pass(SHINE, this.u, { name: 'rays shine' }), smooth: new Pass(SMOOTH, { ...this.u, tIn: v(null), uStep: v(1), uDull: v(0) }, { name: 'rays smooth' }) }; for (const p of Object.values(this.pass)) Pass.all.delete(p); // nobody else compiles these
    this.t = { sun: v(null), light: v(null), shine: v(null) };
  }
  // Everything that stands in the box goes into the tree. draw(camera): renders it; sort: see capture.js; let: share of rays that kind number k lets through.
  async gather({ eye, middle = eye, half, fov, draw, sort, let: through = [] }) {
    const t0 = performance.now(), cap = this.cap ??= new Capture(this.e.r); let T, kind, n; ({ T, kind, n, half } = cap.take({ middle, half, eye: new THREE.Vector3(...eye), fov, sort, draw, most: this.most ?? MOST })); const t1 = performance.now(); this.middle = [...middle]; this.u.uAt.value.set(...middle); this.u.uReach.value = Math.hypot(half[0], half[2]); this.u.uHalf.value.set(...half);
    const g = await grown({ T, kind, n, let: through }); cap.T = cap.kind = null; const t2 = performance.now();
    this.put(g.nodes, g.tri); return this.count = { box: half.map(Math.round), triangles: n, nodes: g.count, MB: Math.round((g.nodes.byteLength + g.tri.byteLength) / 1e6), caught: Math.round(t1 - t0), built: Math.round(t2 - t1), sent: Math.round(performance.now() - t2) };
  }
  // The windows that light comes in by, for rays to be aimed at: [{ at, wide, high, into }], middle, half the width as an arrow, half the height, the way into the room; in the city.
  windows(list) { const S = this.e.sky.light, [x, y, z] = this.middle, P = this.u.uPort.value, n = Math.min(list.length, PORTS); this.u.uPorts.value = n; for (let i = 0; i < n; i++) { const { at, wide, high, into } = list[i], A = 4 * Math.hypot(...wide) * high, c = -(S.x * into[0] + S.y * into[1] + S.z * into[2]); P[i * 3].set(at[0] - x, at[1] - y, at[2] - z, high); P[i * 3 + 1].set(...wide, A); P[i * 3 + 2].set(...into, S.y > 0.01 && c > 0.02 ? A * c : 0); } }
  put(nodes, tri) {
    const r = this.e.r, make = (data, wide, format, type, inner) => { const h = Math.max(1, Math.ceil(data.length / 4 / wide)), full = new data.constructor(wide * h * 4); full.set(data); const t = new THREE.DataTexture(full, wide, h, format, type); t.internalFormat = inner; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 4; t.needsUpdate = true; r.initTexture(t); t.image.data = null; return t; };
    this.u.tNode.value?.dispose(); this.u.tTri.value?.dispose(); this.u.tNode.value = make(nodes, NODE_ROW * 5, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI'); this.u.tTri.value = make(tri, TRI_ROW * 3, THREE.RGBAFormat, THREE.FloatType, 'RGBA32F');
  }
  // The light pass once more, for pictures with rays: what it reckons about shade, sky and mirrors is taken from the rays instead. Written as changes to the code that exists, and it says so loudly if that code has become another one.
  lit() {
    const over = (this.e.mirrors ?? []).map(m => m.name).join(); if (this.parts && this.over === over) return this.parts; for (const p of (this.parts ?? []).slice(1)) if (!this.e.pLight.parts.includes(p)) p.material.dispose(); this.over = over; // a fountain that came later wants to be seen in the water too
    const U = { ...this.maps().uniforms, tRaySun: this.t.sun, tRayLight: this.t.light, tRayShine: this.t.shine, uRayAt: this.u.uAt, uRayHalf: this.u.uHalf }, put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('the light pass has changed, rays.js no longer knows: ' + a.slice(0, 60)); return s.replace(a, () => b); };
    return this.parts = this.e.pLight.parts.map((p, i) => { if (i < 1) return p; let s = p.material.fragmentShader;
      if (i === 1) { // Water sends its rays from here, two a picture, each from another face of the waves. engine.mirrors: [{ name, glsl, uniforms }], things without a surface that want to be seen in it, like the jet of a fountain: vec4 name(from, direction, how far) gives the light they add and the share of the rest they let through
        const seen = this.e.mirrors ?? [], over = seen.map(m => `{ vec4 q = ${m.name}(wp, R, h.a > 0.5 ? gStruck : 1e9); h = h.a > 0.5 ? vec4(q.rgb + h.rgb * q.a, h.a) : vec4(q.rgb / max(1.0 - q.a, 1e-3), 1.0 - q.a); }`).join(' ');
        s = put(s, 'vec3 seaLight(', 'uniform vec3 uHalf;\n' + STRUCK + seen.map(m => m.glsl).join('\n') + '\nvec3 seaLight('); s = put(s, 'vec4 h = mirrored(wp, R, Z, fract(ns * 5.7 + j * 0.5), lake);', 'vec4 h; vec3 rim = abs(wp - uAt) / uHalf; if (max(rim.x, max(rim.y, rim.z)) < 1.0) { h = struck(wp, R, vec3(0.0, 1.0, 0.0), fract(ns * 3.7 + j * 0.5)); ' + over + ' } else h = mirrored(wp, R, Z, fract(ns * 5.7 + j * 0.5), lake);');
        const q = new Pass('', { ...p.uniforms, uHalf: this.u.uHalf, ...Object.fromEntries(NAMES.map(k => [k, this.u[k]])), ...Object.assign({}, ...seen.map(m => m.uniforms)) }, { name: p.material.name + ' rays' }); q.material.fragmentShader = s; Pass.all.delete(q); return q; }
      s = put(s, 'in vec2 vUv; out vec4 o; uniform sampler2D tEnv;', 'in vec2 vUv; out vec4 o; uniform sampler2D tRaySun, tRayLight, tRayShine; uniform vec3 uRayAt, uRayHalf; float gRay = 1.0;\n#define sunShadow(a, b, c, d) min(sunShadow(a, b, c, d), gRay)\nuniform sampler2D tEnv;');
      s = put(s, 'bool room = flag == 10, visitor = room && metal > 0.5;', 'bool room = flag == 10, visitor = room && metal > 0.5; ' + ROOMS);
      s = put(s, 'bool room = flag == 10, visitor', 'gRay = texelFetch(tRaySun, ivec2(gl_FragCoord.xy), 0).r; bool room = flag == 10, visitor'); s = put(s, 'if (flag == 6) sh *= aux; vec3 sun = uSunCol * sh', 'sh = min(sh, gRay); if (flag == 6) sh *= aux; vec3 sun = uSunCol * sh');
      s = put(s, 'vec3 amb = (E * vis + bounce) * mb, c = vec3(0.0);', 'vec3 room3 = vec3(0.0); if (!leaf) { vec4 rl = texelFetch(tRayLight, ivec2(gl_FragCoord.xy), 0); vec3 rim = abs(wp - uRayAt) / uRayHalf; float in1 = smoothstep(1.0, 0.85, max(rim.x, max(rim.y, rim.z))); rl.rgb *= 1.0 - smoothstep(0.08, 0.35, rl.a - ao) * (1.0 - (ao + 0.06) / max(rl.a, 0.06)); rl.a = in1; if (mine && in1 <= 0.0) rl = vec4(vec3(0.015), 1.0); if (visitor) { if (fell.r + fell.b > 1e-6) { /* the light the tables put on somebody is daylight in the colour the rays find there, and lamps in theirs: so its red and blue say how much of it lamps are. They stay, the daylight is what the rays find */ vec3 was = max(fell * uGain, vec3(1e-6)), ray = max(rl.rgb, vec3(1e-6)); float lamp = clamp((was.r * ray.b - was.b * ray.r) / max(1.32 * ray.b - 0.55 * ray.r, 0.25 * ray.b), 0.0, 0.68 * was.r); room3 = rl.a * ((rl.rgb + lamp * vec3(1.32, 0.95, 0.55)) / was - 1.0); } } else if (flesh) { E = mix(E, rl.rgb / max(vis, 0.15), rl.a); bounce *= 1.0 - rl.a; } else if (rl.a > 0.0) { E = mix(E * vis + bounce, rl.rgb + lampE, rl.a); vis = 1.0; bounce = vec3(0.0); mb = mix(vec3(mb), vec3(mine ? 1.0 : cav), rl.a); aoT = mix(aoT, cav, rl.a); } } vec3 amb = (E * vis + bounce) * mb, c = vec3(0.0);');
      s = s.replace(/rf = mirror\(wp, N, R, [^;]*?, ns\);/, 'rf = texelFetch(tRayShine, ivec2(gl_FragCoord.xy), 0);');
      s = put(s, '(flag == 0 && rough < 0.2 && !visitor)', '(flag == 0 && (rough < 0.2 || metal > 0.5 && rough < 0.6) && !visitor)');
      s = put(s, 'vec3 spec = mix(er * so, rf.rgb', 'if (!leaf && !visitor && !flesh) er = E; vec3 spec = mix(er * so, rf.rgb'); // what is dull mirrors about the light that falls on it
      s = put(s, 'vec3 g = alb * aux * uGain;', 'vec3 g = alb * aux * uGain; g = max(g + min(g, fell * uGain) * room3, vec3(0.0));'); // somebody indoors: the light of the room that is in it grows or sinks to what the rays have found; highlights stay
      s = put(s, 'vec3 ins, tr; aerial(uCam, dir, dist, ins, tr);', 'c += extra * uGain; vec3 ins, tr; aerial(uCam, dir, dist, ins, tr);');
      const q = new Pass('', { ...p.uniforms, ...U }, { name: p.material.name + ' rays' }); q.material.fragmentShader = s; Pass.all.delete(q); return q; });
  }
  size() { const { w, h } = this.e; if (this.w === w && this.h === h) return; for (const t of this.all ?? []) t.dispose(); this.w = w; this.h = h; const N = { filter: THREE.NearestFilter }; this.sun = rt(w, h, { type: THREE.UnsignedByteType, ...N }); this.light = [rt(w, h, N), rt(w, h, N)]; this.shine = rt(w, h, N); this.all = [this.sun, ...this.light, this.shine]; this.t.sun.value = this.sun.texture; this.t.light.value = this.light[0].texture; this.t.shine.value = this.shine.texture; }
  // Rooms, panes and the windows rays are aimed at, as they are now: on its way a shot may come upon some that were not there before. Resolves when the card has the changed shaders ready; drawn with one any earlier the page would stand still for minutes, for some take it half a minute each. light: the tables of the rooms (sf.inside.light).
  async fit(light) { const e = this.e; this.windows(windows(light, e.camera.position)); for (const n of [...opened(e, true, this), ...glazed(e, this, true)]) this.changed.add(n); if (this.fresh.size) { const L = [...this.fresh]; this.fresh.clear(); await compiled(e.r, ...L); await this.mend(L); } }
  // What does not work with rays in it keeps the picture it had: a pane that is drawn as before is better than a hole.
  async mend(list) { const r = this.e.r, gl = r.getContext(); if (gl.isContextLost()) return; const bad = []; for (const m of list) { const p = r.properties.get(m).currentProgram?.program; if (!p || gl.getProgramParameter(p, gl.LINK_STATUS)) continue; console.error(`[rays] ${m.name} does not take rays and is drawn as before: ${(gl.getProgramInfoLog(p) ?? '').trim().split('\n')[0].slice(0, 160)}`); if (restored(m, true) || plain(m, true)) bad.push(m); } if (bad.length) await compiled(r, ...bad); }
  unfit() { if (!this.changed.size) return; opened(this.e, false); glazed(this.e, this, false); this.changed.clear(); this.fresh.clear(); }
  async ready() { this.size(); const L = this.lit(); await linked(this.e.r, ...Object.values(this.pass), ...L.slice(2)); await linked(this.e.r, L[1]).catch(err => { console.error('[sf] rays: water keeps its old mirror images', err.message.slice(0, 900)); L[1] = this.e.pLight.parts[1]; }); }
  // A pass in tiles: Windows takes the card away from whoever asks for more than about two seconds at once.
  tiled(p, to, n = this.tiles ?? 4) { const gl = this.e.r.getContext(), { width: w, height: h } = to, b = Math.ceil(h / n); to.scissorTest = true; for (let y = 0; y < h; y += b) { to.scissor.set(0, y, w, Math.min(b, h - y)); p.render(this.e.r, to); gl.flush(); } to.scissorTest = false; to.scissor.set(0, 0, w, h); }
  trace() {
    const e = this.e, u = this.u, c = e.camera.position, [x, y, z] = this.middle, s = e.shutter, n = s?.raw ? s.n : 16; this.size(); u.uEye.value.set(c.x - x, c.y - y, c.z - z); u.uSunAt.value.copy(e.sky.light); const i = s?.raw ? s.i : e.frameNo % 16, every = s?.raw ? this.every ?? 1 : 1, draw = (i, n) => u.uDraw.value.set(i, this.seed ?? 0, 2 ** Math.ceil(Math.log2(n))); draw(i, n); u.tEnv.value = e.sky.env.texture;
    this.tiled(this.pass.sun, this.sun); this.tiled(this.pass.shine, this.shine); let k = this.last ?? 0; const m = this.pass.smooth.uniforms;
    if (i % every === 0) { // every: 2 lets two moments of a picture, a fraction of a dot apart, share the light that bounces
      draw(i / every, n / every); this.tiled(this.pass.light, this.light[k = 0]); draw(i, n); m.uDull.value = 0; for (const step of this.steps ?? [1, 2, 4, 8, 16, 32]) { m.tIn.value = this.light[k].texture; m.uStep.value = step; this.pass.smooth.render(e.r, this.light[k ^= 1]); } this.t.light.value = this.light[k].texture; this.last = k; }
    m.uDull.value = 1; for (const [step, from, to] of [[1, this.shine, this.light[k ^ 1]], [2, this.light[k ^ 1], this.shine]]) { m.tIn.value = from.texture; m.uStep.value = step; this.pass.smooth.render(e.r, to); }
  }
  // The light pass with rays asks shadow maps of its own. They hold only what the rays do not know: leaves, and whatever moves. Everybody else (nets, panes, the things of a room) goes on asking the maps of the engine, which hold everything.
  maps() { const S = this.e.shadows; if (!this.soft) { const s = this.soft = Object.assign(new Shadows(this.e.r, S.size), { radii: S.radii }); for (const k in S.uniforms) if (!(k in s.uniforms)) s.uniforms[k] = S.uniforms[k]; s.draw = (list, c, what) => { if (c < 3) Shadows.prototype.draw.call(s, list.filter(this.pick), c, what); }; } return this.soft; }
  shade(time) { const e = this.e, S = e.shadows, s = this.maps(); if (s.moments !== S.moments) s.many(S.moments); s.part = S.part; s.onCascade = S.onCascade; s.update(e.casters, e.camera, e.sky.light, e.first, time); }
  // From now on pictures are drawn with rays, until off().
  // soft(object): whether the shade of something is left to the shadow maps: leaves, and whatever moves.
  start(soft = () => true) { const l = this.e.pLight; this.pick = soft; if (this.was) return; this.was = l.render; const self = this; l.render = function (r, to, near) { if (!self.on) return self.was.call(l, r, to, near); self.shade(frame.uTime.value); self.trace(); for (const p of self.lit()) p.render(r, to); }; this.on = true; }
  off() { if (this.was) this.e.pLight.render = this.was; this.was = null; this.on = false; }
  dispose() { this.off(); for (const t of this.all ?? []) t.dispose(); this.photos.dispose(); this.cap?.dispose(); if (this.soft) for (const t of [this.soft.rt, this.soft.kept]) { t.depthTexture.dispose(); t.dispose(); } this.soft = this.parts = null; this.u.tNode.value?.dispose(); this.u.tTri.value?.dispose(); this.w = 0; }
}
