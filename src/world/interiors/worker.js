import { openings } from '../buildings/openings.js';
import { marker } from '../regions.js';
import { layout } from './inside.js';
import { byHand } from './byhand.js';
import { cloths } from './draped.js';
import { vast } from './facts.js';
import { blinds, cell, misfit, place, rooms, unseen } from './cell.js';
import { footOf } from './foot.js';
import { Ways, ways } from './ways.js';
import { porches } from './porch.js';
import { courtWay } from './court.js';
import { spotOf } from './sights.js';
// Plans houses and builds their rooms off the main thread. One house always goes to the same helper, which keeps its plan.
// { i, r, known }: plan house i, answers with the list of its rooms, the blinds of windows without a room, where one can walk (ways.js), and which opening of the house each street door is: [[door, number in openings()], ...]. { i, spot, ask, way }: a good place to stand in home `spot`, with way: also the street door and the way there on foot. { i, id, lod, part }: build one part of a room. { i, air: [[number of a window in openings(), how far it stands open, how hard the draught pulls, when the net goes up], ...] }: from now on these windows of the house stand open, all others are shut (airing.js); no answer. { i, drop }: forget the house.
function lead(L, W, s) { const P = L.P, [x, z] = W.toPlan(...s.at), to = (P.r.o2?.podium && courtWay(P, W, s)) || W.wayIn(x, z, P.zones[s.room].y, P.zones[s.room].home, id => P.zones[id].home); if (!to) return; const g = to.gate, a = W.toWorld(...g.at), b = W.toWorld(g.at[0] - g.n[0], g.at[1] - g.n[1]); Object.assign(s, { way: to.way, body: to.body, door: { id: g.door, x: a[0], z: a[1], y: P.r.y + g.y, n: [b[0] - a[0], b[1] - a[1]], reach: g.reach } }); }
const houses = new Map(), marks = marker(); // what people corrected by hand in a house, may hold functions, which no message carries
let late = null; // cloth on its way: everything that comes after the house that needs it waits as well, so that nothing overtakes
onmessage = async ({ data: d }) => {
  const mark = await marks; if (d.r && byHand(d.r)?.cloths) late ??= cloths(); if (late) await late; try {
    if (d.drop) { houses.delete(d.i); return; } if (d.air) { const L = houses.get(d.i); if (L) L.P.air = new Map(d.air.map(([no, k, lift, u]) => [no, { k, lift, u }])); return; } if (d.r) { const r = mark(d.r); if (r.gone || vast(r)) { postMessage({ i: d.i, rooms: [] }); return; } const ops = openings(r), L = layout(r, ops, d.known), seen = unseen(L, ops); if (misfit(seen)) { postMessage({ i: d.i, rooms: [] }); return; } houses.set(d.i, L); const foot = footOf(L.P, place), walk = ways(L); walk.porch = porches(r, walk.gates, walk.frame, r.y); postMessage({ i: d.i, rooms: rooms(L), blinds: blinds(L, ops, seen.bare), foot, ways: walk, street: L.P.doors.filter(q => q.swing).map(q => [q.id, q.swing.i]) }, foot ? [foot.a.buffer] : []); return; }
    if (d.ask !== undefined) { const L = houses.get(d.i), W = L && new Ways(ways(L)), s = L ? spotOf(L, d.spot, place, W) : null; if (s && d.way) lead(L, W, s); postMessage({ i: d.i, ask: d.ask, spot: s }); return; }
    const L = houses.get(d.i), c = L && cell(L, d.id, d.lod, d.part); for (const q of c?.sets ?? []) for (let j = q.i; j < q.i + q.m; j++) c.index[j] -= q.v; /* each set goes on the card by itself and counts from its own first corner */ postMessage({ i: d.i, id: d.id, lod: d.lod, part: d.part, c }, c ? Object.values(c).filter(ArrayBuffer.isView).map(a => a.buffer) : []);
  } catch (e) { postMessage({ i: d.i, ask: d.ask, id: d.id, lod: d.lod, part: d.part, error: String(e?.stack || e) }); }
};
