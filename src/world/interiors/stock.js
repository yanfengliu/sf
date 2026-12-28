import { ballOf } from '../buildings/near.js';
import { recordOf } from '../town/record.js';
import { sheetAt } from '../sheets.js';

// All houses that can have rooms, under one number each: 0 up to `first` are those of the detailed streets, whose records are at hand; from `first` on it is the rest of the city (../town/), whose records are unfolded when somebody comes near.
// Also what the city knows about the homes in them (tools/bake/interiors/facts.mjs): for the detailed streets all at once, for the rest one map sheet at a time, fetched with the first house on it.
const CELL = 64, KEPT = 400; // metres of the grid of houses; records kept
// A house is found by where its middle stands, because numbers change whenever outlines are baked anew.
export const place = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4);

// Does house j of the town (../town/index.js) stand there in its near version?
function near(t, j) { let a = 0, b = t.runs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (t.runs[m][0] <= j) a = m; else b = m - 1; } return !!t.held.get(a)?.near.has(j - t.runs[a][0]); }

export class Stock {
  // recs, known: records of the detailed streets and what is known about each. panes(i, k, away): dissolves the painted panes on side k of one of them away or back. whole(i): does one of them stand there in full detail?
  // town: the rest of the city (class Town), or null. sheet(name): promise of a Map from place() to what is known, for the houses of the town on that sheet.
  constructor(recs, { known = [], panes = () => true, whole = () => true, town = null, sheet = async () => new Map() } = {}) {
    Object.assign(this, { recs, facts: known, first: recs.length, shut: panes, stood: whole, town, sheet, sheets: new Map(), loading: 0, kept: new Map(), balls: recs.map(ballOf), far: new Map(), grid: new Map() });
    this.balls.forEach((b, i) => { const k = Math.floor(b[0] / CELL) + ',' + Math.floor(b[2] / CELL); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(i); }); this.widest = Math.max(0, ...this.balls.map(b => b[3]));
  }
  // The outline table grows when the southern streets arrive. T.n stays
  // the number covered by San Francisco's records (Town.more).
  has(i) { return i >= 0 && (i < this.first || !!this.town && i - this.first < this.town.T.o.length / 2); }
  // The record without what people corrected by hand (regions.js): the helpers put that on themselves, because it may hold functions.
  rec(i) {
    if (i < this.first) return this.recs[i]; let r = this.kept.get(i); if (r) return r; const t = this.town, j = i - this.first, s = t.shops?.get(j), l = t.strings?.get(j); r = recordOf(t.T, j, t.ground); if (s) r.shops = s; if (l) r.strings = l; if (this.kept.size >= KEPT) this.kept.delete(this.kept.keys().next().value); this.kept.set(i, r); return r;
  }
  // The sphere around a house: x, y, z, radius.
  ball(i) { if (i < this.first) return this.balls[i]; let b = this.far.get(i); if (!b) { if (this.far.size > 4000) this.far.clear(); this.far.set(i, b = this.town.ballOf(i - this.first)); } return b; }
  panes(i, k, away) { return i < this.first ? this.shut(i, k, away) : this.town.panes(i - this.first, k, away); }
  // Does house i stand there in full detail, and not as its far version, whose walls one sees from inside as well?
  whole(i) { return i < this.first ? this.stood(i) : near(this.town, i - this.first); }
  // The house a street door (../buildings/swing.js) belongs to: its number, or -1.
  of(door) { return door?.home !== undefined ? door.home : door?.town !== undefined && this.town ? this.first + door.town : -1; }
  key(i) { return i < this.first ? 'h' + i : 't' + (i - this.first); }
  // Houses that come nearer than `far` metres.
  near(eye, far, out = new Set()) {
    const R = far + this.widest, a = Math.floor((eye.x - R) / CELL), b = Math.floor((eye.x + R) / CELL), c = Math.floor((eye.z - R) / CELL), d = Math.floor((eye.z + R) / CELL), close = i => { const q = this.ball(i); return Math.hypot(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z) - q[3] < far; }; for (let x = a; x <= b; x++) for (let z = c; z <= d; z++) for (const i of this.grid.get(x + ',' + z) ?? []) if (close(i)) out.add(i);
    const t = this.town; if (t) for (let k = 0, n = t.runs.length; k < n; k++) if (t.gap(k, eye) < far) for (let i = this.first + t.runs[k][0], e = this.first + t.runs[k][1]; i < e; i++) if (close(i)) out.add(i); return out;
  }
  // What is known about house i: null: nothing, undefined: its sheet is still on the way.
  known(i) {
    if (i < this.first) return this.facts[i] ?? null;
    // Outside the survey, use the same generated rooms as a city house
    // with no record. A sheet can contain houses of both kinds.
    if (i - this.first >= this.town.T.n) return null;
    const [x, , z] = this.middle(i), s = sheetAt(x, z); if (!this.sheets.has(s)) { this.loading++; this.sheets.set(s, this.sheet(s).catch(e => { console.error('[sf] facts of the insides, sheet', s, e.message); return new Map(); }).then(m => { this.sheets.set(s, m); this.loading--; return m; })); }
    const m = this.sheets.get(s); return m instanceof Map ? m.get(place(x, z)) ?? null : undefined;
  }
  async told(i) { if (this.known(i) === undefined) await this.sheets.get(sheetAt(this.middle(i)[0], this.middle(i)[2])); return this.known(i); }
  middle(i) { const T = this.town.T, j = i - this.first; return [T.x0 + T.o[j * 2] / 4, 0, T.z0 + T.o[j * 2 + 1] / 4]; }
  // The house whose outline holds a place of the world or comes closest to it, at most `far` metres away: its number, or -1.
  at(x, z, far = 6) {
    let best = -1, bd = far; const over = (i, p, u, v) => { let e = 1e9, on = false; for (let j = 0, l = p.length - 1; j < p.length; l = j++) { const [x0, z0] = p[l], [x1, z1] = p[j], w = x1 - x0, h = z1 - z0, t = Math.max(0, Math.min(1, ((u - x0) * w + (v - z0) * h) / (w * w + h * h || 1))); e = Math.min(e, Math.hypot(u - x0 - w * t, v - z0 - h * t)); if ((z0 > v) !== (z1 > v) && u < (x1 - x0) * (v - z0) / (z1 - z0) + x0) on = !on; } if (on) e = 0; if (e < bd) { bd = e; best = i; } };
    const a = Math.floor((x - this.widest) / CELL), b = Math.floor((x + this.widest) / CELL), c = Math.floor((z - this.widest) / CELL), d = Math.floor((z + this.widest) / CELL); for (let p = a; p <= b; p++) for (let q = c; q <= d; q++) for (const i of this.grid.get(p + ',' + q) ?? []) { const r = this.recs[i], B = this.balls[i]; if (Math.hypot(B[0] - x, B[2] - z) > B[3] + bd) continue; const s = Math.sin(r.a), k = Math.cos(r.a), dx = x - r.o[0], dz = z - r.o[1]; over(i, r.ring, dx * k - dz * s, dx * s + dz * k); }
    if (bd > 0 && this.town) for (const o of this.town.outlines(x - far, z - far, 2 * far)) over(this.first + o.town, o.p, x, z); return best;
  }
}
