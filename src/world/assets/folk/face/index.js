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
import { SKIN_VERT, SKIN_FRAG, LIGHT, HEADBONE, SEATS, ROWS, HALF } from './look.js';
import { STRAND_VERT, STRAND_FRAG, RINGS } from './strand.js';
import { ACROSS, DEEP } from './zones.js';
import { traits, GROWN, HAIRS } from './who.js';
import { ask, soon, LIMIT, AGAIN } from './helper.js';
import { measured, ABOVE } from './from.js';
export const CLOSEST = 1.4, NEAR = 2.8, FAR = 4, SOON = 7, KEPT = 16, ROUND = 4; // CLOSEST: all of the rounder shape, for the ROUND nearest; metres to the camera, the length of its lens counted in; for how many bodies shapes are kept
const u = v => ({ value: v }), V4 = () => new THREE.Vector4(), V3 = () => new THREE.Vector3(), { min, max, hypot } = Math, ease = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const layers = (a, n, depth, repeat) => { const t = new THREE.DataArrayTexture(a, n, n, depth); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = repeat ? 8 : 1; t.needsUpdate = true; return t; };
// Hairs as a shape for the card: one ribbon, drawn once for each
const ribbon = n => { const p = [], I = []; for (let r = 0; r < n; r++) { p.push(-1, r / (n - 1), 0, 1, r / (n - 1), 0); if (r) I.push(r * 2 - 2, r * 2 - 1, r * 2, r * 2, r * 2 - 1, r * 2 + 1); } return [new THREE.BufferAttribute(new Float32Array(p), 3), new THREE.BufferAttribute(new Uint16Array(I), 1)]; };
const strips = new Map(), strands = h => { const n = h.rings || RINGS /* curls need more points on their way */; if (!strips.has(n)) strips.set(n, ribbon(n)); const strip = strips.get(n), g = new THREE.InstancedBufferGeometry(), put = (n, a, norm) => { const q = new THREE.InstancedBufferAttribute(a, 4, norm); if (n === 'aI') q.gpuType = THREE.IntType; g.setAttribute(n, q); }; g.setAttribute('position', strip[0]); g.setIndex(strip[1]); put('aI', h.aI); put('aD', h.aD); put('aB', h.aB); put('aC', h.aC, true); put('aK', h.aK, true); put('aP', h.aP, true); g.instanceCount = h.n; g.userData = { all: h.n, first: h.first, most: h.most }; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); return g; };
const NOTHING = new THREE.BufferGeometry(), FIRST = CLOSE.map((_, i) => CLOSE.slice(0, i).reduce((s, n) => s + n, 0)); // the large pictures lie in groups (cast.js)

export class Faces {
  constructor(draw) { Object.assign(this, { draw, engine: draw.engine, state: 0, heads: new Map(), seats: [], on: true, rooms: true, light: null, tLit: u(null), px: u(0), told: new Map(), rows: [], single: new THREE.Scene() }); this.single.matrixWorldAutoUpdate = false; /* state: 0 not asked for yet, 1 on the way, 2 there, 3 failed. rooms: whether a head in a room is lit by each of its windows and lamps or, as its body, by their average. light: the light of the rooms (interiors/light.js), known from the first person who says in which of its lines they are (crowd.lit). told: whose bodies have the light at their head. rows: the room and its line for each line of the table */ (draw.engine.sets ??= []).push(this); const e = draw.engine, was = e.beforeLight; e.beforeLight = (...a) => { was?.apply(e, a); this.late(); }; }
  start() {
    this.state = 1; return this.begun = Promise.all([ask('relief'), ask('zones')]).then(([r, z]) => {
      this.relief = layers(r.data, SIZE, 4, true); this.zone = layers(z.data, ACROSS, DEEP, false); this.lost = r.lost; const s = this.seats[0] ??= this.make(0); return compiled(this.engine.r, s.skin.material, ...(GROWN || HAIRS ? [s.hair.material] : [])); }).then(() => { this.state = 2; }, e => { console.error('[sf] near faces', e); this.state = 3; this.again = performance.now() + AGAIN; }); }
  // One place for a head: its mesh with numbers of its own and the shader of all
  make(i) {
    const S = this.draw.shared, own = { uHead: u(V4()), uWho: u(V4()), uMore: u(V4()), uPic: u(V4()), uPart: u(V4()), uLit: u(V4()), uTurn: u(new THREE.Matrix3()), uNear: u(0), uFine: u(0), uHair: u(0), uCap: u(0), uBright: u(0), uBeard: u(0), uTone: u(V3()), tHC: u(null), tHN: u(null) };
    const shared = { tPt: S.tPt, tBw: S.tBw, tWho: S.tWho, tPos: S.tPos, tOld: S.tOld, tNrm: S.tNrm, uAnchor: S.uAnchor, uFrom: S.uFrom, tSC: S.tSC, tSN: S.tSN, uFew: S.uFew, tRelief: u(this.relief), tZone: u(this.zone), uLost: u(this.lost), tLit: this.tLit };
    const mat = gMaterial({ name: 'face-skin', vert: SKIN_VERT, frag: SKIN_FRAG, side: THREE.DoubleSide, uniforms: { ...shared, ...own } }), m = new THREE.Mesh(undefined, mat.main); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; this.engine.opaque.add(m);
    const hair = gMaterial({ name: 'face-hair', vert: STRAND_VERT, frag: STRAND_FRAG, side: THREE.DoubleSide, uniforms: { tPos: S.tPos, tOld: S.tOld, tNrm: S.tNrm, tPt: S.tPt, tBw: S.tBw, uAnchor: S.uAnchor, uFrom: S.uFrom, tLit: this.tLit, uPx: this.px, uHead: own.uHead, uLit: own.uLit, uTurn: own.uTurn, uNear: own.uNear } }), g = new THREE.Mesh(undefined, hair.main); g.frustumCulled = false; g.matrixAutoUpdate = false; g.visible = false; this.single.add(g); return { i, own, skin: m, hair: g, p: null }; }
  // The table with the light on each head, for people in rooms: which line of the light of the rooms somebody stands in, -1 for none or not yet
  line(p) {
    const q = p.room; if (!this.rooms || !p.light || !(q?.room.slot >= 0) || (this.light ??= q.of) !== q.of) return -1;
    if (!this.pass) { this.tiny = rt(HALF.W, ROWS, { filter: THREE.NearestFilter }); this.tLit.value = this.tiny.texture; this.at = Array.from({ length: ROWS }, () => new THREE.Vector4(0, 0, 0, -1)); this.pass = new Pass(LIGHT, { ...this.light.u, uAt: u(this.at) }, { name: 'face-light' }); this.lamps = compiled(this.engine.r, this.pass).then(() => { this.lit = true; }, e => console.error('[sf] near faces, light of rooms', e)); } return this.lit ? q.room.slot : -1; }
  // The head of a body, made the first time it is wanted
  head(v) {
    if (!this.state || this.state === 3 && performance.now() > this.again) this.start(); let h = this.heads.get(v.k); if (h && !(h.failed && performance.now() - h.failed > AGAIN)) return h; h = { k: v.k, geo: null, used: performance.now(), who: traits(v.it, v.k) }; this.heads.set(v.k, h);
    h.made = ask('head', { k: v.k, file: v.file, at: v.at }).then(o => { const g = h.geo = new THREE.BufferGeometry(), put = (n, a, size, norm) => g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); const I = new THREE.BufferAttribute(o.aI, 4); I.gpuType = THREE.IntType; g.setAttribute('aI', I); put('aUv', o.aUv, 2, true); const s = new THREE.InterleavedBuffer(o.aS, 8); g.setAttribute('aS', new THREE.InterleavedBufferAttribute(s, 4, 0, true)); g.setAttribute('aZ', new THREE.InterleavedBufferAttribute(s, 4, 4, true)); g.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(o.all), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); const f = h.fine = g.clone(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); g.setIndex(new THREE.BufferAttribute(o.T, 1)); f.setIndex(new THREE.BufferAttribute(o.T2, 1)); h.hair = strands(o.hair); h.part = o.part; h.beard = o.beard; /* a real one, no stubble then */ h.t0 = performance.now(); }, e => { console.error('[sf] near head', e); h.failed = performance.now(); });
    return h; }
  // Heads nobody looks at are let go, the oldest first: at once down to the limit, and after a minute all of them
  tidy(now) {
    if (now < (this.next ?? 0)) return; this.next = now + 1000; let over = this.heads.size - KEPT; for (const h of [...this.heads.values()].filter(h => h.geo && now - h.used > 2000).sort((a, b) => a.used - b.used)) if (over-- > 0 || now - h.used > 60000) {
      this.heads.delete(h.k); for (const s of this.seats) { if (s.skin.geometry === h.geo || s.skin.geometry === h.fine) s.skin.geometry = NOTHING; if (s.hair.geometry === h.hair) s.hair.geometry = NOTHING; } /* a hidden place would keep it */ h.hair.deleteAttribute('position'); h.hair.setIndex(null); /* the ribbon belongs to all hairs */ h.geo.dispose(); h.fine.dispose(); h.hair.dispose(); } }
  // Where the middle of somebody's head is in the city: from the pose their body is drawn with. p.head will not do, for whoever rides face.js says it in the axes of the vehicle.
  place(p) { const M = this.draw.out, r = p.row * ROW + HEADBONE * 12, [{ c: a }, { c: b }] = p.v.it.eyes, x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2 - .05; if (!M[r] && !M[r + 1] && !M[r + 2]) return [p.x, p.y + p.H * .92, p.z]; /* not posed yet */ return [0, 4, 8].map(k => M[r + k] * x + M[r + k + 1] * y + M[r + k + 2] * z + M[r + k + 3]); }
  // How far a head is from the lens, in metres of a lens of ordinary length
  far(p, cam) { const [x, y, z] = this.place(p), c = cam.position; return 2.1445 / cam.projectionMatrix.elements[5] * hypot(x - c.x, y - c.y, z - c.z); }
  who(cam) { const L = []; for (const p of this.draw.list) if (p.slot >= 0 && p.far < SOON + 2) { const d = this.far(p, cam); if (d < SOON) L.push([d, p]); } return L.sort((a, b) => a[0] - b[0]); }
  async settle(cam = this.engine.camera) { const L = this.who(cam).filter(q => q[0] < FAR).slice(0, SEATS); if (!L.length) return; if (!this.state) this.start(); const end = performance.now() + LIMIT, wait = q => soon(q, end - performance.now()); /* half a minute at most for a still or a film, all together */ await wait(this.begun); await wait(Promise.all(L.map(([, p]) => { this.line(p); return this.head(p.v).made; }))); await wait(this.lamps); for (const h of this.heads.values()) h.t0 = -1e6;
    if (!L.some(([, p]) => this.line(p) >= 0)) return; await this.reading; this.main(cam); this.still = true; await this.tellBody(performance.now(), 0); this.still = false; }
  // Before every picture: who has a seat
  main(cam) {
    for (let i = 0, F = this.draw.from; i < F.length; i++) F[i] = ABOVE[i % 4];
    for (const s of this.seats) { s.skin.visible = s.hair.visible = false; if (s.p) { s.p.fair = 0; if (s.p.slot >= 0) this.draw.fair[s.p.slot] = 0; } s.p = null; } const now = performance.now(); this.tidy(now); if (!this.on || this.draw.force > 0) return; const L = this.who(cam); let n = 0, next = null; this.px.value = 2 / (cam.projectionMatrix.elements[5] * this.engine.h);
    for (const [d, p] of L) { const h = this.heads.get(p.v.k); if (!h || h.failed && now - h.failed > AGAIN) { next ??= p; continue; } h.used = now; if (!h.geo || this.state !== 2 || d >= FAR || n >= SEATS || !this.draw.seen(p)) continue; this.seat(this.seats[n] ??= this.make(n), p, h, ease(FAR, NEAR, d) * min(1, (now - h.t0) / 500), n < ROUND ? ease(NEAR, CLOSEST, d) : 0, ease(NEAR, NEAR - .5, d)); const q = h.hair.userData; h.hair.instanceCount = q.first + Math.round((q.most - q.first) * min(1, max(.2, 1.3 / d)) + (q.all - q.most) * ease(1.25, .8, d)); n++; } // farther away fewer of the loose hairs, and no down
    if (next && ![...this.heads.values()].some(h => !h.geo && !h.failed)) this.head(next.v);
    this.byRooms(n, now); }
  // The light of rooms: a line of the table for each seat, the rest for whoever else is close and in a room
  byRooms(n, now) {
    const step = min(100, now - (this.was ?? now)) / 600, rows = this.rows = [], put = (i, p) => { const l = this.line(p); rows[i] = l < 0 ? null : [p.room, l, p]; this.at?.[i].set(...this.place(p), l); return l >= 0; }; this.was = now;
    let any = false, i = 0; for (; i < n; i++) if (put(i, this.seats[i].p)) { any = true; this.seats[i].own.uLit.value.w = 2; } if (this.rooms) for (const p of this.draw.list) if (i < ROWS && p.slot >= 0 && p.room && !(p.fair > 0) && put(i, p)) { any = true; i++; }
    const here = new Map(rows.filter(Boolean).map(q => [q[0], q[2]])); for (const [o] of this.told) { const h = o.here, p = here.get(o); h.k = p ? max(p.fair ?? 0, min(1, h.k + step)) : h.k - step; if (h.k <= 0 && !p) { o.here = null; this.told.delete(o); } else if (p) for (let c = 0; c < 4; c++) this.draw.from[p.slot * 4 + c] += (h.from[c] - ABOVE[c]) * h.k; }
    if (any) { for (; i < ROWS; i++) this.at[i].w = -1; this.pass.render(this.engine.r, this.tiny); this.engine.r.setRenderTarget(null); this.tellBody(now); } }
  // Clothes, hair and hands know their room only as three numbers, an average over all of it (crowd.lit). Where the table has the light of the very place, they get that, or a face at a window would shine out of dark clothes. Read back without waiting for it, five times a second.
  tellBody(now, at = 200) {
    if (this.reading || !this.tiny || now - (this.read ?? -1e9) < at) return this.reading; this.read = now; const r = this.engine.r, W = HALF.W, who = this.rows, b = this.back ??= new Uint16Array(W * ROWS * 4), H = THREE.DataUtils.fromHalfFloat;
    return this.reading = r.readRenderTargetPixelsAsync(this.tiny, 0, 0, W, ROWS, b).then(() => { who.forEach((q, i) => { if (!q) return; const [o, line, p] = q, { l, from } = measured((x, c) => H(b[(i * W + x) * 4 + c]), HALF); if (l.every(v => v >= 0 && v < 1e4) && l[1] > 0) { o.here = { line, l, from, k: this.still ? 1 : o.here?.line === line ? o.here.k : p.fair ?? 0 }; this.told.set(o, line); } }); }, () => {}).then(() => { this.reading = null; }); }

  // near: how much of all this, fine: how round, lit: how much hair knows of single windows and lamps (look.js). From near 1 on the body leaves its own face away, 2 in its numbers says so (draw.js)
  seat(s, p, h, near, fine, lit) {
    const D = this.draw, M = D.out, r = p.row * ROW + HEADBONE * 12, o = s.own, q = p.pic, w = h.who, m = s.skin; if (near < 1) fine = 0; m.geometry = fine > 0 ? h.fine : h.geo; o.uFine.value = fine; o.uHair.value = lit; o.uCap.value = p.v.it.perm ? 1 : 0; m.visible = true; this.draw.fair[p.slot] = near < 1 ? near : 2; s.hair.geometry = h.hair; s.hair.visible = h.hair.userData.all > 0; s.p = p; o.uHead.value.set(p.slot, p.v.base, 1, s.i); o.uWho.value.fromArray(w.skin); o.uMore.value.fromArray(w.more); o.uNear.value = p.fair = near; o.uBright.value = w.bright; o.uPart.value.set(...h.part); o.uBeard.value = h.beard ? 0 : w.beard; o.uTone.value.fromArray(w.tone); const k = hypot(M[r], M[r + 1], M[r + 2]) || 1; o.uTurn.value.set(M[r] / k, M[r + 4] / k, M[r + 8] / k, M[r + 1] / k, M[r + 5] / k, M[r + 9] / k, M[r + 2] / k, M[r + 6] / k, M[r + 10] / k);
    const z = q ? q.z : 0; let g = 0; while (g + 1 < FIRST.length && z >= FIRST[g + 1]) g++; o.tHC.value = D.shared['tBC' + g].value; o.tHN.value = D.shared['tBN' + g].value; o.uPic.value.set(p.v.k, (z - FIRST[g]) * 2 + 1, q ? min(1, (performance.now() - q.t0) / 500) : 0, 0);
    const l = D.light(p); if (l) o.uLit.value.set(l.x ?? l[0], l.y ?? l[1], l.z ?? l[2], 1); else o.uLit.value.set(0, 0, 0, 0); m.material.uniformsNeedUpdate = s.hair.material.uniformsNeedUpdate = true; }
  // Single hairs come into the picture when the shade in corners has been worked out (the engine calls beforeLight between that and the light). There each of them would count as a little wall: a dark line ran along the edge of the hair, where many stand, and lashes blackened the eyes behind them.
  late() { if (!this.seats.some(s => s.hair.visible)) return; const { r, gb, camera } = this.engine; r.setRenderTarget(gb); r.render(this.single, camera); }
  shadow() {} movers() {}
}
