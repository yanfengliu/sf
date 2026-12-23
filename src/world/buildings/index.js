import * as THREE from 'three';
import { houseMaterial } from './material.js';
import { Tiles, Pages, release } from '../../engine/batch.js';

// Houses at three levels of detail. The far level of every house sits in one buffer and is always there; nearer levels are built in a worker as you approach.
const NEAR = 62, MID = 170, KEEP = 1.14; // metres; a level is kept until you are 14% beyond its range, so it never flickers between two
const LAYOUT = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };
const named = g => ({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: g.idx });
const geometry = m => { const o = new THREE.BufferGeometry(), a = named(m); for (const [k, [, n, norm]] of Object.entries(LAYOUT)) o.setAttribute(k, new THREE.BufferAttribute(a[k], n, norm)); o.setIndex(new THREE.BufferAttribute(a.index, 1)); return o; };

export class Houses {
  constructor(engine, recs) {
    const n = this.n = recs.length; Object.assign(this, { engine, recs, mat: houseMaterial(engine), level: new Uint8Array(n).fill(2), plain: new Uint8Array(n).fill(1), ball: new Float32Array(n * 4), near: new Map(), asked: new Map(), ready: [], pages: null, zoom: 1 });
    recs.forEach((r, i) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const k = Math.cos(r.a), s = Math.sin(r.a); for (const [u, v] of r.ring) { const x = r.o[0] + u * k + v * s, z = r.o[1] - u * s + v * k; a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } this.ball.set([(a + c) / 2, r.y + r.h / 2, (b + d) / 2, Math.hypot(c - a, d - b, r.h + 4) / 2 + 1], i * 4); });
  }
  // The far level of every house, off the main thread.
  load() {
    return new Promise((ok, no) => { const w = this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onerror = e => no(new Error('house worker: ' + e.message)); w.onmessage = ({ data }) => { if (data.all) { this.far(data.all); ok(this); } else { this.asked.delete(data.i); this.ready.push(data); } }; w.postMessage({ recs: this.recs, all: 2 }); });
  }
  far(m) { const g = geometry(m); new Tiles(this.engine, this.mat, { geo: g, start: m.start, count: m.count }, this.ball, { show: this.plain, name: 'houses-far' }); release(g); this.pages = new Pages(this.engine, this.mat, LAYOUT, { verts: 1 << 18, name: 'houses-near' }); }
  want(i, eye) { const q = i * 4, b = this.ball, d = Math.hypot(b[q] - eye.x, b[q + 1] - eye.y, b[q + 2] - eye.z) - b[q + 3] * 0.8, cur = this.level[i], z = this.zoom; return d < NEAR * z * (cur === 0 ? KEEP : 1) ? 0 : d < MID * z * (cur < 2 ? KEEP : 1) ? 1 : 2; }
  put(i, lod, g) { this.drop(i); if (lod === 2) return; this.near.set(i, this.pages.put(named(g), g.pos.length / 3, this.ball.subarray(i * 4, i * 4 + 4))); this.level[i] = lod; this.plain[i] = 0; }
  drop(i) { const h = this.near.get(i); if (h) { this.pages.drop(h); this.near.delete(i); } this.level[i] = 2; this.plain[i] = 1; }
  // Called every frame. A few uploads at a time keeps motion smooth.
  update(eye, zoom = 1) {
    this.zoom = zoom;
    for (let k = 0; k < 2 && this.ready.length; k++) { const { i, lod, g } = this.ready.shift(); if (this.want(i, eye) === lod) this.put(i, lod, g); } if ((this.tick = (this.tick || 0) + 1) % 6) return;
    const todo = []; for (let i = 0; i < this.n; i++) { const w = this.want(i, eye); if (w === this.level[i]) continue; if (w === 2) { this.drop(i); continue; } if (!this.asked.has(i)) { const q = i * 4; todo.push([w * 1e4 + Math.hypot(this.ball[q] - eye.x, this.ball[q + 2] - eye.z), i, w]); } }
    todo.sort((a, b) => a[0] - b[0]); for (const [, i, lod] of todo) { if (this.asked.size > 10) break; this.asked.set(i, lod); this.worker.postMessage({ i, lod }); }
  }
  // Everything the view needs, right now. Used for still captures.
  async settle(eye, zoom = 1) { this.zoom = zoom; const { build } = await import('./house.js'); for (let i = 0; i < this.n; i++) { const w = this.want(i, eye); if (w !== this.level[i]) this.put(i, w, w < 2 ? build(this.recs[i], w) : null); } }
}
