// The crowns next to the lens: every leaf and every piece of twig by itself instead of sprigs photographed on flat cards. A card shows from some metres that it is flat: from the side it is a dark stroke, and all its leaves turn away together.
// single.js says where on a shoot each leaf sits, exactly where the photograph has it. Up to `reach` metres from the lens the leaves stand there themselves, over the last quarter of that way they dissolve into the cards (uNear in LEAF_V), so nothing jumps.
// Comes once the first picture stands (TreeLib.closeUp): nobody waits for its program or its table.
// A film that is being recorded (engine.finer above 1) sees single leaves as far as they are some pixels long, on every tree that stands there and not only on the nearest. Farther off a leaf is one flat piece of four corners (SMALL), and where leaves would be shorter than THIN pixels
// only part of them stands there, each so much larger that the crown covers as much as with all of them: which ones follows from the chance number of each, by which the table is sorted, and each of them comes and goes by growing, so nothing jumps.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { compiled } from '../../../engine/common.js';
import { sees } from '../../../engine/batch.js';
import { SINGLE, WIDTH, made, single } from './single.js';
import { LONG, LOW, TOP, bent, unlike } from './unlike.js';
import { BOX } from './grow.js';
import { FEW, ONE_F, ONE_S, ONE_V, SPARE, THIN } from './near.glsl.js';
import { hex } from './util.js';

export const LEAVES = 16; // leaves (or pieces of twig) in one instance
const TIED = new Float32Array([0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1]); // one more row for each shoot: the twig that ties it to its branch. Where that runs is a matter of the tree, see ONE_V
const CORNERS = 8, WIDE = 512, SLACK = 0.3, BINS = 48, FILM = 3.4; // SLACK: metres a shoot may lie nearer than the processor thinks (the wind moves it)
const FAR = { most: 320000, near: 120000, pixel: 0.027, limit: 130, flat: 11, twig: 0.0004 }; // while a film is recorded: pieces at most, of flat leaves and of those with all corners; single leaves as far as a pixel is smaller than `pixel` metres there, but no farther than `limit`; leaves shorter than `flat` pixels are flat; the twigs of a shoot as far as a pixel is smaller than `twig` metres
const ease = t => t * t * (3 - 2 * t), rise = (y, R) => Math.min(1, y / (1.4 * R)); // the same bend as in blown(), unlike.js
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
const corners = (one = [0, 2, 1, 0, 3, 2, 1, 5, 4, 1, 2, 5, 2, 6, 5, 2, 3, 6, 4, 5, 7, 5, 6, 7], n = CORNERS) => { const ix = new Uint16Array(LEAVES * one.length); for (let i = 0; i < LEAVES; i++) one.forEach((c, j) => ix[i * one.length + j] = i * n + c); return new THREE.BufferAttribute(ix, 1); };
const table = (a, w, h) => { const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

// The rows of a shoot as the table holds them: its twigs, the one that ties it to its branch, then the leaves by their chance number, which is made even on the way.
const sorted = ({ data, leaves, twigs }) => {
  const out = new Float32Array((leaves + twigs + 1) * WIDTH), order = Array.from({ length: leaves }, (_, i) => i).sort((a, b) => data[a * WIDTH + 10] - data[b * WIDTH + 10]); out.set(data.subarray(leaves * WIDTH)); out.set(TIED, twigs * WIDTH);
  order.forEach((q, i) => { const o = (twigs + 1 + i) * WIDTH; out.set(data.subarray(q * WIDTH, (q + 1) * WIDTH), o); out[o + 10] = (i + data[q * WIDTH + 10]) / leaves; }); return { data: out, leaves, twigs };
};

// The tables and the program, one for all woods.
export class CloseUp {
  constructor(lib) { Object.assign(this, { lib, reach: 7, most: 6000, at: {}, grown: 1 }); }
  // soft: somebody is looking around already, so the work is done in small pieces
  async open(soft = true) {
    const { lib } = this, all = [], look = []; let n = 0;
    for (const kind of SINGLE) {
      const F = lib.leaves.species[kind]; if (!F) continue; const M = made(kind, F.id), at = this.at[kind] = []; let long = 0, many = 0;
      for (let v = 0; v < M.shoots.length; v++) { if (soft) await nap(); const s = sorted(single(M, v)), k = s.leaves + s.twigs; at.push({ first: n, n: k + 1, twigs: s.twigs, leaves: s.leaves, size: 0, kind: look.length }); all.push(s.data); n += k + 1; for (let i = 0; i < s.leaves; i++) long += s.data[(s.twigs + 1 + i) * WIDTH + 3]; many += s.leaves; }
      const mean = long / many; for (const s of at) s.size = mean;
      const { W = 0.3, a = 0.7, b = 0.8, ...L } = M.leaf, out = rows(M.leaf), vm = a / (a + b), [s0, s1] = L.serr ?? [0, 1];
      look.push([...hex(L.top), W, ...hex(L.bot), a, ...hex(L.veinC ?? L.bot), b, ...hex(L.old ?? '#7a6236'), s0, ...hex(L.twig ?? '#5a4c3a'), s1, ...(L.vein ?? [7, 0.9, 0.35, 0.012]), out.lo, out.hi, L.fold ?? 0.2, L.curl ?? 0.3, L.twist ?? 0.25, out.k * 1.01, mean, 1 / (vm ** a * (1 - vm) ** b)]);
    }
    const h = Math.ceil(n * 3 / WIDE), T = new Float32Array(WIDE * h * 4); let o = 0; for (const a of all) { T.set(a, o); o += a.length; }
    const { tModel, tShoot, uPix, uLod, uGap, uGaps } = lib.U, uniforms = { tModel, tShoot, uPix, uLod, uGap, uGaps, tLeaf: { value: table(T, WIDE, h) }, tKind: { value: table(new Float32Array(look.flat()), 8, look.length) }, tTree: { value: null }, uNear: { value: new THREE.Vector2() }, uFilm: { value: 0 } }, make = more => gMaterial({ name: 'tree-near', vert: ONE_V, frag: ONE_F, shadowFrag: ONE_S, side: THREE.DoubleSide, uniforms, ...more }), mat = this.mat = make(); this.small = () => this.flat ??= { mat: make({ defines: { SMALL: 1 } }), index: corners([0, 1, 2, 0, 2, 3], 4) };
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
  constructor(up, forest) { Object.assign(this, { up, forest, trees: [], leaf: [], lists: [], room: 0 }); this.more(up.most, 1 << 15); }
  // Room for so many shoots, and a list for so many pieces of sixteen leaves (small: flat ones). Only a film asks for more than the first.
  more(most, shoots, small = 0) {
    if (this.room < shoots) { this.room = shoots; this.d = new Float32Array(shoots); this.tree = new Uint32Array(shoots); this.shoot = new Uint32Array(shoots); this.part = new Uint32Array(shoots * 2); this.leaf.length = 0; }
    const was = this.lists[small]; if (was?.room >= most) return was; const { up } = this, { mat, index } = small ? up.small() : up, L = this.lists[small] = { small, room: most, list: new Uint32Array(most * 4), bins: new Uint32Array(BINS), top: 0 }, g = new THREE.InstancedBufferGeometry();
    L.attr = new THREE.InstancedBufferAttribute(L.list, 4).setUsage(THREE.DynamicDrawUsage); g.setIndex(index); g.setAttribute('aS', L.attr); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    if (was) { const old = was.mesh.geometry; was.mesh.geometry = g; L.mesh = was.mesh; old.setIndex(null); old.dispose(); return L; }
    const o = L.mesh = new THREE.Mesh(g, mat.main), { uNear, tTree, uFilm } = mat.main.uniforms; Object.assign(o, { name: small ? 'tree-small' : 'tree-near', frustumCulled: false, matrixAutoUpdate: false, visible: false });
    o.onBeforeRender = () => { uNear.value = this.forest.uNear.value; tTree.value = this.forest.table.tTree.value; uFilm.value = this.fine ? 1 : 0; mat.main.uniformsNeedUpdate = true; }; up.lib.engine.opaque.add(o); return L;
  }
  // A film has time: it sees single leaves half as far again, in more than three times the room, and never sees them grow. One that is recorded sees them as far as they can be told apart.
  begin(eye, reach) {
    const { up } = this, e = up.lib.engine, film = e.shutter, pix = this.pix = up.lib.uPix.value; if (film) up.grown = 1; this.fine = !!film && e.finer > 1; this.eye = eye;
    // The moments of one picture are so close to each other that one look at all those shoots does for them.
    const same = this.fine && film.i > 0 && this.seen && this.seen.film === film && this.seen.frame === film.frame && Math.hypot(this.seen.x - eye.x, this.seen.y - eye.y, this.seen.z - eye.z) < SLACK / 2; this.again = same; if (same) return; this.seen = this.fine ? { film, frame: film.frame, x: eye.x, y: eye.y, z: eye.z } : null;
    this.trees.length = 0; this.r = this.fine ? Math.min(FAR.limit, FAR.pixel / pix) : reach * up.grown * (film ? 1.5 : 1); this.max = this.fine ? FAR.most : Math.round(up.most * (film ? FILM : 1)); for (const L of this.lists) L.mesh.visible = false; this.R = 0;
    if (film) this.more(this.fine ? FAR.near : this.max, this.fine ? 1 << 17 : 1 << 15); if (this.fine) this.more(FAR.most, 1 << 17, 1);
  }
  take(i) { if (this.again) return; const { C } = this.forest, { eye } = this, o = i * 4; if (Math.hypot(C[o] - eye.x, C[o + 1] - eye.y, C[o + 2] - eye.z) - C[o + 3] < this.r) this.trees.push(i); }
  // The planes of the view must still be set (aim in batch.js).
  end() {
    const { up, forest: F, eye, max, leaf: K, fine, pix, lists, part } = this; if (this.again) { if (this.R) F.uNear.value.set(this.R * 0.75, this.R); return; }
    const { D, C, M, Y } = F, { step, foot, sx: wide, sy: high } = F.columns, far = this.r + SLACK, sum = this.sum ??= new Uint32Array(BINS); let n = 0; if (up.grown < 1) up.grown = Math.min(1, up.grown + 1 / 60); if (!this.trees.length) return; sum.fill(0); for (const L of lists) { L.bins.fill(0); L.top = 0; }
    for (const i of this.trees) {
      const m = up.lib.models[M[i]], at = up.at[m.S.fol]; if (!at) continue;
      const P = up.places(m), d = i * step, sx = D[d + wide], sy = D[d + high], y0 = D[d + foot], x0 = C[i * 4], z0 = C[i * 4 + 2], a = (Y[i] >> 1) / 32768 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), ls = Math.sqrt(0.5 * (sx + sy)), tall = 2 * (C[i * 4 + 1] - y0), wind = bent(C[i * 4 + 3] / 1.05, tall, m.R * sx), wx = wind * 0.94 * TOP * sy, wz = wind * 0.34 * TOP * sy, more = (Y[i] & 1 ? 1.5 : 0) + unlike(m.id) * m.R * sx + wind * (LONG * m.R * sx + LOW * tall), lim = (far + more) ** 2, frac = m.S.lods?.[0].frac ?? 1, big = (m.S.lods?.[0].scale ?? 1) * ls; // more: a crown that is cut back has moved its shoots, and none is quite like its model
      let from = 0; m.g.counts.forEach((count, v) => {
        const leaf = at[v]; for (let j = from, e = from + Math.ceil(count * frac); j < e; j++) {
          const px = P[j * 4] * sx, pz = P[j * 4 + 2] * sx, lift = wind && P[j * 4 + 1] > 0 ? P[j * 4 + 1] * ease(rise(P[j * 4 + 1], m.R)) : 0, x = x0 + px * c + pz * s + wx * lift, y = y0 + P[j * 4 + 1] * sy, z = z0 - px * s + pz * c + wz * lift, q = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2;
          if (q > lim || n >= this.room || sees(x, y, z, P[j * 4 + 3] * ls * 0.9 + 0.15 + more) < 0) continue; const l = this.d[n] = Math.min(far, Math.sqrt(q)); let skip = 0, rows = leaf.n, small = 0;
          if (fine) { const long = leaf.size * P[j * 4 + 3] * big / (pix * Math.max(l, 0.1)); if (long < FAR.flat) { small = 1; if (l * pix > FAR.twig * 20) skip = leaf.twigs; rows = leaf.twigs - skip + 1 + Math.min(leaf.leaves, Math.ceil(Math.min(1, Math.max(FEW, (long / THIN) ** 2)) * SPARE * leaf.leaves)); } }
          const pieces = Math.ceil(rows / LEAVES), b = Math.min(BINS - 1, Math.floor(l / far * BINS)); this.tree[n] = i; this.shoot[n] = m.rec + j; part[n * 2] = leaf.first + skip; part[n * 2 + 1] = rows | small << 31; K[n++] = leaf; sum[b] += pieces; lists[small].bins[b] += pieces;
        } from += count; });
    }
    if (!n) return;
    // More than there is room for: the reach shrinks to where the room ends. That follows from where the lens is alone, so the same second looks the same twice.
    let all = 0, last = BINS, k = 0; for (; k < BINS && all + sum[k] <= max; k++) all += sum[k]; if (k < BINS) last = k + (max - all) / sum[k]; const R = Math.min(this.r, last / BINS * far - SLACK); if (R < 0.2) return; this.R = R; F.uNear.value.set(R * 0.75, R);
    // The nearest first: what they hide is not worked out.
    for (const L of lists) for (let k = 0, o = 0; k < BINS; k++) { const c = L.bins[k]; L.bins[k] = o; o += c; }
    for (let k = 0; k < n; k++) { const b = Math.min(BINS - 1, Math.floor(this.d[k] / far * BINS)), small = part[k * 2 + 1] >>> 31, rows = part[k * 2 + 1] & 0x7FFFFFFF, first = part[k * 2], L = lists[small], A = L.list, i = this.tree[k]; for (let f = 0; f < rows; f += LEAVES) { const q = L.bins[b]++; if (q >= L.room) continue; A[q * 4] = i; A[q * 4 + 1] = (M[i] * 3 | K[k].kind << 16) >>> 0; A[q * 4 + 2] = this.shoot[k]; A[q * 4 + 3] = (first + f | Math.min(LEAVES, rows - f) << 24) >>> 0; if (q >= L.top) L.top = q + 1; } }
    this.count = 0; for (const L of lists) { if (!L.top) continue; L.attr.clearUpdateRanges(); L.attr.addUpdateRange(0, L.top * 4); L.attr.needsUpdate = true; L.mesh.geometry.instanceCount = L.top; L.mesh.visible = true; this.count += L.top; }
  }
}
