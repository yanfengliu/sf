// What stands and lies on the roofs of the city: vents, flues, chimneys, skylights, dishes, machines, terraces, cables. Where everything stands follows from the house (roofs/plan.js), the same on every visit; a helper lays out the blocks around the camera (roofs/worker.js) after the first picture.
// Near the camera each thing is a model (roofs/near.js), farther away a few boxes and bars (roofs/far.js); both read one table on the graphics card (roofs/table.js). Cables and pipes: roofs/lines.js, strings of lamps: roofs/strings.js. The surface of the roofs near the eye, its laps, stains and the metal on its edges: roofs/skin.js and roofs/cover.js. See docs/work/roofs.md.
import { aim, sees } from '../../engine/batch.js';
import { linked } from '../../engine/common.js';
import { centre, part } from '../town/record.js';
import { away, wise } from '../buildings/near.js';
import { THING, WIDE } from './roofs/block.js';
import { Cover, SKIN, STRIPS } from './roofs/cover.js';
import { FAMOUS } from './roofs/famous.js';
import { Far } from './roofs/far.js';
import { Squares, cellAt } from './roofs/instead.js';
import { Lines } from './roofs/lines.js';
import { Near } from './roofs/near.js';
import { Strings } from './roofs/strings.js';
import { FAR, ROWS, Table } from './roofs/table.js';

const KEEP = 1.12, STRAY = 6, PATIENCE = 60000; // how much farther than a thing is asked for a block is still looked at; metres the camera may go before the models around it are gathered anew; milliseconds until a helper that does not answer is given up
const FULL = 0.88, SHELF = 24e6; // how much of a store is planned with, for its gaps are never quite filled; bytes of what has been built and stands nowhere now
const TINY = 440, WAIT = 320, LARGE = 1; // metres to which small things and cables stand; a film waits for blocks nearer than so many metres, and for those whose larger things, of so many metres, cover three pixels
const WIDEST = Math.tan(25 * Math.PI / 180), weight = o => (o?.A?.byteLength ?? 0) + (o?.L?.byteLength ?? 0) + (o?.bulbs?.byteLength ?? 0) + (o?.map?.byteLength ?? 0) + (o?.quads?.byteLength ?? 0) + (o?.covers?.byteLength ?? 0);
// Of a list the nearest, as many as there is room for. all: what they take together, of(p): what one takes.
const trim = (L, all, room, of) => { if (all <= room) return; L.sort((p, q) => p.off - q.off); let n = 0; for (let i = 0; i < L.length; i++) if ((n += of(L[i])) > room) { L.length = i; return; } };
// Indoors: a window as an eye sees it. w: [x, y, z, way out x and z, ...], as the rooms tell it (interiors/cell.js). -> { n, at: what lies outside of it, u: the way to it, c, s: how wide it opens, near: one stands at it }
const opening = (w, eye) => { const u = [w[0] - eye.x, w[1] - eye.y, w[2] - eye.z], d = Math.hypot(...u) || 1e-6, a = Math.atan2(2.2, d); return { n: [w[3], w[4]], at: w[0] * w[3] + w[2] * w[4], u: u.map(v => v / d), c: Math.cos(a), s: Math.sin(a), near: d < 1.5 }; };
// May one of these windows show a ball? Whatever is near counts as shown, a door may stand open.
const shows = (wins, eye, q) => { const x = q[0] - eye.x, y = q[1] - eye.y, z = q[2] - eye.z, D = Math.hypot(x, y, z), r = q[3] + 10; if (D - r < 150 || D < r * 1.2) return true; const s = r / D, c = Math.sqrt(1 - s * s); for (const w of wins) if (q[0] * w.n[0] + q[2] * w.n[1] - w.at > -r && (w.near || w.u[0] * x + w.u[1] * y + w.u[2] * z > D * (c * w.c - s * w.s))) return true; return false; };

export class Roofs {
  constructor(sf, engine) {
    Object.assign(this, { sf, engine, table: new Table(engine), places: new Map(), blocks: new Map(), jobs: new Map(), ready: [], next: 1, list: [], at: null, ray: { x: 0, y: 0, z: -1, wide: 1 }, zoom: 1, fine: 1, stale: true, told: 0, want: [], since: performance.now(), asleep: 0, looked: 0, looks: 0, turns: 0, sign: '', all: [], close: [], room: null, wins: [], fuller: false, hold: { rows: ROWS * FULL, strips: STRIPS * FULL } }); /* hold: how much of what is wanted at once */ this.far = new Far(engine, this.table); this.lines = new Lines(engine, this.table); this.near = new Near(engine, this.table); this.cover = new Cover(engine, this.table); this.strings = new Strings(engine, this.blocks);
    this.worker = new Worker(new URL('./roofs/worker.js', import.meta.url), { type: 'module' }); this.worker.onmessage = ({ data }) => this.hear(data); this.worker.onerror = e => this.lose('the helper has stopped: ' + e.message);
    this.squares = new Squares(); this.runs = 0;
    // Blocks of the first area: its houses by squares of 160 m. Those of the town follow as they come (meet).
    const first = new Map(); sf.homes?.recs?.forEach((r, i) => { const x = r.o[0], z = r.o[1], k = cellAt(x, z); let b = first.get(k); if (!b) first.set(k, b = { list: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 }); b.list.push(i); b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); b.y0 = Math.min(b.y0, r.y); b.y1 = Math.max(b.y1, r.y + (r.top ?? r.h ?? 8)); });
    for (const [k, b] of first) { this.place('h' + k, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, Math.hypot(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) / 2 + 14], { hero: b.list }, b.list.length); this.squares.add('h' + k, b.x0, b.z0); }
    // The roofs of landmarks, one block for each place.
    const famous = new Map(); FAMOUS.forEach((r, i) => { const k = r.o.join(), b = famous.get(k); if (b) b.list.push(i); else famous.set(k, { list: [i], ball: [r.o[0], r.y + 20, r.o[1], 60] }); }); for (const [k, b] of famous) this.place('f' + k, b.ball, { famous: b.list }, b.list.length);
    engine.sets.push(this);
  }
  // Everything that is known of a block of n houses: its ball, what the helper needs for it, the rows it takes in the stores (things, small things, surface; a guess until it has been built once), what has been built of it (things b, surface s, null when there is none), the block that stands (on), what is under way (way, paved), and in which view it has found no room (not, bare).
  place(key, ball, what, n) { this.places.set(key, { key, ball, what, off: 1e9, used: 0, near: 0, rows: 1 + n * 0.025, tiny: 1 + n * 0.045, strips: 110 + n * 11.5, b: null, s: undefined, on: null, way: false, paved: false, not: -1, bare: -1 }); }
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
  // What counts for a block: its distance; through a long lens, for whatever lies where that looks, as much less as it brings it closer. A little beside the picture counts as well, for the lens turns: the longer it is, the less.
  aim(zoom = this.zoomNow()) { const c = this.engine.camera, { x, y, z, w } = c.quaternion, a = Math.tan(c.fov * Math.PI / 360) * Math.hypot(1, c.aspect || 1.78), r = this.ray; r.x = -2 * (x * z + w * y); r.y = -2 * (y * z - w * x); r.z = 2 * (x * x + y * y) - 1; r.wide = a * 1.15 + 0.03 + 0.09 * zoom; }
  ahead(q, eye) { const r = this.ray, a = q[0] - eye.x, b = q[1] - eye.y, c = q[2] - eye.z, t = a * r.x + b * r.y + c * r.z; return t > 0 && Math.hypot(a - t * r.x, b - t * r.y, c - t * r.z) < t * r.wide + q[3] + 40; }
  weigh(q, eye, zoom) { const d = this.gap(q, eye); return zoom < 1 && d > 0 && this.ahead(q, eye) ? d * zoom : d; }
  // Blocks of the town that have come since: in which square each of them lies.
  meet() { const T = this.sf.town; if (T?.T) for (; this.runs < T.runs.length; this.runs++) { const k = this.runs, [a, b] = T.runs[k]; this.squares.add('t' + k, ...centre(T.T, a - T.T.from)); this.place('t' + k, T.ball.slice(k * 4, k * 4 + 4), { run: k }, b - a); } }
  // How far the things of a block have come into view.
  shareOf(key) { const b = this.blocks.get(key); return !b || b.failed ? 0 : b.row >= 0 ? this.table.born[b.row] : 1; }
  // The windows of the house around the eye, the nearest ones; null outdoors, and for a film that will soon be somewhere else.
  windows(eye) { const r = eye.also ? null : this.sf.inside?.here; if (!r) { this.room = null; return null; } if (r !== this.room) { const d = w => Math.hypot(w[0] - eye.x, 3 * (w[1] - eye.y), w[2] - eye.z); this.room = r; this.wins = [...(r.h?.rooms?.values() ?? [r])].flatMap(q => q.wins ?? []).sort((a, b) => d(a) - d(b)).slice(0, 32); } return this.wins.map(w => opening(w, eye)); }
  // Who has found no room is not asked again until eye or lens have changed. So whoever waits for the end of it all does not wait for ever.
  turned(eye, zoom) { const r = this.ray, k = [eye.x, eye.y, eye.z, r.x * 40, r.y * 40, r.z * 40, zoom * 40].map(Math.round).join(); if (k !== this.sign) { this.sign = k; this.turns++; } }
  // Finds out what is missing, nearest first. Wanted are the nearest blocks and surfaces, as many as the stores hold. What has been built before comes from the shelf, the rest from the helper. most: jobs under way at once.
  look(eye, zoom, most) {
    this.meet(); this.aim(zoom); this.turned(eye, zoom); const k = ++this.looks, { all, close, turns } = this, wins = this.windows(eye), tiny = TINY * this.table.own.uReach.value; let rows = 0, strips = 0; all.length = close.length = 0;
    for (const p of this.places.values()) {
      const d = p.off = this.weigh(p.ball, eye, zoom); if (p.on) p.on.off = d; if (d >= FAR || wins && !shows(wins, eye, p.ball)) continue; p.used = k;
      all.push(p); rows += p.rows + (d < tiny ? p.tiny : 0); if (d < SKIN && p.s !== null) { close.push(p); strips += p.strips; }
    }
    for (const b of this.blocks.values()) this.tier(b, b.off); // once all distances are known: whoever needs room takes it from the farthest
    trim(all, rows, this.hold.rows, p => p.rows + (p.off < tiny ? p.tiny : 0)); trim(close, strips, this.hold.strips, p => p.strips); for (const p of close) p.near = k;
    const want = this.want = [], back = []; for (const p of all) {
      const a = !p.on && !p.way && p.not !== turns, c = p.near === k && !p.paved && p.bare !== turns && (p.on ? !p.on.skin && !p.on.failed : a || p.way), order = p.off + (this.ahead(p.ball, eye) ? 0 : 150);
      if (a && p.b) { p.way = true; back.push({ p, b: p.b, order }); } if (c && p.s) { p.paved = true; back.push({ p, s: p.s, order: order + 1 }); } if (this.lost) continue;
      const things = a && !p.b, skin = c && !p.s; if (things || skin) want.push({ p, things, skin, order: things ? order : order + 40 });
    }
    if (back.length) { back.sort((a, b) => a.order - b.order); this.ready.push(...back); } want.sort((a, b) => a.order - b.order); this.ask(most); this.tidy();
  }
  // Sends the helper the next of what is wanted: the things of a block, its surface, or both, which it lays out together.
  ask(most) {
    while (this.jobs.size < most && this.want.length) { const { p, things, skin } = this.want.shift(), job = this.next++, { run } = p.what; p.way ||= things; p.paved ||= skin; this.jobs.set(job, { p, things, skin }); this.worker.postMessage({ job, things, skin, ...(run === undefined ? p.what : { T: part(this.sf.town.T, ...this.sf.town.runs[run]) }) }); }
  }
  hear(d) {
    this.asleep = 0; this.fuller = true; if (d.trouble) { if (this.told++ < 6) console.warn('[sf] roofs: ' + d.trouble); return; } const J = this.jobs.get(d.job); this.jobs.delete(d.job); if (!J) return; const { p, things, skin } = J;
    if (d.error) { console.error('[sf] roofs: ' + d.error); if (things) { p.way = false; this.blocks.set(p.key, p.on = { key: p.key, failed: 1, n: 0, runs: [], ball: [0, -1e6, 0, 0], gap: 1e9, tiny: 1, row: -1, row1: -1, line: -1, A: new Float32Array(0) }); } if (skin) { p.paved = false; p.s = null; } }
    else { if (things) { const b = p.b = d.b; p.rows = Math.ceil(b.n0 / WIDE); p.tiny = Math.ceil((b.n - b.n0) / WIDE); this.ready.push({ p, b }); } if (skin) { p.s = d.skin; if (d.skin) { p.strips = d.skin.rows; this.ready.push({ p, s: d.skin }); } else p.paved = false; } }
    this.woken?.();
  }
  // The standing block that counts as farthest, of those for which this holds.
  last(of) { let last = null; for (const q of this.blocks.values()) if (of(q) && (!last || q.off > last.off)) last = q; return last; }
  // The surface of a block has come. When the store is full, the block farthest away gives up its own, unless this one is the farthest. Whoever goes without waits for another view: else two of them would push each other out for ever.
  dress(p, s) {
    const b = p.on; if (!b || b.skin) return; // without its block it waits on the shelf
    for (;;) { if ((b.skin = this.cover.put(s))) return; const last = this.last(q => q.skin); if (!last || last.off < p.off + 20) { p.bare = this.turns; return; } this.bare(last); this.places.get(last.key).bare = this.turns; }
  }
  bare(b) { this.cover.drop(b.skin); b.skin = null; this.fuller = true; }
  // Puts what is ready in its place. -> how many bytes go to the graphics card
  put({ p, b, s }) { if (b) { p.way = false; this.stand(p, b); } else { p.paved = false; this.dress(p, s); } return weight(b ?? s); }
  // A block stands: what is seen from far away at once, small things and cables once it is near (tier).
  stand(p, b) {
    if (p.on) return; Object.assign(b, { key: p.key, off: p.off, gap: 1e9, tiny: 0, skin: null, row: -1, row1: -1, line: -1 }); if (b.n0 && (b.row = this.lay(b.A.subarray(0, b.n0 * THING), b.n0, p.off)) < 0) { p.not = this.turns; return; }
    for (const r of b.runs) { r.row = r.tier ? -1 : b.row; r.first = b.row * WIDE + r.at; } this.blocks.set(p.key, p.on = b); this.stale = this.strings.due = true; this.squares.turn(p.key); this.tier(b, p.off);
  }
  tier(b, d) {
    const reach = this.table.own.uReach.value, near = d < TINY * reach, n = b.n - b.n0; if (near === !!b.tiny || !b.n) return; if (!near && d < (TINY + 60) * reach) return; b.tiny = near ? 1 : 0;
    if (near) { if (n) { b.row1 = this.lay(b.A.subarray(b.n0 * THING), n, d); if (b.row1 < 0) { b.tiny = 0; return; } for (const r of b.runs) if (r.tier) { r.row = b.row1; r.first = b.row1 * WIDE + r.at - b.n0; } } if (b.nl) b.line = this.lines.put(b.L, b.nl); }
    else { if (b.row1 >= 0) { this.table.give(b.row1, n); b.row1 = -1; for (const r of b.runs) if (r.tier) r.row = -1; } if (b.line >= 0) { this.lines.give(b.line, b.nl); b.line = -1; } } this.stale = true;
  }
  // Room in the table for n things of a block that counts as `off` metres away. When it is full, the block that counts as farthest goes back to the shelf, unless this is the one.
  lay(A, n, off) { for (;;) { const row = this.table.put(A, n); if (row >= 0) return row; const last = this.last(q => q.row >= 0 || q.row1 >= 0); if (!last || last.off < off + 20) return -1; const p = this.places.get(last.key); this.drop(p); p.not = this.turns; } }
  // Nothing is let go because somebody looks elsewhere: a block stands until another needs its room.
  drop(p) { const b = p.on; p.on = null; this.fuller = true; this.blocks.delete(p.key); if (b.skin) this.bare(b); if (b.row >= 0) this.table.give(b.row, b.n0); if (b.row1 >= 0) this.table.give(b.row1, b.n - b.n0); if (b.line >= 0) this.lines.give(b.line, b.nl); this.stale = this.strings.due = true; this.squares.turn(p.key); }
  // The shelf keeps what has been built and stands nowhere, until it is full; then whatever nobody has wanted for longest goes.
  tidy() {
    if (!this.fuller) return; this.fuller = false; let n = 0; const L = []; for (const p of this.places.values()) { const w = (p.on || p.way ? 0 : weight(p.b)) + (p.on?.skin || p.paved ? 0 : weight(p.s)); if (w) { n += w; L.push(p); } } if (n <= SHELF) return;
    L.sort((p, q) => p.used - q.used || q.off - p.off); for (const p of L) { if (n <= SHELF * 0.9) break; if (p.s && !p.on?.skin && !p.paved) { n -= weight(p.s); p.s = undefined; } if (p.b && !p.on && !p.way) { n -= weight(p.b); p.b = null; } }
  }
  eye() { return this.sf.eye ?? this.engine.camera.position; }
  zoomNow(cam = this.engine.camera) { return Math.min(1, Math.tan(cam.fov * Math.PI / 360) / WIDEST); }
  fineNow() { this.table.own.uReach.value = Math.max(1, Math.min(1.6, this.engine.h / 1080)); }
  // Everything that is ready goes to its place at once: for films and stills, where nobody sees how long a picture takes.
  rush() { while (this.ready.length) this.put(this.ready.shift()); }
  // For stills, and before a film begins: everything around the eye is there, and nothing is still dissolving.
  async settle(eye = this.eye(), zoom = this.zoomNow()) {
    this.fineNow(); await this.built; for (;;) { this.rush(); this.look(eye, zoom, 6); this.rush(); this.patient(); if (this.lost || !this.want.length && !this.jobs.size) break; await new Promise(ok => { this.woken = ok; setTimeout(ok, 200); }); } this.table.grow(1e9); this.cover.grow(1e9); this.squares.tell(k => this.shareOf(k));
  }
  // For a film, which asks before every picture and lets no time pass meanwhile: how many blocks it has to wait for where the camera stands now, those near by and those whose things one could make out. All others come while it goes on, and dissolve into view. 0 for good once the helper is lost, and nobody waits longer than a minute for the programs.
  missing() {
    if (!this.stands) return this.lost || performance.now() - this.since > PATIENCE ? 0 : 1; this.fineNow(); this.rush(); this.look(this.eye(), this.zoomNow(), 6); this.rush(); this.patient();
    const near = this.needed(); let n = 0; for (const { p } of this.want) if (p.off < near) n++; for (const { p } of this.jobs.values()) if (p.off < near) n++; return n;
  }
  needed() { return Math.max(WAIT, LARGE / 3 * this.engine.h / (2 * WIDEST)); }
  flush() {
    const e = this.engine; if (this.lost && !this.stands) return; this.fineNow(); const zoom = this.table.own.uZoom.value = this.zoomNow(); let n = 0; while (this.ready.length && n < 60000) n += this.put(this.ready.shift()); if (e.frameNo % 12 === 0) this.look(this.eye(), zoom, 3); else this.ask(3); this.patient(); if (!this.stands) return; /* whatever has come by then dissolves into view when all is ready */ this.table.grow(e.first ? 1e9 : e.dt || 0); this.cover.grow(e.first ? 1e9 : e.dt || 0); this.squares.tell(k => this.shareOf(k));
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
    this.far.hide(); this.lines.hide(); const reach = [60, 90, 330, 1200][c], L = this.seen(eye, reach, null); if (c < 2) this.lines.shadow(c, L); if (!c) return; own.uAll.value = c > 1 ? 1 : 0; this.far.draw([this.far.castBox[c], this.far.castBar[c]], L, reach);
  }
}

// Called once the first picture stands. -> the part, also as sf.roofs.
export async function open(sf, engine) {
  if (sf.roofs) return sf.roofs; const R = sf.roofs = new Roofs(sf, engine), was = sf.settle; sf.settle = async first => { await was(first); await R.settle(); };
  R.built = R.build().catch(e => R.lose(e?.stack || e)); await R.built; return R;
}
export const stage = async (sf, engine) => (await import('./roofs/stage.js')).stage(sf, engine, open);
