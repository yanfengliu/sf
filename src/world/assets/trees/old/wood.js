// The wood of old pollards next to the lens. A hundred years of cutting make a shape no tube can have, so within some metres a mesh of its own takes over from the far bark (draw.js, level 0): built beside the page from the same tree (wood.worker.js), with a bark that is worked out at every place (wood.glsl.js).
// The two share their pixels where one goes over into the other, and each casts its own shade, so nothing jumps and nothing lies in the shade of the other. Leaves, twigs and the sway stay those of the forest.
// Nobody waits for it, and nobody who never comes near such a tree pays for it: it is asked for when the first one is NEAR, a film waits for it (engine.baking).
import * as THREE from 'three';
import { Group } from '../../../../engine/batch.js';
import { compiled } from '../../../../engine/common.js';
import { trickle } from '../../../../engine/trickle.js';
import { rng } from '../util.js';
import { BARK_V } from '../shaders.js';
import { OLD_F, OLD_S } from './wood.glsl.js';

export const NEAR = 120; // metres from an old tree at which its wood is asked for
const LIVE = { size: 0.019, reach: 6.5 }, FILM = { size: 0.0085, reach: 15 }; // width of a cube of the mesh, metres; up to which distance from the trunk it is drawn
const grain = () => { const n = 32, a = new Uint8Array(n * n * n * 4), r = rng(4711); for (let i = 0; i < a.length; i++) a[i] = Math.floor(r() * 256); const t = new THREE.Data3DTexture(a, n, n, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 4; t.needsUpdate = true; return t; };

export class OldWood {
  constructor(lib) { const e = this.engine = lib.engine; this.lib = lib; this.kinds = lib.models.filter(m => m.S.old); this.woods = []; this.eye = new THREE.Vector3(); this.mat = lib.many({ name: 'tree-old', vert: BARK_V, frag: OLD_F, shadowFrag: OLD_S, uniforms: { ...lib.U, tGrain: { value: grain() } } }); this.warm = compiled(e.r, this.mat.main, this.mat.shadow); this.made = null; }
  get want() { return this.engine.shutter ? FILM : LIVE; }
  // Builds the mesh of every kind, each in a helper of its own, and joins them into one set of buffers.
  async build(how = this.want) {
    if (this.made?.size <= how.size || this.busy?.size <= how.size) return this.busy?.done; const job = this.busy = { size: how.size };
    return job.done = (async () => {
      const t0 = performance.now(), one = m => new Promise((ok, no) => { const w = new Worker(new URL('./wood.worker.js', import.meta.url), { type: 'module' }), end = f => v => { w.terminate(); f(v); }; w.onmessage = ({ data }) => end(ok)(data); w.onerror = end(no); w.postMessage({ id: m.i, seed: m.S.ind[m.k].seed, o: m.S.ind[m.k], size: how.size }); });
      const got = await Promise.all(this.kinds.map(one)), n = this.lib.models.length * 3, start = new Uint32Array(n), count = new Uint32Array(n), all = got.reduce((s, g) => s + g.n, 0), P = new Float32Array(all * 3), N = new Int8Array(all * 4), D = new Uint8Array(all * 4), U = new Uint8Array(all * 2), I = new Uint32Array(got.reduce((s, g) => s + g.idx.length, 0)); let v = 0, o = 0;
      for (const g of got) { P.set(g.pos, v * 3); N.set(g.nor, v * 4); D.set(g.dat, v * 4); for (let i = 0; i < g.n; i++) { U[(v + i) * 2] = g.uv[i * 4]; U[(v + i) * 2 + 1] = g.uv[i * 4 + 1]; } start[g.id * 3] = o; count[g.id * 3] = g.idx.length; for (const i of g.idx) I[o++] = i + v; v += g.n; }
      const geo = new THREE.BufferGeometry(), T = trickle(this.engine), wait = [this.warm]; for (const [k, a, size, normalized] of [['position', P, 3, false], ['normal', N, 4, true], ['aData', D, 4, true], ['aUv', U, 2, true]]) { const [b, p] = T.buffer(a, { size, normalized }); geo.setAttribute(k, b); wait.push(p); } { const [b, p] = T.buffer(I, { index: true }); geo.setIndex(b); wait.push(p); }
      let there = false; const sent = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([sent, new Promise(ok => setTimeout(ok, 8))]); } // also where no pictures are being drawn meanwhile
      const was = this.made; this.made = { size: how.size, reach: how.reach, geo, start, count, ms: Math.round(performance.now() - t0), corners: all, triangles: I.length / 3 }; for (const f of this.woods) this.join(f); was?.geo.dispose(); return this;
    })();
  }
  // One wood more, or the same with a finer mesh.
  join(f) {
    if (!this.woods.includes(f)) this.woods.push(f); if (!this.made) return; const e = this.engine, { geo, start, count } = this.made, g = (scene, mat) => { const o = new Group(e, scene, geo, mat, { start, count }, { uniforms: f.table, name: mat.name }); return o; };
    for (const G of [f.view, ...f.casts]) G.old?.removeFromParent(); f.view.old = g(e.opaque, this.mat.main); f.casts.slice(0, 2).forEach(G => { G.old = g(e.casters, this.mat.shadow); }); f.old = this;
  }
  // Which share of its pixels tree i of a wood leaves to the near mesh.
  share(f, i) { const { reach } = this.made, { C, M } = f, d = Math.hypot(C[i * 4] - this.eye.x, C[i * 4 + 2] - this.eye.z), t = (reach - d) / (reach * 0.16); return t <= 0 || !this.made.count[M[i] * 3] ? 0 : Math.min(1, t); }
}
