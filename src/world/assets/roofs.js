// What stands and lies on the roofs of the city: vents, flues, chimneys, skylights, dishes, machines, terraces, cables. Where everything stands follows from the house (roofs/plan.js), the same on every visit; a helper lays out the blocks around the camera (roofs/worker.js) after the first picture.
// Near the camera each thing is a model (roofs/near.js), farther away a few boxes and bars (roofs/far.js); both read one table on the graphics card (roofs/table.js). Cables and pipes: roofs/lines.js, strings of lamps: roofs/strings.js. The surface of the roofs near the eye, its laps, stains and the metal on its edges: roofs/skin.js and roofs/cover.js. See docs/work/roofs.md.
import { aim, outside } from '../../engine/batch.js';
import { linked } from '../../engine/common.js';
import { centre, part } from '../town/record.js';
import { away, wise } from '../buildings/near.js';
import { THING, WIDE } from './roofs/block.js';
import { Cover, SKIN, STRIPS } from './roofs/cover.js';
import { FAMOUS } from './roofs/famous.js';
import { Far } from './roofs/far.js';
import { Squares, cellAt } from './roofs/instead.js';
import { MIDDLE } from './roofs/kinds.js';
import { Lines } from './roofs/lines.js';
import { Near } from './roofs/near.js';
import { Strings } from './roofs/strings.js';
import { FAR, ROWS, Table } from './roofs/table.js';

const KEEP = 1.12, STRAY = 6, PATIENCE = 60000; // how much farther than a thing is asked for a block is still looked at; metres the camera may go before the models around it are gathered anew; milliseconds until a helper that does not answer is given up
// To how many metres, as the lens counts, a visitor sees anything on the roofs, and bars; in a film everything goes as far as there is anything (FAR).
const VISIT = { far: 1100, thin: 450 }, SMALL = 430;
// What throws a shade into the second, third and fourth shadow: to which distance boxes and bars of which sort (roofs/far.js). A dot of them is 4, 15 and 50 cm wide: into the third a pipe throws nothing that is two dots wide, into the fourth only what is a metre large.
const CASTS = [null, [{ all: 90, middle: 90, small: 90 }, { middle: 90, small: 90, thin: 90 }], [{ all: 330, middle: 330, small: 330 }, { middle: 330, small: -1, thin: -1 }], [{ all: 600, middle: -1, small: -1, large: true }, null]], FILMED = [null, CASTS[1], [CASTS[2][0], { middle: 330, small: 330, thin: 330 }], [{ all: 1200, middle: MIDDLE, small: -1 }, { middle: MIDDLE, small: -1, thin: -1 }]];
const nearest = (a, b) => a.gap - b.gap;
// The roofs open while somebody looks around: whoever has worked for three milliseconds lets the next picture through (now: in any case), and only one goes on in each. When nobody looks (soft: false) nothing waits.
export const pace = soft => {
  if (!soft) return null; const line = []; let t = 0;
  const next = () => { let done = false; const go = () => { if (done) return; done = true; clearTimeout(id); t = performance.now(); line.shift()(); if (line.length) next(); }, id = setTimeout(go, 120); globalThis.requestAnimationFrame?.(go); };
  return now => !now && !line.length && performance.now() - t < 3 ? null : new Promise(ok => { line.push(ok); if (line.length === 1) next(); });
};
// The blocks that one camera sees. They hold until blocks have come or gone, until the camera has gone `play` metres or turned by a degree and a half, or its lens has changed: until then nothing is counted anew and nothing goes to the graphics card.
const TURN = 0.0262, STILL = Math.cos(TURN / 2);
class Sight {
  constructor(play) { this.play = play; this.list = []; this.sign = -1; this.p = new Float64Array(9); }
  holds(cam, sign, play = this.play) {
    const p = this.p, a = cam.position, q = cam.quaternion, e = cam.projectionMatrix.elements;
    if (sign === this.sign && Math.abs(a.x - p[0]) + Math.abs(a.y - p[1]) + Math.abs(a.z - p[2]) <= play && Math.abs(q.x * p[3] + q.y * p[4] + q.z * p[5] + q.w * p[6]) >= (play ? STILL : 1 - 1e-12) && e[0] === p[7] && e[5] === p[8]) return true;
    this.sign = sign; p[0] = a.x; p[1] = a.y; p[2] = a.z; p[3] = q.x; p[4] = q.y; p[5] = q.z; p[6] = q.w; p[7] = e[0]; p[8] = e[5]; return false;
  }
}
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
    Object.assign(this, { sf, engine, table: new Table(engine), places: new Map(), blocks: new Map(), jobs: new Map(), ready: [], next: 1, list: [], at: null, ray: { x: 0, y: 0, z: -1, wide: 1 }, zoom: 1, fine: 1, stale: true, told: 0, want: [], since: performance.now(), asleep: 0, looked: 0, looks: 0, turns: 0, sign: '', all: [], close: [], room: null, wins: [], fuller: false, version: 0, packed: -1, standing: [], Q: new Float32Array(4 * 512), lots: [], B: new Float32Array(4 * 2048), nigh: new Uint8Array(2048), known: '', sights: [1.5, 3, 8, 25, 3].map(m => new Sight(m)), rich: null, hold: { rows: ROWS * FULL, strips: STRIPS * FULL } }); /* hold: how much of what is wanted at once */ this.near = new Near(engine, this.table); this.tried = new Set();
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
  place(key, ball, what, n) { const i = this.places.size; if (i * 4 >= this.B.length) { const B = new Float32Array(this.B.length * 2); B.set(this.B); this.B = B; } this.B.set(ball, i * 4); this.lots[i] = this.places.set(key, { key, ball, what, off: 1e9, used: 0, rows: 1 + n * 0.025, tiny: 1 + n * 0.045, strips: 110 + n * 11.5, b: null, s: undefined, on: null, way: false, paved: false, not: -1, bare: -1, near: 0 }).get(key); if (i >= this.nigh.length) { const N = new Uint8Array(i * 2); N.set(this.nigh); this.nigh = N; } this.nigh[i] = 1; }
  // Nothing is drawn, and the houses keep their plain boxes, until every program and every model is ready: whoever draws with a program too early stops the page for seconds. Without models the few boxes and bars of the far form stand near the eye as well.
  async build(soft = false) {
    const { near, table, engine } = this, breathe = pace(soft), tell = e => console.error('[sf] roofs: ' + (e?.stack || e)), rest = [near.build(null, breathe).catch(tell)], links = [];
    await breathe?.(); this.far = new Far(engine, table); await breathe?.(); this.lines = new Lines(engine, table); await breathe?.(); this.cover = new Cover(engine, table); await breathe?.(); this.strings = new Strings(engine, this.blocks); this.made = true; const { far, lines, cover, strings } = this;
    for (const s of [table.things, lines.rows, cover.quads, cover.covers, cover.wear]) { await breathe?.(true); s.start(); }
    for (const m of [...far.shaders, ...lines.shaders, ...cover.shaders]) { await breathe?.(true); const p = linked(engine.r, m); p.catch(() => {}); links.push(p); } await breathe?.(true); rest.push(strings.build().catch(tell));
    await Promise.all(links); await Promise.all(rest); table.own.uModels.value = near.view ? 1 : 0; await breathe?.(); this.meet(); if (breathe) await this.try(breathe); this.squares.open(); this.stands = this.stale = true; return this;
  }
  // Only when something is drawn with a program does the driver finish its work on it. So before the roofs show, and while none of them has dissolved into view, each of the drawings takes its first turn in a picture of its own.
  async try(breathe) { this.trying = this.stale = true; for (let k = 0, calm = 0; k < 40 && calm < 4; k++) { const n = this.engine.frameNo, t = performance.now(); this.fresh = 1; this.hidden = false; do await breathe(true); while (this.engine.frameNo === n && performance.now() - t < 300); if (this.engine.frameNo === n) break; calm = this.hidden ? 0 : calm + 1; } this.trying = false; } // the shadows take turns, so a few pictures without a new one are the end; on a fast screen the page draws only in every second or third turn that the browser gives it, and only a page that draws nothing for 0.3 s is one at which nobody looks
  veil(groups) { for (const g of groups) if (g?.visible && !this.tried.has(g)) { if (this.fresh > 0) { this.fresh--; this.tried.add(g); } else { g.visible = false; this.hidden = true; } } }
  // A helper that has failed or does not answer: what has come stays, nothing more is asked for, and nobody waits any longer.
  lose(why) { if (this.lost) return; this.lost = true; console.error('[sf] roofs: ' + why); this.worker.terminate(); this.jobs.clear(); this.want = []; this.woken?.(); }
  // Only time in which somebody has looked counts, so that a page that was asleep does not give its helper up.
  patient() { const t = performance.now(); this.asleep = this.jobs.size ? this.asleep + Math.min(250, t - this.looked) : 0; this.looked = t; if (this.asleep > PATIENCE) this.lose('the helper does not answer'); }
  // How far a block is from the eye. In a film the eye knows where it will be in a moment.
  gap(q, eye) { return Math.max(0, wise(eye) ? away(eye, q[0], q[1], q[2], q[3]) : Math.hypot(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z) - q[3]); }
  // What counts for a block: its distance; through a long lens, for whatever lies where that looks, as much less as it brings it closer. A little beside the picture counts as well, for the lens turns: the longer it is, the less.
  aim(zoom = this.zoomNow()) { const c = this.engine.camera, { x, y, z, w } = c.quaternion, a = Math.tan(c.fov * Math.PI / 360) * Math.hypot(1, c.aspect || 1.78), r = this.ray; r.x = -2 * (x * z + w * y); r.y = -2 * (y * z - w * x); r.z = 2 * (x * x + y * y) - 1; r.wide = a * 1.15 + 0.03 + 0.09 * zoom; }
  ahead(q, eye) { const r = this.ray, a = q[0] - eye.x, b = q[1] - eye.y, c = q[2] - eye.z, t = a * r.x + b * r.y + c * r.z; return t > 0 && Math.hypot(a - t * r.x, b - t * r.y, c - t * r.z) < t * r.wide + q[3] + 40; }
  // A film also tells the lens of the next seconds (eye.lens), in the measure of the houses, which come at most three times as near. Here that lens counts in full, and what lies in both views counts once.
  weigh(q, eye, zoom) {
    const L = eye.lens; if (L && this.eyed !== eye) { this.eyed = eye; this.spot = { x: eye.x, y: eye.y, z: eye.z, also: eye.also, haste: eye.haste }; } const d = this.gap(q, L ? this.spot : eye); if (!(d > 0)) return 0; let k = zoom < 1 && this.ahead(q, eye) ? zoom : 1;
    if (L) { const a = q[0] - eye.x, b = q[1] - eye.y, c = q[2] - eye.z, t = a * L.u[0] + b * L.u[1] + c * L.u[2]; if (t > 0 && Math.hypot(a - t * L.u[0], b - t * L.u[1], c - t * L.u[2]) < t * L.wide + q[3] + 12) k = Math.min(k, L.k * Math.max(1 / 3, zoom)); } return d * k;
  }
  // Blocks of the town that have come since: in which square each of them lies.
  meet() { const T = this.sf.town; if (T?.T) for (; this.runs < T.runs.length; this.runs++) { const k = this.runs, [a, b] = T.runs[k]; this.squares.add('t' + k, ...centre(T.T, a - T.T.from)); this.place('t' + k, T.ball.slice(k * 4, k * 4 + 4), { run: k }, b - a); } }
  // How far the things of a block have come into view.
  shareOf(key) { const b = this.blocks.get(key); return !b || b.failed ? 0 : b.row >= 0 ? this.table.born[b.row] : 1; }
  // The windows of the house around the eye, the nearest ones; null outdoors, and for a film that will soon be somewhere else.
  windows(eye) { const r = eye.also ? null : this.sf.inside?.here; if (!r) { this.room = null; return null; } if (r !== this.room) { const d = w => Math.hypot(w[0] - eye.x, 3 * (w[1] - eye.y), w[2] - eye.z); this.room = r; this.wins = [...(r.h?.rooms?.values() ?? [r])].flatMap(q => q.wins ?? []).sort((a, b) => d(a) - d(b)).slice(0, 32); } return this.wins.map(w => opening(w, eye)); }
  // Who has found no room is not asked again until eye or lens have changed. So whoever waits for the end of it all does not wait for ever.
  turned(eye, zoom) { const r = this.ray, k = [eye.x, eye.y, eye.z, r.x * 40, r.y * 40, r.z * 40, zoom * 40].map(Math.round).join(); if (k !== this.sign) { this.sign = k; this.turns++; } }
  // To how many metres, as the lens counts, blocks are asked for.
  reach() { return Math.min(FAR, this.table.own.uFar.value * KEEP); }
  // Finds out what is missing, nearest first. Wanted are the nearest blocks and surfaces, as many as the stores hold. What has been built before comes from the shelf, the rest from the helper. most: jobs under way at once.
  look(eye, zoom, most) {
    this.meet(); this.aim(zoom); this.turned(eye, zoom); const k = ++this.looks, { all, close, turns } = this, wins = this.windows(eye), tiny = TINY * this.table.own.uReach.value; let rows = 0, strips = 0; all.length = close.length = 0;
    const { B, lots } = this, end = this.reach(), top = end / zoom, plain = !wise(eye), { x, y, z } = eye;
    for (let i = 0, q = 0; i < lots.length; i++, q += 4) {
      if (plain) { const a = B[q] - x, b = B[q + 1] - y, c = B[q + 2] - z, m = top + B[q + 3]; if (a * a + b * b + c * c > m * m) { if (this.nigh[i]) { const p = lots[i]; this.nigh[i] = 0; p.off = Math.sqrt(a * a + b * b + c * c); if (p.on) p.on.off = p.off; } continue; } }
      const p = lots[i], d = p.off = this.weigh(p.ball, eye, zoom); this.nigh[i] = 1; if (p.on) p.on.off = d; if (d >= end || wins && !shows(wins, eye, p.ball)) continue; p.used = k;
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
  // Is there a reason to look again? None while eye and lens rest and nothing is under way.
  news(eye, zoom) { this.meet(); this.aim(zoom); this.turned(eye, zoom); const now = `${this.sign} ${this.version} ${this.lots.length} ${this.rich} ${this.sf.inside?.here ? 1 : 0}`, same = now === this.known; this.known = now; return !same || wise(eye) || this.want.length > 0 || this.jobs.size > 0 || this.ready.length > 0; }
  // Sends the helper the next of what is wanted: the things of a block, its surface, or both, which it lays out together.
  ask(most) {
    while (this.jobs.size < most && this.want.length) { const { p, things, skin } = this.want.shift(), job = this.next++, { run } = p.what; p.way ||= things; p.paved ||= skin; this.jobs.set(job, { p, things, skin }); this.worker.postMessage({ job, things, skin, ...(run === undefined ? p.what : { T: part(this.sf.town.T, ...this.sf.town.runs[run]) }) }); }
  }
  hear(d) {
    this.asleep = 0; this.fuller = true; if (d.trouble) { if (this.told++ < 6) console.warn('[sf] roofs: ' + d.trouble); return; } const J = this.jobs.get(d.job); this.jobs.delete(d.job); if (!J) return; const { p, things, skin } = J;
    if (d.error) { console.error('[sf] roofs: ' + d.error); if (things) { p.way = false; this.blocks.set(p.key, p.on = { key: p.key, failed: 1, n: 0, cuts: [], ball: [0, -1e6, 0, 0], gap: 1e9, tiny: 1, row: -1, row1: -1, line: -1, A: new Float32Array(0) }); } if (skin) { p.paved = false; p.s = null; } }
    else { if (things) { const b = p.b = d.b; p.rows = Math.ceil(b.n0 / WIDE); p.tiny = Math.ceil((b.n - b.n0) / WIDE); this.ready.push({ p, b }); } if (skin) { p.s = d.skin; if (d.skin) { p.strips = d.skin.rows; this.ready.push({ p, s: d.skin }); } else p.paved = false; } }
    this.woken?.();
  }
  // The standing block that counts as farthest, of those for which this holds.
  last(of) { let last = null; for (const q of this.blocks.values()) if (of(q) && (!last || q.off > last.off)) last = q; return last; }
  // The surface of a block has come. When the store is full, the block farthest away gives up its own, unless this one is the farthest. Whoever goes without waits for another view: else two of them would push each other out for ever.
  dress(p, s) {
    const b = p.on; if (!b || b.skin) return; // without its block it waits on the shelf
    for (;;) { if ((b.skin = this.cover.put(s))) { this.version++; return; } const last = this.last(q => q.skin); if (!last || last.off < p.off + 20) { p.bare = this.turns; return; } this.bare(last); this.places.get(last.key).bare = this.turns; }
  }
  bare(b) { this.cover.drop(b.skin); b.skin = null; this.fuller = true; this.version++; }
  // Something else stands than before: every camera looks anew, and the models near the eye are gathered again.
  changed() { this.stale = true; this.version++; }
  // Puts what is ready in its place. -> how many bytes go to the graphics card
  put({ p, b, s }) { if (b) { p.way = false; this.stand(p, b); } else { p.paved = false; this.dress(p, s); } return weight(b ?? s); }
  // A block stands: what is seen from far away at once, small things and cables once it is near (tier).
  stand(p, b) {
    if (p.on) return; Object.assign(b, { key: p.key, off: p.off, gap: 1e9, tiny: 0, skin: null, row: -1, row1: -1, line: -1, mute: -1 }); if (b.n0 && (b.row = this.lay(b.A.subarray(0, b.n0 * THING), b.n0, p.off)) < 0) { p.not = this.turns; return; }
    this.blocks.set(p.key, p.on = b); this.changed(); this.strings.due = true; this.squares.turn(p.key); this.tier(b, p.off);
  }
  tier(b, d) {
    const reach = this.table.own.uReach.value, near = d < TINY * reach, n = b.n - b.n0; if (near && b.tiny && b.line < 0 && b.mute !== this.turns && this.wire(b, d)) this.changed(); if (near === !!b.tiny || !b.n) return; if (!near && d < (TINY + 60) * reach) return; b.tiny = near ? 1 : 0;
    if (near) { if (n) { b.row1 = this.lay(b.A.subarray(b.n0 * THING), n, d); if (b.row1 < 0) { b.tiny = 0; return; } } this.wire(b, d); }
    else { if (b.row1 >= 0) { this.table.give(b.row1, n); b.row1 = -1; } if (b.line >= 0) { this.lines.give(b.line, b.nl); b.line = -1; } } this.changed();
  }
  // The cables of a block. While there is no room for them the block that counts as farthest gives up its own, unless this is the one; whoever goes without is asked again when eye or lens have changed.
  wire(b, d) { while (b.nl && (b.line = this.lines.put(b.L, b.nl)) < 0) { const last = this.last(q => q.line >= 0); if (!last || last.off < d + 20) { b.mute = this.turns; return false; } this.lines.give(last.line, last.nl); last.line = -1; last.mute = this.turns; } return b.nl > 0; }
  // Room in the table for n things of a block that counts as `off` metres away. When it is full, the block that counts as farthest goes back to the shelf, unless this is the one.
  lay(A, n, off) { for (;;) { const row = this.table.put(A, n); if (row >= 0) return row; const last = this.last(q => q.row >= 0 || q.row1 >= 0); if (!last || last.off < off + 20) return -1; const p = this.places.get(last.key); this.drop(p); p.not = this.turns; } }
  // Nothing is let go because somebody looks elsewhere: a block stands until another needs its room.
  drop(p) { const b = p.on; p.on = null; this.fuller = true; this.blocks.delete(p.key); if (b.skin) this.bare(b); if (b.row >= 0) this.table.give(b.row, b.n0); if (b.row1 >= 0) this.table.give(b.row1, b.n - b.n0); if (b.line >= 0) this.lines.give(b.line, b.nl); this.changed(); this.strings.due = true; this.squares.turn(p.key); }
  // The shelf keeps what has been built and stands nowhere, until it is full; then whatever nobody has wanted for longest goes.
  tidy() {
    if (!this.fuller) return; this.fuller = false; let n = 0; const L = []; for (const p of this.places.values()) { const w = (p.on || p.way ? 0 : weight(p.b)) + (p.on?.skin || p.paved ? 0 : weight(p.s)); if (w) { n += w; L.push(p); } } if (n <= SHELF) return;
    L.sort((p, q) => p.used - q.used || q.off - p.off); for (const p of L) { if (n <= SHELF * 0.9) break; if (p.s && !p.on?.skin && !p.paved) { n -= weight(p.s); p.s = undefined; } if (p.b && !p.on && !p.way) { n -= weight(p.b); p.b = null; } }
  }
  eye() { return this.sf.eye ?? this.engine.camera.position; }
  zoomNow(cam = this.engine.camera) { return Math.min(1, Math.tan(cam.fov * Math.PI / 360) / WIDEST); }
  fineNow() { this.table.own.uReach.value = Math.max(1, Math.min(1.6, this.engine.h / 1080)); this.measure(); }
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
    const e = this.engine; if (!this.made || this.lost && !this.stands) return; this.fineNow(); const zoom = this.table.own.uZoom.value = this.zoomNow(); let n = 0; while (this.ready.length && n < 60000) n += this.put(this.ready.shift()); if (e.frameNo % 12 === 0 && this.news(this.eye(), zoom)) this.look(this.eye(), zoom, 3); else this.ask(3); this.patient(); if (!this.stands) return; /* whatever has come by then dissolves into view when all is ready */ this.table.grow(e.first ? 1e9 : e.dt || 0); this.cover.grow(e.first ? 1e9 : e.dt || 0); this.squares.tell(k => this.shareOf(k));
  }
  // The balls of all that stands, one behind the other: a look at them costs next to nothing, a look at the blocks themselves a fifth of a millisecond.
  pack() { const l = this.standing; this.packed = this.version; l.length = 0; for (const b of this.blocks.values()) if (b.n) l.push(b); if (l.length * 4 > this.Q.length) this.Q = new Float32Array(l.length * 8); l.forEach((b, i) => this.Q.set(b.ball, i * 4)); }
  // The blocks in view of the camera whose planes aim() has read, nearest first, and a little beside it, see Sight. gap: metres from the eye, near: the same as the lens counts.
  scan(S, eye, reach, zoom, play, mask = null) {
    if (this.packed !== this.version) this.pack(); const { Q, standing } = this, L = S.list, k = zoom / this.table.own.uReach.value, turn = play ? TURN : 0; L.length = 0;
    for (let i = 0, q = 0; i < standing.length; i++, q += 4) { const x = Q[q], y = Q[q + 1], z = Q[q + 2], r = Q[q + 3] + play, a = x - eye.x, b = y - eye.y, c = z - eye.z, far = Math.sqrt(a * a + b * b + c * c); if (far - r > reach || outside(x, y, z, r + far * turn) || mask?.hides(x, y, z, r)) continue; const o = standing[i]; o.gap = Math.max(0, far - r); o.near = o.gap * k; L.push(o); }
    return L.sort(nearest);
  }
  // A film shows everything as far as there is anything; whoever looks around by himself gets a shorter reach, for the sake of his pictures a second.
  measure() { const rich = !!this.sf.film?.on; if (rich === this.rich) return; this.rich = rich; const { uFar, uThin } = this.table.own; uFar.value = rich ? FAR : VISIT.far; uThin.value = rich ? FAR : VISIT.thin; this.version++; }
  main(cam) {
    const e = this.engine, { far, near, lines, cover } = this; if (!this.stands && !this.trying) return; const all = [far.view, far.bars, near.view, lines.solid, lines.thin, cover.view]; if (cam !== e.camera) { for (const g of all) if (g) g.visible = false; return; } // pictures of the sky and the far light do without
    aim(cam); const eye = cam.position, zoom = this.zoomNow(cam), own = this.table.own, mask = e.opaque.roomMask, S = this.sights[4], play = mask ? 0 : S.play; own.uZoom.value = zoom; own.uPxW.value = 2 / (cam.projectionMatrix.elements[5] * e.h);
    if (S.holds(cam, this.version, play)) { for (const g of all) if (g) g.visible = g._multiDrawCount > 0; }
    else { const L = this.scan(S, eye, own.uFar.value / zoom, zoom, play, mask), end = own.uFar.value / own.uReach.value, thin = Math.min(end, own.uThin.value), middle = Math.min(end, MIDDLE); cover.draw(L, zoom); far.boxes(far.view, L, { all: end, middle, small: SMALL }); far.sticks(far.bars, L, { middle: Math.min(middle, thin), small: SMALL, thin }); lines.main(L, zoom); }
    if (near.view) { this.gather(eye, zoom); near.pick(eye, zoom, e.frameNo); near.main(mask); } if (this.trying) this.veil(all);
  }
  // Anew when blocks have come or gone, when the camera has moved on, and when lens or picture height change how far the models reach.
  gather(eye, zoom) { const a = this.at, fine = this.table.own.uReach.value; if (!this.stale && a && zoom === this.zoom && fine === this.fine && Math.hypot(a.x - eye.x, a.y - eye.y, a.z - eye.z) < STRAY - 0.5) return; this.stale = false; this.zoom = zoom; this.fine = fine; this.at = { x: eye.x, y: eye.y, z: eye.z }; this.near.gather(this.blocks.values(), eye, zoom, STRAY); }
  shadow(cam, eye) {
    if (!this.stands && !this.trying) return; const { far, near, lines } = this, S = this.engine.shadows, c = S.cams.indexOf(cam); far.hide(); near.hide(); lines.hide(); if (c < 0 || c > 3) return;
    const own = this.table.own, texel = own.uTexel.value = (cam.right - cam.left) / S.size, zoom = this.zoomNow(), see = this.sights[c], casts = (this.rich ? FILMED : CASTS)[c]; own.uAll.value = c > 1 ? 1 : 0; let read = false;
    if (c < 2 && near.view) { aim(cam); read = true; this.gather(eye, zoom); near.pick(eye, zoom, this.engine.frameNo); near.shadow(c, texel * 1.2); }
    if (see.holds(cam, this.version)) { far.show(c); lines.show(c); if (this.trying) this.veil([far.castBox[c], far.castBar[c], lines.casts[c], near.casts?.[c]]); return; } if (!read) aim(cam);
    const L = this.scan(see, eye, casts ? casts[0].all / zoom : 60, zoom, see.play); if (c < 2) lines.shadow(c, L); if (casts) { far.boxes(far.castBox[c], L, casts[0]); if (casts[1]) far.sticks(far.castBar[c], L, casts[1]); else far.castBar[c].spans(true), far.castBar[c].spans(false); } if (this.trying) this.veil([far.castBox[c], far.castBar[c], lines.casts[c], near.casts?.[c]]);
  }
}

// Called once the first picture stands. -> the part, also as sf.roofs.
export async function open(sf, engine, soft = false) {
  if (sf.roofs) return sf.roofs; const R = sf.roofs = new Roofs(sf, engine), was = sf.settle; sf.settle = async first => { await was(first); await R.settle(); };
  R.built = R.build(soft).catch(e => R.lose(e?.stack || e)); await R.built; return R;
}
export const stage = async (sf, engine) => (await import('./roofs/stage.js')).stage(sf, engine, open);
