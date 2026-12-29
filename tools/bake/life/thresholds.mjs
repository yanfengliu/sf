// Correct a moved opening without reassigning doors, edges or walking times.
//   node tools/bake/life/thresholds.mjs --sheet G11 --expect 1 --out <new folder>
// Use only after reviewing all changed entrances against the current days.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { again, pack } from '../pack.mjs';
import { args, LIFE, ROOT } from '../../life/open.mjs';
import { Net } from '../../../src/world/life/net.js';
import { doors, STOP } from './doors.mjs';

// Only a small lateral correction on the same sheet, with the same sill
// height and direction. Ambiguous matches need a fresh stage instead.
export function fit(stage, parts, exits) {
  const n = new Net(parts), [cx, cz] = n.mid;
  assert.equal(n.name, stage.sheet);
  const raw = stage.data, live = parts.find(p => p.name === 'doors').data;
  const changed = new Set();
  for (const d of exits) {
    if (!d.clear) continue;
    const x = d.x + STOP * d.out[0], z = d.z + STOP * d.out[1];
    const nearby = (a, u, v) => {
      const list = [];
      for (let k = 0; k < a.length; k += 2) if (Math.hypot(a[k] - u, a[k + 1] - v) < 0.6) list.push(k / 2);
      return list;
    };
    const from = nearby(raw.dxz.array, x, z), to = nearby(n.dxz, x - cx, z - cz);
    if (!from.length && !to.length) continue;
    assert.equal(from.length, 1, 'missing or ambiguous stage door');
    assert.equal(to.length, 1, 'missing or ambiguous net door');
    const i = from[0], j = to[0], e = n.de[j];
    assert.ok(!changed.has(j) && e < n.m && !n.flights?.has(j));
    assert.equal(raw.edge.array[e], raw.de.array[i]);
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
    changed.add(j);
  }
  return [...changed];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { sheet, out, expect } = args;
  assert.ok(/^[A-O]\d+$/.test(sheet) && +expect > 0 && typeof out === 'string' && !fs.existsSync(out));
  const dir = args.dir ?? path.join(ROOT, 'public/world/life');
  const raw = await again(fs.readFileSync(path.join(LIFE, 'stage', sheet + '.bin')));
  const parts = await again(fs.readFileSync(path.join(dir, sheet, 'net.bin')));
  const changed = fit(raw[0], parts, await doors(sheet));
  assert.equal(changed.length, +expect);
  fs.mkdirSync(out);
  for (const [folder, name, rows] of [['stage', sheet + '.bin', raw], [sheet, 'net.bin', parts]]) {
    fs.mkdirSync(path.join(out, folder));
    fs.writeFileSync(path.join(out, folder, name), pack(rows), { flag: 'wx' });
  }
  console.log(sheet, 'doors', changed);
}
