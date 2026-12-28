// Compare the local refits with the untouched day inputs. Check the
// path down and up each stair in the coordinate system used by Stream.
//   node tools/life/public-stairs.mjs --dir <original> --after <trial> --days 179,190
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { unpack } from '../bake/pack.mjs';
import { ground } from '../bake/life/footways.mjs';
import { tracks } from '../bake/life/offtrack.mjs';
import { args, LIFE, ROOT } from './open.mjs';
import { connections, standingRoom, onBank, edgeOfBeds, plazaLinks, stairSheets } from '../bake/life/public-stairs.mjs';
import { Net, END } from '../../src/world/life/net.js';
import { Stream } from '../../src/world/life/stream.js';
import { parkHeight, parkLocal, parkPath } from '../../regions/russian-hill/francisco.plan.js';
import { parkWalls, byParkDeck } from '../../regions/russian-hill/francisco.edges.js';
import { byCourtStairs, courtAt, courtHeight, courtPath } from '../../regions/russian-hill/court.plan.js';
import { world, top, foot, plaza, flights, height, TURN, west as westLane } from '../../regions/north-beach/stockton-plan.js';
import { courtWalls } from '../../regions/russian-hill/court.edges.js';
import { local, world as union, west, east, mouth, seam } from '../../regions/north-beach/subway/geary-plan.js';
import { geary } from '../../regions/north-beach/subway/geary-site.js';
import { hands } from '../lib/hand.mjs';
import { factsOf } from '../bake/ground/read.mjs';
import { boxOf } from '../../src/world/sheets.js';
import { grow } from '../../src/world/ground/grow.js';
import { Lay } from '../../src/world/ground/lay.js';

const get = (...p) => unpack(fs.readFileSync(path.join(...p)));
const point = (n, i) => [n.xz[i * 2] + n.mid[0], n.xz[i * 2 + 1] + n.mid[1]];
const distance = ([x, z], [a, b]) => Math.hypot(x - a, z - b);

function compare(before, after, name, raw) {
  const changed = new Set(name === 'K4' ? ['first', 'xz', 'half', 'pi', 'py', 'out', 'back', 'cxz', 'cside', 'lawn'] : ['cxz', 'cside']);
  if (name === 'J3') for (const k of ['first', 'xz', 'half', 'ddir', 'dxz', 'dt', 'dy', 'pi', 'py']) changed.add(k);
  assert.equal(before.length + (after.some(q => q.name === 'decks') && !before.some(q => q.name === 'decks') ? 1 : 0), after.length);
  for (const item of before) {
    const other = after.find(q => q.name === item.name);
    const { data, ...meta } = item, { data: next, ...later } = other;
    assert.deepEqual(meta, later);
    for (const [k, d] of Object.entries(data)) {
      if (!changed.has(k)) assert.deepEqual(next[k].array, d.array, k);
      else if (!['xz', 'half', 'pi', 'py'].includes(k)) assert.equal(next[k].array.length, d.array.length);
    }
  }
  if (raw) assert.equal(after[0].sheet, name);
}

function checkCells(before, n, stage, rails, g) {
  const [x, z] = n.mid;
  const free = standingRoom(n.name, n.mid, g), D = stage.data;
  const d = D.cxz.array, first = D.afirst.array;
  const groups = new Set();
  let moved = 0, furthest = 0;
  for (let a = 0; a < n.areas; a++) {
    const full = first[a + 1] - first[a] === n.afirst[a + 1] - n.afirst[a];
    let j = n.afirst[a];
    for (let i = first[a]; i < first[a + 1]; i++) {
      const u = d[i * 2], v = d[i * 2 + 1];
      if (!full && rails.near(u, v) < 1.95) continue;
      const px = n.cxz[j * 2] + x, pz = n.cxz[j * 2 + 1] + z;
      assert.ok(Math.hypot(u - px, v - pz) < .036, 'standing cell order ' + i);
      assert.ok(free.clear(px, pz), 'occupied point ' + n.name + '/' + j);
      const dx = n.cxz[j * 2] - before.cxz[j * 2], dz = n.cxz[j * 2 + 1] - before.cxz[j * 2 + 1];
      if (!dx && !dz) assert.equal(before.lawn[j], n.lawn[j]);
      if (dx || dz) {
        assert.ok(!free.clear(px - dx, pz - dz));
        assert.equal(D.cside.array[i], n.cside[j]);
        assert.equal(D.lawn.array[i], n.lawn[j]);
        groups.add(a);
        moved++;
        furthest = Math.max(furthest, Math.hypot(dx, dz));
      }
      j++;
    }
    assert.equal(j, n.afirst[a + 1]);
  }
  console.log(n.name, 'standing IDs', n.cside.length, 'moved', moved, 'areas', groups.size, 'furthest', furthest.toFixed(2));
  return groups;
}

const rails = [...parkWalls(-1), ...parkWalls(1), ...courtWalls];
const segments = rails.flatMap(line => line.slice(1).map(([x, z], i) => {
  const [a, b] = line[i], dx = x - a, dz = z - b;
  return [a, b, dx, dz, 1 / (dx * dx + dz * dz || 1)];
}));
const index = new Map(), row = x => Math.floor(x / 3);
for (const segment of segments) {
  const [x, z, dx, dz] = segment;
  for (let i = row(Math.min(x, x + dx) - 2); i <= row(Math.max(x, x + dx) + 2); i++) {
    for (let j = row(Math.min(z, z + dz) - 2); j <= row(Math.max(z, z + dz) + 2); j++) {
      const key = i * 65536 + j;
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(segment);
    }
  }
}
function clearance(x, z) {
  let min = 4;
  for (const [a, b, dx, dz, inv] of index.get(row(x) * 65536 + row(z)) ?? []) {
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) * inv));
    min = Math.min(min, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2);
  }
  return Math.sqrt(min);
}

function checkRoute(n, old) {
  const step = connections(n), changed = new Set(Object.values(step));
  assert.deepEqual(step, connections(old));
  for (let h = 0; h < 2 * n.m; h++) assert.deepEqual(n.onward(h), old.onward(h), 'exit choices ' + h);
  let smallest = Infinity;
  for (let e = 0; e < n.m; e++) {
    const p = n.first[e], q = n.first[e + 1];
    if (!changed.has(e)) {
      const prev = old.first[e], end = old.first[e + 1];
      assert.deepEqual(n.xz.subarray(p * 2, q * 2), old.xz.subarray(prev * 2, end * 2));
      assert.deepEqual(n.half.subarray(p, q), old.half.subarray(prev, end));
    }
    // The previous route through each railing must be gone.
    for (let i = p + 1; i < q; i++) {
      const [x, z] = point(n, i - 1), [a, b] = point(n, i);
      if (Math.max(x, a) < -280 || Math.min(x, a) > -30 || Math.max(z, b) < -555 || Math.min(z, b) > -215) continue;
      const parts = Math.ceil(Math.hypot(x - a, z - b) / .08);
      for (let k = 0; k <= parts; k++) {
        const u = x + (a - x) * k / parts, v = z + (b - z) * k / parts;
        if (!byParkDeck(u, v, 1) && !byCourtStairs(u, v, 2)) continue;
        const room = clearance(u, v);
        smallest = Math.min(smallest, room);
        assert.ok(room > .32, 'footway near railing ' + e);
      }
    }
  }
  const ends = new Map();
  for (const e of changed) for (const [k, j] of [[n.a[e], n.first[e]], [n.b[e], n.first[e + 1] - 1]]) {
    const here = point(n, j);
    if (ends.has(k)) assert.ok(distance(here, ends.get(k)) < .018, 'shared endpoint');
    ends.set(k, here);
  }
  const thresholds = Array.from(n.de).flatMap((e, i) => e === step.shop && n.dt[i] === 255 ? [i] : []);
  assert.ok(thresholds.length);
  for (const i of thresholds) {
    const xy = [n.dxz[i * 2] + n.mid[0], n.dxz[i * 2 + 1] + n.mid[1]];
    assert.ok(distance(xy, courtAt(46.25, -21.55)) < .015);
    assert.equal(n.dy[i], 843);
    assert.ok(clearance(...xy) > 1.5);
  }
  for (const point of [...courtPath, ...parkPath]) {
    let best = Infinity;
    for (const [i, h] of n.tall) {
      const dx = n.xz[i * 2] + n.mid[0] - point[0], dz = n.xz[i * 2 + 1] + n.mid[1] - point[1];
      best = Math.min(best, Math.hypot(dx, dz, h - point[2]));
    }
    assert.ok(best < .022, 'missing elevation at a landing');
  }
  console.log('walking links', n.m, 'door IDs', n.doors, 'elevations', n.tall.size, 'min centre clearance', smallest.toFixed(3));
  return step;
}

function traverse(n, name, path) {
  const stream = new Stream(), park = name === 'park';
  const inside = park ? byParkDeck : byCourtStairs;
  const height = (x, z) => park ? parkHeight(...parkLocal(x, z)) : courtHeight(x, z);
  let samples = 0, smallest = Infinity, highest = 0;
  for (const way of [path, path.slice().reverse().map(([e, a, b]) => [e, b, a])]) {
    const X = [], Z = [], H = [], Y = [];
    for (const [e, a, b] of way) n.each(e, a, b, (x, z, w, d, h) => {
      if (X.length && Math.hypot(X.at(-1) - x - n.mid[0], Z.at(-1) - z - n.mid[1]) < .01) return;
      X.push(x + n.mid[0]); Z.push(z + n.mid[1]); H.push(w); Y.push(h);
    });
    for (let id = 1; id <= 32; id++) {
      const who = Array.from({ length: 1 + id % 4 }, () => ({}));
      const s = stream.lanes({ X, Z, Y, H, wait: X.map(() => 0) }, who, id);
      for (let i = 1; i < X.length; i++) {
        const parts = Math.ceil(Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]) / .06);
        // Single file, with each person's lateral placement from the walking engine.
        for (let k = 0; k < who.length; k++) {
          const [x, z] = stream.place(s, k, i - 1, []), [a, b] = stream.place(s, k, i, []);
          for (let j = 0; j <= parts; j++) {
            const t = j / parts, u = x + (a - x) * t, v = z + (b - z) * t;
            if (!inside(u, v)) continue;
            smallest = Math.min(smallest, clearance(u, v));
            if (!Number.isFinite(Y[i - 1] + Y[i])) continue;
            const expected = height(u, v);
            if (!Number.isFinite(expected)) continue;
            const actual = stream.rise(Y[i - 1], Y[i], t);
            highest = Math.max(highest, Math.abs(expected - actual));
            samples++;
          }
        }
      }
    }
  }
  console.log(name, 'walker samples', samples, 'min rail gap', smallest.toFixed(3), 'max height error', highest.toFixed(3));
  assert.ok(samples > 10000 && smallest > .33 && highest < .16);
}

// Play every walk using either flight and the walks to and from the open
// ground around them. Compare the same day and graph with and without
// the side rails. A point on the way to a park can be nearer to the middle
// of a stair than to an entrance, including on an otherwise unrelated path.
function follow(stream, it, stats) {
  stream.clear();
  stream.T = stream.t0(it);
  const g = stream.begin({ i: it.i, f: it.f, walk: true }, stream.T, null);
  if (!g) return false;
  stats.walks++;
  let through = false, low = false, max = 0;
  for (const s of g.segs) {
    if (!s.X) continue;
    for (let i = 1; i < s.X.length; i++) {
      const x0 = Math.min(s.X[i - 1], s.X[i]), x1 = Math.max(s.X[i - 1], s.X[i]);
      const z0 = Math.min(s.Z[i - 1], s.Z[i]), z1 = Math.max(s.Z[i - 1], s.Z[i]);
      const park = x1 > -85 && x0 < -40 && z1 > -250 && z0 < -224;
      const court = x1 > -275 && x0 < -237 && z1 > -550 && z0 < -498;
      if (!park && !court) continue;
      const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .2);
      for (let k = 0; k < g.who.length; k++) {
        const [ax, az] = stream.place(s, k, i - 1, []), [bx, bz] = stream.place(s, k, i, []);
        for (let j = 0; j <= steps; j++) {
          const r = steps ? j / steps : 0, x = ax + (bx - ax) * r, z = az + (bz - az) * r;
          if (!(park && byParkDeck(x, z, .26) || court && byCourtStairs(x, z, .26))) continue;
          stats.samples++;
          if (clearance(x, z) < .24) through = true;
          if (park && byParkDeck(x, z, -.3) || court && byCourtStairs(x, z, -.3)) {
            if (!Number.isFinite(s.Y[i - 1] + s.Y[i])) { low = true; continue; }
            const height = park ? parkHeight(...parkLocal(x, z)) : courtHeight(x, z);
            const rise = stream.rise(s.Y[i - 1], s.Y[i], r);
            max = Math.max(max, Math.abs(height - rise));
          }
        }
      }
    }
  }
  if (through) stats.rail++;
  if (low) stats.ground++;
  if (max > .16) stats.height++;
  return true;
}

async function replay(parts, areas, day, ids) {
  const base = args.hours || args.dir;
  const actors = await get(base, 'folk', day + '.bin');
  const create = () => {
    const s = new Stream({ most: 10000, reach: 1100 });
    s.addNet('J3', parts);
    s.addFolk(actors);
    const sheet = s.nets.get('J3');
    s.x = sheet.x;
    s.z = sheet.z;
    return s;
  };
  const old = create(), next = create();
  old.nets.get('J3').net.barriers = null;
  const net = next.nets.get('J3').net;
  assert.ok(net.barriers?.length);
  const stats = () => ({ walks: 0, samples: 0, rail: 0, ground: 0, height: 0 });
  assert.ok(net.unsuitable);
  const prior = stats(), current = stats();
  const flights = new Set([ids.court, ids.shop, ids.park]);
  const traffic = [0, 0, 0, 0];
  let total = 0, invisible = 0, other = 0;
  const valid = (kind, id) => {
    if (kind === END.area) assert.ok(id < net.areas);
    else if (kind === END.door) assert.ok(id < net.doors);
    else assert.equal(kind, END.border);
  };
  for (let h = 0; h < 24; h++) {
    old.files.clear();
    const data = await get(base, 'J3', String(day), h + '.bin');
    old.addHour('J3', h, data);
    const f = old.files.get('J3/' + h), { S, W } = f;
    next.files = old.files;
    for (let i = 0; i < S.st.length; i++) valid(S.sk[i], S.sp[i]);
    for (let i = 0; i < W.wk.length; i++) {
      const a = (W.wk[i] >> 1) & 3, b = (W.wk[i] >> 3) & 3;
      valid(a, W.wa[i]);
      valid(b, W.wb[i]);
      if (Math.floor(W.wt[i] / 3600) !== h) continue;
      total++;
      const it = { i, f, walk: true }, way = old.way(it);
      const nearby = a === END.area && areas.has(W.wa[i]) || b === END.area && areas.has(W.wb[i]);
      if (!way || !nearby && !way.some(([e, a, b]) => flights.has(e) && Math.abs(a - b) > .04)) continue;
      if (old.ids(it).every(k => !f.P.tall[k])) { invisible++; continue; }
      const had = follow(old, it, prior), has = follow(next, it, current);
      assert.equal(has, had, 'lost a walk at a landing');
      if (!has) { other++; continue; }
      for (const [e, x, z] of way) {
        if (Math.abs(z - x) <= .04) continue;
        if (e === ids.court || e === ids.park) traffic[(e === ids.park ? 0 : 2) + Number(x < z)]++;
      }
    }
  }
  console.log(day, 'walks read', total, 'flight directions', traffic.join('/'), 'hidden', invisible, 'not played', other);
  console.log(day, 'before', prior, 'after', current);
  assert.ok(traffic.every(n => n > 0));
  assert.equal(current.rail + current.ground + current.height, 0, 'side access to stairs');
}

// Try the same arrivals and companion positions the display would choose.
// A single standing point also serves as the centre of a small company.
async function visits(parts, areas, g, sheet, day) {
  const base = args.hours || args.dir, stream = new Stream({ most: 10000, reach: 1100 });
  stream.addNet(sheet, parts);
  stream.addFolk(await get(base, 'folk', day + '.bin'));
  const loc = stream.nets.get(sheet), n = loc.net;
  stream.x = loc.x;
  stream.z = loc.z;
  const { edge } = standingRoom(sheet, n.mid, g);
  let visits = 0, samples = 0, groups = 0, through = 0, bank = 0, beds = 0, missing = 0, close = Infinity;
  for (let h = 0; h < 24; h++) {
    stream.clear();
    stream.files.clear();
    stream.addHour(sheet, h, await get(base, sheet, String(day), h + '.bin'));
    const f = stream.files.get(sheet + '/' + h), { S } = f;
    for (let i = 0; i < S.st.length; i++) {
      if (S.sk[i] !== END.area || !areas.has(S.sp[i]) || Math.floor(S.st[i] / 3600) !== h) continue;
      const it = { i, f, walk: false }, time = S.st[i], until = time + S.sd[i], count = stream.ids(it).length;
      stream.T = time;
      visits++;
      for (let j = 0; j < 4 && time + j * 15 < until; j++) {
        const t = time + j * 15, end = Math.min(t + 15, until);
        const p = stream.spot(loc, it, j, null, t, end, count, until);
        if (!p) { missing++; continue; }
        if (count > 1) groups++;
        for (const q of p.at) {
          if (!q) continue;
          const { x, z } = q.seat ?? q, gap = edge(x, z);
          samples++;
          close = Math.min(close, gap);
          if (gap < .2) through++;
          if (g && x > -110 && x < -30 && z > -275 && z < -205) {
            if (onBank(g, x, z)) bank++;
            if (edgeOfBeds(x, z) < .2) beds++;
          }
          stream.take(x, z, t, end);
        }
      }
    }
  }
  console.log(sheet, day, 'standing', { visits, samples, groups, through, bank, beds, missing, close });
  assert.ok(samples && !through && !bank && !beds && !missing);
}

// Rebuild the visible terraces, including the station apron under the roof.
// An area walk can find a shorter way to the chosen position, even when
// the written route never names a garden path. Replay those visits too.
async function gardenChecks(stream, areas, day) {
  const name = 'K4', sheet = stream.nets.get(name), n = sheet.net;
  const box = boxOf(name), ground = await factsOf(name, path.join(ROOT, 'public/world/sheets'));
  const { lay } = grow(ground, box, (await hands({ disk: !!args.disk })).of(name));
  const surface = new Lay(lay.P, lay.I, lay.K, box);
  const walls = geary.walls.map((ring, i) => {
    const points = ring.map(p => local(...p)), x = points.map(p => p[0]), z = points.map(p => p[1]);
    return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z), geary.wallBases[i], geary.wallTops[i]];
  });
  // Rails at the centre and the two western garden paths. The fourth
  // side of the garage opening sits below the south walk.
  const rails = [
    ...[-4.4, 0, 4.5].map(x => [x, 15.73, 20.83]),
    ...[-32.86, -31.34, -20.01, -18.49].flatMap(x => [[x, 28.4, 29.06], [x, 31.55, 32.82]])
  ];
  let clearance = Infinity;
  const here = new Set();
  for (let e = 0; e < n.m; e++) {
    const [x, z] = local(...point(n, n.first[e]));
    if (x >= -47 && x <= 40 && z >= 14 && z <= 43) here.add(e);
  }
  assert.equal(n.landings?.size, 3);
  for (const [e, levels] of n.landings) {
    for (const u of levels) {
      assert.ok(u > 0 && u < 1);
      const [x, z] = n.at(e, u);
      assert.ok(!n.blocked(x, z, x, z), 'No landing on link ' + e);
    }
  }
  const area = (kind, i) => kind === END.area && areas.has(i);
  let parties = 0, people = 0, walks = 0, samples = 0, worst = 0, steps = 0;
  function check(it, path) {
    const { W } = it.f, k = W.wk[it.i];
    if (!area(k >> 1 & 3, W.wa[it.i]) && !area(k >> 3 & 3, W.wb[it.i]) && !path.some(([e]) => here.has(e))) return;
    stream.clear();
    stream.T = stream.t0(it);
    const group = stream.begin(it, stream.T, null);
    assert.ok(group, 'Could not replay a Union Square walk');
    const s = group.segs[0], p = [];
    walks++;
    people += group.who.length;
    if (group.who.length > 1) parties++;
    for (let j = 0; j < group.who.length; j++) {
      let a = null;
      for (let i = 0; i < s.n; i++) {
        stream.place(s, j, i, p);
        const b = local(p[0], p[1]), c = a;
        a = b;
        if (!c || Math.min(b[0], c[0]) > 49 || Math.max(b[0], c[0]) < -49 ||
          Math.min(b[1], c[1]) > 39 || Math.max(b[1], c[1]) < 13.5) continue;
        const m = Math.max(1, Math.ceil(distance(c, b) / .12));
        let prior = null;
        for (let l = 0; l <= m; l++) {
          const u = c[0] + (b[0] - c[0]) * l / m, v = c[1] + (b[1] - c[1]) * l / m;
          const fan = u > 39.9 && u < 48.05 && v > 21.8 && v < 26.55;
          const hall = u > 22.3 && u < 40.9 && v > 24.76 && v < 38.4;
          const garden = u > 10.7 && u <= 22.3 && v > 24.76 && v < 38.4;
          const south = u > -48.5 && u <= 45.4 && v > 21.2 && v <= 25.21;
          const centre = u > -48.5 && u < 41 && v >= 14.1 && v <= 21.2;
          const westGarden = u > -48.5 && u <= 10.7 && v > 25.21 && v < 39;
          if (!fan && !hall && !garden && !south && !centre && !westGarden) { prior = null; continue; }
          if (centre && Math.abs(u) < 5 || westGarden && u < -17) {
            for (const [x, a, b] of rails) {
              clearance = Math.min(clearance, Math.hypot(u - x, Math.max(a - v, 0, v - b)));
            }
          }
          if (v > 24 && v < 26.2) {
            clearance = Math.min(clearance, Math.hypot(v - 25.11, Math.max(-11.1 - u, 0, u - 11.3)));
          }
          assert.ok(clearance >= .26, 'Too near the railing at ' + u + ', ' + v);
          const y = surface.at(...union(u, v));
          assert.ok(Number.isFinite(y), 'Missing ground in Union Square');
          if (prior !== null) {
            worst = Math.max(worst, Math.abs(y - prior));
            assert.ok(worst <= .29, 'Large step at ' + u + ', ' + v + ' from ' + prior + ' to ' + y);
          }
          prior = y;
          samples++;
          if (fan) {
            assert.ok(!(u > 45.2 && v < 24.5 || u > 40.05 && u < 45.5 && v > 25),
              'Crossed a palm bed at ' + u + ', ' + v);
            if (u >= 45.3 && u < 45.55) steps++;
          }
          if (hall) {
            assert.ok(!(u > west && u < east && v > seam && v < mouth), 'Shortcut over the Geary roof');
            for (const [x, r, z, t, low, high] of walls) {
              if (low !== null && y + 1.65 <= low || y >= high - .06) continue;
              assert.ok(u <= x - .18 || u >= r + .18 || v <= z - .18 || v >= t + .18,
                'Too close to a wall at ' + u + ', ' + v);
            }
          }
        }
      }
    }
  }
  return {
    check,
    report() {
      console.log('Union Square', day, { walks, parties, people, samples, steps, worst, clearance });
      assert.ok(samples && steps && parties && clearance < 1 && worst <= .29);
    }
  };
}

// The Stockton stair links moved east, to the edge of the roof. Check
// that no intermediate address uses a fraction of a link whose duration
// changed. Check the actual time and choices of every affected walk.
async function square(old, parts, stage, day, areas) {
  const base = args.hours || args.dir;
  const people = await get(base, 'folk', day + '.bin');
  const player = data => {
    const s = new Stream({ most: 10000, reach: 1500 });
    s.addNet('K4', data);
    s.addFolk(people);
    const { x, z, net } = s.nets.get('K4');
    s.x = x;
    s.z = z;
    return [s, net];
  };
  const [a] = player(old), [b, after] = player(parts);
  const garden = await gardenChecks(b, areas, day);
  const names = plazaLinks(after), active = new Set(Object.values(names));
  const { north, south, lowerN, lowerS, upperN, upperS, stub, bend } = names;
  const combined = [[lowerS, south, upperS], [upperN, north, lowerN], [stub, bend]];
  const keys = stage.data.akey.array, stop = (k, i) => k === END.area && keys[i] >= 2e6 && keys[i] < 3e6;
  let walks = 0, affected = 0, parties = 0, peopleOnPath = 0, atStop = 0, samples = 0, high = 0, side = 0;
  const [X, Z] = world(0, 0), cos = Math.cos(TURN), sin = Math.sin(TURN);
  let west = 0, sidewalk = 0, closest = Infinity;
  function path(g) {
    for (const s of g.segs) {
      if (!s.X) continue;
      for (let i = 1; i < s.X.length; i++) {
        if (Math.min(s.X[i - 1], s.X[i]) > X + 12 || Math.max(s.X[i - 1], s.X[i]) < X - 32 ||
          Math.min(s.Z[i - 1], s.Z[i]) > Z + 14 || Math.max(s.Z[i - 1], s.Z[i]) < Z - 14) continue;
        for (let k = 0; k < g.who.length; k++) {
          const p = b.place(s, k, i - 1, []), q = b.place(s, k, i, []), count = Math.ceil(distance(p, q) / .055);
          for (let j = 0; j <= count; j++) {
            const t = count ? j / count : 0;
            const x = p[0] + (q[0] - p[0]) * t - X, z = p[1] + (q[1] - p[1]) * t - Z;
            const u = x * cos - z * sin, v = x * sin + z * cos;
            if (u > 4 && u < 11 && v > 8.6 && v < 13.4) {
              closest = Math.min(closest, u);
              sidewalk++;
            }
            if (u < -23.53 && u > -27.53 && v > westLane[1][0] && v < westLane[2][0]) {
              const y = b.rise(s.Y[i - 1], s.Y[i], t);
              assert.ok(Math.abs(y - westLane[1][1]) <= .02, 'low over the west parapet');
              west++;
            }
            if (u < -26.7 || u > foot + .06 || v < -10.78 || v > 4.2 || u < -23.53 && v < -4.68) continue;
            if (u >= top && v < flights[0].a) continue; // the entrance on Stockton
            assert.ok(v >= flights[0].a, 'walk entered the hotel ' + u + ' ' + v);
            // The north corridor begins at the hotel corner. Farther west
            // the approach turns north through the opening in the parapet.
            if (u >= -23.53 && u < -11.25 && v < 0) assert.ok(v >= -4.4 && v <= -2.94, 'left the north corridor ' + u + ' ' + v);
            const f = flights[Number(v > 0)];
            if (u > -8) side = Math.max(side, Math.abs(v - f.centre));
            const y = b.rise(s.Y[i - 1], s.Y[i], t);
            const level = u < top ? plaza : u >= foot ? f.y : height(f, 1 + Math.floor((u - top) / (foot - top) * (f.n - 1)));
            assert.ok(Number.isFinite(y) && y > 0, 'missing roof height ' + u + ' ' + v);
            high = Math.max(high, Math.abs(y - level));
            samples++;
          }
        }
      }
    }
  }
  for (let h = 0; h < 24; h++) {
    a.files.clear();
    a.addHour('K4', h, await get(base, 'K4', String(day), h + '.bin'));
    b.files = a.files;
    const f = a.files.get('K4/' + h), { W } = f;
    for (let i = 0; i < W.wt.length; i++) {
      if (Math.floor(W.wt[i] / 3600) !== h) continue;
      const p = { f, i, walk: true }, q = { f, i, walk: true }, prior = a.way(p), current = b.way(q);
      assert.equal(prior?.length, current?.length, 'changed route');
      if (!prior) continue;
      walks++;
      assert.ok(prior.every(([e, u, v], j) => e === current[j][0] && u === current[j][1] && v === current[j][2]));
      garden.check(q, current);
      if (!current.some(([e]) => active.has(e))) continue;
      for (const group of combined) {
        const cut = current.filter(([e]) => group.includes(e));
        if (cut.length) assert.ok(cut.length === group.length && cut.every(([, u, v]) => Math.abs(u - v) === 1), 'partial approach');
      }
      assert.equal(a.t0(p), b.t0(q));
      assert.equal(a.t1(p), b.t1(q));
      if (stop(W.wk[i] >> 1 & 3, W.wa[i]) || stop(W.wk[i] >> 3 & 3, W.wb[i])) atStop++;
      b.clear();
      b.T = b.t0(q);
      const g = b.begin(q, b.T, null);
      assert.ok(g);
      affected++;
      if (g.who.length > 1) parties++;
      peopleOnPath += g.who.length;
      path(g);
    }
  }
  garden.report();
  console.log('K4', day, { walks, affected, peopleOnPath, parties, atStop, samples, high, side, west, sidewalk, closest });
  assert.ok(affected && parties && samples && high < .16 && side < .46);
  assert.ok(west && sidewalk && closest >= 7.63);
}

if (!args.dir || !args.after) throw Error('Give --dir and --after to compare the walking nets.');

const trams = await tracks(path.join(args.dir, 'rails.bin'));
for (const sheet of stairSheets()) {
  const raw = await get(LIFE, 'stage', sheet + '.bin'), revised = await get(args.after, 'stage', sheet + '.bin');
  const old = await get(args.dir, sheet, 'net.bin'), current = await get(args.after, sheet, 'net.bin');
  compare(raw, revised, sheet, true);
  compare(old, current, sheet, false);
  const before = new Net(old), after = new Net(current);
  if (sheet === 'K4') {
    assert.deepEqual(plazaLinks(before), plazaLinks(after));
    for (let h = 0; h < 2 * before.m; h++) assert.deepEqual(before.onward(h), after.onward(h), 'K4 exit ' + h);
    const areas = checkCells(before, after, revised[0], trams, null);
    if (args.days) for (const day of String(args.days).split(',')) {
      await square(old, current, revised[0], +day, areas);
      if (areas.size) await visits(current, areas, null, sheet, +day);
    }
    continue;
  }
  const g = sheet === 'J3' ? await ground(sheet) : null;
  const areas = checkCells(before, after, revised[0], trams, g);
  if (sheet === 'J3') {
    const ids = checkRoute(after, before), { park, court, shop } = ids;
    traverse(after, 'park', [[park, 0, 1]]);
    traverse(after, 'court', [[court, 0, 1], [shop, 1, 0]]);
    if (args.days) for (const day of String(args.days).split(',')) await replay(current, areas, +day, ids);
  }
  if (args.days) for (const day of String(args.days).split(',')) await visits(current, areas, g, sheet, +day);
}
