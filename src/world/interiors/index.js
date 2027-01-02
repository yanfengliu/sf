import { compiled } from '../../engine/common.js';
import { Pages, turns } from '../../engine/batch.js';
import { homesLit, nightHour, shopLight, shopStrength, windowLit } from '../buildings/lights.js';
import { LAYOUT } from './pen.js';
import { TABLE } from './cell.js';
import { Light, shadeOf } from './light.js';
import { programmes, roomMaterials } from './material.js';
import { PANE, glassOf, paneMaterials } from './panes.js';
import { clearGlass } from './clear.js';
import { dig } from './under.js';
import { Hinges } from './hinges.js';
import { Ways } from './ways.js';
import { Stock } from './stock.js';
import { Airing } from './airing.js';
import { CLEAR } from './looks.js';
import { Close } from './close/index.js';
import { FADE, ROOMY, Way } from './way.js';
import { Host } from './host.js';
import { frame } from '../../engine/materials.js';

// The insides of houses near the camera, room by room, in three levels of detail. Helpers plan and build them; here they are chosen, sent to the graphics card a few at a time, and lit.
// Level 0: this close, or in the house one stands in. 1: across the street. 2: as far as the last number. Beyond that the panes show painted rooms (house material).
// Nothing appears before one's eyes. What hides a room opens only when the room behind it is whole and its light has settled, and closes before the room goes:
//   the painted panes of a house, one group for each of its four sides (sides.js), which dissolve into real glass (panes.js)
//   the ways from room to room: as long as the next room is not there, a door shows only its light
const NEAR = [9, 25, 56], KEEP = 1.1, SEND = 25000; // metres; a level is kept until one is 10% beyond its range; corners sent per frame, about a megabyte
const FIELDS = ['position', 'aN', 'aCol', 'aUv', 'aSd', 'aVis'], RIPE = 8, BIG = 9000, KEYED = -2.2, SPARE = 64; // KEYED: brightness a room of 110 lux is shown with (log2). rounds of light a new room needs, cubic metres of a house that is slow to plan, lines in the table of light that are kept free for rooms one can look into
const BUSY = /shop|office|class|club|library|museum|assembly|galley|treatment/; // rooms with their lamps on by day
const LUX = 0.000178, KNOWN = 3; // one lux in the unit of the engine; seconds a new room waits at most for what its windows see
// A record as a message can carry it.
const sent = r => (typeof r.o2?.traced === 'function' ? { ...r, o2: { ...r.o2, traced: true } } : r);
// The painted panes of one room may disagree about its light: the greater area of glass decides.
const voted = (r, hour) => { if (r.votes.length < 2) return windowLit(r.seed, hour, r.late); let on = 0; for (const [seed, size] of r.votes) on += windowLit(seed, hour, r.late) ? size : -size; return on > 0; };
const luma = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], chance = (a, b) => { const v = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return v - Math.floor(v); }, front = (w, eye) => (eye.x - w[0]) * w[3] + (eye.z - w[2]) * w[4];

export class Interiors {
  // recs: records of houses. known: what the city says about the homes in each (same order). town, sheet: the houses of the rest of the city, which follow in the numbers, and what is known about them (stock.js).
  // panes(i, k, away): asks the owner of the houses to dissolve the painted panes on side k of house i away or back; answers false if it cannot do so now (the house is not there in full detail yet).
  // whole(i): does house i stand there in full detail?
  // force(room): a level for every room, whatever the distance, for test stages.
  // street: the street doors of the houses (../buildings/swing.js).
  constructor(engine, recs, { known = [], helpers = 3, panes = () => true, whole = () => true, range = NEAR, force = null, street = null, town = null, sheet, quiet = null } = {}) {
    Object.assign(this, { engine, stock: new Stock(recs, { known, panes, whole, town, sheet }), range, force, houses: new Map(), queue: [], fresh: new Set(), tick: 0, time: 0, jobs: 0, dug: { k: '', x: 0, z: 0 }, most: 3, zoom: 1, here: null, aim: null }); this.hinges = new Hinges(this, street); this.openings = new Airing(this); this.path = null; this.lack = 0; this.asks = new Map();
    // A visible room can still be changing detail or fading in.
    engine.roomWalls = () => {
      const room = this.here, p = room?.parts[0];
      if (!p?.opaque || p.lod || !room.live || room.leaving || !p.h?.length || this.busy(p)) return null;
      for (let j = 0; j < p.h.length; j++) {
        const h = p.h[j][1], t = h.p.tiles;
        if (!t.meshes[0]?.visible || !t.count[h.s[0]] || (t.show && !t.show[h.s[0]])) return null;
      }
      return p.opaque;
    };
    this.light = new Light(engine); this.close = new Close(this); this.glass = paneMaterials(engine, this.light); this.mats = [...roomMaterials(engine, this.light), clearGlass(engine, this.light, this.glass.out.shadow)]; const L = this.light, G = this.glass;
    // quiet: resolves when the page has finished its own shaders. Built at the same time, those of the rooms cost it a third of its pictures for 14 seconds, afterwards none. hurry(): somebody wants to go in now.
    this.ready = Promise.race([quiet, new Promise(ok => { this.hurry = ok; })]).then(() => compiled(engine.r, ...this.mats.flatMap(m => m.through ? m.main : [m.main, m.shadow]), G.out.main, G.within.main, L.pOut, L.pAir, L.pBack, L.pGets)).then(() => Promise.all([this.paged(G), programmes(engine.r)])).then(() => { this.open = true; this.fast ??= this.hire(); });
    this.helpers = Array.from({ length: helpers }, () => this.hire()); this.slow = this.fast = null;
  }
  // The buffers. What goes into a page that was made just now appears at once instead of dissolving into view, so the first page of every kind is ready before the first room, and the next one before the last is full (spare).
  // And the driver translates a shader when something is drawn with it for the first time, which stops the picture: so each of them draws a triangle without any area now, dissolving in, standing and dissolving out, before anybody is inside.
  async paged(G) {
    const E = this.engine, page = (m, layout, opt) => new Pages(E, m, layout, opt), glass = { verts: 1 << 13, indices: 1 << 15, slots: 512, name: 'rooms clear', blend: false }; this.pages = [this.mats.map((m, s) => page(m, LAYOUT, m.through ? glass : { verts: 1 << (s ? 17 : 18), slots: 512, name: 'rooms' })), this.mats.map((m, s) => page({ ...m, shadow: G.out.shadow }, LAYOUT, m.through ? glass : { verts: 1 << (s ? 15 : 18), slots: 512, name: 'rooms far' }))]; this.sheets = [G.out, G.within].map(m => page(m, PANE, { verts: 1 << 13, slots: 1024, name: m.main.name, blend: false }));
    await this.warm(this.pages.flat(), this.sheets);
  }
  async warm(pages, sheets = []) {
    const E = this.engine, wait = (ms = 30) => new Promise(ok => setTimeout(ok, ms)); for (const t of pages) { t.page(); await wait(); } while (!turns(E).wait && !pages.every(t => !t.blend || t.list[0].tiles.soft.ready)) await wait();
    const { x, y, z } = E.camera.position, done = []; for (const t of [...pages, ...sheets]) { const h = t.put({ ...Object.fromEntries(Object.entries(t.layout).map(([k, [T, n]]) => [k, new T(n * 3)])), index: new Uint32Array([0, 1, 2]) }, 3, [x, y, z, 1e6]); done.push(wait(700).then(() => t.drop(h))); await wait(160); } await Promise.all(done);
  }
  // The shaders for a home arranged by hand for a lens close by (own in material.js) and the pages drawn with them, beside those of all other homes. They take long to build and only that home needs them, so they are asked for with the first of its rooms, which waits for them in the queue (making).
  async fine() {
    const E = this.engine, mats = roomMaterials(E, this.light, true), own = mats.filter((m, s) => m !== this.mats[s]); await compiled(E.r, ...own.flatMap(m => [m.main, m.shadow])); const pages = mats.map((m, s) => (own.includes(m) ? new Pages(E, m, LAYOUT, { verts: 1 << (s ? 17 : 18), slots: 512, name: 'rooms close' }) : this.pages[0][s])); await this.warm(pages.filter(t => !this.pages[0].includes(t))); this.pages[2] = [...pages, this.pages[0][CLEAR]]; this.making = null;
  }
  spare() { for (const t of this.pages.flat()) { if (t.list.some(p => t.blend && !p.tiles.soft.ready || p.spare.length > 24 && p.v.free.some(f => f[1] > t.verts * 0.35))) continue; t.page(); return; } }
  hire() {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.jobs = 0; w.line = [];
    w.onmessage = ({ data }) => {
      w.jobs--; this.jobs--;
      this.got(data, w, w.line.shift());
    };
    w.onerror = e => console.error('room helper: ' + e.message);
    return w;
  }
  // The big blocks take seconds to plan. They share one helper of their own, so that no other house waits for them.
  helper(i) { const r = this.stock.rec(i); return r.area * r.h > BIG ? (this.slow ??= this.hire()) : this.helpers[i % this.helpers.length]; }
  // The helper replies in order, once per request. A quick return can
  // reuse both the building number and helper before an old part arrives.
  // Keep just a token in line, so a reply cannot retain a discarded house.
  ask(w, m) { w.jobs++; w.line.push(this.houses.get(m.i).plan); this.jobs++; w.postMessage(m); }
  // One helper waits for the house somebody wants to go into now: the others may be busy for seconds with those around it. If it is still at work on the house of an earlier click, it joins the others and a new one waits.
  express() { const free = [this.fast, ...this.helpers].find(w => w && !w.jobs); if (free) return free; if (this.fast && this.helpers.length < 6) { this.helpers.push(this.fast); this.fast = null; } return this.fast ??= this.hire(); }
  got(d, w, plan) {
    const h = this.houses.get(d.i), current = h && h.w === w && h.plan === plan;
    if (d.error) console.error('rooms of house', d.i, d.id ?? '', d.error);
    if (d.ask !== undefined) {
      this.asks.get(d.ask)?.(current ? d.spot ?? null : null);
      this.asks.delete(d.ask);
      return;
    }
    if (!current) return;
    if (d.id === undefined) {
      h.rooms = new Map((d.rooms ?? []).map(r => { const o = { ...r, tall: r.h + (r.use === 'stair' ? 0.45 : 0), i: d.i, h, slot: -1, lamps: 0, on: undefined, guest: false, live: false, leaving: false, since: -1, film: false, due: 0, aired: '', pane: null, sides: [...new Set(r.wins.map(w => w[5]))] }; o.parts = r.parts.map((ball, k) => ({ r: o, k, ball, lod: -1, asked: -1, sent: '', made: '', h: null })); return [r.id, o]; }));
      h.sides = [0, 1, 2, 3].map(k => { const rooms = [...h.rooms.values()].filter(r => r.sides.includes(k)); return { k, open: false, want: false, shutAt: -9, rooms, wins: rooms.flatMap(r => r.wins.filter(w => w[5] === k)), blind: d.blinds?.[k] ?? null, bh: null }; }); h.foot = d.foot ?? null; h.ways = d.ways ? new Ways(d.ways) : null; h.street = new Map(d.street ?? []); h.doors = new Map((d.street ?? []).map(([id, no]) => [no, id])); this.openings.tell(h); return;
    }
    const r = h.rooms.get(d.id), p = r?.parts[d.part]; if (!p) return; p.asked = -1; if (p.sent !== r.aired) return; /* a window has been opened or shut since it was asked for */ if (d.c) this.queue[this.aim?.i === d.i ? 'unshift' : 'push']([p, d.c]); else r.dead = true;
  }
  // Does a part stand there with a window open that has been shut meanwhile, or the other way round? aired: which windows of the room are to stand open (airing.js); sent: the same when the part was last asked for; made: for the one that stands. A drawing may be thrown away on its way, so only what stands can say that nothing is owed.
  old(p) { return p.lod >= 0 && p.made !== p.r.aired; }
  // The level a part of a room should have; -1: none. need: panes stand open, or are about to, that this room lies behind. seen: one of its windows faces the eye.
  want(p, eye) {
    const { r, ball: b } = p; if (r.dead) return -1; if (this.force) return this.force(r);
    const A = this.aim?.at && this.aim.i === r.i ? this.aim : null, W = this.path, way = !!W?.houses.has(r.i) && (r.due > 0 || W.stood); if (A?.room === r.id) return 0; if (W?.shy.has(r.i) && !r.h.own) return -1; const to = (e, zoom) => Math.max(0, Math.hypot(b[0] - e.x, b[1] - e.y, b[2] - e.z) - b[3] * 0.85) / zoom, d = Math.min(to(eye, this.zoom), A ? to(A.at, 1) : 1e9, way ? Math.min(...W.at.map(q => to(q, 1))) : 1e9), R = this.range, near = l => d < R[l] * (p.lod >= 0 && p.lod <= l ? KEEP : 1);
    if (r.slot < 0 && !r.need && !r.due && !r.h.own && !A && this.light.free.length < SPARE + this.lack) return -1; /* behind walls: not while the table of light is nearly full */ if (r.h.own || way) return near(0) ? 0 : near(1) ? 1 : r.need || r.due ? 2 : -1; if (r.need) return !r.seen ? 2 : near(0) ? 0 : near(1) ? 1 : 2; return d < R[0] * 0.45 ? 0 : near(0) ? 1 : -1; // rooms without a window are seen through open doors only
  }
  // Puts a finished part of a room on the card. The room's line in the tables of light is made with the first one that arrives.
  put(p, c) {
    const r = p.r, own = c.lod < 2 && c.table[TABLE.MARK * 4] > 0.5; if (own && !this.pages[2]) { this.making ??= this.fine().catch(e => { console.warn('[sf] no shaders for a home arranged by hand', e); this.pages[2] = this.pages[0]; this.making = null; }); return false; } if (r.slot < 0) {
      r.slot = this.light.take(c.table); if (r.slot < 0) return false; Object.assign(r, { doors: c.doors, shuts: c.shuts, lamps: c.lamps, screen: c.screen, hung: c.hung, ways: c.ways, up: c.up, down: c.down, air: c.air, live: false, leaving: false, since: -1 }); this.join(r); this.burn(r); this.fresh.add(r); this.glaze(r, c); this.close.join(r); for (const k of c.glass.length ? r.sides : []) this.light.glass(r.slot, k, r.h.sides[k].open ? 1 : 0, true);
    } else if (c.air !== r.air) this.refit(r, c);
    const seen = c.lampSeen, a = new Uint16Array(c.n * 2); for (let i = 0; i < c.n; i++) { a[i * 2] = r.slot; a[i * 2 + 1] = seen[i]; }
    if (!p.k) p.opaque = c.opaque;
    const old = p.h, on = this.pages[c.lod > 1 ? 1 : own ? 2 : 0]; p.h = c.sets.map(q => { const g = { aRoom: a.subarray(q.v * 2, (q.v + q.n) * 2), index: c.index.subarray(q.i, q.i + q.m) }, t = on[q.s]; for (const f of FIELDS) { const w = LAYOUT[f][1]; g[f] = c[f].subarray(q.v * w, (q.v + q.n) * w); } return [t, t.put(g, q.n, c.ball)]; }); this.drop(old); p.lod = c.lod; p.made = p.sent; this.close.nets.set(p, c.nets); return true;
  }
  glaze(r, c) { r.pane?.forEach((h, j) => this.sheets[j].drop(h)); r.pane = null; if (!c.glass.length) return; const { g, n, ball } = glassOf(c.glass, r.slot); r.pane = this.sheets.map(s => s.put({ ...g, index: g.index.slice() }, n, ball)); }
  // A window of a room that stands has been opened or shut (airing.js): it gets a new line in the table of light and new glass with the first part that comes. Lamps, doors and neighbours stay as they are.
  refit(r, c) {
    const T = TABLE, D = this.light.data, o = r.slot * T.W * 4, was = D.slice(o, o + T.W * 4), keep = (a, n) => D.set(was.subarray(a, a + n), o + a); D.set(c.table, o); keep(T.STATE * 4, 4); keep(T.SHUT * 4, T.SHUTS); keep(T.STACK * 4, 4); for (let k = 0; k < Math.min(c.lamps, r.lamps, T.LAMPS); k++) keep((T.LAMP + k * 2 + 1) * 4 + 3, 1);
    Object.assign(r, { doors: c.doors, shuts: c.shuts, lamps: c.lamps, screen: c.screen, hung: c.hung, ways: c.ways, up: c.up, down: c.down, air: c.air }); this.light.line(r.slot); this.light.stir(r.slot); this.join(r); this.burn(r); this.glaze(r, c);
  }
  drop(h) { for (const [t, q] of h ?? []) t.drop(q); }
  busy(p) { return !!p.h?.some(([t, q]) => t.busy(q)); }
  // Doors and other ways: tells the tables which line the room behind each one has, both ways, and whether it can be looked into.
  join(r) { for (const [k, id] of [[0, r.up], [1, r.down]]) { const o = r.h.rooms.get(id); if (o?.slot >= 0) this.light.stack(r.slot, k, o.slot, o.live, true); } for (const d of r.doors) this.light.link(r.slot, d.light, r.h.rooms.get(d.to)?.slot ?? -1); r.shuts.forEach((to, j) => this.light.way(r.slot, j, r.h.rooms.get(to)?.live ? 1 : 0, true)); for (const o of r.h.rooms.values()) if (o !== r && o.slot >= 0) for (const d of o.doors) if (d.to === r.id) this.light.link(o.slot, d.light, r.slot); }
  tell(r, on, now = false) { r.live = on; for (const o of r.h.rooms.values()) if (o !== r && o.slot >= 0) { if (o.up === r.id) this.light.stack(o.slot, 0, r.slot, on, now); if (o.down === r.id) this.light.stack(o.slot, 1, r.slot, on, now); } for (const o of r.h.rooms.values()) if (o !== r && o.slot >= 0) o.shuts.forEach((to, j) => { if (to === r.id) this.light.way(o.slot, j, on ? 1 : 0); }); }
  // A room goes when nobody can look into it any more. Answers whether it is gone.
  leave(r) {
    if (r.slot < 0) return true; if (r.live) this.tell(r, false); if (!r.leaving) { r.leaving = true; r.since = this.time; } if (this.time < r.since + FADE || r.sides.some(k => r.h.sides[k].open || this.time < r.h.sides[k].shutAt + FADE) || r.parts.some(p => this.busy(p))) return false;
    this.close.leave(r); for (const p of r.parts) { this.close.nets.set(p, null); this.drop(p.h); p.h = p.opaque = null; p.lod = -1; } r.pane?.forEach((h, j) => this.sheets[j].drop(h)); r.pane = null; for (const o of r.h.rooms.values()) if (o.slot >= 0) for (const k of [0, 1]) if ((k ? o.down : o.up) === r.id) this.light.stack(o.slot, k, -1, false, true); const s = r.slot; r.slot = -1; r.leaving = false; r.since = -1; this.fresh.delete(r);
    for (const o of r.h.rooms.values()) if (o.slot >= 0) for (const d of o.doors) if (d.to === r.id) this.light.link(o.slot, d.light, -1); this.light.give(s); return true;
  }
  // New rooms: whole, dissolved into view and with settled light they may be looked into. The rounds of light are counted, not its age, which falls back whenever the sun moves on. Whether their people have a lamp on is known by then as well (host.js), and it burns: nobody sees it go on.
  ripen() { for (const r of this.fresh) { if (r.leaving || r.slot < 0) { this.fresh.delete(r); continue; } if (r.parts.some(p => p.lod < 0)) { r.since = -1; continue; } if (r.since < 0) r.since = this.time; if (this.time < r.since + FADE || this.light.rounds[r.slot] < RIPE) continue; if (!this.light.seen[r.slot] && this.time < r.since + KNOWN) { this.light.peek(); continue; } if (this.host.live(r)) { r.since = this.time; continue; } this.fresh.delete(r); this.tell(r, true); } }
  // The panes on one side of a house: painted ones away and real glass there, or the other way round.
  turn(h, s, open) {
    if (!this.stock.panes(h.i, s.k, open)) return; s.open = open; if (open) s.since = this.time; else s.shutAt = this.time; for (const r of s.rooms) if (r.slot >= 0) this.light.glass(r.slot, s.k, open ? 1 : 0); if (!s.blind) return;
    if (open) { const b = s.blind, g = { aRoom: b.aRoom, index: b.index.slice() }; for (const f of FIELDS) g[f] = b[f]; s.bh = this.pages[1][0].put(g, b.n, b.ball); } else if (s.bh) { this.pages[1][0].drop(s.bh); s.bh = null; }
  }
  // Has night come to this room? One after the other, each at its own moment: uNight of the engine has passed it.
  dark(r) { const t = Math.max(0, Math.min(1, (0.02 - this.engine.sky.sun.y) / 0.11)); return t * t * (3 - 2 * t) > 0.1 + 0.8 * chance(r.i, r.id); }
  // Lamps: by day in shops, offices and in halls and stairs that people share. After dark, one after the other, wherever the painted panes of the house show light (buildings/lights.js), so that nothing goes on or off when real rooms take their place; until the simulation says better through lamps(). In homes by day where it is too dark and somebody is up (r.lives), and for a visitor (r.guest): host.js.
  // As the sun gets low, a lamp of r.lives fades for whoever looks in from outside (low) and comes back at the room's own moment of the night: the painted panes farther down the street know nothing of it, and at dusk a few lit windows would go along with whoever walks there.
  burn(r) {
    const sun = this.engine.sky.sun, c = chance(r.i, r.id), dark = this.dark(r), hour = nightHour(sun);
    const lit = r.front ? (dark ? (r.front.cover === 6 ? 0 : shopLight(r.front.seed, hour)) : r.front.trade !== 'vacant' && r.front.cover < 5) : dark ? (r.seed === undefined ? r.shared || c < homesLit(hour) : voted(r, hour)) : r.shared ? !/store|laundry|garage/.test(r.name) : BUSY.test(r.name), on = r.on ?? (r.guest || lit || r.awake || r.lives), n = Math.min(r.lamps, TABLE.LAMPS), low = r.on !== undefined || r.guest || lit || r.awake || r.inside ? 1 : Math.max(0, Math.min(1, (sun.y - 0.08) / 0.2)), full = low * (r.inside || !(r.dim < 1) ? 1 : r.front ? Math.min(1, r.dim * shopStrength(sun.y)) : r.dim + (1 - r.dim) * Math.max(0, Math.min(1, (sun.y + 0.03) / 0.45))); for (let k = 0; k < n; k++) this.light.lamp(r.slot, k, !k && r.screen && r.tv !== undefined ? r.tv : full * (r.screen ? (k ? (r.on ?? (r.guest || r.lives) ? 1 : 0) : dark && (lit || r.guest) ? 1 : 0) : on && on < 1 ? (k ? 0 : Math.min(1, on * n)) : on ? 1 : 0)); // the first light of some rooms is a television (r.tv, 0 to 1, if somebody has said whether it runs); r.lit: a room whose lamp somebody has on by day as well (lit of a zone); a shop that has closed leaves one of its lamps on; full: see dimOf() in cell.js, r.inside: in the home somebody is in lamps are as bright as they are
  }
  // Switches the lamps of a room, or of a whole home, on or off. id: room, or null with home: number of the home.
  lamps(i, { id = null, home = null }, on) { for (const r of this.houses.get(i)?.rooms?.values() ?? []) if (id === r.id || (id === null && r.home === home)) { r.on = on; if (r.slot >= 0) this.burn(r); } }
  dusk() { for (const h of this.houses.values()) for (const r of h.rooms?.values() ?? []) if (r.slot >= 0) this.burn(r); }
  // Whose lamps burn for whom (host.js): those of the people who live there, and the camera as their guest. all: nothing has been seen yet, as before a still picture.
  get host() { return (this.hosting ??= new Host(this)); }
  guest(eye, all = false) { this.host.visit(eye, all); }
  // The ground under the houses one can look into is gone before their panes are.
  clear(eye) { const feet = [], c = this.dug; let k = ''; for (const [i, h] of this.houses) if (h.foot && (h.in || h.guest || h.sides.some(s => s.open || this.time < s.shutAt + FADE))) { feet.push(h.foot); k += i + ','; } if (k === c.k && (!k || Math.hypot(eye.x - c.x, eye.z - c.z) < 24)) return; this.dug = { k, x: eye.x, z: eye.z }; dig(feet, eye); }
  // Somebody wants to go to place s (as spot() gives it) of house i. As long as this is so, that room and those around it are made as if they stood there already, before anything else.
  aimAt(i, s) { this.aim = { i, room: s.room, at: { x: s.at[0], y: s.y, z: s.at[1] } }; }
  // Could they be put into that room now? It has to be whole and lit, and the house around it to stand in full, because its far version has walls one sees from inside. 0: no, 1: yes, 2: yes, and the rooms next to it are there as well.
  stands(i, id) {
    const h = this.houses.get(i), r = h?.rooms?.get(id); if (!r?.live || !this.light.seen[r.slot]) return 0; if (!this.stock.whole(i)) { h.whole = undefined; return 0; } h.whole ??= this.time; if (this.time < h.whole + FADE) return 0; return r.doors.every(d => { const o = h.rooms.get(d.to); return !o || o.live || o.dead; }) ? 2 : 1;
  }
  // What is missing, nearest first, and what may go.
  plan(eye) {
    const todo = [], R = this.range[2] * this.zoom, far = R * KEEP, F = this.force, waiting = new Set(this.queue.map(q => q[0])), A = this.aim, own = A && this.houses.get(A.i), W = this.path; this.light.first = own?.rooms?.get(A.room)?.slot ?? -1; let used = 0, lack = 0, going = 0; this.light.ahead.clear(); if (W) for (const i of W.houses) { const h = this.houses.get(i); if (h?.rooms) W.mark(h, this); } for (const h of this.houses.values()) for (const s of h.sides ?? []) if (s.want) used += s.rooms.length;
    for (const i of this.stock.near(eye, far + 8, new Set([...this.houses.keys(), ...W?.houses ?? []]))) {
      const b = this.stock.ball(i), d = Math.hypot(b[0] - eye.x, b[1] - eye.y, b[2] - eye.z) - b[3], h = this.houses.get(i), way = !!W?.houses.has(i), shy = !!W?.shy.has(i), need = s => way && W.opens(s); let left = 0; if (!h) { if (!shy && this.stock.known(i) !== undefined) todo.push([way ? -2e4 : 1e3 + d, i, null]); continue; } if (!h.rooms) continue; h.own = this.here?.i === i || this.inside === i; h.in = h.own || way; h.guest = !!this.guests?.has(i);
      for (const s of h.sides) { const on = s.wins.length > 0 && (h.own || !shy) && (!!F || h.own || need(s) || s.wins.some(w => front(w, eye) > (s.open ? -9 : -6) && Math.hypot(w[0] - eye.x, w[1] - eye.y, w[2] - eye.z) < (s.open ? far : R))); if (on === !!s.want || on && used + s.rooms.length > ROOMY && !need(s)) continue; s.want = on; used += on ? s.rooms.length : -s.rooms.length; } for (const s of h.sides) if (s.open && !s.want) this.turn(h, s, false);
      for (const r of h.rooms.values()) {
        r.need = r.sides.some(k => h.sides[k].want); if (!way) r.due = 0; if (r.due && !r.dead) { if (r.slot < 0) lack++; else if (!this.light.lit[r.slot]) this.light.ahead.add(r.slot); } r.seen = r.wins.some(w => front(w, eye) > -0.5); const L = r.parts.map(p => this.want(p, eye)); if (L.every(l => l < 0)) { if (!this.leave(r)) { left++; going++; } continue; } left++; if (r.leaving) { r.leaving = false; r.since = -1; this.fresh.add(r); }
        r.parts.forEach((p, k) => { const l = L[k] < 0 ? 2 : L[k]; if ((l !== p.lod || this.old(p)) && p.asked < 0 && !waiting.has(p)) todo.push([A?.at && A.i === i ? (r.id === A.room ? -1e6 : Math.hypot(p.ball[0] - A.at.x, p.ball[1] - A.at.y, p.ball[2] - A.at.z) - 1e5) : r.due ? (r.due > 1 ? -1e4 : -5e3) + W.off(p.ball) : l * 1e2 + Math.hypot(p.ball[0] - eye.x, p.ball[1] - eye.y, p.ball[2] - eye.z), i, p, l]); });
      }
      for (const s of h.sides) if (s.want && !s.open && s.rooms.every(r => r.live || r.dead || (F && F(r) < 0))) this.turn(h, s, true);
      if (!left && !way && (shy || d > far + 8) && !(this.time < h.kept) && !h.sides.some(s => s.open || this.time < s.shutAt + FADE)) { h.w.postMessage({ i, drop: 1 }); this.houses.delete(i); }
    }
    this.lack = lack; if (lack > this.light.free.length + going) this.yield(lack - this.light.free.length - going, eye); const mine = new Set(W && !W.stood ? [...W.houses].map(i => this.houses.get(i)?.w) : []); // helpers that work for the way of a film take at most one job for somebody else
    this.clear(eye); todo.sort((a, b) => a[0] - b[0]); for (const [, i, p, l] of todo) { const w = p ? this.houses.get(i).w : this.helper(i); if (w.jobs >= (own?.w === w && i !== A.i || mine.has(w) && !W.houses.has(i) ? 1 : this.most)) continue; if (p) { p.asked = l; p.sent = p.r.aired; this.ask(w, { i, id: p.r.id, lod: l, part: p.k }); } else { this.start(i, w); } }
  }
  // The table of light is full, and rooms on the way of a film have no line in it: the houses farthest from that way and from the eye get their painted panes back, and their rooms go. short: how many lines are missing
  yield(short, eye) { const W = this.path, far = []; for (const [i, h] of this.houses) { if (!h.rooms || h.own || h.guest || W.houses.has(i) || W.shy.has(i)) continue; let n = 0; for (const r of h.rooms.values()) if (r.slot >= 0 && !r.leaving) n++; if (n) far.push([W.off(this.stock.ball(i), eye), i, n]); } far.sort((a, b) => b[0] - a[0]); for (const [, i, n] of far) { if (short <= 0) break; W.shy.add(i); short -= n; } }
  // Has house i planned by a helper.
  start(i, w = this.helper(i)) { const r = this.stock.rec(i); this.houses.set(i, { i, y: r.y, w, plan: {}, rooms: null, sides: [], in: false }); this.ask(w, { i, r: sent(r), known: this.stock.known(i) }); }
  // The house whose outline holds a place of the world or comes closest to it, at most `far` metres away: its number, or -1.
  houseAt(x, z, far = 6) { return this.stock.at(x, z, far); }
  // A good place to stand in home `unit` of house i (a number as in inside().units, or what unitOf() in sights.js knows; its living room if it has one) and a direction to look: { at: [x, z], y, look: [x, y, z], fov, room }, heights above the sea, as the controls take it. Plans the house first if need be. null: there is no such home.
  // way: with `door` { x, y, z, n: the way out } and `way`, the corners of the way there on foot in metres of the plan (enter.js), where there is one.
  async spot(i, unit = 0, way = false) { if (!this.stock.has(i)) return null; await this.stock.told(i); { const h = this.houses.get(i); if (!h || !h.rooms && h.w.line.indexOf(h.plan) > 0) { /* not begun yet: others are before it */ h?.w.postMessage({ i, drop: 1 }); this.start(i, this.express()); } } const n = this.asked = (this.asked ?? 0) + 1, h = this.houses.get(i); h.kept = this.time + 60; return new Promise(ok => { this.asks.set(n, ok); this.ask(h.w, { i, spot: unit, ask: n, way }); }); }
  take(eye, most) { let v = 0; if (this.path) this.queue.sort((a, b) => b[0].r.due - a[0].r.due); for (let k = 0; k < this.queue.length && v < most; k++) { const [p, c] = this.queue[k], l = this.want(p, eye); if (this.houses.get(p.r.i) !== p.r.h || p.r.leaving || c.lod !== (l < 0 ? 2 : l)) { this.queue.splice(k--, 1); continue; } if (this.busy(p) || p.r.slot < 0 && !p.r.due && this.light.free.length <= this.lack) continue; if (!this.put(p, c)) continue; this.queue.splice(k--, 1); v += c.n; } return v; }
  // For films: a way through houses, as places [x, y, z] of the world in order (way.js). What the lens sees from there is made before anything else, as if somebody stood at every one of these places, and stays: the rooms it goes through, those one looks into from them through open doors, those behind windows it passes; the rest of these houses follows afterwards. Resolves as soon as all of that stands with its detail, is lit and has real glass in its windows: true, or when nothing of it gets on any more, which is then said in the console. false: not in time, or somebody has asked for another way meanwhile. along(null): the film is over.
  // It works on while no picture is drawn. The houses themselves have to be loaded in full (sf.homes), or their painted panes cannot open.
  async along(points, { most = 30000 } = {}) {
    const way = this.path = points?.length ? new Way(points, this.stock) : null, eye = this.engine.camera.position; let t0 = performance.now(); this.lack = 0; for (const h of this.houses.values()) for (const r of h.rooms?.values() ?? []) { r.film = false; r.due = 0; } if (!way) { this.host.free = true; return true; }
    this.hurry?.(); await this.ready; for (;;) {
      if (this.making) { const t = performance.now(); await this.making; t0 += performance.now() - t; }
      if (this.path !== way) return false; if (this.there()) return true; if (performance.now() - t0 > most) return false;
      this.time += 0.1; this.plan(eye); this.take(eye, 2e5); for (const t of this.pages.flat()) for (const p of t.list) p.tiles.soft?.advance(1e9); this.ripen(); this.light.peek(); this.guest(eye); this.light.update(null, 0.1); await new Promise(ok => setTimeout(ok, 4));
    }
  }
  // Does everything the lens sees along that way stand, or will it not get any further? True as well while there is none. now: milliseconds, for tests
  there(now = performance.now()) { return this.path ? this.path.whole(this, now) : this.close.whole(); }
  // The rooms one looks into from room r: through doors that stand open now, and up and down its stairs. Nothing is known of them before r itself has been built.
  through(r) { const to = new Set(r.slot < 0 ? [] : [r.up, r.down]); if (r.slot >= 0) for (const d of r.doors) { const w = r.ways.find(w => w.light === d.light); if (!w || this.hinges.open(r.i, w.door) > 0.03) to.add(d.to); } return [...to].map(id => r.h.rooms.get(id)).filter(o => o && o !== r); }
  // Coffee by hand in house i (close/index.js): since which second of the city's clock the water runs, and where whoever pours stands.
  pour(i, U) { return this.close.pour(i, U); }
  // The tower of toy bricks in the living room of house i is knocked over at this second of the city's clock (close/bricks.js).
  bricks(i, U) { return this.close.bricks(i, U); }
  // Every frame. zoom: longer lenses bring houses closer (buildings/near.js).
  update(eye, zoom = 1) { if (!this.open) return; const dt = this.engine.dt || 0.016, clock = frame.uTime.value, city = this.engine.shutter ? Math.max(0, clock - (this.clock ?? clock)) : dt; this.clock = clock; /* doors turn by the clock of the city, which a film slows down */ if (this.tick % 24 === 0 && (this.here || this.aim || this.expect || this.path || this.guests?.size || this.tick % 240 === 0)) this.light.peek(); this.time += this.engine.first ? 1 : Math.min(0.1, dt); this.zoom = zoom; if (this.tick % 10 === 0) this.guest(eye); if (this.tick % 30 === 0) { this.dusk(); this.close.look(eye); } this.take(eye, SEND); this.ripen(); this.host.look(); if (++this.tick % 6 === 0) this.plan(eye); else if (this.tick % 6 === 3) this.spare(); this.hinges.update(this.engine.first ? 1e9 : city); this.light.update(null, dt); }
  // The room a point is in, or null; the same for house h alone.
  at(p) { for (const [i, h] of this.houses) { const b = this.stock.ball(i), r = !h.rooms || Math.hypot(b[0] - p.x, b[1] - p.y, b[2] - p.z) > b[3] + 1 ? null : this.within(h, p); if (r) return r; } return null; }
  within(h, p) {
    const inside = l => { let c = false; for (let a = 0, e = l.length - 1; a < l.length; e = a++) if ((l[a][1] > p.z) !== (l[e][1] > p.z) && p.x < (l[e][0] - l[a][0]) * (p.z - l[a][1]) / (l[e][1] - l[a][1]) + l[a][0]) c = !c; return c; };
    for (const r of h.rooms.values()) if (r.sunk && p.y > r.y - r.sunk.deep - 0.05 && p.y < r.y && inside(r.sunk.loop)) return r; for (const r of h.rooms.values()) { if (p.y < r.y - 0.05 || p.y > r.y + r.tall) continue; let c = false; for (const l of r.loops) if (inside(l)) c = !c; if (c) return r; }
    return null;
  }
  // The room somebody is in; between two doors the one they come from. ahead: for their eyes, that is the room behind an open street door they are about to go through (null: the street).
  where(p) { const q = this.at(p); if (q) return (this.last = q); const h = this.walker?.h; return h && this.last?.h === h ? this.last : null; }
  sight(p) { const a = this.walker?.ahead(); return a === undefined ? this.where(p) : a; }
  // How much of what comes in through opening i of a room gets to a place in it (x, z: metres of the plan), against the average over all of it: down a long hall little is left of the window at its end.
  reaches(r, i, x, z) { const D = this.light.data, o = r.slot * TABLE.W * 4, k = o + (TABLE.LIGHT + i * 5) * 4, a = D[k], b = D[k + 2], w = D[o + 10], d = D[o + 11], l = 1.1 * Math.sqrt(Math.max(0.6, Math.min(w, d)) * D[o + 3]), far = Math.max(0.5, Math.hypot(Math.max(a - D[o + 8], D[o + 8] + w - a), Math.max(b - D[o + 9], D[o + 9] + d - b))) / l; return far / (1 - Math.exp(-far)) * Math.exp(-Math.min(far, Math.hypot(x - a, z - b) / l)); }
  // Light that comes in through the openings of a room, divided by pi, from what its windows see right now; before that is known, a guess. day: of that from outside. p: as much of it as gets there, [x, z] in the plan.
  inflow(r, p = null) {
    const L = this.light, D = L.data, o = r.slot * TABLE.W * 4, known = L.seen[r.slot], sky = this.engine.plain, open = known ? 0 : (sky.uSH.value[0].y * 0.886 + sky.uSunCol.value.y * Math.max(sky.uSun.value.y, 0)) / Math.PI; let all = 0, day = 0, sees = false;
    for (let i = 0; i < D[o + 15]; i++) { const k = TABLE.LIGHT + i * 5, a = D[o + k * 4 + 3], f = (p ? this.reaches(r, i, ...p) : 1) * 4 * Math.hypot(D[o + k * 4 + 4], D[o + k * 4 + 5]) * D[o + k * 4 + 6], T = D[o + k * 4 + 10], S = D[o + k * 4 + 11], v = known ? luma(L.sight(r.slot, i, a === 1 ? 0 : 3)) : open * (a === 0 ? 0.12 : a === 1 ? 0.01 : 0.02); sees ||= a !== 1; all += f * (T + S) * v; if (a !== 1) day += f * (T + S) * v; } return { all, day, sees, known };
  }
  // The light on somebody whose head is at a place of the world in room r, as crowd.lit() takes it (light arriving, divided by pi): what windows and lamps give the whole room, bounced about in it, and besides each lamp for itself, by its distance and its shade. → [r, g, b], or null without a line in the table
  lightAt(r, x, y, z) {
    if (!r || r.slot < 0) return null; const D = this.light.data, o = r.slot * TABLE.W * 4, w = D[o + 10], d = D[o + 11], A = w * d, S = 2 * (w + d) * D[o + 3], all = 2 * A + S, q = (i, c) => D[o + i * 4 + c], on = this.light.u.uLampOn.value, e = this.engine.plain, sh = e.uSH.value[0], sun = e.uSunCol.value, up = Math.max(e.uSun.value.y, 0), dx = x - D[o], dy = y - D[o + 1], dz = z - D[o + 2], X = dx * D[o + 4] + dz * D[o + 5], Z = dx * D[o + 6] + dz * D[o + 7], out = [0, 0, 0];
    for (let c = 0; c < 3; c++) { const open = (sh.getComponent(c) * 0.886 + sun.getComponent(c) * up) / Math.PI, m = Math.min(0.8, (q(3, c) * A + q(5, c) * A + q(4, c) * S) / all); let win = 0, flux = 0, near = 0; for (let i = 0; i < D[o + 15]; i++) { const k = o + (TABLE.LIGHT + i * 5) * 4; win += 4 * Math.hypot(D[k + 4], D[k + 5]) * D[k + 6] * (D[k + 10] + D[k + 11]) * open * (D[k + 3] === 0 ? 0.12 : 0.015); }
      for (let i = 0; i < D[o + 19]; i++) { const k = o + (TABLE.LAMP + i * 2) * 4, R = D[k + 3], L = D[k + 4 + c] * D[k + 7] * on; if (!L) continue; flux += L * 4 * R * R; const a = D[k] - X, b = D[k + 1] - dy, f = D[k + 2] - Z, l2 = a * a + b * b + f * f; near += L * R * R / (l2 + R * R * 0.5) * shadeOf(R, b / Math.sqrt(l2 + 1e-6)); }
      out[c] = (win * (1 / 0.8) + Math.PI * flux * m) / (all * (1 - m)) + near * 0.6; } return out; // six tenths: whoever stands beside a lamp turns only part of themselves towards it
  }
  // How light the day makes a room, in lux, averaged over all it is made of, or at a place p. null: not known yet.
  daylight(r, p = null) { if (r.slot < 0 || !this.light.seen[r.slot]) return null; const D = this.light.data, o = r.slot * TABLE.W * 4, A = D[o + 10] * D[o + 11], S = 2 * (D[o + 10] + D[o + 11]) * D[o + 3], L = k => luma([D[o + k * 4], D[o + k * 4 + 1], D[o + k * 4 + 2]]), m = (L(3) * A + L(5) * A + L(4) * S) / (2 * A + S); return this.inflow(r, p).day * Math.PI / ((2 * A + S) * (1 - m)) / LUX; }
  // Would a host light a lamp by day? What counts is the darkest end of the room.
  gloomy(r) { let l = this.daylight(r); if (l !== null) { const D = this.light.data, o = r.slot * TABLE.W * 4, w = D[o + 10], d = D[o + 11], e = Math.min(0.6, w / 2, d / 2); for (const x of [e, w - e]) for (const z of [e, d - e]) l = Math.min(l, this.daylight(r, [D[o + 8] + x, D[o + 9] + z])); r.gloom = l < (r.gloom ? 55 : 30); } return r.gloom ?? !r.wins.length; }
  // How a camera in this room sets itself: { key: as engine.exposure.uKey, with x: how bright the surfaces of this room are on average (log2), worked out from its windows and lamps, so that the picture is there at once when one comes in and changes only by half of what the view brightens or darkens when one turns round; contrast: for engine.picture, softer than outdoors so that dim corners stay readable; eye: where in the world the camera is, colour: strength of colours, wb: gains for red, green, blue }. White balance takes back part of the tint that floors, walls and lamps give the light.
  camera(r, eye = null) {
    if (r.slot < 0) return null; const D = this.light.data, o = r.slot * TABLE.W * 4, q = i => [D[o + i * 4], D[o + i * 4 + 1], D[o + i * 4 + 2]], w = D[o + 10], d = D[o + 11], A = w * d, S = 2 * (w + d) * D[o + 3], fl = q(3), wl = q(4), ce = q(5), { all, sees } = this.inflow(r), here = eye && r.h.ways && all > 0 ? this.inflow(r, r.h.ways.toPlan(eye.x, eye.z)).all / all : 1, win = all * Math.max(0.12, Math.min(1.6, Math.sqrt(here))), lamp = [0, 0, 0];
    for (let i = 0; i < D[o + 19]; i++) { const k = TABLE.LAMP + i * 2, on = D[o + k * 4 + 7] * this.light.u.uLampOn.value * 4 * D[o + k * 4 + 3] ** 2; for (let c = 0; c < 3; c++) lamp[c] += D[o + k * 4 + 4 + c] * on; }
    const t = [0, 1, 2].map(c => { const m = (fl[c] * A + ce[c] * A + wl[c] * S) / (2 * A + S); return (win * (sees ? 1 : m * m * 3) + Math.PI * lamp[c]) * (0.4 + m / (1 - m)); }), l = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2], L = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], m = (L(fl) * A + L(ce) * A + L(wl) * S) / (2 * A + S), G = Math.log2(this.engine.sky.gain ?? 1), mean = Math.log2(Math.max(1e-9, (win + Math.PI * L(lamp)) * m / ((2 * A + S) * (1 - m)))); return { key: [mean + G, 0.6, 0.6, KEYED + 0.12 * Math.max(-5, Math.min(3, mean + 9))], contrast: 1.5, colour: 0.84, wb: t.map(v => (l / Math.max(v, 1e-9)) ** 0.46) };
  }
  // Everything the view needs, now: for still pictures.
  async settle(eye, rounds = 28) {
    await this.ready; const was = this.most; this.most = 1e9;
    const sees = async () => { while (this.light.asked) await new Promise(ok => setTimeout(ok, 2)); this.light.peek(true); }; for (let n = 0; n < 12; n++) { this.time += 1; this.guest(eye, true); this.dusk(); this.plan(eye); const busy = this.jobs || this.queue.length || this.fresh.size || this.stock.loading; for (let still = 0; (this.jobs || this.queue.length || this.stock.loading) && still < 40;) { this.engine.finish?.(); if (this.take(eye, 1e9)) { still = 0; continue; } if (!this.jobs && !this.stock.loading && !this.making) still++; /* what is left waits for a place in the table of light: time has to go on first */ await new Promise(ok => setTimeout(ok, 5)); } this.engine.finish?.(); if (this.fresh.size) { this.light.settle(RIPE); await sees(); } this.time += 1; this.ripen(); if (!busy && n > 2) break; if (this.here) await sees(); }
    this.close.look(eye); while (!this.close.whole()) await new Promise(ok => setTimeout(ok, 8)); this.most = was; this.engine.finish?.(); this.hinges.update(1e9); await sees(); this.host.look(1e9); this.light.settle(rounds);
  }
}
