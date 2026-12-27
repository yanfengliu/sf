// The south portal of the Stockton Tunnel, for decks.mjs: the two stairs from the walk in the tunnel up to Bush Street as the region has measured them (WALKS in regions/north-beach/tunnel-plan.js), and both walks through the middle of the small arched doors beside the road.
//   portal(W.walk, lines)     lines: edge → [[x, z, half, height], ...], changed in place; returns how many edges it found (of 10)
import { WALKS } from '../../../regions/north-beach/tunnel-plan.js';
const hyp = Math.hypot, WEST = [1091.46, 1239.47], EAST = [1107.43, 1236.79], FOOT = 29.215, NODE = { foot: [1089.3, 1237.9], turn: [1088.2, 1236], rest: [1089.9, 1235.7], head: [1095.9, 1234.7], top: [1097.2, 1234.5], door: [1106.5, 1236.5], foot2: [1106.3, 1235.2], turn2: [1105, 1233.2], top2: [1098.6, 1234.3] };
export function portal(W, lines) {
  let n = 0; const is = (v, [x, z]) => hyp(W.xz[v * 2] - x, W.xz[v * 2 + 1] - z) < 0.8, put = (from, to, points) => { for (let e = 0; e < W.m; e++) { const on = is(W.a[e], NODE[from]) && is(W.b[e], NODE[to]); if (!on && !(is(W.b[e], NODE[from]) && is(W.a[e], NODE[to]))) continue; const l = points.map(([x, z, y]) => [x, z, 0.75, y]); lines.set(e, on ? l : l.reverse()); n++; return; } }, [w, o] = WALKS;
  put('foot', 'turn', w.slice(0, 7)); put('turn', 'rest', w.slice(6, 8)); put('rest', 'head', w.slice(7, 9)); put('head', 'top', w.slice(8, 10)); put('foot2', 'turn2', o.slice(0, 7)); put('turn2', 'top2', o.slice(6, 10)); put('door', 'foot2', [[...EAST, FOOT], [1107.1, 1235.5, FOOT]]);
  // The walks themselves: out through the doors, and level with them where the recipe of the freeways lets go of them.
  for (let e = 0; e < W.m; e++) { const l = lines.get(e); if (!l || l.length < 10) continue; for (const [v, back] of [[W.a[e], false], [W.b[e], true]]) { const west = is(v, NODE.foot), south = is(v, NODE.door); if (!west && !south) continue; if (back) l.reverse(); while (l.length > 2 && hyp(l[0][0] - W.xz[v * 2], l[0][1] - W.xz[v * 2 + 1]) < 3.2) l.shift(); l.unshift([...(west ? WEST : EAST), 0.75, FOOT]); for (let i = 1; i < 4; i++) if (l[i] && l[i][3] !== l[i][3]) l[i][3] = FOOT; if (back) l.reverse(); n++; } }
  return n;
}
