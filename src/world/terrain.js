// The ground of San Francisco beyond the detailed streets. One patch of 32 x 32 cells is drawn some hundred times at different sizes: cells of 3.75 m around the camera, twice as large with every step outward.
// The shader lifts each corner to the surveyed height. Before a patch gives way to one of the next size its corners have slid onto the coarser grid, so nothing jumps and no cracks open.
import * as THREE from 'three';
import { DRAW_ID, EXT, Group, aim, sees, dataTexture, spend } from '../engine/batch.js';
import { terrainMaterial } from './city.js';
import { PATCH, heightIn } from './heights.js';
import { GRID, boxOf } from './sheets.js';
import { FREE_HOLE, freeHoles } from './freeways/hole.js';
import { Cliffs } from './ground/cliff/index.js'; import { AllBreakers } from './ground/breakers/index.js';

const { FINE, LEVELS, SIDE } = PATCH, CELLS = 32, SEA = 0.95, REACH = [280, 640, 1400, 3000, 6400, 1e9], OUT = [[-420, -900, 620, 420], [-590, -3040, -60, -2560]]; // detailed streets, Alcatraz
// Sheets whose own streets are there: uLeft says how much of the plain ground is left, 1 all, 0 nothing. In between the two share the pixels.
const HOLE = /* glsl */`${FREE_HOLE}uniform sampler2D tHole; uniform vec4 uHole, uLeft[${Math.ceil(GRID.cols * GRID.rows / 4)}];
bool hole(vec2 p) { if (freeHole(p)) return true; vec2 k = (p - vec2(${GRID.x0}, ${GRID.z0})) / vec2(${GRID.w}, ${GRID.h}); if (k.x > 0.0 && k.y > 0.0 && k.x < ${GRID.cols}.0 && k.y < ${GRID.rows}.0) { int n = int(k.y) * ${GRID.cols} + int(k.x); float left = uLeft[n >> 2][n & 3];
#ifdef SHADOW
  if (left < 0.5) return true;
#else
  if (left < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))) >= left) return true;
#endif
  }
  ${OUT.map(b => `if (p.x > ${b[0]}.0 && p.x < ${b[2]}.0 && p.y > ${b[1]}.0 && p.y < ${b[3]}.0) return true; `).join('')}vec2 q = (p - uHole.xy) / uHole.zw; return q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 && textureLod(tHole, q, 0.0).r > 0.5; }
`;
const VERT = /* glsl */`${DRAW_ID}
uniform highp sampler2D tLand; uniform vec4 uLand; uniform vec4 uEye; uniform float uReach[${LEVELS}]; // uLand: west, north, metres a texel. uEye.w: zoom
#ifdef SHADOW
out vec2 vQ;
#endif
float land(vec2 p) { vec2 f = clamp((p - uLand.xy) / uLand.z - 0.5, vec2(0.0), vec2(textureSize(tLand, 0)) - 1.01); ivec2 i = ivec2(f); f -= vec2(i); return mix(mix(texelFetch(tLand, i, 0).r, texelFetch(tLand, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(tLand, i + ivec2(0, 1), 0).r, texelFetch(tLand, i + ivec2(1, 1), 0).r, f.x), f.y); }
void main() {
  int n = int(listed() & 0xFFFFFu), l = n >> 14; float s = ${FINE}.0 * float(1 << l), c = s / ${CELLS}.0; ivec2 v = ivec2(gl_VertexID % ${CELLS + 1}, gl_VertexID / ${CELLS + 1}); vec2 p = uLand.xy + vec2(n & 127, n >> 7 & 127) * s + vec2(v) * c;
  float r = uReach[l] * uEye.w, d = distance(vec3(p.x, land(p), p.y), uEye.xyz), m = l == ${LEVELS - 1} ? 0.0 : sat((d - 0.72 * r) / (0.28 * r)); p -= vec2(v & 1) * c * m; vec3 w = vec3(p.x, land(p), p.y);
#ifdef SHADOW
  vQ = p;
#endif
  emit(w, w, vec3(0, 1, 0));
}`;

export class Terrain {
  // land: what the `land` job of load.worker.js returns.
  constructor(engine, all) {
    const { city: land, hole: h, relief } = all, { W, H, x0, z0, res } = land, { F, S } = relief; all.relief = null; Object.assign(this, { at: relief.at, lo: relief.lo, hi: relief.hi });
    const slope = spend(new THREE.DataTexture(S, W, H, THREE.RGFormat, THREE.UnsignedByteType)); Object.assign(slope, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, unpackAlignment: 1, needsUpdate: true });
    const mask = new THREE.DataTexture(h.a, h.w, h.h, THREE.RedFormat, THREE.UnsignedByteType); Object.assign(mask, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
    const I = new Uint16Array(CELLS * CELLS * 6); let e = 0; for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const p = j * (CELLS + 1) + i, d = p + CELLS + 1; I.set([p, d, p + 1, p + 1, d, d + 1], e); e += 6; } const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(I, 1));
    this.holes = { tHole: { value: mask }, uHole: { value: new THREE.Vector4(h.box[0], h.box[1], h.w, h.h) }, ...freeHoles };
    const mat = terrainMaterial(engine, { vert: VERT, hole: HOLE, uniforms: { ...this.holes, tList: { value: null }, tLand: { value: this.tLand = spend(dataTexture(F, W, H, THREE.RedFormat, THREE.FloatType)) }, uLand: { value: new THREE.Vector4(x0, z0, res, 0) }, uEye: { value: new THREE.Vector4() }, uReach: { value: REACH }, tSlope: { value: slope }, uSlope: { value: new THREE.Vector4(x0, z0, W * res, H * res) }, uLeft: { value: this.left = new Float32Array(Math.ceil(GRID.cols * GRID.rows / 4) * 4).fill(1) } } }); this.gone = new Map(); for (const x of [mat.main, mat.shadow]) x.vertexShader = EXT + x.vertexShader;
    const group = (scene, m, name) => new Group(engine, scene, geo, m, { start: [0], count: [I.length] }, { name, uniforms: { uEye: { value: new THREE.Vector4() } } }); this.view = group(engine.opaque, mat.main, 'terrain'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'terrain-shadow' + i)); this.engine = engine; this.land = land; (engine.sets ??= []).push(this); this.cliff = new Cliffs(engine); this.breakers = new AllBreakers(engine); if (globalThis.sf) globalThis.sf.breakers = this.breakers; /* films ask it for a wave */ this.drawn = 0;
  }
  // The sheet of this name has streets of its own, seen to this share (0 to 1).
  cover(name, share) { const [x0, z0, x1, z1] = boxOf(name), k = Math.round((z0 - GRID.z0) / GRID.h) * GRID.cols + Math.round((x0 - GRID.x0) / GRID.w), a = this.left; if (a[k] === 1 - share) return; a[k] = 1 - share; if (share < 1) this.gone.delete(name); else this.gone.set(name, [x0, z0, x1, z1]); }
  // Cliffs have a ground of their own (ground/cliff). Once one is there, this one keeps below it. Only on the graphics card: trees and cars go on asking for the heights as they were.
  sink(box) {
    const { x0, z0, res, W, H, a, k, b } = this.land, i0 = Math.max(0, Math.floor((box.x0 - x0) / res)), i1 = Math.min(W - 1, Math.ceil((box.x0 + box.w - x0) / res)), j0 = Math.max(0, Math.floor((box.z0 - z0) / res)), j1 = Math.min(H - 1, Math.ceil((box.z0 + box.h - z0) / res)), w = i1 - i0 + 1, h = j1 - j0 + 1, D = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) D[j * w + i] = a[(j0 + j) * W + i0 + i] * k + b - this.cliff.sunk(x0 + (i0 + i + 0.5) * res, z0 + (j0 + j + 0.5) * res); this.write(D, w, h, i0, j0);
  }
  write(D, w, h, i, j) { const t = new THREE.DataTexture(D, w, h, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true; this.engine.r.copyTextureToTexture(t, this.tLand, null, new THREE.Vector2(i, j)); t.dispose(); }
  // At the outer edge of the map this ground meets that of a sheet, which is surveyed more finely. It takes on the height of that edge and returns to its own within thirty metres.
  // k: 2 the edge runs from west to east at z = at, 0 from north to south at x = at. line: [[x or z, height], ...] along it, in order.
  meet(k, at, line) {
    const { x0, z0, res, W, H, a, k: step, b } = this.land, u0 = k ? x0 : z0, v0 = k ? z0 : x0, nu = k ? W : H, nv = k ? H : W, R = 30, i0 = Math.max(0, Math.ceil((line[0][0] - u0) / res - 0.5)), i1 = Math.min(nu - 1, Math.floor((line.at(-1)[0] - u0) / res - 0.5)), j0 = Math.max(0, Math.ceil((at - R - v0) / res - 0.5)), j1 = Math.min(nv - 1, Math.floor((at + R - v0) / res - 0.5)), n = i1 - i0 + 1, m = j1 - j0 + 1; if (n < 1 || m < 1) return;
    let q = 0; const off = new Float32Array(n); for (let i = 0; i < n; i++) { const u = u0 + (i0 + i + 0.5) * res; while (q < line.length - 2 && line[q + 1][0] < u) q++; const [ua, ya] = line[q], [ub, yb] = line[q + 1], y = ya + (yb - ya) * Math.max(0, Math.min(1, (u - ua) / Math.max(ub - ua, 1e-6))), own = heightIn(this.land, k ? u : at, k ? at : u); off[i] = Math.min(y, own) < 1.2 ? 0 : Math.max(-8, Math.min(8, y - own)); }
    const w = k ? n : m, h = k ? m : n, D = new Float32Array(w * h); for (let j = 0; j < m; j++) { const s = Math.max(0, Math.abs(v0 + (j0 + j + 0.5) * res - at) / R - 0.16) / 0.84, f = 1 - s * s * (3 - 2 * s); for (let i = 0; i < n; i++) { const o = k ? (j0 + j) * W + i0 + i : (i0 + i) * W + j0 + j; a[o] = Math.max(0, Math.min(65535, Math.round(a[o] + off[i] * f / step))); D[k ? j * n + i : i * m + j] = a[o] * step + b - this.cliff.sunk(x0 + (o % W + 0.5) * res, z0 + (Math.floor(o / W) + 0.5) * res, true); } }
    this.write(D, w, h, k ? i0 : j0, k ? j0 : i0);
  }
  fill(G, eye, zoom) {
    const { land: { x0, z0 }, at, lo, hi } = this; G.own.uEye.value.set(eye.x, eye.y, eye.z, zoom); G.begin();
    const visit = (l, x, z) => { const i = at[l] + z * (SIDE >> l) + x, a = lo[i], b = hi[i], s = FINE * 2 ** l, X = x0 + x * s, Z = z0 + z * s; if (b < SEA - 1.5 || sees(X + s / 2, (a + b) / 2, Z + s / 2, Math.hypot(s * 0.7072, (b - a) / 2 + 1)) < 0) return;
      if (l) { const r = REACH[l - 1] * zoom, dx = Math.max(X - eye.x, 0, eye.x - X - s), dz = Math.max(Z - eye.z, 0, eye.z - Z - s), dy = Math.max(a - eye.y, 0, eye.y - b); if (dx * dx + dy * dy + dz * dz < r * r) { for (let k = 0; k < 4; k++) visit(l - 1, x * 2 + (k & 1), z * 2 + (k >> 1)); return; } }
      for (const o of OUT) if (X >= o[0] && Z >= o[1] && X + s <= o[2] && Z + s <= o[3]) return; for (const o of this.gone.values()) if (X >= o[0] && Z >= o[1] && X + s <= o[2] && Z + s <= o[3]) return; G.put(0, l << 14 | z << 7 | x, 1); };
    const w = SIDE >> (LEVELS - 1); for (let z = 0; z < w; z++) for (let x = 0; x < w; x++) visit(LEVELS - 1, x, z); G.end();
  }
  main(cam) { for (const c of this.cliff.update(cam.position, ++this.drawn > 30 /* not before the first pictures */)) this.sink(c.box); if (this.drawn > 30) this.breakers.update(cam.position); aim(cam); this.zoom = Math.max(1, Math.min(4, Math.tan(25 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360))); this.fill(this.view, cam.position, this.zoom); }
  shadow(cam, eye) { const n = this.engine.shadows.cams.indexOf(cam), G = this.casts[Math.max(n, 0)]; this.casts.forEach(g => { g.visible = false; }); aim(cam); this.fill(G, eye, this.zoom || 1); }
}
