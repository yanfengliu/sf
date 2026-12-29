// Refit public stairways and standing places in the plazas while
// keeping the addresses and turns already written in both days. Run once
// after porches.mjs.
//   node tools/bake/life/public-stairs.mjs --dir <life> --out <trial>
// Review the nets for J3, K4, J5 and the corresponding raw files under
// <trial>/stage before installing them together.
import fs from 'node:fs';
import { gameFloor } from './square-paths.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { pack, again, unpack } from '../pack.mjs';
import { args, LIFE, open } from '../../life/open.mjs';
import { ground, G } from './footways.mjs';
import { lawns } from './seats.mjs';
import { spots } from './spots.mjs';
import { tracks } from './offtrack.mjs';
import { WAY } from '../../../src/life/way.js';
import { Net } from '../../../src/world/life/net.js';
import { parkAt, parkLocal, parkPath } from '../../../regions/russian-hill/francisco.plan.js';
import { parkBeds } from '../../../regions/russian-hill/park.beds.js';
import { parkBands } from '../../../regions/russian-hill/francisco.edges.js';
import { courtAt, courtPath, courtBands } from '../../../regions/russian-hill/court.plan.js';
import { courtWalls } from '../../../regions/russian-hill/court.edges.js';
import { world, top, foot, plaza, flights, run, west as westLane } from '../../../regions/north-beach/stockton-plan.js';
import { world as union } from '../../../regions/north-beach/union-plan.js';
import works from '../../../regions/civic-center/nations/entries.js';

const xy = (a, i) => [a[i * 2], a[i * 2 + 1]];
const distance = ([x, z], [u, v]) => Math.hypot(x - u, z - v);
const field = it => Object.fromEntries(Object.entries(it.data).map(([k, d]) => [k, d.array]));
const item = (parts, name) => parts.find(p => p.name === name);
const stair = (x, z, y = NaN, half = 50) => [x, z, half, y];
const pathTo = points => points.map(([x, z, y]) => stair(x, z, y));
const topShop = courtAt(46.25, -21.55);
const inFront = [...courtAt(47.375, -21.55), 16.86];
const gate = parkAt(-1, 0);

// Locate the connections by position and incidence.
// The graph and all turn words stay unchanged.
export function connections(n) {
  const [mx, mz] = n.mid;
  const end = (e, last) => {
    const k = last ? n.first[e + 1] - 1 : n.first[e];
    return [n.xz[k * 2] + mx, n.xz[k * 2 + 1] + mz];
  };
  const match = (which, test) => {
    const list = [];
    for (let i = 0; i < n.m; i++) if (test(i)) list.push(i);
    assert.equal(list.length, 1, 'expected one ' + which);
    return list[0];
  };
  const flight = (name, x, z, u, v) => match(name, i =>
    n.kind[i] === WAY.STEPS && distance(end(i, false), [x, z]) < 5 && distance(end(i, true), [u, v]) < 5);
  const park = flight('park flight', -48, -241, -76, -236);
  const court = flight('court flight', -251, -536, -260, -514);
  const south = match('south walk', i => n.b[i] === n.a[park] && n.kind[i] === WAY.WALK);
  const north = match('north walk', i => n.a[i] === n.a[park] && n.kind[i] === WAY.WALK);
  const lawn = match('path on the lawn', i => n.b[i] === n.b[park] && i !== park);
  const shop = match('upper terrace', i => n.b[i] === n.b[court] && i !== court);
  return { park, south, north, lawn, court, shop };
}

function route(e, lines, mid, heights) {
  const points = [];
  for (let i = lines.first[e]; i < lines.first[e + 1]; i++) {
    points.push([lines.xz[i * 2] + mid[0], lines.xz[i * 2 + 1] + mid[1], lines.half[i], heights?.get(i) ?? NaN]);
  }
  return points;
}

// Leave the existing Hyde sidewalk on its own centre line. Move its junction
// down the block to the gap in the coping. Rejoin the lawn beyond the rails.
function paths(names, lines, mid, heights) {
  const out = new Map(), { park, south, north, lawn, court, shop } = names;
  const read = i => route(i, lines, mid, heights);
  const approach = read(south);
  while (approach.length && parkLocal(...approach.at(-1))[1] > -1.2) approach.pop();
  assert.ok(approach.length && distance(approach.at(-1), gate) < 7);
  out.set(south, [...approach, stair(...gate)]);
  const beyond = read(north);
  while (beyond.length && parkLocal(...beyond[0])[1] < 1.2) beyond.shift();
  assert.ok(beyond.length && distance(beyond[0], gate) < 8);
  out.set(north, [stair(...gate), ...beyond]);
  out.set(park, [stair(...gate), ...pathTo(parkPath)]);
  const join = read(lawn);
  while (join.length && parkLocal(...join.at(-1))[0] < 36) join.pop();
  assert.ok(join.length && distance(join.at(-1), parkPath.at(-1)) < 22);
  out.set(lawn, [...join, stair(...parkAt(34, .3)), stair(...parkAt(31)), stair(...parkPath.at(-1))]);

  // The two shops share a threshold in the glazing west of the landing.
  // Their old approach ended on the first riser. The door leg is now level.
  out.set(shop, [read(shop)[0], ...pathTo([courtPath[0], inFront])]);
  out.set(court, [read(court)[0], ...pathTo([...courtPath.slice(1).reverse(), inFront])]);
  return out;
}

function project(points, x, z) {
  let total = 0, near = Infinity, along = 0;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], dx = points[i][0] - a, dz = points[i][1] - b, len = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (len * len || 1)));
    const d = Math.hypot(x - a - t * dx, z - b - t * dz);
    if (d < near) { near = d; along = total + t * len; }
    total += len;
  }
  return along / total;
}

function insert(data, mid, replacements, heights) {
  const first = [0], xz = [], half = [], pi = [], py = [];
  const original = field({ data });
  for (let i = 0; i + 1 < original.first.length; i++) {
    const line = replacements.get(i) ?? route(i, original, mid, heights);
    for (const [x, z, radius, y] of line) {
      if (Number.isFinite(y)) { pi.push(half.length); py.push(Math.round(y * 50)); }
      xz.push(x - mid[0], z - mid[1]);
      half.push(radius);
    }
    first.push(half.length);
  }
  data.first.array = Uint32Array.from(first);
  data.xz.array = Float32Array.from(xz);
  data.half.array = Uint8Array.from(half);
  return { pi: Uint32Array.from(pi), py: Int16Array.from(py) };
}

function stairBands() {
  const box = (at, x, u, z, v) => [at(x, z), at(u, z), at(u, v)];
  return [
    ...parkBands.map(r => box(parkAt, r.a, r.b, r.l, r.r)),
    ...courtBands.map(b => box(courtAt, ...b)), ...courtWalls
  ];
}

// Relative centres, directions and half widths of the places where a
// straight shortcut into a path would cut through the side of a flight.
// The fixed planters flank the great stairs. Standing positions also
// avoid the deck and handrails over the Geary station entrance.
// Terrace edges and railings in the axes of Union Square. The two
// western flights have projecting rails at the top two tiers. The east
// has a stone curb instead. Leave room to approach each level landing.
function unionBands() {
  const flights = (u, rows) => [u - .80, u + .80].flatMap(x => rows.map(([a, b]) =>
    [x - .04, a + .12, x + .04, b - .12]));
  return [
    ...flights(-32.1, [[28.06, 29.39], [31.22, 33.15], [36.04, 37.59]]),
    ...flights(-19.25, [[28.06, 29.39], [31.22, 33.15], [36.04, 38.21]]),
    ...flights(16.4, [[28.8, 30.12], [32.8, 34.12], [35.9, 38.69]]),
    ...[29.4, 32.4, 37.3].flatMap(v => [
      [-40.1, v - .06, -32.9, v + .06], [-31.3, v - .06, -20.05, v + .06],
      [-18.45, v - .06, -11.2, v + .06]
    ]),
    ...[-4.4, 0, 4.5].map(u => [u - .05, 15.73, u + .05, 20.83]),
    [-43.06, 16.45, -42.95, 21.18], [-36.6, 15.2, -4.6, 21.1], [4.7, 15.2, 36.8, 21.1],
    [-59.6, 17.7, -48, 24.2], [-48, 19.8, -43, 21.1], [41.9, 16, 46, 21.2],
    [-45.1, 25.2, -40.1, 38.8], [-11.43, 25.04, 11.55, 37.3],
    [22.65, 28.75, 40.24, 36.04], [31.56, 35.2, 40.01, 38.04],
    ...[28.8, 32.8, 37.3].flatMap(v => [[11.4, v - .06, 15.6, v + .06], [17.2, v - .06, 22.7, v + .06]]),
    [45.4, 18.4, 59.8, 24.3], [40.25, 25.2, 45.3, 38.4]
  ].map(([u, v, x, z]) => [union(u, v), union(x, v), union(x, z)]);
}
function barriers([mx, mz], bands = stairBands(), pad = .65) {
  const rows = [];
  for (const [p, q, r] of bands) {
    const a = distance(p, q), b = distance(q, r);
    rows.push((p[0] + r[0]) / 2 - mx, (p[1] + r[1]) / 2 - mz,
      (q[0] - p[0]) / a, (q[1] - p[1]) / a, a / 2 + pad, b / 2 + pad);
  }
  return Float32Array.from(rows);
}

export async function realign(n, stage, parts, raw, routes) {
  insert(stage, [0, 0], raw);
  const deck = insert(item(parts, 'net').data, n.mid, routes, n.tall);
  if (n.name === 'J3') deck.barriers = barriers(n.mid);
  if (n.name === 'K4') {
    deck.barriers = barriers(n.mid, unionBands(), .21);
    // If a place lies alongside a stair flight, approach it from a level
    // landing. Store only these links and the shares of their landings.
    const landings = [];
    for (const [u, vs] of [[-32.1, [26.5, 30.65, 34.4]], [-19.25, [26.5, 30.65, 34.4]], [16.4, [26.5, 31.35, 34.92]]]) {
      const [x, z] = union(u, 26.5);
      const matches = [...raw].filter(([, path]) => path.some(p => distance(p, [x, z]) < .08));
      assert.equal(matches.length, 1);
      const [e, path] = matches[0];
      landings.push(e, ...vs.map(v => project(path, ...union(u, v))));
    }
    deck.landings = Float32Array.from(landings);
  }
  // Preserve the rank of each exit encoded in the day files. Turning
  // east on Beach used to count as going straight on from the first step.
  // Measure after packing to include the rounding of short approaches.
  const revised = new Net(await unpack(pack(parts.filter(p => p.name !== 'decks')))), turns = [];
  for (let h = 0; h < 2 * n.m; h++) {
    const before = n.onward(h), after = revised.onward(h);
    if (before.every((e, i) => e === after[i]) && before.length === after.length) continue;
    assert.deepEqual([...before].sort(), [...after].sort());
    turns.push(h, before.length, ...before);
  }
  deck.turns = Uint32Array.from(turns);
  const prior = item(parts, 'decks');
  if (prior) Object.assign(prior.data, deck);
  else parts.push({ name: 'decks', data: deck });
  return deck;
}

// The upper Stockton Street plaza is on a roof. Follow the north and
// south paths between the fountain and the beds. The apparent continuation
// through the hotel turns west on the terrace before going north.
export function plazaLinks(n) {
  const here = (e, end) => {
    const k = end ? n.first[e + 1] - 1 : n.first[e];
    return [n.xz[k * 2] + n.mid[0], n.xz[k * 2 + 1] + n.mid[1]];
  };
  const unique = (what, list) => {
    assert.equal(list.length, 1, 'check Stockton ' + what);
    return list[0];
  };
  const step = (flight, ascending) => {
    const out = [];
    for (let e = 0; e < n.m; e++) {
      if (n.kind[e] !== WAY.STEPS) continue;
      const p = here(e, ascending), q = here(e, !ascending);
      if (distance(p, world(0, flight.centre)) < 4.4 && distance(q, world(4, flight.centre)) < 3.8) out.push(e);
    }
    return unique('stair', out);
  };
  const at = v => Array.from(n.ne.subarray(n.nf[v], n.nf[v + 1]));
  const other = (v, end, ...known) =>
    unique('path', at(v).filter(e => !known.includes(e) && (end ? n.b[e] : n.a[e]) === v));
  const north = step(flights[0], false), south = step(flights[1], true);
  const lowerN = other(n.b[north], false), lowerS = other(n.a[south], true);
  const upperN = other(n.a[north], true), upperS = other(n.b[south], false);
  const sidewalk = other(n.a[lowerS], false, lowerS);
  const topN = n.a[upperN], topS = n.b[upperS];
  const cross = unique('cross path', at(topS).filter(e => n.b[e] === topN));
  const walkN = other(topN, true, cross), walkS = other(topS, false, cross);
  const post = other(topS, true, upperS), stub = other(topN, false, upperN);
  const blind = other(n.b[stub], true, stub), bend = other(n.b[stub], false);
  const west = unique('west path', at(n.a[walkN]).filter(e => n.a[e] === n.b[walkS]));
  const hill = other(n.a[walkN], true, west);
  assert.equal(n.a[hill], n.b[bend]);
  return { north, south, lowerN, lowerS, upperN, upperS, cross, walkN, walkS, post, stub, blind, bend, west, hill, sidewalk };
}

function plazaRoutes(names, lines, mid, heights) {
  const { north, south, lowerN, lowerS, upperN, upperS, cross, walkN, walkS, post, stub, blind, bend, west, hill, sidewalk } = names;
  const old = (e, last = false) => route(e, lines, mid, heights).at(last ? -1 : 0);
  const pt = (u, v, y = plaza, w = 40) => stair(...world(u, v), y, w);
  const [a, b] = flights, N = a.centre, S = b.centre, aisle = -10.14;
  const ramp = f => {
    // A pin in the middle of each tread keeps the height error to half
    // the rise of one step. The last pin belongs on the lower sidewalk.
    const p = run(f);
    return [pt(2.8, f.centre), pt(top - .1, f.centre),
      ...p.slice(1).map(([x, y], i) => pt((x + p[i][0]) / 2, f.centre, y)),
      pt(foot + .101, f.centre, f.y)];
  };
  const down = ramp(a), up = ramp(b).reverse();
  const [x, z] = old(hill, true), [u, v] = old(lowerS);
  const entry = stair(x, z, plaza, 30), q = pt(aisle, N), s = pt(aisle, S), fork = pt(aisle, -3.92);
  const approach = us => {
    // The outside walker rounds the crest up to 11 cm past the centre.
    // Carry the measured grade one step farther before blending to ground.
    const [[v, y], [top, level]] = westLane, d = .22;
    return [pt(us[0], top - d, level - d * (level - y) / (top - v)),
      ...westLane.slice(1).map(([v, y], i) => pt(us[i], v, y))];
  };
  // Rejoin the existing sidewalk beyond the planter on Stockton.
  const [tx, tz] = world(7.82, 14), [nx, nz] = world(7.82, 15);
  const past = route(sidewalk, lines, mid, heights).filter(([x, z]) => (x - tx) * (nx - tx) + (z - tz) * (nz - tz) > .2);
  assert.ok(past.length);
  return new Map([
    [hill, [old(hill), ...approach([-25.47, -25.63, -25.87]), pt(-25.9, -8.6), pt(-26.05, -5.2), entry]],
    [walkN, [entry, pt(-25.77, N), pt(-23.85, N), q]],
    [upperN, [q, pt(-4, N), pt(0, N), down[0]]],
    [north, down],
    [lowerN, [down.at(-1), pt(7.08, -3.51, NaN), pt(7.72, -4.16, NaN), old(lowerN, true)]],
    [lowerS, [stair(u, v, b.y, 27), up[0]]],
    [sidewalk, [old(sidewalk), pt(7.12, 5.05, NaN, 12), pt(7.58, 7.28, NaN, 12),
      pt(7.79, 8.52, NaN, 12), pt(7.86, 10.5, NaN, 12), pt(7.83, 12.65, NaN, 12),
      pt(7.82, 14, NaN, 12), ...past]],
    [south, up],
    [upperS, [up.at(-1), pt(0, S), pt(-4, S), s]],
    [walkS, [s, pt(-24, S), old(walkS, true)]],
    [post, [old(post), s]],
    [cross, [s, pt(aisle, .5), q]],
    [stub, [q, fork]],
    [west, [old(west), pt(-26.25, .1), entry]],
    [blind, [pt(-2.8, -3.93), pt(-8, -3.93), fork]],
    [bend, [fork, pt(-11, -3.75), pt(-24.64, -3.75), pt(-25.36, -4.1), pt(-25.69, -4.8),
      pt(-25.12, -8.5), ...approach([-25.02, -24.98, -24.97]).reverse(), old(bend, true)]]
  ]);
}

// The old step links began in the middle of the plaza. Their junctions
// move to the landings. Share the existing time between the steps, the
// approach and the short strip of sidewalk. Every through journey still
// takes exactly the same number of quarter seconds in either direction.
function plazaTimes(n, names) {
  const { north, south, lowerN, lowerS, upperN, upperS, stub, bend } = names;
  const split = (edges, out, back) => {
    for (const [times, spans] of [[n.out, out], [n.back, back]]) {
      let left = edges.reduce((t, e) => t + times[e], 0);
      for (let i = 0; i < edges.length - 1; i++) {
        times[edges[i]] = 4 * spans[i];
        left -= times[edges[i]];
      }
      assert.ok(left > 0);
      times[edges.at(-1)] = left;
    }
  };
  split([lowerS, south, upperS], [.25, 5.5], [.25, 4.5]);
  split([lowerN, north, upperN], [2.5, 4], [2.75, 4.75]);
  split([stub, bend], [.5], [.5]);
}

// Walk down the middle of the three little garden flights and turn
// through the gap between the two palm beds at the head of the great
// stairs. Keep each end exactly on its junction with the other paths.
// The ramp above Geary and its entrance narrow at the wing walls.
// Keep both ends of every route. Centre the garden walks on their
// flights, narrow the passage between the palms, and keep companions
// clear of the garage railing and the ramp to Geary Street.
function gardenPaths(n, lines, mid, heights) {
  const matches = (index, p) => distance(
    [lines.xz[index * 2] + mid[0], lines.xz[index * 2 + 1] + mid[1]], p) < .16;
  const out = new Map();
  function fit(start, end, via, firstWidth, lastWidth) {
    const a = union(...start), b = union(...end), candidates = [];
    for (let e = 0; e < n.m; e++) {
      if (matches(lines.first[e], a) && matches(lines.first[e + 1] - 1, b)) candidates.push(e);
    }
    assert.equal(candidates.length, 1, 'Check the Union Square path near ' + start.join(', '));
    const [e] = candidates, old = route(e, lines, mid, heights);
    assert.ok(!n.ae.includes(e) && n.de.every((link, i) => link !== e || !n.dt[i] || n.dt[i] === 255),
      'Intermediate address on the path');
    if (!via) {
      for (const p of old) p[2] = Math.min(firstWidth, p[2]);
      out.set(e, old);
      return;
    }
    const first = old[0], last = old.at(-1);
    if (firstWidth) first[2] = firstWidth;
    if (lastWidth) last[2] = lastWidth;
    out.set(e, [first, ...via.map(([u, v, w]) => stair(...union(u, v), NaN, w)), last]);
  }
  fit([38.64, 23.23], [48.06, 26.31], [
    [41, 23.25, 112], [43, 23.37, 87], [43.88, 23.71, 52], [44.55, 24.28, 25],
    [44.99, 24.64, 13], [45.35, 24.75, 9], [45.74, 24.79, 10], [46.3, 24.98, 19],
    [47.16, 25.59, 41]
  ]);
  fit([38.64, 23.23], [25.03, 27.66], null, 19);
  fit([22.5, 23.27], [22.5, 27.65], [
    [22.71, 23.8, 20], [22.78, 24.19, 15], [22.78, 25.43, 14], [22.76, 25.65, 18], [22.55, 26.24, 25]
  ], 31, 12);
  fit([15.02, 42.18], [15.21, 23.29], [
    [16.1, 39.6, 16], [16.4, 38.6, 12], [16.4, 35.9, 12], [16.4, 34.92, 12], [16.4, 32.8, 12],
    [16.4, 31.35, 12], [16.4, 28.8, 12], [16.4, 26.5, 12], [16.4, 25.2, 12], [16.4, 24.45, 18]
  ]);
  fit([-19.99, 23.44], [-.71, 23.37], null, 130);
  fit([-.71, 23.37], [15.21, 23.29], null, 130);
  const west = u => [39, 36, 34.4, 32, 30.65, 28.5, 26.5, 25.3].map(v => [u, v, 12]);
  fit([-32.8, 40.93], [-32.68, 23.56], west(-32.1));
  fit([-19.06, 41.31], [-19.99, 23.44], west(-19.25));
  fit([-45.66, 23.25], [-63.34, 27.8], [
    [-46.08, 23.54, 30], [-46.19, 24.18, 25], [-46.34, 24.68, 15],
    [-46.73, 24.9, 16], [-48.5, 24.98, 23], [-52.17, 25.33, 46],
    [-59.19, 26.84, 115], [-60.22, 27.08, 101], [-61.28, 27.33, 72]
  ], 32);
  return out;
}

async function stockton(stage, parts) {
  const n = new Net(parts), names = plazaLinks(n);
  assert.equal(new Set(Object.values(names)).size, 16);
  for (const e of Object.values(names)) {
    assert.ok(!n.de.includes(e) && !n.ae.includes(e), 'Stockton route now has an intermediate address');
  }
  const raw = plazaRoutes(names, field(stage), [0, 0]);
  const paths = plazaRoutes(names, field(item(parts, 'net')), n.mid, n.tall);
  for (const [e, line] of gardenPaths(n, field(stage), [0, 0])) raw.set(e, line);
  for (const [e, line] of gardenPaths(n, field(item(parts, 'net')), n.mid, n.tall)) paths.set(e, line);
  plazaTimes(n, names);
  const deck = await realign(n, stage.data, parts, raw, paths);
  return { links: paths.size, pins: deck.pi.length, turns: deck.turns.length };
}

async function stairs(stage, parts) {
  const n = new Net(parts), d = field(stage), names = connections(n);
  const raw = paths(names, d, [0, 0]);
  const routes = paths(names, field(item(parts, 'net')), n.mid, n.tall);
  const patchDoor = (xs, ys, dir, t, i, mid) => {
    xs[i * 2] = topShop[0] - mid[0];
    xs[i * 2 + 1] = topShop[1] - mid[1];
    const [x, z] = courtAt(1, 0), [u, v] = courtAt(0, 0);
    dir[i] = Math.round(Math.atan2(x - u, z - v) / (2 * Math.PI) * 256) & 255;
    ys[i] = Math.round(inFront[2] * 50);
    t[i] = mid === n.mid ? 255 : 1;
  };
  let a = 0, b = 0;
  const remap = [];
  const first = d.first[names.park], changed = distance(xy(d.xz, first), gate) > .01;
  for (let i = 0; i < d.de.length; i++) {
    if (d.de[i] === d.edge[names.shop] && d.dt[i] > .8) {
      patchDoor(d.dxz, d.dy, d.ddir, d.dt, i, [0, 0]);
      a++;
    } else if (changed && (d.de[i] === d.edge[names.south] || d.de[i] === d.edge[names.north])) {
      const e = d.de[i] === d.edge[names.south] ? names.south : names.north;
      const point = n.at(e, d.dt[i]);
      d.dt[i] = project(raw.get(e), point[0] + n.mid[0], point[1] + n.mid[1]);
      remap.push([xy(d.dxz, i), d.dt[i]]);
    }
  }
  for (let i = 0; i < n.doors; i++) {
    if (n.de[i] === names.shop && n.dt[i] > 204) {
      patchDoor(n.dxz, n.dy, n.ddir, n.dt, i, n.mid);
      b++;
    } else if (n.de[i] === names.south || n.de[i] === names.north) {
      const here = xy(n.dxz, i).map((v, j) => v + n.mid[j]);
      const value = remap.find(([q]) => distance(here, q) < .02)?.[1];
      if (value !== undefined) n.dt[i] = Math.round(value * 255);
    }
  }
  assert.ok(a && a === b, 'upper terrace doors must agree');
  const deck = await realign(n, stage.data, parts, raw, routes);
  return { ...names, doors: a, samples: deck.pi.length, turns: deck.turns.length };
}

// Keep the ordinal of every standing cell. Both days can still address any
// area. A group forms around its chosen point, and Stream tests companions
// in 1.2 m squares, so leave some room for the whole group.
function rectangle([p, q, r]) {
  const h = distance(p, q), w = distance(q, r);
  const a = (q[0] - p[0]) / h, b = (q[1] - p[1]) / h;
  const c = (r[0] - q[0]) / w, d = (r[1] - q[1]) / w;
  return (x, z, half = 0) => {
    const u = (x - p[0]) * a + (z - p[1]) * b, v = (x - p[0]) * c + (z - p[1]) * d;
    return Math.max(Math.max(-u, u - h) - half * (Math.abs(a) + Math.abs(b)),
      Math.max(-v, v - w) - half * (Math.abs(c) + Math.abs(d)));
  };
}

// Distance to the edge of the planted bank. Include the irregular turn
// behind the playground. The ground there still carries the play surface.
function gap(ring, x, z) {
  let inside = false, near = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j], [c, d] = ring[i], dx = c - a, dz = d - b;
    if (b > z !== d > z && x < a + (z - b) * dx / dz) inside = !inside;
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
    near = Math.min(near, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2);
  }
  return inside ? -Math.sqrt(near) : Math.sqrt(near);
}

export function edgeOfBeds(x, z) {
  let d = Infinity;
  for (const { ring } of parkBeds) d = Math.min(d, gap(ring, x, z));
  return d;
}

export function onBank(g, x, z, pad = 0) {
  const [u, v] = parkLocal(x, z);
  if (u < -.5 - pad || u > 45 + pad || v < -18 - pad || v > 27 + pad) return false;
  const a = g.height(x + .5, z) - g.height(x - .5, z);
  const b = g.height(x, z + .5) - g.height(x, z - .5);
  return !(Math.hypot(a, b) <= .22);
}

export function standingRoom(sheet, [mx, mz], g) {
  if (sheet === 'K4') {
    const bands = unionBands();
    // People can use the central flights to reach the plaza. Keep the
    // steps and the short turn around the garage rail clear when a
    // companion takes a place beside the first person to arrive.
    bands.push([union(-4.55, 15.7), union(4.55, 15.7), union(4.55, 20.9)]);
    bands.push([union(-12.35, 25.02), union(-11.25, 25.02), union(-11.25, 29.35)]);
    bands.push([union(-51.2, 33.7), union(-45.25, 33.7), union(-45.25, 37.64)]);
    bands.push([union(23.38, 25.04), union(40.13, 25.04), union(40.13, 28.75)]);
    for (const u of [-32.1, -19.25, 16.4]) {
      bands.push([union(u - .8, 28.4), union(u + .8, 28.4), union(u + .8, 38.7)]);
    }
    const walls = bands.map(rectangle);
    const edge = (x, z) => Math.min(...walls.map(f => f(x, z)));
    const bin = (x, c) => Math.floor(Math.fround(x - c) / 1.2) * 1.2 + c + .6;
    const clear = (x, z) => {
      const u = bin(x, mx), v = bin(z, mz);
      return walls.every(f => f(x, z) >= .93 && f(u, v, .6) >= .15);
    };
    return { clear, edge };
  }
  const shapes = sheet === 'J5' ? works.flatMap(w => w.walls) : stairBands();
  const walls = shapes.map(rectangle);
  const bin = (x, c) => Math.floor(Math.fround(x - c) / 1.2) * 1.2 + c + .6;
  const clear = (x, z) => {
    if (sheet === 'J3' && !(x > -278 && x < -230 && z > -555 && z < -495 ||
      x > -101 && x < -35 && z > -270 && z < -211)) return true;
    const u = bin(x, mx), v = bin(z, mz);
    if (sheet === 'J3' && x > -101) {
      if (onBank(g, x, z) || edgeOfBeds(x, z) < 1.26 || edgeOfBeds(u, v) < 1.12) return false;
    }
    return walls.every(f => f(x, z) >= 1.38 && f(u, v, .6) >= .24);
  };
  return { clear, edge: (x, z) => Math.min(...walls.map(f => f(x, z))) };
}

// Spot picks a group formation after choosing a cell. Record the few
// places where a companion could step onto a wall or a steep verge.
function markEdges(parts, g, [mx, mz], edge) {
  const blocks = [], maps = [];
  // Origins and extents of the small maps in city metres.
  let total = 0;
  const areas = item(parts, 'net').sheet === 'K4' ? [[1008, 1498, 132, 52, false]]
    : [[-101, -270, 66, 59, true], [-278, -555, 48, 60, false]];
  for (const [x, z, w, h, park] of areas) {
    const m = 4 * w, n = 4 * h, mask = new Uint8Array(m * n / 8);
    blocks.push((x - mx) * 4, (z - mz) * 4, m, n, total);
    maps.push(mask);
    total += m * n;
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
      const a = x + (i + .5) / 4, b = z + (j + .5) / 4, k = j * m + i;
      if (edge(a, b) < .48 || park && (onBank(g, a, b, .19) || edgeOfBeds(a, b) < .48)) {
        mask[k >> 3] |= 1 << (k & 7);
      }
    }
  }
  const deck = item(parts, 'decks').data;
  deck.blocks = Int32Array.from(blocks);
  deck.noStand = new Uint8Array(total / 8);
  maps.forEach((map, i) => deck.noStand.set(map, blocks[i * 5 + 4] / 8));
  if (item(parts, 'net').sheet === 'K4') gameFloor(deck, [mx, mz]);
}

function grid() {
  const slots = new Map(), key = (x, z) => Math.floor(x) * 65536 + Math.floor(z);
  return {
    add(x, z, data) {
      const k = key(x, z);
      if (!slots.has(k)) slots.set(k, []);
      slots.get(k).push([x, z, data]);
    },
    near(x, z, r) {
      const out = [];
      for (let u = Math.floor(x - r); u <= x + r; u++) for (let v = Math.floor(z - r); v <= z + r; v++) {
        const entries = slots.get(key(u, v));
        if (entries) out.push(...entries);
      }
      return out;
    }
  };
}

const offsets = [];
for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
  if (Math.hypot(i, j) <= 8.1) offsets.push([i * .05, j * .05]);
}
offsets.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));

async function standing(sheet, stage, parts, world, rails) {
  const n = new Net(parts), d = field(stage), [mx, mz] = n.mid;
  const g = await ground(sheet), A = await spots(sheet, g, world), { edge, clear } = standingRoom(sheet, n.mid, g);
  if (sheet === 'J3' || sheet === 'K4') markEdges(parts, g, n.mid, edge);
  const look = sheet === 'K4' ? await lawns(sheet) : null;
  // The low two bits describe the lawn, the higher ones record the
  // direction of its slope. Face downhill again at the new position.
  function slope(x, z, soft) {
    if (!look || !soft) return soft;
    if (A.damp(x, z) || Math.min(look(x, z), look(x - .5, z), look(x + .5, z),
      look(x, z - .5), look(x, z + .5)) !== (soft & 3)) return 0;
    const u = (g.height(x + 1.5, z) - g.height(x - 1.5, z)) / 3;
    const v = (g.height(x, z + 1.5) - g.height(x, z - 1.5)) / 3;
    const s = Math.hypot(u, v);
    if (s > .4) return 0;
    const turn = Math.round((Math.atan2(-u, -v) / Math.PI / 2 + 1) * 32) % 32;
    return (soft & 3) + (s > .035 ? 4 * (1 + turn) : 0);
  }
  const paved = new Set([G.WALK, G.MADE, G.STAIR, G.APRON]);
  const snap = (x, c) => c + Math.round(Math.fround(x - c) * 20) / 20;
  const summary = { moved: 0, affected: 0, farthest: 0, nearest: 1 };
  const places = new Map(), key = (x, z) => Math.round(x * 20) * 65536 + Math.round(z * 20);
  function usable(x, z, kind) {
    const id = key(x, z);
    if (!places.has(id)) {
      const k = g.kind(x, z);
      const free = clear(x, z) && A.free(x, z) && rails.near(x, z) >= 2.04 &&
        (!paved.has(k) || g.room(x, z, 'walk') >= .34);
      places.set(id, free ? k : -1);
    }
    return places.get(id) === kind;
  }

  for (let a = 0; a < n.areas; a++) {
    const targets = [], seeds = grid(), taken = grid();
    const first = d.afirst[a], last = d.afirst[a + 1];
    const full = last - first === n.afirst[a + 1] - n.afirst[a];
    let next = n.afirst[a];
    for (let i = first; i < last; i++) {
      const [x, z] = xy(d.cxz, i);
      // offTracks can have omitted a cell in the public copy.
      const j = full || rails.near(x, z) >= 1.95 ? next++ : -1;
      if (j < 0) continue;
      const u = n.cxz[j * 2] + mx, v = n.cxz[j * 2 + 1] + mz;
      assert.ok(Math.hypot(x - u, z - v) < .036, 'check matching stage and net on ' + sheet);
      if (!clear(u, v)) targets.push({ x, z, i, j, depth: edge(x, z) });
      else taken.add(u, v);
    }
    assert.equal(next, n.afirst[a + 1]);
    if (!targets.length) continue;
    summary.affected++;
    for (let i = first; i < last; i++) {
      const [x, z] = xy(d.cxz, i);
      if (clear(x, z)) seeds.add(x, z, d.lawn[i]);
    }
    // The same spare point may be considered by many neighbours. Survey
    // it once, then keep its space up to date after every accepted move.
    const free = grid(), tried = new Map(), gathered = new Map();
    const around = q => {
      if (gathered.has(q)) return gathered.get(q);
      const [u, v] = q, kind = g.kind(u, v), points = [];
      for (const [dx, dz] of offsets) {
        const x = snap(u + dx, mx), z = snap(v + dz, mz), id = key(x, z);
        if (!tried.has(id)) {
          let gap = .57;
          for (const [a, b] of taken.near(x, z, .57)) gap = Math.min(gap, Math.hypot(x - a, z - b));
          const k = g.kind(x, z);
          if (gap < .30 - 1e-6 || !usable(x, z, k)) { tried.set(id, null); continue; }
          const side = paved.has(k) ? Math.min(g.room(x, z, 'walk'), 1.6) : 1;
          const p = { x, z, gap, kind: k, side: Math.round(side * 100) };
          free.add(x, z, p);
          tried.set(id, p);
        }
        const p = tried.get(id);
        if (p && p.kind === kind) points.push(p);
      }
      gathered.set(q, points);
      return points;
    };
    targets.sort((p, q) => p.depth - q.depth);
    for (const p of targets) {
      let best = Infinity, hit;
      const dist = ([x, z]) => Math.hypot(x - p.x, z - p.z);
      // Stay close to a surveyed cell of the same area and surface.
      // Prefer a little extra room between people to the shortest move.
      for (const [reach, separation] of [[3.8, .38], [7, .38], [12, .38], [28, .38], [35, .34], [45, .30]]) {
        const candidates = seeds.near(p.x, p.z, reach).sort((a, b) => dist(a) - dist(b));
        for (const q of candidates) {
          if (dist(q) > reach || dist(q) > best + .47) break;
          if (sheet === 'K4' ? q[2] && (q[2] & 3) !== (d.lawn[p.i] & 3) : q[2] !== d.lawn[p.i]) continue;
          for (const point of around(q)) {
            if (point.gap < separation - 1e-6) continue;
            const move = Math.hypot(point.x - p.x, point.z - p.z);
            const score = move + (.57 - point.gap) * 1.8 + (q[2] || !d.lawn[p.i] ? 0 : 5);
            if (score >= best) continue;
            const lawn = slope(point.x, point.z, q[2]);
            if (q[2] && !lawn) continue;
            best = score;
            hit = { ...point, move, lawn };
          }
        }
        if (hit) break;
      }
      assert.ok(hit, 'no room for ' + sheet + ' cell ' + p.i + ' in area ' + a);
      const { x, z, gap, move, side } = hit;
      taken.add(x, z);
      for (const [u, v, q] of free.near(x, z, .57)) q.gap = Math.min(q.gap, Math.hypot(u - x, v - z));
      d.cxz[p.i * 2] = x;
      d.cxz[p.i * 2 + 1] = z;
      n.cxz[p.j * 2] = x - mx;
      n.cxz[p.j * 2 + 1] = z - mz;
      d.cside[p.i] = n.cside[p.j] = side;
      if (d.lawn[p.i] && !hit.lawn) summary.grass = (summary.grass || 0) + 1;
      d.lawn[p.i] = n.lawn[p.j] = hit.lawn;
      summary.moved++;
      summary.farthest = Math.max(summary.farthest, move);
      summary.nearest = Math.min(summary.nearest, gap);
    }
  }
  return summary;
}

export async function refit(sheet, dir, root, world, rails) {
  const raw = await again(fs.readFileSync(path.join(root, 'stage', sheet + '.bin')));
  const parts = await again(fs.readFileSync(path.join(dir, sheet, 'net.bin')));
  assert.equal(raw[0].sheet, sheet);
  assert.equal(item(parts, 'net').sheet, sheet);
  if (sheet === 'K4') console.log(sheet, 'steps', await stockton(raw[0], parts));
  if (sheet === 'J3') console.log(sheet, 'steps', await stairs(raw[0], parts));
  console.log(sheet, 'standing', await standing(sheet, raw[0], parts, world, rails));
  return { raw: pack(raw), net: pack(parts) };
}

export function stairSheets() {
  const all = ['J3', 'K4', 'J5'];
  if (!args.sheets) return all;
  const sheets = String(args.sheets).split(',');
  assert.ok(sheets.every(s => all.includes(s)), 'choose J3, K4 or J5 with --sheets');
  return sheets;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!args.dir || !args.out) throw Error('Give --dir and --out for the original files and the trial.');
  const { W } = await open(1), rails = await tracks(path.join(args.dir, 'rails.bin'));
  assert.ok(rails, 'missing rails');
  for (const sheet of stairSheets()) {
    const { raw, net } = await refit(sheet, args.dir, LIFE, W, rails);
    fs.mkdirSync(path.join(args.out, sheet), { recursive: true });
    fs.mkdirSync(path.join(args.out, 'stage'), { recursive: true });
    fs.writeFileSync(path.join(args.out, 'stage', sheet + '.bin'), raw);
    fs.writeFileSync(path.join(args.out, sheet, 'net.bin'), net);
  }
}
