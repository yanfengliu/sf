// The visitors and residents of Russian Hill, standing, posing, talking, sitting, riding and walking.
//
//   const crowd = await createCrowd(engine, { ground: (x, z) => y });      // ground is optional: exact height under each foot
//   crowd.addStanding({ variant, clip, x, y, z, heading, phase, look });   // clips: see DOING in reel.js
//   crowd.addWalker({ variant, path: [[x, y, z], ...], startAt, speedScale });
//   crowd.addPassenger({ variant, clip, matrix, x, y, z, heading, pole });
//   crowd.lit(p, [r, g, b], pane);                                        // the light of the room they are in, and what their eyes mirror (light.js); null: outdoors
//   crowd.update(dt, time);                                                // every frame, before engine.render
//
// variant is an id or a number (crowd.variants lists them). heading is a rotation about y: 0 faces -z, positive turns left. Heights are the ground under the feet;
// for clips that sit they are the seat, with `drop` metres down to the feet.
import { keep, carry, HERE } from './act/between.js'; import { frame } from '../../../engine/materials.js';
import { loadCast } from './cast.js';
import { loadClips, add, settle, pelvis } from './motion.js';
import { FolkDraw } from './draw.js';
import { B, MOVED } from './rig.js';
import * as K from './pose.js';
import { Route, Walker, rnd } from './walk.js';
import { Reel, DOING, SITS } from './reel.js';
import { Streets, TICK } from './streets.js';
import { carried, wary, animate, attend, speaker, spell, turn } from './face.js';
import { hold } from './hold.js';
import { show, standIn, role, waits } from './change.js';
import { hang } from './act/hang.js';
import { placed } from './light.js';
// Whatever goes beyond standing, talking, sitting and walking lies in act/ and is loaded after the first picture, once somebody needs it.

const { Q, T, I, ROW, Build } = K, D = Math.PI / 180, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const L = new Float64Array(MOVED * 4), P = [0, 0, 0], V = new Float64Array(3), W3 = new Float64Array(3), q4 = new Float64Array(4), q5 = new Float64Array(4), at = {};
class Controls { constructor() { this.x = this.y = this.z = this.yaw = this.pitch = this.roll = this.sp = this.sy = this.sr = this.bend = this.hy = this.hp = this.hr = 0; this.foot = [0, 1].map(() => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, toe: 0, nx: 0, ny: 1, nz: 0, knee: 0 })); } }
const MOOD = { chat: 'chat', listen: 'chat', point: 'chat', pose: 'pose', phone: 'work', sitphone: 'work', photo: 'work', photo1: 'work', camera: 'work' }, E1 = [0, 0, 1], E2 = [0, 0, 1], EYE = [0, 0, 0], mode = { screen: 0, aim: null, mood: null, near: 0, effort: 0, voice: true };
const HELD = { phone: 'text', sitphone: 'text-walk', photo: 'photo', photo1: 'photo', camera: 'camera', call: 'call', drink: 'cup', bag: 'bag', selfie: 'selfie' };
const CARRY = new Set(['text', 'text-walk', 'photo', 'camera', 'call', 'cup', 'bag', 'selfie']), S5 = {}, C = new Controls(), FT = [0, 1].map(() => ({ x: 0, y: 0, z: 0 }));

export async function createCrowd(engine, { ground = null } = {}) { const [A, M] = await Promise.all([loadCast(engine), loadClips()]); return new Crowd(engine, A, M, ground); }

const whole = (a, o) => { let s = 0; for (let i = 0; i < ROW; i++) s += a[o + i]; return s - s === 0; }; // false as soon as one number is not a number

export class Crowd extends Streets {
  constructor(engine, A, M, ground) { super(); Object.assign(this, { engine, A, M, ground, stands: [], walkers: [], riders: [], n: 0, free: [], simT: null, cost: 0 }); this.draw = new FolkDraw(engine, A); this.acts = null; const go = A.sharpen; this.painted = new Promise(ok => { A.sharpen = now => { ok(); return go(now); }; }); /* asked for right after the first picture */ this.variants = A.people.map(p => p.id); }
  variant(v) { const A = this.A; return typeof v === 'string' ? A.by[v] ?? (() => { throw new Error('no such person: ' + v); })() : A.people[((v ?? this.n) % A.people.length + A.people.length) % A.people.length]; }
  // For a film: people who are not among those of the city (guests.js). Once this is done they can be asked for by name like anybody else; nobody gets their body by chance.
  async invite(names) { if (names.some(n => !this.A.by[n])) await this.A.invite(); return names.filter(n => !this.A.by[n]); }
  person(o) {
    const v = this.variant(o.variant), row = this.free.pop() ?? this.n++, seed = o.seed ?? row * 7 + 3, it = v.it; this.draw.room(this.n); const tall = it.child ? .94 + .14 * rnd(seed, 21) : .945 + .115 * (rnd(seed, 21) + rnd(seed, 22)) / 2 * 1.0, b = new Build(it, o.tall ?? tall), p = { row, v, b, H: b.H, seed, x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, born: true, slot: -1, face: null, out: clamp((it.girth - .175) * 2.4, 0, .16) }; this.draw.list.push(p); return p;
  }
  // Someone with a pose or a gait from act/. Until that is loaded and their plan is made they stand or sit there, or walk as everybody walks (change.js).
  join(p, list, own, seat = false) { if (own) { const a = this.acts, go = list === this.walkers; if (a) a.join(p); else { this.more(); if (go) (this.wait ??= []).push(p); } if (go) this.enter(p); else { const body = a ? a.body(p.clip) : seat ? 'sit' : 'stand'; p.was = body === 'lie' || body === 'ride' ? null : standIn(this.M, p, body === 'sit'); } } list.push(p); for (const w of this.walkers) w.near = null; return p; }
  more() { return this.coming ??= this.painted.then(() => import('./act/index.js')).then(m => m.open(this)).then(a => { this.acts = a; const l = this.wait ?? []; this.wait = null; for (const p of l) { const w = p.ask.mate?.w ?? p.w, d = w.F[2].d + (w.r ? w.routes[0].L : 0), from = p.startAt; a.join(p); p.startAt = d; this.enter(p); p.startAt = from; } }).catch(e => console.error('[sf] acts', e)); }
  remove(p) { if (this.wait) this.wait = this.wait.filter(q => q !== p); for (const l of [this.stands, this.walkers, this.riders, this.draw.list]) { const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); } this.free.push(p.row); for (const w of this.walkers) w.near = null; }

  addStanding({ variant, clip = 'idle', x = 0, y = 0, z = 0, heading = 0, phase = 0, look = null, seed, drop = .45, ground = this.ground, tall, ...more } = {}) {
    const p = this.person({ variant, x, y, z, seed, tall }); Object.assign(p, { clip, yaw: heading + Math.PI, phase, look, sits: SITS.has(clip), drop, ground, ...more, reel: new Reel(this.M, clip, p.v.it.sex, p.seed), K: [new Float32Array(ROW), new Float32Array(ROW)], k: null }); return this.join(p, this.stands, !DOING[clip], arguments[0]?.drop !== undefined);
  }
  // matrix: a Matrix4 (read every frame) or a function returning one. x, y, z, heading and pole are in that frame.
  addPassenger({ variant, clip = 'hold', matrix, x = 0, y = 0, z = 0, heading = 0, phase = 0, pole = null, look = null, seed, drop = .45, tall, ...more } = {}) {
    const p = this.person({ variant, x, y, z, seed, tall }); Object.assign(p, { clip, yaw: heading + Math.PI, phase, pole, look, matrix, sits: SITS.has(clip), drop, ground: null, ...more, lx: x, ly: y, lz: z, reel: new Reel(this.M, clip, p.v.it.sex, p.seed), K: [new Float32Array(ROW), new Float32Array(ROW)], k: null }); return this.join(p, this.riders, !DOING[clip], arguments[0]?.drop !== undefined);
  }
  // Somebody standing or sitting turns to something else, here or a step away. They go on with what they did until that is planned, then pass over into it within a second. o: clip and whatever else addStanding takes for a place.
  change(p, { heading, x, y, z, ...o }) {
    if (heading === undefined && x === undefined && y === undefined && z === undefined && this.acts?.goesOn(p, o)) return p;
    if (!p.was || p.was.from !== undefined || !waits(p)) p.was = role(p); delete p.was.from; const at = { x, y, z }; for (const n in at) if (at[n] !== undefined) { p[n] = at[n]; if (p.matrix) p['l' + n] = at[n]; } Object.assign(p, { on: undefined, body: null, pole: null, pole2: null, hand: null, gloves: null }, o); if (heading !== undefined) p.yaw = heading + Math.PI;
    p.sits = SITS.has(p.clip); p.done = p.k = null; p.reel = new Reel(this.M, p.clip, p.v.it.sex, p.seed); if (!DOING[p.clip]) this.more(); return p;
  }
  // The light of the room, cabin or car somebody is in, on them and on what they hold, until it is told anew; null: they are outdoors. See light.js for the numbers.
  lit(p, light, pane = null, room = null) { p.light = placed(light, room); p.pane = p.light && pane; p.room = p.light && room; return p; }
  // These people belong together: they talk in turns and look at whoever speaks.
  group(L) { const g = { seed: L[0].seed * 13 + 5, all: L, others: L.map(p => L.filter(q => q !== p)) }; for (const p of L) { p.group = g; p.hear = new Reel(this.M, 'listen', p.v.it.sex, p.seed + 1, 7); p.speak = new Reel(this.M, 'talk', p.v.it.sex, p.seed + 2, 7); } return g; }
  // startAt: metres along the path; beyond its length they start on the way back. lane: metres left of the path line to keep to (default: the right-hand side). half: how far either side they may stray.
  // stops: chance per ten metres of pausing for a look or a photo. pause: seconds at each end.
  // gait, carry: names of poses.js. on: sizes of what they push or lead. with: another walker, whose hand they hold (side 1: walking on their right, 0: on their left); the way is then that of the other.
  addWalker({ variant, path, startAt = 0, speedScale = 1, lane, half = .45, loop = false, stops = 0, pause = 5, seed, tall, carry = null, ground = this.ground, gait = null, on = null, with: mate = null, side = 1, exact = false } = {}) {
    if (mate) { ({ path, startAt, half, loop, ground, pause } = mate.track); const gap = mate.b.halfHip * 2 + .18; half = Math.max(half, gap); lane = (mate.w.st.lane ?? 0) + (side ? -gap : gap); gait ??= 'handinhand'; exact ||= !!mate.prompt; }
    const p = Object.assign(this.person({ variant, seed, tall, x: path[0][0], y: path[0][1], z: path[0][2] }), { carry }), it = p.v.it, s = p.seed, back = path.map((q, i) => [q[0], q[1], q[2], ...(path[i + 1]?.[3] ? [path[i + 1][3]] : [])]).reverse(), routes = [new Route(path, { ground, loop }), new Route(back, { ground, loop })], h = p.H / 1.75, r = rnd(s, 11), fem = it.sex === 'f';
    // Everyone has a walk of their own: one captured walk, a little of a second, and a pace that suits it.
    const names = this.M.names(it.age > 60 ? /^walk_(slow|stroll)_0\d$/ : it.child ? /^walk_neutral(_0\d)?$/ : /^walk_(neutral(_0\d)?|stroll_0\d|slow_0\d|cool_0\d|self-assured)$/, it.sex), a = this.M.get(names[Math.floor(r * names.length)]), b2 = this.M.get(names[Math.floor(rnd(s, 16) * names.length)]); p.gait = [a, b2, .35 * rnd(s, 17)]; const own = a.gait.len / a.gait.dur; const style = { speed: clamp(own * .92 * lerp(.96, 1.08, rnd(s, 18)), .85, 1.42) * (it.child ? .92 : 1) * speedScale, width: (fem ? .07 : .10) * h + .03 * rnd(s, 12) * h, toe: (fem ? 4 : 7) * D + 5 * rnd(s, 13) * D, sway: 0, lean: 0, arms: 1, slump: 0, stride: 1, bent: 0, knee: 0, lane: clamp(lane ?? -half * (.5 + .35 * rnd(s, 15)), -half, half), half, pause, stops };
    p.w = new Walker(p.b, routes, style, s); p.startAt = startAt; p.track = { path, startAt, half, loop, ground, pause }; p.prompt = p.late = exact; p.w.start(startAt % (routes[0].L * 2 + 1e-6)); p.idle = new Reel(this.M, 'look', it.sex, s, 5); const mine = gait && gait !== 'walk' && gait !== 'stroll' || carry && !CARRY.has(carry); if (mine) p.ask = { gait, carry, on, path, lane, half, loop, stops, pause: mate ? pause : arguments[0].pause, ground, speedScale, mate, side }; else if (exact && this.simT !== null) this.enter(p); else this.simT = null; return this.join(p, this.walkers, mine);
  }

  // --- every frame ---------------------------------------------------------------------------------------------------------------------------------------------
  update(dt, time) {
    const c0 = performance.now(), dr = this.draw, cam = this.engine.camera.position; dr.begin(); dr.cull(this.engine.camera); const out = dr.out; this.time = time; this.dt = dt; dr.dt += dt; dr.time = time; this.plans(time, cam);
    if (this.walkers.length) { if (this.simT === null || time < this.simT - TICK - 1e-9 || time > this.simT + 3) this.rewind(time); else if (time > this.simT + .9) for (const p of this.walkers) if (p.prompt) p.late = true; /* the film was moved on: its walkers are told anew where they are, they do not walk through that second besides */ while (this.simT <= time) { this.sharpStart(time); this.tick(this.simT); this.simT += TICK; } this.between(time); const a = this.part = TICK - (this.simT - time); for (const p of this.walkers) { if (this.idle(p, 2.5)) continue; if ((p.far ?? Math.hypot(p.x - cam.x, p.z - cam.z)) > 22) this.stride(p, a, out, p.row * ROW); else { this.sharp(p, out, (M, o) => this.walk(p, p.w.view(a), time, M, o)); p.end = null; } this.birth(p); } }
    for (const p of this.stands) { if (this.idle(p, 2.5)) continue; const d = p.far ?? Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z); if (d < 16 || p.was || waits(p)) { p.k = null; if (!this.sharp(p, out, (M, o) => show(this, p, time, M, o))) continue; } else this.keyed(p, time, d > 45 ? 6 : 15, out, p.row * ROW); this.birth(p); }
    if (this.driver) {
      const p = this.driver.person;
      this.sharp(p, out, (M, o) => this.walk(p, this.driver, time, M, o));
      this.birth(p);
    }
    for (const p of this.riders) if (!this.idle(p, 7)) this.ride(p, time, cam, out);
    for (const p of dr.list) if (!p.asleep && !whole(out, p.row * ROW)) { dr.hold(p.row); if (!whole(out, p.row * ROW)) out.fill(0, p.row * ROW, (p.row + 1) * ROW); if ((this.broken = (this.broken ?? 0) + 1) === 1) console.error('[sf] broken pose', p.v.id, p.w ? 'walking' : p.clip, p.act?.clip ?? ''); } // a pose with a hole in its numbers would leave a head and boots without a body: better to stand still for a moment
    this.cost = lerp(this.cost || 0, performance.now() - c0, .05);
  }
  // Somebody near the camera is posed in 64 bits first (K.exact), and the table gets the rounded copy that everybody has there.
  sharp(p, out, pose) { const o = p.row * ROW; if (!(p.slot >= 0)) return pose(out, o); const E = p.exact ??= new Float64Array(ROW), r = pose(E, 0); out.set(E, o); return r; }
  // Out of sight and not close by: no work. margin: metres to spare around them.
  idle(p, margin) { if (p.far === undefined || p.far < 24 || p.born || this.awake || this.draw.seen(p, margin)) { if (p.asleep) { p.asleep = false; p.born = true; p.k = p.end = null; } return false; } if (!p.asleep) { p.asleep = true; this.draw.hold(p.row); if (p.matrix) this.follow(p); } else if (p.matrix) this.follow(p); return true; }
  // Whoever does something of their own has to be planned for, which takes some milliseconds a person (act/index.js). In every frame a part of that is done (plan: so many milliseconds), for whoever is nearest and in sight.
  // While pictures of a film are taken (engine.shutter) each waits for everybody in it, and those come first, whoever else stands nearer: the city hardly moves there, and whoever began by standing about would do so for seconds.
  plans(time, cam) {
    const a = this.acts, L = this.next ??= [], film = p => !!this.engine.shutter && !(p.far > 95) && this.draw.seen(p, 3); if (!a) return; L.length = 0; for (const l of [this.stands, this.riders]) for (const p of l) if (waits(p) || p.body?.cold && p.far < 42) L.push(p); if (!L.length) return;
    if (L.length > 1) { for (const p of L) p.rank = (p.far ?? Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z)) * (this.draw.seen(p, 3) ? 1 : 2) - (film(p) ? 1e6 : 0); L.sort((p, q) => p.rank - q.rank); }
    for (let i = 0, t = performance.now(), end = t + (this.plan ?? 1.2); i < L.length && (t < end || film(L[i])); i++, t = performance.now()) { const p = L[i], r = a.prepare(p, time, film(p) ? Infinity : end); if (r === null) continue; if (!r) return; p.done = p.clip; if (p.asleep) p.was = null; }
  }
  follow(p) { const M = typeof p.matrix === 'function' ? p.matrix() : p.matrix, e = M?.elements; if (!e) return; const { lx, ly, lz } = p; p.x = e[0] * lx + e[4] * ly + e[8] * lz + e[12]; p.y = e[1] * lx + e[5] * ly + e[9] * lz + e[13]; p.z = e[2] * lx + e[6] * ly + e[10] * lz + e[14]; }
  async settle(first) { await this.draw.settle(this.engine.camera, first); if (!first && this.coming) { await this.coming; for (const l of [this.stands, this.riders]) for (const p of l) { if (waits(p)) { this.acts.ready(p); p.done = p.clip; } p.was = null; } /* for a still picture everybody is at it, with everything in their hands */ const S = this.acts.kit?.geo.shelf; if (S) S.hurry = performance.now() + 10000; await this.draw.settle(this.engine.camera); } }
  // Where a walker is at this moment, for whoever walks beside them.
  now(p) { return p.w.view(this.part ?? 1e-6); }
  birth(p) { if (p.born) { p.born = false; this.draw.fresh(p.row); } }
  // In a vehicle: posed in its frame, then moved with it.
  ride(p, time, cam, table) {
    const M = typeof p.matrix === 'function' ? p.matrix() : p.matrix, near = p.slot >= 0, S = this.tmp ??= new Float64Array(ROW), out = near ? p.exact ??= new Float64Array(ROW) : table, o = near ? 0 : p.row * ROW, done = () => { if (near) table.set(out, p.row * ROW); }, e = M?.elements; p.x = p.lx; p.y = p.ly; p.z = p.lz; if (e) { carried(p, e, time); const dx = e[12] - cam.x, dz = e[14] - cam.z; if (Math.min(p.far ?? 1e9, Math.hypot(dx, dz)) < 20 /* or a long lens brings them near */ || p.was || waits(p)) { p.k = null; if (!show(this, p, time, S, 0)) { this.follow(p); out.fill(0, o, o + ROW); done(); return; } } else this.keyed(p, time, 10, S, 0); } else if (!show(this, p, time, S, 0)) { out.fill(0, o, o + ROW); done(); return; }
    if (!e) out.set(S, o); else { for (let k = 0; k < ROW; k += 12) for (let r = 0; r < 3; r++) { const a = e[r], b = e[r + 4], c = e[r + 8], q = o + k + r * 4; for (let j = 0; j < 3; j++) out[q + j] = a * S[k + j] + b * S[k + 4 + j] + c * S[k + 8 + j]; out[q + 3] = a * S[k + 3] + b * S[k + 7] + c * S[k + 11] + e[r + 12]; } const { lx, ly, lz } = p; p.x = e[0] * lx + e[4] * ly + e[8] * lz + e[12]; p.y = e[1] * lx + e[5] * ly + e[9] * lz + e[13]; p.z = e[2] * lx + e[6] * ly + e[10] * lz + e[14]; } done(); this.birth(p);
  }
  // People some way off: posed a few times a second and blended in between, and with them what they hold.
  keyed(p, time, hz, out, o) { const x = time * hz + p.row * .618, k = Math.floor(x), f = x - k, S = p.K, H = p.KH ??= [[], []], t = q => (q - p.row * .618) / hz; if (p.k !== k || p.hz !== hz) { if (p.hz === hz && p.k === k - 1) { S.reverse(); H.reverse(); this.still(p, t(k + 1), S[1], 0); keep(H[1], p); } else { this.still(p, t(k), S[0], 0); keep(H[0], p); this.still(p, t(k + 1), S[1], 0); keep(H[1], p); } p.k = k; p.hz = hz; } this.holds(p, f); const [A, B2] = S, g = 1 - f; for (let i = 0; i < ROW; i++) out[o + i] = A[i] * g + B2[i] * f; }
  holds(p, f) { const [A, B2] = p.KH, L = p.shown ??= []; p.count = A.length || B2.length ? carry(L, A, B2, f) : 0; p.items = p.count ? L : null; if (p.count) p.place = HERE; }
  stride(p, a, out, o) { const part = this.part; try { this.steps(p, a, out, o); } finally { this.part = part; } }
  steps(p, a, out, o) { const S = p.KW ??= [new Float32Array(ROW), new Float32Array(ROW)], H = p.KH ??= [[], []]; if (p.end !== this.simT) { if (p.end !== null && Math.abs(p.end - (this.simT - TICK)) < 1e-6) { S.reverse(); H.reverse(); } else { this.part = 1e-6; this.walk(p, p.w.view(1e-6), this.simT - TICK, S[0], 0); keep(H[0], p); } this.part = TICK; this.walk(p, p.w.view(TICK), this.simT, S[1], 0); keep(H[1], p); p.end = this.simT; } this.holds(p, a / TICK); const [A, B2] = S, f = a / TICK, g = 1 - f; for (let i = 0; i < ROW; i++) out[o + i] = A[i] * g + B2[i] * f; }

  // Standing or sitting at p.x, p.y, p.z.
  still(p, time, out, o) {
    if (!DOING[p.clip]) { if (!this.acts) { this.more(); out.fill(0, o, o + ROW); return; } if (this.acts.still(p, time, out, o)) return; } p.items = null;
    const b = p.b, t = time + p.phase + p.seed * 3.7, r = p.reel; if (p.group && p.clip !== 'phone') this.converse(p, time, t); else r.at(t, L, P); settle(L); this.shape(p); const k = b.k * (b.p.bind[B.pelvis * 3 + 1] / (p.v.it.sex === 'f' ? .923 : .895)), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), px = P[0] * k, pz = P[2] * k; let y0 = p.y;
    if (p.sits) y0 = p.y + b.k * .105 - P[1] * k; // the clip's seat height does not matter: hips go on this seat
    K.forward(b, L, p.x + cy * px + sy * pz, y0 + P[1] * k, p.z - sy * px + cy * pz, p.yaw); this.gaze(p, b, time);
    if (p.sits) this.feetSit(p, b); else this.feet(p, b); if (p.pole) this.grip(p, b); this.end(p, b, HELD[p.clip] ?? p.carry, out, o);
  }
  // Puts whatever they hold into their hands and writes the pose.
  end(p, b, kind, out, o, share = 1) { const h = kind && !(p.far > 90) ? hold(p, b, L, kind, share) : null; K.finish(b, out, o); if (h) { p.thing = this.A.things[h.thing]; p.thingMode = h.mode; p.grasp = h.at; out.set(h.m, o + B.propR * 12); } else p.thing = p.grasp = null; }
  // In conversation: talking with the hands while it is their turn, listening otherwise.
  converse(p, time, t) { const g = p.group, s = speaker(g, time), on = k => k === g.all.indexOf(p) ? 1 : 0, now = on(s.i), u = time - s.a; let w = now; if (u < .8) { const old = on(turn(g, s.k - 1)); w = old + (now - old) * ease(0, .8, u); } if (w < 1) p.hear.at(t, L, P, 1 - w, true); if (w > 0) { const x = P[0], y = P[1], z = P[2]; p.speak.at(t, L, P, w, w >= 1); if (w < 1) { P[0] = x + (P[0] - x) * w; P[1] = y + (P[1] - y) * w; P[2] = z + (P[2] - z) * w; } } }
  // Differences between bodies: arms that hang lie at the own sides, others keep clear of wider hips (act/hang.js).
  shape(p, L1 = L, hangs = !p.sits) { hang(p, L1, hangs); }
  // Puts the feet of a standing pose on uneven ground: the hips sink until both reach, then each leg bends as it must.
  feet(p, b) {
    const g = p.ground; if (!g) return; const f = FT; let low = 0, high = -9; for (let i = 0; i < 2; i++) { const k = I.foot[i] * 3, h = g(T[k], T[k + 2]), d = clamp(h - p.y, -.35, .35); f[i].d = d; f[i].x = T[k]; f[i].y = T[k + 1] + d; f[i].z = T[k + 2]; low = Math.min(low, d); high = Math.max(high, d); } const drop = Math.min(0, low + .012) + Math.min(0, high) * 0; if (!drop && high < .003) return;
    const N = p.gn ??= this.slope(p, g); for (let i = 0; i < MOVED; i++) T[i * 3 + 1] += drop; for (let i = 0; i < 2; i++) { const a = I.foot[i], n = N[i]; K.leg(b, i, f[i].x, f[i].y, f[i].z); K.swing(q4, 0, 1, 0, n[0], n[1], n[2]); K.turn(a, q4); K.turn(I.toe[i], q4); K.place(b, I.toe[i]); }
  }
  slope(p, g) { return [0, 1].map(i => { const k = I.foot[i] * 3, x = T[k], z = T[k + 2], s = .09, d = (a, b2) => { const v = a - b2; return Math.abs(v) > .09 ? 0 : v / (2 * s); }, gx = d(g(x + s, z), g(x - s, z)), gz = d(g(x, z + s), g(x, z - s)), l = 1 / Math.hypot(gx, 1, gz); return [-gx * l, l, -gz * l]; }); }
  feetSit(p, b) { const f = p.y - p.drop; for (let i = 0; i < 2; i++) { const k = I.foot[i] * 3, y = f + b.foot[i].h, a = Math.atan2(2 * (Q[I.foot[i] * 4] * Q[I.foot[i] * 4 + 2] + Q[I.foot[i] * 4 + 1] * Q[I.foot[i] * 4 + 3]), 1 - 2 * (Q[I.foot[i] * 4] ** 2 + Q[I.foot[i] * 4 + 1] ** 2)); K.leg(b, i, T[k], y, T[k + 2]); K.sole(b, i, a, 0, 0, 0, 1, 0); } }
  // One hand round a pole: p.pole = [x, y, z] of the place to hold.
  grip(p, b) { const q = p.pole, i = p.hand ?? (p.hand = (() => { const dx = q[0] - p.x, dz = q[2] - p.z; return dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw) > 0 ? 0 : 1; })()), s = i ? -1 : 1, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), a = I.arm[i] * 3, y = clamp(T[a + 1] + .02, q[1] - .5, q[1] + .5); K.hand(b, L, i, q[0] - sy * .05 + cy * s * .02, y, q[2] - cy * .05 - sy * s * .02, cy * s * .7, -1, -sy * s * .7); K.below(b, L, I.hand[i]); }
  // Head and eyes towards whatever holds their attention, as far as a neck goes; then the face.
  gaze(p, b, time) {
    const n = p.reel.now?.name, u = p.reel.nowT, m = mode, hold = n === 'take_picture', up = hold && u > .22 && u < .84, near = p.clip === 'selfie' || p.clip === 'sitphone'; m.screen = up || near || /textmessage/.test(n) ? 2 : 0; m.mood = MOOD[p.clip] ?? null; m.aim = null; m.effort = 0; m.voice = true; p.cam = null; if (hold && u > .3 && u < .75) { const a = I.hand[1] * 3; p.cam = [T[a], T[a + 1] + .06, T[a + 2]]; }
    if (near && p.grasp) this.toward(p, b, p.grasp, p.clip === 'selfie' ? .7 : .5); else if (up && p.look?.b) { const o = p.look, a = I.eye[0] * 3; E2[0] = o.x - T[a]; E2[1] = o.y + o.H * .72 - T[a + 1]; E2[2] = o.z - T[a + 2]; this.head(p, b, E2, ease(.22, .36, u) * (1 - ease(.72, .84, u)) * .9); }
    if ((p.look || p.group || wary(p)) && !m.screen) { attend(p, time, E1, E2); m.aim = E1; this.head(p, b, E2, 1); } if (p.far > 45) p.face = p.lids = null; else if (!p.matrix || p.far < 14) animate(p, time, m, p.matrix ? null : frame.uSunDir.value);
  }
  toward(p, b, q, share) { const a = I.eye[0] * 3; E2[0] = q[0] - T[a]; E2[1] = q[1] - T[a + 1]; E2[2] = q[2] - T[a + 2]; this.head(p, b, E2, share); }
  head(p, b, d, share, L1 = L) {
    const n = B.neck; K.rot(Q, B.spine2 * 4, 0, 0, 1, V); const l = 1 / (Math.hypot(d[0], d[1], d[2]) || 1), dx = d[0] * l, dy = d[1] * l, dz = d[2] * l, dot = dx * V[0] + dy * V[1] + dz * V[2], far = Math.acos(clamp(dot, -1, 1)); if (far > 2.4) return; const keep = (far > 1.15 ? 1.15 / far : 1) * share; // no further than the neck allows
    for (const [bone, w] of [[n, .40], [B.head, .72]]) { K.rot(Q, B.head * 4, 0, 0, 1, W3); K.swing(q4, W3[0], W3[1], W3[2], dx, dy, dz); const a = Math.acos(clamp(q4[3], -1, 1)) * 2, m = Math.min(w * keep, 1.0 / Math.max(a, 1e-3)); q5[0] = 0; q5[1] = 0; q5[2] = 0; q5[3] = 1; K.mix(q4, 0, q5, 0, q4, 0, m); K.turn(bone, q4); K.below(b, L1, bone); }
  }
  // The captured walks of somebody, in step with their footprints, with weight w.
  pace(p, s, time, L, w) {
    const [, Bf, A, N] = s.F, sA = A.side, len = lerp(Math.hypot(A.x - Bf.x, A.z - Bf.z), Math.hypot(N.x - A.x, N.z - A.z), s.p), full = clamp(len / (p.w.L0 * .92), 0, 1), k = ease(.12, .9, full), [g1, g2, mix] = p.gait, tm = g => { const a = sA ? g.gait.R : g.gait.L, e = sA ? g.gait.L : g.gait.R, d = ((e - a) % 1 + 1) % 1; return ((a + d * s.p) % 1) * g.dur; };
    add(g1, tm(g1), (1 - mix) * k * w, L, true); if (mix > .02) add(g2, tm(g2), mix * k * w, L, false); if (k < .999) p.idle.at(time + p.seed, L, P, (1 - k) * w, false); // short steps and standing feet: arms come to rest
  }
  // On the move: legs and hips from the footstep planner, everything else from a captured walk running in step with it.
  walk(p, s, time, out, o, spread = 0) {
    const w = p.w, b = p.b, c = C, go = p.go; w.pose(c, s); const A = s.F[2], sA = A.side, Bf = s.F[1], N = s.F[3]; if (!go?.clips?.(this, p, s, time, L)) this.pace(p, s, time, L, 1);
    for (const q of p.old ? [p.old, p] : [p]) if (q.act) { const m = Math.min(ease(0, .9, time - q.ta), q.tr == null ? 1 : 1 - ease(0, .75, time - q.tr)); if (m > 0) { settle(L); for (let i = 0; i < L.length; i++) L[i] *= 1 - m; const R = q.act.reel ??= new Reel(this.M, q.act.clip, p.v.it.sex, q.act.seed, 4); R.at(q.act.t0 + time - q.ta, L, P, m, false); } else if (q.tr != null && time > q.tr) { if (q === p) p.act = null; else p.old = null; } } settle(L); this.shape(p); go?.before?.(this, p, L, s, time); p.load?.before?.(this, p, L, s, time); p.clasp?.before(this, p, L, s);
    w.where(at, s); const yaw = at.w, gA = Bf.g * (1 - s.p) * (1 - s.p) * .5 + A.g * (.5 + s.p - s.p * s.p) + N.g * s.p * s.p * .5, lean = (gA > 0 ? gA * 34 : gA * 12) * D + (A.stair > 0 || N.stair > 0 ? 5 * D : 0); if (Math.abs(lean) > .004) for (const [i, m] of [[B.pelvis, .3], [B.spine1, .45], [B.spine2, .35]]) { K.about(q4, 1, 0, 0, lean * m); K.mul(q5, 0, q4, 0, L, i * 4); for (let j = 0; j < 4; j++) L[i * 4 + j] = q5[j]; }
    // The planner gives the height of the hip joints; never let a planted leg be asked for more than its length.
    K.about(q4, 0, 1, 0, yaw); K.mul(q5, 0, q4, 0, L, 0); let y = c.y, hx = 0, hy = 0, hz = 0; const hip = i => { const t = I.thigh[i] * 3; K.rot(q5, 0, b.off[t], b.off[t + 1], b.off[t + 2], V); return V; }; hip(0); hx = V[0]; hy = V[1]; hz = V[2]; hip(1); hx = (hx + V[0]) / 2; hy = (hy + V[1]) / 2; hz = (hz + V[2]) / 2; const set = go?.set ?? p.load?.set ?? 0, X = c.x - hx - Math.sin(yaw) * set, Z = c.z - hz - Math.cos(yaw) * set; y -= hy; for (let i = 0; i < 2; i++) { hip(i); const f = c.foot[i], M = b.L * .9985, ex = X + V[0] - f.x, ez = Z + V[2] - f.z, e = M * M - ex * ex - ez * ez, top = f.y + Math.sqrt(Math.max(.01, e)) - V[1]; if (y > top) y = lerp(y, top, i === sA || s.p < .3 || s === this.driver && s.steps ? 1 : .6); }
    K.forward(b, L, X, y, Z, yaw); { const e = this.engine.camera.position, dx = e.x - X, dz = e.z - Z, d = Math.hypot(dx, dz); p.yaw = yaw; p.steps = lerp(p.steps ?? 0, A.stair !== 0 || N.stair !== 0 ? 1 : 0, .04); EYE[0] = e.x; EYE[1] = e.y; EYE[2] = e.z; attend(p, time, E1, E2, d < 5 && d > .4 && (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d > .4 ? EYE : null); const read = p.carry === 'text-walk' && !p.act && p.grasp && spell(p.seed + 21, time, 5, S5).k % 4; if (read) this.toward(p, b, p.grasp, .55); else this.head(p, b, E2, .62); if (p.far < 16) { const m = mode, n = p.act?.reel?.now?.name; m.screen = read || n && /take_picture|textmessage/.test(n) && p.act.reel.nowT > .2 && p.act.reel.nowT < .85 ? 2 : 0; m.mood = m.screen ? 'work' : null; m.aim = E1; m.voice = true; p.effort = m.effort = gA > .08 ? clamp((gA - .08) * 6) : 0; animate(p, time, m, frame.uSunDir.value); } }
    for (let i = 0; i < 2; i++) { const f = c.foot[i]; K.leg(b, i, f.x + (i ? -spread : spread), f.y, f.z, f.yaw, .35); K.sole(b, i, f.yaw, f.pitch, f.toe, f.nx, f.ny, f.nz); } p.items = null; if (go?.after || p.load || p.clasp) this.acts.after(p, b, L, s, time, at, yaw); { const a = p.act?.reel ? HELD[p.act.clip] : null, m = a ? Math.min(ease(0, .9, time - p.ta), p.tr == null ? 1 : 1 - ease(0, .75, time - p.tr)) : 1; this.end(p, b, a ?? p.carry, out, o, a ? m : 1); }
  }
}
export { DOING as CLIPS };
