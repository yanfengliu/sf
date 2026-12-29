// A revised entrance must keep both identities and all encoded turns.
// Match the stop in the generating stage and the sheet by position.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { again, pack } from '../pack.mjs';
import { args, LIFE, ROOT } from '../../life/open.mjs';
import { Net } from '../../../src/world/life/net.js';
import { doors, STOP } from './doors.mjs';

export function entry(sheet, old, revised, stage, parts, openings) {
  const n = new Net(parts), raw = stage.data, doors = parts.find(p => p.name === 'doors');
  assert.equal(stage.sheet, sheet);
  assert.equal(n.name, sheet);
  const matches = openings.filter(d => d.kind === 'home' && Math.hypot(d.x - revised[0], d.z - revised[1]) < .025);
  assert.equal(matches.length, 1, 'expected the revised entrance');
  const { x, z, out: [u, v] } = matches[0], point = d => [x + u * d, z + v * d], end = point(STOP);
  function locate(a, [ox, oz]) {
    const pos = a.dxz.array, found = [];
    for (let i = 0; i < pos.length; i += 2) {
      if ([old, end].some(([x, z]) => Math.hypot(pos[i] + ox - x, pos[i + 1] + oz - z) < .025)) found.push(i / 2);
    }
    assert.equal(found.length, 1, 'expected one old or revised stop');
    assert.equal(a.ddir.array[found[0]], Math.round(Math.atan2(u, v) * 128 / Math.PI) & 255);
    return found[0];
  }
  const i = locate(raw, [0, 0]), j = locate(doors.data, n.mid);
  assert.ok(n.de[j] < n.m && raw.edge.array[n.de[j]] === raw.de.array[i]);
  assert.equal(Math.round(raw.dt.array[i] * 255), n.dt[j]);
  return { n, raw, doors, i, j, end, point, leaf: matches[0] };
}

export async function run(url, sheet, fit) {
  if (!process.argv[1] || url !== pathToFileURL(process.argv[1]).href) return;
  const out = args.out;
  assert.ok(typeof out === 'string' && !fs.existsSync(out), 'choose a fresh --out directory');
  const raw = await again(fs.readFileSync(path.join(args.stage ?? path.join(LIFE, 'stage'), sheet + '.bin')));
  const parts = await again(fs.readFileSync(path.join(args.dir ?? path.join(ROOT, 'public/world/life'), sheet, 'net.bin')));
  const openings = await doors(sheet), result = fit(raw[0], parts, openings);
  const stage = pack(raw), net = pack(parts);
  const copy = await again(stage), live = await again(net);
  fit(copy[0], live, openings);
  assert.ok(pack(copy).equals(stage) && pack(live).equals(net), 'unstable repeat fit');
  fs.mkdirSync(out);
  for (const [folder, file, bytes] of [['stage', sheet + '.bin', stage], [sheet, 'net.bin', net]]) {
    fs.mkdirSync(path.join(out, folder));
    fs.writeFileSync(path.join(out, folder, file), bytes, { flag: 'wx' });
  }
  console.log(sheet, result, 'stage and network bytes', stage.length, net.length);
}
