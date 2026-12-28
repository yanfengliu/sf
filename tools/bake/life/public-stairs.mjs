// Refit two public stairways and the standing places on UN Plaza while
// keeping the addresses and turns already written in both days. Run once
// after porches.mjs.
//   node tools/bake/life/public-stairs.mjs --dir <life> --out <trial>
// Review <trial>/J3/net.bin, <trial>/J5/net.bin and the corresponding raw
// files under <trial>/stage before installing all four together.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { pack, again } from '../pack.mjs';
import { args, LIFE, open } from '../../life/open.mjs';
import { ground, G } from './footways.mjs';
import { spots } from './spots.mjs';
import { tracks } from './offtrack.mjs';
import { WAY } from '../../../src/life/way.js';
import { Net } from '../../../src/world/life/net.js';
import { parkAt, parkLocal, parkPath } from '../../../regions/russian-hill/francisco.plan.js';
import { parkBeds } from '../../../regions/russian-hill/park.beds.js';
import { parkBands } from '../../../regions/russian-hill/francisco.edges.js';
import { courtAt, courtPath, courtBands } from '../../../regions/russian-hill/court.plan.js';
import { courtWalls } from '../../../regions/russian-hill/court.edges.js';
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
function barriers([mx, mz]) {
  const rows = [];
  for (const [p, q, r] of stairBands()) {
    const a = distance(p, q), b = distance(q, r);
    rows.push((p[0] + r[0]) / 2 - mx, (p[1] + r[1]) / 2 - mz,
      (q[0] - p[0]) / a, (q[1] - p[1]) / a, a / 2 + .65, b / 2 + .65);
  }
  return Float32Array.from(rows);
}

function stairs(stage, parts) {
  const n = new Net(parts), d = field(stage), names = connections(n);
  const raw = paths(names, d, [0, 0]);
  const packed = item(parts, 'net').data;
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
  insert(stage.data, [0, 0], raw);
  const deck = insert(packed, n.mid, routes, n.tall);
  deck.barriers = barriers(n.mid);
  // Preserve the rank of each exit encoded in the day files. Turning
  // east on Beach used to count as going straight on from the first step.
  const revised = new Net(parts.filter(p => p.name !== 'decks')), turns = [];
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
  return { ...names, doors: a, samples: deck.pi.length, turns: turns.length };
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
  // Origins and extents of two small maps in city metres.
  let total = 0;
  for (const [x, z, w, h, park] of [[-101, -270, 66, 59, true], [-278, -555, 48, 60, false]]) {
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
  if (sheet === 'J3') markEdges(parts, g, n.mid, edge);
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
          if (q[2] !== d.lawn[p.i]) continue;
          for (const point of around(q)) {
            if (point.gap < separation - 1e-6) continue;
            const move = Math.hypot(point.x - p.x, point.z - p.z);
            const score = move + (.57 - point.gap) * 1.8;
            if (score >= best) continue;
            best = score;
            hit = { ...point, move };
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
  if (sheet === 'J3') console.log(sheet, 'steps', stairs(raw[0], parts));
  console.log(sheet, 'standing', await standing(sheet, raw[0], parts, world, rails));
  return { raw: pack(raw), net: pack(parts) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!args.dir || !args.out) throw Error('Give --dir and --out for the original files and the trial.');
  const { W } = await open(1), rails = await tracks(path.join(args.dir, 'rails.bin'));
  assert.ok(rails, 'missing rails');
  for (const sheet of ['J3', 'J5']) {
    const { raw, net } = await refit(sheet, args.dir, LIFE, W, rails);
    fs.mkdirSync(path.join(args.out, sheet), { recursive: true });
    fs.mkdirSync(path.join(args.out, 'stage'), { recursive: true });
    fs.writeFileSync(path.join(args.out, 'stage', sheet + '.bin'), raw);
    fs.writeFileSync(path.join(args.out, sheet, 'net.bin'), net);
  }
}
