// Thousands of small plants. Copies are sorted into square cells once; a cell that is wholly in view and wholly at one level goes onto the list in one step, and near cells go first so that what they hide costs nothing.
// Everything planted in one go shares its buffers, so each material is one grouped call per pass (see engine/batch.js).
import * as THREE from 'three';
import { aim, sees, merge, release, Group, CopyData } from '../../../engine/batch.js';
export { aim };

export function share(geo) { if (geo.boundingSphere) geo.computeBoundingSphere = () => {}; return geo; }
// The square a finer shadow cascade already covers, with room for wide penumbras: 1 inside it, 0 across its edge, -1 outside.
const inner = { on: false, x: 0, y: 0, z: 0, m: null, R: 0 }; export const within = (cam, R) => { inner.on = !!cam; if (cam) { inner.x = cam.position.x; inner.y = cam.position.y; inner.z = cam.position.z; inner.m = cam.matrixWorld.elements; inner.R = R; } };
const covered = (x, y, z, r) => { const m = inner.m, dx = x - inner.x, dy = y - inner.y, dz = z - inner.z, e = Math.max(Math.abs(dx * m[0] + dy * m[1] + dz * m[2]), Math.abs(dx * m[4] + dy * m[5] + dz * m[6])); return e + r < inner.R ? 1 : e - r > inner.R ? -1 : 0; };
const _c = new THREE.Vector3();

export class GardenSet {
  static force = null; // draw everything at one level, to compare them
  // casts: how many shadow cascades, from the finest on, the plants cast into. stay: they are there as far as so many times their radius, because a bed without them would be bare earth from afar.
  constructor(lods, items, { cell = 7, fade = 0.12, shadowBias = 1, shadowFar = 900, casts = 0, stay = 0 } = {}) {
    const key = it => { const e = it.m.elements; return Math.floor(e[12] / cell) * 73856093 ^ Math.floor(e[14] / cell) * 19349663; }, sorted = this.items = items.map(it => [key(it), it]).sort((a, b) => a[0] - b[0]).map(x => x[1]), n = this.n = items.length, g = lods[0].geo; if (!g.boundingSphere) g.computeBoundingSphere(); const { center, radius } = g.boundingSphere, c = this.c = new Float32Array(n * 4);
    Object.assign(this, { lods, fade, shadowBias, shadowFar, reach: casts, F: lods.map(l => l.far), tris: lods.map(l => l.geo.index.count / 3) }); if (stay) this.F[this.F.length - 1] = Math.max(this.F.at(-1), Math.min(4000, radius * stay)); this.far = this.F.at(-1); sorted.forEach((it, i) => { const e = it.m.elements; _c.copy(center).applyMatrix4(it.m); c.set([_c.x, _c.y, _c.z, radius * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]))], i * 4); });
    this.cells = []; let last = null; sorted.forEach((it, i) => { const k = key(it); if (k !== last) { this.cells.push({ a: i, b: i, box: new THREE.Box3() }); last = k; } const q = this.cells.at(-1), r = c[i * 4 + 3], p = new THREE.Vector3(c[i * 4], c[i * 4 + 1], c[i * 4 + 2]); q.b = i + 1; q.box.expandByPoint(p.clone().addScalar(r)); q.box.expandByPoint(p.addScalar(-r)); });
    for (const q of this.cells) { const s = q.box.getBoundingSphere(new THREE.Sphere()); q.x = s.center.x; q.y = s.center.y; q.z = s.center.z; q.r = s.radius; q.d = 0; q.in = 0; q.cut = false; } this.order = this.cells.slice();
  }
  // Fill one pass of group G. to: which part draws each level, -1 for none. least: nothing is drawn finer than it would be at this distance.
  fill(G, to, eye, bias, max, least, main) {
    const { c, F, tris, order, cells, base } = this, nl = F.length, force = GardenSet.force, inn = inner.on; let n = 0;
    for (let i = 0; i < cells.length; i++) { const q = cells[i], dx = q.x - eye.x, dy = q.y - eye.y, dz = q.z - eye.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - q.r; if (d * bias > max) continue; const v = sees(q.x, q.y, q.z, q.r); if (v < 0) continue; const k = inn ? covered(q.x, q.y, q.z, q.r) : -1; if (k > 0) continue; q.d = d; q.in = v; q.cut = k === 0; order[n++] = q; }
    if (main && n > 1) for (let i = 1; i < n; i++) { const q = order[i]; let j = i - 1; while (j >= 0 && order[j].d > q.d) { order[j + 1] = order[j]; j--; } order[j + 1] = q; }
    for (let k = 0; k < n; k++) {
      const q = order[k]; let l = 0; if (force === null) { const lo = Math.max(least, q.d * bias); while (l < nl && lo > F[l]) l++; if (l >= nl) continue; } else l = Math.min(force, nl - 1);
      if (!q.cut && (q.in || tris[l] < 400) && (force !== null || Math.max(least, (q.d + 2 * q.r) * bias) < F[l] * (main ? 1 - this.fade : 1))) { if (to[l] >= 0) G.run(to[l], base + q.a, base + q.b); continue; }
      for (let i = q.a; i < q.b; i++) {
        const x = c[i * 4], y = c[i * 4 + 1], z = c[i * 4 + 2], r = c[i * 4 + 3], dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, e = Math.sqrt(dx * dx + dy * dy + dz * dz) * bias; if (e - r > max || r <= 0 || (!q.in && sees(x, y, z, r) < 0) || (q.cut && covered(x, y, z, r) > 0)) continue;
        const d = Math.max(least, e); let l = 0; if (force === null) { while (l < nl && d > F[l]) l++; if (l >= nl) continue; } else l = Math.min(force, nl - 1);
        const w = main && force === null ? (F[l] - d) / (F[l] * this.fade) : 1; if (w >= 1) { if (to[l] >= 0) G.put(to[l], base + i, 1); continue; } // w runs 1 -> 0 across the band in which two levels dissolve into each other
        const f = Math.max(0.001, w); if (to[l] >= 0) G.put(to[l], base + i, f); if (l + 1 < nl && to[l + 1] >= 0) G.put(to[l + 1], base + i, -f);
      }
    }
  }
}
// Sets planted in one go: one copy table for all, one group per material and pass.
export class Planting {
  constructor(engine, sets) {
    let n = 0; const bins = this.bins = new Map(); for (const s of sets) { s.base = n; n += s.n; const m = s.lods[0].mat; if (!bins.has(m)) bins.set(m, { sets: [], geos: new Map() }); const b = bins.get(m); b.sets.push(s); s.to = s.lods.map(l => { if (!b.geos.has(l.geo)) b.geos.set(l.geo, b.geos.size); return b.geos.get(l.geo); }); s.cast = s.lods.map((l, i) => { while (i < s.lods.length && s.lods[i].shadow === false) i++; return i < s.lods.length ? s.to[i] : -1; }); }
    const D = new CopyData(n); for (const s of sets) { s.items.forEach((it, i) => { D.set(s.base + i, it.m.elements, 0); D.tint(s.base + i, it.tint ?? [1, 1, 1], 0); }); s.items = null; }
    for (const [mat, b] of bins) { const M = merge([...b.geos.keys()]), own = { tCopy: D.uniform }, casts = Math.max(...b.sets.map(s => s.reach)); b.view = new Group(engine, engine.opaque, M.geo, mat.main, M, { uniforms: own, name: 'garden' }); b.casts = Array.from({ length: casts }, (_, i) => new Group(engine, engine.casters, M.geo, mat.shadow, M, { uniforms: own, name: 'garden-shadow' + i })); release(M.geo); }
  }
  main(cam) { for (const b of this.bins.values()) { b.view.begin(); for (const s of b.sets) s.fill(b.view, s.to, cam.position, 1, s.far, 0, true); b.view.end(); } }
  shadow(c, eye, least) { for (const b of this.bins.values()) { b.casts.forEach(g => { g.visible = false; }); const G = b.casts[c]; if (!G) continue; G.begin(); for (const s of b.sets) if (c < s.reach) s.fill(G, s.cast, eye, s.shadowBias, s.shadowFar, least, false); G.end(); } }
}
