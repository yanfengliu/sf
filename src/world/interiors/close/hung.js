// Nets at the windows of a home furnished by hand, seen from near and as real cloth moves: how they hang at every moment was worked out beforehand (hung.data.js), here it is added up for the city's clock and drawn. A round lasts 24 seconds and closes without a seam; nothing but the clock has a say in it, so every recording shows the same.
// A net is drawn patch by patch, the farthest first, because its folds lie in layers and every thread covers what lies behind it. Threads, hems, tape and the light among them are those of ./net.js. Its shadow falls on everything, with the folds in it; where the cloth lies double it is darker.
import * as THREE from 'three';
import { COMMON, GAIN, compiled, tNoise } from '../../../engine/common.js';
import { FINE } from '../../../engine/macro.js';
import { frame, gMaterial } from '../../../engine/materials.js';
import { VIEW } from '../../../engine/renderer.js';
import { TABLE as T } from '../cell.js';
import { pieces } from './hung.data.js';
import { ROOM, YARNS } from './net.js';
import { GIVE } from './near.js';
import { turns } from './turns.js';

const TESS = [[8, 10], [4, 5], [2, 3]], NEAR = [1.3, 4.5], FAR = 26; // cells of a patch across and down; within which distance (metres) each is used; farther away nobody sees it move
// uNet: handles of the average (across, down) and of a shape. uFlat: width and length of the flat cloth, how high its tape is, chance number. tMoves: the shapes added up for this moment, and below them for the one before
const SURFACE = /* glsl */`
uniform sampler2D tMean, tMoves, tFold; uniform ivec4 uNet; uniform vec4 uFlat;
vec4 bs(float t) { float u = 1.0 - t; return vec4(u * u * u, 3.0 * t * t * t - 6.0 * t * t + 4.0, -3.0 * t * t * t + 3.0 * t * t + 3.0 * t + 1.0, t * t * t) / 6.0; }
vec4 bd(float t) { float u = 1.0 - t; return vec4(-u * u, 3.0 * t * t - 4.0 * t, -3.0 * t * t + 2.0 * t + 1.0, t * t) * 0.5; }
void add(sampler2D H, ivec2 n, int row, vec2 q, inout vec3 p, inout vec3 a, inout vec3 b) {
  vec2 m = vec2(n - 3), g = q * m, k = min(floor(g), m - 1.0), f = g - k; ivec2 o = ivec2(k); vec4 x = bs(f.x), y = bs(f.y), dx = bd(f.x) * m.x, dy = bd(f.y) * m.y;
  for (int j = 0; j < 4; j++) { vec3 c = vec3(0.0), d = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 h = texelFetch(H, ivec2(o.x + i, o.y + j + row), 0).xyz; c += x[i] * h; d += dx[i] * h; } p += y[j] * c; a += y[j] * d; b += dy[j] * c; } }
vec2 flatAt(float no, vec2 c) { int k = int(no + 0.5); ivec2 n = uNet.zw - 3; return (vec2(k % n.x, k / n.x) + c) / vec2(n); }
// Light of the room on both faces of the cloth; less of it gets into the folds
vec3 lightOf(vec3 P, vec3 m) { return windows(uSlot, int(rT(uSlot, 3).a + 0.5), P, m, vec4(1.0)) + lamps(uSlot, int(rT(uSlot, 4).a + 0.5), P, m, vec2(1.0)) + air(uSlot, P, m, rT(uSlot, 2), rT(uSlot, 0).w); }
vec2 folded(vec2 q) { vec2 n = vec2(textureSize(tFold, 0)); return textureLod(tFold, (q * (n - 1.0) + 0.5) / n, 0.0).xy; }
`;
const VERT = COMMON + ROOM + SURFACE + /* glsl */`
in vec3 position; in float aPatch; uniform mat4 uClip, uNow, uWas; uniform float uShare, uBare; uniform vec2 uRes; out vec3 vP, vN, vA, vB, vOut, vIn; out vec2 vT, vGo;
void main() {
  vec2 q = flatAt(aPatch, position.xy); vec3 p = vec3(0.0), a = p, b = p, s, t; add(tMean, uNet.xy, 0, q, p, a, b); vec3 was = p; add(tMoves, uNet.zw, 0, q, p, a, b); vP = p; vT = q * uFlat.xy; vA = a / uFlat.x; vB = b / uFlat.y; vN = normalize(cross(vB, vA)); // into the room
  vec3 P = roomAt(p), m = planOf(vN); vec2 f = 0.45 + 0.55 * folded(q); vIn = (lightOf(P, m) + uBare * opening(uSlot, uLight, P, m)) * f.x; vOut = (lightOf(P, -m) + uBare * opening(uSlot, uLight, P, -m)) * f.y;
  gl_Position = uClip * vec4(p, 1.0); vGo = vec2(0.0); if (uShare > 0.0) { s = t = vec3(0.0); add(tMoves, uNet.zw, uNet.w, q, was, s, t); vec4 c = uNow * vec4(p, 1.0), d = uWas * vec4(was, 1.0); if (min(c.w, d.w) > 0.01) vGo = (c.xy / c.w - d.xy / d.w) * 0.5 * uRes * uShare; } }`;
// Batiste is a net so fine and dense that it lets through light rather than sight; here it is woven with pairs of blue threads, a hand apart both ways, as one has it in kitchens.
const FINER = YARNS.replace(/const float P = [\d.e-]+, D = [\d.e-]+;/, 'const float P = 0.00034, D = 0.00026;');
const frag = batiste => COMMON + GAIN + VIEW + ROOM + FINE + /* glsl */`
in vec3 vP, vN, vA, vB, vOut, vIn; in vec2 vT, vGo; out vec4 o; uniform vec4 uFlat; uniform vec3 uEye, uSunL, uSunCol, uLightDir, uCloth;
${batiste ? FINER : YARNS}${batiste ? 'float pairs(float v, float w) { v = mod(v + 0.011, 0.034); return bnd(v, 0.0, 0.0022, w) + bnd(v, 0.0038, 0.0060, w); }\n' : ''}void main() {
  if (texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r > gl_FragCoord.z * 1.00002) discard; float x = vT.x, s = vT.y; vec2 gx = dFdx(vT), gy = dFdy(vT), w = sqrt(gx * gx + gy * gy) * 1.15 + abs(gx * vGo.x + gy * vGo.y) + 1e-7;
  vec3 V = normalize(uEye - vP), N = normalize(vN), A = normalize(vA), B = normalize(vB); bool inside = dot(N, V) > 0.0; vec3 F = inside ? N : -N;
  float q = uFlat.w * 97.0, xx = x + 0.0009 * (vnoise(vec2(x * 31.0 + q, s * 17.0)) - 0.5), ss = s + 0.0009 * (vnoise(vec2(x * 19.0, s * 29.0 + q)) - 0.5), wa = min(D / P * slant(B, N, V), 1.0), wb = min(D / P * slant(A, N, V), 1.0), a = threads(xx, s, w.x, wa, 3.0), b = threads(ss, x, w.y, wb, 11.0);
  // seams: the cloth lies threefold, along the hem two centimetres high, at the sides eight millimetres; at the top a tape is sewn on, drawn together by two cords
  float low = uFlat.y - s, side = min(x, uFlat.x - x), hem = max(1.0 - smoothstep(-0.5, 0.5, (low - 0.021) / max(w.y, 2e-4)), 1.0 - smoothstep(-0.5, 0.5, (side - 0.008) / max(w.x, 2e-4))), band = 1.0 - smoothstep(-0.5, 0.5, (s - uFlat.z) / max(w.y, 2e-4)), open = (1.0 - a) * (1.0 - b); if (hem > 0.0) { float c = threads(xx + 0.43 * P, s, w.x, wa, 19.0), d = threads(ss + 0.37 * P, x, w.y, wb, 23.0), k = (1.0 - c) * (1.0 - d); open *= mix(1.0, k * k, hem); }
  float cord = bnd(abs(s - 0.5 * uFlat.z), 0.28 * uFlat.z - 7e-4, 0.28 * uFlat.z + 7e-4, max(w.y, 1e-4)); open *= mix(1.0, 0.10, band) * (1.0 - cord * band);
  // the fold at the very edge, and the stitches above it
  float fold = max(bnd(low, -1e-4, 5e-4, max(w.y, 1e-4)), bnd(side, -1e-4, 4e-4, max(w.x, 1e-4))), run = low < side ? x : s, wr = low < side ? w.x : w.y, ws = low < side ? w.y : w.x, up = low < side ? low - 0.0195 : side - 0.0068, st = bnd(up, -2.2e-4, 2.2e-4, max(ws, 1e-4)) * mix(bnd(mod(run, 0.0026), 0.0004, 0.0024, wr), 0.77, smoothstep(0.0012, 0.0026, wr)); open *= (1.0 - 0.93 * fold) * (1.0 - st);
  float cover = (1.0 - open) * sat(low / max(w.y, 1e-5) + 0.5) * sat(side / max(w.x, 1e-5) + 0.5) * sat(s / max(w.y, 1e-5) + 0.5); if (cover < 0.002) discard;
  vec3 Ef = inside ? vIn : vOut, Eb = inside ? vOut : vIn, E = 0.62 * mix(Ef, Eb, 0.24) + 0.34 * mix(Ef, Eb, 0.5), tint = uCloth${batiste ? ' * mix(vec3(1.0), vec3(0.34, 0.47, 0.66), (pairs(x, max(w.x, 1e-4)) * a + pairs(s, max(w.y, 1e-4)) * b) / max(a + b, 1e-4))' : ''}, L = tint * E; if (uLightDir.y > -0.01) { vec3 wp = uTurn * vP + uAt; float sl = dot(F, uSunL), sh = sunShadow(wp, uTurn * (sl > 0.0 ? F : -F), uLightDir, ign(gl_FragCoord.xy, uFrame)); if (sh > 0.0) { vec2 ya = yarn(B, uSunL, V), yb = yarn(A, uSunL, V), y = (ya * a + yb * b) / max(a + b, 1e-4); float g = 1.52 + 1.44 * dot(uSunL, V); L += tint * uSunCol * sh * ((0.62 * y.x + 0.40 * y.y) / PI + 0.20 * 0.4816 / (4.0 * PI * g * sqrt(g))); } }
  L *= mix(1.0 + 0.17 * cos(PI * xx / P) * cos(PI * ss / P), 1.0, smoothstep(0.35, 0.9, max(w.x, w.y) / P)) * (1.0 - 0.10 * hem) * mix(1.0, 1.10, st); o = vec4(max(L, vec3(0.0)) * uGain * cover, 1.0 - cover); }`;
// The shadow. Cloth does not stand in its own light: moved along the ray, its shadow in the room stays where it is. What gets through depends on how aslant the ray meets the threads; two layers leave open what both of them leave open. The map only knows yes and no. In a picture that stands alone any four cells side by side share the open ones between them; in a film a place opens as a whole, in as many of its moments as it lets light through (turns.js), so the edge of a fold falls on the wall without grain.
const CAST = ROOM + SURFACE + /* glsl */`
in vec3 position; in float aPatch; out vec3 vA, vB, vL; out vec2 vT;
void main() { vec2 q = flatAt(aPatch, position.xy); vec3 p = vec3(0.0), a = p, b = p; add(tMean, uNet.xy, 0, q, p, a, b); add(tMoves, uNet.zw, 0, q, p, a, b); vT = q * uFlat.xy; vA = a; vB = b; vec3 w = uTurn * p + uAt, l = toLight(w); vL = transpose(uTurn) * l; gl_Position = projectionMatrix * viewMatrix * vec4(w - l * 0.34, 1.0); }`;
const SIEVE = YARNS + /* glsl */`
in vec3 vA, vB, vL; in vec2 vT; uniform vec4 uFlat; uniform vec2 uMoment, uTurns; uniform float uDense;
float two(ivec2 p) { return float(((p.x ^ p.y) & 1) * 2 + (p.y & 1)); }
void main() { vec3 A = normalize(vA), B = normalize(vB), N = normalize(cross(B, A)), L = normalize(vL); float a = min(uDense * slant(B, N, L), 1.0), b = min(uDense * slant(A, N, L), 1.0), open = (1.0 - a) * (1.0 - b), low = uFlat.y - vT.y, side = min(vT.x, uFlat.x - vT.x); if (low < 0.021 || side < 0.008) open *= open * open; if (vT.y < uFlat.z) open *= 0.1; ivec2 c = ivec2(gl_FragCoord.xy); float h = (4.0 * two(c) + two(c >> 1) + 0.5) / 16.0;
  if (uMoment.y > 1.5) h = (mod(uMoment.x * (gl_FrontFacing ? uTurns.x : uTurns.y), uMoment.y) + h) / uMoment.y + dot(vT, vec2(2.3, 0.9)); else h += hash12(floor(vT * 14.0) + (gl_FrontFacing ? 3.0 : 71.0)); if (fract(h) < open) discard; }`;

// Curtains of heavier cloth, which light hardly gets through: natural linen. They stand among the solid things and throw a whole shadow.
const THICK = ROOM + SURFACE + /* glsl */`
in vec3 position; in float aPatch; uniform mat4 uClip, uNow, uWas; uniform float uBare; out vec3 vP, vM, vA, vB, vOut, vIn; out vec2 vT;
void main() { vec2 q = flatAt(aPatch, position.xy); vec3 p = vec3(0.0), a = p, b = p; add(tMean, uNet.xy, 0, q, p, a, b); vec3 was = p; add(tMoves, uNet.zw, 0, q, p, a, b); gl_Position = uClip * vec4(p, 1.0);
#ifndef SHADOW
  vec3 s = vec3(0.0), t = s; add(tMoves, uNet.zw, uNet.w, q, was, s, t); vP = p; vT = q * uFlat.xy; vA = a; vB = b; vM = normalize(cross(b, a)); vWorld = uTurn * p + uAt; vN = uTurn * vM; vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
  vec3 P = roomAt(p), m = planOf(vM); vec2 f = folded(q); vIn = (lightOf(P, m) + uBare * opening(uSlot, uLight, P, m)) * f.x; vOut = (lightOf(P, -m) + uBare * opening(uSlot, uLight, P, -m)) * f.y;
#endif
}`;
const LINEN = ROOM + FINE + /* glsl */`
in vec3 vP, vM, vA, vB, vOut, vIn; in vec2 vT; uniform vec4 uFlat; uniform vec3 uEye, uSunL, uSunCol, uLightDir, uCloth;
${GIVE}
float crease(vec2 v, float k) { return 0.0016 * vnoise(v * vec2(46.0, 9.0) + k) + 0.0007 * vnoise(v * vec2(120.0, 31.0) + k * 1.7); }
float bnd(float x, float a, float b, float w) { return sat((min(x + 0.5 * w, b) - max(x - 0.5 * w, a)) / w); }
void main() {
  float nz = ign(gl_FragCoord.xy, uFrameNo); vec3 V = normalize(uEye - vP), N = normalize(vM), A = normalize(vA), B = normalize(vB); bool inside = dot(N, V) > 0.0; vec3 F = inside ? N : -N;
  // plain weave, threads thick and thin by turns; small creases that no ironing took out, mostly along the drop
  const float P = 0.00066; vec2 q = vT / P, w = fwidth(q); float see = 1.0 - smoothstep(0.3, 0.8, max(w.x, w.y)), k = uFlat.w * 91.0; vec2 c = fract(q) - 0.5, no = floor(q); float up = mod(no.x + no.y, 2.0), warp = vnoise(vec2(no.x * 0.73 + k, vT.y * 9.0)), weft = vnoise(vec2(no.y * 0.61 + k, vT.x * 11.0)), tone = mix(0.5 * (warp + weft), up > 0.5 ? warp : weft, see), far = 1.0 - smoothstep(0.004, 0.02, max(w.x, w.y) * P);
  vec2 e = vec2(0.0015, 0.0);
  float h0 = crease(vT, k); vec2 g = vec2(crease(vT + e.xy, k) - h0, crease(vT + e.yx, k) - h0) / e.x * far; vec3 n = F - (A * g.x + B * g.y) * (inside ? 1.0 : -1.0); n += see * 0.45 * (up > 0.5 ? A * c.x : B * c.y); n = normalize(n); if (dot(n, V) < 0.03) n = normalize(n + V * (0.04 - dot(n, V)));
  float low = uFlat.y - vT.y, side = min(vT.x, uFlat.x - vT.x), hem = max(step(low, 0.060), step(side, 0.020)), st = max(bnd(low, 0.0585, 0.0592, max(w.y * P, 2e-4)), bnd(side, 0.0190, 0.0196, max(w.x * P, 2e-4))); vec3 alb = uCloth * (0.90 + 0.20 * tone) * mix(1.0, 0.80 + 0.2 * smoothstep(0.5, 0.2, max(abs(c.x), abs(c.y))), see) * (1.0 - 0.25 * st);
  vec3 Ef = inside ? vIn : vOut, Eb = inside ? vOut : vIn, D = alb * Ef, thru = alb * alb * Eb * 0.20 * (1.0 - 0.6 * hem); float sl = dot(F, uSunL); if (uLightDir.y > -0.01 && sl < 0.0) thru += alb * alb * uSunCol * sunShadow(vWorld + uLightDir * 0.012, uTurn * -F, uLightDir, nz) * (0.25 - sl) * (0.17 / PI) * (1.0 - 0.6 * hem); // the day shines through, and the sun more than that
  give(D + thru, D, Ef, n, nz); }`;

const val = v => ({ value: v }), M4 = () => new THREE.Matrix4(), texture = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };
export class Hung {
  constructor(engine, light) { Object.assign(this, { engine, light, parts: new Map(), on: false, moves: true, step: 0, share: 0, free: [] }); }
  // What hangs in a part of a room: [{ hung: name, house, light, at, x, n, bare, tone, late }], in the city; null: that part has gone
  set(part, list) { for (const h of this.parts.get(part) ?? []) this.drop(h); this.parts.delete(part); if (!list?.length) return; this.parts.set(part, list.filter(q => q.light < T.LIGHTS).map(q => { const O = M4().makeBasis(new THREE.Vector3(...q.x), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...q.n)); O.setPosition(...q.at); return { q, part, O, back: O.clone().invert(), turn: new THREE.Matrix3().setFromMatrix4(O), at: new THREE.Vector3(...q.at), piece: null, meshes: null, t: null }; })); this.open(list[0].house); }
  open(house) {
    return this.wait ??= (async () => {
      const e = this.engine; this.pieces = await pieces(house);
      const u = this.u = { ...e.view, ...this.light.u, ...e.shadows.uniforms, ...e.nearby, uLightDir: frame.uLightDir, uSunCol: e.plain.uSunCol, uGain: frame.uGain, uSlot: val(0), uLight: val(0), uTurn: val(new THREE.Matrix3()), uAt: val(new THREE.Vector3()), uEye: val(new THREE.Vector3()), uSunL: val(new THREE.Vector3()), uClip: val(M4()), uNow: val(M4()), uWas: val(M4()), uShare: val(0), uBare: val(0), uDense: val(0.39), uTurns: val(new THREE.Vector2(1, 1)), uCloth: val(new THREE.Color('#f1efe9')), tMean: val(null), tMoves: val(null), tFold: val(null), uNet: val(new THREE.Vector4()), uFlat: val(new THREE.Vector4()), tNoise };
      [this.net, this.fine] = [false, true].map(batiste => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: batiste ? 'hung batiste' : 'hung', side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation, uniforms: u, vertexShader: VERT, fragmentShader: frag(batiste), defines: { NOISE: 1 } }));
      this.cast = gMaterial({ name: 'hung', vert: CAST, frag: 'void main() { }', shadowFrag: SIEVE, uniforms: u, side: THREE.DoubleSide }).shadow;
      this.linen = gMaterial({ name: 'hung linen', vert: THICK, frag: LINEN, uniforms: u, side: THREE.DoubleSide });
      this.grids = TESS.map(([n, m]) => { const P = new Float32Array((n + 1) * (m + 1) * 3), I = new Uint16Array(n * m * 6); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.set([i / n, j / m, 0], (j * (n + 1) + i) * 3); for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k += 6) { const a = j * (n + 1) + i; I.set([a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2], k); } return { P: new THREE.BufferAttribute(P, 3), I: new THREE.BufferAttribute(I, 1) }; });
      await compiled(e.r, this.net, this.fine, this.cast, this.linen.main, this.linen.shadow); this.on = true; if (!e.sets.includes(this)) e.sets.push(this);
    })();
  }
  // Textures and meshes of a piece, made when it is first shown
  make(h) {
    const p = h.piece = this.pieces.get(h.q.hung); if (!p) { h.lost = true; return; } p.tex ??= texture(p.mean, p.nu, p.nv); p.fold ??= (() => { const t = new THREE.DataTexture(p.light, p.fu, p.fv, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; })(); h.thick = p.kind === 'linen'; h.now = new Float32Array(p.mu * p.mv * 4); h.was = new Float32Array(h.now.length); h.both = new Float32Array(h.now.length * 2); h.tex = texture(h.both, p.mu, p.mv * 2); h.order = new THREE.InstancedBufferAttribute(Float32Array.from({ length: p.patches }, (_, i) => i), 1); h.order.setUsage(THREE.DynamicDrawUsage); h.keys = new Uint32Array(p.patches); h.mid = new THREE.Vector3(...p.point(0.5, 0.5)).applyMatrix4(h.O); h.reach = Math.hypot(p.h, Math.abs(p.point(0, 0.5)[0] - p.point(1, 0.5)[0])) / 2 + 0.1;
    const ball = new THREE.Sphere(new THREE.Vector3(...p.point(0.5, 0.5)), h.reach + 0.3); h.forms = this.grids.map(({ P, I }) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', P); g.setAttribute('aPatch', h.order); g.setIndex(I); g.instanceCount = p.patches; g.boundingSphere = ball; return g; });
    h.meshes = (h.thick ? [[this.engine.opaque, this.linen.main, false], [this.engine.casters, this.linen.shadow, true]] : [[this.engine.forward, p.kind === 'batiste' ? this.fine : this.net, false], [this.engine.casters, this.cast, true]]).map(([scene, m, cast]) => { const o = new THREE.Mesh(h.forms[2], m); Object.assign(o, { name: 'hung', matrixAutoUpdate: false, matrix: h.O, matrixWorld: h.O, frustumCulled: false, visible: false, cast, moves: true }); o.onBeforeRender = (_, __, cam) => this.tell(h, cam, m); scene.add(o); return o; });
  }
  drop(h) { if (!h.meshes) return; for (const o of h.meshes) o.removeFromParent(); for (const g of h.forms) g.dispose(); h.tex.dispose(); h.meshes = null; h.t = null; }
  all() { return [...this.parts.values()].flat(); }
  // Once for every moment: how everything hangs now, and how it hung a moment before
  flush() {
    if (!this.on) return; const t = frame.uTime.value, was = Math.abs(t - frame.uPrevTime.value) < 1 ? frame.uPrevTime.value : t, s = this.engine.shutter, dt = t - was; if (s?.raw && s.n !== this.many) this.u.uTurns.value.set(...turns(this.many = s.n)); if (s?.raw) { if (s.i > 0 && dt > 0) this.step = dt; this.share = dt > 0 ? Math.min(1, (this.step || dt / s.n) / dt) : 0; } else this.share = 0;
    const eye = this.engine.camera.position, zoom = Math.tan(this.engine.camera.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180); for (const h of this.all()) { if (!h.meshes && !h.lost) this.make(h); if (h.lost) continue; h.far = Math.max(0, h.mid.distanceTo(eye) - h.reach) * zoom; h.slot = h.part.r.slot; h.there = h.slot >= 0 && h.far < FAR; if (!h.there || h.t === t && h.t0 === was) continue;
      const p = h.piece, late = h.q.late ?? 0; if (h.t === was) h.was.set(h.now); else p.at(was - late, h.was); if (h.t !== t) p.at(t - late, h.now); h.t = t; h.t0 = was; h.both.set(h.now); h.both.set(h.was, h.now.length); h.tex.needsUpdate = true; }
  }
  main(cam) {
    if (!this.on) return; const v = this.v ??= new THREE.Vector3(), list = []; for (const h of this.all()) { const o = h.meshes?.[0]; if (!o) continue; o.visible = h.there && h.t !== null; if (o.visible) list.push(h); }
    list.sort((a, b) => b.far - a.far); list.forEach((h, i) => { const [o] = h.meshes, p = h.piece, n = p.patches; v.copy(cam.position).applyMatrix4(h.back); o.geometry = h.forms[h.far < NEAR[0] ? 0 : h.far < NEAR[1] ? 1 : 2]; if (h.thick) return; o.renderOrder = (v.z > 0.05 ? 1 : -3) + i * 0.01; // from the far ones to the near ones, behind the panes for somebody outside
      const M = p.mid, H = h.now, K = h.keys, I = p.mu - 3, w = p.mu * 4; let lo = 1e9, hi = -1e9; const D = this.room ??= new Float32Array(4096); for (let k = 0; k < n; k++) { const a = (((k / I | 0) + 1) * p.mu + k % I + 1) * 4, b = a + w, x = M[k * 3] + 0.25 * (H[a] + H[a + 4] + H[b] + H[b + 4]) - v.x, y = M[k * 3 + 1] + 0.25 * (H[a + 1] + H[a + 5] + H[b + 1] + H[b + 5]) - v.y, z = M[k * 3 + 2] + 0.25 * (H[a + 2] + H[a + 6] + H[b + 2] + H[b + 6]) - v.z, d = Math.sqrt(x * x + y * y + z * z); D[k] = d; if (d < lo) lo = d; if (d > hi) hi = d; }
      const s = 1048575 / (hi - lo || 1); for (let k = 0; k < n; k++) K[k] = ((hi - D[k]) * s << 12 | k) >>> 0; K.sort(); const O = h.order.array; for (let k = 0; k < n; k++) O[k] = K[k] & 4095; h.order.needsUpdate = true; });
  }
  shadow(cam, eye) { if (!this.on) return; const wide = cam.isOrthographicCamera ? cam.right - cam.left : 9; for (const h of this.all()) { const o = h.meshes?.[1]; if (!o) continue; o.visible = h.there && h.t !== null && wide < 60; if (o.visible) o.geometry = h.forms[wide < 1.5 ? 1 : 2]; } }
  tell(h, cam, m) {
    const u = this.u, p = h.piece; u.uClip.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(h.O); u.uNow.value.copy(frame.uCurVP.value).multiply(h.O); u.uWas.value.copy(frame.uPrevVP.value).multiply(h.O); u.uSlot.value = Math.max(0, h.slot); u.uLight.value = h.q.light; u.uTurn.value.copy(h.turn); u.uAt.value.copy(h.at); u.uEye.value.copy(cam.position).applyMatrix4(h.back); u.uSunL.value.copy(this.engine.sky.light).normalize().transformDirection(h.back);
    u.tMean.value = p.tex; u.tMoves.value = h.tex; u.tFold.value = p.fold; u.uCloth.value.set(h.q.tone ?? (h.thick ? '#c9bb9c' : p.kind === 'batiste' ? '#f4efe3' : '#f1efe9')); u.uDense.value = p.kind === 'batiste' ? 0.765 : 0.39; u.uNet.value.set(p.nu, p.nv, p.mu, p.mv); u.uFlat.value.set(p.w, p.h, p.tape ?? 0.04, h.q.seed ?? 0.37); u.uShare.value = this.share; u.uBare.value = h.q.bare ?? 0.15; m.uniformsNeedUpdate = true;
  }
}
