import { settle, settleLines } from './kit.js';
import { PLACE } from './virgin-parts.js';
import { great, small } from './virgin-domes.js';
import { front, roofs, side, yard } from './virgin-front.js';

// Holy Virgin Cathedral on Geary Boulevard: five onion domes of gold mosaic on white drums with red bands, scalloped walls, six niches with mosaics, a golden cross under the high arch.
export default (ctx, near) => {
  const part = (name, build) => { const G = ctx.geo(), g = () => near ? ctx.geo() : G, T = { G, D: g(), M: g(), W: ctx.thin(), near }; for (const X of new Set([T.G, T.D, T.M])) X.at(0, 0, 0); build(T); ctx.put(name, settle(G, PLACE)); if (!near) return; if (T.D.n) ctx.put(`${name}, details`, settle(T.D, PLACE), { feature: 0.08 }); if (T.M.n) ctx.put(`${name}, details, simple`, settle(T.M, PLACE), { until: 10 }); if (T.W.n) ctx.wires(`${name}, rails`, settleLines(T.W, PLACE), { round: true }); };
  part('virgin domes', T => { great(T, ctx); small(T, ctx); });
  part('virgin body', T => { front(T); side(T, -1); side(T, 1); roofs(T); });
  part('virgin yard', yard);
  lights(ctx);
};
// Night: the lanterns at the door and the gate; soft floods for the domes and the front. No photograph after dark was found: a guess, kept modest.
const WARM = [1.5, 0.92, 0.44], GOLD = [1.35, 0.95, 0.55];
function lights(ctx) {
  const w = PLACE.w; for (const s of [-1, 1]) ctx.glow(w(s * 2.66, 54.4, 15.25), { cd: 70, tone: WARM, reach: 9 }); ctx.glow(w(-10.86, 53.6, 14.3), { cd: 45, tone: WARM, reach: 7 });
  for (const [x, z] of [[-7.6, 9.6], [7.6, 9.6], [-7.6, -9.6], [7.6, -9.6]]) ctx.flood(w(x, 65.6, z), w(x * 0.12, 77.4, z * 0.1), { cd: 900, tone: GOLD, wide: 0.9, reach: 22 });
  ctx.flood(w(0, 51.4, 17.6), w(0, 60.8, 13.6), { cd: 700, tone: GOLD, wide: 1.1, reach: 18 });
}
