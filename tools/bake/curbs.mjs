// Snap the city's curb survey onto the curb step visible in the lidar ground.
// Output: data/work/curbs.json, a list of { closed, island, p: [[x, z, nx, nz]...] } with the normal pointing onto the sidewalk.
import fs from 'node:fs';
import path from 'node:path';
import { lidar, area2 } from '../build/geo.mjs';
import { RAW, WORK, toLocal } from '../data/lib.mjs';
import { EXT, inBox } from './lib.mjs';

const G = lidar('hero', 'ground.f32'), STEP = 0.4, box = [-228, -358, 358, 198];
const inside = (x, z, m = 0) => x > box[0] + m && z > box[1] + m && x < box[2] - m && z < box[3] - m;
const rows = [];
for (const f of fs.readdirSync(path.join(RAW, 'datasf/curbs'))) rows.push(...JSON.parse(fs.readFileSync(path.join(RAW, 'datasf/curbs', f))));

function resample(p, closed) {
  const out = [], n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / STEP));
    if (l > 1e-6) for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(p.at(-1));
  return out;
}
// Drop points closer than the step so corners stay smooth, then space them evenly.
function tidy(p, closed) {
  const o = [p[0]];
  for (const q of p) if (Math.hypot(q[0] - o.at(-1)[0], q[1] - o.at(-1)[1]) > 0.18) o.push(q);
  if (closed && Math.hypot(o[0][0] - o.at(-1)[0], o[0][1] - o.at(-1)[1]) < 0.18) o.pop();
  return resample(o, closed);
}
function normals(p, closed, sg) {
  const n = p.length;
  return p.map((_, i) => { const a = p[closed ? (i + n - 2) % n : Math.max(0, i - 2)], b = p[closed ? (i + 2) % n : Math.min(n - 1, i + 2)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l * sg, -dx / l * sg]; });
}
// A curb is a 10 to 20 cm step. Taller steps are retaining walls and hedges, which must not attract the line.
// A bank or a planted slope rises just as gently, but it keeps rising: behind a real curb the paving lies flat, and in front of it the gutter does.
const step = (x, z, nx, nz, w = 0.32) => {
  const at = d => G.at(x + nx * d, z + nz * d), up = at(w), low = at(-w), d = up - low, bank = Math.max(0, Math.max(at(w + 0.35), at(w + 0.65)) - up - 0.045) + Math.max(0, low - at(-w - 0.5) - 0.06);
  return (d < 0.17 ? Math.max(-0.06, d) : d < 0.28 ? 0.17 : Math.max(-0.05, 0.17 - (d - 0.28) * 0.8)) - Math.min(0.2, bank * 1.6);
};

// Slide each point along its normal to the strongest step. Dynamic programming keeps the line smooth through driveways.
function snap(p, closed, sg, range) {
  const N = normals(p, closed, sg), res = 0.08, K = Math.round(range / res), M = 2 * K + 1, n = p.length, raw = new Float32Array(n * M), S = new Float32Array(n * M);
  for (let i = 0; i < n; i++) if (inside(p[i][0], p[i][1], 1)) for (let k = 0; k < M; k++) { const d = (k - K) * res; raw[i * M + k] = step(p[i][0] + N[i][0] * d, p[i][1] + N[i][1] * d, N[i][0], N[i][1], 0.26); }
  for (let i = 0; i < n; i++) for (let k = 0; k < M; k++) {
    let s = 0, w = 0; for (let j = -3; j <= 3; j++) { const q = closed ? (i + j + n) % n : i + j; if (q < 0 || q >= n) continue; const g = 1 - Math.abs(j) / 4; s += raw[q * M + k] * g; w += g; }
    S[i * M + k] = s / w - 0.012 * Math.abs(k - K) * res;
  }
  const cost = new Float32Array(n * M).fill(-1e9), from = new Int16Array(n * M); for (let k = 0; k < M; k++) cost[k] = S[k];
  for (let i = 1; i < n; i++) for (let k = 0; k < M; k++) {
    let b = -1e9, bk = k; for (let d = -2; d <= 2; d++) { const q = k + d; if (q < 0 || q >= M) continue; const v = cost[(i - 1) * M + q] - 0.030 * d * d; if (v > b) { b = v; bk = q; } }
    cost[i * M + k] = b + S[i * M + k]; from[i * M + k] = bk;
  }
  let k = 0; for (let q = 0; q < M; q++) if (cost[(n - 1) * M + q] > cost[(n - 1) * M + k]) k = q;
  const off = new Float32Array(n); for (let i = n - 1; i >= 0; i--) { off[i] = (k - K) * res; k = from[i * M + k]; }
  const sm = off.map((_, i) => { let s = 0, w = 0; for (let j = -5; j <= 5; j++) { const q = closed ? (i + j + n) % n : i + j; if (q < 0 || q >= n) continue; const g = Math.exp(-j * j / 9); s += off[q] * g; w += g; } return s / w; });
  return tidy(p.map((q, i) => [q[0] + N[i][0] * sm[i], q[1] + N[i][1] * sm[i]]), closed);
}

const loops = [];
for (const r of rows) {
  if (r.layer !== 'CURBS' && r.layer !== 'ISLANDS') continue;
  let p = r.the_geom.coordinates.map(c => toLocal(c[0], c[1])); if (!p.some(q => inBox(EXT, q[0], q[1]))) continue;
  const closed = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.3; if (closed) p.pop();
  // Even for open pieces, the polygon closed through its end points tells which side the block is on.
  const sg = area2(p) > 0 ? -1 : 1; p = tidy(p, closed); const N0 = normals(p, closed, sg), vis = p.map((q, i) => i).filter(i => inside(p[i][0], p[i][1], 3)); 
  // Blocks beyond the lidar keep the survey line, moved by the same offset the measured blocks needed.
  if (vis.length < 20) { loops.push({ closed, island: r.layer === 'ISLANDS', snapped: false, p: p.map((q, i) => [q[0] - 0.85, q[1] - 0.8, N0[i][0], N0[i][1]]) }); continue; }
  // The survey sits about 1 m off as a whole: find the shift first.
  let best = [-1, 0, 0];
  for (let dz = -1.6; dz <= 0; dz += 0.2) for (let dx = -1.6; dx <= 0; dx += 0.2) { let v = 0; for (const i of vis) v += step(p[i][0] + dx, p[i][1] + dz, N0[i][0], N0[i][1]); v = v / vis.length - 0.02 * Math.hypot(dx + 0.85, dz + 0.8); if (v > best[0]) best = [v, dx, dz]; }
  if (best[0] < 0.03) best = [best[0], -0.85, -0.8];
  p = p.map(q => [q[0] + best[1], q[1] + best[2]]); p = snap(p, closed, sg, 1.0); p = snap(p, closed, sg, 0.5);
  const N = normals(p, closed, sg); let s = 0, c = 0; p.forEach((q, i) => { if (inside(q[0], q[1], 1)) { s += step(q[0], q[1], N[i][0], N[i][1]); c++; } });
  loops.push({ closed, island: r.layer === 'ISLANDS', snapped: true, p: p.map((q, i) => [q[0], q[1], N[i][0], N[i][1]]) });
  console.log(r.layer, 'points', p.length, 'offset', best.slice(1).join(','), 'mean step', (s / c).toFixed(3), 'at', p[0].map(v => v.toFixed(0)).join(','));
}
fs.writeFileSync(path.join(WORK, 'curbs.json'), JSON.stringify(loops, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v));
console.log('loops', loops.length);
