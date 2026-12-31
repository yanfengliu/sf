// The things on the roofs near the camera: the models of ../furniture/roof.js, all in one buffer, drawn in one call for each camera. Where each one stands is read from the table that the far form reads as well (table.js), so the two dissolve into each other at the same place.
import * as THREE from 'three';
import { linked } from '../../../engine/common.js';
import { FLAG, gMaterial } from '../../../engine/materials.js';
import { EXT, Group, merge, outside, release } from '../../../engine/batch.js';
import { trickle } from '../../../engine/trickle.js';
import { furnitureFor } from '../furniture.js'; import { decalTexture } from '../../decals.js'; import { KIND } from '../../kit.js';
import { THING, WIDE } from './block.js'; import { KINDS } from './kinds.js'; import { PANE } from './far.js'; import { BAND, DITHER, READ } from './table.js';

const TURBINE = KINDS.findIndex(k => k.name === 'vent_turbine'), WASH = ['wash_shirt', 'wash_sheet'].map(n => KINDS.findIndex(k => k.name === n)), WIRED = ['skylight_pitched', 'skylight_lantern'].map(n => KINDS.findIndex(k => k.name === n));
const MID = K => K.h * (K.hung ? -0.5 : 0.5); // how high the middle of a thing lies over its place: what hangs on a line hangs below it
const VERT = /* glsl */`${READ} in vec3 position; in vec4 normal; in vec4 aCol; in vec4 aMat; in vec3 aUv;
#ifndef SHADOW
out vec4 vCol; flat out vec3 vTint; flat out vec4 vMat; out vec3 vUv; out vec3 vObj; out vec3 vObjN; flat out vec4 vSelf; flat out vec3 vEye; flat out vec2 vHalf;
#endif
flat out float vFade;
// Leaves nod in the wind, the head of a turbine turns with it. Both go by the clock alone.
float spin(Thing t, float time) { return t.kind == ${TURBINE} && position.y > 0.297 ? time * (5.0 + 5.0 * uWind.z * (0.6 + 0.8 * t.seed)) + t.seed * 6.0 : 0.0; }
vec3 around(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
vec3 stirred(Thing t, float time) {
  if (t.kind >= ${WASH[0]} && t.kind <= ${WASH[1]}) { float h = max(0.0, -position.y), k = t.seed * 40.0, a = (0.05 + 0.16 * uWind.z) * sin(time * (1.5 + t.seed) + k) + 0.10 * uWind.z * sin(time * 3.7 + k * 1.3 + position.x * 5.0); return position + vec3(0.02 * uWind.z * sin(time * 2.9 + k) * h, 0.0, a * h); } // washing swings below its line
  vec3 p = t.kind == ${TURBINE} ? around(position, spin(t, time)) : position; if (aMat.z != ${KIND.LEAF}.0) return p;
  float h = max(0.0, p.y - 0.15), k = t.seed * 40.0; p.xz += (uWind.xy * 0.03 + 0.02 * vec2(sin(time * 1.7 + k + p.y * 4.0), sin(time * 2.3 + k * 1.7 + p.x * 6.0))) * h * uWind.z; return p;
}
void main() {
  uint e = listed(); Thing t = thing(int(e & 0xFFFFFu)); vFade = fadeOf(e); if (vFade > 0.0) vFade *= max(t.born, 0.001); vec3 p = t.m * (stirred(t, uTime) * t.s), n = t.kind == ${TURBINE} ? around(normal.xyz, spin(t, uTime)) : normal.xyz; n = normalize(t.m * (n / t.s));
#ifdef SHADOW
  emit(t.at + p, t.at + p, n);
#else
  vCol = aCol; vTint = t.dye; vMat = aMat; vUv = aUv; vObj = position * t.s; vObjN = normal.xyz; vSelf = vec4(t.seed, t.light, float(t.kind), t.s.x); vEye = (uCam - t.at) * t.m; vHalf = vec2(0.297, 0.597) * t.s.xz;
  emitRel(relTo(t.at) + p, t.at + t.m * (stirred(t, uPrevTime) * t.s), n);
#endif
}`;
const FRAG = /* glsl */`${PANE}
in vec4 vCol; flat in vec3 vTint; flat in vec4 vMat; in vec3 vUv; in vec3 vObj; in vec3 vObjN; flat in vec4 vSelf; flat in vec3 vEye; flat in vec2 vHalf; flat in float vFade; uniform sampler2D tDecal;
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float bandOf(float x, float a, float b, float px) { return clamp((min(b, x + 0.5 * px) - max(a, x - 0.5 * px)) / px, 0.0, 1.0); }
void main() {
  if (vFade < 0.999) { float n = ${DITHER}; if (vFade > 0.0 ? n > vFade : n < -vFade) discard; }
  int kind = int(vMat.z + 0.5); float rough = vMat.x / 255.0, metal = vMat.y / 255.0, aux = vMat.w / 255.0, flag = 0.0, glow = 0.0, ao = 1.0; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 c = lin(mix(vCol.rgb, vTint, vCol.a)); if (vUv.z > -0.5) { vec4 t = texture(tDecal, vUv.xy, uMipBias); c = mix(c, t.rgb, t.a); }
  vec3 q = vObj + vSelf.x * 31.7; float n1 = vnoise3(q * 3.1), n2 = vnoise3(q * 23.0), px = length(fwidth(vObj)), fine = sat(1.0 - px * 60.0), up = sat(N.y), n3 = fine > 0.0 ? vnoise3(q * 210.0) : 0.5;
  if (kind == 20) { // boards of a deck: 14 cm wide with a gap of 6 mm, 3 to 4 m long, a pair of nails at every joist
    if (vObjN.y > 0.5) { bool turn = fract(vSelf.x * 7.7) > 0.5; vec2 p = turn ? vObj.xz : vObj.zx, w = fwidth(p); float W = 0.14, i = floor(p.x / W), x = p.x - i * W, off = hash12(vec2(i, vSelf.x * 90.0)) * 3.0, L = 3.2, j = floor((p.y + off) / L), y = p.y + off - j * L, id = hash12(vec2(i * 1.7 + 3.0, j + vSelf.x * 50.0)), gap = max(bandOf(x, 0.0, 0.006, w.x), bandOf(y, 0.0, 0.004, w.y));
      float g = vnoise(vec2(p.x * 160.0 + id * 40.0, p.y * 3.0)), g2 = vnoise(vec2(p.x * 38.0 + id * 17.0, p.y * 0.9 + id * 9.0)), near = sat(1.4 - w.x * 160.0); c *= 0.80 + 0.40 * id; c *= mix(1.0, 0.76 + 0.48 * mix(g2, g, 0.45), near); { float worn = smoothstep(0.38, 0.92, 0.58 * hash12(vec2(id * 71.0, 4.0)) + 0.24 * n1 + 0.26 * mix(0.5, g2, near)); c = mix(c, vec3(lum(c)) * vec3(1.34, 1.29, 1.20) + 0.018, 0.58 * worn); } /* bleached grey by the sun, one board more than the next */
      vec2 nail = vec2(min(abs(x - 0.03), abs(x - 0.116)), abs(fract(p.y / 0.4) - 0.5) * 0.4); c = mix(c, vec3(0.05), 0.7 * (1.0 - smoothstep(0.003, 0.004 + w.x, length(nail))) * sat(1.3 - w.x * 220.0)); c *= 1.0 - 0.86 * gap; rough = 0.82; ao = 1.0 - 0.6 * gap; }
    kind = -1; }
  if (kind == 21) { c *= 0.90 + 0.14 * n1; float sill = vSelf.z == ${WIRED[0]}.0 ? 0.36 : vSelf.z == ${WIRED[1]}.0 ? 0.71 : 0.24, dirt = sat(0.55 - 0.9 * N.y) + 0.35 * smoothstep(0.55, 0.85, n1) + 0.9 * exp(-max(vObj.y - sill, 0.0) / 0.045); c = mix(c, vec3(0.24, 0.22, 0.18), 0.4 * dirt); /* dust and moss lie along the lower edge */ if (px < 0.02 && (vSelf.z == ${WIRED[0]}.0 || vSelf.z == ${WIRED[1]}.0) && vObjN.y > 0.3) { vec2 m = vec2(vObj.z + vObj.x * 1.18, vObj.z - vObj.x * 1.18), g = abs(fract(m / 0.030) - 0.5) * 0.030, w = fwidth(m); c *= 1.0 - 0.42 * max(1.0 - smoothstep(0.0004, 0.0007 + w.x, g.x), 1.0 - smoothstep(0.0004, 0.0007 + w.y, g.y)) * sat(1.3 - px * 90.0); } /* a net of wire lies in the glass */ pane(c, rough, flag, glow, vSelf.y, true); if (glow > 0.0) c *= (1.0 - 0.45 * dirt) * below(vObj, vSelf.x); }
  else if (kind == 22) { // clear glass over a shaft 0.8 m deep: painted sides, a dark room below. Where the look goes is reckoned out, there is no shaft
    vec3 d = normalize(vObj - vEye); vec2 t2 = (vHalf - sign(d.xz) * vObj.xz) / (abs(d.xz) + 1e-4); float tw = min(t2.x, t2.y), tb = 0.8 / max(-d.y, 1e-3), dep = min(tw, tb) * max(-d.y, 0.0); vec3 h = vObj + d * min(tw, tb);
    bool wall = tw < tb; float stain = vnoise(vec2(h.x + h.z, h.y) * 5.0 + vSelf.x * 30.0); c = wall ? vec3(0.42, 0.40, 0.35) * (0.75 + 0.4 * stain) * exp(-1.6 * dep) : vec3(0.09, 0.075, 0.06) * (0.7 + 0.6 * vnoise(h.xz * 4.0 + vSelf.x * 9.0)); vec3 dust = vec3(0.30, 0.28, 0.24); float dim = 0.10 + 0.22 * smoothstep(0.4, 0.9, n1) + 0.35 * sat(1.0 - 14.0 * min(vHalf.x - abs(vObj.x), vHalf.y - abs(vObj.z))); rough = 0.05;
    vec3 room = c; pane(c, rough, flag, glow, vSelf.y, false); if (glow > 0.0) c *= sat(0.30 + (wall ? 1.25 * dep : 1.1)) * (1.0 - 0.5 * dim); else c = mix(room, dust, dim); }
  else if (kind == 23) { // rolled sheets on a small roof of its own: crushed slate, laps pressed into tar, runs of dust, now and then a coat of paint
    float a = vObj.z * 1.07 + 5.0 + vSelf.x, i = floor(a / 0.93), d = a - i * 0.93, wy = fwidth(a), id = hash12(vec2(i, floor(vSelf.x * 97.0))), rag = vnoise(vec2(vObj.x * 6.0, i * 7.0 + vSelf.x * 50.0)), pick = fract(vSelf.x * 13.7), run = 0.45 * vnoise(vec2(vObj.x * 4.3 + vSelf.x * 40.0, vObj.z * 0.35)) + 0.55 * mix(0.5, vnoise(vec2(vObj.x * 19.0 + vSelf.x * 70.0 + 0.4 * n1, a * 0.9)), sat(1.5 - 40.0 * px)); bool coat = pick < 0.34;
    c = coat ? vec3(0.44, 0.435, 0.42) : pick < 0.76 ? c : c * vec3(1.35, 1.12, 0.92); c *= (0.86 + 0.26 * id) * (0.92 + 0.16 * n1) * (1.0 + (coat ? 0.10 : 0.42) * (n3 - 0.5)) * (1.0 + 0.16 * (n2 - 0.5)); c *= 1.0 - 0.34 * exp(-d / (0.02 + 0.06 * rag)); c = mix(c, vec3(0.028), (coat ? 0.45 : 0.85) * bandOf(d, 0.0, 0.006 + 0.014 * rag * rag, wy)); c = mix(c, c * vec3(0.66, 0.63, 0.57), smoothstep(0.52, 0.78, run) * (0.45 + 0.55 * smoothstep(0.93, 0.1, d)) * (coat ? 0.75 : 0.45));
    vec2 g = abs(vObj.xz - vec2(0.31, -0.42) * (fract(vSelf.x * 5.3) - 0.5) * 2.0) - vec2(0.17, 0.12) * (0.7 + 0.8 * id); float m = max(g.x, g.y) + 0.02 * (n2 - 0.5), wm = max(wy, fwidth(vObj.x)), has = step(0.5, fract(vSelf.x * 23.1)); c = mix(c, vec3(0.052, 0.050, 0.047) * (0.8 + 0.5 * n3), has * clamp(0.5 - m / wm, 0.0, 1.0) * 0.9); c = mix(c, vec3(0.03), has * bandOf(m, -0.012, 0.014, wm) * 0.8); rough = 0.94; }
  else if (kind == ${KIND.LEAF}) { flag = ${FLAG.FOLIAGE}.0; glow = aux; c *= 0.8 + 0.4 * n1; rough = 0.55; }
  else if (kind == ${KIND.WOOD}) { float g = vnoise3(q * vec3(38.0, 5.0, 5.0) + n1 * 2.0) * 0.6 + vnoise3(q * vec3(5.0, 38.0, 38.0)) * 0.4; c *= 0.78 + 0.44 * mix(0.5, g, fine); rough = sat(rough + 0.2 * (g - 0.5)); }
  else if (kind == ${KIND.METAL}) { c *= (0.86 + 0.26 * n1) * (1.0 + 0.14 * (n3 - 0.5)); rough = sat(rough * (0.8 + 0.5 * n1) + 0.14 * (n2 - 0.5) * fine); }
  else if (kind == ${KIND.FABRIC}) { float w = sin(vObj.x * 900.0) * sin(vObj.y * 900.0); c *= 0.86 + 0.22 * n1 + 0.10 * w * sat(1.0 - px * 900.0); rough = 0.92; }
  else if (kind == ${KIND.CONCRETE}) { c *= 0.80 + 0.26 * n1 + 0.16 * (n2 - 0.5) * fine + 0.10 * (n3 - 0.5); c *= 1.0 - 0.22 * sat(1.0 - up) * smoothstep(0.35, 0.8, vnoise(vec2(q.x * 6.0 + q.z * 6.0, q.y * 0.7))); rough = 0.93; }
  else if (kind == ${KIND.INTERIOR}) ao = 0.24;
  else if (kind == ${KIND.LIGHT}) { glow = aux * 24.0; rough = 0.3; }
  else if (kind >= 0) { c *= (0.93 + 0.14 * n1) * (1.0 + 0.10 * (n3 - 0.5)); rough = sat(rough + 0.12 * (n1 - 0.5)); }
  if (kind != 21 && kind != 22) { float dust = up * up * (0.10 + 0.22 * smoothstep(0.35, 0.75, n1)); c = mix(c, vec3(0.20, 0.185, 0.16), dust * (1.0 - metal)); if (flag == 0.0) under(c, glow, vSelf.y, N.y); }
  writeG(c, N, rough, metal, flag, glow, ao);
}`;
const SHADOW_FRAG = 'flat in float vFade; out vec4 o; void main() { o = vec4(1.0); }';

// All models side by side in one buffer, as merge() makes it, but in portions, a few models a picture, and sent to the graphics card a little at a time.
async function pour(engine, list, breathe) {
  const names = Object.keys(list[0].attributes), corners = g => g.attributes[names[0]].count, start = new Uint32Array(list.length), count = new Uint32Array(list.length); let nv = 0, ni = 0, v = 0; list.forEach((g, i) => { start[i] = ni; ni += count[i] = g.index.count; nv += corners(g); });
  const geo = new THREE.BufferGeometry(), index = new (nv <= 65535 ? Uint16Array : Uint32Array)(ni), parts = names.map(k => { const a = list[0].attributes[k]; return { k, a, array: new a.array.constructor(nv * a.itemSize) }; }), T = trickle(engine), sent = [];
  for (const [i, g] of list.entries()) { for (const { k, a, array } of parts) array.set(g.attributes[k].array, v * a.itemSize); const src = g.index.array, d = start[i]; for (let j = 0; j < src.length; j++) index[d + j] = src[j] + v; v += corners(g); await breathe(); }
  for (const { k, a, array } of parts) { const [b, there] = T.buffer(array, { size: a.itemSize, normalized: a.normalized }); if (a.gpuType) b.gpuType = a.gpuType; geo.setAttribute(k, b); sent.push(there); } const [b, there] = T.buffer(index, { index: true }); geo.setIndex(b); await Promise.all([...sent, there]); return { geo, start, count };
}

export class Near {
  constructor(engine, table) { this.engine = engine; this.table = table; this.n = 0; this.C = this.D = new Float32Array(0); this.picked = -1; }
  // Built by the helpers once the first picture stands. Nothing is drawn before its programs are ready. breathe: lets the next picture through, see pace() in ../roofs.js.
  async build(F = null, breathe = null) {
    F ??= await furnitureFor({ things: KINDS.map(k => k.name) }); await breathe?.(); const geos = [], L = this.L = KINDS.map(() => null), names = ['position', 'normal', 'aCol', 'aMat', 'aUv'], tidy = g => { for (const k of Object.keys(g.attributes)) if (!names.includes(k)) g.deleteAttribute(k); return g; };
    for (const [i, K] of KINDS.entries()) { const l = F.things[K.name].lods; L[i] = l.slice(0, 3).map((q, j) => { geos.push(tidy(q.glass ? merge([tidy(q.geo), tidy(q.glass)]).geo : q.geo)); return { part: geos.length - 1, far: j === Math.min(2, l.length - 1) ? 1e9 : q.far }; }); const mid = MID(K); let r = 0; for (const q of l) { q.geo.computeBoundingBox(); const b = q.geo.boundingBox; r = Math.max(r, Math.hypot(Math.max(-b.min.x, b.max.x), Math.max(mid - b.min.y, b.max.y - mid), Math.max(-b.min.z, b.max.z))); } K.ball = r + (K.hung ? 0.3 * K.h : 0); /* washing swings */ await breathe?.(); }
    this.far = new Float32Array(KINDS.length * 2); L.forEach((l, i) => { this.far[i * 2] = l[0].far; this.far[i * 2 + 1] = l[1]?.far ?? 1e9; }); this.parts = new Int32Array(KINDS.length * 3); L.forEach((l, i) => { for (let j = 0; j < 3; j++) this.parts[i * 3 + j] = l[Math.min(j, l.length - 1)].part; });
    const e = this.engine, G = breathe ? await pour(e, geos, breathe) : merge(geos); await breathe?.(); const mat = gMaterial({ name: 'asset-roofs', vert: VERT, frag: FRAG, shadowFrag: SHADOW_FRAG, side: 2, uniforms: { tList: { value: null }, tDecal: { value: decalTexture() }, ...this.table.own } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader; this.tris = G.geo.index.count / 3; for (const m of [mat.main, mat.shadow]) { await breathe?.(true); await linked(e.r, m); }
    this.view = new Group(e, e.opaque, G.geo, mat.main, G, { name: 'asset-roofs' }); this.casts = [0, 1].map(i => new Group(e, e.casters, G.geo, mat.shadow, G, { name: 'asset-roofs-near-shadow' + i })); if (!breathe) release(G.geo); this.mat = mat; return this;
  }
  // The things that may be near enough while the camera stays within `play` metres of here: number in the table, kind, middle, radius, height above the middle, size.
  gather(blocks, eye, zoom, play) {
    const fine = this.table.own.uReach.value, W = 8, top = 300 * fine / zoom + play; let n = 0, C = this.C;
    for (const { ball: q, A, n: all, n0, row, row1 } of blocks) {
      const u = q[0] - eye.x, v = q[1] - eye.y, w = q[2] - eye.z; if (Math.sqrt(u * u + v * v + w * w) - q[3] > top) continue; if ((n + all) * W > C.length) { const D = new Float32Array(Math.max(4096, (n + all) * W * 2)); D.set(C); C = D; }
      for (let i = row < 0 ? n0 : 0, end = row1 < 0 ? n0 : all; i < end; i++) {
        const o = i * THING, K = KINDS[A[o + 4]], sy = A[o + 6], x = A[o], y = A[o + 1] + MID(K) * sy, z = A[o + 2], reach = K.reach * fine, most = reach / zoom + play, dx = x - eye.x, dy = y - eye.y, dz = z - eye.z; if (dx * dx + dy * dy + dz * dz > most * most) continue;
        const p = n++ * W; C[p] = i < n0 ? row * WIDE + i : row1 * WIDE + i - n0; C[p + 1] = A[o + 4]; C[p + 2] = x; C[p + 3] = y; C[p + 4] = z; C[p + 5] = K.ball * Math.max(A[o + 5], sy, A[o + 7]) + Math.abs(MID(K) * sy * Math.sin(A[o + 11])) + 0.05; /* leaning on a slope */ C[p + 6] = reach;
      }
    }
    this.C = C; this.n = n; if (this.D.length < n) this.D = new Float32Array(C.length / W); this.picked = -1;
  }
  // How far each of them is now, once a picture for all its cameras.
  pick(eye, zoom, frame) { if (this.picked === frame) return; this.picked = frame; const { C, D, n } = this; for (let i = 0, p = 0; i < n; i++, p += 8) { const dx = C[p + 2] - eye.x, dy = C[p + 3] - eye.y, dz = C[p + 4] - eye.z; D[i] = Math.sqrt(dx * dx + dy * dy + dz * dz) * zoom; } }
  // mask: what lies behind walls when the camera is indoors.
  main(mask) {
    const G = this.view, { C, D, n, far, parts } = this; G.begin();
    for (let i = 0, p = 0; i < n; i++, p += 8) {
      const d = D[i], R = C[p + 6]; if (d >= R) continue; const x = C[p + 2], y = C[p + 3], z = C[p + 4], r = C[p + 5]; if (outside(x, y, z, r) || mask?.hides(x, y, z, r)) continue;
      const k = C[p + 1], f0 = far[k * 2], f1 = far[k * 2 + 1], l = d < f0 ? 0 : d < f1 ? 1 : 2, q = parts[k * 3 + l], near = (R - d) / (R * BAND); if (near < 1) { G.put(q, C[p], Math.max(0.001, near)); continue; } // its far form fills the gaps, in the same pixels
      const F = l === 0 ? f0 : l === 1 ? f1 : 1e9, t = (F - d) / (F * BAND); if (t >= 1) G.put(q, C[p], 1); else { const f = Math.max(0.001, t); G.put(q, C[p], f); G.put(parts[k * 3 + l + 1], C[p], -f); }
    } G.end();
  }
  // The inner two shadows. least: what is smaller than two dots of the shadow picture casts nothing. In the second one a dot is as large as what the finest model has more than the next.
  shadow(c, least) { const G = this.casts[c], { C, D, n, far, parts } = this; G.begin(); for (let i = 0, p = 0; i < n; i++, p += 8) { const d = D[i], R = C[p + 6], r = C[p + 5]; if (R - d <= R * BAND * 0.5 || r < least || outside(C[p + 2], C[p + 3], C[p + 4], r)) continue; const k = C[p + 1]; G.put(parts[k * 3 + (d >= far[k * 2 + 1] ? 2 : c || d >= far[k * 2] ? 1 : 0)], C[p], 1); } G.end(); }
  hide() { for (const g of this.casts ?? []) g.visible = false; }
}
