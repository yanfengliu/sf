// How light or dark each stretch of asphalt is, read from the corrected aerial photo and freed of cars, paint, tracks and tree shade.
// Output: public/world/tone.bin, one byte per cell of 2.5 m over the detailed area (128 = the average).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { OUT } from '../build/geo.mjs';
import { CLS, layout } from './layout.mjs';
import { EXT, clamp, dist } from './lib.mjs';

const log = () => {}, { cls } = layout({ log }); cls.edges(20); const J = JSON.parse(fs.readFileSync(path.join(OUT, 'streets.json'))), R = 2.5, W = (EXT[2] - EXT[0]) / R, H = (EXT[3] - EXT[1]) / R;
const { data, info } = await sharp(path.join(OUT, 'naip_hero.jpg')).removeAlpha().raw().toBuffer({ resolveWithObject: true }), k = info.width / (EXT[2] - EXT[0]), lin = Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
const at = (x, z) => { const i = Math.floor((x - EXT[0]) * k), j = Math.floor((z - EXT[1]) * k), o = (j * info.width + i) * 3, r = lin[data[o]], g = lin[data[o + 1]], b = lin[data[o + 2]]; return [0.2126 * r + 0.7152 * g + 0.0722 * b, (g * 2 - r - b) / (r + g + b + 0.02)]; };
// Sideways distance from the middle of Hyde Street, whose slabs are concrete and say nothing about the asphalt.
const med = J.median.map(p => [p[0], p[2]]).sort((a, b) => a[1] - b[1]), hyde = (x, z) => { let lo = 0, hi = med.length - 1; if (z < med[0][1] - 5 || z > med[hi][1] + 5) return 99; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (med[m][1] < z) lo = m; else hi = m; } const a = med[lo], b = med[hi], t = clamp((z - a[1]) / (b[1] - a[1] || 1), 0, 1); return Math.abs(x - a[0] - (b[0] - a[0]) * t) * 0.987; };
const S = 0.5, sw = Math.floor((EXT[2] - EXT[0]) / S), sh = Math.floor((EXT[3] - EXT[1]) / S), road = new Float32Array(sw * sh).fill(-1);
for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
  const x = EXT[0] + (i + 0.5) * S, z = EXT[1] + (j + 0.5) * S, o = Math.floor((z - EXT[1]) / 0.25) * cls.W + Math.floor((x - EXT[0]) / 0.25), c = cls.v[o], d = cls.d[o] * 0.25; if (c !== CLS.ROAD) continue; const [l, g] = at(x, z); if (g > 0.10) continue;
  const h = hyde(x, z); if (h < 8 ? h < 2.55 || h > 4.3 : d < 2.5) continue; road[j * sw + i] = l;
}
// One value per street block and per junction: shadows cover part of almost every block, so the sunlit upper part of the readings speaks for all of it.
const lines = J.streets.filter(w => w.name).map(w => ({ name: w.name, p: w.p })), cross = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], k = r[0] * q[1] - r[1] * q[0]; if (Math.abs(k) < 1e-9) return null; const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / k, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
const joints = []; for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) if (lines[i].name !== lines[j].name) for (let m = 1; m < lines[i].p.length; m++) for (let n = 1; n < lines[j].p.length; n++) { const q = cross(lines[i].p[m - 1], lines[i].p[m], lines[j].p[n - 1], lines[j].p[n]); if (q && !joints.some(o => dist(o, q) < 6)) joints.push(q); }
const seg = []; lines.forEach((l, i) => { for (let m = 1; m < l.p.length; m++) seg.push([l.p[m - 1], l.p[m], i]); });
const keyAt = (x, z) => { let jd = 1e9, jn = 0; joints.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); if (d < jd) { jd = d; jn = i; } }); if (jd < 9) return 'J' + jn; let best = 1e9, k = null; for (const [a, b, i] of seg) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L, 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(px - x, pz - z); if (d < best) { best = d; k = [i, px, pz]; } } if (best > 14) return null; const near = joints.map((q, i) => [Math.hypot(q[0] - k[1], q[1] - k[2]), i]).filter(q => q[0] < 260).sort((a, b) => a[0] - b[0]).slice(0, 2).map(q => q[1]).sort((a, b) => a - b); return lines[k[0]].name + ':' + near.join('-'); };
const keys = new Array(W * H).fill(null), sets = new Map(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = EXT[0] + (i + 0.5) * R, z = EXT[1] + (j + 0.5) * R; let any = false; for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) if (road[(j * 5 + b) * sw + i * 5 + a] >= 0) any = true; const o = Math.floor((z - EXT[1]) / 0.25) * cls.W + Math.floor((x - EXT[0]) / 0.25); if (!any && cls.v[o] !== CLS.ROAD) continue; const key = keys[j * W + i] = keyAt(x, z); if (!key) continue; if (!sets.has(key)) sets.set(key, []); const l = sets.get(key); for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) { const q = road[(j * 5 + b) * sw + i * 5 + a]; if (q >= 0) l.push(q); } }
const val = new Map(); for (const [n, l] of sets) if (l.length > 60) { l.sort((a, b) => a - b); val.set(n, l[Math.floor(l.length * 0.72)]); } const mid = [...val.values()].sort((a, b) => a - b)[val.size >> 1];
// Resurfaced since or before the aerial was flown: overhead photographs of 2020 show Leavenworth Street almost black here.
const known = (x, z, v) => Math.hypot(x - 137, z + 78) < 80 && x > 90 && Math.abs((x - 137) - (z + 78) * -0.1655) < 16 ? Math.min(v, 0.70) : v;
let cur = new Float32Array(W * H).fill(-1); for (let i = 0; i < W * H; i++) if (keys[i] && val.has(keys[i])) cur[i] = known(EXT[0] + (i % W + 0.5) * R, EXT[1] + (Math.floor(i / W) + 0.5) * R, clamp((val.get(keys[i]) / mid) ** 1.3, 0.6, 1.3));
for (let it = 0; it < 12; it++) { const n = cur.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { if (cur[j * W + i] >= 0) continue; let s = 0, w = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = cur[(j + b) * W + i + a]; if (q >= 0) { s += q; w++; } } if (w) n[j * W + i] = s / w; } cur = n; }
cur = cur.map(q => q < 0 ? 1 : q); for (let it = 0; it < 2; it++) { const n = cur.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += cur[(j + b) * W + i + a] * (a && b ? 1 : a || b ? 2 : 4); n[j * W + i] = s / 16; } cur = n; }
const out = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) out[i] = clamp(Math.round(cur[i] * 128), 40, 255);
fs.writeFileSync(path.join(OUT, 'tone.bin'), out);
const say = (n, x, z) => { const i = Math.floor((x - EXT[0]) / R), j = Math.floor((z - EXT[1]) / R); return `${n} ${cur[j * W + i].toFixed(2)} (${keys[j * W + i]})`; };
console.log('blocks', val.size, 'middle', mid.toFixed(3), W, H); for (const q of [['Hyde x Lombard', -4, -55], ['Hyde N', -14, -110], ['Hyde N2', -34, -210], ['Leavenworth x Lombard', 137, -80], ['Leavenworth S', 143, -30], ['Leavenworth N', 125, -150], ['Montclair', 50, -110], ['Lombard W', -80, -42], ['Lombard E', 200, -90], ['Chestnut', 60, -172], ['Greenwich', 70, 36], ['Columbus', 480, -330]]) console.log(say(...q));
if (process.argv.includes('--picture')) await sharp(Buffer.from(out), { raw: { width: W, height: H, channels: 1 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toFile('.cache/shots/fault/tone.png');
