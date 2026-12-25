// The tables outside cafés as their guests use them: where they stand says tables.json (terraces.mjs), where the chairs are src/world/things/cafe.js. The plan of a sheet (stage.mjs) keeps them, page.mjs seats people at them.
//   seating()              → [{ no, shop, as, x, z, seats, … }]     no: number over the whole city; a parklet gives two tables for four
//   settled(table, g)      → { gate: [x, z], floor: height or NaN, seats: [{ x, z, dir, up, stand: [x, z] }] }
//      gate: the point on the free sidewalk before the table; stand: where one stands beside the chair before sitting down; dir as people have it, atan2(east, south); up: height of the seat in centimetres; floor: of the deck of a parklet
import { cafe } from '../../../src/world/things/cafe.js'; import { tables } from './footways.mjs';
let all = null; export const seating = () => all ??= (() => {
  const out = []; for (const p of tables()) for (const e of p.entries) {
    if (e.as !== 'table' && e.as !== 'parklet') continue; const c = Math.cos(e.turn), s = Math.sin(e.turn), S = cafe(e).seats.map(q => { const dx = q.x - e.x, dz = q.z - e.z; return { x: q.x, z: q.z, u: dx * c - dz * s, v: dx * s + dz * c, dir: Math.atan2(-Math.sin(q.yaw), -Math.cos(q.yaw)), up: Math.round(q.h * 100) }; });
    const at = (u, v) => [e.x + u * c + v * s, e.z - u * s + v * c], add = (seats, gates, stand) => out.push({ no: out.length, shop: p.shop, as: e.as, x: e.x, z: e.z, seats, at, gates, stand });
    // On a parklet from the sidewalk through the middle or round the ends; at a table for four from its ends, at one for two from the side where the sidewalk is free.
    if (e.as === 'parklet') for (const k of [0, 4]) add(S.slice(k, k + 4), [[0, 1.55]], q => [q.u + (Math.abs(q.u) > 1.35 ? 0.55 : -0.55) * Math.sign(q.u), Math.max(-0.05, q.v)]); else { const d = (e.n > 2 ? 0.975 : 0.325) + 0.5; add(S, [[0, d], [0, -d]], (q, g) => e.n > 2 ? [q.u + Math.sign(q.u) * 0.55, q.v] : [q.u, q.v + Math.sign(g[1]) * 0.55]); }
  } return out;
})();
export function settled(t, g) { const [gate] = t.gates.map(q => [q, g.room(...t.at(...q), 'walk')]).sort((a, b) => b[1] - a[1])[0]; return { gate: t.at(...gate), floor: t.as === 'parklet' ? g.height(...t.at(...t.stand(t.seats[0], gate))) : NaN, seats: t.seats.map(q => ({ ...q, stand: t.at(...t.stand(q, gate)) })) }; }
