import * as THREE from 'three';
import { compiled } from '../../../../engine/common.js';
import { gMaterial } from '../../../../engine/materials.js';
import { dateOf } from '../../../../life/calendar.js';
import { B } from '../../folk/rig.js';
import { BONES, RINGS, gear } from './gear.js';
import { CRADLE, FLOOR, GG, HAND, NODES, RC, TL, cable, handRope } from './plan.js';
import { Rods } from './rods.js';

// Who works on the Golden Gate Bridge: two ironworkers who walk on a main cable beside the south tower, a hand on each of its ropes and a safety line hooked to each, and somebody with a roller on the platform that hangs from the tower. They are people of the city's crowd (../../folk) with what gear.js makes over their clothes.
//   by rule        on working days from seven to three, for whoever looks closely (index.js); which cable it is changes from day to day, where they are on it follows from the clock
//   in a film      crew(sf, o, clock): who is where at which second, whatever the hour
const MAX = 3, NB = BONES.length, WALK = [[-1, 1], [1, 1], [-1, -1], [1, -1]], PACE = 0.5; // WALK: the four cables beside the tower: 1 to the main span, 1 east
const VERT = /* glsl */`
in vec3 position, normal; in vec4 aW; uniform vec4 uNow[${MAX * NB * 3}], uWas[${MAX * NB * 3}], uCol[${MAX * 5}];
#ifndef SHADOW
out vec4 vC;
#endif
void main() {
  int o = gl_InstanceID * ${NB * 3}, a = o + int(aW.x + 0.5) * 3, b = o + int(aW.y + 0.5) * 3; vec4 p = vec4(position, 1.0), r0 = mix(uNow[a], uNow[b], aW.z), r1 = mix(uNow[a + 1], uNow[b + 1], aW.z), r2 = mix(uNow[a + 2], uNow[b + 2], aW.z); vec3 w = vec3(dot(r0, p), dot(r1, p), dot(r2, p)), q = w;
#ifndef SHADOW
  vC = uCol[gl_InstanceID * 5 + int(aW.w + 0.5)]; q = vec3(dot(mix(uWas[a], uWas[b], aW.z), p), dot(mix(uWas[a + 1], uWas[b + 1], aW.z), p), dot(mix(uWas[a + 2], uWas[b + 2], aW.z), p));
#endif
  emit(w, q, normalize(vec3(dot(r0.xyz, normal), dot(r1.xyz, normal), dot(r2.xyz, normal))));
}`;
const FRAG = /* glsl */`in vec4 vC; void main() { writeG(vC.rgb, normalize(vN), vC.a, 0.0, 0.0, 0.0, 1.0); }`;
export const worn = uniforms => gMaterial({ name: 'gg-gear', vert: VERT, frag: FRAG, uniforms, side: THREE.DoubleSide });
const lin = (h, a) => new THREE.Vector4(...[16, 8, 0].map(b => { const c = (h >> b & 255) / 255; return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), a);
// helmet, straps, bags, what is dark, metal
const WEAR = [[0xe9e6dc, 0xd9a91e, 0x7a5a3a], [0xe2b21c, 0x23262b, 0x5d4a35], [0xdfddd4, 0x2b2f36, 0x4a4f55]].map(([a, b, c]) => [lin(a, 0.3), lin(b, 0.75), lin(c, 0.8), lin(0x1c1b1a, 0.9), lin(0x8f9094, 0.35)]);
const WHO = ['Male_Adult_13', 'Female_Adult_13', 'Wood_Male_01'];
// The way along the top of a cable, from the tower outwards. side: 1 to the main span, east: 1 or -1
export const way = (side, east, from = 8.2, to = 69) => { const S = [side * from, ...NODES.map(n => n[0]).filter(s => s * side > from && s * side < to), side * to].sort((a, b) => side * (a - b)); return S.map(s => { const k = (cable(s + side * 0.01) - cable(s)) / 0.01; return [GG.X(s, east * TL), cable(s) + RC * Math.hypot(1, k), GG.Z(s, east * TL)]; }); };

export class Crew {
  constructor(sf) {
    const e = this.e = sf.engine, D = gear(), g = this.g = new THREE.InstancedBufferGeometry(), n = D.C.length, w = new Float32Array(n * 4); this.sf = sf; for (let i = 0; i < n; i++) w.set([D.W[i * 3], D.W[i * 3 + 1], D.W[i * 3 + 2], D.C[i]], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setIndex(new THREE.BufferAttribute(D.I, 1)); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const rows = k => Array.from({ length: k }, () => new THREE.Vector4()), u = this.u = { uNow: { value: rows(MAX * NB * 3) }, uWas: { value: rows(MAX * NB * 3) }, uCol: { value: rows(MAX * 5) } }; this.mat = worn(u);
    const put = (mat, scene) => { const o = new THREE.Mesh(g, mat); o.name = 'bridge gear'; o.matrixAutoUpdate = o.frustumCulled = o.visible = false; o.moves = true; scene.add(o); return o; }; this.main_ = put(this.mat.main, e.opaque); this.cast = put(this.mat.shadow, e.casters);
    const m = this.m = 2 * 2 * 6 + 6; this.ropes = new Rods(e, 'bridge safety lines', { A: new Float32Array(m * 4), B: new Float32Array(m * 4), K: new Uint32Array(m).fill(0xff2a9dc9), n: m }, 0); for (const o of [this.ropes.main, this.ropes.cast, this.ropes.rib]) { o.frustumCulled = false; o.moves = true; }
    this.men = []; this.job = null; this.film = null; this.ready = compiled(e.r, this.mat.main, this.mat.shadow);
  }
  get crowd() { return this.sf.dress?.people ?? this.sf.crowd ?? null; }
  // What is to be seen now: { walk: [side, east], at: how many metres of their way the first has behind them at this moment, paint }, or null
  rule() { const { sf } = this, h = sf.time, d = Math.floor(sf.day ?? 179); if (!(h >= 7 && h < 15) || dateOf(d).off) return null; return { key: `day ${d}`, walk: WALK[d % 4], at: ((h - 7) * 3600 * PACE) % 120, paint: true }; }
  quit() { for (const p of this.men) this.crowd?.remove(p); this.men = []; this.key = null; this.g.instanceCount = 0; this.main_.visible = this.cast.visible = false; this.ropes.show = 0; this.ropes.update(this.e.camera.position, 1); }
  make(o) {
    const C = this.crowd, path = way(...o.walk), P = GG; this.key = o.key; this.on = o; const two = [0, 1].map(i => C.addWalker({ variant: WHO[i], path, ground: null, half: 0.03, lane: 0, speedScale: PACE, pause: 0.5, seed: 41 + i * 6, startAt: Math.max(0, o.at - i * (o.gap ?? 5.2)) })); this.men = two; for (const p of two) p.w.st.speed = PACE;
    if (o.paint) { const s = CRADLE.s + 0.06, t = CRADLE.t[0] + 1.9; this.men.push(C.addStanding({ variant: WHO[2], clip: 'idle', x: P.X(s, t), y: FLOOR, z: P.Z(s, t), heading: Math.atan2(-P.ux, -P.uz), ground: null, seed: 77 })); }
    this.men.forEach((p, i) => WEAR[i].forEach((c, k) => this.u.uCol.value[i * 5 + k].copy(c))); this.g.instanceCount = this.men.length; this.jump = true;
  }
  // Before the shadows of a picture are drawn: everybody's bones are where the crowd has just put them.
  flush(near) {
    const C = this.crowd, o = C && near ? this.film ?? this.rule() : null; if (!o) { if (this.men.length) this.quit(); return; } if (this.key !== o.key) { if (this.men.length) this.quit(); this.make(o); return; } // they are drawn from the next picture on, once the crowd has moved them
    const { uNow: { value: N }, uWas: { value: O } } = this.u, fresh = this.jump || this.e.first, base = C.A.by.Male_Adult_13.it.bind; this.men.forEach((p, i) => { const { M, o: q } = C.draw.pose(p), it = p.v.it, thin = it.sex === 'f' ? 0.86 : 1; BONES.forEach((n, j) => { const b = B[n], k = q + b * 12, r = (i * NB + j) * 3, s = j ? thin : 1.03, y = [0, 1, 2].map(c => it.bind[b * 3 + c]), z = [0, 1, 2].map(c => base[b * 3 + c]); for (let c = 0; c < 3; c++) { const l = k + c * 4, v = N[r + c]; if (!fresh) O[r + c].copy(v); v.set(M[l] * s, M[l + 1], M[l + 2] * s, M[l + 3] + M[l] * (y[0] - s * z[0]) + M[l + 1] * (y[1] - z[1]) + M[l + 2] * (y[2] - s * z[2])); if (fresh) O[r + c].copy(v); } }); });
    this.main_.visible = this.cast.visible = true; this.jump = false; this.lines();
  }
  // The safety lines: from the belt to the hand ropes, hooked in a little behind; the painter's goes up to the frame.
  lines() {
    const { geos: [g], box } = this.ropes, a = g.attributes.iA, b = g.attributes.iB, A = a.array, Z = b.array, N = this.u.uNow.value, spot = (i, j, [x, y, z]) => [0, 1, 2].map(c => { const v = N[(i * NB + j) * 3 + c]; return v.x * x + v.y * y + v.z * z + v.w; }); let n = 0; const seg = (p, q, r = 0.0075) => { A.set([...p, r], n * 4); Z.set([...q, 0], n * 4); n++; }, sag = (p, q, d, k) => { let was = p; for (let i = 1; i <= k; i++) { const u = i / k, at = p.map((v, c) => v + (q[c] - v) * u); at[1] -= 4 * d * u * (1 - u); seg(was, at); was = at; } };
    const [side, east] = this.on.walk; this.men.forEach((p, i) => { if (i < 2) { const s = (p.x - GG.x) * GG.ux + (p.z - GG.z) * GG.uz, back = Math.sign(s) * -0.5; for (const f of [1, -1]) { const h = s + back * (f > 0 ? 1 : 1.5), hook = [GG.X(h, east * TL + f * HAND.side), cable(h) + handRope(h), GG.Z(h, east * TL + f * HAND.side)], L = spot(i, 3, RINGS[0]), R = spot(i, 3, RINGS[1]), d = v => Math.hypot(v[0] - hook[0], v[2] - hook[2]), from = (d(L) < d(R)) === (f > 0) ? L : R; sag(from, hook, 0.2, 6); } } else { const from = spot(i, 1, [0, 1.40, -0.165]); sag(from, [GG.X(CRADLE.s - 0.32, CRADLE.t[0] + 1.2), FLOOR + 4.2, GG.Z(CRADLE.s - 0.32, CRADLE.t[0] + 1.2)], 0.06, 6); } }); void side;
    while (n < this.m) seg([0, -900, 0], [0, -900, 0]); a.needsUpdate = b.needsUpdate = true; for (let c = 0; c < 3; c++) { box[0][c] = Math.min(...this.men.map(p => [p.x, p.y, p.z][c])) - 2; box[1][c] = Math.max(...this.men.map(p => [p.x, p.y, p.z][c])) + 2; } this.ropes.rm = 0.0075;
  }
  main(p, k) { this.ropes.show = this.main_.visible ? 1 : 0; this.ropes.update(p, k); }
}

// For a film (src/app/film/cast.js). o: { from, to: between which of its seconds they are there; t: a second, down: how many metres from the tower's middle the first of the two is then; walk: which cable, [1 to the main span or -1, 1 east or -1 west] }. clock: { world(t), when(w) } turns seconds of the film into those of the city and back
export async function crew(sf, o, { world, when }) {
  await sf.bridge.ready(); const c = await sf.bridge.crew(), { from = 0, to = 1e9, t = from, down = 20, walk = [-1, 1], gap = 5.2 } = o, at = w => Math.max(0, down - 8.2 + PACE * (w - world(t))); let last = null;
  return { it: c, frame: () => null, leave() { c.film = null; c.flush(false); }, set(w) { const s = when(w); if (s < from || s > to) { c.film = null; last = null; return; } c.film = { key: 'film', walk, gap, at: at(w), paint: true }; if (c.key === 'film') c.men.slice(0, 2).forEach((p, i) => { p.startAt = Math.max(0, at(w) - i * gap); if (last === null || w < last - 0.01 || w > last + 1) p.w.start(p.startAt); }); last = w; } };
}
