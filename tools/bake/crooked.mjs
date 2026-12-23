// The crooked block of Lombard: brick laid in straight panels with radial joints, kerb walls, stair flights, hedge and rail lines.
import { clamp, dist, inPoly, lerp, normals, offset, project, resample, round, smoothValues, smoothstep } from './lib.mjs';
import { lidar } from '../build/geo.mjs';
const scan = lidar('hero', 'top.f32'), floor = lidar('hero', 'ground.f32'), IVY = new Set(['n4', 'n6', 's5', 's6', 's8']); // hedges overgrown with ivy

// Centreline from pairing the two brick edges with a monotone match, so hairpins stay in the middle of the road.
export function crookedPlan(X) {
  const A = resample(X.north, 0.5), B = resample(X.south, 0.5), n = A.length, m = B.length, cost = new Float64Array(n * m).fill(1e18), from = new Uint8Array(n * m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const d = dist(A[i], B[j]) ** 2; if (!i && !j) { cost[0] = d; continue; } let b = 1e18, f = 0;
    if (i && j && cost[(i - 1) * m + j - 1] + d < b) { b = cost[(i - 1) * m + j - 1] + d; f = 0; } if (i && cost[(i - 1) * m + j] + d * 1.05 < b) { b = cost[(i - 1) * m + j] + d * 1.05; f = 1; } if (j && cost[i * m + j - 1] + d * 1.05 < b) { b = cost[i * m + j - 1] + d * 1.05; f = 2; }
    cost[i * m + j] = b; from[i * m + j] = f;
  }
  const mid = []; let i = n - 1, j = m - 1; while (true) { mid.push([(A[i][0] + B[j][0]) / 2, (A[i][1] + B[j][1]) / 2]); if (!i && !j) break; const f = from[i * m + j]; if (f !== 2 && i) i--; if (f !== 1 && j) j--; }
  let c = resample(mid.reverse(), 0.4); const sm = (k, s) => smoothValues(c.map(p => p[k]), s); c = c.map((p, q) => [p[0], p[1]]); const xs = sm(0, 3), zs = sm(1, 3); c = resample(c.map((p, q) => q < 2 || q > c.length - 3 ? p : [xs[q], zs[q]]), 0.4);
  // Shorter panels where the road bends, as laid.
  const T = c.map((_, q) => { const a = c[Math.max(0, q - 2)], b = c[Math.min(c.length - 1, q + 2)], l = dist(a, b); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const turn = c.map((_, q) => { const a = T[Math.max(0, q - 4)], b = T[Math.min(c.length - 1, q + 4)]; return Math.abs(Math.asin(clamp(a[0] * b[1] - a[1] * b[0], -1, 1))) / 3.2; }), bend = smoothValues(turn, 3), cuts = [0]; let acc = 0;
  for (let q = 1; q < c.length; q++) { acc += 0.4; const L = 6.4 - 4.0 * clamp(bend[q] / 0.11, 0, 1); if (acc >= L * (0.85 + 0.3 * (((q * 7919) % 101) / 101))) { cuts.push(q); acc = 0; } } cuts.push(c.length - 1);
  const panels = []; for (let k = 0; k < cuts.length - 1; k++) { const a = cuts[k], b = cuts[k + 1], h = (a + b) >> 1, ax = [c[b][0] - c[a][0], c[b][1] - c[a][1]], l = Math.hypot(...ax) || 1; panels.push({ a, b, c: c[h], t: [ax[0] / l, ax[1] / l], tone: ((k * 2654435761) >>> 0) % 251 }); }
  const joints = cuts.slice(1, -1).map(q => { const t = T[q], w = 5; return [[c[q][0] + t[1] * w, c[q][1] - t[0] * w], [c[q][0] - t[1] * w, c[q][1] + t[0] * w]]; });
  // Trim joints to the roadway.
  const trim = joints.map(j => { const k = 40, inside = []; for (let q = 0; q <= k; q++) { const p = [j[0][0] + (j[1][0] - j[0][0]) * q / k, j[0][1] + (j[1][1] - j[0][1]) * q / k]; if (insideRing(X.ring, p)) inside.push(q); } const midq = k / 2; let lo = midq, hi = midq; while (inside.includes(lo - 1)) lo--; while (inside.includes(hi + 1)) hi++; const at = q => [j[0][0] + (j[1][0] - j[0][0]) * q / k, j[0][1] + (j[1][1] - j[0][1]) * q / k]; return [at(lo), at(hi)]; });
  return { center: c, T, cuts, panels, joints: trim };
}
const insideRing = (r, p) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [d, e] = r[j]; if ((b > p[1]) !== (e > p[1]) && p[0] < (d - a) * (p[1] - b) / (e - b) + a) c = !c; } return c; };

// Concrete right round every bed. It stands on whatever lies outside: road, driveway, steps.
// Photographs show two kinds. Along the road that passes above them, the upper beds have a wall 0.45 to 0.6 m high, standing behind a low worn strip of curb; it stops `end` metres before the tip of the bed. Everything else is a rounded curb, only a little higher beside driveways and steps.
// Each loop: samples { p, m: way in, stretched at corners so the wall keeps its width, a, b: way in before and after the spot, lo, curb and wall: height of the two kinds, up: which one stands here, top, back }.
const BEDWALL = 0.2, STRIP = [0.18, 0.14], WALLED = { s1: { h: 0.60, end: 0.7 }, n2: { h: 0.56, end: 2.6, ivy: 0.34 }, s2: { h: 0.54, end: 0, ivy: 0.42 }, n3: { h: 0.46, end: 1.8, ivy: 0.26 } };
const mid = v => { v = v.filter(Number.isFinite).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 0; };
// How far the strip at a wall's foot has grown out.
const strip = h => smoothstep(0.32, 0.46, h);
// The outer edge of the brick, sampled every 0.3 m with a sample on every bed corner. H: how high the concrete along it stands above the road. The laser scan decides: flush beside drives and landings, a low curb where the ground behind lies deeper, a retaining wall where it lies higher. It may jump at a sample: H0 before it, H1 after it.
export function roadside(X, ground, classAt, CLS) {
  return [['north', X.north, -1], ['south', X.south, 1]].map(([side, e, sg]) => {
    const len = [0]; for (let i = 1; i < e.length; i++) len.push(len[i - 1] + dist(e[i - 1], e[i])); const L = len.at(-1);
    const at = s => { let i = 1; while (i < e.length - 1 && len[i] < s) i++; const t = clamp((s - len[i - 1]) / (len[i] - len[i - 1] || 1), 0, 1); return [e[i - 1][0] + (e[i][0] - e[i - 1][0]) * t, e[i - 1][1] + (e[i][1] - e[i - 1][1]) * t]; }, where = q => { let b = 0, d = 1e9; for (let i = 1; i < e.length; i++) { const a = e[i - 1], c = e[i], l = len[i] - len[i - 1] || 1, t = clamp(((q[0] - a[0]) * (c[0] - a[0]) + (q[1] - a[1]) * (c[1] - a[1])) / (l * l), 0, 1), r = Math.hypot(a[0] + (c[0] - a[0]) * t - q[0], a[1] + (c[1] - a[1]) * t - q[1]); if (r < d) { d = r; b = len[i - 1] + l * t; } } return b; };
    const knots = [0, L, ...[...X.beds, ...X.drives].filter(b => b.side === side && b.edge.length).flatMap(b => [where(b.edge[0]), where(b.edge.at(-1))])].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.15), S = [0];
    for (let k = 1; k < knots.length; k++) { const l = knots[k] - knots[k - 1], n = Math.max(1, Math.round(l / 0.3)); for (let j = 1; j <= n; j++) S.push(knots[k - 1] + l * j / n); }
    const p = S.map(at), n = p.length, N = normals(p, false, 2).map(v => [v[0] * sg, v[1] * sg]), cl = p.slice(1).map((q, i) => { const a = p[i], m = N[i], x = (a[0] + q[0]) / 2, z = (a[1] + q[1]) / 2, c = classAt(x + m[0] * 0.45, z + m[1] * 0.45); return X.beds.some(b => b.open && b.side === side && [0.05, 0.15, 0.3, 0.45].some(d => inPoly(b.ring, x + m[0] * d, z + m[1] * d))) ? CLS.LOT : c; });
    const road = smoothValues(p.map((q, i) => ground(CLS.BRICK, q[0] - N[i][0] * 0.3, q[1] - N[i][1] * 0.3)[0]), 2.5), rise = (i, d) => mid([-0.3, 0, 0.3].map(k => floor.at(p[i][0] + N[i][0] * d + N[i][1] * k, p[i][1] + N[i][1] * d - N[i][0] * k))) - road[i];
    const near = smoothValues(p.map((_, i) => rise(i, 0.3)), 2), far = smoothValues(p.map((_, i) => mid([0.5, 0.65, 0.8].map(d => rise(i, d)))), 4);
    const want = (i, c) => { const h = clamp(far[i] + 0.05, 0.1, 0.95); return c === CLS.BED ? lerp(0.19, h, smoothstep(0.28, 0.46, near[i])) : c === CLS.DRIVE ? lerp(0.015, h, smoothstep(0.13, 0.30, near[i])) : lerp(far[i] < -0.08 ? 0.15 : 0.015, h, smoothstep(0.08, 0.24, near[i])); };
    // A wall that ends at a drive ends upright: such spots get two values, one for either side, and each stretch between them is smoothed for itself.
    const part = [0]; for (let i = 1; i < n - 1; i++) if (cl[i - 1] !== cl[i] && (cl[i - 1] === CLS.DRIVE || cl[i] === CLS.DRIVE)) { const m = [i - 4, i - 3, i - 2].map(k => want(Math.max(0, k), cl[Math.max(0, k)])), q = [i + 2, i + 3, i + 4].map(k => want(Math.min(n - 1, k), cl[Math.min(n - 2, k)])); if (Math.abs(mid(m) - mid(q)) > 0.22) part.push(i); } part.push(n - 1);
    const H0 = new Array(n), H1 = new Array(n); // seen from the stretch before the sample, and after it
    for (let k = 1; k < part.length; k++) { const a = part[k - 1], b = part[k], v = []; for (let i = a; i <= b; i++) v.push(want(i, cl[Math.min(b - 1, Math.max(a, i))])); smoothValues(v, 3).forEach((h, j) => { if (j < b - a) H1[a + j] = h; if (j > 0) H0[a + j] = h; }); } H0[0] = H1[0]; H1[n - 1] = H0[n - 1];
    const outer = c => c !== CLS.BED && c !== CLS.ROAD && c !== CLS.BRICK;
    return { side, DRIVE: CLS.DRIVE, p, N, cl, road, H0, H1, own: p.map((_, i) => outer(cl[Math.min(i, n - 2)]) || outer(cl[Math.max(0, i - 1)])), outer };
  });
}
// How the surfaces meet the concrete along the road. Behind a wall the ground reaches its top; in front of its face (the strip takes 0.18 m) and inside the wall it is tucked away below the road; the brick itself comes up to the same line everywhere.
export function edgeHeights(sides, loops) {
  const seg = sides.flatMap(s => s.cl.map((_, i) => ({ a: s.p[i], b: s.p[i + 1], Na: s.N[i], Nb: s.N[i + 1], own: s.outer(s.cl[i]), drive: s.cl[i] === s.DRIVE, ya: s.road[i], yb: s.road[i + 1], Ha: s.H1[i], Hb: s.H0[i + 1] }))); for (const l of loops) for (const s of l.S) if (s.up) for (const q of seg) if (dist([(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], s.p) < 0.25) q.Ha = q.Hb = s.T - s.lo;
  const near = (x, z, r, drive) => { let d = r, b = null, t = 0; for (const q of seg) { if (drive !== undefined && q.drive !== drive) continue; const ux = q.b[0] - q.a[0], uz = q.b[1] - q.a[1], l2 = ux * ux + uz * uz || 1, k = clamp(((x - q.a[0]) * ux + (z - q.a[1]) * uz) / l2, 0, 1), l = Math.hypot(q.a[0] + ux * k - x, q.a[1] + uz * k - z); if (l < d - 1e-6) { d = l; b = q; t = k; } } if (!b) return null; const H = lerp(b.Ha, b.Hb, t), N = [lerp(b.Na[0], b.Nb[0], t), lerp(b.Na[1], b.Nb[1], t)]; return { d, own: b.own, road: lerp(b.ya, b.yb, t), H, F: strip(H), out: (x - lerp(b.a[0], b.b[0], t)) * N[0] + (z - lerp(b.a[1], b.b[1], t)) * N[1] }; };
  return {
    // two rows of points inside the wall, where the ground may step from one height to the other unseen
    rows: seg.flatMap(q => [0, 0.5].filter(t => lerp(q.Ha, q.Hb, t) > 0.08).flatMap(t => [0.03, 0.12].map(d => { const w = STRIP[0] * strip(lerp(q.Ha, q.Hb, t)) + d; return [lerp(q.a[0], q.b[0], t) + lerp(q.Na[0], q.Nb[0], t) * w, lerp(q.a[1], q.b[1], t) + lerp(q.Na[1], q.Nb[1], t) * w]; }))),
    brick(x, z, h) { const b = near(x, z, 1.0); return b ? h + (b.road - h) * (1 - smoothstep(0.05, 0.95, b.d)) : h; },
    behind(x, z, h, bed, drive = false) { const b = near(x, z, 1.3, drive); if (!b) return h; if (b.H > 0.08 && b.out < STRIP[0] * b.F + 0.06) return b.road - 0.14; return b.own && !bed ? h + (b.road + b.H - (b.H > 0.08 ? 0.035 : 0.006) - h) * (1 - smoothstep(0.3, 1.3, b.d)) : h; },
  };
}
export function bedLoops(X, ground, classAt, CLS, sides) {
  return X.beds.map(b => {
    let r = b.ring.filter((p, i, a) => dist(p, a[(i + 1) % a.length]) > 0.06), n = r.length; const A = r.reduce((v, p, i) => { const q = r[(i + 1) % n]; return v + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, S = [];
    for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], l = dist(p, q), k = Math.max(1, Math.round(l / 0.3)); for (let j = 0; j < k; j++) S.push({ p: [p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k] }); }
    n = S.length; const way = (p, q) => { const l = dist(p, q) || 1; return [-(q[1] - p[1]) / l * A, (q[0] - p[0]) / l * A]; };
    S.forEach((s, i) => { s.a = way(S[(i + n - 1) % n].p, s.p); s.b = way(s.p, S[(i + 1) % n].p); let x = s.a[0] + s.b[0], z = s.a[1] + s.b[1]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const k = Math.min(3.4, 1 / Math.max(0.05, x * s.b[0] + z * s.b[1])); s.in = [x, z]; s.m = [x * k, z * k]; s.c = classAt(s.p[0] - x * 0.45, s.p[1] - z * 0.45); if (s.c === CLS.BED || s.c === 255) s.c = CLS.LOT; });
    const round = (v, g) => { const w = Math.min(n, 24), e = [...v.slice(-w), ...v, ...v.slice(0, w)]; return smoothValues(e, g).slice(w, w + n); };
    const out = round(S.map(s => ground(s.c, s.p[0] - s.in[0] * 0.3, s.p[1] - s.in[1] * 0.3)[0]), 2), inn = round(S.map(s => ground(CLS.BED, s.p[0] + s.in[0] * 0.8, s.p[1] + s.in[1] * 0.8)[0]), 3);
    const W = WALLED[b.id], e = b.edge, ap = e.length ? apex(b) : 0, left = e.map(() => 0); for (let i = ap - 1; i >= 0; i--) left[i] = left[i + 1] + dist(e[i], e[i + 1]);
    const tip = e[ap], edge = sides.find(q => q.side === b.side), spot = s => { let k = 0, d = 1e9; edge.p.forEach((q, i) => { const l = dist(q, s.p); if (l < d) { d = l; k = i; } }); return k; }, brick = !edge ? [] : S.filter(s => { if (e.length && (dist(s.p, e[0]) < 0.08 || dist(s.p, e.at(-1)) < 0.08)) s.c = CLS.BRICK; return s.c === CLS.BRICK; }).map(s => { const k = spot(s), bed = edge.cl[Math.min(k, edge.cl.length - 1)] === CLS.BED; s.H = bed ? edge.H1[k] : edge.H0[k]; s.F = strip(s.H); return s; });
    const own = round(S.map((s, i) => { const d = inn[i] - out[i] + 0.06; if (s.c === CLS.BRICK) return 0.20; if (s.c !== CLS.DRIVE) return clamp(d, 0.14, 0.50); return b.id === 's2' ? clamp(0.54 - 0.06 * dist(s.p, tip), 0.24, 0.54) : clamp(d, 0.22, 0.38); }), 2);
    const high = S.map((s, i) => { if (s.H !== undefined) return s.H; let q = null, d = 1.5; for (const t of brick) { const l = dist(t.p, s.p); if (l < d) { d = l; q = t; } } return q ? lerp(q.H, own[i], smoothstep(0, 1.5, d)) : own[i]; });
    S.forEach((s, i) => { let k = 0; if (W && s.c === CLS.BRICK) { e.forEach((q, j) => { if (dist(q, s.p) < dist(e[k], s.p)) k = j; }); s.up = k <= ap && left[k] >= W.end && k > 1; } s.lo = out[i]; s.inn = inn[i]; s.T = out[i] + (s.up ? W.h : high[i]); s.F = s.up ? 1 : s.F ?? 0; s.part = s.up ? 1 : high[i] > 0.3 && s.c === CLS.BRICK ? 3 : 0; });
    return { id: b.id, S, ivy: W?.ivy ?? 0, sign: A, open: b.open, brick: CLS.BRICK };
  });
}
// Once the surfaces are final, the curbs away from the road are set onto what really lies beside them.
export function seat(loops, surface, CLS) {
  for (const { S, open } of loops) { if (open) continue; const n = S.length, raw = S.map(s => { if (s.c === CLS.BRICK) return NaN; const v = [0.05, 0.16, 0.3].map(d => surface(s.p[0] - s.in[0] * d, s.p[1] - s.in[1] * d)).filter(Number.isFinite); return v.length ? Math.max(...v) - s.lo : NaN; });
    const up = S.map((s, i) => { let a = 0, w = 0; for (let k = -3; k <= 3; k++) { const v = raw[(i + k + n) % n]; if (Number.isFinite(v)) { const g = Math.exp(-k * k / 3); a += v * g; w += g; } } return w ? a / w : 0; });
    S.forEach((s, i) => { if (s.c === CLS.BRICK) return; const d = up[i], T = s.T; s.lo += d; s.T = Math.max(T, s.lo + 0.12); }); }
}
// The tip of a bed, where the road turns round it.
const apex = b => { let k = 0; b.edge.forEach((q, i) => { if (b.side === 'north' ? q[1] > b.edge[k][1] : q[1] < b.edge[k][1]) k = i; }); return k; };
// The soil may not stand higher than the wall that holds it: how high it may be at a spot, and how far the nearest wall is.
export function bedLid(loops) { const all = loops.filter(l => !l.open).flatMap(l => l.S); return (x, z) => { let b = 9, t = 0; for (const s of all) { const d = Math.hypot(s.p[0] - x, s.p[1] - z); if (d < b) { b = d; t = s.T - s.F * STRIP[0] * 0.9; } } return b > 2.5 ? Infinity : t - 0.045 + Math.max(0, b - 0.3) * 0.9; }; }

export function crookedDetail({ X, plan, ground, classAt, CLS, MAT, log, loops, lid, sides, surface }) {
  const { center, cuts, panels } = plan, edges = [X.north, X.south];
  const panelOf = (x, z) => { const q = project(center, x, z), k = q.i + (q.t > 0.5 ? 1 : 0); let lo = 0; while (lo < panels.length - 1 && k >= cuts[lo + 1]) lo++; return lo; };
  // Which panel a spot is in: the joints decide, not the nearest point of the centreline.
  const past = (j, x, z) => { const [a, b] = plan.joints[j], c = cuts[j + 1], t = plan.T[c], s = (x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0]), f = t[0] * (b[1] - a[1]) - t[1] * (b[0] - a[0]); return s * f > 0; }, sideOf = (k, x, z) => { for (let i = 0; i < 2; i++) { if (k < panels.length - 1 && past(k, x, z)) k++; else if (k > 0 && !past(k - 1, x, z)) k--; else break; } return k; };
  const seam = (j, x, z) => { const [a, b] = plan.joints[j], l = dist(a, b) || 1; return Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / l; }, toJoint = (k, x, z) => Math.min(k > 0 ? seam(k - 1, x, z) : 9, k < panels.length - 1 ? seam(k, x, z) : 9); // metres to the joints at either end of panel k
  // Brick triangles carry their panel's own straight coordinates, so courses stay square within a panel and break at the joints.
  function panelTri(m, v) {
    const x = (v[0][0] + v[1][0] + v[2][0]) / 3, z = (v[0][2] + v[1][2] + v[2][2]) / 3, k = sideOf(panelOf(x, z), x, z), p = panels[k]; m.brick ??= new Map();
    const id = v.map(q => { const key = `${k}|${q[0].toFixed(3)}|${q[2].toFixed(3)}`; let i = m.brick.get(key); if (i !== undefined) return i; const dx = q[0] - p.c[0], dz = q[2] - p.c[1], along = dx * p.t[0] + dz * p.t[1], across = -dx * p.t[1] + dz * p.t[0], pr = project(center, q[0], q[2]), edge = Math.min(project(edges[0], q[0], q[2]).d, project(edges[1], q[0], q[2]).d), n = q[3] || [0, 1, 0]; i = m.v(q[0], q[1], q[2], n[0], n[1], n[2], [across, along, pr.d * pr.side, edge], [MAT.BRICK, p.tone, Math.round(Math.min(1.27, toJoint(k, q[0], q[2])) * 200), 0]); m.brick.set(key, i); return i; });
    m.tri(id[0], id[1], id[2]);
  }
  const json = { hedges: [], ivy: [], beds: [], rails: [], posts: X.posts, center: center.map(p => [p[0], ground(CLS.BRICK, p[0], p[1])[0], p[1]]) };

  // A low wall swept along a line. Rows: [x, z, front bottom, top, back bottom]; `n` points away from the front face.
  function wall(tileOf, rows, N, w, mat, sub, caps = [true, true]) {
    if (rows.length < 2) return; let al = 0, prev = null; const b = Math.min(0.025, w * 0.2);
    rows.forEach((r, i) => {
      const [x, z, lo, top, back] = r, [nx, nz] = N[i]; if (i) al += dist(rows[i - 1], r);
      const sec = [[0, lo - 0.05, -1, 0], [0.0, Math.max(lo, top - b), -1, 0.05], [b * 0.35, top - b * 0.3, -0.7, 0.7], [b, top, -0.15, 1], [w - b, top, 0.15, 1], [w - b * 0.35, top - b * 0.3, 0.7, 0.7], [w, Math.max(back, top - b), 1, 0.05], [w, back - 0.05, 1, 0]];
      const q = sec.map(([d, y, hn, vn]) => [x + nx * d, y, z + nz * d, nx * hn, vn, nz * hn, y - lo]); const m = tileOf(rows[0][0], rows[0][1]), id = q.map((s, j) => m.v(s[0], s[1], s[2], s[3], s[4], s[5], [al, s[6], top - lo, j < 4 ? 0 : 1], [mat, sub, 0, 0]));
      if (prev) for (let j = 0; j < sec.length - 1; j++) m.quad(prev[j], id[j], id[j + 1], prev[j + 1]);
      if ((i === 0 && caps[0]) || (i === rows.length - 1 && caps[1])) { const s = i === 0 ? -1 : 1, o = rows[i === 0 ? 1 : i - 1], l = dist(o, r) || 1, tx = (r[0] - o[0]) / l, tz = (r[1] - o[1]) / l, c = q.map(k => m.v(k[0], k[1], k[2], tx, 0, tz, [k[0] * tz - k[2] * tx, k[6], top - lo, 2], [mat, sub, 0, 0])); for (let j = 1; j < c.length - 1; j++) m.tri(c[0], c[j], c[j + 1]); }
      prev = id;
    });
  }
  // One run of curb or wall between samples i0 and i1 of a loop. A sample has lo: the road, T: the top, F: 0..1 how far the strip at the foot has grown out, inn: the ground behind.
  // Points of the outline: [way in, height, normal across, normal up, part], part 0 curb, 1 old wall, 2 the strip at a wall's foot, 3 the smoother retaining walls, -1: a new face starts here.
  function wallRun(tileOf, S, i0, i1, closed) {
    const n = S.length, at = i => S[((i % n) + n) % n], m = tileOf(at(i0).p[0], at(i0).p[1]), w = BEDWALL, [sw, sh] = STRIP; let al = 0;
    const shape = s => { const { T, F, part: q } = s, y = s.lo, h = sh * F, d = sw * F, r = q ? 0.03 : 0.05, back = Math.min(s.inn, T - 0.05); return [[0, y - 0.45, -1, 0, -1], [0, y + h - 0.035, -1, 0.05, 2], [0.013, y + h - 0.010, -0.7, 0.7, 2], [Math.max(0.014, 0.045 * F), y + h, -0.1, 1, 2], [d + 0.015, y + h + 0.014 * F, 0, 1, 2], [d, F > 0.02 ? y + h - 0.04 : y - 0.45, -1, 0, -1], [d, Math.max(y, T - r), -1, 0.05, q], [d + r * 0.30, T - r * 0.30, -0.7, 0.7, q], [d + r, T, -0.15, 1, q], [d + w - 0.03, T, 0.15, 1, q], [d + w - 0.01, T - 0.01, 0.7, 0.7, q], [d + w, Math.max(back, T - 0.03), 1, 0.05, q], [d + w, back - 0.06, 1, 0, q]]; };
    const col = (s, nn) => shape(s).map(([d, y, hn, vn, part], j, P) => { if (part < 0) part = P[j + 1][4]; return m.v(s.p[0] + s.m[0] * d, y, s.p[1] + s.m[1] * d, nn[0] * hn, vn, nn[1] * hn, [al, y - s.lo, part === 2 ? sh * s.F : s.T - s.lo, 0], [MAT.KERB, part, 0, 0]); });
    const soft = s => { const c = s.a[0] * s.b[0] + s.a[1] * s.b[1]; return c > 0.86 ? s.in : null; }, face = (s, dir) => { const t = [s.in[1] * dir, -s.in[0] * dir], d = sw * s.F, rect = (d0, d1, y1, part) => m.quad(...[[d0, s.lo - 0.1], [d1, s.lo - 0.1], [d1, y1], [d0, y1]].map(([d, y]) => m.v(s.p[0] + s.in[0] * d, y, s.p[1] + s.in[1] * d, t[0], 0, t[1], [al + d, y - s.lo, part === 2 ? sh : s.T - s.lo, 0], [MAT.KERB, part, 0, 0]))); if (s.F > 0.1) rect(0, d, s.lo + sh * s.F, 2); rect(d, d + w, s.T, s.part); };
    let prev = col(at(i0), closed ? soft(at(i0)) ?? at(i0).b : at(i0).b); if (!closed) { face(at(i0), 1); face(at(i0), -1); }
    for (let i = i0 + 1; i <= i1; i++) { const s = at(i); al += dist(at(i - 1).p, s.p); const k = soft(s), end = col(s, k ?? s.a); for (let j = 1; j < prev.length; j++) if (j !== 5) m.quad(prev[j - 1], end[j - 1], end[j], prev[j]); prev = k ? end : col(s, s.b); }
    if (!closed) { face(at(i1), 1); face(at(i1), -1); }
  }
  function ringWall(tileOf, L) {
    if (L.open) return;
    const S = L.S, n = S.length, i0 = S.findIndex((s, i) => s.up && !S[(i + n - 1) % n].up); if (i0 < 0) return wallRun(tileOf, S, 0, n, true);
    for (let i = i0; i < i0 + n;) { const up = !!S[i % n].up; let j = i; while (j < i0 + n && !!S[j % n].up === up) j++; wallRun(tileOf, S, i, up ? j - 1 : Math.min(j, i0 + n), false); if (up) { if (j < i0 + n) { const a = S[(j - 1) % n], b = S[j % n]; wallRun(tileOf, [{ ...a, T: a.lo + b.T - b.lo, F: b.F, part: b.part }, b], 0, 1, false); } if (L.ivy) { const p = []; for (let k = i; k < j; k++) { const s = S[k % n]; p.push([s.p[0] + s.in[0] * (STRIP[0] - 0.005), s.T, s.p[1] + s.in[1] * (STRIP[0] - 0.005)]); } const t = [p[1][0] - p[0][0], p[1][2] - p[0][2]], q = S[i % n].in; if (t[1] * -q[0] - t[0] * -q[1] < 0) p.reverse(); json.ivy.push({ bed: L.id, drop: L.ivy, p }); } } i = j; }
  }
  // Split a line into runs of one neighbour class.
  const spans = (p, cl) => { const o = []; let s = 0; for (let i = 1; i <= p.length; i++) if (i === p.length || cl[i] !== cl[s]) { o.push([s, i - 1, cl[s]]); s = i; } return o; };

  function kerbs(tileOf) {
    for (const E of sides) for (let i = 0; i < E.cl.length;) { // where no bed borders the road
      if (!E.outer(E.cl[i])) { i++; continue; } let j = i; while (j < E.cl.length && E.outer(E.cl[j])) j++;
      const S = []; const put = (k, H) => { const N = E.N[k], T = E.road[k] + H; S.push({ p: E.p[k], a: N, b: N, in: N, m: N, lo: E.road[k], inn: T - 0.03, T, F: strip(H), part: H > 0.3 ? 3 : 0 }); }; for (let k = i; k <= j; k++) { if (k > i) put(k, E.H0[k]); if (k > i && k < j && Math.abs(E.H1[k] - E.H0[k]) > 0.02) { wallRun(tileOf, S, 0, S.length - 1, false); S.length = 0; } if (k < j && (k === i || !S.length)) put(k, E.H1[k]); } wallRun(tileOf, S, 0, S.length - 1, false); i = j;
    }
    for (const l of loops) ringWall(tileOf, l);
    for (const b of X.beds) {
      const ring = b.edge.length ? [b.edge.at(-1), ...b.back, b.edge[0]] : [...b.back, b.back[0]];
      // Clipped hedges stand just inside the kerb. Those on the uphill sides are as tall as the laser scan found them, the low ones along the other sides were read off photographs.
      const along = (line, w) => line.length < 3 ? [] : offsetInside(b.ring, line, 0.22 + w / 2).map(q => [q[0], Math.min(lid(q[0], q[1]), ground(CLS.BED, q[0], q[1])[0]), q[1]]), lay = (l, w, leaf) => { if (l.length > 2) json.hedges.push({ bed: b.id, w, leaf, p: l }); };
      const seen = ([x, y, z], w) => { const v = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) * 0.18 <= w / 2 + 0.05) v.push(scan.at(x + i * 0.18, z + j * 0.18) - y); v.sort((p, q) => p - q); const h = v[Math.floor(v.length * 0.7)]; return h > 2.2 ? NaN : h; };
      const tall = (l, w, lo, hi) => { const raw = l.map(q => seen(q, w)); let n = l.length; while (n > 6 && raw[n - 1] < 0.35) n--; const ok = raw.slice(0, n).map((h, i) => [h, i]).filter(q => q[0] >= 0.35), mid = l.slice(0, n).map((_, i) => { const near = ok.slice().sort((p, q) => Math.abs(p[1] - i) - Math.abs(q[1] - i)).slice(0, 7).map(q => q[0]).sort((p, q) => p - q); return near.length ? near[near.length >> 1] : (lo + hi) / 2; }), h = smoothValues(mid, 4); return l.slice(0, n).map((q, i) => [...q, clamp(h[i], lo, hi)]); };
      const e = b.edge; if (e.length) {
        const ap = apex(b); let from = ap > 2 ? ap : 0;
        if (b.hedge.includes('uphill') && ap > 2) { const ivy = IVY.has(b.id), w = { s1: 0.85, s8: 0.72, n2: 0.68 }[b.id] ?? (ivy ? 0.70 : 0.60), l = tall(along(e.slice(0, ap + 1), w), w, 0.60, ivy ? 1.55 : 1.10); lay(l, w, ivy ? 'ivy' : 'box'); const t = l.at(-1); if (t) e.forEach((q, i) => { if (Math.hypot(q[0] - t[0], q[1] - t[2]) < Math.hypot(e[from][0] - t[0], e[from][1] - t[2])) from = i; }); const s = from; while (from > 0 && dist(e[from], e[s]) < 0.55) from--; }
        if (b.hedge.includes('downhill')) { const [w, h] = b.id === 'n6' ? [0.48, 0.52] : [0.42, 0.42]; lay(along(e.slice(from), w).map(q => [...q, h]), w, 'box'); }
      }
      const rest = resample(ring, 0.4), rc = rest.map((q, i) => { const n = normals(rest, false, 2)[i], k = insideRing(b.ring, [q[0] + n[0] * 0.15, q[1] + n[1] * 0.15]) ? -1 : 1; return classAt(q[0] + n[0] * 0.4 * k, q[1] + n[1] * 0.4 * k); });
      for (const [i0, i1, c] of spans(rest, rc)) if (i1 - i0 > 3 && ((c === CLS.DRIVE && b.hedge.includes('driveway')) || (c !== CLS.DRIVE && c !== CLS.BRICK && b.hedge.includes('back')) || b.hedge.includes('all'))) { const [w, h] = b.id === 'n1' ? [0.95, 1.0] : c === CLS.DRIVE ? [0.40, 0.42] : b.id === 's8' ? [0.50, 0.62] : [0.50, 0.50]; lay(along(rest.slice(i0, i1 + 1), w).map(q => [...q, h]), w, 'box'); }
      json.beds.push({ id: b.id, ring: b.ring, side: b.side || 'south' });
    }
  }
  const offsetInside = (ring, line, d) => { const p = resample(line, 0.4), N = normals(p, false, 2), o = []; p.forEach((q, i) => { let n = N[i]; if (!insideRing(ring, [q[0] + n[0] * 0.12, q[1] + n[1] * 0.12])) n = [-n[0], -n[1]]; const r = [q[0] + n[0] * d, q[1] + n[1] * d]; if (insideRing(ring, r) && (!o.length || dist(o.at(-1), r) > 0.15)) o.push(r); }); return o; };

  // Flights follow the measured slope: each tread is level, and a riser appears wherever the ground has dropped by one step.
  function stairs(tileOf, w, { riser = 0.165, mat = 'concrete' } = {}) {
    const c = resample(w.p, 0.12), T = c.map((_, i) => { const a = c[Math.max(0, i - 2)], b = c[Math.min(c.length - 1, i + 2)], l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    let h = smoothValues(c.map(q => ground(CLS.STAIR, q[0], q[1], 0.5)[0]), 6);
    for (const [i, f] of [[0, -1], [c.length - 1, 1]]) { const v = [-0.3, 0, 0.3].map(k => surface(c[i][0] + T[i][0] * f * 0.2 - T[i][1] * w.w * k, c[i][1] + T[i][1] * f * 0.2 + T[i][0] * w.w * k)).filter(Number.isFinite); if (!v.length) continue; const d = mid(v) - h[i]; if (Math.abs(d) < 0.6) h = h.map((y, k) => y + d * (1 - smoothstep(0, 1.6, Math.abs(k - i) * 0.12))); } // both ends meet the paving they lead to
    const down = h[0] >= h.at(-1); if (!down) h = h.slice().reverse(); // force one direction, splitting any wobble evenly
    const lo = h.slice(), hi = h.slice(); for (let i = 1; i < h.length; i++) lo[i] = Math.min(lo[i - 1], lo[i]); for (let i = h.length - 2; i >= 0; i--) hi[i] = Math.max(hi[i + 1], hi[i]); h = h.map((_, i) => (lo[i] + hi[i]) / 2); if (!down) h.reverse();
    const n = Math.max(1, Math.round(Math.abs(h[0] - h.at(-1)) / riser)), r = (h[0] - h.at(-1)) / n, lv = h.map(v => Math.min(n, Math.max(0, Math.round((h[0] - v) / (r || 1))))), M = mat === 'brick' ? 1 : mat === 'red' ? 2 : 0, hw = w.w / 2; let s0 = 0;
    const P = (i, d, y) => [c[i][0] - T[i][1] * d, y, c[i][1] + T[i][0] * d];
    for (let i = 1; i <= c.length; i++) {
      if (i < c.length && lv[i] === lv[s0]) continue; const e = Math.min(i, c.length - 1), y = h[0] - lv[s0] * r, next = i < c.length ? h[0] - lv[i] * r : y, m = tileOf(c[s0][0], c[s0][1]), seed = (lv[s0] * 37 + s0) & 255; const len = (e - s0) * 0.12; let a = null; const st = Math.max(1, Math.min(4, e - s0));
      for (let k = s0; ; k = Math.min(e, k + st)) { const al = (k - s0) * 0.12, L = P(k, hw, y), R = P(k, -hw, y), t = [MAT.STAIR, M, 0, seed], v = [m.v(...L, 0, 1, 0, [0, al, len, w.w], t), m.v(...R, 0, 1, 0, [w.w, al, len, w.w], t)]; const lb = Math.min(y, next) - 0.55, sd = [m.v(...L, -T[k][1], 0, T[k][0], [al, 0, 0, 2], [MAT.STAIR, M, 2, seed]), m.v(L[0], lb, L[2], -T[k][1], 0, T[k][0], [al, y - lb, 0, 2], [MAT.STAIR, M, 2, seed]), m.v(...R, T[k][1], 0, -T[k][0], [al, 0, 0, 2], [MAT.STAIR, M, 2, seed]), m.v(R[0], lb, R[2], T[k][1], 0, -T[k][0], [al, y - lb, 0, 2], [MAT.STAIR, M, 2, seed])]; if (a) { m.quad(a.v[0], a.v[1], v[1], v[0]); m.quad(a.sd[0], sd[0], sd[1], a.sd[1]); m.quad(a.sd[2], sd[2], sd[3], a.sd[3]); } a = { v, sd }; if (k === e) break; }
      if (i < c.length) { const f = next < y ? 1 : -1, yt = Math.max(y, next), yb = Math.min(y, next), A = P(e, hw, yt), B = P(e, -hw, yt); m.face([[A[0], yb, A[2]], [B[0], yb, B[2]], B, A], [T[e][0] * f, 0, T[e][1] * f], [[0, 0, yt - yb, 1], [w.w, 0, yt - yb, 1], [w.w, yt - yb, yt - yb, 1], [0, yt - yb, yt - yb, 1]], [MAT.STAIR, M, 1, seed]); }
      s0 = i;
    }
    // A flight often ends a little above the ground that takes over: both ends get a face down into it.
    for (const [i, f] of [[0, -1], [c.length - 1, 1]]) { const y = h[0] - lv[i] * r, A = P(i, hw, y), B = P(i, -hw, y); tileOf(A[0], A[2]).face([[A[0], y - 0.6, A[2]], [B[0], y - 0.6, B[2]], B, A], [T[i][0] * f, 0, T[i][1] * f], [[0, 0, 0.6, 1], [w.w, 0, 0.6, 1], [w.w, 0.6, 0.6, 1], [0, 0.6, 0.6, 1]], [MAT.STAIR, M, 1, 0]); }
    return { c, h, n };
  }
  const flights = []; let nst = 0;
  const railLine = (f, w, side) => resample(f.c.map((q, i) => { const a = f.c[Math.max(0, i - 2)], b = f.c[Math.min(f.c.length - 1, i + 2)], l = dist(a, b) || 1, d = side * (w.w / 2 - 0.07); return [q[0] - (b[1] - a[1]) / l * d, f.h[i], q[1] + (b[0] - a[0]) / l * d]; }).map(q => [q[0], q[2], q[1]]), 0.6).map(q => [q[0], q[2], q[1]]);
  return {
    panelTri, brick: () => [0, 0, 0, 0], json,
    build({ tileOf, extra = [] }) {
      kerbs(tileOf); for (const w of [...X.walks, ...extra]) { const f = stairs(tileOf, w, { mat: w.mat, riser: w.riser }); nst += f.n; flights.push(f); (json.walks ??= []).push({ id: w.id, w: w.w, p: resample(f.c, 0.5).map(q => [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]) }); json.rails.push({ id: w.id, side: w.id?.startsWith('n') ? 1 : -1, p: railLine(f, w, w.id?.startsWith('n') ? 1 : -1) }); }
      log('stairs', flights.length, 'flights', nst, 'steps; hedges', json.hedges.length);
    },
  };
}
export { offset, round };
