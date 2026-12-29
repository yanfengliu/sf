// No world files. A room with a hinged door, a window, a raked wall and
// a half wall. Test the normal and the opening gaps on a reflected plan too.
import assert from 'node:assert/strict';
import { cell } from '../../../src/world/interiors/cell.js';
import { holds } from '../../../src/world/interiors/shape.js';

for (const sign of [1, -1]) {
  const loop = [[0, 0], [6000, 0], [6000, 4800], [0, 4800]];
  const segs = loop.map((a, i) => {
    const b = loop[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { a, b, L, t, n: [-t[1], t[0]], parts: [], wins: [], doors: [] };
  });
  const door = { id: 0, a: 0, b: -1, kind: 'front', p: [3500, 0], q: [4450, 0], w: 950 };
  segs[0].doors.push({ s0: 3500, s1: 4450, head: 2100, door });
  segs[0].wins.push({ s0: 1000, s1: 2200, sill: 700, head: 2120, win: { side: 0, seed: 5, cover: 0 } });
  segs[1].top = [[0, 4800, 2700, 1700]];
  segs[3].low = 1100;
  const room = { loops: [loop], area: 28.8, segs };
  const z = { id: 0, k: 0, name: 'living', use: 'room', loops: room.loops, home: 0, y: 0, h: 2.7 };
  const r = { o: [9000, 11000], a: .37, y: 31, seed: 1 };
  const S = { house: (x, z) => [sign * x / 1000, z / 1000] };
  const P = { r, S, F: { era: 'recent' }, homes: [{}], zones: [z], stairs: [], doors: [door] };
  const L = { P, W: new Map([[0, room]]), F: { pieces: [] } };
  const { opaque, glass, hung } = cell(L, 0);
  assert.ok(glass.length && hung.length);
  assert.equal(opaque.length, 4 * 8);
  const c = Math.cos(r.a), s = Math.sin(r.a), spans = [];
  for (let i = 0; i < opaque.length; i += 8) {
    const [x, v, X, V, y, Y, nx, nz] = opaque.subarray(i, i + 8);
    const at = (a, b) => Math.round(sign * ((a - r.o[0]) * c - (b - r.o[1]) * s) * 100) / 100;
    const side = (a, b) => (a - r.o[0]) * s + (b - r.o[1]) * c;
    const normal = nx * s + nz * c;
    assert.ok(Math.abs(normal) > .999 && (X - x) * nz > (V - v) * nx);
    for (const h of [side(x, v), side(X, V)]) assert.ok(Math.abs(h - (normal > 0 ? 0 : 4.8)) < .002);
    assert.ok(y > 31.025 && Y < 33.675 && Y - y > 2.63);
    spans.push([normal > 0 ? 0 : 1, ...[at(x, v), at(X, V)].sort((a, b) => a - b)]);
  }
  assert.deepEqual(spans.sort(), [[0, .03, .97], [0, 2.23, 3.47], [0, 4.48, 5.97], [1, .03, 5.97]]);
  for (const lod of [1, 2]) assert.equal(cell(L, 0, lod).opaque, undefined);
  room.lid = { H: 2700, at: x => 2700 - .12 * x, inside: (x, z) => holds(room.loops, x, z),
    parts: [{ loops: room.loops, p: [-.12, 0, 2700] }] };
  assert.equal(cell(L, 0).opaque, undefined);
}
console.log('Opaque strips clear the doorway, window, roof slope and low wall in both orientations.');
