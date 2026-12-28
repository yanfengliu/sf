// Where everyday things stand: parked cars, street lights, signs, hydrants, utility poles, bins and benches -> public/world/dress.bin
//   node --max-old-space-size=8000 tools/bake/dress.mjs
//   --refit updates parked cars and bins on new ground, preserving every other placement.
// Parked cars stand where the laser scan saw cars. Signs come from the city's inventory, benches and letterboxes from OpenStreetMap; lamps stand where signs are listed on a light pole,
// with more in between at the usual spacing. Hydrants, utility poles and bins are plausible, not surveyed.
import fs from 'node:fs'; import path from 'node:path';
import { pack, unpack } from './pack.mjs'; import { heightGrid, GROUND } from '../../src/world/heights.js'; import { carSizes } from '../../src/world/assets/cars.js'; import { faceFor } from '../../src/world/assets/furniture/signs.js';
import { RAW, WORK, toLocal } from '../data/lib.mjs'; import { OUT, lidar, rng } from '../build/geo.mjs'; import { EXT, HERO, fromGrid, inBox, resample, toGrid } from './lib.mjs'; import * as CORNER from './corner.mjs';

import { homeWalls } from './ground/clearance.mjs';
const trial = process.env.SF_HOME_STREETS;
let J_nodes = []; const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(5) + 's', ...a), read = f => JSON.parse(fs.readFileSync(f)), bin = n => unpack(fs.readFileSync(path.join(OUT, n)));
const I = read(path.join(trial || WORK, 'lines.json')), homes = read(path.join(WORK, 'buildings.json')), G = heightGrid(trial ? await unpack(fs.readFileSync(path.join(trial, 'streets.bin'))) : await bin('streets.bin'), EXT, 0.25), top = lidar('hero', 'top.f32'), osm = read(path.join(WORK, 'osm/hero.json')), R = rng(41); log('ground ready');
const at = (x, z) => G.at(x, z), hyp = Math.hypot, near = (list, x, z, d) => list.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < d * d), yawTo = (dx, dz) => Math.atan2(-dx, -dz), r3 = v => Math.round(v * 1000) / 1000;
const [treeItem] = await bin('trees.bin'), trees = []; { const P = treeItem.data.at.array, K = treeItem.data.kind.array; for (let i = 0; i < P.length / 2; i++) if (inBox(EXT, P[i * 2], P[i * 2 + 1])) trees.push([P[i * 2], P[i * 2 + 1], K[i * 4]]); }
const treeCells = new Map(); for (const t of trees) { const k = Math.floor(t[0] / 4) * 4096 + Math.floor(t[1] / 4); if (!treeCells.has(k)) treeCells.set(k, []); treeCells.get(k).push(t); }
const treeNear = (x, z, d) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of treeCells.get((Math.floor(x / 4) + a) * 4096 + Math.floor(z / 4) + b) || []) if (hyp(t[0] - x, t[1] - z) < d) return true; return false; };

// ---- streets: named centrelines with direction, for headings and lamp spacing
const lines = I.streets.filter(s => s.name && !/foot|steps|path|cycle/.test(s.kind || '')).map(s => ({ ...s, q: s.p }));
const streetAt = (x, z, tx = null, tz = null) => { let b = null, bd = 16; for (const s of lines) for (let i = 1; i < s.q.length; i++) { const [ax, az] = s.q[i - 1], dx = s.q[i][0] - ax, dz = s.q[i][1] - az, l = hyp(dx, dz) || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l / l)), d = hyp(x - ax - dx * t, z - az - dz * t) + (tx === null ? 0 : 9 * (1 - Math.abs((dx * tx + dz * tz) / l))); if (d < bd) { bd = d; b = { s, d, ux: dx / l, uz: dz / l }; } } return b; };
const crossing = (x, z, m) => I.crosswalks.some(c => { const dx = x - c.q[0], dz = z - c.q[1], a = dx * c.t[0] + dz * c.t[1], b = dx * c.d[0] + dz * c.d[1]; return Math.abs(a) < 2.2 + m && b > -c.r1 - 3 && b < c.r0 + 3; });
const hydeZ = z => toGrid(-8.2, -55), stopZone = (x, z) => { const [u, v] = toGrid(x, z), [u0, v0] = toGrid(-8.2, -55); return Math.abs(u - u0) < 9 && Math.abs(v - v0) < 19; }; void hydeZ;

// ---- traffic lanes: one line per street and direction, with road heights, stop lines and crossings
const chain = name => { // the pieces of a street joined end to end
  const parts = lines.filter(s => s.name === name && !/service/.test(s.kind || '')); if (!parts.length) return []; let nu = 0, nv = 0; for (const s of parts) for (let i = 1; i < s.q.length; i++) { const a = toGrid(...s.q[i - 1]), b = toGrid(...s.q[i]); nu += Math.abs(b[0] - a[0]); nv += Math.abs(b[1] - a[1]); } const k = nv > nu ? 1 : 0;
  const pts = parts.flatMap(s => resample(s.q, 1.5).map(q => ({ q, k: toGrid(...q)[k], one: s.oneway }))).filter(o => inBox(EXT, o.q[0], o.q[1], 3)).sort((a, b) => a.k - b.k), out = []; let run = []; for (const o of pts) { const l = run.at(-1); if (l && o.k - l.k < 0.9) continue; if (l && hyp(o.q[0] - l.q[0], o.q[1] - l.q[1]) > 22) { if (run.length > 20) out.push(run); run = []; } run.push(o); } if (run.length > 20) out.push(run); return out.map(r => ({ p: resample(r.map(o => o.q), 2), axis: k, one: r.filter(o => o.one && o.one !== 'no').length > r.length * 0.6 }));
};
const smooth = (p, n = 2) => { let q = p.map(a => [...a]); for (let it = 0; it < n; it++) q = q.map((a, i) => i && i < q.length - 1 ? [(q[i - 1][0] + a[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + a[1] * 2 + q[i + 1][1]) / 4] : a); return q; };
const side = (p, d) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; }); // d metres to the right of travel
const lanes = [], lane = (name, p, o) => { p = resample(p, 2); let y = p.map(q => at(...q)); const f = y.findIndex(v => v != null); if (f < 0) return; for (let i = 0; i < y.length; i++) y[i] ??= y[i - 1] ?? y[f]; lanes.push({ name, ...o, p: p.map((q, i) => [r3(q[0]), r3(y[i]), r3(q[1])]) }); };
const CROSS = 'Lombard Street'; for (const [name, kind, off] of [['Hyde Street', 'track', I.half], ['Leavenworth Street', 'side', 1.75], ['Chestnut Street', 'side', 1.7], ['Larkin Street', 'side', 1.75], ['Francisco Street', 'side', 1.7], ['Bay Street', 'main', 2.0], ['North Point Street', 'side', 1.8], ['Beach Street', 'side', 1.8], ['Greenwich Street', 'side', 1.7], ['Filbert Street', 'side', 1.7], ['Union Street', 'side', 1.9], ['Jones Street', 'side', 1.75], ['Columbus Avenue', 'main', 2.4]])
  for (const c of chain(name)) { const p = smooth(c.p); if (c.one) { lane(name, p, { kind }); continue; } lane(name, side(p, off), { kind }); lane(name, side([...p].reverse(), off), { kind }); if (kind === 'main') { lane(name, side(p, off + 3.2), { kind }); lane(name, side([...p].reverse(), off + 3.2), { kind }); } }
{ // the crooked block and the street on either side of it
  const L = chain(CROSS), w = L.filter(c => c.p[0][0] < -20), e = L.filter(c => c.p.at(-1)[0] > 150), west = w.length ? side(smooth(w[0].p.filter(q => q[0] < -11)), 1.75) : [], east = e.length ? side(smooth(e.at(-1).p.filter(q => q[0] > 141)), 1.75) : [], mid = I.center.map(q => [q[0], q[2]]); lane(CROSS, [...west, ...mid, ...east], { kind: 'crooked' });
  for (const c of w) lane(CROSS, side([...smooth(c.p.filter(q => q[0] < -14))].reverse(), 1.75), { kind: 'side' }); for (const c of e) lane(CROSS, side([...smooth(c.p.filter(q => q[0] > 143))].reverse(), 1.75), { kind: 'side' });
}
{ // where lanes stop, and which crossings they share
  const len = l => { let d = 0; l.s = l.p.map((q, i) => d += i ? hyp(q[0] - l.p[i - 1][0], q[2] - l.p[i - 1][2]) : 0); return d; }; for (const l of lanes) l.len = r3(len(l)); const nodes = []; const signal = osm.nodes.filter(n => n.t.highway === 'traffic_signals').map(n => n.p);
  for (let a = 0; a < lanes.length; a++) for (let b = a + 1; b < lanes.length; b++) { const A = lanes[a], B = lanes[b]; if (A.name === B.name) continue; for (let i = 1; i < A.p.length; i++) { const p = A.p[i - 1], q = A.p[i]; for (let j = 1; j < B.p.length; j++) { const c = B.p[j - 1], d = B.p[j]; if (Math.abs(c[0] - p[0]) > 5 || Math.abs(c[2] - p[2]) > 5) continue; const rx = q[0] - p[0], rz = q[2] - p[2], sx = d[0] - c[0], sz = d[2] - c[2], w = rx * sz - rz * sx; if (Math.abs(w) < 1e-6) continue; const t = ((c[0] - p[0]) * sz - (c[2] - p[2]) * sx) / w, u = ((c[0] - p[0]) * rz - (c[2] - p[2]) * rx) / w; if (t < 0 || t >= 1 || u < 0 || u >= 1) continue; const x = p[0] + rx * t, z = p[2] + rz * t; let n = nodes.findIndex(o => hyp(o.x - x, o.z - z) < 16); if (n < 0) { n = nodes.length; nodes.push({ x, z, names: new Set() }); } nodes[n].names.add(A.name).add(B.name); (A.x ??= []).push([A.s[i - 1] + t * hyp(rx, rz), n]); (B.x ??= []).push([B.s[j - 1] + u * hyp(sx, sz), n]); } } }
  for (const l of lanes) { const m = new Map(); for (const [s, n] of l.x || []) { const o = m.get(n) || [1e9, -1e9]; m.set(n, [Math.min(o[0], s), Math.max(o[1], s)]); } l.x = [...m].map(([n, [a, b]]) => { const i = Math.min(l.p.length - 2, l.s.findIndex(s => s >= a)), t = [l.p[i + 1][0] - l.p[i][0], l.p[i + 1][2] - l.p[i][2]], tl = hyp(...t) || 1; let stop = null; for (const q of I.stops) { const dx = q.p[0] - l.p[i][0], dz = q.p[1] - l.p[i][2], al = (dx * t[0] + dz * t[1]) / tl, la = Math.abs(dx * -t[1] + dz * t[0]) / tl; if (al < 1 && al > -19 && la < 4 && (q.d[0] * t[0] + q.d[1] * t[1]) / tl > 0.6) stop = a + al; } const lit = signal.some(q => hyp(q[0] - nodes[n].x, q[1] - nodes[n].z) < 20); return { n, line: r3(stop ?? a - 7), from: r3(a - 4), to: r3(b + 4), rule: lit ? 'light' : stop != null ? 'stop' : 'give' }; }).sort((a, b) => a.line - b.line); delete l.s; }
  J_nodes = nodes; log('lanes', lanes.map(l => l.name.split(' ')[0] + ' ' + l.len.toFixed(0) + 'm/' + l.x.length).join(', '), '; crossings', nodes.length);
}

// ---- hydrants first: cars keep clear of them
const hydrants = osm.nodes.filter(n => n.t.emergency === 'fire_hydrant' && inBox(EXT, ...n.p)).map(n => [n.p[0], n.p[1], 'osm']);
const crossings = J_nodes.map(n => [n.x, n.z]);
const curbs = I.curbs.map(c => ({ ...c, n: c.p.length })), snap = (x, z, max = 5, ok = () => true) => { let b = null, bd = max; for (const c of curbs) for (let i = 0; i < c.n; i++) { const p = c.p[i], d = hyp(p[0] - x, p[2] - z); if (d < bd && c.flag[i] !== 'x' && ok(c, i)) { bd = d; b = { c, i, p, d }; } } return b; };
crossings.forEach(([x, z], k) => { const a = (k * 2.4 + 0.6) % 4 | 0, [u, v] = toGrid(x, z), s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][a], [px, pz] = fromGrid(u + s[0] * 7.2, v + s[1] * 13.5), q = snap(px, pz, 5, (c, i) => c.flag[i] !== 'd' && c.flag[i] !== 'r'); if (q && !near(hydrants, x, z, 24)) hydrants.push([q.p[0] + q.p[3] * 0.62, q.p[2] + q.p[4] * 0.62, 'corner', -q.p[3], -q.p[4]]); });

// ---- parked cars
const cars = [], add = (model, x, z, fx, fz, steer, note) => { // four wheels on the road surface
  const m = carSizes[model], w = m.wheelbase / 2, t = m.width * 0.42, rx = -fz, rz = fx, h = [[w, t], [w, -t], [-w, t], [-w, -t]].map(([a, b]) => at(x + fx * a + rx * b, z + fz * a + rz * b)); if (h.some(v => v == null)) return false; const s = Math.max(...h) - Math.min(...h); if (s > m.wheelbase * 0.42) return false;
  cars.push([model, r3(x), r3((h[0] + h[1] + h[2] + h[3]) / 4), r3(z), r3(yawTo(fx, fz)), r3(Math.atan((h[0] + h[1] - h[2] - h[3]) / 2 / m.wheelbase)), r3(Math.atan((h[0] + h[2] - h[1] - h[3]) / 2 / (2 * t))), r3(R()), steer]); void note; return true; };
const pickCar = (H, L) => { let b = 0, bc = 1e9; carSizes.forEach((m, i) => { const c = (H ? Math.abs(m.height - H) * 3.2 : 0) + (L ? Math.max(0, m.length - L + 0.15) * 1.4 + Math.max(0, L - m.length - 0.9) * 0.25 : 0) - Math.log(m.share) * (H ? 0.10 : 0.35) + R() * (H ? 0.35 : 1.2); if (c < bc) { bc = c; b = i; } }); return b; };
let seen = 0, filled = 0, straightIn = 0;
for (const c of curbs) {
  const { p, n, ds, flag, hero } = c, T = p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], l = hyp(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; }), k = Math.max(1, Math.round(1.5 / ds));
  const ok = p.map((q, i) => { if (!'-ct'.includes(flag[i]) || !inBox(EXT, q[0], q[2], 3)) return false; const a = T[(i + n - k) % n], b = T[(i + k) % n]; if (a[0] * b[0] + a[1] * b[1] < 0.988) return false; const x = q[0] - q[3] * 1.2, z = q[2] - q[4] * 1.2; if (crossing(x, z, hero ? 0.6 : 1.5) || stopZone(x, z) || near(hydrants, x, z, 2.7)) return false; const kind = G.kind(x, z); return kind === GROUND.ASPHALT || kind === GROUND.PAINT || kind === 255; });
  let s0 = ok.findIndex((v, i) => v && !ok[(i + n - 1) % n]); if (s0 < 0) continue; const runs = []; for (let i = 0; i < n;) { const j = (s0 + i) % n; if (!ok[j]) { i++; continue; } let l = 0; while (i + l < n && ok[(s0 + i + l) % n]) l++; runs.push([j, l]); i += l; }
  for (const [i0, len] of runs) {
    if (len * ds < 4.4) continue; const P = j => p[(i0 + j) % n], mid = P(len >> 1), t = T[(i0 + (len >> 1)) % n], st = streetAt(mid[0] - mid[3] * 4, mid[2] - mid[4] * 4, t[0], t[1]); if (!st) continue; if (/Montclair/.test(st.s.name)) continue;
    const right = [mid[4], -mid[3]], one = st.s.oneway && st.s.oneway !== 'no'; let f = right; if (one) { const g = st.s.oneway === '-1' || st.s.oneway === -1 ? -1 : 1; f = [st.ux * g, st.uz * g]; if (Math.abs(f[0] * t[0] + f[1] * t[1]) < 0.7) f = right; }
    const place = (s, L, H, square) => { // s: metres along the run to the middle of the car
      const j = Math.max(0, Math.min(len - 1, Math.round(s / ds))), q = P(j), nx = q[3], nz = q[4], m = pickCar(H, L), size = carSizes[m]; if (square) { const d = 0.35 + size.length / 2 + R() * 0.3, back = R() < 0.12 ? -1 : 1, w = (R() - 0.5) * 0.05, x = q[0] - nx * d, z = q[2] - nz * d; return add(m, x, z, nx * back - nz * w, nz * back + nx * w, 0); }
      const sgn = f[0] * nz - f[1] * nx > 0 ? 1 : -1, g = [nz * sgn, -nx * sgn], w = (R() - 0.5) * 0.035, d = 0.14 + R() * 0.2 + size.width / 2, x = q[0] - nx * d, z = q[2] - nz * d, a = at(x + g[0] * 2, z + g[1] * 2), b = at(x - g[0] * 2, z - g[1] * 2), up = a != null && b != null ? (a - b) / 4 : 0, turned = Math.abs(up) > 0.045 && R() < 0.85 ? (up > 0 ? 1 : -1) * sgn : 0; return add(m, x, z, g[0] - g[1] * w, g[1] + g[0] * w, turned); };
    const Lm = len * ds;
    if (hero && heroIn(mid)) {
      // What the scan saw every quarter metre along the lane: metres above the road, close to the curb and further out.
      const N = Math.floor(Lm / 0.25), prof = new Float32Array(N), deep = new Float32Array(N), un = new Uint8Array(N); for (let a = 0; a < N; a++) { const q = P(Math.min(len - 1, Math.round(a * 0.25 / ds))), v = [], w = []; for (let d = 0.6; d <= 1.7; d += 0.22) { const h = top.at(q[0] - q[3] * d, q[2] - q[4] * d) - q[1]; if (h > -1) v.push(h); } for (let d = 3.0; d <= 4.3; d += 0.26) { const h = top.at(q[0] - q[3] * d, q[2] - q[4] * d) - q[1]; if (h > -1) w.push(h); } v.sort((x, y) => x - y); w.sort((x, y) => x - y); prof[a] = v.length ? v[v.length >> 1] : 0; deep[a] = w.length ? w[w.length >> 1] : 0; un[a] = prof[a] > 2.75 ? 1 : 0; }
      const car = v => v > 0.55 && v < 2.75; let nc = 0, nd = 0; for (let a = 0; a < N; a++) { if (car(prof[a])) nc++; if (car(prof[a]) && car(deep[a])) nd++; } const square = nc * 0.25 > 5 && nd / nc > 0.62;
      if (square) { straightIn++; const pitch = 2.62, k2 = Math.floor(Lm / pitch); for (let a = 0; a < k2; a++) { const s = (a + 0.5) * Lm / k2, o = Math.round(s / 0.25), h = Math.max(...prof.slice(Math.max(0, o - 2), o + 3)); if (un[Math.min(N - 1, o)] ? R() < 0.85 : car(h) || R() < 0.4) { if (place(s, 4.9, un[Math.min(N - 1, o)] ? 0 : null, true)) seen++; } } continue; }
      const used = []; for (let a = 0; a < N;) { if (!car(prof[a])) { a++; continue; } let b = a, gap = 0; while (b < N && gap < 3) { if (car(prof[b])) gap = 0; else gap++; b++; } b -= gap; const L = (b - a) * 0.25; if (L >= 2.6) { const m = Math.max(1, Math.round(L / 5.0)); let cuts = [a]; for (let q = 1; q < m; q++) { const g = a + (b - a) * q / m; let bi = Math.round(g), bv = 9; for (let y = Math.round(g - 4); y <= g + 4; y++) if (prof[y] < bv) { bv = prof[y]; bi = y; } cuts.push(bi); } cuts.push(b); for (let q = 0; q < m; q++) { const u0 = cuts[q], u1 = cuts[q + 1], v = [...prof.slice(u0, u1)].filter(car).sort((x, y) => x - y), H = v[Math.floor(v.length * 0.92)] + 0.03, l = (u1 - u0) * 0.25; if (place((u0 + u1) / 2 * 0.25, l, H, false)) { seen++; used.push([u0 * 0.25, u1 * 0.25]); } } } a = Math.max(b, a + 1); }
      used.push([Lm, Lm]); let s = 0; for (const [a, b] of used) { for (; a - s > 5.3;) { const o = Math.round((s + 2.6) / 0.25), hid = un[Math.min(N - 1, o)]; if (R() < (hid ? 0.92 : 0.42)) { if (place(s + 2.65, 5.3, 0, false)) filled++; } s += 5.3 + R() * 0.7; } s = Math.max(s, b + 0.5); }
    } else for (let s = 0.4 + R() * 0.8; s + 4.4 < Lm;) { const m = carSizes[0]; void m; if (R() < 0.87 && place(s + 2.5, 5.2, 0, false)) filled++; s += 5.1 + R() * 0.7; }
  }
}
function heroIn(q) { return q[0] > HERO[0] + 2 && q[0] < HERO[2] - 2 && q[2] > HERO[1] + 2 && q[2] < HERO[3] - 2; }
{ // no two cars in one spot (neighbouring runs can meet at a corner)
  const keep = []; const cell = new Map(); for (const c of cars) { const k = Math.floor(c[1] / 8) * 4096 + Math.floor(c[3] / 8); let hit = false; for (let a = -1; a <= 1 && !hit; a++) for (let b = -1; b <= 1 && !hit; b++) for (const o of cell.get(k + a * 4096 + b) || []) { const L = (carSizes[c[0]].length + carSizes[o[0]].length) / 2 + 0.25, dx = o[1] - c[1], dz = o[3] - c[3], fx = -Math.sin(c[4]), fz = -Math.cos(c[4]), al = Math.abs(dx * fx + dz * fz), si = Math.abs(dx * -fz + dz * fx), par = Math.abs(Math.cos(c[4] - o[4])) > 0.7; if (par ? al < L && si < 1.9 : hyp(dx, dz) < 3.4) { hit = true; break; } } if (hit) continue; keep.push(c); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(c); } log('cars', keep.length, 'of', cars.length, '- from the scan', seen, 'filled in', filled, 'square-on runs', straightIn); cars.length = 0; cars.push(...keep); }

// Keep the order and random sequence of every other car. A laser return
// can be a bay window, a porch or a car whose street has since moved.
const walls = homeWalls(homes);
const clear = cars.filter(([model, x, y, z, turn]) => !walls.hit(x, z, turn, model, y));
log('parking spaces crossing a wall', cars.length - clear.length);
cars.length = 0; cars.push(...clear);

// ---- things: name -> [x, y, z, turn] ...
const things = {}, put = (name, x, z, dx, dz, o = {}) => { const y = o.y ?? at(x, z); if (y == null) return false; (things[name] ??= []).push([r3(x), r3(y), r3(z), r3(yawTo(dx, dz) + (o.wobble ? (R() - 0.5) * o.wobble : 0))]); return true; }, solid = [];
const free = (x, z, d) => !near(solid, x, z, d) && !treeNear(x, z, d * 0.8), behind = (q, d) => [q.p[0] + q.p[3] * d, q.p[2] + q.p[4] * d];
for (const h of hydrants) { const q = snap(h[0], h[1], 4); const n = h[3] !== undefined ? [h[3], h[4]] : q ? [-q.p[3], -q.p[4]] : [0, 1]; put('hydrant_low', h[0], h[1], ...n); solid.push([h[0], h[1]]); }
// ---- street lights and signs. The inventory's coordinates are only block or crossing centres; where a sign really stands is in words: a corner and the traffic it addresses, or "20' E OF POLK", or a house number.
const NAME = s => (s || '').toUpperCase().replace(/ (STREET|ST|AVENUE|AVE|TERRACE|TER|PLACE|PL|ALLEY|ALY|WAY|DR|DRIVE|LANE|LN|COURT|CT)$/, '').trim(), COMPASS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, nodeOf = (x, z, max = 30) => { let b = null, bd = max; for (const n of J_nodes) { const d = hyp(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; };
const nodeNamed = (a, b, x, z) => { let r = null, bd = 260; for (const n of J_nodes) { const N = [...n.names].map(NAME); if (!N.includes(a) || !N.some(k => k.startsWith(b) || b.startsWith(k))) continue; const d = hyp(n.x - x, n.z - z); if (d < bd) { bd = d; r = n; } } return r; };
const doors = new Map(); for (const h of homes) if (h.no) { const k = NAME(h.st) + ' ' + parseInt(h.no), c = Math.cos(h.a), q = Math.sin(h.a), i = h.e.findIndex(e => e.k === 'f'); if (i < 0) continue; const A = h.ring[i], B = h.ring[(i + 1) % h.ring.length], u = (A[0] + B[0]) / 2, v = (A[1] + B[1]) / 2; doors.set(k, [h.o[0] + u * c + v * q, h.o[1] - u * q + v * c]); }
const edge = (x, z, max = 7) => snap(x, z, max, (c, i) => c.flag[i] !== 'd' && c.flag[i] !== 'r');
function stand(r) { // curb point next to the sign, and the way the traffic it addresses is going
  const t = r.corner_side_facing || '', m = /(NORTH|SOUTH) ?(EAST|WEST) CORNER/.exec(t), b = /(NORTH|SOUTH|EAST|WEST)\s*-?BOUND/.exec(t), go = b ? fromGrid(...COMPASS[b[1][0]]) : null; let q = null;
  if (m) { const n = nodeOf(...r.p, 34); if (!n) return null; const su = m[2] === 'EAST' ? 1 : -1, sv = m[1] === 'SOUTH' ? 1 : -1, [u, v] = toGrid(n.x, n.z), ew = b && /EAST|WEST/.test(b[1]); q = edge(...fromGrid(u + su * (ew ? 13.5 : 7), v + sv * (ew ? 7 : 13.5))) || edge(...fromGrid(u + su * 8, v + sv * 8), 12); return q && { q, go, corner: n.x.toFixed(0) + m[1][0] + m[2][0] }; }
  const sd = /(NORTH|SOUTH|EAST|WEST) SIDE/.exec(t); if (!sd) return null; const st = NAME(r.streetname), L = (r.loc_spec || '').toUpperCase(), off = COMPASS[sd[1][0]].map(k => k * 6.5), number = /(?:IFO|INFO|WPL|EPL|NPL|SPL|#)\D{0,8}(\d{2,4})/.exec(L), far = /(\d+)\s*(?:'|FT|FEET|"|`)*\.?\s*(NORTH|SOUTH|EAST|WEST|N|S|E|W)\b\.?\s*(?:OF|O)?\.?\s*([A-Z ]+)?/.exec(L); let g = null;
  if (far && far[3]) { const n = nodeNamed(st, NAME(far[3].split('/')[0].trim()), ...r.p); if (n) { const [u, v] = toGrid(n.x, n.z), d = +far[1] * 0.3048 + 7, k = COMPASS[far[2][0]]; if (d < 190) g = [u + k[0] * d + off[0], v + k[1] * d + off[1]]; } }
  if (!g && number && doors.has(st + ' ' + +number[1])) g = toGrid(...doors.get(st + ' ' + +number[1])); if (!g) { const [u, v] = toGrid(...r.p), j = (R() - 0.5) * 50, ns = /N|S/.test(sd[1][0]) ? 0 : 1; g = [u + off[0] + (ns ? 0 : j), v + off[1] + (ns ? j : 0)]; }
  q = edge(...fromGrid(...g), 9); return q && { q, go, side: true };
}
const usual = new Set(), rows = []; { const n = {}; for (const r of read(path.join(RAW, 'datasf/signs/0.json'))) { if (r.status_code !== 'IS' || r.retirement_date || !r.shape || /BARRICADE|PAVEMENT/.test(r.sign_support || '')) continue; r.p = toLocal(...r.shape.coordinates); if (!inBox(EXT, ...r.p, 4)) continue; r.key = faceFor(r); r.at = stand(r); if (r.at) rows.push(r); if (r.key?.startsWith('SWEEP:')) n[r.key] = (n[r.key] || 0) + 1; } Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(e => usual.add(e[0])); }
const lamps = [], lampAt = (q, why) => { if (CORNER.covered(q.p[0], q.p[2])) return null; const [lx, lz] = behind(q, 0.55), y = at(lx, lz); if (y == null || near(lamps, lx, lz, 15) || treeNear(lx, lz, 1.3) || near(solid, lx, lz, 1.4)) return null; const s = streetAt(q.p[0] - q.p[3] * 4, q.p[2] - q.p[4] * 4, -q.p[4], q.p[3]), L = [lx, lz, -q.p[3], -q.p[4], s?.s.name || '', why, y]; lamps.push(L); solid.push(L); return L; };
for (const [x, z, d] of CORNER.LAMPS) { const L = [x, z, d[0], d[1], 'Lombard', 'scan', at(x, z)]; lamps.push(L); solid.push(L); } for (const q of CORNER.POSTS) if (q.p) solid.push(q.p);
for (const r of rows) if (/LIGHT|MUNI POLE/.test(r.sign_support || '')) r.lamp = lampAt(r.at.q, 'sign') || lamps.find(l => hyp(l[0] - r.at.q.p[0], l[1] - r.at.q.p[2]) < 7);
const real = lamps.length; for (const s of lines) { if (!/primary|secondary|tertiary|residential|unclassified/.test(s.kind || '')) continue; const q = resample(s.q, 2); let sd = 1; for (let i = 8; i < q.length - 4; i++) { const [x, z] = q[i]; if (!inBox(EXT, x, z, 4) || near(lamps, x, z, 27) || crossings.some(c => hyp(c[0] - x, c[1] - z) < 12)) continue; if (x > 0 && x < 128 && z > -95 && z < -40) continue; const d = [q[i + 1][0] - q[i - 1][0], q[i + 1][1] - q[i - 1][1]], l = hyp(...d) || 1, e = edge(x - d[1] / l * 6 * sd, z + d[0] / l * 6 * sd, 6); if (e && lampAt(e, 'gap')) sd = -sd; } }
const kindOf = l => /Hyde/.test(l[4]) ? 'light_hyde' : /Lombard/.test(l[4]) ? 'light_lombard' : /Columbus|Bay/.test(l[4]) ? 'light_painted' : (Math.round(l[0] / 90) + Math.round(l[1] / 90)) & 1 ? 'light_hyde' : 'light_painted'; for (const l of lamps) { l.kind = kindOf(l); put(l.kind, l[0], l[1], l[2], l[3]); } log('lamps', lamps.length, 'of which named by signs', real);

// posts carry up to three plates; the plate drivers must see first goes on top
const RANK = ['STOP', 'ALL_WAY', 'CROSS_TRAFFIC', 'DO_NOT_ENTER', 'ONE_WAY_L', 'ONE_WAY_R', 'NO_LEFT', 'NO_RIGHT', 'PED', 'ARROW_DOWN'], rank = k => { const i = RANK.indexOf(k); return i < 0 ? 50 : i; }, posts = new Map(); let blades = 0;
for (const r of rows) {
  if (!r.key || r.key.startsWith('SWEEP:') && !usual.has(r.key)) continue; if (r.at.corner && CORNER.covered(...r.p) || r.lamp && CORNER.covered(r.lamp[0], r.lamp[1])) continue; const { q, go } = r.at, name = r.key.startsWith('name:'), L = r.lamp;
  if (name) { const st = NAME(r.legend), n = nodeOf(...r.p, 34); if (!n || !r.at.corner) continue; const k = 'N' + r.at.corner; if (!posts.has(k)) posts.set(k, { q, names: [], keys: [] }); const o = posts.get(k), along = lines.find(s => NAME(s.name) === st), d = streetAt(n.x, n.z), g = along ? along.q : null; void d; let dir = [1, 0]; if (g) { let bd = 1e9; for (let i = 1; i < g.length; i++) { const e = hyp(g[i][0] - n.x, g[i][1] - n.z); if (e < bd) { bd = e; const l = hyp(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1]) || 1; dir = [(g[i][0] - g[i - 1][0]) / l, (g[i][1] - g[i - 1][1]) / l]; } } } if (o.names.length < 2 && !o.names.some(a => a[0] === r.key)) { const away = (dir[0] * (q.p[0] - n.x) + dir[1] * (q.p[2] - n.z)) < 0 ? -1 : 1; o.names.push([r.key, r3(Math.atan2(dir[1] * away, -dir[0] * away))]); blades++; } continue; }
  let f; if (go) f = [-go[0], -go[1]]; else { const a = r.key.length % 2 ? 1 : -1, way = [q.p[4], -q.p[3]]; void a; f = [-q.p[3] * 0.78 - way[0] * 0.62, -q.p[4] * 0.78 - way[1] * 0.62]; } const fl = hyp(...f) || 1; f = [f[0] / fl, f[1] / fl];
  const k = (L ? 'L' + lamps.indexOf(L) : 'P' + Math.round(q.p[0] / 1.8) + ',' + Math.round(q.p[2] / 1.8)) + '|' + Math.round(Math.atan2(f[1], f[0]) * 1.3); if (!posts.has(k)) posts.set(k, { q, keys: [], f, lamp: L }); const o = posts.get(k); if (!o.keys.includes(r.key)) o.keys.push(r.key);
}
const signList = []; for (const o of posts.values()) { // the crooked block's own two DO NOT ENTER signs are placed by hand below
  o.keys.sort((a, b) => rank(a) - rank(b)); o.keys.length = Math.min(3, o.keys.length); let [x, z] = o.lamp ? [o.lamp[0], o.lamp[1]] : behind(o.q, o.keys.some(k => /WINDING|CREST|DEAD|PED/.test(k)) ? 0.7 : 0.55); if (!o.lamp) { for (let t = 0; t < 7 && (near(solid, x, z, 0.75) || treeNear(x, z, 0.5)); t++) { x -= o.q.p[4] * 0.8; z += o.q.p[3] * 0.8; } solid.push([x, z]); }
  const y = at(x, z); if (y == null || G.kind(x, z) === GROUND.ASPHALT || !o.names && !o.keys.length) continue; if (o.keys.includes('DO_NOT_ENTER') && hyp(x - 129, z + 80) < 12) continue; signList.push(o.names ? { p: [r3(x), r3(y), r3(z), 0], n: o.names } : { p: [r3(x), r3(y), r3(z), r3(yawTo(...o.f))], k: o.keys, l: o.lamp ? o.lamp.kind : undefined });
}
for (const o of CORNER.POSTS) { const l = o.on === undefined ? null : lamps[o.on], [x, z] = l || o.p, y = at(x, z); if (y == null) continue; signList.push(o.names ? { p: [r3(x), r3(y), r3(z), 0], n: o.names.map(([k, d, b]) => [k, r3(Math.atan2(d[1], -d[0])), b]), l: l?.kind, up: o.up } : { p: [r3(x), r3(y), r3(z), r3(yawTo(...o.face))], k: o.k, l: l?.kind, up: o.up }); }
log('sign posts', signList.length, 'from', rows.length, 'rows; street names', blades, '; different plates', new Set(signList.flatMap(o => o.k || o.n.map(a => a[0]))).size);
// the crooked block's own signs, read from photographs
{ const e = fromGrid(1, 0), w = [-e[0], -e[1]]; put('sign_dne_welcome', 127.1, -75.45, ...e); put('sign_do_not_enter', 126.35, -85.9, ...e); put('sign_winding_group', 4.1, -51.3, ...w); put('sign_no_trucks', 2.45, -61.9, ...w); put('litter_bin', 132.7, -69.9, ...e); solid.push([127.1, -75.45], [126.35, -85.9], [4.1, -51.3], [2.45, -61.9]); }

// ---- wooden poles with their wires: one side of the streets where they still stand
const poleLines = []; for (const [name, side, lo, hi] of [['Leavenworth Street', 1, -300, 180], ['Larkin Street', -1, -130, 190], ['Greenwich Street', 1, 14, 330], ['Filbert Street', -1, 32, 330], ['Jones Street', 1, -240, 180], ['Union Street', 1, 48, 330]]) {
  const segs = lines.filter(s => s.name === name).flatMap(s => resample(s.q, 1).map((q, i, a) => { const b = a[Math.min(a.length - 1, i + 1)], c = a[Math.max(0, i - 1)], l = hyp(b[0] - c[0], b[1] - c[1]) || 1; return [q[0], q[1], (b[0] - c[0]) / l, (b[1] - c[1]) / l]; })), ns = Math.abs(segs.reduce((a, q) => a + Math.abs(q[3]) - Math.abs(q[2]), 0)) > 0 && segs.reduce((a, q) => a + Math.abs(q[3]) - Math.abs(q[2]), 0) > 0; const key = q => ns ? q[1] : q[0]; segs.sort((a, b) => key(a) - key(b)); let last = null; const line = [];
  for (const q of segs) { if (key(q) < lo || key(q) > hi || !inBox(EXT, q[0], q[1], 6)) continue; if (last && hyp(q[0] - last[0], q[1] - last[1]) < 36) continue; if (crossings.some(c => hyp(c[0] - q[0], c[1] - q[1]) < 11)) continue; let [tx, tz] = [q[2], q[3]]; if (ns ? tz < 0 : tx < 0) { tx = -tx; tz = -tz; } const c = snap(q[0] - tz * 6 * side, q[1] + tx * 6 * side, 5, (c2, i) => c2.flag[i] !== 'd' && c2.flag[i] !== 'r'); if (!c) continue; const [x, z] = behind(c, 0.5), y = at(x, z); if (y == null || treeNear(x, z, 1.0) || near(solid, x, z, 1.2)) continue; line.push([r3(x), r3(y), r3(z), r3(Math.atan2(-tz, tx))]); solid.push([x, z]); last = q; }
  if (line.length > 1) poleLines.push({ street: name, poles: line });
}
log('pole lines', poleLines.map(l => l.street + ' ' + l.poles.length).join(', '));
// service drops: from each pole to the nearest house fronts
const drops = []; for (const [li, l] of poleLines.entries()) l.poles.forEach((p, pi) => { const c = []; for (const h of homes) { if (!h.hero && !inBox(HERO, h.o[0], h.o[1])) continue; const ca = Math.cos(h.a), sa = Math.sin(h.a); h.e.forEach((w, i) => { if (w.k !== 'f') return; const u = (h.ring[i][0] + h.ring[(i + 1) % h.ring.length][0]) / 2, v = (h.ring[i][1] + h.ring[(i + 1) % h.ring.length][1]) / 2, x = h.o[0] + u * ca + v * sa, z = h.o[1] - u * sa + v * ca, d = hyp(x - p[0], z - p[2]); if (d > 5 && d < 24) c.push([d, x, h.y + Math.min(h.h, 9.5) - 0.7, z]); }); } c.sort((a, b) => a[0] - b[0]); for (const q of c.filter((_, i) => i % 2 === 0).slice(0, 4)) if (q[2] > p[1] + 4 && q[2] < p[1] + 13) drops.push([li, pi, r3(q[1]), r3(q[2]), r3(q[3])]); });


// ---- letterboxes, benches, bins, bollards from the map; carts beside garages
const facePath = (x, z) => { const s = streetAt(x, z); return s ? [s.uz, -s.ux] : [0, -1]; };
for (const n of osm.nodes) { const [x, z] = n.p, t = n.t; if (!inBox(EXT, x, z, 4)) continue; const g = facePath(x, z), q = snap(x, z, 5); const out = q ? [-q.p[3], -q.p[4]] : g; if (t.amenity === 'post_box' && q) { const [a, b] = behind(q, 0.7); put('letterbox', a, b, ...out); } else if (t.amenity === 'bench') put(t.material === 'concrete' ? 'bench_concrete' : 'bench_wood', x, z, ...g, { wobble: 0.4 }); else if (t.amenity === 'waste_basket') put('litter_bin', x, z, ...out); else if (t.barrier === 'bollard') put('bollard_cast', x, z, 0, 1); else if (t.highway === 'street_lamp') put('light_straight', x, z, ...g); }
let carts = 0; for (const h of homes) for (const g of (h.gar || []).slice(0, 1)) { if (!h.hero || R() < 0.42) continue; const i = g.e, a = h.ring[i], b = h.ring[(i + 1) % h.ring.length]; if (!a || !b) continue; const L = hyp(b[0] - a[0], b[1] - a[1]), du = (b[0] - a[0]) / L, dv = (b[1] - a[1]) / L, nu = dv, nv = -du, ca = Math.cos(h.a), sa = Math.sin(h.a); if (L < g.w + 1.6) continue; const left = g.s - g.w / 2 > L - g.s - g.w / 2; let s = left ? g.s - g.w / 2 - 0.55 : g.s + g.w / 2 + 0.55; for (const name of ['cart_black', 'cart_blue', 'cart_green'].slice(0, 1 + (R() * 3 | 0))) { if (s < 0.4 || s > L - 0.4) break; const u = a[0] + du * s + nu * 0.55, v = a[1] + dv * s + nv * 0.55, x = h.o[0] + u * ca + v * sa, z = h.o[1] - u * sa + v * ca; if (put(R() < 0.06 && name === 'cart_black' ? 'cart_black_open' : name, x, z, nu * ca + nv * sa, -nu * sa + nv * ca, { wobble: 0.35 })) carts++; s += left ? -0.66 : 0.66; } }
log('things', Object.entries(things).map(([k, v]) => k + ' ' + v.length).join(', '), '; carts', carts);
// A central sample can fall on top of a knee wall, leaving both wheels
// of a recycling cart in midair. Check support around the whole base.
let rejected = 0;
for (const name of Object.keys(things)) if (name.startsWith('cart_')) {
  things[name] = things[name].filter(([x, y, z, a]) => {
    const c = Math.cos(a), s = Math.sin(a);
    for (const u of [-0.28, 0, 0.28]) for (const v of [-0.28, 0, 0.28]) {
      const base = at(x + u * c + v * s, z - u * s + v * c);
      if (base == null || Math.abs(y - base) > 0.15) { rejected++; return false; }
    }
    return true;
  });
}
log('carts without a firm base', rejected);
const J = { cars, things, signs: signList, poles: poleLines, drops, lanes, nodes: J_nodes.map(n => [r3(n.x), r3(n.z)]), models: carSizes.map(c => c.name) };
if (process.argv.includes('--refit')) {
  const old = (await bin('dress.bin'))[0].list;
  if (String(old.models) !== String(J.models)) throw new Error('Check car numbering before a refit');
  const bins = Object.entries(things).filter(([k]) => k.startsWith('cart_'));
  Object.assign(J, old, { cars });
  for (const k of Object.keys(J.things)) if (k.startsWith('cart_')) delete J.things[k];
  Object.assign(J.things, Object.fromEntries(bins));
}
const json = JSON.stringify(J), bytes = pack([{ name: 'dress', list: JSON.parse(json), data: {} }]);
fs.writeFileSync(path.join(trial || WORK, 'dress.json'), json);
fs.writeFileSync(path.join(trial || OUT, 'dress.bin'), bytes);
log('wrote', (bytes.length / 1e6).toFixed(2), 'MB');
