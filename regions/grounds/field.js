// Things that stand in great numbers on open ground: headstones, flags in the holes of the golf courses, rakes, tee markers, the seats of swings.
// Copies of a few small meshes, sorted into cells of the ground. Each frame the cells in view go to the graphics card as stretches of one list (batch.js, span);
// how far each copy is and how it dissolves from one level into the next is worked out in the shader. Heights come from the ground that is drawn (sf.groundAt),
// cell by cell, and again whenever the fine ground of a sheet comes or goes.
import * as THREE from 'three';
import { gMaterial } from '../../src/engine/materials.js';
import { DRAW_ID, EXT, Group, aim, sees, dataTexture } from '../../src/engine/batch.js';
import { compiled } from '../../src/engine/common.js';

const W = 1024, lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
export const rgb = c => [16, 8, 0].map(s => lin((c >> s & 255) / 255));

// A small mesh with a colour and a sort for every corner. sort: what the shader does with it (0 as it is; 15 a flat stand-in that must never get thinner than a pixel).
export class Shape {
  P = []; N = []; C = []; I = []; c = [0.5, 0.5, 0.5, 0];
  use(col, sort = 0) { this.c = [...rgb(col), sort]; return this; }
  v(x, y, z, nx, ny, nz) { this.P.push(x, y, z); this.N.push(nx, ny, nz); this.C.push(...this.c); return this.P.length / 3 - 1; }
  tri(a, b, c) { this.I.push(a, b, c); return this; }
  quad(a, b, c, d) { const u = a.map((q, i) => b[i] - q), w = a.map((q, i) => d[i] - q), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, i = [a, b, c, d].map(p => this.v(...p, n[0] / l, n[1] / l, n[2] / l)); this.tri(i[0], i[1], i[2]); return this.tri(i[0], i[2], i[3]); }
  box(x0, y0, z0, x1, y1, z1, top = true) { const p = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; this.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1)); this.quad(p(1, 0, 0), p(0, 0, 0), p(0, 1, 0), p(1, 1, 0)); this.quad(p(1, 0, 1), p(1, 0, 0), p(1, 1, 0), p(1, 1, 1)); this.quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0)); if (top) this.quad(p(0, 1, 1), p(1, 1, 1), p(1, 1, 0), p(0, 1, 0)); return this; }
  // A round bar from a to b, radius r (r1 at b), n sides.
  bar(a, b, r, n = 6, r1 = r, cap = false) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map(q => q / l), u = Math.abs(t[1]) < 0.9 ? [t[2], 0, -t[0]] : [1, 0, 0], m = Math.hypot(...u), U = u.map(q => q / m), V = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]], A = [], B = [];
    for (let i = 0; i <= n; i++) { const c = Math.cos(i / n * 6.283185), s = Math.sin(i / n * 6.283185), o = [0, 1, 2].map(j => U[j] * c + V[j] * s); A.push(this.v(a[0] + o[0] * r, a[1] + o[1] * r, a[2] + o[2] * r, ...o)); B.push(this.v(b[0] + o[0] * r1, b[1] + o[1] * r1, b[2] + o[2] * r1, ...o)); }
    for (let i = 0; i < n; i++) { this.tri(A[i], A[i + 1], B[i + 1]); this.tri(A[i], B[i + 1], B[i]); }
    if (cap) { const c0 = this.v(...b, ...t); for (let i = 0; i < n; i++) { const c = Math.cos(i / n * 6.283185), s = Math.sin(i / n * 6.283185), c2 = Math.cos((i + 1) / n * 6.283185), s2 = Math.sin((i + 1) / n * 6.283185); this.tri(c0, this.v(...b.map((q, j) => q + (U[j] * c + V[j] * s) * r1), ...t), this.v(...b.map((q, j) => q + (U[j] * c2 + V[j] * s2) * r1), ...t)); } }
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(this.C, 4)); g.setIndex(this.I); return g; }
}

const vert = (move, n) => /* glsl */`precision highp int; in vec3 position, normal; in vec4 aC; uniform highp sampler2D tAt; uniform vec4 uFrom, uTo; uniform float uZoom, uPix;${DRAW_ID}
flat out float vFade, vSeed, vCover; flat out int vSort; out vec3 vC, vL, vLN;
${move || 'void move(inout vec3 p, inout vec3 n, float t, float seed, int sort) {}'}
vec3 turned(vec3 v, float c, float s) { return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }
void main() {
  uint d = drawn(); int lod = int(d >> 20u) % ${n}, k = int(d & 0xFFFFFu) + gl_InstanceID; ivec2 q = ivec2((k & ${W / 2 - 1}) * 2, k >> ${Math.log2(W / 2)});
  vec4 a = texelFetch(tAt, q, 0), b = texelFetch(tAt, q + ivec2(1, 0), 0); int sort = int(aC.a + 0.5);
  vec3 p = position * b.z, n = normal; float dist = distance(a.xyz, uCam) * uZoom; vCover = 1.0;
  if (sort == 15) { float w = 0.30 * b.z, px = dist * uPix; if (px > w) { p.x *= px / w; vCover = w / px; } }
  vec3 p0 = p, n0 = n; move(p, n, uTime, b.w, sort); move(p0, n0, uPrevTime, b.w, sort);
  p.x += b.x * p.y; p.z += b.y * p.y; p0.x += b.x * p0.y; p0.z += b.y * p0.y; float c = cos(a.w), s = sin(a.w);
  vC = aC.rgb; vL = position; vLN = normal; vSort = sort; vSeed = b.w; vFade = 1.0;
  emit(a.xyz + turned(p, c, s), a.xyz + turned(p0, c, s), turned(n, c, s));
#ifndef SHADOW
  float f = uTo[lod], t1 = smoothstep(f * 0.92, f * 1.08, dist), t0 = lod == 0 ? 1.0 : smoothstep(uFrom[lod] * 0.92, uFrom[lod] * 1.08, dist);
  if (t1 > 0.0) vFade = -t1; else if (t0 < 1.0) vFade = t0;
  if (t1 >= 1.0 || t0 <= 0.0) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
#endif
}`;
const CUT = (o) => `float n0 = ign(gl_FragCoord.xy, ${o}); if (vFade >= 0.0 ? n0 > vFade : n0 < -vFade) discard; if (vCover < 1.0 && ign(gl_FragCoord.yx + 17.0, ${o}) > vCover) discard;`;
const HEAD = 'flat in float vFade, vSeed, vCover; flat in int vSort; in vec3 vC, vL, vLN;\n';
const frag = surface => `${HEAD}${surface || 'void surface(inout vec3 c, inout vec3 n, inout float rough, inout float ao) {}'}
void main() { ${CUT('uFrameNo')} vec3 c = vC, n = normalize(gl_FrontFacing ? vN : -vN); float rough = 0.8, ao = 1.0; surface(c, n, rough, ao); writeG(c, n, rough, 0.0, 0.0, 0.0, ao); }`;
const SHADOW = `${HEAD}out vec4 o;\nvoid main() { if (vCover < 1.0 && ign(gl_FragCoord.xy, 0.0) > vCover) discard; o = vec4(1.0); }`;

export class Field {
  // lods: [{ shape, to }] from near to far, to: metres (as if seen with a lens of 50 degrees) up to which each is drawn; cast: the number of the one that throws shade.
  // Or several kinds of thing at once: kinds: [[near shape, far shape], …] and to: [metres, metres]; a copy then says its kind.
  // copies: [{ x, z, yaw, lx, lz, size, seed, lift, kind }]; cells: [[first, how many, kind]] over them. lift: metres above the ground. shade: up to how far shadows are thrown.
  constructor(engine, { name, lods, kinds = [lods.map(l => l.shape)], to: ends = lods.map(l => l.to), copies, cells, surface, move, cast = 1, shade = 60, moves = false, side = THREE.DoubleSide, ground }) {
    Object.assign(this, { engine, name, shade, moves, ends, copies, ground: ground ?? ((x, z) => globalThis.sf.groundAt(x, z)) });
    const P = [], N = [], C = [], I = [], start = [], count = [];
    for (const shape of kinds.flat()) { const v = P.length / 3; start.push(I.length); count.push(shape.I.length); for (const x of shape.P) P.push(x); for (const x of shape.N) N.push(x); for (const x of shape.C) C.push(x); for (const i of shape.I) I.push(i + v); }
    const geo = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['aC', C, 4]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); geo.setIndex(new THREE.Uint32BufferAttribute(I, 1));
    const rows = Math.max(1, Math.ceil(copies.length / (W / 2))), A = this.A = new Float32Array(W * rows * 4);
    copies.forEach((c, i) => A.set([c.x, 0, c.z, c.yaw ?? 0, c.lx ?? 0, c.lz ?? 0, c.size ?? 1, c.seed ?? 0], i * 8));
    this.tex = dataTexture(A, W, rows, THREE.RGBAFormat, THREE.FloatType);
    this.cells = cells.map(([a, n, kind = 0]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = a; i < a + n; i++) { const c = copies[i]; x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); z0 = Math.min(z0, c.z); z1 = Math.max(z1, c.z); } const x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { a, n, kind, x, z, y: 0, r: Math.hypot(x1 - x0, z1 - z0) / 2 + 2, sheet: undefined }; });
    const to = [0, 1, 2, 3].map(i => ends[i] ?? 0); this.u = { uTo: { value: new THREE.Vector4(...to) }, uFrom: { value: new THREE.Vector4(0, ...to.slice(0, 3)) }, uZoom: { value: 1 }, uPix: { value: 0.001 }, tAt: { value: this.tex }, tList: { value: null } };
    const mat = this.mat = gMaterial({ name, vert: vert(move, ends.length), frag: frag(surface), shadowFrag: SHADOW, side, uniforms: this.u }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader;
    const group = (scene, m, nm) => { const g = new Group(engine, scene, geo, m, { start, count }, { name: nm }); g.moves = moves; return g; };
    this.view = group(engine.opaque, mat.main, name); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, `${name}-shadow${i}`)); this.cast = cast; this.next = 0;
    // in the page only once its program is built, so that nothing halts for it
    this.ready = Promise.resolve(compiled(engine.r, mat.main, mat.shadow)).catch(() => {}).then(() => { (engine.sets ??= []).push(this); return this; });
  }
  // Heights of a cell's copies from the ground as it is drawn now.
  seat(c) {
    const S = globalThis.sf?.sheets; c.sheet = S?.of?.(c.x, c.z) ?? null; let y = 0;
    for (let i = c.a; i < c.a + c.n; i++) { const q = this.copies[i], h = this.ground(q.x, q.z) + (q.lift ?? 0); this.A[i * 8 + 1] = h; y += h; } c.y = y / c.n;
  }
  main() {
    const E = this.engine, cam = E.camera, eye = cam.position, P5 = cam.projectionMatrix.elements[5], zoom = 2.1445 / P5, u = this.u; u.uZoom.value = zoom; u.uPix.value = 2 / (P5 * E.h);
    const S = globalThis.sf?.sheets; for (let k = 0, did = 0; k < Math.min(96, this.cells.length) && did < 8; k++) { const c = this.cells[this.next = (this.next + 1) % this.cells.length]; if (c.sheet === undefined || Math.hypot(c.x - eye.x, c.z - eye.z) < 900 && (S?.of?.(c.x, c.z) ?? null) !== c.sheet) { this.seat(c); this.tex.needsUpdate = true; did++; } } // a few cells a frame, so that nothing halts
    const V = this.view, L = this.ends.length, far = this.ends.at(-1) * 1.08; aim(cam); V.spans(true); const seen = this.seen ??= []; seen.length = 0;
    for (const c of this.cells) { if (c.sheet === undefined) continue; const d = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z); if ((d - c.r) * zoom > far || sees(c.x, c.y + 0.5, c.z, c.r + 1) < 0) continue; seen.push(c, d); }
    for (let l = 0; l < L; l++) { const lo = (this.ends[l - 1] ?? 0) * 0.92, hi = this.ends[l] * 1.08; for (let i = 0; i < seen.length; i += 2) { const c = seen[i], d = seen[i + 1]; if ((d - c.r) * zoom <= hi && (d + c.r) * zoom >= lo) V.span(c.kind * L + l, c.a, c.n); } }
    V.spans(false);
  }
  shadow(cam) {
    const k = this.engine.shadows.cams.indexOf(cam); for (const g of this.casts) g.visible = false; const V = this.casts[k]; if (!V || cam.right - cam.left > 330) return;
    const eye = this.engine.camera.position; aim(cam); V.spans(true); for (const c of this.cells) if (c.sheet !== undefined && Math.hypot(c.x - eye.x, c.z - eye.z) - c.r < this.shade && sees(c.x, c.y + 0.5, c.z, c.r + 1) >= 0) V.span(c.kind * this.ends.length + this.cast, c.a, c.n); V.spans(false);
  }
}
// Sorts copies into cells of a square grid and gives [first, how many] for each: copies come back in that order.
export function celled(copies, size = 10) {
  const m = new Map(); for (const c of copies) { const k = `${Math.floor(c.x / size)},${Math.floor(c.z / size)},${c.kind ?? 0}`; (m.get(k) ?? m.set(k, []).get(k)).push(c); }
  const out = [], cells = []; const at = k => k.split(',').map(Number); for (const [, l] of [...m].sort(([a], [b]) => at(a)[2] - at(b)[2] || at(a)[1] - at(b)[1] || at(a)[0] - at(b)[0])) { cells.push([out.length, l.length, l[0].kind ?? 0]); out.push(...l); } return { copies: out, cells };
}
export { hash } from './hash.js';
