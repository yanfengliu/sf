// node tools/bake/interiors/check-nets.mjs [house...]
// Nets before windows seen from near (close/net.js): its fine mesh takes the place of the net it was made for and of no other. A room keeps eight lights at most, so several windows side by side can share one, and then the light alone does not tell their nets apart: where they hang does (uNets and uRails in material.js; holds() is the same in words of this language).
import assert from 'node:assert/strict';
import { openings } from '../../../src/world/buildings/openings.js';
import { cell, divide } from '../../../src/world/interiors/cell.js';
import { heights, holds } from '../../../src/world/interiors/close/net.js';
import { blown, packed, unpacked } from '../../../src/world/interiors/draught.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { facts, records } from './pool.mjs';

const all = records(), known = facts(), want = process.argv.slice(2).map(Number), list = want.length ? want : [20, 125, 486, 523, ...Array.from({ length: 20 }, (_, i) => i * 37 + 5)], T = Array.from({ length: 21 }, (_, i) => i / 20); const some = []; let houses = 0, nets = 0, light = 0, worst = 0;
for (const i of list) {
  const r = all[i]; if (!r || r.gone || r.area * r.h > 6000) continue; const L = layout(r, openings(r), known[i]); houses++;
  for (const id of new Set(L.F.pieces.map(p => p.room))) {
    const own = L.F.pieces.filter(p => p.room === id), N = []; if (own.filter(p => p.kind === 'curtain').length < 5) continue; for (let k = 0; k < divide(own).length; k++) N.push(...cell(L, id, 0, k)?.nets ?? []); nets += N.length; if (some.length < 12) some.push(...N.filter(q => q.y1 - q.y0 > 1.2).slice(0, 2));
    const spot = (q, t, off, up = 0.5) => [0, 1, 2].map(c => q.at[c] + q.x[c] * (q.x0 + (q.x1 - q.x0) * t) + q.n[c] * off + (c === 1 ? q.y0 + (q.y1 - q.y0) * up : 0));
    for (const a of N) { for (const off of a.air ? [0, 0.6, 1.2] : [0.015, 0.045]) for (const up of [0, 1]) for (const t of T) assert.ok(holds(a, spot(a, t, off, up), a.air), `house ${i}, room ${id}: a net does not know its own cloth`);
      // Where two of them meet at the corner of a bay they hang through each other for a hand's breadth; nothing else of the neighbour may go.
      for (const b of N) if (b !== a && b.light === a.light) { light++; const share = Math.max(...[0, 0.5, 1].map(up => T.filter(t => holds(a, spot(b, t, 0.03, up), b.air)).length / T.length)), turned = a.n[0] * b.n[0] + a.n[2] * b.n[2] < 0.98; worst = Math.max(worst, share); assert.ok(share <= (turned ? 0.15 : 0), `house ${i}, room ${id}: a net takes ${Math.round(share * 100)} % of its neighbour's cloth away`); } }
  }
}
// The same with the window wide open on either side of the house: the cloth flies nearly as far as it is long, and all of it still belongs to its own net.
let far = 0; for (const a of some) for (const k of [0.32, 0.64, 0.98]) { const L = a.y1 - a.y0 + 0.1, b = { ...a, L, air: packed(k, 3) }, [pull, u] = unpacked(b.air); for (let t = 0; t < 34; t += 0.21) for (const w of [0.02, 0.5, 0.98]) for (const v of [0.3, 0.6, 0.85, 1]) { const x = a.x0 + (a.x1 - a.x0) * w, [z, y] = blown(v * L, L, x, pull, a.seed / 255, t, u), p = [0, 1, 2].map(c => a.at[c] + a.x[c] * x + a.n[c] * (0.03 + z) + (c === 1 ? a.y1 - y : 0)); far = Math.max(far, z); if (p[1] > heights(b)[0]) assert.ok(holds(b, p, b.air), `a net ${L.toFixed(2)} m long, ${z.toFixed(2)} m from its wall, is drawn twice`); } }
assert.ok(far > 1.3, `the longest reach tried is only ${far.toFixed(2)} m`);
assert.ok(light || want.length, 'no two nets of the sample share a light'); console.log(`Nets that share a light are told apart: ${nets} nets in ${houses} houses, ${light / 2} pairs before one light, at most ${Math.round(worst * 100)} % of a neighbour taken, at the corner of a bay; the longest flies ${far.toFixed(2)} m into the room and stays whole: passed.`);
