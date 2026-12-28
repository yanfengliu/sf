// node tools/heavy.mjs bake --as buildings --gb 5 -- node tools/bake/houses/check-approaches.mjs
// Check the steepest entrances against the actual street triangles of
// the loaded world. Work in each leaf's axes, with no address list or
// persistent house numbers. Nothing is baked or written by this check.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { factsOf } from '../ground/read.mjs';
import { houseSections } from '../ground/sections.mjs';
import { doorReach } from './reach.mjs';
import { centre, recordOf, sampler } from '../../../src/world/town/record.js';
import { knownAt } from '../../../src/world/buildings/known.js';
import { build } from '../../../src/world/buildings/house.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { openShops } from '../../../src/world/buildings/shops.js';
import { doorsOf } from '../../../src/world/buildings/doors.js';
import { RISER, TREAD } from '../../../src/world/buildings/fronts.js';
import { place } from '../../../src/world/interiors/stock.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { rooms, unseen, misfit } from '../../../src/world/interiors/cell.js';
import { ways, Ways } from '../../../src/world/interiors/ways.js';
import { porches } from '../../../src/world/interiors/porch.js';
import { Walker } from '../../../src/world/interiors/enter.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { grow } from '../../../src/world/ground/grow.js';
import { marsh } from '../../../src/world/ponds/belts.js';
import { ponds } from '../../../src/world/ponds/list.js';

const read = name => unpack(fs.readFileSync(path.join(OUT, name + '.bin')));
const [land] = await read('land'), surface = sampler({ ...land, a: land.data.city.array });
const shops = openShops(await read('shops')), lakes = ponds(await read('ponds')), hand = await hands({ disk: true });
const sites = new Map(), hits = new Set();
for await (const { table, south } of houseSections()) {
  for (let i = 0; i < table.n; i++) {
    const at = centre(table, i), spec = knownAt(...at)?.set?.approach;
    if (!spec) continue;
    assert(!hits.has(spec), 'More than one outline matched a single entrance');
    hits.add(spec);
    const id = i + table.from, r = recordOf(table, id, surface), tenants = (south ? shops.south : shops.city).get(id);
    if (tenants) r.shops = tenants;
    const list = openings(r), leaves = doorsOf(r, list);
    assert.equal(leaves.length, 1);
    const [d] = leaves, x = (d.a[0] + d.b[0]) / 2, z = (d.a[1] + d.b[1]) / 2, y = d.y0;
    const sheet = sheetAt(x, z), rows = sites.get(sheet) ?? [];
    sites.set(sheet, rows);
    // Before the adjustment, the same seed drew this many openings in
    // this order. Only the shifted door and the light above it may move.
    const base = { ...r, o2: { ...r.o2, approach: undefined } }, old = openings(base);
    assert.equal(old.length, list.length);
    assert.equal(d.no, doorsOf(base, old)[0].no);
    for (const [j, w] of old.entries()) {
      assert.equal(w.kind, list[j].kind);
      if (!(spec.side && (j === d.no || w.over))) {
        for (const key of ['a', 'b', 'n', 'y0', 'y1']) assert.deepEqual(list[j][key], w[key]);
      }
    }
    let facts;
    if (!south) {
      const [{ list }] = await read('interiors/' + sheetAt(...at));
      facts = new Map(list.map(([x, z, record]) => [place(x, z), record])).get(place(...at));
    }
    const L = layout(r, list, facts), W = new Ways(ways(L)), gate = W.gates[0];
    assert(!misfit(unseen(L, list)) && rooms(L).length && gate);
    assert.equal(L.P.doors[gate.door].swing?.i, d.no, 'Interior must use the visible leaf');
    const homes = new Set(L.P.homes.map(h => h.id));
    for (const h of layout(base, old, facts).P.homes) assert(homes.has(h.id), 'Missing unit ' + h.id);
    W.porch = porches(r, W.gates, W.frame, r.y);
    rows.push({ r, W, d, x, z, y, depth: doorReach(r, list[d.no]), spec });
  }
}
assert.equal(hits.size, 18);

// Project the near triangles into the plane of the road. On a return
// flight the slab above the visitor is the ceiling, not the next tread.
function probe({ pos: P, nor: N, idx: I }, { x, y, z, d: { n: [u, v] } }) {
  const axis = i => {
    const a = P[i * 3] - x, b = P[i * 3 + 2] - z;
    return [a * u + b * v, b * u - a * v, P[i * 3 + 1] - y];
  };
  const tris = [];
  for (let k = 0; k < I.length; k += 3) {
    const [a, b, c] = axis(I[k]), [p, q, h] = axis(I[k + 1]), [j, l, H] = axis(I[k + 2]);
    if (Math.min(a, p, j) > 7 || Math.max(a, p, j) < 0 || Math.min(b, q, l) > 2 || Math.max(b, q, l) < -2) continue;
    const m = p - a, n = q - b, f = j - a, g = l - b, area = m * g - f * n;
    if (Math.abs(area) > 1e-8) tris.push({ a, b, c, m, n, f, g, area, h, H, normal: N[I[k] * 4 + 1] });
  }
  return (s, t, foot, ground) => {
    let top = ground, head = Infinity;
    for (const { a, b, c, m, n, f, g, area, h, H, normal } of tris) {
      const i = ((s - a) * g - (t - b) * f) / area, j = ((t - b) * m - (s - a) * n) / area;
      if (i < -1e-5 || j < -1e-5 || i + j > 1.00001) continue;
      const height = c + i * (h - c) + j * (H - c);
      if (normal > 30 && height <= foot + 0.32) top = Math.max(top, height);
      if (normal < -10 && height > foot + 0.25) head = Math.min(head, height);
    }
    return [top, head];
  };
}

// Metres out from the leaf, then to its right. Each neighbouring
// track follows the same turns, including the one under the upper slab.
function track({ spec: p, depth: d }, offset, back) {
  const x = p.turn * (p.corner ? 0.95 : 1.05);
  const a = d + (p.corner ? 0.39 : 0.454), b = d + (p.corner ? 2.47 : 2.663);
  const end = p.bridge ?? (p.landing ?? 1.15) + Math.ceil((p.flight ?? p.drop) / RISER - 0.01) * (p.tread ?? TREAD);
  const path = p.turn ? [[0.08, 0], [a, 0], [a, x], [b, x], [b, 0], [a, 0], [a, -x], [d + 3.506, -x]] : [[0.08, 0], [d + end + 0.35, 0]];
  const points = path.map(([s, t], j) => {
    const [l, near] = path[j - 1] ?? path[j], [r, far] = path[j + 1] ?? path[j];
    return [s - offset * Math.sign(far - near), t + offset * Math.sign(r - l)];
  });
  return back ? points.reverse() : points;
}

let rise = 0, clearance = Infinity, runs = 0, insideFlights = 0;
function test(site, ground) {
  const { r, W, x, z, y, depth, d: { n: [u, v] } } = site;
  const at = (s, t) => [x + s * u - t * v, z + s * v + t * u];
  const h = { ways: W, y: r.y }, span = Math.max(...r.ring.map(([x, z]) => Math.hypot(x, z)));
  const stock = { ball: () => [r.o[0], r.y, r.o[1], span] };
  const walker = new Walker({ groundAt: (x, z) => ground.at(x, z) ?? -1e3 }, {
    guests: new Set(), houses: new Map([[0, h]]), stock,
  });
  walker.street(h);
  // Walk right through the gateway. In this short strip the interior
  // floor map, not the bare street, supplies the height of the sill.
  const gate = W.gates[0], [a, b] = gate.at, [U, V] = gate.n;
  let here = { x: a - U * (gate.reach + 0.25), z: b - V * (gate.reach + 0.25), y: gate.y };
  for (const d of [0.45, -gate.reach - 0.25]) {
    const X = a + U * d, Z = b + V * d;
    here = W.walk(here.x, here.z, here.y, X, Z, 0.24);
    assert(Math.hypot(here.x - X, here.z - Z) < 0.03, 'Blocked sill near ' + [x, z]);
  }
  if (site.spec.hallDepth) {
    // Before the first stair or a turn into the living rooms, leave
    // an extra frame of walking room. Then try the way out.
    const depth = site.spec.hallDepth + 0.15;
    const go = (from, t) => W.walk(from.x, from.z, from.y, a + U * t, b + V * t, 0.24);
    const inside = go(go(here, 0.45), depth);
    assert.equal(inside.room, gate.room);
    assert(Math.abs(inside.y - gate.y) < 0.01);
    if (go(inside, 1.5).y > gate.y + 0.15) insideFlights++;
    const c = { tyaw: Math.atan2(u, v) };
    Object.assign(walker, { h, x: inside.x, z: inside.z, feet: inside.y });
    walker.faceHall(c, site.d);
    const [X, Z] = W.toWorld(inside.x, inside.z);
    const target = W.toPlan(X - Math.sin(c.tyaw), Z - Math.cos(c.tyaw));
    const q = W.walk(inside.x, inside.z, inside.y, ...target);
    assert(Math.hypot(q.x - inside.x, q.z - inside.z) > 0.5, 'No view into the hall');
    walker.h = null;
    const out = go(inside, -gate.reach - 0.25);
    assert(Math.hypot(out.x - here.x, out.z - here.z) < 0.03, 'Blocked return from the vestibule');
  }
  function check(offset, back, surface) {
    runs++;
    const path = track(site, offset, back);
    let foot = back ? ground.at(...at(...path[0])) - y : 0;
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1], [c, d] = path[j], n = Math.ceil(Math.hypot(c - a, d - b) / 0.01);
      for (let i = 0; i <= n; i++) {
        const s = a + (c - a) * i / n, t = b + (d - b) * i / n, [X, Z] = at(s, t);
        let next;
        if (surface) {
          // In distant views the opening is a painted recess. Check
          // the exterior from its wall line, the visitor from the leaf.
          if (j === 1 && s < depth + 0.06) continue;
          const [top, head] = surface(s, t, foot, (ground.at(X, Z) ?? -1e3) - y);
          next = top;
          clearance = Math.min(clearance, head - top);
          assert(head - top >= 2.0, 'Ceiling ' + (head - top) + ' at ' + [X, Z]);
        } else {
          // The flight must come into range before its first step.
          walker.tied = { foot: foot + y };
          walker.near({ x: X, z: Z });
          next = walker.floor(X, Z, foot + y) - y;
        }
        rise = Math.max(rise, Math.abs(next - foot));
        assert(Math.abs(next - foot) <= 0.21, 'Step ' + (next - foot) + ' at ' + [X, Z]);
        foot = next;
      }
    }
  }
  for (const lod of [0, 1, 2]) {
    const surface = probe(build(r, lod), site);
    for (const offset of [-0.3, -0.15, 0, 0.15, 0.3]) check(offset, false, surface);
  }
  for (const back of [false, true]) for (const offset of [-0.25, 0, 0.25]) check(offset, back);
}

for (const [sheet, rows] of sites) {
  const box = boxOf(sheet), [{ data }] = await read('sheets/' + sheet + '/yard');
  const yard = Object.fromEntries(Object.entries(data).map(([key, field]) => [key, field.array]));
  const { lay } = grow(await factsOf(sheet), box, hand.of(sheet), marsh(yard, box, lakes));
  const ground = new Lay(lay.P, lay.I, lay.K, box);
  for (const row of rows) test(row, ground);
}
assert(insideFlights >= 2, 'Missing the two short halls before an indoor flight');
console.log(hits.size, 'entrances,', runs, 'tracks, highest step', rise.toFixed(3), 'm, lowest ceiling', clearance.toFixed(3), 'm');
