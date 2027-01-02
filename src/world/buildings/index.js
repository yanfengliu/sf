import * as THREE from 'three';
import { houseMaterial } from './material.js';
import { Tiles, Pages, release, merge } from '../../engine/batch.js';
import { ASIDE, MID, KEEP, away, ballOf, level, shown, wise } from './near.js';
import { lettersReady } from './type/sheet.js';
import { unpack } from '../pack.js';
import { shopTable } from './shops.js';
import { Away, balls } from './parted.js';
import { doors } from './swing.js';
import { slimmed } from '../town/slices.js';

// Houses at three levels of detail. The far level of every house sits in one buffer and is always there; nearer levels are built by a few helpers as you approach.
const LAYOUT = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };
const named = g => ({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: g.idx });

export class Houses {
  // The helpers fetch the records themselves and begin at once. from: { x, z, y or h, zoom }, the place where the visit starts; view: what that visit sees first (shown() in near.js). Then the other houses around it stay simple until all() is called.
  // Three helpers: each has to warm up, and six of them took half as much processor time again for the same houses.
  constructor(from = null) {
    Object.assign(this, { near: new Map(), asked: new Map(), ready: [], pages: null, zoom: 1, tick: 0, away: new Away(), doors, view: from?.view ?? null }); const K = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2));
    this.workers = Array.from({ length: K }, (_, k) => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.jobs = 0; w.light = new Promise((ok, no) => { w.done = new Promise((ok2, no2) => { const bad = m => { const e = new Error('house helper: ' + m); no(e); no2(e); console.error(e.message); }; w.onerror = e => bad(e.message); w.onmessage = ({ data }) => { if (data.error) bad(data.error); else if (data.part !== undefined) ok(data); else if (data.done) ok2(); else if (data.numbers) this.numbers?.(data.numbers); else { if (this.asked.delete(data.i)) w.jobs--; this.ready.push(data); } }; }); w.done.catch(() => {}); }); w.light.catch(() => {}); w.postMessage({ part: k, of: K, from }); return w; });
  }
  // recs: the same records without those marked as gone.
  async build(engine, recs) {
    recs.forEach(slimmed); /* the helpers do the same with theirs */ const n = recs.length; Object.assign(this, { engine, recs, n, mat: houseMaterial(engine), level: new Uint8Array(n).fill(2), plain: new Uint8Array(n).fill(1), ball: new Float32Array(n * 4) }); recs.forEach((r, i) => this.ball.set(ballOf(r), i * 4));
    const letters = Promise.all([lettersReady(), shopTable(unpack).then(({ hero }) => { for (const [i, s] of hero) if (recs[i]) recs[i].shops = s; })]), parts = (await Promise.all(this.workers.map(w => w.light))).sort((a, b) => a.from - b.from).map(p => p.g);
    // Keep the helpers' arrays separate. The merge reserves one set of buffers and
    // fills them in order, including the houses behind the opening camera.
    const chunks = parts.map(p => {
      const g = new THREE.BufferGeometry(), a = named(p);
      for (const [k, [, size, norm]] of Object.entries(LAYOUT)) g.setAttribute(k, new THREE.BufferAttribute(a[k], size, norm));
      return g.setIndex(new THREE.BufferAttribute(a.index, 1));
    });
    const { geo: g, start: base, supply } = merge(chunks, engine), start = new Uint32Array(n), count = new Uint32Array(n), at = new Uint32Array(n + 1);
    let h = 0, v = 0;
    parts.forEach((p, i) => {
      for (let j = 0; j < p.start.length; j++) { start[h + j] = p.start[j] + base[i]; at[h + j] = p.at[j] + v; }
      count.set(p.count, h); h += p.start.length; v += p.pos.length / 3;
    });
    at[n] = v; this.column = { at, sd: g.attributes.aSd }; // where the numbers of the windows of house i lie on the card: from vertex at[i] to at[i + 1] (lives.js)
    if (supply) supply(new Uint8Array(parts.length).fill(1), false);
    else release(g);
    this.far = new Tiles(engine, this.mat, { geo: g, start, count }, this.ball, { show: this.plain, name: 'houses-far', blend: true });
    this.pages = new Pages(engine, this.mat, LAYOUT, { verts: 1 << 18, slots: 1024, name: 'houses-near' }); for (const w of this.workers) w.light = null; await letters; return this;
  }
  want(i, eye) {
    // Even a house keeping its current detail must fit within this reach.
    const q = i * 4, b = this.ball, x = b[q] - eye.x, z = b[q + 2] - eye.z, radius = b[q + 3];
    if (wise(eye)) return level(away(eye, b[q], b[q + 1], b[q + 2], radius * 0.8), this.zoom, this.level[i]);
    const reach = MID * this.zoom * KEEP + radius;
    if (Math.abs(x) > reach || Math.abs(z) > reach) return 2;
    return level(Math.hypot(x, b[q + 1] - eye.y, z) - radius * 0.8, this.zoom, this.level[i]);
  }
  // Levels dissolve into each other. Only two versions of a house share its pixels at a time, so the next change waits until the last one is over.
  busy(i) { const h = this.near.get(i); return this.far.busy(i) || (h && this.pages.busy(h)); }
  put(i, lod, g, parts, lives = false) { const old = this.near.get(i), h = this.pages.put(named(g), g.pos.length / 3, balls(this.ball.subarray(i * 4, i * 4 + 4)), parts); h.lives = lives; this.near.set(i, h); this.away.keep(this.pages, h, i); if (old) this.pages.drop(old); else this.far.turn(i, false); this.level[i] = lod; }
  drop(i) { const h = this.near.get(i); doors.gone('h' + i); if (h) { this.pages.drop(h); this.near.delete(i); this.far.turn(i, true); } this.level[i] = 2; }
  // A near house as it stands no longer counts: plan() asks for it again, and the new one dissolves into it.
  anew(i) { if (this.near.has(i)) this.level[i] = 3; }
  // Puts the next finished house in place. Returns the number of vertices sent.
  take(eye) { for (let k = 0; k < this.ready.length; k++) { const { i, lod, g, parts, doors: list, lives } = this.ready[k]; if (this.want(i, eye) !== lod || this.level[i] === lod) { this.ready.splice(k--, 1); continue; } if (this.busy(i)) continue; this.ready.splice(k, 1); this.put(i, lod, g, parts, lives); doors.come('h' + i, { home: i }, list); return g.pos.length / 3; } return 0; }
  // For the rooms behind the windows (../interiors/): dissolves the painted panes on side k (../interiors/sides.js) of house i away, or back. Answers false if the house does not stand in full yet.
  panes(i, k, away) { return this.away.turn(this.pages, this.near.get(i), i, k, away); }
  // What is missing, nearest first, to whichever helper has least to do.
  plan(eye, room) {
    const todo = []; for (let i = 0; i < this.n; i++) { const w = this.want(i, eye); if (w === this.level[i]) continue; if (w === 2) { if (!this.busy(i)) this.drop(i); continue; } if (!this.asked.has(i)) { const q = i * 4; if (this.view && !shown(this.view, this.ball[q], this.ball[q + 2], this.ball[q + 3] + ASIDE)) continue; todo.push([w * 1e4 + (wise(eye) ? away(eye, this.ball[q], this.ball[q + 1], this.ball[q + 2]) : Math.hypot(this.ball[q] - eye.x, this.ball[q + 2] - eye.z)), i, w]); } }
    todo.sort((a, b) => a[0] - b[0]); for (const [, i, lod] of todo) { if (this.asked.size >= room) break; let w = this.workers[0]; for (const v of this.workers) if (v.jobs < w.jobs) w = v; w.jobs++; this.asked.set(i, lod); w.postMessage({ i, lod }); }
  }
  // From now on whatever is near, on all sides.
  all() { this.view = null; }
  // Called every frame. A few uploads at a time keeps motion smooth.
  update(eye, zoom = 1) { doors.update(this.engine.first ? 1e9 : this.engine.dt || 0); this.zoom = zoom; let v = 0; while (v < 24000) { const n = this.take(eye); if (!n) break; v += n; } if (++this.tick % 6 === 0) this.plan(eye, 10); }
  // Everything the view needs, right now: for the first picture and for still captures.
  async settle(eye, zoom = 1) { this.zoom = zoom; doors.update(1e9); await Promise.all(this.workers.map(w => w.done)); const all = () => { do this.engine.finish(); while (this.take(eye)); }; for (let n = 0; n < 6; n++) { all(); this.plan(eye, 1e9); if (!this.asked.size) return; while (this.asked.size) { all(); if (this.asked.size) await new Promise(r => setTimeout(r, 4)); } all(); } }
}
