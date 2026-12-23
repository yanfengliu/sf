import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { LMSUN, sunU } from './material.js';
import { ISLAND, SCRUB } from './data.js';

// Alcatraz itself: an adaptive mesh over the 1 m survey, shaded with a 1 m normal map, the aerial photograph on level ground and procedural rock on the cliffs.
const { n: N, x0: X0, z0: Z0, cx: CX, cz: CZ, cw: CW, ch: CH } = ISLAND;
export async function loadIsland() {
  const [raw, img] = await Promise.all([fetch(new URL('./alcatraz.bin', import.meta.url)).then(r => new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), fetch(new URL('./alcatraz.webp', import.meta.url)).then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))]);
  const b = new Uint8Array(raw), M = N * N, q = new Uint16Array(M), H = new Float32Array(M); for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const z = b[k] | (b[M + k] << 8), d = (z >> 1) ^ -(z & 1); let p; if (i && j) { const a = q[k - 1], c = q[k - N], e = q[k - N - 1], g = a + c - e, lo = a < c ? a : c, hi = a < c ? c : a; p = g < lo ? lo : g > hi ? hi : g; } else p = i ? q[k - 1] : j ? q[k - N] : 0; q[k] = p + d; H[k] = q[k] * ISLAND.step + ISLAND.base; }
  const at = (x, z) => { const fx = Math.max(0, Math.min(N - 1.001, x - X0)), fz = Math.max(0, Math.min(N - 1.001, z - Z0)), i = fx | 0, j = fz | 0, a = fx - i, c = fz - j, o = j * N + i; return (H[o] * (1 - a) + H[o + 1] * a) * (1 - c) + (H[o + N] * (1 - a) + H[o + N + 1] * a) * c; };
  return { H, at, bits: b.subarray(2 * M), img };
}
const VERT = /* glsl */`in vec3 position; void main() { emit(position, position, vec3(0.0, 1.0, 0.0)); }`;
const FRAG = /* glsl */`
uniform sampler2D tCol, tNrm; uniform vec4 uGrid, uPic; uniform float uTile; ${LMSUN}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
float ridge(float n) { return 1.0 - abs(2.0 * n - 1.0); }
// Relief of broken sandstone, in metres: steep joints, blocks, chips. w fades each scale as it falls below a pixel.
float rockH(vec3 p, vec3 w) { p.y += p.x * 0.16 - p.z * 0.09; return -1.5 * w.x * pow(ridge(vnoise3(p * vec3(0.15, 0.085, 0.15))), 4.0) - 0.9 * w.y * pow(ridge(vnoise3(p * vec3(0.46, 0.38, 0.46) + 4.0)), 2.5) + 0.7 * w.y * vnoise3(p * vec3(0.6, 0.85, 0.6) + 17.0) + 0.36 * w.z * vnoise3(p * vec3(1.6, 1.9, 1.6) + 9.0); }
vec3 slopeOf(vec3 p, float s) { const vec2 k = vec2(1.0, -1.0); return k.xyy * vnoise3(p * s + k.xyy * 0.35) + k.yyx * vnoise3(p * s + k.yyx * 0.35) + k.yxy * vnoise3(p * s + k.yxy * 0.35) + k.xxx * vnoise3(p * s + k.xxx * 0.35); }
void main() {
  vec4 t = texture(tNrm, (vWorld.xz - uGrid.xy + 0.5) / uGrid.z, uMipBias); vec2 g = t.xy * 2.0 - 1.0; vec3 N = normalize(vec3(g.x, sqrt(max(0.02, 1.0 - dot(g, g))), g.y)); float ao = t.z, px = max(length(dFdx(vWorld)), length(dFdy(vWorld))) * 0.7, h = vWorld.y, steep = 1.0 - N.y;
  vec3 a = texture(tCol, (vWorld.xz - uPic.xy) / uPic.zw, uMipBias).rgb, q = vWorld; float la = lum(a), green = smoothstep(-0.002, 0.022, a.g - max(a.r, a.b)) * smoothstep(0.36, 0.2, la); vec3 w = vec3(sat(2.0 - px * 0.25), sat(1.6 - px * 0.55), sat(1.4 - px * 1.2));
  float n1 = vnoise3(q * 0.10), n2 = vnoise3(q * 0.33 + 7.0), n3 = mix(0.5, vnoise3(q * vec3(1.05, 0.7, 1.05) + 3.0), w.z), run = vnoise3(q * vec3(0.5, 0.045, 0.5) + 11.0), cl = smoothstep(0.12, 0.34, steep + (n3 - 0.5) * 0.10), rh = 0.0; vec3 rock = vec3(0.0), b = vec3(0.0);
  if (cl > 0.001) { // Franciscan sandstone: brown and fractured, whitened by birds on the exposed side, black where the tide reaches
    rh = rockH(q, w); const vec2 k = vec2(1.0, -1.0); const float e = 0.28; b = (k.xyy * rockH(q + k.xyy * e, w) + k.yyx * rockH(q + k.yyx * e, w) + k.yxy * rockH(q + k.yxy * e, w) + k.xxx * rockH(q + k.xxx * e, w)) / (4.0 * e);
    float deep = smoothstep(0.05, -1.15, rh); rock = mix(lin(vec3(0.335, 0.275, 0.21)), lin(vec3(0.56, 0.485, 0.385)), sat(n1 * 0.7 + n3 * 0.55 - 0.18)); rock = mix(rock, lin(vec3(0.46, 0.33, 0.21)), 0.5 * smoothstep(0.55, 0.8, n2)); 
    float lime = sat((la - 0.23) * 2.2 + (run - 0.52) * 2.0 + (n2 - 0.5) * 0.9 + (n3 - 0.5) * 0.6) * smoothstep(4.0, 10.0, h + (n1 - 0.5) * 7.0) * (1.0 - 0.75 * deep); rock = mix(rock, lin(vec3(0.72, 0.69, 0.63)) * (0.75 + 0.4 * n3), lime * 0.86); rock = mix(rock, lin(vec3(0.27, 0.29, 0.18)) * (0.6 + 0.8 * n3), green * 0.9); rock *= mix(1.0, 0.34, deep); ao *= mix(1.0, 0.45, deep); }
  float v2 = mix(0.5, vnoise3(q * 0.85 + 21.0), sat(1.5 - px * 0.7)), rough = smoothstep(0.34, 0.15, la) * smoothstep(0.30, 0.62, vnoise3(q * 0.27 + 31.0) * 0.6 + v2 * 0.45); green = max(green, rough * 0.8); vec3 soil = a * vec3(0.70, 0.725, 0.655) * (1.0 + (n3 - 0.5) * 0.3 + (n2 - 0.5) * 0.2); soil = mix(soil, mix(a * 0.62, lin(vec3(0.235, 0.265, 0.155)), 0.55) * (0.5 + 1.0 * v2), green); vec3 c = mix(soil, rock, cl);
  float wet = smoothstep(3.2, 1.4, h + (n2 - 0.5) * 2.4 + (n1 - 0.5) * 1.6); c = mix(c, lin(vec3(0.15, 0.135, 0.105)) * (0.6 + 0.8 * n3), wet * 0.93);
  vec3 d = slopeOf(q, 0.8) * 0.5 * sat(1.5 - px * 0.6) * green + slopeOf(q + 9.0, 3.1) * 0.16 * sat(1.3 - px * 2.6); b = b * 0.85 * cl + d; N = normalize(N - (b - N * dot(b, N)));
  writeG(c, N, mix(0.94, 0.45, wet), 0.0, ${FLAG.GLASS}.0, lmSun(int(uTile + 0.5), vWorld, N, uSunDir), ao);
}`;
function terrain(ctx, L, tile) {
  const { H, bits } = L, on = k => bits[k >> 3] & (1 << (k & 7)), id = new Int32Array(N * N).fill(-1), P = [], I = [], T = N - 1; const vert = (x, y) => { const k = y * N + x; let i = id[k]; if (i < 0) { i = id[k] = P.length / 3; P.push(X0 + x, H[k], Z0 + y); } return i; };
  const walk = (ax, ay, bx, by, cx, cy) => { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && on(my * N + mx)) { walk(cx, cy, ax, ay, mx, my); walk(bx, by, cx, cy, mx, my); } else if (Math.max(H[ay * N + ax], H[by * N + bx], H[cy * N + cx]) > -1.2) I.push(vert(ax, ay), vert(bx, by), vert(cx, cy)); }; walk(0, 0, T, T, T, 0); walk(T, T, 0, 0, 0, T);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I.length && P.length / 3 < 65536 ? new THREE.BufferAttribute(Uint16Array.from(I), 1) : I); g.computeBoundingSphere();
  { const p = g.attributes.position.array, a = I[0] * 3, b = I[1] * 3, c = I[2] * 3, ny = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2]); if (ny < 0) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) { const s = x[i]; x[i] = x[i + 1]; x[i + 1] = s; } } }
  // Normals and a wide concavity term from the full survey grid.
  const px = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, l = H[j * N + Math.max(0, i - 1)], r = H[j * N + Math.min(T, i + 1)], u = H[Math.max(0, j - 1) * N + i], d = H[Math.min(T, j + 1) * N + i], nx = (l - r) / 2, nz = (u - d) / 2, q = 1 / Math.hypot(nx, 1, nz); let m = 0; for (const [a, b] of RING) { const y = Math.max(0, Math.min(T, j + b)), x = Math.max(0, Math.min(T, i + a)); m += Math.max(0, H[y * N + x] - H[k] - 0.4) / Math.hypot(a, b); } px[k * 4] = Math.round((nx * q * 0.5 + 0.5) * 255); px[k * 4 + 1] = Math.round((nz * q * 0.5 + 0.5) * 255); px[k * 4 + 2] = Math.round(255 * Math.max(0.35, 1 - m * 0.095)); px[k * 4 + 3] = 255; }
  const tn = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tn.generateMipmaps = true; tn.minFilter = THREE.LinearMipmapLinearFilter; tn.magFilter = THREE.LinearFilter; tn.anisotropy = 8; tn.needsUpdate = true; const tc = new THREE.Texture(L.img); tc.colorSpace = THREE.SRGBColorSpace; tc.flipY = false; tc.generateMipmaps = true; tc.minFilter = THREE.LinearMipmapLinearFilter; tc.anisotropy = 16; tc.needsUpdate = true;
  const mat = gMaterial({ name: 'landmark-island', vert: VERT, frag: FRAG, uniforms: { tCol: { value: tc }, tNrm: { value: tn }, uGrid: { value: new THREE.Vector4(X0, Z0, N, 0) }, uPic: { value: new THREE.Vector4(CX, CZ, CW, CH) }, uTile: { value: tile }, ...sunU }, shadowSide: THREE.DoubleSide }); ctx.put('alcatraz ground', g, { tile, mat });
}
const RING = []; for (const r of [2, 5]) for (let i = 0; i < 6; i++) RING.push([Math.round(r * Math.cos(i * Math.PI / 3 + r)), Math.round(r * Math.sin(i * Math.PI / 3 + r))]);

// ---- scrub and trees: lumpy crowns, one instance each ----
const LEAF_V = /* glsl */`
in vec3 position; in vec4 iP, iQ, iC;
#ifndef SHADOW
out vec3 vL; flat out vec4 vC; flat out vec3 vQ;
#endif
void main() {
  float s = iQ.y * 61.0; vec3 n = normalize(position); float d = 1.0 + (vnoise3(n * 1.7 + s) - 0.5) * 0.75 + (vnoise3(n * 4.1 + s) - 0.5) * 0.42; vec3 l = n * d; float c = cos(s), k = sin(s); vec3 w = iP.xyz + vec3(l.x * c + l.z * k, l.y * iQ.x, l.z * c - l.x * k) * iP.w; vec3 m = normalize(vec3(n.x * c + n.z * k, n.y / max(iQ.x, 0.35), n.z * c - n.x * k));
#ifndef SHADOW
  vL = l; vC = iC; vQ = vec3(iP.w, iQ.z, s);
#endif
  emit(w, w, m); }`;
const LEAF_F = /* glsl */`
in vec3 vL; flat in vec4 vC; flat in vec3 vQ; uniform float uTile; ${LMSUN}
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void main() {
  vec3 N = normalize(vN), V = normalize(uCam - vWorld); float px = max(length(dFdx(vWorld)), length(dFdy(vWorld))), f1 = sat(1.5 - px * 0.9), f2 = sat(1.4 - px * 2.4), a = vnoise3(vWorld * 1.15 + vQ.z), b = vnoise3(vWorld * 3.3 + vQ.z), e = vnoise3(vWorld * 8.0);
  if (dot(N, V) < (0.16 + 0.5 * b * f2) * f1 * 0.62 * step(0.35, e + (1.0 - f2))) discard;
  const vec2 k = vec2(1.0, -1.0); vec3 g = (k.xyy * vnoise3(vWorld * 1.15 + vQ.z + k.xyy * 0.4) + k.yyx * vnoise3(vWorld * 1.15 + vQ.z + k.yyx * 0.4) + k.yxy * vnoise3(vWorld * 1.15 + vQ.z + k.yxy * 0.4) + k.xxx * vnoise3(vWorld * 1.15 + vQ.z + k.xxx * 0.4)) * f1 + (k.xyy * vnoise3(vWorld * 3.3 + vQ.z + k.xyy * 0.4) + k.yyx * vnoise3(vWorld * 3.3 + vQ.z + k.yyx * 0.4) + k.yxy * vnoise3(vWorld * 3.3 + vQ.z + k.yxy * 0.4) + k.xxx * vnoise3(vWorld * 3.3 + vQ.z + k.xxx * 0.4)) * f2; N = normalize(N - g * 0.55);
  float deep = mix(0.62, (0.35 + 0.95 * smoothstep(0.25, 0.72, a * 0.55 + b * 0.45)), f1) * (0.62 + 0.38 * smoothstep(-0.5, 0.7, vL.y)); vec3 c = lin(vC.rgb) * (0.72 + 0.7 * mix(0.5, b, f2)) * vec3(1.0 + 0.12 * (a - 0.5), 1.0, 1.0 - 0.2 * (a - 0.5)); writeG(max(c, vec3(0.008)) * mix(1.0, deep, 0.55), N, 0.86, 0.0, ${FLAG.GLASS}.0, lmSun(int(uTile + 0.5), vWorld, N, uSunDir) * mix(1.0, deep, 0.6), deep);
}`;
const ico = d => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position.array, m = new Map(), P = [], I = []; for (let i = 0; i < p.length; i += 3) { const k = [p[i], p[i + 1], p[i + 2]].map(v => v.toFixed(3)).join(); let j = m.get(k); if (j === undefined) { j = P.length / 3; m.set(k, j); P.push(p[i], p[i + 1], p[i + 2]); } I.push(j); } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); o.setIndex(I); return o; };
const pack = a => (Math.round(a[0]) | (Math.round(a[1]) << 8) | (Math.round(a[2]) << 16) | (255 << 24)) >>> 0;
// puffs: [x, y, z, r, squash, seed, [r, g, b]]
function crowns(ctx, name, puffs, detail, tile, opt) { const base = ico(detail), n = puffs.length, P = new Float32Array(n * 4), Q = new Float32Array(n * 4), C = new Uint32Array(n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; puffs.forEach((p, i) => { P.set([p[0], p[1], p[2], p[3]], i * 4); Q.set([p[4], p[5], 0, 0], i * 4); C[i] = pack(p[6]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - p[3] * 1.4); hi[k] = Math.max(hi[k], p[k] + p[3] * 1.4); } });
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Uint8Array(C.buffer), 4, true)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
  const mat = gMaterial({ name: 'landmark-scrub', vert: LEAF_V, frag: LEAF_F, uniforms: { uTile: { value: tile }, ...sunU }, shadowSide: THREE.DoubleSide }); return ctx.put(name, g, { tile, mat, ...opt }); }
const rand = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// x, z, crown radius, height, kind (c cypress: flat-topped tiers; e eucalyptus: tall, open; b broad bush)
const TREES = [[-366, -2863, 6.4, 10.5, 'c'], [-358.5, -2858, 5.2, 9.5, 'c'], [-354.5, -2851.5, 6.4, 11, 'c'], [-346.5, -2850, 4.2, 8, 'c'], [-319.5, -2859.5, 7.5, 14, 'e'], [-314, -2855, 5, 10, 'e'], [-291.5, -2817.5, 5.4, 9, 'c'], [-297, -2822, 4.2, 7, 'b'], [-205.5, -2670, 5.4, 6.5, 'c'],
  [-160, -2745, 5.6, 8.5, 'c'], [-154, -2738, 6.2, 10.5, 'c'], [-147, -2742, 5.0, 9, 'e'], [-141, -2734, 4.6, 7.5, 'b'], [-164, -2751, 4.4, 7, 'b'], [-129, -2714, 5.6, 9.5, 'c'], [-119, -2711, 5.2, 10, 'e'], [-133, -2700, 5, 8.5, 'c'], [-124, -2694, 5, 9, 'e'], [-116, -2701, 4.6, 8, 'e'], [-127, -2686, 4.4, 7, 'b'], [-111, -2690, 3.8, 6, 'b'], [-391, -2902, 4.6, 6.5, 'b'], [-383, -2899, 4.2, 6, 'b'], [-190.5, -2759.5, 3.6, 6.5, 'c'], [-248, -2870, 3.6, 5, 'b'], [-229, -2852, 3.2, 4.5, 'b']];
export function plants(ctx, L, tile, G) {
  const r = rand(9), low = [], big = [], tiny = []; for (let i = 0; i < SCRUB.length; i += 6) { const x = CX + SCRUB[i] / 10, z = CZ + SCRUB[i + 1] / 10, s = SCRUB[i + 2] / 10, y = L.at(x, z), c = [SCRUB[i + 3], SCRUB[i + 4], SCRUB[i + 5]].map(v => v * 0.78 + 2), q = 0.62 + 0.3 * r(), e = s * (0.95 + 0.3 * r()); (s > 1.45 ? big : s > 0.85 ? low : tiny).push([x, y + e * q * 0.45, z, e, q, r(), c]); }
  const tint = { c: [46, 55, 33], e: [68, 74, 50], b: [55, 67, 36] }; G.use(0x5b4c3b, { sty: 13, rough: 0.95, seed: 3 });
  for (const [x, z, R, h, k] of TREES) { const y = L.at(x, z), n = Math.round((k === 'b' ? 9 : 15) * Math.min(1.5, R / 5)), c = tint[k], y0 = k === 'b' ? 0.12 : k === 'c' ? 0.3 : 0.26; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.4 + r() * 0.8, f = y0 + (1 - y0) * (0.12 + 0.82 * t), e = (f - 0.52) / 0.56, prof = k === 'c' ? (f < 0.8 ? 0.55 + 0.55 * f : 1.35 * (1.18 - f) + 0.45) : Math.sqrt(Math.max(0.06, 1 - e * e)), rad = R * prof * 0.72 * Math.sqrt(r() * 0.75 + 0.25), pr = R * (0.30 + 0.16 * r()) * (k === 'c' ? 1.05 : 1), v = 0.8 + 0.4 * r(); big.push([x + rad * Math.cos(a), y + h * f - pr * 0.35, z + rad * Math.sin(a), pr, k === 'c' ? 0.58 : 0.85, r(), c.map(q => q * v)]); if (k !== 'b' && i % 3 === 0) G.tube(x, y + h * f * 0.45, z, x + rad * 0.85 * Math.cos(a), y + h * f - pr * 0.4, z + rad * 0.85 * Math.sin(a), 0.15, 0.05, 4); } G.tube(x, y - 0.6, z, x + (r() - 0.5) * 1.2, y + h * 0.62, z + (r() - 0.5) * 1.2, k === 'b' ? 0.18 : 0.4, 0.15, 6); }
  crowns(ctx, 'alcatraz trees', big, 1, tile, {}); crowns(ctx, 'alcatraz scrub', low, 0, tile, { until: 3.2 }); crowns(ctx, 'alcatraz scrub near', low, 1, tile, { feature: 0.25 }); crowns(ctx, 'alcatraz scrub small', tiny, 0, tile, { feature: 0.6 });
}
export { terrain };
