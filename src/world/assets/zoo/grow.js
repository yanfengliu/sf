// Grows one animal of the zoo: its skin with all a corner has to know, the seeds of its patches, and what is drawn hair by hair. A few seconds: runs in a worker (grow.worker.js) or in Node. No three.js.
import { Field, add, clamp, dot, sub, unit } from './form.js';
import { net } from './net.js';
import * as giraffe from './giraffe.js';
import * as zebra from './zebra.js';

const { min, max, abs, hypot, round, floor, sqrt } = Math;
export const KINDS = { giraffe: { form: giraffe.giraffe, ...giraffe }, zebra: { form: zebra.zebra, ...zebra } };
const chance = s => { let a = s * 7919 + 13 | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const oct = n => { const s = abs(n[0]) + abs(n[1]) + abs(n[2]) || 1, x = n[0] / s, y = n[1] / s; return n[2] >= 0 ? [x, y] : [(1 - abs(y)) * (x >= 0 ? 1 : -1), (1 - abs(x)) * (y >= 0 ? 1 : -1)]; };

// shape: what the animal is like (giraffe.js), grades: the same animal as often as wanted, 1 near the lens, 2 a few steps away, 5 far off; hairs: share of the hairs, 0 for none
export function grow({ kind = 'giraffe', shape = {}, seed = 1, grades = [1], hairs = 1 } = {}) {
  const log = [], K = KINDS[kind], f = K.form(shape), F = new Field(f), rnd = chance(seed); let t0 = performance.now(); const tick = n => { const t = performance.now(); log.push([n, round(t - t0)]); t0 = t; };
  const B = f.names.length;
  // ---- what a place of the skin is. Places near each other ask the same list of parts
  const cells = new Map(), cell = p => { const k = floor(p[0] * 12) + 64 + 256 * (floor(p[1] * 12) + 32 + 256 * (floor(p[2] * 12) + 64)); let c = cells.get(k); if (!c) { const q = p.map(v => (floor(v * 12) + 0.5) / 12); cells.set(k, c = { near: F.near(...q, 0.16), air: F.round(...q, 0.45), take: F.round(...q, 0.09, 1) }); } return c; };
  const w = new Float64Array(B), o = {}, know = (p, n) => { const c = cell(p); F.feel(...p, c.near, w, o); const cut = {}; for (const i of c.take) { const z = F.parts[i].zone, d = -F.one(i, ...p), a = abs(d); for (const k in z) if (!(cut[k] < a)) cut[k] = a; } const hold = []; const l = K.lids?.(f, p); if (l) { const u = l.up + l.low; for (let b = 0; b < B; b++) w[b] *= 1 - u; w[f.index['lidU' + l.S]] += l.up; w[f.index['lidD' + l.S]] += l.low; }
    for (let b = 0; b < B; b++) { if (w[b] < 0.004) continue; let i = hold.length; while (i > 0 && hold[i - 1][1] < w[b]) i--; hold.splice(i, 0, [b, w[b]]); } hold.length = min(4, hold.length); return { zone: o.zone, comb: o.comb, hair: o.hair, hold, cut, air: c.air }; };
  const FAR = [0.025, 0.07, 0.15, 0.27, 0.42], SHARE = [0.26, 0.24, 0.20, 0.17, 0.13], open = (p, n, air) => { let a = 1; for (let i = 0; i < 5; i++) { const h = FAR[i], d = F.clear(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h, air); a -= SHARE[i] * (1 - clamp(d / h)); } return clamp(a); };
  const seeds = grades.length ? spots(K, f, F, know, rnd) : { table: new Float32Array(SEED * 4) }; tick('spots');
  const skin = grade => { const m = net(F, { ...K.box(f), fine: K.fineness(f, grade) }); tick('net');
  const V = m.n, v3 = (a, v) => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]], aN = new Int16Array(V * 4), aB = new Uint8Array(V * 4), aW = new Uint8Array(V * 4), aV = new Uint8Array(V * 4), aC = new Uint8Array(V * 4), aZ = new Uint8Array(V * 4), aS = new Uint16Array(V * 2), byte = x => round(clamp(x) * 255);
  for (let v = 0; v < V; v++) {
    const p = v3(m.p, v), n = v3(m.nor, v), k = know(p, n), c = K.paint(f, p, n, k.zone, k.cut), q = oct(n), C = k.comb; let t = add(C, n, -dot(C, n)); t = hypot(...t) > 1e-4 ? unit(t) : unit(sub([0, -1, 0], n.map(a => -a * n[1]))); const r = oct(t); aN.set([q[0], q[1], r[0], r[1]].map(a => round(clamp(a, -1, 1) * 32767)), v * 4);
    const s = k.hold.reduce((a, b) => a + b[1], 0); let left = 255; k.hold.forEach(([b, x], i) => { const y = i === k.hold.length - 1 ? left : min(left, round(x / s * 255)); aB[v * 4 + i] = b; aW[v * 4 + i] = y; left -= y; });
    aV.set([byte(open(p, n, k.air)), byte(k.hair / 0.03), byte(c.wet), byte(c.bare)], v * 4); aC.set([...c.c.map(a => byte(sqrt(a))), byte(c.much)], v * 4); aZ.set([byte(c.deep), byte(c.black ?? 0), 0, 0], v * 4); aS[v * 2] = max(0, seeds.nearest(...p, ...n, c.size)); aS[v * 2 + 1] = round(clamp(c.phase ?? 0, -127, 127) * 256) + 32768;
  } tick('skin'); return { grade, n: V, p: m.p, aN, aB, aW, aV, aC, aZ, aS, i: m.i }; };
  const levels = grades.map(skin), G = hairs > 0 ? strands(K, f, F, know, rnd, hairs, open) : null; tick('hairs');
  return { kind, pose: K.POSE, names: f.names, up: f.up, rest: Float64Array.from(f.rest.flat()), levels, seeds: seeds.table, across: SEED, eyes: K.eyes(f), hair: G, neck: { length: f.neck?.length ?? 0 }, head: f.head ? { scale: f.head.scale, lips: kind === 'zebra' ? f.head.H(0, -74, 352) : f.head.H(0, -66, 372), brow: f.head.H(0, 40, 0), way: f.head.hv([0, 0, 1]) } : null, log };
}

// ---- the patches: every one grows from a seed on the skin until it meets its neighbours. The same seeds for every grade of detail
const SEED = 8, NEXT = 16; // numbers a seed: [place, how far it may grow], [way out of the skin, half the line], [shade, hue, chance, size], then 16 neighbours
function spots(K, f, F, know, rnd) {
  const coarse = net(F, { ...K.box(f), fine: K.fineness(f, 4), smooth: 1 }), n = coarse.n, P = coarse.p, N = coarse.nor, D = new Float32Array(n), L = new Float32Array(n); for (let v = 0; v < n; v++) { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], q = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], k = know(p, q), c = K.paint(f, p, q, k.zone, k.cut); D[v] = c.size; L[v] = c.line || c.size * 0.08; }
  // area of every corner, and who its neighbours are
  const area = new Float32Array(n), deg = new Uint16Array(n + 1); for (let i = 0; i < coarse.i.length; i += 3) { const [a, b, c] = [coarse.i[i], coarse.i[i + 1], coarse.i[i + 2]], u = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), w = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]), s = hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 6; area[a] += s; area[b] += s; area[c] += s; }
  const CELL = 0.1, hash = new Map(), key = (x, y, z) => floor(x / CELL) + 50 + 128 * (floor(y / CELL) + 50 + 128 * (floor(z / CELL) + 50)), each = (x, y, z, r, go) => { const k = Math.ceil(r / CELL); for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) for (let c = -k; c <= k; c++) { const l = hash.get(key(x + a * CELL, y + b * CELL, z + c * CELL)); if (l) for (const s of l) go(s); } }, put = (i, x, y, z) => { const k = key(x, y, z); let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(i); };
  // Two places on opposite sides of a thin leg are far apart along the skin: how much that counts
  const apart = (px, py, pz, nx, ny, nz, s) => { const a = px - s.p[0], b = py - s.p[1], c = pz - s.p[2], t = (1 - (nx * s.n[0] + ny * s.n[1] + nz * s.n[2])) * s.d * 0.6; return a * a + b * b + c * c + t * t; };
  const order = Uint32Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = order[i]; order[i] = order[j]; order[j] = t; }
  let seeds = []; for (const v of order) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], d = D[v] * (0.78 + 0.34 * rnd()); let ok = true; each(x, y, z, d, i => { if (ok && apart(x, y, z, N[v * 3], N[v * 3 + 1], N[v * 3 + 2], seeds[i]) < (0.5 * (d + seeds[i].d)) ** 2 * 0.64) ok = false; }); if (!ok) continue; put(seeds.length, x, y, z); seeds.push({ p: [x, y, z], n: [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], d, v }); }
  const own = new Int32Array(n), nearest = (x, y, z, a, b, c, d) => { let best = 1e9, at = -1; for (let r = d * 1.1; at < 0 && r < 0.9; r *= 2) each(x, y, z, r, i => { const q = apart(x, y, z, a, b, c, seeds[i]); if (q < best) { best = q; at = i; } }); return at; };
  for (let t = 0; t < 2; t++) { const sum = seeds.map(() => [0, 0, 0, 0]); for (let v = 0; v < n; v++) { const i = own[v] = nearest(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], N[v * 3], N[v * 3 + 1], N[v * 3 + 2], D[v]); if (i < 0) continue; const s = sum[i], a = area[v] / D[v] ** 2; for (let k = 0; k < 3; k++) s[k] += P[v * 3 + k] * a; s[3] += a; } const best = seeds.map(() => [1e9, -1]); for (let v = 0; v < n; v++) { const i = own[v]; if (i < 0) continue; const s = sum[i], d = hypot(P[v * 3] - s[0] / s[3], P[v * 3 + 1] - s[1] / s[3], P[v * 3 + 2] - s[2] / s[3]); if (d < best[i][0]) best[i] = [d, v]; } hash.clear(); seeds.forEach((s, i) => { const v = best[i][1]; if (v >= 0) { s.p = s.p.map((c, k) => c + 0.75 * (P[v * 3 + k] - c)); s.n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]; s.v = v; } put(i, ...s.p); }); }
  for (let v = 0; v < n; v++) own[v] = nearest(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], N[v * 3], N[v * 3 + 1], N[v * 3 + 2], D[v]);
  const next = seeds.map(() => new Set()); for (let i = 0; i < coarse.i.length; i += 3) for (let k = 0; k < 3; k++) { const a = own[coarse.i[i + k]], b = own[coarse.i[i + (k + 1) % 3]]; if (a !== b && a >= 0 && b >= 0) { next[a].add(b); next[b].add(a); } }
  // and the neighbours of two neighbours, where there is room: at a corner where four patches meet any of them may be nearest
  const table = new Float32Array(seeds.length * SEED * 4).fill(-1); seeds.forEach((s, i) => { const l = [...next[i]].sort((a, b) => hypot(...sub(seeds[a].p, s.p)) - hypot(...sub(seeds[b].p, s.p))).slice(0, NEXT); table.set([...s.p, D[s.v], ...s.n, L[s.v] * (0.75 + 0.5 * rnd()), rnd(), rnd(), rnd(), s.d], i * SEED * 4); l.forEach((j, k) => { table[i * SEED * 4 + 12 + k] = j; }); });
  return { table, nearest };
}

// ---- hairs: four places, two bones, colours at root and tip. Seven times four numbers each
export const HAIR = 7, ROWS = 292; // texels a hair, hairs a row
function strands(K, f, F, know, rnd, much, open) {
  const out = []; let n = 0; const H = {
    // On to the skin from a place near it. along: the way to go (else straight to the nearest skin)
    root(p, along) { let q = p.slice(); const l = F.near(...q, 0.05); let g; for (let i = 0; i < 7; i++) { g = F.slope(...q, l, 0.0012); const d = F.at(...q, l); if (along) { const s = dot(g, along); if (s < 0.15) { if (d < 0) { q = add(q, along, -d + 0.002); continue; } return null; } q = add(q, along, -d / s); } else q = add(q, g, -d); if (abs(d) < 2e-4) break; } if (abs(F.at(...q, l)) > 0.002) return null; const k = know(q, g); return { p: q, n: [g[0], g[1], g[2]], comb: k.comb, bones: k.hold, ao: open(q, g, k.air) }; },
    // way: [[share of its length, direction], …]
    hair(q, way, long, wide, c0, c1, o = {}) { const P = [q.p], at = t => { let i = 0; while (i + 2 < way.length && way[i + 1][0] < t) i++; const a = way[i], b = way[i + 1], u = clamp((t - a[0]) / (b[0] - a[0] || 1)); return unit([0, 1, 2].map(k => a[1][k] + (b[1][k] - a[1][k]) * u)); }; for (let i = 0; i < 3; i++) P.push(add(P[i], at((i + 0.5) / 3), long / 3)); return H.strand(q, P, wide, c0, c1, o); },
    strand(q, P, wide, c0, c1, { lift = 1, thin = 0, tail = 0 } = {}) { const [b0, w0] = q.bones[0], [b1, w1] = q.bones[1] ?? [b0, 0]; out.push(...P[0], b0 + b1 * 256, ...P[1], w0 / (w0 + w1), ...P[2], wide * (0.75 + 0.5 * rnd()), ...P[3], rnd(), ...c0.map(sqrt), q.ao, ...c1.map(sqrt), lift, ...q.n, thin + 2 * tail); n++; return n; } };
  K.hairs(f, H, rnd, much); // mixed, so that any share of them covers the whole animal
  const order = Uint32Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, t = order[i]; order[i] = order[j]; order[j] = t; } const rows = Math.ceil(n / ROWS), a = new Float32Array(ROWS * rows * HAIR * 4); order.forEach((s, i) => { for (let k = 0; k < HAIR * 4; k++) a[i * HAIR * 4 + k] = out[s * HAIR * 4 + k]; }); return { n, a, rows };
}
export const buffers = d => [...d.levels.flatMap(l => [l.p, l.aN, l.aB, l.aW, l.aV, l.aC, l.aZ, l.aS, l.i]), d.seeds, d.rest, d.hair?.a].filter(Boolean).map(a => a.buffer);
void max;
