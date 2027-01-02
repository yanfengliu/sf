// Fences, gates and garden walls on the graphics card, drawn a cell at a time from a table of panels (fences.js). Boards, rails, posts, caps and walls are solid; wire mesh, iron bars and lattice cover of each pixel as much as they do in reality.
import * as THREE from 'three';
import { FLAG, frame, gMaterial } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, sees } from '../../engine/batch.js';
import { COMMON, SHLIGHT } from '../../engine/common.js'; import { VIEW } from '../../engine/renderer.js'; import { AERIAL, SKY_SAMPLE } from '../../engine/sky.js'; import { AFAR } from '../../engine/afar.js';
import { boxOf } from '../sheets.js';
import { barriers, guard } from './courtwalls.js';
import { DEEP } from './fences.js';
import { FENCE, FINE, LAYERS, TURN } from './yards.js';

const WIDE = 2048, ROWS = 16, ROOM = WIDE * ROWS, NEAR = 70, MID = 260, UNIT = Math.tan(50 * Math.PI / 360), M = FENCE;
// Pieces of a panel: 0 the boards or the wall, 1 post, 2 cap or top rail, 3 and 4 rails behind the boards, 5 the post at the end of a run. Up close all six, from NEAR the first three, from MID only the boards.
const HEAD = /* glsl */`
${DRAW_ID}
uniform highp usampler2D tFence; uniform vec2 uCorner[${LAYERS}]; uniform float uShow[${LAYERS}];
void panel(out vec3 A, out vec2 dir, out float L, out float H, out float yb, out int kind, out float tone, out float last, out float seed, out float show) {
  int k = int(drawn() & 0xFFFFFu) + gl_InstanceID, l = k / ${ROOM}; uvec4 q = texelFetch(tFence, ivec2(k % ${WIDE}, k / ${WIDE}), 0); show = uShow[l]; A = vec3(uCorner[l] + vec2(float(q.x & 65535u), float(q.x >> 16)) / ${FINE}.0, float(q.z & 65535u) / 100.0 - ${DEEP}.0).xzy; yb = float(q.z >> 16) / 100.0 - ${DEEP}.0;
  float t = float(q.y & 65535u) / ${TURN.toFixed(6)}; dir = vec2(cos(t), sin(t)); L = float((q.y >> 16) & 255u) / 50.0; H = float(q.y >> 24) / 50.0; kind = int(q.w & 15u); tone = float((q.w >> 4) & 255u) / 255.0; last = float((q.w >> 12) & 1u) + 2.0 * float((q.w >> 21) & 1u); /* 1 the last of its run, 2 the first, 3 both */ seed = float((q.w >> 13) & 255u) / 255.0; }
`;
const VERT = HEAD + /* glsl */`
#ifndef SHADOW
out vec4 vP; flat out vec4 vI; flat out vec2 vJ;
#endif
void main() {
  vec3 A; vec2 dir; float L, H, yb, tone, last, seed, show; int kind; panel(A, dir, L, H, yb, kind, tone, last, seed, show); int box = gl_VertexID / 20, f = (gl_VertexID % 20) / 4, c = gl_VertexID & 3; float top = 0.5 * (A.y + yb) + H, back = tone * 7.0 - floor(tone * 7.0) < 0.5 ? 1.0 : -1.0; // the rails are on the side of whoever paid for it
  bool wood = kind <= ${M.GATE}, wire = kind >= ${M.MESH}; vec2 u = vec2(0.0, L), w = vec2(-0.01, 0.01); float lo = 0.03, hi = 0.0, on = 1.0, level = 0.0; // lo above the ground, hi below the top; level 1: both ends at the same height
  if (box == 0) { if (wire) on = 0.0; else if (kind == ${M.WALL}) { w = vec2(-0.095, 0.095); lo = -0.25; hi = 0.05; } else if (kind == ${M.CURB}) { w = vec2(-0.08, 0.08); lo = -0.25; } else hi = kind == ${M.LATTICE} ? 0.42 : 0.0; }
  else if (box == 1 || box == 5) { if (kind == ${M.WALL} || kind == ${M.CURB} || (box == 5 && mod(last, 2.0) < 0.5) || (kind == ${M.NET} && box == 1 && last < 1.5)) on = 0.0; float r = wood ? 0.045 : kind == ${M.MESH} ? 0.03 : kind == ${M.NET} ? 0.037 : 0.025; u = (box == 5 ? L : 0.0) + vec2(-r, r); w = wood ? vec2(0.01, 0.10) * back : vec2(-r, r); lo = -0.15; hi = wood ? (fract(tone * 13.0) > 0.62 ? -0.03 : 0.0) : -0.05; if (kind == ${M.GATE}) w = vec2(-0.05, 0.05); }
  else if (box == 2) { level = 1.0; if (kind == ${M.CURB}) on = 0.0; else if (wood) { u += vec2(-0.05, 0.05); w = vec2(-0.034, 0.118) * back; hi = -0.036; lo = 0.0; /* it lies on the boards and the post and covers both */ if (kind == ${M.GATE} || fract(tone * 13.0) > 0.62) on = 0.0; } else if (kind == ${M.WALL}) { u += vec2(-0.01, 0.01); w = vec2(-0.125, 0.125); lo = 0.05; } else if (kind == ${M.NET}) { w = vec2(-0.012, 0.012); lo = 0.058; } else { w = vec2(-0.02, 0.02); hi = kind == ${M.BARS} ? 0.14 : 0.0; lo = hi + 0.04; } }
  else { level = 1.0; if (!wood && kind != ${M.BARS}) on = 0.0; w = wood ? vec2(0.01, 0.048) * back : vec2(-0.016, 0.016); float at = box == 3 ? (kind == ${M.LATTICE} ? 0.42 : 0.22) : H - (kind == ${M.BARS} ? 0.10 : 0.30); hi = at; lo = at + (wood ? 0.09 : 0.04); if (kind == ${M.GATE}) w = vec2(-0.03, 0.03); }
  if (w.x > w.y) w = w.yx; if (on < 0.5 || show <= 0.0) { gl_Position = vec4(2, 2, 2, 1); return; }
  // faces: 0 and 1 the two sides, 2 top, 3 and 4 the ends
  vec2 e = vec2(c == 1 || c == 2 ? 1.0 : 0.0, c >= 2 ? 1.0 : 0.0); vec3 q, n; vec2 a = vec2(-dir.y, dir.x); if (f == 0) { q = vec3(e.x, e.y, 1.0); n = vec3(a.x, 0, a.y); } else if (f == 1) { q = vec3(1.0 - e.x, e.y, 0.0); n = -vec3(a.x, 0, a.y); } else if (f == 2) { q = vec3(e.x, 1.0, 1.0 - e.y); n = vec3(0, 1, 0); } else if (f == 3) { q = vec3(0.0, e.y, e.x); n = -vec3(dir.x, 0, dir.y); } else { q = vec3(1.0, e.y, 1.0 - e.x); n = vec3(dir.x, 0, dir.y); }
  float U = mix(u.x, u.y, q.x), W = mix(w.x, w.y, q.z), foot = mix(A.y, yb, clamp(U / L, 0.0, 1.0)), y0 = level > 0.5 ? top - lo : foot + lo, Y = q.y > 0.5 ? top - hi : min(y0, top - hi); vec3 p = vec3(A.x + dir.x * U + a.x * W, Y, A.z + dir.y * U + a.y * W);
#ifndef SHADOW
  vP = vec4(U, Y - foot, top - Y, W); vI = vec4(float(kind), tone, seed, show); vJ = vec2(float(box), float(f));
#endif
  emit(p, p, n);
}`;
const PATTERN = /* glsl */`
float band(float x, float a, float b, float w) { return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / max(w, 1e-5), 0.0, 1.0); }
float rows(float x, float t, float half_, float w) { float f = (abs(fract(x / t + 0.5) - 0.5)) * t; return mix(band(f, -half_, half_, w), 2.0 * half_ / t, smoothstep(0.35 * t, 0.8 * t, w)); } /* lines every t, what they cover of a pixel w wide */
vec3 woodOf(float t) { return t < 0.40 ? vec3(0.205, 0.180, 0.152) : t < 0.66 ? vec3(0.158, 0.112, 0.078) : t < 0.80 ? vec3(0.265, 0.142, 0.076) : t < 0.88 ? vec3(0.60, 0.585, 0.54) : t < 0.93 ? vec3(0.085, 0.115, 0.095) : t < 0.96 ? vec3(0.20, 0.215, 0.225) : vec3(0.050, 0.038, 0.030); }
`;
const FRAG = /* glsl */`
in vec4 vP; flat in vec4 vI; flat in vec2 vJ;
${PATTERN}
void main() {
  if (vI.w < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > vI.w) discard; int kind = int(vI.x + 0.5), box = int(vJ.x + 0.5), face = int(vJ.y + 0.5); float px = length(fwidth(vWorld)) * 0.7, along = vP.x, up = vP.y, t = vI.y, seed = vI.z, rough = 0.85, metal = 0.0, ao = 1.0, lies = vWorld.x + vWorld.z; vec3 N = normalize(vN), c;
  vec2 g = vec2(fwidth(along), fwidth(up)); bool side = face < 2;
  if (kind <= ${M.GATE}) {
    bool painted = t >= 0.80 && t < 0.96; c = woodOf(t); float wide = kind == ${M.GATE} ? 0.09 : fract(t * 29.0) < 0.6 ? 0.14 : 0.092, x = along + seed * 3.0, id = floor(x / wide), r = hash12(vec2(id, seed * 311.0 + 7.0)), close = sat(1.4 - px * 45.0), far = smoothstep(0.4 * wide, wide, g.x);
    if (box == 0 && side) { float f = abs(fract(x / wide) - 0.5) * wide, hg = 0.0024 + 0.0018 * fract(r * 7.0), gap = mix(band(0.5 * wide - f, -9.0, hg, g.x), 2.0 * hg / wide, far); if (fract(t * 13.0) > 0.62 && vP.z < 0.016 * fract(r * 31.0) * close) discard; /* without a rail on top no two boards are quite as long */ c *= mix(painted ? 0.93 + 0.14 * r : 0.72 + 0.56 * r, 1.0, far); c *= 1.0 - 0.22 * smoothstep(0.016, 0.0, 0.5 * wide - f) * (1.0 - far); /* dirt keeps to the edges */ c *= mix(1.0, 0.70 + 0.34 * vnoise(vec2(x * 160.0, up * 3.0 + r * 40.0)) + 0.26 * vnoise(vec2(x * 38.0, up * 0.8 + r * 90.0)), close * (painted ? 0.35 : 1.0)); if (!painted && t < 0.66) c = mix(c, vec3(lum(c)) * vec3(1.06, 1.0, 0.93), 0.25 + 0.5 * r * (1.0 - far));
      float knot = length(vec2(fract(x / wide) - 0.3 - 0.4 * r, (fract(up * 0.7 + r * 5.0) - 0.5) * 9.0)); c *= 1.0 - 0.45 * smoothstep(0.16, 0.06, knot) * step(0.55, fract(r * 17.0)) * close; c = mix(c, vec3(0.012), gap * 0.94); if (painted) { float bare = smoothstep(0.62, 0.78, 0.62 * vnoise(vec2(x * 46.0, up * 7.0 + r * 30.0)) + 0.38 * vnoise(vec2(x * 11.0, up * 2.1 + r * 70.0)) + 0.30 * smoothstep(0.30, 0.0, up) + 0.22 * smoothstep(0.14, 0.0, vP.z) - 0.10); c = mix(c, vec3(0.158, 0.147, 0.131) * (0.7 + 0.6 * vnoise(vec2(x * 160.0, up * 3.0))), bare * (1.0 - gap) * mix(0.35, 1.0, close)); rough = mix(0.85, 1.13, bare); } /* paint goes first at the foot and at the ends, and grey wood is left */ float nail = min(abs(up - 0.27), abs(vP.z - 0.34)); c *= 1.0 - 0.7 * smoothstep(0.004, 0.002, length(vec2(abs(f - 0.03), nail))) * sat(1.5 - px * 260.0); if (gap < 0.5) N = normalize(N + (r - 0.5) * (painted ? 0.035 : 0.10) * vec3(N.z, 0, -N.x)); }
    else c *= 0.82 + 0.3 * vnoise(vec2(along * 5.0, up * 60.0 + vP.w * 80.0)) * close + 0.15 * (1.0 - close);
    if (face == 2) c = mix(c, vec3(lum(c)) * vec3(1.15, 1.10, 1.03), painted ? 0.0 : 0.6); c = mix(c, c * vec3(0.52, 0.55, 0.44), smoothstep(0.34, 0.0, up + 0.12 * vnoise(vec2(along * 4.0, seed * 9.0))) * 0.8); ao = mix(0.55, 1.0, sat(up * 2.2)); rough = painted ? max(rough - 0.25, 0.6) : 0.88; }
  else if (kind == ${M.WALL} || kind == ${M.CURB}) {
    float n1 = vnoise(vec2(along * 1.3 + lies, up * 1.7)), n2 = vnoise(vec2(along * 7.0 + lies, up * 9.0)), n3 = vnoise(vec2(lies * 41.0, vWorld.y * 47.0)); c = kind == ${M.CURB} ? vec3(0.36, 0.345, 0.315) : t < 0.42 ? mix(vec3(0.55, 0.50, 0.41), vec3(0.42, 0.40, 0.37), fract(t * 11.0)) * (fract(t * 23.0) < 0.25 ? vec3(1.0, 0.86, 0.76) : vec3(1)) : t < 0.86 ? vec3(0.34, 0.325, 0.298) : vec3(0.205, 0.098, 0.068);
    if (side && kind == ${M.WALL} && t >= 0.42 && box == 0) { vec2 s = t < 0.70 ? vec2(0.406, 0.203) : t < 0.86 ? vec2(2.6, 0.61) : vec2(0.215, 0.068), q = vec2(along + seed * 2.0, vWorld.y) / s; if (t < 0.70 || t >= 0.86) q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q), d = (0.5 - abs(fract(q) - 0.5)) * s; float h = t < 0.70 || t >= 0.86 ? 0.005 : 0.003, fx = smoothstep(0.4, 1.0, g.x / s.x), fy = smoothstep(0.4, 1.0, g.y / s.y), j = 1.0 - (1.0 - mix(band(d.x, -9.0, h, g.x), 2.0 * h / s.x, fx)) * (1.0 - mix(band(d.y, -9.0, h, g.y), 2.0 * h / s.y, fy)); c *= 1.0 + (hash12(id + 3.0) - 0.5) * (t < 0.86 ? 0.12 : 0.45) * (1.0 - max(fx, fy)); c = mix(c, t < 0.86 ? c * 0.72 : vec3(0.30, 0.285, 0.26), j); }
    c *= 0.80 + 0.22 * n1 + 0.14 * n2 + 0.08 * n3; float run = smoothstep(0.55, 0.9, 0.7 * vnoise(vec2(along * 5.0 + lies, 2.0)) + 0.3 * vnoise(vec2(along * 19.0, up * 2.0))); if (side) c *= 1.0 - 0.32 * run * smoothstep(0.9, 0.05, vP.z); else if (face == 2) c *= 0.78 + 0.2 * n2; c = mix(c, vec3(0.085, 0.080, 0.058), smoothstep(0.25, 0.0, up + 0.1 * (n2 - 0.5)) * 0.55); ao = mix(0.6, 1.0, sat(up * 2.0)); if (box == 0 && vP.z < 0.12 && kind == ${M.WALL}) ao *= 0.7; N = normalize(N + (vec3(n2, n3, n1) - 0.5) * 0.08 * sat(1.4 - px * 30.0)); }
  else { bool dark = kind == ${M.BARS} ? t < 0.86 : t > 0.72; c = dark ? vec3(0.018, 0.018, 0.019) : kind == ${M.BARS} ? vec3(0.50, 0.49, 0.46) : vec3(0.36, 0.37, 0.375); metal = dark ? 0.0 : 0.55; rough = dark ? 0.45 : 0.52; if (kind == ${M.NET}) { bool band = box == 2; c = band ? vec3(0.66, 0.655, 0.63) : vec3(0.016, 0.042, 0.028); metal = 0.0; rough = band ? 0.85 : 0.5; } }
  writeG(c, N, rough, metal, ${FLAG.DEFAULT}.0, 0.0, ao);
}`;
// ---- what light comes through
const THIN = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam;` + HEAD + /* glsl */`out vec3 vW; out vec3 vP; flat out vec4 vI; flat out vec3 vN;
void main() { vec3 A; vec2 dir; float L, H, yb, tone, last, seed, show; int kind; panel(A, dir, L, H, yb, kind, tone, last, seed, show); float top = 0.5 * (A.y + yb) + H, u = (gl_VertexID & 1) == 0 ? 0.0 : L, foot = mix(A.y, yb, u / L), lo = kind == ${M.LATTICE} ? top - 0.42 : foot + (kind == ${M.BARS} ? 0.06 : 0.02), Y = gl_VertexID > 1 ? top - (kind == ${M.BARS} ? 0.0 : 0.03) : min(lo, top - 0.1); vW = vec3(A.x + dir.x * u, Y, A.z + dir.y * u); vP = vec3(u, Y - foot, top - Y); vI = vec4(float(kind), tone, seed, show); vN = vec3(-dir.y, 0.0, dir.x); gl_Position = show <= 0.0 ? vec4(2, 2, 2, 1) : projectionMatrix * viewMatrix * vec4(vW, 1.0); }`;
const THROUGH = /* glsl */`in vec3 vW, vP; flat in vec4 vI; flat in vec3 vN; out vec4 o;
${PATTERN}
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec3 v = vW - uCam; float d = length(v); int kind = int(vI.x + 0.5); float t = vI.y, cov, x = vP.x + vI.z * 3.0, y = vP.y; vec3 N = dot(vN, v) > 0.0 ? -vN : vN, c; float ndl;
  if (kind == ${M.MESH}) { vec2 q = vec2(x + y, x - y) * 0.70711, w = fwidth(q); cov = 1.0 - (1.0 - rows(q.x, 0.0382, 0.0017, w.x)) * (1.0 - rows(q.y, 0.0382, 0.0017, w.y)); c = t > 0.72 ? vec3(0.022) : vec3(0.34, 0.35, 0.355); }
  else if (kind == ${M.NET}) { vec2 w = fwidth(vec2(x, y)); cov = 1.0 - (1.0 - rows(x, 0.0445, 0.0013, w.x)) * (1.0 - rows(y, 0.0445, 0.0013, w.y)); c = vec3(0.016); }
  else if (kind == ${M.BARS}) { cov = rows(x, 0.114, 0.0085, fwidth(x)); if (vP.z < 0.10 && fract(t * 7.0) < 0.5) cov *= step(0.03, vP.z); c = t < 0.86 ? vec3(0.018, 0.018, 0.019) : vec3(0.50, 0.49, 0.46); }
  else { vec2 q = vec2(x + y, x - y) * 0.70711, w = fwidth(q); float a = rows(q.x, 0.085, 0.018, w.x), b = rows(q.y, 0.085, 0.018, w.y); cov = 1.0 - (1.0 - a) * (1.0 - b); c = woodOf(t) * (0.9 + 0.2 * a); }
  cov *= vI.w; if (cov < 0.004) discard; ndl = abs(dot(N, uSun)) * (kind == ${M.LATTICE} ? step(0.0, dot(N, uSun)) : 1.0); if (kind != ${M.LATTICE}) ndl = 0.35 + 0.35 * ndl; /* round wires catch some light from every side */ vec3 ins, tr; aerial(uCam, v / d, d, ins, tr); float s = farSun(vW, N, uSun); c *= skyIrr(N) * farSky(vW, N) + uSunCol * (ndl * 0.32 * s); o = vec4((c * tr + ins) * cov, 1.0 - cov);
}`;

export class Fences {
  constructor(engine) {
    this.engine = engine; this.of = new Map(); const r = engine.r, t = this.tex = new THREE.DataTexture(null, WIDE, ROWS * LAYERS, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.source.dataReady = false; t.unpackAlignment = 4; t.needsUpdate = true; r.initTexture(t);
    const u = this.u = { tList: { value: null }, tFence: { value: t }, uCorner: { value: Array.from({ length: LAYERS }, () => new THREE.Vector2()) }, uShow: { value: new Float32Array(LAYERS) } }, mat = this.mat = gMaterial({ name: 'fence', side: THREE.FrontSide, shadowSide: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: u }); for (const x of [mat.main, mat.shadow]) x.vertexShader = EXT + x.vertexShader;
    const I = []; for (let b = 0; b < 6; b++) for (let f = 0; f < 5; f++) { const o = b * 20 + f * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); const part = { start: [0, 0, 0], count: [6 * 30, 3 * 30, 18] };
    this.view = new Group(engine, engine.opaque, geo, mat.main, part, { name: 'fence', room: 4096 }); this.casts = engine.shadows.cams.map((_, i) => new Group(engine, engine.casters, geo, mat.shadow, part, { name: 'fence-shadow' + i, room: 4096 }));
    const thin = this.thin = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'fence-thin', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, ...engine.ambient, ...engine.afar.u, uFrameNo: frame.uFrameNo, ...u }, vertexShader: EXT + THIN, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + SHLIGHT + AFAR + THROUGH }), g2 = new THREE.BufferGeometry(); g2.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 3, 0, 3, 2]), 1)); this.air = new Group(engine, engine.forward, g2, thin, { start: [0], count: [6] }, { name: 'fence-thin', room: 4096 }); this.air.renderOrder = 4; (engine.sets ??= []).push(this);
  }
  // layer: the one the sheet's yards have (yards.card.js). F: { list, cells } of fences.js. Returns what is left to send.
  hold(name, layer, F) { if (!F?.list.length || layer === undefined) return []; const n = Math.min(ROOM, F.list.length / 4), b = boxOf(name), cells = F.cells.filter(c => c.at + c.n <= n).map(c => ({ ...c, at: c.at + layer * ROOM })); this.u.uCorner.value[layer].set(b[0], b[1]); this.u.uShow.value[layer] = 0; this.of.set(name, { layer, cells, box: b, courts: barriers(F, b, n) }); const rows = Math.ceil(n / WIDE), a = new Uint32Array(rows * WIDE * 4); a.set(F.list.subarray(0, n * 4)); return [[a, layer * ROWS, rows]]; }
  send(todo, room) { const r = this.engine.r, gl = r.getContext(); if (todo.length && room > 0) { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, r.properties.get(this.tex).__webglTexture); r.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); r.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); r.state.pixelStorei(gl.UNPACK_ALIGNMENT, 4); } while (todo.length && room > 0) { const [a, y, n] = todo.shift(); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, WIDE, n, gl.RGBA_INTEGER, gl.UNSIGNED_INT, a); room -= a.byteLength; } return room; }
  block(from, p, feet) {
    if (this.off || from.x === p.x && from.z === p.z) return;
    let hit;
    for (const { layer, courts, box } of this.of.values()) {
      if (!courts || this.u.uShow.value[layer] < .5 ||
          Math.max(from.x, p.x) < box[0] - 5 || Math.min(from.x, p.x) > box[2] + 5 ||
          Math.max(from.z, p.z) < box[1] - 5 || Math.min(from.z, p.z) > box[3] + 5) continue;
      hit = guard(courts, from, p, feet) || hit;
    }
    return hit;
  }
  // How much of a sheet is there: 0 to 1.
  show(name, f) { const s = this.of.get(name); if (s) this.u.uShow.value[s.layer] = f; }
  drop(name) { this.show(name, 0); this.of.delete(name); }
  set visible(v) { this.off = !v; }
  each(eye, f) { if (!this.off) for (const s of this.of.values()) if (this.u.uShow.value[s.layer] > 0) for (const c of s.cells) if (sees(c.x, c.y, c.z, c.r) >= 0) f(c, Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z) - c.r); }
  main(cam) { aim(cam); const zoom = UNIT / Math.tan(cam.fov * Math.PI / 360), V = this.view, A = this.air, far = []; V.spans(true); this.each(cam.position, (c, d) => { V.span(d < NEAR * zoom ? 0 : d < MID * zoom ? 1 : 2, c.at, c.n); if (c.airy) far.push([d, c]); }); V.spans(false); far.sort((a, b) => b[0] - a[0]); A.spans(true); for (const [, c] of far) { A.next = -1; A.span(0, c.at + c.n - c.airy, c.airy); } A.spans(false); }
  shadow(cam, eye) { const G = this.casts[this.engine.shadows.cams.indexOf(cam)]; this.casts.forEach(g => { g.visible = false; }); if (!G) return; aim(cam); G.spans(true); this.each(eye, c => G.span(cam.right < 60 ? 0 : 2, c.at, c.n)); G.spans(false); }
}
