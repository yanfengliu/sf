import { mirror, reflect, settle, settleLines, once, stamp } from './kit.js';
import { PLACE, STY, C, Y, SIDEROW, FRONTROW, BACKROW } from './legion-stone.js';
import { walls, entablature, rear, roofs, roofThings } from './legion-walls.js';
import { pavilion } from './legion-front.js';
import { gateway, gate, plaque } from './legion-gate.js';
import { floors, paving, leaves, loggias, balustrades, portico, porticoThings, pyramid, patterns, columns, COLUMNS } from './legion-court.js';
import { figures } from './legion-figures.js';

// Legion of Honor in Lincoln Park, 1924: court of honour behind a triumphal gateway, galleries on both sides. The rotunda towards the golf course, with what is carved on the rear front beside it, is a landmark of its own (legion-round.js).
// Drawn at rest, the right half first; its mirror image is the left one. What stands on one side only comes after that; at the end everything moves to its place (PLACE).
export default (ctx, near) => {
  const G = ctx.geo(), pieces = [], piece = (name, opt) => { const g = ctx.geo(); if (near) pieces.push([name, g, opt]); return g; };
  const F = piece('legion front', { feature: 0.09 }), K = piece('legion loggias', { feature: 0.03 }), H = piece('legion portico', { feature: 0.1 }), T = piece('legion court', { feature: 0.04 });
  const B = piece('legion balusters', { feature: 0.05 }), S = piece('legion balusters, simple', { until: 16 });
  // ---- right half ----
  walls(G, F, near); entablature(G, near); roofs(G, near); pavilion(G, F, near); gateway(G, F, near); if (near) gate(F); floors(G, near); loggias(G, K, near); balustrades(ctx, G, B, S, near);
  rear(G, ctx.geo(), near); portico(ctx, G, H, near); // frames, sills and busts of the rear front: legion-round.js
  const P = patterns(ctx), all = [...COLUMNS.front, ...COLUMNS.side]; columns(G, P, all, near ? ['shaft'] : ['far']); for (const g of [G, F, K, H, B, S]) mirror(g);
  if (near) { const a = piece('legion columns, front', { feature: 0.06 }), b = piece('legion columns, right', { feature: 0.06 }), c = piece('legion columns, left', { feature: 0.06 }), d = piece('legion columns, simple', { until: 0.8 / 0.06 }); columns(a, P, COLUMNS.front.slice(0, -2), ['base', 'capital']); columns(a, P, COLUMNS.front.slice(-2), ['base', 'crown']); mirror(a); /* those of the gateway are seen from close by */ columns(b, P, COLUMNS.side, ['base', 'capital']); reflect(b, c); columns(d, P, all, ['foot', 'block']); mirror(d); }
  // ---- the whole ----
  paving(G, near); if (near) leaves(piece('legion leaves', { feature: 0.012 })); porticoThings(near ? H : G, near); roofThings(G, near);
  const W = ctx.thin(); pyramid(G, T, W, near); if (near) { plaque(F); fences(W); }
  if (near) figures(piece('legion figures', { feature: 0.24 }), H);
  ctx.put('legion', settle(G, PLACE)); for (const [name, g, opt] of pieces) if (g.n) ctx.put(name, settle(g, PLACE), opt); if (near) ctx.wires('legion fences', settleLines(W, PLACE), { round: true });
  lights(ctx);
};
// Zinc-coated pickets between the inner columns of the screens, one rail at half height and one at the foot; the gate's leaves stand open.
function fences(W) {
  W.use(0x6e7475); const z = 47.24, y0 = 116.8, y1 = 118.64; const X = [4.9, ...FRONTROW.slice(0, 6), 15.48, 17.9]; for (const s of [-1, 1]) for (let i = 0; i + 1 < X.length; i++) { const a = X[i] + (i ? 0.3 : 0), b = X[i + 1] - (i === X.length - 2 ? 0 : 0.3); if (b - a < 0.2) continue; const n = Math.max(1, Math.round((b - a) / 0.155)); for (let k = 0; k < n; k++) { const x = a + (k + 0.5) * (b - a) / n; W.seg(s * x, y0, z, s * x, y1, z, 0.011); } for (const y of [117.75, y0 + 0.06]) W.seg(s * a, y, z, s * b, y, z, 0.013); }
}
// ---- night: boxes on the lawn light the pavilions and the gateway, small spots the walls of the loggias, a cove the portico ----
const COOL = [1.37, 1, 0.56], WARM = [1.5, 0.78, 0.33]; // the light of the photograph at night: the front is amber, the loggias are paler
function lights(ctx) {
  const w = PLACE.w; for (const s of [-1, 1]) {
    ctx.flood(w(s * 20.6, 116, 61), w(s * 21.5, 122.5, 51.8), { cd: 420, tone: WARM, wide: 0.75, reach: 26 }); ctx.flood(w(s * 26, 115.4, 61.5), w(s * 25.6, 122.5, 51.8), { cd: 420, tone: WARM, wide: 0.75, reach: 26 }); ctx.flood(w(s * 7.4, 116.6, 60), w(s * 3.6, 124, 50.6), { cd: 460, tone: WARM, wide: 0.6, reach: 24 });
    for (let k = 1; k < 24; k += 3) ctx.glow(w(s * 16.9, 121.7, SIDEROW[k]), { cd: 95, tone: COOL, reach: 9 }); for (const x of [7.05, 12.15]) ctx.glow(w(s * x, 121.7, 48.6), { cd: 85, tone: COOL, reach: 8 }); for (const x of [7.5, 13]) ctx.glow(w(s * x, 121.7, 4.4), { cd: 95, tone: COOL, reach: 9 });
    ctx.glow(w(s * 3, 125.45, 8.3), { cd: 150, tone: COOL, reach: 11 });
  }
  for (const z of [47.4, 49.8]) ctx.glow(w(0, 123.5, z), { cd: 130, tone: COOL, reach: 7 });
}
