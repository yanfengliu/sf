import * as THREE from 'three';
import { ACROSS, CELL, SECTIONS, SOUTH, centre, join, part, recordOf, sampler, towersAt } from './record.js';
import { shareGrid } from './grid.js';
import { townMaterial } from './material.js';
import { houseMaterial } from '../buildings/material.js';
import { Tiles, Pages, dataTexture, release, spend, turns } from '../../engine/batch.js';
import { trickle } from '../../engine/trickle.js';
import { marker } from '../regions.js';
import { unpack } from '../pack.js';
import { shopTable } from '../buildings/shops.js';
import { Away, balls } from '../buildings/parted.js';
import { away, wise } from '../buildings/near.js';
import { doors } from '../buildings/swing.js';
import { towersOf } from '../buildings/towers.js';

// The rest of San Francisco: 150,000 houses. From afar each is a handful of walls with its front drawn by the shader; around the camera whole blocks are built in full by a few workers,
// with the same generator as the detailed streets, and the nearest houses down to their door handles.
const NEAR = 62, MID = 170, BLOCK = 560, KEEP = 1.10;
const LAYOUT = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };
const STILL = typeof location !== 'undefined' && new URLSearchParams(location.search).has('still'), named = g => ({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: g.idx }), buffers = o => Object.values(o ?? {}).filter(ArrayBuffer.isView).map(a => a.buffer);

export class Town {
  // The workers fetch and unpack the houses themselves and begin with the light version, so make them early.
  // view: { x, z, u: direction on the map, wide: tangent of half its width }, the first view of an ordinary visit. Then only the blocks which it may show are made at first, by a single worker, and the rest once rest() is called: every worker costs as much time to warm up as a twelfth of the city to build.
  constructor(view = null) {
    Object.assign(this, { view, zoom: 1, held: new Map(), asked: new Map(), ready: [], at: new Map(), shapes: new Map(), names: null, away: new Away(), doors, T: null, runs: [], ball: new Float32Array(0), fine: new Float32Array(0), order: [], lots: [], workers: [], jobs: new Map(), pieces: 0, triangles: 0 });
    this.K = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2)); this.most = view ? Math.min(2, this.K) : this.K; const cut = q => Math.floor(SECTIONS * q / this.K);
    this.first = this.lot(view ? [{ sections: [0], view }] /* the northern shore, all that lies ahead */ : Array.from({ length: this.K }, (_, k) => ({ sections: Array.from({ length: cut(k + 1) - cut(k) }, (_, j) => cut(k) + j) }))); this.first.catch(() => {}); if (!view) this.whole = this.first;
  }

  // ---- the workers. keep: so many of the first ones are left to the blocks around the camera
  worker(keep = 0) {
    let w = null; for (let k = keep; k < this.workers.length; k++) if (!w || this.workers[k].jobs < w.jobs) w = this.workers[k]; if (w && (!w.jobs || this.workers.length >= this.most)) { w.jobs++; return w; }
    w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    if (this.grid) { try { w.postMessage({ grid: this.grid }); } catch (e) { w.terminate(); throw e; } if (this.workers.length + 1 === this.K) this.grid = null; }
    w.jobs = 1; this.workers.push(w);
    w.onerror = e => { e.preventDefault(); this.retire(w, e.message || 'failed'); };
    w.onmessageerror = () => this.retire(w, 'unreadable reply');
    w.onmessage = ({ data: d }) => {
      if (d.trouble) { console.error('[houses]', d.trouble); return; }
      if (d.broken) { this.retire(w, d.broken); return; }
      const j = this.jobs.get(d.job); if (j?.w !== w) return;
      w.jobs--; this.jobs.delete(d.job);
      if (d.error) j.no(new Error('town worker: ' + d.error)); else j.ok(d);
    };
    return w;
  }
  // A broken helper may owe both near blocks and distant shares. Leave the
  // other helpers alone and let the next request start a replacement.
  retire(w, reason) {
    const i = this.workers.indexOf(w); if (i < 0) return;
    this.workers.splice(i, 1); w.terminate(); w.jobs = 0;
    const error = new Error('town worker: ' + reason);
    for (const [id, j] of this.jobs) if (j.w === w) { this.jobs.delete(id); j.no(error); }
  }
  ask(msg, transfer = [], keep = 0) {
    return new Promise((ok, no) => {
      const w = this.worker(keep), job = this.last = (this.last ?? 0) + 1;
      this.jobs.set(job, { w, ok, no });
      try { w.postMessage({ ...msg, job }, transfer); }
      catch (e) { this.jobs.delete(job); w.jobs--; no(e); }
    });
  }
  // The light version of a lot of blocks, made in shares side by side.
  async lot(shares, keep = 0) { const parts = await Promise.all(shares.map(s => this.ask(shares.length > 1 ? { ...s, share: true } : s, [], keep))); return parts.length > 1 ? this.ask({ glue: parts }, [...new Set(parts.flatMap(p => [...buffers(p), ...buffers(p.T)]))] /* arrays of one file share its memory */, keep) : parts[0]; }

  // grid: heights of the ground.
  async build(engine, grid) {
    this.engine = engine; this.ground = sampler(grid); marker().then(f => { this.mark = f; }); const names = shopTable(unpack).then(t => { this.shops = t.city; this.strings = t.strings; }), lot = await this.first; await names; this.put(lot, this.tiles(lot, new THREE.BufferAttribute(lot.idx, 1), 1));
    // The settled request still owns the worker's arrays. Only the textures
    // and index need them now, until their uploads finish.
    if (this.whole === this.first) this.whole = Promise.resolve();
    this.first = null;
    if (this.view && this.workers.length < this.K) this.grid = shareGrid(grid);
    this.pages = new Pages(this.engine, houseMaterial(this.engine), LAYOUT, { verts: 1 << 19, slots: 4096, name: 'town-near' }); for (let k = 0; k < 3; k++) this.pages.page(); /* room set aside now, so that the first walk does not stall */ return this;
  }
  tables({ quads, homes }) { return [[quads, 4096], [homes, 5120]].map(([a, w]) => dataTexture(a, w, a.length / 4 / w, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI')); }
  tiles(lot, index, show, tab = this.tables(lot).map(spend)) { const g = new THREE.BufferGeometry(); g.setIndex(index); const T = new Tiles(this.engine, townMaterial(...tab, this.engine), { geo: g, start: lot.start, count: lot.count }, lot.ball, { show: new Uint8Array(lot.start.length).fill(show), name: 'town', blend: true, fixedBounds: true }); if (index.array) release(g); return T; }
  // The blocks of a lot get the numbers after those already there.
  put(lot, tiles) {
    const from = this.runs.length, more = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; }; this.lots.push({ tiles, from }); for (const r of lot.runs) this.runs.push(r); this.ball = more(this.ball, lot.ball); this.fine = more(this.fine, lot.fine); lot.cells.forEach((c, k) => { if (!this.at.has(c)) this.at.set(c, []); this.at.get(c).push(from + k); });
    if (lot.T) this.T = this.T ? join([this.T, lot.T]) : lot.T; this.order = Array.from(this.runs, (_, k) => k).sort((a, b) => this.runs[a][0] - this.runs[b][0]); this.pieces += lot.nq; this.triangles += lot.idx.length / 3;
  }
  // The far version of block k: which lot it belongs to, and its number there.
  lotOf(k) { let l = this.lots.length - 1; while (this.lots[l].from > k) l--; return this.lots[l]; }
  far = { turn: (k, on) => { const l = this.lotOf(k); l.tiles.turn(k - l.from, on); }, busy: k => { const l = this.lotOf(k); return l.tiles.busy(k - l.from); } };
  // All other blocks, the nearer ones first. stands: resolves when the first picture is up; nothing goes to the graphics card before that. Each lot dissolves into view as a whole. more(): called after each.
  rest(stands, more = () => {}) {
    if (!this.view) return this.whole;
    this.most = this.K;
    const keep = this.K > 2 ? 1 : 0, open = stands.then(() => turns(this.engine).hurry(this.lots[0].tiles.soft));
    // Each helper fetches several files in parallel. If we send them all at
    // once, a distant block can keep the downtown skyline waiting for seconds.
    const first = this.lot([{ sections: [0], but: this.view }, { sections: [1] }, { sections: [2] }, { sections: [3] }], keep);
    const near = Promise.all([first, stands]).then(([lot]) => this.late(lot, open)).then(more);
    const far = first.then(() => this.lot(Array.from({ length: SECTIONS - 4 }, (_, k) => ({ sections: [k + 4] })), keep));
    return this.whole = Promise.all([near, far]).then(([, lot]) => this.late(lot, open)).then(more);
  }
  async late(lot, open) { const T = trickle(this.engine), tab = this.tables(lot), [index, sent] = T.buffer(lot.idx, { index: true }); await Promise.all([sent, ...tab.map(t => T.texture(t)), open]); const tiles = this.tiles(lot, index, 0, tab); await turns(this.engine).hurry(tiles.soft); this.put(lot, tiles); for (let k = 0; k < lot.runs.length; k++) tiles.turn(k, true); }
  // The houses south of the county line (tools/bake/houses/south.mjs) are one more lot. It comes when one could see it, from the southern half of the city or from high up, and never with a first visit. They follow the houses of the city. T.n counts only the original survey. The outline table and working street doors cover both lots.
  sees(eye) { return !this.south && this.whole && (eye.z > 3600 || eye.y > 150); }
  more(now) { return this.south ??= (async () => { await this.whole; const n = this.T.n, lot = await this.lot(SOUTH.map(k => ({ sections: [k], first: n }))); if (now) this.put(lot, this.tiles(lot, new THREE.BufferAttribute(lot.idx, 1), 1)); else await this.late(lot); this.T.n = n; })().catch(e => console.error('[houses] south of the city', e)); }
  async awaited() { let on = true; this.more(true).then(() => { on = false; }); while (on) { trickle(this.engine).flush(); await new Promise(r => setTimeout(r, 4)); } }
  gap(k, eye) { const q = k * 4, b = this.ball; if (wise(eye)) return away(eye, b[q], b[q + 1], b[q + 2], b[q + 3]); return Math.hypot(b[q] - eye.x, b[q + 1] - eye.y, b[q + 2] - eye.z) - b[q + 3]; }

  // ---- in full around the camera: blocks within BLOCK metres, single houses nearer still
  want(q, j, eye) { const b = q.ball, o = j * 4, z = this.zoom, d = wise(eye) ? away(eye, b[o], b[o + 1], b[o + 2], b[o + 3] * 0.8) : Math.hypot(b[o] - eye.x, b[o + 1] - eye.y, b[o + 2] - eye.z) - b[o + 3] * 0.8, cur = q.lod[j]; return d < NEAR * z * (cur === 0 ? KEEP : 1) ? 0 : d < MID * z * (cur < 2 ? KEEP : 1) ? 1 : 2; }
  wide(k) { return BLOCK * this.fine[k] * this.zoom * (this.held.has(k) ? KEEP : 1); }
  send(key, job, msg) {
    this.asked.set(key, job);
    const lod = msg.lod ?? 2;
    this.ask(msg, buffers(msg.T)).then(d => { this.missed?.delete(key); this.ready.push(d); }, e => {
      this.asked.delete(key);
      const missed = this.missed ??= new Map();
      missed.set(key, { lod, again: !missed.has(key) });
      console.error('[houses]', key < 0 ? 'house ' + (-1 - key) : 'block ' + key, e);
    });
  }
  // Rebuild transferred arrays on the next plan. Try once more while the
  // same detail is wanted, then keep the coarser view until we leave.
  retry(todo) {
    const keep = new Set(this.asked.keys());
    const allowed = todo.filter(([, k, j, lod]) => {
      const key = j < 0 ? k : -1 - this.held.get(k).house[j], m = this.missed.get(key);
      if (m?.lod !== lod) return true;
      keep.add(key); return m.again;
    });
    for (const key of this.missed.keys()) if (!keep.has(key)) this.missed.delete(key);
    return allowed;
  }
  // What is missing, nearest first.
  plan(eye, room) {
    const todo = [], z = this.zoom; for (const k of [...this.held.keys()]) if (this.gap(k, eye) > this.wide(k)) this.leave(k);
    // Reject blocks beyond the detail radius on either map axis. Keep the
    // same 3D distance for transitions at the edge and for ordering requests.
    const b = this.ball, far = wise(eye);
    for (let k = 0, n = this.runs.length; k < n; k++) {
      const q = k * 4, reach = BLOCK * this.fine[k] * z, r = reach + b[q + 3];
      if (!far && (Math.abs(b[q] - eye.x) > r || Math.abs(b[q + 2] - eye.z) > r)) continue;
      const g = this.gap(k, eye);
      if (g < reach && !this.held.has(k) && !this.asked.has(k)) todo.push([g, k, -1, 2]);
    }
    for (const q of this.held.values()) { const far = this.gap(q.k, eye) > MID * z * KEEP; if (far && !q.near.size) continue; for (let j = 0; j < q.house.length; j++) { const w = far ? 2 : this.want(q, j, eye); if (w === q.lod[j]) continue; if (w === 2) this.plain(q, j); else if (!this.asked.has(-1 - q.house[j])) todo.push([wise(eye) ? away(eye, q.ball[j * 4], q.ball[j * 4 + 1], q.ball[j * 4 + 2]) : Math.hypot(q.ball[j * 4] - eye.x, q.ball[j * 4 + 2] - eye.z), q.k, j, w]); } }
    const work = this.missed?.size ? this.retry(todo) : todo;
    work.sort((a, b) => a[0] - b[0]); for (const [, k, j, lod] of work) { if (this.asked.size >= room) break; if (j < 0) this.send(k, k, { cell: k, T: part(this.T, ...this.runs[k]) }); else { const i = this.held.get(k).house[j]; this.send(-1 - i, [k, j], { house: i, lod, T: part(this.T, i, i + 1) }); } }
  }
  // A finished piece. Returns how many vertices went to the graphics card, or -1 if it has to wait: only two versions of a house may share its pixels while they dissolve into each other.
  take(d, eye) {
    const g = d.g, nv = g.pos.length / 3; if (d.cell !== undefined) { if (this.far.busy(d.cell)) return -1; this.asked.delete(d.cell); if (this.gap(d.cell, eye) > this.wide(d.cell) * KEEP) return 0; this.enter(d.cell, g); return nv; }
    const key = -1 - d.house, [k, j] = this.asked.get(key), q = this.held.get(k); if (q && this.busy(q, j)) return -1; this.asked.delete(key); if (!q || this.want(q, j, eye) !== d.lod) return 0; const old = q.near.get(j), h = this.pages.put(named(g), nv, balls(q.ball.subarray(j * 4, j * 4 + 4)), d.parts); q.near.set(j, h); this.away.keep(this.pages, h, d.house); if (d.house >= 0 && d.house < this.T.o.length / 2) doors.come('t' + d.house, { town: d.house }, d.doors); if (old) this.pages.drop(old); else this.pages.show(q.h, j, false); q.lod[j] = d.lod; return nv;
  }
  // Is house j of a block still dissolving into another version?
  busy(q, j) { const h = q.near.get(j); return h ? this.pages.busy(h) : this.pages.busy(q.h, j); }
  enter(k, g) { const n = g.house.length, ball = new Float32Array(n * 4); g.house.forEach((i, j) => ball.set(this.ballOf(i), j * 4)); this.held.set(k, { k, house: g.house, ball, lod: new Uint8Array(n).fill(2), near: new Map(), h: n ? this.pages.put(named(g), g.pos.length / 3, ball, g) : null }); this.far.turn(k, false); }
  leave(k) { const q = this.held.get(k); if (this.far.busy(k) || q.house.length && q.lod.some((_, j) => this.busy(q, j))) return; for (const [j, h] of q.near) { this.pages.drop(h); doors.gone('t' + q.house[j]); } if (q.h) this.pages.drop(q.h); this.held.delete(k); this.far.turn(k, true); }
  plain(q, j) { if (this.busy(q, j)) return; const h = q.near.get(j); if (h) { this.pages.drop(h); q.near.delete(j); doors.gone('t' + q.house[j]); this.pages.show(q.h, j, true); } q.lod[j] = 2; }
  // For the rooms behind the windows (../interiors/): dissolves the painted panes on side k (../interiors/sides.js) of house i away, or back. Answers false if the house does not stand in full yet.
  panes(i, k, away) { let a = 0, b = this.order.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.runs[this.order[m]][0] <= i) a = m; else b = m - 1; } const r = this.order[a]; return this.away.turn(this.pages, this.held.get(r)?.near.get(i - this.runs[r][0]), i, k, away); }
  ballOf(i) { const T = this.T, [X, Z] = centre(T, i); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let s = T.start[i]; s < T.start[i + 1]; s++) { const x = T.p[s * 2] / 50, z = T.p[s * 2 + 1] / 50; a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } for (const q of this.strings?.get(i) ?? []) { a = Math.min(a, q.b[0]); b = Math.min(b, q.b[2]); c = Math.max(c, q.b[0]); d = Math.max(d, q.b[2]); } /* lanterns over the street */ const y0 = T.y[i * 3 + 2] / 50; let y1 = T.y[i * 3 + 1] / 50; for (let [k, e] = towersAt(T.tow, i); k < e; k++) y1 = Math.max(y1, y0 + T.tow.top[k] / 25); return [X + (a + c) / 2, (y0 + y1) / 2, Z + (b + d) / 2, Math.hypot(c - a, d - b, y1 - y0 + 6) / 2 + 1]; }
  // Every frame. At most one block, or a few houses, are sent to the graphics card at a time.
  update(eye, zoom = 1) { this.zoom = zoom; this.fetch(eye, 24000); if ((this.tick = (this.tick || 0) + 1) % 6 === 0) { this.plan(eye, this.K * 2 + 2); if (this.tick > 180 && this.sees(eye)) this.more(); } }
  // Takes finished pieces in the order in which they came, up to so many vertices.
  fetch(eye, room) { let v = 0; const R = this.ready; for (let i = 0; i < R.length && v < room;) { const n = this.take(R[i], eye); if (n < 0) i++; else { R.splice(i, 1); v += n; } } }
  // The blocks around the place where the visit starts, while the rest of the page is still being put together.
  begin(eye, zoom = 1) { this.zoom = zoom; this.plan(eye, 1e9); }
  // All of it, right now. For still pictures.
  async settle(eye, zoom = 1) { this.zoom = zoom; if ((STILL || this.tick) && this.sees(eye)) await this.awaited(); for (let n = 0; n < 8; n++) { this.engine.finish(); this.plan(eye, 1e9); if (!this.asked.size && !this.ready.length) return; while (this.asked.size || this.ready.length) { this.engine.finish(); this.fetch(eye, 1e12); if (this.asked.size) await new Promise(r => setTimeout(r, 4)); } } this.engine.finish(); }

  // ---- walls to bump into and names to show
  // Outlines touching a square of the map, those of towers before that of the house they stand on.
  outlines(x, z, w) {
    const T = this.T, out = [], m = 90, c = v => Math.floor(v / CELL); for (let b = c(z - m - T.z0); b <= c(z + w + m - T.z0); b++) for (let a = c(x - m - T.x0); a <= c(x + w + m - T.x0); a++) for (const r of (a >= 0 && a < ACROSS && this.at.get(b * ACROSS + a)) || []) for (let i = this.runs[r][0]; i < this.runs[r][1]; i++) { const o = this.shape(i); for (const q of [...o.towers, o]) if (q.b[0] < x + w + 1 && q.b[2] > x - 1 && q.b[1] < z + w + 1 && q.b[3] > z - 1) out.push(q); } return out;
  }
  shape(i) {
    let o = this.shapes.get(i); if (o) return o; const T = this.T, W = T.tow, plan = (t, j, top) => { const [X, Z] = [T.x0 + t.o[j * 2] / 4, T.z0 + t.o[j * 2 + 1] / 4], p = [], b = [1e9, 1e9, -1e9, -1e9]; for (let s = t.start[j]; s < t.start[j + 1]; s++) { const x = X + t.p[s * 2] / 50, z = Z + t.p[s * 2 + 1] / 50; p.push([x, z]); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } return { p, b, top, town: i }; };
    o = plan(T, i, T.y[i * 3 + 1] / 50); o.towers = []; for (let [k, e] = towersAt(W, i); k < e; k++) o.towers.unshift(plan(W, k, T.y[i * 3 + 2] / 50 + W.top[k] / 25)); this.shapes.set(i, o); return o;
  }
  record(i) { const r = recordOf(this.T, i, this.ground), A = this.names, s = this.shops?.get(i); if (s) r.shops = s; const l = this.strings?.get(i); if (l) r.strings = l; this.mark?.(r); if (towersOf(r).length) r.h = r.tall; /* whoever points at it means the whole building */ r.name ??= A?.data.no.array[i] ? `${A.data.no.array[i]} ${A.names[A.data.st.array[i]]}` : ''; return r; } // names: addresses.bin, which arrives last
}
