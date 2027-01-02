// Films made in the city: plays a plan (plan.js), shows any picture of it exactly as it will be, and records it to a file. V opens it in the page; tools/film.mjs does the same without a window.
//   const f = new Film(sf);   f.load(plan);   await f.go(t);   f.play();   await f.still();   const file = await f.record({ size, fps, samples });   f.close()
// While a film runs the camera belongs to it. The city keeps its own clock, so slow motion is simply less time per picture: people, cars, waves and fog all slow down together.
import * as THREE from 'three';
import { moonAt, sunAt } from '../runtime.js';
import { Shutter } from '../../engine/shutter.js';
import { zoomOf } from '../../world/buildings/near.js';
import { Cast, tidy } from './cast.js';
import { arrive, furnished, gather, until as patient } from './clock.js';
import { Found, Stage, paint, run, until } from './events.js';
import { CLOCK, even, faults, filmOf, fine, goesOn, graded, irisOf, mark, pictures, shotOf, spread, view } from './plan.js';
import { Recorder } from './record.js';

const D = Math.PI / 180, { max, min, abs, round, tan, hypot } = Math, EVERY = 0.004, HASTY = 60; // hours the sun moves before the light is worked out anew; milliseconds the prototype of a film waits for what a picture still lacks
const AHEAD = 1.2, NEAR = 0.02, WIDEST = 520; // how many seconds the city is told in advance where the camera goes; metres from the lens at which things begin, close enough for a flower or an eye; how far the widest map of the sun's shade (engine/shadows.js) reaches in the city
const printed = (plan, light) => irisOf({ light, grade: plan.grade }), lit = plan => plan.light?.of === mark(plan) ? irisOf(plan) : null; // what was measured for an earlier version of a film would show this one too dark or too bright
const nap = ms => new Promise(ok => setTimeout(ok, ms)), _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

export class Film {
  constructor(sf) { Object.assign(this, { sf, F: null, q: null, t: 0, cast: null, rough: false, quick: false, iris: null, metering: false, sec: 0, on: false, playing: false, busy: false, stale: false, gone: 0, takes: 0, tall: new Map(), size: null, picture: null, onChange: null }); }
  get e() { return this.sf.engine; }
  // Heights above the ground that have been measured where the camera is going; everywhere else the city as it is known from afar.
  ground = (x, z) => this.tall.get(`${x},${z}`) ?? this.sf.groundAt(x, z);
  // Whoever is on the way to a second of the film before gives up (takes), and playing on begins with taking the places of the new one (stale).
  load(plan) { this.sweep(null); this.F = filmOf(plan, this.ground); this.plan = plan; this.takes++; this.busy = false; this.stale = this.on; this.fine = false; this.message = null; this.iris = lit(plan); this.cast?.leave(); this.cast = null; if (this.q) this.q = this.F.shots[min(this.F.shots.length - 1, max(0, this.n ?? 0))]; return this; }
  faults(plan = this.plan) { const S = this.sf.solids; return faults(plan, (x, z, y) => this.sf.groundAt(x, z, y), (x, y, z) => { const h = S?.inside?.(x, z); return h && h.top > y && y > this.sf.groundAt(x, z) ? 'a house' : null; }); }
  // Says who draws the next picture of the page: the film, or the page itself.
  get leads() { return this.on; }
  get live() { return this.playing && !this.busy && !this.recording; }

  // ---- arriving
  // Puts the city and the camera to second t of the film. Loads whatever belongs there; the last picture stays until then.
  // A film that is only played begins early. Where it begins in somebody's home it still waits until the rooms stand and the family is there: one would look through an empty shell into the yard, or a kettle would pour by itself
  async family(t, here) { const homes = Object.values(this.F.film.cast ?? {}).filter(o => o.kind === 'home' && t >= (o.from ?? 0) - 6 && t <= (o.to ?? Infinity)); if (!homes.length) return; for (const t0 = performance.now(); here() && performance.now() - t0 < 150000 && !await gather(this.sf, 500);); for (const o of homes) if (here() && o.homes && this.sf.athome?.all) await patient(this.sf, this.sf.athome.all(o.house), 40000); }
  // on: a film of one take goes on into its next chapter: other people, another hour, the same camera
  async go(t, { exact = false, on = false } = {}) {
    const F = this.F, mine = ++this.takes, here = () => this.takes === mine, soon = this.quick && !this.recording; /* a rough film in the page waits for the rooms it flies through, for little else */ this.take(); this.t = max(0, min(t, F.length)); let q = F.at(this.t); const s = min(q.length, this.t - q.start); this.busy = true; this.onChange?.();
    try {
      this.stage?.leave(); this.stage = null; this.found = null; this.doing = 'measure'; await this.measure(q, here); if (this.takes !== mine) return false; this.n = F.shots.indexOf(q); if (F.take) { const f = filmOf(F.film, this.ground); F.take = f.take; F.shots = f.shots; } else { const fresh = shotOf(q.shot, F.film, this.ground); fresh.start = q.start; fresh.since = q.since; F.shots[this.n] = fresh; } q = this.q = F.shots[this.n]; if (F.film.cast && !this.cast) { this.doing = 'cast'; if (this.sf.dress) await furnished(this.sf, { here, ...soon ? { most: 60000 } : {} }); if (this.takes !== mine) return false; const C = await Cast.of(this.sf, F, this.ground); if (this.takes !== mine) { C.leave(); if (!this.on) tidy().catch(() => {}); return false; } this.cast = C; } await this.sharpen(); if (this.takes !== mine) return false;
      this.sweep(); const past = q.world(s), cue = q.shot.cue; this.doing = 'arrive'; if (F.take) this.sf.clock = CLOCK + q.since + past; this.cast?.set(q.since + past, 0); this.place(q, s); this.watch(q, s); q.lead = 0; await arrive(this.sf, this.anew(q.hour + (cue ? 0 : past / 3600)), q.day, { on, here, ...soon ? { rooms: 15000, most: 20000 } : this.quick ? { rooms: 15000 } : {} }); if (this.takes !== mine) return false;
      if (cue) { this.doing = 'wait'; q.lead = await this.wait(q, past); if (this.takes !== mine) return false; } this.doing = 'stage'; if (this.takes !== mine) return false; if (q.shot.follow) { const f = q.shot.follow, who = await Found.near(this.sf, f); if (this.takes !== mine) return false; if (!who) throw new Error(`nobody to follow near ${f.at?.map(round).join(', ')}`); this.found = who; }
      this.gone = past; this.lit = null; this.light(q, s, true); this.stage = new Stage(this.sf, q, (x, z) => this.sf.groundAt(x, z)); this.stage.update(s, 0); this.cast?.set(q.since + past, 0); this.place(q, s, null, 0); this.watch(q, s); this.doing = 'gather'; await gather(this.sf, soon ? 900 : undefined); if (this.takes !== mine) return false; this.doing = 'people'; if (soon) await this.family(q.start + s, here); if (this.takes !== mine) return false; if (this.stage.people.length) await this.sf.dress.people.draw.settle(this.e.camera); this.sf.photos?.flush?.(); if (q.dial.mist(s) > 0.5 && !this.quick) { const m = q.length / 2, c = view(F, q, m, this.cast?.frames(q.since + q.world(m))), h = q.dial.hour(m) ?? q.hour + ((q.lead ?? 0) + q.world(m)) / 3600, later = Math.floor(h / 24); await this.sf.fog?.film?.((x, z) => this.sf.groundAt(x, z), this.sf.clock - this.gone + q.world(q.length) / 2, c.at, c.look, sunAt(h - 24 * later, (q.dial.sun(m) ?? q.day) + later)); } else this.sf.fog?.film?.(null); this.e.first = true; if (this.takes !== mine) return false; if (!on) this.e.warm = 0; this.doing = null; this.stale = false; if (exact) return true; this.draw(s, 0); return true;
    } catch (e) { if (this.takes === mine) throw e; if (!this.on) tidy().catch(() => {}); return false; /* whatever went wrong on a way that nobody goes any more is no trouble */ } finally { if (this.takes === mine) { this.busy = false; this.onChange?.(); } }
  }
  // Heights written as "~h" need the exact ground, which is only there once somebody has asked for it from near by. The camera stays where it is meanwhile, and nobody goes on asking once the film is closed or another one is there.
  async measure(q, here = () => true) {
    if (q.own) return; const p = new THREE.Vector3(), F = this.F, ways = Object.values(F.film.cast ?? {}).flatMap(o => [...Array.isArray(o.path) ? o.path : [], ...o.at ? [o] : []]); for (const o of [...F.take ? F.film.camera : q.shot.camera, ...F.take ? ways : []]) for (const k of ['at', 'look']) { const v = o[k], on = typeof o.on === 'object' ? o.on?.[k] : o.on; if (!v || on || typeof v[1] !== 'string' || this.tall.has(`${v[0]},${v[2]}`)) continue; p.set(v[0], this.sf.groundAt(v[0], v[2]) + 5, v[2]); await this.sf.sheets.settle(p, 1); if (!here()) return; this.tall.set(`${v[0]},${v[2]}`, this.sf.groundAt(v[0], v[2])); }
  }
  // What the eyes mirror that the lens comes close to (mirror: the second of the film at which they are seen best): the city round them, taken once before the film from their own place, in its own light. -> false: the film was closed meanwhile
  async mirrors(from, to, stop = {}) {
    for (const [name, o] of Object.entries(this.F.film.cast ?? {})) for (const t of [o.mirror ?? []].flat()) { const key = `${name} ${t} ${mark(this.plan)}`; if (o.off || t < from - 2 || t > to + 2 || this.mirrored?.has(key)) continue; if (stop.now) return; if (!await this.go(t, { exact: true })) return false; if (stop.now) return; const q = this.q, h = q.dial.hour(t - q.start) ?? q.hour; let got; try { got = await this.cast.by.get(name)?.mirror?.({ hour: (h % 24 + 24) % 24, day: q.dial.sun(t - q.start) ?? q.day, stop }); } catch (e) { if (!this.on) return false; throw e; } if (!this.on) return false; if (got === null || stop.now) return; (this.mirrored ??= new Set()).add(key); }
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
    this.sec = q.start + s; const c = this.e.camera, v = this.v = view(this.F, q, s, this.cast?.frames(q.since + q.world(s))), F = q.own && this.found ? this.found.frame(dt) : null, set = (o, p) => { if (!F) return o.set(...p); const a = Math.cos(F.a), b = Math.sin(F.a); return o.set(F.x + p[0] * a + p[2] * b, F.y + p[1], F.z - p[0] * b + p[2] * a); };
    set(c.position, v.at); c.up.set(0, 1, 0); set(_v, v.look); c.quaternion.setFromRotationMatrix(_m.lookAt(c.position, _v, c.up)); if (v.roll) c.quaternion.multiply(_q.setFromAxisAngle(_v.set(0, 0, 1), -v.roll * D)); c.fov = v.fov; const wide = v.wide / 2;
    if (lens && wide > 0) { const ox = lens.x * wide, oy = lens.y * wide, P = 1 / tan(v.fov * D / 2), w = this.e.w, h = this.e.h; c.translateX(ox); c.translateY(oy); c.setViewOffset(w, h, -P / c.aspect * ox * w / (2 * v.focus), P * oy * h / (2 * v.focus), w, h); } else if (c.view?.enabled) c.clearViewOffset(); c.updateMatrixWorld(); this.e.macro = q.own ? null : fine(v); this.e.exposure.uLocal?.value.set(v.hold, v.lift); this.e.sky.air = v.air; this.e.shadows.radii[3] = WIDEST * v.shade; return v;
  }
  // Whether the film ever comes as close as that, or treats bright and dark parts of a picture apart (hold, lift): then the shaders for it are built before it begins, not in the middle of it.
  async sharpen() { if (this.fine || !this.e.readyMacro) return; this.fine = true; const F = this.F; if (this.e.readyLocal && [F.film, ...F.film.shots].some(s => s.camera?.some(p => p.hold > 0 || p.lift > 0))) await this.e.readyLocal(); for (let t = 0; t < F.length; t += 0.2) { const q = F.at(t), s = t - q.start; if (q.own) continue; let v; try { v = view(F, q, s, this.cast?.frames(q.since + q.world(s))); } catch { continue; } if (fine(v)) { await this.e.readyMacro(); return; } } }
  // Tells the city where the camera will be in the next seconds and what a long lens shows far away, so that all of it stands and has finished dissolving by the time one looks at it (world/buildings/near.js).
  watch(q, s) {
    const level = this.sf.levels?.now.finer ?? 1; this.e.finer = this.quick ? 0.5 : this.rough ? 1 : this.live ? min(level, this.F.film.finer ?? level) : this.F.film.finer ?? 1; if (q.own) { this.sf.eye = null; return; } const F = this.F, { x, y, z } = this.e.camera.position, zoom = f => tan(25 * D) / tan(f * D / 2), eye = { x, y, z, also: null, lens: null }, also = [], t0 = q.start + s; let last = [x, y, z], long = null;
    for (let k = 0; k <= 8; k++) {
      const t = t0 + k * AHEAD / 8, p = F.take ? F.at(t) : q; if (t > p.start + p.length + 1e-6) break; const u = t - p.start; let v; try { v = view(F, p, u, this.cast?.frames(p.since + p.world(u))); } catch { break; /* tied to somebody who is not there */ }
      if (k && hypot(v.at[0] - last[0], v.at[1] - last[1], v.at[2] - last[2]) > 6) also.push(last = v.at); if (k < 5 && (!long || v.fov < long.fov * 0.98)) long = v;
    }
    if (also.length) { eye.also = also; if (this.rough || this.live) eye.haste = 1 + min(3, hypot(also.at(-1)[0] - x, also.at(-1)[1] - y, also.at(-1)[2] - z) / AHEAD / 60); } if (this.e.finer !== 1) eye.haste = this.e.finer > 1 ? 1 / this.e.finer : max(eye.haste ?? 1, 1 / this.e.finer); /* a draft and a film that is only played do without the detail that a rush blurs anyway; a recording has the time for more of it (F.film.finer, plan.js), also where the lens hardly moves. engine.finer: the same for whoever knows only the engine */ const k = zoomOf(this.e.camera.fov) / zoom(long.fov); if (k < 0.98) { const d = long.look.map((c, i) => c - long.at[i]), l = hypot(...d) || 1; eye.lens = { u: d.map(c => c / l), wide: tan(long.fov * D / 2) * hypot(1, F.aspect) * 1.15, k }; } this.sf.eye = eye;
  }
  // exact: for a finished picture, which has the time to work out all light that comes back from ground and walls
  light(q, s, all = false, exact = false) {
    if (all && this.was?.cloud != null) this.e.sky.u.uCloud.value = this.F.film.cloud ?? this.was.cloud; if (all) { this.e.gold = this.F.film.grade?.gold ?? 0; this.e.sky.blaze = this.F.film.grade?.blaze ?? 0; } // how much high cloud the sky of a film has
    const h = q.dial.hour(s) ?? q.hour + ((q.lead ?? 0) + q.world(s)) / 3600, own = q.dial.sun(s) ?? q.day, sf = this.sf, e = this.e; if (!all && this.lit !== null && abs(h - this.lit) < (exact ? 0.0002 : EVERY) && abs(own - this.sunDay) < (exact ? 0.02 : 0.2)) return; if (all && abs(h - sf.time) < EVERY && own === sf.day) { this.lit = h; this.litAt = s; this.sunDay = own; return; } const passed = this.lit === null || all ? 0 : abs(h - this.lit) * 3600; if (passed > 20 * abs(s - (this.litAt ?? s))) e.passed = passed; /* the sun runs ahead of the film: eyes get used to the light as fast as it changes */ this.lit = h; this.litAt = s; this.sunDay = own; const later = Math.floor(h / 24), H = (h % 24 + 24) % 24;
    e.sky.setSun(sunAt(H, own + later), moonAt(H, q.day + later)); if (all || exact) { e.bounce?.relight(all ? 3 : 1); e.afar.relight(true); } else { if (!e.bounce?.job) e.bounce?.relight(0); if (!e.afar.job) e.afar.relight(); } if (!this.stage?.fog.length) sf.fog?.clock(H); sf.onTime?.(H); /* small lamps, shop windows and the traffic far away are fetched when the sun gets low */
  }
  // Lets the city go on to second s of the shot.
  pass(q, s, dt) { const w = q.world(s), d = max(0, w - this.gone); this.gone = max(this.gone, w); this.sf.clock += d; this.cast?.set(q.since + w, d); this.stage?.update(s, dt); if (!q.own) this.place(q, s, null, dt); this.sf.tick?.(d, this.sf.clock); }
  draw(s, dt) { const q = this.q; this.place(q, s, null, dt); this.e.exposure.uEV.value = this.v.ev; this.e.render(dt, this.sf.clock); }

  // ---- in the page
  // Called for every picture of the page. True: the film has drawn it.
  frame(dt) {
    if (!this.on) return false; if (this.busy || !this.q || !this.playing) return true; if (this.stale) { this.go(this.t).catch(e => this.trouble(e)); return true; } let q = this.q; dt = min(dt, 0.1); this.t += dt; let s = this.t - q.start;
    if (s >= q.length) { const z = this.F.shots[this.n + 1]; if (!z) { this.playing = false; this.t = this.F.length; this.onChange?.(); return true; } if (!this.F.take || z.own || z.shot.cue || z.shot.follow) { this.go(z.start, { on: !!this.F.take }).catch(e => this.trouble(e)); return true; } this.turn(z); q = z; s = this.t - q.start; }
    this.light(q, s); this.pass(q, s, dt); this.watch(q, s); this.sf.stream(); this.draw(s, dt); this.over(s); this.onTime?.(this.t); return true;
  }
  // A film of one take that runs in the page does not stop at its hidden changes: hour, day and people are others from one picture to the next, and what has to be fetched for them comes while it goes on. Nobody can tell people apart there. A recording waits for everything instead: go().
  turn(q) {
    const s = max(0, this.t - q.start), past = q.world(s), { sf } = this; this.n = this.F.shots.indexOf(q); this.q = q; q.lead = 0; this.stage?.leave(); sf.clock = CLOCK + q.since + past; this.cast?.set(q.since + past, 0); this.place(q, s); this.watch(q, s); sf.setTime(this.anew(q.hour + past / 3600), q.day);
    this.gone = past; this.lit = null; this.light(q, s, true); this.stage = new Stage(sf, q, (x, z) => sf.groundAt(x, z)); this.stage.update(s, 0); this.e.first = true;
  }
  // Something went wrong: the picture before stays, and playing on begins with taking the places anew, as after a change of the film.
  trouble(e) { console.error('[sf] film', e); this.playing = false; this.busy = false; this.stale = this.on; this.bare(); this.message = e.message; this.onChange?.(); }
  bare() { const c = this.sheet; if (!c) return; c.getContext('2d').clearRect(0, 0, c.width, c.height); this.painted = false; }
  over(s) { const c = this.sheet; if (!c) return; const g = c.getContext('2d'), k = this.e.canvas ?? this.e.r.domElement; if (c.width !== k.width || c.height !== k.height) { c.width = k.width; c.height = k.height; } else if (this.painted) g.clearRect(0, 0, c.width, c.height); this.painted = paint(g, c.width, c.height, this.F, this.q, s, this.stage?.words ?? []); }
  take() { if (this.on) return; this.on = true; this.shade(); const { sf } = this, c = this.e.camera; this.was = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, hour: sf.time, day: sf.day, scale: this.e.scale, ev: this.e.exposure.uEV.value, local: this.e.exposure.uLocal?.value.toArray(), near: c.near, one: this.e.exposure.uOne?.value, white: this.e.white, cloud: this.e.sky.u?.uCloud.value }; c.near = NEAR; this.e.white = 0.8; /* by day the lens opens by up to so many stops until something in the picture is white: noon looks like noon. The light of a film is measured with it */ if (this.was.one != null) this.e.exposure.uOne.value = 1; /* deep shade gives up part of its own colour, as on film stock: that ties pictures from dawn to night together */ sf.controls?.follow.stop(); sf.controls?.free(); sf.select?.clear?.(); this.fit(); }
  // Steps in before the last pass of the engine. An eye gets used to light after it has changed; in a film whose light was measured beforehand each picture already has its own setting.
  shade() {
    if (this.shaded) return; this.shaded = true; const { e } = this, P = e.pFinal, was = P.render, plain = Object.getPrototypeOf(P).render, U = P.uniforms, X = e.exposure, G = U.uGrade.value, W = U.uWB.value, half = e.exp?.[0].texture.type === THREE.HalfFloatType, one = half ? new Uint16Array(4) : new Float32Array(4), gain = () => Math.log2(e.sky.gain || 1), sum = c => 0.2126 * c.x + 0.7152 * c.y + 0.0722 * c.z, sees = () => { e.r.readRenderTargetPixels(e.exp[e.eye], 0, 0, 1, 1, one); const K = X.uKey.value, m = (half ? THREE.DataUtils.fromHalfFloat(one[0]) : one[0]) - K.x; return min(13, max(-5, K.w - K.x - m * (m < 0 ? K.y : K.z))); }; // stops by which the eye opens the lens
    // Stops that make a grey card, held into the sun, a middle grey (the dial `meter`): the sun straight on it and three quarters of what the sky and the ground throw on a level place
    const card = () => Math.log2(Math.PI / max(1e-9, sum(e.sky.sunCol) + 0.66 * sum(e.sky.sh[0]))) + graded(this.F.film.grade?.ev ?? 0, this.sec);
    P.render = (...a) => {
      const l = this.on && !this.metering ? this.iris?.(this.sec) : null, by = this.on && !this.metering ? this.v?.meter ?? 0 : 0; if (!l && this.on && !this.metering) { const g = Object.fromEntries(Object.entries(this.F.film.grade ?? {}).map(([k, v]) => [k, graded(v, this.sec)])), auto = X.uAuto.value, ev = X.uEV.value, y = G.y, grey = by > 0.999, both = !grey && by > 0 && this.quick; /* nobody measured the light for a prototype: on the way from eye to card it asks the eye itself */ e.picture(G.x * (g.contrast ?? 1)); G.y = y * (g.colour ?? 1); X.uEV.value = ev + (grey ? card() : both ? (sees() + (g.ev ?? 0)) * (1 - by) + card() * by : g.ev ?? 0); if (grey || both) X.uAuto.value = 0; try { plain.apply(P, a); } finally { X.uAuto.value = auto; X.uEV.value = ev; G.y = y; } return; } /* a picture whose light nobody has measured: printed as the film wants it all the same */ if (!l) { was.apply(P, a); if (this.metering) { this.measured = [sees() + gain(), G.x, G.y, W.x, W.y, W.z]; e.warm = 0; } return; }
      const auto = X.uAuto.value, ev = X.uEV.value, y = G.y; X.uAuto.value = 0; X.uEV.value = ev + (by ? (l[0] - gain()) * (1 - by) + card() * by : l[0] - gain()); e.picture(l[1]); G.y = l[2]; W.set(l[3], l[4], l[5]); try { plain.apply(P, a); } finally { X.uAuto.value = auto; X.uEV.value = ev; G.y = y; }
    };
  }
  // Goes through the film in small single pictures and notes how a camera sets itself that is used to each of them at once. -> rows for even() in plan.js, whose result belongs into the plan as light: { of, V }
  async meter({ from = 0, to = Infinity, every = 0.125, size = [480, 270], say, stop } = {}) {
    const rows = [], it = this.sf.inside, { rough } = this; this.metering = this.rough = true; if (it) it.still = true; this.e.warm = 0; try { await this.record({ size, fps: round(1 / every), samples: 1, from, to, say, stop, each: () => rows.push([+this.t.toFixed(4), ...this.measured.map(v => +v.toFixed(4))]) }); return rows; } finally { this.metering = false; this.rough = rough; if (it) it.still = false; }
  }
  // A film of one take has its light measured before it is recorded, unless its plan brings a measurement that still fits. The whole film: it is kept in the plan. A part: it serves this once, or with keep for all pieces of that part.
  async prelight({ from = 0, to = Infinity, say, stop, keep = from <= 0 && to >= this.F.length } = {}) {
    const P = this.plan; if (!P.camera || P.light?.of === mark(P)) return false; const { iris } = this; this.iris = null; let rows = []; try { rows = await this.meter({ from: max(0, from - 1), to: min(this.F.length, to + 1), say, stop }); } finally { if (!rows.length || stop?.now) this.iris = iris; } if (!rows.length || stop?.now) return false; /* half a measurement would hold the light of its last second to the end of the film */ const light = { of: mark(P), V: even(rows) }; if (keep) P.light = light; this.iris = printed(P, light); return true;
  }
  // Before a film of one take runs in the page for the first time, the city goes through it once in single pictures, `every` seconds apart and as large as they will be seen, behind a black sheet. Then the shaders it needs are built, whatever it shows has been fetched, eyes mirror their surroundings and the light of every moment is known. Without that the page stands still for seconds wherever something appears for the first time.
  async rehearse({ every = 0.5, say, stop = {} } = {}) {
    const P = this.plan; if (!P.camera) return true; const of = mark(P), a = this.F.aspect, k = min(globalThis.devicePixelRatio ?? 1, 2), size = [min(innerWidth, innerHeight * a), min(innerHeight, innerWidth / a)].map(v => max(2, round(v * k / 2) * 2)); this.veil(); this.iris = null;
    const rows = await this.meter({ every, size, say, stop }); if (this.plan !== P || !this.on || stop.now) { if (this.plan === P) this.iris = lit(P); return false; } this.iris = P.light?.of === of ? irisOf(P) : printed(P, { of, V: even(rows) }); return true;
  }
  veil() { const c = this.sheet; if (!c) return; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); this.painted = true; }
  // The picture has the shape of the film, whatever the window looks like.
  fit(size = null) { const a = this.F.aspect, [w, h] = size ?? [min(innerWidth, innerHeight * a), min(innerHeight, innerWidth / a)].map(round); this.sf.frame = size ? [w, h, 1] : [w, h]; if (size) this.e.scale = 1; else if (this.sf.levels?.now.scale) this.e.scale = this.sf.levels.now.scale; this.sf.resize(); document.body.classList.add('film'); document.body.style.setProperty('--shape', a); }
  // Another level of quality was chosen while the film has the page (../levels.js)
  refit() { this.hasten(); if (this.on && !this.recording) this.fit(); }
  // At the level prototype a film runs at once: nothing is gone through beforehand, and whatever is not there yet turns up while it runs. -> whether that is so
  hasten() { if (!this.recording) this.quick = this.sf.levels?.now.id === 'prototype' ? HASTY : false; return !!this.quick; }
  // t: from which second on; left out: from where it stands
  play(t = null) { this.hasten(); this.playing = true; this.message = null; const at = t ?? (this.t >= this.F.length - 1e-3 ? 0 : this.t); if (t !== null || !this.on || !this.q || this.stale && !this.busy || at !== this.t) this.go(at).catch(e => this.trouble(e)); this.onChange?.(); }
  pause() { this.playing = false; this.onChange?.(); }
  // Back to the page as it was.
  // What a film wants out of its way, as a crew would have it taken down for the day: without: [[x, z, metres round it], ...]. Posts with plates and the small things along the first street; they stand there again when the film is over.
  sweep(list = this.F?.film.without) { for (const p of this.away ?? []) p.gone(false); this.away = (list ?? []).flatMap(([x, z, r = 0.5]) => (this.sf.dress?.objects?.posts ?? []).filter(p => hypot(p.x - x, p.z - z) < r)); for (const p of this.away) p.gone(true); }
  close(back = true) {
    this.sweep(null);
    this.takes++; this.playing = this.busy = this.stale = false; if (!this.recording) this.quick = false; if (!this.on) return; this.on = false; this.stage?.leave(); this.stage = null; this.cast?.leave(); this.cast = null; tidy().catch(() => {}); this.found = null; this.end(); this.tracer?.dispose(); this.tracer = null; const c = this.e.camera, w = this.was, { sf } = this; sf.birds?.forget?.(); this.mirrored = null; /* what an eye mirrors takes 100 MB on the card; the next film takes it anew */ sf.eye = null; this.e.finer = 1; this.e.macro = null; this.e.sky.air = 0; sf.fog?.film?.(null); c.near = w.near; if (c.view) c.clearViewOffset(); this.sheet?.getContext('2d').clearRect(0, 0, this.sheet.width, this.sheet.height); sf.frame = null; this.e.scale = w.scale; this.e.white = w.white; this.e.gold = 0; this.e.sky.blaze = 0; if (w.cloud != null) this.e.sky.u.uCloud.value = w.cloud; this.e.exposure.uEV.value = w.ev; if (w.one != null) this.e.exposure.uOne.value = w.one; if (w.local) this.e.exposure.uLocal.value.fromArray(w.local); document.body.classList.remove('film'); sf.levels?.apply(); sf.resize();
    if (back) { c.position.copy(w.p); c.quaternion.copy(w.q); } c.fov = back ? w.fov : c.fov; c.up.set(0, 1, 0); if (!back) { const a = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ'); a.z = 0; c.quaternion.setFromEuler(a); } sf.setTime(back ? w.hour : this.lit ?? w.hour, back ? w.day : this.q?.day ?? w.day); c.updateProjectionMatrix(); this.e.reset(); sf.controls?.sync(); if (sf.controls) sf.controls.fov = c.fov; this.onChange?.();
  }

  // ---- finished pictures
  // The picture at second s0 of a shot, added up from many moments: what a camera would have caught while its shutter was open.
  // -> false: the film was closed or sent elsewhere meanwhile, and there is no picture.
  async shoot(q, s0, n = this.F.samples) {
    if ((q.dial.rays(s0) ?? this.F.rays) > 0 && !this.quick) { if (!this.metering && !await this.traced(q, s0)) return false; } else this.tracer?.off();
    const { sf, e, takes: mine } = this, T = 1 / this.F.fps; this.light(q, s0, false, true); const v = this.place(q, s0, null, T), open = v.shutter / 360 * T, still = open * v.speed < 1e-6 && !v.wide; this.watch(q, s0); if (!await gather(sf, this.quick || undefined)) this.late = (this.late ?? 0) + 1; if (this.takes !== mine) return false; n = q.shot.samples ?? n; if (still) n = max(8, n >> 1);
    const wide = v.wide ? { wide: v.wide, focus: v.focus } : null, film = e.shutter ??= new Shutter(); if (wide) { await film.ready(e); if (this.takes !== mine || e.shutter !== film) return false; } film.open(n, T, v.shutter / 360); film.lens = wide; e.exposure.uEV.value = v.ev; const S = wide ? e.shutter.pieces(n) : this.spots?.length === n ? this.spots : this.spots = spread(n); /* through a wide lens what is out of focus becomes a disc, however few moments there are (engine/lens.js) */ for (const m of S) { const s = s0 + m.t * open; this.pass(q, s, T / n); this.place(q, s, m, 0); e.render(T / n, sf.clock); }
    this.picture = e.r.domElement; return true;
  }
  // A quick picture that nobody keeps: eyes, doors and whatever is dissolving go on as if the film had been running all along.
  async hint(q, s) { const { sf, e, takes: mine } = this, T = 1 / this.F.fps; this.light(q, s, false, true); this.pass(q, s, T); this.watch(q, s); if (!await gather(sf, this.quick || undefined)) this.late = (this.late ?? 0) + 1; if (this.takes !== mine) return false; (e.shutter ??= new Shutter()).open(1, T); const v = this.place(q, s, null, 0); e.exposure.uEV.value = v.ev; e.render(T, sf.clock); return true; }
  // The picture at which the film stands, exactly as it will be in the file.
  async still(n) { const q = this.q, { fps, take } = this.F, { takes: mine } = this, zero = take ? q.start : 0, s = this.t - q.start; let there = false; try { there = await this.shoot(q, max(0, round((s + zero) * fps) / fps - zero), n); } finally { if (this.takes === mine) this.end(); } /* a shutter that stayed open would swallow the pictures of the page */ if (there) this.over(s); return there; }
  // Finished pictures of a film with the dial rays: everything the rays have to know is gathered once for each shot.
  async traced(q, s) { const mine = this.takes, { Tracer } = await import('../../engine/rays/film.js'); if (this.takes !== mine) return false; await (this.tracer ??= new Tracer(this, gather)).at(q, s); return this.takes === mine; }
  end() { this.tracer?.off(); this.e.shadows.radii[3] = WIDEST; if (!this.e.shutter) return; this.e.shutter.dispose(); this.e.shutter = null; this.spots = null; const c = this.e.camera; if (c.view?.enabled) c.clearViewOffset(); }
  // A prototype has no time to measure the light of a whole film. Out of doors the grey card does without it (the dial `meter`); where the lens is in a house, or on its way in or out, it is measured all the same. That also fetches all that belongs into those rooms, so no lamp comes on late.
  async indoors(from, to, { say, stop } = {}) {
    if (!this.F.take) return; const S = []; for (let t = from; t <= min(to, this.F.length); t += 0.25) { const q = this.F.shots.findLast(q => q.start <= t) ?? this.F.shots[0]; if ((q.dial.meter(t - q.start) ?? 0) < 0.999) S.push(t); } if (!S.length || S.at(-1) - S[0] > 25) return;
    const a = S[0] - 0.5, b = S.at(-1) + 0.5; if (!await this.prelight({ from: max(0, a), to: b, say, stop, keep: false })) return; const { iris } = this; this.iris = s => s >= a && s <= b ? iris(s) : null;
  }
  // quick: the prototype of a film, for judging way and flow: one page takes it about as fast as it plays. What is still under way is left out, and so are measured light out of doors, rays, the fog of a recording and mirrored eyes
  // Records the film or some of its shots. size: [width, height], samples: moments per picture, say(done, all, seconds left), stop: { now: true } ends it early and keeps what is there; afterwards stop.short says [pictures taken, pictures wanted] if somebody loaded another film meanwhile, so that nobody takes a part for the whole. each(canvas, k): for whoever wants the pictures themselves
  async record({ size = this.F.size, fps = this.F.fps, samples = this.F.samples, shots = null, from = 0, to = Infinity, runup = this.F.take ? 1 : 0, rate, say, stop = {}, each = null, quick = false, light = !each && !quick } = {}) {
    if (this.recording) throw new Error('a film is being recorded in this page already'); const before = this.iris; if (light && !this.metering) { const S = shots?.map(i => this.F.shots[i]); await this.prelight({ from: S ? min(...S.map(q => q.start)) : from, to: S ? max(...S.map(q => q.start + q.length)) : to, say, stop }); } else if (quick && !each) await this.indoors(from, to, { say, stop });
    const mine = this.F, keep = { fps: this.F.fps, samples: this.F.samples, size: this.F.size }; this.playing = false; Object.assign(this.F, { fps, samples, size }); const { rough } = this; if (quick) { this.rough = true; this.quick = quick === true ? HASTY : quick; } let R = null, done = 0; const list = pictures(this.F, { fps, from, to, shots }), all = list.reduce((n, { a, b }) => n + b - a, 0), t0 = performance.now(); this.recording = true; this.onChange?.();
    try {
      if (!quick && await this.mirrors(from, to, stop) === false) return each ? 0 : null; R = each ? null : await Recorder.open({ width: size[0], height: size[1], fps, rate }); const sheet = new OffscreenCanvas(size[0], size[1]), g = sheet.getContext('2d', { alpha: false });
      let ended = null, lost = false; for (const { i, first, end, a, b, at } of list) {
        if (b <= a || stop.now || (lost ||= this.F !== mine)) continue; const on = goesOn(this.F.take, ended, i, a - first), z = on ? a : a - min(a - first, round(runup * fps)), begin = at(z); // on: one take goes on. Otherwise it begins a little earlier than its first picture
        if (!await this.go(this.F.shots[i].start + begin, { exact: true, on })) break; const q = this.q, { takes } = this; if (!on) { this.fit(size); this.e.reset(); } await gather(this.sf); this.gone = q.world(begin); ended = b === end ? i : null;
        for (let k = on ? a : z - 12; k < b && !stop.now && !lost; k++) { // a few pictures before the first one, so that shadows, lamps and the eye have settled
          if (k < z) { this.place(q, begin); this.watch(q, begin); await gather(this.sf); if (lost = this.takes !== takes) break; (this.e.shutter ??= new Shutter()).open(1, 1 / fps); this.e.exposure.uEV.value = this.v.ev; this.e.render(1 / fps, this.sf.clock); continue; }
          if (lost = this.takes !== takes) break; /* another film was loaded between two pictures */ if (k < a) { lost = !await this.hint(q, at(k)); continue; }
          if (lost = !await this.shoot(q, at(k), samples)) break; const c = this.e.r.domElement, s = at(k); this.t = q.start + s; g.drawImage(c, 0, 0); paint(g, size[0], size[1], this.F, q, s, this.stage.words); if (each) await each(sheet, done, this); else { R.add(sheet); await R.room(); } done++; if (done % 4 === 0) { const w = performance.now() - t0; say?.(done, all, w / done * (all - done) / 1000); await nap(0); }
        }
      } if (lost) stop.short = [done, all]; if (each) return done; if (!done) { R.cancel(); return null; } return await R.close();
    } catch (err) { R?.cancel(); throw err; } finally { this.recording = this.quick = false; this.rough = rough; if ((light || quick) && this.F === mine) this.iris = lit(this.plan) ?? before; /* the light of a part would hold on to the end of the film */ Object.assign(mine, keep); this.end(); if (this.on) this.fit(); this.onChange?.(); }
  }
}
