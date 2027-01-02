// Cliffs: the Marin side from Lime Point below the Golden Gate Bridge to Kirby Cove, and Lands End (place.js). Seen from afar they stand next to the water, so a picture of them from above does not help: such a piece of ground has a mesh of its own, with the shape of the laser survey (a number every metre, tools/bake/yards/cliff.mjs) and with rock, scree and brush by rule (rock.js) in it.
// One patch of 32 x 32 cells is drawn at six sizes, cells of an eighth of a metre next to the camera and of four metres far away. Steep faces get finer ones, for seen from above they are narrow. Before a patch gives way to one of the next size its corners have slid onto the coarser grid, so nothing jumps (as in terrain.js).
// The other grounds keep away: sunk() says how far they have to lie below their own height here. Outside its outline this one dives under them.
import * as THREE from 'three';
import { DRAW_ID, EXT, Group, TURN, aim, sees, dataTexture, spend } from '../../../engine/batch.js';
import { compiled } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { load } from '../../load.js';
import { PLACES } from './place.js';
import { asked, cliffMaterial } from './look.js';
import { surfMaterial, surfMesh } from './surf.js';
import { REACH as GROWN, scrub } from './scrub.js';
import { CELLS, FINE, LEVELS, height, inside, survey } from './survey.js';

const REACH = [18, 52, 190, 430, 1150, 1e9]; // metres: how far from the eye each size of patch is used on level ground
const { min, max, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// The survey, worked out by a helper; where there is none the page does it itself.
const worked = d => new Promise((ok, no) => { const w = new Worker(new URL('./survey.worker.js', import.meta.url), { type: 'module' }), end = (f, v) => { w.terminate(); f(v); }; w.onmessage = ({ data }) => data.bad ? end(no, new Error(data.bad)) : end(ok, data.o); w.onerror = e => end(no, new Error(e.message || 'no helper')); w.postMessage(d); }).catch(e => { console.warn('[sf] the cliffs: no helper, the page works them out itself', e); return survey(d); });

export class Cliff {
  constructor(engine, place = PLACES.marin) { this.engine = engine; this.place = place; this.box = place.box; this.shown = 0; this.ready = null; }
  // Brings the survey and builds the shaders. Nothing is drawn before both are there; then it dissolves into view over the plain ground.
  open() { return this.ready ??= load(this.place.file).then(async ([d]) => { const e = this.engine, u = await this.take(d), mat = this.mat = cliffMaterial(e, this.place, { uniforms: { ...u, tList: { value: null }, uEye: { value: new THREE.Vector4() }, uShow: this.uShow = { value: 0 }, uFilm: this.uFilm = { value: 0 }, uPlant: this.uPlant = { value: 0 } }, head: EXT + DRAW_ID }), foam = e.sea && this.place.surf && surfMaterial(e); this.asks = u; await compiled(e.r, mat.main, mat.shadow, ...foam ? [foam] : []); this.build(mat); if (foam) e.water.add(this.surf = surfMesh(this.box, this.shore, foam)); return this; }).catch(err => { console.error('[sf] the cliffs:', err); return null; }); }
  dissolving() { return !!this.view && this.shown < 1; }
  // The bushes, once the ground is there. They come up from near to far.
  grow() { return this.growing ??= scrub(this.engine, this.brush).then(w => { this.brush = null; w.reach = 1; this.wood = w; }).catch(err => console.error('[sf] the scrub of the cliffs:', err)); }
  // Ice plant with leaves of its own, for whoever comes near enough to count them (iceplant.js).
  sow() { return this.sowing ??= import('./iceplant.js').then(({ IcePlant }) => this.plant = new IcePlant(this.engine, this.asks, ...asked(this.place), this.uPlant)).catch(err => console.error('[sf] the ice plant:', err)); }
  // A recording takes no picture before this is there (engine.baking, src/app/film/clock.js); live it comes up by itself, a little with every picture.
  hold(work) { const E = this.engine; if ((E.finer ?? 1) > 1) (E.baking ??= []).push(work()); }
  near(eye) { const { x0, z0, w, h } = this.box; return !!this.place.rock.ledge && eye.x > x0 - 40 && eye.x < x0 + w + 40 && eye.z > z0 - 40 && eye.z < z0 + h + 40 && eye.y < 90; }
  // For still pictures: here and whole.
  async settle(eye = this.engine.camera?.position) { if (!await this.open()) return; this.shown = 1; await this.grow(); if (this.wood) this.wood.reach = GROWN; if (eye && this.near(eye)) { await this.sow(); await this.plant?.settle(eye); } }
  async take(d) {
    const { w: W, h: H } = this.box, o = await worked({ place: this.place.name, trod: d.data.trod?.array, low: d.low, unit: d.unit, h: d.data.h.array, edge: d.data.edge.array, cover: d.data.cover.array }), { curve, edge, at, lo, hi, close, ours } = o; Object.assign(this, { curve, edge, at, lo, hi, close, ours, shore: o.shore, brush: o.brush });
    const mips = t => Object.assign(t, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, unpackAlignment: 1, needsUpdate: true }), plain = (a, w, h, f, t) => Object.assign(new THREE.DataTexture(a, w, h, f, t), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true }), rgba = a => ({ value: spend(mips(new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.UnsignedByteType))) });
    return { tRise: { value: plain(curve, W, H, THREE.RedFormat, THREE.FloatType) }, tSkin: rgba(o.skin), tCover: rgba(o.cover), tEdge: { value: Object.assign(plain(edge, W / 2, H / 2, THREE.RedFormat, THREE.ByteType), { internalFormat: 'R8_SNORM' }) }, tNear: { value: plain(o.near, W / 8, H / 8, THREE.RedFormat, THREE.UnsignedByteType) }, uReach: { value: REACH } };
  }
  build(mat) {
    const I = new Uint16Array(CELLS * CELLS * 6); let e = 0; for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const p = j * (CELLS + 1) + i, d = p + CELLS + 1; if ((i ^ j) & 1) I.set([p, d, p + 1, p + 1, d, d + 1], e); else I.set([p, d, d + 1, p, d + 1, p + 1], e); e += 6; } const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(I, 1));
    const E = this.engine, group = (scene, m, name) => new Group(E, scene, geo, m, { start: [0], count: [I.length] }, { name, uniforms: { uEye: { value: new THREE.Vector4() } } }), own = this.place.name === 'marin' ? 'terrain cliff' : 'terrain cliff ' + this.place.name; this.view = group(E.opaque, mat.main, own); this.casts = E.shadows.cams.map((_, i) => group(E.casters, mat.shadow, own + ' shadow' + i)); (E.sets ??= []).push(this);
  }
  fill(G, eye, zoom) {
    const { at, lo, hi, close, ours, box: { x0: X0, z0: Z0, w: W, h: H } } = this, reach = (this.engine.finer ?? 1) * zoom; G.own.uEye.value.set(eye.x, eye.y, eye.z, reach); G.begin(); if (this.off || G !== this.view && this.shown < 0.5) { G.end(); return; }
    const visit = (l, x, z) => { const i = at[l] + z * (W / FINE >> l) + x; if (!ours[i]) return; const a = lo[i], b = hi[i], s = FINE * 2 ** l, X = X0 + x * s, Z = Z0 + z * s; if (b < -1 || sees(X + s / 2, (a + b) / 2, Z + s / 2, hypot(s * 0.7072, (b - a) / 2)) < 0) return;
      if (l) { const r = REACH[l - 1] * reach * close[i], dx = max(X - eye.x, 0, eye.x - X - s), dz = max(Z - eye.z, 0, eye.z - Z - s), dy = max(a - eye.y, 0, eye.y - b); if (dx * dx + dy * dy + dz * dz < r * r) { for (let k = 0; k < 4; k++) visit(l - 1, x * 2 + (k & 1), z * 2 + (k >> 1)); return; } } G.put(0, l << 16 | z << 9 | x, 1); };
    const s = FINE << LEVELS - 1; for (let z = 0; z < H / s; z++) for (let x = 0; x < W / s; x++) visit(LEVELS - 1, x, z); G.end();
  }
  main(cam) { this.uFilm.value = (this.engine.finer ?? 1) > 1 ? 1 : 0; const t = frame.uTime.value, dt = clamp(t - (this.then ?? t), 0, 0.1); this.then = t; if (this.shown < 1) this.shown = min(1, this.shown + dt / TURN); else if (!this.growing) this.grow(); else if (this.wood && this.wood.reach < GROWN) this.wood.reach = min(GROWN, this.wood.reach + dt * (60 + this.wood.reach)); this.uShow.value = this.shown; if (this.away(cam)) { this.view.visible = false; this.plant?.main(cam.position, 1, false); return; } this.zoom = clamp(Math.tan(25 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360), 1, 4); const near = this.shown === 1 && !this.off && this.near(cam.position); if (near && !this.sowing) { const at = cam.position.clone(), go = this.sow(); this.hold(() => go.then(() => this.plant?.settle(at))); } this.plant?.main(cam.position, this.zoom, near); this.fill(this.view, cam.position, this.zoom); }
  shadow(cam, eye) { const n = this.engine.shadows.cams.indexOf(cam), G = this.casts[max(n, 0)]; for (const g of this.casts) g.visible = false; if (this.away(cam)) { this.plant?.shadow(n, false); return; } this.fill(G, eye, this.zoom || 1); this.plant?.shadow(n, !this.off); }
  // Is none of it in the picture? Most of the city never sees these cliffs.
  away(cam) { const { x0: X0, z0: Z0, w: W, h: H } = this.box; aim(cam); return sees(X0 + W / 2, 70, Z0 + H / 2, hypot(W, H, 200) / 2) < 0; }
  // Metres from the outline, more than nothing inside. -99 outside the box.
  inside(x, z) { return inside(this.box, this.edge, x, z); }
  // Height of the ground for somebody who walks here, null where it is not ours.
  height(x, z) { const { x0: X0, z0: Z0, w: W, h: H } = this.box; return !this.view || x < X0 || z < Z0 || x > X0 + W || z > Z0 + H || this.inside(x, z) < 0 ? null : height(this.box, this.curve, x, z); }
  // How far the other grounds have to lie below their own height at a place.
  sunk(x, z) { const s = this.view ? this.inside(x, z) : -99; return s > 0 ? min(25, 0.6 + 0.5 * s) : 0; }
  touches(box) { const { x0: X0, z0: Z0, w: W, h: H } = this.box; return box[0] < X0 + W && box[2] > X0 && box[1] < Z0 + H && box[3] > Z0; }
  // Takes the ground of a sheet of streets (grow.js) out of the way before it goes to the graphics card: what lies inside is left out, what crosses the outline dives under this ground, and no grass of the sheet grows here.
  clear(box, d) {
    const { x0: X0, z0: Z0, w: W, h: H } = this.box;
    for (const g of [d, d.up]) { if (!g) continue; const P = g.position, I = g.index, n = P.length / 3, s = new Float32Array(n); let any = false; for (let v = 0; v < n; v++) if ((s[v] = this.inside(P[v * 3], P[v * 3 + 2])) > 0) any = true; if (!any) continue;
      for (let j = 0; j < g.start.length; j++) { let to = g.start[j]; for (let t = to, end = to + g.count[j]; t < end; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (min(s[a], s[b], s[c]) > (g === d ? 1.5 : 0)) continue; I[to++] = a; I[to++] = b; I[to++] = c; } g.count[j] = to - g.start[j]; }
      for (let v = 0; v < n; v++) if (s[v] > 0) P[v * 3 + 1] -= this.sunk(P[v * 3], P[v * 3 + 2]); }
    if (d.turf) { const w = box[2] - box[0], x0 = max(0, X0 - box[0]), x1 = min(w, X0 + W - box[0]), z0 = max(0, Z0 - box[1]), z1 = min(box[3] - box[1], Z0 + H - box[1]); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const k = z * w + x; if (d.turf[k >> 3] >> (k & 7) & 1 && this.inside(box[0] + x + 0.5, box[1] + z + 0.5) > 0) d.turf[k >> 3] &= ~(1 << (k & 7)); } }
  }
}
// All of them, asked like one. Each is fetched when somebody comes as near as place.js says.
export class Cliffs {
  constructor(engine) { this.all = Object.values(PLACES).map(p => new Cliff(engine, p)); this.sunken = new Set(); }
  gap({ x0, z0, w, h }, eye) { return hypot(max(x0 - eye.x, 0, eye.x - x0 - w), max(z0 - eye.z, 0, eye.z - z0 - h)); }
  wanted(eye) { return this.all.filter(c => this.gap(c.box, eye) < c.place.near); }
  // Called for every picture: fetches what is near, if it may. -> those that stand whole since the last time
  update(eye, may) { if (may) for (const c of this.wanted(eye)) { if (!c.ready) c.hold(() => c.settle(eye.clone())); c.open(); } const fresh = this.all.filter(c => c.shown === 1 && !this.sunken.has(c)); for (const c of fresh) this.sunken.add(c); return fresh; }
  // Everything a sheet of streets needs to know before it is laid: the cliffs in it stand.
  async under(box) { const l = this.all.filter(c => c.touches(box)), up = await Promise.all(l.map(c => c.open())); return l.filter((c, i) => up[i]); }
  settle(eye) { return Promise.all((eye ? this.wanted(eye) : this.all).map(c => c.settle(eye))); }
  dissolving() { return this.all.some(c => c.dissolving()); }
  // only: those alone for which the plain ground has made room already
  sunk(x, z, only) { let s = 0; for (const c of this.all) if (!only || this.sunken.has(c)) s = max(s, c.sunk(x, z)); return s; }
  height(x, z) { for (const c of this.all) { const y = c.height(x, z); if (y !== null) return y; } return null; }
}
