// The looks of paving on the graphics card: those of yards, lots and parks, one layer of maps for each sheet that is shown (yards.js says what is stored), and those somebody chose by hand (made.js). streets.js draws with them.
// Two textures only, because the ground shader has none to spare. tYard: a layer per sheet, the map of looks and below it the coarse picture of brightness. tPave: a row of six colours of numbers for every look, in between the list of which sheet lies in which layer.
import * as THREE from 'three';
import { GRID } from '../sheets.js';
import { SURF } from '../surfaces.js';
import { H, LAYERS, SOFT, STONE, TONE, W } from './yards.js';

const BANK = 255, WHERE = 256 * LAYERS, HAND = WHERE + Math.ceil(GRID.cols * GRID.rows / 24), COLS = 6, TW = W / 4, TH = H / 4, BELOW = TW * TH / W, lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
// Which surface of surfaces.js a stone is made of, in the order of STONES (made.js), and how much of its own colours it shows.
const LAYER = [[SURF.CONCRETE, 1], [SURF.CONCRETE, 0.35], [SURF.CLAY, 1], [SURF.CONCRETE, 0.8], [SURF.SLAB, 0.8], [SURF.PAINTED, 0.5], [SURF.ASPHALT, 1], [SURF.GRAVEL, 1], [SURF.SAND, 0.9], [SURF.SOIL, 1], [SURF.MULCH, 1], [SURF.GRASS, 1], [SURF.PAINTED, 0.5], [SURF.STUCCO, 0.5], [SURF.SAND, 0.8], [SURF.SOIL, 1]];
// Until the first yards arrive an empty map stands in: without one of whole numbers the graphics card refuses to draw whatever reads it (the freeways are there before the yards).
const none = new THREE.DataArrayTexture(new Uint8Array(1), 1, 1, 1); none.format = THREE.RedIntegerFormat; none.internalFormat = 'R8UI'; none.minFilter = none.magFilter = THREE.NearestFilter; none.unpackAlignment = 1; none.needsUpdate = true;
export const PAVED = HAND; // the first row of the pavings laid by hand
export const paving = { tPave: { value: null }, tYard: { value: none } };
let table = null, room = 0;
function rows(n) { if (table && n <= room) return table; const a = new Float32Array(COLS * (HAND + n) * 4), t = new THREE.DataTexture(a, COLS, HAND + n, THREE.RGBAFormat, THREE.FloatType); if (table) { a.set(table.subarray(0, Math.min(a.length, table.length))); paving.tPave.value.dispose(); } else a.fill(-1, WHERE * COLS * 4, HAND * COLS * 4); t.needsUpdate = true; paving.tPave.value = t; room = n; return table = a; }
// Every look of a paving that somebody chose by hand, in the order of their numbers.
export function pavings(list) { rows(Math.max(1, list.length)); list.forEach((p, i) => { const [layer, own] = LAYER[p.stone], b = p.bands; table.set([...p.colour, p.joint, ...p.other, p.share, ...(b?.colour ?? p.colour), b?.wide ?? 0, ...p.size, b?.every ?? 0, p.bond + (b?.both ? 4 : 0) + 8 * p.stone, p.vary, p.gloss, layer, own, ...p.grout, 0], (HAND + i) * COLS * 4); }); paving.tPave.value.needsUpdate = true; }

// What a stone looks like when it is laid in a yard: sizes across and along for each shape, joint, bond (0 stack, 1 running, 2 herringbone, 3 random), how much one differs from the next, gloss.
const LAID = { concrete: { size: [[1.52, 1.52], [3.05, 3.05], [1.22, 40] /* a path: joints only across it */], joint: 0.008, vary: 0.16 }, granite: { size: [[0.6, 0.6]], joint: 0.006, vary: 0.3 }, brick: { size: [[0.203, 0.102], [0.203, 0.102]], bond: [1, 2], joint: 0.008, vary: 0.45 }, cobble: { size: [[0.2, 0.12]], bond: [1], joint: 0.014, vary: 0.5 }, slate: { size: [[0.62, 0.62], [0.6, 0.45]], bond: [3, 1], joint: 0.02, vary: 0.4 }, tile: { size: [[0.3, 0.3], [0.45, 0.45], [0.2, 0.2]], joint: 0.005, vary: 0.2, gloss: [0, 0, 1] }, wood: { size: [[0.14, 2.44], [0.09, 1.8]], bond: [1, 1], joint: 0.007, vary: 0.4 }, rubber: { size: [[0.5, 0.5], [0, 0]], joint: 0.003, vary: 0.12 } };
function row(at, rec, i) { const [stone, r, g, b, shape, turn] = rec.subarray(i * 6, i * 6 + 6), l = LAID[STONE.names[stone]] ?? {}, s = l.size?.[Math.min(shape, l.size.length - 1)] ?? [0, 0], c = [lin(r), lin(g), lin(b)], [layer, own] = LAYER[stone], bond = l.size ? l.bond?.[Math.min(shape, l.bond.length - 1)] ?? 0 : shape; /* soft ground has no bond, there 1 says that it is a natural place */ table.set([...c, l.joint ?? 0, ...c, 0, ...c, 0, ...s, 0, bond + 8 * stone, l.vary ?? 0, l.gloss?.[shape] ?? 0, layer, own, c[0] * 0.30, c[1] * 0.28, c[2] * 0.26, turn / 255 * Math.PI], at * COLS * 4); }

export class Yards {
  constructor(engine) {
    this.engine = engine; this.free = Array.from({ length: LAYERS }, (_, i) => LAYERS - 1 - i); this.of = new Map(); rows(1); const T = THREE, t = new T.DataArrayTexture(null, W, H + BELOW, LAYERS);
    t.format = T.RedIntegerFormat; t.type = T.UnsignedByteType; t.internalFormat = 'R8UI'; t.minFilter = t.magFilter = T.NearestFilter; t.unpackAlignment = 1; t.source.dataReady = false; t.needsUpdate = true; engine.r.initTexture(t); paving.tYard.value = this.tex = t;
  }
  // Y: the numbers of yard.bin. Returns what is left to send, null when every layer is taken.
  hold(name, Y) {
    if (this.of.has(name) || !Y) return []; if (!this.free.length) return null; const l = this.free.pop(), { hard, soft, id, tone } = Y, at = l * 256; this.of.set(name, l);
    for (let i = 0; i < hard.length / 6; i++) row(at + 1 + i, hard, i); for (let i = 0; i < soft.length / 6; i++) row(at + SOFT + i, soft, i); row(at + BANK, Uint8Array.of(STONE.names.indexOf('mulch'), 74, 70, 48, 0, 0), 0); paving.tPave.value.needsUpdate = true;
    return [[id, 0, H, l], [tone, H, BELOW, l]];
  }
  // Sends lines until `room` bytes are used up. Returns the bytes left; the list is empty when all has arrived.
  send(todo, room) {
    const r = this.engine.r, gl = r.getContext(); if (todo.length && room > 0) { r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D_ARRAY, r.properties.get(this.tex).__webglTexture); r.state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); r.state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); r.state.pixelStorei(gl.UNPACK_ALIGNMENT, 1); }
    while (todo.length && room > 0) { const t = todo[0], [a, y, left, l] = t, n = Math.min(left, Math.max(1, Math.floor(room / W))), from = t[4] ?? 0; gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, y, l, W, n, 1, gl.RED_INTEGER, gl.UNSIGNED_BYTE, a, from); room -= n * W; t[1] += n; t[4] = from + n * W; if (!(t[2] -= n)) todo.shift(); } return room;
  }
  show(name, on) { const l = this.of.get(name); if (l === undefined) return; table[WHERE * COLS * 4 + name.charCodeAt(0) - 65 + (+name.slice(1) - 1) * GRID.cols] = on ? l : -1; paving.tPave.value.needsUpdate = true; }
  drop(name) { const l = this.of.get(name); if (l === undefined) return; this.show(name, false); this.of.delete(name); this.free.push(l); }
}

// yardAt(p, wob, tone): the row in tPave for the ground at p, -1 where no map is shown. Of the looks of the four nearest spots the one with the most weight among nine wins (a smooth hump over three spots each way), so edges stay sharp from close up and slanting ones run straight, without steps; wob makes those of growing things ragged. The row of a paving laid by hand is its number + PAVE_HAND.
export const YARD = /* glsl */`
#define PAVE_HAND ${HAND}
uniform highp sampler2D tPave; uniform highp usampler2DArray tYard;
float dryness(float a, float b, float c) { return smoothstep(0.56, 0.80, a * 0.6 + b * 0.4 + 0.22 * (c - 0.5)); } /* of a lawn: noise of 9 m, 1.7 m and 0.35 m */
float unparched(vec3 c) { return 1.0 - smoothstep(0.80, 1.12, c.r / max(c.g, 1e-3)); } /* a lawn that is straw already (yards.mjs) gets no drier */
float coverAt(int kind, float a, float b) { float n = a * 0.62 + b * 0.38; return kind == 10 ? 0.30 + 0.70 * smoothstep(0.30, 0.46, n) : kind == 9 ? 0.6 * smoothstep(0.53, 0.76, n) : 0.0; } /* how much of a bed or of bare soil low plants have covered */
/* Ground that nobody mows (14 dune, 15 wild): how much of it grass covers, and the colour of that grass. n1, n2: noise of 1.7 m and 0.35 m */
float wildAt(int kind, vec2 p, float n1, float n2) { return kind == 14 ? 0.88 * smoothstep(0.34, 0.56, vnoise(p * 0.085 + 17.0) * 0.35 + n1 * 0.45 + n2 * 0.20) : 0.62 + 0.38 * smoothstep(0.30, 0.50, n1 * 0.6 + n2 * 0.4); }
vec3 wildCol(int kind, vec2 p, vec3 col, float n1, float n2) { if (kind == 14) { float mat_ = smoothstep(0.62, 0.68, vnoise(p * 0.12 + 90.0 + 0.6 * vec2(n1 - 0.5, n2 - 0.5)) + 0.05 * (n2 - 0.5)); return mix(mix(vec3(0.100, 0.116, 0.060), vec3(0.200, 0.176, 0.098), smoothstep(0.35, 0.70, vnoise(p * 0.21 + 40.0))) * (0.82 + 0.36 * n2), mix(vec3(0.052, 0.070, 0.026), vec3(0.128, 0.062, 0.032), smoothstep(0.45, 0.70, n1)), mat_); }
  return col * mix(vec3(0.80, 0.92, 0.82), vec3(1.10, 1.03, 0.94), smoothstep(0.30, 0.68, vnoise(p * 0.07 + 21.0) * 0.6 + n1 * 0.4)) * (0.84 + 0.32 * n2); }
vec2 ragged(vec2 p) { return vec2(vnoise(p * 2.9) - 0.5, vnoise(p * 2.9 + 31.0) - 0.5) * 0.9 + vec2(vnoise(p * 9.0) - 0.5, vnoise(p * 38.0) - 0.5) * 0.5; } /* streets.js writes this out, because it needs the same noise elsewhere */
float yardTone(ivec2 c, int l) { c = clamp(c, ivec2(0), ivec2(${TW - 1}, ${TH - 1})); int o = c.y * ${TW} + c.x; return float(texelFetch(tYard, ivec3(o % ${W}, ${H} + o / ${W}, l), 0).r); }
int yardLayer(inout vec2 q, out float tone) { /* q: a place in the world, afterwards its share of the way across the sheet */
  tone = 1.0; q = (q - vec2(${GRID.x0}.0, ${GRID.z0}.0)) / vec2(${GRID.w}.0, ${GRID.h}.0); vec2 s = floor(q); ivec2 c = ivec2(s); if (c.x < 0 || c.y < 0 || c.x >= ${GRID.cols} || c.y >= ${GRID.rows}) return -1; int o = c.y * ${GRID.cols} + c.x, l = int(texelFetch(tPave, ivec2((o / 4) % ${COLS}, ${WHERE} + o / ${COLS * 4}), 0)[o & 3]); if (l < 0) return -1; q -= s;
  vec2 u = q * vec2(${TW}.0, ${TH}.0) - 0.5, f = fract(u); ivec2 i = ivec2(floor(u)); tone = exp2((mix(mix(yardTone(i, l), yardTone(i + ivec2(1, 0), l), f.x), mix(yardTone(i + ivec2(0, 1), l), yardTone(i + ivec2(1, 1), l), f.x), f.y) - 128.0) / ${TONE}.0); return l; }
int yardRow(vec2 p, int id, out float tone) { int l = yardLayer(p, tone); return l < 0 ? -1 : l * 256 + id; } /* for a coat, which knows its look */
float hump(float d) { d = abs(d); return d < 0.5 ? 0.75 - d * d : 0.5 * max(0.0, 1.5 - d) * max(0.0, 1.5 - d); }
bool natural(int r) { int w = int(texelFetch(tPave, ivec2(3, r), 0).w + 0.5), k = w >> 3; return k > 13 || k > 6 && k < 12 && (w & 7) == 1; } /* a hillside or a dune, where steep ground stays what it is */
uvec4 yardFour(ivec2 i, int l) { ivec2 z = ivec2(0), m = ivec2(${W - 1}, ${H - 1}); return uvec4(texelFetch(tYard, ivec3(clamp(i, z, m), l), 0).r, texelFetch(tYard, ivec3(clamp(i + ivec2(1, 0), z, m), l), 0).r, texelFetch(tYard, ivec3(clamp(i + ivec2(0, 1), z, m), l), 0).r, texelFetch(tYard, ivec3(clamp(i + ivec2(1, 1), z, m), l), 0).r); }
bool yardWild(uvec4 k, int l) { return all(greaterThanEqual(k, uvec4(${SOFT}u))) && natural(l * 256 + int(k.x)) && natural(l * 256 + int(k.w)); }
int yardAt(vec2 p, vec2 wob, out float tone) {
  vec2 q = p, u; int l = yardLayer(q, tone); if (l < 0) return -1; u = q * vec2(${W}.0, ${H}.0) - 0.5; ivec2 i = ivec2(floor(u)), z = ivec2(0), m = ivec2(${W - 1}, ${H - 1});
  uvec4 k = yardFour(i, l);
  if (yardWild(k, l)) { vec2 v = u + wob * 2.0 + 3.0 * (vec2(vnoise(p * 0.8 + 5.0), vnoise(p * 0.8 + 47.0)) - 0.5); ivec2 j = ivec2(floor(v)); uvec4 n = yardFour(j, l); if (yardWild(n, l)) { u = v; i = j; k = n; wob = vec2(0); } } /* where one kind of wild ground meets the next, tufts of each stand a metre out in the other */
  uint b = k.x;
  if (k.y != b || k.z != b || k.w != b) {
    ivec2 c = ivec2(floor(u + 0.5)); if (any(greaterThanEqual(k, uvec4(${SOFT}u)))) u += wob * (all(greaterThanEqual(k, uvec4(${SOFT}u))) ? 0.42 : 0.10); vec4 t = vec4(0);
    for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { ivec2 o = c + ivec2(x, y); t += hump(float(o.x) - u.x) * hump(float(o.y) - u.y) * vec4(equal(k, uvec4(texelFetch(tYard, ivec3(clamp(o, z, m), l), 0).r))); }
    float e = t.x; if (t.y > e) { e = t.y; b = k.y; } if (t.z > e) { e = t.z; b = k.z; } if (t.w > e) b = k.w; }
  return b == 0u ? -1 : l * 256 + int(b); }
bool banked(int r, vec2 p, float ny) { return r >= 0 && r < PAVE_HAND && ny < ((r & 255) < ${SOFT} ? 0.905 : 0.875) + 0.03 * (vnoise(p * 1.7) - 0.5) && !natural(r); } /* stone lies on slopes of up to 25 degrees, lawn on up to 29; what is steeper is held by planting. ny: how upright the normal stands */
`;
