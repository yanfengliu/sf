// What lies round the foot of every tree near the lens: fallen leaves, and in soft ground the backs of its roots (fall.js says what lies where). It comes once the first picture stands. A leaf ends at a distance of its own between the two of `reach`, so that they thin out instead of ending at a line.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { compiled } from '../../../engine/common.js';
import { FOLIAGE } from './foliage-specs.js';
import { BARK, BARKS } from './bark.js';
import { MOST, ROOTS, SHED, STOPS, creep, fall } from './fall.js';
import { FALL_F, FALL_V, ROOT_F, ROOT_V } from './litter.glsl.js';
import { rows } from './near.js';
import { hex, rng } from './util.js';

const ROW = STOPS + 2, SLOTS = 48, WIDE = 6, PORTION = 0.6, CORNERS = [0, 2, 1, 0, 3, 2, 1, 5, 4, 1, 2, 5, 2, 6, 5, 2, 3, 6, 4, 5, 7, 5, 6, 7]; // texels of a root; trees that have their leaves at the same time; numbers of a leaf; milliseconds of a picture that go into working out new ones

export class Litter {
  // height(x, z): of the ground, or null. what(x, z): LIES, ROAD or WALL (fall.js). soft(x, z): does something grow there, so that roots may show? known(x, z): the streets there have come; until then nobody knows where the kerb runs
  constructor(lib, { height = () => 0, what = () => 0, soft = () => true, known = () => true } = {}) { Object.assign(this, { lib, ask: { height, what, soft }, known, turn: 0, reach: [11, 38], near: [], slots: Array.from({ length: SLOTS }, (_, n) => ({ n, tree: -1, job: null, count: 0, fresh: 0, sure: true })), of: new Map() }); }
  async open(soft = true) {
    const { engine } = this.lib, look = []; this.kinds = {}; this.size = {};
    const row = (L, type, h) => look.push([...hex(L.top), L.W ?? 0.3, ...hex(L.bot), L.a ?? 0.7, ...hex(L.veinC ?? L.bot), L.b ?? 0.8, ...hex(L.old ?? '#7a6236'), 0, 0, 0, 0, 0, ...(L.vein ?? [7, 0.9, 0.35, 0.012]), h.lo, h.hi, 0, h.v0, 0, h.k, type, h.norm]) - 1;
    for (const kind of Object.keys(SHED)) { const L = FOLIAGE[kind].leaf, lobed = L.type === 'palm', h = lobed ? { lo: -0.10, hi: 0.66, k: 1, v0: -0.34, norm: 1 } : rows(L), vm = (L.a ?? 0.7) / ((L.a ?? 0.7) + (L.b ?? 0.8)); this.kinds[kind] = row(lobed ? { ...L, W: 0.80 } : L, lobed ? 1 : 0, lobed ? h : { ...h, k: h.k * 1.01, v0: -0.14, norm: 1 / (vm ** (L.a ?? 0.7) * (1 - vm) ** (L.b ?? 0.8)) });
      let s = 0, n = 0; for (const c of FOLIAGE[kind].cards(rng(7))) for (const l of c.leaves) if (l.t >= 0) { s += Math.hypot(l.m[1], l.m[5], l.m[9]); n++; } this.size[kind] = s / n; } // how long its leaves are
    this.strip = row({ top: '#8d7458', bot: '#a08a6c', old: '#8a6d50', W: 0.034 }, 2, { lo: 0.02, hi: 0.98, k: 1, v0: 0, norm: 1 });
    this.data = new Float32Array(SLOTS * MOST * WIDE); this.bits = new Uint32Array(this.data.buffer); const t = new THREE.DataTexture(new Float32Array(look.flat()), 8, look.length, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
    const mat = this.mat = gMaterial({ name: 'tree-litter', vert: FALL_V, frag: FALL_F, side: THREE.DoubleSide, defines: { SLOTS, MOST }, uniforms: { tKind: { value: t }, uReach: { value: new THREE.Vector2(...this.reach) }, uNew: { value: new Float32Array(SLOTS * 2) } } });
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(CORNERS); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(24), 3)); this.a = new THREE.InstancedInterleavedBuffer(this.data, WIDE).setUsage(THREE.DynamicDrawUsage); this.b = new THREE.InstancedInterleavedBuffer(this.bits, WIDE).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', new THREE.InterleavedBufferAttribute(this.a, 4, 0)); const q = new THREE.InterleavedBufferAttribute(this.b, 2, 4); q.gpuType = THREE.IntType; g.setAttribute('aQ', q);
    const o = this.mesh = new THREE.Mesh(g, mat.main); Object.assign(o, { name: 'tree-litter', frustumCulled: false, matrixAutoUpdate: false, visible: false }); g.instanceCount = 0; await compiled(engine.r, mat.main); engine.opaque.add(o); await this.wood(); return this;
  }
  // A root is half a tube of 28 rings and 7 sides that the program lays along its places.
  async wood() {
    const { engine, U } = this.lib, N = 28, K = 7, P = [], I = []; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { P.push(i / (N - 1), k / (K - 1) * 2 - 1, 0); if (i && k) { const q = i * K + k; I.push(q, q - 1, q - K, q - 1, q - K - 1, q - K); } }
    const t = this.table = new THREE.DataTexture(new Float32Array(ROW * SLOTS * ROOTS * 4).fill(-1), ROW, SLOTS * ROOTS, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true;
    const mat = this.bark = gMaterial({ name: 'tree-root', vert: ROOT_V, frag: ROOT_F, side: THREE.DoubleSide, defines: { SLOTS, ROOTS, STOPS }, uniforms: { tBarkA: U.tBarkA, tBarkB: U.tBarkB, uPix: U.uPix, tRoot: { value: t }, uGone: { value: this.reach[1] }, uNew: this.mat.main.uniforms.uNew } }), g = new THREE.InstancedBufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.instanceCount = 0;
    const o = this.roots = new THREE.Mesh(g, mat.main); Object.assign(o, { name: 'tree-root', frustumCulled: false, matrixAutoUpdate: false, visible: false }); await compiled(engine.r, mat.main); engine.opaque.add(o);
  }
  begin(eye) { this.eye = eye; this.near.length = 0; }
  take(forest, i) { const { eye } = this, { C, D, M } = forest, { step, foot, sx } = forest.columns, m = this.lib.models[M[i]], trunk = m.g.trunk / 2 * D[i * step + sx]; if (!(m.S.fol in SHED) && trunk < 0.11) return; const R = m.R * D[i * step + sx], d = Math.hypot(C[i * 4] - eye.x, D[i * step + foot] - eye.y, C[i * 4 + 2] - eye.z) - R * 1.35; if (d < this.reach[1]) this.near.push({ i, d, R, crown: C[i * 4 + 1], trunk, foot: D[i * step + foot], bark: BARKS.indexOf(m.S.bark), fol: m.S.fol, old: !!m.S.old, forest }); }
  end() {
    const { near, slots, of } = this, still = !!this.lib.engine.shutter; near.sort((a, b) => a.d - b.d || a.i - b.i); if (near.length > SLOTS) near.length = SLOTS; for (const s of slots) s.wanted = false; for (const t of near) { const s = of.get(t.i); if (s) s.wanted = true; } for (const s of slots) if (s.job && !s.wanted) { of.delete(s.tree); Object.assign(s, { job: null, tree: -1, count: 0 }); } // left behind before it was finished
    let k = 0; for (const t of near) { if (of.has(t.i)) continue; while (k < SLOTS && (slots[k].wanted || slots[k].job)) k++; if (k >= SLOTS) break; const s = slots[k]; if (s.tree >= 0) of.delete(s.tree); s.tree = t.i; s.wanted = true; of.set(t.i, s); this.start(s, t); }
    this.turn = (this.turn + 1) % SLOTS; for (const s of still ? slots : [slots[this.turn]]) if (s.wanted && !s.job && !s.sure && this.known(s.x, s.z)) this.start(s, near.find(t => t.i === s.tree)); // its street has come in the meantime
    const until = performance.now() + PORTION; for (const t of near) { const s = of.get(t.i); while (s?.job && (still || performance.now() < until)) if (s.job.next().done) this.done(s, still); if (!still && performance.now() >= until) break; }
    const U = this.mat.main.uniforms.uNew.value; let top = 0; for (const s of slots) { if ((s.count || s.roots) && !s.job) { if (s.fresh < 1) s.fresh = still ? 1 : Math.min(1, s.fresh + 1 / 40); top = s.n + 1; } U[s.n * 2] = s.fresh; U[s.n * 2 + 1] = s.crown ?? 0; } this.mat.main.uniformsNeedUpdate = true; this.mesh.geometry.instanceCount = top * MOST; this.mesh.visible = top > 0 && near.length > 0; if (this.roots) { this.roots.geometry.instanceCount = top * ROOTS; this.roots.visible = this.mesh.visible; }
  }
  start(s, { i, R, crown, trunk, foot, bark, fol, old, forest }) {
    const { C } = forest, { data, bits } = this, from = s.n * MOST * WIDE, kind = this.kinds[fol], size = this.size[fol], x = C[i * 4], z = C[i * 4 + 2]; let n = 0; s.count = s.roots = 0; s.fresh = 0; s.crown = crown; s.x = x; s.z = z; s.sure = this.known(x, z); const byte = g => Math.max(0, Math.min(254, Math.round(127 + g / 0.5 * 127)));
    const tree = { x, z, R, r: trunk, seed: Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1, kind: fol, old }, T = this.table?.image.data, first = s.n * ROOTS * ROW * 4; if (T) T.fill(-1, first, first + ROOTS * ROW * 4);
    const leaves = fall(tree, this.ask, (px, y, pz, gx, gz, turn, chance, strip) => { const o = from + n++ * WIDE; data[o] = px; data[o + 1] = y; data[o + 2] = pz; data[o + 3] = strip ? 0.22 + 0.75 * turn * turn : size * (0.72 + 0.45 * ((chance * 71.3) % 1)); bits[o + 4] = (byte(gx) | byte(gz) << 8 | Math.floor(turn * 65535) << 16) >>> 0; bits[o + 5] = ((strip ? this.strip : kind) | Math.floor(chance * 65535) << 8) >>> 0; s.count = n; }), roots = creep(tree, this.ask, P => { const o = first + s.roots++ * ROW * 4; if (T) { T.set(P, o); T.set([bark, tree.seed, BARK[BARKS[bark]].tile ?? 0.6, 0, x, foot, z, 0], o + STOPS * 4); } }); s.job = (function* () { yield* roots; yield* leaves; })();
  }
  done(s) { s.job = null; if (this.table) this.table.needsUpdate = true; const from = s.n * MOST * WIDE; this.data.fill(0, from + s.count * WIDE, from + MOST * WIDE); for (const b of [this.a, this.b]) { b.addUpdateRange(from, MOST * WIDE); b.needsUpdate = true; } }
}
