// What stands and lies on the roofs of the city: vents, flues, chimneys, skylights, dishes, machines, terraces, cables. Where everything stands follows from the house (roofs/plan.js), the same on every visit; a helper lays out the blocks around the camera (roofs/worker.js) after the first picture.
// Near the camera each thing is a model (roofs/near.js), farther away a few boxes and bars (roofs/far.js); both read one table on the graphics card (roofs/table.js). Cables and pipes: roofs/lines.js, strings of lamps: roofs/strings.js. The surface of the roofs near the eye, its laps, stains and the metal on its edges: roofs/skin.js and roofs/cover.js. See docs/work/roofs.md.
import { aim, sees } from '../../engine/batch.js';
import { linked } from '../../engine/common.js';
import { centre, part } from '../town/record.js';
import { away, wise } from '../buildings/near.js';
import { THING, WIDE } from './roofs/block.js';
import { Cover, SKIN } from './roofs/cover.js';
import { FAMOUS } from './roofs/famous.js';
import { Far } from './roofs/far.js';
import { Squares, cellAt } from './roofs/instead.js';
import { Lines } from './roofs/lines.js';
import { Near } from './roofs/near.js';
import { Strings } from './roofs/strings.js';
import { FAR, Table } from './roofs/table.js';

const KEEP = 1.12, STRAY = 6, PATIENCE = 60000; // what has come stays a little longer than it takes to ask for it; metres the camera may go before the models around it are gathered anew; milliseconds until a helper that does not answer is given up
const WIDEST = Math.tan(25 * Math.PI / 180);

export class Roofs {
  constructor(sf, engine) {
    Object.assign(this, { sf, engine, table: new Table(engine), blocks: new Map(), jobs: new Map(), ready: [], refused: new Set(), next: 1, list: [], at: null, ray: { x: 0, y: 0, z: -1, wide: 1 }, zoom: 1, fine: 1, stale: true, told: 0, want: [], since: performance.now(), asleep: 0, looked: 0 }); this.far = new Far(engine, this.table); this.lines = new Lines(engine, this.table); this.near = new Near(engine, this.table); this.cover = new Cover(engine, this.table); this.strings = new Strings(engine, this.blocks);
    this.worker = new Worker(new URL('./roofs/worker.js', import.meta.url), { type: 'module' }); this.worker.onmessage = ({ data }) => this.hear(data); this.worker.onerror = e => this.lose('the helper has stopped: ' + e.message);
    // Blocks of the first area: its houses by squares of 160 m.
    this.first = new Map(); sf.homes?.recs?.forEach((r, i) => { const x = r.o[0], z = r.o[1], k = cellAt(x, z); let b = this.first.get(k); if (!b) this.first.set(k, b = { list: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 }); b.list.push(i); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.y0 = Math.min(b.y0, r.y); b.y1 = Math.max(b.y1, r.y + (r.top ?? r.h ?? 8)); });
    for (const b of this.first.values()) b.ball = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, Math.hypot(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) / 2 + 14];
    // The roofs of landmarks, one block for each place.
    this.famous = new Map(); FAMOUS.forEach((r, i) => { const k = r.o.join(), b = this.famous.get(k); if (b) b.list.push(i); else this.famous.set(k, { list: [i], ball: [r.o[0], r.y + 20, r.o[1], 60] }); });
    this.squares = new Squares(); this.runs = 0; for (const [k, b] of this.first) this.squares.add('h' + k, b.x0, b.z0);
    engine.sets.push(this);
  }
  // Nothing is drawn, and the houses keep their plain boxes, until every program and every model is ready: whoever draws with a program too early stops the page for seconds. Without models the few boxes and bars of the far form stand near the eye as well.
  async build() {
    const { near, far, lines, cover, strings, engine } = this, tell = e => console.error('[sf] roofs: ' + (e?.stack || e)), rest = [near.build().catch(tell), strings.build().catch(tell)];
    await linked(engine.r, ...far.shaders, ...lines.shaders, ...cover.shaders); await Promise.all(rest); this.table.own.uModels.value = near.view ? 1 : 0; this.meet(); this.squares.open(); this.stands = this.stale = true; return this;
  }
  // A helper that has failed or does not answer: what has come stays, nothing more is asked for, and nobody waits any longer.
  lose(why) { if (this.lost) return; this.lost = true; console.error('[sf] roofs: ' + why); this.worker.terminate(); this.jobs.clear(); this.want = []; this.woken?.(); }
  // Only time in which somebody has looked counts, so that a page that was asleep does not give its helper up.
  patient() { const t = performance.now(); this.asleep = this.jobs.size ? this.asleep + Math.min(250, t - this.looked) : 0; this.looked = t; if (this.asleep > PATIENCE) this.lose('the helper does not answer'); }
  // How far a block is from the eye. In a film the eye knows where it will be in a moment.
  gap(q, eye) { return Math.max(0, wise(eye) ? away(eye, q[0], q[1], q[2], q[3]) : Math.hypot(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z) - q[3]); }
  // What counts for a block: its distance; through a long lens, for whatever lies where that looks, as much less as it brings it closer. A little beside the picture counts as well, for the lens turns.
  aim() { const c = this.engine.camera, { x, y, z, w } = c.quaternion, a = Math.tan(c.fov * Math.PI / 360) * Math.hypot(1, c.aspect || 1.78), r = this.ray; r.x = -2 * (x * z + w * y); r.y = -2 * (y * z - w * x); r.z = 2 * (x * x + y * y) - 1; r.wide = a * 1.15 + 0.12; }
  weigh(q, eye, zoom) { const d = this.gap(q, eye); if (zoom >= 1 || d <= 0) return d; const r = this.ray, a = q[0] - eye.x, b = q[1] - eye.y, c = q[2] - eye.z, t = a * r.x + b * r.y + c * r.z; return t > 0 && Math.hypot(a - t * r.x, b - t * r.y, c - t * r.z) < t * r.wide + q[3] + 40 ? d * zoom : d; }
  // Blocks of the town that have come since: in which square each of them lies.
  meet() { const T = this.sf.town; if (T?.T) for (; this.runs < T.runs.length; this.runs++) this.squares.add('t' + this.runs, ...centre(T.T, T.runs[this.runs][0] - T.T.from)); }
  // How far the things of a block have come into view.
  shareOf(key) { const b = this.blocks.get(key); return !b || b.failed ? 0 : b.row >= 0 ? this.table.born[b.row] : 1; }
  // Every block of the city as [key, ball, what the helper needs].
  *all() { for (const [k, b] of this.first) yield ['h' + k, b.ball, b]; for (const [k, b] of this.famous) yield ['f' + k, b.ball, b]; const T = this.sf.town; if (T?.T) for (let k = 0, n = T.runs.length; k < n; k++) yield ['t' + k, T.ball.subarray(k * 4, k * 4 + 4), k]; }
  // Asks for what is missing, nearest first, and lets go of what lies behind. most: jobs under way at once.
  look(eye, zoom, most) {
    this.meet(); this.aim();
    const want = []; for (const [key, ball, what] of this.all()) {
      const d = this.weigh(ball, eye, zoom), b = this.blocks.get(key); if (!b) { if (d < FAR && !this.refused.has(key) && !this.asked(key)) want.push([d, key, what]); continue; }
      b.off = d; if (d > FAR * KEEP && this.gap(ball, eye) > FAR / zoom * KEEP) { this.drop(key, b); continue; } /* what a long lens has only turned away from stays while there is room */ this.tier(b, d); if (b.skin && d > SKIN * KEEP) this.bare(b); else if (!b.skin && !b.plain && d < SKIN && !this.asked(key, true)) want.push([d + 40, key, what, true]);
    }
    this.want = this.lost ? [] : want.sort((a, b) => a[0] - b[0]); this.ask(most);
  }
  // Sends the helper the next of what is wanted.
  ask(most) {
    while (this.jobs.size < most && this.want.length) { const [off, key, what, skin] = this.want.shift(), job = this.next++; this.jobs.set(job, { key, skin: !!skin, off }); if (key[0] === 'h') this.worker.postMessage({ job, skin, hero: what.list }); else if (key[0] === 'f') this.worker.postMessage({ job, skin, famous: what.list }); else { const T = part(this.sf.town.T, ...this.sf.town.runs[what]); this.worker.postMessage({ job, skin, T }); } }
  }
  asked(key, skin = false) { for (const k of this.jobs.values()) if (k.key === key && k.skin === skin) return true; for (const r of this.ready) if (r.key === key && (r.skin !== undefined) === skin) return true; return false; }
  hear(d) {
    this.asleep = 0; if (d.trouble) { if (this.told++ < 6) console.warn('[sf] roofs: ' + d.trouble); return; } const { key, skin, off } = this.jobs.get(d.job); this.jobs.delete(d.job);
    if (d.error) { console.error('[sf] roofs: ' + d.error); if (skin) { const b = this.blocks.get(key); if (b) b.plain = true; } else this.blocks.set(key, { key, failed: 1, n: 0, runs: [], ball: [0, -1e6, 0, 0], gap: 1e9, tiny: 1, A: new Float32Array(0) }); } else this.ready.push(skin ? { key, skin: d.skin } : { key, b: d.b, off }); this.woken?.();
  }
  // The surface of a block has come. When the store is full, the block farthest away gives up its own, unless this one is the farthest.
  dress(key, s) {
    const b = this.blocks.get(key); if (!b) return; if (!s) { b.plain = true; return; }
    for (let k = 0; k < 9; k++) { if ((b.skin = this.cover.put(s))) return; let last = null; for (const q of this.blocks.values()) if (q.skin && (!last || q.off > last.off)) last = q; if (!last || last.off < (b.off ?? 0) + 20) { b.plain = true; this.plain ??= new Set(); this.plain.add(b); return; } this.bare(last); }
  }
  bare(b) { this.cover.drop(b.skin); b.skin = null; if (this.plain) { for (const q of this.plain) q.plain = false; this.plain = null; } } // with the room that is free now the others may ask again
  // Puts a finished block in place: what is seen from far away at once, small things and cables once it is near (tier).
  put({ key, b, skin, off = 0 }) { if (skin !== undefined) { this.dress(key, skin); return; } Object.assign(b, { key, off, gap: 1e9, tiny: 0, row: b.n0 ? this.lay(b.A.subarray(0, b.n0 * THING), b.n0, off) : -1, row1: -1, line: -1 }); if (b.n0 && b.row < 0) { this.refused.add(key); return; } for (const r of b.runs) { r.row = r.tier ? -1 : b.row; r.first = b.row * WIDE + r.at; } this.blocks.set(key, b); this.stale = this.strings.due = true; this.squares.turn(key); }
  tier(b, d) {
    const near = d < 440 * this.table.own.uReach.value, n = b.n - b.n0; if (near === !!b.tiny || !b.n) return; if (!near && d < 500 * this.table.own.uReach.value) return; b.tiny = near ? 1 : 0;
    if (near) { if (n) { b.row1 = this.lay(b.A.subarray(b.n0 * THING), n, d); if (b.row1 < 0) { b.tiny = 0; return; } for (const r of b.runs) if (r.tier) { r.row = b.row1; r.first = b.row1 * WIDE + r.at - b.n0; } } if (b.nl) b.line = this.lines.put(b.L, b.nl); }
    else { if (b.row1 >= 0) { this.table.give(b.row1, n); b.row1 = -1; for (const r of b.runs) if (r.tier) r.row = -1; } if (b.line >= 0) { this.lines.give(b.line, b.nl); b.line = -1; } } this.stale = true;
  }
  // Room in the table for n things of a block that counts as `off` metres away. When it is full, the block that counts as farthest gives up its place, unless this is the one: then it is not asked for again until another has gone (refused).
  lay(A, n, off) { for (;;) { const row = this.table.put(A, n); if (row >= 0) return row; let last = null; for (const q of this.blocks.values()) if ((q.row >= 0 || q.row1 >= 0) && (!last || q.off > last.off)) last = q; if (!last || last.off < off + 20) return -1; const kept = this.refused; this.refused = new Set(); this.drop(last.key, last); this.refused = kept; kept.add(last.key); } }
  drop(key, b) { this.refused.clear(); if (b.skin) this.bare(b); this.plain?.delete(b); this.blocks.delete(key); if (b.row >= 0) this.table.give(b.row, b.n0); if (b.row1 >= 0) this.table.give(b.row1, b.n - b.n0); if (b.line >= 0) this.lines.give(b.line, b.nl); this.stale = this.strings.due = true; this.squares.turn(key); }
  eye() { return this.sf.eye ?? this.engine.camera.position; }
  zoomNow(cam = this.engine.camera) { return Math.min(1, Math.tan(cam.fov * Math.PI / 360) / WIDEST); }
  fineNow() { this.table.own.uReach.value = Math.max(1, Math.min(1.6, this.engine.h / 1080)); }
  // For films and stills: everything around the eye is there, and nothing is still dissolving.
  async settle(eye = this.eye(), zoom = this.zoomNow()) {
    this.fineNow(); await this.built; for (;;) { while (this.ready.length) this.put(this.ready.shift()); this.look(eye, zoom, 6); this.patient(); if (this.lost || !this.want.length && !this.jobs.size && !this.ready.length) break; if (!this.ready.length) await new Promise(ok => { this.woken = ok; setTimeout(ok, 200); }); } for (const b of [...this.blocks.values()]) this.tier(b, this.weigh(b.ball, eye, zoom)); this.table.grow(1e9); this.cover.grow(1e9); this.squares.tell(k => this.shareOf(k));
  }
  // For a film, which asks before every picture and lets no time pass meanwhile: how many blocks and models are still on their way for where the camera stands now. 0 for good once the helper is lost, and nobody waits longer than a minute for the programs.
  missing() { if (!this.stands) return this.lost || performance.now() - this.since > PATIENCE ? 0 : 1; this.fineNow(); while (this.ready.length) this.put(this.ready.shift()); this.look(this.eye(), this.zoomNow(), 6); this.patient(); return this.want.length + this.jobs.size; }
  flush() {
    const e = this.engine; if (this.lost && !this.stands) return; this.fineNow(); this.table.own.uZoom.value = this.zoomNow(); this.meet(); if (this.ready.length) this.put(this.ready.shift()); if (e.frameNo % 12 === 0) this.look(this.eye(), this.zoomNow(), 2); else this.ask(2); this.patient(); if (!this.stands) return; /* whatever has come by then dissolves into view when all is ready */ this.table.grow(e.first ? 1e9 : e.dt || 0); this.cover.grow(e.first ? 1e9 : e.dt || 0); this.squares.tell(k => this.shareOf(k));
  }
  // Blocks in this camera's view, farthest first.
  seen(eye, reach, mask) { const L = this.list; L.length = 0; for (const b of this.blocks.values()) { const q = b.ball; if (!b.n) continue; b.gap = Math.max(0, Math.hypot(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z) - q[3]); if (b.gap > reach || sees(q[0], q[1], q[2], q[3]) < 0 || mask?.hides(q[0], q[1], q[2], q[3])) continue; L.push(b); } return L.sort((a, b) => b.gap - a.gap); }
  main(cam) {
    const e = this.engine, { far, near, lines, cover } = this; if (!this.stands) return; if (cam !== e.camera) { for (const g of [far.view, far.bars, near.view, lines.solid, lines.thin, cover.view]) if (g) g.visible = false; return; } // pictures of the sky and the far light do without
    aim(cam); const eye = cam.position, zoom = this.zoomNow(cam), own = this.table.own, mask = e.opaque.roomMask, L = this.seen(eye, FAR / zoom * KEEP, mask); own.uZoom.value = zoom; own.uPxW.value = 2 / (cam.projectionMatrix.elements[5] * e.h); cover.draw(L, zoom); far.draw([far.view, far.bars], L, 1e9); lines.main(L, zoom);
    if (near.view) { this.gather(eye, zoom); near.pick(eye, zoom, e.frameNo); near.main(mask); }
  }
  // Anew when blocks have come or gone, when the camera has moved on, and when lens or picture height change how far the models reach.
  gather(eye, zoom) { const a = this.at, fine = this.table.own.uReach.value; if (!this.stale && a && zoom === this.zoom && fine === this.fine && Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) < STRAY - 0.5) return; this.stale = false; this.zoom = zoom; this.fine = fine; this.at = { x: eye.x, y: eye.y, z: eye.z }; this.near.gather(this.blocks.values(), eye, zoom, STRAY); }
  shadow(cam, eye) {
    if (!this.stands) return; const S = this.engine.shadows, c = S.cams.indexOf(cam); if (c < 0 || c > 3) { this.far.hide(); this.near.hide(); this.lines.hide(); return; } aim(cam); const own = this.table.own, texel = own.uTexel.value = (cam.right - cam.left) / S.size;
    if (c < 2) { if (this.near.view) { const zoom = this.zoomNow(); this.gather(eye, zoom); this.near.pick(eye, zoom, this.engine.frameNo); this.near.shadow(c, texel * 1.2); } } else this.near.hide();
    this.far.hide(); this.lines.hide(); const L = this.seen(eye, 1e9, null); if (c < 2) this.lines.shadow(c, L); if (!c) return; own.uAll.value = c > 1 ? 1 : 0; this.far.draw([this.far.castBox[c], this.far.castBar[c]], L, [0, 90, 330, 1200][c]);
  }
}

// Called once the first picture stands. -> the part, also as sf.roofs.
export async function open(sf, engine) {
  if (sf.roofs) return sf.roofs; const R = sf.roofs = new Roofs(sf, engine), was = sf.settle; sf.settle = async first => { await was(first); await R.settle(); };
  R.built = R.build().catch(e => R.lose(e?.stack || e)); await R.built; return R;
}
export const stage = async (sf, engine) => (await import('./roofs/stage.js')).stage(sf, engine, open);
