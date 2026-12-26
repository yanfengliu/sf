import { settle, settleLines } from './kit.js';
import { PLACE, patterns } from './emanu-parts.js';
import { apse, arm, block, dome, drum } from './emanu-dome.js';
import { court, porch, portal, pylons, wings } from './emanu-porch.js';
import { awning, cloister, gate, hall, range, roofs } from './emanu-court.js';

// Temple Emanu-El of 1926: a Byzantine dome of tile on sixteen piers, four gabled arms, and before them towards Lake Street a court with a fountain, arcades and a gatehouse. Three parts, each with its fine work in pieces of its own.
export default (ctx, near) => {
  const P = patterns(ctx, near), part = (name, build) => { const G = ctx.geo(), g = () => near ? ctx.geo() : G, T = { G, D: g(), Q: g(), M: g(), R: g(), W: ctx.thin(), P, near }; if (near) G.caps = T.R; build(T); ctx.put(name, settle(G, PLACE)); if (!near) return; for (const [k, X, opt] of [['rows of tiles', T.R, { feature: 0.14 }], ['details', T.D, { feature: 0.08 }], ['carving', T.Q, { feature: 0.045 }], ['details, simple', T.M, { until: 10 }]]) if (X.n) ctx.put(`${name}, ${k}`, settle(X, PLACE), opt); if (T.W.n) ctx.wires(`${name}, rails`, settleLines(T.W, PLACE), { round: true }); };
  part('emanu dome', T => { dome(T); drum(T); block(T); arm(T, Math.PI / 2, true); arm(T, -Math.PI / 2, true); arm(T, 0, false); arm(T, Math.PI, false); apse(T); });
  part('emanu court', T => { porch(T); portal(T); pylons(T); wings(T); court(T); cloister(T); roofs(T); range(T); gate(T); awning(T); });
  part('emanu hall', hall);
  lights(ctx);
};
// Night: lanterns in portal, gate and cloisters, a pale light on the front of the porch. No photograph after dark was found, so this is a guess and stays modest.
const WARM = [1.5, 0.92, 0.44];
function lights(ctx) {
  const w = PLACE.w; ctx.glow(w(0, 73.1, 24.4), { cd: 95, tone: WARM, reach: 9 }); ctx.glow(w(0, 74.6, 57.6), { cd: 110, tone: WARM, reach: 9 }); for (const s of [-1, 1]) { for (const z of [38, 45.6]) ctx.glow(w(s * 13.2, 73.6, z), { cd: 60, tone: WARM, reach: 8 }); ctx.flood(w(s * 3.6, 74.3, 33), w(s * 1.6, 81.5, 24.4), { cd: 420, tone: WARM, wide: 1.2, reach: 17 }); }
}
