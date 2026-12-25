// The roadway beside walls and banks. The survey's terrain has one height a metre and runs down a wall as a slope two or three metres wide, so a street beside one would lean against it.
// There the roadway gets the height of a plane laid through its own clean middle, on its own side of the wall.
//   new Roadbed({ T, B, v })     T: terrain, B: its steep bands (levels.mjs), v: PLACE of every square metre
//   .at(x, z, from)              height of the roadway that lies around the place `from`, carried on to (x, z); null where too little of it is clean
//   .grid(h, W, H, x0, z0, s)    what has to be added to a grid of terrain heights (s metres apart) so that it gives the roadway's: Int16, fiftieths of a metre
//   .ease(h, W, H, x0, z0, s, walls)   last of all: takes every step out of the grid that is still steeper than a street can be. Where a wall ends, or the survey left a hole in one, the two levels meet in a ramp and not in a cliff. -> how many heights moved
import { PLACE } from '../../../src/world/ground/facts.js';
import { Segments, dist } from '../lib.mjs';
import { wider } from './amend.mjs';

const { ROAD } = PLACE, STEEP = 0.42, AWAY = 2.2 /* so far a wall smears the terrain */, NEAR = 8, FAR = 14, MOST = 0.38 /* steeper than nearly every street of the city */;

export class Roadbed {
  constructor({ T, B, v }) {
    const { W, H } = T, N = W * H, steep = new Uint8Array(N); for (let o = 0; o < N; o++) steep[o] = B.kind[o] || B.slope[o] >= STEEP ? 1 : 0; const by = wider(steep, W, H, AWAY); this.T = T; this.v = v; this.steep = steep; this.clean = new Uint8Array(N); this.touched = new Uint8Array(N);
    for (let o = 0; o < N; o++) if (v[o] === ROAD) { if (by[o]) this.touched[o] = 1; else this.clean[o] = 1; } this.seen = new Int32Array(N); this.now = 0;
  }
  cell(x, z) { const { x0, z0, W, H } = this.T, i = Math.floor(x - x0), k = Math.floor(z - z0); return i < 0 || k < 0 || i >= W || k >= H ? -1 : k * W + i; }
  // The nearest square metre of roadway that is not steep, or -1.
  start(x, z, max = 3.6) { const { x0, z0, W, H } = this.T, R = Math.ceil(max), ci = Math.floor(x - x0), ck = Math.floor(z - z0); let best = -1, bd = max * max; for (let k = Math.max(0, ck - R); k <= Math.min(H - 1, ck + R); k++) for (let i = Math.max(0, ci - R); i <= Math.min(W - 1, ci + R); i++) { const o = k * W + i; if (this.v[o] !== ROAD || this.steep[o]) continue; const d = (x0 + i + 0.5 - x) ** 2 + (z0 + k + 0.5 - z) ** 2; if (d < bd) { bd = d; best = o; } } return best; }
  at(x, z, from = null) { const s = from === null ? this.start(x, z) : typeof from === 'number' ? from : this.start(...from); if (s < 0) return null; return this.fit(x, z, s, NEAR) ?? this.fit(x, z, s, FAR); }
  fit(x, z, s, reach) {
    const { T: { x0, z0, W, H, v: Y }, v, steep, clean, seen } = this, now = ++this.now, q = [s], use = []; seen[s] = now;
    for (let j = 0; j < q.length; j++) { const o = q[j], i = o % W, k = (o - i) / W, dx = x0 + i + 0.5 - x, dz = z0 + k + 0.5 - z, d = dx * dx + dz * dz; if (clean[o]) use.push([dx, dz, Y[o], Math.exp(-d / (reach * reach * 0.42))]); for (const [t, ok] of [[o - 1, i > 0], [o + 1, i < W - 1], [o - W, k > 0], [o + W, k < H - 1]]) if (ok && seen[t] !== now && v[t] === ROAD && !steep[t]) { const a = t % W, b = (t - a) / W; if ((x0 + a + 0.5 - x) ** 2 + (z0 + b + 0.5 - z) ** 2 < reach * reach) { seen[t] = now; q.push(t); } } }
    if (use.length < 14) return null; let a = null, sx = 0, sz = 0;
    for (let pass = 0; pass < 2; pass++) {
      let w0 = 0, mx = 0, mz = 0, my = 0; const W1 = use.map(([dx, dz, y, w]) => { if (a !== null) { const r = Math.abs(y - a - sx * dx - sz * dz); if (r > 0.12) w *= 0.12 / r; } w0 += w; mx += w * dx; mz += w * dz; my += w * y; return w; }); mx /= w0; mz /= w0; my /= w0;
      let xx = 0, xz = 0, zz = 0, xy = 0, zy = 0; use.forEach(([dx, dz, y], i) => { const w = W1[i] / w0, u = dx - mx, t = dz - mz; xx += w * u * u; xz += w * u * t; zz += w * t * t; xy += w * u * (y - my); zy += w * t * (y - my); });
      // along the longer way of the patch the slope is what it is; across a narrow strip little can be said about it, so it is held towards level
      const m = (xx + zz) / 2, r = Math.hypot((xx - zz) / 2, xz), l1 = m + r, l2 = Math.max(0, m - r), f = 0.5 * Math.atan2(2 * xz, xx - zz), ex = Math.cos(f), ez = Math.sin(f), s1 = (ex * xy + ez * zy) / (l1 + 1e-6), s2 = (-ez * xy + ex * zy) / (l2 + (l2 < 4 ? 0.5 : 0) + 1e-6); sx = ex * s1 - ez * s2; sz = ez * s1 + ex * s2; a = my - sx * mx - sz * mz; }
    return a;
  }
  grid(h, W, H, x0, z0, s) { const out = new Int16Array(W * H), by = wider(this.touched, this.T.W, this.T.H, 3); let n = 0; for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const x = x0 + (i + 0.5) * s, z = z0 + (k + 0.5) * s, o = this.cell(x, z); if (o < 0 || !by[o]) continue; const y = this.at(x, z); if (y === null) continue; const d = y - h[k * W + i]; if (Math.abs(d) < 0.05) continue; out[k * W + i] = Math.round(Math.max(-9, Math.min(9, d)) * 50); n++; } this.changed = n; return out; }
  ease(h, W, H, x0, z0, s, walls) {
    const { v } = this, S = new Segments(6), up = []; for (const w of walls) for (let i = 1; i < w.p.length; i++) { const k = up.push([w.y[i - 1], w.y[i]]) - 1; S.line([w.p[i - 1], w.p[i]], false, k); }
    const X = i => x0 + (i + 0.5) * s, Z = k => z0 + (k + 0.5) * s, on = new Uint8Array(W * H), side = new Int8Array(W * H), was = h.slice();
    for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i, x = X(i), z = Z(k); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = this.cell(x + a, z + b); if (c >= 0 && v[c] === ROAD) { on[o] = 1; break; } }
      // beside a wall the grid says what the wall says of its own side
      if (!on[o] || !walls.length) continue; const q = S.near(x, z, 3); if (q.tag === null) continue; const [ax, az] = q.a, dx = q.b[0] - ax, dz = q.b[1] - az, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), right = (dx * (z - az) - dz * (x - ax)) > 0 ? 1 : 0, y = up[q.tag][0][right] + (up[q.tag][1][right] - up[q.tag][0][right]) * t, f = Math.max(0, Math.min(1, (3 - q.d) / 1.5)); h[o] += (y - h[o]) * f; side[o] = right ? 1 : -1; }
    const E = []; for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i; if (!on[o]) continue; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) { const I = i + a, K = k + b, t = K * W + I; if (I < 0 || I >= W || K >= H || !on[t]) continue; if (side[o] && side[t] && cross(S, [X(i), Z(k)], [X(I), Z(K)])) continue; E.push(o, t, Math.hypot(a, b) * s * MOST); } }
    for (let pass = 0; pass < 500; pass++) { let worst = 0; for (let e = 0; e < E.length; e += 3) { const a = E[e], b = E[e + 1], m = E[e + 2], d = h[b] - h[a], x = Math.abs(d) - m; if (x <= 0) continue; if (x > worst) worst = x; const c = x * 0.5 * Math.sign(d); h[a] += c; h[b] -= c; } if (worst < 0.01) break; }
    let n = 0; for (let o = 0; o < h.length; o++) if (Math.abs(h[o] - was[o]) > 0.03) n++; return n;
  }
}
// Does a wall stand between two places?
function cross(S, a, b) { const o = (p, r, t) => Math.sign((r[0] - p[0]) * (t[1] - p[1]) - (r[1] - p[1]) * (t[0] - p[0])); for (const w of S.around((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dist(a, b) / 2)) { if (o(a, b, w.a) !== o(a, b, w.b) && o(w.a, w.b, a) !== o(w.a, w.b, b)) return true; } return false; }
