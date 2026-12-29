// Correct a moved opening without reassigning doors, edges or walking times.
//   node tools/bake/life/thresholds.mjs --sheet G11 --expect 1 --out <new folder>
//   --walk <sheet> if the footway belongs to an adjacent sheet
// Use only after reviewing all changed entrances against the current days.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { again, pack } from '../pack.mjs';
import { args, LIFE, ROOT } from '../../life/open.mjs';
import { Net } from '../../../src/world/life/net.js';
import { doors, STOP, frontColumns } from './doors.mjs';

// Never replace another flight. Repeating an identical fit is harmless.
function mark(data, door, line, mid) {
  const extra = frontColumns([[door, line]], mid);
  const i = data.fd?.array.indexOf(door) ?? -1;
  for (const [key, column] of Object.entries(extra)) {
    const prior = data[key]?.array, a = column.array;
    if (i >= 0) {
      const tolerance = mid && key === 'fxz' ? 0.0101 : 0;
      assert.ok(a.every((x, j) => Math.abs(x - prior[i * a.length + j]) <= tolerance), 'different existing flight');
    } else if (prior) data[key].array = a.constructor.from([...prior, ...a]);
    else data[key] = column;
  }
  if (i < 0 && data.approach) data.approach.array = Uint8Array.from([...data.approach.array, 0]);
}

// Keep the same sill height, direction and attachment on the footway.
export function fit(stage, parts, exits, walk = stage) {
  const n = new Net(parts), [cx, cz] = n.mid;
  assert.equal(n.name, walk.sheet);
  const raw = stage.data, live = parts.find(p => p.name === 'doors').data;
  const changed = new Set();
  for (const d of exits) {
    if (!d.clear) continue;
    const x = d.x + STOP * d.out[0], z = d.z + STOP * d.out[1];
    const nearby = (a, u, v) => {
      const list = [];
      // A measured slide on the same wall identifies the old stop.
      const slide = d.slide ?? 0, dx = slide * d.out[1], dz = -slide * d.out[0];
      for (let k = 0; k < a.length; k += 2) {
        const x = a[k] - u, z = a[k + 1] - v;
        if (slide ? Math.min(Math.hypot(x, z), Math.hypot(x - dx, z - dz)) < 0.04
          : Math.hypot(x, z) < 0.6) list.push(k / 2);
      }
      return list;
    };
    const from = nearby(raw.dxz.array, x, z), to = nearby(n.dxz, x - cx, z - cz);
    if (!from.length && !to.length) continue;
    if (walk !== stage && from.length === 1 && !walk.data.edge.array.includes(raw.de.array[from[0]])) continue;
    assert.equal(from.length, 1, 'missing or ambiguous stage door');
    assert.equal(to.length, 1, 'missing or ambiguous net door');
    const i = from[0], j = to[0], e = n.de[j];
    assert.ok(!changed.has(j) && e < n.m);
    assert.equal(walk.data.edge.array[e], raw.de.array[i]);
    if (n.flights?.has(j)) assert.ok(d.steps && n.dclear?.[j] === d.clear && !n.movers?.has(j));
    assert.equal(Math.round(raw.dt.array[i] * 255), n.dt[j]);
    assert.ok(Math.hypot(raw.dxz.array[i * 2] - cx - n.dxz[j * 2], raw.dxz.array[i * 2 + 1] - cz - n.dxz[j * 2 + 1]) < 0.02);
    const [u, v] = n.at(e, n.dt[j] / 255);
    assert.ok((u + cx - x) * d.out[0] + (v + cz - z) * d.out[1] > d.clear / 50, 'insufficient setback');
    for (const [a, k, ox, oz] of [[raw, i, 0, 0], [live, j, cx, cz]]) {
      assert.equal(a.dy.array[k], Math.round(d.y * 50));
      assert.equal(a.ddir.array[k], Math.round(Math.atan2(...d.out) / (2 * Math.PI) * 256) & 255);
      const clear = a.dclear ??= { array: new Uint8Array(a.de.array.length) };
      clear.array[k] = d.clear;
      a.dxz.array[k * 2] = x - ox;
      a.dxz.array[k * 2 + 1] = z - oz;
    }
    if (d.steps) {
      let flight = parts.find(p => p.name === 'flights');
      if (!flight) parts.push(flight = { name: 'flights', data: {} });
      mark(raw, i, d.steps);
      mark(flight.data, j, d.steps, n.mid);
    }
    changed.add(j);
  }
  return [...changed];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { sheet, out, expect, walk = sheet } = args;
  assert.ok([sheet, walk].every(s => /^[A-O]\d+$/.test(s)) && +expect > 0 && typeof out === 'string' && !fs.existsSync(out));
  const dir = args.dir ?? path.join(ROOT, 'public/world/life');
  const raw = await again(fs.readFileSync(path.join(LIFE, 'stage', sheet + '.bin')));
  const foot = walk === sheet ? raw[0] : (await again(fs.readFileSync(path.join(LIFE, 'stage', walk + '.bin'))))[0];
  const parts = await again(fs.readFileSync(path.join(dir, walk, 'net.bin')));
  const changed = fit(raw[0], parts, await doors(sheet), foot);
  assert.equal(changed.length, +expect);
  fs.mkdirSync(out);
  for (const [folder, name, rows] of [['stage', sheet + '.bin', raw], [walk, 'net.bin', parts]]) {
    fs.mkdirSync(path.join(out, folder));
    fs.writeFileSync(path.join(out, folder, name), pack(rows), { flag: 'wx' });
  }
  console.log(sheet, 'stage, doors on', walk, changed);
}
