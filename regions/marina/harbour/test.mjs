// node regions/marina/harbour/test.mjs: what must hold in every harbour, checked on the very layout the page draws.
import { layout, HARBOURS, SEA, DECK, corners, overlap, segSeg, inRing, docks, near } from './layout.js';
import PLAN from './plan.js';
import assert from 'node:assert/strict';
let bad = 0; const fail = (key, msg) => { if (bad++ < 12) console.log('FAIL', key, msg); };
const total = { boats: 0, lines: 0 };
for (const key of Object.keys(HARBOURS)) {
  const L = layout(key), M = docks(key), again = layout(key);
  assert.deepEqual(again.boats.map(b => [b.type, b.x, b.z]), L.boats.map(b => [b.type, b.x, b.z]), 'the same every time');
  // A boat overlaps no other boat and no dock, does not touch the shore and does not stand on land.
  const cells = new Map(), around = b => { const o = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) o.push(...cells.get((Math.floor(b.x / 40) + i) + ',' + (Math.floor(b.z / 40) + j)) ?? []); return o; };
  for (const b of L.boats) {
    for (const o of around(b.box)) if (overlap(b.box, o.box)) fail(key, `boat ${b.id} in boat ${o.id}`);
    const k = Math.floor(b.x / 40) + ',' + Math.floor(b.z / 40); (cells.get(k) ?? cells.set(k, []).get(k)).push(b);
    for (const d of L.deck) if (overlap(b.box, d)) fail(key, `boat ${b.id} (${b.type}) in a dock at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
    const C = corners(b.box);
    for (const [a, c] of L.shore) for (let i = 0; i < 4; i++) if (segSeg(a, c, C[i], C[(i + 1) % 4]) != null) fail(key, `boat ${b.id} on the shore at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
    if (L.ring) for (const p of [...C, [b.x, b.z]]) if (!inRing(p, L.ring)) fail(key, `boat ${b.id} outside the water at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
    for (const p of M.solid) if (inRing([b.x, b.z], p)) fail(key, `boat ${b.id} on a standing pier`);
  }
  // A dock stays on the water: the middle line of every float lies inside the harbour, its deck over and its floats under the water.
  assert.ok(DECK > SEA + 0.3 && DECK < SEA + 0.8, 'the deck rides on the water');
  if (L.ring) for (const d of L.deck) { const m = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2]; if (!inRing(m, L.ring) && !L.ring.some((a, i) => near(m, a, L.ring[(i + 1) % L.ring.length]).d < 0.5)) fail(key, `dock leaves the water at ${m[0].toFixed(0)}, ${m[1].toFixed(0)}`); }
  for (const [x, z] of L.piles) for (const b of L.boats) if (overlap(b.box, { x, z, ux: 1, uz: 0, hl: 0.18, hw: 0.18, R: 0.25 })) fail(key, `pile in boat ${b.id}`);
  // Every line ends on a dock (or a post on it) and starts on its own boat.
  for (const l of [...L.lines, ...L.cords]) {
    const b = L.boats[l.b], [qx, qy, qz] = l.q; if (Math.abs(qx) > b.B / 2 + 0.05 || Math.abs(qz) > b.L / 2 + 0.05 || qy < 0.2 || qy > 2.3) fail(key, `line not on boat ${b.id}`);
    const p = [l.p[0], l.p[2]]; if (!L.deck.some(d => { const u = (p[0] - d.x) * d.ux + (p[1] - d.z) * d.uz, v = -(p[0] - d.x) * d.uz + (p[1] - d.z) * d.ux; return Math.abs(u) <= d.hl + 0.4 && Math.abs(v) <= d.hw + 0.3; })) fail(key, `line of boat ${b.id} ends in the water at ${p[0].toFixed(1)}, ${p[1].toFixed(1)}`);
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), w = [b.x + c * qx + s * qz, b.z - s * qx + c * qz]; if (Math.hypot(w[0] - p[0], w[1] - p[1]) > 9) fail(key, `line of boat ${b.id} is ${Math.hypot(w[0] - p[0], w[1] - p[1]).toFixed(1)} m long`);
  }
  total.boats += L.boats.length; total.lines += L.lines.length;
  console.log(key.padEnd(6), 'boats', L.boats.length, 'docks', L.deck.length, 'piles', L.piles.length, 'lines', L.lines.length, 'gangways', L.gangways.length);
}
assert.ok(PLAN.west.lines.length > 100 && total.boats > 900, 'the harbours are full');
if (bad) { console.log(bad, 'faults'); process.exit(1); }
console.log('harbours: no boat in a boat, a dock or the shore, every dock on the water, every line made fast;', total.boats, 'boats');
