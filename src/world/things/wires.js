// The lines between the wooden poles of the city, the wires from there to the houses with the conduit that takes them down the wall, the contact wires of trolley buses and streetcars and the ropes that carry them.
// The file only says which pole is joined to which; where on the pole a wire sits, how thick it is and how deep it hangs follow from here (as in assets/furniture/poles.js).
// Every wire is a ribbon that faces the eye and covers of each pixel as much as the wire does. It is gone from the picture before its share could flicker.
import * as THREE from 'three';
import { NearRuns } from './runs.js';
import { frame } from '../../engine/materials.js'; import { DRAW_ID, EXT, Group, dataTexture, sees } from '../../engine/batch.js';
import { COMMON, SHLIGHT } from '../../engine/common.js'; import { VIEW } from '../../engine/renderer.js'; import { AERIAL, SKY_SAMPLE } from '../../engine/sky.js';

const CELL = 160, ACROSS = 96, CONTACT = 5.65; // how high above the road the contact wire runs
// Kinds of run. wires: how many per entry, n: pieces of each, far: metres at a field of view of 50 degrees up to which they are drawn.
const SPAN = 0, LIGHT = 1, DROP = 2, ROPE = 3, WIRE = 4, FIT = 5, PART = [{ wires: 10, n: 16, far: 700 }, { wires: 2, n: 12, far: 480 }, { wires: 2, n: 10, far: 420 }, { wires: 1, n: 12, far: 420 }, { wires: 2, n: 2, far: 520 }, { wires: 5, n: 7, far: 240 }];
// On the pole: beside the line, below the top, across the line (towards the houses +). radius, dip as a share of the length. 0-2 high voltage, 3-5 low, 6 to the lamps, 7-9 telephone and cable; 10, 11 to a house; 12 rope; 13 contact wire. At a house: 14 conduit, 15 its bent head, 16, 17 the loops that rain drips from, 18 the hook in the wall.
const AT = [[0.18, 0.07, -0.98], [0.18, 0.08, -0.42], [0.18, 0.105, 0.98], [0.194, 2.909, -0.52], [0.194, 2.909, 0], [0.194, 2.909, 0.52], [0, 3.55, -0.17], [0, 4.55, -0.19], [0, 5.0, 0.20], [0, 4.95, -0.20], [0, 3.5, -0.16], [0, 4.6, -0.2]], LOOK = [[0.0065, 0.012], [0.0065, 0.012], [0.0065, 0.012], [0.0095, 0.017], [0.0095, 0.017], [0.0095, 0.017], [0.0125, 0.02], [0.017, 0.018], [0.017, 0.018], [0.025, 0.021], [0.0105, 0.03], [0.0045, 0.035], [0.006, 0], [0.0068, 0], [0.022, 0], [0.027, 0], [0.007, 0], [0.007, 0], [0.012, 0]], v = (a, n = 5) => a.map(q => q.toFixed(n)).join(', ');

const VERT = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uPxW, uZoom;
${DRAW_ID} uniform highp sampler2D tThing, tReach, tEnds, tWay;
const vec3 AT[${AT.length}] = vec3[](${AT.map(a => `vec3(${v(a)})`).join(', ')}); const vec2 LOOK[${LOOK.length}] = vec2[](${LOOK.map(a => `vec2(${v(a)})`).join(', ')});
const ivec2 PART[${PART.length}] = ivec2[](${PART.map(p => `ivec2(${p.wires}, ${p.n})`).join(', ')}); const float FAR[${PART.length}] = float[](${v(PART.map(p => p.far), 1)});
out float vA, vPx, vR, vOn; out vec3 vSide, vEye, vW; flat out vec3 vTone, vWall;
float dice(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void pole(int k, out vec3 p, out vec2 r, out float h) { ivec2 q = ivec2((k & 2047) * 2, k >> 11); vec4 A = texelFetch(tThing, q, 0); p = A.xyz; r = vec2(cos(A.w), sin(A.w)); h = texelFetch(tReach, ivec2(int(texelFetch(tThing, q + ivec2(1, 0), 0).x), 0), 0).z - 0.4; }
vec3 on(vec3 p, vec2 r, float h, int w, float flip) { vec3 a = AT[w]; a = vec3(a.x, h - a.y, a.z * flip); return p + vec3(a.x * r.x + a.z * r.y, a.y, -a.x * r.y + a.z * r.x); }
vec4 way(int k) { return texelFetch(tWay, ivec2(k & 2047, k >> 11), 0); }
/* where a wire meets a house: the place on the wall, and the way the wall looks */
vec3 wallAt(vec4 E, out vec3 n) { float a = fract(E.z) * 6.2831853; n = vec3(cos(a), 0.0, sin(a)); return vec3(E.y, floor(E.z) / 50.0, E.w); }
vec2 level(vec2 d) { float l = length(d); return l > 0.001 ? d / l : vec2(0.0); }
void main() {
  uint D = drawn(); int part = int(D >> 20), first = int(D & 0xFFFFFu), W = PART[part].x, N = PART[part].y, k = first + gl_InstanceID / W, w = gl_InstanceID % W, look = w; vec3 a, b, n = vec3(0.0); vWall = vec3(0.0); float t = min(float(gl_VertexID >> 1) / float(N), 1.0), dip = 0.0, seed = dice(float(gl_InstanceID % 4096) + float(first % 8192) * 0.37);
  if (part <= ${LIGHT} || part == ${ROPE}) { vec4 E = texelFetch(tEnds, ivec2(k & 2047, k >> 11), 0); vec3 p, q; vec2 r, s; float h, g; pole(int(E.x), p, r, h); pole(int(E.y), q, s, g); if (part == ${ROPE}) { look = 12; a = p + vec3(0.0, 7.3, 0.0); b = q + vec3(0.0, 7.3, 0.0); dip = min(1.5, 0.09 * distance(a, b)); } else { if (part == ${LIGHT}) look = 6 + w; float f = dot(r, s) < 0.0 ? -1.0 : 1.0; a = on(p, r, h, look, 1.0); b = on(q, s, g, look, f); } }
  else if (part == ${DROP}) { vec4 E = texelFetch(tEnds, ivec2(k & 2047, k >> 11), 0); vec3 p; vec2 r; float h; pole(int(E.x), p, r, h); look = 10 + w; a = on(p, r, h, look, 1.0); b = wallAt(E, n); b += n * 0.13 + (w == 1 ? vec3(0.06 * n.z, -0.38, -0.06 * n.x) : vec3(0.0)); }
  else if (part == ${FIT}) { vec3 q = wallAt(texelFetch(tEnds, ivec2(k & 2047, k >> 11), 0), n), top = q + n * 0.046 + vec3(-0.10 * n.z, 0.40, 0.10 * n.x), up = vec3(0.0, 1.0, 0.0); look = 14 + w; vWall = n; seed = dice(float(k % 8192) * 0.37 + 0.11);
    if (w == 0) { a = top; b = top - up * (2.1 + 1.6 * seed); } else if (w == 1) { a = top; b = top + n * 0.12; } else if (w == 4) { a = q; b = q + n * 0.14; } else { a = q + n * 0.13; b = top + n * 0.115 + vec3(n.z, 0.0, -n.x) * (w == 3 ? 0.014 : -0.014); dip = w == 3 ? 0.31 : 0.23; } }
  else { vec4 P = way(k), Q = way(k + 1); look = 13; float kind = mod(P.w, 4.0), pair = kind < 0.5 ? 0.3 : 0.0; if (P.w >= 8.0 || (w == 1 && pair == 0.0)) { gl_Position = vec4(2, 2, 2, 1); return; } vec2 d = level(Q.xz - P.xz), d0 = d, d1 = d; if (mod(floor(P.w / 4.0), 2.0) < 0.5) d0 = level(d + level(P.xz - way(k - 1).xz)); if (Q.w < 8.0) d1 = level(d + level(way(k + 2).xz - Q.xz)); float o = (float(w) * 2.0 - 1.0) * pair; a = P.xyz + vec3(-d0.y, 0.0, d0.x) * o; b = Q.xyz + vec3(-d1.y, 0.0, d1.x) * o; dip = 0.04; }
  vec2 L = LOOK[look]; float len = distance(a, b); if (part <= ${DROP}) dip = len * L.y * (0.9 + 0.2 * seed); vec3 p = mix(a, b, t); p.y -= dip * 4.0 * t * (1.0 - t); vec3 dir = normalize(b - a - vec3(0.0, dip * 4.0 * (1.0 - 2.0 * t), 0.0)); if (look == 15) { float c = 3.0 * t; p = a + n * 0.06 * (1.0 - cos(c)) + vec3(0.0, 0.06 * sin(c), 0.0); dir = n * sin(c) + vec3(0.0, cos(c), 0.0); } vec3 e = normalize(uCam - p), s = normalize(cross(dir, e));
  vR = L.x; float d = distance(p, uCam) * uZoom; vPx = max(0.02, -(viewMatrix * vec4(p, 1.0)).z) * uPxW; vOn = smoothstep(0.03, 0.065, 2.0 * vR / vPx) * smoothstep(FAR[part], FAR[part] * 0.75, d); vA = ((gl_VertexID & 1) == 0 ? -1.0 : 1.0) * (vR + 0.75 * vPx); vSide = s; vEye = normalize(cross(s, dir)); if (dot(vEye, e) < 0.0) vEye = -vEye;
  vTone = (look < 3 ? vec3(0.333, 0.345, 0.353) : look == 13 ? vec3(0.27, 0.21, 0.17) : look == 12 ? vec3(0.30, 0.31, 0.31) : look == 14 || look == 15 ? (seed < 0.45 ? vec3(0.56, 0.57, 0.57) : seed < 0.75 ? vec3(0.78, 0.76, 0.71) : vec3(0.52, 0.47, 0.41)) : look == 18 ? vec3(0.70, 0.69, 0.66) : vec3(0.115, 0.12, 0.13)) * (0.8 + 0.4 * seed); vW = p + s * vA; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const FRAG = /* glsl */`in float vA, vPx, vR, vOn; in vec3 vSide, vEye, vW; flat in vec3 vTone, vWall; out vec4 o;
void main() {
  if (vOn < 0.01 || texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; vec3 v = vW - uCam; float d = length(v), t = 2.0 * vR / vPx, cov = clamp(0.5 * (t + 1.0) - abs(vA) / vPx, 0.0, min(t, 1.0)) * min(vOn, 1.0); if (cov < 0.003) discard;
  float s = clamp(vA / vR, -1.0, 1.0) * sat(t * 0.8 - 0.2); vec3 N = normalize(vSide * s + vEye * sqrt(max(1.0 - s * s, 0.0))), ins, tr; aerial(uCam, v / d, d, ins, tr); bool wall = dot(vWall, vWall) > 0.5; /* on a wall: half the sky, and the sun only where it reaches the wall */ vec3 c = vTone * vTone * (skyIrr(N) * (wall ? 0.6 : 1.0) + uSunCol * (sat(dot(N, uSun)) * 0.32 + 0.05) * (wall ? smoothstep(0.0, 0.12, dot(vWall, uSun)) : 1.0)); o = vec4((c * tr + ins) * cov, 1.0 - cov);
}`;

export class Wires {
  // T: the things (index.js). H: what the file says hangs between them.
  constructor(T, H) {
    const { engine, D } = T, A = Object.fromEntries(Object.entries(H.data).map(([k, d]) => [k, d.array])), nS = A.spanA.length, nR = A.ropeA.length, nD = A.dropA.length, n = nS + nR + nD, E = new Float32Array(2048 * Math.max(1, Math.ceil(n / 2048)) * 4), cell = i => Math.floor((D[i * 8 + 2] + 3600) / CELL) * ACROSS + Math.floor((D[i * 8] + 9600) / CELL); this.T = T; this.engine = engine; this.runs = []; let at = 0, run = null;
    const start = part => { run = null; this.part = part; }, take = (c, pts, k = 1) => { if (!run || run.c !== c) { run = { part: this.part, c, a: at, n: 0, x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 }; this.runs.push(run); } run.n += k; at += k; for (const [x, y, z] of pts) { run.x0 = Math.min(run.x0, x); run.x1 = Math.max(run.x1, x); run.y0 = Math.min(run.y0, y); run.y1 = Math.max(run.y1, y); run.z0 = Math.min(run.z0, z); run.z1 = Math.max(run.z1, z); } }, P = i => [D[i * 8], D[i * 8 + 1] + 6, D[i * 8 + 2]];
    // The file has them in the order of their poles, and those lie cell by cell.
    for (const part of [SPAN, LIGHT]) { start(part); for (let i = 0; i < nS; i++) if ((A.spanK[i] ? LIGHT : SPAN) === part) { E.set([A.spanA[i], A.spanB[i], 0, 0], at * 4); take(cell(A.spanA[i]), [P(A.spanA[i]), P(A.spanB[i])]); } }
    // To a house. The third number: height in 1/50 m, behind the point the way the wall looks.
    start(DROP); for (let i = 0; i < nD; i++) { const p = A.dropA[i], x = D[p * 8] + A.dropAt[i * 3] / 50, y = D[p * 8 + 1] + A.dropAt[i * 3 + 1] / 50, z = D[p * 8 + 2] + A.dropAt[i * 3 + 2] / 50; E.set([p, x, Math.round(y * 50) + (A.dropW[i] & 255) / 256, z], at * 4); take(cell(p), [P(p), [x, y, z]]); }
    for (const r of this.runs.filter(r => r.part === DROP)) this.runs.push({ ...r, part: FIT }); run = null;
    start(ROPE); for (let i = 0; i < nR; i++) { E.set([A.ropeA[i], A.ropeB[i], 0, 0], at * 4); take(cell(A.ropeA[i]), [P(A.ropeA[i]), P(A.ropeB[i])]); }
    // Contact wires: point after point. w: kind (0 a pair, 1 single), + 4 at the first point of a piece, + 8 at its last.
    const m = A.wireUp.length, Y = new Float32Array(2048 * Math.max(1, Math.ceil(m / 2048)) * 4); start(WIRE); at = 0; for (let i = 0, k = 0; i < A.wireN.length; i++) { const N = A.wireN[i], pts = []; for (let j = 0; j < N; j++, k++) { const x = A.wireAt[k * 2], z = A.wireAt[k * 2 + 1], y = T.coarse(x, z) + A.wireUp[k] / 100 + CONTACT; Y.set([x, y, z, A.wireK[i] + (j ? 0 : 4) + (j < N - 1 ? 0 : 8)], k * 4); pts.push([x, y, z]); } take(Math.floor((pts[0][2] + 3600) / CELL) * ACROSS + Math.floor((pts[0][0] + 9600) / CELL), pts, N); }
    for (const r of this.runs) { r.x = (r.x0 + r.x1) / 2; r.y = (r.y0 + r.y1) / 2; r.z = (r.z0 + r.z1) / 2; r.r = Math.hypot(r.x1 - r.x0, r.y1 - r.y0, r.z1 - r.z0) / 2 + 2; r.far = PART[r.part].far; r.d = 0; } this.ends = E; this.way = Y; this.count = { spans: nS, drops: nD, ropes: nR, contact: m };
    this.nearRuns = new NearRuns(this.runs);
    const F = THREE.FloatType, RGBA = THREE.RGBAFormat, most = Math.max(...PART.map(p => p.n)), I = []; for (let i = 0; i < most; i++) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1));
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'things-wire', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, uFrameNo: frame.uFrameNo, tList: { value: null }, tThing: T.own.tThing, tReach: T.own.tReach, uZoom: T.uZoom, uPxW: T.uPxW, tEnds: { value: dataTexture(E, 2048, E.length / 8192, RGBA, F) }, tWay: { value: dataTexture(Y, 2048, Y.length / 8192, RGBA, F) } }, vertexShader: EXT + VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + SHLIGHT + FRAG });
    this.group = new Group(engine, engine.forward, g, mat, { start: PART.map(() => 0), count: PART.map(p => p.n * 6) }, { name: 'things-wire', room: 4096 }); this.group.renderOrder = 5;
  }
  // The furthest first: a near wire lies over a far one.
  draw(eye, zoom) { const L = []; for (const r of this.nearRuns.around(eye, 1 / zoom)) { const d = Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z); if (d - r.r > r.far / zoom || sees(r.x, r.y, r.z, r.r) < 0) continue; r.d = d; L.push(r); } L.sort((a, b) => b.d - a.d); const G = this.group; G.spans(true); for (const r of L) { G.next = -1; G.span(r.part, r.a, r.n * PART[r.part].wires); } G.spans(false); this.shown = L.length; }
}
