import { settle } from '../../civic-center/kit.js';
import { follow, hand, kerb, low, moved, railing } from './bars.js';
import { escalators, lift } from './lift.js';
import { AT, E0, FLIGHTS, KERBS, OUT, OUTW, P, PARAPETS, SOUTH, V, W0, Y, onC, onT } from './plan.js';
import { bridge, station } from './station.js';
import { FLOOD, SHORT, TALL, lampY, yard } from './yard.js';

// Hallidie Plaza, the sunken square at Powell Street (Lawrence Halprin & Associates, 1973; lift tower Michael Willis & Associates, 1997). The pits themselves, their walls, steps and beds are ground (ground.js); here is what stands on them.
// Edges of the pits at street level, each with the pit on its right hand; between the first and the second one steps on to the bridge of the lift.
const EDGES = [
  ['east', [[69.2, -0.85], [66, 3.9], [56.6, 3.9], [56.2, 5], [39.6, 5]], 0.1], ['east', [[37.9, 5], [33.4, 5], [33, SOUTH], [E0, SOUTH]], 0.1], ['east', [[E0, SOUTH], [E0, -27.35], P(0.92, 41.6)], 0.34], ['east', [P(5, 41.6), [25.82, -27.3], onC(OUT, -27.3), onC(OUT, -9.2), [70.9, -9.2]]],
  ['west', [[W0, -30.15], [W0, SOUTH]], 0.46], ['west', [[W0, SOUTH], [-27.85, SOUTH]]], ['west', [[-27.85, -3.95], onT(OUTW, -3.95), onT(OUTW, -26.15), [-8.45, -30.15]]],
];

export default (ctx, near) => {
  const T = { ctx, near, G: ctx.geo(), fine: near ? ctx.geo() : null, far: near ? ctx.geo() : null, B: ctx.thin(), small: near ? ctx.geo() : null, L: ctx.thin(), S: ctx.thin(), sheets: [] }, { G } = T;
  EDGES.forEach(([side, L, out = 0.05], i) => { kerb(G, follow(side, L, 0, near ? 3 : 9), { out, high: 0.12 + (i % 2) * 0.006, deep: 0.45, near }); railing(T, side, moved(L, 0.2)); });
  for (const line of PARAPETS) low(T, moved(line, 0.21).map(([u, v]) => [u, v, Y.rail])); if (near) for (const [line, y] of KERBS.slice(2, 5)) low(T, moved(line, 0.16).map(([u, v]) => [u, v, y]), 0.2);
  // handrails on both sides of every flight
  for (const [name, [a, b, w, y0, y1]] of Object.entries(FLIGHTS)) { if (name === 'passage') continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (const s of near ? [-1, 1] : [1]) { const o = [d[1] * s * (w / 2 - 0.13), -d[0] * s * (w / 2 - 0.13)], at = (p, k, y) => [p[0] + d[0] * k + o[0], p[1] + d[1] * k + o[1], y]; hand(T, [at(a, -0.3, y0), at(a, 0, y0), at(b, 0, y1), at(b, 0.3, y1)]); } }
  station(T); bridge(T); lift(T); escalators(T); yard(T);
  for (const [name, g, o] of [['plaza', G], ['plaza, small', T.fine, { feature: 0.05 }], ['plaza, from afar', T.far, { until: 16 }], ['plaza, lanterns', T.small, { feature: 0.12 }], ...T.sheets]) if (g?.n) { settle(g, ...AT); ctx.put(name, g, o); }
  const c = Math.cos(AT[2]), s = Math.sin(AT[2]); for (const M of [T.L, T.S, T.B]) for (let i = 0; i < M.n; i++) for (const Q of [M.A, M.B]) { const j = i * 4, x = Q[j], z = Q[j + 2]; Q[j] = AT[0] + x * c + z * s; Q[j + 2] = AT[1] - x * s + z * c; }
  ctx.wires('plaza railings', T.B, { round: true }); if (near) ctx.wires('plaza bars', T.L, { round: true }); if (near) ctx.wires('plaza strings', T.S, { round: true, feature: 0.04 });
  // night: white lamps on the bridge and the sidewalks, the bright station, the passage, golden light on the tower
  const at = (u, y, v) => { const [x, z] = V(u, v); return [x, y, z]; };
  for (const [u, v, h] of TALL) ctx.glow(at(u, lampY(u, v, 1) + h - 0.7, v), { cd: 420, tone: 1, reach: 14 }); for (const [u, v] of SHORT) ctx.glow(at(u, lampY(u, v) + 2.7, v), { cd: 230, tone: 1, reach: 10 });
  for (const [u, v, d, cd] of [[48.2, 7.1, 1, 430], [53.8, 7.1, 1, 340], [36, 6.4, 0, 220]]) ctx.glow(at(u, 6.2, v), { cd, tone: [1, 0.87, 0.6], reach: d ? 13 : 9 }); for (const u of [1.5, 8.5, 15.5]) ctx.glow(at(u, 8.9, -9.55), { cd: 300, tone: 1, reach: 11 });
  for (const [u, v, , to] of FLOOD) if (to) ctx.flood(at(u, 9.3, v), at(...to), { cd: 5200, tone: [1, 0.62, 0.3], wide: 0.75, reach: 24 });
};
