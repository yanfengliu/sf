// Main Library, opened in 1996 (Pei Cobb Freed; Simon Martin-Vegue Winkelstein Moris): two fronts in the manner of the Civic Center, two in that of Market Street.
// Read out of the laser points of 2023 and ten photographs, regions/civic-center/notes.md. Axes of City Hall: x east, z south.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { O, TURN, side, whole } from './plan.js';
import { fronts } from './fronts.js';
import { modern } from './modern.js';
import { roofs, forecourt } from './roofs.js';

export default function library(ctx, near) {
  const G = ctx.geo(), use = (c, s, o = {}) => G.use(c, { sty: STY[s], rough: 0.85, ...o }); fronts(G, near, use); modern(G, near, use); roofs(G, near, use); forecourt(G, near, use); lamps(G, near, use); ctx.put('library', G); whole(G);
  // rails: round the terrace on Hyde Street and behind the parapets; from afar only their long bars
  const W = ctx.thin(), line = (P, y0, h, step, r) => { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], n = near ? Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)) : 0, p = (t, y) => G.place(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t); for (const k of r) W.seg(...p(0, y0 + h * k), ...p(1, y0 + h * k), 0.022); for (let j = 0; j <= n && near; j++) W.seg(...p(j / n, y0), ...p(j / n, y0 + h), 0.026); } };
  W.use(0xb9bbb8); line([[341.4, 82.7], [352.05, 82.7], [352.05, 51.95], [341, 51.95]], 28.5, 1, 1.84, [0.25, 0.5, 0.75, 1]); line([[337.6, 40.6], [249.8, 40.6], [249.8, 90]], 42.05, 1.2, 2.76, [0.5, 1]); ctx.wires('library, rails', W, { round: true });
  // ---- after dark: the doors, the columns between them from below, the entrance on Grove Street, the lamps in Larkin Street
  for (const z of [59.9, 65.4, 70.9]) ctx.glow(G.place(245.6, 21.8, z), { cd: 260, tone: 1, reach: 9 }); for (const x of [288.3, 299.3]) ctx.glow(G.place(x, 21.8, 36.4), { cd: 220, tone: 1, reach: 9 }); ctx.glow(G.place(301.6, 21.9, 92.6), { cd: 320, tone: 1, reach: 11 });
  for (const s of [-1, 1]) { ctx.flood(G.place(243.4, 19.5, 65.4 + s * 5.5), G.place(246.6, 34, 65.4 + s * 5.5), { cd: 2600, tone: 1, wide: 0.7 }); ctx.flood(G.place(293.8 + s * 5.5, 19.5, 34.2), G.place(293.8 + s * 5.5, 34, 37.4), { cd: 2600, tone: 1, wide: 0.7 }); }
}

// The blue lamps with a golden lantern before the doors, as they stand all round the Civic Center
export const LAMPS = [57.1, 62.65, 68.2, 73.7].map(z => [238, z]);
function lamps(G, near, use) {
  side(G, 's'); for (const [x, z] of LAMPS) { use(0x1f2b45, 'metal', { rough: 0.4 }); if (near) { G.box(x - 0.42, 19, z - 0.42, x + 0.42, 19.45, z + 0.42); G.lathe(x, z, [[0.3, 19.45], [0.24, 19.9], [0.15, 20.05], [0.15, 20.3], [0.1, 20.4], [0.075, 22.35], [0.12, 22.4], [0.34, 22.5], [0.34, 22.56], [0.1, 22.62], [0.12, 22.75]], 12); } else G.lathe(x, z, [[0.3, 19], [0.1, 20.3], [0.08, 22.4], [0.3, 22.5], [0.1, 22.7]], 5);
    use(0xe9d9a8, 'smooth', { rough: 0.3, ex: 90 }); G.lathe(x, z, [[0.12, 22.75], [0.26, 22.95], [0.25, 23.2], [0.1, 23.34], [0, 23.42]], near ? 12 : 5, { smooth: true }); }
}
