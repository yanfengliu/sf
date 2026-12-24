// Lidar points -> 0.25 m grids: surface (highest return), roof-ish surface (80th percentile), ground, and return statistics.
import fs from 'node:fs'; import path from 'node:path'; import { WORK } from './lib.mjs';
const [name, x0, z0, x1, z1] = [process.argv[2], ...process.argv.slice(3, 7).map(Number)], res = 0.25;
const W = Math.round((x1 - x0) / res), H = Math.round((z1 - z0) / res), N = W * H, L = path.join(WORK, 'lidar', name);
const rd = (f, T) => { const b = fs.readFileSync(f); return new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); };
const P = rd(L + '.xyz.bin', Float32Array), C = rd(L + '.cls.bin', Uint8Array), n = P.length / 3;
const top = new Float32Array(N).fill(-1e9), gs = new Float64Array(N), gc = new Uint16Array(N), cnt = new Uint16Array(N), multi = new Uint16Array(N);
// Isolated high points are birds and wires: keep a coarse sorted column per cell instead of a bare maximum.
const cell = new Uint32Array(n); const start = new Uint32Array(N + 1);
for (let i = 0; i < n; i++) { const c = C[i * 2]; if (c === 7 || c === 18) { cell[i] = N; continue; } const gx = Math.floor((P[i * 3] - x0) / res), gz = Math.floor((P[i * 3 + 2] - z0) / res); if (gx < 0 || gz < 0 || gx >= W || gz >= H) { cell[i] = N; continue; } const k = gz * W + gx; cell[i] = k; cnt[k]++; if (c === 2) { gs[k] += P[i * 3 + 1]; gc[k]++; } if ((C[i * 2 + 1] & 15) > 1) multi[k]++; }
for (let k = 0; k < N; k++) start[k + 1] = start[k] + cnt[k];
const ys = new Float32Array(start[N]), cur = start.slice(0, N);
for (let i = 0; i < n; i++) if (cell[i] < N) ys[cur[cell[i]]++] = P[i * 3 + 1];
const p80 = new Float32Array(N).fill(-1e9), low = new Float32Array(N).fill(1e9);
for (let k = 0; k < N; k++) { const s = ys.subarray(start[k], start[k + 1]); if (!s.length) continue; s.sort(); top[k] = s.length > 6 && s[s.length - 1] - s[s.length - 2] > 2.5 ? s[s.length - 2] : s[s.length - 1]; p80[k] = s[Math.floor((s.length - 1) * 0.8)]; low[k] = s[0]; }
const ground = new Float32Array(N).fill(-1e9); for (let k = 0; k < N; k++) if (gc[k]) ground[k] = gs[k] / gc[k];
// Fill holes by push-pull over a pyramid.
function fill(a, bad = v => v < -1e8) {
  let lv = [{ w: W, h: H, v: a }]; const wt = [Float32Array.from(a, v => bad(v) ? 0 : 1)];
  while (lv.at(-1).w > 1 || lv.at(-1).h > 1) { const p = lv.at(-1), pw = wt.at(-1), w = Math.max(1, p.w + 1 >> 1), h = Math.max(1, p.h + 1 >> 1), v = new Float32Array(w * h), ww = new Float32Array(w * h); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x, o = (y >> 1) * w + (x >> 1); if (pw[i] > 0) { v[o] += p.v[i] * pw[i]; ww[o] += pw[i]; } } for (let i = 0; i < v.length; i++) { if (ww[i]) v[i] /= ww[i]; ww[i] = Math.min(1, ww[i]); } lv.push({ w, h, v }); wt.push(ww); }
  for (let l = lv.length - 2; l >= 0; l--) { const p = lv[l], c = lv[l + 1]; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const i = y * p.w + x; if (wt[l][i] > 0) continue; const fx = Math.max(0, Math.min(c.w - 1, x / 2 - 0.25)), fy = Math.max(0, Math.min(c.h - 1, y / 2 - 0.25)), xa = Math.floor(fx), ya = Math.floor(fy), xb = Math.min(c.w - 1, xa + 1), yb = Math.min(c.h - 1, ya + 1), tx = fx - xa, ty = fy - ya; p.v[i] = (c.v[ya * c.w + xa] * (1 - tx) + c.v[ya * c.w + xb] * tx) * (1 - ty) + (c.v[yb * c.w + xa] * (1 - tx) + c.v[yb * c.w + xb] * tx) * ty; } }
  return a;
}
fill(ground); fill(top); fill(p80);
const mr = new Uint8Array(N); for (let k = 0; k < N; k++) mr[k] = cnt[k] ? Math.round(255 * multi[k] / cnt[k]) : 0;
const w = (s, a) => fs.writeFileSync(L + '.' + s, Buffer.from(a.buffer)); w('top.f32', top); w('p80.f32', p80); w('ground.f32', ground); w('multi.u8', mr);
fs.writeFileSync(L + '.grid.json', JSON.stringify({ x0, z0, x1, z1, res, W, H })); console.log(W, H, 'points', n);
