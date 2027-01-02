// Falling water: waterfalls and the jets of fountains (what runs where: jets.list.js).
// A jet is a crowd of short streaks, each on its own path through the air: it leaves the nozzle, rises, slows, falls back and starts again a little differently. A streak is as long as the eye sees it smeared, a fortieth of a second.
// A fall is a curtain that hangs where the water passes. Its threads are fixed to the water, not to the place, so they get longer the faster they fall, and tear into clots on the way down.
// Nothing is swapped with distance: a streak is drawn no thinner than a pixel and lets through as much more as it is wider than it should be.
// A fountain that people stand in front of may have a module of its own for that (`near` in the list: it returns { show(on) }). It is fetched when the eye comes within a quarter of a mile, and takes over from the streaks here as soon as it is ready.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../engine/materials.js';
import { compiled } from '../engine/common.js';

const G = 9.81, REACH = 1400, NEAR = 400, STEPS = 14; // metres from which a fountain is drawn at all; from which it is drawn by its own module; rows of a curtain
const AIR = /* glsl */`uniform vec4 uTick; const float G = ${G.toFixed(2)}; // seconds now and a frame ago (they start over now and then, so that they stay exact), size of a pixel at one metre`;
const JET = /* glsl */`${AIR}
in vec2 aQ; in vec4 aA, aB, aC; out vec4 vS; out float vK; // aQ: corner; aA: nozzle, seconds in the air; aB: speed there, phase; aC: half width (below 0: foam on the water), spread, seed, how white
vec3 fly(float now, out vec3 run, out float s) {
  float q = now / aA.w + aB.w, c = floor(q); s = q - c; vec4 h = vec4(hash22(vec2(c * 0.731 + aC.z, aC.z * 1.37 + 5.0)), hash22(vec2(aC.z * 0.577 + 3.1, c * 0.419 + 7.7))) * 2.0 - 1.0; float t = s * aA.w, l = length(aB.xyz);
  if (aC.x < 0.0) { run = vec3(1.0, 0.0, 0.0); return aA.xyz + vec3(h.x, 0.0, h.y) * aC.y + aB.xyz * t; }
  vec3 v = aB.xyz * (1.0 + 0.05 * h.w) + vec3(h.x, 0.4 * h.z, h.y) * aC.y * l; vec3 drift = vec3(uWind.x, 0.0, uWind.y) * uWind.z * 0.16 * t * t; run = v + drift * 2.0 / max(t, 0.05) - vec3(0.0, G * t, 0.0); return aA.xyz + vec3(h.y, 0.0, h.w) * aC.x * 1.6 + v * t + drift - vec3(0.0, 0.5 * G * t * t, 0.0); }
void main() {
  vec3 run, r2; float s, s2; vec3 p = fly(uTick.x, run, s), o = fly(uTick.y, r2, s2); if (s2 > s) o = p; vec3 e = p - uCam; float d = length(e), w = abs(aC.x), one = 0.42 * uTick.z * d, wide = max(w, one), thin = w / wide; vec3 eye = e / max(d, 1e-3); vK = aC.w * (1.0 - smoothstep(1050.0, 1380.0, d)); // it has dissolved before it is switched off
  if (aC.x < 0.0) { float a = sin(PI * s) * vK; vS = vec4(aQ.x, aQ.y * 2.0 - 1.0, a, -1.0 - aC.z); vec3 k = vec3(aQ.x, 0.0, aQ.y * 2.0 - 1.0) * w * (0.7 + 0.6 * s); emit(p + k, o + k, vec3(0.0, 1.0, 0.0)); return; }
  vec3 u = normalize(run), side = normalize(cross(u, eye) + vec3(1e-5, 0.0, 0.0)); float l = max(length(run) * 0.0125, wide * 1.6); vec3 k = side * wide * aQ.x + u * l * (aQ.y * 2.0 - 1.0); vS = vec4(aQ.x, aQ.y * 2.0 - 1.0, thin * thin * min(1.0, 4.0 * thin), aC.z);
  emit(p + k, o + k, normalize(side * aQ.x * 0.6 - eye * 0.8 + vec3(0.0, 0.55, 0.0)));
}`;
const DROP = /* glsl */`in vec4 vS; in float vK; void main() {
  float a; if (vS.w < 0.0) { float r = length(vS.xy); a = vS.z * smoothstep(1.0, 0.25, r) * smoothstep(0.35, 0.75, vnoise(vWorld.xz * 11.0 + vS.w * 17.0 + uTime * 0.9) * 0.7 + 0.45 * vnoise(vWorld.xz * 31.0 - uTime * 1.7)); }
  else a = vS.z * (1.0 - vS.x * vS.x * vS.x * vS.x) * smoothstep(1.0, 0.5, abs(vS.y)) * vK;
  if (ign(gl_FragCoord.xy + 19.0 * fract(vS.w * 7.13), uFrameNo) >= a) discard; writeG(vec3(0.70, 0.745, 0.76), normalize(vN), 0.35, 4.0, ${FLAG.FOLIAGE}.0, 0.55, 1.0); }`;
const FALL = /* glsl */`${AIR}
in vec4 aA, aB, aC; in vec2 aQ; out vec4 vS; out vec2 vL; // aQ: along the lip, down; aA: one end of the lip, seconds of the fall; aB: the other end, seed; aC: how it leaves the lip (speed out and to where), how much of it there is, above 0: water that runs over the ground, metres a second downhill
void main() {
  vec3 lip = mix(aA.xyz, aB.xyz, aQ.x); float t = aQ.y * aA.w, l = distance(aA.xyz, aB.xyz), dt = uTick.x - uTick.y; if (dt < 0.0) dt = 0.0; float edge = (aQ.x * 2.0 - 1.0) * 0.05 * t; vec3 al = (aB.xyz - aA.xyz) / max(l, 1e-3), out_ = vec3(aC.x, 0.0, aC.y); lip -= al * edge;
  bool runs = aC.w > 0.0; float tp = t - dt; vec3 p = lip + out_ * t - vec3(0.0, runs ? aC.w * t : 0.5 * G * t * t, 0.0), o = lip + out_ * tp - vec3(0.0, runs ? aC.w * tp : 0.5 * G * tp * tp, 0.0), run = out_ - vec3(0.0, runs ? aC.w : G * t, 0.0); vec3 n = normalize(cross(al, run)); if (dot(n, p - uCam) > 0.0) n = -n;
  vS = vec4(aQ.x * l + aB.w * 13.7, t, aA.w, aC.z * (1.0 - smoothstep(1050.0, 1380.0, distance(p, uCam)))); vL = vec2(aQ.x, runs ? 1.0 : 0.0); emit(p, o, normalize(n + vec3(0.0, 0.35, 0.0))); }`;
const CURTAIN = /* glsl */`uniform vec4 uTick; in vec4 vS; in vec2 vL; void main() {
  float x = vS.x, t = vS.y, k = t / vS.z, q = t - uTick.x, fx = length(vec2(dFdx(x), dFdy(x))), far = smoothstep(0.01, 0.05, fx); // q: when this water left the lip
  float wide = vnoise(vec2(x * 3.1, q * 1.3)), thread = vnoise(vec2(x * 21.0 + 1.5 * wide, q * 2.6 + 40.0)), fine = vnoise(vec2(x * 58.0, q * 6.0)), clot = vnoise(vec2(x * 8.0 + 3.0, q * 17.0)) * 0.6 + vnoise(vec2(x * 27.0, q * 41.0)) * 0.4;
  bool runs = vL.y > 0.5; float n = mix(thread * 0.62 + fine * 0.38, 0.5, far), open = runs ? 0.46 + 0.3 * (0.5 - wide) : mix(0.10, 0.50, smoothstep(0.0, 0.75, k)) + 0.20 * (0.5 - wide), a = smoothstep(open - 0.16, open + 0.16, n); if (!runs) a *= mix(1.0, smoothstep(0.24, 0.60, mix(clot, 0.5, far)), smoothstep(0.35, 0.9, k)); a *= vS.w * smoothstep(0.0, 0.03 + 0.05 * k, vL.x) * smoothstep(1.0, 0.97 - 0.05 * k, vL.x);
  if (ign(gl_FragCoord.xy, uFrameNo) >= a) discard; float white = (runs ? 0.75 : smoothstep(0.02, 0.45, k)) * (0.55 + 0.45 * smoothstep(0.35, 0.75, n));
  writeG(mix(vec3(0.30, 0.345, 0.355), vec3(0.72, 0.765, 0.78), white), normalize(vN + vec3((thread - 0.5) * 0.9, 0.0, (fine - 0.5) * 0.9)), 0.28, 4.0, ${FLAG.FOLIAGE}.0, 0.5, 1.0); }`;

const lot = n => { let s = n * 2654435761 >>> 0; return () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0, ((s ^ s >>> 13) >>> 0) / 4294967296); };
// The streaks and curtains of one fountain. water: height of the water they fall into.
export function streams(f, seed) {
  const r = lot(seed + 1), A = [], B = [], C = [], FA = [], FB = [], FC = []; const drop = (x, y, z, T, v, w, spread, white = 0.8) => { A.push(x, y, z, T); B.push(v[0], v[1], v[2], r()); C.push(w, spread, r() * 97 + 1, white); };
  const splash = (x, z, rad, much, y = f.water) => { for (let i = 0; i < much; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * rad, up = 0.7 + 1.5 * r() * r(); drop(x + Math.cos(a) * q, y + 0.01, z + Math.sin(a) * q, 2 * up / G, [Math.cos(a) * 0.35 * r(), up, Math.sin(a) * 0.35 * r()], 0.004 + 0.004 * r(), 0.25, 0.7); } for (let i = 0; i < much / 5; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * rad * 1.15; drop(x + Math.cos(a) * q, y + 0.012, z + Math.sin(a) * q, 1.4 + r(), [Math.cos(a) * 0.10, 0, Math.sin(a) * 0.10], -(0.16 + 0.22 * r()), rad * 0.3, 1); } };
  // up: metres it rises above its nozzle; to: [x, z] where it comes down (left out: straight up); much: streaks; thick: half width of the stream in metres
  for (const j of f.jets ?? []) { const y = j.y ?? f.water + 0.05, land = j.land ?? f.water, vy = Math.sqrt(2 * G * j.up), T = (vy + Math.sqrt(Math.max(vy * vy + 2 * G * (y - land), 0))) / G, v = j.to ? [(j.to[0] - j.at[0]) / T, vy, (j.to[1] - j.at[1]) / T] : [0, vy, 0], much = j.much ?? Math.round(90 + 90 * j.up), w = j.thick ?? 0.010; for (let i = 0; i < much; i++) drop(j.at[0], y, j.at[1], T, v, w * (0.6 + 0.8 * r()), j.spread ?? 0.022, 0.85); const e = j.to ?? j.at; splash(e[0], e[1], Math.max(0.15, (j.spread ?? 0.022) * vy * T * 1.6), Math.round(much * 0.22), land); }
  // a, b: ends of the lip; top, foot: heights; out: [x, z] metres a second with which the water leaves it; much: 0…1
  for (const l of f.falls ?? []) { if (l.run) { const T = Math.hypot(...l.run) / l.speed; FA.push(l.a[0], l.top, l.a[1], T); FB.push(l.b[0], l.top, l.b[1], r() * 9); FC.push(l.run[0] / T, l.run[1] / T, l.much ?? 0.8, Math.max(1e-4, (l.top - l.foot) / T)); continue; }
    const top = l.top, foot = l.foot ?? f.water, T = Math.sqrt(2 * (top - foot) / G), out = l.out ?? [0, 0], long = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]), full = l.much ?? 0.9; FA.push(l.a[0], top, l.a[1], T); FB.push(l.b[0], top, l.b[1], r() * 9); FC.push(out[0], out[1], full, 0);
    const low = Math.min(1, (top - foot) / 2.5), loose = Math.round(long * (top - foot) * 9 * full * low); for (let i = 0; i < loose; i++) { const k = r(); drop(l.a[0] + (l.b[0] - l.a[0]) * k, top, l.a[1] + (l.b[1] - l.a[1]) * k, T, [out[0] * (0.8 + 0.5 * r()), 0, out[1] * (0.8 + 0.5 * r())], 0.004 + 0.006 * r() * r(), 0.10, 0.75); }
    const n = Math.max(1, Math.round(long / 0.5)); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; splash(l.a[0] + (l.b[0] - l.a[0]) * k + out[0] * T, l.a[1] + (l.b[1] - l.a[1]) * k + out[1] * T, 0.42 * (0.4 + 0.6 * low), Math.round(26 * full * low * low) + 2, foot); } }
  return { A, B, C, FA, FB, FC };
}

export class Jets {
  constructor(engine, list) { this.e = engine; this.list = list; this.tick = { value: new THREE.Vector4(0, 0, 0.001, 0) }; this.on = []; }
  open() {
    return this.ready ??= (async () => {
      const u = { uTick: this.tick }, jet = gMaterial({ name: 'jets', side: THREE.DoubleSide, vert: JET, frag: DROP, uniforms: u }).main, fall = gMaterial({ name: 'falls', side: THREE.DoubleSide, vert: FALL, frag: CURTAIN, uniforms: u }).main; await compiled(this.e.r, jet, fall);
      const quad = new THREE.BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2), four = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1), rows = [], I = []; for (let j = 0; j <= STEPS; j++) { const t = (j / STEPS) ** 0.8; for (let i = 0; i <= 2; i++) rows.push(i / 2, t); if (j) for (let i = 0; i < 2; i++) { const a = (j - 1) * 3 + i, b = a + 3; I.push(a, a + 1, b + 1, a, b + 1, b); } } const net = new THREE.BufferAttribute(new Float32Array(rows), 2), grid = new THREE.BufferAttribute(new Uint16Array(I), 1);
      const mesh = (mat, q, index, a, b, c, ball) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(index); g.setAttribute('aQ', q); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.count * 3), 3)); for (const [k, v] of [['aA', a], ['aB', b], ['aC', c]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), 4)); g.instanceCount = a.length / 4; g.boundingSphere = ball; const m = new THREE.Mesh(g, mat); m.name = mat.name; m.visible = false; this.e.opaque.add(m); return m; };
      this.list.forEach((f, i) => { const s = streams(f, i), ball = new THREE.Sphere(new THREE.Vector3(f.at[0], f.water + (f.high ?? 4) / 2, f.at[1]), f.r ?? 12), l = []; if (s.A.length) l.push(mesh(jet, quad, four, s.A, s.B, s.C, ball)); if (s.FA.length) l.push(mesh(fall, net, grid, s.FA, s.FB, s.FC, ball)); this.on.push({ f, ball, l, own: null }); });
    })();
  }
  // Called once a frame, before anything is drawn.
  update(time) {
    const cam = this.e.camera, h = this.e.h ?? 1080, now = time % 600, last = this.last ?? now; this.last = now; this.tick.value.set(now, last > now ? now : last, 2 * Math.tan(cam.fov * Math.PI / 360) / h, 0);
    for (const o of this.on) { const { f, ball, l } = o, d = ball.distanceToPoint(cam.position); if (f.near && d < NEAR && !o.asked) { o.asked = true; (this.e.baking ??= []).push(f.near().then(m => m.open(this.e, f)).then(own => { o.own = own; }).catch(err => console.error('[sf] fountain', f.id, err))); } const own = !!o.own && d < NEAR * 1.1; o.own?.show(own); for (const m of l) m.visible = d < REACH && !own; }
  }
}
