// The things on the roofs from farther away: each a few boxes and bars (kinds.js), read from the same table as the models, a block at a time.
// Bars are ribbons that face the eye, laid over the finished light with exactly the share of each pixel they cover, so that a flue half a kilometre away is a faint steady line and not a row of dots. After the street things (src/world/things/index.js), with slopes and scales, and with panes that are lit at night.
import * as THREE from 'three';
import { FLAG, frame, gMaterial } from '../../../engine/materials.js';
import { EXT, Group } from '../../../engine/batch.js';
import { AFAR } from '../../../engine/afar.js'; import { COMMON, GAIN, SHLIGHT } from '../../../engine/common.js'; import { VIEW } from '../../../engine/renderer.js'; import { AERIAL, SKY_SAMPLE } from '../../../engine/sky.js';
import { LAMP_HOME, LIGHTS } from '../../buildings/lights.js';
import { WIDE } from './block.js'; import { FEW } from './kinds.js'; import { DITHER, READ } from './table.js';

// A second set of thresholds beside DITHER, with the same even steps from moment to moment in another order, so that the two know nothing of each other: 151.23784 is seven times the TURN of engine/shutter.js.
const OTHER = 'fract(52.9829189 * fract(dot(gl_FragCoord.yx, vec2(0.06711056, 0.00583715))) + uFrameNo * 151.23784)';

// A pane over a lit room. light: see block.js. milky: plastic that scatters. -> what the lamps add to a white wall behind it
const GLOW = (7 * 5.72 / 33400).toExponential(4); // what the strings over a terrace make of a white wall below them: 22 lux, 7 candela per square metre
export const PANE = /* glsl */`${LIGHTS}
float decksLit() { return floor(min(1.0, homesLit() * 2.0) * 50.0 + 0.5) / 50.0; } // the share of the terraces whose lamps burn, as in strings.js
void under(inout vec3 c, inout float aux, float light, float up) {
  if (light < 3.0 || uSunDir.y > -0.004 || fract(light) > decksLit()) return; float E = skyWall(), A = uNight * ${GLOW} * (0.12 + 0.88 * sat(0.5 + 0.5 * up)); vec3 l = vec3(1.94, 0.80, 0.19); float k = E + A * most(l); c = min(c * (E + A * l) / k, vec3(0.95)); aux = k - E;
}
// Over the stairs of a house of flats a weak lamp burns all night, in one of five bright enough to be seen; rooms are lit when their people are at home, and most of those keep a blind over the glass. No two are equally bright.
float burns(float light) { float k = floor(light), h = fract(light * 7.31); return k > 2.5 ? 0.0 : k > 1.5 ? step(fract(light), 0.20) * (0.12 + 0.24 * h * h) : k > 0.5 ? step(fract(light), homesLit() * 0.6) * (0.20 + 0.50 * h) : 0.0; }
float below(vec3 p, float seed) { vec2 d = p.xz - 0.7 * vec2(fract(seed * 17.3) - 0.5, fract(seed * 31.7) - 0.5); return 0.13 + 1.15 * exp(-2.6 * dot(d, d)); } // brightest over the lamp, dim at its ends
void pane(inout vec3 c, inout float rough, inout float flag, inout float aux, float light, bool milky) {
  float on = burns(light), h = fract(light * 7.31), A = uSunDir.y < -0.004 ? on * uNight * ${LAMP_HOME} * (milky ? 0.55 : 0.8) : 0.0, E = skyWall(); vec3 l = lampOf(h * 0.92);
  if (A > 0.0) { float k = E + A * most(l); c = milky ? vec3(0.72, 0.71, 0.68) : vec3(0.42, 0.38, 0.33); c = min(c * (E + A * l) / k, vec3(0.95)); aux = k - E; rough = milky ? 0.4 : 0.12; flag = 0.0; } else if (!milky) { flag = ${FLAG.GLASS}.0; aux = 0.0; }
}`;
const BOX_VERT = /* glsl */`${READ} uniform highp sampler2D tShape; uniform float uPxW, uAll;
#ifndef SHADOW
flat out vec4 vC; flat out vec4 vG; flat out float vCut; out vec3 vQ;
#endif
const vec2 Q[4] = vec2[4](vec2(-1, -1), vec2(1, -1), vec2(1, 1), vec2(-1, 1));
void main() {
  Thing t = thing(int(drawn() & 0xFFFFFu) + gl_InstanceID); int f = gl_VertexID >> 2, b = f / 3, side = f - b * 3; vec4 P = texelFetch(tShape, ivec2(b * 3, t.kind), 0), H = texelFetch(tShape, ivec2(b * 3 + 1, t.kind), 0); float near = shown(t);
#ifdef SHADOW
  if (H.x <= 0.0 || P.w < 0.0 || uAll < 0.5 && near > 0.5 || t.d > t.K.y || t.born < 0.5) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 eye = toLight(t.at) * 1e5 * t.m;
#else
  if (H.x <= 0.0 || near >= 1.0 || t.d > t.K.y || t.born <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 eye = (uCam - t.at) * t.m;
#endif
  P.xyz *= t.s; H.xyz *= t.s; vec3 s = mix(vec3(-1.0), vec3(1.0), greaterThan(eye, P.xyz)), n = side == 0 ? vec3(s.x, 0, 0) : side == 1 ? vec3(0, s.y, 0) : vec3(0, 0, s.z), u = side == 0 ? vec3(0, 0, -s.x) : side == 1 ? vec3(1, 0, 0) : vec3(s.z, 0, 0), v = side == 1 ? vec3(0, 0, -s.y) : vec3(0, 1, 0); vec2 q = Q[gl_VertexID & 3];
  vec3 p = P.xyz + (n + u * q.x + v * q.y) * H.xyz, w = t.at + t.m * p;
#ifndef SHADOW
  vec4 C = texelFetch(tShape, ivec2(b * 3 + 2, t.kind), 0); vC = vec4(C.a > 0.5 ? lin(t.dye) : C.rgb, H.w); vC.rgb *= 0.86 + 0.28 * t.seed; vG = vec4(P.w, t.light, t.seed, float(t.kind)); vQ = p;
  float far = smoothstep(t.K.y, t.K.y * 0.72, t.d), px = t.d / uZoom * uPxW, small = clamp(2.0 * max(max(H.x, H.y), H.z) / px, 0.0, 1.0), cover = far * small * t.born * (P.w < 0.0 ? -P.w : 1.0); vCut = near > 0.0 ? near : cover < 1.0 ? -max(cover, 0.001) : 0.0;
#endif
  emit(w, w, t.m * n);
}`;
const BOX_FRAG = /* glsl */`${PANE}
flat in vec4 vC; flat in vec4 vG; flat in float vCut; in vec3 vQ;
void main() {
  if (vCut != 0.0) { float n = ${DITHER}; if (vCut > 0.0 ? n < vCut : n > -vCut) discard; if (vCut > 0.0 && vG.x < 0.0 && ${OTHER} > -vG.x) discard; }
  vec3 N = normalize(vN), c = vC.rgb; float rough = vC.a, flag = 0.0, aux = 0.0, metal = 0.0; if (vG.x > 0.5) { pane(c, rough, flag, aux, vG.y, vG.x < 1.5); if (aux > 0.0) c *= below(vQ, vG.z); } else under(c, aux, vG.y, N.y);
  writeG(c, N, rough, metal, flag, aux, 1.0);
}`;
const BAR_VERT = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uPxW; uniform highp sampler2D tShape; ${READ}
out float vA, vPx, vR, vOn; out vec3 vSide, vEye, vW; flat out vec4 vC;
void main() {
  Thing t = thing(int(drawn() & 0xFFFFFu) + gl_InstanceID); int o = (gl_VertexID >> 2) * 3, c = gl_VertexID & 3; vec4 P0 = texelFetch(tShape, ivec2(o, t.kind), 0), P1 = texelFetch(tShape, ivec2(o + 1, t.kind), 0); float near = shown(t);
  float end = min(t.K.y, uThin); vOn = min(1.0, 3.0 * (1.0 - near)) * smoothstep(end, end * 0.72, t.d) * t.born; if (P0.w <= 0.0 || vOn <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  float thick = 0.5 * (t.s.x + t.s.z); vec3 a = t.at + t.m * (P0.xyz * t.s), b = t.at + t.m * (P1.xyz * t.s), dir = normalize(b - a), p = c < 2 ? a : b, e = normalize(uCam - p), s = normalize(cross(dir, e)); vR = (c < 2 ? P0.w : P1.w) * thick; vPx = max(0.02, -(viewMatrix * vec4(p, 1.0)).z) * uPxW; vA = (c == 0 || c == 3 ? -1.0 : 1.0) * (vR + 0.75 * vPx);
  vSide = s; vEye = normalize(cross(s, dir)); if (dot(vEye, e) < 0.0) vEye = -vEye; vC = texelFetch(tShape, ivec2(o + 2, t.kind), 0); if (vC.a < 0.0) vC = vec4(lin(t.dye), -vC.a); vC.rgb *= 0.86 + 0.28 * t.seed; vW = p + s * vA; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
// Shared with the cables (lines.js). vA: metres from the middle of the bar, vPx: a pixel in metres, vR: radius, vOn: how far it is there.
export const BAR_FRAG = /* glsl */`in float vA, vPx, vR, vOn; in vec3 vSide, vEye, vW; flat in vec4 vC; uniform vec3 uGroundCol; out vec4 o;
float shine(vec3 N, vec3 V, vec3 L, float r) { vec3 H = normalize(V + L); float a = max(r * r, 0.0016), nh = sat(dot(N, H)), nl = sat(dot(N, L)), nv = abs(dot(N, V)) + 1e-4, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, k = 0.5 * a; return a2 / (PI * d * d) * nl * 0.25 / ((nv * (1.0 - k) + k) * (nl * (1.0 - k) + k)); }
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec3 v = vW - uCam; float d = length(v), t = 2.0 * vR / vPx, cov = clamp(0.5 * (t + 1.0) - abs(vA) / vPx, 0.0, min(t, 1.0)) * vOn; if (cov < 0.004) discard; v /= d;
  float res = sat(t * 0.5 - 0.5), at = clamp(vA / vR, -1.0, 1.0) * res, metal = floor(vC.a) * 0.1, rough = fract(vC.a); vec3 side = normalize(vSide), eye = normalize(vEye), E = vec3(0.0), S = vec3(0.0), G = uGroundCol * (uSunCol * max(uSun.y, 0.0) + uSH[0] * 0.886) / PI * 0.9; float nl = 0.0, sp = 0.0; // a bar thinner than a pixel shows its whole rounded front at once, a thicker one shows it piece by piece
  for (int i = -1; i <= 1; i++) { float q = clamp(at + float(i) * 0.66 * (1.0 - res), -0.97, 0.97); vec3 N = side * q + eye * sqrt(1.0 - q * q); E += skyIrr(N) * farSky(vW, N) + G * sat(0.55 - 0.45 * N.y); S += skyIrr(normalize(reflect(v, N) + vec3(0.0, 0.05, 0.0))); nl += sat(dot(N, uSun)); sp += shine(N, -v, uSun, rough); }
  vec3 alb = vC.rgb, f0 = mix(vec3(0.04), alb, metal), sun = uSunCol * farSun(vW, vec3(0.0, 1.0, 0.0), uSun) / 3.0, c = alb * (1.0 - metal) * (sun * nl / PI + E / 3.0) + f0 * S * 0.28 + sun * f0 * sp, ins, tr; aerial(uCam, v, d, ins, tr); o = vec4((c * tr + ins) * cov, 1.0 - cov);
}`;
// In the shadow picture a bar is as wide as it is, or one dot wide with as many dots left out as it is thinner than that.
const BAR_SHADOW = /* glsl */`${READ} uniform highp sampler2D tShape; uniform float uTexel, uAll; flat out float vShare;
void main() {
  Thing t = thing(int(drawn() & 0xFFFFFu) + gl_InstanceID); int o = (gl_VertexID >> 2) * 3, c = gl_VertexID & 3; vec4 P0 = texelFetch(tShape, ivec2(o, t.kind), 0), P1 = texelFetch(tShape, ivec2(o + 1, t.kind), 0); float thick = 0.5 * (t.s.x + t.s.z), w = max(P0.w, P1.w) * thick; vShare = min(1.0, 2.0 * w / uTexel);
  if (P0.w <= 0.0 || uAll < 0.5 && shown(t) > 0.5 || t.d > t.K.y || t.born < 0.5 || vShare < 0.12) { gl_Position = vec4(2, 2, 2, 1); return; } vec3 a = t.at + t.m * (P0.xyz * t.s), b = t.at + t.m * (P1.xyz * t.s), p = c < 2 ? a : b, s = normalize(cross(normalize(b - a), toLight(p)) + vec3(1e-6)); p += s * (c == 0 || c == 3 ? -1.0 : 1.0) * max((c < 2 ? P0.w : P1.w) * thick, uTexel * 0.51); emit(p, p, vec3(0, 1, 0));
}`;
export const SHARE_FRAG = `flat in float vShare; out vec4 o; void main() { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (n > vShare) discard; o = vec4(1.0); }`;
export const quads = m => { const I = new Uint16Array(m * 6); for (let f = 0; f < m; f++) I.set([0, 1, 2, 0, 2, 3].map(v => v + f * 4), f * 6); const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); return g; };
// What draws ribbons over the finished light.
export const overlay = (engine, name, vert, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name, side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.ambient, ...engine.afar.u, uFrameNo: frame.uFrameNo, uGain: frame.uGain, tList: { value: null }, ...uniforms }, vertexShader: EXT + vert, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + SHLIGHT + AFAR + GAIN + BAR_FRAG });

export class Far {
  constructor(engine, table) {
    this.engine = engine; this.table = table; const { own, boxes, bars } = table, tBox = { value: boxes }, tBar = { value: bars }, cams = engine.shadows.cams;
    const box = gMaterial({ name: 'asset-roofs-far', side: THREE.DoubleSide, vert: BOX_VERT, frag: BOX_FRAG, uniforms: { tList: { value: null }, ...own, tShape: tBox } }), bar = gMaterial({ name: 'asset-roofs-bar', side: THREE.DoubleSide, vert: BAR_SHADOW, frag: 'void main() {}', shadowFrag: SHARE_FRAG, uniforms: { tList: { value: null }, ...own, tShape: tBar } }).shadow; for (const m of [box.main, box.shadow, bar]) m.vertexShader = EXT + m.vertexShader;
    const { nB, nS } = table.T, gBox = quads(nB * 3), gBar = quads(nS), pB = { start: [0], count: [nB * 18] }, pS = { start: [0, 0], count: [FEW * 6, nS * 6] }, group = (scene, g, m, p, name) => new Group(engine, scene, g, m, p, { name, room: 512 });
    this.view = group(engine.opaque, gBox, box.main, pB, 'asset-roofs-far'); this.bars = group(engine.forward, gBar, overlay(engine, 'asset-roofs-bars', BAR_VERT, { ...own, tShape: tBar }), pS, 'asset-roofs-bars'); this.bars.renderOrder = 4;
    this.castBox = cams.slice(0, 4).map((_, i) => i ? group(engine.casters, gBox, box.shadow, pB, 'asset-roofs-shadow' + i) : null); this.castBar = cams.slice(0, 4).map((_, i) => i ? group(engine.casters, gBar, bar, pS, 'asset-roofs-bar-shadow' + i) : null);
  }
  get shaders() { return [...new Set([this.view, this.bars, ...this.castBox, ...this.castBar].filter(Boolean).map(g => g.material))]; }
  // list: blocks in view, farthest first, so that a near flue lies over a far one. reach: no thing farther than this. A long lens and a fine picture show things from as much farther away here as in the shader (READ in table.js), or whole blocks would come and go at once.
// The boxes of these blocks, nearest first. To which distance (b.near, as the lens counts) there is something of a block to see: all: its large things and other boxes from far away, middle: those with bars, small: what only the blocks nearby show. large: nothing but the large things.
  boxes(G, list, { all, middle, small, large }) {
    G.spans(true); for (const { cuts: c, near: d, row, row1 } of list) { if (d > all) continue; const n = c[large ? 1 : d > middle ? 2 : 3]; if (n && row >= 0) G.span(0, row * WIDE, n); if (row1 >= 0 && d <= small && c[6] > c[4]) G.span(0, row1 * WIDE, c[6] - c[4]); } G.spans(false);
  }
  // Their bars, farthest first. thin: the few bars of large things.
  sticks(G, list, { middle, small, thin }) {
    G.spans(true); for (let i = list.length - 1; i >= 0; i--) { const { cuts: c, near: d, row, row1 } = list[i]; if (row >= 0) { if (c[1] && d <= thin) G.span(0, row * WIDE, c[1]); if (d <= middle && c[4] > c[2]) G.span(1, row * WIDE + c[2], c[4] - c[2]); } if (row1 >= 0 && d <= small) { const a = row1 * WIDE - c[4]; if (c[7] > c[5]) G.span(1, a + c[5], c[7] - c[5]); if (c[8] > c[7]) G.span(0, a + c[7], c[8] - c[7]); } } G.spans(false);
  }
  hide() { for (const l of [this.castBox, this.castBar]) for (const g of l) if (g) g.visible = false; }
  // What was put together last for the shadow c is drawn once more.
  show(c) { for (const g of [this.castBox[c], this.castBar[c]]) if (g) g.visible = g._multiDrawCount > 0; }
}
