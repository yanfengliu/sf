// The city survey has no yards across the county line. Use the next
// county's lot lines, moved into the frame of the drawn walls. This is a
// visual fit, never a source of addresses or a legal description of land.
import fs from 'node:fs';
import path from 'node:path';
import { WORK } from '../../data/lib.mjs';
import { area2, inPoly, segDist } from '../../build/geo.mjs';
import { Segments, dist } from '../lib.mjs';
import { PLACE } from '../../../src/world/ground/facts.js';
import { groundOf } from '../ground/read.mjs';
import { hands } from '../../lib/hand.mjs';
import { COUNTY, END } from '../ground/south.mjs';

const inside = (p, x, z) => p.every((r, i) => inPoly(r, x, z) === (i === 0));
const outline = p => {
  const xs = p[0].map(q => q[0]), zs = p[0].map(q => q[1]);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
};
const measure = p => p.reduce((a, r, i) => a + (i ? -1 : 1) * Math.abs(area2(r)) / 2, 0);
const index = (x, z, s) => Math.floor(x / s) * 65536 + Math.floor(z / s);
const split = (x, z) => (Math.floor(x * 4) * 71 + Math.floor(z * 4) * 13) % 3 === 0;

// Measure drift against the corners of small buildings that have only one
// possible lot. Hold out one third of buildings to test the adjustment.
// Common corners stay common, including where two ground sheets meet.
export function fit(lots, homes) {
  const cells = new Map(), patches = new Map(), test = [];
  for (const p of lots) {
    const a = measure(p);
    if (a < 15 || a > 8000) continue;
    const [x0, z0, x1, z1] = outline(p);
    for (let i = Math.floor(x0 / 40); i <= x1 / 40; i++) for (let j = Math.floor(z0 / 40); j <= z1 / 40; j++) {
      const k = i * 65536 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(p);
    }
  }
  const step = 400, radius = 780;
  for (const { x, z, ring } of homes) {
    if (z < COUNTY || z > END) continue;
    const found = (cells.get(index(x, z, 40)) ?? []).filter(p => inside(p, x, z));
    if (found.length !== 1) continue;
    const p = found[0], area = measure(p);
    if (area < 80 || area > 550 || Math.abs(area2(ring)) > area * 1.98) continue;
    if (split(x, z)) { test.push({ p, ring }); continue; }
    const key = index(x, z, step);
    if (!patches.has(key)) patches.set(key, { x: 0, z: 0, n: 0, score: new Uint32Array(625) });
    const q = patches.get(key);
    q.x += x;
    q.z += z;
    q.n++;
    for (let i = 0; i < q.score.length; i++) {
      const dx = (i % 25 - 12) / 5, dz = (Math.floor(i / 25) - 12) / 5;
      for (const a of ring) if (inPoly(p[0], a[0] + dx, a[1] + dz)) q.score[i]++;
    }
  }
  const samples = [];
  for (const q of patches.values()) {
    if (q.n < 12) continue;
    // For equally good fits prefer the smaller shift.
    const d = i => (i % 25 - 12) ** 2 + (Math.floor(i / 25) - 12) ** 2;
    const i = q.score.reduce((k, a, j) => a > q.score[k] || a === q.score[k] && d(j) < d(k) ? j : k, 312);
    samples.push({ x: q.x / q.n, z: q.z / q.n, dx: (i % 25 - 12) / 5, dz: (Math.floor(i / 25) - 12) / 5, n: q.n });
  }
  const move = ([x, z]) => {
    let w = 0.16, dx = 0, dz = 0;
    for (const q of samples) {
      const r = ((x - q.x) ** 2 + (z - q.z) ** 2) / (radius * radius);
      if (r >= 1) continue;
      const f = (1 - r) ** 3 * Math.sqrt(q.n);
      dx += q.dx * f; dz += q.dz * f; w += f;
    }
    return [x - dx / w, z - dz / w];
  };
  let raw = 0, after = 0, corners = 0;
  for (const { p, ring } of test) {
    const shifted = p.map(r => r.map(move));
    for (const a of ring) {
      raw += +inside(p, ...a);
      after += +inside(shifted, ...a);
      corners++;
    }
  }
  return { move, report: { samples: samples.length, homes: test.length, corners, raw, after } };
}

let county;
export function southernLots([x0, z0, x1, z1], homes) {
  if (z1 <= COUNTY || x1 < -7800 || x0 > 2600) return [];
  if (!county) {
    const lots = JSON.parse(fs.readFileSync(path.join(WORK, 'south-lots.json')));
    const { move, report } = fit(lots, homes);
    if (report.corners < 10000 || report.after <= report.raw) throw new Error('Check southern lots ' + JSON.stringify(report));
    county = [];
    for (const p of lots) {
      const q = p.map(r => r.map(move)), area = measure(q);
      if (area < 45 || area > 2600) continue;
      const box = outline(q);
      if (box[3] < COUNTY || box[2] - box[0] > 125 || box[3] - box[1] > 125) continue;
      // A stable seed for the material and the two sides of a shared fence.
      const lot = 'south-' + outline(p).map(v => Math.round(v * 100)).join('-');
      county.push({ box, lot, shape: [q], area, south: true });
    }
  }
  return county.filter(({ box: b }) => b[2] > x0 - 30 && b[0] < x1 + 30 && b[3] > z0 - 30 && b[1] < z1 + 30)
    .map(({ lot, shape, area, south }) => ({ lot, shape, area, south }));
}

// A fence post is narrower than a yard pixel. Stop the run at the actual
// wall or door, even if it crosses the middle of the line. The gaps pass
// also clears paths, steps and driveways before the fences are packed.
export async function clearFences(sheet, runs, homes, doors) {
  if (!runs.some(r => Math.max(r.a[1], r.b[1]) >= COUNTY)) return runs;
  const ground = await groundOf(sheet, (await hands()).of(sheet));
  const [x0, z0, x1, z1] = ground.box;
  const walls = new Segments(6), entry = new Segments(6), cells = new Map();
  for (const { x, z, ring } of homes) {
    if (z < COUNTY - 120 || x < x0 - 120 || x > x1 + 120 || z < z0 - 120 || z > z1 + 120) continue;
    walls.line(ring, true, true);
    const [w, n, e, s] = outline([ring]);
    for (let i = Math.floor(w / 12); i <= e / 12; i++) for (let j = Math.floor(n / 12); j <= s / 12; j++) {
      const k = i * 65536 + j;
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k).push(ring);
    }
  }
  for (const [x, z, dx, dz, garage, width] of doors) {
    const w = width ?? (garage ? 4.7 : 1.8);
    entry.add([x, z], [x + dx * 1.7, z + dz * 1.7], Math.max(0.7, w / 2 + 0.1));
  }
  const paved = k => k === PLACE.ROAD || k === PLACE.WALK || k === PLACE.APRON;
  const free = (x, z, dx, dz) => {
    if (paved(ground.kind(x, z)) || paved(ground.kind(x + dz, z - dx)) || paved(ground.kind(x - dz, z + dx))) return false;
    if (walls.near(x, z, 0.11).tag) return false;
    for (const p of cells.get(index(x, z, 12)) ?? []) if (inPoly(p, x, z)) return false;
    for (const e of entry.around(x, z, 3)) if (segDist(x, z, e.a, e.b) < e.tag) return false;
    return true;
  };
  const kept = [];
  for (const r of runs) {
    const { a, b } = r, l = dist(a, b);
    if (Math.max(a[1], b[1]) < COUNTY) { kept.push(r); continue; }
    if (l < 0.05) continue;
    const n = Math.ceil(l / 0.1), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    const at = i => [a[0] + dx * l * i / n, a[1] + dz * l * i / n];
    let start = -1;
    for (let i = 0; i <= n + 1; i++) {
      if (i <= n && free(...at(i), dx * 0.09, dz * 0.09)) {
        if (start < 0) start = i;
      } else if (start >= 0) {
        if (start === 0 && i > n) kept.push(r);
        else if ((i - 1 - start) * l / n > 0.55) kept.push({ ...r, a: at(start), b: at(i - 1) });
        start = -1;
      }
    }
  }
  return clearFlights(sheet, kept);
}

// These two hillside stairs run well past the usual front path. Fit
// the gate to the full flight including the rail and the bottom step.
// Door centre, outward unit vector and end of the stairs in metres.
const flights = {
  F11: [-3545.988, 10815.870, -.679714, -.733477, 7.22],
  J12: [-219.195, 11114.773, .848897, -.528558, 6.68],
};
export function clearFlights(sheet, runs) {
  if (!Object.hasOwn(flights, sheet)) return runs;
  const [x, z, u, v, length] = flights[sheet];
  const local = ([a, b]) => [(a - x) * u + (b - z) * v, (b - z) * u - (a - x) * v];
  return runs.flatMap(r => {
    const { a, b } = r, p = local(a), q = local(b);
    let start = 0, end = 1;
    for (const [i, lo, hi] of [[0, -.08, length + .46], [1, -1.16, 1.16]]) {
      const d = q[i] - p[i];
      if (Math.abs(d) < 1e-8) {
        if (p[i] < lo || p[i] > hi) return [r];
        continue;
      }
      const first = (lo - p[i]) / d, last = (hi - p[i]) / d;
      start = Math.max(start, Math.min(first, last));
      end = Math.min(end, Math.max(first, last));
      if (end <= start) return [r];
    }
    const at = t => a.map((c, i) => c + (b[i] - c) * t), l = dist(a, b), out = [];
    if (l * start > .55) out.push({ ...r, b: at(start) });
    if (l * (1 - end) > .55) out.push({ ...r, a: at(end) });
    return out;
  });
}
