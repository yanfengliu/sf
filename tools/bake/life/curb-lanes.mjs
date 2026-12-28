// On two-way streets an entire row of angled cars can project into one lane by a few
// centimetres. First try shifting both lanes together, keeping the same separation, lane
// counts and turn order. Skip marked bicycle lanes, transit routes, narrow streets and decks.
import { factsOf } from '../ground/read.mjs';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { PLACE } from '../../../src/world/ground/facts.js';
import { clearance, corridors, gap } from './traffic-geometry.mjs';

function pieces(R, usage, l) {
  const list = [];
  for (const i of [l, l + 1]) {
    const p = R.lane(i, 0), w = Math.max(1.025, usage.width[i * 8] / 2000), u = Math.max(w, usage.broad[i * 8] / 2000);
    for (let k = 1; k < p.n; k++) {
      const x = p.x[k - 1], z = p.z[k - 1], a = p.x[k] - x, b = p.z[k] - z, n = Math.hypot(a, b);
      if (n > .001) list.push({ x: x + a / 2, z: z + b / 2, l: n / 2, dx: a / n, dz: b / n, w, u, index: i });
    }
  }
  return list;
}

function score(list, near, turn, usage) {
  const cars = new Set(), wide = new Set(), touches = new Set();
  for (const p of list) for (const q of near) {
    const d = gap(p, q);
    if (d < .035) {
      touches.add(q.i);
      if (d < 0 && turn[q.i] < 100 && usage.trips[p.index * 8]) cars.add(q.i);
    }
    if (d < .33 && gap({ ...p, w: p.u }, q) < 0) wide.add(q.i);
  }
  return { cars, wide, touches };
}

function move(R, l, cm) {
  const e = (l >> 1) * 3;
  R.eo[e] += cm;
  R.eo[e + 1] -= cm;
  R.pieces.delete(l * 8);
  R.pieces.delete((l + 1) * 8);
}

function onRoad(p, lay) {
  const n = Math.max(1, Math.ceil(p.l * 2 / .8));
  for (let i = 0; i <= n; i++) {
    const t = (i * 2 / n - 1) * p.l;
    for (const u of [-p.w, 0, p.w]) {
      const x = p.x + t * p.dx - u * p.dz, z = p.z + t * p.dz + u * p.dx;
      if (lay.kind(x, z) !== PLACE.ROAD) return false;
    }
  }
  return true;
}

export async function balance({ roads, usage, parked, cars, turn, stops, rails, hand }) {
  const [R, B] = roads, U = usage[0], shape = corridors(roads, usage), hits = new Map();
  for (const car of cars) {
    if (turn[car.i] >= 100) continue;
    for (const lane of shape.near(car.x, car.z)) {
      if (!lane.trips || lane.kind || lane.deck || gap(car, lane) >= 0) continue;
      const a = lane.link & ~1;
      if (R.rank(a) < 4 || R.rank(a) > 6 || R.narrow(a) || R.lanes(a) !== 1 || R.lanes(a + 1) !== 1) continue;
      if (stops.routes.has(a) || stops.routes.has(a + 1) || B.bl[a >> 3] >> (a & 7) & 3) continue;
      if (!hits.has(a)) hits.set(a, new Set());
      hits.get(a).add(car);
    }
  }
  const choices = new Map(), results = [];
  for (const [l, row] of hits) {
    if (row.size < 3) continue;
    const points = pieces(R, U, l), near = new Set(), sheet = sheetAt(...R.point(l, R.len[l >> 1] / 2));
    let stop = false;
    for (const p of points) {
      const n = Math.ceil(p.l);
      for (let k = -n; k <= n; k++) {
        const x = p.x + p.dx * p.l * k / n, z = p.z + p.dz * p.l * k / n;
        if (sheetAt(x, z) !== sheet || rails.near(x, z) < 4.5) { stop = true; break; }
        for (const q of parked.near(x, z)) near.add(q);
      }
      if (stop) break;
    }
    if (stop || !sheet) continue;
    const before = score(points, near, turn, U), tries = [];
    for (let shift = -50; shift <= 50; shift += 5) {
      if (!shift) continue;
      // A cyclist who can already pass in the available space must keep that room.
      const bikesOK = i => {
        if (!U.trips[i * 8] || !usage[1].trips[i * 8]) return true;
        const space = B.off(i) - R.off(i, 0), now = space + (i === l ? -shift : shift) / 100;
        return now >= Math.min(0, space) - .001 && !(space >= 1.72 && now < 1.72);
      };
      if (!bikesOK(l) || !bikesOK(l + 1)) continue;
      move(R, l, shift);
      const list = pieces(R, U, l);
      move(R, l, -shift);
      const q = score(list, near, turn, U);
      if (['touches', 'wide', 'cars'].some(key => [...q[key]].some(i => !before[key].has(i)))) continue;
      const gain = before.cars.size - q.cars.size;
      if (gain < 3) continue;
      const value = gain * 100 + Math.min(10, before.wide.size - q.wide.size) - Math.abs(shift) * .04;
      tries.push({ ...q, list, value, shift });
    }
    if (!tries.length) continue;
    tries.sort((a, b) => b.value - a.value);
    if (!choices.has(sheet)) choices.set(sheet, []);
    choices.get(sheet).push({ l, tries, near, points, before });
  }
  for (const [sheet, groups] of choices) {
    const D = await factsOf(sheet), box = boxOf(sheet), g = grow(D, box, hand.of(sheet));
    const lay = new Lay(g.lay.P, g.lay.I, g.lay.K, box);
    for (const { l, tries, near, points, before } of groups) {
      const best = tries.find(t => t.list.every(p => onRoad(p, lay)));
      if (!best) continue;
      const saved = new Set();
      for (const p of points) for (const q of near) {
        if (before.cars.has(q.i) && !best.cars.has(q.i) && gap(q, p) < 0 && clearance(q, p, lay) < .65) saved.add(q.i);
      }
      if (saved.size < 3) continue;
      const e = (l >> 1) * 3, old = [R.eo[e], R.eo[e + 1]];
      move(R, l, best.shift);
      results.push({
        sheet, l, before: old, shift: best.shift, contacts: before.cars.size, gain: saved.size,
        trucks: before.wide.size - best.wide.size, each: R.off(l, 0) + R.off(l + 1, 0)
      });
    }
  }
  return results;
}
