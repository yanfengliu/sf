import { openings } from './openings.js';
import { layout } from './inside.js';
import { blinds, cell, rooms } from './cell.js';
// Plans houses and builds their rooms off the main thread. One house always goes to the same helper, which keeps its plan.
// { i, r, known }: plan house i, answers with the list of its rooms and the blinds of windows without a room. { i, id, lod, part }: build one part of a room. { i, drop }: forget the house.
const houses = new Map();
onmessage = ({ data: d }) => {
  try {
    if (d.drop) { houses.delete(d.i); return; } if (d.r) { const ops = openings(d.r), L = layout(d.r, ops, d.known); houses.set(d.i, L); postMessage({ i: d.i, rooms: rooms(L), blinds: blinds(L, ops) }); return; }
    const L = houses.get(d.i), c = L && cell(L, d.id, d.lod, d.part); postMessage({ i: d.i, id: d.id, lod: d.lod, part: d.part, c }, c ? Object.values(c).filter(ArrayBuffer.isView).map(a => a.buffer) : []);
  } catch (e) { postMessage({ i: d.i, id: d.id, lod: d.lod, part: d.part, error: String(e?.stack || e) }); }
};
