// Replay the two squares with or without a private overlay. Check the
// untouched event bytes, actual seat changes, walks and terrace heights.
//   node tools/life/squares.mjs --dir <days> [--after <overlay>] [--days 179,190] [--disk] [--fit]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, args } from './open.mjs';
import { again, pack, unpack } from '../bake/pack.mjs';
import { factsOf } from '../bake/ground/read.mjs';
import { hands } from '../lib/hand.mjs';
import { boxOf } from '../../src/world/sheets.js';
import { Lay } from '../../src/world/ground/lay.js';
import { grow } from '../../src/world/ground/grow.js';
import { Stream } from '../../src/world/life/stream.js';
import { M, TURN } from '../../src/world/life/styles.js';
import { END } from '../../src/world/life/net.js';
import { PLAYERS, TABLES, SQUARE, COLUMNS, at, RAILS } from '../../regions/north-beach/portsmouth-plan.js';

const dir = path.resolve(args.dir ?? 'public/world/life'), after = path.resolve(args.after ?? dir);
const days = String(args.days ?? '179,190').split(',').map(Number);
const read = (file, from = dir) => unpack(fs.readFileSync(path.join(from, file)));
const players = [];
const handsOn = await hands({ disk: !!args.disk });
async function renderer(name) {
  const b = boxOf(name), f = await factsOf(name, path.join(ROOT, 'public/world/sheets'));
  const { lay } = grow(f, b, handsOn.of(name));
  return new Lay(lay.P, lay.I, lay.K, b);
}
const surface = await renderer('K4');
const [x0, z0, angle] = SQUARE, c = Math.cos(angle), s = Math.sin(angle);
const local = ([x, z]) => [(x - x0) * c - (z - z0) * s, (x - x0) * s + (z - z0) * c];
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

// Straight segments against the dimensions of the physical boards,
// chairs, pavilion columns and rails, enlarged by 19 cm on all sides.
const blocks = [];
function add(x, z, w, h, a) {
  blocks.push({ x, z, w: w + .19, h: h + .19, c: Math.cos(a), s: Math.sin(a) });
}
for (const p of TABLES) {
  const w = { board: .38, folding: .43, block: .49 }[p.on];
  add(p.x, p.z, w, w, p.a * Math.PI / 180);
  for (const q of p.seats) add(q.x, q.z, .19, .19, q.a * Math.PI / 180);
}
for (const [x, z] of COLUMNS) add(x, z, .16, .16, 0);
for (const [[x, z], [u, v]] of RAILS) add((x + u) / 2, (z + v) / 2, .05, Math.hypot(u - x, v - z) / 2, Math.atan2(u - x, v - z));
function crosses(p, q, b) {
  const u = p[0] - b.x, v = p[1] - b.z, du = q[0] - p[0], dv = q[1] - p[1];
  let from = 0, to = 1;
  function clip(x, dx, half) {
    if (Math.abs(dx) < 1e-9) return Math.abs(x) < half;
    const lo = (-half - x) / dx, hi = (half - x) / dx;
    from = Math.max(from, Math.min(lo, hi));
    to = Math.min(to, Math.max(lo, hi));
    return from < to;
  }
  return clip(u * b.c - v * b.s, du * b.c - dv * b.s, b.w) && clip(u * b.s + v * b.c, du * b.s + dv * b.c, b.h);
}

function route(P, tally) {
  let touched = false, drop = false, garage = false, flights = 0;
  for (let j = 1; j < P.length; j++) {
    const a = P[j - 1], b = P[j], n = Math.ceil(gap(a, b) / .12);
    if (!n) continue;
    if (!touched && blocks.some(d => crosses(a, b, d))) touched = true;
    if (Number.isFinite(a[2]) && Number.isFinite(b[2])) continue;
    let prev = null;
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n;
      if (x < -35 || x > 30 || z < -40 || z > 38) continue;
      const h = surface.at(...at(x, z));
      assert.ok(Number.isFinite(h));
      const step = prev === null ? 0 : Math.abs(h - prev);
      prev = h;
      tally.max = Math.max(tally.max, step);
      if (step > .28) drop = true;
      if (x > 18.5 && x < 20.1 && z > -15 && z < 16 && step > 2.5) garage = true;
      if (z > 1.75 && z < 6.65) {
        if (x > 3.3 && x < 5.6) flights |= 1;
        if (x > 8.35 && x < 11.7) flights |= 2;
      }
    }
  }
  if (touched) tally.hit++;
  if (drop) tally.drop++;
  if (garage) tally.garage++;
  if (flights === 3) tally.both++;
  tally.walks++;
}

const freshTally = () => ({ walks: 0, hit: 0, drop: 0, max: 0, garage: 0, both: 0, wait: 0, late: 0, pairs: 0, close: 0, beside: 0, shortest: 100 });
const here = file => fs.existsSync(path.join(after, file)) ? after : dir;
async function visitors(name, day, plain = false) {
  const stream = new Stream({ most: 1e5, reach: 250 });
  stream.addFolk(await read('folk/' + day + '.bin'));
  stream.addNet(name, await read(name + '/net.bin', here(name + '/net.bin')));
  const sheet = stream.nets.get(name);
  const hour = async h => {
    const f = name + '/' + day + '/' + h + '.bin';
    if (h < 0 || h >= 24 || stream.files.has(name + '/' + h) || !fs.existsSync(path.join(dir, f))) return;
    const data = await read(f, here(f));
    if (here(f) !== dir) assert.deepEqual(data[0].data.b.array, (await read(f))[0].data.b.array);
    if (plain) delete data[0].data.approach;
    stream.addHour(name, h, data);
  };
  return { stream, sheet, hour };
}

async function visits(name, day) {
  const { stream, sheet, hour } = await visitors(name, day);
  const bookings = new Map(), people = new Map(), chairs = new Set(), tables = new Set();
  let n = 0, steps = 0, watchers = 0, exercises = 0, seated = 0, joined = 0, closest = Infinity;
  for (let h = 0; h < 24; h++) {
    await hour(h);
    const f = stream.files.get(name + '/' + h);
    for (const [i, assigned] of f?.S.squares ?? []) {
      const it = { i, walk: false, f }, { P, S } = f;
      const id = P.id[S.sw[i]], t0 = S.st[i], t1 = t0 + S.sd[i], area = S.sp[i], rows = stream.ids(it);
      assert.equal(assigned.length, rows.length);
      const key = id + '/' + t0;
      if (bookings.has(key)) {
        assert.deepEqual(bookings.get(key).assigned, assigned, 'Position changed between hours');
        joined++;
        continue;
      }
      const booking = { t0, t1, assigned, area };
      bookings.set(key, booking);
      if (!people.has(id)) people.set(id, []);
      people.get(id).push(booking);
      const who = rows.map((row, k) => ({ id: P.id[row], slot: -1, sent: -10, k, q: 0, x: NaN, z: NaN }));
      const g = { it, sheet, who, segs: [], end: t1 };
      stream.T = Math.max(t0, h * 3600) + .2;
      assert.ok(stream.stay(g, t0), 'Missing stay');
      assert.equal(g.segs.length, 1);
      assert.equal(g.segs[0].t1, t1);
      assert.equal(g.segs[0].at.fixed, true);
      const family = new Set();
      for (const [k, A] of assigned.entries()) {
        n++;
        if (A.seat) {
          seated++;
          const { key, board, i, start, end } = A.seat;
          assert.ok(start <= i && i < end);
          chairs.add(key);
          players.push({ seat: A.seat, dir: A.dir, height: A.y, body: P.body[rows[k]], tall: P.tall[rows[k]] });
          tables.add(board);
          family.add(board);
          const [x, z] = PLAYERS[board - 1].at, dx = x - A.seat.x, dz = z - A.seat.z;
          assert.ok((Math.sin(A.dir) * dx + Math.cos(A.dir) * dz) / Math.hypot(dx, dz) > .999);
        } else if (A.move === M.taichi) exercises++;
        else watchers++;
        for (const t of [t0 + .15, t0 + .66, t0 + 1.5, (t0 + t1) / 2, t1 - 1.1, t1 - .6, t1 - .08]) {
          const p = stream.piece(g, who[k], t);
          assert.ok(p && !p.hid && Number.isFinite(p.x + p.z + p.dir + p.until));
          steps++;
          if (t !== (t0 + t1) / 2 || t1 - t0 < 12) continue;
          if (!A.seat) assert.equal(p.move, A.move);
          else {
            assert.ok(p.on < 0 && [M.stone, M.deal, M.crate].includes(p.move));
            assert.equal(-p.on % 100, A.seat.up);
            assert.equal(-p.on - A.seat.up, stream.plays(A.seat, t));
            assert.equal(p.move, A.seat.move);
            assert.equal(p.x, A.seat.x);
            assert.equal(p.z, A.seat.z);
          }
        }
      }
      assert.ok(family.size <= 1, 'Party split between two games');
    }
    stream.files.clear();
  }
  const places = [...bookings.values()].flatMap(({ t0, t1, assigned }) => assigned.map(a => ({ t0, t1, ...(a.seat ?? a) })));
  for (let i = 0; i < places.length; i++) for (let j = 0; j < i; j++) {
    const a = places[i], b = places[j];
    if (a.t0 < b.t1 && b.t0 < a.t1) closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
  }
  assert.ok(closest > .69 && n > 0 && steps === n * 7 && exercises > 0);
  if (name === 'K4') {
    assert.ok(seated && watchers);
    // Follow one complete round for every simultaneous group.
    stream.sat.clear();
    for (const [i, p] of places.entries()) if (p.key) stream.keep({ at: [{ seat: p }] }, i, p.t0, p.t1);
    let turns = 0;
    for (const t of new Set(places.map(p => p.t0 + 3))) for (const board of tables) {
      const game = places.filter(p => p.board === board && p.t0 <= t && t < p.t1);
      if (!game.length) continue;
      const actors = new Set();
      for (let i = 0; i < game.length; i++) {
        const moves = game.map(p => stream.plays(p, t + i * TURN));
        if (game.length === 1) assert.equal(moves[0], 0);
        else {
          assert.equal(moves.filter(Boolean).length, 1);
          actors.add(moves.findIndex(Boolean));
          turns++;
        }
        if (game.some(p => p.t1 <= t + (i + 1) * TURN) ||
          places.some(p => p.board === board && t < p.t0 && p.t0 <= t + (i + 1) * TURN)) break;
        if (i === game.length - 1 && game.length > 1) assert.equal(actors.size, game.length);
      }
    }
    assert.ok(turns > 0);
  }
  console.log(day, name, n, 'people', seated, 'players', watchers, 'watching', exercises, 'exercising',
    chairs.size, 'chairs', tables.size, 'tables', joined, 'hour joins', steps, 'samples', closest.toFixed(2), 'm apart');
  return people;
}

// Closest simultaneous point of two segments by relative motion. Include
// four seconds of waiting by the chair at either end of the walk.
function companions(paths, entering, tally) {
  function legs(route) {
    const line = entering ? [...route].reverse() : [...route];
    if (entering) {
      const [x, z, y, t] = line.at(-1);
      line.push([x, z, y, t + 4]);
    } else {
      const [x, z, y, t] = line[0];
      line.unshift([x, z, y, t - 4]);
    }
    return line.slice(1).map((b, j) => {
      const a = line[j], dt = b[3] - a[3];
      assert.ok(dt > -.01);
      return { x: a[0], z: a[1], from: a[3], to: b[3], vx: (b[0] - a[0]) / dt, vz: (b[1] - a[1]) / dt };
    });
  }
  for (let i = 0; i < paths.length; i++) for (let j = 0; j < i; j++) {
    let m = Infinity, n = Infinity;
    const other = legs(paths[j]);
    for (const p of legs(paths[i])) for (const q of other) {
      const a = Math.max(p.from, q.from), b = Math.min(p.to, q.to);
      if (a >= b) continue;
      const x = p.x + (a - p.from) * p.vx, z = p.z + (a - p.from) * p.vz;
      const dx = x - q.x - (a - q.from) * q.vx, dz = z - q.z - (a - q.from) * q.vz;
      const vx = p.vx - q.vx, vz = p.vz - q.vz;
      const t = Math.min(b - a, Math.max(0, -(dx * vx + dz * vz) / (vx * vx + vz * vz || 1)));
      const at = [x + t * p.vx, z + t * p.vz], d = Math.hypot(dx + t * vx, dz + t * vz);
      if (at[0] > -30.7 && at[0] < 21.2 && at[1] > -38 && at[1] < 36.6) m = Math.min(m, d);
      if (gap(at, paths[i][0]) < 6) n = Math.min(n, d);
    }
    tally.pairs++;
    tally.shortest = Math.min(m, tally.shortest);
    if (m < .4) tally.close++;
    if (n < .4) tally.beside++;
  }
}

async function checkWalks(day, visits, plain = false) {
  const name = 'K4', { stream, sheet, hour } = await visitors(name, day, plain);
  const seen = new Set(), tally = freshTally();
  for (let h = 0; h < 24; h++) {
    stream.files.delete(name + '/' + (h - 2));
    await hour(h);
    await hour(h + 1);
    const f = stream.files.get(name + '/' + h);
    if (!f) continue;
    const { P, W } = f;
    for (let i = 0; i < W.wk.length; i++) {
      const party = visits.get(P.id[W.ww[i]]);
      if (!party) continue;
      const it = { i, f, walk: true }, key = stream.key(it);
      if (seen.has(key)) continue;
      seen.add(key);
      const ka = W.wk[i] >> 1 & 3, kb = W.wk[i] >> 3 & 3;
      const t0 = stream.t0(it), t1 = stream.t1(it);
      const from = party.find(e => ka === END.area && W.wa[i] === e.area && Math.abs(e.t1 - t0) < 6);
      const to = party.find(e => kb === END.area && W.wb[i] === e.area && Math.abs(e.t0 - t1) < 6);
      if (!from && !to) continue;
      const who = stream.ids(it).map((row, k) => ({
        id: P.id[row], slot: k, sent: t0, q: 0, k, x: from?.assigned[k].x ?? NaN, z: from?.assigned[k].z ?? NaN
      }));
      const g = { it, sheet, who, segs: [], end: t1 };
      stream.T = t0;
      assert.ok(stream.walk(g, t0, from ? { at: { at: from.assigned } } : null));
      const seg = g.segs[0], target = from?.assigned ?? g.then?.at;
      assert.equal(!!seg.approach, !plain, 'The fitted approach should be used');
      assert.equal(who.length, target?.length);
      tally.wait += seg.wait.filter(Boolean).length;
      if (g.until > t1 + 30) tally.late += who.length;
      const paths = [];
      for (let j = 0; j < who.length; j++) {
        const p = [];
        for (let k = 0; k < seg.n; k++) {
          const ii = from ? k : seg.n - 1 - k, [x, z] = local(stream.place(seg, j, ii, []));
          if (Math.abs(x) > 48 || Math.abs(z) > 47) break;
          p.push([x, z, seg.Y[ii], stream.when(seg, j, ii)]);
        }
        assert.ok(p.length >= 2 && gap(p[0], local([target[j].x, target[j].z])) < .025);
        route(p, tally);
        paths.push(p);
      }
      if (paths.length > 1) companions(paths, !from, tally);
    }
  }
  return tally;
}


// Check every ordinary visiting party in the same square against the
// table and chair dimensions. Exercise independent placements for a
// longer visit as well as the first location after arrival.
async function otherVisitors(day) {
  const { stream, sheet, hour } = await visitors('K4', day);
  const seen = new Set(), seats = TABLES.flatMap(t => t.seats), games = blocks.slice(0, seats.length + TABLES.length);
  let area = -1, count = 0, hit = 0, tight = 0, fixed = 0;
  for (let h = 0; h < 24; h++) {
    await hour(h);
    const f = stream.files.get('K4/' + h);
    if (area < 0 && f?.S.squares?.size) area = f.S.sp[f.S.squares.keys().next().value];
  }
  assert.ok(area >= 0);
  for (const p of [...TABLES, ...seats]) {
    const [x, z] = at(p.x, p.z);
    assert.ok(sheet.net.unsuitable(x - sheet.x, z - sheet.z), 'Missing furniture exclusion');
  }
  for (const f of stream.files.values()) {
    const { S } = f;
    for (let i = 0; i < S.sp.length; i++) {
      if (S.sk[i] !== END.area || S.sp[i] !== area || S.squares?.has(i)) continue;
      const it = { i, f, walk: false }, key = stream.key(it);
      if (seen.has(key)) continue;
      seen.add(key);
      const n = stream.ids(it).length, a = S.st[i], b = a + S.sd[i];
      let base = null;
      for (let h = 0; h < Math.min(5, Math.ceil(S.sd[i] / 120)); h++) {
        const loc = stream.spot(sheet, it, h, base, a + 120 * h, b, n);
        if (!loc) continue;
        base ??= loc;
        for (const q of loc.at) {
          const u = q.seat ?? q, p = local([u.x, u.z]);
          count++;
          if (q.seat) fixed++;
          const bump = games.some(m => crosses(p, p, m));
          const close = seats.some(v => Math.hypot(v.x - p[0], v.z - p[1]) < .46);
          if (bump) hit++;
          if (close) tight++;
        }
      }
    }
  }
  assert.ok(seen.size && count && !hit && !tight, 'Ordinary visitors must leave the furniture clear');
  console.log(day, seen.size, 'ordinary parties,', count, 'positions,', fixed, 'fixed,', hit, 'furniture collisions,', tight, 'within 46 cm of a chair');
}

async function compareFloor() {
  const name = 'K4/net.bin', src = fs.readFileSync(path.join(dir, name)), dst = fs.readFileSync(path.join(here(name), name));
  const [a, b] = await Promise.all([again(src), again(dst)]);
  const get = p => p.find(o => o.name === 'decks').data;
  const q = get(a), r = get(b);
  const mask = r.noStand.array, axes = r.blocks.array;
  if (!dst.equals(src)) {
    assert.equal(axes.length, q.blocks.array.length + 5);
    assert.deepEqual(axes.subarray(0, -5), q.blocks.array);
    assert.deepEqual(mask.subarray(0, q.noStand.array.length), q.noStand.array);
    r.blocks = q.blocks;
    r.noStand = q.noStand;
    assert.ok(pack(b).equals(src), 'Change outside the standing mask');
  }
  console.log('standing mask', mask.length, 'bytes', axes.length / 5, 'blocks, file growth', dst.length - src.length);
}

await compareFloor();
for (const day of days) {
  await otherVisitors(day);
  await visits('K3', day);
  const people = await visits('K4', day);
  const before = await checkWalks(day, people, true), fitted = await checkWalks(day, people);
  for (const [label, q] of [['ordinary', before], ['fitted', fitted]]) console.log(day, label, q);
  for (const k of ['walks', 'pairs', 'wait']) assert.equal(fitted[k], before[k], k);
  assert.ok(fitted.walks && fitted.pairs && fitted.both > 0);
  assert.equal(fitted.hit, 0);
  assert.equal(fitted.drop, 0);
  assert.equal(fitted.garage, 0);
  assert.ok(fitted.shortest > .4 && fitted.beside === 0);
  assert.ok(fitted.late <= before.late);
}

if (args.fit) {
  const { boardFit } = await import('./board-fit.mjs');
  await boardFit(players);
}
