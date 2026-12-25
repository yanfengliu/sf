// Going in: on foot through a front door, up the stairs, through the rooms. It follows the controls of the page (src/app/controls.js) from outside, so nothing there has to know about insides:
// while controls.update() moves somebody on foot, sf.groundAt() answers with the floor of the house they are in, outside with the steps up to its doors as well, and sf.solids.push() with its walls, doors and furniture. For everybody else both stay as they were.
// Doors open by themselves for whoever walks towards them, and close behind them. A door stays shut until the rooms on both of its sides are there.
const BODY = 0.24, SLIM = 0.18, EYE = 1.68, SLOW = 0.78, AHEAD = 1.15, WIDE = 0.55; // half the width of a body, and with the shoulders turned; height of the eyes; indoors one walks slower; seconds a door is opened ahead; how far open it has to be to pass
const PACE = 1.4, CLIMB = 0.62, LONG = 26; // the guide: metres a second on the level, that part of it on stairs, and no way takes much longer than so many seconds
const ease = (dt, tau) => 1 - Math.exp(-dt / tau), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Walker {
  constructor(sf, it) {
    Object.assign(this, { sf, it, on: false, h: null, x: 0, z: 0, feet: 0, over: 1e9, room: -1, duck: 0, gates: [], held: new Map(), tied: null, going: null, was: [0, 0], dt: 0.016 }); it.guests = new Set();
    this.ground = sf.groundAt; sf.groundAt = (x, z, from) => (this.on ? this.floor(x, z, from) : this.ground(x, z, from)); const S = sf.solids; if (S) { this.wall = S.push.bind(S); S.push = (p, r, dt) => (this.on ? this.push(p, r, dt) : this.wall(p, r, dt)); }
  }
  // Once a frame, before anything else asks: takes hold of the controls as soon as the page has them.
  tie(c) { if (!c || this.tied === c) return; this.tied = c; const update = c.update.bind(c); c.update = dt => { this.before(c, dt); const w = this.going && !this.led && !c.keys.has('KeyW'); if (w) c.keys.add('KeyW'); try { update(dt); } finally { if (w) c.keys.delete('KeyW'); this.after(c, dt); } }; }
  // Home: through the air to the pavement, through the front door and on foot up to a good place in the living room (or whatever room home `unit` of house i has instead), counted as in inside().units. Where no way on foot was found it goes there through the air. -> promise: false if there is no such home
  async home(i, unit = 0) {
    this.it.hurry();
    const c = this.sf.controls, n = this.calls = (this.calls ?? 0) + 1, s = await this.it.spot(i, unit, true); if (!c || !s || n !== this.calls) return false; this.ended = null; this.it.expect = { i, home: this.it.houses.get(i)?.rooms?.get(s.room)?.home ?? -2 }; return (s.way && this.goIn(s.door, { i, ...s })) || this.fly(s);
  }
  // The same for somebody who knows only where a house stands: homeAt: its n-th home from the lowest floor up (round again where there are fewer); workAt: the shop, office or workshop nearest to x, z. -> promise: false where no house with rooms stands there, or none of that kind
  async homeAt(x, z, n = 0) { const i = this.it.houseAt(x, z); return i >= 0 && this.home(i, { home: n }); }
  async workAt(x, z) { const i = this.it.houseAt(x, z); return i >= 0 && this.home(i, { work: [x, z] }); }
  fly(s) { const c = this.sf.controls; this.going = null; this.led = false; if (c.mode === 'walk') c.setMode('fly'); c.flyTo(s, () => c.setMode('walk')); return true; }
  // Are there rooms behind this street door? Answers at once, for a label under the pointer; true as well for a house that has not been planned yet.
  can(d) { const i = this.it.stock.of(d), h = this.it.houses.get(i); return i >= 0 && (!h?.rooms || !!h.ways && h.ways.gates.some(g => g.door === h.doors?.get(d.no))); }
  // In through a street door somebody has clicked on (doors.hit() in ../buildings/swing.js): through the air to the pavement in front of it, then on foot through it and a few steps on. Any key or a turn of the view ends that. s: a way that goes on from there (home()).
  goIn(d, s = null) {
    const c = this.sf.controls, S = this.sf.solids; if (!c || !d || !s && !this.can(d)) return false; this.it.hurry(); const at = [2.8, 2.2, 1.7, 1.3].map(k => k + (d.reach ?? 0)).map(k => [d.x + d.n[0] * k, d.z + d.n[1] * k]).find(p => !S?.inside(...p)); if (!at) return false; this.going = null; this.led = false; if (c.mode === 'walk' && this.h) c.setMode('fly');
    c.flyTo({ at, y: Math.max(this.ground(...at), Math.min(d.y, this.ground(...at) + 0.9)) + EYE, look: [d.x, d.y + 1.45, d.z], fov: 60 }, () => { c.setMode('walk'); this.going = { d, t: 0, s, k: 0, v: 0, least: 1e9, still: 0 }; }); return true;
  }
  // One frame of that walk. It waits at the door for as long as the rooms behind it take, at most six seconds (twenty on the way home), three times that while the page is still getting rooms ready at all.
  guide(c) {
    const g = this.going, home = g.s && !this.it.expect ? this.it.houses.get(g.s.i)?.rooms?.get(g.s.room) : null; if (home) this.it.expect = { i: g.s.i, home: home.home }; const p = c.cam.position, d = g.d, off = (p.x - d.x) * d.n[0] + (p.z - d.z) * d.n[1]; g.t += this.it.open ? this.dt : this.dt / 3; if (c.mode !== 'walk' || c.trip || c.keys.size || c.drag?.moved > 3) { this.stop('left'); return; } if (g.s && this.h?.i === g.s.i) { this.led = true; this.lead(c, g); return; }
    if (g.t > (g.s ? 20 : d.open > 0.3 ? 12 : 6)) { if (g.s) this.fly(g.s); this.stop('door'); return; } if (!g.s) { if (off < g.least - 0.04) { g.least = off; g.still = 0; } else g.still += this.dt; } if (off < -1.5 || !g.s && off < -0.4 && g.still > 0.6) { this.stop('there'); return; } // in, or as far in as the hall goes
    const to = off > 0.4 ? [d.x - p.x, d.z - p.z] : [-d.n[0], -d.n[1]], yaw = Math.atan2(-to[0], -to[1]), turn = Math.atan2(Math.sin(yaw - c.tyaw), Math.cos(yaw - c.tyaw)); c.tyaw += turn * ease(this.dt, 0.25); c.tpitch += (-0.04 - c.tpitch) * ease(this.dt, 0.5);
  }
  stop(why) { this.going = null; this.led = false; this.rise = undefined; this.ended = why; this.it.expect = null; } // how the last walk ended: 'there', 'left' by the visitor, a 'door' that did not open, 'stuck'
  // The eyes of whoever is led: on the way a good step ahead, up or down the stairs, and at the end on the best view of the room.
  lead(c, g) {
    const W = this.h.ways, w = g.s.way, p = c.cam.position, dt = this.dt; let x = this.x, z = this.z, y = this.feet, left = 1.4; for (let k = g.k; k < w.length && left > 0; k++) { const q = w[k], l = Math.hypot(q[0] - x, q[1] - z), f = l > left ? left / l : 1; x += (q[0] - x) * f; z += (q[1] - z) * f; y += (q[2] - y) * f; left -= l; }
    const there = g.there !== undefined, to = there || Math.hypot(x - this.x, z - this.z) < 0.3 ? [g.s.look[0], g.s.look[2]] : W.toWorld(x, z), turn = round(Math.atan2(p.x - to[0], p.z - to[1]) - c.tyaw), tip = there ? Math.atan2(g.s.look[1] - p.y, Math.hypot(to[0] - p.x, to[1] - p.z)) : clamp((y - this.feet) * 0.32, -0.42, 0.24) - 0.05; g.turn = turn; c.tyaw += clamp(turn * ease(dt, there ? 0.5 : 0.24), -2.6 * dt, 2.6 * dt); c.tpitch += (tip - c.tpitch) * ease(dt, 0.45);
    if (there) { g.there += dt; if (g.there > 2.2) this.stop('there'); }
  }
  // From a place to corner k of the way, or on to the one after it, by the very steps the way was tried with (Ways.trace): what was found can be walked. -> [[x, z, height, room, headroom], ...] or null
  rail(g, k, x, z, y, far = 0.4) {
    const W = this.h.ways, w = g.s.way, q = w[k]; for (const r of k === w.length - 1 ? [g.s.body ?? SLIM, SLIM] : [g.s.body ?? SLIM]) { const trail = [], t = W.walk(x, z, y, q[0], q[1], r, trail), e = trail.at(-1); if (Math.hypot(t.x - q[0], t.z - q[1]) < 0.03 && Math.abs(t.y - q[2]) < 0.12) { trail.push([q[0], q[1], q[2], e?.[3] ?? this.room, e?.[4] ?? 1e9]); return trail; } }
    return Math.hypot(q[0] - x, q[1] - z) < far ? [[q[0], q[1], q[2], this.room, 1e9]] : null; // neighbours on the grid of the search
  }
  // Where somebody who is led stands one frame later: on towards the next corner of the way, or the one after it as soon as nothing is between; slower on stairs, round corners and at the end. Only a door that is not open yet holds them up.
  step(g) {
    const w = g.s.way, dt = this.dt, last = w.length - 1, here = { x: this.x, z: this.z, y: this.feet, room: this.room, over: this.over }; if (g.there !== undefined) return here; g.rail ??= this.rail(g, g.k, this.x, this.z, this.feet, 1.5); g.at ??= 0;
    const q = w[g.k], l = Math.hypot(q[0] - this.x, q[1] - this.z), up = Math.abs(q[2] - this.feet); let rest = l; for (let k = g.k; k < last; k++) rest += Math.hypot(w[k + 1][0] - w[k][0], w[k + 1][1] - w[k][1]); g.long ??= rest;
    if (rest < g.least - 0.05) { g.least = rest; g.still = 0; } else if (!g.rail || (g.still += dt) > 8) { this.fly(g.s); this.stop('stuck'); return here; } if (!g.rail) return here;
    const pace = Math.max(PACE, Math.min(2.6, g.long / LONG)) * (up > 0.12 && up > l * 0.3 ? CLIMB : 1) * clamp(1.15 - Math.abs(g.turn ?? 0) * 0.9, 0.18, 1), v = g.k === last ? Math.min(pace, 0.2 + l * 1.5) : pace; g.v += (v - g.v) * ease(dt, 0.22);
    let s = g.v * dt, { x, z, y } = here, n = g.at; const R = g.rail; for (; n < R.length; n++) { const p = R[n], d = Math.hypot(p[0] - x, p[1] - z); if (d > s) { const f = s / d; x += (p[0] - x) * f; z += (p[1] - z) * f; y += (p[2] - y) * f; break; } s -= d; [x, z, y] = p; }
    const [a, b] = this.pass(x, z); if (Math.hypot(a - x, b - z) > 0.002) { g.v = 0; return here; } const on = n !== g.at, p = R[Math.min(n, R.length - 1)]; g.at = n;
    if (n >= R.length && g.k === last) g.there = 0; else if (n >= R.length) { g.k++; g.at = 0; g.rail = this.rail(g, g.k, x, z, y); } else if (on && n && g.k < last && l < 0.9) { const o = R[n - 1], next = this.rail(g, g.k + 1, ...o, 0); if (next) { g.k++; g.at = 0; g.rail = next; } }
    return { x, z, y, room: p[3], over: p[4] };
  }
  // Eyes get used to the light behind an open street door while one goes up to it, and to the day when one goes out. -> that room, null for the street, undefined where there is nothing of the kind
  ahead() {
    const c = this.tied; if (!c || !this.gates.length) return undefined; const p = c.cam.position, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); for (const { h, W, g } of this.gates) {
      if (this.h && this.h !== h) continue; const [x, z] = W.toPlan(p.x, p.z), d = this.outside(g, x, z), [a, b] = W.toPlan(p.x + fx, p.z + fz), to = (a - x) * g.n[0] + (b - z) * g.n[1]; if (Math.abs((x - g.at[0]) * g.n[1] - (z - g.at[1]) * g.n[0]) > g.w / 2 + 0.3 || !(this.it.hinges.front(h.i, g.door)?.open > 0.35)) continue;
      if (to > 0.6 && d < 1.1 && d > -0.6) return h.rooms.get(g.room) ?? undefined; if (to < -0.6 && d > -0.9 && d < 0.6) return null; } return undefined;
  }
  base(h = this.h) { return h.y; }
  get doors() { return this.it.hinges.street; }

  before(c, dt) {
    const p = c.cam.position; this.on = false; this.dt = Math.max(1e-3, Math.min(0.05, dt || 0.016)); if (this.going) this.guide(c); if (c.mode !== 'walk' || c.trip || c.follow?.on) { this.leave(); this.gates.length = 0; if (this.it.guests.size) this.it.guests.clear(); if (this.passing) { this.passing = false; this.doors?.pass(1e9, 0, 1e9); } return; }
    if (this.h && (this.it.houses.get(this.h.i) !== this.h || Math.hypot(...this.h.ways.toWorld(this.x, this.z).map((v, i) => v - (i ? p.z : p.x))) > 1)) this.leave(); // somebody else has moved the camera
    if (!this.h) { const r = this.it.at(p), W = r?.h.ways; if (W) { const [x, z] = W.toPlan(p.x, p.z), f = W.floor(x, z, Math.max(r.y - this.base(r.h) - 0.1, p.y - this.base(r.h) - EYE + 0.1)); if (f) { this.enter(r.h, x, z, f.y); Object.assign(c, { foot: this.base() + f.y, footV: 0, drop: null }); } } }
    this.near(p, c); this.was = [p.x, p.z]; this.on = true;
  }
  after(c, dt) {
    if (!this.on) return; this.on = false; const p = c.cam.position, t = ease(this.dt, 0.08); let want = 0; if (this.h) want = Math.max(0, p.y - (this.base() + this.over - 0.13)); this.duck += (want - this.duck) * (want > this.duck ? ease(this.dt, 0.04) : t); if (this.duck < 1e-3) this.duck = 0; p.y -= this.duck; void dt; // under low ceilings and beams one stoops
    const feet = this.h ? this.base() + this.feet : this.floor(p.x, p.z); this.passing = true; this.doors?.pass(p.x, feet, p.z, d => this.may(d)); for (const [key, d] of this.held) { if (this.h === d.h && Math.hypot(d.at[0] - this.x, d.at[1] - this.z) < 2.2 && Math.abs(d.y - this.feet) < 1.5) continue; this.it.hinges.turn(d.h.i, d.id, 0); this.held.delete(key); }
  }
  enter(h, x, z, feet) { Object.assign(this, { h, x, z, feet, over: 1e9 }); this.street(h); this.it.inside = h.i; }
  // The walking map of a house learns how high the ground outside is.
  street(h) { const W = h.ways, g = this.ground, y = this.base(h); W.street ??= (a, b) => { const [u, v] = W.toWorld(a, b); return g(u, v, 1e9) - y; }; }
  leave() { if (this.h) { this.h = null; this.it.inside = -1; this.over = 1e9; } }
  // May the street door d of a house open? Only when the room behind it can be looked into.
  may(d) { const h = this.it.houses.get(this.it.stock.of(d)), id = h?.doors?.get(d.no), g = id === undefined ? null : h.ways?.gates.find(q => q.door === id); return !!g && !!h.rooms.get(g.room)?.live; }
  // Street doors within reach, for somebody outside; the houses they belong to get their rooms ready.
  near(p) {
    this.gates.length = 0; const G = this.it.guests; G.clear(); for (const [i, h] of this.it.houses) { const W = h.ways, b = this.it.stock.ball(i); if (!W || Math.hypot(b[0] - p.x, b[2] - p.z) > b[3] + 6) continue; const [x, z] = W.toPlan(p.x, p.z); this.street(h); for (const [k, g] of W.gates.entries()) { const d = Math.hypot(g.at[0] - x, g.at[1] - z); if (d > g.reach + 5.5) continue; this.gates.push({ h, W, g, k }); if (d < g.reach + 4) G.add(i); } }
  }
  // ---- what the controls ask while they move somebody on foot
  floor(x, z, from) {
    if (this.h) return this.base() + (this.led ? this.rise ?? this.feet : this.feet); const y = this.ground(x, z, from); let top = y; for (const { h, W, g, k } of this.gates) { const [a, b] = W.toPlan(x, z); if (this.outside(g, a, b) < -0.1) continue; const q = W.before(k, a, b); if (q !== undefined && q < g.y + 0.31) top = Math.max(top, this.base(h) + q); } return top; // the steps in front of a door
  }
  push(p, r, dt) {
    if (!this.h) { const g = this.gateway(p, dt); if (!g) { const a = p.x, b = p.z, hit = this.wall(p, r, dt), q = hit && this.aisle(a, b, p); if (!q) return hit; [p.x, p.z] = q; return null; } this.enter(g.h, ...g.from, g.feet); }
    const W = this.h.ways; if (this.led && this.going) { const q = this.step(this.going); if (this.h) Object.assign(this, { x: q.x, z: q.z, feet: q.y, room: q.room, over: q.over }); this.rise = (this.rise ?? q.y) + (q.y - (this.rise ?? q.y)) * ease(this.dt, 0.16); [p.x, p.z] = W.toWorld(q.x, q.z); return null; }
    const [x1, z1] = W.toPlan(p.x, p.z), dx = (x1 - this.x) * SLOW, dz = (z1 - this.z) * SLOW, [tx, tz] = this.pass(this.x + dx, this.z + dz); let q = W.walk(this.x, this.z, this.feet, tx, tz, BODY); const far = Math.hypot(tx - this.x, tz - this.z); if (far > 1e-4 && Math.hypot(q.x - this.x, q.z - this.z) < far * 0.35) { const s = W.walk(this.x, this.z, this.feet, tx, tz, SLIM); if (Math.hypot(s.x - this.x, s.z - this.z) > Math.hypot(q.x - this.x, q.z - this.z) + 1e-4) q = s; }
    Object.assign(this, { x: q.x, z: q.z, feet: q.y, room: q.room }); this.over = q.over; [p.x, p.z] = W.toWorld(q.x, q.z); if (q.gate) { const g = W.gates.find(g => this.outside(g, q.x, q.z) > g.reach + 0.38 && Math.hypot(g.at[0] - q.x, g.at[1] - q.z) < g.reach + 0.9); if (g) this.leave(); }
    if (!q.hit) return null; const f = W.frame; return [q.hit[0] * f[2] + q.hit[1] * f[4], q.hit[0] * f[3] + q.hit[1] * f[5]];
  }
  outside(g, x, z) { return (g.at[0] - x) * g.n[0] + (g.at[1] - z) * g.n[1]; } // how far in front of a street door, seen from inside
  // The outline of a house built by hand may lie in front of its drawn door, and would keep everybody off it. Straight in front of a street door one gets as near as to any other. a, b: where somebody outside is, q: where the outlines push them. -> where they may stay, or null
  aisle(a, b, q) {
    for (const { W, g } of this.gates) {
      const [x, z] = W.toPlan(a, b), d = this.outside(g, x, z), t = [-g.n[1], g.n[0]], u = (x - g.at[0]) * t[0] + (z - g.at[1]) * t[1], over = Math.abs(u) - Math.max(0.2, g.w / 2 + 0.05); if (d < g.reach || d > g.reach + 2.4 || over > 0.25 || this.outside(g, ...W.toPlan(q.x, q.z)) < d - 0.02) continue;
      const e = Math.max(d, g.reach + 0.38), v = over > 0 ? u - Math.sign(u) * over : u; return W.toWorld(g.at[0] - g.n[0] * e + t[0] * v, g.at[1] - g.n[1] * e + t[1] * v);
    } return null;
  }
  // Is somebody outside about to step into the recess of a street door? Who comes a little beside it is led to its middle.
  gateway(p, dt) {
    const [ox, oz] = this.was; for (const { h, W, g } of this.gates) {
      const [x, z] = W.toPlan(p.x, p.z), [x0, z0] = W.toPlan(ox, oz), d = this.outside(g, x, z), into = (x - x0) * g.n[0] + (z - z0) * g.n[1], step = Math.hypot(x - x0, z - z0), half = Math.max(0.2, g.w / 2 + 0.05); if (d > g.reach + 1.7 || d < -0.1 || into < step * 0.3 || step < 1e-5) continue;
      const t = [-g.n[1], g.n[0]], u = (x - g.at[0]) * t[0] + (z - g.at[1]) * t[1], over = Math.abs(u) - (half - 0.1); if (over > 0.55) continue; if (over > 0) { const s = -Math.sign(u) * Math.min(over, 1.4 * dt), [a, b] = W.toWorld(x + t[0] * s, z + t[1] * s); p.x = a; p.z = b; } if (d > g.reach + 0.43 || over > 0.09) continue;
      const u0 = (x0 - g.at[0]) * t[0] + (z0 - g.at[1]) * t[1], d0 = Math.min(g.reach + 0.42, this.outside(g, x0, z0)), v = Math.max(0.03 - half, Math.min(half - 0.03, u0)), feet = this.floor(ox, oz) - this.base(h), from = [g.at[0] - g.n[0] * d0 + t[0] * v, g.at[1] - g.n[1] * d0 + t[1] * v]; if (!W.floor(from[0], from[1], feet) || Math.abs(W.floor(from[0], from[1], feet).y - feet) > 0.6) continue; return { h, from, feet };
    } return null;
  }
  // Opens the doors on the way and keeps the walker off those that are not open yet. -> how far they may go now
  pass(x, z) {
    const h = this.h, W = h.ways, H = this.it.hinges, vx = (x - this.x) / this.dt, vz = (z - this.z) / this.dt; for (const d of W.doors) {
      if (d.kind === 'wide' || d.free || Math.abs(d.y - this.feet) > 1.2) continue; const ex = this.x - d.at[0], ez = this.z - d.at[1]; if (ex * ex + ez * ez > 12) continue; const s = ex * d.n[0] + ez * d.n[1] + d.deep / 2, t = [-d.n[1], d.n[0]], u = ex * t[0] + ez * t[1], v = vx * d.n[0] + vz * d.n[1], k = v ? -s / v : 9, on = u + (vx * t[0] + vz * t[1]) * Math.max(0, Math.min(k, 9)), street = d.b < 0, within = Math.abs(s) < 0.2 && Math.abs(u) < d.w / 2 + 0.1, wants = within || k > 0 && k < AHEAD && Math.abs(on) < d.w / 2 + 0.15 && Math.abs(v) > 0.35 * Math.hypot(vx, vz) || this.led && this.through(d, this.going); if (!wants) continue;
      const leaf = street ? H.front(h.i, d.id) : null, open = street ? leaf?.open ?? 0 : H.open(h.i, d.id); if (!street && open < 0.9 && !this.held.has(h.i + ':' + d.id) && h.rooms.get(d.a)?.live && h.rooms.get(d.b)?.live && H.turn(h.i, d.id, 1)) this.held.set(h.i + ':' + d.id, { h, id: d.id, at: d.at, y: d.y }); if (open >= WIDE) continue;
      const mine = street ? s > 0 : this.towards(h, d, s), stop = mine ? Math.min(1, d.w / (d.two ? 2 : 1) + 0.08) : 0.34, side = Math.sign(s) || 1, now = Math.abs(s), then = Math.max(((x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + d.deep / 2) * side, Math.min(now, stop)), was = (x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + d.deep / 2, more = then * side - was; x += d.n[0] * more; z += d.n[1] * more; // a leaf that opens towards them needs its room
    } return [x, z];
  }
  // Does the way of somebody who is led go through this door within the next steps?
  through(d, g) {
    const w = g?.s?.way; if (!w) return false; let x = this.x, z = this.z, left = 2.4, s0 = (x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + d.deep / 2; for (let k = g.k; k < w.length && left > 0; k++) { const [a, b, y] = w[k], l = Math.hypot(a - x, b - z), s1 = (a - d.at[0]) * d.n[0] + (b - d.at[1]) * d.n[1] + d.deep / 2; if (s0 * s1 < 0 && Math.abs(y - d.y) < 1.2) { const t = s0 / (s0 - s1), u = (z + (b - z) * t - d.at[1]) * d.n[0] - (x + (a - x) * t - d.at[0]) * d.n[1]; if (Math.abs(u) < d.w / 2 + 0.1 && l * t < left) return true; } left -= l; x = a; z = b; s0 = s1; } return false;
  }
  // Does the leaf of this door swing to the side the walker is on? s: which side of it that is, positive in room d.a.
  towards(h, d, s) { const q = this.it.hinges.leaves(h, d.id)[0]; if (!q) return false; const W = h.ways, a = q.sense * 0.5, c = Math.cos(a), n = Math.sin(a), [x, z] = W.toPlan(q.x + q.vx * c - q.vz * n, q.z + q.vx * n + q.vz * c); return ((x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + d.deep / 2) * s > 0; }
}
