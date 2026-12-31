// Where the things on the roofs lie on the graphics card: one table of numbers for all of them, three texels a thing (see block.js), whole rows of 256 for a block. Blocks come and go; a block sends only its own rows.
import * as THREE from 'three';
import { DRAW_ID, dataTexture } from '../../../engine/batch.js';
import { THING, WIDE } from './block.js';
import { tables } from './kinds.js';

export const FAR = 1500; // metres: how far things are shown at all
export const BAND = 0.12; // share of its reach over which a model dissolves into its far form, on both sides alike
export const ROWS = 1280; const F = THREE.FloatType, RGBA = THREE.RGBAFormat;
// First fit in a row of numbered places; gaps that touch are joined.
export class Room {
  constructor(n) { this.free = [[0, n]]; }
  take(n) { for (let i = 0; i < this.free.length; i++) { const f = this.free[i]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) this.free.splice(i, 1); return at; } return -1; }
  give(at, n) { const L = this.free; let i = 0; while (i < L.length && L[i][0] < at) i++; L.splice(i, 0, [at, n]); if (i + 1 < L.length && L[i][0] + L[i][1] === L[i + 1][0]) { L[i][1] += L[i + 1][1]; L.splice(i + 1, 1); } if (i && L[i - 1][0] + L[i - 1][1] === L[i][0]) { L[i - 1][1] += L[i][1]; L.splice(i, 1); } }
}
// A picture on the graphics card of which one rectangle at a time is sent. The state of the card that three.js relies on is put aside meanwhile, as in engine/trickle.js.
export class Sheet {
  constructor(engine, w, h, type = F) { Object.assign(this, { r: engine.r, w, h, made: false }); const t = this.tex = dataTexture(null, w, h, RGBA, type); t.needsUpdate = false; t.source.dataReady = false; this.src = new THREE.DataTexture(null, 1, 1, RGBA, type); this.at = new THREE.Vector2(); }
  send(x, y, w, h, data) {
    const { r, tex, src } = this, gl = r.getContext(), state = r.state, keys = [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ALIGNMENT, gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES];
    const prior = keys.map(k => state.getParameter(k)), slot = gl.getParameter(gl.ACTIVE_TEXTURE); state.activeTexture(gl.TEXTURE0); const bound = gl.getParameter(gl.TEXTURE_BINDING_2D);
    try { if (!this.made) { tex.needsUpdate = true; this.made = true; } tex.source.dataReady = false; src.image.data = data; src.image.width = w; src.image.height = h; r.copyTextureToTexture(src, tex, null, this.at.set(x, y)); }
    finally { keys.forEach((k, i) => state.pixelStorei(k, prior[i])); if (bound) state.bindTexture(gl.TEXTURE_2D, bound, gl.TEXTURE0); else state.unbindTexture(); state.activeTexture(slot); src.image.data = null; }
  }
  // Its room on the card, before anything is in it
  start() { if (!this.made) Sheet.prototype.send.call(this, 0, 0, 1, 1, new (this.src.type === F ? Float32Array : Uint8Array)(4)); }
  static row(a) { return dataTexture(a, a.length, 1, THREE.RedFormat, F, 'R32F'); } // one number for every row of a table
}
// A table of numbers, four a texel, whose rows are handed out and sent a stretch at a time. size: numbers per entry, wide: entries per row.
export class Rows extends Sheet {
  constructor(engine, size, wide, rows) { super(engine, size * wide / 4, rows); Object.assign(this, { size, wide, rows, room: new Room(rows) }); }
  // Room for n entries -> the first row, or -1 when the table is full.
  take(n) { return this.room.take(Math.ceil(n / this.wide)); }
  give(row, n) { this.room.give(row, Math.ceil(n / this.wide)); }
  send(row, data) { const n = Math.ceil(data.length / this.size / this.wide), full = new Float32Array(n * this.w * 4); full.set(data); super.send(0, row, this.w, n, full); }
}
export class Table {
  constructor(engine) {
    this.things = new Rows(engine, THING, WIDE, ROWS); const T = this.T = tables(); this.born = new Float32Array(ROWS); this.young = new Map(); this.rowTex = Sheet.row(this.born);
    // uReach: finer pictures keep the models longer. uModels: 0 as long as there are no models, then the far form stands near the eye as well. uAll: the outer shadows show the far form of everything. uFar, uThin: metres to which anything is shown at all, and bars.
    this.own = { tThing: { value: this.things.tex }, tBorn: { value: this.rowTex }, tKind: { value: dataTexture(T.kinds, T.K, 1, RGBA, F) }, uZoom: { value: 1 }, uReach: { value: 1 }, uModels: { value: 0 }, uFar: { value: FAR }, uThin: { value: FAR }, uPxW: { value: 0.001 }, uTexel: { value: 0.1 }, uAll: { value: 0 } };
    this.boxes = dataTexture(T.boxes, T.nB * 3, T.K, RGBA, F); this.bars = dataTexture(T.bars, T.nS * 3, T.K, RGBA, F);
  }
  put(data, n) { const row = this.things.take(n); if (row < 0) return -1; this.things.send(row, data); const m = Math.ceil(n / WIDE); for (let i = row; i < row + m; i++) { this.born[i] = 0; this.young.set(i, 0); } this.rowTex.needsUpdate = true; return row; }
  give(row, n) { for (let i = row; i < row + Math.ceil(n / WIDE); i++) this.young.delete(i); this.things.give(row, n); }
  // Rows that have just come dissolve into view. dt: seconds since the last picture, or a big number when nothing may be on its way.
  grow(dt) { if (!this.young.size) return; for (const [i, v] of this.young) { const w = Math.min(1, v + dt / 0.7); this.born[i] = w; if (w < 1) this.young.set(i, w); else this.young.delete(i); } this.rowTex.needsUpdate = true; }
}
// Thing number k: its place, how it is turned and leaned (mat3), kind, how much broader, higher and deeper, chance number, own colour (as painted and linear), light, reach and height of its kind, distance, and how far it has dissolved into view.
export const DRAWN = DRAW_ID;
export const READ = /* glsl */`${DRAW_ID}
uniform highp sampler2D tThing, tKind, tBorn; uniform float uZoom, uReach, uModels, uFar, uThin;
struct Thing { vec3 at; mat3 m; int kind; vec3 s; float seed; vec3 dye; float light; vec4 K; float d; float born; };
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
Thing thing(int k) {
  ivec2 q = ivec2((k & ${WIDE - 1}) * 3, k >> ${Math.log2(WIDE)}); vec4 A = texelFetch(tThing, q, 0), B = texelFetch(tThing, q + ivec2(1, 0), 0), C = texelFetch(tThing, q + ivec2(2, 0), 0); float c = cos(A.w), s = sin(A.w), e = cos(C.w), f = sin(C.w); Thing t;
  t.at = A.xyz; t.m = mat3(c, 0.0, -s, f * s, e, f * c, e * s, -f, e * c); t.kind = int(B.x); t.s = B.yzw; t.seed = C.x; t.dye = floor(mod(C.y / vec3(65536.0, 256.0, 1.0), 256.0)) / 255.0; t.light = C.z; t.K = texelFetch(tKind, ivec2(t.kind, 0), 0); t.K.x = max(t.K.x * uReach * uModels, 1e-3); t.K.y = min(t.K.y * uReach, uFar); t.born = texelFetch(tBorn, ivec2(q.y, 0), 0).r;
  t.d = distance(t.at + vec3(0.0, t.K.z * t.s.y * 0.5, 0.0), uCam) * uZoom; return t;
}
float shown(Thing t) { return clamp((t.K.x - t.d) / (t.K.x * ${BAND}), 0.0, 1.0); } // share of its model in the picture, the rest is the far form
`;
export const DITHER = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715))))';
