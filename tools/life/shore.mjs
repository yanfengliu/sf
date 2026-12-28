// Check the packed promenade below the bridge and the gate of the fort.
//   node tools/life/shore.mjs [--dir public/world/life]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args, ROOT } from './open.mjs';
import { unpack } from '../bake/pack.mjs';
import { Net } from '../../src/world/life/net.js';
import { Inside } from '../../src/world/ponds/list.js';
import { EDGE, KERB, ground } from '../../regions/presidio/fort-shore-lines.js';

// WALK and the two lengths of chain in fort-shore.js, measured in the frame of the fort.
const pavement = new Inside([[...KERB.slice().reverse(), [-39.6, -48.9], [-39.6, -51.6], [-31, -57.4],
  [-30.4, -61], [-32, -65.6], [-26, -66.1], ...EDGE.slice(4, 14).reverse(), [1.9, 40.6]]]);
const chains = [[EDGE.slice(0, 13), 2.55], [EDGE.slice(12, 22), 1.1]];
function distance(x, z, p) {
  let low = Infinity;
  for (let i = 1; i < p.length; i++) {
    const [a, b] = p[i - 1], dx = p[i][0] - a, dz = p[i][1] - b;
    const u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    low = Math.min(low, Math.hypot(x - a - u * dx, z - b - u * dz));
  }
  return low;
}

const dir = args.dir ?? path.join(ROOT, 'public/world/life');
let cells = 0, gates = 0, edges = 0, outside = 0, drift = 0, free = Infinity, space = Infinity;
for (const sheet of ['E2', 'E3']) {
  const n = new Net(await unpack(fs.readFileSync(path.join(dir, sheet, 'net.bin'))));
  const x0 = n.mid[0] + 5000, z0 = n.mid[1] + 940;
  const check = (x, z, y, half) => {
    if (!pavement.has(x, z)) outside++;
    const m = Math.min(distance(x, z, KERB), ...chains.map(([line, d]) => distance(x, z, line) - d));
    if (half === undefined) space = Math.min(space, m);
    else free = Math.min(free, m - half);
    if (y !== null) drift = Math.max(drift, Math.abs(y - ground(x, z) - 0.12));
  };
  for (let i = 0; i < n.de.length; i++) {
    if (Math.hypot(x0 + n.dxz[i * 2] + 59.2, z0 + n.dxz[i * 2 + 1] + 15.6) > 1.7) continue;
    assert.ok(n.de[i] < n.m && Math.abs(n.dy[i] / 50 - 5.05) < 0.03, 'gate must meet the sally port floor');
    gates++;
  }
  for (let a = 0; a < n.afirst.length - 1; a++) {
    const first = n.afirst[a], end = n.afirst[a + 1];
    if (first === end || !pavement.has(x0 + n.cxz[first * 2], z0 + n.cxz[first * 2 + 1])) continue;
    assert.ok(n.ae[a] < n.m, 'promenade disconnected from footways');
    for (let i = first; i < end; i++) {
      const x = n.cxz[i * 2], z = n.cxz[i * 2 + 1];
      check(x0 + x, z0 + z, n.stands(a, x, z)); cells++;
    }
  }
  for (let i = 0; i < n.m; i++) {
    const first = n.first[i], end = n.first[i + 1];
    const point = j => [x0 + n.xz[2 * j], z0 + n.xz[2 * j + 1], n.half[j] / 100];
    if (![point(first), point(end - 1)].some(([x, z]) => x >= -32 && x < -19 && z >= -55 && z < -45)) continue;
    edges++;
    for (let j = first; j < end; j++) {
      const [x, z, half] = point(j), [a, b, h] = point(Math.max(first, j - 1));
      const samples = Math.max(1, Math.ceil(Math.hypot(x - a, z - b) / 0.1));
      for (let k = 1; k <= samples; k++) {
        const t = k / samples, u = a + t * (x - a), v = b + t * (z - b);
        if (v <= 39.5) check(u, v, k === samples ? n.tall?.get(j) : null, h + t * (half - h));
      }
    }
  }
}
console.log(`${edges} footways, ${cells} standing places, ${gates} gate${gates === 1 ? '' : 's'}, ${outside} off the pavement, heights within ${drift.toFixed(3)} m`);
console.log(`Clear of the kerb and chain by ${free.toFixed(2)} m beyond the walking lanes, ${space.toFixed(2)} m from the standing places`);
assert.ok(edges && cells && gates && !outside && drift < 0.03 && free > 0.1 && space > 0.45);
