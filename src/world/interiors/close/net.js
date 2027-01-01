// A net before a window, seen from near: thin cotton voile. From across the street the rooms draw it themselves, as cloth of which a share of the dots is missing (VEIL in ../material.js). From a few metres on it is a surface of its own that is seen through after everything solid stands: every thread covers what lies behind it and nothing is bent.
// It hangs exactly where the room's own net hangs (drape() in ../fittings.js, moved by ../draught.js), so the two can pass into each other; the room's own keeps throwing the shadow. What one sees only from near comes in with the distance: gathers under the rail, creases, seams, threads.
import * as THREE from 'three';
import { COMMON, GAIN, compiled, tNoise } from '../../../engine/common.js';
import { FINE } from '../../../engine/macro.js';
import { frame } from '../../../engine/materials.js';
import { VIEW } from '../../../engine/renderer.js';
import { TABLE as T } from '../cell.js';
import { DRAUGHT, blown, unpacked } from '../draught.js';
import { INDOORS } from '../light.js';
import { NETS, nets } from '../material.js';

const FROM = 4.4, WHOLE = 3.4, SMALL = [2.0, 1.1], EDGE = 0.006, CELLS = [[256, 100], [640, 200]]; // metres: where it begins to take over, where the room's own net is gone, between which distances the small folds grow; a strip beyond every edge on which the cloth ends softly; cells of its mesh across and down, from afar and near
const PITCH = 0.00042, YARN = 0.000165; // metres from thread to thread, thickness of a thread

// uCut: left and right end, length from the rail to the hem. uBlow: how hard the air pulls, second of the rise, chance number, the length draught.js reckons with. uFold: way from the wall, depth of the folds, turns a metre, where they start. uNear: how much of the small folds is there
const SHAPE = /* glsl */`
uniform vec4 uCut, uBlow, uFold; uniform float uNear;
float small(float x, float s, float t) { float q = uBlow.z * 40.0, v = s / uCut.z; return 0.0040 * sin(x * 176.0 + 1.9 * sin(x * 37.0 + q) + q) * exp(-s * 6.0) + 0.0046 * sin(x * 92.0 + 1.6 * sin(x * 21.0 + q * 1.7) + 1.3 * s + q) * smoothstep(0.02, 0.30, s) + 0.0016 * sin(x * 205.0 + 26.0 * s + 2.2 * sin(s * 9.0 + x * 13.0) + q) * smoothstep(0.1, 0.5, v) + uBlow.x * 0.0030 * v * sin(x * 31.0 + 46.0 * s - 8.0 * t + q); }
vec3 place(float x, float s, float t) { float v = 1.0 - s / uCut.z, f = uFold.y * sin(x * uFold.z + uFold.w + sin(x * 11.0 + uFold.w) * 1.3) * (1.0 - 0.45 * v) + uNear * small(x, s, t); vec3 a = blown(max(s, 0.0), uBlow.w, x, uBlow.x, uBlow.z, t, uBlow.y); return vec3(x + 0.006 * sin(v * 5.0 + x * 30.0), sin(a.z) * f - a.y, uFold.x + a.x + cos(a.z) * f); }
`;
// The frame of a net: x along the rail, y up, z into the room, its origin in the middle of the rail against the wall.
export const ROOM = INDOORS + /* glsl */`
uniform int uSlot, uLight; uniform mat3 uTurn; uniform vec3 uAt;
vec3 planOf(vec3 v) { vec4 a = rT(uSlot, 1); v = uTurn * v; return vec3(dot(v.xz, a.xy), v.y, dot(v.xz, a.zw)); }
vec3 roomAt(vec3 p) { vec4 a = rT(uSlot, 1); vec3 w = uTurn * p + (uAt - rT(uSlot, 0).xyz); return vec3(dot(w.xz, a.xy), w.y, dot(w.xz, a.zw)); }
// What comes from ground, houses and sky through the bare opening and falls on a surface that faces nn (see windows() in ../light.js).
vec3 opening(int s, int i, vec3 p, vec3 nn) {
  int q = ${T.LIGHT} + i * 5; vec4 a = rT(s, q), b = rT(s, q + 1), c = rT(s, q + 2), S = wT(s, i, 0), W = wT(s, i, 1); vec3 m = vec3(c.x, 0.0, c.y), C = a.xyz - p, A = vec3(b.x, 0.0, b.y); float off = -dot(C, m); if (off < 0.03) C -= m * (0.03 - off);
  vec3 l = C - A, r = C + A, u = cross(A, vec3(0.0, 1.0, 0.0)); float y0 = C.y - b.z, y3 = C.y + b.z, sg = dot(u, m) > 0.0 ? -1.0 : 1.0, y1 = clamp(0.0, y0, y3), y2 = clamp(W.a * length(C.xz), y1, y3);
  vec3 L0 = normalize(vec3(l.x, y0, l.z)), R0 = normalize(vec3(r.x, y0, r.z)), L1 = normalize(vec3(l.x, y1, l.z)), R1 = normalize(vec3(r.x, y1, r.z)), L2 = normalize(vec3(l.x, y2, l.z)), R2 = normalize(vec3(r.x, y2, r.z)), L3 = normalize(vec3(l.x, y3, l.z)), R3 = normalize(vec3(r.x, y3, r.z)), e1 = edge(L1, R1), e2 = edge(L2, R2);
  return wT(s, i, 2).rgb * share((edge(L0, R0) + edge(R0, R1) - e1 + edge(L1, L0)) * sg, nn) + W.rgb * share((e1 + edge(R1, R2) - e2 + edge(L2, L1)) * sg, nn) + S.rgb * share((e2 + edge(R2, R3) - edge(L3, R3) + edge(L3, L2)) * sg, nn); }
`;
// Drawn strip by strip, one instance each. uOrder: number of strips; how many of them lie left of the eye; number of cells down a strip; whether they are drawn from the hem up. A cloth lies before the wall like a curved sheet, so along a line of sight one meets its layers in the order of x: strips are drawn from both ends towards the eye, and what is nearer comes last and covers the rest, without anything being sorted.
// The light from both sides changes slowly along a cloth: worked out at the corners. vGo: how many dots a spot moves during one moment of the shutter
const VERT = COMMON + ROOM + DRAUGHT + SHAPE + /* glsl */`
in vec3 position; uniform vec4 uOrder; uniform mat4 uClip, uNow, uWas; uniform float uTime, uPrevTime, uShare; uniform vec2 uRes; out vec3 vP, vN, vA, vB, vOut, vIn; out vec2 vT, vGo;
void main() {
  float k = float(gl_InstanceID); k = k < uOrder.y ? k : uOrder.x - 1.0 - (k - uOrder.y); float x = mix(uCut.x - ${EDGE}, uCut.y + ${EDGE}, (k + position.x) / uOrder.x), s = (uOrder.w > 0.5 ? 1.0 - position.y : position.y) * (uCut.z + ${EDGE}); const float e = 0.0015; vec3 p = place(x, s, uTime), n; vP = p; vT = vec2(x, s); vA = place(x + e, s, uTime) - p; vB = place(x, s + e, uTime) - p; vN = n = normalize(cross(vB, vA)); // into the room
  vec3 P = roomAt(p), m = planOf(n); int nw = int(rT(uSlot, 3).a + 0.5), nl = int(rT(uSlot, 4).a + 0.5); vIn = windows(uSlot, nw, P, m, vec4(1.0)) + lamps(uSlot, nl, P, m, vec2(1.0)) + air(uSlot, P, m, rT(uSlot, 2), rT(uSlot, 0).w); vOut = opening(uSlot, uLight, P, -m);
  gl_Position = uClip * vec4(p, 1.0); vGo = vec2(0.0); if (uShare > 0.0) { vec4 a = uNow * vec4(p, 1.0), b = uWas * vec4(place(x, s, uPrevTime), 1.0); if (min(a.w, b.w) > 0.01) vGo = (a.xy / a.w - b.xy / b.w) * 0.5 * uRes * uShare; } }`;
// Threads of a thin cloth and what light does among them. Also for ./hung.js
export const YARNS = /* glsl */`
const float P = ${PITCH}, D = ${YARN};
float bnd(float x, float a, float b, float w) { return sat((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w); }
// Share of a stretch w long around x that threads cover which lie side by side along x. No two are equally thick, and each is thick and thin by turns. wide: how much of their distance they cover from here
float threads(float x, float along, float w, float wide, float seed) {
  float far = smoothstep(1.1, 1.9, w / P), n = floor(x / P), c = 0.0; if (far < 1.0) for (int i = -1; i <= 1; i++) { float k = n + float(i), h = hash12(vec2(k, seed)), t = 0.5 * wide * (0.80 + 0.30 * h + 0.22 * vnoise(vec2(along * 60.0, k * 0.71 + seed))), m = (k + 0.5 + 0.24 * (hash12(vec2(seed, k)) - 0.5)) * P; c += bnd(x, m - t * P, m + t * P, w); }
  return mix(min(c, 1.0), min(wide * 1.06, 1.0) * (0.94 + 0.12 * vnoise(vec2(x * 260.0 + seed, along * 9.0))), far); }
// A thread runs along t, light comes from l, the eye is at v. x: what its near side throws back; y: what has gone about inside it and comes out all around
vec2 yarn(vec3 t, vec3 l, vec3 v) { vec3 a = l - t * dot(l, t), b = v - t * dot(v, t); float s = length(a), c = clamp(dot(a, b) / max(s * length(b), 1e-5), -1.0, 1.0), f = acos(c); return vec2(0.25 * ((PI - f) * c + sin(f)), 0.318) * s; }
// How much wider a thread along t looks beside the way to the next one when the cloth is seen aslant
float slant(vec3 t, vec3 n, vec3 v) { vec3 a = v - t * dot(v, t); return 1.0 / max(abs(dot(n, a)) / max(length(a), 1e-4), 0.10); }
`;
const FRAG = COMMON + GAIN + VIEW + ROOM + FINE + /* glsl */`
in vec3 vP, vN, vA, vB, vOut, vIn; in vec2 vT, vGo; out vec4 o; uniform vec4 uCut, uBlow; uniform vec3 uEye, uSunL, uSunCol, uLightDir, uCloth; uniform float uShow;
${YARNS}void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.00002) discard; float x = vT.x, s = vT.y; vec2 gx = dFdx(vT), gy = dFdy(vT), w = sqrt(gx * gx + gy * gy) * 1.15 + abs(gx * vGo.x + gy * vGo.y) + 1e-7;
  vec3 V = normalize(uEye - vP), N = normalize(vN), A = normalize(vA), B = normalize(vB); bool inside = dot(N, V) > 0.0; vec3 F = inside ? N : -N;
  float q = uBlow.z * 97.0, xx = x + 0.0009 * (vnoise(vec2(x * 31.0 + q, s * 17.0)) - 0.5), ss = s + 0.0009 * (vnoise(vec2(x * 19.0, s * 29.0 + q)) - 0.5), wa = min(D / P * slant(B, N, V), 1.0), wb = min(D / P * slant(A, N, V), 1.0), a = threads(xx, s, w.x, wa, 3.0), b = threads(ss, x, w.y, wb, 11.0);
  // seams: the cloth lies threefold, along the hem two centimetres high, at the sides eight millimetres
  float low = uCut.z - s, side = min(x - uCut.x, uCut.y - x), hem = max(1.0 - smoothstep(-0.5, 0.5, (low - 0.021) / max(w.y, 2e-4)), 1.0 - smoothstep(-0.5, 0.5, (side - 0.008) / max(w.x, 2e-4))), open = (1.0 - a) * (1.0 - b); if (hem > 0.0) { float c = threads(xx + 0.43 * P, s, w.x, wa, 19.0), d = threads(ss + 0.37 * P, x, w.y, wb, 23.0), k = (1.0 - c) * (1.0 - d); open *= mix(1.0, k * k, hem); }
  // the fold at the very edge, and the stitches above it
  float fold = max(bnd(low, -1e-4, 5e-4, max(w.y, 1e-4)), bnd(side, -1e-4, 4e-4, max(w.x, 1e-4))), run = low < side ? x : s, wr = low < side ? w.x : w.y, ws = low < side ? w.y : w.x, up = low < side ? low - 0.0195 : side - 0.0068, st = bnd(up, -2.2e-4, 2.2e-4, max(ws, 1e-4)) * mix(bnd(mod(run, 0.0026), 0.0004, 0.0024, wr), 0.77, smoothstep(0.0012, 0.0026, wr)); open *= (1.0 - 0.93 * fold) * (1.0 - st);
  float cover = (1.0 - open) * sat(low / max(w.y, 1e-5) + 0.5) * sat(side / max(w.x, 1e-5) + 0.5) * uShow; if (cover < 0.002) discard;
  // light: ambient from both sides, and the sun, which goes round and through the threads
  vec3 Ef = inside ? vIn : vOut, Eb = inside ? vOut : vIn, E = 0.62 * mix(Ef, Eb, 0.24) + 0.34 * mix(Ef, Eb, 0.5), L = uCloth * E; if (uLightDir.y > -0.01) { vec3 wp = uTurn * vP + uAt; float sl = dot(F, uSunL), sh = sunShadow(wp, uTurn * (sl > 0.0 ? F : -F), uLightDir, ign(gl_FragCoord.xy, uFrame)); if (sh > 0.0) { vec2 ya = yarn(B, uSunL, V), yb = yarn(A, uSunL, V), y = (ya * a + yb * b) / max(a + b, 1e-4); float g = 1.52 + 1.44 * dot(uSunL, V); L += uCloth * uSunCol * sh * ((0.62 * y.x + 0.40 * y.y) / PI + 0.20 * 0.4816 / (4.0 * PI * g * sqrt(g))); } } // the last: light that slips past the fibres nearly straight, seen towards the sun
  L *= mix(1.0 + 0.17 * cos(PI * xx / P) * cos(PI * ss / P), 1.0, smoothstep(0.35, 0.9, max(w.x, w.y) / P)) * (1.0 - 0.10 * hem) * mix(1.0, 1.10, st); o = vec4(max(L, vec3(0.0)) * uGain * cover, 1.0 - cover); }`;

const M4 = () => new THREE.Matrix4(), val = v => ({ value: v }), smooth = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u); }, lin = c => new THREE.Color(c);
// Where a net hangs along its rail, for whoever has to tell it from its neighbours: the middle x, z in the world, and the direction of the rail divided by half its length. Whatever belongs to it gives less than 1 in dot(place - middle, direction). Half a centimetre more is for the folds; the next net may hang one centimetre beside it.
export const railOf = q => { const m = (q.x0 + q.x1) / 2, w = (q.x1 - q.x0) / 2 + 0.005; return [q.at[0] + q.x[0] * m, q.at[2] + q.x[2] * m, q.n[2] / w, -q.n[0] / w]; }; // the direction comes from the way into the room, so that this lies to one side of it in mirrored houses too
// heights: from where to where it hangs, above the sea. Does a place of the world on a net at which the air pulls like `air` belong to net q? The same question as in material.js; light and room are settled before.
export const heights = q => [q.at[1] + q.y0 - 0.03, q.at[1] + q.y1 + 0.03];
// from where to where before the wall its cloth can be: a net that hangs still keeps to its folds, one in the draught reaches as far as it is long, when the window is wide open nearly all of it (draught.js)
export const reaches = q => (q.air > 0.5 ? [-0.1, (q.L || q.y1 - q.y0) + 0.1] : [0.005, 0.055]);
export const holds = (q, [x, y, z], air) => { const [mx, mz, u, v] = railOf(q), a = x - mx, b = z - mz, [from, to] = reaches(q), far = (b * u - a * v) / Math.hypot(u, v); return q.air === air && Math.abs(a * u + b * v) < 1 && far > from && far < to && y > heights(q)[0] && y < heights(q)[1]; };
export class Nets {
  constructor(engine, light) { this.engine = engine; this.light = light; this.parts = new Map(); this.ok = false; this.step = 0; }
  get on() { return (this.ok || !this.wait) && (!this.coming || !!this.hung?.on); }
  // The nets of a part of a room, as cell.js gives them; null: that part has gone, or is so far away that nobody can tell.
  set(part, list) {
    const real = list?.filter(q => q.hung); if (real?.length || this.coming) (this.coming ??= import('./hung.js').then(({ Hung }) => { this.hung = new Hung(this.engine, this.light); })).then(() => { this.hung.set(part, real); }); // cloth whose movement was worked out beforehand
    if (!list?.length) { this.parts.delete(part); return; } list = list.filter(q => !q.hung); if (!list.length) { this.parts.set(part, []); return; }
    this.parts.set(part, list.filter(q => q.light < T.LIGHTS).map(q => { const [k, u] = unpacked(q.air), len = q.y1 - q.y0, O = M4().makeBasis(new THREE.Vector3(...q.x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...q.n)); O.setPosition(q.at[0], q.at[1] + q.y1, q.at[2]); return { O, back: O.clone().invert(), turn: new THREE.Matrix3().setFromMatrix4(O), at: new THREE.Vector3().setFromMatrixPosition(O), light: q.light, air: q.air, rail: new THREE.Vector4(...railOf(q)), tall: new THREE.Vector4(...heights(q), ...reaches(q)), cut: new THREE.Vector4(q.x0, q.x1, len, 0), blow: new THREE.Vector4(k, u, q.seed / 255, q.L || len), fold: new THREE.Vector4(q.z, q.a, q.f, q.s), reach: Math.hypot((q.x1 - q.x0) / 2, len) }; }));
    this.open();
  }
  open() {
    if (this.wait) return this.wait; const e = this.engine, strip = this.strips = CELLS.map(([n, down]) => { const g = new THREE.InstancedBufferGeometry(), P = new Float32Array((down + 1) * 6), I = new Uint16Array(down * 6); for (let j = 0; j <= down; j++) P.set([0, j / down, 0, 1, j / down, 0], j * 6); for (let j = 0; j < down; j++) I.set([2 * j, 2 * j + 2, 2 * j + 1, 2 * j + 1, 2 * j + 2, 2 * j + 3], j * 6); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); return g; });
    const u = this.u = { ...e.view, ...this.light.u, ...e.shadows.uniforms, ...e.nearby, uLightDir: frame.uLightDir, uSunCol: e.plain.uSunCol, uGain: frame.uGain, uTime: frame.uTime, uPrevTime: frame.uPrevTime, uSlot: val(0), uLight: val(0), uTurn: val(new THREE.Matrix3()), uAt: val(new THREE.Vector3()), uEye: val(new THREE.Vector3()), uSunL: val(new THREE.Vector3()), uClip: val(M4()), uNow: val(M4()), uWas: val(M4()), uCut: val(new THREE.Vector4()), uBlow: val(new THREE.Vector4()), uFold: val(new THREE.Vector4()), uOrder: val(new THREE.Vector4()), uNear: val(0), uShow: val(0), uShare: val(0), uCloth: val(lin('#f1efe9')), tNoise };
    const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: 'net', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: u, vertexShader: VERT, fragmentShader: FRAG, defines: { NOISE: 1 } });
    this.list = Array.from({ length: NETS }, () => { const o = new THREE.Mesh(strip[0], mat); o.name = 'net'; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.onBeforeRender = (_, __, cam) => this.tell(o, cam); e.forward.add(o); return o; });
    return this.wait = compiled(e.r, mat).then(() => { this.ok = true; if (!e.sets.includes(this)) e.sets.push(this); });
  }
  // How near the cloth comes to a place given in its own frame, as it hangs in this moment.
  away(q, p, t) { const x = Math.max(q.cut.x, Math.min(q.cut.y, p.x)), b = q.blow; let d = 1e9, last = null; for (let i = 0; i <= 8; i++) { const a = blown(q.cut.z * i / 8, b.w, x, b.x, b.z, t, b.y), c = [-a[1], q.fold.x + a[0]]; if (last) { const u = c[0] - last[0], v = c[1] - last[1], k = Math.max(0, Math.min(1, ((p.y - last[0]) * u + (p.z - last[1]) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(p.x - x, p.y - last[0] - u * k, p.z - last[1] - v * k)); } last = c; } return d; }
  main(cam) {
    if (!this.ok) return; const zoom = Math.tan(cam.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180), t = frame.uTime.value, dt = t - frame.uPrevTime.value, s = this.engine.shutter, found = [], v = new THREE.Vector3(); for (const [part, list] of this.parts) if (part.r.slot >= 0) for (const q of list) { if ((q.at.distanceTo(cam.position) - q.reach) * zoom > FROM) continue; v.copy(cam.position).applyMatrix4(q.back); const d = this.away(q, v, t) * zoom; if (d < FROM) found.push({ q, d, slot: part.r.slot, room: v.z > q.fold.x - 0.02 }); }
    // a moment of the shutter is short; between two pictures it is shut for longer, and that way does not count
    if (s?.raw) { if (s.i > 0 && dt > 0) this.step = dt; this.share = dt > 0 ? Math.min(1, (this.step || dt / s.n) / dt) : 0; } else this.share = 0;
    found.sort((a, b) => a.d - b.d); this.list.forEach((o, i) => { const f = found[i], m = nets.uNets.value[i]; o.visible = !!f; if (!f) { m.set(-1, -1, 1, 0); return; } const show = 1 - smooth(WHOLE, FROM, f.d); Object.assign(o, { net: f.q, slot: f.slot, show, near: 1 - smooth(SMALL[1], SMALL[0], f.d), geometry: this.strips[f.d < SMALL[0] ? 1 : 0], renderOrder: f.room ? 1 : -3 }); m.set(f.slot, f.q.light, 1 - show, f.q.air); nets.uRails.value[i * 2].copy(f.q.rail); nets.uRails.value[i * 2 + 1].copy(f.q.tall); });
  }
  shadow() {} // the room's own net throws it
  tell(o, cam) {
    const u = this.u, q = o.net; u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(q.O); u.uNow.value.copy(frame.uCurVP.value).multiply(q.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(q.O); u.uSlot.value = o.slot; u.uLight.value = q.light; u.uTurn.value.copy(q.turn); u.uAt.value.copy(q.at); u.uEye.value.copy(cam.position).applyMatrix4(q.back); u.uSunL.value.copy(this.engine.sky.light).normalize().transformDirection(q.back);
    u.uCut.value.copy(q.cut); u.uBlow.value.copy(q.blow); u.uFold.value.copy(q.fold); { const [n, down] = CELLS[this.strips.indexOf(o.geometry)], x = (u.uEye.value.x - q.cut.x) / (q.cut.y - q.cut.x); u.uOrder.value.set(n, Math.round(Math.max(0, Math.min(1, x)) * n), down, u.uEye.value.y > -q.cut.z / 2 ? 1 : 0); } u.uNear.value = o.near; u.uShow.value = o.show; u.uShare.value = this.share; o.material.uniformsNeedUpdate = true;
  }
}
