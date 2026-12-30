// Lamps, signals, signs, hydrants, meters, poles and benches of the whole city (public/world/things.bin, placed by tools/bake/things.mjs).
// Further away than its detailed model goes, a thing is a handful of strokes and boxes (shapes.js). Strokes are ribbons that always face the eye, laid over the finished light with exactly the share of
// each pixel they cover: a lamp post a mile away is a faint steady line, not a row of dots that come and go. Boxes are drawn with everything else. Both read one table and are drawn a cell at a time.
// Around the camera the detailed models take over, handed out from small pools.
import * as THREE from 'three';
import { NearRuns } from './runs.js';
import { frame, gMaterial } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, dataTexture, sees } from '../../engine/batch.js';
import { AFAR } from '../../engine/afar.js'; import { COMMON, GAIN, SHLIGHT } from '../../engine/common.js'; import { ON_BAR, lampU } from '../../engine/lamps.near.js'; import { VIEW } from '../../engine/renderer.js'; import { AERIAL, SKY_SAMPLE } from '../../engine/sky.js';
import { KINDS } from './kinds.js'; import { BOXES, FORM, STROKES, dyes, farOf, tables } from './shapes.js'; import { BAND, Near } from './near.js'; import { Wires } from './wires.js'; import { Signals } from './signals.js'; import { Plates } from './plates.js'; export { tell } from './say.js';

const CELL = 160, ACROSS = 96, SIZES = STROKES.length, WIDE = Math.tan(50 * Math.PI / 360), DITHER = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715))))';
// Reads thing number k: place, turn, kind, and how far its detailed model has taken over (1: wholly). R: detailed up to here, seen up to here, height.
const READ = /* glsl */`
uniform highp sampler2D tThing, tShape, tReach; uniform float uZoom;
vec3 turned(vec3 p, vec2 r) { return vec3(p.x * r.x + p.z * r.y, p.y, -p.x * r.y + p.z * r.x); }
void thing(out vec4 A, out vec4 B, out vec2 r, out vec4 R, out float d) { int k = int(drawn() & 0xFFFFFu) + gl_InstanceID; ivec2 q = ivec2((k & 2047) * 2, k >> 11); A = texelFetch(tThing, q, 0); B = texelFetch(tThing, q + ivec2(1, 0), 0); r = vec2(cos(A.w), sin(A.w)); R = texelFetch(tReach, ivec2(int(B.x), 0), 0); d = distance(A.xyz + vec3(0.0, R.z * 0.5, 0.0), uCam) * uZoom; }
vec3 dye(float w) { vec3 c = floor(mod(w / vec3(65536.0, 256.0, 1.0), 256.0)) / 255.0; return c * c; } // the piece's own colour, packed by dyes() in shapes.js
float shown(vec4 R, float d) { return R.x > 0.0 ? clamp((R.x - d) / (R.x * ${BAND}), 0.0, 1.0) : 0.0; }
`;

// ---- boxes: of the six sides only the three that can face the eye
const BOX_VERT = /* glsl */`
${DRAW_ID} ${READ} uniform float uPxW;
#ifndef SHADOW
flat out vec4 vC; out vec2 vQ; flat out vec2 vH; flat out vec4 vI; flat out float vCut;
#endif
const vec2 Q[4] = vec2[4](vec2(-1, -1), vec2(1, -1), vec2(1, 1), vec2(-1, 1));
void main() {
  vec4 A, B, R; vec2 r; float d; thing(A, B, r, R, d); int kind = int(B.x), f = gl_VertexID >> 2, b = f / 3, side = f - b * 3, o = b * 4; vec4 M = texelFetch(tShape, ivec2(o, kind), 0), H = texelFetch(tShape, ivec2(o + 1, kind), 0); float near = shown(R, d);
#ifdef SHADOW
  if (H.x <= 0.0 || near > 0.5 || d > R.y) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 e = toLight(A.xyz + vec3(0.0, 1.5, 0.0)), eye = vec3(e.x * r.x - e.z * r.y, e.y, e.x * r.y + e.z * r.x) * 1e5;
#else
  if (H.x <= 0.0 || near >= 1.0 || d > R.y) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 e = uCam - A.xyz, eye = vec3(e.x * r.x - e.z * r.y, e.y, e.x * r.y + e.z * r.x);
#endif
  vec3 s = mix(vec3(-1.0), vec3(1.0), greaterThan(eye, M.xyz)), n = side == 0 ? vec3(s.x, 0, 0) : side == 1 ? vec3(0, s.y, 0) : vec3(0, 0, s.z), u = side == 0 ? vec3(0, 0, -s.x) : side == 1 ? vec3(1, 0, 0) : vec3(s.z, 0, 0), v = side == 1 ? vec3(0, 0, -s.y) : vec3(0, 1, 0); vec2 q = Q[gl_VertexID & 3];
  vec3 p = M.xyz + (n + u * q.x + v * q.y) * H.xyz, w = A.xyz + turned(p, r);
#ifndef SHADOW
  vH = vec2(dot(abs(u), H.xyz), dot(abs(v), H.xyz)); vQ = q; int form = int(M.w); bool front = side == 2 && s.z < 0.0; vec4 C = texelFetch(tShape, ivec2(o + (front ? 3 : 2), kind), 0); vC = vec4(C.a < 0.0 ? dye(B.w) : C.rgb, H.w); vI = vec4(front ? float(form) : form == ${FORM.STOP} ? -float(form) : 0.0, B.y, B.z, d);
  float far = smoothstep(R.y, R.y * 0.72, d), px = d / uZoom * uPxW, small = clamp(2.0 * max(max(H.x, H.y), H.z) / px, 0.0, 1.0); vCut = near > 0.0 ? near : far * small < 1.0 ? -max(far * small, 0.001) : 0.0;
#endif
  emit(w, w, turned(n, r));
}`;
const BOX_FRAG = /* glsl */`
flat in vec4 vC; in vec2 vQ; flat in vec2 vH; flat in vec4 vI; flat in float vCut;
void main() {
  if (vCut != 0.0) { float n = ${DITHER}; if (vCut > 0.0 ? n < vCut : n > -vCut) discard; } vec3 N = normalize(vN), c = vC.rgb; float px = length(fwidth(vQ * vH)), ao = 1.0; int form = int(abs(vI.x) + 0.5); vec2 p = vQ * vH;
  if (form == ${FORM.STOP}) { vec2 a = abs(p) / vH.x; if (max(a.x, a.y) > 1.0 || a.x + a.y > 1.4142) discard; if (vI.x > 0.0) { float e = max(max(a.x, a.y), (a.x + a.y) * 0.7071), w = px / vH.x; float rim = smoothstep(0.90 - w, 0.90 + w, e), word = (1.0 - smoothstep(0.30 - w, 0.30 + w, a.y)) * (1.0 - smoothstep(0.80, 0.84, a.x)) * mix(0.52 + 0.48 * step(0.5, fract(a.x * 2.6 + 0.2)), 0.5, clamp(w * 6.0, 0.0, 1.0)); c = mix(c, vec3(0.62), max(rim, word)); } }
  else if (form == ${FORM.SIGNAL}) { float y = p.y / 0.355, i = clamp(floor(y + 1.5), 0.0, 2.0) - 1.0; float r = length(vec2(p.x, p.y - i * 0.355)); c = mix(vec3(0.012), c, smoothstep(0.145 - px, 0.145 + px, r)); }
  writeG(c, N, vC.a, 0.0, 0.0, 0.0, ao);
}`;

// ---- strokes
const BAR_VERT = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uPxW;
${DRAW_ID} ${READ} ${ON_BAR}
out float vA, vPx, vR, vOn; out vec3 vSide, vEye, vW, vL; flat out vec4 vC;
void main() {
  vec4 A, B, R; vec2 r; float d; thing(A, B, r, R, d); int kind = int(B.x), o = (gl_VertexID >> 2) * 3, c = gl_VertexID & 3; vec4 P0 = texelFetch(tShape, ivec2(o, kind), 0), P1 = texelFetch(tShape, ivec2(o + 1, kind), 0); float near = shown(R, d);
  vOn = min(1.0, 3.0 * (1.0 - near)) * smoothstep(R.y, R.y * 0.72, d); if (P0.w <= 0.0 || vOn <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec3 a = A.xyz + turned(P0.xyz, r), b = A.xyz + turned(P1.xyz, r), dir = normalize(b - a), p = c < 2 ? a : b, e = normalize(uCam - p), s = normalize(cross(dir, e)); vR = c < 2 ? P0.w : P1.w; vPx = max(0.05, -(viewMatrix * vec4(p, 1.0)).z) * uPxW; vA = (c == 0 || c == 3 ? -1.0 : 1.0) * (vR + 0.75 * vPx);
  vSide = s; vEye = normalize(cross(s, dir)); if (dot(vEye, e) < 0.0) vEye = -vEye; vC = texelFetch(tShape, ivec2(o + 2, kind), 0); if (vC.a < 0.0) vC = vec4(dye(B.w), -vC.a); vL = lampsOnBar(p, dir, e); vW = p + s * vA; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const BAR_FRAG = /* glsl */`in float vA, vPx, vR, vOn; in vec3 vSide, vEye, vW, vL; flat in vec4 vC; uniform vec3 uGroundCol; out vec4 o;
float shine(vec3 N, vec3 V, vec3 L, float r) { vec3 H = normalize(V + L); float a = max(r * r, 0.0016), nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * a; return a2 / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec3 v = vW - uCam; float d = length(v), t = 2.0 * vR / vPx, cov = clamp(0.5 * (t + 1.0) - abs(vA) / vPx, 0.0, min(t, 1.0)) * vOn; if (cov < 0.004) discard; v /= d;
  // A bar thinner than a pixel shows its whole rounded front at once, a thicker one shows it piece by piece.
  float res = sat(t * 0.5 - 0.5), at = clamp(vA / vR, -1.0, 1.0) * res, metal = floor(vC.a) * 0.1, rough = fract(vC.a); vec3 side = normalize(vSide), eye = normalize(vEye), E = vec3(0.0), S = vec3(0.0), G = uGroundCol * (uSunCol * max(uSun.y, 0.0) + uSH[0] * 0.886) / PI * 0.9; float nl = 0.0, sp = 0.0;
  for (int i = -1; i <= 1; i++) { float q = clamp(at + float(i) * 0.66 * (1.0 - res), -0.97, 0.97); vec3 N = side * q + eye * sqrt(1.0 - q * q); E += skyIrr(N) * farSky(vW, N) + G * sat(0.55 - 0.45 * N.y); S += skyIrr(normalize(reflect(v, N) + vec3(0.0, 0.05, 0.0))); nl += sat(dot(N, uSun)); sp += shine(N, -v, uSun, rough); }
  vec3 alb = vC.rgb, f0 = mix(vec3(0.04), alb, metal), sun = uSunCol * farSun(vW, vec3(0.0, 1.0, 0.0), uSun) / 3.0, c = alb * (1.0 - metal) * (sun * nl / PI + E / 3.0 + vL * uGain) + f0 * S * 0.28 + sun * f0 * sp, ins, tr; aerial(uCam, v, d, ins, tr); o = vec4((c * tr + ins) * cov, 1.0 - cov);
}`;
// In the shadow picture a bar is as wide as it is, or one dot wide with as many dots left out as it is thinner than that.
const BAR_SHADOW = /* glsl */`
${DRAW_ID} ${READ} uniform float uTexel; flat out float vShare;
void main() {
  vec4 A, B, R; vec2 r; float d; thing(A, B, r, R, d); int kind = int(B.x), o = (gl_VertexID >> 2) * 3, c = gl_VertexID & 3; vec4 P0 = texelFetch(tShape, ivec2(o, kind), 0), P1 = texelFetch(tShape, ivec2(o + 1, kind), 0); float w = max(P0.w, P1.w); vShare = min(1.0, 2.0 * w / uTexel);
  if (P0.w <= 0.0 || shown(R, d) > 0.5 || d > R.y || vShare < 0.12) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 a = A.xyz + turned(P0.xyz, r), b = A.xyz + turned(P1.xyz, r), p = c < 2 ? a : b, s = normalize(cross(normalize(b - a), toLight(p))); p += s * (c == 0 || c == 3 ? -1.0 : 1.0) * max(c < 2 ? P0.w : P1.w, uTexel * 0.51); emit(p, p, vec3(0, 1, 0));
}`;
const BAR_SHADOW_FRAG = `flat in float vShare; out vec4 o; void main() { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (n > vShare) discard; o = vec4(1.0); }`;

// The run sphere includes the anchors plus 2.5 m. Bound every rotated
// box and stroke from its anchor before testing a whole run behind a wall.
function wallPad({ boxes, bars }) {
  let r = 0;
  for (let i = 0; i < boxes.length; i += 16) {
    r = Math.max(r, Math.hypot(Math.abs(boxes[i]) + boxes[i + 4],
      Math.abs(boxes[i + 1]) + boxes[i + 5], Math.abs(boxes[i + 2]) + boxes[i + 6]));
  }
  for (let i = 0; i < bars.length; i += 12) for (let j = i; j < i + 8; j += 4) {
    r = Math.max(r, Math.hypot(bars[j], bars[j + 1], bars[j + 2]) + bars[j + 3]);
  }
  return Math.max(0, r - 2.5);
}

export class Things {
  // coarse(x, z): the coarse ground of the whole city, above which the file gives the height of each thing.
  // hung: what hangs on and between them, see tools/bake/things/strung.mjs.
  constructor(engine, item, coarse, hung = null) {
    this.coarse = coarse; const n = this.n = item.n, { at, yaw, kind, up, more } = Object.fromEntries(Object.entries(item.data).map(([k, d]) => [k, d.array])), names = new Map(KINDS.map((k, i) => [k.name, i])), K = item.kinds.map(k => names.get(k) ?? -1), D = this.D = new Float32Array(4096 * Math.max(1, Math.ceil(n / 2048)) * 4); Object.assign(this, { engine, runs: new Map(), list: [], at: new THREE.Vector3(1e9, 0, 0), zoom: 0 }); let last = -1, run = null; const dyed = KINDS.map(dyes);
    for (let i = 0; i < n; i++) {
      const x = at[i * 2], z = at[i * 2 + 1], k = Math.max(0, K[kind[i]]), y = coarse(x, z) + up[i] / 100 - (K[kind[i]] < 0 ? 1e5 : 0), o = i * 8, q = KINDS[k], c = Math.floor((z + 3600) / CELL) * ACROSS + Math.floor((x + 9600) / CELL), key = c * SIZES + q.size; D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = yaw[i] / 720 * Math.PI; D[o + 4] = k; D[o + 5] = more[i]; D[o + 6] = (Math.imul(i + 1, 0x9E3779B1) >>> 0) / 4294967296; if (dyed[k]) D[o + 7] = dyed[k][more[i] % dyed[k].length];
      if (key !== last) { run = { a: i, n: 0, size: q.size, far: 0, x0: x, x1: x, y0: y, y1: y + q.h, z0: z, z1: z }; this.list.push(run); if (!this.runs.has(c)) this.runs.set(c, []); this.runs.get(c).push(run); last = key; } run.n++; run.far = Math.max(run.far, farOf(q)); run.x0 = Math.min(run.x0, x); run.x1 = Math.max(run.x1, x); run.y0 = Math.min(run.y0, y); run.y1 = Math.max(run.y1, y + q.h); run.z0 = Math.min(run.z0, z); run.z1 = Math.max(run.z1, z);
    }
    for (const r of this.list) { r.x = (r.x0 + r.x1) / 2; r.y = (r.y0 + r.y1) / 2; r.z = (r.z0 + r.z1) / 2; r.r = Math.hypot(r.x1 - r.x0, r.y1 - r.y0, r.z1 - r.z0) / 2 + 2.5; }
    this.nearRuns = new NearRuns(this.list);
    const T = tables(), F = THREE.FloatType, RGBA = THREE.RGBAFormat, R = this.R = new Float32Array(T.K * 4); KINDS.forEach((k, i) => R.set([0, farOf(k), k.h, 0], i * 4)); this.reach = dataTexture(R, T.K, 1, RGBA, F); const tThing = { value: dataTexture(D, 4096, D.length / 16384, RGBA, F) }, tReach = { value: this.reach }, own = this.own = { tThing, tReach, uZoom: this.uZoom = { value: 1 }, uPxW: this.uPxW = { value: 0.001 }, uTexel: this.uTexel = { value: 0.1 } }, tBox = { value: dataTexture(T.boxes, T.nB * 4, T.K, RGBA, F) }, tBar = { value: dataTexture(T.bars, T.nS * 3, T.K, RGBA, F) };
    this.wallPad = wallPad(T);
    const box = gMaterial({ name: 'things', side: THREE.DoubleSide, vert: BOX_VERT, frag: BOX_FRAG, uniforms: { tList: { value: null }, ...own, tShape: tBox } }), bar = gMaterial({ name: 'things-bar', side: THREE.DoubleSide, vert: BAR_SHADOW, frag: 'void main() {}', shadowFrag: BAR_SHADOW_FRAG, uniforms: { tList: { value: null }, ...own, tShape: tBar } }).shadow; for (const m of [box.main, box.shadow, bar]) m.vertexShader = EXT + m.vertexShader;
    const strokes = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'things-far', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.ambient, ...engine.afar.u, uFrameNo: frame.uFrameNo, tList: { value: null }, ...lampU, uGain: frame.uGain, ...own, tShape: tBar }, vertexShader: EXT + BAR_VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + SHLIGHT + AFAR + GAIN + BAR_FRAG });
    const quads = m => { const I = new Uint16Array(m * 6); for (let f = 0; f < m; f++) I.set([0, 1, 2, 0, 2, 3].map(v => v + f * 4), f * 6); const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; }, gBox = quads(BOXES[2] * 3), gBar = quads(STROKES[2]), part = (v, k) => ({ start: v.map(() => 0), count: v.map(q => q * k) }), pB = part(BOXES, 18), pS = part(STROKES, 6), group = (scene, g, m, p, name) => new Group(engine, scene, g, m, p, { name, room: 4096 });
    this.boxes = group(engine.opaque, gBox, box.main, pB, 'things'); this.bars = group(engine.forward, gBar, strokes, pS, 'things-far'); this.bars.renderOrder = 4; this.castBox = engine.shadows.cams.map((_, i) => group(engine.casters, gBox, box.shadow, pB, 'things-shadow' + i)); this.castBar = engine.shadows.cams.map((_, i) => group(engine.casters, gBar, bar, pS, 'things-bar-shadow' + i)); (engine.sets ??= []).push(this);
    if (hung) { this.wires = new Wires(this, hung); this.signals = new Signals(this, hung); this.plates = new Plates(this, hung); }
  }
  // Distances shrink as the camera zooms in, never the other way round, as with every other level of detail.
  zoomOf(cam) { return Math.min(1, Math.tan(cam.fov * Math.PI / 360) / WIDE); }
  flush() { this.near?.flush(); }
  // The detailed models, see near.js. gently: while people are looking.
  async detail(gently) { await this.plates?.build(); const n = new Near(this); await n.build(gently); this.near = n; }
  // Things around a point, nearest first: [distance, number].
  around(x, y, z, R) { const D = this.D, out = [], c = v => Math.floor(v / CELL); for (let k = c(z - R + 3600); k <= c(z + R + 3600); k++) for (let i = c(x - R + 9600); i <= c(x + R + 9600); i++) for (const r of this.runs.get(k * ACROSS + i) ?? []) { if (r.x1 < x - R || r.x0 > x + R || r.z1 < z - R || r.z0 > z + R) continue; for (let j = r.a; j < r.a + r.n; j++) { const o = j * 8, d = Math.hypot(D[o] - x, D[o + 1] + KINDS[D[o + 4]].h / 2 - y, D[o + 2] - z); if (d < R) out.push([d, j]); } } return out.sort((a, b) => a[0] - b[0]); }
  // What a click has hit: the slimmest thing whose outline holds the point.
  find = p => { let best = null; for (const [, i] of this.around(p.x, p.y, p.z, 12)) { const o = i * 8, D = this.D, k = KINDS[D[o + 4]], y = p.y - D[o + 1]; if (k.flat || y < 0.03 || y > k.h + 0.2) continue; const a = D[o + 3], dx = p.x - D[o], dz = p.z - D[o + 2], c = Math.cos(a), s = Math.sin(a), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) > k.r + 0.12 || v > k.r + 0.12 || v < -(k.arm ?? k.r) - 0.12 || (k.arm && v < -k.r - 0.12 && y < k.h * 0.62)) continue; if (!best || k.r < best.k.r) best = { i, k, o }; } if (!best) return null; const { k, o } = best, D = this.D; return { title: k.label, text: this.say?.(best.i) ?? '', top: [D[o], D[o + 1] + k.h + 0.4, D[o + 2]], y0: D[o + 1] + 0.03, y1: D[o + 1] + k.h + 0.1, near: 0.2, round: [D[o], D[o + 2], k.r + 0.12] }; };
  // The furthest cells first, so that a near post lies over a far one.
  draw(groups, reach, eye, mask) {
    const L = [];
    for (const r of this.nearRuns.around(eye)) {
      const d = Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z);
      if (d - r.r > Math.min(r.far, reach) || sees(r.x, r.y, r.z, r.r) < 0) continue;
      if (mask) {
        // BAR_VERT widens a stroke by .75 pixels at either end.
        const radius = r.r + this.wallPad;
        if (mask.hides(r.x, r.y, r.z, radius + .75 * this.uPxW.value * (d + radius))) continue;
      }
      r.d = d; L.push(r);
    }
    L.sort((a, b) => b.d - a.d);
    for (const G of groups) { G.spans(true); for (const r of L) G.span(r.size, r.a, r.n); G.spans(false); }
    return L.length;
  }
  main(cam) { aim(cam); this.uZoom.value = this.zoomOf(cam); const e = this.engine, zoom = this.uZoom.value; this.uPxW.value = 2 / (cam.projectionMatrix.elements[5] * e.h); this.draw([this.boxes, this.bars], 1e9 / zoom, cam.position, e.opaque.roomMask); this.wires?.draw(cam.position, zoom); this.plates?.draw(cam.position, zoom); this.signals?.update(this.clock?.() ?? frame.uTime.value); }
  shadow(cam, eye) { const c = this.engine.shadows, i = c.cams.indexOf(cam); for (const l of [this.castBox, this.castBar]) l.forEach(g => { g.visible = false; }); if (i < 0) return; aim(cam); this.plates?.shadow(i, eye); if (cam.right < 30) return; this.uTexel.value = (cam.right - cam.left) / c.size; this.draw([this.castBox[i], this.castBar[i]], 1e9, eye); }
}
