// The ground of San Francisco beyond the detailed streets. One patch of 32 x 32 cells is drawn some hundred times at different sizes: cells of 3.75 m around the camera, twice as large with every step outward.
// The shader lifts each corner to the surveyed height. Before a patch gives way to one of the next size its corners have slid onto the coarser grid, so nothing jumps and no cracks open.
import * as THREE from 'three';
import { DRAW_ID, EXT, Group, aim, sees, dataTexture } from '../engine/batch.js';
import { terrainMaterial } from './city.js';

const CELLS = 32, FINE = 120, LEVELS = 6, SIDE = 128, SEA = 0.95, REACH = [280, 640, 1400, 3000, 6400, 1e9], OUT = [[-420, -900, 620, 420], [-590, -3040, -60, -2560]]; // detailed streets, Alcatraz
const inflate = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

// Unpacks a grid of heights from public/world/land.bin: metres = value * k + b.
export async function openLand(item) {
  const { W, H } = item, N = W * H, [z, hole] = await Promise.all([inflate(item.data.z.array), item.data.hole && inflate(item.data.hole.array)]), a = new Uint16Array(N), row = new Int32Array(W);
  for (let j = 0, o = 0; j < H; j++) { let run = 0; for (let i = 0; i < W; i++, o++) { const v = z[o] | z[N + o] << 8; run += (v >> 1) ^ -(v & 1); a[o] = row[i] += run; } } return { x0: item.x0, z0: item.z0, res: item.res, W, H, k: item.k, b: item.b, a, hole: hole && { ...item.hole, a: hole } };
}
// Height at a point of such a grid.
export function heightIn({ x0, z0, res, W, H, a, k, b }, x, z) { const fx = Math.max(0, Math.min(W - 1.01, (x - x0) / res - 0.5)), fz = Math.max(0, Math.min(H - 1.01, (z - z0) / res - 0.5)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * W + i; return ((a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + W] * (1 - u) + a[o + W + 1] * u) * v) * k + b; }
// Unpacks public/world/roads.bin: edge = distance to the curb and width of the sidewalk, soft = what grows beside it.
export async function openRoads(item) {
  const { W, H } = item, [d, w, s] = await Promise.all(['d', 'w', 's'].map(k => inflate(item.data[k].array))), undo = (a, put) => { const row = new Uint8Array(W); for (let j = 0, o = 0; j < H; j++) { let run = 0; for (let i = 0; i < W; i++, o++) { run = run + a[o] & 255; put(o, row[i] = row[i] + run & 255); } } };
  const e = new Uint8Array(W * H * 2), g = new Uint8Array(W * H); undo(d, (o, v) => { e[o * 2] = v; }); undo(w, (o, v) => { e[o * 2 + 1] = v; }); undo(s, (o, v) => { g[o] = Math.min(255, v * 32); });
  const tex = (a, format) => Object.assign(new THREE.DataTexture(a, W, H, format, THREE.UnsignedByteType), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true }); return { edge: tex(e, THREE.RGFormat), soft: tex(g, THREE.RedFormat) };
}
const HOLE = /* glsl */`uniform sampler2D tHole; uniform vec4 uHole;
bool hole(vec2 p) { ${OUT.map(b => `if (p.x > ${b[0]}.0 && p.x < ${b[2]}.0 && p.y > ${b[1]}.0 && p.y < ${b[3]}.0) return true; `).join('')}vec2 q = (p - uHole.xy) / uHole.zw; return q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 && textureLod(tHole, q, 0.0).r > 0.5; }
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
  constructor(engine, land) {
    const { W, H, a, k, b, x0, z0, res } = land, F = new Float32Array(W * H), S = new Uint8Array(W * H * 2); for (let i = 0; i < F.length; i++) F[i] = a[i] * k + b;
    for (let j = 0, o = 0; j < H; j++) { const u = j ? W : 0, d = j < H - 1 ? W : 0, w = k / res / 2; for (let i = 0; i < W; i++, o++) { const sx = (a[o + (i < W - 1 ? 1 : 0)] - a[o - (i ? 1 : 0)]) * w, sz = (a[o + d] - a[o - u]) * w; S[o * 2] = 127.5 + 127 * Math.sign(sx) * Math.sqrt(Math.min(1, Math.abs(sx) / 1.5)); S[o * 2 + 1] = 127.5 + 127 * Math.sign(sz) * Math.sqrt(Math.min(1, Math.abs(sz) / 1.5)); } } // slopes, finest where the ground is nearly flat
    const slope = new THREE.DataTexture(S, W, H, THREE.RGFormat, THREE.UnsignedByteType); Object.assign(slope, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8, unpackAlignment: 1, needsUpdate: true });
    const h = land.hole, mask = new THREE.DataTexture(h.a.map(v => v * 255), h.w, h.h, THREE.RedFormat, THREE.UnsignedByteType); Object.assign(mask, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
    // Lowest and highest ground in every patch of every size.
    this.at = []; let n = 0; for (let l = 0; l < LEVELS; l++) { this.at.push(n); n += (SIDE >> l) ** 2; } const lo = this.lo = new Float32Array(n).fill(1e9), hi = this.hi = new Float32Array(n).fill(-1e9), q = FINE / res; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const o = j * SIDE + i; for (let y = Math.max(0, j * q - 1); y <= Math.min(H - 1, (j + 1) * q); y++) for (let x = Math.max(0, i * q - 1); x <= Math.min(W - 1, (i + 1) * q); x++) { const v = F[y * W + x]; if (v < lo[o]) lo[o] = v; if (v > hi[o]) hi[o] = v; } }
    for (let l = 1; l < LEVELS; l++) { const w = SIDE >> l, p = this.at[l - 1], o = this.at[l]; for (let j = 0; j < w * 2; j++) for (let i = 0; i < w * 2; i++) { const c = p + j * w * 2 + i, t = o + (j >> 1) * w + (i >> 1); lo[t] = Math.min(lo[t], lo[c]); hi[t] = Math.max(hi[t], hi[c]); } }
    const I = new Uint16Array(CELLS * CELLS * 6); let e = 0; for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const p = j * (CELLS + 1) + i, d = p + CELLS + 1; I.set([p, d, p + 1, p + 1, d, d + 1], e); e += 6; } const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(I, 1));
    const mat = terrainMaterial(engine, { vert: VERT, hole: HOLE, uniforms: { tList: { value: null }, tLand: { value: dataTexture(F, W, H, THREE.RedFormat, THREE.FloatType) }, uLand: { value: new THREE.Vector4(x0, z0, res, 0) }, uEye: { value: new THREE.Vector4() }, uReach: { value: REACH }, tSlope: { value: slope }, uSlope: { value: new THREE.Vector4(x0, z0, W * res, H * res) }, tHole: { value: mask }, uHole: { value: new THREE.Vector4(h.box[0], h.box[1], h.w, h.h) } } }); for (const x of [mat.main, mat.shadow]) x.vertexShader = EXT + x.vertexShader;
    const group = (scene, m, name) => new Group(engine, scene, geo, m, { start: [0], count: [I.length] }, { name, uniforms: { uEye: { value: new THREE.Vector4() } } }); this.view = group(engine.opaque, mat.main, 'terrain'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'terrain-shadow' + i)); this.engine = engine; this.land = land; (engine.sets ??= []).push(this);
  }
  fill(G, eye, zoom) {
    const { land: { x0, z0 }, at, lo, hi } = this; G.own.uEye.value.set(eye.x, eye.y, eye.z, zoom); G.begin();
    const visit = (l, x, z) => { const i = at[l] + z * (SIDE >> l) + x, a = lo[i], b = hi[i], s = FINE * 2 ** l, X = x0 + x * s, Z = z0 + z * s; if (b < SEA - 1.5 || sees(X + s / 2, (a + b) / 2, Z + s / 2, Math.hypot(s * 0.7072, (b - a) / 2 + 1)) < 0) return;
      if (l) { const r = REACH[l - 1] * zoom, dx = Math.max(X - eye.x, 0, eye.x - X - s), dz = Math.max(Z - eye.z, 0, eye.z - Z - s), dy = Math.max(a - eye.y, 0, eye.y - b); if (dx * dx + dy * dy + dz * dz < r * r) { for (let k = 0; k < 4; k++) visit(l - 1, x * 2 + (k & 1), z * 2 + (k >> 1)); return; } }
      for (const o of OUT) if (X >= o[0] && Z >= o[1] && X + s <= o[2] && Z + s <= o[3]) return; G.put(0, l << 14 | z << 7 | x, 1); };
    const w = SIDE >> (LEVELS - 1); for (let z = 0; z < w; z++) for (let x = 0; x < w; x++) visit(LEVELS - 1, x, z); G.end();
  }
  main(cam) { aim(cam); this.zoom = Math.max(1, Math.min(4, Math.tan(25 * Math.PI / 180) / Math.tan(cam.fov * Math.PI / 360))); this.fill(this.view, cam.position, this.zoom); }
  shadow(cam, eye) { const n = this.engine.shadows.cams.indexOf(cam), G = this.casts[Math.max(n, 0)]; this.casts.forEach(g => { g.visible = false; }); aim(cam); this.fill(G, eye, this.zoom || 1); }
}
