// Reconnect an entrance to the near sidewalk without invalidating trips
// that start at the old junction. Install both files after checking them.
//   node tools/bake/life/street-door.mjs --out <new directory>
import assert from 'node:assert/strict';
import { entry, run } from './entry-fit.mjs';
import { WAY } from '../../../src/life/way.js';

const sheet = 'L11', old = [1796.795, 9952.176];
export function fit(stage, parts, openings) {
  const { n, raw, doors: D, i, j, end, leaf } =
    entry(sheet, old, [1799.094, 9951.809], stage, parts, openings);
  const { out: [a, b], y, clear } = leaf;
  assert.ok(!clear && Math.abs(y - 17.6775) < .01 && Math.hypot(a - .2498, b + .9683) < .002);
  const dest = n.de[j], t = n.dt[j] / 255;
  assert.equal(t, 1);
  assert.ok(!n.flights?.has(j) && !n.dclear?.[j]);
  // Project along the outward normal. The initial walk is across the
  // sidewalk, not across a traffic lane. Encode the short approach once.
  const u = end[0] - n.mid[0], v = end[1] - n.mid[1];
  const [e, , gap] = n.near(u, v, 3, e => n.kind[e] === WAY.WALK) ?? [];
  assert.ok(gap > 1 && gap < 3);
  const [at, error] = n.onto(e, u + gap * a, v + gap * b);
  assert.ok(error < .05);
  const via = n.path(e, Math.round(at * 255) / 255, dest, t, 60)?.filter(([e, l, r]) => Math.abs(l - r) * n.len[e] > .05);
  assert.ok(via?.length === 2 && via[0][0] === e && n.kind[via[1][0]] === WAY.PLAIN);
  const [cross, from, to] = via[1];
  assert.equal(Math.abs(to - from), 1);
  assert.ok(n.len[cross] > 14 && n.len[cross] < 16 && n.at(cross, .5)[2] >= 1);
  const links = [[j, via]];
  if (D.links) assert.deepEqual(D.links, links);
  D.links = links;
  for (const [d, k, [ox, oz]] of [[raw, i, [0, 0]], [D.data, j, n.mid]]) {
    const pos = d.dxz.array;
    const was = Math.hypot(pos[k * 2] + ox - old[0], pos[k * 2 + 1] + oz - old[1]) < .025;
    assert.equal(d.dy.array[k], Math.round((was ? 17.72 : y) * 50));
    pos[k * 2] = end[0] - ox;
    pos[k * 2 + 1] = end[1] - oz;
    d.dy.array[k] = Math.round(y * 50);
  }
  return { stage: i, door: j, via };
}

await run(import.meta.url, sheet, fit);
