// The streets around the camera. Each sheet of the map (sheets.js) is a few hundred kilobytes of facts; a helper grows them into roadway, curbs, sidewalks and paint, and they dissolve into view as the plain ground there dissolves away.
// Sheets come long before anything on them could be told apart from the plain ground, and stay until well after.
import { groundMaterial } from '../streets.js'; import { masonry } from './masonry.js';
import { collect, warn } from '../regions.js';
import { made } from './made.js';
import { Yards, pavings } from './yards.card.js';
import { Fences } from './fences.card.js';
import { Turf } from './turf.js';
import { Pages, turns } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { load } from '../load.js';
import { HOME, boxOf, sheetAt, sheetsNear } from '../sheets.js';
import { spots, wise } from '../buildings/near.js';
import { Lay } from './lay.js';
import { PLACE } from './facts.js';
import { GROUND as M, heightIn } from '../heights.js';

const REACH = 760, KEEP = 1.25, PORTION = 1 << 20; // metres; bytes sent to the graphics card in one frame
const LAYOUT = { position: [Float32Array, 3, false], normal: [Int8Array, 4, true], aG: [Float32Array, 4, false], aT: [Uint8Array, 4, false] };
const CODE = { [PLACE.ROAD]: M.ASPHALT, [PLACE.WALK]: M.WALK, [PLACE.LOT]: M.LOT, [PLACE.ISLE]: M.WALK, [PLACE.GREEN]: M.LOT, [PLACE.APRON]: M.DRIVE };

export class Sheets {
  // names: the sheets that have facts. terrain: gives way where a sheet is shown.
  // ponds: the lakes, whose shores are cut into the ground (world/ponds).
  constructor(engine, terrain, names, ponds = null) { Object.assign(this, { engine, terrain, ponds, names: new Set([...names, HOME]), held: new Map(), asked: new Set(), bad: new Set(), here: [], onChange: null }); this.mat = groundMaterial(engine, terrain.holes); this.stone = masonry(engine, terrain.holes); }
  // The shader takes a while to build and nobody needs it for the first picture. Until it is there nothing is drawn.
  prepare(eye) {
    if (this.ready) return this.ready;
    const r = this.engine.r, hand = collect('ground').then(l => {
      this.hand = made(l, warn, this.ponds?.laid); pavings(this.hand.paves);
      if (eye) this.aheadOf(eye);
    });
    return this.ready = Promise.all([compiled(r, this.mat.main, this.mat.shadow, ...(this.mat.early ?? [])), compiled(r, this.stone.main, this.stone.shadow), hand]).then(() => {
      this.yards = new Yards(this.engine); this.fences = new Fences(this.engine); this.turf = new Turf(this.engine, this);
      // Walls use more indices per vertex than paving. Leave room for the
      // second sheet in both buffers without increasing either page budget.
      this.pages = new Pages(this.engine, this.mat, LAYOUT, { verts: 1008 * 1024, indices: 2192 * 1024, slots: 480, name: 'grown' });
      this.walls = new Pages(this.engine, this.stone, LAYOUT, { verts: 416 * 1024, indices: 1376 * 1024, slots: 480, name: 'grown walls' });
      this.open = true;
    });
  }
  // Grow the sheet underfoot while the driver builds its shader. Only one
  // at a time, because each result takes many megabytes.
  aheadOf(eye) {
    if (!this.hand || this.ahead) return;
    const n = sheetAt(eye.x, eye.z);
    if (!this.names.has(n)) return;
    const next = this.ahead = { n, job: this.read(n) }, done = () => { next.done = true; };
    next.job.then(done, done); // ask handles a failure if this sheet is still wanted
  }
  // The outer edge of the map: beyond it lies the plain ground, whose heights are coarser, and through the step between the two one could see the sky. The plain ground comes to meet the edge (terrain.js), and a narrow wall closes what is left, in the colours of the ground it hangs from.
  hem(box, { position: P, normal: N, aG: G, aT: T, index: I }) {
    const mx = (box[0] + box[2]) / 2, mz = (box[1] + box[3]) / 2, open = [[0, box[0], box[0] - 9, mz], [0, box[2], box[2] + 9, mz], [2, box[1], mx, box[1] - 9], [2, box[3], mx, box[3] + 9]].filter(([, , x, z]) => !this.names.has(sheetAt(x, z))); if (!open.length) return null;
    const on = new Uint8Array(P.length / 3); let any = false; for (let v = 0; v < on.length; v++) for (let q = 0; q < open.length; q++) if (Math.abs(P[v * 3 + open[q][0]] - open[q][1]) < 0.02) { on[v] |= 1 << q; any = true; } if (!any) return null;
    open.forEach(([k, at], q) => { const line = []; for (let v = 0; v < on.length; v++) if (on[v] >> q & 1) line.push([P[v * 3 + 2 - k], P[v * 3 + 1]]); if (line.length > 1 && !(this.met ??= new Set()).has(k + ' ' + at + ' ' + mx + ' ' + mz)) { this.met.add(k + ' ' + at + ' ' + mx + ' ' + mz); this.terrain.meet(k, at, line.sort((a, b) => a[0] - b[0])); } });
    const o = { position: [], normal: [], aG: [], aT: [], index: [] }, far = v => heightIn(this.terrain.land, P[v * 3], P[v * 3 + 2]) - this.terrain.cliff.sunk(P[v * 3], P[v * 3 + 2]), put = (v, y) => { const x = P[v * 3], z = P[v * 3 + 2]; o.position.push(Math.max(box[0] + 0.02, Math.min(box[2] - 0.02, x)), y, Math.max(box[1] + 0.02, Math.min(box[3] - 0.02, z))); for (let c = 0; c < 4; c++) { o.normal.push(N[v * 4 + c]); o.aG.push(G[v * 4 + c]); o.aT.push(T[v * 4 + c]); } return o.position.length / 3 - 1; };
    for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + (e + 1) % 3]; if (!(on[a] & on[b])) continue; const ya = P[a * 3 + 1], yb = P[b * 3 + 1], fa = far(a), fb = far(b); if (Math.max(ya, yb, fa, fb) < 1.2) continue; const q = put(a, ya), r = put(b, yb), s = put(a, fa + Math.sign(fa - ya) * 0.08), u = put(b, fb + Math.sign(fb - yb) * 0.08); o.index.push(q, r, s, r, u, s, q, s, r, r, s, u); }
    if (!o.index.length) return null; let y0 = 1e9, y1 = -1e9; for (let i = 1; i < o.position.length; i += 3) { y0 = Math.min(y0, o.position[i]); y1 = Math.max(y1, o.position[i]); } return { o, ball: [mx, (y0 + y1) / 2, mz, Math.hypot(box[2] - box[0], y1 - y0, box[3] - box[1]) / 2] };
  }
  gap(name, eye) { const b = boxOf(name), to = (x, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])); let d = to(eye.x, eye.z); if (wise(eye)) for (const [x, z, k] of spots(eye, REACH)) d = Math.min(d, to(x, z) / k); return d; }
  // The sheets somebody at this place needs, nearest first.
  around(eye, reach) { return wise(eye) ? [...new Set(spots(eye, REACH).flatMap(([x, z, k]) => sheetsNear(x, z, reach * k)))].map(n => [this.gap(n, eye), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]) : sheetsNear(eye.x, eye.z, reach); }
  update(eye, zoom = 1) {
    const reach = REACH * Math.min(2, zoom), a = this.ahead;
    if (a && (this.open || a.done) && this.gap(a.n, eye) > reach) this.ahead = null;
    if (!this.open) {
      this.prepare(eye);
      this.aheadOf(eye);
      return;
    }
    if (!this.asked.size) for (const n of this.around(eye, reach)) if (this.names.has(n) && !this.held.has(n) && !this.bad.has(n)) { this.ask(n); break; }
    for (const [n, s] of this.held) if (this.gap(n, eye) > reach * KEEP) this.leave(n, s); this.make(eye); this.send(PORTION); this.blend();
  }
  // There is room for the maps of LAYERS sheets (yards.js). When a near one waits for its place, the furthest one goes, unless some are going already.
  make(eye) {
    if (this.yards.free.length || this.gone?.size) return; let far = null, d = 0; for (const s of this.held.values()) if (s.state === 'coming' && s.Y) { const g = this.gap(s.name, eye) + 1; if (!far || g < d) { far = s; d = g; } } if (!far) return;
    let out = null; for (const s of this.here) { const g = this.gap(s.name, eye); if (g > d) { out = s; d = g; } } if (out) this.leave(out.name, out);
  }
  read(n) { return n === HOME ? load(`sheets/${n}/yard.bin`, 'lots', { args: { hand: this.hand?.of(n) } }) : load(`sheets/${n}/ground.bin`, 'sheet', { args: this.hand.of(n) }); }
  ask(n) { this.asked.add(n); const early = this.ahead?.n === n, job = early ? this.ahead.job : this.read(n); if (early) this.ahead = null; return job.then(async d => { if (this.ponds?.waters.list.some(o => o.box[0] < boxOf(n)[2] && o.box[2] > boxOf(n)[0] && o.box[1] < boxOf(n)[3] && o.box[3] > boxOf(n)[1])) await this.ponds.open().catch(() => {}); /* no empty basins */ const box = boxOf(n); for (const c of await this.terrain.cliff.under(box)) c.clear(box, d); /* the cliffs draw their own ground */ this.asked.delete(n); if (this.held.has(n)) return; const lay = Object.assign(Object.create(Lay.prototype), d.lay, { stamp: null, now: 0, y: 0, k: 255 }), nv = d.position.length / 3, h = this.pages.hold(nv, d.index.length, d.ball, d), u = d.up && this.walls.hold(d.up.position.length / 3, d.up.index.length, d.up.ball, d.up), todo = [[this.pages, h, d], ...(u ? [[this.walls, u, d.up]] : [])].flatMap(([P, h, o]) => ['position', 'normal', 'aG', 'aT', 'index'].map(k => [k, o[k], 0, P, h])); this.held.set(n, { name: n, box, rim: n === HOME ? null : this.hem(box, d), lay, turf: d.turf, coats: d.coats, softs: d.softs, say: d.say, h, u, todo, Y: d.yard, F: d.fences, yard: [], fence: [], state: 'coming' }); }, e => { this.asked.delete(n); this.bad.add(n); console.error('[sf] streets of', n, e.message); }); }
  // Let even the first sheet dissolve. Its two programs may still be waiting for unrelated parts of the city.
  canShow(s) {
    const flat = s.h.p.tiles.soft, up = s.u?.p.tiles.soft;
    if (flat.ready && (!up || up.ready)) return true;
    const t = turns(this.engine); if (!flat.ready) t.hurry(flat); if (up && !up.ready) t.hurry(up); return false;
  }
  // A portion of what has arrived goes to the graphics card.
  send(room, still = false) { for (const s of this.held.values()) { while (s.state === 'coming' && s.todo.length) { const t = s.todo[0], [k, a, from, P, h] = t, n = Math.min(a.length - from, Math.floor(room / a.BYTES_PER_ELEMENT)); if (n < 1) return; P.fill(h, k, from, a.subarray(from, from + n)); room -= n * a.BYTES_PER_ELEMENT; if ((t[2] += n) >= a.length) s.todo.shift(); } if (s.state === 'coming' && s.Y) { const y = this.yards.hold(s.name, s.Y); if (!y) continue; /* every place for a map is taken: it waits, and the plain ground stays, until a sheet further off has gone */ s.yard = y; s.fence = this.fences.hold(s.name, this.yards.of.get(s.name), s.F); s.Y = s.F = null; } if (s.state === 'coming' && s.yard.length) { room = this.yards.send(s.yard, room); if (s.yard.length) return; } if (s.state === 'coming' && s.fence.length) { room = this.fences.send(s.fence, room); if (s.fence.length) return; } if (s.state === 'coming') { if (!still && !this.canShow(s)) continue; s.state = 'here'; this.yards.show(s.name, true); this.pages.open(s.h); if (s.u) this.walls.open(s.u); if (s.rim) { s.hem = this.pages.put(s.rim.o, s.rim.o.position.length / 3, s.rim.ball); s.rim = null; } this.here.push(s); this.turf.stir(); this.onChange?.(s, true); } } }
  // For comparing pictures: with the streets, or with the plain ground in their place.
  set hidden(v) { this.off = v; for (const q of [...this.pages?.list ?? [], ...this.walls?.list ?? []]) q.tiles.visible = !v; this.blend(); }
  blend() { for (const s of this.held.values()) if (s.state !== 'coming') this.cover(s, this.off ? 0 : this.pages.shown(s.h)); for (const s of this.gone ?? []) if (!this.held.has(s.name)) this.cover(s, this.pages.shown(s.h)); if (this.gone?.size) for (const s of this.gone) if (this.pages.shown(s.h) === 0) { this.gone.delete(s); this.cover(s, 0); if (!this.held.has(s.name)) { this.yards.drop(s.name); this.fences.drop(s.name); } } }
  cover(s, f) { if (s.name !== HOME) this.terrain.cover(s.name, f); this.fences.show(s.name, f); }
  leave(n, s) { if (s.state === 'coming' || this.pages.shown(s.h) < 1) return; this.held.delete(n); this.here.splice(this.here.indexOf(s), 1); (this.gone ??= new Set()).add(s); this.pages.drop(s.h); if (s.hem) this.pages.drop(s.hem); if (s.u) this.walls.drop(s.u); this.turf.stir(); this.onChange?.(s, false); }
  // Everything near, right now: for still pictures.
  async settle(eye, zoom = 1) { await Promise.all([this.prepare(), this.terrain.cliff.settle(eye), this.terrain.breakers?.settle(eye)]); const reach = REACH * Math.min(2, zoom); for (const [n, s] of this.held) if (this.gap(n, eye) > reach * KEEP) this.leave(n, s); this.engine.finish(); this.blend(); await Promise.all(this.around(eye, reach).filter(n => this.names.has(n) && !this.held.has(n) && !this.bad.has(n)).map(n => this.ask(n))); this.send(1e12, true); this.engine.finish(); this.blend(); await this.turf.wait; }
  // Height and material of the ground at a place, null and 255 where no sheet of streets is shown.
  of(x, z) { const n = this.here.length ? sheetAt(x, z) : null; return n ? this.held.get(n)?.state === 'here' ? this.held.get(n) : null : null; }
  at(x, z) { return this.terrain.cliff.height(x, z) ?? this.of(x, z)?.lay.at(x, z) ?? null; }
  kind(x, z) { const s = this.of(x, z), k = s ? s.lay.kind(x, z) : 255; return k === 255 ? 255 : CODE[k]; }
}
