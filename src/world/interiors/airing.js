// Which windows of the houses stand open. A sash is up, a slider aside, a casement out in the street, with a real opening behind: the helpers build the room that way (solids.js), its glass goes along (panes.js), and more daylight comes in (cell.js).
//   sf.inside.openings.set(77, 18)                     window 18 of house 77 wide open; the numbers are those of openings() in ../buildings/openings.js
//   sf.inside.openings.set(77, [-281.4, 47.2, -70.4])  the window of that house nearest to a place in the world
//   sf.inside.openings.set(77, 18, 0.4)                0: shut … 1: as far as it goes
//   sf.inside.openings.set(77, 18, 1, { lift: 0.3 })   lift: how hard the draught pulls at net and drapes (draught.js). 0: they hang, 0.3: they breathe, 1: the net flies above the opening and leaves it free
//   sf.inside.openings.set(77, 18, 1, { up: 1003 })    a net in strong air falls back once in every 16 s; it goes up at this second of the city's clock (and 16 s later, and so on), is up 1.3 s after it and stays so for 10 s
//   sf.inside.openings.hem(77, 18, 1005, 1012)         height of the lowest place of that net between two seconds of the clock, metres above the sea
//   sf.inside.openings.clear(77)                       as it was
// It can be said at any time, also long before the house is there. A room that already stands is made anew and dissolves over. The same again changes nothing and costs nothing, so a film may say it in every picture.
import { SPELL, lowest, packed, unpacked } from './draught.js';
import { netBehind } from './looks.js';

// A window is meant by its number or by a place, [x, y, z] or { x, y, z }.
const named = q => (typeof q !== 'object' ? q : (Array.isArray(q) ? q : [q.x, q.y, q.z]).join());
export class Airing {
  constructor(it) { this.it = it; this.wishes = new Map(); }
  set(i, which, k = 1, { lift = 1, up = 0 } = {}) {
    if (!this.wishes.has(i)) this.wishes.set(i, new Map()); const W = this.wishes.get(i), name = named(which), was = W.get(name), q = { which, k: Math.max(0, Math.min(1, k)), lift, u: ((up % SPELL) + SPELL) % SPELL };
    if (was && was.k === q.k && was.lift === q.lift && was.u === q.u) return this; W.set(name, q); this.tell(this.it.houses.get(i)); return this;
  }
  clear(i, which) { const w = this.wishes.get(i); if (which === undefined) this.wishes.delete(i); else w?.delete(named(which)); this.tell(this.it.houses.get(i)); return this; }
  // All windows of a house that is there: [{ no, at: the middle of its opening, out: [x, z] the way out, room, name, k, lift }]
  windows(i) { const h = this.it.houses.get(i), out = []; for (const r of h?.rooms?.values() ?? []) for (const w of r.wins) if (w[6] !== undefined) out.push({ no: w[6], at: w.slice(0, 3), out: [w[3], w[4]], room: r.id, name: r.name, k: h.air?.get(w[6])?.k ?? 0, lift: h.air?.get(w[6])?.lift ?? 0 }); return out; }
  // Which window of a house that is there is meant: its line in the list of the room (cell.js, rooms), or null.
  find(h, which) { const all = [...h?.rooms?.values() ?? []].flatMap(r => r.wins).filter(w => w[6] !== undefined); if (typeof which !== 'object') return all.find(w => w[6] === which) ?? null; const p = Array.isArray(which) ? which : [which.x, which.y, which.z], d = w => Math.hypot(w[0] - p[0], w[1] - p[1], w[2] - p[2]), w = all.reduce((a, b) => (!a || d(b) < d(a) ? b : a), null); return w && d(w) <= 3 ? w : null; }
  hem(i, which, t0, t1 = t0) { const h = this.it.houses.get(i), w = this.find(h, which); if (!w || !(w[9] === 1 || w[9] === 2 && netBehind(w[8]))) return null; const a = h.air?.get(w[6]), L = w[7] + 0.1, rail = w[1] + w[7] / 2 + 0.04, [k, u] = unpacked(packed(a?.k ? a.lift : 0, a?.u)); return rail - (k ? lowest(L, k, w[8] / 255, t0, t1, u) : L); } // sizes as in fittings.js, curtain
  // -> Map: number of a window -> { k, lift, u: second of the spell in which its net goes up }
  of(h) {
    const out = new Map(); for (const { which, k, lift, u } of this.wishes.get(h.i)?.values() ?? []) { const w = this.find(h, which); if (!w) continue; if (k > 0) out.set(w[6], { k, lift, u }); else out.delete(w[6]); }
    return out;
  }
  // Hands a house that has been planned what it needs to know, and has the rooms made anew that stand otherwise.
  tell(h) {
    if (!h?.rooms?.size) return; const now = h.air = this.of(h), other = new Set(); for (const r of h.rooms.values()) { const k = r.wins.filter(w => now.has(w[6])).map(w => { const a = now.get(w[6]); return [w[6], a.k, a.lift, a.u].join(':'); }).join(' '); if (k !== r.aired) other.add(r); r.aired = k; } if (!other.size) return;
    h.w.postMessage({ i: h.i, air: [...now].map(([no, a]) => [no, a.k, a.lift, a.u]) }); const Q = this.it.queue; for (let k = Q.length - 1; k >= 0; k--) if (other.has(Q[k][0].r)) Q.splice(k, 1);
  }
}
