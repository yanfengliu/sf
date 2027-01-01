// Who has a lamp on in a room that gets too little light? (burn() in index.js does it, gloomy() says whether the darkest end of a room is too dark to do anything there.)
// By day, whoever lives there, as long as somebody is up. Whether anybody looks in from the street or comes in makes no difference: the lamp burns before the panes open and goes on burning. r.folk is what the people of the home say (../life/athome.js):
//   2       somebody is in this room and needs light
//   1       somebody of the home is up: every room but those that are for one person at a time (QUIET)
//   0       nobody is: only the lamp that was left on where no window is
//   unset   nobody has said anything, as in 1
// After dark they say so room by room (r.on), and where they don't, the painted panes of the house decide.
// A visitor has a lamp in every room that is too dark, in the home they are in or are on their way to and in the halls behind a street door they stand at; in bedrooms, baths and closets as soon as they are next door. But not one of them goes on or out for their sake before their eyes: it waits until they do not see into that room, nor into one that it shines into. So what was dark when they looked in from the street is dark when they come in, until they have been somewhere else. Only who has asked to be let in (expect, aim: a click on a house) is a guest one puts a light on for at once. r.sleeps: somebody is asleep there, and it stays dark.
// The way of a film leads through a home as a visitor does, from before its first picture until it is over (way.js).
import { Frustum, Matrix4, Sphere } from 'three';

export const QUIET = /^(bed|guest|bath|wc|closet|pantry|laundry|store|garage)$/;
const DOORS = 3, FEW = 2, JUMP = 12, { hypot } = Math, front = (w, e) => (e.x - w[0]) * w[3] + (e.z - w[2]) * w[4], F = new Frustum(), M = new Matrix4(), S = new Sphere(); // open doors one behind the other through which somebody sees; rooms asked in one frame whether their people want a lamp; metres from one look to the next that nobody walks or flies

export class Host {
  constructor(it) { Object.assign(this, { it, turn: null, was: null, free: false }); }
  // Would the people who live there have a lamp on in room r by day, if it is too dark?
  wants(r) { return !r.shared && !r.sleeps && r.trade !== 'vacant' && (r.folk === 2 || !QUIET.test(r.name) && (r.folk !== 0 || !r.wins.length)); }
  // → whether that has changed just now
  live(r) { const on = r.slot >= 0 && !this.it.dark(r) && this.wants(r) && this.it.gloomy(r); if (on === !!r.lives) return false; r.lives = on; if (r.slot >= 0) this.it.burn(r); return true; }
  // Once a frame, a few rooms in turn.
  look(n = FEW) { if (n > 1e6) { for (const r of this.all()) if (r.live) this.live(r); return; } for (let k = n * 20; k > 0 && n > 0; k--) { const q = (this.turn ??= this.all()).next(); if (q.done) { this.turn = null; return; } if (!q.value.live) continue; this.live(q.value); n--; } }
  *all() { for (const h of [...this.it.houses.values()]) for (const r of h.rooms?.values() ?? []) yield r; }

  // The rooms of house h that can be seen into from the eye in this picture, as far as doors stand open. q: the room the eye is in, or null.
  seen(h, q, eye) {
    const from = q?.i === h.i ? [q] : [...h.rooms.values()].filter(r => r.slot >= 0 && r.wins.some(w => h.sides[w[5]]?.open && front(w, eye) > 0)), all = new Set(from); let last = from; for (let n = 0; n < DOORS && last.length; n++) { const next = []; for (const r of last) for (const o of this.it.through(r)) if (!all.has(o)) { all.add(o); next.push(o); } last = next; }
    const c = this.it.engine.camera; if (!c.projectionMatrix || !c.matrixWorldInverse) return all; F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth); return new Set([...all].filter(r => r === q || F.intersectsSphere(S.set({ x: r.ball[0], y: r.ball[1], z: r.ball[2] }, r.ball[3]))));
  }
  // The visitor. all: nothing has been seen yet, as before a still picture.
  visit(eye, all = false) {
    const it = this.it, q = it.here = it.where(eye), e = it.expect, A = it.aim, W = it.path, was = this.was; this.was = { x: eye.x, y: eye.y, z: eye.z }; all ||= this.free || !was || hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z) > JUMP; this.free = false; const next = new Set(q?.slot >= 0 ? q.doors.map(d => d.to) : []);
    for (const h of it.houses.values()) {
      const door = !!it.guests?.has(h.i), way = !!W?.houses.has(h.i), near = door || way || h.i === q?.i || h.i === e?.i || h.i === A?.i; if (!h.rooms || !near && !h.hosts) continue; h.hosts = near; let see = null;
      if (door) h.fronts ??= new Set((h.ways?.gates ?? []).filter(g => !g.shop).map(g => h.rooms.get(g.room)?.home).filter(n => n >= 0)); // homes one walks into from the street
      for (const r of h.rooms.values()) {
        const goes = way ? W.enters(h, r) : 0, aim = A?.i === h.i && A.room === r.id, asked = aim || !!e && e.i === h.i && e.home === r.home, at = r === q || aim || goes > 1;
        const home = near && (at || asked || goes > 0 || !!q && q.home >= 0 && q.i === h.i && q.home === r.home || door && (r.shared || h.fronts.has(r.home)));
        const on = home && !r.sleeps && (at || !!r.guest || !QUIET.test(r.name) || !way && q?.i === h.i && next.has(r.id)) && it.gloomy(r), other = on !== !!r.guest, full = home !== !!r.inside;
        if (!other && !full) { if (r.guest || r.inside) h.hosts = true; continue; }
        if (!all && !asked && !(way && !W.stood) && r.slot >= 0) { see ??= this.seen(h, q, eye); if (see.has(r) || it.through(r).some(o => see.has(o))) { h.hosts = true; continue; } }
        r.guest = on; r.inside = home; if (on || home) h.hosts = true; if (r.slot >= 0 && (other || r.dim < 1)) it.burn(r);
      }
    }
  }
}
