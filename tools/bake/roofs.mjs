// Roof shapes from the laser scan. A building's plan is cut by a few straight lines into rectangles; each rectangle is either level or part of a pitched roof.
import { lidar } from '../build/geo.mjs';
import { clamp, inPoly } from './lib.mjs';

const RES = 0.3;
const T = lidar('hero', 'top.f32'), MULTI = lidar('hero', 'multi.u8');
const median = a => { if (!a.length) return NaN; const s = Float64Array.from(a).sort(); return s[s.length >> 1]; };

// Least squares plane h = c + a*u + b*v over the listed cells.
function plane(cells, g) {
  let n = 0, mu = 0, mv = 0, mh = 0; for (const k of cells) { const i = k % g.W, j = (k / g.W) | 0; mu += i; mv += j; mh += g.h[k]; n++; }
  mu /= n; mv /= n; mh /= n; let uu = 0, uv = 0, vv = 0, uh = 0, vh = 0;
  for (const k of cells) { const du = k % g.W - mu, dv = ((k / g.W) | 0) - mv, dh = g.h[k] - mh; uu += du * du; uv += du * dv; vv += dv * dv; uh += du * dh; vh += dv * dh; }
  const det = uu * vv - uv * uv; const cu = g.u0 + (mu + 0.5) * RES, cv = g.v0 + (mv + 0.5) * RES; if (Math.abs(det) < 1e-6) return { c: mh, a: 0, b: 0, n, cu, cv };
  const a = (uh * vv - vh * uv) / det / RES, b = (vh * uu - uh * uv) / det / RES;
  return { a, b, c: mh - a * cu - b * cv, n, cu, cv };
}
const at = (p, u, v) => p.c + p.a * u + p.b * v;

// rings: outline and holes in the building's own axes; toWorld maps back to the map frame.
export function roofs(rings, toWorld) {
  let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9; for (const [u, v] of rings[0]) { u0 = Math.min(u0, u); v0 = Math.min(v0, v); u1 = Math.max(u1, u); v1 = Math.max(v1, v); }
  const W = Math.max(1, Math.ceil((u1 - u0) / RES)), H = Math.max(1, Math.ceil((v1 - v0) / RES)), N = W * H, g = { W, H, u0, v0, h: new Float32Array(N) }, inside = new Uint8Array(N), leaf = new Uint8Array(N);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = u0 + (i + 0.5) * RES, v = v0 + (j + 0.5) * RES, k = j * W + i; if (!inPoly(rings[0], u, v) || rings.slice(1).some(r => inPoly(r, u, v))) continue;
    const [x, z] = toWorld(u, v); if (!T.has(x, z)) return null; inside[k] = 1; g.h[k] = T.at(x, z); leaf[k] = MULTI.at(x, z) > 110 ? 1 : 0;
  }
  // Distance from the border, in cells: the rim carries parapets and stray wall returns.
  const rim = new Int16Array(N).fill(99); { let q = []; for (let k = 0; k < N; k++) if (inside[k]) { const i = k % W, j = (k / W) | 0; if (!i || !j || i === W - 1 || j === H - 1 || !inside[k - 1] || !inside[k + 1] || !inside[k - W] || !inside[k + W]) { rim[k] = 0; q.push(k); } } while (q.length) { const m = []; for (const k of q) for (const d of [1, -1, W, -W]) { const o = k + d; if (o >= 0 && o < N && inside[o] && rim[o] > rim[k] + 1) { rim[o] = rim[k] + 1; m.push(o); } } q = m; } }
  // Slope and roughness of each cell from its neighbours at a similar height.
  const ga = new Float32Array(N), gb = new Float32Array(N), rough = new Float32Array(N).fill(9), usable = new Uint8Array(N);
  for (let k = 0; k < N; k++) if (inside[k] && rim[k] >= 1) {
    const i = k % W, j = (k / W) | 0, c = []; for (let b = Math.max(0, j - 2); b <= Math.min(H - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(W - 1, i + 2); a++) { const o = b * W + a; if (inside[o] && Math.abs(g.h[o] - g.h[k]) < 0.55) c.push(o); }
    if (c.length < 9) continue; const p = plane(c, g); let r = 0; for (const o of c) r += Math.abs(at(p, u0 + (o % W + 0.5) * RES, v0 + ((o / W | 0) + 0.5) * RES) - g.h[o]); ga[k] = p.a; gb[k] = p.b; rough[k] = r / c.length + (leaf[k] ? 0.12 : 0); usable[k] = rough[k] < 0.2 ? 1 : 0;
  }
  // Grow planar regions from the smoothest cells outward.
  const label = new Int16Array(N).fill(-1), segs = [], order = []; for (let k = 0; k < N; k++) if (usable[k]) order.push(k); order.sort((a, b) => rough[a] - rough[b]);
  for (const s of order) {
    if (label[s] >= 0) continue; let p = { a: ga[s], b: gb[s], c: g.h[s] - ga[s] * (u0 + (s % W + 0.5) * RES) - gb[s] * (v0 + ((s / W | 0) + 0.5) * RES) }; const cells = [s], id = segs.length; label[s] = id; let next = 40;
    for (let q = 0; q < cells.length; q++) { const k = cells[q], i = k % W; for (const d of [1, -1, W, -W]) { const o = k + d; if (o < 0 || o >= N || (d === 1 && i === W - 1) || (d === -1 && i === 0) || !usable[o] || label[o] >= 0) continue; const u = u0 + (o % W + 0.5) * RES, v = v0 + ((o / W | 0) + 0.5) * RES; if (Math.abs(at(p, u, v) - g.h[o]) > 0.24 || Math.abs(ga[o] - p.a) > 0.2 || Math.abs(gb[o] - p.b) > 0.2) continue; label[o] = id; cells.push(o); } if (cells.length > next) { p = plane(cells, g); next *= 1.7; } }
    segs.push({ cells, p: cells.length > 8 ? plane(cells, g) : p });
  }
  const area = c => c * RES * RES, total = area(inside.reduce((a, b) => a + b, 0));
  // Keep real surfaces; the rest are chimneys, vents, plants and railings.
  const big = segs.filter(s => area(s.cells.length) > Math.max(3.5, total * 0.03)).map(s => { const sl = Math.hypot(s.p.a, s.p.b); s.flat = sl < 0.09; s.level = median(s.cells.map(k => g.h[k])); if (s.flat) s.p = { a: 0, b: 0, c: s.level }; return s; });
  if (!big.length) { const c = []; for (let k = 0; k < N; k++) if (inside[k] && rim[k] >= 1) c.push(k); const h = median(c.map(k => g.h[k])); return { us: [], vs: [], cell: [0], kinds: [{ flat: true, p: [{ a: 0, b: 0, c: h }] }], clutter: [], main: h, g, at }; }
  // Level surfaces at nearly the same height are one level. Pitched faces that touch form one roof.
  const group = []; const flats = big.filter(s => s.flat).sort((a, b) => b.cells.length - a.cells.length);
  for (const s of flats) { const m = group.find(q => q.flat && Math.abs(q.level - s.level) < 0.42); if (m) { m.cells.push(...s.cells); s.g = m; } else { s.g = { flat: true, level: s.level, cells: s.cells.slice(), p: [s.p] }; group.push(s.g); } }
  for (const m of group) { m.level = median(m.cells.map(k => g.h[k])); m.p = [{ a: 0, b: 0, c: m.level }]; }
  const pit = big.filter(s => !s.flat && Math.hypot(s.p.a, s.p.b) < 1.6), owner = new Map(); segs.forEach((s, i) => owner.set(i, s));
  const touches = (a, b) => { let n = 0; for (const k of a.cells) { const i = k % W, j = (k / W) | 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const c = i + x, d = j + y; if (c < 0 || d < 0 || c >= W || d >= H) continue; const o = label[d * W + c]; if (o >= 0 && owner.get(o) === b && Math.abs(g.h[d * W + c] - g.h[k]) < 0.6) { n++; y = 3; break; } } } return n * RES; };
  for (const s of pit) { let m = null; for (const t of pit) if (t !== s && t.g && t.g !== s.g && touches(s, t) > 1.2) { if (!m) { m = t.g; m.cells.push(...s.cells); m.p.push(s.p); s.g = m; } else if (t.g !== m) { const o = t.g; m.cells.push(...o.cells); m.p.push(...o.p); for (const q of pit) if (q.g === o) q.g = m; group.splice(group.indexOf(o), 1); } } if (!m) { s.g = { flat: false, cells: s.cells.slice(), p: [s.p] }; group.push(s.g); } }
  for (const m of group) if (!m.flat) { // drop near-duplicate faces, then level the pitch so both sides of a gable match
    const o = []; for (const p of m.p.sort((a, b) => b.n - a.n)) if (!o.some(q => Math.abs(q.a - p.a) < 0.12 && Math.abs(q.b - p.b) < 0.12 && Math.abs(at(q, (u0 + u1) / 2, (v0 + v1) / 2) - at(p, (u0 + u1) / 2, (v0 + v1) / 2)) < 0.6)) o.push(p);
m.p = o.slice(0, 4).map(p => { const s = Math.hypot(p.a, p.b), a = Math.abs(p.a) < s * 0.25 ? 0 : p.a, b = Math.abs(p.b) < s * 0.25 ? 0 : p.b; return { a, b, c: p.c + (p.a - a) * p.cu + (p.b - b) * p.cv, n: p.n }; });
  }
  // Slivers that merely look tilted are clutter or rims, not roofs.
  for (const m of group) if (!m.flat && (area(m.cells.length) < 9 || area(m.cells.length) < total * 0.1)) { m.flat = true; m.level = median(m.cells.map(k => g.h[k])); m.p = [{ a: 0, b: 0, c: m.level }]; }
  // Every cell takes the closest surface: first by plan distance, then smoothed by its neighbours' vote.
  const own = new Int16Array(N).fill(-1); let q = []; group.forEach((m, i) => { for (const k of m.cells) { own[k] = i; q.push(k); } });
  while (q.length) { const m = []; for (const k of q) { const i = k % W; for (const d of [1, -1, W, -W]) { const o = k + d; if (o < 0 || o >= N || (d === 1 && i === W - 1) || (d === -1 && i === 0) || !inside[o] || own[o] >= 0) continue; own[o] = own[k]; m.push(o); } } q = m; }
  for (let r = 0; r < 2; r++) { const c = own.slice(); for (let k = 0; k < N; k++) if (inside[k]) { const i = k % W, j = (k / W) | 0, v = new Map(); for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const a = i + x, b = j + y; if (a < 0 || b < 0 || a >= W || b >= H) continue; const o = c[b * W + a]; if (o >= 0) v.set(o, (v.get(o) || 0) + 1); } let best = c[k], n = 0; for (const [o, m] of v) if (m > n) { n = m; best = o; } own[k] = best; } }
  const levelAt = (i, k) => { const m = group[i], u = u0 + (k % W + 0.5) * RES, v = v0 + ((k / W | 0) + 0.5) * RES; return Math.min(...m.p.map(p => at(p, u, v))); };
  // Straight cuts where the surface changes along a good length.
  const cuts = (axis) => {
    const n = axis === 'u' ? W : H, m = axis === 'u' ? H : W, step = axis === 'u' ? 1 : W, over = axis === 'u' ? W : 1, sc = new Float32Array(n);
    for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) { const k = i * step + j * over, o = k - step; if (own[k] < 0 || own[o] < 0 || own[k] === own[o]) continue; sc[i] += Math.min(1.5, 0.25 + Math.abs(levelAt(own[k], k) - levelAt(own[o], o))) * RES; }
    const pick = [], s = Float32Array.from(sc, (v, i) => (sc[i - 1] || 0) * 0.7 + v + (sc[i + 1] || 0) * 0.7), idx = [...s.keys()].sort((a, b) => s[b] - s[a]); for (const i of idx) { if (s[i] < 1.3 || pick.length >= 6) break; if (i < 3 || i > n - 3 || pick.some(p => Math.abs(p - i) < 4)) continue; pick.push(i); } return pick.sort((a, b) => a - b);
  };
  const cu = cuts('u'), cv = cuts('v'), cell = [], eu = [0, ...cu, W], ev = [0, ...cv, H];
  for (let j = 0; j < ev.length - 1; j++) for (let i = 0; i < eu.length - 1; i++) { const v = new Map(); let any = 0; for (let y = ev[j]; y < ev[j + 1]; y++) for (let x = eu[i]; x < eu[i + 1]; x++) { const o = own[y * W + x]; if (o >= 0) { v.set(o, (v.get(o) || 0) + 1); any++; } } let best = -1, n = 0; for (const [o, m] of v) if (m > n) { n = m; best = o; } cell.push(any ? best : -1); }
  // Drop cuts that separate nothing.
  const prune = (c, axis) => { for (let q = c.length - 1; q >= 0; q--) { const nu = cu.length + 1, nv = cv.length + 1; let same = true; if (axis === 'u') { for (let j = 0; j < nv && same; j++) { const a = cell[j * nu + q], b = cell[j * nu + q + 1]; if (a !== b && a >= 0 && b >= 0) same = false; } if (same) { for (let j = nv - 1; j >= 0; j--) { const a = cell[j * nu + q], b = cell[j * nu + q + 1]; cell.splice(j * nu + q, 2, a >= 0 ? a : b); } c.splice(q, 1); } } else { for (let i = 0; i < nu && same; i++) { const a = cell[q * nu + i], b = cell[(q + 1) * nu + i]; if (a !== b && a >= 0 && b >= 0) same = false; } if (same) { const m = []; for (let i = 0; i < nu; i++) { const a = cell[q * nu + i], b = cell[(q + 1) * nu + i]; m.push(a >= 0 ? a : b); } cell.splice(q * nu, 2 * nu, ...m); c.splice(q, 1); } } } };
  prune(cu, 'u'); prune(cv, 'v'); prune(cu, 'u');
  // What stands on the roof: compact raised spots not already part of a surface.
  const seen = new Uint8Array(N), clutter = []; const lift = k => own[k] < 0 ? 0 : g.h[k] - levelAt(own[k], k);
  for (let k = 0; k < N; k++) if (inside[k] && !seen[k] && rim[k] >= 2 && lift(k) > 0.32 && !leaf[k]) {
    const c = [k]; seen[k] = 1; for (let q = 0; q < c.length; q++) for (const d of [1, -1, W, -W]) { const o = c[q] + d; if (o < 0 || o >= N || seen[o] || !inside[o] || rim[o] < 1 || lift(o) < 0.28) continue; seen[o] = 1; c.push(o); }
    const A = area(c.length); if (A < 0.15 || A > 16 || clutter.length > 24) continue; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const o of c) { const i = o % W, j = (o / W) | 0; a0 = Math.min(a0, i); a1 = Math.max(a1, i + 1); b0 = Math.min(b0, j); b1 = Math.max(b1, j + 1); } const h = median(c.map(lift)), fillr = c.length / ((a1 - a0) * (b1 - b0)); if (fillr < 0.45 || h > 5) continue;
    clutter.push([u0 + (a0 + a1) / 2 * RES, v0 + (b0 + b1) / 2 * RES, (a1 - a0) * RES, (b1 - b0) * RES, h, Math.min(...group[own[k]].p.map(p => at(p, u0 + (k % W + 0.5) * RES, v0 + ((k / W | 0) + 0.5) * RES)))]);
  }
  const main = group.reduce((a, b) => b.cells.length > a.cells.length ? b : a);
  // Height of the raised rim along a border line, relative to the roof just inside.
  const rimLift = (p, q, n) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), o = []; for (let s = 0.4; s < L - 0.4; s += 0.35) { const f = s / L; let hi = -1e9, inn = null; for (let d = 0.12; d < 0.75; d += 0.15) { const [x, z] = toWorld(p[0] + (q[0] - p[0]) * f - n[0] * d, p[1] + (q[1] - p[1]) * f - n[1] * d); hi = Math.max(hi, T.at(x, z)); } { const u = p[0] + (q[0] - p[0]) * f - n[0] * 1.3, v = p[1] + (q[1] - p[1]) * f - n[1] * 1.3, i = Math.floor((u - u0) / RES), j = Math.floor((v - v0) / RES), k = j * W + i; if (i >= 0 && j >= 0 && i < W && j < H && own[k] >= 0) inn = levelAt(own[k], k); } if (inn != null) o.push(hi - inn); } return o.length ? median(o) : 0; };
  return { us: cu.map(i => u0 + i * RES), vs: cv.map(i => v0 + i * RES), cell, kinds: group.map(m => ({ flat: m.flat, p: m.p, n: area(m.cells.length) })), clutter, main: main.flat ? main.level : median(main.cells.map(k => g.h[k])), rimLift, g, at };
}
export { at as planeAt, median, clamp };
