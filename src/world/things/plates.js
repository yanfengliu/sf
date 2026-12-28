// Street names on their posts and signal arms, with the first number of the block above them, and the numbers of the lines on the plates of the bus stops.
// Words are not pictures: the shader sets them letter by letter (letters.js), so each of the city's 26,000 plates can be read at any distance at which a real one could.
import * as THREE from 'three';
import { NearRuns } from './runs.js';
import { gMaterial } from '../../engine/materials.js'; import { DRAW_ID, EXT, Group, dataTexture, sees } from '../../engine/batch.js'; import { work } from '../load.js';
import { FLAG } from '../assets/furniture/city.js'; import { LETTERS } from './letters.js'; import { KINDS } from './kinds.js';

const IN = 0.0254, CELL = 160, ACROSS = 96, FAR = 320, STYLE = { WHITE: 0, GREEN: 1, STOP: 2 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// On which kind of post at which height, how thick the post is there, and whether the plates stand above its top on a tube of their own.
const POST = { signal_post: [4.62, 0.022, 1], stop_sign: [3.12, 0.022, 1], name_post: [2.46, 0.0302, 0], signal_arm5: [4.45, 0.103, 0], signal_arm7: [4.45, 0.103, 0], signal_arm9: [4.45, 0.103, 0] }, STEP = 0.33;

const VERT = /* glsl */`
${DRAW_ID} uniform highp sampler2D tPlate; uniform float uZoom;
#ifndef SHADOW
flat out vec4 vI; flat out vec3 vH; flat out vec2 vK; out vec2 vQ; flat out float vCut;
#endif
const vec2 Q[4] = vec2[4](vec2(-1, -1), vec2(1, -1), vec2(1, 1), vec2(-1, 1));
void main() {
  int k = int(drawn() & 0xFFFFFu) + gl_InstanceID; ivec2 t = ivec2((k & 1023) * 3, k >> 10); vec4 A = texelFetch(tPlate, t, 0), B = texelFetch(tPlate, t + ivec2(1, 0), 0), C = texelFetch(tPlate, t + ivec2(2, 0), 0); vec2 r = vec2(cos(A.w), sin(A.w)); float d = distance(A.xyz, uCam) * uZoom; int f = gl_VertexID >> 2, box = f / 3, side = f - box * 3, style = int(B.z);
  // The plate, the small one with the number above it, and what holds them.
  vec3 m = vec3(0.0), h = vec3(C.xy, 0.003); if (style == ${STYLE.STOP}) h.z = 0.0026; if (box == 1) { m = vec3(C.x * 0.04, C.y + 0.062, 0.0); h = vec3(0.066 * (B.y < 10.0 ? 4.0 : 5.0) * 0.5 + 0.015, 0.0525, 0.0015); if (B.y < 0.5 || style != ${STYLE.WHITE}) h.x = 0.0; } else if (box == 2) { if (style == ${STYLE.STOP}) h.x = 0.0; else if (style == ${STYLE.GREEN}) { m = vec3(0.0, 0.0, -0.05); h = vec3(0.35, 0.03, 0.045); } else if (C.w > 0.5) { m = vec3(-C.x - 0.022, -0.02, 0.0); h = vec3(0.022, 0.19, 0.022); } else { m = vec3(-C.x - 0.008, 0.0, 0.0); h = vec3(0.016, C.y + 0.022, 0.011); } }
  if (h.x <= 0.0 || d > ${FAR}.0) { gl_Position = vec4(2, 2, 2, 1); return; }
#ifdef SHADOW
  vec3 e = toLight(A.xyz) * 1e5;
#else
  vec3 e = uCam - A.xyz;
#endif
  vec3 eye = vec3(e.x * r.x - e.z * r.y, e.y, e.x * r.y + e.z * r.x), s = mix(vec3(-1.0), vec3(1.0), greaterThan(eye, m)), n = side == 0 ? vec3(s.x, 0, 0) : side == 1 ? vec3(0, s.y, 0) : vec3(0, 0, s.z), u = side == 0 ? vec3(0, 0, -s.x) : side == 1 ? vec3(1, 0, 0) : vec3(s.z, 0, 0), v = side == 1 ? vec3(0, 0, -s.y) : vec3(0, 1, 0); vec2 q = Q[gl_VertexID & 3];
  vec3 p = m + (n + u * q.x + v * q.y) * h, w = A.xyz + vec3(p.x * r.x + p.z * r.y, p.y, -p.x * r.y + p.z * r.x);
#ifndef SHADOW
  vQ = q * vec2(dot(abs(u), h), dot(abs(v), h)); bool face = side == 2 && box < 2 && (style != ${STYLE.GREEN} || s.z > 0.0); vH = vec3(h.xy, C.z); vI = vec4(face ? float(box) : 2.0, float(style), box == 1 ? B.w + B.y * 2.0 + (s.z > 0.0 ? 0.0 : 1.0) : B.x, B.y); vK = vec2(fract(sin(float(k) * 12.9898) * 43758.5453), 0.0); vCut = 1.0 - smoothstep(${FAR}.0 * 0.78, ${FAR}.0, d);
#endif
  if (box == 2 && side != 1 && C.w > 0.5) n = normalize(n + u * q.x); // round, as far as the light goes
  emit(w, w, vec3(n.x * r.x + n.z * r.y, n.y, -n.x * r.y + n.z * r.x));
}`;
const FRAG = /* glsl */`
flat in vec4 vI; flat in vec3 vH; flat in vec2 vK; in vec2 vQ; flat in float vCut; ${LETTERS}
float band(float x, float a, float b, float w) { return clamp((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w, 0.0, 1.0); }
void main() {
  if (vCut < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > vCut) discard; vec3 N = normalize(vN), c = vec3(0.36, 0.375, 0.37); float rough = 0.45, metal = 0.35; vec2 gx = dFdx(vQ), gy = dFdy(vQ); float px = max(length(gx), length(gy)); int box = int(vI.x + 0.5), style = int(vI.y + 0.5);
  if (box < 2) {
    float R = box == 1 ? 0.012 : style == ${STYLE.STOP} ? 0.004 : style == ${STYLE.GREEN} ? 0.045 : ${(1.1 * IN).toFixed(4)}; vec2 q = abs(vQ) - (vH.xy - R); float e = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - R; if (e > 0.0) discard; vec3 ground = vec3(0.70, 0.70, 0.665), ink = vec3(0.0105); if (style == ${STYLE.GREEN}) { ground = vec3(0.004, 0.175, 0.105); ink = vec3(0.72); } rough = 0.38; metal = 0.0; float k = 0.0;
    if (box == 1) { vec4 w = wordAt(int(vI.z + 0.5)); float cap = 0.049; k = max(band(e, -0.0052, -0.0026, px), letters(w, vec2(vQ.x + 0.5 * w.z * cap, vQ.y + 0.5 * cap) / cap, gx / cap, gy / cap)); }
    else if (style == ${STYLE.STOP}) { float n = vI.w, H = 2.0 * vH.y - 0.05, row = H / n, y = vH.y - 0.012 - vQ.y; float i = clamp(floor(y / row), 0.0, n - 1.0); vec4 w = wordAt(int(vI.z + i + 0.5)); float cap = min(vH.z, row * 0.80), kx = min(1.0, (2.0 * vH.x - 0.03) / (w.z * cap)); vec2 s = vec2(cap * kx, cap); k = letters(w, vec2(vQ.x + 0.5 * w.z * s.x, (i + 0.5) * row + 0.5 * cap - y) / s, gx / s, gy / s); ground = vec3(0.69, 0.69, 0.65); }
    else { vec4 w = wordAt(int(vI.z + 0.5)); float cap = vH.z, kx = min(1.0, (2.0 * vH.x - ${(4 * IN).toFixed(4)}) / (w.z * cap)); vec2 s = vec2(cap * kx, cap); k = max(style == ${STYLE.GREEN} ? band(e, -0.026, -0.010, px) : band(e, ${(-0.49 * IN).toFixed(5)}, ${(-0.32 * IN).toFixed(5)}, px), letters(w, vec2(vQ.x + 0.5 * w.z * s.x, vQ.y + 0.5 * cap - (style == ${STYLE.GREEN} ? 0.0 : 0.002)) / s, gx / s, gy / s)); }
    c = mix(ground * (0.93 + 0.1 * vK.x), ink, k);
  }
  writeG(c, N, rough, metal, 0.0, 0.0, 1.0);
}`;

export class Plates {
  constructor(T, H) { this.T = T; this.H = H; this.runs = []; this.on = 0; }
  async build() {
    const { T, H } = this, { engine, D } = T, A = Object.fromEntries(Object.entries(H.data).map(([k, d]) => [k, d.array])), text = [...new Set(A.stopW)], L = await work('letters', { names: H.words, stops: text.map(i => H.words[i]) }), stop = new Map(text.map((i, k) => [i, L.stop[k]])), nN = A.nameA.length, n = nN + A.stopA.length, P = new Float32Array(3072 * 4 * Math.max(1, Math.ceil(n / 1024))), kinds = KINDS.map(k => POST[k.name]); let at = 0, run = null;
    const width = w => L.words[w * 4 + 2], add = (post, x, y, z, a, word, block, style, hx, hy, cap, tube) => { P.set([x, y, z, a, word, block, style, L.number, hx, hy, cap, tube], at * 12); const c = Math.floor((D[post * 8 + 2] + 3600) / CELL) * ACROSS + Math.floor((D[post * 8] + 9600) / CELL); if (!run || run.c !== c) this.runs.push(run = { c, a: at, n: 0, x0: x, x1: x, y0: y, y1: y, z0: z, z1: z }); run.n++; at++; run.x0 = Math.min(run.x0, x); run.x1 = Math.max(run.x1, x); run.y0 = Math.min(run.y0, y); run.y1 = Math.max(run.y1, y); run.z0 = Math.min(run.z0, z); run.z1 = Math.max(run.z1, z); };
    for (let i = 0; i < nN; i++) {
      const p = A.nameA[i], o = p * 8, q = kinds[D[o + 4]], slot = A.nameS[i], t = A.nameT[i] / 720 * Math.PI, [mixed, caps] = L.name[A.nameW[i]]; if (!q) continue; const e = [-Math.sin(t), -Math.cos(t)];
      if (slot === 2) { const cap = 0.2, hx = clamp(Math.ceil((width(mixed) * cap + 0.24) / 0.1524) * 0.0762, 0.6, 1.3), s = D[o + 3], d = 0.5 + hx + 0.35; add(p, D[o] - Math.sin(s) * d + e[0] * 0.10, D[o + 1] + 6.02 + 0.04 * d, D[o + 2] - Math.cos(s) * d + e[1] * 0.10, Math.atan2(e[0], e[1]), mixed, 0, STYLE.GREEN, hx, 0.23, cap, 0); continue; }
      const old = (Math.imul(A.nameA[i] + 7, 0x9E3779B1) >>> 0) % 100 < 58, w = old ? caps : mixed, cap = (old ? 4.2 : 4.4) * IN, hx = clamp(Math.ceil((width(w) * cap + 4.4 * IN) / 0.1524) * 0.0762, 0.3048, 0.6096), d = q[1] + (q[2] ? 0 : 0.02) + hx; add(p, D[o] + e[0] * d, D[o + 1] + q[0] + slot * STEP, D[o + 2] + e[1] * d, Math.atan2(-e[1], e[0]), w, A.nameB[i], STYLE.WHITE, hx, 4 * IN, cap, q[2]);
    }
    run = null; for (let i = 0; i < A.stopA.length; i++) { const p = A.stopA[i], o = p * 8, a = D[o + 3], [w, rows] = stop.get(A.stopW[i]); if (!rows) continue; add(p, D[o] + Math.cos(a) * FLAG.x, D[o + 1] + FLAG.y - FLAG.head / 2, D[o + 2] - Math.sin(a) * FLAG.x, a, w, rows, STYLE.STOP, FLAG.w / 2 - 0.004, (FLAG.h - FLAG.head) / 2 - 0.004, 0.094, 0); }
    for (const r of this.runs) { r.x = (r.x0 + r.x1) / 2; r.y = (r.y0 + r.y1) / 2; r.z = (r.z0 + r.z1) / 2; r.r = Math.hypot(r.x1 - r.x0, r.y1 - r.y0, r.z1 - r.z0) / 2 + 1.6; } this.n = at; delete this.H;
    this.nearRuns = new NearRuns(this.runs, 1);
    const F = THREE.FloatType, RGBA = THREE.RGBAFormat, tex = Object.assign(new THREE.DataTexture(L.a, L.W, L.H, THREE.RGFormat, THREE.UnsignedByteType), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true }), I = new Uint16Array(54); for (let f = 0; f < 9; f++) I.set([0, 1, 2, 0, 2, 3].map(v => v + f * 4), f * 6); const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1));
    const mat = gMaterial({ name: 'things-plate', side: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: { tList: { value: null }, uZoom: T.uZoom, tPlate: { value: dataTexture(P, 3072, P.length / 12288, RGBA, F) }, tLetters: { value: tex }, tPlaces: { value: dataTexture(L.letters, 1024, L.letters.length / 4096, RGBA, F) }, tWords: { value: dataTexture(L.words, 1024, L.words.length / 4096, RGBA, F) } } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader; const part = { start: [0], count: [54] };
    this.group = new Group(engine, engine.opaque, g, mat.main, part, { name: 'things-plate', room: 256 }); this.cast = engine.shadows.cams.map((_, i) => new Group(engine, engine.casters, g, mat.shadow, part, { name: 'things-plate-shadow' + i, room: 256 })); this.ready = true;
  }
  fill(G, eye, far) { G.spans(true); let k = 0; for (const r of this.nearRuns.around(eye, far, far < FAR)) { if (Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z) - r.r > far || sees(r.x, r.y, r.z, r.r) < 0 || ++k > 256) continue; G.span(0, r.a, r.n); } G.spans(false); }
  draw(eye, zoom) { if (this.ready) this.fill(this.group, eye, FAR / zoom); }
  shadow(i, eye) { if (!this.ready) return; const G = this.cast[i]; if (i > 2) G.visible = false; else this.fill(G, eye, 160); }
}
