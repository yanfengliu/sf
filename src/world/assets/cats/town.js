// The cats of the ordinary city: on garden walls beside the sidewalk, on the landing before a street door, on window seats and cat trees behind the glass, on the bonnets of cars that stand at the curb. Few: about one for a block or two of homes, none in busy streets.
//   const t = await town(sf)     once, some time after the first picture (world/later.js)
//   t.update(dt, clock)          before every picture
//   t.cats                       who is there now: Map from the name of a place to its cat
//   await t.all()                for still pictures and tests: everybody in reach is there at once
// Who is where follows from the place, the day and the hour (rule.js), where one may lie from what the city knows about its walls, doors and rooms (places.js). Nobody comes or goes before one's eyes: a cat fades in far away or behind one's back.
// Whoever comes on foot is looked at, and when they come too near a cat outdoors gets up and leaves by a way that is there (away.js). It sits down a few metres on and stays as long as one sees it; to its place it comes back some minutes later. From somebody who flies past no cat runs away.
// Each cat is grown away from the page (build.worker.js), one after the other, the nearest first: without single hairs for a cat that is small in the picture, with them for one that is not.
import { frame } from '../../../engine/materials.js';
import { pose } from '../../objects.js';
import { HOME, sheetAt } from '../../sheets.js';
import { Away, around } from './away.js';
import { hash } from './coats.js';
import { FAR_OFF, NEAR_BY, Near } from './near.js';
import { SQUARE, apart, bonnet, landing, perch, walls } from './places.js';
import { Roam } from './roam.js';
import { living, poseAt, roams, there, turnAt, who } from './rule.js';
import { ALL } from './skel.js';

const { floor, round, hypot, max, min, abs, atan2, sin, cos, tan, PI } = Math, sat = x => max(0, min(1, x)), whole = (...p) => p.map(v => round(v * 4));
const REACH = 95, CARS = 60, HOMES = 30, MOST = 6, INSIDE = 3; // metres: how far away a cat outdoors, one on a car and one behind a window are drawn; at most so many at a time, and so many of them in houses
const BUSY = new Set(['tertiary', 'secondary', 'primary', 'trunk']), TALL = 0.28, FINE = 46, SOON = 24, SHY = 20; // height of a cat (m); dots it is high in the picture before its hairs are drawn, and before they are grown; nearer than SHY metres nobody appears while one looks
const HOW = { goes: { grown: { ...FAR_OFF.grown, pose: 'stand', moves: true }, drawn: FAR_OFF.drawn }, far: FAR_OFF, close: NEAR_BY, mover: { grown: { ...NEAR_BY.grown, pose: 'stand', moves: true }, drawn: NEAR_BY.drawn } }, KEPT = 14; // how many grown ones are kept
const HEARS = 20, READY = 13, THINKS = 9, ALONE = 6, ROW = new Float64Array(ALL); // metres to somebody on foot: from there it looks where it could go, from there the cat that can move is grown, from there it chooses; farther away than ALONE and unseen it may be gone

class Cat {
  constructor(place, sf) { Object.assign(this, place, { sf, show: 0, share: 0, far: null, close: null, want: true, watch: 0, see: { left: 0, down: 0, near: 0 }, gone: false }); this.id = who(place.key); const seed = this.id.seed * 97 + (abs(place.key[0]) % 89); this.lives = living({ pose: this.pose, seed, dim: place.room ? 0.6 : 0 }); this.state = t => this.lives(t, this.see);
    this.seed = seed; this.awake = null; this.from = this.at; this.roam = null; this.half = -1; this.sits = 0; if (this.roams) this.state = t => this.paces(t); this.mover = null; this.away = null; this.out = 0; /* 1: the one that moves is the one that is seen */ this.left = false; this.unseen = 0; }
  // One that walks to and fro is grown standing from the start, and so is what is seen from afar of one that has left
  way(how) { return !this.roams && !this.left || how === 'mover' ? how : how === 'close' ? 'mover' : 'goes'; }
  called(how) { const { coat, build, seed } = this.id, h = this.way(how); return [coat, build, seed, h === 'mover' || h === 'goes' ? '' : this.pose, h].join(' '); }
  ask(how) { const { coat, build, seed } = this.id; return { coat, build, seed, pose: this.pose, ...HOW[this.way(how)].grown }; }
  async put(how, d) { const r = this.room, goes = how === 'mover' || this.left, F = this.left ? this.away.base : this, n = new Near(this.sf.engine, d, { light: r ? this.sf.inside.light : null, room: () => (r && !r.leaving && r.slot >= 0 ? r : null), at: F.at, dir: F.dir, up: goes || this.roams ? null : this.up, state: goes ? t => this.carries(t) : this.state, reach: REACH * 1.2, ...HOW[how].drawn }); n.show = 0; n.goes = goes; await n.open(); if (this.gone || this.left && !goes) return n.remove(); this[how] = n; if (this.left) n.lay(this.away.base.at, this.away.base.dir); if (this.roams) { const E = this.roam.ends[max(0, this.half)]; n.lay(E.at, E.dir); } }
  // ---- to and fro on its wall (roam.js). First, a little before every picture, the walk is worked out; where the wall is no good for it the cat stays where it is
  plans(ms) { const R = this.roam ??= new Roam({ at: this.at, dir: this.along, seed: this.seed }, around(this.sf, this.at, this.fences)); if (R.step(ms) === false) { this.roams = false; this.state = t => this.lives(t, this.see); } }
  // Where it is now. At each end its frame changes. dt: above 0 while somebody comes, then it does not set off
  paced(clock, dt) { const R = this.roam; if (this.sits > 0 && this.sits < 0.5) R.late -= dt; const h = R.half(clock), E = R.ends[h]; if (h !== this.half) { this.half = h; if (this.away?.base.at !== E.at) this.away = null; for (const n of [this.far, this.close]) n?.lay(E.at, E.dir); } this.sits = R.at(clock, h, ROW).sits; const w = this.sits ? E : R.where(h, ROW); this.at = w.at; this.dir = w.dir; for (const n of [this.far, this.close]) if (n) n.spot = [w.at[0], w.at[1] + 0.12, w.at[2]]; }
  paces(t) { this.awake ??= living({ pose: 'sit', seed: this.seed }); const s = this.awake(t, this.see), { floor, calm } = this.roam.at(t, this.half, ROW); s.row = ROW; s.floor = floor; if (calm < 1) s.look = s.look.map(v => v * calm); return s; }
  // Would they be at one of its ends before it sits there?
  comes(who) { const R = this.roam, long = 1 + (R.parts[this.half]?.trip.long ?? 9); return R.ends.some(({ at }) => { const x = who.x - at[0], z = who.z - at[2], d = hypot(x, z), v = -(x * who.vx + z * who.vz) / max(0.1, d); return d < 3.2 || d - 3.5 < v * long; }); }
  // ---- somebody on foot. who: { on, x, y, z, vx, vz }; fences: see away.js
  think(who, d, fences) { const E = this.roams ? this.roam.ends[this.sits ? this.half : 1 - this.half] : null /* on its walk it thinks of the end it comes to */, A = this.away ??= new Away(E ? { ...E, pose: 'sit', seed: this.seed, sat: true } : { at: this.at, dir: this.dir, up: this.up, pose: this.pose, seed: this.seed }, around(this.sf, E?.at ?? this.at, fences)); A.think(d < THINKS ? 0.25 : 0.15, d < THINKS ? who : null); }
  // Is it time to leave? Then it does. On its way it knows where it is
  leave(dt, clock, who, d) {
    const A = this.away; if (!A || this.roams && !(this.sits && this.close)) return; if (A.t0 === null) { const T = this.at, v = -((who.x - T[0]) * who.vx + (who.z - T[2]) * who.vz) / max(0.1, hypot(who.x - T[0], who.z - T[2])); if (!who.on || !this.mover && !this.roams || !A.good || !A.due(d, v) || this.pose === 'wash' && this.see.near < 0.98) return; A.go(clock); this.left = true; if (this.roams) { this.roams = false; this.mover = this.close; this.mover.goes = true; this.mover.state = t => this.carries(t); this.close = null; this.far?.remove(); this.far = null; this.out = 1; } }
    if (clock > A.ends) { const N = A.next(); Object.assign(this, N, { away: new Away({ ...N, seed: this.seed }, around(this.sf, N.at, this.fences)) }); for (const n of this.goers()) n.lay(N.at, N.dir); this.out = 1; return; } this.out = min(1, this.out + dt / 0.2); A.at(clock, ROW); const w = A.where(ROW); this.at = w.at; this.dir = w.dir; for (const n of this.goers()) n.spot = [w.at[0], w.at[1] + 0.12, w.at[2]];
  }
  // Those that go with it: the one for near by, and the one for afar once it has left
  goers() { return [this.mover, this.far].filter(n => n?.goes); }
  // How the one that moves holds itself: it looks at whoever comes until it goes and again when it sits, on its way it looks ahead and has its ears back
  carries(t) { this.awake ??= living({ pose: 'sit', seed: this.seed }); const s = this.awake(t, this.see), { floor, calm } = this.away.at(t, ROW); s.row = ROW; s.floor = floor; if (calm < 1) { s.look = s.look.map(v => v * calm); s.ear = s.ear.map(e => [e[0] + 20 * (1 - calm), e[1] + 6 * (1 - calm), e[2]]); } return s; }
  // eye: whoever it may look at; d: metres to the camera; dots: how high the cat is in the picture; seen: it lies in the picture
  move(dt, eye, d, dots, seen, foot = false) {
    const { mover, out } = this, alone = out >= 1 && mover; if (alone) for (const k of ['far', 'close']) if (this[k] && !this[k].goes) { this[k].remove(); this[k] = null; }
    const { far } = this, close = alone ? mover : this.close, any = far || close || out > 0 && mover, fine = close && (!far || dots > FINE * (this.share > 0.5 ? 0.88 : 1.12)) ? 1 : 0, was = this.show; if (!any) return;
    this.show = sat(was + (this.want && (was > 0 || !seen || d > SHY || this.sure) ? dt / (this.room ? 0.9 : 0.4) : this.want ? 0 : -dt / 0.5)); if (this.sure) this.show = this.want ? 1 : 0; this.share = !far ? 1 : !close ? 0 : this.sure || !was ? fine : sat(this.share + (fine ? dt : -dt) / 0.35);
    if (out > 0 && !alone) this.share = this.share > 0.5 ? 1 : 0; const a = this.show, s = this.share; if (close) { close.show = a < 1 ? (s > 0.5 ? a : 0) : s; close.calm = false; } if (far) { far.show = a < 1 ? (s > 0.5 ? 0 : a) : s >= 1 ? 0 : s <= 0 ? 1 : -s; far.calm = d > 26 && !this.roams && !this.left; }
    if (mover && !alone) { mover.show = out; const b = s > 0.5 ? close : far; if (out > 0 && b) b.show = -out; }
    // It looks at whoever comes near. Asleep it lifts an eye
    const T = this.at, x = eye.x - T[0], y = eye.y - T[1] - 0.24, z = eye.z - T[2], k = sin(this.dir), c = cos(this.dir), l = x * c - z * k, f = x * k + z * c, h = hypot(x, y, z), to = foot && h < 5.5 || h < (this.pose === 'curl' ? 3.2 : 6.5) && f > -0.55 * hypot(l, f) ? 1 : 0; this.watch = sat(this.watch + (to ? dt / 0.45 : -dt / 0.9)); const w = this.watch, L = atan2(l, max(f, 0.001)) * 180 / PI, D = atan2(-y, hypot(l, f)) * 180 / PI, e = this.see, q = w < 0.02 ? 1 : 1 - Math.exp(-dt / 0.16); e.left += (L - e.left) * q; e.down += (D - e.down) * q; e.near = w * w * (3 - 2 * w);
  }
  remove() { this.gone = true; for (const n of [this.far, this.close, this.mover]) n?.remove(); this.far = this.close = this.mover = null; }
}

export class Town {
  // grown: what cats.js offers: a cat grown away from the page
  // curb: { cars, models } the cars of the detailed streets round the start (objects.js); those of all others are in sf.dress.parked
  constructor(sf, grown, curb = null) { Object.assign(this, { sf, grown, curb, start: null, late: 10000 /* ms after which a helper that says nothing is given up */, cats: new Map(), sheets: new Map(), kept: new Map(), lands: new Map(), next: 0, busy: false, sure: false, eye: null, speed: 0, helper: null, age: 0, scared: new Map() /* whose cat has left, and until when it stays away */, foot: { on: false, x: 0, y: 0, z: 0, vx: 0, vz: 0 } }); }
  // ---- places
  sheet(n) {
    if (n === HOME || !this.sf.sheets?.names?.has(n)) return null; let s = this.sheets.get(n); const again = s?.again < performance.now(); if (s && !again) return s.squares ? s : null; if (this.asked) return null; this.asked = n; this.sheets.set(n, s = {});
    s.soon = new Promise(ok => { const w = this.helper ??= new Worker(new URL('./places.worker.js', import.meta.url), { type: 'module' }), clock = setTimeout(() => end({ error: 'its helper says nothing', mute: true }), this.late), end = d => { clearTimeout(clock); this.asked = null; w.terminate(); this.helper = null; if (d.mute) { s.mute = true; if (!again) s.again = performance.now() + 60000; } /* it is asked for once more, by a new helper */ if (d.error) console.warn('[sf] no garden walls for cats on sheet', n, d.error); s.loud = d.loud ?? []; s.fences = d.fences ?? []; s.squares = new Map((d.squares ?? []).map(q => [q.sx + ',' + q.sz, q])); if (this.sheets.size > 6) this.sheets.delete(this.sheets.keys().next().value); ok(s); }; w.onmessage = ({ data }) => end(data); w.onerror = e => end({ error: e.message }); w.postMessage({ n }); }); return null;
  }
  // The streets where no cat sits: from the map sheet, round the start from the list of streets
  loud(x, z) { const n = sheetAt(x, z), I = this.sf.info?.streets, s = n === HOME ? this.start ??= I ? { loud: I.filter(q => BUSY.has(q.kind)).flatMap(q => q.p.slice(1).flatMap((p, i) => [...q.p[i], ...p])) } : null : this.sheets.get(n); if (!s?.loud) return false; for (let i = 0, L = s.loud; i < L.length; i += 4) if (abs(L[i] - x) < 90 && abs(L[i + 1] - z) < 90 && apart(x, z, L[i], L[i + 1], L[i + 2], L[i + 3]) < 17) return true; return false; }
  // The top of the wall as it is drawn: level enough and wide enough, or no place
  onWall([x, z, along, walk, , busy], key, day, hour) {
    const S = this.sf.sheets, y = S.at(x, z); if (y === null || y === undefined || this.sf.solids?.inside?.(x, z)) return null; const tx = sin(along), tz = cos(along), nx = sin(walk), nz = cos(walk), a = S.at(x + tx * 0.24, z + tz * 0.24), b = S.at(x - tx * 0.24, z - tz * 0.24); if (!(abs(a - b) < 0.05 && abs((a + b) / 2 - y) < 0.015)) return null;
    for (const e of [-0.1, 0.1]) if (!(abs(S.at(x + nx * e, z + nz * e) - y) < 0.02)) return null; if (!(y - S.at(x + nx * 0.7, z + nz * 0.7) > 0.3)) return null; const r = (a - b) / 0.48, turn = turnAt(key, day, hour); return { at: [x, y, z], dir: along + (turn < 0 ? PI : 0), up: [-tx * r, 1, -tz * r], pose: poseAt('wall', key, day, hour), front: walk };
  }
  onSteps(h, i, key, day, hour) {
    let L = this.lands.get(key.join()); if (L === undefined) { L = null; const W = h.ways, y0 = W.foot, n = W.gates.length, first = floor(hash(...key, 41) * n); for (let j = 0; j < n && !L; j++) { const l = landing(W, (first + j) % n, hash(...key, 42) < 0.5 ? 1 : -1); if (!l) continue; const y = y0 + l.y, ox = sin(l.out), oz = cos(l.out), g = min(...[1.2, 2.4, 3.6].map(d => this.sf.groundAt(l.x + ox * d, l.z + oz * d))); if (y - g > 0.12 && y - g < 2.7 && !this.loud(l.x, l.z)) L = { at: [l.x, y, l.z], out: l.out }; } if (this.lands.size > 600) this.lands.clear(); this.lands.set(key.join(), L); }
    return L && { at: L.at, dir: L.out + turnAt(key, day, hour) * 0.9, up: null, pose: poseAt('landing', key, day, hour), front: L.out };
  }
  // Everybody who should be there now, the nearest first
  look(eye) {
    const { sf } = this, day = sf.day ?? 179, hour = sf.time ?? 12, out = [], add = (name, kind, key, p, more) => { if (this.scared.get(name) > this.age) return; const d = hypot(p.at[0] - eye.x, p.at[1] - eye.y, p.at[2] - eye.z); out.push({ name, kind, key, d, ...p, ...more }); };
    if (sf.sheets && eye.y - (sf.groundAt?.(eye.x, eye.z) ?? 0) < REACH) for (let sx = floor((eye.x - REACH) / SQUARE); sx <= floor((eye.x + REACH) / SQUARE); sx++) for (let sz = floor((eye.z - REACH) / SQUARE); sz <= floor((eye.z + REACH) / SQUARE); sz++) {
      const q = this.sheet(sheetAt((sx + 0.5) * SQUARE, (sz + 0.5) * SQUARE))?.squares.get(sx + ',' + sz); if (!q) continue; const key = [sx, sz, 5], first = floor(turnAt([sx, sz, 6], day, hour) * 50) + 50; for (let j = 0; j < q.list.length; j++) { const w = q.list[(first + j) % q.list.length]; if (hypot(w[0] - eye.x, w[1] - eye.z) > REACH) break; if (!there('wall', key, day, hour, w[5])) break; const p = this.onWall(w, key, day, hour); if (p) { add('wall ' + key, 'wall', key, p, roams(key, day, hour) ? { roams: true, along: w[2], pose: 'sit' } : null); break; } } }
    const car = (x, z, name, m) => { const key = [...whole(x, z), 8]; if (!there('car', key, day, hour) || this.loud(x, z)) return; const p = bonnet(name, m().elements, turnAt(key, day, hour)); if (p) add('car ' + key, 'car', key, { ...p, pose: poseAt('car', key, day, hour), stays: true }); };
    if (eye.y - (sf.groundAt?.(eye.x, eye.z) ?? 0) < CARS) { const P = sf.dress?.parked, C = this.curb; if (P?.around) for (const [, i] of P.around(eye.x, eye.z, CARS)) if (!(P.D[i * 8 + 6] >> 9) /* those in lots leave in the evening */) car(P.D[i * 8], P.D[i * 8 + 2], P.models[P.D[i * 8 + 6] & 15], () => P.matrix(i)); if (C) for (const c of C.cars) if (abs(c[1] - eye.x) < CARS && abs(c[3] - eye.z) < CARS) car(c[1], c[3], C.models[c[0]], () => pose(...c.slice(1, 7))); }
    const I = sf.inside; if (I?.houses) for (const [i, h] of I.houses) {
      if (!h.rooms?.size) continue; const r = I.stock.rec(i); if (!r || r.use && !/^[SM]RES$/.test(r.use)) continue; const k = [...whole(r.o[0], r.o[1]), 7]; if (h.ways?.gates.length && there('landing', k, day, hour)) { const p = this.onSteps(h, i, k, day, hour); if (p) add('steps ' + k, 'landing', k, p); }
      for (const m of h.rooms.values()) if (m.perch && m.slot >= 0 && !m.leaving) for (const q of m.perch) { const key = [...whole(q.at[0], q.at[2]), round(q.at[1])], kind = q.kind === 'cattree' ? 'cattree' : 'seat'; if (!there(kind, key, day, hour)) continue; const p = perch(q, m.wins); if (p) add('seat ' + key, 'home', key, { at: p.at, front: p.dir, dir: p.dir + turnAt(key, day, hour) * (kind === 'cattree' ? 0.5 : 0.25), up: null, pose: poseAt(kind === 'cattree' ? kind : p.wide < 0.4 ? 'narrow' : 'seat', key, day, hour), room: m }); } }
    const live = n => (this.cats.has(n) ? 0.8 : 1); out.sort((a, b) => a.d * live(a.name) - b.d * live(b.name)); let inn = 0; return out.filter(p => p.d < (p.room ? HOMES : REACH) && (!p.room || ++inn <= INSIDE)).slice(0, MOST);
  }
  // ---- a picture
  seen(p, cam) { const e = cam.matrixWorld.elements, x = p[0] - e[12], y = p[1] + 0.15 - e[13], z = p[2] - e[14], l = hypot(x, y, z) || 1, wide = tan(cam.fov * PI / 360) * hypot(1, cam.aspect); return -(x * e[8] + y * e[9] + z * e[10]) / l > cos(min(1.5, Math.atan(wide) + 0.6 / l)); }
  update(dt, clock) {
    const { sf } = this, e = sf.engine, cam = e.camera, eye = cam.position; if (this.stopped) return; if (sf.film?.on) { for (const c of this.cats.values()) for (const n of [c.far, c.close, c.mover]) if (n) n.show = 0; return; } // a film brings its own as long as it runs
    if (this.eye && dt > 0) this.speed += (min(200, hypot(eye.x - this.eye[0], eye.y - this.eye[1], eye.z - this.eye[2]) / dt) - this.speed) * min(1, dt * 3); this.eye = [eye.x, eye.y, eye.z];
    if ((this.next -= dt) <= 0) { this.next = 0.4; if (this.speed < 40) try { this.choose(this.look(eye), cam); } catch (e) { this.next = 60; console.error('[sf] places of cats', e); } } const one = e.h / (2 * tan(cam.fov * PI / 360));
    const F = this.walker(dt), to = c => hypot(c.at[0] - F.x, c.at[2] - F.z) + max(0, abs(c.at[1] + 1.6 - F.y) - 2.5); let next = null, near = HEARS; if (F.on) for (const c of this.cats.values()) { c.feet = to(c); if (!c.room && !c.stays && c.feet < near && !(c.away?.good && c.feet > 9) && (c.away?.t0 ?? null) === null && !(c.roams && !c.roam?.good)) { near = c.feet; next = c; } } const come = !!next; next ??= [...this.cats.values()].find(c => c.roams && !c.roam?.good); if (next) try { this.near(next); if (come) next.think(F, near, next.fences); else next.plans(0.25); } catch (e) { this.drop(next, e); } // one of them at a time
    for (const [name, c] of this.cats) try { if (c.roams && c.roam?.good) c.paced(clock, F.on && c.comes(F) ? dt : 0); if (c.away) c.leave(dt, clock, F, F.on ? c.feet : 99); const d = hypot(c.at[0] - eye.x, c.at[1] - eye.y, c.at[2] - eye.z); c.d = d; c.dots = TALL * one / max(d, 0.3); c.sure = this.sure; if (c.room && (c.room.leaving || c.room.slot < 0)) c.want = false; const seen = this.seen(c.at, cam); c.move(dt, F.on ? F : eye, d, c.dots, seen, F.on); if (c.left) { c.unseen = seen ? 0 : c.unseen + dt; if (c.want && (c.unseen > 1.5 && d > ALONE || d > REACH)) { c.want = false; this.scared.set(name, this.age + 300 + 300 * hash(...c.key, 51)); } } if (!c.want && (c.show <= 0 || !c.far && !c.close && !c.mover)) { c.remove(); this.cats.delete(name); } } catch (e) { this.drop(c, e); } this.work();
  }
  // One with which something goes wrong is taken out and does not come back; the others go on
  drop(c, e) { console.error('[sf] cat', c.name, e); c.remove(); this.cats.delete(c.name); this.scared.set(c.name, Infinity); }
  // The fences round it
  near(c) { return c.fences = this.sheets.get(sheetAt(c.at[0], c.at[2]))?.fences ?? c.fences; }
  // Somebody on foot: where they stand and how fast they go. The lens may look over their shoulder (app/shoulder.js)
  walker(dt) { const F = this.foot, C = this.sf.controls, p = C?.mode === 'walk' ? (C.cam ?? this.sf.engine.camera).position : null; this.age += dt; if (!p) { F.on = false; return F; } if (F.on && dt > 0) { const a = (p.x - F.x) / dt, b = (p.z - F.z) / dt, k = min(1, dt * 5); if (hypot(a, b) > 12) F.vx = F.vz = 0; else { F.vx += (a - F.vx) * k; F.vz += (b - F.vz) * k; } } else if (!F.on) F.vx = F.vz = 0; F.on = true; F.x = p.x; F.y = p.y; F.z = p.z; return F; }
  choose(list, cam) {
    const now = new Set(list.map(p => p.name)); for (const p of list) { const c = this.cats.get(p.name); if (c?.left) continue; if (!c) { if (this.cats.size < MOST + 2) this.cats.set(p.name, new Cat(p, this.sf)); } else if (c.pose === p.pose && hypot(c.from[0] - p.at[0], c.from[2] - p.at[2]) < 0.05) c.want = true; else if (!this.seen(c.at, cam) || c.d > 45) c.want = false; }
    for (const [n, c] of this.cats) if (!c.left && !now.has(n) && (c.room || !this.seen(c.at, cam) || c.d > 45)) c.want = false; // whoever is looked at stays until one looks away
  }
  // One cat after the other is grown, the one that needs it most first
  job() { let best = null, much = 0; for (const c of this.cats.values()) { if (!c.want) continue; const near = this.foot.on && !c.room && !c.stays && c.feet < READY, move = near && !c.roams && !c.mover, need = c.left ? (c.out >= 1 && !c.far && c.dots < FINE ? 'far' : null) : c.roams && !c.roam?.good ? null : c.roams && near && !c.close ? 'close' : move && (c.close || c.far) ? 'mover' : !c.close && c.dots > SOON ? 'close' : !c.far && (!c.close || c.dots < FINE) ? 'far' : null /* whoever was grown for near by needs the other one too as soon as one goes away */, k = (c.dots ?? 1) * (need === 'mover' ? 2 : need === 'far' && (c.close || c.left) ? 0.5 : 1); if (need && k > much && !(c.failed > 2)) { much = k; best = [c, need]; } } return best; }
  // A still picture waits for the sheet that has been asked for. -> false: its helper says nothing, then it waits for no other
  async waits() { const s = this.sheets.get(this.asked); await s?.soon; return !s?.mute; }
  async work() { if (this.busy || this.speed > 25 && !this.sure) return; const j = this.job(); if (!j) return; this.busy = true; const [c, how] = j; try { await c.put(how, await this.get(c, how)); } catch (e) { c.failed = (c.failed ?? 0) + 1; console.error('[sf] cat', e); this.busy = false; return false; } this.busy = false; }
  async get(c, how) { const k = c.called(how); let d = this.kept.get(k); if (d) this.kept.delete(k); else d = await this.grown(c.ask(how)); this.kept.set(k, d); if (this.kept.size > KEPT) this.kept.delete(this.kept.keys().next().value); return d; }
  async all() { const { sf } = this, cam = sf.engine.camera; this.sure = true; for (let k = 0; k < 9 && this.asked; k++) if (!await this.waits()) break; for (let k = 0; k < 4; k++) { this.look(cam.position); if (!this.asked || !await this.waits()) break; } this.next = 0; this.update(0, frame.uTime.value); for (const c of this.cats.values()) { this.near(c); while (c.roams && !c.roam?.good) c.plans(9); } this.update(0, frame.uTime.value); for (let k = 0, bad = 0; k < 40; k++) { while (this.busy) await new Promise(ok => setTimeout(ok, 20)); if (bad > 1 || !this.job()) break; if (await this.work() === false) bad++; } this.update(0, frame.uTime.value); return this; }
  close() { this.stopped = true; for (const c of this.cats.values()) c.remove(); this.cats.clear(); this.kept.clear(); this.helper?.terminate(); }
}
void walls;
