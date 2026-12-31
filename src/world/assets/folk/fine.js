// Draws what a lens sees of hands from very near: so far leather gloves (p.gloves). The shape is made in a helper the first time somebody with gloves comes near (hands.js, glove.js); here it follows the body corner by corner, as deform.js has put it.
// While it is not there yet, and further away, the hand of the body itself is painted in the colour of the gloves (draw.js).
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { compiled } from '../../../engine/common.js';
import { B } from './rig.js';
import { ROW } from './pose.js';
import { WIDE, TALL, SLOTS } from './deform.js';
import { INROOM } from './light.js';
import { SIZE, TILE, STEEP, PART } from './leather.js';
const VERT = /* glsl */`precision highp int; precision highp usampler2D; in vec4 aO, aP, aM, aQ, aS, aW; uniform highp usampler2D tSum; uniform highp sampler2D tPos, tOld, tNrm, tPose; uniform vec4 uAnchor[${SLOTS * 2}], uMan; uniform mat3 uHand[2]; uniform float uBend[30], uOwn; // uMan: pose row, close slot, share of the pixels, size of the body
out vec3 vB, vM; out vec4 vQ, vS, vW; out vec2 vZ; flat out int vPart; flat out float vOwn; // vB, vM: place and direction in the hand as it was made, mm: to the thumb, along the fingers, out of the palm. vZ: how far the joint nearby is bent, how much of a side seam there is
ivec2 near(int i) { return ivec2(i & ${WIDE - 1}, int(uMan.y + 0.5) * ${TALL} + (i >> 8)); }
vec3 with(int b, vec3 v) { int r = int(uMan.x + 0.5); return vec3(dot(texelFetch(tPose, ivec2(b * 3, r), 0).xyz, v), dot(texelFetch(tPose, ivec2(b * 3 + 1, r), 0).xyz, v), dot(texelFetch(tPose, ivec2(b * 3 + 2, r), 0).xyz, v)); }
void main() {
  int v = gl_VertexID, part = int(aM.w * 3.03 + 0.5), joint = int(aS.w + 0.5), right = joint >= 15 ? 1 : 0; ivec2 c = ivec2((v & 255) << 2, v >> 8); vec3 w0 = vec3(0.0), q0 = w0, w = w0, q = w0, n = w0;
  for (int k = 0; k < 4; k++) { uvec4 s = texelFetch(tSum, c + ivec2(k, 0), 0); for (int j = 0; j < 4; j++) { if (s[j] == 0u) break; float f = float(s[j] >> 16) / 65535.0; ivec2 t = near(int(s[j] & 65535u)); vec3 a = texelFetch(tPos, t, 0).xyz;
#ifndef SHADOW
      vec3 b = texelFetch(tOld, t, 0).xyz; if (k + j == 0) q0 = b; q += f * (b - q0);
#endif
      if (k + j == 0) w0 = a; w += f * (a - w0); n += f * texelFetch(tNrm, t, 0).xyz; } }
  vec3 more; if (part == 0) { n = normalize(n); more = n * (aO.w * uMan.w); } else { int a = right == 0 ? ${B.foreTwistL} : ${B.foreTwistR}, b = right == 0 ? ${B.handL} : ${B.handR}; float h = aP.w / 16384.0; vec3 m = uHand[right] * aM.xyz; more = mix(with(a, aO.xyz), with(b, aO.xyz), h); n = normalize(mix(with(a, m), with(b, m), h)); }
  vB = aP.xyz / 64.0; vM = aM.xyz; vQ = vec4(aQ.xyz / 64.0, aQ.w / 16384.0); vS = vec4(aS.xyz / 64.0, 0.0); vW = aW; vZ = vec2(uBend[joint], aP.w / 16384.0); vPart = part; vOwn = uOwn * 13.0 + float(right) * 31.0; w = w0 + w + more; q = q0 + q + more; int s = int(uMan.y + 0.5); emitRel(w + relTo(uAnchor[s].xyz), q + uAnchor[s + ${SLOTS}].xyz, n);
}`;
const FRAG = /* glsl */`precision highp int; in vec3 vB, vM; in vec4 vQ, vS, vW; in vec2 vZ; flat in int vPart; flat in float vOwn; uniform highp sampler2DArray tHide; uniform vec4 uMan, uLit;
${INROOM}
bool faded(float f) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); return uMan.z > 0.0 ? n > uMan.z : n < -uMan.z; }
void put(vec3 c, vec3 N, float rough, float flag, float ao) { if (uLit.w > 0.5) inRoom(c, N, rough, uLit.rgb * (fall(N) * ao), vec3(0.0)); else writeG(c, N, rough, 0.0, flag, 0.0, ao); }
// All heights are millimetres. What a layer adds to the slope of the surface is counted per pixel: slope along a coordinate times how fast that runs across the picture.
vec3 bx, by, face; float sharp; vec2 G = vec2(0.0), H = vec2(0.0); // H: height of the grain and depth of the creases here, 0 to 1
vec2 across(float x) { return vec2(dFdx(x), dFdy(x)); }
void sheet(vec2 p, vec2 dx, vec2 dy, float mm, float layer, float much, float share) { vec4 t = textureGrad(tHide, vec3(p / mm, layer), dx * sharp / mm, dy * sharp / mm); vec2 s = (t.xy * 2.0 - 1.0) * (${STEEP.toFixed(1)} * much * share); G += vec2(dot(s, dx), dot(s, dy)); H += layer < 0.5 ? vec2(t.z * share, 0.0) : vec2(0.0, t.w * much * share); }
void wrap(float mm, float layer, float much, vec3 move) { vec3 p = vB + move; if (face.z > 0.02) sheet(p.xy, bx.xy, by.xy, mm, layer, much, face.z); if (face.x > 0.02) sheet(p.zy, bx.zy, by.zy, mm, layer, much, face.x); if (face.y > 0.02) sheet(p.xz, bx.xz, by.xz, mm, layer, much, face.y); }
// A row of stitches along l, x beside it: thread that dives into the leather every three millimetres. thread: how much of the pixel it covers.
float thread = 0.0, hole = 0.0;
void stitches(float x, float l, float on, float px) {
  if (on < 0.01 || abs(x) > 3.0) return; vec2 dx = across(x), dl = across(l); float c = (fract(l / 3.0) - 0.5) * 3.0, e = max(abs(c) - 0.86, 0.0), q = sqrt(x * x + e * e + 1e-6), r = 0.34, m = 1.0 - smoothstep(r - 0.6 * px, r + 0.6 * px, q), z = sqrt(max(r * r - q * q, 0.012)), far = smoothstep(0.9, 0.35, px);
  float a = exp(-x * x / 1.1), s = exp(-pow((abs(x) - 1.75) / 0.8, 2.0)), twist = cos((c * 1.15 + x * 1.7) * 11.4); // the row pulls the leather down, beside it that stands up
  G += on * far * (dx * (0.38 * a * 2.0 * x / 1.1 - 0.24 * s * 2.0 * (abs(x) - 1.75) / 0.64 * sign(x)) + m * (dx * (-x / z * 0.9 + twist * 0.55) + dl * (-e * sign(c) / z * 0.9 + twist * 0.36)));
  thread = max(thread, m * on); float o = abs(c) - 1.32; hole = max(hole, on * (0.45 * a + 0.9 * exp(-(o * o + x * x) / 0.10))); }
void main() {
  if (abs(uMan.z) < 0.999 && faded(uFrameNo)) discard; vec3 P = fromCam(), px = dFdx(P) * 1000.0, py = dFdy(P) * 1000.0, N = normalize(vN); bx = dFdx(vB); by = dFdy(vB); sharp = exp2(uMipBias); float mm = max(length(bx), length(by)); bool inside = !gl_FrontFacing; if (inside) N = -N; // mm: how wide a pixel is
  if (vPart == ${PART.THREAD}) { put(mix(vec3(0.42, 0.36, 0.26), vec3(0.16, 0.13, 0.10), vW.x), N, 0.85, ${FLAG.CLOTH}.0, 1.0); return; }
  vec3 at = vB + vOwn; float n1 = vnoise3(at / 17.0), n2 = vnoise3(at / 5.3), n3 = vnoise3(at / 1.7); /* no two gloves are alike */ if (inside || vPart == ${PART.LINING}) { put(vec3(0.10, 0.075, 0.052) * (0.5 + 0.7 * n2), N, 0.9, ${FLAG.CLOTH}.0, 0.5); return; }
  float y = vQ.y, dirt = sat(vW.x * 1.15 + (n1 - 0.5) * 0.55 + (n2 - 0.5) * 0.35), wear = vW.y;
  // The band round the edge of the cuff: cotton, once light. Its end is worn away unevenly, thread by thread.
  if (vPart == ${PART.CUFF} && y < -45.5) { float cell = floor(vQ.x / 0.55), torn = 1.3 * hash12(vec2(cell, 3.0)) + 1.6 * vnoise3(vec3(vQ.x / 6.0, 7.0, vB.z / 40.0)); if (y < -57.4 + torn) discard; }
  if (vPart == ${PART.CUFF} && y < -45.9) { float far = smoothstep(0.35, 0.12, mm), a = vQ.x * 9.2, b = y * 9.2, up = sin(a) * sin(b); G += far * 0.055 * 9.2 * (across(vQ.x) * cos(a) * sin(b) + across(y) * sin(a) * cos(b)); stitches(y + 47.4, vQ.x, 1.0, mm); vec3 c = mix(vec3(0.36, 0.31, 0.23), vec3(0.100, 0.080, 0.062), sat(dirt * 0.75 + 0.45 * n1 - 0.12)) * (0.80 + 0.20 * up * far) * (1.0 - 0.6 * hole); c = mix(c, vec3(0.40, 0.34, 0.24) * (1.0 - 0.6 * dirt), thread);
    vec3 r1 = cross(py, N), r2 = cross(N, px); float d = dot(px, r1); put(c, normalize(abs(d) * N - sign(d) * (G.x * r1 + G.y * r2)), 0.88, ${FLAG.CLOTH}.0, 1.0 - 0.4 * hole); return; }
  face = pow(abs(normalize(vM)), vec3(5.0)); face /= face.x + face.y + face.z; bool hand = vPart == ${PART.HAND}; float back = sat(0.5 - vM.z * 0.9), bent = vZ.x, chart = hand ? vQ.w : 0.0;
  wrap(${TILE[0].toFixed(1)}, 0.0, 0.85 - 0.35 * dirt, vec3(vOwn)); // the grain, worn flat where one grips
  wrap(${TILE[1].toFixed(1)}, 1.0, hand ? mix(0.40 + 0.60 * back, 0.30, chart) : 0.90, vec3(vOwn));
  // Folds across the fingers: near the joints, on the inside when a finger is bent, on the back they are pulled smooth then.
  if (chart > 0.01) { vec2 q = vec2(vQ.x + vOwn, y + vOwn); float j = vQ.z / 8.0, near = exp(-j * j), much = chart * (0.16 + 0.95 * near) * mix(mix(0.70, 1.5, sat(bent)), mix(1.05, 0.30, sat(bent)), back); sheet(q, dFdx(q), dFdy(q), ${TILE[2].toFixed(1)}, 2.0, much, 1.0); }
  // Seams along the sides of the fingers, sewn from the inside: a furrow with puckered edges, and in it, here and there, the thread.
  if (hand && vZ.y > 0.01) { float x = vS.x, a = exp(-x * x / 0.26), s = exp(-pow((abs(x) - 1.45) / 0.80, 2.0)), l = y * 2.027, on = vZ.y * smoothstep(1.4, 0.5, mm); G += on * (across(x) * (0.55 * a * 2.0 * x / 0.26 - 0.40 * (0.70 + 0.45 * cos(l)) * s * 2.0 * (abs(x) - 1.45) / 0.64 * sign(x)) + across(y) * (-0.40 * 0.45 * 2.027 * sin(l) * s)); hole = max(hole, vZ.y * a * 0.95); thread = max(thread, 0.8 * on * smoothstep(0.34, 0.20, abs(x)) * smoothstep(0.35, 0.75, -cos(l))); }
  if (hand) stitches(vS.y, vS.z, vW.w, mm); else { stitches(y - 17.4, vQ.x, 1.0, mm); stitches(y - 14.6, vQ.x + 1.3, 1.0, mm); }
  float stain = smoothstep(0.58, 0.82, vnoise3(at / 23.0 + 9.0) + 0.30 * (n2 - 0.5) + 0.12 * (n3 - 0.5)); vec3 c = mix(vec3(0.190, 0.088, 0.037), vec3(0.325, 0.170, 0.072), sat(n1 * 0.9 + n2 * 0.35)); c = mix(c, vec3(0.375, 0.240, 0.135), 0.45 * back * (1.0 - dirt) * n2); // brown, paler and drier on the back, with old stains
  c = mix(c, vec3(0.070, 0.045, 0.028), 0.62 * stain); c = mix(c, vec3(0.42, 0.275, 0.155), 0.55 * wear * sat(0.2 + H.x)); c *= 0.80 + 0.36 * H.x; dirt = sat(dirt + 0.14 * sat(H.y) * (0.3 + n1)); c = mix(c, vec3(0.030, 0.022, 0.017) * (0.8 + 0.5 * n3), 0.93 * pow(dirt, 1.25)); c *= 1.0 - 0.16 * sat(H.y) - 0.30 * vW.z; c = mix(c, vec3(0.012, 0.009, 0.007), sat(hole) * 0.85); c = mix(c, mix(vec3(0.46, 0.39, 0.27), vec3(0.10, 0.080, 0.058), sat(dirt * 1.1 + 0.25)), thread);
  if (!hand && y > 19.6) c = mix(c, vec3(0.30, 0.20, 0.13), 0.6 * n3); // the raw edge of the cuff
  float rough = mix(0.66, 0.36, smoothstep(0.25, 0.95, dirt)) - 0.10 * H.x * (1.0 - thread) + 0.18 * sat(H.y) + 0.25 * thread, ao = 1.0 - 0.18 * sat(H.y) - 0.45 * sat(hole) * (1.0 - thread) - 0.25 * vW.z;
  rough = mix(rough, 1.0, pow(1.0 - sat(-dot(N, normalize(P))), 4.0)); /* seen along the surface the grain hides the sky from itself: without this every finger had a pale outline in the shade */
  vec3 r1 = cross(py, N), r2 = cross(N, px); float d = dot(px, r1); put(c, normalize(abs(d) * N - sign(d) * (G.x * r1 + G.y * r2)), clamp(rough, 0.22, 1.0), 0.0, sat(ao));
}`;
const helper = { last: 0, open: new Map(), w: null }; // one for all, it stays
const ask = (job, args) => new Promise((ok, no) => { if (!helper.w) { const w = helper.w = new Worker(new URL('./hands.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: { id, out, error } }) => { const q = helper.open.get(id); helper.open.delete(id); if (error) q.no(new Error(error)); else q.ok(out); }; w.onerror = e => { for (const q of helper.open.values()) q.no(new Error('hands.worker.js: ' + e.message)); helper.open.clear(); }; } helper.open.set(++helper.last, { ok, no }); helper.w.postMessage({ id: helper.last, job, args }); });
export class Fine {
  constructor(draw) { Object.assign(this, { draw, engine: draw.engine, sets: new Map(), pool: [], hide: null, state: 0 }); }
  // Whoever wears gloves and comes near gets them made in good time.
  ahead(list) { for (const p of list) if (p.gloves && p.far < 40 && p.v.hands && !(this.state > 1 && this.sets.has(p.v.k))) this.set(p.v); }
  // For stills: waits until they are there.
  async settle(list) { this.ahead(list); await this.begun; await Promise.all([...this.sets.values()].map(s => s.made)); }
  // The finer hands of somebody, or null as long as there are none: then the body draws its own.
  of(p) { if (!p.gloves || !(p.slot >= 0) || !p.v.hands) return null; const s = this.set(p.v); return s.geo && this.state === 2 ? s : null; }
  set(v) {
    if (!this.state) this.start(); let s = this.sets.get(v.k); if (!s) { s = { k: v.k, geo: null, leaves: 'glove' }; this.sets.set(v.k, s); s.made = ask('glove', { part: v.hands, seed: v.k % 97 }).then(o => { const g = s.geo = new THREE.BufferGeometry(), put = (n, a, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, 4, norm)); put('aO', o.aO); put('aP', o.aP); put('aM', o.aM.map((x, q) => q % 4 === 3 ? x * 42 : x), true); put('aQ', o.aQ); put('aS', o.aS); put('aW', o.aW, true); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(o.n), 1)); g.setIndex(new THREE.BufferAttribute(o.T, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const t = s.sums = new THREE.DataTexture(o.sums, 1024, o.sums.length / 4096, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; s.turn = o.turn; s.hands = o.hands; }, e => { console.error('[sf] gloves', e); s.failed = true; }); } return s;
  }
  start() { this.state = 1; this.begun = ask('leather').then(a => { const t = this.hide = new THREE.DataArrayTexture(a, SIZE, SIZE, 3); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; const m = this.pool[0] ??= this.make(); return compiled(this.engine.r, m.main.material, m.shadow.material); }).then(() => { this.state = 2; }, e => { console.error('[sf] gloves', e); this.state = 3; }); }
  // One pair of hands: a body for the picture and one for the shadows, with numbers of their own and the shader of all.
  make() { const u = v => ({ value: v }), S = this.draw.shared, own = { uMan: u(new THREE.Vector4()), uLit: u(new THREE.Vector4()), uBend: u(new Float32Array(30)), uOwn: u(0), uHand: u([new THREE.Matrix3(), new THREE.Matrix3()]), tSum: u(null) }, mat = gMaterial({ name: 'folk-hands', vert: VERT, frag: FRAG, side: THREE.DoubleSide, uniforms: { tPos: S.tPos, tOld: S.tOld, tNrm: S.tNrm, tPose: S.tPose, uAnchor: S.uAnchor, tHide: u(this.hide), ...own } }), it = { own, main: new THREE.Mesh(undefined, mat.main), shadow: new THREE.Mesh(undefined, mat.shadow) }; for (const [m, scene] of [[it.main, this.engine.opaque], [it.shadow, this.engine.casters]]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); } it.shadow.moves = true; return it; }
  begin(kind) { for (const q of this.pool) if (q) q[kind].visible = false; }
  put(kind, p, s, f, light = null) {
    const it = this.pool[p.slot] ??= this.make(), m = it[kind], o = it.own; m.geometry = s.geo; m.visible = true; o.tSum.value = s.sums; o.uOwn.value = s.k % 7; const M = this.draw.out, r = p.row * ROW; o.uMan.value.set(p.row, p.slot, f, Math.hypot(M[r], M[r + 1], M[r + 2])); if (kind === 'shadow') { /* knows no light */ } else if (light) { const l = light.isVector4 ? [light.x, light.y, light.z] : light; o.uLit.value.set(l[0], l[1], l[2], 1); } else o.uLit.value.set(0, 0, 0, 0); o.uHand.value[0].fromArray(s.hands, 0); o.uHand.value[1].fromArray(s.hands, 9); this.bends(s.turn, M, r, o.uBend.value); m.material.uniformsNeedUpdate = true;
  }
  // How far each joint is bent beyond what it is in the hand at rest, right angles.
  bends(T, M, r, out) { const at = (b, x, y, z, o) => { const m = r + b * 12; for (let c = 0; c < 3; c++) o[c] = M[m + c * 4] * x + M[m + c * 4 + 1] * y + M[m + c * 4 + 2] * z; }, angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1)))); for (let j = 0; j < 30; j++) { const o = j * 8, a = T.subarray(o + 2, o + 5), b = T.subarray(o + 5, o + 8); at(T[o], a[0], a[1], a[2], A1); at(T[o + 1], b[0], b[1], b[2], A2); out[j] = Math.max(0, angle(A1, A2) - angle(a, b)) / (Math.PI / 2); } }
}
const A1 = [0, 0, 0], A2 = [0, 0, 0];
