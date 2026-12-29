// node tools/heavy.mjs bake --as buildings --gb 5 -- node tools/bake/houses/check-approaches.mjs
// Check the steepest entrances against the actual street triangles of
// the loaded world. Work in each leaf's axes, with no address list or
// persistent house numbers. Nothing is baked or written by this check.
import { Ray, Vector3 } from 'three';
import { Pen } from '../../../src/world/interiors/pen.js';
import { finish } from '../../../src/world/interiors/looks.js';
import { shell } from '../../../src/world/interiors/solids.js';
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
import { doorsOf, leavesOf } from '../../../src/world/buildings/doors.js';
import { RISER, TREAD } from '../../../src/world/buildings/fronts.js';
import { place } from '../../../src/world/interiors/stock.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { spotOf } from '../../../src/world/interiors/sights.js';
import { rooms, unseen, misfit, place as worldAt } from '../../../src/world/interiors/cell.js';
import { BODY, ways, Ways } from '../../../src/world/interiors/ways.js';
import { porches } from '../../../src/world/interiors/porch.js';
import { between } from '../../../src/world/interiors/stoop.js';
import { Walker } from '../../../src/world/interiors/enter.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { grow } from '../../../src/world/ground/grow.js';
import { marsh } from '../../../src/world/ponds/belts.js';
import { ponds } from '../../../src/world/ponds/list.js';

// Add --entries to replay just the three small entry examples.
const notchOnly = process.argv.includes('--notch-entry'); // entrance beside a windowed return
const setbackOnly = process.argv.includes('--setback-entry'); // porch under a lower section of roof
const cornerOnly = process.argv.includes('--corner-entry'); // narrow opening on a diagonal frontage
const roofsOnly = process.argv.includes('--roof-entries'); // just the six low roof cells
const entriesOnly = process.argv.includes('--entries');
const read = name => unpack(fs.readFileSync(path.join(OUT, name + '.bin')));
const [land] = await read('land'), surface = sampler({ ...land, a: land.data.city.array });
const shops = openShops(await read('shops')), lakes = ponds(await read('ponds')), hand = await hands({ disk: true });
const sites = new Map(), hits = new Set();
// One landing on a cross slope, one turn past a basement window,
// and an angled corner where the guessed gate led into the wall.
const walks = new Set(roofsOnly || cornerOnly || setbackOnly || notchOnly ? [] : [place(-1894.75, 9929), place(-1571.5, 9891.75), place(-1459, 10175.75)]);
let tested = 0;
for await (const { table, south } of houseSections()) {
  for (let i = 0; i < table.n; i++) {
    const at = centre(table, i), set = knownAt(...at)?.set, roof = set?.tops?.clearance;
    if (roofsOnly && !roof) continue;
    const spec = set?.approach ?? (roof && set.tops);
    if (cornerOnly && !spec?.along) continue;
    if (setbackOnly && !spec?.setback) continue;
    if (notchOnly && !spec?.slide) continue;
    const visit = walks.delete(place(...at));
    if (!visit && (entriesOnly || !spec)) continue;
    tested++;
    if (spec) {
      assert(!hits.has(spec), 'More than one outline matched a single entrance');
      hits.add(spec);
    }
    const id = i + table.from, r = recordOf(table, id, surface), tenants = (south ? shops.south : shops.city).get(id);
    if (tenants) r.shops = tenants;
    const list = openings(r), leaves = doorsOf(r, list);
    const entries = spec?.alley ? leaves.filter(d => d.kind !== 'shop') : leaves;
    assert.equal(entries.length, spec?.twin ? 2 : 1);
    // Before the adjustment, the same seed drew this many openings in
    // this order. Only the shifted door and the light above it may move.
    const base = { ...r, o2: { ...r.o2, approach: undefined, clerestory: undefined } }, old = openings(base);
    const high = r.o2?.clerestory;
    assert.equal(old.length + (high?.at.length ?? 0), list.length);
    if (high) {
      const prior = openings({ ...r, o2: { ...r.o2, clerestory: undefined } });
      assert.deepEqual(list.slice(0, old.length), prior);
      for (const w of list.slice(old.length)) {
        assert(w.kind === 'window' && w.ribbed && Math.abs(w.w - 0.9) < 1e-6 && Math.abs(w.y1 - w.y0 - 0.70) < 1e-6);
      }
    }
    assert.deepEqual(leaves.map(d => d.no), doorsOf(base, old).map(d => d.no));
    // The opening in a windowed bay moves between existing panes.
    // Check every width, position and sill separately on this frontage.
    const turn = !!spec?.rightHinge, crossing = spec?.slide > 6 && old.filter(w => w.kind === 'garage').length === 2;
    const bay = !!(spec?.slide && spec.entryDepth && !turn);
    for (const [j, w] of old.entries()) {
      assert.equal(w.kind, list[j].kind);
      if ((spec?.entryDepth || spec?.slide || spec?.along) && (j === entries[0].no || w.over)) {
        // A shorter reveal moves the opening out along its normal.
        // On a diagonal frontage it must also move along the wall.
        assert.deepEqual(list[j].n, w.n);
        for (const key of ['y0', 'y1']) {
          const drop = turn ? 0.0295 : crossing ? 0.2485 : bay ? 0.0434 : 0;
          if (drop) assert(Math.abs(list[j][key] - w[key] + drop) < 0.0002, 'Keep the transom and leaf together above the landing');
          else assert.equal(list[j][key], w[key]);
        }
        if (spec.along || spec.slide) assert(Math.abs(list[j].w - w.w) < 1e-9); else assert.equal(list[j].w, w.w);
        const shift = spec.entryDepth ? doorReach(r, old[entries[0].no]) - spec.entryDepth : 0;
        for (const end of ['a', 'b']) for (const k of [0, 1]) {
          // The inward corner moves towards the garage. The paired
          // outward door at a different corner moves away from it.
          const delta = spec.slide ?? (spec.along ? (spec.outward ? 0.385 : -0.857) : 0);
          const along = delta * (w.b[k] - w.a[k]) / w.w;
          assert(Math.abs(list[j][end][k] - w[end][k] - shift * w.n[k] - along) < 0.001);
        }
      } else if (crossing && (j >= 3 && j <= 6 || j >= 11 && j <= 14)) {
        const p = list[j], offset = j <= 6 ? 1.60 + (j - 3) * 0.1 : 1.7032;
        assert.equal(p.kind, 'window');
        assert.deepEqual(p.n, w.n);
        assert.equal(p.y1, w.y1);
        if (j <= 6) assert(p.y0 >= w.y0 && p.y0 - w.y0 < 0.08);
        else assert.equal(p.y0, w.y0);
        assert(Math.abs(p.w - w.w) < 1e-6);
        for (const end of ['a', 'b']) for (const k of [0, 1]) {
          assert(Math.abs(p[end][k] - w[end][k] + offset * (w.b[k] - w.a[k]) / w.w) < 0.001);
        }
      } else if (bay && j < 5) {
        const p = list[j], offset = [1.8729, 1.3049, 0.7368, 0.1688, -0.18][j];
        assert.equal(p.kind, 'window');
        for (const key of ['n', 'y0', 'y1']) assert.deepEqual(p[key], w[key]);
        for (const end of ['a', 'b']) for (const k of [0, 1]) {
          assert(Math.abs(p[end][k] - w[end][k] - offset * (w.b[k] - w.a[k]) / w.w) < 0.001);
        }
      } else if (!(spec?.side && (j === entries[0].no || w.over))) {
        for (const key of ['a', 'b', 'n', 'y0', 'y1']) assert.deepEqual(list[j][key], w[key]);
      }
    }
    let facts;
    if (!south) {
      const [{ list }] = await read('interiors/' + sheetAt(...at));
      facts = new Map(list.map(([x, z, record]) => [place(x, z), record])).get(place(...at));
    }
    const L = layout(r, list, facts), W = new Ways(ways(L));
    assert(!misfit(unseen(L, list)) && rooms(L).length);
    if (spec?.outward) {
      // At either tight turn the porch must fit an open panel along
      // with its handle and any grille across the top step.
      const d = entries[0];
      assert(d.out && d.leaves === 1 && d.w + 0.12 < doorReach(r, list[d.no]));
      if (d.gate) for (const p of [d.gate.a, d.gate.b]) {
        const depth = (p[0] - d.a[0]) * d.n[0] + (p[1] - d.a[1]) * d.n[1];
        assert(depth > d.w + 0.08, 'Gate inside the swing');
      }
    }
    const match = d => W.gates.find(g => L.P.doors[g.door].swing?.i === d.no);
    assert(leaves.every(match), 'Interior must use every visible leaf');
    if (spec?.twin) assert.equal(L.P.homes.length, L.P.F.units);
    if (spec?.wingStair) assert(L.P.stairs.some(s => s.from === 1 && s.to === 2));
    const homes = new Set(L.P.homes.map(h => h.id + '/' + h.kind));
    const previous = layout(base, old, facts), prior = previous.P;
    if (spec?.slide) {
      const levels = P => P.levels.map(l => [l.k, l.y, l.h]);
      assert.deepEqual(levels(L.P), levels(prior));
      assert.equal(L.P.homes.length, prior.homes.length);
      assert.equal(L.P.stairs.length, prior.stairs.length);
      assert(!L.P.lack.length && !L.P.notes.length, 'Broken plan around the return');
      if (bay) {
        assert.deepEqual(unseen(previous, old).bare, [9, 13, 14, 15, 20]);
        assert.deepEqual(unseen(L, list).bare, [20], 'Only the same upper light can remain blind');
        const panes = [...L.W.values()].flatMap(r => r.segs.flatMap(s => s.wins));
        for (let i = 0; i < 8; i++) assert(panes.some(p => p.win?.i === i && Math.abs(p.s1 - p.s0 - 800) < 1), 'Cropped pane');
        const sleep = a => a.F.uses.filter(p => p.kind === 'sleep').map(p => [p.room, p.places]);
        assert.deepEqual(sleep(L), sleep(previous));
      } else if (turn) {
        const d = entries[0], g = match(d), before = unseen(previous, old).bare;
        assert(d.hinge && !d.out && !d.gate && Math.abs(g.w - d.w) < 0.001, 'Hang the leaf away from the stair');
        assert(unseen(L, list).bare.every(i => before.includes(i)), 'The return must not consume another light');
      } else assert.equal(unseen(L, list).bare.length, 0, 'Missing a window behind the moved tunnel');
      if (crossing) {
        const stair = L.P.stoop;
        assert(stair && stair.n === 10 && stair.land === 950 && stair.go === 250);
        assert(Math.abs(match(entries[0]).w - entries[0].w) < 0.001);
      }
      if (!bay && !spec.flight && prior.levels.length === 1) {
        const units = P => P.homes.map(h => [h.id, h.beds, h.baths]);
        const beds = a => a.F.uses.filter(p => p.kind === 'sleep').map(p => p.places);
        assert.deepEqual(units(L.P), units(prior));
        assert.deepEqual(beds(L), beds(previous));
        if (high) {
          const rooms = L.P.zones.filter(z => z.name === 'bed');
          assert.equal(rooms.length, high.at.length);
          for (const z of rooms) {
            const wins = L.W.get(z.id).segs.flatMap(s => s.wins).filter(w => w.win?.ribbed);
            assert.equal(wins.length, 1);
            const w = wins[0];
            assert(w.win.sill === 1560 && Math.abs(w.s1 - w.s0 - 900) < 1 && z.lit >= 0.899);
          }
        }
      }
    }
    if (spec?.along) {
      const names = P => P.zones.map(z => [z.id, z.k, z.use, z.home]);
      assert.deepEqual(names(L.P), names(prior));
      assert.equal(L.P.stairs.length, prior.stairs.length);
      assert(match(entries[0]).w >= 0.94, 'Corner clips the door');
    }
    if (spec?.setback) {
      const d = entries[0], g = match(d), room = L.P.zones[g.room];
      const floors = P => P.zones.map(z => [z.id, z.home, z.use, z.k, z.y, z.h]);
      assert.deepEqual(floors(L.P), floors(prior));
      const windows = M => [...M.W].flatMap(([id, room]) => [...room.segs, ...(room.caps ?? []).map(c => c.seg)]
        .flatMap(s => s.wins.map(w => [id, w.win?.i, w.sill, w.head]))).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      assert.deepEqual(windows(L), windows(previous));
      const flight = t => [t.sill, t.up, t.go, t.n, t.at + t.land, t.at + t.len];
      assert(room.step?.threshold, 'No landing from the surveyed leaf');
      assert.deepEqual(flight(room.step), flight(prior.zones[g.room].step));
      const [x, z] = W.toWorld(...g.at);
      assert(Math.hypot(x - (d.a[0] + d.b[0]) / 2 + d.n[0] * 0.11,
        z - (d.a[1] + d.b[1]) / 2 + d.n[1] * 0.11) < 0.002, 'Hall detached from the leaf');
      assert(g.w >= d.w - 0.002, 'Landing clips the leaf');
      // The opening and the wider, inset stair need not share an axis.
      // Follow the taper from the door to the middle of the first tread.
      const t = between(room, L.W.get(room.id).loops), length = room.step.land / 1000;
      checkLining(L, room, t);
      const dx = (t.lo + t.hi) / 2000 - g.at[0];
      for (const offset of [-0.1, 0, 0.1]) for (let depth = 0.08; depth < length; depth += 0.04) {
        const f = W.free(g.at[0] + dx * depth / length + offset, g.at[1] + depth, g.y, 0.24);
        assert(f && Math.abs(f.y - g.y) < 0.01 && f.over > f.y + 2, 'Broken landing');
      }
    }
    for (const h of prior.homes) assert(homes.has(h.id + '/' + h.kind), 'Missing unit ' + h.id);
    W.porch = porches(r, W.gates, W.frame, r.y);
    if (visit) assert.equal(L.P.homes.length, 1);
    if (visit || (roof && L.P.homes.length) || spec?.twin || spec?.wingStair || spec?.along || spec?.setback || spec?.slide) checkVisits(L, W, (spec?.outward || spec?.setback || spec?.slide) && entries[0]);
    if (!spec) continue;
    for (const d of entries) {
      const x = (d.a[0] + d.b[0]) / 2, z = (d.a[1] + d.b[1]) / 2, y = d.y0;
      const sheet = sheetAt(x, z), rows = sites.get(sheet) ?? [];
      sites.set(sheet, rows);
      for (const side of spec.alley ? [-1, 1] : [0]) {
        rows.push({ r, W, gate: match(d), d, x, z, y, depth: doorReach(r, list[d.no]), spec: roof || spec.along || spec.setback || (spec.slide && !spec.flight) ? { ...spec, bridge: 1.05 } : spec, side });
      }
    }
  }
}
assert.equal(walks.size, 0);
assert.equal(hits.size, roofsOnly ? 6 : entriesOnly || setbackOnly ? 1 : cornerOnly ? 2 : notchOnly ? 6 : 36);

// Replay the generated routes for every home and workplace in
// the buildings where fixing a threshold changed the room layout.
function checkVisits(L, W, porch) {
  const panels = porch ? leavesOf(porch, 1.5) : [];
  function clear(u, w, top) {
    if (!porch || Math.abs(top + L.P.r.y - porch.y0) > 1) return;
    const [x, z] = W.toWorld(u, w);
    for (const [a, b, angle, , dx, dz] of panels) {
      const c = Math.cos(angle), s = Math.sin(angle);
      const vx = c * dx - s * dz, vz = s * dx + c * dz;
      const t = Math.min(1, Math.max(0, ((x - a) * vx + (z - b) * vz) / (dx * dx + dz * dz)));
      assert(Math.hypot(x - a - t * vx, z - b - t * vz) > 0.29, 'Walk crosses open leaf');
    }
  }
  const { P } = L;
  let steps = 0, highest = 0, lowest = Infinity, back = 0;
  for (const home of P.homes) {
    const spot = spotOf(L, home.id, worldAt, W);
    assert(spot && P.zones[spot.room].home === home.id, 'Missing visit ' + home.id);
    const z = P.zones[spot.room];
    const path = W.wayIn(...W.toPlan(...spot.at), z.y, z.home, id => P.zones[id].home);
    assert(path, 'No connected entrance for ' + home.id);
    // The guide uses the best radius for each route and can
    // turn the visitor sideways at the final point.
    const walker = { h: { ways: W }, room: path.gate.room };
    let [x, v, y] = path.way[0];
    const walked = [[x, v, y]];
    for (let k = 1; k < path.way.length; k++) {
      const trail = Walker.prototype.rail.call(walker, { s: path }, k, x, v, y);
      assert(trail?.length, 'Obstructed route ' + home.id);
      for (const [u, w, top, room, over] of trail) {
        if (porch) clear(u, w, top);
        const owner = P.zones[room]?.home;
        assert(!(owner >= 0 && owner !== home.id), 'Shortcut through another home');
        highest = Math.max(highest, Math.abs(top - y));
        lowest = Math.min(lowest, over - top);
        walker.room = room;
        x = u; v = w; y = top;
        walked.push([x, v, y]);
        steps++;
      }
    }
    const end = W.toWorld(x, v);
    assert(Math.hypot(end[0] - spot.at[0], end[1] - spot.at[1]) < 0.06);
    // Retrace each stride to the same door using ordinary walking.
    for (let j = walked.length - 2; j >= 0; j--) {
      const [a, b, h] = walked[j], trail = [];
      const q = W.walk(x, v, y, a, b, BODY, trail);
      // A turn may slide along a jamb by less than half a shoulder.
      // The final stride must return to the door itself.
      assert(Math.hypot(q.x - a, q.z - b) < (j ? BODY / 2 : 0.04) && Math.abs(q.y - h) < 0.21, 'Blocked return ' + home.id);
      for (const [u, w, top, room, over] of trail) {
        if (porch) clear(u, w, top);
        const owner = P.zones[room]?.home;
        assert(!(owner >= 0 && owner !== home.id), 'Shortcut out through another home');
        highest = Math.max(highest, Math.abs(top - y));
        lowest = Math.min(lowest, over - top);
        y = top;
        back++;
      }
      x = q.x; v = q.z; y = q.y;
    }
  }
  console.log(P.homes.length, 'visits,', rooms(L).length, 'rooms,', steps, 'in,', back, 'out, rise', highest.toFixed(3), 'm, headroom', lowest.toFixed(3), 'm');
  assert(highest <= 0.21 && lowest >= 2);
}

// Project the near triangles into the plane of the road. On a return
// flight the slab above the visitor is the ceiling, not the next tread.
function probe({ pos: P, nor: N, idx: I }, { x, y, z, d: { n: [u, v] } }) {
  const axis = i => {
    const a = P[i * 3] - x, b = P[i * 3 + 2] - z;
    return [a * u + b * v, b * u - a * v, P[i * 3 + 1] - y];
  };
  const tris = [];
  for (let k = 0; k < I.length; k += 3) {
    if (N[I[k] * 4 + 3] < 0) continue; // the leaf and its gate swing clear
    const [a, b, c] = axis(I[k]), [p, q, h] = axis(I[k + 1]), [j, l, H] = axis(I[k + 2]);
    if (Math.min(a, p, j) > 7 || Math.max(a, p, j) < 0 || Math.min(b, q, l) > 3 || Math.max(b, q, l) < -3) continue;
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
function track({ spec: p, depth: d, side }, offset, back) {
  const x = p.turn * (p.corner ? 0.95 : 1.05);
  const a = d + (p.corner ? 0.39 : 0.454), b = d + (p.corner ? 2.47 : 2.663);
  const end = p.bridge ?? (p.landing ?? 1.15) + Math.ceil((p.flight ?? p.drop) / RISER - 0.01) * (p.tread ?? TREAD);
  const path = side ? [[0.08, 0], [d + 0.51, 0], [d + 0.51, side * 2.84]] : p.turn ? [[0.08, 0], [a, 0], [a, x], [b, x], [b, 0], [a, 0], [a, -x], [d + 3.506, -x]] : [[0.08, 0], [d + end + 0.35, 0]];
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
  const gate = site.gate, [a, b] = gate.at, [U, V] = gate.n;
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
  const near = probe(build(r, 0), site);
  function check(offset, back, surface, lod) {
    runs++;
    const path = track(site, offset, back);
    let foot = back ? ground.at(...at(...path[0])) - y : 0;
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1], [c, d] = path[j], n = Math.ceil(Math.hypot(c - a, d - b) / 0.01);
      for (let i = 0; i <= n; i++) {
        const s = a + (c - a) * i / n, t = b + (d - b) * i / n, [X, Z] = at(s, t);
        let next;
        if (surface) {
          // Distant models paint the door at the wall. Carry the
          // measured recessed treads up to it, then check the join.
          const inside = j === 1 && s < depth + 0.06;
          if (inside && !(site.spec.slide || site.spec.setback || site.spec.along)) continue;
          const [top, head] = (inside && lod > 1 ? near : surface)(s, t, foot, (ground.at(X, Z) ?? -1e3) - y);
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
        assert(Math.abs(next - foot) <= 0.21, 'Step ' + (next - foot) + ' at ' + [X, Z] + ' on ' + (lod ?? 'visitor') + ' track ' + [s, t, foot, next]);
        foot = next;
      }
    }
  }
  for (const lod of [0, 1, 2]) {
    const surface = lod ? probe(build(r, lod), site) : near;
    for (const offset of [-0.3, -0.15, 0, 0.15, 0.3]) check(offset, false, surface, lod);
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
if (!entriesOnly && !roofsOnly && !cornerOnly && !setbackOnly && !notchOnly) assert(insideFlights >= 2, 'Missing the two short halls before an indoor flight');
console.log(tested, 'buildings,', runs, 'tracks, highest step', rise.toFixed(3), 'm, overhead', Number.isFinite(clearance) ? clearance.toFixed(3) + ' m' : 'open');

// Shoot just above and below the joint where the sloping landing
// meets the wall upstairs. The open leaf is behind these origins.
function checkLining(L, zone, st) {
  const q = zone.step, point = new Vector3();
  for (const lod of [0, 1, 2]) {
    const pen = new Pen(lod), triangles = [];
    shell(pen, L, zone, finish(L.P, zone, null), zone.h, { x: [], z: [] });
    for (let i = 0; i < pen.m; i += 3) {
      const p = [0, 1, 2].map(j => new Vector3().fromArray(pen.pos, pen.idx[i + j] * 3));
      if (p.some(a => a.y <= .01) && p.some(a => a.y >= -.01)) triangles.push(p);
    }
    for (let z = q.at + 120; z < q.soffit.end - 20; z += 37) {
      const at = (a, b) => (a + (b - a) * (z - q.at + 60) / (q.land + 60)) / 1000;
      const left = at(st.x0, st.lo), right = at(st.x1, st.hi), centre = (left + right) / 2;
      for (const x of [left, right]) for (const y of [-.55, .12]) for (const aim of [-.002, .002]) {
        const ray = new Ray(new Vector3(centre, y, z / 1000), new Vector3(x - centre, aim - y, 0).normalize());
        assert(triangles.some(t => ray.intersectTriangle(...t, true, point) && Math.abs(point.x - x) < .18),
          'Daylight through landing at ' + [lod, x, y, z]);
      }
    }
  }
}
