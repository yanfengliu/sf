// Heads for a lens that comes near: whoever is within four metres gets skin with pores, gloss and shade of its own over what the body draws by itself (draw.js). It comes in with distance, from nothing at FAR to all of it at NEAR, so nothing jumps, and at most SEATS heads have it at once, the nearest.
// Shapes and pictures are made in a helper the first time somebody comes within SOON (build.worker.js); until then, and where that fails, one sees the body as the city shows it.
//   const faces = new Faces(crowd.draw)        FolkDraw does it once somebody is near (draw.heads); the engine calls it from then on
//   await faces.settle()                       for stills: waits until everybody near has theirs, all of it at once
//   p.fair, p.room.here                        what it tells the body: how near (0 to 1, for the colour of skin, tone.js), and the light at their head (light.js)
import * as THREE from 'three';
import { gMaterial } from '../../../../engine/materials.js';
import { Pass, compiled, rt } from '../../../../engine/common.js';
import { ROW } from '../pose.js';
import { CLOSE } from '../cast.js';
import { SIZE } from '../leather.js';
import { SKIN_VERT, SKIN_FRAG, LIGHT, HEADBONE, SEATS, HALF } from './look.js';
import { STRAND_VERT, STRAND_FRAG, RINGS } from './strand.js';
import { ACROSS, DEEP } from './zones.js';
import { traits } from './who.js';
export const NEAR = 2.2, FAR = 4, SOON = 7, KEPT = 16; // metres to the camera, the length of its lens counted in; for how many bodies shapes are kept
const u = v => ({ value: v }), V4 = () => new THREE.Vector4(), V3 = () => new THREE.Vector3(), { min, max, hypot } = Math, ease = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const helper = { last: 0, open: new Map(), w: null }; // one for all, it stays
const ask = (job, args) => new Promise((ok, no) => { if (!helper.w) { const w = helper.w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: { id, out, error } }) => { const q = helper.open.get(id); helper.open.delete(id); if (error) q.no(new Error(error)); else q.ok(out); }; w.onerror = e => { for (const q of helper.open.values()) q.no(new Error('face/build.worker.js: ' + e.message)); helper.open.clear(); }; } helper.open.set(++helper.last, { ok, no }); helper.w.postMessage({ id: helper.last, job, args }); });
const layers = (a, n, depth, repeat) => { const t = new THREE.DataArrayTexture(a, n, n, depth); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = repeat ? 8 : 1; t.needsUpdate = true; return t; };
// Hairs as a shape for the card: one ribbon, drawn once for each
const ribbon = () => { const p = [], I = []; for (let r = 0; r < RINGS; r++) { p.push(-1, r / (RINGS - 1), 0, 1, r / (RINGS - 1), 0); if (r) I.push(r * 2 - 2, r * 2 - 1, r * 2, r * 2, r * 2 - 1, r * 2 + 1); } return [new THREE.BufferAttribute(new Float32Array(p), 3), new THREE.BufferAttribute(new Uint16Array(I), 1)]; };
let strip = null; const strands = h => { strip ??= ribbon(); const g = new THREE.InstancedBufferGeometry(), put = (n, a, norm) => { const q = new THREE.InstancedBufferAttribute(a, 4, norm); if (n === 'aI') q.gpuType = THREE.IntType; g.setAttribute(n, q); }; g.setAttribute('position', strip[0]); g.setIndex(strip[1]); put('aI', h.aI); put('aD', h.aD); put('aB', h.aB); put('aC', h.aC, true); put('aK', h.aK, true); put('aP', h.aP, true); g.instanceCount = h.n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
const FIRST = CLOSE.map((_, i) => CLOSE.slice(0, i).reduce((s, n) => s + n, 0)); // the large pictures lie in groups (cast.js)

export class Faces {
  constructor(draw) { Object.assign(this, { draw, engine: draw.engine, state: 0, heads: new Map(), seats: [], on: true, rooms: false, light: null, tLit: u(null), px: u(0) }); /* state: 0 not asked for yet, 1 on the way, 2 there, 3 failed. rooms: whether a head in a room is lit by each of its windows and lamps or, as its body, by their average; off until that has been judged in pictures. light: the light of the rooms (interiors/light.js), known from the first person who says in which of its lines they are (crowd.lit) */ (draw.engine.sets ??= []).push(this); }
  start() {
    this.state = 1; return this.begun = Promise.all([ask('relief'), ask('zones')]).then(([r, z]) => {
      this.relief = layers(r.data, SIZE, 4, true); this.zone = layers(z.data, ACROSS, DEEP, false); this.lost = r.lost; const s = this.seats[0] ??= this.make(0); return compiled(this.engine.r, s.skin.material, s.hair.material); }).then(() => { this.state = 2; }, e => { console.error('[sf] near faces', e); this.state = 3; }); }
  // One place for a head: its mesh with numbers of its own and the shader of all
  make(i) {
    const S = this.draw.shared, own = { uHead: u(V4()), uWho: u(V4()), uMore: u(V4()), uPic: u(V4()), uLit: u(V4()), uTurn: u(new THREE.Matrix3()), uNear: u(0), uBright: u(0), uTone: u(V3()), tHC: u(null), tHN: u(null) };
    const shared = { tPt: S.tPt, tBw: S.tBw, tPos: S.tPos, tOld: S.tOld, tNrm: S.tNrm, uAnchor: S.uAnchor, tSC: S.tSC, tSN: S.tSN, uFew: S.uFew, tRelief: u(this.relief), tZone: u(this.zone), uLost: u(this.lost), tLit: this.tLit };
    const mat = gMaterial({ name: 'face-skin', vert: SKIN_VERT, frag: SKIN_FRAG, side: THREE.DoubleSide, uniforms: { ...shared, ...own } }), m = new THREE.Mesh(undefined, mat.main); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; this.engine.opaque.add(m);
    const hair = gMaterial({ name: 'face-hair', vert: STRAND_VERT, frag: STRAND_FRAG, side: THREE.DoubleSide, uniforms: { tPos: S.tPos, tOld: S.tOld, tNrm: S.tNrm, tPt: S.tPt, tBw: S.tBw, uAnchor: S.uAnchor, tLit: this.tLit, uPx: this.px, uHead: own.uHead, uLit: own.uLit, uTurn: own.uTurn, uNear: own.uNear } }), g = new THREE.Mesh(undefined, hair.main); g.frustumCulled = false; g.matrixAutoUpdate = false; g.visible = false; this.engine.opaque.add(g); return { i, own, skin: m, hair: g, p: null }; }
  // The table with the light on each head, for people in rooms: which line of the light of the rooms somebody stands in, -1 for none or not yet
  line(p) {
    const q = p.room; if (!this.rooms || !p.light || !(q?.room.slot >= 0) || (this.light ??= q.of) !== q.of) return -1;
    if (!this.pass) { this.tiny = rt(HALF.W, SEATS, { filter: THREE.NearestFilter }); this.tLit.value = this.tiny.texture; this.at = Array.from({ length: SEATS }, () => new THREE.Vector4(0, 0, 0, -1)); this.pass = new Pass(LIGHT, { ...this.light.u, uAt: u(this.at) }, { name: 'face-light' }); this.lamps = compiled(this.engine.r, this.pass).then(() => { this.lit = true; }, e => console.error('[sf] near faces, light of rooms', e)); } return this.lit ? q.room.slot : -1; }
  // The head of a body, made the first time it is wanted
  head(v) {
    if (!this.state) this.start(); let h = this.heads.get(v.k); if (h) return h; h = { k: v.k, geo: null, used: performance.now(), who: traits(v.it, v.k) }; this.heads.set(v.k, h);
    h.made = ask('head', { k: v.k }).then(o => { const g = h.geo = new THREE.BufferGeometry(), put = (n, a, size, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); const I = new THREE.BufferAttribute(Uint16Array.from(o.aI), 2); I.gpuType = THREE.IntType; g.setAttribute('aI', I); put('aUv', o.aUv, 2, true); const s = new THREE.InterleavedBuffer(o.aS, 8); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(s, 4, 0, true)); g.setAttribute('aZ', new THREE.InterleavedBufferAttribute(s, 4, 4, true)); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(o.n), 1)); g.setIndex(new THREE.BufferAttribute(o.T, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); h.hair = strands(o.hair); h.t0 = performance.now(); }, e => { console.error('[sf] near head', e); h.failed = true; });
    if (this.heads.size > KEPT) { let old = null; const now = performance.now(); for (const q of this.heads.values()) if (q.geo && now - q.used > 8000 && (!old || q.used < old.used)) old = q; if (old) { this.heads.delete(old.k); old.geo.dispose(); old.hair.dispose(); } } return h; }
  // How far a head is from the lens, in metres of a lens of ordinary length
  far(p, cam) { const h = p.head, c = cam.position, z = 2.1445 / cam.projectionMatrix.elements[5]; return z * (h ? hypot(h[0] - c.x, h[1] - c.y, h[2] - c.z) : hypot(p.x - c.x, p.y + p.H * .92 - c.y, p.z - c.z)); }
  who(cam) { const L = []; for (const p of this.draw.list) if (p.slot >= 0 && p.far < SOON + 2) { const d = this.far(p, cam); if (d < SOON) L.push([d, p]); } return L.sort((a, b) => a[0] - b[0]); }
  async settle(cam = this.engine.camera) { const L = this.who(cam).filter(q => q[0] < FAR).slice(0, SEATS); if (!L.length) return; if (!this.state) this.start(); await this.begun; await Promise.all(L.map(([, p]) => { this.line(p); return this.head(p.v).made; })); await this.lamps; for (const h of this.heads.values()) h.t0 = -1e6;
    if (!L.some(([, p]) => p.head && this.line(p) >= 0)) return; await this.reading; this.main(cam); this.still = true; await this.tellBody(performance.now(), 0); this.still = false; }
  // Before every picture: who has a seat
  main(cam) {
    for (const s of this.seats) { s.skin.visible = s.hair.visible = false; if (s.p) s.p.fair = 0; s.p = null; } if (!this.on || this.draw.force > 0) return; const L = this.who(cam), now = performance.now(); let n = 0, next = null; this.px.value = 2 / (cam.projectionMatrix.elements[5] * this.engine.h);
    for (const [d, p] of L) { const h = this.heads.get(p.v.k); if (!h) { next ??= p; continue; } if (!h.geo || this.state !== 2 || d >= FAR || n >= SEATS || !this.draw.seen(p)) continue; h.used = now; this.seat(this.seats[n] ??= this.make(n), p, h, ease(FAR, NEAR, d) * min(1, (now - h.t0) / 500)); n++; }
    if (next && ![...this.heads.values()].some(h => !h.geo && !h.failed)) this.head(next.v);
    let any = false; for (let i = 0; i < n; i++) { const s = this.seats[i], h = s.p.head, l = h ? this.line(s.p) : -1; this.at?.[i].set(h?.[0] ?? 0, h?.[1] ?? 0, h?.[2] ?? 0, l); if (l >= 0) { any = true; s.own.uLit.value.w = 2; } } if (any) { for (let i = n; i < SEATS; i++) this.at[i].w = -1; this.pass.render(this.engine.r, this.tiny); this.engine.r.setRenderTarget(null); this.tellBody(now); } }
  // Clothes, hair and hands know their room only as three numbers, an average over all of it (crowd.lit). Where the table has the light of the very place, they get that, or a face at a window would shine out of dark clothes. Read back without waiting for it, five times a second.
  tellBody(now, at = 200) {
    if (this.reading || !this.tiny || now - (this.read ?? -1e9) < at) return this.reading; this.read = now; const r = this.engine.r, W = HALF.W, who = this.at.map((a, i) => (a.w >= 0 ? [this.seats[i].p.room, a.w] : null)), b = this.back ??= new Uint16Array(W * SEATS * 4), H = THREE.DataUtils.fromHalfFloat;
    return this.reading = r.readRenderTargetPixelsAsync(this.tiny, 0, 0, W, SEATS, b).then(() => { who.forEach((q, i) => { if (!q) return; const [o, line] = q, l = [0, 0, 0]; for (let c = 0; c < 3; c++) { for (let x = 0; x < W; x++) l[c] += H(b[(i * W + x) * 4 + c]) * (x < HALF.WAY ? 1 / 6 : x >= HALF.WIN && x < HALF.TO || x >= HALF.LAMP ? 1 / 4 : 0); l[c] /= .64; } if (l.every(v => v >= 0 && v < 1e4) && l[1] > 0) o.here = { line, l, at: performance.now(), from: o.here?.line === line && now - o.here.at < 3000 ? o.here.from : this.still ? -1e9 : now }; }); }, () => {}).then(() => { this.reading = null; }); }

  seat(s, p, h, near) {
    const D = this.draw, M = D.out, r = p.row * ROW + HEADBONE * 12, o = s.own, q = p.pic, w = h.who, m = s.skin; m.geometry = h.geo; m.visible = true; s.hair.geometry = h.hair; s.hair.visible = h.hair.instanceCount > 0; s.p = p; o.uHead.value.set(p.slot, p.v.base, 1, s.i); o.uWho.value.fromArray(w.skin); o.uMore.value.fromArray(w.more); o.uNear.value = p.fair = near; o.uBright.value = w.bright; o.uTone.value.fromArray(w.tone); const k = hypot(M[r], M[r + 1], M[r + 2]) || 1; o.uTurn.value.set(M[r] / k, M[r + 4] / k, M[r + 8] / k, M[r + 1] / k, M[r + 5] / k, M[r + 9] / k, M[r + 2] / k, M[r + 6] / k, M[r + 10] / k);
    const z = q ? q.z : 0; let g = 0; while (g + 1 < FIRST.length && z >= FIRST[g + 1]) g++; o.tHC.value = D.shared['tBC' + g].value; o.tHN.value = D.shared['tBN' + g].value; o.uPic.value.set(p.v.k, (z - FIRST[g]) * 2 + 1, q ? min(1, (performance.now() - q.t0) / 500) : 0, 0);
    const l = D.light(p); if (l) o.uLit.value.set(l.x ?? l[0], l.y ?? l[1], l.z ?? l[2], 1); else o.uLit.value.set(0, 0, 0, 0); m.material.uniformsNeedUpdate = s.hair.material.uniformsNeedUpdate = true; }
  shadow() {} movers() {}
}
