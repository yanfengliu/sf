// The traffic lights. When every one of the 1,258 crossings shows what (state(), which whoever drives or walks here can ask too), and the lit lenses, figures and numbers.
// There is no list of the city's signal plans, so they follow from the practice here: a minute for a round in the old centre and longer on the avenues, green waves along the busier street at about 22 miles an hour,
// more time for that street than for the other, walkers a few seconds ahead of the turning cars, then their countdown until yellow.
import * as THREE from 'three';
import { frame } from '../../engine/materials.js'; import { dataTexture } from '../../engine/batch.js'; import { COMMON } from '../../engine/common.js'; import { VIEW } from '../../engine/renderer.js'; import { AERIAL, SKY_SAMPLE } from '../../engine/sky.js';
import { id } from './kinds.js';

const YELLOW = 3.4, CLEAR = 1.2, WAVE = 9.8, hash = i => (Math.imul(i + 1, 0x9E3779B1) >>> 0) / 4294967296, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Where the lenses and the walkers' panel lie in the models of assets/furniture/city.js.
const LENS = [0.885, 0.530, 0.175], LENS_R = 0.146, LENS_Z = -0.110, PANEL = { y: 0.21, w: 0.185, h: 0.19, z: -0.100 };

export class Plan {
  // at: x, z. turn: direction of the busier street in 1440ths. kind: which ways lead along it and across (bits 0-1, 2-3), how busy (from bit 4). down: in the old centre.
  constructor(at, turn, kind, down) {
    this.n = turn.length; this.list = Array.from({ length: this.n }, (_, i) => { const cls = kind[i] >> 4, h = hash(i), round = down[i] ? 60 : cls >= 4 ? 90 : cls === 3 ? 75 : 60, a = turn[i] / 720 * Math.PI, d = [-Math.sin(a), -Math.cos(a)], way = kind[i] & 3, along = (at[i * 2] * d[0] + at[i * 2 + 1] * d[1]) * (way === 2 ? -1 : 1), first = Math.round(round * (down[i] ? 0.52 : cls >= 4 ? 0.58 : 0.54)); return { x: at[i * 2], z: at[i * 2 + 1], d, round, slot: [first, round - first], ahead: down[i] || h < 0.45 ? 4 : 0, from: ((along / WAVE) % round + round) % round }; });
  }
  // What crossing `no` shows to its street 0 (the busier) or 1 at t seconds: { car: 'green' | 'yellow' | 'red', walk: 'walk' | 'hurry' | 'stop', count: seconds left to cross, left: seconds until the car's light changes }.
  state(no, street, t) {
    const c = this.list[no], [a, b] = c.slot, u = ((t - c.from) % c.round + c.round) % c.round, own = street ? u - a : u, slot = street ? b : a, stop = slot - YELLOW - CLEAR, wait = own < 0 ? -own : c.round - own; if (own < 0 || own >= slot) return { car: 'red', walk: 'stop', count: 0, left: wait + c.ahead };
    const count = Math.ceil(stop - own), hurry = clamp(Math.round(slot * 0.36), 9, 20), car = own < c.ahead ? 'red' : own < stop ? 'green' : own < stop + YELLOW ? 'yellow' : 'red', left = own < c.ahead ? c.ahead - own : own < stop ? stop - own : own < stop + YELLOW ? stop + YELLOW - own : wait + c.ahead; return { car, walk: count > hurry ? 'walk' : count > 0 ? 'hurry' : 'stop', count: count > 0 ? count : 0, left };
  }
}

// ---- the figures: a hand, someone walking and ten digits, drawn once
function figures() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; const line = (w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, cell = (x, f) => { g.save(); g.translate(x, 16); f(); g.restore(); };
  cell(0, () => { g.beginPath(); g.moveTo(28, 48); g.lineTo(70, 44); g.lineTo(68, 72); g.quadraticCurveTo(62, 90, 48, 90); g.quadraticCurveTo(34, 90, 30, 74); g.closePath(); g.fill(); line(9.5, [33, 50], [30, 20]); line(9.5, [44, 48], [43, 11]); line(9.5, [55, 47], [57, 12]); line(9, [65, 48], [70, 23]); line(10, [34, 70], [20, 58], [14, 46]); });
  cell(96, () => { g.beginPath(); g.arc(50, 14, 8.5, 0, 7); g.fill(); line(15, [48, 34], [45, 54]); line(8, [51, 31], [63, 44], [73, 49]); line(8, [44, 31], [33, 43], [33, 56]); line(9.5, [47, 57], [58, 72], [60, 90], [67, 91]); line(9.5, [44, 57], [40, 74], [26, 88], [21, 84]); });
  const SEG = { a: [[12, 10], [34, 10]], b: [[37, 13], [36, 45]], c: [[36, 51], [35, 83]], d: [[9, 86], [32, 86]], e: [[7, 51], [6, 83]], f: [[9, 13], [8, 45]], g: [[11, 48], [33, 48]] }; ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'].forEach((s, i) => cell(192 + i * 48, () => { for (const k of s) line(7, ...SEG[k]); }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}

// A lens throws its light along the street and a little downwards, as the American rule for LED signals asks (365 candelas red, 475 green, 910 yellow on the axis). up, by: degrees between the eye and the axis, above and beside it. -> share of the candelas on the axis. Someone on a roof gets a twentieth: about as much as from a street lamp under its hood.
export const sent = (up, by) => { const v = up + 2.5, high = v > 0 ? 0.05 + 0.95 * Math.exp(-v * v / 28) : Math.max(0.05, 0.26 + up / 143 + 0.76 * Math.exp(-0.02 * v * v)); return high * (0.05 + 0.95 * Math.exp(-by * by / 242)); };
// By night a lens smaller than a pixel is a point that keeps its candelas. px: size of a pixel at its place, in metres. whole: what the soft dot drawn for it lacks. far: 0 a lens as one sees it near by, 1 a point.
export const dot = px => ({ whole: 0.75 * (px / (LENS_R + 0.5 * px)) ** 3, far: Math.min(1, Math.max(0, (px / LENS_R - 1) / 2)) }), SEEN = [2600, 9000];
const FAR = /* glsl */`
float sent(float up, float by) { float v = up + 2.5, high = v > 0.0 ? 0.05 + 0.95 * exp(-v * v / 28.0) : max(0.05, 0.26 + up / 143.0 + 0.76 * exp(-0.02 * v * v)); return high * (0.05 + 0.95 * exp(-by * by / 242.0)); }
vec2 dotOf(float px) { float a = px / (${LENS_R} + 0.5 * px); return vec2(0.75 * a * a * a, clamp((px / ${LENS_R} - 1.0) * 0.5, 0.0, 1.0)); }`;
const VERT = /* glsl */`precision highp float; precision highp int; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uPxW, uZoom, uNight; uniform highp sampler2D tThing, tSignal; in float aHead; in vec2 position;
out vec2 vQ; out vec3 vW; flat out vec4 vS; flat out vec3 vP; flat out vec2 vF; ${FAR}
void main() {
  int k = int(abs(aHead)); bool walk = aHead < 0.0; ivec2 q = ivec2((k & 2047) * 2, k >> 11); vec4 A = texelFetch(tThing, q, 0); int m = int(texelFetch(tThing, q + ivec2(1, 0), 0).y + 0.5); vec4 S = floor(texelFetch(tSignal, ivec2((m >> 1) & 63, m >> 7), 0) * 255.0 + 0.5); float car = (m & 1) == 0 ? S.x : S.y, foot = (m & 1) == 0 ? S.z : S.w;
  vec2 r = vec2(cos(A.w), sin(A.w)); vec3 side = vec3(r.x, 0.0, -r.y), n = vec3(-r.y, 0.0, -r.x), c = A.xyz + n * ${(-LENS_Z).toFixed(4)} + vec3(0.0, walk ? ${PANEL.y.toFixed(3)} : car < 0.5 ? ${LENS[0].toFixed(3)} : car < 1.5 ? ${LENS[1].toFixed(3)} : ${LENS[2].toFixed(3)}, 0.0), e = uCam - c; float d = length(e), face = dot(e / d, n), reach = walk ? ${SEEN[0]}.0 : mix(${SEEN[0]}.0, ${SEEN[1]}.0, uNight); if (face < 0.02 || d * uZoom > reach) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec2 h = walk ? vec2(${PANEL.w}, ${PANEL.h}) : vec2(${LENS_R}); float px = max(0.05, -(viewMatrix * vec4(c, 1.0)).z) * uPxW; vec2 o = h + 0.75 * px * vec2(1.0 / max(face, 0.15), 1.0); vQ = position * o; vW = c - side * vQ.x + vec3(0.0, vQ.y, 0.0); vS = vec4(walk ? 1.0 : 0.0, walk ? foot : car, face, d); vP = vec3(px, h); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
  e /= d; vec2 q2 = dotOf(px); vF = walk ? vec2(0.0) : vec2(q2.y * uNight, q2.x * sent(degrees(asin(clamp(e.y, -1.0, 1.0))), degrees(atan(dot(e, side), face))) * (1.0 - smoothstep(0.85, 1.0, d * uZoom / reach)));
  if (vF.x > 0.0) { vec4 at = projectionMatrix * viewMatrix * vec4(vW + e * min(3.0, d * 0.003) * vF.x, 1.0); gl_Position.z = at.z / at.w * gl_Position.w; } // from afar a housing is coarse and a pixel wide: the light must not sink into it
}`;
const FRAG = /* glsl */`in vec2 vQ; in vec3 vW; flat in vec4 vS; flat in vec3 vP; flat in vec2 vF; uniform sampler2D tFigure; uniform float uGain, uNight; out vec4 o;
float figure(vec2 p, vec2 at, float w, float cell, float wide) { vec2 q = vec2((p.x - at.x) / w + 0.5, 0.5 - (p.y - at.y) / (w * 96.0 / wide)); vec2 uv = vec2(cell + q.x * wide, 16.0 + q.y * 96.0) / vec2(1024.0, 128.0), gx = vec2(dFdx(uv.x), dFdx(uv.y)), gy = vec2(dFdy(uv.x), dFdy(uv.y)); return q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ? 0.0 : textureGrad(tFigure, vec2(uv.x, 1.0 - uv.y), gx, gy).r; }
void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.0002) discard; float px = vP.x, cov, on = mix(1.0, 0.27, uNight); vec3 c;
  if (vS.x < 0.5) { float r = length(vQ), t = 2.0 * vP.y / px; cov = clamp((vP.y - r) / px + 0.5, 0.0, 1.0); if (cov <= 0.0) discard; cov *= min(t * t, 1.0); c = vS.y < 0.5 ? vec3(3.5, 0.10, 0.05) : vS.y < 1.5 ? vec3(3.5, 1.75, 0.04) : vec3(0.04, 1.55, 0.92); vec2 g = vQ / 0.0165; g.x += 0.5 * mod(floor(g.y), 2.0); g = fract(g) - 0.5; float dots = smoothstep(0.44, 0.16, length(g)) * 2.2; c *= mix(dots * 0.75 + 0.25, 1.0, smoothstep(0.0015, 0.007, px)) * mix((1.08 - 0.25 * min(r * r / (vP.y * vP.y), 1.0)) * mix(0.35, 1.0, smoothstep(0.05, 0.55, vS.z)) * on, vF.y, vF.x); }
  else { float n = vS.y, blink = n > 100.5 ? 0.0 : 1.0, count = n > 254.5 ? 0.0 : n > 100.5 ? n - 100.0 : n; bool walk = n > 254.5; float m = walk ? figure(vQ, vec2(0.062, 0.0), 0.25, 96.0, 96.0) : figure(vQ, vec2(0.068, 0.0), 0.23, 0.0, 96.0) * blink, k = 0.0; if (count > 0.5) { float ten = floor(count / 10.0), one = count - ten * 10.0; k = figure(vQ, vec2(-0.140, 0.0), 0.085, 192.0 + one * 48.0, 48.0); if (ten > 0.5) k = max(k, figure(vQ, vec2(-0.052, 0.0), 0.085, 192.0 + ten * 48.0, 48.0)); }
    cov = max(m, k) * min(2.0 * vP.y / px, 1.0) * min(2.0 * vP.z / px, 1.0); c = walk ? vec3(2.1, 2.2, 2.35) : vec3(3.0, 0.85, 0.05); vec2 g = fract(vQ / 0.0085) - 0.5; c *= mix(0.3 + 1.5 * smoothstep(0.46, 0.2, length(g)), 1.0, smoothstep(0.0009, 0.0035, px)) * mix(0.3, 1.0, smoothstep(0.05, 0.6, vS.z)) * on; }
  if (cov < 0.004 && vF.x <= 0.0) discard; vec3 v = vW - uCam, ins, tr; float d = length(v); aerial(uCam, v / d, d, ins, tr); o = vec4((c * uGain * tr + ins) * cov, 1.0 - cov);
}`;

export class Signals {
  constructor(T, H) {
    const { engine, D, n } = T, A = Object.fromEntries(Object.entries(H.data).map(([k, d]) => [k, d.array])), plan = this.plan = new Plan(A.sigAt, A.sigT, A.sigK, A.sigDown), car = new Set([id('signal_head'), id('signal_hung')]), foot = id('walk_head'), heads = []; for (let i = 0; i < n; i++) { const k = D[i * 8 + 4]; if (car.has(k)) heads.push(i); else if (k === foot) heads.push(-i); } this.T = T;
    const h = Math.max(1, Math.ceil(plan.n / 64)); this.a = new Uint8Array(64 * h * 4); this.tex = dataTexture(this.a, 64, h, THREE.RGBAFormat, THREE.UnsignedByteType); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setAttribute('aHead', new THREE.InstancedBufferAttribute(new Float32Array(heads), 1)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = heads.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    const m = this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'things-light', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: { ...engine.view, ...engine.skyU, ...engine.sky.haze, uFrameNo: frame.uFrameNo, uGain: frame.uGain, uNight: frame.uNight, tThing: T.own.tThing, uZoom: T.uZoom, uPxW: T.uPxW, tSignal: { value: this.tex }, tFigure: { value: figures() } }, vertexShader: VERT, fragmentShader: COMMON + VIEW + SKY_SAMPLE + AERIAL + FRAG }));
    m.name = 'things-light'; m.frustumCulled = false; m.renderOrder = 6; m.matrixAutoUpdate = false; engine.forward.add(m); this.was = -1;
  }
  // Ten times a second is often enough. t: seconds.
  update(t) {
    const now = Math.floor(t * 10); if (now === this.was) return; this.was = now; const { a, plan } = this, CAR = { red: 0, yellow: 1, green: 2 }, walk = s => s.walk === 'walk' ? 255 : s.walk === 'hurry' ? s.count + (t % 1 < 0.5 ? 0 : 100) : 0; for (let i = 0; i < plan.n; i++) { const p = plan.state(i, 0, t), q = plan.state(i, 1, t); a[i * 4] = CAR[p.car]; a[i * 4 + 1] = CAR[q.car]; a[i * 4 + 2] = walk(p); a[i * 4 + 3] = walk(q); } this.tex.needsUpdate = true;
  }
}
