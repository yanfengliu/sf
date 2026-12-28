// Half past each hour, as in present.mjs. Keep the broad catchment for
// comparison. Separate the surveyed parts of the shore and the upper walk.
//   node tools/life/coast.mjs [--dir public/world/life] [--after <overlay>] [--days 179,190] [--fit] [--preflight]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args, ROOT, open, LIFE } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { high, beside } from '../bake/life/gate.mjs';
import { END, Net } from '../../src/world/life/net.js';
import { Stream } from '../../src/world/life/stream.js';
import { ACT, F } from '../../src/life/acts.js';
import { WAY } from '../../src/life/way.js';
import { Guests } from '../../src/life/guests.js';
import { shorePlaces } from '../../src/life/shore.js';
import { Paths } from '../../src/world/life/roads.js';
import { open as openTrips } from '../../src/world/life/trips.js';
import { hands } from '../lib/hand.mjs';
import { factsOf } from '../bake/ground/read.mjs';
import { grow } from '../../src/world/ground/grow.js';
import { Lay } from '../../src/world/ground/lay.js';
import { ground as grid } from '../bake/life/footways.mjs';
import { spots } from '../bake/life/spots.mjs';
import { boxOf, sheetsNear } from '../../src/world/sheets.js';

const dir = path.resolve(args.dir ?? 'public/world/life'), after = args.after && path.resolve(args.after);
const days = String(args.days ?? '179,190').split(',').map(Number);
const table = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/data/visitors.json'), 'utf8')).places;
const hours = Array.from({ length: 17 }, (_, k) => 6 + k);
const file = f => after && fs.existsSync(path.join(after, f)) ? path.join(after, f) : path.join(dir, f);
const read = f => unpack(fs.readFileSync(file(f)));
const sum = a => a.reduce((s, n) => s + n, 0);

// Approximate survey areas, in local metres. National Park Service,
// AC34 Spectator Sites, appendix D of the environmental assessment,
// printed pp. 74–75 and study maps on PDF pp. 93–94, 96–97 and 100
// (2011 counts, link and credit in tools/data/visitors.json). Use the
// local airfield, marsh, pier, beaches and Round House for alignment.
// Paths and overlooks have changed. Include a distance sensitivity check
// so attendance near the estimated boundaries is visible in the report.
const regions = [
  // East Beach, marsh walk, fields and cafe
  [
    [[-3680, -395], [-3575, -409], [-3350, -454], [-3155, -506], [-3037, -530], [-2990, -554], [-2990, -501], [-3171, -469], [-3322, -432], [-3555, -381], [-3674, -354]],
    [[-2990, -523], [-2960, -534], [-2890, -533], [-2800, -562], [-2625, -589], [-2620, -554], [-2830, -504], [-2945, -484], [-2990, -473]],
    [[-2989, -485], [-2934, -477], [-2907, -435], [-2929, -407], [-2962, -432]],
    [[-2768, -489], [-2650, -434], [-2752, -413]],
    [[-2678, -509], [-2655, -530], [-2635, -523], [-2658, -499]],
    [[-2775, -491], [-2663, -515], [-2661, -499], [-2724, -482], [-2810, -479], [-2902, -452], [-2910, -465]],
  ],
  // Airfield, west beach and promenade
  [
    [[-4331, -501], [-4318, -582], [-4242, -559], [-4270, -522], [-4168, -438], [-4132, -421], [-4098, -468], [-3932, -416], [-3840, -371], [-3680, -397], [-3673, -330], [-3622, -312], [-3585, -265], [-3578, -204], [-3638, -152], [-3915, -180], [-4063, -207], [-4220, -244], [-4304, -384]],
  ],
  // Picnic lawns, hut, beach and pier
  [
    [[-4524, -729], [-4507, -754], [-4484, -742], [-4467, -726], [-4514, -698]],
    [[-4503, -696], [-4467, -724], [-4411, -659], [-4458, -640]],
    [[-4452, -630], [-4420, -663], [-4391, -636], [-4359, -567], [-4381, -550], [-4398, -588]],
    [[-4380, -548], [-4351, -569], [-4330, -517], [-4379, -518]],
    [[-4465, -726], [-4403, -672], [-4387, -643], [-4340, -576], [-4352, -566], [-4393, -632], [-4413, -663]],
    [[-4505, -753], [-4451, -856], [-4395, -828], [-4402, -812], [-4452, -839], [-4498, -746]],
  ],
  // Upper viewing area
  [
    [[-4966, -731], [-4957, -736], [-4952, -735], [-4941, -723], [-4943, -719], [-4951, -724], [-4961, -720]],
  ],
  // Lower viewing area
  [
    [[-4933, -763], [-4932, -767], [-4920, -766], [-4913, -754], [-4915, -751], [-4924, -759]],
  ],
];
function distance(x, z, ring) {
  let odd = false, best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j], dx = c - a, dz = d - b;
    if (dx === 0 && dz === 0) continue;
    if ((b > z) !== (d > z) && x < a + dx * (z - b) / dz) odd = !odd;
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2);
  }
  return (odd ? -1 : 1) * Math.sqrt(best);
}

const sites = [
  { id: 'crissy', margin: 15, parts: regions.slice(0, 3), labels: ['east', 'west', 'picnic'] },
  { id: 'bridge-plaza', margin: 5, parts: regions.slice(3), labels: ['upper', 'lower'] },
  { id: 'bridge', labels: ['on foot', 'at the rail'] },
];
const numbers = () => new Array(hours.length).fill(0);
const line = (label, values) => console.log(label.padEnd(21) + values.map(v => String(v).padStart(5)).join(''));

async function sample(site, day, folk) {
  const p = table.find(p => p.id === site.id), sheets = new Map();
  for (const name of sheetsNear(p.x, p.z, p.reach + 60)) {
    const f = name + '/net.bin';
    if (fs.existsSync(file(f))) sheets.set(name, await read(f));
  }
  const total = numbers(), broad = numbers(), inner = numbers(), outer = numbers(), parts = site.labels.map(numbers);
  for (const [k, h] of hours.entries()) {
    const s = new Stream({ reach: p.reach + 80, most: 1e5 }), i = (h + 20) % 24, T = i * 3600 + 1800;
    s.addFolk(folk);
    for (const [name, net] of sheets) s.addNet(name, net);
    for (const name of sheets.keys()) {
      const f = name + '/' + day + '/' + i + '.bin';
      if (fs.existsSync(file(f))) s.addHour(name, i, await read(f));
    }
    s.jump(T, p.x, p.z);
    for (const q of s.near(p.x, p.z, p.reach, T)) {
      broad[k]++;
      if (site.id === 'bridge') {
        if (!Number.isFinite(high(q.x, q.z))) continue;
        const person = s.people.get(q.id), g = person.party;
        const height = s.mine(g, { ...person }, Math.max(T, g.t0))?.y;
        if (!Number.isFinite(height)) {
          outer[k]++;
          continue;
        }
        if (height <= 35) continue;
        total[k]++;
        parts[g.it.walk ? 0 : 1][k]++;
      } else {
        const d = site.parts.map(group => Math.min(...group.map(ring => distance(q.x, q.z, ring))));
        const nearest = Math.min(...d);
        if (nearest <= -site.margin) inner[k]++;
        if (nearest <= site.margin) outer[k]++;
        if (nearest > 0) continue;
        total[k]++;
        parts[d.indexOf(nearest)][k]++;
      }
    }
    assert.equal(parts.reduce((count, group) => count + group[k], 0), total[k]);
  }
  const want = p[day === 179 ? 'weekday' : 'saturday'], goal = hours.map(h => want.hours[h]);
  const ratio = a => (sum(a) / sum(goal)).toFixed(2);
  console.log(day, p.name, ratio(total) + '× survey table, ' + ratio(broad) + '× in the full circle');
  line('hour', hours);
  line('table', goal);
  line('in scope', total);
  if (site.margin) {
    console.log('  Moving edges by', site.margin, 'm gives', ratio(inner), 'to', ratio(outer), 'times the table');
  } else line('height unknown', outer);
  parts.forEach((counts, i) => line(site.labels[i], counts));
}

// The counter measures entries. A person at a railing is still on the
// bridge. Count time there separately from the walk, weighting a partial
// route by its share of the free walking time. Doors and scenic viewpoints
// by the toll plaza have their own time and their own ground.
async function entries(day, folk) {
  const people = new Set(), stream = new Stream({ reach: 4000, most: 1e5 });
  let walk = 0, stop = 0, links = 0;
  stream.addFolk(folk);
  for (const name of ['E2', 'E3']) {
    stream.addNet(name, await read(name + '/net.bin'));
    const { net, x, z } = stream.nets.get(name), deck = new Set(), seen = new Set();
    const onWalk = (u, v) => Number.isFinite(high(u + x, v + z));
    for (let e = 0; e < net.m; e++) {
      const [u, v, , , , h] = net.at(e, .5);
      if (h > 35 && onWalk(u, v)) deck.add(e);
    }
    links += deck.size;
    for (let hour = 0; hour < 24; hour++) {
      const rel = name + '/' + day + '/' + hour + '.bin';
      if (!fs.existsSync(file(rel))) continue;
      stream.addHour(name, hour, await read(rel));
      const key = name + '/' + hour, f = stream.files.get(key), { S, W, P } = f;
      for (let i = 0; i < S.sk.length; i++) {
        if (S.sk[i] !== END.area || !deck.has(net.ae[S.sp[i]])) continue;
        const k = net.afirst[S.sp[i]] * 2;
        if (!onWalk(net.cxz[k], net.cxz[k + 1])) continue;
        const it = { f, i, walk: false }, visit = stream.key(it);
        if (seen.has(visit)) continue;
        seen.add(visit);
        stop += S.sd[i] * stream.ids(it).length;
      }
      for (let i = 0; i < W.wk.length; i++) {
        const it = { f, i, walk: true }, visit = stream.key(it);
        if (seen.has(visit)) continue;
        seen.add(visit);
        const path = stream.way(it);
        if (!path) continue;
        let metres = 0, seconds = 0;
        for (const [e, a, b] of path) if (deck.has(e)) {
          metres += net.len[e] * Math.abs(b - a);
          seconds += net.time(e, a, b);
        }
        if (metres < 1) continue;
        const rows = stream.ids(it);
        for (const row of rows) people.add(P.id[row]);
        assert.ok(it.free > 0);
        walk += Math.min(1, seconds / it.free) * (stream.t1(it) - stream.t0(it)) * rows.length;
      }
      stream.files.delete(key);
    }
  }
  assert.ok(links && people.size && walk && stop, 'Missing bridge walk or stops');
  const expected = table.find(p => p.id === 'bridge')[day === 179 ? 'weekday' : 'saturday'];
  console.log(day, links, 'bridge links,', people.size, 'distinct walkers, table', expected.day, 'range', expected.dayRange);
  console.log('  Person-hours walking and stopped', Math.round(walk / 3600), Math.round(stop / 3600),
    'minutes per walker', ((walk + stop) / people.size / 60).toFixed(1));
}


// Cycles use a separate travel file and move at a different pace. Count
// each bike trip once per location. A trip may pass several parts of the
// shore. Nearby streets lie in the broad circle around Crissy Field.
async function cycles(day) {
  const R = new Paths(await read('roads.bin')), mask = new Map();
  const circle = table.find(p => p.id === 'crissy');
  const [x0, z0] = beside(0, 0), [x1, z1] = beside(1, 0), ux = x1 - x0, uz = z1 - z0;
  const along = (x, z) => (x - x0) * ux + (z - z0) * uz;
  const group = l => {
    if (mask.has(l)) return mask.get(l);
    let bits = 0;
    const [mx, mz] = R.point(l, R.len[l >> 1] / 2), margin = R.len[l >> 1] / 2 + 25;
    if (Math.hypot(mx - circle.x, mz - circle.z) < circle.reach + margin ||
        Math.hypot(mx - x0, mz - z0) < 25 + margin) {
      const p = R.lane(l, 0);
      for (let j = 1; j < p.n; j++) {
        const a = p.x[j - 1], b = p.z[j - 1], dx = p.x[j] - a, dz = p.z[j] - b;
        const u = Math.max(0, Math.min(1, ((circle.x - a) * dx + (circle.z - b) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(a + u * dx - circle.x, b + u * dz - circle.z) <= circle.reach) bits |= 32;
        if (Math.min(a, a + dx) > -2600 || Math.max(a, a + dx) < -5300 ||
            Math.min(b, b + dz) > -80 || Math.max(b, b + dz) < -1510) continue;
        const n = Math.max(1, Math.ceil(Math.hypot(dx, dz)));
        for (let k = 0; k <= n; k++) {
          const x = a + dx * k / n, z = b + dz * k / n;
          if (Math.abs(along(x, z)) <= 10 && Math.hypot(x - x0, z - z0) < 25) {
            const side = -(x - x0) * uz + (z - z0) * ux;
            bits |= side < 0 ? 16 : 8;
          }
          for (let m = 0; m < 3; m++) {
            if (!(bits & 1 << m) && regions[m].some(ring => distance(x, z, ring) <= 0)) bits |= 1 << m;
          }
        }
      }
    }
    mask.set(l, bits);
    return bits;
  };
  const counts = [0, 0, 0, 0, 0], seen = new Set();
  let total = 0, shore = 0, bridge = 0, broad = 0;
  const links = new Uint16Array(256);
  for (let k = 0; k < 72; k++) {
    const item = (await read('drives/' + day + '/' + k + '.bin')).find(it => it.name === 'bikes');
    if (!item) continue;
    assert.equal(item.stamp, R.stamp);
    const d = openTrips(item, R);
    let c = 0;
    for (let i = 0; i < d.de.length; i++) {
      total++;
      const n = R.read(d.de[i], d.dc, c, c + d.dn[i], links, 0);
      c += d.dn[i];
      let bits = 0;
      for (let j = 0; j < n; j++) bits |= group(links[j]);
      if (bits & 7) { shore++; seen.add(d.dw[i]); }
      if (bits & 24) bridge++;
      if (bits & 32) broad++;
      for (let j = 0; j < counts.length; j++) if (bits & 1 << j) counts[j]++;
    }
    assert.equal(c, d.dc.length);
  }
  assert.ok(total > 0);
  console.log(day, total, 'bike trips citywide,', broad, 'in the Crissy circle,', shore, 'on the surveyed shore by', seen.size,
    'riders, east/west/picnic', counts.slice(0, 3), bridge, 'at the south tower, east/west of centre', counts.slice(3));
}

// Count planned arrivals once. A return to rest, a hired bicycle and a
// photo stop at a second viewpoint do not count as more plaza visits.
async function plans(day, life) {
  life.customs?.open(day);
  const guests = new Guests(life, day), at = guests.at, { field, views } = at.coast;
  assert.ok(field.every(l => l >= 0) && views.every(l => l >= 0));
  assert.equal(at.coast.plaza, at.bridge);
  const places = [at.bridge, ...at.onto, ...views, ...field];
  const samples = places.map(() => new Uint16Array(24 * 60));
  let arrived = 0, back = 0, bikes = 0, foot = 0;
  for (let j = 0; j < guests.list.length; j++) {
    const p = guests.list[j];
    if (p.kind === 'driver' || p.custom || (p.call && p.call !== 'air') || p.pass) continue;
    const { steps } = guests.plan(j), n = p.who.length;
    let here = false, out = false;
    for (const it of steps[0]) {
      const k = places.indexOf(it.loc), act = ACT[it.what];
      if (k < 0) continue;
      for (let m = Math.floor(it.t / 60); m < it.t / 60 + it.dur && m < 1440; m++) samples[k][m] += n;
      if (it.loc === at.bridge) {
        if (act === 'photo') { arrived += n; here = true; }
        else if (act === 'bench') { back += n; here = out = false; }
        if (it.flags & F.BIKE) bikes += n;
      }
      if (!at.onto.includes(it.loc)) continue;
      assert.ok(here && !(it.flags & F.CAR), 'Bridge photo without a walk from the plaza');
      assert.ok(guests.open(it.loc, it.t, it.dur), 'Outside bridge hours');
      if (!out) foot += n;
      out = true;
    }
    assert.ok(!out, 'No return from the bridge');
  }
  console.log(day, 'plans', arrived, 'plaza photo arrivals,', back, 'returns,', bikes, 'with a hired bike,', foot, 'out onto the walk');
  console.log('  Peak people by minute, plaza, fort, tower, middle, upper and lower', samples.slice(0, 6).map(a => Math.max(...a)));
  console.log('  Peak by minute at the airfield, lawns, piers and beaches', samples.slice(6).map(a => Math.max(...a)));
}

async function fit(life) {
  const { W } = life, at = shorePlaces(W);
  const wanted = new Set([at.plaza, ...at.views, ...at.field]);
  for (const sheet of ['E3', 'F3', 'G3']) {
    const n = new Net(await read(sheet + '/net.bin')), [cx, cz] = n.mid;
    const [{ data }] = await unpack(fs.readFileSync(path.join(LIFE, 'stage', sheet + '.bin')));
    const box = boxOf(sheet), source = await factsOf(sheet, path.join(ROOT, 'public/world/sheets'));
    const { lay } = grow(source, box, (await hands()).of(sheet));
    const ground = new Lay(lay.P, lay.I, lay.K, box);
    const g = await grid(sheet), access = await spots(sheet, g, W);
    g.height = (x, z) => ground.at(x, z);
    let worst = 0, steep = 0, count = 0;
    for (const [a, key] of data.akey.array.entries()) {
      if (!wanted.delete(key)) continue;
      const e = n.ae[a], own = n.part[e], allowed = k => n.part[k] === own &&
        n.kind[k] !== WAY.SIGNAL && n.kind[k] !== WAY.MARKED && n.kind[k] !== WAY.PLAIN;
      assert.ok(n.afirst[a + 1] - n.afirst[a] > 40);
      for (let j = n.afirst[a]; j < n.afirst[a + 1]; j++) {
        const x = n.cxz[2 * j], z = n.cxz[2 * j + 1], u = cx + x, v = cz + z;
        const near = n.near(x, z, 60, allowed);
        assert.ok(near, sheet + ' place without a footway');
        const p = n.at(near[0], near[1]), start = cx + p[0], end = cz + p[1];
        const d = Math.hypot(start - u, end - v), steps = Math.max(1, Math.ceil(d / .2));
        assert.ok(access.clear(start, end, u, v), sheet + ' blocked path to a visitor');
        let h = ground.at(start, end);
        for (let k = 1; k <= steps; k++) {
          const X = start + (u - start) * k / steps, Z = end + (v - end) * k / steps;
          assert.ok(g.room(X, Z) >= .24);
          const y = ground.at(X, Z);
          worst = Math.max(worst, Math.abs(y - h));
          h = y;
        }
        const grade = Math.hypot(ground.at(u + .35, v) - ground.at(u - .35, v),
          ground.at(u, v + .35) - ground.at(u, v - .35)) / .7;
        steep = Math.max(steep, grade);
        count++;
      }
    }
    console.log(sheet, count, 'standing points, maximum 20 cm step', worst.toFixed(3), 'm, local grade', steep.toFixed(3));
    assert.ok(count > 0 && worst < .18 && steep < .19);
  }
  assert.equal(wanted.size, 0);

  // On the bridge the outside rail is 13.4 m from the centre. At the
  // tower it turns around the pier at 21.3 m with returns at ±10.94 m.
  const n = new Net(await read('E2/net.bin'));
  const [x0, z0] = beside(0, 0), [x1, z1] = beside(1, 0), dx = x1 - x0, dz = z1 - z0;
  const groups = [[], [], []];
  for (let a = 0; a < n.areas; a++) {
    if (!(n.at(n.ae[a], .5)[5] > 35)) continue;
    for (let j = n.afirst[a]; j < n.afirst[a + 1]; j++) {
      const x = n.mid[0] + n.cxz[2 * j], z = n.mid[1] + n.cxz[2 * j + 1];
      const s = (x - x0) * dx + (z - z0) * dz, t = (z - z0) * dx - (x - x0) * dz;
      assert.ok(high(x, z) > 35);
      if (Math.abs(s) < 12) assert.ok(Math.abs(s) <= 10.5 && t > 20 && t <= 20.9);
      else assert.ok(t > 12.7 && t <= 13.01);
      const list = groups[s < -12 ? 0 : s < 12 ? 1 : 2];
      for (const [u, v] of list) assert.ok(Math.hypot(x - u, z - v) > .61);
      list.push([x, z]);
    }
  }
  assert.ok(groups.every(g => g.length));
  console.log('  Fort, tower and middle rail positions', groups.map(g => g.length));
}

if (args.fit || args.preflight) {
  const life = await open(1);
  await fit(life);
  if (args.preflight) for (const day of days) await plans(day, life);
}
if (!args.preflight) for (const day of days) {
  assert.ok(day === 179 || day === 190);
  const folk = await read('folk/' + day + '.bin');
  for (const site of sites) await sample(site, day, folk);
  await entries(day, folk);
  await cycles(day);
}
