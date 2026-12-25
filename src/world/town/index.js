import * as THREE from 'three';
import { ACROSS, CELL, SECTIONS, centre, join, part, recordOf, sampler, towersAt } from './record.js';
import { town, townMaterial } from './material.js';
import { houseMaterial } from '../buildings/material.js';
import { Tiles, Pages, dataTexture, release, spend } from '../../engine/batch.js';
import { marker } from '../regions.js';
import { unpack } from '../pack.js';
import { shopTable } from '../buildings/shops.js';
import { Away, balls } from '../buildings/parted.js';
import { doors } from '../buildings/swing.js';
import { towersOf } from '../buildings/towers.js';

// The rest of San Francisco: 150,000 houses. From afar each is a handful of walls with its front drawn by the shader; around the camera whole blocks are built in full by a few workers,
// with the same generator as the detailed streets, and the nearest houses down to their door handles.
const NEAR = 62, MID = 170, BLOCK = 560, KEEP = 1.10;
const LAYOUT = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };
const named = g => ({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: g.idx });

export class Town {
  // The workers fetch and unpack the houses themselves and begin with the light version of the whole city, so make them early.
  constructor() { Object.assign(this, { zoom: 1, held: new Map(), asked: new Map(), ready: [], at: new Map(), shapes: new Map(), names: null, away: new Away(), doors }); const K = this.K = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2)); this.workers = Array.from({ length: K }, (_, k) => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.jobs = 0; w.first = new Promise((ok, no) => { w.onerror = e => no(new Error('town worker: ' + e.message)); w.onmessage = ({ data }) => data.trouble ? console.error('[houses]', data.trouble) : data.error ? no(new Error('town worker: ' + data.error)) : ok(data); }); w.first.catch(() => {}); const cut = q => Math.floor(SECTIONS * q / K); w.postMessage({ sections: Array.from({ length: cut(k + 1) - cut(k) }, (_, j) => cut(k) + j) }); return w; }); }
  // grid: heights of the ground.
  async build(engine, grid) {
    this.engine = engine; this.ground = sampler(grid); marker().then(f => { this.mark = f; }); const names = shopTable(unpack).then(t => { this.shops = t.city; this.strings = t.strings; }), parts = await Promise.all(this.workers.map(w => w.first)); await names; const T = this.T = join(parts.map(p => p.T)), runs = this.runs = parts.flatMap(p => p.runs); parts.flatMap(p => p.cells).forEach((k, r) => { if (!this.at.has(k)) this.at.set(k, []); this.at.get(k).push(r); });
    let nq = 0, ni = 0; for (const p of parts) { nq += p.quads.length / 4; ni += p.idx.length; } const Q = new Uint32Array(4096 * Math.ceil(nq / 4096) * 4), H = new Uint32Array(5120 * Math.ceil((T.n + (T.tow?.n ?? 0)) / 1024) * 4) /* 20 words for every house, then for every tower */, I = new Uint32Array(ni), start = new Uint32Array(runs.length), count = new Uint32Array(runs.length), ball = this.ball = new Float32Array(runs.length * 4); let q = 0, i = 0, r = 0, h = 0;
    for (const p of parts) { Q.set(p.quads, q * 4); const own = p.T.n * 20; H.set(p.homes.subarray(0, own), h); h += own; if (p.T.tow) H.set(p.homes.subarray(own), p.T.tow.first * 20); const v = q * 4; for (let j = 0; j < p.idx.length; j++) I[i + j] = p.idx[j] + v; for (let j = 0; j < p.start.length; j++) { start[r + j] = p.start[j] + i; count[r + j] = p.count[j]; } ball.set(p.ball, r * 4); q += p.quads.length / 4; i += p.idx.length; r += p.start.length; }
    // Where a tower has uprights closer than 2.6 m, its block turns to the far version sooner: real uprights as thin as a pixel jump from frame to frame, the far version fades them to their mean (material.js). See H[o + 15] in massing.js.
    this.fine = new Float32Array(runs.length).fill(1); runs.forEach(([a, b], k) => { const see = r => { const w = H[r * 20 + 15]; if (!(w >>> 31) && w & 2047) this.fine[k] = Math.max(0.36, Math.min(this.fine[k], (w & 2047) / 52)); }; for (let i = a; i < b; i++) { see(i); for (let [j, e] = towersAt(T.tow, i); j < e; j++) see(T.tow.first + j); } });
    const tex = (a, w) => spend(dataTexture(a, w, a.length / 4 / w, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI')); town.tQuad.value = tex(Q, 4096); town.tHome.value = tex(H, 5120);
    const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(I, 1)); this.show = new Uint8Array(runs.length).fill(1); this.far = new Tiles(this.engine, townMaterial(), { geo: g, start, count }, ball, { show: this.show, name: 'town', blend: true }); release(g); this.pages = new Pages(this.engine, houseMaterial(this.engine), LAYOUT, { verts: 1 << 19, slots: 4096, name: 'town-near' }); for (let k = 0; k < 3; k++) this.pages.page(); /* room set aside now, so that the first walk does not stall */ this.pieces = nq; this.triangles = ni / 3;
    for (const w of this.workers) { w.first = null; w.onerror = e => console.error('town worker', e.message); w.onmessage = ({ data }) => { if (data.trouble) { console.error('[houses]', data.trouble); return; } w.jobs--; this.ready.push(data); }; } return this;
  }
  gap(k, eye) { const q = k * 4, b = this.ball; return Math.hypot(b[q] - eye.x, b[q + 1] - eye.y, b[q + 2] - eye.z) - b[q + 3]; }

  // ---- in full around the camera: blocks within BLOCK metres, single houses nearer still
  want(q, j, eye) { const b = q.ball, o = j * 4, z = this.zoom, d = Math.hypot(b[o] - eye.x, b[o + 1] - eye.y, b[o + 2] - eye.z) - b[o + 3] * 0.8, cur = q.lod[j]; return d < NEAR * z * (cur === 0 ? KEEP : 1) ? 0 : d < MID * z * (cur < 2 ? KEEP : 1) ? 1 : 2; }
  wide(k) { return BLOCK * this.fine[k] * this.zoom * (this.held.has(k) ? KEEP : 1); }
  send(key, job, msg) { let w = this.workers[0]; for (const v of this.workers) if (v.jobs < w.jobs) w = v; w.jobs++; this.asked.set(key, job); w.postMessage(msg, Object.values(msg.T).filter(ArrayBuffer.isView).map(a => a.buffer)); }
  // What is missing, nearest first.
  plan(eye, room) {
    const todo = [], z = this.zoom; for (const k of [...this.held.keys()]) if (this.gap(k, eye) > this.wide(k)) this.leave(k);
    for (let k = 0, n = this.runs.length; k < n; k++) { const g = this.gap(k, eye); if (g < BLOCK * this.fine[k] * z && !this.held.has(k) && !this.asked.has(k)) todo.push([g, k, -1, 2]); }
    for (const q of this.held.values()) { const far = this.gap(q.k, eye) > MID * z * KEEP; if (far && !q.near.size) continue; for (let j = 0; j < q.house.length; j++) { const w = far ? 2 : this.want(q, j, eye); if (w === q.lod[j]) continue; if (w === 2) this.plain(q, j); else if (!this.asked.has(-1 - q.house[j])) todo.push([Math.hypot(q.ball[j * 4] - eye.x, q.ball[j * 4 + 2] - eye.z), q.k, j, w]); } }
    todo.sort((a, b) => a[0] - b[0]); for (const [, k, j, lod] of todo) { if (this.asked.size >= room) break; if (j < 0) this.send(k, k, { cell: k, T: part(this.T, ...this.runs[k]) }); else { const i = this.held.get(k).house[j]; this.send(-1 - i, [k, j], { house: i, lod, T: part(this.T, i, i + 1) }); } }
  }
  // A finished piece. Returns how many vertices went to the graphics card, or -1 if it has to wait: only two versions of a house may share its pixels while they dissolve into each other.
  take(d, eye) {
    if (d.error) { console.error('town worker', d.error); return 0; }
    const g = d.g, nv = g.pos.length / 3; if (d.cell !== undefined) { if (this.far.busy(d.cell)) return -1; this.asked.delete(d.cell); if (this.gap(d.cell, eye) > this.wide(d.cell) * KEEP) return 0; this.enter(d.cell, g); return nv; }
    const key = -1 - d.house, [k, j] = this.asked.get(key), q = this.held.get(k); if (q && this.busy(q, j)) return -1; this.asked.delete(key); if (!q || this.want(q, j, eye) !== d.lod) return 0; const old = q.near.get(j), h = this.pages.put(named(g), nv, balls(q.ball.subarray(j * 4, j * 4 + 4)), d.parts); q.near.set(j, h); this.away.keep(this.pages, h, d.house); doors.come('t' + d.house, { town: d.house }, d.doors); if (old) this.pages.drop(old); else this.pages.show(q.h, j, false); q.lod[j] = d.lod; return nv;
  }
  // Is house j of a block still dissolving into another version?
  busy(q, j) { const h = q.near.get(j); return h ? this.pages.busy(h) : this.pages.busy(q.h, j); }
  enter(k, g) { const n = g.house.length, ball = new Float32Array(n * 4); g.house.forEach((i, j) => ball.set(this.ballOf(i), j * 4)); this.held.set(k, { k, house: g.house, ball, lod: new Uint8Array(n).fill(2), near: new Map(), h: n ? this.pages.put(named(g), g.pos.length / 3, ball, g) : null }); this.far.turn(k, false); }
  leave(k) { const q = this.held.get(k); if (this.far.busy(k) || q.house.length && q.lod.some((_, j) => this.busy(q, j))) return; for (const [j, h] of q.near) { this.pages.drop(h); doors.gone('t' + q.house[j]); } if (q.h) this.pages.drop(q.h); this.held.delete(k); this.far.turn(k, true); }
  plain(q, j) { if (this.busy(q, j)) return; const h = q.near.get(j); if (h) { this.pages.drop(h); q.near.delete(j); doors.gone('t' + q.house[j]); this.pages.show(q.h, j, true); } q.lod[j] = 2; }
  // For the rooms behind the windows (../interiors/): dissolves the painted panes on side k (../interiors/sides.js) of house i away, or back. Answers false if the house does not stand in full yet.
  panes(i, k, away) { let a = 0, b = this.runs.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.runs[m][0] <= i) a = m; else b = m - 1; } return this.away.turn(this.pages, this.held.get(a)?.near.get(i - this.runs[a][0]), i, k, away); }
  ballOf(i) { const T = this.T, [X, Z] = centre(T, i); let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let s = T.start[i]; s < T.start[i + 1]; s++) { const x = T.p[s * 2] / 50, z = T.p[s * 2 + 1] / 50; a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } for (const q of this.strings?.get(i) ?? []) { a = Math.min(a, q.b[0]); b = Math.min(b, q.b[2]); c = Math.max(c, q.b[0]); d = Math.max(d, q.b[2]); } /* lanterns over the street */ const y0 = T.y[i * 3 + 2] / 50; let y1 = T.y[i * 3 + 1] / 50; for (let [k, e] = towersAt(T.tow, i); k < e; k++) y1 = Math.max(y1, y0 + T.tow.top[k] / 25); return [X + (a + c) / 2, (y0 + y1) / 2, Z + (b + d) / 2, Math.hypot(c - a, d - b, y1 - y0 + 6) / 2 + 1]; }
  // Every frame. At most one block, or a few houses, are sent to the graphics card at a time.
  update(eye, zoom = 1) { this.zoom = zoom; this.fetch(eye, 24000); if ((this.tick = (this.tick || 0) + 1) % 6 === 0) this.plan(eye, this.K * 2 + 2); }
  // Takes finished pieces in the order in which they came, up to so many vertices.
  fetch(eye, room) { let v = 0; const R = this.ready; for (let i = 0; i < R.length && v < room;) { const n = this.take(R[i], eye); if (n < 0) i++; else { R.splice(i, 1); v += n; } } }
  // The blocks around the place where the visit starts, while the rest of the page is still being put together.
  begin(eye, zoom = 1) { this.zoom = zoom; this.plan(eye, 1e9); }
  // All of it, right now. For still pictures.
  async settle(eye, zoom = 1) { this.zoom = zoom; for (let n = 0; n < 8; n++) { this.engine.finish(); this.plan(eye, 1e9); if (!this.asked.size && !this.ready.length) return; while (this.asked.size || this.ready.length) { this.engine.finish(); this.fetch(eye, 1e12); if (this.asked.size) await new Promise(r => setTimeout(r, 4)); } } this.engine.finish(); }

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
