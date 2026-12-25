import { compiled } from '../../engine/common.js';
import { Pages } from '../../engine/batch.js';
import { ballOf } from '../buildings/near.js';
import { homesLit, nightHour, shopLight, windowLit } from '../buildings/lights.js';
import { LAYOUT } from './pen.js';
import { TABLE } from './cell.js';
import { Light } from './light.js';
import { roomMaterial } from './material.js';
import { PANE, glassOf, paneMaterials } from './panes.js';
import { dig } from './under.js';

// The insides of houses near the camera, room by room, in three levels of detail. Helpers plan and build them; here they are chosen, sent to the graphics card a few at a time, and lit.
// Level 0: this close, or in the house one stands in. 1: across the street. 2: as far as the last number. Beyond that the panes show painted rooms (house material).
// Nothing appears before one's eyes. What hides a room opens only when the room behind it is whole and its light has settled, and closes before the room goes:
//   the painted panes of a house, one group for each of its four sides (sides.js), which dissolve into real glass (panes.js)
//   the ways from room to room: as long as the next room is not there, a door shows only its light
const NEAR = [9, 25, 56], KEEP = 1.1, SEND = 25000; // metres; a level is kept until one is 10% beyond its range; corners sent per frame, about a megabyte
const FIELDS = ['position', 'aN', 'aCol', 'aUv', 'aSd', 'aVis'], RIPE = 8, FADE = 0.45, CELL = 64; // rounds of light a new room needs, seconds a dissolve takes, metres of the grid of houses
const BUSY = /shop|office|class|club|library|museum|assembly|galley|treatment/; // rooms with their lamps on by day
// A record as a message can carry it.
const sent = r => (typeof r.o2?.traced === 'function' ? { ...r, o2: { ...r.o2, traced: true } } : r);
// The painted panes of one room may disagree about its light: the greater area of glass decides.
const voted = (r, hour) => { if (r.votes.length < 2) return windowLit(r.seed, hour, r.late); let on = 0; for (const [seed, size] of r.votes) on += windowLit(seed, hour, r.late) ? size : -size; return on > 0; };
const chance = (a, b) => { const v = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return v - Math.floor(v); }, front = (w, eye) => (eye.x - w[0]) * w[3] + (eye.z - w[2]) * w[4];

export class Interiors {
  // recs: records of houses. known: what the city says about the homes in each (same order).
  // panes(i, k, away): asks the owner of the houses to dissolve the painted panes on side k of house i away or back; answers false if it cannot do so now (the house is not there in full detail yet).
  // force(room): a level for every room, whatever the distance, for test stages.
  constructor(engine, recs, { known = [], helpers = 3, panes = () => true, range = NEAR, force = null } = {}) {
    Object.assign(this, { engine, recs, known, panes, range, force, houses: new Map(), queue: [], fresh: new Set(), tick: 0, time: 0, jobs: 0, dug: { k: '', x: 0, z: 0 }, most: 3, zoom: 1, here: null, ball: recs.map(ballOf), grid: new Map() }); this.ball.forEach((b, i) => { const k = Math.floor(b[0] / CELL) + ',' + Math.floor(b[2] / CELL); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i); }); this.widest = Math.max(0, ...this.ball.map(b => b[3]));
    this.light = new Light(engine); this.mat = roomMaterial(engine, this.light); this.glass = paneMaterials(engine, this.light); const L = this.light, G = this.glass;
    this.ready = compiled(engine.r, this.mat.main, this.mat.shadow, G.out.main, G.within.main, L.pOut, L.pAir, L.pBack).then(() => { const page = (m, layout, opt) => new Pages(engine, m, layout, opt); this.pages = [page(this.mat, LAYOUT, { verts: 1 << 18, slots: 512, name: 'rooms' }), page({ main: this.mat.main, shadow: G.out.shadow }, LAYOUT, { verts: 1 << 18, slots: 512, name: 'rooms far' })]; this.sheets = [G.out, G.within].map(m => page(m, PANE, { verts: 1 << 13, slots: 1024, name: m.main.name, blend: false })); this.open = true; });
    this.helpers = Array.from({ length: helpers }, () => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.jobs = 0; w.onmessage = ({ data }) => { w.jobs--; this.jobs--; this.got(data); }; w.onerror = e => console.error('room helper: ' + e.message); return w; });
  }
  ask(w, m) { w.jobs++; this.jobs++; w.postMessage(m); }
  got(d) {
    const h = this.houses.get(d.i); if (d.error) console.error('rooms of house', d.i, d.id ?? '', d.error); if (!h) return;
    if (d.id === undefined) {
      h.rooms = new Map((d.rooms ?? []).map(r => { const o = { ...r, tall: r.h, i: d.i, h, slot: -1, lamps: 0, on: undefined, guest: false, live: false, leaving: false, since: -1, pane: null, sides: [...new Set(r.wins.map(w => w[5]))] }; o.parts = r.parts.map((ball, k) => ({ r: o, k, ball, lod: -1, asked: -1, p: null, h: null })); return [r.id, o]; }));
      h.sides = [0, 1, 2, 3].map(k => { const rooms = [...h.rooms.values()].filter(r => r.sides.includes(k)); return { k, open: false, want: false, shutAt: -9, rooms, wins: rooms.flatMap(r => r.wins.filter(w => w[5] === k)), blind: d.blinds?.[k] ?? null, bh: null }; }); h.foot = d.foot ?? null; return;
    }
    const r = h.rooms.get(d.id), p = r?.parts[d.part]; if (!p) return; p.asked = -1; if (d.c) this.queue.push([p, d.c]); else r.dead = true;
  }
  // The level a part of a room should have; -1: none. need: panes stand open, or are about to, that this room lies behind. seen: one of its windows faces the eye.
  want(p, eye) {
    const { r, ball: b } = p; if (r.dead) return -1; if (this.force) return this.force(r);
    const d = Math.max(0, Math.hypot(b[0] - eye.x, b[1] - eye.y, b[2] - eye.z) - b[3] * 0.85) / this.zoom, R = this.range, near = l => d < R[l] * (p.lod >= 0 && p.lod <= l ? KEEP : 1);
    if (r.h.in) return near(0) ? 0 : near(1) ? 1 : r.need ? 2 : -1; if (r.need) return !r.seen ? 2 : near(0) ? 0 : near(1) ? 1 : 2; return d < R[0] * 0.45 ? 0 : near(0) ? 1 : -1; // rooms without a window are seen through open doors only
  }
  // Puts a finished part of a room on the card. The room's line in the tables of light is made with the first one that arrives.
  put(p, c) {
    const r = p.r; if (r.slot < 0) {
      r.slot = this.light.take(c.table); if (r.slot < 0) return false; Object.assign(r, { doors: c.doors, shuts: c.shuts, lamps: c.lamps, live: false, leaving: false, since: -1 }); this.join(r); this.burn(r); this.fresh.add(r);
      if (c.glass.length) { const { g, n, ball } = glassOf(c.glass, r.slot); r.pane = this.sheets.map(s => s.put({ ...g, index: g.index.slice() }, n, ball)); for (const k of r.sides) this.light.glass(r.slot, k, r.h.sides[k].open ? 1 : 0, true); }
    }
    const seen = c.lampSeen, a = new Uint16Array(c.n * 2); for (let i = 0; i < c.n; i++) { a[i * 2] = r.slot; a[i * 2 + 1] = seen[i]; } const g = { aRoom: a, index: c.index }; for (const f of FIELDS) g[f] = c[f];
    const old = p.h, was = p.p; p.p = this.pages[c.lod > 1 ? 1 : 0]; p.h = c.m ? p.p.put(g, c.n, c.ball) : null; if (old) was.drop(old); p.lod = c.lod; return true;
  }
  busy(p) { return !!p.h && p.p.busy(p.h); }
  // Doors and other ways: tells the tables which line the room behind each one has, both ways, and whether it can be looked into.
  join(r) { for (const d of r.doors) this.light.link(r.slot, d.light, r.h.rooms.get(d.to)?.slot ?? -1); r.shuts.forEach((to, j) => this.light.way(r.slot, j, r.h.rooms.get(to)?.live ? 1 : 0, true)); for (const o of r.h.rooms.values()) if (o !== r && o.slot >= 0) for (const d of o.doors) if (d.to === r.id) this.light.link(o.slot, d.light, r.slot); }
  tell(r, on) { r.live = on; for (const o of r.h.rooms.values()) if (o !== r && o.slot >= 0) o.shuts.forEach((to, j) => { if (to === r.id) this.light.way(o.slot, j, on ? 1 : 0); }); }
  // A room goes when nobody can look into it any more. Answers whether it is gone.
  leave(r) {
    if (r.slot < 0) return true; if (r.live) this.tell(r, false); if (!r.leaving) { r.leaving = true; r.since = this.time; } if (this.time < r.since + FADE || r.sides.some(k => r.h.sides[k].open || this.time < r.h.sides[k].shutAt + FADE) || r.parts.some(p => this.busy(p))) return false;
    for (const p of r.parts) { if (p.h) p.p.drop(p.h); p.h = null; p.lod = -1; } r.pane?.forEach((h, j) => this.sheets[j].drop(h)); r.pane = null; const s = r.slot; r.slot = -1; r.leaving = false; r.since = -1; this.fresh.delete(r);
    for (const o of r.h.rooms.values()) if (o.slot >= 0) for (const d of o.doors) if (d.to === r.id) this.light.link(o.slot, d.light, -1); this.light.give(s); return true;
  }
  // New rooms: whole, dissolved into view and with settled light they may be looked into.
  ripen() { for (const r of this.fresh) { if (r.leaving || r.slot < 0) { this.fresh.delete(r); continue; } if (r.parts.some(p => p.lod < 0)) { r.since = -1; continue; } if (r.since < 0) r.since = this.time; if (this.time < r.since + FADE || this.light.age[r.slot] < RIPE) continue; this.fresh.delete(r); this.tell(r, true); } }
  // The panes on one side of a house: painted ones away and real glass there, or the other way round.
  turn(h, s, open) {
    if (!this.panes(h.i, s.k, open)) return; s.open = open; if (!open) s.shutAt = this.time; for (const r of s.rooms) if (r.slot >= 0) this.light.glass(r.slot, s.k, open ? 1 : 0); if (!s.blind) return;
    if (open) { const b = s.blind, g = { aRoom: b.aRoom, index: b.index.slice() }; for (const f of FIELDS) g[f] = b[f]; s.bh = this.pages[1].put(g, b.n, b.ball); } else if (s.bh) { this.pages[1].drop(s.bh); s.bh = null; }
  }
  // Lamps: by day in shops, offices and in halls and stairs that people share. After dark, one after the other, wherever the painted panes of the house show light (buildings/lights.js), so that nothing goes on or off when real rooms take their place; until the simulation says better through lamps(). Whoever comes near a room without a window, or walks through a hall, finds the light on.
  burn(r) {
    const sun = this.engine.sky.sun, c = chance(r.i, r.id), t = Math.max(0, Math.min(1, (0.02 - sun.y) / 0.11)), dark = t * t * (3 - 2 * t) > 0.1 + 0.8 * c, hour = nightHour(sun); // dark: uNight of the engine has passed this room's own moment
    const lit = r.front ? (dark ? (r.front.cover === 6 ? 0 : shopLight(r.front.seed, hour)) : r.front.trade !== 'vacant' && r.front.cover < 5) : dark ? (r.seed === undefined ? r.shared || c < homesLit(hour) : voted(r, hour)) : r.shared ? !/store|laundry|garage/.test(r.name) : BUSY.test(r.name), on = r.on ?? (r.guest || lit), n = Math.min(r.lamps, TABLE.LAMPS), h = this.here, mine = h && h.i === r.i && (h === r || (h.home >= 0 && h.home === r.home)), full = mine || !(r.dim < 1) ? 1 : r.dim + (1 - r.dim) * Math.max(0, Math.min(1, (sun.y + 0.03) / 0.45)); for (let k = 0; k < n; k++) this.light.lamp(r.slot, k, full * (on && on < 1 ? (k ? 0 : Math.min(1, on * n)) : on ? 1 : 0)); // a shop that has closed leaves one of its lamps on; full: see dimOf() in cell.js
  }
  // Switches the lamps of a room, or of a whole home, on or off. id: room, or null with home: number of the home.
  lamps(i, { id = null, home = null }, on) { for (const r of this.houses.get(i)?.rooms?.values() ?? []) if (id === r.id || (id === null && r.home === home)) { r.on = on; if (r.slot >= 0) this.burn(r); } }
  dusk() { for (const h of this.houses.values()) for (const r of h.rooms?.values() ?? []) if (r.slot >= 0) this.burn(r); }
  // The camera as a guest: lamps go on in dark rooms of the home it is in, and off again when it leaves.
  guest(eye) { const q = this.here = this.at(eye), me = q ? q.i + ':' + (q.home < 0 ? 'r' + q.id : q.home) : ''; if (me === this.me) return; const was = this.was; this.was = q?.i; this.me = me; for (const h of this.houses.values()) for (const r of h.rooms?.values() ?? []) { const on = !!q && r.i === q.i && (!r.wins.length || r.shared) && (r === q || (q.home >= 0 && r.home === q.home)); if (on !== r.guest || (r.dim < 1 && (r.i === was || r.i === q?.i))) { r.guest = on; if (r.slot >= 0) this.burn(r); } } }
  // Houses that may matter from here.
  near(eye, far) { const out = new Set(this.houses.keys()), R = far + this.widest, a = Math.floor((eye.x - R) / CELL), b = Math.floor((eye.x + R) / CELL), c = Math.floor((eye.z - R) / CELL), d = Math.floor((eye.z + R) / CELL); for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) for (const i of this.grid.get(x + ',' + z) ?? []) { const q = this.ball[i]; if (Math.hypot(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z) - q[3] < far) out.add(i); } return out; }
  // The ground under the houses one can look into is gone before their panes are.
  clear(eye) { const feet = [], c = this.dug; let k = ''; for (const [i, h] of this.houses) if (h.foot && (h.in || h.sides.some(s => s.open || this.time < s.shutAt + FADE))) { feet.push(h.foot); k += i + ','; } if (k === c.k && (!k || Math.hypot(eye.x - c.x, eye.z - c.z) < 24)) return; this.dug = { k, x: eye.x, z: eye.z }; dig(feet, eye); }
  // What is missing, nearest first, and what may go.
  plan(eye) {
    const todo = [], R = this.range[2] * this.zoom, far = R * KEEP, F = this.force, waiting = new Set(this.queue.map(q => q[0]));
    for (const i of this.near(eye, far + 8)) {
      const b = this.ball[i], d = Math.hypot(b[0] - eye.x, b[1] - eye.y, b[2] - eye.z) - b[3], h = this.houses.get(i); let left = 0; if (!h) { todo.push([1e3 + d, i, null]); continue; } if (!h.rooms) continue; h.in = this.here?.i === i;
      for (const s of h.sides) s.want = s.wins.length > 0 && (!!F || h.in || s.wins.some(w => front(w, eye) > (s.open ? -9 : -6) && Math.hypot(w[0] - eye.x, w[1] - eye.y, w[2] - eye.z) < (s.open ? far : R))); for (const s of h.sides) if (s.open && !s.want) this.turn(h, s, false);
      for (const r of h.rooms.values()) {
        r.need = r.sides.some(k => h.sides[k].want); r.seen = r.wins.some(w => front(w, eye) > -0.5); const L = r.parts.map(p => this.want(p, eye)); if (L.every(l => l < 0)) { if (!this.leave(r)) left++; continue; } left++; if (r.leaving) { r.leaving = false; r.since = -1; this.fresh.add(r); }
        r.parts.forEach((p, k) => { const l = L[k] < 0 ? 2 : L[k]; if (l !== p.lod && p.asked < 0 && !waiting.has(p)) todo.push([l * 1e2 + Math.hypot(p.ball[0] - eye.x, p.ball[1] - eye.y, p.ball[2] - eye.z), i, p, l]); });
      }
      for (const s of h.sides) if (s.want && !s.open && s.rooms.every(r => r.live || r.dead || (F && F(r) < 0))) this.turn(h, s, true);
      if (!left && d > far + 8 && !h.sides.some(s => s.open || this.time < s.shutAt + FADE)) { h.w.postMessage({ i, drop: 1 }); this.houses.delete(i); }
    }
    this.clear(eye); todo.sort((a, b) => a[0] - b[0]); for (const [, i, p, l] of todo) { const w = p ? this.houses.get(i).w : this.helpers[i % this.helpers.length]; if (w.jobs >= this.most) continue; if (p) { p.asked = l; this.ask(w, { i, id: p.r.id, lod: l, part: p.k }); } else { this.houses.set(i, { i, w, rooms: null, sides: [], in: false }); this.ask(w, { i, r: sent(this.recs[i]), known: this.known[i] }); } }
  }
  take(eye, most) { let v = 0; for (let k = 0; k < this.queue.length && v < most; k++) { const [p, c] = this.queue[k], l = this.want(p, eye); if (this.houses.get(p.r.i) !== p.r.h || p.r.leaving || c.lod !== (l < 0 ? 2 : l)) { this.queue.splice(k--, 1); continue; } if (this.busy(p)) continue; if (!this.put(p, c)) break; this.queue.splice(k--, 1); v += c.n; } return v; }
  // Every frame. zoom: longer lenses bring houses closer (buildings/near.js).
  update(eye, zoom = 1) { if (!this.open) return; this.time += this.engine.first ? 1 : Math.min(0.1, this.engine.dt || 0.016); this.zoom = zoom; if (this.tick % 10 === 0) this.guest(eye); if (this.tick % 30 === 0) this.dusk(); this.take(eye, SEND); this.ripen(); if (++this.tick % 6 === 0) this.plan(eye); this.light.update(); }
  // The room a point is in, or null.
  at(p) {
    for (const [i, h] of this.houses) { const b = this.ball[i]; if (!h.rooms || Math.hypot(b[0] - p.x, b[1] - p.y, b[2] - p.z) > b[3] + 1) continue; const within = l => { let c = false; for (let a = 0, e = l.length - 1; a < l.length; e = a++) if ((l[a][1] > p.z) !== (l[e][1] > p.z) && p.x < (l[e][0] - l[a][0]) * (p.z - l[a][1]) / (l[e][1] - l[a][1]) + l[a][0]) c = !c; return c; }; for (const r of h.rooms.values()) if (r.sunk && p.y > r.y - r.sunk.deep - 0.05 && p.y < r.y && within(r.sunk.loop)) return r; for (const r of h.rooms.values()) { if (p.y < r.y - 0.05 || p.y > r.y + r.tall) continue; let inside = false; for (const l of r.loops) if (within(l)) inside = !inside; if (inside) return r; } }
    return null;
  }
  // How a camera in this room sets itself: { key: as engine.exposure.uKey but x, contrast: for engine.picture, softer than outdoors so that dim corners stay readable, colour: strength of colours, wb: gains for red, green, blue }. White balance takes back part of the tint that floors, walls and lamps give the light.
  camera(r) {
    if (r.slot < 0) return null; const D = this.light.data, o = r.slot * TABLE.W * 4, q = i => [D[o + i * 4], D[o + i * 4 + 1], D[o + i * 4 + 2]], w = D[o + 10], d = D[o + 11], A = w * d, S = 2 * (w + d) * D[o + 3], fl = q(3), wl = q(4), ce = q(5), sky = this.engine.plain, day = (sky.uSH.value[0].y * 0.886 + sky.uSunCol.value.y * Math.max(sky.uSun.value.y, 0)) / Math.PI; let win = 0, sees = false; const lamp = [0, 0, 0];
    for (let i = 0; i < D[o + 15]; i++) { const k = TABLE.LIGHT + i * 5, a = D[o + k * 4 + 3], f = 4 * Math.hypot(D[o + k * 4 + 4], D[o + k * 4 + 5]) * D[o + k * 4 + 6]; sees ||= a !== 1; win += f * (a === 0 ? 0.35 : a === 1 ? 0.03 : 0.05) * (D[o + k * 4 + 10] + D[o + k * 4 + 11]) * day; } for (let i = 0; i < D[o + 19]; i++) { const k = TABLE.LAMP + i * 2, on = D[o + k * 4 + 7] * this.light.u.uLampOn.value * 4 * D[o + k * 4 + 3] ** 2; for (let c = 0; c < 3; c++) lamp[c] += D[o + k * 4 + 4 + c] * on; }
    const t = [0, 1, 2].map(c => { const m = (fl[c] * A + ce[c] * A + wl[c] * S) / (2 * A + S); return (win * (sees ? 1 : m * m * 3) + lamp[c]) * (0.4 + m / (1 - m)); }), l = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; return { key: [0.9, 0.7, -1.75], contrast: 1.5, colour: 0.84, wb: t.map(v => (l / Math.max(v, 1e-9)) ** 0.68) };
  }
  // Everything the view needs, now: for still pictures.
  async settle(eye, rounds = 28) {
    await this.ready; const was = this.most; this.most = 1e9;
    for (let n = 0; n < 12; n++) { this.time += 1; this.guest(eye); this.dusk(); this.plan(eye); const busy = this.jobs || this.queue.length || this.fresh.size; while (this.jobs || this.queue.length) { this.engine.finish?.(); if (!this.take(eye, 1e9)) await new Promise(ok => setTimeout(ok, 5)); } this.engine.finish?.(); if (this.fresh.size) this.light.settle(RIPE); this.time += 1; this.ripen(); if (!busy && n > 2) break; }
    this.most = was; this.engine.finish?.(); this.light.settle(rounds);
  }
}
