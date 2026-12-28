// Verify the installed walks, planting and headroom along C3.4.
// With a staging folder, read <sheet>/yard.bin and bushes.bin there.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { OUT, segDist } from '../../build/geo.mjs';
import { WORK } from '../../data/lib.mjs';
import { hands } from '../../lib/hand.mjs';
import { unpack } from '../pack.mjs';
import { groundOf } from '../ground/read.mjs';
import { models } from '../trees/models.mjs';
import { stand } from '../trees/stand.mjs';
import { passage } from '../trees/passage.mjs';
import { Walk } from '../../../src/life/net.js';
import { sampler } from '../../../src/world/town/record.js';
import { boxOf, sheetAt } from '../../../src/world/sheets.js';
import { FINE, SOFT, STONE } from '../../../src/world/ground/yards.js';
import { coats, within } from '../../../src/world/ground/outlines.js';
import { world, local, johnsonPoint, johnsonSlot, outline, lobby } from '../../../regions/islands/portico.js';
import plants from '../../../regions/islands/trees.js';

const trial = process.argv[2];
const read = name => unpack(fs.readFileSync(name));
const yard = {}, ground = {}, palette = {}, hand = await hands();
const passageLine = [world(56.2, -11), world(56.2, 74)];
for (const s of ['N1', 'N2']) {
  const [p] = await read(path.join(trial ?? path.join(OUT, 'sheets'), s, 'yard.bin'));
  const d = Object.fromEntries(Object.entries(p.data).map(([k, v]) => [k, v.array]));
  ground[s] = await groundOf(s, hand.of(s));
  const box = boxOf(s), [a, b] = box, { fa } = d;
  yard[s] = coats(d, box).reverse();
  palette[s] = d.soft;
  for (let i = 0; i < fa.length; i += 4) {
    const [u, v] = local(a + (fa[i] + fa[i + 2]) / (2 * FINE), b + (fa[i + 1] + fa[i + 3]) / (2 * FINE));
    assert(u < 55 || u > 58.55 || v < -13 || v > 74, 'Fence in garden passage');
  }
}

function look(x, z) {
  const s = sheetAt(x, z), p = yard[s].find(c => within(c, x, z));
  assert(p && p.look, 'Missing paving at ' + local(x, z));
  return p.look;
}

let n = 0;
function walk(site, a, b, c, d) {
  for (let i = a; i < c; i += .1) for (let j = b; j < d; j += .1) {
    assert(look(...site(i, j)) < SOFT, 'Soft patch across route at ' + [i, j]);
    n++;
  }
}
walk(world, -.43, 8.5, 1.99, 78);
walk(world, -3.5, 39, 4.1, 43);
walk(world, 55.38, -10, 56.92, 74);
walk(world, 55.2, 33.2, 58.4, 35.2);
const [j] = johnsonSlot(...world(...lobby.at));
walk(johnsonPoint, j - 1.1, .1, j + 1.1, 4);
walk(johnsonPoint, -3.11, .1, 3.11, 4.2);

const [land] = await read(path.join(OUT, 'land.bin')), base = sampler({ ...land, a: land.data.city.array });
const foot = new Walk(await read(path.join(WORK, 'life/walk.bin'))), feet = [];
const wall = outline.map((p, i) => [p, outline[(i + 1) % outline.length]]);
for (let e = 0; e < foot.m; e++) {
  const end = foot.from[e + 1], a = foot.shape;
  for (let k = foot.from[e] + 1; k < end; k++) {
    const x = a[2 * k - 2], z = a[2 * k - 1], u = a[2 * k], v = a[2 * k + 1], l = Math.hypot(u - x, v - z);
    if (l && Math.hypot(x - 4028, z + 2198) < 108 + l) feet.push([[x, z], [u, v]]);
  }
}
assert(feet.length);
const F = await stand(await models(), { coarse: base, hand: { drop: [], ...plants } });
let facade = Infinity, line = Infinity, height = 0, passageGap = Infinity;
function check(x, z, top, crown, low) {
  const [u, v] = local(x, z), s = sheetAt(x, z), k = look(x, z);
  assert.equal(STONE.names[palette[s][(k - SOFT) * 6]], 'mulch', 'Bed at ' + [u, v]);
  const y = ground[s].at(x, z);
  assert(Number.isFinite(y) && Number.isFinite(top));
  height = Math.max(height, Math.abs(top - y));
  facade = Math.min(facade, ...wall.map(p => segDist(u, v, ...p) - crown));
  line = Math.min(line, ...feet.map(p => segDist(x, z, ...p) - low));
  passageGap = Math.min(passageGap, segDist(x, z, ...passageLine) - low);
}
for (let i = F.own; i < F.n; i++) {
  const t = F.tree(i);
  const y0 = base(t.x, t.z), y = y0 + Math.round((t.y - y0) * 100) / 100;
  check(t.x, t.z, y, t.R, t.bare > 2.1 ? .18 : t.R);
}

const [b] = await read(path.join(trial ?? OUT, 'bushes.bin'));
let bushes = 0;
for (let i = 0; i < b.n; i++) {
  const d = b.data, x = d.at.array[i * 2], z = d.at.array[2 * i + 1];
  if (x < 4010 || x > 4100 || z < -2290 || z > -2110) continue;
  const [u, v] = local(x, z);
  if (u <= 54.8 || u >= 59.1 || v <= -15 || v >= 74.5) continue;
  const h = d.size.array[i * 2], r = d.size.array[i * 2 + 1];
  assert(passage.some(([a, c, m, w]) => Math.hypot(x - a, z - c) < .05 && Math.abs(h - m) + Math.abs(w - r) < .01));
  check(x, z, base(x, z) + d.rise.array[i] / 100 + .07 * h, r, r);
  bushes++;
}
assert.equal(bushes, passage.length);
console.log(n, 'walk samples,', F.n - F.own, 'new plants,', bushes, 'pruned');
console.log('Height error, gap to wall, walking line and garden route', [height, facade, line, passageGap].map(x => x.toFixed(3)));
assert(height < .021 && facade > 1 && line > 1 && passageGap > .95);
