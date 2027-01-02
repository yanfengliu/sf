// The crowns next to the lens: every leaf and every piece of twig by itself instead of sprigs photographed on flat cards. A card shows from some metres that it is flat: from the side it is a dark stroke, and all its leaves turn away together.
// single.js says where on a shoot each leaf sits, exactly where the photograph has it. Up to `reach` metres from the lens the leaves stand there themselves, over the last quarter of that way they dissolve into the cards (uNear in LEAF_V), so nothing jumps.
// Comes once the first picture stands (TreeLib.closeUp): nobody waits for its program or its table.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { compiled } from '../../../engine/common.js';
import { sees } from '../../../engine/batch.js';
import { SINGLE, made, single } from './single.js';
import { BOX } from './grow.js';
import { ONE_F, ONE_S, ONE_V } from './near.glsl.js';
import { hex } from './util.js';

export const LEAVES = 16; // leaves (or pieces of twig) in one instance
const TIED = new Float32Array([0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1]); // one more row for each shoot: the twig that ties it to its branch. Where that runs is a matter of the tree, see ONE_V
const CORNERS = 8, WIDE = 512, SLACK = 0.3, BINS = 48, FILM = 3.4; // SLACK: metres a shoot may lie nearer than the processor thinks (the wind moves it)
const nap = () => new Promise(ok => globalThis.requestIdleCallback ? requestIdleCallback(ok, { timeout: 500 }) : setTimeout(ok, 16));

// The outline of a blade in as few corners as hold all of it: a point at the stalk, two cross rows, a point at the tip. lo, hi: where the rows are, k: how much wider than the blade.
export function rows({ W = 0.3, a = 0.7, b = 0.8 }) {
  const m = a / (a + b), top = m ** a * (1 - m) ** b, w = v => v <= 0 || v >= 1 ? 0 : v ** a * (1 - v) ** b / top; let best = null;
  for (let lo = 0.10; lo < 0.5; lo += 0.02) for (let hi = 0.5; hi < 0.92; hi += 0.02) {
    let k = 0; for (let v = 0.01; v < 1; v += 0.01) { const wide = v < lo ? (v + 0.14) / (lo + 0.14) : v > hi ? (1.02 - v) / (1.02 - hi) : 1; k = Math.max(k, w(v) / wide); }
    const area = k * ((lo + 0.14) / 2 + hi - lo + (1.02 - hi) / 2); if (!best || area < best.area) best = { area, lo, hi, k };
  }
  return best;
}
const corners = () => { const one = [0, 2, 1, 0, 3, 2, 1, 5, 4, 1, 2, 5, 2, 6, 5, 2, 3, 6, 4, 5, 7, 5, 6, 7], ix = new Uint16Array(LEAVES * one.length); for (let i = 0; i < LEAVES; i++) one.forEach((c, j) => ix[i * one.length + j] = i * CORNERS + c); return new THREE.BufferAttribute(ix, 1); };
const table = (a, w, h) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

// The tables and the program, one for all woods.
export class CloseUp {
  constructor(lib) { Object.assign(this, { lib, reach: 7, most: 6000, at: {}, grown: 1 }); }
  // soft: somebody is looking around already, so the work is done in small pieces
  async open(soft = true) {
    const { lib } = this, all = [], look = []; let n = 0;
    for (const kind of SINGLE) {
      const F = lib.leaves.species[kind]; if (!F) continue; const M = made(kind, F.id), at = this.at[kind] = [];
      for (let v = 0; v < M.shoots.length; v++) { if (soft) await nap(); const s = single(M, v), k = s.leaves + s.twigs; at.push({ first: n, n: k + 1, kind: look.length }); all.push(s.data, TIED); n += k + 1; }
      const { W = 0.3, a = 0.7, b = 0.8, ...L } = M.leaf, out = rows(M.leaf), vm = a / (a + b), [s0, s1] = L.serr ?? [0, 1];
      look.push([...hex(L.top), W, ...hex(L.bot), a, ...hex(L.veinC ?? L.bot), b, ...hex(L.old ?? '#7a6236'), s0, ...hex(L.twig ?? '#5a4c3a'), s1, ...(L.vein ?? [7, 0.9, 0.35, 0.012]), out.lo, out.hi, L.fold ?? 0.2, L.curl ?? 0.3, L.twist ?? 0.25, out.k * 1.01, 0, 1 / (vm ** a * (1 - vm) ** b)]);
    }
    const h = Math.ceil(n * 3 / WIDE), T = new Float32Array(WIDE * h * 4); let o = 0; for (const a of all) { T.set(a, o); o += a.length; }
    const { tModel, tShoot, uPix, uLod, uGap, uGaps } = lib.U, mat = this.mat = gMaterial({ name: 'tree-near', vert: ONE_V, frag: ONE_F, shadowFrag: ONE_S, side: THREE.DoubleSide, uniforms: { tModel, tShoot, uPix, uLod, uGap, uGaps, tLeaf: { value: table(T, WIDE, h) }, tKind: { value: table(new Float32Array(look.flat()), 8, look.length) }, tTree: { value: null }, uNear: { value: new THREE.Vector2() } } });
    this.index = corners(); await compiled(lib.engine.r, mat.main); this.leaves = n; if (soft) this.grown = 0; return this; // they grow out from the lens over a second instead of being there all at once
  }
  crowns(forest) { return new Crowns(this, forest); }
  // Where the shoots of a model grow, in metres of the model, and how big each is.
  places(m) {
    if (m.places) return m.places; const S = this.lib.tShoot.image.data, N = m.g.counts.reduce((a, b) => a + b, 0), P = new Float32Array(N * 4), k = 1 / 65535;
    for (let i = 0, o = m.rec * 8; i < N; i++, o += 8) { const a = S[o], b = S[o + 1]; P[i * 4] = (a & 65535) * k * BOX - BOX / 2; P[i * 4 + 1] = (a >>> 16) * k * BOX - 1; P[i * 4 + 2] = (b & 65535) * k * BOX - BOX / 2; P[i * 4 + 3] = (b >>> 16) * k * 8; } return m.places = P;
  }
}

// The near crowns of one wood: which shoots stand within reach of the lens, the nearest first.
class Crowns {
  constructor(up, forest) {
    this.up = up; this.forest = forest; this.trees = []; const max = Math.round(up.most * FILM), g = new THREE.InstancedBufferGeometry(), room = 1 << 15;
    this.list = new Uint32Array(max * 4); this.attr = new THREE.InstancedBufferAttribute(this.list, 4).setUsage(THREE.DynamicDrawUsage); g.setIndex(up.index); g.setAttribute('aS', this.attr); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const o = this.mesh = new THREE.Mesh(g, up.mat.main), own = { tTree: forest.table.tTree, uNear: forest.uNear }; Object.assign(o, { name: 'tree-near', frustumCulled: false, matrixAutoUpdate: false, visible: false });
    o.onBeforeRender = () => { for (const k in own) up.mat.main.uniforms[k].value = own[k].value; up.mat.main.uniformsNeedUpdate = true; }; up.lib.engine.opaque.add(o);
    this.d = new Float32Array(room); this.tree = new Uint32Array(room); this.shoot = new Uint32Array(room); this.leaf = []; this.bins = new Uint32Array(BINS);
  }
  // A film has time: it sees single leaves half as far again, in more than three times the room, and never sees them grow.
  begin(eye, reach) { const { up } = this, film = !!up.lib.engine.shutter; if (film) up.grown = 1; this.trees.length = 0; this.eye = eye; this.r = reach * up.grown * (film ? 1.5 : 1); this.max = up.most * (film ? FILM : 1); this.mesh.visible = false; }
  take(i) { const { C } = this.forest, { eye } = this, o = i * 4; if (Math.hypot(C[o] - eye.x, C[o + 1] - eye.y, C[o + 2] - eye.z) - C[o + 3] < this.r) this.trees.push(i); }
  // The planes of the view must still be set (aim in batch.js).
  end() {
    const { up, forest: F, eye, bins, max, leaf: K } = this, { D, C, M, Y } = F, { step, foot, sx: wide, sy: high } = F.columns, far = this.r + SLACK; let n = 0; if (up.grown < 1) up.grown = Math.min(1, up.grown + 1 / 60); if (!this.trees.length) return; K.length = 0; bins.fill(0);
    for (const i of this.trees) {
      const m = up.lib.models[M[i]], at = up.at[m.S.fol]; if (!at) continue;
      const P = up.places(m), d = i * step, sx = D[d + wide], sy = D[d + high], y0 = D[d + foot], x0 = C[i * 4], z0 = C[i * 4 + 2], a = (Y[i] >> 1) / 32768 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), ls = Math.sqrt(0.5 * (sx + sy)), more = Y[i] & 1 ? 1.5 : 0, lim = (far + more) ** 2, frac = m.S.lods?.[0].frac ?? 1; // more: a crown that is cut back has moved its shoots
      let from = 0; m.g.counts.forEach((count, v) => {
        for (let j = from, e = from + Math.ceil(count * frac); j < e; j++) {
          const px = P[j * 4] * sx, pz = P[j * 4 + 2] * sx, x = x0 + px * c + pz * s, y = y0 + P[j * 4 + 1] * sy, z = z0 - px * s + pz * c, q = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2;
          if (q > lim || n >= this.d.length || sees(x, y, z, P[j * 4 + 3] * ls * 0.9 + 0.15 + more) < 0) continue; const l = this.d[n] = Math.min(far, Math.sqrt(q)); this.tree[n] = i; this.shoot[n] = m.rec + j; K[n++] = at[v]; bins[Math.min(BINS - 1, Math.floor(l / far * BINS))] += Math.ceil(at[v].n / LEAVES);
        } from += count; });
    }
    if (!n) return;
    // More than there is room for: the reach shrinks to where the room ends. That follows from where the lens is alone, so the same second looks the same twice.
    let sum = 0, last = BINS, k = 0; for (; k < BINS && sum + bins[k] <= max; k++) sum += bins[k]; if (k < BINS) last = k + (max - sum) / bins[k]; const R = Math.min(this.r, last / BINS * far - SLACK); if (R < 0.2) return; F.uNear.value.set(R * 0.75, R);
    // The nearest first: what they hide is not worked out.
    for (let k = 0, o = 0; k < BINS; k++) { const c = bins[k]; bins[k] = o; o += c; }
    let top = 0; const L = this.list; for (let k = 0; k < n; k++) { const b = Math.min(BINS - 1, Math.floor(this.d[k] / far * BINS)), { first, n: rows, kind } = K[k], i = this.tree[k]; for (let f = 0; f < rows; f += LEAVES) { const q = bins[b]++; if (q >= max) continue; L[q * 4] = i; L[q * 4 + 1] = (M[i] * 3 | kind << 16) >>> 0; L[q * 4 + 2] = this.shoot[k]; L[q * 4 + 3] = (first + f | Math.min(LEAVES, rows - f) << 24) >>> 0; if (q >= top) top = q + 1; } }
    this.attr.clearUpdateRanges(); this.attr.addUpdateRange(0, top * 4); this.attr.needsUpdate = true; this.mesh.geometry.instanceCount = this.count = top; this.mesh.visible = true;
  }
}
