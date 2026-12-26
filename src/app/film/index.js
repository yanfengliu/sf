// Films made in the city: plays a plan (plan.js), shows any picture of it exactly as it will be, and records it to a file. V opens it in the page; tools/film.mjs does the same without a window.
//   const f = new Film(sf);   f.load(plan);   await f.go(t);   f.play();   await f.still();   const file = await f.record({ size, fps, samples });   f.close()
// While a film runs the camera belongs to it. The city keeps its own clock, so slow motion is simply less time per picture: people, cars, waves and fog all slow down together.
import * as THREE from 'three';
import { moonAt, sunAt } from '../runtime.js';
import { Shutter } from '../../engine/shutter.js';
import { arrive, gather } from './clock.js';
import { Found, Stage, paint, run, until } from './events.js';
import { faults, filmOf, shotOf, spread, view } from './plan.js';
import { Recorder } from './record.js';

const D = Math.PI / 180, { max, min, abs, round, tan } = Math, EVERY = 0.004; // hours the sun moves before the light is worked out anew
const nap = ms => new Promise(ok => setTimeout(ok, ms)), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

export class Film {
  constructor(sf) { Object.assign(this, { sf, F: null, q: null, t: 0, on: false, playing: false, busy: false, takes: 0, tall: new Map(), size: null, picture: null, onChange: null }); }
  get e() { return this.sf.engine; }
  // Heights above the ground that have been measured where the camera is going; everywhere else the city as it is known from afar.
  ground = (x, z) => this.tall.get(`${x},${z}`) ?? this.sf.groundAt(x, z);
  load(plan) { this.F = filmOf(plan, this.ground); this.plan = plan; if (this.q) this.q = this.F.shots[min(this.F.shots.length - 1, max(0, this.n ?? 0))]; return this; }
  faults(plan = this.plan) { const S = this.sf.solids; return faults(plan, (x, z, y) => this.sf.groundAt(x, z, y), (x, y, z) => { const h = S?.inside?.(x, z); return h && h.top > y && y > this.sf.groundAt(x, z) ? 'a house' : null; }); }
  // Says who draws the next picture of the page: the film, or the page itself.
  get leads() { return this.on; }
  get live() { return this.playing && !this.busy && !this.recording; }

  // ---- arriving
  // Puts the city and the camera to second t of the film. Loads whatever belongs there; the last picture stays until then.
  async go(t, { exact = false } = {}) {
    const F = this.F, mine = ++this.takes; this.take(); this.t = max(0, min(t, F.length)); let q = F.at(this.t); const s = min(q.length, this.t - q.start); this.busy = true; this.onChange?.();
    try {
      this.stage?.leave(); this.stage = null; this.found = null; this.doing = 'measure'; await this.measure(q); if (this.takes !== mine) return false; this.n = F.shots.indexOf(q); const fresh = shotOf(q.shot, F.film, this.ground); fresh.start = q.start; q = this.q = F.shots[this.n] = fresh;
      const past = q.world(s), cue = q.shot.cue; this.doing = 'arrive'; this.place(q, s); q.lead = 0; await arrive(this.sf, this.anew(q.hour + (cue ? 0 : past / 3600)), q.day); if (this.takes !== mine) return false;
      if (cue) { this.doing = 'wait'; q.lead = await this.wait(q, past); if (this.takes !== mine) return false; } this.doing = 'stage'; if (this.takes !== mine) return false; if (q.shot.follow) { const f = q.shot.follow; this.found = await Found.near(this.sf, f); if (!this.found) throw new Error(`nobody to follow near ${f.at?.map(round).join(', ')}`); }
      this.gone = past; this.lit = null; this.light(q, s, true); this.stage = new Stage(this.sf, q, (x, z) => this.sf.groundAt(x, z)); this.stage.update(s, 0); this.place(q, s, null, 0); this.doing = 'gather'; await gather(this.sf); this.doing = 'people'; if (this.stage.people.length) await this.sf.dress.people.draw.settle(this.e.camera); this.sf.photos?.flush?.(); this.e.first = true; this.e.warm = 0; this.doing = null; if (exact) return true; this.draw(0, 0); return true;
    } finally { if (this.takes === mine) { this.busy = false; this.onChange?.(); } }
  }
  // Heights written as "~h" need the exact ground, which is only there once the camera has been near.
  async measure(q) {
    if (q.own) return; const c = this.e.camera, was = c.position.clone(); for (const p of q.shot.camera) for (const k of ['at', 'look']) { const v = p[k]; if (!v || typeof v[1] !== 'string' || this.tall.has(`${v[0]},${v[2]}`)) continue; c.position.set(v[0], this.sf.groundAt(v[0], v[2]) + 5, v[2]); await this.sf.sheets.settle(c.position, 1); this.tall.set(`${v[0]},${v[2]}`, this.sf.groundAt(v[0], v[2])); } c.position.copy(was);
  }
  // The same hour again is a hair later each time, or the people would not notice that it begins anew.
  anew(hour) { return hour + 1e-7 * (this.begun = ((this.begun ?? 0) + 1) % 1000); }
  // Lets the city run on until something is about to pass by itself, so that it is there at the second the plan asks for. past: seconds of the city between the beginning of the shot and where it is entered. -> seconds it took
  async wait(q, past) {
    const cue = q.shot.cue, due = q.world(cue.t ?? q.length / 2) - past, took = await until(this.sf, cue, max(0, due), { say: s => this.onWait?.(s) }); if (took === null) throw new Error(`no ${cue.kind} passes ${cue.at.map(round).join(', ')} within 25 minutes after ${Math.floor(q.hour)}:${String(Math.floor(q.hour % 1 * 60)).padStart(2, '0')}`);
    if (due < 0) await run(this.sf, -due); await this.sf.dress.people.draw.settle(this.e.camera); return took - past;
  }

  // ---- one moment
  // The camera at second s of a shot. lens: the point of the opening it looks through, { x, y } within a circle of one. dt: seconds of film since the last time, for whoever it goes along with
  place(q, s, lens = null, dt = 0) {
    const c = this.e.camera, v = this.v = view(this.F, q, s), F = q.own && this.found ? this.found.frame(dt) : null, set = (o, p) => { if (!F) return o.set(...p); const a = Math.cos(F.a), b = Math.sin(F.a); return o.set(F.x + p[0] * a + p[2] * b, F.y + p[1], F.z - p[0] * b + p[2] * a); };
    set(c.position, v.at); c.up.set(0, 1, 0); set(_v, v.look); c.quaternion.setFromRotationMatrix(_m.lookAt(c.position, _v, c.up)); if (v.roll) c.quaternion.multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), -v.roll * D)); c.fov = v.fov; const wide = v.wide / 2;
    if (lens && wide > 0) { const ox = lens.x * wide, oy = lens.y * wide, P = 1 / tan(v.fov * D / 2), w = this.e.w, h = this.e.h; c.translateX(ox); c.translateY(oy); c.setViewOffset(w, h, -P / c.aspect * ox * w / (2 * v.focus), P * oy * h / (2 * v.focus), w, h); } else if (c.view?.enabled) c.clearViewOffset(); c.updateMatrixWorld(); return v;
  }
  // exact: for a finished picture, which has the time to work out all light that comes back from ground and walls
  light(q, s, all = false, exact = false) {
    const h = q.dial.hour(s) ?? q.hour + ((q.lead ?? 0) + q.world(s)) / 3600, sf = this.sf, e = this.e; if (!all && this.lit !== null && abs(h - this.lit) < (exact ? 0.0002 : EVERY)) return; if (all && abs(h - sf.time) < EVERY) { this.lit = h; this.litAt = s; return; } const passed = this.lit === null || all ? 0 : abs(h - this.lit) * 3600; if (passed > 20 * abs(s - (this.litAt ?? s))) e.passed = passed; /* the sun runs ahead of the film: eyes get used to the light as fast as it changes */ this.lit = h; this.litAt = s; const day = q.day + Math.floor(h / 24), H = (h % 24 + 24) % 24;
    e.sky.setSun(sunAt(H, day), moonAt(H, day)); if (all || exact) { e.bounce?.relight(all ? 3 : 1); e.afar.relight(true); } else { if (!e.bounce?.job) e.bounce?.relight(0); if (!e.afar.job) e.afar.relight(); } if (!this.stage?.fog.length) sf.fog?.clock(H);
  }
  // Lets the city go on to second s of the shot.
  pass(q, s, dt) { const w = q.world(s), d = max(0, w - this.gone); this.gone = max(this.gone, w); this.sf.clock += d; this.stage?.update(s, dt); if (!q.own) this.place(q, s, null, dt); this.sf.tick?.(d, this.sf.clock); }
  draw(s, dt) { const q = this.q; this.place(q, s, null, dt); this.e.exposure.uEV.value = this.v.ev; this.e.render(dt, this.sf.clock); }

  // ---- in the page
  // Called for every picture of the page. True: the film has drawn it.
  frame(dt) {
    if (!this.on) return false; if (this.busy || !this.q) return true; if (!this.playing) return true; const q = this.q; dt = min(dt, 0.1); this.t += dt; let s = this.t - q.start;
    if (s >= q.length) { if (this.n + 1 >= this.F.shots.length) { this.playing = false; this.t = this.F.length; this.onChange?.(); return true; } this.go(this.F.shots[this.n + 1].start).catch(e => this.trouble(e)); return true; }
    this.light(q, s); this.pass(q, s, dt); this.sf.stream(); this.draw(s, dt); this.over(s); this.onTime?.(this.t); return true;
  }
  trouble(e) { console.error('[sf] film', e); this.playing = false; this.busy = false; this.message = e.message; this.onChange?.(); }
  over(s) { const c = this.sheet; if (!c) return; const g = c.getContext('2d'), k = this.e.canvas ?? this.e.r.domElement; if (c.width !== k.width || c.height !== k.height) { c.width = k.width; c.height = k.height; } else if (this.painted) g.clearRect(0, 0, c.width, c.height); this.painted = paint(g, c.width, c.height, this.F, this.q, s, this.stage?.words ?? []); }
  take() { if (this.on) return; this.on = true; const { sf } = this, c = this.e.camera; this.was = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, hour: sf.time, day: sf.day, scale: this.e.scale, ev: this.e.exposure.uEV.value }; sf.controls?.follow.stop(); sf.controls?.free(); sf.select?.clear?.(); this.fit(); }
  // The picture has the shape of the film, whatever the window looks like.
  fit(size = null) { const a = this.F.aspect, [w, h] = size ?? [min(innerWidth, innerHeight * a), min(innerHeight, innerWidth / a)].map(round); this.sf.frame = size ? [w, h, 1] : [w, h]; if (size) this.e.scale = 1; this.sf.resize(); document.body.classList.add('film'); document.body.style.setProperty('--shape', a); }
  play() { this.playing = true; this.message = null; if (!this.on || !this.q || this.t >= this.F.length - 1e-3) this.go(this.t >= this.F.length - 1e-3 ? 0 : this.t).catch(e => this.trouble(e)); this.onChange?.(); }
  pause() { this.playing = false; this.onChange?.(); }
  // Back to the page as it was.
  close(back = true) {
    this.takes++; this.playing = false; this.busy = false; if (!this.on) return; this.on = false; this.stage?.leave(); this.stage = null; this.found = null; this.end(); const c = this.e.camera, w = this.was, { sf } = this; if (c.view) c.clearViewOffset(); this.sheet?.getContext('2d').clearRect(0, 0, this.sheet.width, this.sheet.height); sf.frame = null; this.e.scale = w.scale; this.e.exposure.uEV.value = w.ev; document.body.classList.remove('film'); sf.resize();
    if (back) { c.position.copy(w.p); c.quaternion.copy(w.q); } c.fov = back ? w.fov : c.fov; c.up.set(0, 1, 0); if (!back) { const a = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); a.z = 0; c.quaternion.setFromEuler(a); } sf.setTime(back ? w.hour : this.lit ?? w.hour, back ? w.day : this.q?.day ?? w.day); c.updateProjectionMatrix(); this.e.reset(); sf.controls?.sync(); if (sf.controls) sf.controls.fov = c.fov; this.onChange?.();
  }

  // ---- finished pictures
  // Picture number k of a shot, added up from many moments: what a camera would have caught while its shutter was open.
  async shoot(q, k, n = this.F.samples) {
    const { sf, e } = this, T = 1 / this.F.fps, s0 = k * T; e.shutter ??= new Shutter(); this.light(q, s0, false, true); const v = this.place(q, s0, null, T), open = v.shutter / 360 * T, still = open * v.speed < 1e-6 && !v.wide; sf.stream(); if (!await gather(sf)) this.late = (this.late ?? 0) + 1; n = q.shot.samples ?? n; if (still) n = max(8, n >> 1); if (v.wide) { const blur = v.wide * e.h / (2 * tan(v.fov * D / 2) * v.focus); n = min(n * 4, max(n, Math.ceil((blur / 2) ** 2))); } /* enough points of the lens that a blurred lamp is a disc and not a handful of dots */
    e.shutter.open(n, T); e.exposure.uEV.value = v.ev; const S = this.spots?.length === n ? this.spots : this.spots = spread(n); for (const m of S) { const s = s0 + m.t * open; this.pass(q, s, T / n); this.place(q, s, m, 0); e.render(T / n, sf.clock); }
    this.picture = e.r.domElement;
  }
  // The picture at which the film stands, exactly as it will be in the file.
  async still(n) { const q = this.q, s = this.t - q.start, k = round(s * this.F.fps); await this.shoot(q, k, n); this.end(); this.over(s); }
  end() { if (!this.e.shutter) return; this.e.shutter.dispose(); this.e.shutter = null; this.spots = null; const c = this.e.camera; if (c.view?.enabled) c.clearViewOffset(); }
  // Records the film or some of its shots. size: [width, height], samples: moments per picture, say(done, all, seconds left), stop: { now: true } ends it early and keeps what is there. each(canvas, k): for whoever wants the pictures themselves
  async record({ size = this.F.size, fps = this.F.fps, samples = this.F.samples, shots = null, from = 0, to = Infinity, rate, say, stop = {}, each = null } = {}) {
    const keep = { fps: this.F.fps, samples: this.F.samples, size: this.F.size }; this.playing = false; Object.assign(this.F, { fps, samples, size }); let R = null, done = 0; const list = this.F.shots.map((q, i) => i).filter(i => !shots || shots.includes(i)), count = i => { const q = this.F.shots[i], a = max(0, Math.ceil((from - q.start) * fps - 1e-6)), b = min(round(q.length * fps), Math.ceil((to - q.start) * fps - 1e-6)); return [a, max(a, b)]; }, all = list.reduce((n, i) => { const [a, b] = count(i); return n + b - a; }, 0), t0 = performance.now(); this.recording = true; this.onChange?.();
    try {
      R = each ? null : await Recorder.open({ width: size[0], height: size[1], fps, rate }); const sheet = new OffscreenCanvas(size[0], size[1]), g = sheet.getContext('2d', { alpha: false });
      for (const i of list) {
        const [a, b] = count(i); if (b <= a || stop.now) continue; if (!await this.go(this.F.shots[i].start + a / fps, { exact: true })) break; this.fit(size); const q = this.q; this.e.reset(); await gather(this.sf); this.gone = q.world(a / fps);
        for (let k = a - 12; k < b && !stop.now; k++) { // a few pictures before the first one, so that shadows, lamps and the eye have settled
          if (k < a) { this.e.shutter ??= new Shutter(); this.e.shutter.open(1, 1 / fps); this.place(q, a / fps); this.sf.stream(); await gather(this.sf); this.e.exposure.uEV.value = this.v.ev; this.e.render(1 / fps, this.sf.clock); continue; }
          await this.shoot(q, k, samples); const c = this.e.r.domElement, s = k / fps; this.t = q.start + s; g.drawImage(c, 0, 0); paint(g, size[0], size[1], this.F, q, s, this.stage.words); if (each) await each(sheet, done, this); else { R.add(sheet); await R.room(); } done++; if (done % 4 === 0) { const w = performance.now() - t0; say?.(done, all, w / done * (all - done) / 1000); await nap(0); }
        }
      } if (each) return done; if (!done) { R.cancel(); return null; } return await R.close();
    } catch (err) { R?.cancel(); throw err; } finally { this.recording = false; Object.assign(this.F, keep); this.end(); if (this.on) this.fit(); this.onChange?.(); }
  }
}
