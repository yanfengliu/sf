import * as THREE from 'three';
import { ISLAND, SCRUB } from './data.js';
import { survey } from './island.ground.js';

// Alcatraz itself: its ground and what grows on it, as numbers. How they look: island.mat.js.
const { n: N, x0: X0, z0: Z0, cx: CX, cz: CZ, cw: CW, ch: CH } = ISLAND;
export async function loadIsland() {
  const [o, img] = await Promise.all([survey(), fetch(new URL('./alcatraz.webp', import.meta.url)).then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))]), { H } = o;
  const at = (x, z) => { const fx = Math.max(0, Math.min(N - 1.001, x - X0)), fz = Math.max(0, Math.min(N - 1.001, z - Z0)), i = fx | 0, j = fz | 0, a = fx - i, c = fz - j, k = j * N + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - c) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * c; };
  return { ...o, at, img };
}
export const terrain = (ctx, { mesh, px, img }, tile) => ctx.special('island', 'alcatraz ground', { mesh, px, img }, { tile });

// ---- scrub and trees: lumpy crowns, one instance each ----
const ico = d => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position.array, m = new Map(), P = [], I = []; for (let i = 0; i < p.length; i += 3) { const k = [p[i], p[i + 1], p[i + 2]].map(v => v.toFixed(3)).join(); let j = m.get(k); if (j === undefined) { j = P.length / 3; m.set(k, j); P.push(p[i], p[i + 1], p[i + 2]); } I.push(j); } return { P: new Float32Array(P), I: Uint16Array.from(I) }; };
const pack = a => (Math.round(a[0]) | (Math.round(a[1]) << 8) | (Math.round(a[2]) << 16) | (255 << 24)) >>> 0;
// puffs: [x, y, z, r, squash, seed, [r, g, b]]
function crowns(ctx, name, puffs, detail, tile, opt) { const n = puffs.length, P = new Float32Array(n * 4), Q = new Float32Array(n * 4), C = new Uint32Array(n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; puffs.forEach((p, i) => { P.set([p[0], p[1], p[2], p[3]], i * 4); Q.set([p[4], p[5], 0, 0], i * 4); C[i] = pack(p[6]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - p[3] * 1.4); hi[k] = Math.max(hi[k], p[k] + p[3] * 1.4); } });
  ctx.special('scrub', name, { base: ico(detail), P, Q, C: new Uint8Array(C.buffer), ball: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2] }, { tile, ...opt }); }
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
