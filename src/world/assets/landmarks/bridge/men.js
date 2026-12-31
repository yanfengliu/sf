import * as THREE from 'three';
import { compiled } from '../../../../engine/common.js';
import { gMaterial } from '../../../../engine/materials.js';
import { dateOf } from '../../../../life/calendar.js';
import { B } from '../../folk/rig.js';
import { BONES, PARTS, dress } from './dress.js';
import { BANDS, CAGE, GG, HAND, HANGERS, NODES, RC, TL, bandOf, cable, slope } from './plan.js';
import { Rods } from './rods.js';
import { CRADLES, handRope } from './work.js';

// Who works on the Golden Gate Bridge: two ironworkers who walk on a main cable beside the south tower, a hand on each of its ropes and a safety line hooked to each, a painter with a roller on each of the platforms that hang from the tower, one hand on the rail behind them, and somebody at the lamp on top of the near leg. They are people of the city's crowd (../../folk) with what dress.js makes over their clothes.
//   by rule        on working days from seven to three, for whoever looks closely (index.js); which cable it is changes from day to day, where they are on it follows from the clock
//   in a film      crew(sf, o, clock): who is where at which second, whatever the hour. They go and paint at the pace of whoever watches, also while the city's clock races
const WALK = [[-1, 1], [1, 1], [-1, -1], [1, -1]], [FROM, TO] = [8.2, 69], GAP = 5.2, PACE = 0.5, AHEAD = PACE / 1.15, STEP = 1 / 30, COLS = 6; // WALK: the four cables beside the tower: 1 to the main span, 1 east; between how many metres from its middle they walk, and how many from one to the other; metres a second along the cable, and on the map; seconds between two looks at where their feet go; colours of what one of them wears
const WHO = ['Delivery_Male_01', 'Female_Adult_01'];
// Who stands. s, t, y: where, in the frame of the tower; all of them look north, along s. on: a painter, for the crowd's pose of that name (../../folk/act/painter.js): how high the middle of the strokes is, how far the wall, and the rail behind them their left hand rests on; they stand so that the roller goes over the edge of a folded rib. hand(time): where the right hand of somebody else is, metres ahead of them, to their right and over their floor. line: what their safety line hangs from, [s, t, metres over their floor].
const smooth = x => x * x * (3 - 2 * x), wave = (t, T, by = 0) => { const x = (t / T + by) % 1; return x < 0.5 ? smooth(x * 2) : 1 - smooth(x * 2 - 1); }, REACH = 0.53, painter = (c, along, o) => ({ s: c.wall - REACH, t: c.t[0] + along, y: c.floor, on: { wall: 1.5, reach: REACH, rail: [1.07, c.wall - REACH - c.s + c.wide / 2, 0.021], thing: 'roller' }, roll: c.wall - 0.0245, line: [c.s - c.wide / 2 - 0.1, c.t[0] + 1.2, 2.1], ...o });
const POSTS = [
  painter(CRADLES[0], 1.69, { who: 'Male_Adult_14', seed: 77 }), painter(CRADLES[1], 0.62, { who: 'Wood_Male_01', seed: 78 }),
  { who: 'Male_Adult_12', s: -0.53, t: TL - 0.06, y: CAGE[2], hand: time => [0.34, 0.1 + 0.05 * (wave(time, 1.3) - 0.5), 1.3 + 0.12 * wave(time, 3.1)], seed: 79, line: [-CAGE[0], TL - 0.3, 0.97] },
];
const CREW = [...WHO, ...POSTS.map(q => q.who)], MAX = CREW.length, N = BONES.length;
// Where in the shader's table a part of one of them is: their bones one person after the other, then handle and roller of each painter, last a place for the rollers of those who have none.
const ROLLS = POSTS.flatMap((q, i) => q.roll ? [WHO.length + i] : []), SLOTS = MAX * N + ROLLS.length * (PARTS - N) + 1, slot = (i, part) => part < N ? i * N + part : ROLLS.includes(i) ? MAX * N + ROLLS.indexOf(i) * (PARTS - N) + part - N : SLOTS - 1, ROWS = SLOTS * 3;
const VERT = /* glsl */`
in vec3 position, normal, aW; in vec4 aC; uniform vec4 uNow[${ROWS}], uWas[${ROWS}];
#ifndef SHADOW
out vec4 vC;
#endif
void main() {
  int a = int(aW.x + 0.5) * 3, b = int(aW.y + 0.5) * 3; vec4 p = vec4(position, 1.0), r0 = mix(uNow[a], uNow[b], aW.z), r1 = mix(uNow[a + 1], uNow[b + 1], aW.z), r2 = mix(uNow[a + 2], uNow[b + 2], aW.z); vec3 w = vec3(dot(r0, p), dot(r1, p), dot(r2, p)), q = w;
#ifndef SHADOW
  vC = vec4(aC.rgb * (aC.rgb * (aC.rgb * 0.305306011 + 0.682171111) + 0.012522878), aC.a); q = vec3(dot(mix(uWas[a], uWas[b], aW.z), p), dot(mix(uWas[a + 1], uWas[b + 1], aW.z), p), dot(mix(uWas[a + 2], uWas[b + 2], aW.z), p));
#endif
  emit(w, q, normalize(vec3(dot(r0.xyz, normal), dot(r1.xyz, normal), dot(r2.xyz, normal)) + vec3(0.0, 1e-9, 0.0)));
}`;
const FRAG = /* glsl */`in vec4 vC; void main() { writeG(vC.rgb, normalize(vN), vC.a, 0.0, 0.0, 0.0, 1.0); }`;
export const worn = uniforms => gMaterial({ name: 'gg-gear', vert: VERT, frag: FRAG, uniforms, side: THREE.DoubleSide });
// Colour and roughness (as shares of 255) of helmet, straps and bags of each; what is dark, metal and wet paint is the same for all.
const tone = (h, a) => [h >> 16, h >> 8 & 255, h & 255, a * 255], WEAR = [[0xe9e6dc, 0xd9a91e, 0x4d3725], [0xe2b21c, 0x23262b, 0x3b2d22], [0xdfddd4, 0x2b2f36, 0x33332f], [0xe9e6dc, 0xd9a91e, 0x3b2d22], [0xe2b21c, 0x23262b, 0x33332f]].flatMap(([a, b, c]) => [tone(a, 0.3), tone(b, 0.75), tone(c, 0.8), tone(0x1c1b1a, 0.9), tone(0x8f9094, 0.35), tone(0xc45228, 0.3)]);
const ROPE = [201, 157, 42, 255]; // colour of the safety lines
// The way along the top of a cable, from the tower outwards. side: 1 to the main span, east: 1 or -1; steps: up onto every band and down again, two points above one another each time
export const way = (side, east, from = FROM, to = TO, steps = false) => {
  const P = [], put = (s, r = RC) => { const k = (cable(s + side * 0.01) - cable(s)) / 0.01; P.push([GG.X(s, east * TL), cable(s) + r * Math.hypot(1, k), GG.Z(s, east * TL)]); }; put(side * from);
  for (const s of NODES.map(n => n[0]).filter(s => s * side > from && s * side < to).sort((a, b) => side * (a - b))) { if (!steps || !HANGERS.includes(s)) { put(s); continue; } const h = BANDS[bandOf(s)].half / Math.hypot(1, slope(s)); for (const [d, r] of [[-h, RC], [-h, 0.532], [0, 0.532], [h, 0.532], [h, RC]]) put(s + side * d, r); }
  put(side * to); return P;
};

export class Crew {
  // stop: a signal that nobody waits for them any longer. Then nothing of theirs is put into the city.
  static async make(sf, stop) { const c = new Crew(sf); await c.ready; stop?.throwIfAborted(); c.stand(); return c; }
  constructor(sf) {
    const e = this.e = sf.engine; this.sf = sf; const g = this.g = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const rows = k => Array.from({ length: k }, () => new THREE.Vector4()), u = this.u = { uNow: { value: rows(ROWS) }, uWas: { value: rows(ROWS) } }; this.mat = worn(u);
    this.men = []; this.film = null; this.holds = false; this.dress(); this.ready = Promise.all([compiled(e.r, this.mat.main, this.mat.shadow), import('../../folk/act/index.js').then(m => { this.holds = 'ropes' in (m.LOADS ?? {}); }).catch(() => {})]); // holds: the crowd knows how to walk with both hands on ropes
  }
  stand() {
    const { e, g } = this, put = (mat, scene) => { const o = new THREE.Mesh(g, mat); o.name = 'bridge gear'; o.matrixAutoUpdate = o.frustumCulled = o.visible = false; o.moves = true; scene.add(o); return o; }; this.main_ = put(this.mat.main, e.opaque); this.cast = put(this.mat.shadow, e.casters);
    const m = this.m = WHO.length * 2 * 6 + POSTS.length * 6; this.ropes = new Rods(e, 'bridge safety lines', { A: new Float32Array(m * 4), B: new Float32Array(m * 4), K: new Uint32Array(m), n: m }, 0); this.ropes.rm = 0.03; for (const o of [this.ropes.main, this.ropes.cast, this.ropes.rib]) { o.frustumCulled = false; o.moves = true; }
  }
  get crowd() { return this.sf.dress?.people ?? this.sf.crowd ?? null; }
  // What they wear, each on their own body, once the crowd is there.
  dress() {
    const by = this.crowd?.A?.by; if (this.D || !by) return; const D = this.D = dress(CREW.map(id => ({ id, joint: i => { const b = B[BONES[i]] * 3; return Array.from(by[id].it.bind.slice(b, b + 3)); } })), COLS), { g } = this, n = D.P.length / 3, W = new Float32Array(n * 3), C = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const [a, b, f, c] = D.W.subarray(i * 4, i * 4 + 4); W[i * 3] = slot(Math.floor(a / PARTS), a % PARTS); W[i * 3 + 1] = slot(Math.floor(b / PARTS), b % PARTS); W[i * 3 + 2] = f; C.set(WEAR[c], i * 4); }
    for (const [name, a] of [['position', new THREE.BufferAttribute(D.P, 3)], ['normal', new THREE.BufferAttribute(D.N, 3)], ['aW', new THREE.BufferAttribute(W, 3)], ['aC', new THREE.BufferAttribute(C, 4, true)]]) g.setAttribute(name, a); g.setIndex(new THREE.BufferAttribute(D.I, 1)); g.setDrawRange(0, 0);
  }
  // What is to be seen now: { walk: [side, east], at: how many metres the first has behind them at this moment, down their way, up again and so on, posts: do the others work too }, or null
  rule() { const { sf } = this, h = sf.time, d = Math.floor(sf.day ?? 179); if (!(h >= 7 && h < 15) || dateOf(d).off) return null; return { key: `day ${d}`, walk: WALK[d % 4], at: (h - 7) * 3600 * AHEAD, posts: true }; }
  quit() { for (const p of this.men) this.crowd?.remove(p); this.men = []; this.key = null; this.g.setDrawRange(0, 0); this.main_.visible = this.cast.visible = false; this.ropes.show = 0; this.ropes.update(this.e.camera.position, 1); }
  make(o) {
    this.dress(); this.key = o.key; this.on = o; const C = this.crowd, [side, east] = o.walk;
    // By rule each has a stretch of their own, one ahead of the other: at its end both turn round, and whoever went ahead goes behind, so they never meet. A pause is needed there, nobody turns without one (../../folk/walk.js). In a film they walk the same stretch and never see its end.
    const film = o.beat !== undefined, gap = o.gap ?? GAP, all = { ground: null, lane: 0 }, how = this.holds ? { half: 0.01, pause: 0.8, carry: 'ropes' } : { half: 0.03, pause: 0.5, speedScale: PACE };
    this.men = WHO.map((variant, i) => {
      // How much lower the ropes hang than HAND.up over the path. The path steps up onto every band, the ropes do not.
      let way0 = null; const at = {}, sag = (x, z) => { const s = (x - GG.x) * GG.ux + (z - GG.z) * GG.uz; way0 ??= p.w.routes[0]; return way0.at(Math.abs(s) - (film ? FROM : FROM + (1 - i) * GAP), at).y + HAND.up - cable(s) - handRope(s); };
      const p = C.addWalker({ ...all, ...how, on: this.holds ? { ropes: [HAND.up, HAND.side], r: HAND.r, speed: PACE, step: 0.41, sag } : null, variant, path: film ? way(side, east, FROM, TO, this.holds) : way(side, east, FROM + (1 - i) * GAP, TO - i * GAP, this.holds), seed: 41 + i * 6, startAt: film ? Math.max(0, o.at - i * gap) : o.at, exact: true }), w = p.w, { move, view, start } = w; if (!this.holds) w.st.speed = PACE; p.go = dt => move.call(w, dt, null); w.start = (...a) => { start.apply(w, a); p.trod = 0; if (this.on?.beat !== undefined) this.go([p]); }; w.move = (...a) => { if (this.on?.beat === undefined) move.apply(w, a); }; w.view = a => view.call(w, this.on?.beat === undefined ? a : p.rest); return p; });
    // In a film they paint and look at its own pace: whatever second of the city's clock the crowd asks for, it gets the one that is being filmed.
    const now = t => this.on?.beat ?? t; if (o.posts) for (const q of POSTS) {
      const p = C.addStanding({ variant: q.who, clip: q.on ? 'paint' : 'idle', on: q.on, x: GG.X(q.s, q.t), y: q.y, z: GG.Z(q.s, q.t), heading: Math.atan2(-GG.ux, -GG.uz), ground: null, seed: q.seed, hand: q.on ? undefined : 1 }); p.post = q; this.men.push(p);
      if (q.on) { let body = null; Object.defineProperty(p, 'body', { get: () => body, set: b => { body = b; if (b) { const { pose } = b; b.pose = (t, ...r) => pose.call(b, b.trying ? t : now(t), ...r); } } }); if (film && C.acts) { const { position: c, projectionMatrix: { elements: k } } = this.e.camera; p.far = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) * 2.1445 / k[5]; C.acts.ready(p); p.done = p.clip; p.was = null; } } // nobody in a film waits for the plan of what they do, and the crowd knows from the first picture on from how far away it is seen: how finely it works out an arm depends on that
      else { p.pole = [0, 0, 0]; p.look = [0, 0, 0]; const { reel } = p, { at } = reel, c = p.phase + p.seed * 3.7; reel.at = (t, ...r) => at.call(reel, now(t - c) + c, ...r); }
    }
    this.g.setDrawRange(0, this.men.length * this.D.each); this.jump = true; if (o.beat !== undefined) this.go(); else this.reach(C.time);
  }
  // In a film every step follows from its own seconds: whoever begins in the middle of it finds them with the same foot in front.
  go(men = this.men) {
    if (men === this.men) this.reach(this.on.beat);
    const { beat, from, at, gap } = this.on, n = Math.floor((beat - from) / STEP + 1e-6) + 1;
    for (const p of men) { if (p.post) { p.k = null; continue; } p.startAt = at - (p.seed > 41 ? gap : 0); if (!(p.trod <= n)) this.crowd.enter(p); while (p.trod < n) { p.go(STEP); p.trod++; } p.rest = Math.max(1e-6, beat - from - (n - 1) * STEP); p.end = null; }
  }
  // Where the hand of whoever is at the lamp is at this second, and that they look there. The pole is half a metre under the hand that holds it.
  reach(beat) { for (const p of this.men) if (p.post?.hand) { const { post: q, pole, look } = p, [a, r, h] = q.hand(beat), s = q.s + a, t = q.t + r, y = q.y + h; pole[0] = look[0] = GG.X(s, t); pole[1] = y - 0.5; look[1] = y; pole[2] = look[2] = GG.Z(s, t); } }
  // Before the shadows of a picture are drawn: everybody's bones are where the crowd has just put them.
  flush(near) {
    const C = this.crowd, o = C?.A && near ? this.film ?? this.rule() : null; if (!o) { if (this.men.length) this.quit(); return; } if (this.key !== o.key) { if (this.men.length) this.quit(); this.make(o); return; } // they are drawn from the next picture on, once the crowd has moved them
    this.on = o; if (o.beat === undefined) { WHO.forEach((_, i) => { this.men[i].startAt = o.at; }); this.reach(C.time); }
    const { uNow: { value: now }, uWas: { value: O } } = this.u, fresh = this.jump || this.e.first, put = (r, a, b, c, d) => { const v = now[r]; if (!fresh) O[r].copy(v); v.set(a, b, c, d); if (fresh) O[r].copy(v); };
    this.men.forEach((p, i) => { const { M, o: q } = C.draw.pose(p); BONES.forEach((n, j) => { const k = q + B[n] * 12, r = slot(i, j) * 3; for (let c = 0; c < 3; c++) { const l = k + c * 4; put(r + c, M[l], M[l + 1], M[l + 2], M[l + 3]); } }); if (p.post?.roll) this.roller(p, M, q + B.handR * 12, slot(i, N) * 3, put); });
    this.main_.visible = this.cast.visible = true; this.jump = false; this.lines();
  }
  // Where a painter's roller and its handle are. As long as the crowd knows what they hold it draws that itself (../../folk/act/kit.js), and mine are gone. From farther away it only moves the people: then the handle starts in the hand and the roller lies on the wall a little higher.
  roller(p, M, m, r, put) {
    if (p.items || !M[m] && !M[m + 1] && !M[m + 2]) { for (let c = 0; c < 6; c++) put(r + c, 0, 0, 0, 0); return; }
    const bind = p.v.it.bind, b = B.handR * 3, h = [0, 1, 2].map(k => { const l = m + k * 4; return M[l] * (bind[b] - 0.075) + M[l + 1] * bind[b + 1] + M[l + 2] * (bind[b + 2] + 0.02) + M[l + 3]; }), t = (h[0] - GG.x) * -GG.uz + (h[2] - GG.z) * GG.ux, s = p.post.roll, O = [GG.X(s, t), h[1] + 0.16, GG.Z(s, t)], T = [-GG.uz, 0, GG.ux], S = [GG.ux, 0, GG.uz], E = O.map((v, k) => v - S[k] * 0.05), Y = E.map((v, k) => v - h[k]), l = Math.hypot(...Y), Z = [T[1] * Y[2] - T[2] * Y[1], T[2] * Y[0] - T[0] * Y[2], T[0] * Y[1] - T[1] * Y[0]].map(v => v / l);
    for (let c = 0; c < 3; c++) { put(r + c, T[c], Y[c], Z[c], E[c]); put(r + 3 + c, T[c], c === 1 ? 1 : 0, S[c], O[c]); }
  }
  // The safety lines, from the belt to the hand ropes, hooked in a little behind, or from the back to the rope that hangs beside a platform.
  lines() {
    const { geos: [g], box } = this.ropes, { iA: a, iB: b, iC: c } = g.attributes, A = a.array, Z = b.array, K = c.array, now = this.u.uNow.value, [, east] = this.on.walk, { rings, back } = this.D, spot = (i, j, [x, y, z]) => [0, 1, 2].map(k => { const v = now[slot(i, j) * 3 + k]; return v.x * x + v.y * y + v.z * z + v.w; }), at = (s, t, y) => [GG.X(s, t), y, GG.Z(s, t)];
    let n = 0; const seg = (p, q, r = 0.0075) => { A.set(p, n * 4); A[n * 4 + 3] = r; Z.set(q, n * 4); K.set(ROPE, n * 4); n++; }, sag = (p, q, d) => { let was = p; for (let i = 1; i <= 6; i++) { const u = i / 6, to = p.map((v, k) => v + (q[k] - v) * u); to[1] -= 4 * d * u * (1 - u); seg(was, to); was = to; } };
    this.men.forEach((p, i) => {
      const { x, y, z } = now[slot(i, 1) * 3]; if (!x && !y && !z) return; // not posed yet
      if (p.post) { const [s, t, y] = p.post.line; sag(spot(i, 1, back[i]), at(s, t, p.post.y + y), 0.06); return; }
      const q = spot(i, 3, [0, 0.9, 0]), s = (q[0] - GG.x) * GG.ux + (q[2] - GG.z) * GG.uz, off = Math.sign(s) * -0.5; for (const f of [1, -1]) { const h = s + off * (f > 0 ? 1 : 1.5), hook = at(h, east * TL + f * HAND.side, cable(h) + handRope(h)), L = spot(i, 3, rings[i][0]), R = spot(i, 3, rings[i][1]), d = v => Math.hypot(v[0] - hook[0], v[2] - hook[2]), from = (d(L) < d(R)) === (f > 0) ? L : R; sag(from, hook, 0.2); }
    });
    while (n < this.m) seg([0, -900, 0], [0, -900, 0]); a.needsUpdate = b.needsUpdate = c.needsUpdate = true; for (let k = 0; k < 3; k++) { box[0][k] = Math.min(...this.men.map(p => [p.x, p.y, p.z][k])) - 3; box[1][k] = Math.max(...this.men.map(p => [p.x, p.y, p.z][k])) + 3; }
  }
  main(p, k) { this.ropes.show = this.main_.visible ? 1 : 0; this.ropes.update(p, k); }
}

// For a film (src/app/film/cast.js). o: { from, to: between which of its seconds they are there; t: a second, down: how many metres from the tower's middle the first of the two is then; walk: which cable, [1 to the main span or -1, 1 east or -1 west], gap: metres to the second }. clock: when(w) turns seconds of the city into those of the film
// Where they are and what a painter's hand does follows from the second of the film: while the city's clock runs fourteen times as fast, they go on as people do.
export async function crew(sf, o, { when }) {
  const b = (await import('./index.js')).open(sf); await b.ready(); const c = await b.crew(); if (!c) return { it: null, frame: () => null, set() {}, leave() {} }; // the film goes on without them
  const { from = 0, to = 1e9, t = from, down = 20, walk = [-1, 1], gap = GAP } = o, at = Math.max(gap, down - FROM - AHEAD * (t - from));
  return { it: c, frame: () => null, leave() { c.film = null; c.flush(false); }, set(w) {
    const s = when(w); if (s < from || s > to) { c.film = null; return; } c.film = { key: 'film', walk, gap, at, from, beat: s, posts: true }; if (c.key === 'film') { c.on = c.film; c.go(); } } };
}
