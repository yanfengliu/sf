// The shapes of everything people hold, in one buffer. Each is made when somebody is about to have it in hand: the plain one then, the fine one once a lens comes near (AHEAD). Nobody pays for a pan that nobody stirs, and no picture waits for one: a helper makes them (shelf.worker.js), asked in good time (index.js prepare, solve.js pose), and here they are only laid into the buffer.
//   const S = new Shelf()      S.want(k, far, now)      k: number of a thing (S.num[id]), far: metres as seen through the lens, now: a picture of a film wants it at once
//   S.has[k]                   1: the plain shape is there, 2: the fine one too                     S.hurry: until this moment (performance.now()) all are made at once, set by whoever waits for a still
// Whoever draws with them (kit.js, ../../../life/dishes.js) shares geo, num, start, count and reach: these stay the same objects while they fill. Part 2 k is the fine shape of thing k, 2 k + 1 the plain one; until the fine one is there its part shows the plain one, and a part without triangles is not made yet. geo.shelf leads back here.
import * as THREE from 'three'; import { GOODS } from './goods.js'; import { pack } from './pack.js';
const LAYOUT = [['position', Float32Array, 3, false], ['normal', Int8Array, 4, true], ['aCol', Uint8Array, 4, true], ['aKind', Uint8Array, 4, true]], FIRST = [4096, 16384], { max } = Math;
export const NEAR = 7.5, AHEAD = 12; // a little further than anybody draws the fine shape; from where on it is asked for in good time
const LATE = 5000, REST = 60000; // a helper that has said nothing for five seconds is given up; one without work ends after a minute
export class Shelf {
  constructor(goods = GOODS) { this.make = Object.values(goods); const n = this.make.length; this.num = Object.fromEntries(Object.keys(goods).map((id, i) => [id, i])); this.start = new Uint32Array(n * 2); this.count = new Uint32Array(n * 2); this.reach = new Float32Array(n); this.has = new Uint8Array(n); this.asked = new Map(); this.hurry = this.last = 0; this.lost = typeof Worker === 'undefined' ? 2 : 0; this.nv = this.ni = 0; this.geo = new THREE.BufferGeometry(); this.geo.shelf = this; this.room(0, 0); } // lost: 1 the helper is given up, 2 there are none here
  want(k, far, now = false) { if (!this.has[k]) this.get(k * 2 + 1, now); if (far < (now ? NEAR : AHEAD) && this.has[k] < 2) this.get(k * 2, now); }
  get(part, now) {
    const t = performance.now(), due = this.asked.get(part), here = () => this.lay(part, pack(this.make[part >> 1](!(part & 1))));
    if (now || this.lost > 1 || t < this.hurry) here(); else if (this.lost) { if (t - this.last > 12) { here(); this.last = performance.now(); } } /* one in a picture */ else if (due === undefined) { this.asked.set(part, t); this.helper().postMessage(part); } else if (t - due > LATE) this.fail('no answer');
  }
  helper() { clearTimeout(this.rest); if (this.w) return this.w; const w = this.w = new Worker(new URL('./shelf.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: [part, o, wrong] }) => { if (this.w !== w) return; if (!o) return this.fail(wrong); this.asked.delete(part); this.lay(part, o); if (!this.asked.size) this.rest = setTimeout(() => this.end(), REST); }; w.onerror = e => { if (this.w === w) this.fail(e.message || 'it did not load'); }; return w; }
  end() { clearTimeout(this.rest); this.w?.terminate(); this.w = null; }
  fail(why) { console.error('[sf] shelf.worker.js', why); this.end(); this.asked.clear(); this.lost = 1; }
  // Space for v more corners and i more numbers of the index. What is too small is replaced by something twice as large, and its place on the graphics card given back.
  room(v, i) {
    const g = this.geo, v0 = g.attributes.position?.count ?? 0, i0 = g.index?.count ?? 0, more = (old, first, need) => { let n = old || first; while (n < need) n *= 2; return n; }, v1 = more(v0, FIRST[0], this.nv + v), i1 = more(i0, FIRST[1], this.ni + i); if (v1 === v0 && i1 === i0) return; if (v0) g.dispose();
    const grown = (a, Kind, n) => { const b = new Kind(n); if (a) b.set(a.array); return b; }; for (const [name, Kind, size, norm] of LAYOUT) g.setAttribute(name, new THREE.BufferAttribute(grown(g.attributes[name], Kind, v1 * size), size, norm)); g.setIndex(new THREE.BufferAttribute(grown(g.index, Uint32Array, i1), 1));
  }
  // Lays a finished shape into the buffer.
  lay(part, { P, N, C, A, T, r }) {
    const k = part >> 1, plain = part & 1; if (this.has[k] >= 2 - plain) return; const n = P.length / 3, m = T.length; this.room(n, m); const { nv, ni, geo: g } = this, a = g.attributes, X = g.index.array; [P, N, C, A].forEach((from, i) => { const [name, , size] = LAYOUT[i]; a[name].array.set(from, nv * size); a[name].addUpdateRange(nv * size, n * size); a[name].needsUpdate = true; });
    for (let i = 0; i < m; i++) X[ni + i] = T[i] + nv; g.index.addUpdateRange(ni, m); g.index.needsUpdate = true; for (const q of plain ? [part - 1, part] : [part]) { this.start[q] = ni; this.count[q] = m; } this.has[k] = 2 - plain; this.reach[k] = max(this.reach[k], r); this.nv += n; this.ni += m;
  }
}
