// The shapes of everything people hold, in one buffer. Each is built when somebody first has it in hand: the plain one then, the fine one once a lens is near enough for it (NEAR). Nobody pays for a pan that nobody stirs.
//   const S = new Shelf()      S.want(k, far)      k: number of a thing (S.num[id]), far: metres as seen through the lens
// Whoever draws with them (kit.js, ../../../life/dishes.js) shares geo, num, start, count and reach: these stay the same objects while they fill. Part 2 k is the fine shape of thing k, 2 k + 1 the plain one; a part without triangles is not built yet. geo.shelf leads back here.
import * as THREE from 'three'; import { GOODS, PAINT } from './goods.js';
const LAYOUT = [['position', Float32Array, 3, false], ['normal', Int8Array, 4, true], ['aCol', Uint8Array, 4, true], ['aKind', Uint8Array, 4, true]], FIRST = [4096, 16384], { max, round, sqrt, hypot } = Math;
export const NEAR = 7.5; // a little further than anybody draws the fine shape
export class Shelf {
  constructor(goods = GOODS) { this.make = Object.values(goods); const n = this.make.length; this.num = Object.fromEntries(Object.keys(goods).map((id, i) => [id, i])); this.start = new Uint32Array(n * 2); this.count = new Uint32Array(n * 2); this.reach = new Float32Array(n); this.nv = this.ni = 0; this.geo = new THREE.BufferGeometry(); this.geo.shelf = this; this.room(0, 0); }
  want(k, far) { const { count } = this; if (!count[k * 2 + 1]) this.build(k, 1); if (far < NEAR && !count[k * 2]) this.build(k, 0); }
  // Space for v more corners and i more numbers of the index. What is too small is replaced by something twice as large, and its place on the graphics card given back.
  room(v, i) {
    const g = this.geo, v0 = g.attributes.position?.count ?? 0, i0 = g.index?.count ?? 0, more = (old, first, need) => { let n = old || first; while (n < need) n *= 2; return n; }, v1 = more(v0, FIRST[0], this.nv + v), i1 = more(i0, FIRST[1], this.ni + i); if (v1 === v0 && i1 === i0) return; if (v0) g.dispose();
    const grown = (a, Kind, n) => { const b = new Kind(n); if (a) b.set(a.array); return b; }; for (const [name, Kind, size, norm] of LAYOUT) g.setAttribute(name, new THREE.BufferAttribute(grown(g.attributes[name], Kind, v1 * size), size, norm)); g.setIndex(new THREE.BufferAttribute(grown(g.index, Uint32Array, i1), 1));
  }
  build(k, plain) {
    const s = this.make[k](!plain), own = s.own, n = s.M.length, m = s.T.length; this.room(n, m); const { nv, ni, geo: g } = this, a = g.attributes, P = a.position.array, N = a.normal.array, C = a.aCol.array, A = a.aKind.array, X = g.index.array; let r = this.reach[k];
    for (let v = 0; v < n; v++) { const w = PAINT[s.M[v]], p = v * 3, q = (nv + v) * 3, o = (nv + v) * 4, x = s.P[p], y = s.P[p + 1], z = s.P[p + 2]; P[q] = x; P[q + 1] = y; P[q + 2] = z; r = max(r, hypot(x, y, z)); for (let c = 0; c < 3; c++) { N[o + c] = round(s.N[p + c] * 127); C[o + c] = round((own ? own[p + c] : sqrt(w.c[c])) * 255); } /* own: three numbers for every corner in place of the colour, from 0 to 1 (a printed page: where on it) */ C[o + 3] = round(w.r * 255); A[o] = w.k ?? 0; A[o + 1] = round((w.m ?? 0) * 255); A[o + 2] = round((w.t ?? 0) * 255); A[o + 3] = w.n ?? 0; }
    for (let i = 0; i < m; i++) X[ni + i] = s.T[i] + nv; for (const [name, , size] of LAYOUT) { a[name].addUpdateRange(nv * size, n * size); a[name].needsUpdate = true; } g.index.addUpdateRange(ni, m); g.index.needsUpdate = true;
    const part = k * 2 + plain; this.start[part] = ni; this.count[part] = m; this.reach[k] = r; this.nv += n; this.ni += m;
  }
}
