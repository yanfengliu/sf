// Dew on the flower heads nearest to the lens. What a drop looks like and what one sees in it is in ./water.js; here is where the drops sit and what they sit on.
//   const d = await openDew(engine, blooms, sf)      sf.time, the hour of the day, says how much has dried
//   d.dry(who, head, points, r, from, to)   no drops round these places of a head (metres of the city, the head at rest) from that second of the clock on: a bee sits there. They grow again after `to`, or when it is called without places
// Where the drops sit comes from ./drops.js; they ride on the petals of ./blooms.js and sway, tremble and give way with them.
// What a drop shows: the petal under it, larger than it is, with its veins; on it the sunlight that the drop has gathered (worked out beforehand, ./drops.js, glow); through its upper part and in its skin the neighbouring heads, the leaves below, the houses and trees of the street as the height map of the city knows them, the sky and the sun, everything upside down where the light went through.
import * as THREE from 'three';
import { compiled } from '../../../../engine/common.js';
import { frame } from '../../../../engine/materials.js';
import { trickle } from '../../../../engine/trickle.js';
import { BLOOM } from '../veg.js';
import { LIVE, SKIN } from './blooms.js';
import { GLOW, NUMBERS } from './drops.js';
import { FOOT, HALF, LONG } from './petal.js';
import { drop, stand } from './part.js';
import { BALLS, SITS, pool, round, water } from './water.js';

const { max, min, tan, hypot, PI } = Math, F = x => x.toFixed(5), sat = x => max(0, min(1, x)), ramp = (a, b, x) => { const t = x === a ? 1 : sat((x - a) / (b - a)); return b === Infinity ? 0 : a === -Infinity ? 1 : t * t * (3 - 2 * t); };
const HEADS = 5, FAR = 0.9, DRY = 6, PATCH = 3; // heads with dew at once; up to so many metres from a normal lens; places without drops; a drop smaller than so many pixels throws no light of its own

// How many square millimetres the drops have lost at an hour of the day (the area of a drop shrinks evenly). They grow from ten in the evening until five; from eight on the sun takes them, the small ones first, and at ten they are gone.
export const lost = hour => { const h = ((hour % 24) + 24) % 24; return h > 21.9 || h < 5 ? 2.2 * (1 - sat(((h + 2.1) % 24) / 7.1)) : 2.3 * sat((h - 7.8) / 2.1) ** 1.2; };

// dSpot: place on the petal, lengths of the petal to a radius, millimetres to the rim. dSkin: which veins, chance number of the petal
const ROOT = /* glsl */`
in vec3 position; in vec4 dP, dN, dY, dQ, dK, dB; uniform mat3 uMat, uTurn; uniform float uSize; uniform vec4 uDry[${DRY}]; ${SITS}${LIVE}
vec3 place(int i, out vec3 n) { n = dN.xyz; vec3 p = live(dP.xyz, n, dB.xyz, 1.0, dK.y, dK.x, (dQ.y - ${F(FOOT)}) / ${F(LONG)}, i); return uMat * p; }
vec3 before() { vec3 n; return place(1, n); }
vec3 corner() { return position; }
bool drop() {
  float a = sqrt(max(dP.w * dP.w - uWet.x * (0.55 + 0.9 * fract(dQ.w * 7.3)), 0.0)); vec3 n, P = place(0, n); if (a < uWet.y * uWet.z * distance(P, uEye)) return false; for (int i = 0; i < ${DRY}; i++) { vec3 q = dP.xyz - uDry[i].xyz; if (dot(q, q) < uDry[i].w) return false; }
  sits(P, normalize(uTurn * n), normalize(uMat * dY.xyz), a, dQ.w, 0.0, dY.w * 0.8); dSpot = vec4(dQ.xy, a / (dB.w * uSize), dQ.z); dSkin = vec4(dK.w, min(fract(floor(dK.z * 255.0 + 0.5) / 4.0 + 0.03) * 1.3, 1.0), dN.w, dY.w); return true; }
`;
const PETAL = /* glsl */`${BLOOM}${SKIN}
float along(vec2 Q) { return (Q.y - ${F(FOOT)}) / ${F(LONG)}; }
vec3 ground(vec2 q, float px) { vec2 Q = dSpot.xy + q * dSpot.z; return lamina(Q, clamp(along(Q), 0.02, 0.985), max(dSpot.w - length(q) * dSpot.z * uHead.y, 0.05), dSkin.x, dSkin.y, skin(Q, dSkin.x, px), sunL.z); }
bool covers(vec2 q) { vec2 Q = dSpot.xy + q * dSpot.z; float v = along(Q), f = 1.0 - min(1.0, v / 0.66); return v > 0.0 && v < 1.0 && abs(Q.x) < ${F(HALF)} * pow(max(sin(PI * min(1.0, 0.05 + 0.95 * pow(v, 0.87))), 0.0), 0.58) * (1.0 - 0.70 * f * f); }
vec3 behind(vec3 c) { return c * sqrt(c) * 0.96 * (0.12 - 0.88 * sunL.z); }
vec3 beside() { return uTint.rgb; }
float daylight(float ao, float corner) { return ao * uHead.z * corner; } vec3 passed(vec3 c) { return vec3(0.0); }
float soft() { return min(0.86 + 0.14 / max(sunL.z, 0.05), 1.7); }
`;

const _t = new THREE.Matrix4(), _v = new THREE.Matrix4(), _o = { now: null, fade: 1, material: null };
export class Dew {
  constructor(engine, blooms, sf) { this.engine = engine; this.blooms = blooms; this.sf = sf; this.on = false; this.moves = true; this.dried = new Map(); this.bare = []; this.shown = []; this.amount = 1; }
  dry(who, head = null, points = null, r = 0.004, from = -Infinity, to = Infinity) { if (head && points) this.dried.set(who, points.map(p => ({ head, at: head.into(p), r: r / head.r, from, to }))); else this.dried.delete(who); this.bare = [...this.dried.values()].flat(); }
  // The dry places of a head at a second, the widest first
  dryAt(head, t) { const L = []; for (const b of this.bare) if (b.head === head) { const k = ramp(b.from, b.from + 0.5, t) * (1 - ramp(b.to + 6, b.to + 20, t)); if (k > 0) L.push({ at: b.at, r: b.r * k }); } return L.length > DRY ? L.sort((a, b) => b.r - a.r).slice(0, DRY) : L; }
  async open(got) {
    const e = this.engine, B = this.blooms, T = trickle(e), wait = [], box = new THREE.BufferGeometry(), V = [], I = []; for (const z of [0, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) V.push(x, y, z); for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) I.push(a, c, b, a, d, c); box.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(V), 3)); box.setIndex(new THREE.BufferAttribute(Uint16Array.from(I), 1));
    const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); flat.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    this.sizes = got.beads.map(D => Float32Array.from({ length: D.length / NUMBERS }, (_, i) => D[i * NUMBERS + 3])); const names = ['dP', 'dN', 'dY', 'dQ', 'dK', 'dB'], ball = new THREE.Sphere(new THREE.Vector3(), 1e6);
    this.geo = got.beads.map(D => { const buf = new THREE.InstancedInterleavedBuffer(D, NUMBERS); return [box, flat].map(b => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setIndex(b.index); names.forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(buf, 4, i * 4))); g.boundingSphere = ball; return g; }); });
    const glow = new THREE.DataArrayTexture(got.glow, GLOW.w, GLOW.h, GLOW.n); glow.format = THREE.RedFormat; glow.type = THREE.UnsignedByteType; glow.minFilter = glow.magFilter = THREE.LinearFilter; glow.unpackAlignment = 1; glow.needsUpdate = true;
    const u = this.u = { ...B.u, ...pool(e, glow), uAt: B.u.uAt, uDry: { value: Array.from({ length: DRY }, () => new THREE.Vector4()) }, uSize: { value: 0.1 } };
    const { body, look, patch } = water(e, { name: 'dew', root: ROOT, ground: PETAL, uniforms: u, noise: this.noise = B.mat.main.uniforms.tNoise }); this.body = body; this.look = look; this.patch = patch; wait.push(compiled(e.r, body.main, body.shadow, look, patch));
    const mesh = (mat, scene, part, order = 0) => { const o = new THREE.Mesh(this.geo[0][part], mat); o.name = mat.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; o.part = part; o.renderOrder = order; o.onBeforeRender = (_, __, cam) => this.set(o, cam); scene.add(o); return o; };
    this.slots = Array.from({ length: HEADS }, () => ({ body: mesh(body.main, e.opaque, 0), patch: mesh(patch, e.forward, 1, -20), look: mesh(look, e.forward, 0, -10), cast: mesh(body.shadow, e.casters, 0) }));
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } (e.sets ??= []).push(this); this.on = true; return this;
  }
  // The heads round a head as balls, for what is seen of them in its drops
  balls(h) { return h.balls ??= this.blooms.round(h.mid, 0.75).filter(([, q]) => q !== h).slice(0, BALLS).map(([, q]) => ({ at: q.mid, r: q.r * 0.92, c: q.tint.map(x => x * 0.8) })); }
  set(o, cam) {
    const { u, engine: e } = this, s = o.now; if (!s) return; const q = s.q, h = q.h, el = cam.matrixWorld.elements; _o.now = q; _o.material = o.material; this.blooms.set(_o, cam); const at = [0, 1, 2].map(i => h.at[i] + q.sway[0][i]); u.uAt.value.set(...at); _t.makeTranslation(...at); u.uView.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(_t); u.uSize.value = h.r;
    const lens = cam.isPerspectiveCamera; u.uEye.value.set(...(lens ? [12, 13, 14] : [8, 9, 10]).map((k, i) => lens ? el[k] - at[i] : el[k] * 40)); // a camera without perspective looks from very far away
    o.geometry.instanceCount = o.material === this.body.shadow ? s.casts : o.part ? s.big : s.n; u.uWet.value.set(s.lost, lens ? s.pix : 0, o.part ? PATCH : 0.45, 0); for (let i = 0; i < DRY; i++) { const b = s.bare[i]; u.uDry.value[i].set(...(b ? [...b.at, b.r * b.r] : [0, 0, 0, 0])); }
    if (o.material === this.look) u.tCorner.value = e.aoB.texture; if (o.part || o.material === this.look) { round(u, this.balls(h), h.at); u.uPix.value.set(s.pix, e.macro ? 0 : 0.75, 0, 0); }
    if (o.material === this.body.main) { u.uViewNow.value.multiplyMatrices(u.uNow.value, _v.copy(headFrame(h)).invert()); u.uViewWas.value.multiplyMatrices(u.uWas.value, _v); }
    o.material.uniformsNeedUpdate = true;
  }
  flush() {
    if (!this.on) return; for (const s of this.slots) for (const k of ['body', 'patch', 'look']) s[k].visible = false; const dried = lost(this.sf?.time ?? this.hour ?? 12) * 1e-6; this.shown = []; if (dried > 2.1e-6 || this.amount <= 0) return; const cam = this.engine.camera, c = cam.position, k = tan(cam.fov * PI / 360), pix = 2 * k / this.engine.h;
    for (const q of this.blooms.shown) { if (this.shown.length >= HEADS) break; const d = hypot(q.h.mid[0] - c.x, q.h.mid[1] - c.y, q.h.mid[2] - c.z) - q.h.r; if (d * k / 0.466 > FAR || q.f < 0.5) continue; const gone = dried + (1 - sat(q.f * 2 - 1)) * 2.2e-6; /* they grow while their head comes */ const S = this.sizes[q.h.c], least = max(d, 0.01) * pix * 0.45; const count = r => { let lo = 0, hi = S.length; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m] * S[m] > gone * 0.55 + r * r) lo = m + 1; else hi = m; } return lo; }; this.shown.push({ q, d, pix, lost: gone, n: count(least), big: count(max(d, 0.01) * pix * PATCH), casts: count(max(0.00012, least * 2)), bare: this.dryAt(q.h, frame.uTime.value) }); }
    this.shown.forEach((s, i) => { const o = this.slots[i], g = this.geo[s.q.h.c]; for (const [k, n, part] of [['body', s.n, 0], ['look', s.n, 0], ['patch', s.big, 1]]) { const m = o[k]; m.visible = n > 0; m.now = s; m.geometry = g[part]; } });
  }
  main() {}
  shadow() { if (!this.on) return; const fine = this.engine.shadows.fine; this.slots.forEach((o, i) => { const s = this.shown[i]; o.cast.visible = !!s && !!fine && i < 2 && s.casts > 0; if (o.cast.visible) { o.cast.now = s; o.cast.geometry = this.geo[s.q.h.c][0]; } }); }
  movers(f) { void f; }
  leave() { this.shown = []; drop(this.engine, this, { meshes: (this.slots ?? []).flatMap(s => [s.body, s.patch, s.look, s.cast]), geos: this.geo?.flat(), maps: [this.u?.tGlow.value] }); }
}
// From metres round the head's own place back to its lengths: what stands between uNow (lengths of the head) and uViewNow (metres)
const _h = new THREE.Matrix4(), headFrame = h => { const m = h.M; return _h.set(m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, 0, 0, 0, 1); };
export const openDew = (engine, blooms, sf) => stand(new Dew(engine, blooms, sf), new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }), 'dew', 'dew');
