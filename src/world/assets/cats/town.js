// The cats of the ordinary city: on garden walls beside the sidewalk, on the landing before a street door, on window seats and cat trees behind the glass. Few: about one for a block or two of homes, none in busy streets.
//   const t = await town(sf)     once, some time after the first picture (world/later.js)
//   t.update(dt, clock)          before every picture
//   t.cats                       who is there now: Map from the name of a place to its cat
//   await t.all()                for still pictures and tests: everybody in reach is there at once
// Who is where follows from the place, the day and the hour (rule.js), where one may lie from what the city knows about its walls, doors and rooms (places.js). Nobody comes or goes before one's eyes: a cat fades in far away or behind one's back.
// Each cat is grown away from the page (build.worker.js), one after the other, the nearest first: without single hairs for a cat that is small in the picture, with them for one that is not.
import { frame } from '../../../engine/materials.js';
import { HOME, sheetAt } from '../../sheets.js';
import { hash } from './coats.js';
import { FAR_OFF, NEAR_BY, Near } from './near.js';
import { SQUARE, apart, landing, perch, walls } from './places.js';
import { living, poseAt, there, turnAt, who } from './rule.js';

const { floor, round, hypot, max, min, abs, atan2, sin, cos, tan, PI } = Math, sat = x => max(0, min(1, x)), whole = (...p) => p.map(v => round(v * 4));
const REACH = 95, HOMES = 30, MOST = 6, INSIDE = 3; // metres: how far away a cat outdoors and one behind a window are drawn; at most so many at a time, and so many of them in houses
const TALL = 0.28, FINE = 46, SOON = 24, SHY = 20; // height of a cat (m); dots it is high in the picture before its hairs are drawn, and before they are grown; nearer than SHY metres nobody appears while one looks
const HOW = { far: FAR_OFF, close: NEAR_BY }, KEPT = 14; // how many grown ones are kept

class Cat {
  constructor(place, sf) { Object.assign(this, place, { sf, show: 0, share: 0, far: null, close: null, want: true, watch: 0, see: { left: 0, down: 0, near: 0 }, gone: false }); this.id = who(place.key); this.lives = living({ pose: this.pose, seed: this.id.seed * 97 + (abs(place.key[0]) % 89), dim: place.room ? 0.6 : 0 }); this.state = t => this.lives(t, this.see); }
  called(how) { const { coat, build, seed } = this.id; return [coat, build, seed, this.pose, how].join(' '); }
  ask(how) { const { coat, build, seed } = this.id; return { coat, build, seed, pose: this.pose, ...HOW[how].grown }; }
  async put(how, d) { const r = this.room, n = new Near(this.sf.engine, d, { light: r ? this.sf.inside.light : null, room: () => (r && !r.leaving && r.slot >= 0 ? r : null), at: this.at, dir: this.dir, up: this.up, state: this.state, reach: REACH * 1.2, ...HOW[how].drawn }); n.show = 0; await n.open(); if (this.gone) return n.remove(); this[how] = n; }
  // eye: the camera; d: metres to it; dots: how high the cat is in the picture; seen: it lies in the picture
  move(dt, eye, d, dots, seen) {
    const { far, close } = this, any = far || close, fine = close && (!far || dots > FINE * (this.share > 0.5 ? 0.88 : 1.12)) ? 1 : 0, was = this.show; if (!any) return;
    this.show = sat(was + (this.want && (was > 0 || !seen || d > SHY || this.sure) ? dt / (this.room ? 0.9 : 0.4) : this.want ? 0 : -dt / 0.5)); if (this.sure) this.show = this.want ? 1 : 0; this.share = !far ? 1 : !close ? 0 : this.sure || !was ? fine : sat(this.share + (fine ? dt : -dt) / 0.35);
    const a = this.show, s = this.share; if (close) { close.show = a < 1 ? (s > 0.5 ? a : 0) : s; close.calm = false; } if (far) { far.show = a < 1 ? (s > 0.5 ? 0 : a) : s >= 1 ? 0 : s <= 0 ? 1 : -s; far.calm = d > 26; }
    // It looks at whoever comes near. Asleep it lifts an eye
    const T = this.at, x = eye.x - T[0], y = eye.y - T[1] - 0.24, z = eye.z - T[2], k = sin(this.dir), c = cos(this.dir), l = x * c - z * k, f = x * k + z * c, to = d < (this.pose === 'curl' ? 3.2 : 6.5) && f > -0.55 * hypot(l, f) ? 1 : 0; this.watch = sat(this.watch + (to ? dt / 0.45 : -dt / 0.9)); const w = this.watch, L = atan2(l, max(f, 0.001)) * 180 / PI, D = atan2(-y, hypot(l, f)) * 180 / PI, e = this.see, q = w < 0.02 ? 1 : 1 - Math.exp(-dt / 0.16); e.left += (L - e.left) * q; e.down += (D - e.down) * q; e.near = w * w * (3 - 2 * w);
  }
  remove() { this.gone = true; this.far?.remove(); this.close?.remove(); this.far = this.close = null; }
}

export class Town {
  // grown: what cats.js offers: a cat grown away from the page
  constructor(sf, grown) { Object.assign(this, { sf, grown, late: 10000 /* ms after which a helper that says nothing is given up */, cats: new Map(), sheets: new Map(), kept: new Map(), lands: new Map(), next: 0, busy: false, sure: false, eye: null, speed: 0, helper: null }); }
  // ---- places
  sheet(n) {
    if (n === HOME || !this.sf.sheets?.names?.has(n)) return null; let s = this.sheets.get(n); const again = s?.again < performance.now(); if (s && !again) return s.squares ? s : null; if (this.asked) return null; this.asked = n; this.sheets.set(n, s = {});
    s.soon = new Promise(ok => { const w = this.helper ??= new Worker(new URL('./places.worker.js', import.meta.url), { type: 'module' }), clock = setTimeout(() => end({ error: 'its helper says nothing', mute: true }), this.late), end = d => { clearTimeout(clock); this.asked = null; w.terminate(); this.helper = null; if (d.mute) { s.mute = true; if (!again) s.again = performance.now() + 60000; } /* it is asked for once more, by a new helper */ if (d.error) console.warn('[sf] no garden walls for cats on sheet', n, d.error); s.loud = d.loud ?? []; s.squares = new Map((d.squares ?? []).map(q => [q.sx + ',' + q.sz, q])); if (this.sheets.size > 6) this.sheets.delete(this.sheets.keys().next().value); ok(s); }; w.onmessage = ({ data }) => end(data); w.onerror = e => end({ error: e.message }); w.postMessage({ n }); }); return null;
  }
  loud(x, z) { const s = this.sheets.get(sheetAt(x, z)); if (!s?.loud) return false; for (let i = 0, L = s.loud; i < L.length; i += 4) if (abs(L[i] - x) < 90 && abs(L[i + 1] - z) < 90 && apart(x, z, L[i], L[i + 1], L[i + 2], L[i + 3]) < 17) return true; return false; }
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
    const { sf } = this, day = sf.day ?? 179, hour = sf.time ?? 12, out = [], add = (name, kind, key, p, more) => { const d = hypot(p.at[0] - eye.x, p.at[1] - eye.y, p.at[2] - eye.z); out.push({ name, kind, key, d, ...p, ...more }); };
    if (sf.sheets && eye.y - (sf.groundAt?.(eye.x, eye.z) ?? 0) < REACH) for (let sx = floor((eye.x - REACH) / SQUARE); sx <= floor((eye.x + REACH) / SQUARE); sx++) for (let sz = floor((eye.z - REACH) / SQUARE); sz <= floor((eye.z + REACH) / SQUARE); sz++) {
      const q = this.sheet(sheetAt((sx + 0.5) * SQUARE, (sz + 0.5) * SQUARE))?.squares.get(sx + ',' + sz); if (!q) continue; const key = [sx, sz, 5], first = floor(turnAt([sx, sz, 6], day, hour) * 50) + 50; for (let j = 0; j < q.list.length; j++) { const w = q.list[(first + j) % q.list.length]; if (hypot(w[0] - eye.x, w[1] - eye.z) > REACH) break; if (!there('wall', key, day, hour, w[5])) break; const p = this.onWall(w, key, day, hour); if (p) { add('wall ' + key, 'wall', key, p); break; } } }
    const I = sf.inside; if (I?.houses) for (const [i, h] of I.houses) {
      if (!h.rooms?.size) continue; const r = I.stock.rec(i); if (!r || r.use && !/^[SM]RES$/.test(r.use)) continue; const k = [...whole(r.o[0], r.o[1]), 7]; if (h.ways?.gates.length && there('landing', k, day, hour)) { const p = this.onSteps(h, i, k, day, hour); if (p) add('steps ' + k, 'landing', k, p); }
      for (const m of h.rooms.values()) if (m.perch && m.slot >= 0 && !m.leaving) for (const q of m.perch) { const key = [...whole(q.at[0], q.at[2]), round(q.at[1])], kind = q.kind === 'cattree' ? 'cattree' : 'seat'; if (!there(kind, key, day, hour)) continue; const p = perch(q, m.wins); if (p) add('seat ' + key, 'home', key, { at: p.at, front: p.dir, dir: p.dir + turnAt(key, day, hour) * (kind === 'cattree' ? 0.5 : 0.25), up: null, pose: poseAt(kind === 'cattree' ? kind : p.wide < 0.4 ? 'narrow' : 'seat', key, day, hour), room: m }); } }
    const live = n => (this.cats.has(n) ? 0.8 : 1); out.sort((a, b) => a.d * live(a.name) - b.d * live(b.name)); let inn = 0; return out.filter(p => p.d < (p.room ? HOMES : REACH) && (!p.room || ++inn <= INSIDE)).slice(0, MOST);
  }
  // ---- a picture
  seen(p, cam) { const e = cam.matrixWorld.elements, x = p[0] - e[12], y = p[1] + 0.15 - e[13], z = p[2] - e[14], l = hypot(x, y, z) || 1, wide = tan(cam.fov * PI / 360) * hypot(1, cam.aspect); return -(x * e[8] + y * e[9] + z * e[10]) / l > cos(min(1.5, Math.atan(wide) + 0.6 / l)); }
  update(dt, clock) {
    const { sf } = this, e = sf.engine, cam = e.camera, eye = cam.position; if (this.stopped) return; if (sf.film?.on) { for (const c of this.cats.values()) for (const n of [c.far, c.close]) if (n) n.show = 0; return; } // a film brings its own as long as it runs
    if (this.eye && dt > 0) this.speed += (min(200, hypot(eye.x - this.eye[0], eye.y - this.eye[1], eye.z - this.eye[2]) / dt) - this.speed) * min(1, dt * 3); this.eye = [eye.x, eye.y, eye.z];
    if ((this.next -= dt) <= 0) { this.next = 0.4; if (this.speed < 40) this.choose(this.look(eye), cam); } const one = e.h / (2 * tan(cam.fov * PI / 360));
    for (const [name, c] of this.cats) { const d = hypot(c.at[0] - eye.x, c.at[1] - eye.y, c.at[2] - eye.z); c.d = d; c.dots = TALL * one / max(d, 0.3); c.sure = this.sure; if (c.room && (c.room.leaving || c.room.slot < 0)) c.want = false; c.move(dt, eye, d, c.dots, this.seen(c.at, cam)); if (!c.want && (c.show <= 0 || !c.far && !c.close)) { c.remove(); this.cats.delete(name); } } this.work();
  }
  choose(list, cam) {
    const now = new Set(list.map(p => p.name)); for (const p of list) { const c = this.cats.get(p.name); if (!c) { if (this.cats.size < MOST + 2) this.cats.set(p.name, new Cat(p, this.sf)); } else if (c.pose === p.pose && hypot(c.at[0] - p.at[0], c.at[2] - p.at[2]) < 0.05) c.want = true; else if (!this.seen(c.at, cam) || c.d > 45) c.want = false; }
    for (const [n, c] of this.cats) if (!now.has(n) && (c.room || !this.seen(c.at, cam) || c.d > 45)) c.want = false; // whoever is looked at stays until one looks away
  }
  // One cat after the other is grown, the one that needs it most first
  job() { let best = null, much = 0; for (const c of this.cats.values()) { if (!c.want) continue; const need = !c.close && c.dots > SOON ? 'close' : !c.far && (!c.close || c.dots < FINE) ? 'far' : null /* whoever was grown for near by needs the other one too as soon as one goes away */, k = (c.dots ?? 1) * (need === 'far' && c.close ? 0.5 : 1); if (need && k > much && !(c.failed > 2)) { much = k; best = [c, need]; } } return best; }
  // A still picture waits for the sheet that has been asked for. -> false: its helper says nothing, then it waits for no other
  async waits() { const s = this.sheets.get(this.asked); await s?.soon; return !s?.mute; }
  async work() { if (this.busy || this.speed > 25 && !this.sure) return; const j = this.job(); if (!j) return; this.busy = true; const [c, how] = j; try { await c.put(how, await this.get(c, how)); } catch (e) { c.failed = (c.failed ?? 0) + 1; console.error('[sf] cat', e); this.busy = false; return false; } this.busy = false; }
  async get(c, how) { const k = c.called(how); let d = this.kept.get(k); if (d) this.kept.delete(k); else d = await this.grown(c.ask(how)); this.kept.set(k, d); if (this.kept.size > KEPT) this.kept.delete(this.kept.keys().next().value); return d; }
  async all() { const { sf } = this, cam = sf.engine.camera; this.sure = true; for (let k = 0; k < 9 && this.asked; k++) if (!await this.waits()) break; for (let k = 0; k < 4; k++) { this.look(cam.position); if (!this.asked || !await this.waits()) break; } this.next = 0; this.update(0, frame.uTime.value); for (let k = 0, bad = 0; k < 40; k++) { while (this.busy) await new Promise(ok => setTimeout(ok, 20)); if (bad > 1 || !this.job()) break; if (await this.work() === false) bad++; } this.update(0, frame.uTime.value); return this; }
  close() { this.stopped = true; for (const c of this.cats.values()) c.remove(); this.cats.clear(); this.kept.clear(); this.helper?.terminate(); }
}
void walls;
