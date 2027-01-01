// The cliffs of the Marin side, from Lime Point below the Golden Gate Bridge to Kirby Cove. Seen from afar they stand next to the water, so a picture of them from above does not help: this piece of ground has a mesh of its own, with the shape of the laser survey (a number every metre, tools/bake/yards/cliff.mjs) and with rock, scree and brush by rule (rock.js) in it.
// One patch of 32 x 32 cells is drawn at six sizes, cells of an eighth of a metre next to the camera and of four metres far away. Steep faces get finer ones, for seen from above they are narrow. Before a patch gives way to one of the next size its corners have slid onto the coarser grid, so nothing jumps (as in terrain.js).
// The other grounds keep away: sunk() says how far they have to lie below their own height here. Outside its outline this one dives under them.
import * as THREE from 'three';
import { DRAW_ID, EXT, Group, TURN, aim, sees, dataTexture, spend } from '../../../engine/batch.js';
import { compiled } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { load } from '../../load.js';
import { BOX } from './place.js';
import { cliffMaterial } from './look.js';

export const CELLS = 32, FINE = 4, LEVELS = 6, REACH = [24, 75, 300, 650, 1600, 1e9]; // metres: side of the smallest patch; how far from the eye each size is used on level ground
const { x0: X0, z0: Z0, w: W, h: H } = BOX, { min, max, sqrt, hypot, floor, ceil, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Numbers whose smooth curve (a cubic spline) runs through the surveyed heights.
function spline(a, w, h) { const P = Math.sqrt(3) - 2, K = 18, line = (o, n, j) => { let s = 0; for (let i = 0, p = 1; i < min(n, K); i++, p *= P) s += a[o + i * j] * p; let v = a[o] = 6 * s; for (let i = 1; i < n; i++) v = a[o + i * j] = 6 * a[o + i * j] + P * v; v = a[o + (n - 1) * j] = P / (P * P - 1) * (v + P * a[o + (n - 2) * j]); for (let i = n - 2; i >= 0; i--) v = a[o + i * j] = P * (v - a[o + i * j]); }; for (let k = 0; k < h; k++) line(k * w, w, 1); for (let i = 0; i < w; i++) line(i, h, w); return a; }

export class Cliff {
  constructor(engine) { this.engine = engine; this.shown = 0; this.ready = null; }
  // Brings the survey and builds the shaders. Nothing is drawn before both are there; then it dissolves into view over the plain ground.
  open() { return this.ready ??= load('sheets/E1/cliff.bin').then(async ([d]) => { const e = this.engine, u = await this.take(d), mat = this.mat = cliffMaterial(e, { uniforms: { ...u, tList: { value: null }, uEye: { value: new THREE.Vector4() }, uShow: this.uShow = { value: 0 } }, head: EXT + DRAW_ID }); await compiled(e.r, mat.main, mat.shadow); this.build(mat); return this; }).catch(err => { console.error('[sf] the cliffs:', err); return null; }); }
  dissolving() { return !!this.view && this.shown < 1; }
  // For still pictures: here and whole.
  async settle() { if (await this.open()) this.shown = 1; }
  async take(d) {
    const raw = d.data.h.array, n = W * H, h = this.h = new Float32Array(n); for (let i = 0; i < n; i++) h[i] = d.low + raw[i] * d.unit; const edge = this.edge = d.data.edge.array, near = this.near = new Float32Array(W / 8 * H / 8);
    // the slope, as the two level parts of its normal
    const skin = new Uint8Array(n * 4); for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i, gx = (h[k * W + min(i + 1, W - 1)] - h[k * W + max(i - 1, 0)]) / 2, gz = (h[min(k + 1, H - 1) * W + i] - h[max(k - 1, 0) * W + i]) / 2, l = 1 / hypot(gx, 1, gz); skin[o * 4] = round(127.5 - 127.5 * gx * l); skin[o * 4 + 1] = round(127.5 - 127.5 * gz * l); skin[o * 4 + 2] = round(255 * l); skin[o * 4 + 3] = 255; }
    // how much nearer than they are steep places count, a number every eight metres
    const w8 = W / 8, h8 = H / 8, raw8 = new Float32Array(w8 * h8); for (let k = 0; k < h8; k++) for (let i = 0; i < w8; i++) { let s = 0; for (let q = 0; q < 8; q++) for (let p = 0; p < 8; p++) s += 255 / skin[((k * 8 + q) * W + i * 8 + p) * 4 + 2]; raw8[k * w8 + i] = clamp(s / 64, 0.9, 1.9); } for (let k = 0; k < h8; k++) for (let i = 0; i < w8; i++) { let s = 0, c = 0; for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const a = clamp(i + p, 0, w8 - 1), b = clamp(k + q, 0, h8 - 1), g = (3 - Math.abs(p)) * (3 - Math.abs(q)); s += raw8[b * w8 + a] * g; c += g; } near[k * w8 + i] = s / c; }
    // for every patch: lowest and highest place, how near it may count, and whether any of it is ours
    this.at = []; let total = 0; for (let l = 0; l < LEVELS; l++) { this.at.push(total); total += (W / FINE >> l) * (H / FINE >> l); } const lo = this.lo = new Float32Array(total), hi = this.hi = new Float32Array(total), close = this.close = new Float32Array(total), ours = this.ours = new Uint8Array(total);
    for (let k = 0; k < H / FINE; k++) for (let i = 0; i < W / FINE; i++) { let a = 1e9, b = -1e9, s = 0, r = -99; for (let q = -2; q <= FINE + 1; q++) for (let p = -2; p <= FINE + 1; p++) { const v = h[clamp(k * FINE + q, 0, H - 1) * W + clamp(i * FINE + p, 0, W - 1)]; a = min(a, v); b = max(b, v); } for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) s = max(s, near[clamp((k >> 1) + q, 0, h8 - 1) * w8 + clamp((i >> 1) + p, 0, w8 - 1)]); for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) r = max(r, edge[(k * 2 + q) * W / 2 + i * 2 + p] / 4); const o = k * (W / FINE) + i; lo[o] = a - 3; hi[o] = b + 3.5; close[o] = s; ours[o] = r > -22 ? 1 : 0; }
    for (let l = 1; l < LEVELS; l++) { const w = W / FINE >> l, v = H / FINE >> l, w1 = w * 2; for (let k = 0; k < v; k++) for (let i = 0; i < w; i++) { const o = this.at[l] + k * w + i, c = [0, 1, w1, w1 + 1].map(j => this.at[l - 1] + k * 2 * w1 + i * 2 + j); lo[o] = min(...c.map(j => lo[j])); hi[o] = max(...c.map(j => hi[j])); close[o] = max(...c.map(j => close[j])); ours[o] = c.some(j => ours[j]) ? 1 : 0; } }
    const mips = t => Object.assign(t, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4, unpackAlignment: 1, needsUpdate: true }), plain = (a, w, h, f, t) => Object.assign(new THREE.DataTexture(a, w, h, f, t), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
    const im = await createImageBitmap(new Blob([d.data.cover.array], { type: 'image/avif' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), cover = new THREE.Texture(im); cover.flipY = false; cover.colorSpace = THREE.NoColorSpace;
    this.curve = spline(Float32Array.from(h), W, H);
    return { tRise: { value: spend(dataTexture(Float32Array.from(this.curve), W, H, THREE.RedFormat, THREE.FloatType)) }, tSkin: { value: spend(mips(new THREE.DataTexture(skin, W, H, THREE.RGBAFormat, THREE.UnsignedByteType))) }, tCover: { value: spend(mips(cover)) }, tEdge: { value: Object.assign(plain(Int8Array.from(edge), W / 2, H / 2, THREE.RedFormat, THREE.ByteType), { internalFormat: 'R8_SNORM' }) }, tNear: { value: plain(Uint8Array.from(near, v => round(v * 100)), w8, h8, THREE.RedFormat, THREE.UnsignedByteType) }, uReach: { value: REACH } };
  }
  build(mat) {
    const I = new Uint16Array(CELLS * CELLS * 6); let e = 0; for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const p = j * (CELLS + 1) + i, d = p + CELLS + 1; if ((i ^ j) & 1) I.set([p, d, p + 1, p + 1, d, d + 1], e); else I.set([p, d, d + 1, p, d + 1, p + 1], e); e += 6; } const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(I, 1));
    const E = this.engine, group = (scene, m, name) => new Group(E, scene, geo, m, { start: [0], count: [I.length] }, { name, uniforms: { uEye: { value: new THREE.Vector4() } } }); this.view = group(E.opaque, mat.main, 'terrain cliff'); this.casts = E.shadows.cams.map((_, i) => group(E.casters, mat.shadow, 'terrain cliff shadow' + i)); (E.sets ??= []).push(this);
  }
  fill(G, eye, zoom) {
    const { at, lo, hi, close, ours } = this; G.own.uEye.value.set(eye.x, eye.y, eye.z, zoom); G.begin(); if (this.off || G !== this.view && this.shown < 0.5) { G.end(); return; }
    const visit = (l, x, z) => { const i = at[l] + z * (W / FINE >> l) + x; if (!ours[i]) return; const a = lo[i], b = hi[i], s = FINE * 2 ** l, X = X0 + x * s, Z = Z0 + z * s; if (b < -1 || sees(X + s / 2, (a + b) / 2, Z + s / 2, hypot(s * 0.7072, (b - a) / 2)) < 0) return;
      if (l) { const r = REACH[l - 1] * zoom * close[i], dx = max(X - eye.x, 0, eye.x - X - s), dz = max(Z - eye.z, 0, eye.z - Z - s), dy = max(a - eye.y, 0, eye.y - b); if (dx * dx + dy * dy + dz * dz < r * r) { for (let k = 0; k < 4; k++) visit(l - 1, x * 2 + (k & 1), z * 2 + (k >> 1)); return; } } G.put(0, l << 16 | z << 9 | x, 1); };
    const s = FINE << LEVELS - 1; for (let z = 0; z < H / s; z++) for (let x = 0; x < W / s; x++) visit(LEVELS - 1, x, z); G.end();
  }
  main(cam) { if (this.shown < 1) { const t = frame.uTime.value; this.shown = min(1, this.shown + clamp(t - (this.then ?? t), 0, 0.1) / TURN); this.then = t; } this.uShow.value = this.shown; aim(cam); this.zoom = clamp(Math.tan(25 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360), 1, 4); this.fill(this.view, cam.position, this.zoom); }
  shadow(cam, eye) { const n = this.engine.shadows.cams.indexOf(cam), G = this.casts[max(n, 0)]; this.casts.forEach(g => { g.visible = false; }); aim(cam); this.fill(G, eye, this.zoom || 1); }
  // Metres from the outline, more than nothing inside. -99 outside the box.
  inside(x, z) { const w = W / 2, h = H / 2, u = (x - X0) / 2 - 0.5, v = (z - Z0) / 2 - 0.5; if (u < -0.5 || v < -0.5 || u > w - 0.5 || v > h - 0.5) return -99; const i = clamp(floor(u), 0, w - 2), k = clamp(floor(v), 0, h - 2), f = clamp(u - i, 0, 1), g = clamp(v - k, 0, 1), e = this.edge, o = k * w + i; return ((e[o] * (1 - f) + e[o + 1] * f) * (1 - g) + (e[o + w] * (1 - f) + e[o + w + 1] * f) * g) / 4; }
  // Height of the ground for somebody who walks here, null where it is not ours.
  height(x, z) { if (!this.view || x < X0 || z < Z0 || x > X0 + W || z > Z0 + H || this.inside(x, z) < 0) return null; const u = x - X0 - 0.5, v = z - Z0 - 0.5, i = floor(u), k = floor(v), w = t => [(1 - t) ** 3 / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6], a = w(u - i), b = w(v - k); let s = 0; for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) s += this.curve[clamp(k + q - 1, 0, H - 1) * W + clamp(i + p - 1, 0, W - 1)] * a[p] * b[q]; return s; }
  // How far the other grounds have to lie below their own height at a place.
  sunk(x, z) { const s = this.view ? this.inside(x, z) : -99; return s > 0 ? min(25, 0.6 + 0.5 * s) : 0; }
  touches(box) { return box[0] < X0 + W && box[2] > X0 && box[1] < Z0 + H && box[3] > Z0; }
  // Takes the ground of a sheet of streets (grow.js) out of the way before it goes to the graphics card: what lies inside is left out, what crosses the outline dives under this ground, and no grass of the sheet grows here.
  clear(box, d) {
    for (const g of [d, d.up]) { if (!g) continue; const P = g.position, I = g.index, n = P.length / 3, s = new Float32Array(n); let any = false; for (let v = 0; v < n; v++) if ((s[v] = this.inside(P[v * 3], P[v * 3 + 2])) > 0) any = true; if (!any) continue;
      for (let j = 0; j < g.start.length; j++) { let to = g.start[j]; for (let t = to, end = to + g.count[j]; t < end; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (min(s[a], s[b], s[c]) > (g === d ? 1.5 : 0)) continue; I[to++] = a; I[to++] = b; I[to++] = c; } g.count[j] = to - g.start[j]; }
      for (let v = 0; v < n; v++) if (s[v] > 0) P[v * 3 + 1] -= this.sunk(P[v * 3], P[v * 3 + 2]); }
    if (d.turf) { const w = box[2] - box[0], x0 = max(0, X0 - box[0]), x1 = min(w, X0 + W - box[0]), z0 = max(0, Z0 - box[1]), z1 = min(box[3] - box[1], Z0 + H - box[1]); for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const k = z * w + x; if (d.turf[k >> 3] >> (k & 7) & 1 && this.inside(box[0] + x + 0.5, box[1] + z + 0.5) > 0) d.turf[k >> 3] &= ~(1 << (k & 7)); } }
  }
}
