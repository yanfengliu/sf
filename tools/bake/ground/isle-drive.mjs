// Align the recorded routes with the island streets and the two levels of I-80.
//   SF_SHEETS=<trial> node tools/bake/ground/isle-drive.mjs <paired fit> <out folder>
// Use the fit that passed the parking and bicycle checks. Keep the input
// for comparison. This step preserves each edge and every exit index in
// both travel networks. After fitting, check the swept paths and park again.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HAND } from './lines.mjs';
import { WORK } from '../../data/lib.mjs';
import { again, pack, unpack } from '../pack.mjs';
import { dist, length, resample } from '../lib.mjs';
import { factsOf } from './read.mjs';
import { hands } from '../../lib/hand.mjs';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { axis, sections } from '../../../regions/islands/roads.js';
import * as tube from '../../../regions/islands/tunnel.js';
import * as spans from '../../../regions/islands/spans.js';

// Even directed link, way, first lane offset to the right, optional
// first and last node (inclusive) for streets spanning several links.
export const streets = [
  [842, 8916443, 0],
  [18250, 198399586, 1.67],
  [29452, 456140682, -1.6],
  [33236, 662177833, 1.55],
  [36408, 801455567, 1.7, 0, 13],
  [36410, 801455567, 1.7, 13],
  [38204, 1055870064, -0.68],
  [38206, 1055870067, 1.85, 0, 3],
  [38208, 1055870067, 1.82, 3],
  [39308, 1171010012, 1.7],
  [39310, 1171010013, 1.65],
  [39312, 1171010014, 1.68],
  [39920, 1228080323, 1.36],
  [40062, 1249412151, 1.78, 0, 5],
  [40064, 1249412151, 1.78, 5, 7],
  [40066, 1249412151, 1.78, 7],
  [41038, 1370667345, 1.83, 0, 4],
  [41040, 1370667345, 1.83, 4],
  [42560, 1530613462, 1.65],
  [42766, 1562993848, 0],
  [42768, 1562993849, 0],
  [41862, 1436687146, 1.68],
  [29450, 456140296, 1.37],
  [37934, 1034687991, 0],
  [37936, 1034687992, 0],
  [39298, 1170347857, 0],
  [39296, 1169436017, -1.6],
  [37928, 1034687988, 0],
  [39302, 1170347859, 0],
  [39300, 1170347858, 0],
  [38476, 1085380371, 0],
  [42756, 1562993797, 1.56],
  [6008, 8920387, 1.54, 0, 21],
  [6010, 8920387, 1.56, 21, 32],
  [6012, 8920387, 1.54, 32],
  [2730, 8917525, 0],
  [42752, 1562993796, 1.31, 0, 6],
  [42754, 1562993796, 1.4, 6],
  [768, 8916394, 1.4],
  [33238, 662177834, 1.2],
];
const raised = new Map([[38476, spans.end], [39300, spans.exit]]);

export function survey() {
  const ids = new Set(sections.map(s => s[0]));
  const { ways } = JSON.parse(fs.readFileSync(path.join(WORK, 'osm', 'city.json')));
  const moved = ways.filter(w => ids.has(w.id)).map(w => [w.id, {
    id: w.id, p: w.p.map(([x, z]) => [+(x + HAND[0]).toFixed(3), +(z + HAND[1]).toFixed(3)]),
  }]);
  assert.equal(moved.length, ids.size, 'recheck the island survey');
  return new Map(moved);
}

export async function ground() {
  const hand = await hands(), sheets = new Map();
  for (const sheet of ['N2', 'O2', 'N3', 'O3']) {
    const facts = await factsOf(sheet), box = boxOf(sheet);
    const { lay } = grow(facts, box, hand.of(sheet));
    sheets.set(sheet, new Lay(lay.P, lay.I, lay.K, box));
  }
  return (x, z, bridge = false) => {
    const lay = sheets.get(sheetAt(x, z));
    const kind = lay?.kind(x, z) ?? 255;
    // Some deck panels extend out over the bay, without a ground triangle.
    if (bridge && kind === 255) return [-Infinity, kind];
    assert.notEqual(kind, 255, 'outside the island ground ' + [x, z]);
    return [lay.y, kind];
  };
}

function station(p, x, z) {
  let along = 0, best = Infinity, result = 0;
  for (let j = 1; j < p.length; j++) {
    const [a, b] = p[j - 1], dx = p[j][0] - a, dz = p[j][1] - b, d = Math.hypot(dx, dz);
    if (!d) continue;
    const t = Math.max(0, Math.min(d, ((x - a) * dx + (z - b) * dz) / d));
    const m = Math.hypot(x - a - t * dx / d, z - b - t * dz / d);
    if (m < best) { best = m; result = along + t; }
    along += d;
  }
  return result;
}

function elevation(p, d) {
  let u = 0;
  for (let j = 1; j < p.length; j++) {
    const a = p[j - 1], b = p[j], l = dist(a, b);
    if (u + l >= d) return a[2] + (b[2] - a[2]) * (d - u) / l;
    u += l;
  }
  return p.at(-1)[2];
}

// Reproject the old crosswalk ends, including their curb offsets, onto
// the new axis. Both sides of a skew crossing have their own distance.
function crossings(R, xs, link, p) {
  const e = link >> 1, limit = R.len[e];
  for (let j = R.xf[e]; j < R.xf[e + 1]; j++) for (const k of [0, 1]) {
    const d = R.xs[j * 2 + k] / 10;
    assert.ok(d <= limit + 2, 'crossing outside street ' + link);
    const t = Math.min(d, limit), v = R.point(link, t);
    const a = R.point(link, Math.max(0, t - .5)), b = R.point(link, Math.min(t + .5, limit));
    const off = R.eh[2 * e + k] * (k ? -.05 : .05) / dist(a, b);
    const s = station(p, v[0] - (b[1] - a[1]) * off, v[1] + (b[0] - a[0]) * off);
    assert.ok(Number.isFinite(s) && Math.abs(s - d) < 8, 'check crossing ' + link);
    xs[2 * j + k] = Math.round(s * 10);
  }
}

// Two three-way junctions have nearly coincident bearings. Keep the
// through road on the recorded side of the fork. Fade into the measured line.
function junction(R, link, p) {
  const e = link >> 1;
  if (link === 41862 || link === 29450) p[0] = R.point(link, 0);
  if (link === 39310 || link === 29450 || link === 29452) p[p.length - 1] = R.point(link, R.len[e]);
  if (link !== 33236 && link !== 40062) return;
  const start = link === 40062, a = start ? p[0] : p.at(-1), theta = (start ? 4.8 : 5.7) * Math.PI / 180;
  for (const v of p) {
    const t = theta * Math.max(0, Math.min(1, (25 - dist(a, v)) / 16));
    const x = v[0] - a[0], z = v[1] - a[1];
    v[0] = a[0] + x * Math.cos(t) - z * Math.sin(t);
    v[1] = a[1] + z * Math.cos(t) + x * Math.sin(t);
  }
}

// Where a short span ends in the middle of a link, the vehicle height
// continues along the triangulated surface to the next intersection.
function rise(link, p, at) {
  const deck = raised.get(link), span = length(deck);
  let d = 0;
  for (let j = 0; j < p.length; j++) {
    if (j) d += dist(p[j], p[j - 1]);
    p[j][2] = d <= span ? elevation(deck, d) : at(...p[j])[0];
  }
}

function ramps(R) {
  function tunnel(link, upper) {
    const end = upper ? R.corners(link).at(-1) : R.corners(link)[0];
    const u = tube.along(...end);
    assert.ok(u > 2 && u < 10);
    const n = Math.ceil((tube.span - u) / 6);
    const p = Array.from({ length: n + 1 }, (_, i) => tube.station(u + (tube.span - u) * i / n, upper));
    p[0] = end;
    return upper ? p.reverse() : p;
  }
  return [
    [8850, tunnel(8850, true)], [13262, tunnel(13262, false)], [13320, spans.lower], [37930, spans.branch], [37932, spans.over],
    [37938, spans.treasure], [30372, spans.upper.slice().reverse()],
    [32570, [[4843.2, -1184.75, 53.34], [4844.2, -1186.56, 53.25], spans.westEntry[0]]],
    [12152, spans.westEntry], [36556, spans.westLoop],
  ];
}

function replaceLines(R, E, lines) {
  const out = [], tall = [], first = R.f.slice();
  for (let e = 0; e < R.m; e++) {
    first[e] = tall.length;
    const p = lines.get(e);
    if (p) {
      for (const [x, z, y = 0] of p) {
        assert.ok(Number.isFinite(x + z + y));
        out.push(x, z);
        tall.push(y);
      }
    } else {
      for (let j = R.f[e]; j < R.f[e + 1]; j++) {
        out.push(R.p[j * 2], R.p[j * 2 + 1]);
        tall.push(R.y[j]);
      }
    }
  }
  first[R.m] = tall.length;
  E.ep.array = Float32Array.from(out);
  E.ey.array = Float32Array.from(tall);
  E.ef.array = first;
}

export async function fit(source, at, ways) {
  const before = await unpack(source), items = await again(source);
  const R = new Roads(before), B = new Paths(before), lines = new Map();
  assert.equal(R.stamp, 3596988934, 'recheck island link numbers');
  const E = items.find(q => q.name === 'edges').data;
  const bikes = items.find(q => q.name === 'bikes').data;
  const cycles = new Map([[38204, 1.58], [29452, 2.91], [842, 1.5], [42766, 1.5], [42768, 1.5],
    [39920, 2.42], [33236, 2.8]]);
  for (const [link, id, offset, start = 0, end] of streets) {
    const e = link >> 1, way = axis(ways.get(id)), p = resample(way.slice(start, (end ?? way.length - 1) + 1), 2.7);
    junction(R, link, p);
    assert.ok(dist(p[0], R.point(link, 0)) < 7 && dist(p.at(-1), R.point(link, R.len[e])) < 7, 'recheck ' + link);
    if (link === 39296 || link === 29452) E.eo.array[e * 3 + 2] = 320;
    if (link === 37928 || link === 39302) E.eg.array[e] &= ~2;
    if (raised.has(link)) {
      E.eg.array[e] |= 2;
      rise(link, p, at);
    }
    E.eo.array[e * 3] = Math.round(100 * offset);
    if (R.lanes(link ^ 1)) E.eo.array[e * 3 + 1] = Math.round(100 * offset);
    const bo = Math.round(100 * (cycles.get(link) ?? 2.97));
    bikes.bo.array[link] = bo;
    if (B.lanes(link ^ 1)) bikes.bo.array[link ^ 1] = bo;
    crossings(R, E.xs.array, link, p);
    lines.set(e, p);
  }
  for (const [link, p] of ramps(R)) {
    lines.set(link >> 1, p);
    E.eg.array[link >> 1] |= 2;
    crossings(R, E.xs.array, link, p);
  }
  replaceLines(R, E, lines);
  const buf = pack(items), updated = await unpack(buf);
  for (const old of [R, B]) {
    const fresh = old === R ? new Roads(updated) : new Paths(updated);
    assert.equal(fresh.mark(), R.stamp);
    for (let l = 0; l < 2 * R.m; l++) {
      if (fresh.lanes(l)) assert.deepEqual(fresh.exits(l), old.exits(l), 'changed turn order at ' + l);
    }
  }
  console.log(lines.size, 'links fitted, both turn orders preserved, stamp', R.stamp);
  return buf;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [from, to] = process.argv.slice(2);
  assert.ok(from && to && path.resolve(from) !== path.resolve(to), 'give separate input and output folders');
  const output = path.join(to, 'roads.bin');
  const buf = await fit(fs.readFileSync(path.join(from, 'roads.bin')), await ground(), survey());
  fs.mkdirSync(to, { recursive: true });
  fs.writeFileSync(output, buf, { flag: 'wx' });
}
