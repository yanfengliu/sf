// Check the inputs used by page.mjs --fitted without running a whole day.
//   node tools/life/fitted.mjs --dir <life> --fitted <fit>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { args } from './open.mjs';
import { OUT, fittedLanes } from '../bake/life/page.mjs';
import { again, pack, unpack } from '../bake/pack.mjs';
import { Paths } from '../../src/world/life/roads.js';

const dir = args.dir ? path.resolve(String(args.dir)) : OUT, fit = args.fitted;
const before = fs.readFileSync(path.join(dir, 'roads.bin'));
const stamp = await fittedLanes(dir, fit);
const paths = new Paths(await unpack(before));
assert.equal(stamp, paths.mark());
await assert.rejects(() => fittedLanes(dir, true), /Give --fitted/);
for (const name of ['roads.bin', 'parked.bin']) {
  let first = true;
  await assert.rejects(() => fittedLanes(dir, fit, file => {
    const b = fs.readFileSync(file);
    if (first && path.basename(file) === name) { first = false; b[b.length - 1] ^= 1; }
    return b;
  }), new RegExp(name + ' differs'));
}
const items = await again(before);
const without = pack(items.filter(it => it.name !== 'bikes'));
const check = bytes => () => fittedLanes(dir, fit, file =>
  path.basename(file) === 'roads.bin' ? Buffer.from(bytes) : fs.readFileSync(file)
);
await assert.rejects(check(without), /incomplete fitted bicycle paths/);
const pathsOnly = items.find(it => it.name === 'bikes').data, bo = pathsOnly.bo;
pathsOnly.bo = new Int16Array(1);
await assert.rejects(check(pack(items)), /incomplete fitted bicycle paths/);
pathsOnly.bo = bo;
items.find(it => it.name === 'nodes').stamp ^= 1;
await assert.rejects(check(pack(items)), /turns differ/);
assert.ok(before.equals(fs.readFileSync(path.join(dir, 'roads.bin'))));
console.log(paths.m, 'streets with matching bicycle offsets and parking, stamp', stamp);
