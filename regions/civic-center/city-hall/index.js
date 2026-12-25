import { glow } from '../../../src/world/assets/landmarks/kit.js';
import { copy, settle } from '../kit.js';
import { AT, HALF } from './plan.js';
import { wings } from './walls.js';
import { east, west } from './portico.js';
import { roofs } from './roofs.js';
import { dome } from './dome.js';

// City Hall. Everything is drawn at rest, in the building's own axes (plan.js), and turned into its place at the very end.
export default (ctx, near) => {
  const make = () => ctx.geo(), put = (name, g, o) => { settle(g, ...AT); ctx.put(name, g, o); }, W = ctx.thin();
  const { G, SS } = wings(ctx, near, put);
  for (const [f, turn, name] of [[east, HALF, 'east'], [west, -HALF, 'west']]) { const F = near ? make() : null, R = near ? make() : null; for (const g of [G, F, SS, R]) g?.at(0, 0, 0, turn); f(G, near, F, SS, R); if (near) { copy(F.at(0, 0, 0, 0), R); put(`city hall ${name} portico carving`, F, { feature: 0.045 }); } }
  const F = near ? make() : null, B = near ? make() : null; roofs(G, near, F, SS, make); dome(G, near, F, B, SS, W);
  // The floodlights stand at the foot of the walls behind the columns: the light fades upwards.
  for (const g of [G, SS, F]) if (g) glow(g, 0, (x, y, z, e) => e < 25 || e > 60 ? e : y > 28 && y < 42 ? e * (1 - 0.3 * (y - 28.3) / 13.4) : y > 54 && y < 67.5 ? e * (1 - 0.3 * (y - 54.6) / 12.4) : e);
  put('city hall', G); if (near) { put('city hall dome carving', F, { feature: 0.05 }); put('city hall dome balusters', B, { feature: 0.045 }); put('city hall from afar', SS, { until: 17.8 }); }
  const c = Math.cos(AT[2]), s = Math.sin(AT[2]); for (const [x, y, z] of [[50.3, 25.85, 10.74], [50.3, 25.85, -10.74], [-53.2, 26.25, 10.78], [-53.2, 26.25, -10.78]]) ctx.glow([AT[0] + x * c + z * s, y, AT[1] - x * s + z * c], { cd: 260, tone: 2, reach: 16, seen: 0.2 }); // the lanterns beside the steps
  for (let i = 0; i < W.n; i++) for (const M of [W.A, W.B]) { const j = i * 4, x = M[j], z = M[j + 2]; M[j] = AT[0] + x * c + z * s; M[j + 2] = AT[1] - x * s + z * c; } ctx.wires('city hall gallery and ribs', W, { round: true });
};
