// Use SF_SHEETS to test a ground trial. The optional paths point to a
// fitted roads.bin and the traffic widths of the paired parking survey.
//   node tools/bake/ground/island-check.mjs [roads.bin] [parking-traffic.bin]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { WORK, ROOT } from '../../data/lib.mjs';
import { DataUtils } from 'three';
import { roofs, CELL, SIDE, X0, Z0, NX, ROOFS } from '../../../src/world/freeways/mask.js';
import { bayRoad, eastAxes, eastLights } from '../../../src/world/assets/landmarks/bridges.js';
import * as tube from '../../../regions/islands/tunnel.js';
import { resample } from '../lib.mjs';
import { unpack } from '../pack.mjs';
import { eastSpan } from '../../../regions/islands/traffic.js';
import { bridge, eastDeck } from './island-mesh.mjs';
import { ground, streets, survey } from './isle-drive.mjs';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { sections } from '../../../regions/islands/roads.js';

const [file = path.join(ROOT, 'public/world/life/roads.bin'),
  measured = path.join(WORK, 'life/parking-traffic.bin')] = process.argv.slice(2);
const { cast, paths, piers } = bridge(), at = await ground();
const network = await unpack(fs.readFileSync(file)), use = await unpack(fs.readFileSync(measured));
const ways = survey();
let failures = 0;
function check(condition, test, x, z) {
  if (condition) return;
  if (++failures <= 12) console.error(test, x.toFixed(2), z.toFixed(2));
}

// The old standards stood on a coarser line than the edge of the deck.
{
  let checked = 0;
  for (const { p: [x, y, z], approach } of eastLights(eastAxes(), paths)) {
    if (!approach) continue;
    const hits = cast(x, z);
    check(hits.some(hit => !hit.deck && Math.abs(hit.y - y - .02) < .005), 'light missing barrier', x, z);
    check(hits.every(hit => hit.y < y + .1 || hit.y > y + 23), 'light through overpass', x, z);
    checked++;
  }
  assert(checked > 3);
  console.log(checked, 'light standards on barriers');
}

// The surface of the bridge is independent of the underlying ground.
// Follow the edges of each drawn panel right through the forks.
function spot(x, y, z, limit, pierRoom, minHeight) {
  const [land, kind] = at(x, z, true), hits = cast(x, z);
  const decks = hits.filter(p => p.deck).sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y));
  const onSpan = decks.length && Math.abs(decks[0].y - y) < .21;
  if (!minHeight) {
    check(onSpan, 'hole in deck', x, z);
    // The diagonal of a twisted panel differs from a bilinear surface.
    // Measure the gap from the actual face, including at a tapered fork.
    if (onSpan) y = decks[0].y;
    check(land <= y + .035, 'bank in deck', x, z);
  } else {
    check(onSpan || kind === 0 && Math.abs(land - y) < minHeight, 'off pavement', x, z);
    check(land <= y + .17, 'high pavement', x, z);
  }
  for (const p of hits) {
    const low = p.deck && !minHeight ? .05 : .18;
    const high = !minHeight && p.deck ? 4.55 : limit;
    check(p.y <= y + low || p.y >= y + high, 'headroom', x, z);
  }
  for (const [a, b, c, r] of piers) {
    check(y >= b || Math.hypot(x - a, z - c) >= r + pierRoom, 'support', x, z);
  }
}

const edge = (e, t, y) => [e.x + e.nx * t, y, e.z + e.nz * t];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function bridgeCheck() {
  let samples = 0;
  for (const [road, line] of paths.entries()) {
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i];
      assert.ok(Math.abs(q.h - q.k) <= .051 * (q.b - q.a), 'bank at fork');
      const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .6);
      for (let u = 0; u < n; u++) {
        const t = (u + .5) / n;
        const a = mix(edge(p, p.a, p.h), edge(q, q.a, q.h), t);
        const b = mix(edge(p, p.b, p.k), edge(q, q.b, q.k), t);
        const span = Math.hypot(b[0] - a[0], b[2] - a[2]), margin = road < 2 ? 3.1 : 1.08;
        for (let s = margin; s <= span - margin; s += .62) {
          spot(...mix(a, b, s / span), 4.65, .23, 0);
          samples++;
        }
      }
    }
  }
  console.log(samples, 'deck samples,', paths.length, 'roads and', piers.length, 'supports');
  assert.ok(samples >= 70000 && paths.length === 7 && piers.length === 47);
}

function groundCheck() {
  let samples = 0, peak = 0;
  for (const [id, , , start = 0, end = Infinity] of sections) {
    const line = resample(ways.get(id).p, 1);
    for (let i = start; i < line.length && i <= end; i++) {
      const [x, z] = line[i], prev = line[Math.max(i - 1, 0)], next = line[Math.min(i + 1, line.length - 1)];
      const dx = next[0] - prev[0], dz = next[1] - prev[1], l = Math.hypot(dx, dz);
      const [y, kind] = at(x, z);
      check(kind === 0, id + ' centre', x, z);
      for (const r of [-1.5, 1.5]) check(at(x - r * dz / l, z + r * dx / l)[1] === 0, id + ' edge', x, z);
      if (i > start) {
        const slope = Math.abs(y - at(...prev)[0]) / Math.hypot(x - prev[0], z - prev[1]);
        check(slope <= .235, id + ' grade', x, z);
        peak = Math.max(peak, slope);
      }
      samples++;
    }
  }
  console.log(samples, 'ground sections, peak grade', peak.toFixed(3));
  assert.ok(samples >= 6100);
}

// Test the exact roof texture consumed by the ground material, including
// interpolation between the one-metre samples on either side of a seam.
function roofMask() {
  const { above, roof } = roofs([tube.roof()]);
  return (x, y, z) => {
    const a = x - X0, b = z - Z0, i = Math.floor(a / CELL), j = Math.floor(b / CELL);
    const cell = above[j * NX + i] - 1;
    if (cell < 0) return false;
    const u = cell % ROOFS * SIDE + a - i * CELL + .5;
    const v = Math.floor(cell / ROOFS) * SIDE + b - j * CELL + .5;
    const sample = k => {
      let sum = 0;
      for (let p = Math.floor(u); p <= Math.floor(u) + 1; p++) {
        for (let q = Math.floor(v); q <= Math.floor(v) + 1; q++) {
          const weight = (1 - Math.abs(p - u)) * (1 - Math.abs(q - v));
          sum += DataUtils.fromHalfFloat(roof[(q * ROOFS * SIDE + p) * 2 + k]) * weight;
        }
      }
      return sum;
    };
    return sample(0) > 0 && sample(1) > y;
  };
}

function tunnelCheck() {
  const R = new Roads(network), clear = roofMask();
  let samples = 0, high = 0, room = 99, western = 0, cropped = 0;
  // Include both sides of each vehicle at the edges of the five lanes.
  for (const link of [8850, 13262]) {
    const upper = link === 8850;
    assert.equal(R.lanes(link), 5);
    for (let lane = 0; lane < 5; lane++) {
      const p = R.lane(link, lane), n = Math.ceil(p.len / .36);
      for (let j = 0; j <= n; j++) {
        const { x, y, z, dx, dz } = R.at(p, j * p.len / n, {});
        const d = Math.hypot(dx, dz);
        for (const r of [-1.28, 0, 1.28]) {
          const a = x - dz * r / d, b = z + dx * r / d, hits = cast(a, b);
          const floor = hits.filter(v => v.deck).map(v => Math.abs(y - v.y));
          const gap = Math.min(...floor);
          let ceiling = 99;
          for (const q of hits) if (q.y > y + .1) ceiling = Math.min(ceiling, q.y - y);
          check(gap < .09, 'tunnel floor ' + link, a, b);
          check(ceiling > 4.65 && ceiling < 13, 'tunnel headroom ' + link, a, b);
          high = Math.max(high, gap);
          room = Math.min(room, ceiling);
          const land = at(a, b, true)[0];
          if (land > y - .02 && land < y + 4.65) {
            check(clear(a, land, b), 'rock in tunnel', a, b);
            cropped++;
          }
          samples++;
        }
      }
    }
  }
  // Outside the west portal the ground must stay below the lower roadway
  // right back to the old cantilever pier. No texture cutout there.
  for (let u = -132; u < 0; u += .4) for (let t = -9.35; t <= 9.35; t += .4) {
    const [x, z] = tube.locate(u, t), h = at(x, z, true)[0];
    check(h < bayRoad(1561 + u) - 10.35, 'ground through west approach', x, z);
    western++;
  }
  console.log(samples, 'tunnel wheel and clearance checks,', high.toFixed(3), 'm worst floor gap,',
    room.toFixed(2), 'm overhead,', cropped, 'masked and', western, 'on west approach');
}

function trafficCheck() {
  let routes = 0, samples = 0, bank = 0;
  function follow(R, p, radius, link) {
    const n = Math.max(1, Math.ceil(p.len / .47)), step = p.len / n;
    let last;
    for (let i = 0; i <= n; i++) {
      const { x, z, y, dx, dz } = R.at(p, step * i, {}), l = Math.hypot(dx, dz) || 1;
      const h = Number.isFinite(y) ? y : at(x, z)[0];
      if (i) check(Math.abs(last - h) <= step * .265, 'grade on ' + link, x, z);
      last = h;
      // Ground vehicles ride on the two wheel tracks in rolling.js.
      // The explicit height of a bridge vehicle is independent of terrain.
      let slope = 0;
      if (!Number.isFinite(y)) {
        const w = radius * .84, side = t => at(x - t * dz / l, z + t * dx / l)[0];
        const a = side(w), b = side(-w);
        check(Math.abs(a - b) < .6, 'axle ' + link, x, z);
        slope = (a - b) / (2 * w);
        check(Math.abs(slope) < .225, 'bank on ' + link, x, z);
      }
      for (const t of [0, radius, -radius]) {
        spot(x - t * dz / l, h + t * slope, z + t * dx / l, 4.25, .18, .25);
      }
      // Check a truck axle on the ground section below the fork, including
      // the saddle where the high and low sides of the divider exchange.
      if (p.link === 39300 && z > -1062) {
        for (const w of [.79, .96, 1.08, -.79, -.96, -1.08]) {
          const gap = Math.abs(at(x - w * dz / l, z + w * dx / l)[0] - h);
          check(gap < .06, 'truck wheel on the exit', x, z);
          bank = Math.max(bank, gap);
        }
      }
      samples++;
    }
    routes++;
  }

  const links = [...streets.map(([l]) => l), 30372, 32570, 12152, 36556, 13320, 37930, 37932, 37938];
  for (const [bike, R] of [new Roads(network), new Paths(network)].entries()) {
    assert.equal(R.mark(), 3596988934);
    const { trips, broad } = use[bike].data;
    for (const e of links) for (const l of [e, e + 1]) for (let i = 0; i < R.lanes(l); i++) {
      const k = l * 8 + i;
      if (bike && !trips.array[k]) continue;
      const radius = bike ? .46 : Math.max(.96, broad.array[k] / 2000);
      follow(R, R.lane(l, i), radius, l);
      if (bike) continue;
      for (const m of R.exits(l)) {
        if (m === (l ^ 1)) continue;
        const turn = R.curve(l, i, m, R.onto(l, i, m));
        if (turn.len) follow(R, turn, radius, l + ' to ' + m);
      }
    }
  }
  console.log(routes, 'lanes and turns,', samples, 'samples, exit wheel error', bank.toFixed(3), 'm');
  assert.ok(routes >= 190 && samples > 19000 && bank > 0);
}

// Use both outer wheel positions of a wide vehicle as well as the
// axle centre. On a bend the road mesh has its own section normals.
function spanCheck() {
  const { cast, touches } = eastDeck();
  const R = new Roads(network), { east, west } = eastSpan();
  for (const [p, q] of [[east[0], R.corners(13320).at(-1)], [west.at(-1), R.corners(30372)[0]]]) {
    // lanes.mjs stores plan coordinates in 5 cm steps and heights
    // in 2 cm steps. Compare the expected encoded point on each axis.
    const steps = [.05, .05, .02];
    assert.deepEqual(p.map((a, i) => Math.fround(Math.round(a / steps[i]) * steps[i])), q, 'eastern road join');
  }
  for (const [name, path] of [['eastbound', east], ['westbound', west]]) {
    let sample = 0, longest = 0, distance = 0, clear = 0;
    for (let i = 1; i < path.length; i++) {
      const [x, z, y] = path[i - 1], b = path[i], u = b[0] - x, v = b[1] - z;
      const length = Math.hypot(u, v), count = Math.ceil(length * 2);
      assert.ok(length > 0 && length <= 9.51, 'east span station spacing');
      distance += length;
      for (let j = 0; j <= count; j++) {
        const t = j / count, h = y + (b[2] - y) * t;
        for (let lane = -2; lane <= 2; lane++) for (const offset of [-1.18, 0, 1.18]) {
          const r = lane * 3.7 + offset;
          const a = x + t * u - r * v / length, c = z + t * v + r * u / length;
          if (!offset && a < 5130) {
            // The shoulder of a crosshead can project over the near lane.
            // Check the full width between the wheel rays on both levels.
            check(!touches(a, c, 1.31, h + .25, h + 4.08), 'crosshead above lane', a, c);
            clear++;
          }
          const hits = cast(a, c).filter(f => f.deck);
          const dy = Math.min(...hits.map(f => Math.abs(f.y - h)));
          check(dy < .015, 'east span wheel', a, c);
          longest = Math.max(longest, dy);
          sample++;
        }
      }
    }
    console.log(name, distance.toFixed(1), 'm,', sample, 'wheel samples, max', longest.toFixed(4), 'm,', clear, 'clearances');
    assert.ok(distance > 3600 && sample > 100000 && clear > 3000);
  }
}

groundCheck();
bridgeCheck();
trafficCheck();
tunnelCheck();
spanCheck();
assert.equal(failures, 0, 'island geometry');
