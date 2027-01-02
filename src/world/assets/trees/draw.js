import * as THREE from 'three';
import { gMaterial, frame } from '../../../engine/materials.js';
import { compiled, Pass } from '../../../engine/common.js';
import { bakeLeaves, ArrayRT } from './leaves.js';
import { bakeBark, BARKS } from './bark.js';
import { FOLIAGE } from './foliage-specs.js';
import { level } from './levels.js';
import { SPECIES } from './species.js';
import { load } from '../../load.js';
import { EXT as HOME } from '../../places.js';
import { quatOf, hex, clamp } from './util.js';
import * as SH from './shaders.js';
import { unlike } from './unlike.js';
import { FROND, GAPS } from './clear.js';
import { PER, WIDE as ROW } from './table.js';
import { CELL, WIDE, keyIn, layout } from './layout.js';
import { Group, EXT, aim, sees, release, spend } from '../../../engine/batch.js';

const dataTex = (arr, w, h, type, format, internal) => { const t = new THREE.DataTexture(arr, w, h, format, type); if (internal) t.internalFormat = internal; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.unpackAlignment = 4; return t; };
const MAXC = 34000;
// Capturing a tree and drawing it on the street use the same two card shapes.
// Each draw starts its vertex numbers at zero and takes a prefix of its shape.
function leafIndices(models) {
  let bent = 0, flat = 0;
  for (const m of models) for (const L of m.lods) {
    if (L.kind === 0) bent = Math.max(bent, L.quads);
    else flat = Math.max(flat, L.quads);
  }
  // In WebGL 2 the all-ones index is reserved for primitive restart.
  const Type = Math.max(5 * bent, 4 * flat) <= 65535 ? Uint16Array : Uint32Array;
  const ix = new Type(bent * 12 + flat * 6);
  let at = 0;
  function add(n, step, pattern) {
    for (let i = 0; i < n; i++) for (let j = 0; j < pattern.length; j++) ix[at++] = i * step + pattern[j];
  }
  add(bent, 5, [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
  add(flat, 4, [0, 1, 2, 0, 2, 3]);
  return { index: new THREE.BufferAttribute(ix, 1), flatAt: bent * 12 };
}
const instAttr = (g, ib) => { for (let i = 0; i < 3; i++) g.setAttribute('aI' + i, new THREE.InterleavedBufferAttribute(ib, 4, i * 4)); };

// Roughness of the leaf, plus four times its density in the crown (see the leaf branch of the lighting pass).
const TALL = 10; // texels a level of a model has in tModel
const dense = (S, leaf) => Math.floor((S.dense ?? 3) * (leaf.thin ?? 1) * 4) + Math.min(0.99, leaf.shine ?? 0.5);

// ---- Models ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Distant leaf cards write per-pixel depth. The driver has to shade even
// those that a building completely hides. Save the farthest opaque depth
// in each 4 by 4 block just before the first forest draws its cards.
function cover(engine) {
  // Some mobile drivers offer only half-float color targets.
  if (!engine.r.extensions.has('EXT_color_buffer_float')) return null;
  const pass = new Pass(SH.COVER, { tSolid: null }, { name: 'tree-cover' });
  const target = new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  let frame = -1;
  return () => {
    const { gb, r, frameNo } = engine;
    if (frame !== frameNo || pass.uniforms.tSolid.value !== gb.depthTexture) {
      target.setSize(Math.ceil(gb.width / 4), Math.ceil(gb.height / 4));
      pass.uniforms.tSolid.value = gb.depthTexture;
      try { pass.render(r, target); } finally { r.setRenderTarget(gb); }
      frame = frameNo;
    }
    return target.texture;
  };
}

export class TreeLib {
  constructor(engine) { this.engine = engine; this.uPix = { value: 0.001 }; this.uLod = { value: new THREE.Vector4(25, 80, 250, 0.1) }; this.lodScale = 1; }
  async load(ids = Object.keys(SPECIES)) {
    const e = this.engine, r = e.r, T0 = performance.now(), log = this.times = {}; this.models = []; this.species = {}; this.parts = null;
    for (const id of ids) { const S = SPECIES[id]; this.species[id] = S.ind.map((o, k) => { const m = { id, k, S }; this.models.push(m); return m; }); }
    const growing = load('grown.bin', 'grown'); let t = performance.now(); const mark = k => { const n = performance.now(); log[k] = +(n - t).toFixed(0); t = n; };
    const fol = {}; for (const id of ids) fol[SPECIES[id].fol] = FOLIAGE[SPECIES[id].fol]; const [L, bark, G] = await Promise.all([bakeLeaves(e, fol), bakeBark(e, ArrayRT), growing]); this.leaves = L; this.bark = bark; mark('photographs'); const W = this.wood = G.wood; // grown beforehand by tools/bake/grown.mjs
    { const g = W.geo = new THREE.BufferGeometry(); for (const [k, n, norm] of [['position', 3], ['normal', 4, true], ['aUv', 2], ['aData', 4, true]]) g.setAttribute(k, new THREE.BufferAttribute(W[k], n, !!norm)); g.setIndex(new THREE.BufferAttribute(W.index, 1)); release(g); for (const k of ['position', 'normal', 'aUv', 'aData', 'index']) W[k] = null; }
    // Card table: every card of every shoot, then one entry a shoot for its photograph.
    const cards = [], meta = {}; for (const k in L.species) { const s = L.species[k], M = meta[k] = { base: [], count: [], photo: 0 }; for (const sh of s.shoots) { M.base.push(cards.length); M.count.push(sh.cards.length); for (const c of sh.cards) { if (c.strip) cards.push([...c.a, 0, ...c.b, 0, 0, 1, 0, 0, c.green ?? 0, c.ao, 1, c.r]); else { const set = s.sets[c.v], [X, Y, Z] = c.ax, q = quatOf(c.mirror ? X.map(v => -v) : X, Y, Z); cards.push([...c.p, c.w, ...q, s.near + c.v * 2, set.asp ?? 1, 0, set.y0, c.hue, c.ao, c.mirror ? 2 : 0, Math.floor(clamp(c.fold, 0, 0.98) * 64) + clamp(c.droop, 0, 0.98)]); } } } M.photo = cards.length; s.shoots.forEach((sh, v) => cards.push([sh.size, sh.asp, sh.y0, s.far + v * 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])); }
    const cr = Math.ceil(cards.length * 4 / 256), ct = new Float32Array(256 * cr * 4); cards.forEach((c, i) => ct.set(c, i * 16)); this.tCard = dataTex(ct, 256, cr, THREE.FloatType, THREE.RGBAFormat);
    let recs = 0; const at = m => G.trees.findIndex(t => t.id === m.id && t.k === m.k); for (const m of this.models) { m.at = at(m); if (m.at < 0) { const o = this.models.find(q => q.S.fol === m.S.fol && at(q) >= 0) ?? this.models.find(q => at(q) >= 0); console.warn(`[sf] trees: ${m.id} ${m.k} is not in grown.bin, ${o.id} stands there instead`); m.at = at(o); m.S = o.S; } /* one kind that has not been grown yet must not take all trees with it */ m.g = G.trees[m.at]; m.rec = recs; recs += m.g.data.length / 8; } const sr = Math.ceil(recs / 512), st = new Uint32Array(512 * sr * 8); for (const m of this.models) st.set(m.g.data, m.rec * 8); this.tShoot = dataTex(st, 1024, sr, THREE.UnsignedIntType, THREE.RGBAIntegerFormat, 'RGBA32UI');
    const mt = new Float32Array(TALL * 4 * this.models.length * 3);
    this.models.forEach((m, mi) => { const g = m.g, S = m.S, F = L.species[S.fol], M = meta[S.fol], N = g.counts.reduce((a, b) => a + b, 0), lf = F.spec.leaf; m.H = g.H; m.R = g.R; m.i = mi; m.lods = [];
      const cfg = S.lods ?? [{ kind: S.bent ? 0 : 1 }, { kind: 2 }, { kind: 3 }]; cfg.forEach((c, l) => { const row = mi * 3 + l, o = row * TALL * 4; let quads = 0; mt.set([c.kind, g.counts.length + unlike(m.id), c.scale ?? 1, 0], o); if (c.kind < 2) { let b = m.rec; g.counts.forEach((n, v) => { const per = M.count[v] + 1, use = Math.ceil(n * (c.frac ?? 1)); mt.set([quads, b, per, M.base[v]], o + 4 + v * 4); quads += use * per; b += n; }); for (let v = g.counts.length; v < 4; v++) mt.set([1e9, 0, 1, 0], o + 4 + v * 4); } else { mt.set([0, c.kind === 2 ? m.rec : m.rec + N, 1, 0], o + 4); quads = c.kind === 2 ? N : g.tufts; }
        mt.set([S.soft ?? 0.15, M.photo, F.tuft, m.id in FROND ? -FROND[m.id] : m.R, dense(S, lf), (lf.thru ?? 0.08) * (S.trans ?? 1), S.wind[0], S.wind[1], ...hex(lf.twig), BARKS.indexOf(S.bark), lf.airy ?? 1, ...level(S.fol, c.kind)], o + 20); quads = Math.min(quads, MAXC); m.lods.push({ row, kind: c.kind, quads, count: quads * (c.kind === 0 ? 12 : 6), tris: quads * (c.kind === 0 ? 4 : 2) + W.count[m.at * 3 + Math.min(l, 2)] / 3 }); }); });
    this.tModel = dataTex(mt, TALL, this.models.length * 3, THREE.FloatType, THREE.RGBAFormat);
    const U = { tModel: { value: this.tModel }, tShoot: { value: this.tShoot }, tCard: { value: this.tCard }, tNearA: { value: L.near.textures[0] }, tNearB: { value: L.near.textures[1] }, tFarA: { value: L.far.textures[0] }, tFarB: { value: L.far.textures[1] }, tBarkA: { value: this.bark.textures[0] }, tBarkB: { value: this.bark.textures[1] }, uPix: this.uPix, uLod: this.uLod, uNear: { value: new THREE.Vector2() }, uGap: { value: Array.from({ length: GAPS }, () => new THREE.Vector4()) }, uGaps: { value: 0 } }; this.U = U;
    const lists = { tTree: { value: null }, tList: { value: null } }, many = o => { const m = gMaterial({ ...o, uniforms: { ...o.uniforms, ...lists } }); m.shadow.colorWrite = false; for (const x of [m.main, m.shadow]) x.vertexShader = EXT + x.vertexShader; return m; }; this.many = many;
    const leaf = d => many({ name: 'tree-leaf', vert: SH.LEAF_V, frag: SH.LEAF_F, shadowFrag: SH.LEAF_S, uniforms: U, defines: d, side: THREE.DoubleSide }); this.leafMat = leaf({}); this.farMat = leaf({ FAR: 1 }); this.barkMat = many({ name: 'tree-bark', vert: SH.BARK_V, frag: SH.BARK_F, shadowFrag: SH.BARK_S, uniforms: U });
    this.cover = cover(e); Object.assign(this.farMat.main.uniforms, { tBlock: { value: null }, uBlock: { value: false } });
    // Both tree draws now read the packed tables. The photos need only the species metadata.
    for (const s of Object.values(L.species)) { s.sets = null; s.shoots = null; }
    mark('tables'); await this.capture(); mark('impostors'); log.total = +(performance.now() - T0).toFixed(0); for (const m of this.models) m.g = { counts: m.g.counts, tufts: m.g.tufts, trunk: m.g.trunk }; return this;
  }
  // Everything in shared buffers, part = model * 3 + level: all bark in one, the index lists of the leaves in another.
  shared() {
    if (this.parts) return this.parts; const n = this.models.length * 3, start = new Uint32Array(n), count = new Uint32Array(n), first = new Uint32Array(n), len = new Uint32Array(n), W = this.wood, kind = this.kind = new Uint8Array(n), { index, flatAt } = leafIndices(this.models);
    this.models.forEach((m, mi) => m.lods.forEach((L, l) => { const p = mi * 3 + l; kind[p] = L.kind; start[p] = L.kind === 0 ? 0 : flatAt; count[p] = L.count; first[p] = W.start[m.at * 3 + l]; len[p] = W.count[m.at * 3 + l]; }));
    const leaf = new THREE.BufferGeometry(), quad = new THREE.BufferGeometry(); leaf.setIndex(index); quad.setIndex([0, 1, 2, 0, 2, 3]); return this.parts = { bark: { geo: W.geo, start: first, count: len }, leaf: { geo: leaf, start, count }, quad: { geo: quad, start: [0], count: [6] } };
  }
  geometry(m, l, bark) { const g = new THREE.InstancedBufferGeometry(), L = m.lods[l]; if (bark) { const W = this.wood, p = m.at * 3 + Math.min(l, 2); for (const k in W.geo.attributes) g.setAttribute(k, W.geo.attributes[k]); g.setIndex(W.geo.index); g.setDrawRange(W.start[p], W.count[p]); } else { const { leaf } = this.shared(); g.setIndex(leaf.geo.index); g.setDrawRange(leaf.start[L.row], L.count); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; }
  // Photograph every model from 36 directions over the upper hemisphere: colour + coverage, normal + depth + occlusion.
  async capture() {
    const e = this.engine, r = e.r, V = SH.VIEWS, S = V * SH.TILE, K = 4, list = this.models, n = list.length, big = new THREE.WebGLRenderTarget(S * K, S * K, { count: 2, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, colorSpace: THREE.NoColorSpace }), dst = this.imp = new ArrayRT(S, n, { aniso: 1 });
    const cap = { uCapH: { value: new THREE.Vector4() }, uCapN: { value: V } }, U = { ...this.U, ...cap }, mk = (v, f, side, d) => gMaterial({ name: 'tree-capture', vert: v, frag: f, uniforms: U, defines: { CAPTURE: 1, ...d }, side }).main, mlN = mk(SH.LEAF_V, SH.LEAF_F, THREE.DoubleSide), mlF = mk(SH.LEAF_V, SH.LEAF_F, THREE.DoubleSide, { FAR: 1 }), mb = mk(SH.BARK_V, SH.BARK_F, THREE.DoubleSide);
    const down = new Pass(SH.IMP_DOWN, { tA: { value: big.textures[0] }, tB: { value: big.textures[1] }, uK: { value: K }, uT: { value: new THREE.Vector4() } }, { name: 'tree-imp-down' }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1.5, 1.5), scene = new THREE.Scene(), info = new Float32Array(n * 16), junk = []; await compiled(r, mlN, mlF, mb, down); const oldC = r.getClearColor(new THREE.Color()), oldA = r.getClearAlpha();
    list.forEach((m, i) => { const l = m.lods[1].kind === 1 ? 0 : 1, hw = m.R * 1.06, hh = (m.H + 0.3) / 2 * 1.04, hc = (m.H - 0.3) / 2, zz = Math.hypot(hw, hh); const lf = this.leaves.species[m.S.fol].spec.leaf; info.set([hc, hw, hh, zz, (lf.thru ?? 0.08) * (m.S.trans ?? 1), m.g.low - 0.15 - hc, m.id in FROND ? 0 : 1 + unlike(m.id), dense(m.S, lf), ...level(m.id in FROND ? '' : m.S.fol, 4)], i * 16); m.imp = i; cap.uCapH.value.set(hc, hw, hh, zz); const a = new Float32Array(12 * V * V); for (let k = 0; k < V * V; k++) a.set([0, 0, 0, 0, m.lods[l].row, 1, 1, 1, 0, 1, 0, 0], k * 12); const ib = new THREE.InstancedInterleavedBuffer(a, 12); scene.clear(); const ml = m.lods[l].kind < 2 ? mlN : mlF; for (const [b, mat] of [[true, mb], [false, ml]]) { const g = this.geometry(m, l, b); instAttr(g, ib); g.instanceCount = V * V; const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); junk.push(g); } ml.uniformsNeedUpdate = mb.uniformsNeedUpdate = true;
      r.setRenderTarget(big); r.setClearColor(0, 0); r.clear(true, true, false); r.render(scene, cam); down.uniforms.uT.value.set(SH.TILE * K, 0.9, hw, zz); down.render(r, dst, i); });
    const gl = r.getContext(); r.setRenderTarget(null); r.setClearColor(oldC, oldA); for (const t of dst.textures) { r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(t).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } r.state.unbindTexture(); big.dispose(); mlN.dispose(); mlF.dispose(); mb.dispose();
    down.material.dispose(); Pass.all.delete(down);
    // Only the per-view transforms belong to these temporary draws.
    // Leave the shared bark attributes and both street index buffers alive.
    for (const g of junk) {
      g.setIndex(null);
      for (const k in this.wood.geo.attributes) g.deleteAttribute(k);
      g.dispose();
    }
    this.tImp = dataTex(info, 4, n, THREE.FloatType, THREE.RGBAFormat); const Ui = { tImp: { value: this.tImp }, tImpA: { value: dst.textures[0] }, tImpB: { value: dst.textures[1] }, uPix: this.uPix, uLod: this.uLod, uFarS: { value: 1e5 }, uMinR: { value: 0 }, uReach: { value: 1e9 }, uDeep: this.uDeep = { value: 0.05 }, uDeepFar: this.uDeepFar = { value: 1 } }; this.impMat = this.many({ name: 'tree-impostor', vert: SH.IMP_V, frag: SH.IMP_F, shadowFrag: SH.IMP_S, uniforms: Ui, side: THREE.DoubleSide });
  }
  // The individual whose size and proportions fit best; ties go to the seed.
  pick(id, H, R, seed) { let b = null, bc = 1e9; for (const m of this.species[id] ?? []) { const c = Math.abs(Math.log(H / m.H)) + 0.6 * Math.abs(Math.log((R / H) / (m.R / m.H))) + ((seed * 7919 + m.k * 0.618) % 1) * 0.35; if (c < bc) { bc = c; b = m; } } return b; }
  forest(list, o) { return new Forest(this, list, o); }
  // Single leaves for the crowns next to the lens (near.js). Asked for once the first picture stands; soft: somebody is looking around already. From then on every wood has them.
  closeUp(soft = true) { return this.opening ??= import('./near.js').then(async m => { const N = new m.CloseUp(this); await N.open(soft); const t = this.tModel, a = t.image.data; for (const q of this.models) if (N.at[q.S.fol]) a[q.i * 3 * TALL * 4 + 3] = 1; t.needsUpdate = true; return this.near = N; }); }
  // The wood of old pollards seen from close by (old/wood.js), asked for when a lens comes near the first of them, and again in finer grain when a film is taken.
  ancient(forest) { const e = this.engine, go = this.aged ??= import('./old/wood.js').then(m => this.oldWood = new m.OldWood(this)); (e.baking ??= []).push(go.then(w => { w.join(forest); return w.build(); }).catch(x => console.warn('[sf] old trees', x))); }
  // Fallen leaves round the trees of one wood (litter.js), asked for in the same way. ground: { height, what, known }
  shed(forest, ground, soft = true) { return this.shedding ??= import('./litter.js').then(async m => { const L = await new m.Litter(this, ground).open(soft); forest.litter = L; return L; }); }
  // A way through the crowns for the camera of a film: way [[x, y, z], …], up to GAPS places in metres of the city; nothing of a tree is drawn nearer to the line through them than r metres, and what would hang in the air beyond it goes as well. The same in every picture, its shade too. null: everything as it has grown.
  gap(way, r = 2) { const { uGap, uGaps } = this.U, n = Math.min(way?.length ?? 0, GAPS); for (let i = 0; i < n; i++) uGap.value[i].set(...way[i], r); uGaps.value = n; }
  // Everything a helper needs to lay out a forest; the answer goes to forest() as `laid`. -> arguments of layout()
  // The first picture waits for these heights. Give the browser a turn about
  // every 8 ms, then resume ahead of other loading jobs if possible. Later
  // woods leave time for the moving picture after every batch.
  async order(src, more, opening = false) {
    const it = toLay(this, src, more);
    let since = performance.now();
    for (;;) {
      const { value, done } = it.next();
      if (done) return value;
      if (opening && performance.now() - since < 8) continue;
      if (opening && globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(r => setTimeout(r, 0));
      since = performance.now();
    }
  }
}

// What layout() needs to know, all of it plain, so that a helper can do it. Only the page knows where the ground is: it works out the foot of every tree, and in the measured streets round Lombard and Hyde which of them stand on a sidewalk.
// It stops for breath every now and then (yield).
function* toLay(lib, src, { groundAt = null, coarse = null, paved = null } = {}) {
  const models = lib.models.map(m => ({ id: m.id, k: m.k, H: m.H, R: m.R, i: m.i, lee: m.S.lee, vary: m.S.vary })); if (Array.isArray(src)) return [src, models, {}];
  const { n, species, hero, own, data } = src, o = { n, species, hero, own }; for (const k of ['at', 'size', 'kind', 'seed', 'tint', 'cuts', 'cut']) o[k] = data[k]?.array; const P = o.at, K = o.kind, U = data.rise?.array, foot = new Float32Array(n), bare = new Uint8Array(n);
  for (let i = 0, c = 0; i < n; i++) { if (K[i * 4] === 255) continue; const x = P[i * 2], z = P[i * 2 + 1]; if (U?.[i] > -32768) foot[i] = coarse(x, z) + U[i] / 100; else if (groundAt) { foot[i] = groundAt(x, z); c += 9; } if (paved && x > HOME[0] && z > HOME[1] && x < HOME[2] && z < HOME[3]) { bare[i] = paved(x, z) ? 1 : 0; c += 9; } if (++c > 60000) { c = 0; yield; } }
  return [o, models, { foot, bare }];
}

// ---- Many trees: levels of detail near the camera, impostors beyond ------------------------------------------------------------------------------------------------------------------
const BAND = 0.12;
export class Forest {
  // src: the `trees` entry of trees.bin or a list, as layout.js wants it. groundAt(x, z) gives the height of the ground for those trees of the file that bring none, coarse(x, z) the coarse ground above which the others give theirs, paved(x, z) says whether a place in the
  // measured streets is a sidewalk. laid: what layout() makes of it, if a helper has done that already.
  constructor(lib, src, { impostors = true, laid = null, reach = 0, ...more } = {}) { // reach: nothing of this wood is drawn further away than so many metres (0: no limit)
    const now = () => { const it = toLay(lib, src, more); let r; do r = it.next(); while (!r.done); return layout(...r.value); };
    this.lib = lib; const e = this.engine = lib.engine, T0 = performance.now(), { G, ...L } = laid ?? now(); Object.assign(this, L); const rows = G.length / (ROW * PER * 4);
    // Every view, shadow and crown survey samples the same fixed texture.
    // Culling uses the separate columns in L after the packed rows have gone.
    const table = { tTree: { value: spend(dataTex(G, ROW * PER, rows, THREE.UnsignedIntType, THREE.RGBAIntegerFormat, 'RGBA32UI')) } };
    const uNear = this.uNear = { value: new THREE.Vector2() }; this.table = table; this.close = null; // the crowns next to the lens, once near.js has come
    this.stats = {}; this.impostors = impostors; this.reach = reach; const S = lib.shared(), set = (scene, pass) => { const g = (q, mat, room, more) => new Group(e, scene, q.geo, mat[pass], q, { uniforms: { ...table, ...more }, name: mat[pass].name, room }); return { bark: g(S.bark, lib.barkMat), near: g(S.leaf, lib.leafMat, undefined, { uNear }), far: g(S.leaf, lib.farMat), imp: impostors ? g(S.quad, lib.impMat, 2048, { uFarS: { value: 1e5 }, uMinR: { value: 0 }, uReach: { value: 1e9 } }) : null }; };
    this.positions = { texture: table.tTree.value, across: ROW, stride: PER }; this.aged = lib.models.some(m => m.S.old) ? Array.from({ length: this.n }, (_, i) => i).filter(i => lib.models[this.M[i]].S.old) : [];
    this.view = set(e.opaque, 'main'); this.casts = e.shadows.cams.map(() => set(e.casters, 'shadow'));
    const far = this.view.far, before = far.onBeforeRender;
    far.onBeforeRender = (r, scene, cam, geo, mat) => {
      const { tBlock, uBlock } = lib.farMat.main.uniforms;
      uBlock.value = !!lib.cover && scene === e.opaque && cam === e.camera && cam.reversedDepth && r.getRenderTarget() === e.gb && mat === lib.farMat.main;
      if (uBlock.value) tBlock.value = lib.cover();
      before(r, scene, cam, geo, mat);
    };
    this.ms = performance.now() - T0; (e.sets ??= []).push(this);
  }
  key(cx, cz) { return keyIn(this.bw, cx, cz); }
  put(i, l, fade, G) { const p = this.M[i] * 3 + l, near = l === 0 && G.old ? this.old.share(this, i) : 0; if (near > 0) G.old.put(p, i, near); if (near < 1) G.bark.put(p - (l > 0 && this.stout && G === this.view ? 1 : 0), i, near > 0 ? -near : fade); /* next to the lens an old pollard has wood of its own */ (this.lib.kind[p] < 2 ? G.near : G.far).put(p, i, fade); }
  fill(cam, pass, eye, reach, level, G, far = this.lib.uLod.value.z) {
    const mask = pass === 'main' && this.engine.opaque.roomMask;
    aim(cam); G.bark.begin(); G.near.begin(); G.far.begin(); G.old?.begin(); if (this.visible === false) reach = -1e9;
    const { step, sooner, near: inset } = this.columns;
    const { C, D, S, start } = this, x0 = Math.max(0, Math.floor((eye.x - reach) / CELL) - this.cx0), x1 = Math.min(this.bw * WIDE - 1, Math.floor((eye.x + reach) / CELL) - this.cx0), z0 = Math.max(0, Math.floor((eye.z - reach) / CELL) - this.cz0), z1 = Math.min(this.bh * WIDE - 1, Math.floor((eye.z + reach) / CELL) - this.cz0); let trees = 0;
    if (this.n) for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) { const k = this.key(a, b), e = start[k + 1]; let i = start[k]; if (i === e) continue; const q = k * 4, sx = S[q], sy = S[q + 1], sz = S[q + 2], sr = S[q + 3], all = sees(sx, sy, sz, sr); if (all < 0 || mask && mask.hides(sx, sy, sz, sr + 1)) continue; const X = eye.x - sx, Y = eye.y - sy, Z = eye.z - sz, near = Math.sqrt(X * X + Y * Y + Z * Z) - sr - 9; for (; i < e; i++) { const d0 = i * step, scale = D[d0 + sooner]; if (near * scale > far) { if (e - start[k] > 24) break; continue; } const x = C[i * 4], y = C[i * 4 + 1], z = C[i * 4 + 2], u = x - eye.x, v = y - eye.y, w = z - eye.z, d = Math.max(0, Math.sqrt(u * u + v * v + w * w) - D[d0 + inset]) * scale; if (d > far || (!all && sees(x, y, z, C[i * 4 + 3]) < 0)) continue; if (mask && mask.hides(x, y, z, C[i * 4 + 3] + 1)) continue; level(i, d, scale); trees++; } }
    G.bark.end(); G.near.end(); G.far.end(); G.old?.end();
    // Far trees: whole blocks where they are fully in view or thinly planted, single chunks otherwise. The small shadow cascades never reach that far.
    const I = G.imp; if (I) { I.spans(true); if (this.visible !== false && !(pass === 'shadow' && cam.right < 100)) for (const o of this.blocks) { const s = o.s; if (this.reach && Math.hypot(s.center.x - eye.x, s.center.y - eye.y, s.center.z - eye.z) - s.radius > this.reach * (this.zoom ?? 1)) continue; const v = sees(s.center.x, s.center.y, s.center.z, s.radius); if (v < 0 || mask && mask.hides(s.center.x, s.center.y, s.center.z, s.radius + 1)) continue; if (v || o.kids.length < 2 || o.b - o.a < 2500) I.span(0, o.a, o.b - o.a); else for (const c of o.kids) if (sees(c.s.center.x, c.s.center.y, c.s.center.z, c.s.radius) >= 0) I.span(0, c.a, c.b - c.a); } I.spans(false); }
    this.stats[pass] = { trees, runs: I?._multiDrawCount };
  }
  // Old pollards round the lens: how near they are decides who draws their wood.
  age(eye) { const { lib, C, aged } = this; lib.oldWood?.eye.copy(eye); const film = !!this.engine.shutter; if (this.asked >= 1 + film) return; for (const i of aged) if (Math.hypot(C[i * 4] - eye.x, C[i * 4 + 2] - eye.z) < 120) { this.asked = 1 + film; lib.ancient(this); return; } }
  main(cam) {
    if (this.aged.length) this.age(cam.position);
    const h = this.engine.h || 1080; this.lib.uPix.value = 2 * Math.tan(cam.fov * Math.PI / 360) / h;
    const k = this.lib.lodScale * clamp((h / 1080 * Math.tan(Math.PI * 25 / 180) / Math.tan(cam.fov * Math.PI / 360)) ** (this.engine.fine ? 1 : 0.75), 0.6, 4), L = this.lib.uLod.value, near = this.nearest(cam, k), film = this.engine.shutter && this.engine.finer > 1 ? Math.sqrt(this.engine.finer) : 1, lone = near?.fine ? (near.r + 10) / (1 - BAND) : 0; this.stout = film > 1; /* and its stems one level finer than their leaves: a trunk of nine sides beside one of thirty-six had a fringe of dots where the two cross */ L.set(Math.max(25 * k * film, lone), 80 * k * film, this.impostors ? 250 * k * film : 1e5, L.w); /* a film that is recorded sees every level farther off, and the finest at least as far as single leaves stand */ if (this.reach && this.view.imp) this.view.imp.own.uReach.value = this.reach * (this.zoom = k);
    const F = [L.x, L.y, L.z], G = this.view, fallen = this.force ? null : this.litter; fallen?.begin(cam.position); this.fill(cam, 'main', cam.position, Math.min(L.z, 2000) + 20, (i, d, scale) => { let l = 0; const own = lone ? d / scale : d; /* then a small tree keeps its leaves as far as a big one */ if (own > F[0]) { l = 1; if (d > F[1]) l = 2; } else d = own; if (l === 0) near?.take(i); if (d < 60) fallen?.take(this, i); if (this.force != null) return this.put(i, this.force, 1, G); const t = (F[l] - d) / (F[l] * BAND); if (t < 1) { this.put(i, l, Math.max(0.001, t), G); if (l < 2) this.put(i, l + 1, -Math.max(0.001, t), G); } else this.put(i, l, 1, G); }, G); near?.end(); fallen?.end();
  }
  nearest(cam, k) { const N = this.lib.near; this.uNear.value.set(0, 0); if (!N || this.force) return null; this.close ??= N.crowns(this); this.close.begin(cam.position, N.reach * k); return this.close; }
  shadow(cam, eye) {
    const n = this.engine.shadows.cams.indexOf(cam); this.casts.forEach(G => { for (const k in G) if (G[k]) G[k].visible = false; }); const G = this.casts[n]; if (!G) return;
    // In the two wide cascades a texel is 17 and 88 cm: impostors cast the same shade there for a fraction of the triangles.
    const R = cam.right, L = this.lib.uLod.value; if (!L.z) return; const far = this.forceS === 3 ? 0 : this.impostors && !this.meshShade ? Math.min(L.z, R > 500 ? 0 : R > 100 ? 70 : 1e9) : L.z, reach = far ? Math.min(far, R * 1.9 + (R > 500 ? 0 : 120)) + 20 : -1e9, near = R < 20 ? 30 : R < 100 ? 10 : 0, mid = R < 20 ? 1e9 : R < 100 ? 52 : 45; if (G.imp) { G.imp.own.uFarS.value = far; G.imp.own.uMinR.value = R > 500 ? 1.7 : R > 100 ? 1.05 : 0; }
    this.fill(cam, 'shadow', eye, reach, (i, d) => { const f = this.forceS ?? this.force; if (f != null) return this.put(i, f, 1, G); const l = d < near ? 0 : d < mid ? 1 : 2, end = l === 0 ? near : l === 1 ? mid : far, t = l < 2 || this.impostors ? (end - d) / (end * BAND) : 1; if (t >= 1) return this.put(i, l, 1, G); this.put(i, l, Math.max(0.001, t), G); if (l < 2) this.put(i, l + 1, -Math.max(0.001, t), G); }, G, far);
  }
  dispose() { const e = this.engine; for (const G of [this.view, ...this.casts]) for (const k in G) G[k]?.removeFromParent(); e.sets.splice(e.sets.indexOf(this), 1); }
}
