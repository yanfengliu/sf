// Test the packed footways against the four openings at 16th and 24th Street.
//   node tools/life/plazas.mjs [--dir public/world/life]
import fs from 'node:fs';
import path from 'node:path';
import { args, ROOT } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { Net } from '../../src/world/life/net.js';
import { Inside } from '../../src/world/ponds/list.js';
import { sheetAt } from '../../src/world/sheets.js';
import { HOLES, WIDE } from '../../regions/soma/entrances/plazas.plan.js';
import { place, street } from '../../regions/soma/entrances/plan.js';

const dir = args.dir ?? path.join(ROOT, 'public/world/life'), nets = new Map();
const { stations } = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/bake/life/stations.json'), 'utf8'));
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
for (const e of WIDE) {
  const sheet = sheetAt(e.x, e.z), name = e.station + ' ' + e.name;
  if (!nets.has(sheet)) nets.set(sheet, new Net(await unpack(fs.readFileSync(path.join(dir, sheet, 'net.bin')))));
  const n = nets.get(sheet), [x0, z0] = n.mid, absolute = ([x, z, y]) => [x + x0, z + z0, y];
  const hole = new Inside([HOLES.find(h => h.station === e.station && h.name === e.name).ring]);
  const crosses = (a, b) => {
    const steps = Math.max(1, Math.ceil(length(a, b) / 0.1));
    for (let i = 0; i <= steps; i++) if (hole.has(a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps)) return true;
    return false;
  };
  const onTop = [], cells = [];
  for (let i = 0; i < n.m; i++) {
    for (let k = n.first[i] + 1; k < n.first[i + 1]; k++) {
      const a = [x0 + n.xz[k * 2 - 2], z0 + n.xz[k * 2 - 1]], b = [x0 + n.xz[k * 2], z0 + n.xz[k * 2 + 1]];
      if (Math.hypot(a[0] - e.x, a[1] - e.z) > length(a, b) + 20) continue;
      if (crosses(a, b)) { onTop.push(i); break; }
    }
  }
  for (let i = 0; i < n.cxz.length; i += 2) if (hole.has(n.cxz[i] + x0, n.cxz[i + 1] + z0)) cells.push(i / 2);
  const [a, b] = e.lanes[1], middle = (a + b) / 2, top = place(e)(0, middle);
  const flights = Array.from(n.flights ?? []).filter(([, points]) => length(absolute(points.at(-4)), top) < 0.05);
  if (flights.length !== 1) { console.error(name, flights.length, 'flights'); process.exitCode = 1; continue; }
  const [door, points] = flights[0], walk = absolute(n.at(n.de[door], n.dt[door] / 255));
  const line = [...points.slice(-4).map(absolute), absolute([n.dxz[door * 2], n.dxz[door * 2 + 1], n.dy[door] / 50])];
  const y = street(e, 0, middle), heights = [0.085, e.rest[0], e.rest[0], e.floor, e.floor];
  const drift = Math.max(...line.map((p, i) => Math.abs(y - heights[i] - p[2]))), turn = absolute(points[0]);
  // A path can miss the hole but still pass through a divider. The two
  // solid walls project 1.35 m into the plaza (plazas.js). Also test the
  // two ways Stream can trim the approach to meet a passing footway.
  const angle = e.turn * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  const dividers = [[e.lanes[0][1], a], [b, e.lanes[2][0]]];
  let clearance = Infinity, across = false;
  const approach = (p, q) => {
    across ||= crosses(p, q);
    const count = Math.max(1, Math.ceil(length(p, q) / 0.1));
    for (let i = 0; i <= count; i++) {
      const x = p[0] + (q[0] - p[0]) * i / count - e.x, z = p[1] + (q[1] - p[1]) * i / count - e.z;
      const u = x * c + z * s, v = z * c - x * s;
      for (const [left, right] of dividers) clearance = Math.min(clearance, Math.hypot(Math.max(0, -1.35 - u), Math.max(0, left - v, v - right)));
    }
  };
  approach(walk, turn);
  for (const end of [0, 1]) {
    const edge = n.de[door], from = n.dt[door] / 255;
    const t = from + Math.sign(end - from) * Math.min(1.3 / n.len[edge], Math.abs(end - from) / 3);
    approach(absolute(n.at(edge, t)), turn);
  }
  console.log(name, 'flight', door, 'height error', drift.toFixed(3), 'm, approach across hole', across, 'divider clearance', clearance.toFixed(2), 'm, ordinary ways', onTop, 'standing places', cells.length);
  if (!(drift < 0.03 && clearance > 0.35) || across || cells.length || onTop.length) process.exitCode = 1;
  if (e.name === 'NE') {
    const station = stations.find(s => s.name === (e.station === 'sixteenth' ? '16th Street' : '24th Street'));
    const lift = station.exits.find(q => q.ref === 'lift').at;
    let clear = false;
    for (let d = 0; d < n.de.length; d++) {
      const point = absolute(n.dxz.subarray(2 * d, 2 * d + 2));
      if (length(point, lift) > 3 || n.flights.has(d) || n.de[d] >= n.m) continue;
      if (!crosses(absolute(n.at(n.de[d], n.dt[d] / 255)), point)) clear = true;
    }
    console.log(station.name, 'level access near the lift', clear);
    if (!clear) process.exitCode = 1;
  }
}
