// Sews the sheets of streets together: node tools/bake/ground/hem.mjs [sheets …]   (without names: all)
// Each sheet is grown on its own from what lies within ten metres of it, so along a border the two sides may differ: one knows a wall, a bank or a curb ramp that the other does not.
//   1. crossings whose middle lies further out than that but whose ramp or paint reaches in are handed over by the neighbour;
//   2. both sides are grown and measured at every metre of the border, roadway against roadway, sidewalk against sidewalk, lot against lot, and told where to meet (`hm`, read by src/world/ground/hem.js):
//      halfway while they differ by little, else nearer to the side that agrees with the survey. The home sheet has streets of its own: there the neighbour goes all the way.
// Runs at the end of tools/bake/sheet-ground.mjs. What it adds to a ground.bin it finds again and replaces, so it may run as often as one likes.
import fs from 'node:fs'; import path from 'node:path'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { joinContours } from './join.mjs';
import { OUT } from '../../build/geo.mjs'; import { again, pack } from '../pack.mjs'; import { committed, hands } from '../../lib/hand.mjs'; import { factsOf, groundOf, terrainOf } from './read.mjs';
import { grow } from '../../../src/world/ground/grow.js'; import { Lay } from '../../../src/world/ground/lay.js'; import { MARGIN, PLACE, turnOf } from '../../../src/world/ground/facts.js'; import { UNIT, sizeOf } from '../../../src/world/ground/hem.js'; import { GRID, HOME, boxOf } from '../../../src/world/sheets.js';
// Keep the profiles, crossings and writes in the same set of sheets.
const DIR = process.env.SF_SHEETS || path.join(OUT, 'sheets'), file = n => path.join(DIR, n, 'ground.bin'), there = n => n === HOME || fs.existsSync(file(n)), OFF = [0, -0.25, 0.25, -0.5, 0.5], K = OFF.length, IN = 0.02, STEP = 0.15, FIELDS = [['cq', 2], ['ca', 2], ['cr', 2], ['ch', 1], ['ck', 1]], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const nameOf = (c, r) => c < 0 || c >= GRID.cols || r < 1 || r > GRID.rows ? null : String.fromCharCode(65 + c) + r, beside = (n, i, k) => nameOf(n.charCodeAt(0) - 65 + i, +n.slice(1) + k);
const { ROAD, WALK, LOT, ISLE, GREEN, APRON } = PLACE, SURFACE = { [ROAD]: 0, [WALK]: 1, [ISLE]: 1, [GREEN]: 1, [APRON]: 1, [LOT]: 2 }, of = k => SURFACE[k] ?? -1; // ground laid by hand has heights of its own, and a wall's top is no ground

// ---- one sheet: its ground without a hem, 2 cm inside its four borders, at every metre and a little beside it; and what the survey says there
async function profile(n, D) {
  const box = boxOf(n), [x0, z0, x1, z1] = box, T = terrainOf(n); let look;
  if (n === HOME) { const g = await groundOf(n), Q = 0.125; look = (x, z, dx, dz, tx, tz) => { let y = 0, m = 0, k = 255; for (const s of [-Q, Q]) { const a = [x + dx * Q + tx * s, z + dz * Q + tz * s], b = [a[0] + dx * 0.25, a[1] + dz * 0.25], p = g.at(...a), q = g.at(...b); if (p === null) continue; y += q !== null && Math.abs(q - p) < 0.08 ? p - (q - p) / 2 : p; m++; k = g.kind(...a); } return m ? [y / m, k] : null; }; } /* its map has cells of a quarter metre: on to the border itself */
  else { let kinds = null; grow.kinds = K => { kinds = K; }; const g = grow(D, box, (await hands()).of(n)); grow.kinds = null; const lay = new Lay(g.lay.P, g.lay.I, kinds ?? g.lay.K, box); look = (x, z) => { const y = lay.at(x, z); return y === null || y === undefined ? null : [y, lay.kind(x, z)]; }; }
  const side = (len, f, dx, dz) => {
    const tx = Math.abs(dz), tz = Math.abs(dx), y = new Float32Array((len + 1) * K).fill(NaN), k = new Int8Array(y.length).fill(-1), dem = new Float32Array(len + 1).fill(NaN);
    for (let i = 0; i <= len; i++) { dem[i] = T ? T.at(...f(i)) : NaN; for (let j = 0; j < K; j++) { const t = clamp(i + OFF[j], 0.03, len - 0.03), r = look(...f(t), dx, dz, tx, tz); if (r) { y[i * K + j] = r[0]; k[i * K + j] = of(r[1]); } } }
    return { y, k, dem }; };
  return { W: side(z1 - z0, t => [x0 + IN, z0 + t], 1, 0), E: side(z1 - z0, t => [x1 - IN, z0 + t], -1, 0), N: side(x1 - x0, t => [x0 + t, z0 + IN], 0, 1), S: side(x1 - x0, t => [x0 + t, z1 - IN], 0, -1) };
}

// ---- the two sides of one border -> by how much each has to rise, per surface. home: 1 when A, 2 when B may not move.
const spread = (l, near, far) => { // unmeasured places take from the measured ones on both sides, less and less beyond `near` metres; -> [values, how far off they were measured]
  const n = l.length, v = new Float32Array(n), d = new Float32Array(n).fill(1e9); let a = -1; for (let i = 0; i < n; i++) if (!Number.isNaN(l[i])) { for (let k = a + 1; k < i; k++) { v[k] = a < 0 ? l[i] : l[a] + (l[i] - l[a]) * (k - a) / (i - a); d[k] = Math.min(i - k, a < 0 ? 1e9 : k - a); } v[i] = l[i]; d[i] = 0; a = i; } if (a >= 0) for (let k = a + 1; k < n; k++) { v[k] = l[a]; d[k] = k - a; }
  for (let i = 0; i < n; i++) v[i] *= clamp(1 - (d[i] - near) / (far - near), 0, 1); return [v, d]; };
function meet(A, B, home) {
  const n = A.dem.length, nan = () => new Float32Array(n).fill(NaN), any = nan(), share = nan(), mine = [0, 1, 2].map(nan), theirs = [0, 1, 2].map(nan);
  for (let i = 0; i < n; i++) {
    let hit = -1, d = NaN, loose = 0; const pair = (j, ok) => { const o = i * K + j, a = A.k[o], b = B.k[o]; if (a < 0 || b < 0 || !ok(a, b)) return false; hit = o; d = B.y[o] - A.y[o] + (a !== b ? (b === 0 ? STEP : 0) - (a === 0 ? STEP : 0) : 0); return true; };
    for (const ok of [(a, b) => a === b, (a, b) => a && b, () => true]) { for (let j = 0; j < K && hit < 0; j++) pair(j, ok); if (hit >= 0) break; loose++; } if (hit < 0) continue;
    any[i] = d; const g = A.dem[i], ea = Math.abs(A.y[hit] - g) + 0.15, eb = Math.abs(B.y[hit] - g) + 0.15; share[i] = home === 1 ? 0 : home === 2 ? 1 : Math.abs(d) < 0.12 || Number.isNaN(g) ? 0.5 : ea * ea / (ea * ea + eb * eb); if (loose < 2) { mine[A.k[hit]][i] = 1; theirs[B.k[hit]][i] = 1; } }
  const [part] = spread(share, 1e8, 1e9), soft = part.map((_, i) => { let s = 0, m = 0; for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) { s += part[k]; m++; } return s / m; }), [all] = spread(any, 4, 10);
  const fill = (marks, sign) => marks.map(m => { const own = m.map((v, i) => v === 1 ? any[i] * (sign > 0 ? soft[i] : 1 - soft[i]) * sign : NaN), [v, d] = spread(own, 1e8, 1e9); return v.map((q, i) => { const f = clamp((d[i] - 3) / 9, 0, 1); return q * (1 - f) + all[i] * (sign > 0 ? soft[i] : 1 - soft[i]) * sign * f; }); });
  return { a: fill(mine, 1), b: fill(theirs, -1), any };
}

export async function hem(names = null, { log = console.log } = {}) {
  const t0 = Date.now(), all = []; for (let i = 0; i < GRID.cols; i++) for (let k = 1; k <= GRID.rows; k++) if (there(nameOf(i, k))) all.push(nameOf(i, k)); committed();
  const around = l => new Set(l.flatMap(n => [-1, 0, 1].flatMap(i => [-1, 0, 1].map(k => beside(n, i, k)))).filter(n => n && there(n))), write = names ? [...around(names)] : all, need = [...around(write)];
  // ---- the neighbours' crossings that reach in
  const F = new Map(); for (const n of need) if (n !== HOME) { const items = await again(fs.readFileSync(file(n))), D = Object.fromEntries(Object.entries(items[0].data).map(([k, v]) => [k, v.array])); F.set(n, { D, own: items[0].own ?? D.ck.length }); }
  const crossing = (D, i) => { const t = turnOf(D.ca[i * 2]), x = D.cq[i * 2], z = D.cq[i * 2 + 1], c = Math.cos(t), s = Math.sin(t); return { x, z, ends: [[x + c * D.cr[i * 2 + 1], z + s * D.cr[i * 2 + 1]], [x - c * D.cr[i * 2], z - s * D.cr[i * 2]]] }; };
  let handed = 0; const cross = new Map(); for (const n of need) {
    if (n === HOME) continue; const { D, own } = F.get(n), b = boxOf(n), inBox = (x, z, m) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m, mine = [], add = []; for (let i = 0; i < own; i++) mine.push(crossing(D, i));
    for (const m of around([n])) { const o = m === n || m === HOME ? null : F.get(m); if (!o) continue; for (let i = 0; i < o.own; i++) { const c = crossing(o.D, i); if (inBox(c.x, c.z, MARGIN) || !c.ends.some(e => inBox(...e, 2.6)) || mine.some(q => Math.hypot(q.x - c.x, q.z - c.z) < 1.5)) continue; mine.push(c); add.push([o.D, i]); } }
    const E = {}; for (const [k, s] of FIELDS) { const a = D[k].subarray(0, own * s), r = new a.constructor(a.length + add.length * s); r.set(a); add.forEach(([o, i], j) => { for (let e = 0; e < s; e++) r[a.length + j * s + e] = o[k][i * s + e]; }); E[k] = r; } cross.set(n, E); if (write.includes(n)) handed += add.length; }
  for (const [n, pins] of joinContours(F, beside)) cross.get(n).pins = Float32Array.from(pins);
  // ---- both sides of every border
  const crew = (make, take) => Promise.all(Array.from({ length: +(process.env.CREW ?? 6) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { hem: 1 }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }), next = () => { const j = make(); if (!j) { w.terminate(); ok(); return; } w.postMessage(j); }; w.on('message', m => { if (m.n) take(m); else if (!m.ready) return; next(); }); w.on('error', no); })));
  const jobs = need.slice(), prof = {}; await crew(() => { const n = jobs.shift(); return n && { job: 'profile', n, cross: cross.get(n) }; }, m => { prof[m.n] = m.p; });
  const size = n => { const b = boxOf(n); return [b[2] - b[0], b[3] - b[1]]; }, place = (n, s) => { const [W, H] = size(n); return { W: [0, H + 1], E: [H + 1, H + 1], N: [2 * (H + 1), W + 1], S: [2 * (H + 1) + W + 1, W + 1] }[s]; }, hm = new Map(), rows = [], list = (n, side, s) => { const [o, l] = place(n, side), p = s * sizeOf(boxOf(n)) + o; return hm.get(n).subarray(p, p + l); };
  for (const n of write) if (n !== HOME) hm.set(n, new Float32Array(3 * sizeOf(boxOf(n))));
  for (const n of need) for (const [m, a, b] of [[beside(n, 1, 0), 'E', 'W'], [beside(n, 0, 1), 'S', 'N']]) {
    if (!m || !prof[m] || !hm.has(n) && !hm.has(m)) continue; const r = meet(prof[n][a], prof[m][b], n === HOME ? 1 : m === HOME ? 2 : 0), g = boxOf(n); for (let s = 0; s < 3; s++) { if (hm.has(n)) list(n, a, s).set(r.a[s]); if (hm.has(m)) list(m, b, s).set(r.b[s]); }
    let worst = 0, p = 0, long = 0; r.any.forEach((d, i) => { if (Math.abs(d) > 0.05) long++; if (Math.abs(d) > Math.abs(worst)) { worst = d; p = i; } }); if (long) rows.push([n + '|' + m, a === 'E' ? g[2] : g[0] + p, a === 'E' ? g[1] + p : g[3], worst, long]); }
  // ---- corners: up to four sheets meet in one point. Which corner of a sheet it is; its two borders there and which of their ends
  const ENDS = [[0, 0, 'W', 0, 'N', 0], [1, 0, 'E', 0, 'N', 1], [0, 1, 'W', 1, 'S', 0], [1, 1, 'E', 1, 'S', 1]], OVER = 6;
  for (let i = 0; i <= GRID.cols; i++) for (let k = 0; k <= GRID.rows; k++) {
    const four = ENDS.map(([a, b, s, e, r, f]) => { const n = nameOf(i - a, k - b + 1), p = n && prof[n]?.[s]; if (!p) return null; const o = e ? p.y.length - K : 0; return Number.isNaN(p.y[o]) || p.k[o] < 0 ? null : { n, y: p.y[o] + (p.k[o] === 0 ? STEP : 0), road: p.k[o] === 0, s, e, r, f }; }).filter(Boolean); if (four.length < 2) continue;
    if (four.every(o => o.road) || four.every(o => !o.road)) for (const o of four) if (o.road) o.y -= STEP; const home = four.find(o => o.n === HOME), y = home ? home.y : four.reduce((a, o) => a + o.y, 0) / four.length;
    for (const o of four) { if (!hm.has(o.n)) continue; for (const [side, end] of [[o.s, o.e], [o.r, o.f]]) for (let s = 0; s < 3; s++) { const l = list(o.n, side, s), at = j => end ? l.length - 1 - j : j, off = y - o.y - l[at(0)]; for (let j = 0; j < OVER; j++) l[at(j)] += off * (1 - j / OVER); } } }
  // ---- into the files
  const todo = write.filter(n => n !== HOME); await crew(() => { const n = todo.shift(); return n && { job: 'write', n, hm: Int16Array.from(hm.get(n), v => Math.round(clamp(v, -6, 6) / UNIT)), cross: cross.get(n), own: F.get(n).own }; }, () => {});
  rows.sort((a, b) => Math.abs(b[3]) - Math.abs(a[3])); log(`hem: ${write.length} sheets, ${rows.length} borders with gaps over 5 cm, ${rows.reduce((a, r) => a + r[4], 0)} m in all; ${handed} crossings handed over; ${((Date.now() - t0) / 1000).toFixed(0)} s`); return rows;
}

if (!isMainThread && workerData?.hem) {
  parentPort.on('message', async ({ job, n, cross, hm, own }) => {
    if (job === 'profile') { let D = null; if (n !== HOME) { D = { ...await factsOf(n), ...cross }; delete D.hm; } parentPort.postMessage({ n, p: await profile(n, D) }); return; }
    const items = await again(fs.readFileSync(file(n))), it = items[0]; it.own = own; for (const [k] of FIELDS) it.data[k].array = cross[k]; if (hm.some(v => v)) it.data.hm = { array: hm }; else delete it.data.hm;
    if (cross.pins.length) it.data.pins = { array: cross.pins, size: 4, step: 0.001 };
    else delete it.data.pins;
    const to = file(n); fs.writeFileSync(to + '.new', pack(items)); fs.renameSync(to + '.new', to); parentPort.postMessage({ n }); });
  parentPort.postMessage({ ready: 1 });
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const names = process.argv.slice(2).filter(a => !a.startsWith('--')), rows = await hem(names.length ? names : null); for (const r of rows.slice(0, 24)) console.log('  ', r[0], `${r[1]},${r[2]}`, r[3].toFixed(2), 'm; over 5 cm for', r[4], 'm'); }
