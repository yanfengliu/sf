// node tools/bake/interiors/check-turns.mjs
// Walk around a re-entrant corner. Room numbers are identifiers. They
// must not affect how close someone needs to get before making a turn.
import assert from 'node:assert/strict';
import { Walker } from '../../../src/world/interiors/enter.js';
import { BODY, Ways, ways } from '../../../src/world/interiors/ways.js';

function corridor(id, width) {
  const L = 4000, w = Math.round(width * 1000);
  const loop = [[0, 0], [L, 0], [L, L], [L - w, L], [L - w, w], [0, w]];
  const segs = loop.map((a, i) => {
    const b = loop[(i + 1) % loop.length], x = b[0] - a[0], z = b[1] - a[1], L = Math.hypot(x, z);
    return { a, L, t: [x / L, z / L], n: [z / L, -x / L], parts: [], doors: [] };
  });
  const P = {
    r: { a: 0, o: [0, 0], y: 0 },
    S: { house: (x, z) => [x / 1000, z / 1000] },
    zones: [{ id, use: 'corridor', y: 0, h: 3 }],
    stairs: [], doors: []
  };
  const W = new Map([[id, { loops: [loop], segs }]]);
  return new Ways(ways({ P, W, F: { pieces: [] } }));
}

function walk(id, width, hz, back) {
  const W = corridor(id, width), x = 4 - width / 2, z = width / 2;
  const line = [[0.25, z, 0], [x, z, 0], [x, 3.75, 0]];
  if (back) line.reverse();
  const g = { s: { way: line.slice(1), body: BODY }, k: 0, v: 0, still: 0, least: Infinity };
  const w = new Walker({ groundAt: () => 0 }, {});
  Object.assign(w, { h: { ways: W }, x: line[0][0], z: line[0][1], feet: 0, room: id, going: g, dt: 1 / hz });
  const frames = [];
  while (g.there === undefined) {
    assert(frames.length < hz * 12);
    const p = w.step(g);
    assert(W.free(p.x, p.z, p.y, BODY), `Crossed the wall at ${p.x}, ${p.z} in room ${id}`);
    frames.push([p.x, p.z, p.y]);
    Object.assign(w, { x: p.x, z: p.z, feet: p.y, room: p.room, over: p.over });
  }
  assert.deepEqual(frames.at(-1), line.at(-1));
  return frames;
}

let tests = 0;
for (const hz of [20, 60]) for (const width of [0.44, 0.78, 1.2]) for (const back of [false, true]) {
  const base = walk(0, width, hz, back);
  for (const room of [1, 302]) {
    assert.deepEqual(walk(room, width, hz, back), base);
    tests++;
  }
}
console.log(tests, 'identical routes at 20 and 60 Hz, narrowest turn 44 cm.');
