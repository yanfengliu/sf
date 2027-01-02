// The light in the fog of a film (film.js). Fog does not shine from its surface: light goes in, is thrown about many times and comes out fifty metres away, and that is why crests glow, hollows are blue and nothing in it has a hard edge.
// Two blocks of space are laid over the place of the shot, a fine one where the lens is near and a coarse one around it (GATE: where they lie for the bridge; lay() finds their place for any other shot). For every picture each of their cells is asked four things, one after the other:
//   how thick is the fog there; how much of it lies between here and the sun, and do hills, towers or the roadway stand in the way;
//   how much light is thrown about there, counting light that has already been thrown about elsewhere: asked eight times over, so that it finds its way down into the layer;
//   and how much of it the cell sends to the lens. Droplets throw light forward: a veil shows what lies behind it, bright before bright fog and dark before a cliff.
// Nothing is carried over from one picture to the next. The same second of a film has the same light, whoever draws it.
import * as THREE from 'three';
import { Pass } from '../common.js';
import { SKY_SAMPLE } from '../sky.js';
import { MAP } from './flow.js';
import { ON_MAP, SHADE, SHAPE } from './shape.js';

export const NEAR = { y: -6, cell: 8, rise: 5, w: 250, h: 236, n: 34 }, FAR = { y: -8, cell: 36, rise: 8, w: 236, h: 254, n: 24 }, GATE = { near: [-6340, -3070], far: [-7720, -5280], map: [MAP.x, MAP.z] };
// at, look: the camera in the middle of the shot. The fine block begins a little behind it and lies ahead of it, the coarse one and the map of the stream much farther to every side; whole cells, so that a hair's breadth more or less changes nothing.
export function lay(at, look) { const [X, Z] = GATE.near, W = NEAR.w * NEAR.cell, H = NEAR.h * NEAR.cell; if (at[0] > X && at[0] < X + W && at[2] > Z && at[2] < Z + H) return GATE; const dx = look[0] - at[0], dz = look[2] - at[2], l = Math.hypot(dx, dz) || 1, cx = at[0] + dx / l * 0.38 * W, cz = at[2] + dz / l * 0.38 * H, s = (v, c) => Math.round(v / c) * c; return { near: [s(cx - W / 2, 200), s(cz - H / 2, 200)], far: [s(cx + dx / l * 1800 - FAR.w * FAR.cell / 2, 720), s(cz + dz / l * 1800 - FAR.h * FAR.cell / 2, 720)], map: [s(cx + dx / l * 1800 - MAP.w * MAP.cell / 2, 960), s(cz + dz / l * 1800 - MAP.h * MAP.cell / 2, 960)] }; }
const inv = V => `vec3(${[V.w * V.cell, V.h * V.cell, V.n * V.rise].map(v => (1 / v).toExponential(8)).join(', ')})`;
export const PLACES = /* glsl */`uniform vec3 uNearAt, uFarAt;
vec3 inNear(vec3 p) { return (p.xzy - uNearAt) * ${inv(NEAR)}; }
vec3 inFar(vec3 p) { return (p.xzy - uFarAt) * ${inv(FAR)}; }
float within(vec3 q) { vec3 e = min(q, 1.0 - q); return min(min(e.x, e.y), e.z); }
// From both blocks, the fine one giving way to the coarse one towards its border.
vec4 inBoth(highp sampler3D a, highp sampler3D b, vec3 p) { vec3 q = inNear(p), u = min(q, 1.0 - q); float k = smoothstep(0.004, 0.05, min(u.x, u.y)) * step(q.z, 1.0); q.z = max(q.z, 0.0); if (k >= 1.0) return textureLod(a, q, 0.0); vec4 c = textureLod(b, inFar(p), 0.0); return k <= 0.0 ? c : mix(c, textureLod(a, q, 0.0), k); }
`;
const BULBS = 160;
// The light of the sky, paler than it is: shade on fog looks slate blue and not violet, because haze lies over it and an eye that looks at so much of it takes it for white. uPaler: 0 as it is, 1 grey.
const PALER = /* glsl */`uniform float uPaler; vec3 skyLight(vec3 D) { vec3 c = skyRadiance(D); return mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), uPaler); }
`;
const CELL = V => /* glsl */`uniform float uLay; uniform vec3 uBoxAt; const float CELL = ${V.cell.toFixed(1)}, RISE = ${V.rise.toFixed(1)}; vec3 cellAt() { return vec3(uBoxAt.x + gl_FragCoord.x * CELL, uBoxAt.z + (uLay + 0.5) * RISE, uBoxAt.y + gl_FragCoord.y * CELL); }\n`;
// How thick: the middle of eight places in the cell.
const THICK = V => SHAPE + CELL(V) + /* glsl */`out vec4 o; void main() { vec3 P = cellAt(); float s = 0.0, deep; for (int i = 0; i < 8; i++) { vec3 p = P + (vec3(i & 1, (i >> 1) & 1, i >> 2) - 0.5) * vec3(CELL, RISE, CELL) * 0.5; vec2 u = onMap(p.xz); s += fogAt(p, CELL * 0.45, textureLod(tBed, u, 0.0), textureLod(tWarp, u, 0.0), deep); } o = vec4(s * 0.125 * uFilm.z); }`;
// How much fog lies towards the sun, and what hills and bridge let through. In the fine block also what the lamps of the bridge bring (uBulb: place and candelas): each has a ball of light round it, widest below. Only the wide part of the ball is here, which is thrown on and on; its bright middle is smaller than a cell and is drawn by the march (lampsNear in film.js).
const SUNWARD = V => ON_MAP + SHADE + PLACES + CELL(V) + /* glsl */`
uniform highp sampler3D tThick0, tThick1; uniform vec3 uSun; out vec4 o;
${V === NEAR ? `uniform vec4 uBulb[${BULBS}]; uniform int uBulbs; float bulbs(vec3 p) { float s = 0.0, c = texelFetch(tThick0, ivec3(ivec2(gl_FragCoord.xy), int(uLay)), 0).r * 0.25; for (int i = 0; i < uBulbs; i++) { vec3 l = p - uBulb[i].xyz; float r2 = dot(l, l); if (r2 > 10000.0) continue; float r = sqrt(r2), e = 1.0 - r2 * 1e-4; s += uBulb[i].w * exp(-c * r) * (0.5 + 0.5 * max(-l.y / max(r, 0.5), 0.0)) * e * e / (8.0 * max(r, 8.0)); } return s / (4.0 * PI); }` : 'float bulbs(vec3 p) { return 0.0; }'}
void main() { vec3 P = cellAt(); float tau = 0.0, s = CELL * 0.15, d = CELL * 0.8; for (int i = 0; i < 15; i++) { vec3 p = P + uSun * (s + d * 0.5); if (p.y > 190.0) break; tau += inBoth(tThick0, tThick1, p).r * d; s += d; d *= 1.24; } float v = hillSun(P) * bridgeSun(P, uSun); o = vec4(tau, v, exp(-0.25 * tau) * v, bulbs(P)); }`;
// Thrown about once more. Directions: the same for all cells, spread evenly over the ball.
const WAYS = 34, HOPS = 7;
const BOUNCE = V => SKY_SAMPLE + PALER + PLACES + CELL(V) + /* glsl */`
uniform highp sampler3D tJ0, tJ1, tSunward, tThick; uniform float uFirst; uniform vec3 uLow, uBulbTone; out vec4 o; // tJ: light that is thrown about, and how thick it is there
void main() {
  vec3 P = cellAt(); ivec3 me = ivec3(ivec2(gl_FragCoord.xy), int(uLay)); float thick = texelFetch(tThick, me, 0).r; vec3 sum = vec3(0.0); vec4 S = texelFetch(tSunward, me, 0); vec3 own = uSunCol * S.b / (4.0 * PI) + uBulbTone * S.a;
  for (int i = 0; i < ${WAYS}; i++) {
    float y = 1.0 - (float(i) + 0.5) * ${(2 / WAYS).toFixed(6)}, a = float(i) * 2.3999632, r = sqrt(1.0 - y * y); vec3 D = vec3(cos(a) * r, y, sin(a) * r), L = vec3(0.0); float T = 1.0, s = 0.0, d = CELL * 1.1; vec3 sky = y > 0.0 ? skyLight(D) : uLow;
    if (uFirst > 0.5) { sum += sky * (y > 0.0 ? 0.55 : 1.0); continue; }
    for (int k = 0; k < ${HOPS}; k++) { vec3 p = P + D * (s + d * 0.5); if (p.y < -2.0) { L += T * uLow; T = 0.0; break; } if (p.y > ${(V.y + V.n * V.rise).toFixed(1)}) break; vec4 c = ${V === NEAR ? 'inBoth(tJ0, tJ1, p)' : 'textureLod(tJ1, inFar(p), 0.0)'}; float e = exp(-c.a * 0.25 * d); L += T * (1.0 - e) * c.rgb; T *= e; s += d; d *= 1.55; }
    sum += L + T * sky; }
  o = vec4(own + sum * ${(1 / WAYS).toFixed(6)}, thick); }`;
// What a cell sends to the lens: the light that comes from behind it, spread as droplets of ten thousandths of a millimetre spread it once their sharpest forward beam is left out.
const LENSWARD = V => SKY_SAMPLE + PALER + PLACES + CELL(V) + /* glsl */`
uniform highp sampler3D tJ0, tJ1, tSunward; uniform vec3 uCam, uLow; out vec4 o;
void main() {
  vec3 P = cellAt(), A = normalize(P - uCam), X = normalize(cross(A, vec3(0.0, 1.0, 0.0))), Y = cross(X, A), sum = vec3(0.0); ivec3 me = ivec3(ivec2(gl_FragCoord.xy), int(uLay));
  for (int i = 0; i < 40; i++) {
    float u = (float(i) + 0.5) / 40.0, g = 0.72, q = (1.0 - g * g) / (1.0 + g - 2.0 * g * u), c = clamp((1.0 + g * g - q * q) / (2.0 * g), -1.0, 1.0), r = sqrt(1.0 - c * c), a = float(i) * 2.3999632; vec3 D = A * c + (X * cos(a) + Y * sin(a)) * r, L = vec3(0.0); float T = 1.0, s = 0.0, d = CELL * 0.9;
    for (int k = 0; k < 9; k++) { vec3 p = P + D * (s + d * 0.5); if (p.y < -2.0) { L += T * uLow; T = 0.0; break; } if (p.y > 196.0) break; vec4 v = inBoth(tJ0, tJ1, p); float e = exp(-v.a * 0.25 * d); L += T * (1.0 - e) * v.rgb; T *= e; s += d; d *= 1.5; }
    sum += L + T * (D.y > 0.0 ? skyLight(D) : uLow); }
  o = vec4(sum / 40.0, texelFetch(tSunward, me, 0).b); }`;
const block = (V, format, type = THREE.HalfFloatType) => { const t = new THREE.WebGL3DRenderTarget(V.w, V.h, V.n, { format, type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false, depthBuffer: false }); t.texture.wrapR = THREE.ClampToEdgeWrapping; t.texture.colorSpace = THREE.NoColorSpace; return t; };
export class Light {
  // u: what the shaders of the fog share (film.js)
  constructor(engine, u) {
    const sky = engine.skyU, V = this.V = [NEAR, FAR].map(box => ({ box, thick: block(box, THREE.RedFormat), sun: block(box, THREE.RGBAFormat), j: [0, 1].map(() => block(box, THREE.RGBAFormat)), out: block(box, THREE.RGBAFormat) }));
    const t = k => ({ value: k }); this.where = { uNearAt: { value: new THREE.Vector3() }, uFarAt: { value: new THREE.Vector3() } }; this.place(GATE); this.low = { value: new THREE.Vector3() }; this.paler = { value: 0.5 }; this.tone = { value: new THREE.Vector3() }; this.bulb = Array.from({ length: BULBS }, () => new THREE.Vector4()); this.bulbs = { value: 0 };
    for (const v of V) { const lay = { value: 0 }, mk = (frag, more, name) => new Pass(frag, { uLay: lay, uBoxAt: v.box === NEAR ? this.where.uNearAt : this.where.uFarAt, ...this.where, ...more }, { name: 'fog film ' + name }); v.lay = lay;
      v.pThick = mk(THICK(v.box), { ...u }, 'thick'); v.pSun = mk(SUNWARD(v.box), { tThick0: t(V[0].thick.texture), tThick1: t(V[1].thick.texture), uSun: sky.uSun, tHills: u.tHills, uMapAt: u.uMapAt, ...v.box === NEAR ? { uBulb: t(this.bulb), uBulbs: this.bulbs } : {} }, 'sunward');
      v.pBounce = mk(BOUNCE(v.box), { ...sky, tJ0: t(null), tJ1: t(null), tSunward: t(v.sun.texture), tThick: t(v.thick.texture), uFirst: t(0), uPaler: this.paler, uLow: this.low, uBulbTone: this.tone }, 'bounce'); v.pOut = mk(LENSWARD(v.box), { ...sky, tJ0: t(null), tJ1: t(null), tSunward: t(v.sun.texture), uCam: engine.view.uCam, uPaler: this.paler, uLow: this.low }, 'lensward'); }
    this.passes = V.flatMap(v => [v.pThick, v.pSun, v.pBounce, v.pOut]); this.out = V.map(v => v.out.texture); this.thick = V.map(v => v.thick.texture);
  }
  place({ near, far }) { this.where.uNearAt.value.set(near[0], near[1], NEAR.y); this.where.uFarAt.value.set(far[0], far[1], FAR.y); }
  all(r, v, pass, to) { for (let k = 0; k < v.box.n; k++) { v.lay.value = k; pass.render(r, to, k); } }
  // rounds: how often the light is thrown on, in the coarse block and in the fine one
  work(r, e, rounds = [9, 8]) {
    const [near, far] = this.V, S = e.sky; this.low.value.copy(S.irrUp ?? S.avgUp).multiplyScalar(0.018); // the sea under the fog, and ground with bushes on it: dark
    for (const v of this.V) this.all(r, v, v.pThick, v.thick); for (const v of this.V) this.all(r, v, v.pSun, v.sun);
    const go = (v, n) => { const u = v.pBounce.uniforms; for (let k = 0; k < n; k++) { u.uFirst.value = k ? 0 : 1; const to = v.j[k & 1], from = v.j[(k + 1) & 1]; if (v === near) { u.tJ0.value = from.texture; u.tJ1.value = far.at.texture; } else { u.tJ0.value = from.texture; u.tJ1.value = from.texture; } this.all(r, v, v.pBounce, to); v.at = to; } };
    go(far, rounds[0]); go(near, rounds[1]); for (const v of this.V) { v.pOut.uniforms.tJ0.value = near.at.texture; v.pOut.uniforms.tJ1.value = far.at.texture; this.all(r, v, v.pOut, v.out); }
  }
  dispose() { for (const v of this.V) for (const t of [v.thick, v.sun, ...v.j, v.out]) t.dispose(); for (const p of this.passes) Pass.all.delete(p); }
}
