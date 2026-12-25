// The looks of paving on the graphics card: those of yards, lots and parks, one layer of maps for each sheet that is shown (yards.js says what is stored), and those somebody chose by hand (made.js). streets.js draws with them.
// Two textures only, because the ground shader has none to spare. tYard: a layer per sheet, the map of looks and below it the coarse picture of brightness. tPave: a row of six colours of numbers for every look, in between the list of which sheet lies in which layer.
import * as THREE from 'three';
import { GRID } from '../sheets.js';
import { SURF } from '../surfaces.js';
import { H, LAYERS, SOFT, STONE, TONE, W } from './yards.js';

const BANK = 255, WHERE = 256 * LAYERS, HAND = WHERE + Math.ceil(GRID.cols * GRID.rows / 24), COLS = 6, TW = W / 4, TH = H / 4, BELOW = TW * TH / W, lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
// Which surface of surfaces.js a stone is made of, in the order of STONES (made.js), and how much of its own colours it shows.
const LAYER = [[SURF.CONCRETE, 1], [SURF.CONCRETE, 0.35], [SURF.CLAY, 1], [SURF.CONCRETE, 0.8], [SURF.SLAB, 0.8], [SURF.PAINTED, 0.5], [SURF.ASPHALT, 1], [SURF.GRAVEL, 1], [SURF.STUCCO, 0.6], [SURF.SOIL, 1], [SURF.MULCH, 1], [SURF.GRASS, 1], [SURF.PAINTED, 0.5], [SURF.STUCCO, 0.5]];
// Until the first yards arrive an empty map stands in: without one of whole numbers the graphics card refuses to draw whatever reads it (the freeways are there before the yards).
const none = new THREE.DataArrayTexture(new Uint8Array(1), 1, 1, 1); none.format = THREE.RedIntegerFormat; none.internalFormat = 'R8UI'; none.minFilter = none.magFilter = THREE.NearestFilter; none.unpackAlignment = 1; none.needsUpdate = true;
export const paving = { tPave: { value: null }, tYard: { value: none } };
let table = null, room = 0;
function rows(n) { if (table && n <= room) return table; const a = new Float32Array(COLS * (HAND + n) * 4), t = new THREE.DataTexture(a, COLS, HAND + n, THREE.RGBAFormat, THREE.FloatType); if (table) { a.set(table.subarray(0, Math.min(a.length, table.length))); paving.tPave.value.dispose(); } else a.fill(-1, WHERE * COLS * 4, HAND * COLS * 4); t.needsUpdate = true; paving.tPave.value = t; room = n; return table = a; }
// Every look of a paving that somebody chose by hand, in the order of their numbers.
export function pavings(list) { rows(Math.max(1, list.length)); list.forEach((p, i) => { const [layer, own] = LAYER[p.stone], b = p.bands; table.set([...p.colour, p.joint, ...p.other, p.share, ...(b?.colour ?? p.colour), b?.wide ?? 0, ...p.size, b?.every ?? 0, p.bond + (b?.both ? 4 : 0) + 8 * p.stone, p.vary, p.gloss, layer, own, ...p.grout, 0], (HAND + i) * COLS * 4); }); paving.tPave.value.needsUpdate = true; }

// What a stone looks like when it is laid in a yard: sizes across and along for each shape, joint, bond (0 stack, 1 running, 2 herringbone, 3 random), how much one differs from the next, gloss.
const LAID = { concrete: { size: [[1.52, 1.52], [3.05, 3.05]], joint: 0.008, vary: 0.16 }, granite: { size: [[0.6, 0.6]], joint: 0.006, vary: 0.3 }, brick: { size: [[0.203, 0.102], [0.203, 0.102]], bond: [1, 2], joint: 0.008, vary: 0.45 }, cobble: { size: [[0.2, 0.12]], bond: [1], joint: 0.014, vary: 0.5 }, slate: { size: [[0.62, 0.62], [0.6, 0.45]], bond: [3, 1], joint: 0.02, vary: 0.4 }, tile: { size: [[0.3, 0.3], [0.45, 0.45], [0.2, 0.2]], joint: 0.005, vary: 0.2, gloss: [0, 0, 1] }, wood: { size: [[0.14, 2.44], [0.09, 1.8]], bond: [1, 1], joint: 0.007, vary: 0.4 }, rubber: { size: [[0.5, 0.5], [0, 0]], joint: 0.003, vary: 0.12 } };
function row(at, rec, i) { const [stone, r, g, b, shape, turn] = rec.subarray(i * 6, i * 6 + 6), l = LAID[STONE.names[stone]] ?? {}, s = l.size?.[Math.min(shape, l.size.length - 1)] ?? [0, 0], c = [lin(r), lin(g), lin(b)], [layer, own] = LAYER[stone], bond = l.bond?.[Math.min(shape, l.bond.length - 1)] ?? 0; table.set([...c, l.joint ?? 0, ...c, 0, ...c, 0, ...s, 0, bond + 8 * stone, l.vary ?? 0, l.gloss?.[shape] ?? 0, layer, own, c[0] * 0.30, c[1] * 0.28, c[2] * 0.26, turn / 255 * Math.PI], at * COLS * 4); }

export class Yards {
  constructor(engine) {
    this.engine = engine; this.free = Array.from({ length: LAYERS }, (_, i) => LAYERS - 1 - i); this.of = new Map(); rows(1); const T = THREE, t = new T.DataArrayTexture(null, W, H + BELOW, LAYERS);
    t.format = T.RedIntegerFormat; t.type = T.UnsignedByteType; t.internalFormat = 'R8UI'; t.minFilter = t.magFilter = T.NearestFilter; t.unpackAlignment = 1; t.source.dataReady = false; t.needsUpdate = true; engine.r.initTexture(t); paving.tYard.value = this.tex = t;
  }
  // Y: the numbers of yard.bin. Returns what is left to send, null when there is nothing or every layer is taken.
  hold(name, Y) {
    if (this.of.has(name)) return []; if (!Y || !this.free.length) return null; const l = this.free.pop(), { hard, soft, id, tone } = Y, at = l * 256; this.of.set(name, l);
    for (let i = 0; i < hard.length / 6; i++) row(at + 1 + i, hard, i); for (let i = 0; i < soft.length / 6; i++) row(at + SOFT + i, soft, i); row(at + BANK, Uint8Array.of(STONE.names.indexOf('mulch'), 74, 70, 48, 0, 0), 0); paving.tPave.value.needsUpdate = true;
    return [[id, 0, H, l], [tone, H, BELOW, l]];
  }
  // Sends lines until `room` bytes are used up. Returns the bytes left; the list is empty when all has arrived.
  send(todo, room) {
    const r = this.engine.r, gl = r.getContext(); if (todo.length && room > 0) { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(this.tex).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); }
    while (todo.length && room > 0) { const t = todo[0], [a, y, left, l] = t, n = Math.min(left, Math.max(1, Math.floor(room / W))), from = t[4] ?? 0; gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, y, l, W, n, 1, gl.RED_INTEGER, gl.UNSIGNED_BYTE, a, from); room -= n * W; t[1] += n; t[4] = from + n * W; if (!(t[2] -= n)) todo.shift(); } return room;
  }
  show(name, on) { const l = this.of.get(name); if (l === undefined) return; table[WHERE * COLS * 4 + name.charCodeAt(0) - 65 + (+name.slice(1) - 1) * GRID.cols] = on ? l : -1; paving.tPave.value.needsUpdate = true; }
  drop(name) { const l = this.of.get(name); if (l === undefined) return; this.show(name, false); this.of.delete(name); this.free.push(l); }
}

// yardAt(p, wob, tone): the row in tPave for the ground at p, -1 where no map is shown. Between four spots the look with the most weight wins, so edges run straight and stay sharp from close up; wob makes those of growing things ragged. The row of a paving laid by hand is its number + PAVE_HAND.
export const YARD = /* glsl */`
#define PAVE_HAND ${HAND}
uniform highp sampler2D tPave; uniform highp usampler2DArray tYard;
float dryness(float a, float b, float c) { return smoothstep(0.56, 0.80, a * 0.6 + b * 0.4 + 0.22 * (c - 0.5)); } /* of a lawn: noise of 9 m, 1.7 m and 0.35 m */
float coverAt(int kind, float a, float b) { float n = a * 0.62 + b * 0.38; return kind == 10 ? smoothstep(0.40, 0.50, n) : kind == 9 ? 0.6 * smoothstep(0.58, 0.70, n) : 0.0; } /* how much of a bed or of bare soil low plants have covered */
vec2 ragged(vec2 p) { return vec2(vnoise(p * 2.9) - 0.5, vnoise(p * 2.9 + 31.0) - 0.5) * 0.9 + vec2(vnoise(p * 9.0) - 0.5, vnoise(p * 38.0) - 0.5) * 0.5; } /* streets.js writes this out, because it needs the same noise elsewhere */
float yardTone(ivec2 c, int l) { c = clamp(c, ivec2(0), ivec2(${TW - 1}, ${TH - 1})); int o = c.y * ${TW} + c.x; return float(texelFetch(tYard, ivec3(o % ${W}, ${H} + o / ${W}, l), 0).r); }
int yardLayer(inout vec2 q, out float tone) { /* q: a place in the world, afterwards its share of the way across the sheet */
  tone = 1.0; q = (q - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / vec2(${GRID.w}.0, ${GRID.h}.0); vec2 s = floor(q); ivec2 c = ivec2(s); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.cols} || c.y >= ${GRID.rows}) return -1; int o = c.y * ${GRID.cols} + c.x, l = int(texelFetch(tPave, ivec2((o / 4) % ${COLS}, ${WHERE} + o / ${COLS * 4}), 0)[o & 3]); if (l < 0) return -1; q -= s;
  vec2 u = q * vec2(${TW}.0, ${TH}.0) - 0.5, f = fract(u); ivec2 i = ivec2(floor(u)); tone = exp2((mix(mix(yardTone(i, l), yardTone(i + ivec2(1, 0), l), f.x), mix(yardTone(i + ivec2(0, 1), l), yardTone(i + ivec2(1, 1), l), f.x), f.y) - 128.0) / ${TONE}.0); return l; }
int yardRow(vec2 p, int id, out float tone) { int l = yardLayer(p, tone); return l < 0 ? -1 : l * 256 + id; } /* for a coat, which knows its look */
int yardAt(vec2 p, vec2 wob, out float tone) {
  vec2 q = p, u, f; int l = yardLayer(q, tone); if (l < 0) return -1; ivec2 i;
  u = q * vec2(${W}.0, ${H}.0) - 0.5; i = ivec2(floor(u)); ivec2 z = ivec2(0), m = ivec2(${W - 1}, ${H - 1});
  uvec4 k = uvec4(texelFetch(tYard, ivec3(clamp(i, z, m), l), 0).r, texelFetch(tYard, ivec3(clamp(i + ivec2(1, 0), z, m), l), 0).r, texelFetch(tYard, ivec3(clamp(i + ivec2(0, 1), z, m), l), 0).r, texelFetch(tYard, ivec3(clamp(i + ivec2(1, 1), z, m), l), 0).r);
  f = fract(u); if (any(greaterThanEqual(k, uvec4(${SOFT}u)))) f = clamp(f + wob * (all(greaterThanEqual(k, uvec4(${SOFT}u))) ? 1.0 : 0.22), 0.0, 1.0); vec4 w = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y), t = w;
  if (k.x == k.y) { t.x += w.y; t.y += w.x; } if (k.x == k.z) { t.x += w.z; t.z += w.x; } if (k.x == k.w) { t.x += w.w; t.w += w.x; } if (k.y == k.z) { t.y += w.z; t.z += w.y; } if (k.y == k.w) { t.y += w.w; t.w += w.y; } if (k.z == k.w) { t.z += w.w; t.w += w.z; }
  uint b = k.x; float e = t.x; if (t.y > e) { e = t.y; b = k.y; } if (t.z > e) { e = t.z; b = k.z; } if (t.w > e) b = k.w; return b == 0u ? -1 : l * 256 + int(b); }
`;
