// The two steep sidewalk runs along Lombard meet the cross street
// and two short accesses to the south. Use the same stair lines as
// the ground and rails. Ease into their ends on the actual treads.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { ROOT } from '../../life/open.mjs';
import { realign } from './public-stairs.mjs';
import { Net } from '../../../src/world/life/net.js';

function steps(walks) {
  const p = new Map(walks.map(q => [q.id, q.p]));
  // Keep the measured changes in direction, within two centimetres.
  function slim(path) {
    if (path.length < 3) return path;
    const [x, z] = path[0], [u, v] = path.at(-1), a = u - x, b = v - z;
    let cut = 0, most = .02 * Math.hypot(a, b);
    for (let i = 1; i < path.length - 1; i++) {
      const d = Math.abs((path[i][0] - x) * b - (path[i][1] - z) * a);
      if (d > most) { most = d; cut = i; }
    }
    if (!cut) return [path[0], path.at(-1)];
    return [...slim(path.slice(0, cut + 1)), ...slim(path.slice(cut)).slice(1)];
  }
  const flight = (name, from = -Infinity, to = Infinity) => slim(p.get(name).filter(([x]) => x > from && x < to));
  const west = [41.9, -74.4], east = [53.66, -73.2], bay = [76.42, -80.08];
  const road = [46.9, -69], left = [46.34, -55.24], right = [48.76, -56.12];
  const a = [18.66, -51.64], b = [26.4, -52.02];
  return [
    [[.16, -67.3], ...flight('n-a', 1, 41.6), west],
    [west, [42.88, -74.5], [43.34, -74.54], [48.76, -74.02], east],
    [east, ...flight('n-b', 54.18, 70.71), [71.28, -79.29], [72.02, -79.29], bay],
    [bay, ...flight('n-c'), ...flight('n-d'), ...flight('n-e', 105.2, 125.9), [126.5, -87.72]],
    [[5.32, -49.36], ...flight('s-a', 6, 17.95), a],
    [b, ...flight('s-b', 27.1, 41.65), [42.51, -56.18], [44, -56.28], left],
    [right, ...flight('s-d'), ...flight('s-e', 64.7), ...flight('s-f', 104, 125.35), [126.58, -68.36], [127.65, -68.36], [128.3, -68.85], [129.24, -68.95], [130.04, -71.56]],
    [[2.54, -47.58], [1.86, -54.88], [.88, -62.14]],
    [[126.5, -87.72], [127.4, -86.98], [128.62, -75.98]],
    // Go around the curled ends of the handrails at the transfers.
    [road, [43.46, -73.74], [43.34, -74.54], [42.88, -74.5], west],
    [road, [45.45, -57.74], [45.48, -56.28], left],
    [road, [49.35, -57.87], [49.33, -56.98], right],
  ];
}

// Identify links in either direction by their endpoints. The one
// junction near the north rail moves 20 cm away from the steel.
export function streets(n, lines) {
  assert.equal(n.name, 'J3');
  const [cx, cz] = n.mid, routes = new Map();
  const near = (p, k) => Math.hypot(p[0] - cx - n.xz[2 * k], p[1] - cz - n.xz[2 * k + 1]) < .25;
  for (const row of steps(lines.walks)) {
    const found = [];
    for (let i = 0; i < n.m; i++) {
      if (n.kind[i] !== 2 && n.kind[i] !== 3 && n.kind[i] !== 4 && n.kind[i] !== 9) continue;
      const a = n.first[i], b = n.first[i + 1] - 1;
      if (near(row[0], a) && near(row.at(-1), b)) found.push([i, row]);
      if (near(row[0], b) && near(row.at(-1), a)) found.push([i, row.slice().reverse()]);
    }
    assert.equal(found.length, 1, 'unexpected Lombard connections');
    const [e, line] = found[0];
    assert(!routes.has(e));
    for (let k = n.first[e]; k < n.first[e + 1]; k++) assert(!n.tall?.has(k));
    routes.set(e, line.map(([x, z]) => [Math.round(x * 50) / 50, Math.round(z * 50) / 50, 9]));
  }
  return routes;
}

// Preserve turn ranks and schedules. Keep the queue on the same
// narrow line as the people coming up behind it.
function waits(parts) {
  const n = new Net(parts), [cx, cz] = n.mid;
  const stop = (x, z, u, v, depth, endX) => {
    const matches = [];
    for (let j = 0; j < n.re.length; j++) {
      for (let side = 0; side < 2; side++) {
        const [a, b] = n.at(n.re[j], side);
        if (Math.hypot(a + cx - x, b + cz - z) < .12 && Math.abs(n.at(n.re[j], 1 - side)[0] + cx - endX) < .15) matches.push(2 * j + side);
      }
    }
    assert.equal(matches.length, 1, 'expected a single crossing');
    n.rq.set([u, v], 2 * matches[0]);
    n.rw.set([1, 1, 1, 1, depth], 5 * matches[0]);
  };
  stop(41.9, -74.4, 0, 0, 1, 53.66);
  stop(26.4, -52.02, 0, 0, 6, 18.66);
  stop(2.54, -47.58, -7, -75, 12, .88);
  stop(126.5, -87.72, 90, 32, 10, 128.62);
}

// The west and east viewpoints share a sight line down the crooked
// street. Their candidate cells spilled out between the rails. Only
// keep cells reached from the sidewalk on that side of the hill.
function views(stage, parts) {
  const n = new Net(parts), [mx, mz] = n.mid;
  const data = name => parts.find(p => p.name === name).data;
  const areas = data('areas'), remove = [];
  for (const [x, z] of [[62, -70], [66, -70], [1.5, -46.15]]) {
    const a = n.an.findIndex((_, i) => Math.hypot(n.aat[i * 2] + mx - x, n.aat[i * 2 + 1] + mz - z) < .04);
    assert(a >= 0 && a < n.tarea);
    const from = n.afirst[a], count = n.afirst[a + 1] - from;
    const first = stage.afirst.array[a];
    assert.equal(count, stage.afirst.array[a + 1] - first);
    for (let k = 0; k < count; k++) {
      const u = n.cxz[2 * (from + k)] + mx, v = n.cxz[2 * (from + k) + 1] + mz;
      assert(Math.hypot(u - stage.cxz.array[(first + k) * 2], v - stage.cxz.array[(first + k) * 2 + 1]) < .036);
      const cross = v + .165 * u;
      const blocked = x < 2 ? u > 2.6 && cross < -48.2 : cross > -72 && cross < -44 && u > -.35 && u < 130.6;
      if (blocked) remove.push([first + k, from + k]);
    }
  }
  if (!remove.length) return;
  function trim(d, grass, column) {
    const first = d.afirst.array, usual = d.an.array;
    const drop = new Uint8Array(d.cside.array.length);
    for (const row of remove) drop[row[column]] = 1;
    let skipped = 0;
    for (let a = 0; a < usual.length; a++) {
      const j = first[a], end = first[a + 1], top = j + usual[a];
      first[a] = j - skipped;
      for (let k = j; k < end; k++) if (drop[k]) {
        skipped++;
        if (k < top) usual[a]--;
      }
    }
    first[usual.length] -= skipped;
    assert.equal(skipped, remove.length);
    d.cxz.array = d.cxz.array.filter((_, i) => !drop[i >> 1]);
    d.cside.array = d.cside.array.filter((_, i) => !drop[i]);
    grass.array = grass.array.filter((_, i) => !drop[i]);
    if (column && data('decks').ci) {
      let total = 0;
      const prefix = Uint32Array.from(drop, x => total += x);
      const ci = data('decks').ci.array;
      for (let j = 0; j < ci.length; j++) {
        assert(!drop[ci[j]]);
        ci[j] -= prefix[ci[j]];
      }
    }
  }
  trim(stage, stage.lawn, 0);
  trim(areas, data('seats').lawn, 1);
}

export async function lombard(stage, parts) {
  const n = new Net(parts);
  const lines = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/work/lines.json')));
  const routes = streets(n, lines);
  assert.equal(stage.edge.array.length, n.m);
  await realign(n, stage, parts, routes, routes);
  // The two shortest southern flights are narrower on the rail side.
  // Offset the two walking lanes together, in metres along positive z.
  const lanes = [];
  for (const [e, path] of routes) {
    const near = (x, z) => path.some(([a, b]) => Math.hypot(x - a, z - b) < .05);
    lanes.push([e, near(5.32, -49.36) ? .086 : near(26.4, -52.02) ? .035 : 0]);
  }
  assert.equal(lanes.filter(([, shift]) => shift).length, 2);
  const net = parts.find(q => q.name === 'net');
  net.stairLanes = lanes;
  // The return at the top of the rail needs a tighter bend than
  // the opposite line. Fit each side separately past the corners
  // and keep the uphill shoulder on the lower pavement at a gate.
  // Centre, matching radius, offset to the right when walking
  // toward increasing x, offset in the opposite direction.
  net.stairLimits = [
    [41.9, -74.4, 0.24, 0.231, 0.2],
    [43.34, -74.54, 0.27, 0.336, 0.208],
    [43.46, -73.74, 0.28, 0.252, 0.292],
    [26.4, -52.02, 0.28, 0.145, 0.193],
    [27.52, -52.2, 0.36, 0.178, 0.218],
    [41.44, -56.1, 0.31, 0.183, 0.232],
    [42.52, -56.18, 0.32, 0.152, 0.232],
    [127.4, -86.98, 0.4, 0.3, 0.305],
    [42.87, -74.5, 0.27, 0.254, 0.092]
  ];
  waits(parts);
  views(stage, parts);
}
