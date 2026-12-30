// Going in: on foot through a front door, up the stairs, through the rooms. It follows the controls of the page (src/app/controls.js) from outside, so nothing there has to know about insides:
// while controls.update() moves somebody on foot, sf.groundAt() answers with the floor of the house they are in, outside with the steps up to its doors as well, and sf.solids.push() with its walls, doors and furniture. For everybody else both stay as they were.
// Doors open by themselves for whoever walks towards them, and close behind them. A door stays shut until the rooms on both of its sides are there.
import { heightOf, terraceOf } from './ways.js';

const BODY = 0.24, SLIM = 0.18, EYE = 1.68, SLOW = 0.78, AHEAD = 1.15, WIDE = 0.55; // half the width of a body, and with the shoulders turned; height of the eyes; indoors one walks slower; seconds a door is opened ahead; how far open it has to be to pass
const NEARLY = 0.8, SOON = 200, LATE = 1.3, MOST = 90; // the way in through the air: that part of the flight is enough once the room stands; milliseconds the flight waits to learn where it leads; seconds after its end until a label says that it takes a moment, and until nobody waits any longer
const PACE = 1.4, CLIMB = 0.62, LONG = 26; // the guide: metres a second on the level, that part of it on stairs, and no way takes much longer than so many seconds
const ease = (dt, tau) => 1 - Math.exp(-dt / tau), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = a => Math.atan2(Math.sin(a), Math.cos(a));

// A recessed street leaf can be well behind the face mapped for the
// indoor wall. Its swing and the visitor's wait both use the leaf plane.
const OUT_STOP = .34, PIN_READY = .999;
export function doorWait(W, d, leaf) {
  const [x, z] = W.toPlan(leaf.x, leaf.z);
  const plane = (d.at[0] - x) * d.n[0] + (d.at[1] - z) * d.n[1];
  // The shaft stands 38 mm in and 18 mm from the edge. Even the
  // far corner of the back face stays within width + 40 mm.
  return { plane, outside: OUT_STOP, inside: leaf.w + .04 + BODY, ready: PIN_READY };
}

export class Walker {
  constructor(sf, it) {
    Object.assign(this, { sf, it, on: false, h: null, x: 0, z: 0, feet: 0, over: 1e9, room: -1, duck: 0, gates: [], held: new Map(), tied: null, going: null, was: [0, 0], dt: 0.016 }); it.guests = new Set();
    this.ground = sf.groundAt; sf.groundAt = (x, z, from) => (this.on ? this.floor(x, z, from) : this.ground(x, z, from)); const S = sf.solids; if (S) { this.wall = S.push.bind(S); S.push = (p, r, dt) => (this.on ? this.push(p, r, dt) : this.wall(p, r, dt)); }
  }
  // Once a frame, before anything else asks: takes hold of the controls as soon as the page has them.
  tie(c) { if (!c || this.tied === c) return; this.tied = c; const update = c.update.bind(c); c.update = dt => { this.before(c, dt); const w = this.going?.d && !this.led && !c.keys.has('KeyW'); if (w) c.keys.add('KeyW'); try { update(dt); } finally { if (w) c.keys.delete('KeyW'); this.after(c, dt); } }; }
  // Home: towards the house through the air while the room is made ready, then the picture dissolves into a good place in the living room (or whatever room home `unit` of house i has instead), counted as in inside().units. -> promise: false if there is no such home
  // foot: the whole way as a visitor would go, over the pavement, through the front door and up the stairs, which takes up to half a minute (films, tests).
  async home(i, unit = 0, { foot = false } = {}) {
    this.it.hurry(); const c = this.sf.controls, n = this.calls = (this.calls ?? 0) + 1; if (!c) return false; this.asking = n; try {
      const asked = this.it.spot(i, unit, foot); let g = null, s = await (foot ? asked : Promise.race([asked, new Promise(ok => setTimeout(ok, SOON))])); if (n !== this.calls) return false; this.ended = this.trouble = null;
      if (s === undefined) { g = this.setOut(i, null); s = await asked; if (n !== this.calls) return false; if (this.going !== g) return true; /* somebody has taken over meanwhile */ } if (!s) { if (this.going?.i === i && this.going.air) this.going.none = this.going.t; return false; }
      s = { i, ...s }; this.it.expect = { i, home: this.it.houses.get(i)?.rooms?.get(s.room)?.home ?? -2 }; if (foot && s.way && this.goIn(s.door, s)) return true; this.it.aimAt(i, s); g = this.setOut(i, s); g.s = s; g.none = undefined; return true;
    } finally { if (this.asking === n) this.asking = 0; }
  }
  // Sets out for house i, or goes on if somebody is on the way there already. s: the place in it, as soon as it is known. The flight ends where the house is seen well (view); where there is no such place one waits where one is.
  setOut(i, s) {
    const c = this.sf.controls; if (this.going?.air && this.going.i === i) return this.going; const v = this.h?.i === i ? null : this.view(i, s), g = { air: true, i, s, t: 0, here: !v, at: c.cam.position.clone(), trip: null, late: this.had?.i === i ? this.had.it : null, label: this.sf.select?.item ?? null }; this.led = false; if (this.it.aim?.i !== i) this.it.aim = { i, at: null, room: -1 };
    if (v) { c.flyTo(v, () => { g.here = true; g.at.copy(c.cam.position); }); g.trip = c.trip; } this.going = g; return g;
  }
  // The walk led nowhere: on through the air.
  other(s, why) { this.stop(why); this.trouble = why; this.it.expect = { i: s.i, home: this.it.houses.get(s.i)?.rooms?.get(s.room)?.home ?? -2 }; this.it.aimAt(s.i, s); this.setOut(s.i, s); }
  // Where to see house i from while its room is made: in front of a window of that room, or of the street door, or, as long as nobody knows, of a wall towards the street or this way. Nothing may stand in between; where there is no such place, from above the roofs. It has to be near, or the house would not get its full detail (stands in index.js). -> a view for controls.flyTo, or null if one is there already
  view(i, s) {
    const p = this.sf.controls.cam.position, S = this.sf.solids, r = this.it.stock.rec(i), at = [], own = s && this.it.houses.get(i)?.rooms?.get(s.room); for (const w of own?.wins ?? []) at.push([w[0], w[1], w[2], w[3], w[4], 0]); if (s?.door) at.push([s.door.x, s.door.y + 1.6, s.door.z, ...s.door.n, 0.8]);
    if (!at.length) { const c = Math.cos(r.a), n = Math.sin(r.a), ring = r.ring.map(([u, v]) => [r.o[0] + u * c + v * n, r.o[1] - u * n + v * c]), m = [0, 1].map(k => ring.reduce((a, q) => a + q[k] / ring.length, 0)); ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 3) return; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; let u = (b[1] - a[1]) / l, v = -(b[0] - a[0]) / l; if ((x - m[0]) * u + (z - m[1]) * v < 0) { u = -u; v = -v; } at.push([x, r.y + Math.min(r.h * 0.45, 14), z, u, v, r.e?.[k]?.k === 'f' ? 0 : 1]); }); }
    let best = null, low = 1e9; for (const [x, y, z, u, v, less] of at) { const l = Math.hypot(p.x - x, p.z - z) || 1, turned = 1 - ((p.x - x) * u + (p.z - z) * v) / l; for (const [k, d] of [9, 7, 5.2, 3.6].entries()) { const X = x + u * d, Z = z + v * d, Y = Math.max(y + 0.5, this.ground(X, Z) + 1.8); let free = true, out = false; for (let e = 0.7; free && e <= d + 0.6; e += 0.7) { const o = S?.inside(x + u * e, z + v * e); if (!(o && o.top > Math.min(y, Y) - 0.8)) out = true; else if (out || e > 2.5) free = false; /* a window may lie behind the outline of its house */ } if (!free) continue; const worth = turned + less + k * 0.15 + Math.abs(y - p.y) * 0.004; if (worth < low) { low = worth; best = { at: [X, Z], y: Y, look: [x, y, z], fov: 50 }; } break; } }
    if (!best) { const [X, Y, Z, R] = this.it.stock.ball(i), l = Math.hypot(p.x - X, p.z - Z) || 1, x = X + (p.x - X) / l * (R + 6), z = Z + (p.z - Z) / l * (R + 6), top = r.y + r.h; best = { at: [x, z], y: Math.max(top, S?.inside(x, z)?.top ?? -1e9, this.ground(x, z)) + 5, look: [X, Math.max(Y, top - 4), Z], fov: 50 }; }
    return Math.hypot(best.at[0] - p.x, best.y - p.y, best.at[1] - p.z) > 2.5 ? best : null;
  }
  // One frame of the way through the air. Whoever takes the controls, flies elsewhere or clicks on something else stays outside.
  air(c, g) {
    g.t += this.dt; const p = c.cam.position, S = this.sf.select; if (g.here ? c.trip || c.keys.size || c.drag?.moved > 3 || p.distanceTo(g.at) > 0.4 : c.trip !== g.trip) { this.stop('left'); return; } const l = S?.item ?? null; if (l !== g.label) { if (l || g.told) { this.stop('left'); return; } g.label = null; } /* the label somebody came from closes by itself */ if (g.t > MOST || g.t > g.none + 0.5) { this.stop('door'); return; }
    const on = g.s ? this.it.stands(g.i, g.s.room) : 0; if (on) g.on = (g.on ?? 0) + this.dt; if (on && (on > 1 || g.on > 0.6) && (g.here || g.trip.way.t > g.trip.way.T * NEARLY)) { this.put(g.s); return; }
    if (g.here) g.wait = (g.wait ?? 0) + this.dt; if (g.wait > LATE && !g.told && g.late && S && !S.item) { S.mark({ ...g.late, text: 'Getting the rooms ready', shut: true }); g.told = g.label = S.item; }
  }
  // Into the room: the picture dissolves (app/exit.js).
  put(s) { const { sf } = this, c = sf.controls; if (this.going?.told) { this.going.told = null; sf.select.mark(null); } if (sf.exit) sf.exit.cut(s); else sf.setView(s); this.stop('there'); c.setMode('walk'); }
  // While a label with the button "Go inside" is open, its house is planned and the room behind the button is made, so that a click finds both ready.
  async watch() {
    const S = this.sf.select, it = S?.item ?? null, A = this.it; if (!A.open) { if (it?.record || it?.enter) A.hurry(); return; } if (it === this.item) return; this.item = it; if (this.going || this.asking) return; A.aim = null; if (!it || it.shut) return; const r = it.record, i = r ? S.numberOf(r) : it.enter && it.enter !== S.leave ? A.houseAt(it.top[0], it.top[2]) : -1; if (i < 0 || i === this.h?.i) return; this.had = { i, it };
    if (!r) { await A.spot(i, -1); const h = A.houses.get(i), W = h?.ways; if (this.item !== it || this.going || !W?.gates.length) return; const [x, z] = W.toPlan(it.top[0], it.top[2]), far = g => Math.hypot(g.at[0] - x, g.at[1] - z) + Math.abs(g.y + h.y + 2.3 - it.top[1]), g = W.gates.reduce((a, b) => (far(b) < far(a) ? b : a)); A.aimAt(i, { at: W.toWorld(...g.at), y: h.y + g.y + EYE, room: g.room }); return; } // a street door: the room behind it
    const ways = [{ home: 0 }, { work: [it.top[0], it.top[2]] }]; if (!r.un && !/RES/.test(r.use ?? '')) ways.reverse(); /* in the order of the button (way() in app/select.js) */ for (const u of ways) { const s = await A.spot(i, u); if (this.item !== it || this.going || this.asking) return; if (s) { A.aimAt(i, s); return; } }
  }
  // The same for somebody who knows only where a house stands: homeAt: its n-th home from the lowest floor up (round again where there are fewer); workAt: the shop, office or workshop nearest to x, z. -> promise: false where no house with rooms stands there, or none of that kind
  async homeAt(x, z, n = 0) { const i = this.it.houseAt(x, z); return i >= 0 && this.home(i, { home: n }); }
  async workAt(x, z) { const i = this.it.houseAt(x, z); return i >= 0 && this.home(i, { work: [x, z] }); }
  // Are there rooms behind this street door? Answers at once, for a label under the pointer; true as well for a house that has not been planned yet.
  can(d) {
    const stock = this.it.stock, i = stock.of(d), h = this.it.houses.get(i);
    // Beyond the city survey the doors belong to generated plans.
    // Wait for a matching opening before offering a visit on foot.
    if (d.town >= stock.town?.T?.n && !h?.rooms) return false;
    return i >= 0 && (!h?.rooms || !!h.ways && h.ways.gates.some(g => g.door === h.doors?.get(d.no)));
  }
  // In through a street door somebody has clicked on (doors.hit() in ../buildings/swing.js): through the air to the pavement in front of it, then on foot through it and a few steps on. Any key or a turn of the view ends that. s: a way that goes on from there (home()).
  goIn(d, s = null) {
    const c = this.sf.controls, S = this.sf.solids; if (!c || !d || !s && !this.can(d)) return false; this.it.hurry();
    // At a steep or folded flight the usual approach can put a visitor
    // inside the lower steps. Alight on its upper landing instead.
    const rec = this.it.stock.rec(s?.i ?? this.it.stock.of(d)), access = rec?.o2?.approach;
    const court = terraceOf(rec, d.y);
    // Stop a direct walk on the level part of a short vestibule.
    // A home visit has its own measured route up the stairs.
    const into = s ? 1.5 : access?.hallDepth ?? 1.5;
    const service = access?.alley && (s ? this.it.houses.get(s.i)?.ways?.gates.some(g => g.door === d.id && !g.shop) : d.kind !== 'shop');
    // Short flights with no upper landing start on the pavement. A clicked
    // facade door need not carry the measured depth of its recess.
    const pavement = access?.landing === 0 && access.flight < 1;
    const turned = !!access?.turn, landing = turned || !!access?.flight && !pavement || !!access?.side?.wing || service;
    const reach = d.reach ?? (service ? 0.3 : access?.twin ? access.hall : turned && !access.corner ? 0.95 : landing ? 0.4 : d.gate ? this.doors.gateDepth(d) : 0);
    const at = court ? [d.x + d.n[0] * court.land, d.z + d.n[1] * court.land] : (access?.tread && !pavement ? [0.17, 0.21] : landing ? [0.52, 0.65] : [2.8, 2.2, 1.7, 1.3]).map(k => k + reach).map(k => [d.x + d.n[0] * k, d.z + d.n[1] * k]).find(p => !S?.inside(...p)); if (!at) return false; this.going = null; this.led = false; if (c.mode === 'walk' && this.h) c.setMode('fly');
    c.flyTo({ at, y: (court ? court.y : landing || access?.bridge ? d.y : pavement ? this.ground(...at) : Math.max(this.ground(...at), Math.min(d.y, this.ground(...at) + 0.9))) + EYE, look: [d.x, d.y + 1.45, d.z], fov: 60 }, () => { c.setMode('walk'); if (court || landing || access?.bridge) Object.assign(c, { foot: court?.y ?? d.y, footV: 0, drop: null }); this.going = { d, t: 0, s, landing, into, k: 0, v: 0, least: 1e9, still: 0 }; }); return true;
  }
  // Direct walks should end on the level floor of the first room.
  // Keep space for projecting trim where possible. A walker coasts
  // for about 86 ms on release, plus at most one 50 ms frame.
  hallStop(d, gate) {
    const W = this.h.ways;
    const at = (depth, r = BODY) => W.free(...W.toPlan(d.x - d.n[0] * depth, d.z - d.n[1] * depth), gate.y, r);
    let room = -1, first = 0, last = 0, clear = 0;
    for (let j = 8; j <= 36; j++) {
      const depth = j / 20, q = at(depth);
      if (!q || q.room < 0 || Math.abs(q.y - gate.y) > 0.06 || room >= 0 && room !== q.room) {
        if (first) break;
        continue;
      }
      first ||= depth; last = depth; room = q.room;
      if (at(depth, BODY + 0.16)) clear = depth;
    }
    if (first && last === first) {
      for (let j = 1; j < 5; j++) {
        const t = first + j / 100, q = at(t);
        if (!q || q.room !== room || Math.abs(q.y - gate.y) > 0.06) break;
        last = t;
      }
    }
    if (!first || clear >= 1.7 && last >= 1.75) return null;
    // A planted shoe extends up to 22 cm ahead of the stance. The
    // tread can project another 15 mm past the walking surface.
    return { first, last, aim: Math.max(0.41, (clear || last) - 0.25) };
  }
  // One frame of that walk. It waits at the door for as long as the rooms behind it take, at most six seconds (twenty on the way home), three times that while the page is still getting rooms ready at all.
  guide(c) {
    if (this.going.air) { this.air(c, this.going); return; }
    const g = this.going, home = g.s && !this.it.expect ? this.it.houses.get(g.s.i)?.rooms?.get(g.s.room) : null; if (home) this.it.expect = { i: g.s.i, home: home.home }; const p = c.cam.position, d = g.d, off = (p.x - d.x) * d.n[0] + (p.z - d.z) * d.n[1]; g.t += this.it.open ? this.dt : this.dt / 3; if (c.mode !== 'walk' || c.trip || c.keys.size || c.drag?.moved > 3) { this.stop('left'); return; } if (g.s && this.h?.i === g.s.i) { this.led = true; this.lead(c, g); return; }
    if (!g.s && !g.checked && this.h) {
      g.checked = true;
      if (g.into === 1.5 && !g.landing && d.kind === 'home') {
        const gate = this.h.ways.gates.find(q => q.door === this.h.doors?.get(d.no));
        if (gate && !gate.shop) g.hall = this.hallStop(d, gate);
      }
    }
    let speed;
    if (g.hall) {
      const { first, last, aim } = g.hall;
      if (last - first < 0.1) c.speed = Math.min(c.speed ?? 1.2, 1.2); // approach at stair pace
      speed = SLOW * 0.5 * Math.hypot(c.vel.x + c.lead.x, c.vel.z + c.lead.z);
      // The margin to the first riser is for the shoes at rest.
      // Include coasting before this point, too, not just at the edge.
      const start = Math.min(last, Math.max(0.41, first));
      g.into = Math.min(1.5, Math.max(start - speed * 0.08, Math.min(last, aim) - speed * 0.14));
    }
    if (g.t > (g.s ? 20 : d.open > 0.3 ? 12 : 6)) { if (g.s) this.other(g.s, 'door'); else this.stop('door'); return; } if (!g.s) { if (off < g.least - 0.04) { g.least = off; g.still = 0; } else g.still += this.dt; } if (off < -g.into || !g.s && off < -0.4 && g.still > 0.6) {
      // A very short landing may be narrower than one rendered
      // stride. Only take away excess momentum on that last frame.
      if (g.hall) {
        const room = Math.max(0, g.hall.last + off);
        const coast = speed * 0.09;
        if (coast > room) {
          c.vel.multiplyScalar(room / coast);
          c.lead.multiplyScalar(room / coast);
        }
      }
      if ((g.landing || g.into < 1.5) && off >= -1.5 && this.h) this.faceHall(c, d);
      this.stop('there'); return;
    } // in, or as far in as the hall goes
    const to = off > 0.4 ? [d.x - p.x, d.z - p.z] : [-d.n[0], -d.n[1]], yaw = Math.atan2(-to[0], -to[1]), turn = Math.atan2(Math.sin(yaw - c.tyaw), Math.cos(yaw - c.tyaw)); c.tyaw += turn * ease(this.dt, 0.25); c.tpitch += (-0.04 - c.tpitch) * ease(this.dt, 0.5);
  }
  // A short vestibule may end at a stair or a blank wall. Look along
  // the longer hallway without moving the visitor. Prefer a level view
  // if the way straight ahead immediately climbs.
  faceHall(c, d) {
    const W = this.h.ways, [x, z] = W.toWorld(this.x, this.z), [u, v] = d.n;
    let far = 1.1;
    for (const side of [0, -1, 1]) {
      const U = side ? -v * side : -u, V = side ? u * side : -v;
      const [a, b] = W.toPlan(x + 3 * U, z + 3 * V);
      const q = W.walk(this.x, this.z, this.feet, a, b, BODY);
      const [X, Z] = W.toWorld(q.x, q.z);
      const clear = (X - x) * U + (Z - z) * V - Math.min(1.5, Math.abs(q.y - this.feet));
      if (clear > far) {
        c.tyaw += round(Math.atan2(x - X, z - Z) - c.tyaw);
        far = clear + (side ? 0 : 0.25);
      }
    }
  }
  stop(why) { if (this.going?.told && this.sf.select.item === this.going.told) this.sf.select.mark(null); this.going = null; this.led = false; this.rise = undefined; this.ended = why; this.it.expect = null; } // how the last way in ended: 'there', 'left' by the visitor, a 'door' that did not open or a home there is not, 'stuck'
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
    if (rest < g.least - 0.05) { g.least = rest; g.still = 0; } else if (!g.rail || (g.still += dt) > 8) { this.other(g.s, 'stuck'); return here; } if (!g.rail) return here;
    const pace = Math.max(PACE, Math.min(2.6, g.long / LONG)) * (up > 0.12 && up > l * 0.3 ? CLIMB : 1) * clamp(1.15 - Math.abs(g.turn ?? 0) * 0.9, 0.18, 1), v = g.k === last ? Math.min(pace, 0.2 + l * 1.5) : pace; g.v += (v - g.v) * ease(dt, 0.22);
    let s = g.v * dt, { x, z, y } = here, n = g.at; const R = g.rail; for (; n < R.length; n++) { const p = R[n], d = Math.hypot(p[0] - x, p[1] - z); if (d > s) { const f = s / d; x += (p[0] - x) * f; z += (p[1] - z) * f; y += (p[2] - y) * f; break; } s -= d; [x, z, y] = p; }
    const [a, b] = this.pass(x, z); if (Math.hypot(a - x, b - z) > 0.002) { g.v = 0; return here; } const on = n !== g.at, p = R[Math.min(n, R.length - 1)]; g.at = n;
    if (n >= R.length && g.k === last) g.there = 0; else if (n >= R.length) { g.k++; g.at = 0; g.rail = this.rail(g, g.k, x, z, y); } else if (on && n && g.k < last && l < 0.9) { const o = R[n - 1], next = this.rail(g, g.k + 1, o[0], o[1], o[2], 0); if (next) { g.k++; g.at = 0; g.rail = next; } }
    return { x, z, y, room: p[3], over: p[4] };
  }
  // Eyes get used to the light behind an open street door while one goes up to it, and to the day when one goes out. -> that room, null for the street, undefined where there is nothing of the kind
  ahead() {
    const c = this.tied; if (!c || !this.gates.length) return undefined; const p = c.cam.position, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw); for (const { h, W, g } of this.gates) {
      if (g.court !== undefined && Math.abs(p.y - EYE - this.base(h) - g.court) > .25) continue;
      if (this.h && this.h !== h) continue; const [x, z] = W.toPlan(p.x, p.z), d = this.outside(g, x, z), [a, b] = W.toPlan(p.x + fx, p.z + fz), to = (a - x) * g.n[0] + (b - z) * g.n[1]; if (Math.abs((x - g.at[0]) * g.n[1] - (z - g.at[1]) * g.n[0]) > g.w / 2 + 0.3 || !(this.it.hinges.front(h.i, g.door)?.open > 0.35)) continue;
      if (to > 0.6 && d < 1.1 && d > -0.6) return h.rooms.get(g.room) ?? undefined; if (to < -0.6 && d > -0.9 && d < 0.6) return null; } return undefined;
  }
  base(h = this.h) { return h.y; }
  get doors() { return this.it.hinges.street; }

  before(c, dt) {
    const p = c.cam.position; this.on = false; this.dt = Math.max(1e-3, Math.min(0.05, dt || 0.016)); this.watch(); if (this.going) this.guide(c); if (c.mode !== 'walk' || c.trip || c.follow?.on) { this.leave(); this.gates.length = 0; if (this.it.guests.size) this.it.guests.clear(); if (this.passing) { this.passing = false; this.doors?.pass(1e9, 0, 1e9); } return; }
    if (this.h && (this.it.houses.get(this.h.i) !== this.h || Math.hypot(...this.h.ways.toWorld(this.x, this.z).map((v, i) => v - (i ? p.z : p.x))) > 1)) this.leave(); // somebody else has moved the camera
    if (!this.h) { const r = this.it.at(p), W = r?.h.ways; if (W) { const [x, z] = W.toPlan(p.x, p.z), f = W.floor(x, z, Math.max(r.y - this.base(r.h) - 0.1, p.y - this.base(r.h) - EYE + 0.1)); if (f) { this.enter(r.h, x, z, f.y); Object.assign(c, { foot: this.base() + f.y, footV: 0, drop: null }); } } }
    this.near(p, c); this.was = [p.x, p.z]; this.on = true;
  }
  after(c, dt) {
    if (!this.on) return; this.on = false; const p = c.cam.position, t = ease(this.dt, 0.08); let want = 0; if (this.h) want = Math.max(0, p.y - (this.base() + this.over - 0.13)); this.duck += (want - this.duck) * (want > this.duck ? ease(this.dt, 0.04) : t); if (this.duck < 1e-3) this.duck = 0; p.y -= this.duck; void dt; // under low ceilings and beams one stoops
    const feet = this.h ? this.base() + this.feet : this.floor(p.x, p.z); this.passing = true; this.doors?.pass(p.x, feet, p.z, d => this.may(d)); for (const [key, d] of this.held) { if (this.h === d.h && Math.hypot(d.at[0] - this.x, d.at[1] - this.z) < 2.2 && Math.abs(d.y - this.feet) < 1.5) continue; this.it.hinges.turn(d.h.i, d.id, 0); this.held.delete(key); }
  }
  enter(h, x, z, feet) { Object.assign(this, { h, x, z, feet, over: 1e9 }); this.street(h); this.it.inside = h.i; if (this.it.aim?.i === h.i) this.it.aim = null; }
  // The walking map of a house learns how high the ground outside is.
  street(h) { const W = h.ways, g = this.ground, y = this.base(h); W.street ??= (a, b) => { const [u, v] = W.toWorld(a, b); return g(u, v, 1e9) - y; }; }
  leave() { if (this.h) { this.h = null; this.it.inside = -1; this.over = 1e9; } }
  // May the street door d of a house open? Only when the room behind it can be looked into.
  may(d) { const h = this.it.houses.get(this.it.stock.of(d)), id = h?.doors?.get(d.no), g = id === undefined ? null : h.ways?.gates.find(q => q.door === id); return !!g && !!h.rooms.get(g.room)?.live; }
  // Street doors within reach, for somebody outside; the houses they belong to get their rooms ready.
  near(p) {
    this.gates.length = 0; const G = this.it.guests; G.clear(); for (const [i, h] of this.it.houses) { const W = h.ways, b = this.it.stock.ball(i); if (!W || Math.hypot(b[0] - p.x, b[2] - p.z) > b[3] + 6) continue; const [x, z] = W.toPlan(p.x, p.z); this.street(h); for (const [k, g] of W.gates.entries()) { const d = Math.hypot(g.at[0] - x, g.at[1] - z); if (d > g.reach + (g.range ?? 5.5)) continue; this.gates.push({ h, W, g, k }); if (d < g.reach + 4) G.add(i); } }
  }
  // ---- what the controls ask while they move somebody on foot
  floor(x, z, from) {
    if (this.h) return this.base() + (this.led ? this.rise ?? this.feet : this.feet); const y = this.ground(x, z, from); let top = y; for (const { h, W, g, k } of this.gates) { const [a, b] = W.toPlan(x, z);
      if (g.court !== undefined) {
        if (Math.abs(this.tied?.foot - this.base(h) - g.court) < 0.25 && W.floor(a, b, g.court)?.room === -1) top = Math.max(top, this.base(h) + g.court);
        continue;
      } if (this.outside(g, a, b) < -0.1) continue; let q = W.before(k, a, b);
      const lower = W.porch?.[k]?.lower;
      if (lower && this.tied?.foot < this.base(h) + g.y - 1) {
        const below = heightOf(lower, a, b);
        if (below < q - 1.7) q = below;
      }
      if (q !== undefined && q < g.y + 0.31) top = Math.max(top, this.base(h) + q); } return top; // the steps in front of a door
  }
  push(p, r, dt) {
    if (!this.h) { const g = this.gateway(p, dt); if (!g) { const a = p.x, b = p.z, hit = this.wall(p, r, dt), q = hit && this.aisle(a, b, p); if (!q) return hit; [p.x, p.z] = q; return null; } this.enter(g.h, ...g.from, g.feet); }
    const W = this.h.ways; if (this.led && this.going) { const q = this.step(this.going); if (this.h) Object.assign(this, { x: q.x, z: q.z, feet: q.y, room: q.room, over: q.over }); this.rise = (this.rise ?? q.y) + (q.y - (this.rise ?? q.y)) * ease(this.dt, 0.16); [p.x, p.z] = W.toWorld(q.x, q.z); return null; }
    const [x1, z1] = W.toPlan(p.x, p.z), dx = (x1 - this.x) * SLOW, dz = (z1 - this.z) * SLOW, [tx, tz] = this.pass(this.x + dx, this.z + dz); let q = W.walk(this.x, this.z, this.feet, tx, tz, BODY); const far = Math.hypot(tx - this.x, tz - this.z); if (far > 1e-4 && Math.hypot(q.x - this.x, q.z - this.z) < far * 0.35 && !(q.room < 0 && W.gates[0]?.mouth && this.outside(W.gates[0], q.x, q.z) > .12)) { const s = W.walk(this.x, this.z, this.feet, tx, tz, SLIM); if (Math.hypot(s.x - this.x, s.z - this.z) > Math.hypot(q.x - this.x, q.z - this.z) + 1e-4) q = s; }
    q = this.panels(q);
    Object.assign(this, { x: q.x, z: q.z, feet: q.y, room: q.room }); this.over = q.over; [p.x, p.z] = W.toWorld(q.x, q.z); if (q.gate) { const g = W.gates.find(g => this.outside(g, q.x, q.z) > g.reach + 0.38 && Math.hypot(g.at[0] - q.x, g.at[1] - q.z) < g.reach + 0.9); if (g) this.leave(); }
    const mouth = W.gates[0]?.mouth;
    if (mouth && q.room < 0 && Math.abs(q.y - mouth.y) < .08 && this.outside(mouth, q.x, q.z) > .35) this.leave();
    if (!q.hit) return null; const f = W.frame; return [q.hit[0] * f[2] + q.hit[1] * f[4], q.hit[0] * f[3] + q.hit[1] * f[5]];
  }
  outside(g, x, z) { return (g.at[0] - x) * g.n[0] + (g.at[1] - z) * g.n[1]; } // how far in front of a street door, seen from inside
  // The outline of a house built by hand may lie in front of its drawn door, and would keep everybody off it. Straight in front of a street door one gets as near as to any other. a, b: where somebody outside is, q: where the outlines push them. -> where they may stay, or null
  aisle(a, b, q) {
    for (const { W, g } of this.gates) {
      if (g.court !== undefined) continue;
      const [x, z] = W.toPlan(a, b), d = this.outside(g, x, z), t = [-g.n[1], g.n[0]], u = (x - g.at[0]) * t[0] + (z - g.at[1]) * t[1], over = Math.abs(u) - Math.max(0.2, g.w / 2 + 0.05); if (d < g.reach || d > g.reach + 2.4 || over > 0.25 || this.outside(g, ...W.toPlan(q.x, q.z)) < d - 0.02) continue;
      const e = Math.max(d, g.reach + 0.38), v = over > 0 ? u - Math.sign(u) * over : u; return W.toWorld(g.at[0] - g.n[0] * e + t[0] * v, g.at[1] - g.n[1] * e + t[1] * v);
    } return null;
  }
  // Is somebody outside about to step into the recess of a street door? Who comes a little beside it is led to its middle.
  gateway(p, dt) {
    const [ox, oz] = this.was; for (const { h, W, g } of this.gates) {
      if (g.mouth && Math.abs(this.tied?.foot - this.base(h) - g.court) > .25) {
        const a = g.mouth, [x, z] = W.toPlan(p.x, p.z), dist = this.outside(a, x, z);
        if (dist < -.25 || dist > .36) continue;
        const u = (x - a.at[0]) * a.n[1] - (z - a.at[1]) * a.n[0];
        if (Math.abs(u) > a.w / 2 - BODY) {
          // The projecting brick cap ends 4 cm beyond the screen.
          if (dist < BODY + .04 && u > -11.47 && u < 2.68)
            [p.x, p.z] = W.toWorld(x - (BODY + .04 - dist) * a.n[0], z - (BODY + .04 - dist) * a.n[1]);
          continue;
        }
        const from = W.toPlan(ox, oz);
        if (dist < .35 && Math.abs(this.tied.foot - this.base(h) - a.y) < .3 && dist < this.outside(a, ...from) && W.free(...from, a.y, BODY)) return { h, from, feet: a.y };
        continue;
      }
      const [x, z] = W.toPlan(p.x, p.z), [x0, z0] = W.toPlan(ox, oz), d = this.outside(g, x, z), into = (x - x0) * g.n[0] + (z - z0) * g.n[1], step = Math.hypot(x - x0, z - z0), half = Math.max(0.2, g.w / 2 + 0.05); if (d > g.reach + 1.7 || d < -0.1 || into < step * 0.3 || step < 1e-5) continue;
      const t = [-g.n[1], g.n[0]], u = (x - g.at[0]) * t[0] + (z - g.at[1]) * t[1], over = Math.abs(u) - (half - 0.1); if (over > 0.55) continue; if (over > 0) { const s = -Math.sign(u) * Math.min(over, 1.4 * dt), [a, b] = W.toWorld(x + t[0] * s, z + t[1] * s); p.x = a; p.z = b; } if (over > 0.09) continue;
      // In a narrow hall the door may open into the porch. Wait outside
      // the swing of both leaves before stepping over to the indoor map.
      const leaf = this.it.hinges?.front?.(h.i, g.door);
      if (leaf?.pin && leaf.open < PIN_READY && Math.abs(this.tied?.foot - leaf.y) < 1.6 &&
        (p.x - leaf.x) * leaf.n[0] + (p.z - leaf.z) * leaf.n[1] < OUT_STOP) {
        p.x = ox; p.z = oz; return null;
      }
      if ((leaf?.out || leaf?.gate) && leaf.kind === 'home' && leaf.open < 0.995 && Math.abs(this.tied?.foot - leaf.y) < 1.6) {
        const stop = this.doors.waitForGate(leaf, BODY, this.may(leaf));
        const ahead = (p.x - leaf.x) * leaf.n[0] + (p.z - leaf.z) * leaf.n[1];
        if (d <= g.reach + 0.43 || ahead < stop) { p.x = ox; p.z = oz; return null; }
      }
      if (d > g.reach + 0.43) continue;
      const u0 = (x0 - g.at[0]) * t[0] + (z0 - g.at[1]) * t[1], d0 = Math.min(g.reach + 0.42, this.outside(g, x0, z0)), v = Math.max(0.03 - half, Math.min(half - 0.03, u0)), feet = this.floor(ox, oz) - this.base(h), from = [g.at[0] - g.n[0] * d0 + t[0] * v, g.at[1] - g.n[1] * d0 + t[1] * v]; if (!W.floor(from[0], from[1], feet) || Math.abs(W.floor(from[0], from[1], feet).y - feet) > 0.6) continue; return { h, from, feet };
    } return null;
  }
  // The walking grid has openings for the doors. Slide the player
  // around the panels at their current angles, including the handles.
  panels(p) {
    const h = this.h, W = h.ways, f = W.frame;
    let x = f[0] + p.x * f[2] + p.z * f[4], z = f[1] + p.x * f[3] + p.z * f[5];
    const y = p.y + h.y + .93;
    for (const r of h.rooms?.values() ?? []) if (r.slot >= 0) for (const q of r.hung ?? []) {
      if (!q.profile || y < q.y0 || y > q.y1) continue;
      const dx = x - q.x, dz = z - q.z;
      const rr = q.vx * q.vx + q.vz * q.vz, d2 = dx * dx + dz * dz;
      if (d2 > 2 * rr + .25) continue;
      const w = Math.sqrt(rr);
      if (d2 > (w + .31) ** 2 || w < .01) continue;
      const d = this.it.hinges.moved.get(h.i + ':' + q.door);
      const a = d ? d.turned[d.list[0].mark === q.mark ? 0 : 1] ?? 0 : 0;
      const co = Math.cos(a), si = Math.sin(a);
      const u = (q.vx * co - q.vz * si) / w, v = (q.vz * co + q.vx * si) / w;
      // A runs along the leaf. B is positive towards the opening side.
      const A = dx * u + dz * v, B = (dz * u - dx * v) * q.sense;
      if (A < -.25 || A > w + .25 || B > .32 || B < -.36) continue;
      let X = A, Y = B;
      // Intersect the slab first, then the much shorter pull at its
      // free edge. Profiles from solids.js cover the slim leaf (1),
      // recessed pull (2) and knob (3). Units here are metres.
      const parts = q.profile > 1 && A > w - .35 ? 2 : 1;
      for (let i = 0; i < parts; i++) {
        const left = i ? w - .095 : 0, right = i ? w - .034 : w;
        const low = i ? (q.profile === 2 ? -.045 : -.105) : (q.profile === 1 ? -.015 : -.04);
        const high = i ? (q.profile === 2 ? .003 : .063) : 0;
        // During a long running frame the centre can cross the
        // plane of the leaf. Keep the shoulder on its original side.
        if (!i && X >= left && X <= right) {
          const px = this.x - p.x, pz = this.z - p.z;
          const old = B + ((px * f[3] + pz * f[5]) * u - (px * f[2] + pz * f[4]) * v) * q.sense;
          if (old > high && Y <= high) Y = high + BODY + .001;
          else if (old < low && Y >= low) Y = low - BODY - .001;
        }
        const da = X < left ? X - left : X > right ? X - right : 0;
        const db = Y < low ? Y - low : Y > high ? Y - high : 0;
        const gap = da * da + db * db;
        if (gap >= (BODY + .001) ** 2 || gap < 1e-10) continue;
        const push = (BODY + .001) / Math.sqrt(gap) - 1;
        X += push * da;
        Y += push * db;
      }
      if (A === X && B === Y) continue;
      const mx = (X - A) * u - (Y - B) * q.sense * v;
      const mz = (X - A) * v + (Y - B) * q.sense * u;
      p = W.walk(this.x, this.z, this.feet,
        p.x + mx * f[2] + mz * f[3], p.z + mx * f[4] + mz * f[5], BODY);
      x = f[0] + p.x * f[2] + p.z * f[4];
      z = f[1] + p.x * f[3] + p.z * f[5];
    }
    return p;
  }
  // Opens the doors on the way and keeps the walker off those that are not open yet. -> how far they may go now
  pass(x, z) {
    const h = this.h, W = h.ways, H = this.it.hinges, vx = (x - this.x) / this.dt, vz = (z - this.z) / this.dt; for (const d of W.doors) {
      if (d.kind === 'wide' || d.free || Math.abs(d.y - this.feet) > 1.2) continue; const ex = this.x - d.at[0], ez = this.z - d.at[1]; if (ex * ex + ez * ez > 12) continue;
      const street = d.b < 0, leaf = street ? H.front(h.i, d.id) : null;
      const wait = leaf?.pin ? d.wait ??= doorWait(W, d, leaf) : null, plane = wait?.plane ?? d.deep / 2;
      const s = ex * d.n[0] + ez * d.n[1] + plane, t = [-d.n[1], d.n[0]], u = ex * t[0] + ez * t[1], v = vx * d.n[0] + vz * d.n[1], k = v ? -s / v : 9, on = u + (vx * t[0] + vz * t[1]) * Math.max(0, Math.min(k, 9)), within = Math.abs(s) < 0.2 && Math.abs(u) < d.w / 2 + 0.1;
      // At low speed a door can reach a visitor before the time-based
      // look-ahead sees it. Start the swing outside the leaf and body.
      const reach = d.w / (d.two ? 2 : 1), stopAt = wait?.inside ?? d.deep / 2 + reach + BODY;
      // Coming along the hall from the latch side, open the apartment
      // door before the walker reaches the turn and enters the swing.
      const across = d.turnFrom && this.room === d.a && s > 0.2 && s < stopAt + 0.25 && u * d.turnFrom > 0
        ? -u / (vx * t[0] + vz * t[1]) : -1;
      const corner = across > 0 && (across < AHEAD || Math.abs(u) < stopAt) && s + across * v > 0 && s + across * v < stopAt;
      const wants = corner || within || k > 0 && (k < AHEAD || Math.abs(s) < stopAt + .1 && (!street || wait)) && Math.abs(on) < d.w / 2 + 0.15 && Math.abs(v) > 0.35 * Math.hypot(vx, vz) || this.led && this.through(d, this.going); if (!wants) continue;
      const open = street ? leaf?.open ?? 0 : H.open(h.i, d.id); if (!street && open < 1 && !this.held.has(h.i + ':' + d.id) && h.rooms.get(d.a)?.live && h.rooms.get(d.b)?.live && H.turn(h.i, d.id, 1)) this.held.set(h.i + ':' + d.id, { h, id: d.id, at: d.at, y: d.y }); if (open >= (wait?.ready ?? (street ? WIDE : 0.999))) continue;
      if (corner) {
        // At running speed keep the shoulder outside the latch jamb until
        // the leaf parks. The normal stop alone does not catch a side step.
        const edge = Math.min(Math.abs(u), d.w / 2 + BODY + .04);
        const next = (x - d.at[0]) * t[0] + (z - d.at[1]) * t[1];
        const hold = Math.max(0, edge - next * d.turnFrom) * d.turnFrom;
        x += hold * t[0]; z += hold * t[1];
      }
      const mine = street ? s > 0 : this.towards(h, d, s), stop = !mine ? wait?.outside ?? 0.34 : street && !wait ? Math.min(1, reach + 0.08) : stopAt;
      const side = Math.sign(s) || 1, now = Math.abs(s), then = Math.max(((x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + plane) * side, Math.min(now, stop)), was = (x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + plane, more = then * side - was; x += d.n[0] * more; z += d.n[1] * more; // a leaf that opens towards them needs its room
    } return [x, z];
  }
  // Does the way of somebody who is led go through this door within the next steps?
  through(d, g) {
    const w = g?.s?.way; if (!w) return false; let x = this.x, z = this.z, left = 2.4, s0 = (x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + d.deep / 2; for (let k = g.k; k < w.length && left > 0; k++) { const [a, b, y] = w[k], l = Math.hypot(a - x, b - z), s1 = (a - d.at[0]) * d.n[0] + (b - d.at[1]) * d.n[1] + d.deep / 2; if (s0 * s1 < 0 && Math.abs(y - d.y) < 1.2) { const t = s0 / (s0 - s1), u = (z + (b - z) * t - d.at[1]) * d.n[0] - (x + (a - x) * t - d.at[0]) * d.n[1]; if (Math.abs(u) < d.w / 2 + 0.1 && l * t < left) return true; } left -= l; x = a; z = b; s0 = s1; } return false;
  }
  // Does the leaf of this door swing to the side the walker is on? s: which side of it that is, positive in room d.a.
  towards(h, d, s) { const q = this.it.hinges.leaves(h, d.id)[0]; if (!q) return false; const W = h.ways, a = q.sense * 0.5, c = Math.cos(a), n = Math.sin(a), [x, z] = W.toPlan(q.x + q.vx * c - q.vz * n, q.z + q.vx * n + q.vz * c); return ((x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1] + d.deep / 2) * s > 0; }
}
