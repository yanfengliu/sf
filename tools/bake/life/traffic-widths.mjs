// The previous pair of days tells us which lanes carry cars, bicycles and wider trucks.
// Read those turns on their own graph and replay the arrival lane choice on the new one.
// Both sides must still agree on the same directed links, even if lane counts changed.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { unpack } from '../pack.mjs';
import { Roads, Paths } from '../../../src/world/life/roads.js';
import { Driving, SIZE } from '../../../src/world/life/driving.js';
import { open } from '../../../src/world/life/trips.js';
import { roll } from '../../../src/life/rand.js';

const VAN = 1000 * SIZE.van.W; // millimetres, the widest of the ordinary cars

// The same turn from one link to the next recurs on thousands of trips.
function driver(R) {
  const memory = [];
  return { R: { len: R.len, turn(i, j) {
    const row = memory[i] ??= new Map();
    if (!row.has(j)) row.set(j, R.turn(i, j));
    return row.get(j);
  } } };
}

export async function traffic(reference, measured, days = [179, 190]) {
  const read = async f => unpack(fs.readFileSync(path.join(reference, f)));
  const records = await read('roads.bin'), was = [new Roads(records), new Paths(records)];
  const now = [new Roads(measured), new Paths(measured)], drivers = now.map(driver);
  const usage = now.map(r => ({
    trips: new Uint32Array(16 * r.m), commercial: new Uint32Array(16 * r.m),
    width: new Uint16Array(16 * r.m), broad: new Uint16Array(16 * r.m), count: 0
  }));
  for (const [k, A] of was.entries()) {
    const B = now[k];
    assert.equal(A.mark(), A.stamp);
    assert.equal(B.mark(), B.stamp);
    assert.deepEqual(A.a, B.a);
    assert.deepEqual(A.b, B.b);
    for (let l = 0; l < A.m * 2; l++) if (!!A.lanes(l) !== !!B.lanes(l)) throw Error('The road graph changed at ' + l);
  }
  for (const day of days) for (let part = 0; part < 72; part++) {
    for (const item of await read('drives/' + day + '/' + part + '.bin')) {
      const k = item.name === 'bikes' ? 1 : 0, A = was[k], R = now[k], U = usage[k];
      assert.equal(item.stamp, A.stamp);
      const { de, dn, dc, dv } = open(item, A), links = new Uint16Array(256);
      const models = item.models.map(n => Math.round(SIZE[n].W * 1000));
      let at = 0;
      for (let i = 0; i < de.length; i++) {
        const n = dn[i] + 1, w = models[dv[i]], key = (k ? 2e7 : 0) + part * 65536 + i;
        if (!(w > 0) || n > links.length) throw Error('Invalid drive length or model');
        A.read(de[i], dc, at, at + dn[i], links, 0);
        at += dn[i];
        U.count++;
        for (let a = 0; a < n; a++) {
          const l = links[a], count = R.lanes(l);
          let j = 0;
          if (count > 1) {
            const side = Driving.prototype.side.call(drivers[k], links, a, n);
            j = side === 2 ? count - 1 : side === 0 ? 0 : Math.min(count - 1, Math.floor(roll(7, 'lane', key, l) * count));
          }
          const lane = l * 8 + j;
          U.trips[lane]++;
          U.broad[lane] = Math.max(w, U.broad[lane]);
          // Where only trucks drive, clear the narrowest of them. Else clear the widest
          // ordinary vehicle that uses this lane. Broader traffic can still prompt a move.
          const old = U.width[lane];
          if (w > VAN) U.commercial[lane]++;
          U.width[lane] = !old || old > VAN ? Math.min(old || w, w) : w <= VAN ? Math.max(old, w) : old;
        }
      }
      assert.equal(at, dc.length);
    }
  }
  return usage;
}
