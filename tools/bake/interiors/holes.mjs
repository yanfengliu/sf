// Is there a hole in a room? From where people stand and all along the stairs rays go out in every direction; each has to meet the front of some surface of the rooms or leave through a window or a street door. Where it meets nothing one looks into black.
//   node tools/bake/interiors/holes.mjs [step] [offset]      or   ids 3,17      --list 40   places by house and room      --lod 1 or 2   the same for a coarser level of detail
import path from 'node:path'; import { isMainThread } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { overAll, records, facts } from './pool.mjs'; import { openings } from '../../../src/world/buildings/openings.js'; import { layout } from '../../../src/world/interiors/inside.js'; import { cell, place } from '../../../src/world/interiors/cell.js'; import { box, holds } from '../../../src/world/interiors/shape.js'; import { M } from '../../../src/world/interiors/looks.js';
const known = facts(), all = records(), RAYS = 420, EYE = 1.6, LOD = +(process.env.LOD ?? 0);

// Boxes in boxes over a list of triangles, T: 9 numbers each.
export class Tree {
  constructor(T) {
    const n = T.length / 9, ids = this.ids = Uint32Array.from({ length: n }, (_, i) => i), C = new Float64Array(n * 3); this.T = T; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) C[i * 3 + k] = (T[i * 9 + k] + T[i * 9 + 3 + k] + T[i * 9 + 6 + k]) / 3;
    this.box = []; this.kid = [];
    const node = (a, b) => {
      const q = this.box.length / 6, B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; this.box.push(...B); this.kid.push(0, 0); for (let i = a; i < b; i++) for (let p = ids[i] * 9, j = 0; j < 9; j++) { const k = j % 3, v = T[p + j]; if (v < B[k]) B[k] = v; if (v > B[k + 3]) B[k + 3] = v; } for (let k = 0; k < 6; k++) this.box[q * 6 + k] = B[k];
      if (b - a <= 8) { this.kid[q * 2] = -a - 1; this.kid[q * 2 + 1] = b; return q; } const s = [0, 1, 2].map(k => B[k + 3] - B[k]), k = s.indexOf(Math.max(...s)), part = ids.slice(a, b).sort((p, r) => C[p * 3 + k] - C[r * 3 + k]); ids.set(part, a); const m = (a + b) >> 1, l = node(a, m), r = node(m, b); this.kid[q * 2] = l; this.kid[q * 2 + 1] = r; return q;
    }; if (n) node(0, n); this.box = Float64Array.from(this.box); this.kid = Int32Array.from(this.kid); this.st = new Int32Array(256);
  }
  // Does the ray meet the front of anything?
  meets(o, d) {
    const { box: B, kid: K, ids, T, st } = this, [ox, oy, oz] = o, [dx, dy, dz] = d, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let top = 1; st[0] = 0;
    while (top) {
      const q = st[--top], b = q * 6, ax = (B[b] - ox) * ix, bx = (B[b + 3] - ox) * ix, ay = (B[b + 1] - oy) * iy, by = (B[b + 4] - oy) * iy, az = (B[b + 2] - oz) * iz, bz = (B[b + 5] - oz) * iz; if (Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz), 0) > Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)) + 1e-6) continue;
      if (K[q * 2] >= 0) { st[top++] = K[q * 2]; st[top++] = K[q * 2 + 1]; continue; }
      for (let i = -K[q * 2] - 1; i < K[q * 2 + 1]; i++) {
        const p = ids[i] * 9, e0 = T[p + 3] - T[p], e1 = T[p + 4] - T[p + 1], e2 = T[p + 5] - T[p + 2], f0 = T[p + 6] - T[p], f1 = T[p + 7] - T[p + 1], f2 = T[p + 8] - T[p + 2], h0 = dy * f2 - dz * f1, h1 = dz * f0 - dx * f2, h2 = dx * f1 - dy * f0, a = e0 * h0 + e1 * h1 + e2 * h2; if (a < 1e-12) continue; // seen from behind
        const s0 = ox - T[p], s1 = oy - T[p + 1], s2 = oz - T[p + 2], u = s0 * h0 + s1 * h1 + s2 * h2; if (u < -1e-9 || u > a + 1e-9) continue; const g0 = s1 * e2 - s2 * e1, g1 = s2 * e0 - s0 * e2, g2 = s0 * e1 - s1 * e0, v = dx * g0 + dy * g1 + dz * g2; if (v < -1e-9 || u + v > a + 1e-9) continue; if ((f0 * g0 + f1 * g1 + f2 * g2) / a > 1e-4) return true;
      }
    }
    return false;
  }
  // The nearest front the ray meets: { t: how far, i: which triangle }, or null.
  near(o, d) {
    const { box: B, kid: K, ids, T, st } = this, [ox, oy, oz] = o, [dx, dy, dz] = d, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let top = 1, best = 1e9, who = -1; st[0] = 0;
    while (top) {
      const q = st[--top], b = q * 6, ax = (B[b] - ox) * ix, bx = (B[b + 3] - ox) * ix, ay = (B[b + 1] - oy) * iy, by = (B[b + 4] - oy) * iy, az = (B[b + 2] - oz) * iz, bz = (B[b + 5] - oz) * iz; if (Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz), 0) > Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz), best) + 1e-6) continue;
      if (K[q * 2] >= 0) { st[top++] = K[q * 2]; st[top++] = K[q * 2 + 1]; continue; }
      for (let i = -K[q * 2] - 1; i < K[q * 2 + 1]; i++) {
        const p = ids[i] * 9, e0 = T[p + 3] - T[p], e1 = T[p + 4] - T[p + 1], e2 = T[p + 5] - T[p + 2], f0 = T[p + 6] - T[p], f1 = T[p + 7] - T[p + 1], f2 = T[p + 8] - T[p + 2], h0 = dy * f2 - dz * f1, h1 = dz * f0 - dx * f2, h2 = dx * f1 - dy * f0, a = e0 * h0 + e1 * h1 + e2 * h2; if (a < 1e-12) continue; // seen from behind
        const s0 = ox - T[p], s1 = oy - T[p + 1], s2 = oz - T[p + 2], u = s0 * h0 + s1 * h1 + s2 * h2; if (u < -1e-9 || u > a + 1e-9) continue; const g0 = s1 * e2 - s2 * e1, g1 = s2 * e0 - s0 * e2, g2 = s0 * e1 - s1 * e0, v = dx * g0 + dy * g1 + dz * g2; if (v < -1e-9 || u + v > a + 1e-9) continue; const t = (f0 * g0 + f1 * g1 + f2 * g2) / a; if (t > 1e-4 && t < best) { best = t; who = ids[i]; }
      }
    }
    return who < 0 ? null : { t: best, i: who };
  }
}

export function holesOf(L) {
  const { P, W } = L, r = P.r, bare = { ...L, F: { ...L.F, pieces: L.F.pieces.filter(p => p.kind === 'bayseat') } }, parts = []; let n = 0;
  for (const z of P.zones) { const c = cell(bare, z.id, LOD); if (!c) continue; const real = c.index.filter((_, i) => c.aCol[c.index[i - i % 3] * 4 + 3] !== M.SHUT), t = new Float64Array(real.length * 3); /* without the covers that dissolve as soon as the next room is there */ real.forEach((v, i) => { for (let k = 0; k < 3; k++) t[i * 3 + k] = c.position[v * 3 + k]; }); parts.push(t); n += t.length; }
  if (!n) return { eyes: 0, rays: 0, holes: [] }; const T = new Float64Array(n); n = 0; for (const t of parts) { T.set(t, n); n += t.length; } const tree = new Tree(T), world = (x, y, z) => { const p = place(P, x, z); return [p[0], r.y + y, p[1]]; };
  // Windows, street doors and garage doors as upright rectangles.
  const outs = []; for (const z of P.zones) { const w = W.get(z.id); if (!w) continue; for (const s of w.segs) for (const q of [...s.wins, ...s.doors.filter(d => d.garage || d.door && d.door.b < 0)]) { const a = world(s.a[0] + s.t[0] * (q.s0 - 40), 0, s.a[1] + s.t[1] * (q.s0 - 40)), b = world(s.a[0] + s.t[0] * (q.s1 + 40), 0, s.a[1] + s.t[1] * (q.s1 + 40)); outs.push([a[0], a[2], b[0], b[2], r.y + z.y + Math.max(0, q.sill ?? 0) / 1000 - 0.3, r.y + z.y + (q.top ?? z.h * 1000) / 1000 + 0.3]); } }
  const leaves = (o, d) => outs.some(q => { const ex = q[2] - q[0], ez = q[3] - q[1], k = d[0] * ez - d[2] * ex; if (Math.abs(k) < 1e-9) return false; const wx = q[0] - o[0], wz = q[1] - o[2], t = (wx * ez - wz * ex) / k, u = (wx * d[2] - wz * d[0]) / k; if (t < 0 || u < 0 || u > 1) return false; const y = o[1] + d[1] * t; return y > q[4] && y < q[5]; });
  // Where people stand: up to three places in a room, and every 70 cm along a stair.
  const eyes = []; for (const z of P.zones) {
    const w = W.get(z.id); if (!w?.segs.length || /stair|well|lift|void/.test(z.use)) continue; const b = box(w.loops), got = [];
    for (let k = 1; k < 90 && got.length < 3; k++) { const x = b[0] + (b[2] - b[0]) * (k * 0.618034 % 1), v = b[1] + (b[3] - b[1]) * (k * 0.754878 % 1); if (![[0, 0], [300, 0], [-300, 0], [0, 300], [0, -300]].every(([p, q]) => holds(w.loops, x + p, v + q)) || got.some(g => Math.hypot(g[0] - x, g[1] - v) < 900)) continue; const lid = w.lid ? w.lid.at(x, v) / 1000 : z.h; got.push([x, v, Math.min(EYE, lid - 0.35)]); }
    for (const g of got) if (g[2] > 0.5) eyes.push([z, world(g[0], z.y + g[2], g[1])]);
  }
  for (const f of P.stairs) { let l = 0; for (let i = 1; i < f.path.length; i++) { const p = f.path[i - 1], q = f.path[i], d = Math.hypot(q[0] - p[0], q[2] - p[2]); for (; l < d; l += 700) { const k = l / d; eyes.push([P.zones[f.a] ?? P.zones[f.b], world(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k + EYE, p[2] + (q[2] - p[2]) * k), true]); } l -= d; } }
  const holes = []; eyes.forEach(([z, o, stair], e) => { for (let i = 0; i < RAYS; i++) { const y = 1 - 2 * (i + 0.5) / RAYS, a = i * 2.399963 + e * 1.7, h = Math.sqrt(1 - y * y), d = [h * Math.cos(a), y, h * Math.sin(a)]; if (tree.meets(o, d) || leaves(o, d)) continue; holes.push({ room: (stair ? 'on the stair from ' : '') + z.name + ' ' + z.id, o, d }); } });
  // Every 35 cm of every room: is there a floor below and a ceiling above?
  let dots = 0; for (const z of P.zones) { const w = W.get(z.id); if (!w?.segs.length || /stair|well|lift|void/.test(z.use)) continue; const b = box(w.loops); for (let x = b[0] + 90; x < b[2]; x += 350) for (let v = b[1] + 90; v < b[3]; v += 350) { if (![[0, 0], [70, 0], [-70, 0], [0, 70], [0, -70]].every(([p, q]) => holds(w.loops, x + p, v + q))) continue; const lid = w.lid ? w.lid.at(x, v) / 1000 : z.h, o = world(x, z.y + Math.min(1.3, lid * 0.6), v); for (const d of [[0, -1, 0], [0, 1, 0]]) { dots++; if (!tree.meets(o, d)) holes.push({ room: (d[1] < 0 ? 'no floor in ' : 'no ceiling in ') + z.name + ' ' + z.id, o, d }); } } }
  return { eyes: eyes.length, rays: eyes.length * RAYS + dots, holes };
}

export function each(r) {
  if (!r || r.gone) return null; const k = r.id, t = performance.now(), L = layout(r, openings(r), known[k]), { eyes, rays, holes } = holesOf(L), by = {}; for (const q of holes) (by[q.room] ??= []).push(q);
  return { k, eyes, rays, n: holes.length, ms: performance.now() - t, by: Object.entries(by).map(([room, l]) => [room, l.length, l[0].o.map((v, i) => +(v - [r.o[0], r.y, r.o[1]][i]).toFixed(2)), l[0].d.map(v => +v.toFixed(2))]) };
}

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const A = process.argv.slice(2), lo = A.indexOf('--lod'); if (lo >= 0) process.env.LOD = A.splice(lo, 2)[1]; const at = A.indexOf('--list'), most = at < 0 ? 0 : +A.splice(at, 2)[1], ids = A[0] === 'ids' ? A[1].split(',').map(Number) : all.map((_, i) => i).filter(i => i % +(A[0] ?? 1) === +(A[1] ?? 0)), t = performance.now(), R = (await overAll(fileURLToPath(import.meta.url), {}, ids)).filter(Boolean), bad = R.filter(q => q.error), ok = R.filter(q => !q.error), hit = ok.filter(q => q.n).sort((a, b) => b.n - a.n), S = f => ok.reduce((s, q) => s + f(q), 0), ms = ok.map(q => q.ms).sort((a, b) => a - b);
  console.log(`${ok.length} houses in ${((performance.now() - t) / 1000).toFixed(0)} s, ${S(q => q.eyes)} places, ${S(q => q.rays)} rays, into black ${S(q => q.n)} (${(100 * S(q => q.n) / Math.max(1, S(q => q.rays))).toFixed(3)} %) in ${hit.length} houses; time per house: middle ${ms[ms.length >> 1]?.toFixed(0)} ms, longest ${ms.at(-1)?.toFixed(0)}`); for (const q of bad.slice(0, 5)) console.log('! ' + q.error);
  for (const q of hit.slice(0, most)) console.log(q.k, q.n, 'of', q.rays, '|', q.by.sort((a, b) => b[1] - a[1]).slice(0, 4).map(b => `${b[0]} x${b[1]} from ${b[2].join(' ')} to ${b[3].join(' ')}`).join(' | '));
}
