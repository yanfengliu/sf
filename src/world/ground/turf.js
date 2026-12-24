// Blades of grass on the lawns around the camera. Nothing is stored for them: the shader makes every blade out of the number of its square metre and its own, asks the map of yards (yards.card.js) whether a lawn grows there and what colour it has, and stands it on the ground.
// How many there are falls with the distance. Each blade knows from which distance on it is one too many and shrinks into the ground before that, so none ever appears or disappears at once; the few far ones are a little wider, never thinner than a pixel.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, sees } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { boxOf } from '../sheets.js';
import { PLACE } from './facts.js';
import { STONE } from './yards.js'; import { within } from './outlines.js';
import { YARD, paving } from './yards.card.js';

const N = 48, REACH = 22, MOST = 2600, FULL = 2.6, LAWN = STONE.names.indexOf('lawn'), NEAR = [2600, 1900, 1400], FAR = [1400, 1000, 700, 500, 350, 240, 160, 100, 60], BEND = 5, BUDGET = 90; // N x N square metres are looked after; blades to a square metre up to FULL metres away; within BEND metres blades are bent; square metres prepared in one frame
const many = d => MOST * Math.min(1, (FULL / Math.max(d, 0.01)) ** 1.5), MANY = `float many(float d) { return ${MOST}.0 * min(1.0, pow(${FULL} / max(d, 0.01), 1.5)) * smoothstep(${REACH}.0, ${(REACH * 0.7).toFixed(2)}, d); }`;

const VERT = /* glsl */`
${DRAW_ID}
uniform highp sampler2D tTurf; uniform ivec2 uBase; uniform vec2 uPixel; // uPixel: size of a pixel one metre away; seconds
${YARD}
${MANY}
out vec4 vC; out vec3 vL; // vL: across a leaf, along it (-1 to 1 both), and its shape: 0 blade, 1 ivy, 2 oval, 3 round, 4 clover, 5 flower
float gust(vec2 p, float t) { vec2 q = p * 0.021 - uWind.xy * t * 0.16; return 0.35 + 0.9 * vnoise(q) + 0.35 * vnoise(q * 2.7 + 9.1); }
void main() {
  int s = int(drawn() & 0xFFFFFu) + gl_InstanceID, id = gl_VertexID; bool bent = id < ${NEAR[0] * 5}; if (!bent) id -= ${NEAR[0] * 5}; int b = id / (bent ? 5 : 3), c = id % (bent ? 5 : 3); if (!bent && c == 2) c = 4;
  ivec2 q = ivec2(s % ${N}, s / ${N}), cell = uBase + (((q - uBase) % ${N}) + ${N}) % ${N}; vec2 o = vec2(cell), f = fract(hash22(o * 0.731 + 5.3) + vec2(0.7548776662, 0.5698402910) * float(b + 1)), p = o + f; gl_Position = vec4(2, 2, 2, 1); vC = vec4(0); vL = vec3(0);
  // the ground: sixteen heights to a square metre, -999 where something else than a yard lies
  vec2 u = f * 3.0; ivec2 i = min(ivec2(u), ivec2(2)); u -= vec2(i); vec4 A = texelFetch(tTurf, ivec2(q.x * 5 + i.y, q.y), 0), B = texelFetch(tTurf, ivec2(q.x * 5 + i.y + 1, q.y), 0), y = vec4(A[i.x], A[i.x + 1], B[i.x], B[i.x + 1]), w = vec4((1.0 - u.x) * (1.0 - u.y), u.x * (1.0 - u.y), (1.0 - u.x) * u.y, u.x * u.y) * step(vec4(-900.0), y);
  float sum = w.x + w.y + w.z + w.w; if (sum < 0.35) return; vec4 v = mix(vec4(1e6), y, step(vec4(-900.0), y)); float lo = min(min(v.x, v.y), min(v.z, v.w)), hi = max(max(y.x, y.y), max(y.z, y.w)), g; vec3 N0 = vec3(0, 1, 0); if (hi - lo > 0.27) { float m = max(max(w.x, w.y), max(w.z, w.w)); g = w.x == m ? y.x : w.y == m ? y.y : w.z == m ? y.z : y.w; } else { g = dot(w, y) / sum; if (all(greaterThan(y, vec4(-900.0)))) N0 = normalize(vec3((y.x + y.z - y.y - y.w) * 1.5, 1.0, (y.x + y.y - y.z - y.w) * 1.5)); }
  vec3 root = vec3(p.x, g, p.y), e = root - uCam; float d = length(e), want = many(d), live = sat((want - float(b)) / (0.28 * want + 1.0)) * smoothstep(0.0, 0.6, uPixel.y - texelFetch(tTurf, ivec2(q.x * 5 + 4, q.y), 0).x); if (live <= 0.0 || N0.y < 0.80) return;
  float tone; int r = yardAt(p, ragged(p), tone); int kind = r < 0 ? 0 : int(texelFetch(tPave, ivec2(3, r), 0).w + 0.5) >> 3; if (kind < ${LAWN - 2} || kind > ${LAWN}) return; vec3 col = texelFetch(tPave, ivec2(0, r), 0).rgb * tone;
  vec2 r1 = hash22(vec2(float(b) * 0.37 + 1.7, o.x * 0.13 + o.y * 0.71)), r2 = hash22(vec2(float(b) * 0.53 + 9.1, o.x * 0.57 - o.y * 0.29)); vec2 r3 = hash22(vec2(float(b) * 0.71 + 3.3, o.x * 0.37 + o.y * 0.43)); float an = r1.y * 6.2831853; vec2 dir = vec2(cos(an), sin(an)); float a0 = gust(p, uTime) + 0.35 * sin(uTime * 5.3 + r1.x * 6.28), a1 = gust(p, uPrevTime) + 0.35 * sin(uPrevTime * 5.3 + r1.x * 6.28);
  if (kind != ${LAWN}) { // beds and bare soil: ivy, periwinkle, nasturtium or weeds, a few square metres of each
    float cv = coverAt(kind, vnoise(p * 0.6 + 3.0), vnoise(p * 2.9)), k = r3.x; if (cv < 0.02 || k > cv) return; float sort = vnoise(p * 0.13 + 300.0) + 0.10 * (vnoise(p * 1.1) - 0.5), grown = pow(${MOST}.0 / max(want, 1.0), 0.28) * live, deep = smoothstep(0.02, 0.9, cv); int what = kind == 9 ? 3 : sort < 0.40 ? 0 : sort < 0.54 ? 1 : sort < 0.63 ? 2 : 3;
    float L = what == 0 ? 0.036 + 0.020 * r1.x : what == 1 ? 0.030 + 0.012 * r1.x : what == 2 ? 0.036 + 0.028 * r1.x : 0.07 + 0.13 * r1.x * r1.x, W = what == 0 ? L * 0.90 : what == 1 ? L * 0.48 : what == 2 ? L * 1.05 : 0.0034 + 0.0030 * r2.x, tall = (what == 0 ? 0.12 : what == 1 ? 0.15 : what == 2 ? 0.24 : 0.02) * (0.35 + 0.65 * deep), h = tall * r2.y, rise = what == 3 ? 0.9 : (r2.x - 0.5) * 0.9; bool bloom = what > 0 && r3.y < 0.014 && r2.y > 0.35;
    if (what == 3 && fract(r3.y * 7.0) > 0.5) return; L *= grown; W = max(W * grown, uPixel.x * d * 0.8); if (bloom) { L = (what == 2 ? 0.045 : what == 1 ? 0.030 : 0.018) * grown; W = L; h = tall; rise = 0.25; }
    float up = c < 2 ? 0.0 : c < 4 ? (bent && what != 3 ? 0.70 : 0.48) : 1.0, side = c == 4 ? 0.0 : (c & 1) == 0 ? -0.5 : 0.5; vec2 sd = vec2(-dir.y, dir.x); vec3 ax = normalize(vec3(dir.x, rise, dir.y)), n = normalize(cross(ax, vec3(sd.x, 0.0, sd.y))); if (n.y < 0.0) n = -n; float bow = what == 3 ? 0.35 * up * up * L : 0.22 * up * up * L;
    vec3 at = root + vec3(0.0, (h + 0.004) * live, 0.0) + ax * (L * up) - vec3(0.0, bow, 0.0) + vec3(sd.x, 0.0, sd.y) * (W * side); vec3 c0 = what == 0 ? mix(vec3(0.022, 0.044, 0.013), vec3(0.046, 0.078, 0.024), r1.x) : what == 1 ? mix(vec3(0.034, 0.066, 0.018), vec3(0.060, 0.100, 0.028), r1.x) : what == 2 ? mix(vec3(0.062, 0.108, 0.026), vec3(0.092, 0.145, 0.040), r1.x) : mix(vec3(0.060, 0.092, 0.027), vec3(0.165, 0.140, 0.072), r2.x * r2.x * (kind == 9 ? 1.0 : 0.6)); if (bloom) c0 = what == 1 ? vec3(0.20, 0.17, 0.52) : what == 2 ? (r1.x < 0.7 ? vec3(0.72, 0.16, 0.015) : vec3(0.75, 0.42, 0.02)) : vec3(0.72, 0.56, 0.03);
    float sun = what == 3 ? 0.55 + 0.45 * up : 0.35 + 0.65 * h / max(tall, 0.01); vC = vec4(c0 * (0.65 + 0.45 * sun) * (0.88 + 0.12 * abs(side) * 2.0), sun); if (bent && (what != 3 || bloom)) vL = vec3(side * 2.0, up * 2.0 - 1.0, bloom ? 5.0 : float(what + 1)); vec3 sw = vec3(uWind.x, 0.0, uWind.y) * uWind.z * (h + L * up) * 0.05; emit(at + sw * a0, at + sw * a1, normalize(n + N0 * 0.8)); return; }
  // the blade: mown at one height, so its tip is cut off; it leans, and lush tufts stand higher than the rest
  float tuft = vnoise(p * 3.1) * 0.6 + vnoise(p * 0.9 + 7.0) * 0.7, H = (0.026 + 0.030 * r1.x + (r2.y > 0.965 ? 0.022 : 0.0)) * (0.55 + 0.75 * tuft) * live, lean = 0.20 + 0.95 * r2.x * r2.x, W = mix(0.0026, 0.0052, r2.y) * (bent ? 1.0 : 0.9);
  vec2 sd = normalize(mix(vec2(-dir.y, dir.x), vec2(-e.z, e.x) / max(length(e.xz), 0.01) * (dot(vec2(-dir.y, dir.x), vec2(-e.z, e.x)) < 0.0 ? -1.0 : 1.0), 0.55)); W = max(W, uPixel.x * d * 0.85) * sqrt(live);
  float up = c < 2 ? 0.0 : c < 4 ? 0.55 : 1.0, side = c == 4 ? 0.0 : (c & 1) == 0 ? -0.5 : 0.5; if (c == 2 || c == 3) side *= 0.82; vec2 sway = uWind.xy * uWind.z * H * 0.16 * up * up;
  vec3 at = root - vec3(0.0, 0.006, 0.0) + vec3(dir.x, 0.0, dir.y) * (H * lean * up * (0.45 + 0.55 * up)) + vec3(0.0, 1.0, 0.0) * (H * up * (1.0 - 0.28 * lean * up)) + vec3(sd.x, 0.0, sd.y) * (W * side); vec3 n = normalize(N0 * 1.6 - vec3(dir.x, 0.0, dir.y) * 0.55 * (0.3 + 0.7 * up) + vec3(sd.x, 0.0, sd.y) * side * 0.7);
  // what it is: grass, here and there gone to straw, more so where the lawn is dry; clover, which keeps together in low mats; daisies among the grass
  float dry = dryness(vnoise(p * 0.11 + 60.0), vnoise(p * 0.6 + 3.0), vnoise(p * 2.9)), mat_ = smoothstep(0.62, 0.70, vnoise(p * 0.75 + 120.0) * 0.72 + vnoise(p * 3.7 + 11.0) * 0.28) * step(vnoise(p * 0.045 + 9.0), 0.62), lit = uTune.y + uTune.z * up; vec3 tint = mix(vec3(1.12, 1.02, 0.66), vec3(0.82, 0.99, 1.02), r1.x) * (0.80 + 0.40 * r2.x); vec3 own = col * tint * mix(vec3(1), vec3(1.42, 1.10, 0.92), dry * 0.55); if (r2.y > 0.972 - 0.10 * dry) own = mix(own, vec3(0.165, 0.140, 0.075), 0.8); vC = vec4(own * lit, mix(0.42, 1.0, up));
  bool head = r3.y < 0.022 * smoothstep(0.58, 0.75, vnoise(p * 0.33 + 200.0)) * step(0.45, vnoise(p * 0.021 + 77.0)), clover = !head && r1.x < mat_ * 0.8; if (head || clover) {
    float R = (head ? 0.0075 : 0.0062 + 0.0045 * r2.x), hi_ = head ? 0.034 + 0.022 * r2.x : 0.020 + 0.022 * r2.y; R = max(R, uPixel.x * d * 0.6) * sqrt(live); vec2 k = bent ? (c == 0 ? vec2(-1, -1) : c == 1 ? vec2(1, -1) : c == 2 ? vec2(-1, 1) : c == 3 ? vec2(1, 1) : vec2(-0.4, 1.35)) : c == 0 ? vec2(-1.4, -0.8) : c == 1 ? vec2(1.4, -0.8) : vec2(0.0, 1.6); if (head && c == 4 && bent) k = vec2(-1, 1); k *= bent && !head ? vec2(0.92, 0.85) : vec2(1); vec2 o2 = (dir * k.x + vec2(-dir.y, dir.x) * k.y) * R; vec3 tilt = vec3(r1 - 0.5, r2.x - 0.5) * 0.5; n = normalize(N0 + vec3(tilt.x, 0.0, tilt.y)); at = root + vec3(o2.x, hi_ * live - dot(o2, tilt.xy), o2.y); sway *= 0.6;
    vC = head ? vec4(vec3(0.66, 0.655, 0.62) * (0.85 + 0.15 * abs(k.x * k.y)), 1.0) : vec4(col * vec3(0.72, 0.98, 0.80) * (0.72 + 0.55 * r2.y) * (0.85 + 0.15 * k.y), 0.92); if (bent) vL = vec3(k.x, k.y, head ? 5.0 : 4.0); }
  emit(at + vec3(sway.x, 0.0, sway.y) * a0, at + vec3(sway.x, 0.0, sway.y) * a1, n);
}`;
const FRAG = /* glsl */`in vec4 vC; in vec3 vL;
void main() { // up close a leaf has its outline and its veins, farther away it is a few pixels
  vec3 c = vC.rgb; float rough = 0.62; if (vL.z > 0.5) { int s = int(vL.z + 0.5); vec2 q = vL.xy; float w = max(fwidth(q.x), fwidth(q.y)), r = length(q), t = atan(q.x, q.y), a = abs(t), e = 0.95, vein = 9.0, near = sat(2.4 - w * 3.5);
    if (s == 1) { e = (0.58 + 0.40 * pow(abs(cos(2.5 * t)), 0.7)) * (1.0 - 0.28 * smoothstep(1.6, 2.6, a)); vein = abs(sin(2.5 * t)) * r * step(a, 2.7); rough = 0.42; } else if (s == 2) { e = 0.96 / max(length(vec2(sin(t) * (1.0 + 0.35 * max(0.0, q.y)), cos(t))), 0.01); vein = abs(q.x); rough = 0.38; }
    else if (s == 3) { e = 0.93 - 0.04 * abs(sin(4.0 * t)); vein = abs(sin(4.0 * t + 0.4)) * r; } else if (s == 4) { e = 0.42 + 0.56 * pow(abs(cos(1.5 * t)), 0.6); vein = abs(r - 0.52 - 0.12 * cos(3.0 * t)) * 0.6; } else { e = 0.50 + 0.46 * pow(abs(cos(3.0 * t)), 0.8); c = mix(c, vec3(0.70, 0.46, 0.03), smoothstep(0.34, 0.26, r) * step(0.3, c.b)); }
    if (near > 0.0) { if (r > mix(1.6, e, near)) discard; if (s < 5) { c *= 1.0 + 0.55 * near * smoothstep(0.10, 0.02, vein); c *= 0.94 + 0.12 * near * r; } } }
  writeG(c, normalize(vN), rough, 0.5, ${FLAG.FOLIAGE}.0, 0.34, vC.a);
}`;

export class Turf {
  constructor(engine, sheets) {
    Object.assign(this, { engine, sheets }); this.a = new Float32Array(N * 5 * N * 4).fill(-999); this.key = new Float64Array(N * N).fill(NaN); this.on = new Uint8Array(N * N); this.top = new Float32Array(N * N); const t = this.tex = new THREE.DataTexture(this.a, N * 5, N, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
    this.u = { tList: { value: null }, tTurf: { value: t }, uBase: { value: new THREE.Vector2() }, uPixel: { value: new THREE.Vector2(0.0009, 0) }, ...paving }; const mat = this.mat = gMaterial({ name: 'turf', side: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: this.u }).main; mat.vertexShader = EXT + mat.vertexShader;
    const I = [], start = [], count = []; for (const n of NEAR) { start.push(0); count.push(n * 9); } for (let b = 0; b < NEAR[0]; b++) { const o = b * 5; I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } for (const n of FAR) { start.push(I.length); count.push(n * 3); } for (let b = 0; b < FAR[0]; b++) { const o = NEAR[0] * 5 + b * 3; I.push(o, o + 1, o + 2); }
    const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); this.group = new Group(engine, engine.opaque, geo, mat, { start, count }, { name: 'turf', room: N * N }); this.ready = false; this.wait = compiled(engine.r, mat).then(() => { this.ready = true; }); (engine.sets ??= []).push(this);
  }
  // The streets around have changed: everything is asked again, what was there stays as it is.
  stir() { this.stale = true; }
  // Height and lawn of one square metre. Blades grow in while `born` is less than a moment ago.
  fill(i, x, z, born) {
    const s = this.sheets.of(x + 0.5, z + 0.5), o = i % N * 20 + (i / N | 0) * N * 20, a = this.a; this.on[i] = 0; if (!s) return false; const b = s.box ?? boxOf(s.name), k = (z - b[1]) * (b[2] - b[0]) + x - b[0]; if (!s.turf || !(s.turf[k >> 3] >> (k & 7) & 1)) return true;
    const laid = s.coats?.filter(c => c.x1 > x - 0.2 && c.x0 < x + 1.2 && c.z1 > z - 0.2 && c.z0 < z + 1.2), here = (u, v) => s.lay.find(u, v, ground) >= 0 && !(laid?.length && laid.some(c => within(c, u, v))); let top = -1e9, any = false, all = true; for (let j = 0; j < 4; j++) for (let l = 0; l < 4; l++) { const at = a[o + j * 4 + l] = here(x + l / 3, z + j / 3) ? s.lay.y : -999; if (at < -900) all = false; }
    // Nothing grows on slivers of ground beside walls and steps, nor over the edge of a court.
    for (let j = 0; j < 4; j++) for (let l = 0; l < 4; l++) { const q = o + j * 4 + l; if (a[q] > -900 && !all) for (const [u, v] of BESIDE) if (!here(x + l / 3 + u, z + j / 3 + v) || Math.abs(s.lay.y - a[q]) > 0.3) { a[q] = -999; break; } if (a[q] > -900) { any = true; top = Math.max(top, a[q]); } } if (any) { this.on[i] = 1; this.top[i] = top; a[o + 16] = born; this.dirty = true; } return true;
  }
  main(cam) {
    const G = this.group; G.visible = false; if (!this.ready || this.off) return; const e = cam.position, bx = Math.floor(e.x) - N / 2, bz = Math.floor(e.z) - N / 2, now = this.u.uPixel.value.y = performance.now() / 1000 % 65536, still = this.engine.first || this.still; let left = still ? 1e9 : BUDGET, some = false; if (this.stale) { this.stale = false; this.key.fill(NaN); }
    for (let r = 0; r < N * N; r++) { const x = bx + r % N, z = bz + (r / N | 0), i = (x % N + N) % N + ((z % N + N) % N) * N, k = x * 65536 + z; if (this.key[i] !== k) { const d = Math.hypot(x + 0.5 - e.x, z + 0.5 - e.z); if (d > REACH + 1) { this.on[i] = 0; continue; } if (left <= 0) { this.on[i] = 0; continue; } left--; const was = this.on[i]; if (this.fill(i, x, z, still ? -99 : now)) this.key[i] = k; else this.on[i] = 0; } if (this.on[i]) some = true; }
    if (this.dirty) { this.dirty = false; this.tex.needsUpdate = true; } if (!some) return; aim(cam); this.u.uBase.value.set(bx, bz); this.u.uPixel.value.x = Math.max(2 * Math.tan(cam.fov * Math.PI / 360) / this.engine.h, 0.00055); G.spans(true);
    for (let j = 0; j < N; j++) for (let l = 0; l < N; l++) { const i = j * N + l; if (!this.on[i]) continue; const k = this.key[i], x = Math.round(k / 65536), z = k - x * 65536, y = this.top[i], dx = Math.max(x - e.x, 0, e.x - x - 1), dz = Math.max(z - e.z, 0, e.z - z - 1), d = Math.hypot(dx, dz, Math.max(0, e.y - y - 0.1)); if (d > REACH || sees(x + 0.5, y, z + 0.5, 0.85) < 0) continue; const n = many(d), near = d < BEND; let p; if (near) p = n > NEAR[1] ? 0 : n > NEAR[2] ? 1 : 2; else { p = FAR.length - 1; while (p > 0 && FAR[p] < n) p--; p += NEAR.length; } if (l === 0) G.next = -1; G.span(p, i, 1); } G.spans(false);
  }
  shadow() {}
}
const ground = k => k === PLACE.LOT || k === PLACE.GREEN, BESIDE = [[0.13, 0.13], [-0.13, 0.13], [0.13, -0.13], [-0.13, -0.13]];
