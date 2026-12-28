// Stands things on the grown streets of the whole city, once and for all: the parked cars in the curb's real spaces, the trees, the corners of the houses.
// Every sheet is grown here just as the page grows it, so what stands on it has its exact height before, while and after its streets appear.
// node tools/bake/seat.mjs [K3 …]     Order: city.mjs, sheet-ground.mjs all, seat.mjs, city.mjs. Needs data/work/parked-rule.json (roads.mjs) for places without a curb survey.
// --moved=H11,H12 only applies tree moves from those rebuilt sheets when reusing an existing stand.
// -> public/world/parked.bin, public/world/trees.bin (heights), data/work/seat/houses.json (heights of the drawn ground at the corners of houses above the coarse ground, in steps of 5 cm, for city.mjs)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { WORK } from '../data/lib.mjs'; import { OUT, rng } from '../build/geo.mjs';
import { EXT, Segments, clamp, dist, inBox } from './lib.mjs';
import { pack, unpack } from './pack.mjs'; import { hands } from '../lib/hand.mjs';
import { factsOf } from './ground/read.mjs'; import { schoolParking } from './ground/bellevue.mjs';
import { grow } from '../../src/world/ground/grow.js'; import { Lay } from '../../src/world/ground/lay.js'; import { CROSS, LINE, isCurb, PLACE, WAY, lines, turnOf } from '../../src/world/ground/facts.js';
import { boxOf, sheetAt } from '../../src/world/sheets.js'; import { FINE, TURN } from '../../src/world/ground/yards.js'; import { KIND, centre, sampler } from '../../src/world/town/record.js';
import { houseSections } from './ground/sections.mjs';
import { parkingWalls } from './ground/clearance.mjs';
import { COUNTY } from './ground/south.mjs';
import { GONE } from './trees/stand.mjs';
import { parkingLimits, southernParking } from './ground/southparking.mjs';

const MODELS = ['hatch', 'sedan', 'boxy', 'liftback', 'crossover', 'suv', 'pickup', 'ev', 'van'], MIX = [13, 20, 5, 9, 24, 13, 5, 9, 2], LEN = [4.26, 4.86, 4.7, 4.46, 4.58, 5.02, 5.39, 4.16, 5.6], WID = [1.79, 1.83, 1.74, 1.745, 1.84, 1.97, 1.89, 1.765, 2.05], BASE = [2.63, 2.78, 2.72, 2.7, 2.66, 2.87, 3.235, 2.6, 3.45];
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), unit = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const landOf = async () => { const [l] = await unpack(fs.readFileSync(process.env.SF_LAND || path.join(OUT, 'land.bin'))); return sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }); };
// How often a space of this kind is taken on a weekday morning; ordinary parking is judged by the neighbourhood.
const TAKEN = { 'goods loading': 0.4, 'passenger loading': 0.25, 'truck loading': 0.4, loading: 0.3, 'disabled parking': 0.5, 'special permit': 0.7 };

function turnIndex(yaw) { return Math.round((((yaw / (2 * Math.PI)) % 1 + 1) % 1) * 1440) % 1440; }

if (isMainThread) await main(); else serve();

async function main() {
  const only = process.argv.slice(2).filter(a => /^[A-O]\d+$/.test(a)), dir = process.env.SF_SHEETS || path.join(OUT, 'sheets');
  if (!only.length && (process.env.SF_SHEETS || process.env.SF_HOMES || process.env.SF_LAND)) throw new Error('Give the sheet names for a seating trial');
  const names = fs.readdirSync(dir).filter(n => fs.existsSync(path.join(dir, n, 'ground.bin'))), hand = await hands(), jobs = new Map(names.map(n => [n, { sheet: n, hand: hand.of(n), pieces: [], rule: [], stalls: [], trees: [], houses: [] }])), jobAt = (x, z) => inBox(EXT, x, z) ? null : jobs.get(sheetAt(x, z));
  const { load } = await import('../data/index.mjs'), curbs = load('curbs');
  // where a café has its parklet nobody parks: life's list of tables says where
  const TABLES = path.join(WORK, 'life/tables.json'); if (fs.existsSync(TABLES)) for (const p of JSON.parse(fs.readFileSync(TABLES, 'utf8')).places) for (const e of p.entries) if (e.as === 'parklet') { const u = Math.cos(e.turn) * 2.9, w = -Math.sin(e.turn) * 2.9; curbs.push({ id: -1, x: e.x, z: e.z, length: 5.8, cars: 0, kind: 'parklet', line: [[e.x - u, e.z - w], [e.x + u, e.z + w]] }); }
  const stops = load('stops');
  for (const j of jobs.values()) if (boxOf(j.sheet)[3] > COUNTY) j.limits = parkingLimits(boxOf(j.sheet), curbs, stops);
  // Angled parking, where the open map knows of it.
  const roads = new Segments(12), DRIVEN = /^(residential|tertiary|secondary|primary|unclassified|living_street)/; for (const r of load('roads')) if (DRIVEN.test(r.kind) && r.line) roads.line(r.line, false, r);
  const angle = (x, z) => { const n = roads.near(x, z, 16); if (!n.tag?.parking) return 0; const left = (n.b[0] - n.a[0]) * (z - n.a[1]) - (n.b[1] - n.a[1]) * (x - n.a[0]) < 0, v = n.tag.parking[left ? 0 : 1]; return /^perp/i.test(v) ? 2 : /^diag/i.test(v) ? 1 : 0; };
  // How full the curbs are in the middle of a weekday morning: homes and jobs that share them, within about 200 m.
  const C = 100, near = new Map(), key = (x, z) => Math.floor(x / C) * 1000 + Math.floor(z / C), put = (x, z, k, v) => { const q = key(x, z), o = near.get(q) ?? near.set(q, [0, 0, 0]).get(q); o[k] += v; }; for (const c of curbs) if (c.cars) put(c.x, c.z, 0, c.cars); for (const b of load('blocks')) put(b.x, b.z, 1, b.lived ?? 0); for (const j of load('jobs')) put(j.x, j.z, 2, j.n);
  const around = (x, z) => { let a = 0, b = 0, c = 0; for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const o = near.get(key(x + i * C, z + k * C)); if (o) { a += o[0]; b += o[1]; c += o[2]; } } return { full: clamp(0.55 + 0.15 * Math.log(1 + 2 * (b + c * 0.3) / Math.max(a, 20)), 0.5, 0.95), work: clamp(c / (b * 2 + c + 40), 0, 1) }; };
  // Some records run along a whole block, over the driveways and zones that other records describe piece by piece. Whatever is described in more detail is cut out of them.
  const grid = new Map(), cell = (x, z) => Math.floor(x / 20) * 4096 + Math.floor(z / 20); for (const c of curbs) { const k = cell(c.x, c.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
  const cutUp = c => {
    const P = c.line, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i])); const L = cum.at(-1), seen = new Set(), off = [], place = q => { let bd = 1.6, bs = null; for (let i = 1; i < P.length; i++) { const d = unit(P[i - 1], P[i]), l = cum[i] - cum[i - 1], t = clamp((q[0] - P[i - 1][0]) * d[0] + (q[1] - P[i - 1][1]) * d[1], 0, l), e = dist(q, [P[i - 1][0] + d[0] * t, P[i - 1][1] + d[1] * t]); if (e < bd) { bd = e; bs = cum[i - 1] + t; } } return bs; };
    for (let i = 0, s = 0; s <= L; s += 10) { while (i < P.length - 2 && cum[i + 1] < s) i++; const l = cum[i + 1] - cum[i] || 1, t = clamp((s - cum[i]) / l, 0, 1), x = P[i][0] + (P[i + 1][0] - P[i][0]) * t, z = P[i][1] + (P[i + 1][1] - P[i][1]) * t; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) seen.add(cell(x + a * 20, z + b * 20)); }
    for (const k of seen) for (const o of grid.get(k) ?? []) { if (o === c || o.length > c.length - 0.05 && !(Math.abs(o.length - c.length) <= 0.05 && o.id < c.id) || place([o.x, o.z]) === null) continue; const a = place(o.line[0]), b = place(o.line.at(-1)); if (a === null || b === null || Math.abs(a - b) < 0.3) continue; off.push([Math.min(a, b), Math.max(a, b)]); }
    if (!off.length) return [{ line: P, n: c.cars, whole: true }]; off.sort((a, b) => a[0] - b[0]); const free = []; let s = 0; for (const [a, b] of off) { if (a - s > 0.3) free.push([s, a]); s = Math.max(s, b); } if (L - s > 0.3) free.push([s, L]); if (free.length === 1 && free[0][1] - free[0][0] > L - 0.5) return [{ line: P, n: c.cars, whole: true }];
    const on = s => { let i = 1; while (i < P.length - 1 && cum[i] < s) i++; const l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }; return free.filter(([a, b]) => b - a > 3.85).map(([a, b]) => ({ line: [on(a), ...P.filter((_, i) => cum[i] > a + 0.05 && cum[i] < b - 0.05), on(b)], n: Math.max(1, Math.floor((b - a + 0.35) / 5)) }));
  };
  const known = new Set(); for (const c of curbs) { known.add(Math.floor(c.x / 25) * 4096 + Math.floor(c.z / 25)); if (!c.cars || c.length < 3.4) continue; const j = jobAt(c.x, c.z); if (!j) continue; const a = around(c.x, c.z); for (const q of cutUp(c)) j.pieces.push({ line: q.line, n: q.n, paid: q.whole && c.kind === 'parking' && c.spaces > 0 && c.rules?.some(r => r[6] > 0) ? c.spaces : 0, taken: TAKEN[c.kind] ?? 1, van: /goods|truck/.test(c.kind), angle: angle(c.x, c.z), ...a }); }
  for (const c of JSON.parse(fs.readFileSync(path.join(WORK, 'parked-rule.json')))) { const i = Math.floor(c[0] / 25), k = Math.floor(c[1] / 25); let seen = false; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) seen ||= known.has((i + a) * 4096 + k + b); if (!seen) jobAt(c[0], c[1])?.rule.push([...c, around(c[0], c[1]).full]); }
  // The stalls of parking lots, from the yards of each sheet: corner, direction in which they follow each other, how many, width, depth; the cars' noses point away from the aisle.
  for (const n of names) { const f = path.join(dir, n, 'yard.bin'); if (!fs.existsSync(f)) continue; const d = (await unpack(fs.readFileSync(f)))[0].data, b = boxOf(n), j = jobs.get(n); for (let i = 0; i < d.sk.array.length / 4; i++) { const x = b[0] + d.sa.array[i * 3] / FINE, z = b[1] + d.sa.array[i * 3 + 1] / FINE, t = d.sa.array[i * 3 + 2] / TURN, dx = Math.cos(t), dz = Math.sin(t), w = d.sk.array[i * 4 + 1] / 50, deep = d.sk.array[i * 4 + 2] / 25; for (let k = 0; k < d.sk.array[i * 4]; k++) { const u = (k + 0.5) * w, X = x + dx * u - dz * deep / 2, Z = z + dz * u + dx * deep / 2; if (!inBox(EXT, X, Z)) j.stalls.push([X, Z, -dz, dx, around(X, Z)]); } } }
  const [T] = await unpack(fs.readFileSync(path.join(OUT, 'trees.bin'))); replant(T); const at = T.data.at.array; for (let i = 0; i < T.n; i++) if (T.data.kind.array[4 * i] !== GONE) jobAt(at[i * 2], at[i * 2 + 1])?.trees.push(i, at[i * 2], at[i * 2 + 1]);
  // Corners of houses, each a little in front of the wall: before the front wherever a corner belongs to one.
  const walls = parkingWalls(), owner = []; for await (const { table: H } of houseSections()) { for (let i = 0; i < H.n; i++) { const [x, z] = centre(H, i), j = jobAt(x, z); if (!j) continue; const s = H.start[i], n = H.start[i + 1] - s, p = Array.from({ length: n }, (_, e) => [x + H.p[(s + e) * 2] / 50, z + H.p[(s + e) * 2 + 1] / 50]), k = Array.from({ length: n }, (_, e) => H.k[(s + e) * 2] & 7);
    if (p.some(q => q[1] >= COUNTY - 4)) walls.add(p, H.from + i);
    let a = 0; p.forEach((q, e) => { const r = p[(e + 1) % n]; a += q[0] * r[1] - r[0] * q[1]; }); const side = a > 0 ? 1 : -1; const other = [];
    owner.push([`${H.o[i * 2]},${H.o[i * 2 + 1]}`, j.sheet, j.houses.length / 4, n, other]);
    for (let e = 0; e < n; e++) { const b = (e + n - 1) % n, next = k[e] === KIND.FRONT || k[b] !== KIND.FRONT, q = p[e], o = next ? p[(e + 1) % n] : p[b], d = unit(q, o), l = Math.min(0.25, dist(q, o) / 2), m = next ? side : -side; const u = q[0] + d[0] * l + d[1] * m * 0.15, v = q[1] + d[1] * l - d[0] * m * 0.15;
      j.houses.push(u, v, q[0], q[1]);
      // A long building may cross a sheet boundary. Sample on the sheet
      // under this corner as well, instead of clipping it to the seam.
      const there = jobAt(u, v);
      if (there && there !== j) {
        other.push([e, there.sheet, there.houses.length / 4]);
        there.houses.push(u, v, q[0], q[1]);
      }
    }
  } }
  // Growing goes on in a few helpers.
  const todo = [...jobs.values()].filter(j => (!only.length || only.includes(j.sheet)) && (j.pieces.length || j.trees.length || j.houses.length || j.rule.length || j.stalls.length)), done = new Map(); log('sheets', todo.length, 'pieces', todo.reduce((a, j) => a + j.pieces.length, 0), 'trees', todo.reduce((a, j) => a + j.trees.length / 3, 0));
  await Promise.all(Array.from({ length: Math.min(6, todo.length, os.cpus().length) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { resourceLimits: { maxOldGenerationSizeMb: 6000 } }), next = () => { const j = todo.shift(); if (j) w.postMessage(j); else { w.terminate(); ok(); } }; w.on('error', no); w.on('message', r => { if (r.error) return no(new Error(r.error)); done.set(r.sheet, r); log(r.sheet, JSON.stringify(r.say)); next(); }); next(); })));
  // Test all spaces, including those left empty in the morning. Check the
  // stored position to the nearest 1/32 m and the stored quarter-degree turn.
  let removed = 0;
  for (const r of done.values()) r.cars = r.cars.filter(([x, z, a, m]) => {
    if (z < COUNTY) return true;
    const packed = v => Math.round(Math.fround(v) * 32) / 32;
    if (!walls.hit(packed(x), packed(z), turnIndex(a) * Math.PI / 720, m)) return true;
    removed++;
    return false;
  });
  log('spaces through walls beyond the survey', removed);
  function heights(dest) {
    const H = {};
    for (const [k, s, from, m, other] of owner) {
      const r = done.get(s);
      if (!r) continue;
      H[k] = Array.from(r.houses.subarray(from, from + m));
      for (const [corner, sheet, i] of other) {
        const height = done.get(sheet)?.houses[i];
        if (height != null && height !== -32768) H[k][corner] = height;
      }
    }
    fs.mkdirSync(dest, { recursive: true });
    fs.writeFileSync(path.join(dest, 'houses.json'), JSON.stringify(H));
    log('houses', Object.keys(H).length);
  }
  if (only.length) {
    const dest = process.env.SF_SHEETS ? path.join(dir, 'seat') : path.join(WORK, 'seat');
    fs.mkdirSync(dest, { recursive: true });
    for (const r of done.values()) fs.writeFileSync(path.join(dest, r.sheet + '.json'), JSON.stringify(r.cars));
    if (process.env.SF_SHEETS) {
      heights(dest);
      placedTrees(dir, true);
    }
    return log('a trial: nothing in public/ was changed');
  }
  // ---- cars on a bridge or in a cut stand on that road, not on the ground below or above it
  { const { Decks } = await import('./freeways/stand.mjs'), D = new Decks(), land = await landOf(); let up = 0, off = 0; for (const r of done.values()) r.cars = r.cars.filter(c => { const q = D.car(c[0], c[1], -Math.sin(c[2]), -Math.cos(c[2]), c[4] + land(c[0], c[1])); if (q === false) { off++; return false; } if (q) { up++; c[4] = q.y - land(c[0], c[1]); c[5] = Math.atan(q.along); c[6] = Math.atan(q.across); } return true; }); log('cars on bridges and in cuts', up, 'taken off freeways', off); }
  // ---- cars: a cell at a time, in the order in which its spaces fill up. turn: 100 = the last to be taken on a weekday morning; what lies above is empty then
  const CELL = 160, G = 96, cars = [...done.values()].flatMap(r => r.cars), cellOf = c => Math.floor((c[1] + 3600) / CELL) * G + Math.floor((c[0] + 9600) / CELL); cars.forEach(c => { c.cell = cellOf(c); c.turn = Math.min(255, Math.round(c[7] / c[8] * 100)); }); cars.sort((a, b) => a.cell - b.cell || a.turn - b.turn); const n = cars.length, cat = new Float32Array(n * 2), yaw = new Int16Array(n), kind = new Uint8Array(n), up = new Int16Array(n), lean = new Int8Array(n * 2), turn = new Uint8Array(n);
  cars.forEach((c, i) => { cat.set([c[0], c[1]], i * 2); yaw[i] = turnIndex(c[2]); kind[i] = c[3]; up[i] = Math.round(c[4] * 100); lean.set([clamp(Math.round(c[5] * 200), -127, 127), clamp(Math.round(c[6] * 200), -127, 127)], i * 2); turn[i] = c.turn; });
  const bin = pack([{ name: 'parked', n, models: MODELS, cell: CELL, data: { at: { array: cat, size: 2, step: 1 / 32 }, yaw, kind, up, lean: { array: lean, size: 2 }, turn } }], { report: true }); fs.writeFileSync(path.join(OUT, 'parked.bin'), bin); log('spaces', n, 'taken in the morning', cars.filter(c => c.turn < 100).length, 'parked.bin', (bin.length / 1e6).toFixed(2), 'MB');
  // ---- trees: a column of heights above the coarse ground in centimetres; -32768: not on a grown sheet
  function placedTrees(dest, trial) {
    const rise = trial && T.data.rise ? T.data.rise.array.slice() : new Int16Array(T.n).fill(-32768);
    let off = 0;
    for (const r of done.values()) for (let i = 0; i < r.trees.length; i += 2) {
      rise[r.trees[i]] = r.trees[i + 1];
      if (Math.abs(r.trees[i + 1]) > 60) off++;
    }
    const { at: A, size, kind: K, seed } = T.data;
    // Keep the row so that no later tree changes its shape or colour.
    for (const r of done.values()) for (const i of r.inRoad) K.array[4 * i] = GONE;
    const tb = pack([{ name: 'trees', species: T.species, n: T.n, hero: T.hero, data: {
      at: { array: A.array, size: 2, step: 1 / 16 }, size: { array: size.array, size: 2, step: 1 / 20 },
      kind: { array: K.array, size: 4 }, seed: seed.array, rise,
      ...(T.data.tint ? { tint: T.data.tint.array } : {}), ...planes(T.data)
    } }], { report: true });
    fs.writeFileSync(path.join(dest, 'trees.bin'), tb);
    log('trees', T.n, 'more than 0.6 m off the coarse ground', off, (tb.length / 1e6).toFixed(2), 'MB');
  }
  placedTrees(OUT, false);
  heights(path.join(WORK, 'seat'));
}

function serve() {
  const land = landOf(); parentPort.on('message', async j => { try { parentPort.postMessage(await seat(j, await land)); } catch (e) { parentPort.postMessage({ error: j.sheet + ': ' + (e.stack || e) }); } });
}

// The planes that cut crowns back (trees/clear.mjs) stay with their trees.
function planes({ cuts, cut, handAt, handCuts, handCut }) { return cuts ? { cuts: cuts.array, cut: { array: cut.array, size: 3 }, ...(handAt ? { handAt: { array: handAt.array, size: 2 }, handCuts: handCuts.array, handCut: { array: handCut.array, size: 3 } } : {}) } : {}; }
// What tools/bake/sheet-ground.mjs found out about the trees: which ones move into their pit or behind the lot line, which ones go. Trees are known by the place they had.
function replant(T) {
  const dir = path.join(process.env.SF_SHEETS || WORK, 'trees-moved');
  const list = process.argv.find(a => a.startsWith('--moved='))?.slice(8).split(',');
  if (!list && !fs.existsSync(dir)) return;
  const files = list ? list.map(s => {
    if (!/^[A-O]\d+$/.test(s)) throw new Error('Invalid sheet for tree placement');
    return s + '.json';
  }) : fs.readdirSync(dir).filter(f => f.endsWith('.json'));
  const move = new Map(), drop = new Set(), key = (x, z) => Math.round(x * 16) + ',' + Math.round(z * 16);
  for (const f of files) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f)));
    for (const m of d.move) move.set(key(m[0], m[1]), m);
    for (const q of d.drop) drop.add(key(q[0], q[1]));
  }
  // A finished tree's shape and direction use its index. Repacking
  // a few sheets must not change the trees on every later sheet.
  const { at, kind } = T.data;
  let moved = 0, gone = 0;
  for (let i = 0; i < T.n; i++) {
    const x = at.array[2 * i], z = at.array[2 * i + 1];
    if (kind.array[4 * i] === GONE || inBox(EXT, x, z)) continue;
    const k = key(x, z);
    if (drop.has(k)) { kind.array[4 * i] = GONE; gone++; continue; }
    const m = move.get(k);
    if (!m) continue;
    moved++;
    at.array[2 * i] = Math.round(m[2] * 16) / 16;
    at.array[2 * i + 1] = Math.round(m[3] * 16) / 16;
    if (m[4]) {
      kind.array[4 * i + 1] &= ~3;
      if (!kind.array[4 * i + 2]) kind.array[4 * i + 2] = 45;
    }
  }
  log('trees moved', moved, 'gone', gone);
}

async function seat({ sheet, hand, pieces, rule, stalls, trees, houses, limits }, land) {
  const box = boxOf(sheet), D = await factsOf(sheet), g = grow(D, box, hand), lay = new Lay(g.lay.P, g.lay.I, g.lay.K, box), say = {}, R = rng(sheet.charCodeAt(0) * 131 + +sheet.slice(1) * 17 + 5), at = (x, z) => lay.at(x, z), cars = [], why = {}, no = k => { why[k] = (why[k] ?? 0) + 1; return false; };
  // ---- the edge of the roadway, with the block on the right of its direction; painted crosswalks; streets with their direction
  const edge = new Segments(4), own = new Segments(4); lines(D.lp, D.ln, (p, i) => { const k = D.lk[i]; if (isCurb(k) || k === LINE.VERGE) { edge.line(p, dist(p[0], p.at(-1)) < 0.01, k); if (k !== LINE.VERGE) own.line(p, false, { p, k }); } });
  const cross = []; for (let i = 0; i < D.ck.length; i++) if ((D.ck[i] & 15) !== CROSS.NONE) { const t = turnOf(D.ca[i * 2]); cross.push({ x: D.cq[i * 2], z: D.cq[i * 2 + 1], t: [Math.cos(t), Math.sin(t)], r0: D.cr[i * 2], r1: D.cr[i * 2 + 1], h: D.ch[i] / 50 }); }
  const ways = new Segments(12); lines(D.wp, D.wn, (p, i) => ways.line(p, false, { one: D.wa[i * WAY + 1] }));
  // ---- cars already standing, for asking whether a place is free
  const cells = new Map(), rect = c => { const [x, z, a, m] = c, s = Math.sin(a), q = Math.cos(a); return { x, z, f: [-s, -q], r: [q, -s], l: LEN[m] / 2, w: WID[m] / 2 }; }, apart = (a, b, gap) => { for (const [o, p] of [[a, b], [b, a]]) for (const [ax, h] of [[o.f, o.l], [o.r, o.w]]) { const d = Math.abs((p.x - o.x) * ax[0] + (p.z - o.z) * ax[1]), e = p.l * Math.abs(p.f[0] * ax[0] + p.f[1] * ax[1]) + p.w * Math.abs(p.r[0] * ax[0] + p.r[1] * ax[1]); if (d > h + e + gap) return true; } return false; };
  const others = (x, z) => { const o = []; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) o.push(...cells.get(Math.floor(x / 6 + i) * 65536 + Math.floor(z / 6 + k)) ?? []); return o; };
  const corner = (o, a, b) => [o.x + o.f[0] * o.l * a + o.r[0] * o.w * b, o.z + o.f[1] * o.l * a + o.r[1] * o.w * b], onRoad = (x, z) => { const k = lay.kind(x, z); return k === PLACE.ROAD || k === 255 && !inBox(box, x, z, 0.5); };
  const inCross = (x, z, m) => cross.some(c => { const a = (x - c.x) * c.t[0] + (z - c.z) * c.t[1], b = (x - c.x) * -c.t[1] + (z - c.z) * c.t[0]; return a > -c.r0 - 0.3 && a < c.r1 + 0.3 && Math.abs(b) < c.h + m; });
  // Puts a car down if there is room. full: how often the place is taken. free: width of the lane that must stay open beside it.
  const stand = (x, z, a, m, full, { tight = 0.22, free = 2.5, angled = false, lot = false } = {}) => {
    const o = rect([x, z, a, m]); for (const [p, q] of [[0.96, 1], [0.96, -1], [-0.96, 1], [-0.96, -1]]) { const c = corner(o, p, q); if (lot) { const k = lay.kind(...c); if (k !== PLACE.LOT && k !== 255) return no('off the lot'); continue; } if (!onRoad(...c) && !(angled && p > 0)) return no('off the road'); if (inCross(...c, 0.45)) return no('on a crosswalk'); } if (inCross(x, z, 0.45)) return no('on a crosswalk');
    const list = others(x, z); for (const b of list) if (!apart(o, b, tight)) return no('no room'); const n = edge.near(x, z, 9), out = n.tag !== null ? unit(n.a, n.b) : null; // the lane beside it
    if (out && !angled) { const e = [out[1], -out[0]]; for (const s of [0.9, free * 0.55, free]) { const X = x + e[0] * (WID[m] / 2 + s), Z = z + e[1] * (WID[m] / 2 + s); if (!onRoad(X, Z)) return no('street too narrow'); for (const b of others(X, Z)) { const dx = X - b.x, dz = Z - b.z; if (Math.abs(dx * b.f[0] + dz * b.f[1]) < b.l && Math.abs(dx * b.r[0] + dz * b.r[1]) < b.w) return no('street too narrow'); } } }
    const w = BASE[m] / 2, y = [[w, 0], [-w, 0], [0, 0.8], [0, -0.8]].map(([f, r]) => at(x + o.f[0] * f + o.r[0] * r, z + o.f[1] * f + o.r[1] * r)), c = at(x, z); if (c === null) return no('no ground'); for (const [i, k] of [[0, 1], [1, 0], [2, 3], [3, 2]]) if (y[i] === null) y[i] = y[k] === null ? c : 2 * c - y[k]; const pitch = Math.atan2(y[0] - y[1], w * 2), roll = Math.atan2(y[2] - y[3], 1.6); if (Math.abs(pitch) > 0.6 || Math.abs(roll) > 0.6 || y.some(v => Math.abs(v - c) > 1.4)) return no('too steep');
    const q = Math.floor(x / 6) * 65536 + Math.floor(z / 6); if (!cells.has(q)) cells.set(q, []); cells.get(q).push(o); cars.push([x, z, a, m, (y[0] + y[1]) / 2 - land(x, z), pitch, roll, R(), full]); return true;
  };
  const modelOf = (max, work, van) => { const mix = MIX.map((v, i) => LEN[i] > max ? 0 : v * (i === 8 ? 1 + work * 5 + (van ? 40 : 0) : i === 6 ? 1 + work * 1.5 + (van ? 6 : 0) : 1)); let t = R() * mix.reduce((a, b) => a + b, 0); for (let i = 0; i < mix.length; i++) if (mix[i] && (t -= mix[i]) <= 0) return i; return 7; };
  // ---- the surveyed pieces of curb: metered ones have a painted space for every car, elsewhere people fit in as they can
  pieces.sort((a, b) => b.paid - a.paid || b.n - a.n);
  if (sheet === 'H11') pieces.push(...schoolParking());
  if (limits) {
    const extra = southernParking(D, box, lay, pieces, limits, houses);
    pieces.push(...extra);
    say.extra = extra.reduce((n, q) => n + q.n, 0);
  }
  let asked = 0; for (const p of pieces) {
    const P = p.line, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist(P[i - 1], P[i])); const L = cum.at(-1); if (L < 3.3) continue; const on = s => { let i = 1; while (i < P.length - 1 && cum[i] < s) i++; const l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
    // A point of the piece, moved onto the curb as it is drawn; n points into the block.
    const curb = s => { const q = on(s), c = own.near(q[0], q[1], 3.4); if (!c.tag) return null; const d = unit(c.a, c.b), l = dist(c.a, c.b), t = clamp((q[0] - c.a[0]) * d[0] + (q[1] - c.a[1]) * d[1], 0, l); return { x: c.a[0] + d[0] * t, z: c.a[1] + d[1] * t, d, n: [-d[1], d[0]] }; };
    const full = p.full * p.taken; if (p.angle) { // nose to the curb, square to it or slanted
      const slant = p.angle === 1 ? Math.PI / 3 : Math.PI / 2, pitch = 2.62 / Math.sin(slant), n = Math.floor((L + 0.5) / pitch), s0 = (L - n * pitch) / 2; let put = 0; asked += n; for (let i = 0; i < n; i++) { const c = curb(s0 + (i + 0.5) * pitch); if (!c) { no('no curb'); continue; } const way = ways.near(c.x, c.z, 14), one = way.tag?.one ? unit(way.a, way.b).map(v => v * (way.tag.one === 2 ? -1 : 1)) : c.d, along = one[0] * c.d[0] + one[1] * c.d[1] < 0 ? -1 : 1, m = modelOf(5.1, p.work, false), v = [c.d[0] * Math.cos(slant) * along + c.n[0] * Math.sin(slant), c.d[1] * Math.cos(slant) * along + c.n[1] * Math.sin(slant)], back = (LEN[m] / 2 * Math.sin(slant) + WID[m] / 2 * Math.cos(slant) + 0.12) / Math.sin(slant), a = Math.atan2(-v[0], -v[1]) + (R() - 0.5) * 0.05; if (stand(c.x - v[0] * back, c.z - v[1] * back, a, m, full, { tight: 0.15, angled: true })) put++; } if (put > n * 0.5) continue; }
    const spots = []; if (p.paid) { const l = L / p.paid; for (let i = 0; i < p.paid; i++) { const m = modelOf(l - 0.35, p.work, p.van); spots.push([(i + 0.5) * l + (R() - 0.5) * Math.max(0, l - LEN[m] - 0.5) * 0.7, m]); } }
    else { let n = p.n, ms; for (; n > 0; n--) { const room = L + 0.5 - 0.42 * (n - 1); ms = Array.from({ length: n }, () => modelOf(n === 1 ? L + 0.5 : 9, p.work, p.van)); for (let q = 0; q < 12 && ms.reduce((a, m) => a + LEN[m], 0) > room; q++) { let k = 0; ms.forEach((m, i) => { if (LEN[m] > LEN[ms[k]]) k = i; }); ms[k] = LEN[ms[k]] > 4.5 ? [3, 4, 0][Math.floor(R() * 3)] : 7; } if (ms.reduce((a, m) => a + LEN[m], 0) <= room) break; } if (!n) continue; const left = Math.max(0, L - ms.reduce((a, m) => a + LEN[m], 0) - 0.42 * (n - 1)), w = Array.from({ length: n + 1 }, (_, i) => (i && i < n ? 1 : 0.7) * (0.15 + R())), sum = w.reduce((a, b) => a + b, 0); let s = Math.min(0, (L - ms.reduce((a, m) => a + LEN[m], 0) - 0.42 * (n - 1)) / 2) + left * w[0] / sum; ms.forEach((m, i) => { spots.push([s + LEN[m] / 2, m]); s += LEN[m] + 0.42 + left * w[i + 1] / sum; }); }
    asked += spots.length; for (const [s, m] of spots) { const a = curb(clamp(s - BASE[m] / 2, 0, L)), b = curb(clamp(s + BASE[m] / 2, 0, L)); if (!a || !b) { no('no curb'); continue; } const c = curb(clamp(s, 0, L)) ?? a, d = dist([a.x, a.z], [b.x, b.z]) > 1 ? unit([a.x, a.z], [b.x, b.z]) : a.d, dir = d[0] * a.d[0] + d[1] * a.d[1] < 0 ? [-d[0], -d[1]] : d, n = [-dir[1], dir[0]], gap = WID[m] / 2 + 0.13 + R() * R() * 0.32, way = ways.near(c.x, c.z, 14), one = way.tag?.one ? unit(way.a, way.b).map(v => v * (way.tag.one === 2 ? -1 : 1)) : null, flip = one && one[0] * dir[0] + one[1] * dir[1] < -0.5 ? -1 : 1, mid = [(a.x + b.x) / 2, (a.z + b.z) / 2]; // at the far curb of a one-way street cars stand with the curb on their left
      const e = [mid[0] - n[0] * gap, mid[1] - n[1] * gap], sag = Math.max(0, (e[0] - c.x) * n[0] + (e[1] - c.z) * n[1] + gap); stand(e[0] - n[0] * sag, e[1] - n[1] * sag, Math.atan2(-dir[0] * flip, -dir[1] * flip) + (R() - 0.5) * 0.035, m, full); }
  }
  say.cars = cars.length; say.asked = asked; for (const [x, z, a, m, , full] of rule) if (z < COUNTY || own.near(x, z, 3.5).tag === null) stand(x, z, a, m, full * 0.8); say.byRule = cars.length - say.cars;
  { const c0 = cars.length; for (const [x, z, fx, fz, a] of stalls) { const m = modelOf(5.1, a.work, false), back = R() < 0.18 ? -1 : 1, off = (R() - 0.5) * 0.35, side = (R() - 0.5) * 0.3; stand(x + fx * off - fz * side, z + fz * off + fx * side, Math.atan2(-fx * back, -fz * back) + (R() - 0.5) * 0.05, m, clamp(0.35 + 0.45 * a.work + 0.15 * R(), 0.2, 0.9), { tight: 0.15, angled: true, lot: true }); } say.inLots = cars.length - c0; } say.why = why;
  // ---- trees and houses
  const T = new Int32Array(trees.length / 3 * 2), inRoad = [];
  let lost = 0;
  for (let i = 0; i < trees.length; i += 3) {
    const x = trees[i + 1], z = trees[i + 2], y = at(x, z);
    if (y === null) lost++;
    // The one-metre mask used to find a pit can miss a road edge.
    if (z >= COUNTY && y !== null && lay.k === PLACE.ROAD) inRoad.push(trees[i]);
    T[i / 3 * 2] = trees[i];
    T[i / 3 * 2 + 1] = y === null ? 0 : Math.round((y - land(x, z)) * 100);
  }
  say.trees = trees.length / 3;
  if (lost) say.treesWithoutGround = lost;
  if (inRoad.length) say.inRoad = inRoad.length;
  const H = new Int16Array(houses.length / 4); for (let i = 0; i < H.length; i++) { const x = houses[i * 4], z = houses[i * 4 + 1], y = at(x, z) ?? at(clamp(x, box[0] + 0.05, box[2] - 0.05), clamp(z, box[1] + 0.05, box[3] - 0.05)); H[i] = y === null ? -32768 : Math.round((y - land(houses[i * 4 + 2], houses[i * 4 + 3])) * 20); } say.corners = H.length;
  return { sheet, cars, trees: T, inRoad, houses: H, say };
}
