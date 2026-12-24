// Where each sidewalk really ends. The city's lot lines often run a few metres behind the walls, hedges and banks that border the paving, so paving drawn up to them would climb the bank.
// The laser scan shows the true edge: going inwards from the curb, the lowest returns stay on one gentle plane and then jump.
// Input: data/work/curbs.json (run curbs.mjs first) and the raw scan. Output: data/work/setbacks.json, a list of
//   { line: [[x, z, foot, top, distance from the curb]...], ring: [[x, z]...], wall }   line = edge of the paving, ring = what lies between it and the lot line,
// and data/work/lidar/hero.terrain.f32, the ground heights with an upright step at those walls.
import fs from 'node:fs'; import path from 'node:path';
import { WORK } from '../data/lib.mjs'; import { lidar } from '../build/geo.mjs'; import { CLS, layout } from './layout.mjs'; import { HERO, Segments, clamp, inPoly, normals, resample } from './lib.mjs';

const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a), L = layout({ log: () => {}, setbacks: false }), { cls } = L, G = lidar('hero', 'ground.f32');
// ---- heights of all returns in every 0.25 m cell of the public strip and a little behind it
const R = 0.25, W = Math.round((HERO[2] - HERO[0]) / R), H = Math.round((HERO[3] - HERO[1]) / R), want = new Uint8Array(W * H), clsAt = (i, k) => cls.at(HERO[0] + (i + 0.5) * R, HERO[1] + (k + 0.5) * R);
for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) if (clsAt(i, k) === CLS.WALK) want[k * W + i] = 1; for (let n = 0; n < 12; n++) { const s = want.slice(); for (let k = 1; k < H - 1; k++) for (let i = 1; i < W - 1; i++) { const o = k * W + i; if (!s[o] && (s[o - 1] || s[o + 1] || s[o - W] || s[o + W])) want[o] = 1; } }
const fd = fs.openSync(path.join(WORK, 'lidar/hero.xyz.bin'), 'r'), total = fs.fstatSync(fd).size / 12, CH = 2e6, count = new Uint32Array(W * H + 1), each = f => { const b = Buffer.allocUnsafe(CH * 12); for (let p = 0; p < total; p += CH) { const n = fs.readSync(fd, b, 0, Math.min(CH, total - p) * 12, p * 12) / 12, v = new Float32Array(b.buffer, b.byteOffset, n * 3); for (let i = 0; i < n; i++) { const a = Math.floor((v[i * 3] - HERO[0]) / R), c = Math.floor((v[i * 3 + 2] - HERO[1]) / R); if (a < 0 || c < 0 || a >= W || c >= H || !want[c * W + a]) continue; f(c * W + a, v[i * 3 + 1]); } } };
each(o => { count[o + 1]++; }); for (let i = 0; i < W * H; i++) count[i + 1] += count[i]; const Y = new Float32Array(count[W * H]), at = count.slice(); each((o, y) => { Y[at[o]++] = y; }); log('returns in the strip', Y.length);
const buf = []; const low = (x, z, tx, tz, q = 0.12) => { buf.length = 0; for (const t of [-0.5, -0.25, 0, 0.25, 0.5]) { const i = Math.floor((x + tx * t - HERO[0]) / R), k = Math.floor((z + tz * t - HERO[1]) / R); if (i < 0 || k < 0 || i >= W || k >= H) continue; const o = k * W + i; for (let n = count[o]; n < count[o + 1]; n++) buf.push(Y[n]); } if (buf.length < 4) return NaN; buf.sort((a, b) => a - b); return buf[Math.floor(buf.length * q)]; };
const med = l => { const s = l.filter(v => v === v).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

// Fewest straight pieces that stay within `tol` of a line of heights.
const straight = (x, y, tol) => { const keep = new Set([0, y.length - 1]), split = (a, b) => { let m = 0, w = -1; for (let i = a + 1; i < b; i++) { const e = Math.abs(y[i] - y[a] - (y[b] - y[a]) * (x[i] - x[a]) / (x[b] - x[a] || 1)); if (e > m) { m = e; w = i; } } if (m > tol) { keep.add(w); split(a, w); split(w, b); } }; split(0, y.length - 1);
  const k = [...keep].sort((a, b) => a - b), r = y.slice(); for (let j = 0; j + 1 < k.length; j++) for (let i = k[j]; i <= k[j + 1]; i++) r[i] = y[k[j]] + (y[k[j + 1]] - y[k[j]]) * (x[i] - x[k[j]]) / (x[k[j + 1]] - x[k[j]] || 1); return r; };
const out = [], DS = 0.5, STEP = 0.125, FAR = 7;
for (const b of L.blocks) {
  if (!b.p.some(p => p[0] > HERO[0] + 3 && p[0] < HERO[2] - 3 && p[1] > HERO[1] + 3 && p[1] < HERO[3] - 3)) continue;
  const p = resample(b.p, DS, true), n = p.length; let N = normals(p, true, 3), s = 0; for (let i = 0; i < n; i += 7) s += inPoly(b.p, p[i][0] + N[i][0] * 0.4, p[i][1] + N[i][1] * 0.4) ? 1 : -1; if (s < 0) N = N.map(q => [-q[0], -q[1]]);
  const got = p.map(([x, z], i) => {
    const [nx, nz] = N[i]; if (x < HERO[0] + 2 || x > HERO[2] - 2 || z < HERO[1] + 2 || z > HERO[3] - 2 || cls.at(x - nx * 0.5, z - nz * 0.5) !== CLS.ROAD || cls.at(x + nx * 0.5, z + nz * 0.5) !== CLS.WALK) return null;
    let lot = FAR; for (let d = 0.6; d < FAR; d += 0.125) if (cls.at(x + nx * d, z + nz * d) !== CLS.WALK) { lot = d; break; } if (lot < 1.5) return null;
    const m = Math.round((Math.min(FAR, lot + 0.5)) / STEP), v = []; for (let j = 0; j < m; j++) { const d = (j + 0.5) * STEP; v.push(low(x + nx * d, z + nz * d, -nz, nx)); }
    // The paving near the curb gives the plane; its fall across is followed outwards as long as it stays plausible.
    const a0 = med(v.slice(3, 9)); if (!(a0 > -50)) return null; let k = 0.02, h0 = a0, jw = -1; const plane = d => h0 + k * (d - 0.75);
    for (let j = 5; j < m; j++) {
      const rise = v[j] - plane((j + 0.5) * STEP); if (!(rise > 0.26)) { if (j > 9 && Math.abs(rise) < 0.12) { let sx = 0, sy = 0, xx = 0, xy = 0, c = 0; for (let q = 3; q <= j; q++) { const X = (q + 0.5) * STEP - 0.75, e = v[q] - a0; if (!(Math.abs(e) < 0.25)) continue; sx += X; sy += e; xx += X * X; xy += X * e; c++; } const D = c * xx - sx * sx; if (c > 6 && D > 0.01) { k = clamp((c * xy - sx * sy) / D, -0.06, 0.1); h0 = a0 + clamp((sy - k * sx) / c, -0.08, 0.08); } } continue; }
      let hi = 0, c = 0; for (let q = j; q < Math.min(m, j + 7); q++) { if (!(v[q] > -50)) continue; c++; if (v[q] - plane((q + 0.5) * STEP) > 0.24) hi++; } if (c >= 3 && hi >= c * 0.85) { jw = j; break; }
    }
    if (jw < 0) return null; const d = jw * STEP; if (d > lot - 0.35 || d < 0.7) return null;
    // The scan is thin under parked cars and trees: the foot stays close to the road beside it.
    const road = G.at(x - nx * 0.6, z - nz * 0.6), foot = clamp(plane(d), road + 0.02 * d - 0.1, road + 0.02 * d + 0.55);
    // Height of the wall: going in from the edge, the lowest returns climb steeply up its face and then turn level, or go on as an ordinary slope.
    const h = []; for (let e = 0.125; e <= 3.2; e += 0.125) h.push(low(x + nx * (d + e), z + nz * (d + e), -nz, nx)); const first = h.findIndex(y => y - foot > 0.24); if (first < 0) return null;
    const next = (q, w) => { for (let r = q + w; r < Math.min(h.length, q + w + 5); r++) if (h[r] > -50) return [h[r], (r - q) * 0.125]; return null; };
    let q = first; while (q < 14) { const o = next(q, 4); if (!o || !(h[q] > -50)) { q++; continue; } if ((o[0] - h[q]) / o[1] < 1.0) break; q++; } let top = NaN; for (let r = q; r < h.length && !(top > -50); r++) top = h[r]; if (!(top > -50)) return null;
    // Bay windows and awnings hang over the paving with nothing below them; there the surveyed ground stays flat. A hedge or a planter on flat ground ends the paving without a wall.
    let ground = -1e9; for (let e = 0.5; e <= 3; e += 0.25) ground = Math.max(ground, G.at(x + nx * (d + e), z + nz * (d + e))); if (ground < foot + 0.3) { if (top > foot + 2.1) return null; top = foot + 0.02; } else top = Math.min(top, ground + 0.2);
    return { d, foot, k, top: Math.max(foot + 0.02, top), lot };
  });
  // Runs along the curb: short gaps are bridged, lonely hits (poles, bins, a parked scooter) are dropped.
  for (let i = 0; i < n; i++) if (!got[i]) { let a = i - 1, c = i + 1; while (a > i - 5 && !got[(a + n) % n]) a--; while (c < i + 5 && !got[c % n]) c++; const A = got[(a + n) % n], C = got[c % n]; if (A && C && !A.fake && !C.fake && c - a <= 5 && Math.abs(A.d - C.d) < 0.5) { const t = (i - a) / (c - a), mix = q => A[q] + (C[q] - A[q]) * t; got[i] = { d: mix('d'), foot: mix('foot'), k: mix('k'), top: mix('top'), lot: mix('lot'), fake: true }; } }
  const start = got.findIndex((g, i) => !g || !got[(i + n - 1) % n] || Math.abs(g.d - got[(i + n - 1) % n].d) > 1.1); let run = []; const flush = () => { const q = run; run = []; if (q.length < 7) return; const f = (key, w) => q.map((_, i) => med(q.slice(Math.max(0, i - w), i + w + 1).map(o => o.g[key]))), soft = (l, w) => l.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - w); j <= Math.min(l.length - 1, i + w); j++) { const g = Math.exp(-((j - i) ** 2) / (w * w * 0.5)); s += l[j] * g; c += g; } return s / c; });
    const d = soft(f('d', 3), 2), foot = soft(f('foot', 5), 3), along = q.map(() => 0); for (let i = 1; i < q.length; i++) along[i] = along[i - 1] + DS;
    // Tops: the usual rise over some 12 m, then straight pieces, because a cast wall has a straight top that changes its slope only now and then.
    const rise0 = q.map((_, i) => { const w = Math.min(12, Math.max(i, q.length - 1 - i)), l = q.slice(Math.max(0, i - w), i + w + 1).map(o => o.g.top - o.g.foot).sort((a, b) => a - b); return l[l.length >> 1]; }), wide = (l, w, f) => l.map((_, i) => f(...l.slice(Math.max(0, i - w), i + w + 1))), shut = wide(wide(rise0, 8, Math.max), 8, Math.min) /* a wall runs on in front of a hollow in the bank */, top = straight(along, soft(shut, 4).map((h, i) => foot[i] + h), 0.16), line = q.map(({ i }, j) => [p[i][0] + N[i][0] * d[j], p[i][1] + N[i][1] * d[j], foot[j], top[j], d[j]]);
    const back = q.map(({ i, g }) => { const e = Math.min(FAR, g.lot + 0.6); return [p[i][0] + N[i][0] * e, p[i][1] + N[i][1] * e]; }), rise = med(line.map(a => a[3] - a[2])); out.push({ line, ring: [...line.map(a => [a[0], a[1]]), ...back.reverse()], wall: rise > 0.3 }); };
  const last = () => run.at(-1)?.g; for (let q = 0; q < n; q++) { const i = (Math.max(0, start) + q) % n, g = got[i]; if (!g || (last() && Math.abs(last().d - g.d) > 1.1)) flush(); if (g) run.push({ i, g }); } flush();
}
// ---- ground heights with real walls: the survey's ground runs as a ramp from the paving up to the first return behind the wall
{ const T = lidar('hero', 'ground.f32'), v = Float32Array.from(T.v), n0 = v.length; for (const o of out) cls.fill([o.ring], CLS.LOT, c => c === CLS.WALK); let up = 0, down = 0;
  const seg = new Segments(4); for (const o of out) for (let i = 0; i + 1 < o.line.length; i++) seg.add(o.line[i], o.line[i + 1], { a: o.line[i], b: o.line[i + 1], wall: o.wall });
  for (const o of out) { const xs = o.ring.map(q => q[0]), zs = o.ring.map(q => q[1]), i0 = Math.max(0, Math.floor((Math.min(...xs) - 3 - T.x0) / T.res)), i1 = Math.min(T.W - 1, Math.ceil((Math.max(...xs) + 3 - T.x0) / T.res)), k0 = Math.max(0, Math.floor((Math.min(...zs) - 3 - T.z0) / T.res)), k1 = Math.min(T.H - 1, Math.ceil((Math.max(...zs) + 3 - T.z0) / T.res));
    for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const x = T.x0 + (i + 0.5) * T.res, z = T.z0 + (k + 0.5) * T.res, c = cls.at(x, z), e = c * 1e9 + k * T.W + i; if (c !== CLS.WALK && c !== CLS.LOT) continue; const q = seg.near(x, z, c === CLS.LOT ? 3 : 1.6); if (!q.tag) continue; const { a, b } = q.tag, dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), foot = a[2] + (b[2] - a[2]) * t, top = a[3] + (b[3] - a[3]) * t, j = k * T.W + i;
      if (c === CLS.LOT) { if (q.tag.wall && v[j] < top) { v[j] = top; up++; } } else if (v[j] > foot + 0.05) { v[j] = Math.max(foot - 0.02 * q.d, Math.min(v[j], foot)); down++; } } }
  fs.writeFileSync(path.join(WORK, 'lidar/hero.terrain.f32'), Buffer.from(v.buffer, v.byteOffset, n0 * 4)); log('heights corrected: raised behind walls', up, 'lowered on the paving', down); }
const round = v => Math.round(v * 1000) / 1000; fs.writeFileSync(path.join(WORK, 'setbacks.json'), JSON.stringify(out.map(o => ({ ...o, line: o.line.map(q => q.map(round)), ring: o.ring.map(q => q.map(round)) }))));
const len = o => o.line.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - o.line[i][0], q[1] - o.line[i][1]), 0); log('edges', out.length, 'of which walls or banks', out.filter(o => o.wall).length, 'length', Math.round(out.reduce((s, o) => s + len(o), 0)), 'm'); for (const o of out.slice().sort((a, b) => len(b) - len(a)).slice(0, 14)) log(len(o).toFixed(0) + ' m', 'from', o.line[0].slice(0, 2).map(v => v.toFixed(0)).join(), 'to', o.line.at(-1).slice(0, 2).map(v => v.toFixed(0)).join(), 'rise', med(o.line.map(a => a[3] - a[2])).toFixed(2), 'paving', med(o.line.map(a => a[4])).toFixed(1));
