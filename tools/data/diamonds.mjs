// Ball fields: where home plate is and which way the field opens. The infield stands out on the aerial photograph by its earth (or red carpet) and its shape; the outline of the field helps to tell the direction.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { WORK } from './lib.mjs'; import { sheetAt } from '../../src/world/sheets.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, pics = new Map(), name = s => typeof s === 'string' ? s : s?.id ?? s?.name ?? null;
const picture = sheet => { if (!pics.has(sheet)) { const f = path.join(WORK, 'raster', `naip_${sheet}`); pics.set(sheet, fs.existsSync(f + '.png') ? { ...JSON.parse(fs.readFileSync(f + '.json', 'utf8')), file: f + '.png' } : null); } return pics.get(sheet); };

// The part of the photograph around a place, joined from the sheets it touches: { x0, z0, res, W, H, rgb }
export async function around(x, z, r, res = 0.4) {
  const W = Math.ceil(2 * r / res), H = W, x0 = x - r, z0 = z - r, rgb = new Uint8Array(W * H * 3), seen = new Set();
  for (const [a, b] of [[x, z], [x - r, z - r], [x + r, z - r], [x - r, z + r], [x + r, z + r]]) {
    const s = name(sheetAt(a, b)); if (!s || seen.has(s)) continue; seen.add(s); const P = picture(s); if (!P) continue;
    const i0 = Math.max(0, Math.floor((x0 - P.x0) / P.res)), k0 = Math.max(0, Math.floor((z0 - P.z0) / P.res)), i1 = Math.min(P.W, Math.ceil((x0 + 2 * r - P.x0) / P.res)), k1 = Math.min(P.H, Math.ceil((z0 + 2 * r - P.z0) / P.res)), w = i1 - i0, h = k1 - k0; if (w < 2 || h < 2) continue;
    const { data, info } = await sharp(P.file, { limitInputPixels: false }).extract({ left: i0, top: k0, width: w, height: h }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), c = info.channels;
    for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const pi = Math.floor((x0 + (i + 0.5) * res - P.x0) / P.res) - i0, pk = Math.floor((z0 + (k + 0.5) * res - P.z0) / P.res) - k0; if (pi < 0 || pk < 0 || pi >= w || pk >= h) continue; const o = (k * W + i) * 3, q = (pk * w + pi) * c; if (rgb[o] + rgb[o + 1] + rgb[o + 2]) continue; rgb[o] = data[q]; rgb[o + 1] = data[q + 1]; rgb[o + 2] = data[q + 2]; }
  }
  return { x0, z0, res, W, H, rgb };
}
export const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const areaOf = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

// How much a colour looks like the earth or the red carpet of an infield: redder than green. The photographs are bluish, and grass has much more green than red in them.
const earth = (r, g, b) => clamp(((r - g) * 3 / (r + g + b + 1) + 0.05) / 0.17);
export const BASES = [18.29, 21.34, 24.38, 27.43]; // 60, 70, 80 and 90 feet between the bases
const S = 0.8, TURNS = 24, shapes = new Map();
// What a field looks like from above, seen from home plate, as steps of S: earth, grass around it, outfield, and what lies behind the plate.
function shape(k, B, fine = 0) {
  const key = `${k}|${B}|${fine}`; if (shapes.has(key)) return shapes.get(key);
  const t = (k * 360 / TURNS + fine) * Math.PI / 180, c = Math.cos(t), d = Math.sin(t), p = B * 0.672, a = B * 1.03, e = B / Math.SQRT2, o = [[], [], [], []], st = 1.9;
  for (let u = -18; u < 62; u += st) for (let v = -48; v <= 48; v += st) {
    const r = Math.hypot(u - p, v), side = Math.abs(v), put = q => o[q].push(Math.round((u * c - v * d) / S), Math.round((u * d + v * c) / S));
    if (side <= u + 1.5 && r < a * 0.96 && Math.abs(u - e) + side > e * 0.85) put(0); else if (side <= u && r > a * 1.1 && r < a * 1.55 || side > u + 7 && u > 6 && r < a * 1.45) put(1);
    if (side <= u && r > a * 1.05 && Math.hypot(u, v) < 60) put(2); if (u < -6 && side < 12) put(3);
  }
  shapes.set(key, o.map(q => Int16Array.from(q))); return shapes.get(key);
}
// All fields inside one outline: [{ x, z (home plate), turn (towards the middle of the outfield), bases, earth (how clearly the infield stands out, 0 to 1), open, back, score }], the clearest first.
export async function diamonds(ring) {
  const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), P = await around((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0) / 2 + 62, S), n = P.W * P.H, raw = new Float32Array(n), e = new Float32Array(n), m = new Uint8Array(n);
  for (let o = 0; o < n; o++) raw[o] = earth(P.rgb[o * 3], P.rgb[o * 3 + 1], P.rgb[o * 3 + 2]);
  for (let k = 1; k < P.H - 1; k++) for (let i = 1; i < P.W - 1; i++) { let s = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) s += raw[(k + b) * P.W + i + a]; e[k * P.W + i] = s / 9; }
  for (let k = 0; k < P.H; k++) for (let i = 0; i < P.W; i++) m[k * P.W + i] = inside(ring, P.x0 + (i + 0.5) * S, P.z0 + (k + 0.5) * S) ? 1 : 0;
  const mean = (map, q, i, k) => { let s = 0; for (let j = 0; j < q.length; j += 2) s += map[(k + q[j + 1]) * P.W + i + q[j]]; return s / (q.length / 2); };
  const rate = (i, k, q) => { const a = mean(e, q[0], i, k), g = mean(e, q[1], i, k), open = mean(m, q[2], i, k), back = 1 - mean(m, q[3], i, k); return { earth: a - g, open, back, score: a - g + 0.22 * open + 0.12 * back }; };
  const B = areaOf(ring) < 3000 ? BASES.slice(0, 3) : BASES, list = [], edge = Math.ceil(63 / S), i0 = Math.max(edge, Math.floor((x0 - 7 - P.x0) / S)), i1 = Math.min(P.W - edge, Math.ceil((x1 + 7 - P.x0) / S)), k0 = Math.max(edge, Math.floor((z0 - 7 - P.z0) / S)), k1 = Math.min(P.H - edge, Math.ceil((z1 + 7 - P.z0) / S));
  for (const b of B) for (let t = 0; t < TURNS; t++) { const q = shape(t, b); for (let k = k0; k < k1; k += 3) for (let i = i0; i < i1; i += 3) { const s = rate(i, k, q); if (s.score > 0.3) list.push({ i, k, t, b, ...s }); } }
  list.sort((p, q) => q.score - p.score); const out = [], mid = c => { const t = c.t * 2 * Math.PI / TURNS; return [c.i * S + Math.cos(t) * c.b * 0.7, c.k * S + Math.sin(t) * c.b * 0.7]; };
  for (const c of list) { if (out.length > 5) break; const q = mid(c); if (out.some(o => Math.hypot(o.m[0] - q[0], o.m[1] - q[1]) < 34)) continue; out.push({ ...c, m: q }); }
  return out.map(c => { let g = { ...c, f: 0 }; for (const b of B) for (let f = -10; f <= 10; f += 5) { const q = shape(c.t, b, f); for (let k = Math.max(edge, c.k - 4); k <= Math.min(P.H - edge, c.k + 4); k++) for (let i = Math.max(edge, c.i - 4); i <= Math.min(P.W - edge, c.i + 4); i++) { const s = rate(i, k, q); if (s.score > g.score) g = { i, k, t: c.t, f, b, ...s }; } }
    return { x: P.x0 + (g.i + 0.5) * S, z: P.z0 + (g.k + 0.5) * S, turn: (g.t * 360 / TURNS + g.f) * Math.PI / 180, bases: g.b, earth: g.earth, open: g.open, back: g.back, score: g.score }; }).sort((p, q) => q.score - p.score);
}
