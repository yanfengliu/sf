// node tools/bake/interiors/check-halls.mjs
// A direct walk ends on the flat part of the hall. Keep a routed visit,
// an authored end point and ordinary keyboard control independent of it.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector2, Vector3 } from 'three';
import { Controls } from '../../../src/app/controls.js';
import { Walker } from '../../../src/world/interiors/enter.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';

function hall(length, rise, angle) {
  const loop = [[0, -600], [length, -600], [length, 600], [0, 600]];
  const segs = loop.map((a, i) => {
    const b = loop[(i + 1) % loop.length], x = b[0] - a[0], z = b[1] - a[1], L = Math.hypot(x, z);
    return { a, L, t: [x / L, z / L], n: [z / L, -x / L], parts: [], doors: [] };
  });
  const P = {
    r: { a: angle, o: [-91, 703], y: 0 }, S: { house: (x, z) => [x / 1000, z / 1000] },
    zones: [{ id: 7, k: 0, use: 'corridor', loops: [loop], y: 0, h: 3 }], doors: [],
    stairs: rise ? [{ from: 0, to: 1, rect: [1150, -450, 2750, 450], path: [[1150, 0, 0], [2750, 1.2, 0]], w: 900, n: 7 }] : []
  };
  const W = new Map([[7, { loops: [loop], segs }]]);
  return new Ways(ways({ P, W, F: { pieces: [] } }));
}

let tests = 0;
for (const angle of [0, -0.18, 1.71]) for (const [length, stair, low, high] of [
  [6000, false, 1.5, 1.5], [1100, false, 0.4, 0.56], [6000, true, 0.75, 0.94]
]) {
  const W = hall(length, stair, angle), [x, z] = W.toWorld(0, 0);
  W.gates.push({ door: 5, y: 0 });
  const d = { no: 2, x, z, kind: 'home', n: W.frame.slice(2, 4).map(v => -v) };
  for (const hz of [20, 60, 120, 240]) {
    const c = { cam: { position: { x, z } }, mode: 'walk', keys: new Set(), tyaw: 0, tpitch: 0, vel: new Vector3(1.2, 0, 0), lead: new Vector3(1.2, 0, 0) };
    const w = new Walker({ groundAt: () => 0 }, { open: true, expect: {} });
    w.h = { i: 1, ways: W, doors: new Map([[d.no, 5]]) };
    w.dt = 1 / hz;
    const start = options => ({ d, t: 0, into: 1.5, least: Infinity, still: 0, ...options });
    const g = w.going = start();
    w.guide(c);
    const target = g.hall ? g.into + 0.78 * 1.2 * 0.09 : g.into;
    assert(target >= low && target <= high);
    for (const extra of [0.14, 0.2]) {
      const q = W.free(target + extra, 0, 0, 0.32);
      assert(q && q.y === 0 && q.room === 7);
    }
    for (const options of [{ into: 0.74 }, { landing: true }, { d: { ...d, kind: 'shop' } }, { s: { i: 2 } }]) {
      const travel = w.going = start(options);
      w.guide(c);
      assert.equal(travel.into, options.into ?? 1.5);
    }
    c.keys.add('KeyW');
    w.guide(c);
    assert.equal(w.ended, 'left');
    tests++;
  }
}


// The interval describes usable centres after allowing for shoulders.
// Keep the actual controls' acceleration and braking on each side of it.
function land(first, last, speed, hz, phase) {
  const gate = { door: 0, room: 5, at: [0, 0], n: [1, 0], w: 0.95, reach: 0.5, y: 0 };
  const d = { no: 0, x: 0, y: 0, z: 0, n: [-1, 0], kind: 'home', open: 1 };
  const sample = (x, z) => ({ x, z, y: 0, over: 3, room: x < first ? -1 : x > last ? 6 : 5 });
  const W = {
    toPlan: (x, z) => [x, z], toWorld: (x, z) => [x, z], doors: [], gates: [gate],
    floor: sample, free: sample, walk: (a, b, h, x, z) => sample(x, z)
  };
  const h = { i: 0, y: 0, ways: W, doors: new Map([[0, 0]]) };
  const it = { open: true, hinges: {}, houses: new Map([[0, h]]), stock: { ball: () => [0, 0, 0, 8] }, at: () => null };
  const sf = { solids: { push() {} }, groundAt: () => 0, inside: it }, cam = new PerspectiveCamera();
  cam.position.set(-0.05 - phase * speed / hz, 1.68, 0);
  const c = sf.controls = Object.assign(Object.create(Controls.prototype), {
    mode: 'walk', sf, cam, speed, vel: new Vector3(speed, 0, 0), lead: new Vector3(speed, 0, 0),
    drift: new Vector3(), slide: new Vector3(), spin: new Vector2(), turn: 0, pitch: 0, tpitch: 0,
    yaw: -Math.PI / 2, tyaw: -Math.PI / 2, roll: 0, keys: new Set(), foot: 0, footV: 0, height: 1.68,
    reach: { t: 0 }, fov: 57, follow: { on: false }, zooming: { update() {} }, shoulder: { driver: { steps: speed === 1.2 ? 1 : 0 } }
  });
  const w = new Walker(sf, it);
  w.tie(c);
  w.enter(h, cam.position.x, 0, 0);
  w.going = { d, t: 0, least: Infinity, still: 0, into: 1.5 };
  for (let i = 0; i < hz * 2; i++) {
    const x = w.x;
    c.update(1 / hz);
    assert(w.x >= x - 1e-7 && w.x <= x + speed / hz + 1e-7);
  }
  assert.equal(w.ended, 'there');
  assert.equal(w.room, 5);
  assert(w.x >= first && w.x <= last);
  if (first === 0.4 && last > 0.8) {
    // The higher tread can extend 15 mm past the walker's height
    // sample. Allow a real shoe, not only the centre of the body.
    assert(w.x >= 0.41 && last - w.x > 0.235);
  }
  tests++;
}

for (const hz of [20, 60, 120, 240]) for (const speed of [1.2, 2.1]) for (const phase of [0, 0.25, 0.5, 0.75]) {
  land(0.50, 0.53, speed, hz, phase);
  land(0.50, 0.60, speed, hz, phase);
  land(0.70, 0.85, speed, hz, phase);
  land(0.40, 1.05, speed, hz, phase);
}
console.log(tests, 'hallway stops, ordinary routes and cancellations');
