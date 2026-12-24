import { openings } from './openings.js';
import { layout } from './inside.js';
import { cell, rooms } from './cell.js';
// Plans houses and builds their rooms off the main thread. One house always goes to the same helper, which keeps its plan.
// { i, r, known }: plan house i, answers with the list of its rooms. { i, id, lod }: build one room. { i, drop }: forget the house.
const houses = new Map();
onmessage = ({ data: d }) => {
  try {
    if (d.drop) { houses.delete(d.i); return; } if (d.r) { const L = layout(d.r, openings(d.r), d.known); houses.set(d.i, L); postMessage({ i: d.i, rooms: rooms(L) }); return; }
    const L = houses.get(d.i), c = L && cell(L, d.id, d.lod); postMessage({ i: d.i, id: d.id, lod: d.lod, c }, c ? Object.values(c).filter(ArrayBuffer.isView).map(a => a.buffer) : []);
  } catch (e) { postMessage({ i: d.i, id: d.id, lod: d.lod, error: String(e?.stack || e) }); }
};
