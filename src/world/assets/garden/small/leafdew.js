// Dew on the leaves of the hydrangeas nearest to the lens: hanging from their teeth, in the furrows along their veins and in small drops all over their upper side; and now and then one slides down a leaf and falls. What a drop looks like and what one sees in it is in ./water.js, where the drops sit on each of the four leaves in ./drops.js, the leaves themselves come from ./foliage.js.
//   const d = await openLeafDew(engine, foliage, blooms, dew, sf)
// Every leaf of a sort has the same places for drops, but by its own chance number only some of them are taken, by drops of its own sizes: more where the leaf lies flat under the open sky. They are drawn from the same rows of numbers as the leaves, so nothing is counted or sent a second time.
import * as THREE from 'three';
import { compiled } from '../../../../engine/common.js';
import { WIND } from '../../../foliage.js';
import { lens, nearer } from '../veg.js';
import { GATHER, LANE, LEAFY, SLIDER, TIP } from './drops.js';
import { lost } from './dew.js';
import { BEND, NET, SHEET, SWUNG } from './foliage.js';
import { FOOT, LEAN, PIC, SORTS } from './leaf.js';
import { drop } from './part.js';
import { BALLS, SITS, pool, round, water } from './water.js';

const { max, min, hypot, tan, PI } = Math, F = x => x.toFixed(5), LEAST = 0.45, PATCH = 3, MORE = 1.3; // pixels of radius below which a drop is left out, and below which it throws no light of its own; the largest a drop can be on one leaf, as a share of its size on a middling one

// Where a drop is at a second. On a leaf that hangs down one drop on the midrib grows until it is too heavy, slides down in three starts, takes up those in its way, joins the one at the tip, and both together fall. Then all of it begins again, on every leaf at another time.
// aC: corner of the box round a drop; aD: its place on the leaf, radius, chance number; aE: the way its tooth points; aSort: what it is (./drops.js); the rest as in ./foliage.js. dSpot: place on the leaf, lengths of the leaf to a radius. dSkin.x: hue. dMore: millimetres in one length of the leaf, chance numbers of the leaf and its bush
const LETGO = 6, DOWN = 2.45, FALLS = 3.3, GONE = 3.9; // seconds of a turn before it slides; then, from there on, when it arrives at the tip, when both fall and when they are out of sight
const ROOT = /* glsl */`
in vec4 aC, aD, iX, iY, iZ, iA, iB, iC; in vec2 aE; in float aSort; uniform vec3 uNear; uniform float uReach, uSort; flat out vec3 dMore; ${SITS}${WIND}${BEND}${SWUNG}
const float LEAN[${SORTS}] = float[${SORTS}](${LEAN.map(F).join(', ')});
vec3 way(vec3 p) { return vec3(dot(iX.xyz, p), dot(iY.xyz, p), dot(iZ.xyz, p)); }
vec3 bent(float x, float v, float z) { return bend(x, v, z, iA.x, iA.y, iA.z); }
vec3 lies(float x, float v, float z, float t) { vec3 rel = way(bent(x, v, z)) + vec3(iX.w, iY.w, iZ.w); return rel + swung(rel, v, t); }
float midrib(float v) { float s = (v - ${F(FOOT)}) / ${F(1 - FOOT)}; return LEAN[int(uSort + 0.5)] * s * s * (1.6 - 0.6 * s) + 0.004 * sin(s * 7.0 + uSort * 2.0); }
float slid(float u) { return 0.22 * smoothstep(0.0, 0.5, u) + 0.33 * smoothstep(0.9, 1.5, u) + 0.45 * smoothstep(2.0, ${F(DOWN)}, u); }
// x, v: on the leaf; a: radius; stir: how its shape trembles or stretches; free: it falls
struct Drop { vec3 p; float x, v, a, stir; bool free; };
Drop dropAt(float t) {
  Drop d; d.x = aD.x; d.v = aD.y; d.stir = 0.0; d.free = false; float ch = fract(aD.w * 7.0 + iA.z * 31.7), h = fract(iA.z * 3.77), T = 70.0 + 90.0 * h, u = fract(t / T + h * 7.3) * T - ${F(LETGO)}, tip = 0.00120 * (0.9 + 0.2 * h), one = 0.00140 * (0.9 + 0.2 * fract(h * 5.1)), both = pow(tip * tip * tip + one * one * one, 1.0 / 3.0), end = 0.985;
  bool slides = uWet.x < 3e-7 && fract(iA.z * 23.1) < 0.75 && normalize(way(bent(0.0, 0.80, 0.0) - bent(0.0, 0.70, 0.0))).y < -0.22; d.a = aD.z * (0.7 + ${F(MORE - 0.7)} * fract(ch * 17.3));
  if (aSort > ${F(SLIDER - 0.5)}) {
    d.a = 0.8 * one; if (slides) { if (u < ${F(DOWN)}) { float k = slid(u); d.v = mix(aD.y, end, k); d.x = midrib(d.v); d.a = one * (0.9 + 0.1 * k); d.stir = (slid(u + 0.02) - slid(u - 0.02)) / 0.04; } else if (u < ${F(FALLS)}) d.a = 0.0; else if (u < ${F(GONE)}) { float s = u - ${F(FALLS)}; d.free = true; d.a = 0.96 * both; d.p = lies(midrib(end), end, 0.0, t - s) - vec3(0.0, 0.62 * both + 4.905 * s * s, 0.0); return d; } else d.a = 0.9 * one * pow(sat((u - 8.0) / (T - ${F(LETGO + 16)})), 0.33); }
  } else if (aSort > ${F(TIP - 0.5)}) {
    d.a = tip; if (slides && u > ${F(DOWN)}) { float s = u - ${F(DOWN)}; d.a = u < ${F(FALLS)} ? mix(tip, both, smoothstep(0.0, 0.06, s)) : tip * mix(0.45, 1.0, smoothstep(${F(FALLS)}, T - ${F(LETGO + 2)}, u)); if (u < ${F(FALLS)}) d.stir = 0.16 * exp(-5.0 * s) * sin(113.0 * s); }
  } else if (aSort > ${F(LANE - 0.5)} && aSort < ${F(LANE + 0.5)} && slides && u > 0.0 && slid(u) * (end - ${F(GATHER)}) > d.v - ${F(GATHER)}) d.a *= u > ${F(DOWN)} ? smoothstep(10.0, 0.6 * T, u) : 0.0;
  d.p = lies(d.x, d.v, aSort > ${F(LANE + 0.5)} && aSort < ${F(SLIDER - 0.5)} ? 0.0 : 0.0011, t); return d;
}
vec3 corner() { return aC.xyz; } vec3 before() { return dropAt(uPrevTime).p; }
bool drop() {
  Drop d = dropAt(uTime); vec3 P = d.p; float ch = fract(aD.w * 7.0 + iA.z * 31.7), hang = 0.0, low = 0.24, far = distance(P, uEye), a = sqrt(max(d.a * d.a - uWet.x * (0.55 + 0.9 * fract(ch * 7.3)), 0.0)); bool tooth = aSort > ${F(LANE + 0.5)} && aSort < ${F(SLIDER - 0.5)};
  a *= (1.0 - smoothstep(uNear.x, uNear.y, far)) * (1.0 - smoothstep(0.75, 1.0, far * uReach)); if (uWet.w > 0.0) a *= smoothstep(0.30, 0.60, far * uWet.w); // they go where the leaf gives way to the garden's own, or dissolves before the lens
  if (a < max(uWet.y * uWet.z * far, 1e-5)) return false; vec3 tx = bent(d.x + 0.002, d.v, 0.0) - bent(d.x - 0.002, d.v, 0.0), tv = bent(d.x, d.v + 0.002, 0.0) - bent(d.x, d.v - 0.002, 0.0), N = normalize(way(cross(tx, tv))), Y = normalize(way(tooth ? tx * aE.x + tv * aE.y : tv));
  if (aSort < ${F(TIP - 0.5)} && ch > (tooth ? 0.35 + 0.65 * fract(iA.z * 5.7) : smoothstep(-0.05, 0.50, N.y) * (0.30 + 0.70 * iB.y))) return false; if (aSort > ${F(SLIDER - 0.5)} && normalize(way(cross(vec3(1.0, 0.0, 0.0), bent(aD.x, aD.y + 0.002, 0.0) - bent(aD.x, aD.y - 0.002, 0.0)))).y < 0.15) return false; // on the upper side only
  if (d.free) { N = vec3(1.0, 0.0, 0.0); Y = vec3(0.0, -1.0, 0.0); hang = 1.0; low = 0.86; } else if (tooth) hang = 0.40 + 0.45 * min(1.0, a * a / 1.6e-6); sits(P, N, Y, a, ch, low, hang); if (tooth) dShape.y *= 1.0 + d.stir; else if (!d.free) { dForm.x += min(0.30 * d.stir, 0.25); dShape.zw += vec2(0.0, 0.25 * min(d.stir, 1.0)); } // one that slides is longer than wide and leans forward
  dMore = vec3(length(vec3(iX.y, iY.y, iZ.y)) * 1000.0, iA.z, hash12(floor(iC.xz * 5.0) + 3.0)); dSpot = vec4(d.x, d.v, a * 1000.0 / dMore.x, 0.0); dSkin = vec4(iA.w, 0.0, iB.y * (0.62 + 0.38 * min(1.0, d.v * 2.5)), hang > 0.0 ? 1.0 : 0.0); return true; }
`;
const LEAF = /* glsl */`uniform highp sampler2DArray tLeaf; uniform float uLayer; flat in vec3 dMore; ${SHEET}
vec4 net(vec2 q, float px) { return bared(textureLod(tLeaf, vec3(q.x / ${F(PIC.wide)} + 0.5, q.y, uLayer), max(0.0, log2(px * ${F(PIC.h)} / dMore.x))) * vec4(${F(PIC.near)}, ${F(PIC.thick)}, ${F(PIC.far)}, ${F(PIC.rim)}) * dMore.x); }
vec3 ground(vec2 q, float px) { vec2 Q = dSpot.xy + q * dSpot.z; return sheet(Q, net(Q, px), dMore.x, px, dSkin.x, dMore.y, dMore.z, true).c; }
bool covers(vec2 q) { vec2 Q = dSpot.xy + q * dSpot.z; float s = (Q.y - ${F(FOOT)}) / ${F(1 - FOOT)}; return s > 0.0 && s < 1.0 && abs(Q.x) < 0.28 * pow(max(sin(PI * pow(s, 0.8)), 0.0), 0.9); }
vec3 behind(vec3 c) { return c * vec3(2.1, 2.15, 0.9) * 0.22 * (0.35 - 0.75 * sunL.z); }
vec3 beside() { return vec3(0.050, 0.100, 0.024); }
float daylight(float ao, float corner) { return min(5.0 * ao * corner, 1.35); } vec3 passed(vec3 c) { return c * vec3(0.36, 0.42, 0.23); } // as the light pass does it for leaves
float soft() { return 1.0; }
`;

// Boxes round all drops of a leaf in one mesh, the largest first, and the flat pieces that carry their light
export function boxes(D) {
  const n = D.length / LEAFY, C = new Int8Array(n * 32), P = new Float32Array(n * 32), E = new Int8Array(n * 16), S = new Uint8Array(n * 8), I = new Uint16Array(n * 36), Q = new Uint16Array(n * 6), side = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
  for (let i = 0; i < n; i++) { const d = D.subarray(i * LEAFY, (i + 1) * LEAFY); for (let k = 0; k < 8; k++) { const o = (i * 8 + k) * 4; C.set([k & 1 ? 127 : -127, k & 2 ? 127 : -127, k & 4 ? 127 : 0, 0], o); P.set(d.subarray(0, 4), o); E.set([Math.round(d[4] * 127), Math.round(d[5] * 127)], o / 2); S[o / 4] = d[6]; } side.forEach(([a, b, c, e], k) => I.set([a, c, b, a, e, c].map(x => x + i * 8), i * 36 + k * 6)); Q.set([0, 1, 3, 0, 3, 2].map(x => x + i * 8), i * 6); }
  return { C, P, E, S, I, Q };
}
export class LeafDew {
  constructor(engine, foliage, blooms, sf) { this.engine = engine; this.foliage = foliage; this.blooms = blooms; this.sf = sf; this.on = false; this.moves = true; this.all = []; this.near = []; }
  async open(glow, noise) {
    const e = this.engine, L = this.foliage, u = this.u = { ...pool(e, glow), uView: L.u.uClip, uViewNow: L.u.uNow, uViewWas: L.u.uWas, uAt: L.u.uAt, tLeaf: L.u.tLeaf, uLayer: L.u.uLayer, uNear: nearer, uReach: { value: 1 }, uSort: { value: 0 } }, { body, look, patch } = water(e, { name: 'leaf-dew', root: ROOT, ground: LEAF, uniforms: u, noise }), ball = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.sizes = L.beads.map(D => Float32Array.from({ length: D.length / LEAFY }, (_, i) => D[i * LEAFY + 2] * MORE)); await compiled(e.r, body.main, look, patch);
    L.beads.forEach((D, c) => { const M = boxes(D), own = { aC: new THREE.BufferAttribute(M.C, 4, true), aD: new THREE.BufferAttribute(M.P, 4), aE: new THREE.BufferAttribute(M.E, 2, true), aSort: new THREE.BufferAttribute(M.S, 1) }, ix = [new THREE.BufferAttribute(M.I, 1), new THREE.BufferAttribute(M.Q, 1)]; for (const level of [0, 1]) { const heap = L.views[level][c]; for (const [mat, scene, part, order] of [[body.main, e.opaque, 0, 0], [patch, e.forward, 1, -20], [look, e.forward, 0, -10]]) {
      const g = new THREE.InstancedBufferGeometry(); for (const k in own) g.setAttribute(k, own[k]); for (const k of ['iX', 'iY', 'iZ', 'iA', 'iB', 'iC']) g.setAttribute(k, heap.geo.attributes[k]); g.setIndex(ix[part]); g.boundingSphere = ball; const o = new THREE.Mesh(g, mat); Object.assign(o, { name: mat.name, matrixAutoUpdate: false, frustumCulled: false, visible: false, moves: true, renderOrder: order, onBeforeRender: (_, __, cam) => this.set(o, cam) }); o.of = { heap, c, part, look: mat === look }; scene.add(o); this.all.push(o); } } });
    (e.sets ??= []).push(this); this.on = true; return this;
  }
  // The flower heads round the lens, for what is seen of them in the drops
  balls(p) { const a = this.stood; if (!a || hypot(p.x - a[0], p.y - a[1], p.z - a[2]) > 0.05) { this.stood = [p.x, p.y, p.z]; this.near = this.blooms.round(this.stood, 1.1).slice(0, BALLS).map(([, q]) => ({ at: q.mid, r: q.r * 0.92, c: q.tint.map(x => x * 0.8) })); } return this.near; }
  set(o, cam) {
    const { u, engine: e } = this, el = cam.matrixWorld.elements, L = this.foliage, at = L.at; L.aim(cam); u.uEye.value.set(el[12] - at[0], el[13] - at[1], el[14] - at[2]); u.uLayer.value = u.uSort.value = o.of.c; u.uWet.value.set(this.gone, this.pix, o.of.part ? PATCH : LEAST, e.macro ? 0 : lens.value); u.uPix.value.set(this.pix, 0.75, 0, 0);
    if (o.of.look) u.tCorner.value = e.aoB.texture; if (o.of.look || o.of.part) round(u, this.balls(cam.position), at); o.material.uniformsNeedUpdate = true;
  }
  flush() {
    for (const o of this.all) o.visible = false; if (!this.on) return; this.gone = lost(this.sf?.time ?? 12) * 1e-6; if (this.gone > 2.1e-6) return; const cam = this.engine.camera, k = tan(cam.fov * PI / 360); this.pix = 2 * k / this.engine.h; this.u.uReach.value = min(1.6, k / tan(25 * PI / 180)) / NET;
    for (const o of this.all) { const { heap, c, part } = o.of; if (!heap.n) continue; const S = this.sizes[c], r = max(heap.r, 0.01) * this.pix * (part ? PATCH : LEAST), least = r * r + this.gone * 0.55; let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] * S[m] > least) lo = m + 1; else hi = m; } if (!lo) continue; o.visible = true; o.geometry.instanceCount = heap.n; o.geometry.setDrawRange(0, lo * (part ? 6 : 36)); }
  }
  main() {}
  shadow() {}
  leave() { drop(this.engine, this, { meshes: this.all }); this.all = []; }
}
export async function openLeafDew(engine, foliage, blooms, dew, sf) { const d = new LeafDew(engine, foliage, blooms, sf); try { return await d.open(dew.u.tGlow.value, dew.noise); } catch (err) { d.leave(); throw err; } }
