import * as THREE from 'three';
import { houseMaterial } from './material.js';
import { Tiles, Pages, release } from '../../engine/batch.js';
import { ballOf, level } from './near.js';

// Houses at three levels of detail. The far level of every house sits in one buffer and is always there; nearer levels are built by a few helpers as you approach.
const LAYOUT = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };
const named = g => ({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: g.idx });

export class Houses {
  // The helpers fetch the records themselves and begin at once. from: { x, z, y or h, zoom }, the place where the visit starts.
  constructor(from = null) {
    Object.assign(this, { near: new Map(), asked: new Map(), ready: [], pages: null, zoom: 1, tick: 0 }); const K = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2));
    this.workers = Array.from({ length: K }, (_, k) => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.jobs = 0; w.light = new Promise((ok, no) => { w.done = new Promise((ok2, no2) => { const bad = m => { const e = new Error('house helper: ' + m); no(e); no2(e); console.error(e.message); }; w.onerror = e => bad(e.message); w.onmessage = ({ data }) => { if (data.error) bad(data.error); else if (data.part !== undefined) ok(data); else if (data.done) ok2(); else { if (this.asked.delete(data.i)) w.jobs--; this.ready.push(data); } }; }); w.done.catch(() => {}); }); w.light.catch(() => {}); w.postMessage({ part: k, of: K, from }); return w; });
  }
  // recs: the same records without those marked as gone.
  async build(engine, recs) {
    const n = recs.length; Object.assign(this, { engine, recs, n, mat: houseMaterial(engine), level: new Uint8Array(n).fill(2), plain: new Uint8Array(n).fill(1), ball: new Float32Array(n * 4) }); recs.forEach((r, i) => this.ball.set(ballOf(r), i * 4));
    const parts = (await Promise.all(this.workers.map(w => w.light))).sort((a, b) => a.from - b.from).map(p => p.g), sum = k => parts.reduce((a, p) => a + p[k].length, 0), all = k => { const o = new parts[0][k].constructor(sum(k)); let i = 0; for (const p of parts) { o.set(p[k], i); i += p[k].length; } return o; };
    const g = new THREE.BufferGeometry(), a = named({ pos: all('pos'), nor: all('nor'), col: all('col'), uv: all('uv'), sd: all('sd'), idx: all('idx') }), start = all('start'), count = all('count'); let v = 0, i = 0, h = 0; for (const p of parts) { if (v) { for (let j = i; j < i + p.idx.length; j++) a.index[j] += v; for (let j = h; j < h + p.start.length; j++) start[j] += i; } v += p.pos.length / 3; i += p.idx.length; h += p.start.length; }
    for (const [k, [, m, norm]] of Object.entries(LAYOUT)) g.setAttribute(k, new THREE.BufferAttribute(a[k], m, norm)); g.setIndex(new THREE.BufferAttribute(a.index, 1)); new Tiles(engine, this.mat, { geo: g, start, count }, this.ball, { show: this.plain, name: 'houses-far' }); release(g); this.pages = new Pages(engine, this.mat, LAYOUT, { verts: 1 << 18, name: 'houses-near' }); for (const w of this.workers) w.light = null; return this;
  }
  want(i, eye) { const q = i * 4, b = this.ball; return level(Math.hypot(b[q] - eye.x, b[q + 1] - eye.y, b[q + 2] - eye.z) - b[q + 3] * 0.8, this.zoom, this.level[i]); }
  put(i, lod, g) { this.drop(i); if (lod === 2) return; this.near.set(i, this.pages.put(named(g), g.pos.length / 3, this.ball.subarray(i * 4, i * 4 + 4))); this.level[i] = lod; this.plain[i] = 0; }
  drop(i) { const h = this.near.get(i); if (h) { this.pages.drop(h); this.near.delete(i); } this.level[i] = 2; this.plain[i] = 1; }
  take(eye) { const { i, lod, g } = this.ready.shift(); if (this.want(i, eye) === lod && this.level[i] !== lod) this.put(i, lod, g); }
  // What is missing, nearest first, to whichever helper has least to do.
  plan(eye, room) {
    const todo = []; for (let i = 0; i < this.n; i++) { const w = this.want(i, eye); if (w === this.level[i]) continue; if (w === 2) { this.drop(i); continue; } if (!this.asked.has(i)) { const q = i * 4; todo.push([w * 1e4 + Math.hypot(this.ball[q] - eye.x, this.ball[q + 2] - eye.z), i, w]); } }
    todo.sort((a, b) => a[0] - b[0]); for (const [, i, lod] of todo) { if (this.asked.size >= room) break; let w = this.workers[0]; for (const v of this.workers) if (v.jobs < w.jobs) w = v; w.jobs++; this.asked.set(i, lod); w.postMessage({ i, lod }); }
  }
  // Called every frame. A few uploads at a time keeps motion smooth.
  update(eye, zoom = 1) { this.zoom = zoom; for (let k = 0; k < 2 && this.ready.length; k++) this.take(eye); if (++this.tick % 6 === 0) this.plan(eye, 10); }
  // Everything the view needs, right now: for the first picture and for still captures.
  async settle(eye, zoom = 1) { this.zoom = zoom; await Promise.all(this.workers.map(w => w.done)); for (let n = 0; n < 6; n++) { while (this.ready.length) this.take(eye); this.plan(eye, 1e9); if (!this.asked.size) return; while (this.asked.size || this.ready.length) { while (this.ready.length) this.take(eye); if (this.asked.size) await new Promise(r => setTimeout(r, 4)); } } }
}
