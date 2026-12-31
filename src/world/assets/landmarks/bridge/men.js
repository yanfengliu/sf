import * as THREE from 'three';
import { compiled } from '../../../../engine/common.js';
import { gMaterial } from '../../../../engine/materials.js';
import { dateOf } from '../../../../life/calendar.js';
import { B } from '../../folk/rig.js';
import { BONES, RINGS, gear } from './gear.js';
import { CAGE, GG, HAND, NODES, RC, TL, cable } from './plan.js';
import { Rods } from './rods.js';
import { CRADLES, handRope } from './work.js';

// Who works on the Golden Gate Bridge: two ironworkers who walk on a main cable beside the south tower, a hand on each of its ropes and a safety line hooked to each, a painter with a roller on each of the platforms that hang from the tower, and somebody at the lamp on top of the near leg. They are people of the city's crowd (../../folk) with what gear.js makes over their clothes.
//   by rule        on working days from seven to three, for whoever looks closely (index.js); which cable it is changes from day to day, where they are on it follows from the clock
//   in a film      crew(sf, o, clock): who is where at which second, whatever the hour
const MAX = 5, NB = BONES.length, WALK = [[-1, 1], [1, 1], [-1, -1], [1, -1]], PACE = 0.5; // WALK: the four cables beside the tower: 1 to the main span, 1 east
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
const WEAR = [[0xe9e6dc, 0xd9a91e, 0x4d3725], [0xe2b21c, 0x23262b, 0x3b2d22], [0xdfddd4, 0x2b2f36, 0x33332f]].map(([a, b, c]) => [lin(a, 0.3), lin(b, 0.75), lin(c, 0.8), lin(0x1c1b1a, 0.9), lin(0x8f9094, 0.35)]);
const WHO = ['Delivery_Male_01', 'Female_Adult_13'];
// Who stands. s, t, y: where, in the frame of the tower; all of them look north, along s. hand(time): where their right hand is, metres ahead of them, to their right and over their floor. roll: what they have in it, half the length of the roller and how far over the hand it is.
const wave = (t, T, by = 0) => { const x = (t / T + by) % 1; return x < 0.5 ? smooth(x * 2) : 1 - smooth(x * 2 - 1); }, smooth = x => x * x * (3 - 2 * x), painter = (c, by) => time => [c.wall - 0.36 - c.s, 0.12 + 0.34 * (wave(time, 13, by) - 0.5), 1.12 + 0.5 * wave(time, 2.3 + 0.2 * by, by)];
const POSTS = [
  { who: 'Male_Adult_14', s: CRADLES[0].s, t: CRADLES[0].t[0] + 1.95, y: CRADLES[0].floor, hand: painter(CRADLES[0], 0.3), roll: 0.115, wall: CRADLES[0].wall, seed: 77, line: [CRADLES[0].s - 0.48, CRADLES[0].t[0] + 1.2] },
  { who: 'Wood_Male_01', s: CRADLES[1].s, t: CRADLES[1].t[0] + 0.62, y: CRADLES[1].floor, hand: painter(CRADLES[1], 0.8), roll: 0.115, wall: CRADLES[1].wall, seed: 78, line: [CRADLES[1].s - 0.45, CRADLES[1].t[0] + 1.2] },
  { who: 'Male_Adult_12', s: -0.53, t: TL - 0.06, y: CAGE[2], hand: time => [0.34, 0.1 + 0.05 * (wave(time, 1.3) - 0.5), 1.3 + 0.12 * wave(time, 3.1)], seed: 79, line: [-CAGE[0], TL - 0.3, 1.05] },
];
const ROPE = [201, 157, 42, 255], STICK = [168, 168, 162, 255], WET = [196, 82, 40, 255]; // colours of the safety lines, of a roller's handle and of the roller
// The way along the top of a cable, from the tower outwards. side: 1 to the main span, east: 1 or -1
export const way = (side, east, from = 8.2, to = 69) => { const S = [side * from, ...NODES.map(n => n[0]).filter(s => s * side > from && s * side < to), side * to].sort((a, b) => side * (a - b)); return S.map(s => { const k = (cable(s + side * 0.01) - cable(s)) / 0.01; return [GG.X(s, east * TL), cable(s) + RC * Math.hypot(1, k), GG.Z(s, east * TL)]; }); };

export class Crew {
  constructor(sf) {
    const e = this.e = sf.engine, D = gear(), g = this.g = new THREE.InstancedBufferGeometry(), n = D.C.length, w = new Float32Array(n * 4); this.sf = sf; for (let i = 0; i < n; i++) w.set([D.W[i * 3], D.W[i * 3 + 1], D.W[i * 3 + 2], D.C[i]], i * 4);
    g.setAttribute('position', new THREE.BufferAttribute(D.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D.N, 3)); g.setAttribute('aW', new THREE.BufferAttribute(w, 4)); g.setIndex(new THREE.BufferAttribute(D.I, 1)); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const rows = k => Array.from({ length: k }, () => new THREE.Vector4()), u = this.u = { uNow: { value: rows(MAX * NB * 3) }, uWas: { value: rows(MAX * NB * 3) }, uCol: { value: rows(MAX * 5) } }; this.mat = worn(u);
    const put = (mat, scene) => { const o = new THREE.Mesh(g, mat); o.name = 'bridge gear'; o.matrixAutoUpdate = o.frustumCulled = o.visible = false; o.moves = true; scene.add(o); return o; }; this.main_ = put(this.mat.main, e.opaque); this.cast = put(this.mat.shadow, e.casters);
    const m = this.m = 2 * 2 * 6 + POSTS.length * (6 + 4); this.ropes = new Rods(e, 'bridge safety lines', { A: new Float32Array(m * 4), B: new Float32Array(m * 4), K: new Uint32Array(m), n: m }, 0); this.ropes.rm = 0.03; for (const o of [this.ropes.main, this.ropes.cast, this.ropes.rib]) { o.frustumCulled = false; o.moves = true; }
    this.men = []; this.job = null; this.film = null; this.ready = compiled(e.r, this.mat.main, this.mat.shadow);
  }
  get crowd() { return this.sf.dress?.people ?? this.sf.crowd ?? null; }
  // What is to be seen now: { walk: [side, east], at: how many metres the first has behind them at this moment, down their way, up again and so on, posts: do the others work too }, or null
  rule() { const { sf } = this, h = sf.time, d = Math.floor(sf.day ?? 179); if (!(h >= 7 && h < 15) || dateOf(d).off) return null; return { key: `day ${d}`, walk: WALK[d % 4], at: (h - 7) * 3600 * PACE, posts: true }; }
  quit() { for (const p of this.men) this.crowd?.remove(p); this.men = []; this.key = null; this.g.instanceCount = 0; this.main_.visible = this.cast.visible = false; this.ropes.show = 0; this.ropes.update(this.e.camera.position, 1); }
  make(o) {
    const C = this.crowd, path = way(...o.walk), P = GG; this.key = o.key; this.on = o; const two = [0, 1].map(i => C.addWalker({ variant: WHO[i], path, ground: null, half: 0.03, lane: 0, speedScale: PACE, pause: 0.5, seed: 41 + i * 6, startAt: Math.max(0, o.at - i * (o.gap ?? 5.2)) })); this.men = two; for (const p of two) p.w.st.speed = PACE;
    if (o.posts) for (const q of POSTS) { const p = C.addStanding({ variant: q.who, clip: 'idle', x: P.X(q.s, q.t), y: q.y, z: P.Z(q.s, q.t), heading: Math.atan2(-P.ux, -P.uz), ground: null, seed: q.seed, hand: 1 }); p.post = q; p.pole = p.look = [0, 0, 0]; this.men.push(p); }
    this.men.forEach((p, i) => WEAR[i % WEAR.length].forEach((c, k) => this.u.uCol.value[i * 5 + k].copy(c))); this.g.instanceCount = this.men.length; this.jump = true;
  }
  // Before the shadows of a picture are drawn: everybody's bones are where the crowd has just put them.
  flush(near) {
    const C = this.crowd, o = C && near ? this.film ?? this.rule() : null; if (!o) { if (this.men.length) this.quit(); return; } if (this.key !== o.key) { if (this.men.length) this.quit(); this.make(o); return; } // they are drawn from the next picture on, once the crowd has moved them
    for (const p of this.men) if (p.post) { const q = p.post, [a, r, h] = q.hand(C.time), s = q.s + a, t = q.t + r; p.pole[0] = GG.X(s, t); p.pole[1] = q.y + h + (h > 1.45 ? 0.5 : -0.5); p.pole[2] = GG.Z(s, t); }
    const { uNow: { value: N }, uWas: { value: O } } = this.u, fresh = this.jump || this.e.first, base = C.A.by.Male_Adult_13.it.bind; this.men.forEach((p, i) => { const { M, o: q } = C.draw.pose(p), it = p.v.it, thin = it.sex === 'f' ? 0.86 : 1; BONES.forEach((n, j) => { const b = B[n], k = q + b * 12, r = (i * NB + j) * 3, s = j ? thin : 1.03, y = [0, 1, 2].map(c => it.bind[b * 3 + c]), z = [0, 1, 2].map(c => base[b * 3 + c]); for (let c = 0; c < 3; c++) { const l = k + c * 4, v = N[r + c]; if (!fresh) O[r + c].copy(v); v.set(M[l] * s, M[l + 1], M[l + 2] * s, M[l + 3] + M[l] * (y[0] - s * z[0]) + M[l + 1] * (y[1] - z[1]) + M[l + 2] * (y[2] - s * z[2])); if (fresh) O[r + c].copy(v); } }); });
    this.main_.visible = this.cast.visible = true; this.jump = false; this.lines();
  }
  // The safety lines, from the belt to the hand ropes, hooked in a little behind, or from the back to the rope that hangs beside a platform; and the painters' rollers, which start in their hands.
  lines() {
    const { geos: [g], box } = this.ropes, { iA: a, iB: b, iC: c } = g.attributes, A = a.array, Z = b.array, K = c.array, N = this.u.uNow.value, C = this.crowd, [, east] = this.on.walk, spot = (i, j, [x, y, z]) => [0, 1, 2].map(k => { const v = N[(i * NB + j) * 3 + k]; return v.x * x + v.y * y + v.z * z + v.w; }), at = (s, t, y) => [GG.X(s, t), y, GG.Z(s, t)];
    let n = 0; const seg = (p, q, r = 0.0075, col = ROPE) => { A.set(p, n * 4); A[n * 4 + 3] = r; Z.set(q, n * 4); K.set(col, n * 4); n++; }, sag = (p, q, d) => { let was = p; for (let i = 1; i <= 6; i++) { const u = i / 6, to = p.map((v, k) => v + (q[k] - v) * u); to[1] -= 4 * d * u * (1 - u); seg(was, to); was = to; } };
    this.men.forEach((p, i) => {
      if (!p.post) { const s = (p.x - GG.x) * GG.ux + (p.z - GG.z) * GG.uz, back = Math.sign(s) * -0.5; for (const f of [1, -1]) { const h = s + back * (f > 0 ? 1 : 1.5), hook = at(h, east * TL + f * HAND.side, cable(h) + handRope(h)), L = spot(i, 3, RINGS[0]), R = spot(i, 3, RINGS[1]), d = v => Math.hypot(v[0] - hook[0], v[2] - hook[2]), from = (d(L) < d(R)) === (f > 0) ? L : R; sag(from, hook, 0.2); } return; }
      const { post: q } = p; sag(spot(i, 1, [0, 1.40, -0.165]), at(q.line[0], q.line[1], q.y + (q.line[2] ?? 2.1)), 0.06); if (!q.roll) return;
      const { M, o } = C.draw.pose(p), m = o + B.handR * 12, bind = p.v.it.bind, h = [0, 1, 2].map(k => { const l = m + k * 4; return M[l] * (bind[B.handR * 3] - 0.075) + M[l + 1] * bind[B.handR * 3 + 1] + M[l + 2] * (bind[B.handR * 3 + 2] + 0.02) + M[l + 3]; }), t = (h[0] - GG.x) * -GG.uz + (h[2] - GG.z) * GG.ux, y = h[1] + 0.3, s = q.wall - 0.032;
      seg(h.map((v, k) => v - (at(s - 0.05, t, y)[k] - v) * 0.25), at(s - 0.05, t, y), 0.012, STICK); seg(at(s - 0.05, t, y), at(s - 0.05, t + q.roll + 0.02, y + 0.02), 0.004, STICK); seg(at(s - 0.05, t + q.roll + 0.02, y + 0.02), at(s, t + q.roll, y), 0.004, STICK); seg(at(s, t - q.roll, y), at(s, t + q.roll, y), 0.029, WET);
    });
    while (n < this.m) seg([0, -900, 0], [0, -900, 0]); a.needsUpdate = b.needsUpdate = c.needsUpdate = true; for (let k = 0; k < 3; k++) { box[0][k] = Math.min(...this.men.map(p => [p.x, p.y, p.z][k])) - 3; box[1][k] = Math.max(...this.men.map(p => [p.x, p.y, p.z][k])) + 3; }
  }
  main(p, k) { this.ropes.show = this.main_.visible ? 1 : 0; this.ropes.update(p, k); }
}

// For a film (src/app/film/cast.js). o: { from, to: between which of its seconds they are there; t: a second, down: how many metres from the tower's middle the first of the two is then; walk: which cable, [1 to the main span or -1, 1 east or -1 west] }. clock: { world(t), when(w) } turns seconds of the film into those of the city and back
export async function crew(sf, o, { world, when }) {
  const b = (await import('./index.js')).open(sf); await b.ready(); const c = await b.crew(); if (!c) return { it: null, frame: () => null, set() {}, leave() {} }; /* the film goes on without them */ const { from = 0, to = 1e9, t = from, down = 20, walk = [-1, 1], gap = 5.2 } = o, at = w => Math.max(0, down - 8.2 + PACE * (w - world(t))); let last = null;
  return { it: c, frame: () => null, leave() { c.film = null; c.flush(false); }, set(w) { const s = when(w); if (s < from || s > to) { c.film = null; last = null; return; } c.film = { key: 'film', walk, gap, at: at(w), posts: true }; if (c.key === 'film') c.men.slice(0, 2).forEach((p, i) => { p.startAt = Math.max(0, at(w) - i * gap); if (last === null || w < last - 0.01 || w > last + 1) p.w.start(p.startAt); }); last = w; } };
}
