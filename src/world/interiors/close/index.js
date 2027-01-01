// What a film looks at from a hand's breadth: drawn by itself, finer than the rooms around it, with its own clock. The plan says where (L.close in ../byhand.js); here it is fetched when its room comes near and put away when the room goes.
//   sf.inside.pour(77, [997, 1014])   tea in house 77: water runs from the kettle into the pot between these two seconds of the city's clock, in one piece. Before it and after it the kettle stands. Without this it is everyday life: one pot after the other, as long as somebody is there
//                              The kettle is in the air in those seconds whoever is there or not, and whether this was asked before the house was planned, before its people came or in the middle of a pour. The same seconds again change nothing, so a film may ask in every picture. A single number, as the older films give it, is a span around it (span() in tea.js)
//   sf.inside.pour(77, null)   that is over: from now on as if nobody had asked
//   sf.inside.pour(77)         -> { at: [x, y, z], n: [x, z], when }: for whoever draws the person: teaAt(clock, when) of ../../assets/folk/act/tea.js in the frame that stands at `at` and looks along n; when is null if nobody asked. null: nobody makes tea there, or the house has not been planned yet
//   sf.inside.bricks(77, U)    the tower of toy bricks in the living room is knocked over at this second (bricks.js)
//   sf.inside.close.out        things that hang outside on a house made by hand (outside in ../byhand.js) and are there for everybody: [{ kind, i, at, thing, ready }]
//   sf.inside.houses.get(77).brewing = false   nobody is there to pour: the kettle stands on the table. true, or not set: somebody is
import { byHand } from '../byhand.js';
import { Brew } from './brew.js';
import { Bricks } from './bricks.js';
import { Hands } from './hands.js';
import { Nets } from './net.js';
import { NEAR, Perch } from './perch.js';
import { Prints } from './prints.js';
import { same, span } from './tea.js';
import { HIGH } from './topple.js';
import { Vapour } from './vapour.js';

const KINDS = { brew: Brew, bricks: Bricks, hands: Hands, vapour: Vapour, prints: Prints }, OUTSIDE = { perch: Perch }, SHARED = new Set(['prints']); // SHARED: one and the same for every room that asks for it
export class Close {
  constructor(inside) { this.inside = inside; this.pours = new Map(); this.falls = new Map(); this.things = {}; this.rooms = new Set(); this.nets = new Nets(inside.engine, inside.light); }
  find(i, kind) { for (const r of this.inside.houses.get(i)?.rooms?.values() ?? []) for (const q of r.close ?? []) if (q.kind === kind) return [r, q]; return null; }
  pour(i, U) { if (U !== undefined && !same(span(U), this.pours.get(i) ?? null)) { if (U === null) this.pours.delete(i); else this.pours.set(i, span(U)); const b = this.things.brew?.thing; if (b?.room?.i === i) { b.when = this.pours.get(i) ?? null; b.active = null; } } const f = this.find(i, 'brew'); return f && { at: f[1].at, n: f[1].n, when: this.pours.get(i) ?? null }; }
  bricks(i, U) { if (U !== undefined) { if (U === null) this.falls.delete(i); else this.falls.set(i, U); const b = this.things.bricks?.thing; if (b?.room?.i === i) b.from = this.falls.get(i) ?? null; } const f = this.find(i, 'bricks'); return f && { at: f[1].at, n: f[1].n, from: this.falls.get(i) ?? null, high: HIGH }; }
  // A room with such things has been put up, or has gone.
  join(r) { for (const q of r.close ?? []) { this.rooms.add(r); const K = KINDS[q.kind]; if (!K) continue; const t = this.things[q.kind] ??= { thing: new K(this.inside.engine, this.inside.light), at: null }; t.want = [r, q]; t.open ??= t.thing.open().then(() => { t.ready = true; this.put(t); }, e => { t.lost = true; console.error(String(e?.stack ?? e)); }); this.put(t); } }
  put(t) { if (!t.ready || !t.want || t.at === t.want) return; t.at = t.want; const [r, q] = t.want; if (q.kind === 'brew') t.thing.when = this.pours.get(r.i) ?? null; else if (q.kind === 'bricks') t.thing.from = this.falls.get(r.i) ?? null; t.thing.place(r, q); }
  leave(r) { if (!this.rooms.delete(r)) return; for (const t of Object.values(this.things)) if (t.want?.[0] === r) { t.want = t.at = null; if (t.ready) t.thing.gone(); } }
  // What hangs outside is made ready when somebody comes near.
  look(eye) {
    this.out ??= this.inside.stock.recs.flatMap((r, i) => (byHand(r)?.outside ?? []).map(q => ({ ...q, i, at: [r.o[0] + q.at[0], r.y + q.at[1], r.o[1] + q.at[2]] })));
    for (const q of this.out) if (!q.thing && Math.hypot(eye.x - q.at[0], eye.y - q.at[1], eye.z - q.at[2]) < NEAR) { q.thing = new OUTSIDE[q.kind](this.inside.engine); q.thing.open(q.at, q.way).then(() => { q.ready = true; }, e => { q.lost = true; console.error(String(e?.stack ?? e)); }); }
  }
  // Is all of it there that has been asked for?
  whole() { return !this.out?.some(q => q.thing && !q.ready && !q.lost); }
  // Is everything there that belongs to this room?
  there(r) { return (this.nets.on || !r.parts.some(p => this.nets.parts.has(p))) && !(r.close ?? []).some(q => { const t = this.things[q.kind]; return KINDS[q.kind] && !(t?.lost || t?.ready && (SHARED.has(q.kind) || t.at?.[0] === r)); }); }
}
