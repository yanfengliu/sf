// Run after trees/clear.mjs on the four rebuilt island sheets. The ground
// below the interchange is distinct from the decks that cross above it.
//   node tools/bake/ground/island-plants.mjs <trees.bin> <bushes.bin> [new folder]
// Without the last argument, check the packed result without changing it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { heightIn } from '../../../src/world/heights.js';
import { sheetAt } from '../../../src/world/sheets.js';
import { PLACE } from '../../../src/world/ground/facts.js';
import { hands } from '../../lib/hand.mjs';
import { OUT } from '../../build/geo.mjs';
import { groundOf } from './read.mjs';
import { again, pack, unpack } from '../pack.mjs';
import { inPoly } from '../lib.mjs';
import { macalla } from '../../../regions/islands/parking.js';
import { bushConflict } from '../trees/bushes.mjs';
import { stand, GONE, SRC } from '../trees/stand.mjs';
import { FINE } from '../trees/tint.mjs';
import { models } from '../trees/models.mjs';
import * as tube from '../../../regions/islands/tunnel.js';
import { bayRoad } from '../../../src/world/assets/landmarks/bridges.js';
import { bridge } from './island-mesh.mjs';

const [trees, bushes, out] = process.argv.slice(2);
assert.ok(trees && bushes);
const [l] = await unpack(fs.readFileSync(path.join(OUT, 'land.bin')));
const land = { ...l, a: l.data.city.array }, coarse = (x, z) => heightIn(land, x, z);
const forest = await stand(await models(), { file: trees, coarse });
const hand = await hands(), sheets = new Map();
for (const s of ['N2', 'O2', 'N3', 'O3']) sheets.set(s, await groundOf(s, hand.of(s)));
const { touches } = bridge();

function trimTrees(D, omit) {
  const cuts = D.cuts.array, cut = D.cut.array;
  let p = 0, n = 0;
  for (let i = 0; i < cuts.length; i++) {
    const end = p + 3 * cuts[i];
    if (omit[i]) {
      D.kind.array[4 * i] = GONE;
      cuts[i] = 0;
    } else {
      if (p !== n) cut.copyWithin(n, p, end);
      n += end - p;
    }
    p = end;
  }
  assert.equal(p, cut.length);
  D.cut.array = cut.slice(0, n);
}

function trimBrush(b, omit) {
  for (const col of Object.values(b.data)) {
    if (!col.array.length) continue;
    assert.equal(col.array.length, b.n * col.size);
    col.array = col.array.filter((_, i) => !omit[Math.floor(i / col.size)]);
  }
  b.n -= omit.reduce((a, n) => a + n, 0);
}

// Keep the measured trunk positions and dedicated sidewalk pits. Reject
// volunteer growth in a traffic lane, against concrete or inside the bore.
function check(items, tree) {
  const b = items[0], D = b.data, A = D.at.array, H = D.size.array, rise = D.rise.array;
  assert.equal(b.species[0] === 'brush', !tree);
  assert.equal(rise.length, b.n);
  const omit = new Uint8Array(b.n);
  const counts = { total: 0, pavement: 0, structure: 0, lowered: 0, seated: 0 };
  for (let i = 0; i < b.n; i++) {
    const x = A[i * 2], z = A[i * 2 + 1];
    if (x < 4190 || x > 5160 || z < -1472 || z > -750 || D.kind.array[4 * i] === GONE) continue;
    const g = sheets.get(sheetAt(x, z)), t = tree ? forest.tree(i) : null;
    if (tree && !t) continue;
    const k = g.kind(x, z), y = g.at(x, z), h = t ? t.H : H[i * 2], r = t ? t.R : H[i * 2 + 1];
    assert.ok(Number.isFinite(y) && Number.isFinite(h) && Number.isFinite(r));
    counts.total++;
    const pit = t?.src === SRC.STREET && t.pit > 0 && k === PLACE.WALK;
    const blocked = t ? !pit && k !== PLACE.LOT && k !== PLACE.GREEN && k !== PLACE.ISLE : bushConflict(g, x, z, r, k);
    if (blocked || inPoly(macalla, x, z)) {
      counts.pavement++;
      omit[i] = 1;
      continue;
    }
    // Use the same individual and width as the drawing. Where there is
    // room for a shorter tree below a bridge, keep it at that height.
    const u = tube.along(x, z), v = tube.across(x, z);
    const hit = (radius, height) => {
      const reach = radius + .2, top = y + height + .25;
      if (u < reach && u > -185 && Math.abs(v) < 10.62 + reach && top > bayRoad(1561 + u) - 11.5) return true;
      if (u >= 0 && u < tube.span && Math.abs(v) < 12.1 + reach &&
          y < tube.height(u, true) + 10.55 && top > tube.height(u, false) - .8) return true;
      return x > 4640 && touches(x, z, reach, y - .14, top);
    };
    if (hit(r, h)) {
      let fits = false;
      if (t && !t.planes.length && t.src !== SRC.STREET) {
        for (const ratio of [.94, .88, .82, .76, .70]) {
          const v = Math.fround(Math.floor(h * ratio * FINE) / FINE);
          const q = forest.tree(i, x, z, v, t.r);
          if (!q || hit(q.R, v)) continue;
          H[i * 2] = v;
          counts.lowered++;
          fits = true;
          break;
        }
      }
      if (!fits) {
        counts.structure++;
        omit[i] = 1;
        continue;
      }
    }
    // Brush sits seven percent into the ground, as in trees/bushes.mjs.
    const seat = Math.round((y - coarse(x, z) - (t ? 0 : .07 * h)) * 100);
    assert.ok(seat > -32768 && seat < 32768);
    if (rise[i] !== seat) {
      counts.seated++;
      rise[i] = seat;
    }
  }
  console.log(tree ? 'trees' : 'bushes', counts);
  if (!out) assert.equal(counts.lowered + counts.pavement + counts.structure + counts.seated, 0);
  if (tree) trimTrees(D, omit);
  else trimBrush(b, omit);
}
if (out) fs.mkdirSync(out, { recursive: true });
for (const [file, name] of [[trees, 'trees'], [bushes, 'bushes']]) {
  const items = await again(fs.readFileSync(file));
  check(items, name === 'trees');
  if (out) fs.writeFileSync(path.join(out, name + '.bin'), pack(items), { flag: 'wx' });
}
