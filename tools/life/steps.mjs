// The station models the page receives in both load orders. The moving
// surface must stay in place when the ordinary geometry changes.
//   node tools/life/steps.mjs
import assert from 'node:assert/strict';
import { VIEWS } from '../../src/app/views.js';
import { Works } from '../../src/world/assets/landmarks/stream.js';
import { Recorder } from '../../src/world/assets/landmarks/recorder.js';
import { SPECIAL } from '../../src/world/assets/landmarks/island.mat.js';
import stations from '../../regions/soma/entrances/entries.js';
import { ALL } from '../../regions/soma/entrances/plan.js';
import { WIDE } from '../../regions/soma/entrances/plazas.plan.js';
import { flight, PITCH, PERIOD, treadY } from '../../regions/soma/entrances/rise.js';

const entrances = [...ALL.filter(e => e.moving), ...WIDE], total = entrances.length;
const seen = new Set(), same = (a, b, error = 0.003) => assert(Math.abs(a - b) < error, `${a} / ${b}`);

// The station programs wait until after the first view of Hyde Street.
const first = Object.create(Works.prototype); first.ask = () => {};
first.list = stations.map(q => ({ ...q, c: [q.at[0], q.ground + q.top / 2, q.at[1]], R: Math.hypot(q.r, q.top / 2) }));
for (const ratio of [0.5, 1, 4 / 3, 16 / 9, 2.3, 3.56, 6, 10]) {
  first.begin({ ...VIEWS.hyde, wide: Math.tan(VIEWS.hyde.fov * Math.PI / 360) * ratio });
  assert.equal(first.first.length, 0);
}

// The first landmark version can be either one. Send it through the same
// recorder, upload and exchange as a page. No graphics card is needed here.
let draws = 0, positions = 0;
for (const station of stations) {
  const build = (await station.open()).default;
  const record = near => {
    const ctx = new Recorder(near); build(ctx, near);
    assert(!ctx.page);
    return ctx.single().specials ?? [];
  };
  const versions = [record(false), record(true)];
  assert.deepEqual(versions[0], versions[1]);
  if (!versions[0].length) continue;
  assert.equal(versions[0].length, 1); draws++;
  const [{ data }] = versions[0];
  for (const nearFirst of [false, true]) {
    const put = [], ctx = {
      e: { sets: [] },
      special(kind, ...args) { return SPECIAL[kind](ctx, ...args); },
      put(name, g, { mat }) { const mesh = { g, mat }; put.push(mesh); return mesh; }
    };
    const w = {}, works = { list: [w], ctx, e: ctx.e, stand() {}, show() {}, size() {}, send: Works.prototype.send, pages: { near: { drop() {} } } };
    const show = only => { works.only = only; Works.prototype.update.call(works, { projectionMatrix: { elements: [0, 0, 0, 0, 0, 1] }, position: {} }, 900); };
    for (const near of [nearFirst, !nearFirst, true]) {
      w[near ? 'near' : 'far'] = { state: 'coming', todo: [], specials: versions[+near] };
      show(near ? 'near' : 'far');
      assert.equal(put.length, 1);
      assert(put[0].visible);
      if (near && !w.far) { show('far'); assert(!put[0].visible); }
    }
    assert.equal(ctx.e.sets.length, 1);
    const [{ g, mat }] = put, [motor] = ctx.e.sets, previous = globalThis.sf;
    try {
      globalThis.sf = { clock: 18.95, dress: { people: { residents: { base: { T: 347.36, clock: 17.4 } } } } };
      for (const dt of [0, 0.15, 0, -0.02, 18.5]) {
        globalThis.sf.clock += dt; motor.flush();
        const t = (347.36 + globalThis.sf.clock - 17.4) / PERIOD, { x, y } = mat.main.uniforms.uSteps.value;
        same(x, t - Math.floor(t), 1e-9);
        same(x - y, dt < 0.25 ? dt / PERIOD : 0, 1e-9);
      }
      let offset = 0;
      for (const f of data) {
        const e = entrances.find(e => e.x === f.x && e.z === f.z);
        assert(e); seen.add(e); assert.deepEqual(f, flight(e));
        const a = f.turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
        for (let i = 0; i <= f.count; i++) {
          const u = f.top + i * PITCH;
          same(g.attributes.iStep.getX(offset + i), u);
          for (const v of [f.left, f.right]) {
            const p = g.boundingSphere.center.clone().set(f.x + c * u - s * v, treadY(f, u), f.z + s * u + c * v);
            assert(g.boundingSphere.containsPoint(p)); positions++;
          }
        }
        offset += f.count + 2;
      }
      assert.equal(g.instanceCount, offset);
    } finally {
      if (previous === undefined) delete globalThis.sf; else globalThis.sf = previous;
      g.dispose(); mat.main.dispose(); mat.shadow.dispose();
    }
  }
}
assert.equal(seen.size, total);
console.log(stations.length, 'stations,', total, 'moving stairs in', draws, 'draws, both load orders,', positions, 'positions inside the bounds');
