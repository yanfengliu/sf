// Southard Place. The city lane used for walking ends inside a bay house.
// The mapped service lane in life/roads.json ends in paving, 6.7 m west.
// Keep the virtual stop at the public end of the lane. It is not the
// entrance of that bay house. Its household and schedule stay unchanged.
import assert from 'node:assert/strict';
import { WAY } from '../../../src/life/way.js';
import { Net } from '../../../src/world/life/net.js';
import { realign } from './public-stairs.mjs';

const old = [40.10, -5.70], tip = [33.50, -4.60];
const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < .04;
const point = (a, i, m) => [a[i * 2] + m[0], a[i * 2 + 1] + m[1]];
const only = (a, ok) => {
  const rows = [];
  for (let i = 0; i < a.length; i++) if (ok(a[i], i)) rows.push(i);
  assert.equal(rows.length, 1, 'Southard lane or stop changed');
  return rows[0];
};

// Call with the results of again() for the stage and page of J3, after
// the other stair fits. realign preserves turns written in the day files.
export async function southard(stage, parts) {
  const n = new Net(parts);
  assert.equal(n.name, 'J3');
  assert.equal(stage.sheet, n.name);
  const edge = only(n.kind, (kind, i) => kind === WAY.ROAD &&
    near(point(n.xz, n.first[i], n.mid), [41.60, 43.30]) &&
    near(point(n.xz, n.first[i + 1] - 3, n.mid), [34.05, -.79]));
  assert.equal(n.first[edge + 1] - n.first[edge], 5);
  assert.ok(!n.a.includes(n.b[edge]) && n.b.indexOf(n.b[edge]) === n.b.lastIndexOf(n.b[edge]));
  assert.ok(!n.ae.includes(edge), 'lane now serves an area');
  const d = Object.fromEntries(Object.entries(stage.data).map(([k, v]) => [k, v.array]));
  const fitted = near(point(n.xz, n.first[edge + 1] - 1, n.mid), tip);
  function fit(q, mid, e, share) {
    const i = only(q.de, v => v === e), line = [];
    assert.equal(q.dy[i], -32768, 'virtual stop now has a sill');
    assert.equal(q.dt[i], share);
    assert.ok(near(point(q.dxz, i, mid), fitted ? tip : old));
    for (let k = q.first[edge]; k < q.first[edge + 1]; k++)
      line.push([...point(q.xz, k, mid), q.half[k]]);
    assert.equal(line.length, 5);
    assert.ok(near(line[2], [34.05, -.79]) && near(line[4], fitted ? tip : old));
    assert.ok(near(line[3], fitted ? [34, -1.22] : [34.54, -1.52]));
    line[3] = [34, -1.22, line[3][2]];
    line[4] = [...tip, line[4][2]];
    return { i, mid, q, route: new Map([[edge, line]]) };
  }
  const before = fit(d, [0, 0], d.edge[edge], 1), page = fit(n, n.mid, edge, 255);
  if (!fitted) {
    await realign(n, stage.data, parts, before.route, page.route);
    for (const { q, mid, i } of [before, page]) q.dxz.set([tip[0] - mid[0], tip[1] - mid[1]], 2 * i);
  }
  return { edge, stage: before.i, door: page.i, fitted };
}
