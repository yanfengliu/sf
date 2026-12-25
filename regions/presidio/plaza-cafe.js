import { letters } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { C, PI, edge, pane, railing, rounded } from './plaza-kit.js';
import { CAFE, REST, TURN, WALL, UPPER } from './plaza-lines.js';

// Bridge Cafe and rest rooms: two small streamlined houses of the visitor plaza, both with their backs to the slope of the toll plaza.
// Roofs, raised boxes and ground: laser scan of 2023. The cafe's red bands with the dark hollow, the red upstand on the tan roof, beige walls with round corners, windows in red frames:
// corner of a photograph of the bridge district. The other sides of the cafe and all of the rest rooms but the roof are guessed in the same manner (notes.md).
// Axes: x to the right for somebody who stands before the front (north-west), z out of the front (north-east, down to the plaza).
const glow = (ctx, H, list, y, cd = 24) => { for (const [x, z] of list) ctx.glow(H.w(x, y, z), { cd, tone: 0, reach: 5.5 }); };
// Window or door in a red frame that stands a little out of the wall z = w: from x0 to x1, n panes.
function light(G, near, x0, x1, y0, y1, w, n = 2, sty = 'gpPane') {
  for (let i = 0; i < n; i++) pane(G, [x0 + (x1 - x0) * i / n, w + 0.03], [x0 + (x1 - x0) * (i + 1) / n, w + 0.03], y0, y1, sty); if (!near) return;
  G.use(C.red, { sty: STY.metal, rough: 0.55 }); for (const [a, b, c, d] of [[x0 - 0.07, y0 - 0.07, x1 + 0.07, y0], [x0 - 0.07, y1, x1 + 0.07, y1 + 0.07], [x0 - 0.07, y0, x0, y1], [x1, y0, x1 + 0.07, y1]]) G.box(a, b, w, c, d, w + 0.07, 'k');
}

export function cafe(ctx, near) {
  const G = ctx.geo(), H = frame(...CAFE, TURN + PI), m = near ? 9 : 4; H(G); const roof = d => rounded(-6.55, 6.55, -3.33, 3.33, [2.5, 1.8, 0, 0], d, m), wall = d => rounded(-5.45, 5.45, -3.32, 2.2, [1.5, 0.9, 0, 0], d, m), ring = d => rounded(-5.15, 5.15, -2.2, 2.2, [1.4, 1, 0.3, 0.3], d, m);
  edge(G, roof, 52.36, 53.08, near); G.use(C.tan, { sty: STY.roof, rough: 0.95 }); G.cap2(roof(-0.09), 53.03); G.use(C.beige, { sty: STY.concrete, rough: 0.9, ao: 0.7 }); G.cap2(roof(near ? 0 : -0.01), 52.37, false);
  G.use(C.tan, { sty: STY.concrete, rough: 0.9 }); G.loft(ring(0), 53, ring(0), 53.26); G.loft(ring(-0.2), 53.26, ring(-0.2), 53); G.use(C.red, { sty: STY.metal, rough: 0.55 }); G.loft(ring(0.03), 53.24, ring(0.03), 53.33); G.loft(ring(0.03), 53.33, ring(-0.22), 53.33);
  G.use(C.beige, { sty: STY.concrete, rough: 0.9, seed: 2 }); G.box(-3.15, 53, -1.98, 2.85, 54.5, 2, 'b'); G.use(C.red, { sty: STY.metal, rough: 0.55 }); G.box(-3.21, 54.48, -2.04, 2.91, 54.58, 2.06, ''); if (near) { G.use(C.grey, { sty: STY.louvre, rough: 0.6 }); G.quad(-2.4, 53.4, 2.02, 2.1, 53.4, 2.02, 2.1, 54.25, 2.02, -2.4, 54.25, 2.02); }
  G.use(C.beige, { sty: STY.concrete, rough: 0.88, seed: 7 }); G.loft(wall(0), 48.7, wall(0), 52.4); G.use(C.red, { sty: STY.metal, rough: 0.6 }); G.loft(wall(0.025), 48.7, wall(0.025), 50.02); G.loft(wall(0.025), 50.02, wall(0), 50.02);
  // counters to the plaza, door at the left, windows at both ends
  for (const x of [-2.15, 0.25, 2.65]) { light(G, near, x - 0.95, x + 0.95, 50.72, 52.12, 2.2, 2); G.use(C.steel, { sty: STY.metal, rough: 0.4 }); G.box(x - 1.05, 50.6, 2.2, x + 1.05, 50.66, 2.56, 'k'); } light(G, near, -4.35, -3.45, 49.6, 52.12, 2.2, 1);
  for (const s of [1, -1]) { H(G, 0, 0, s * PI / 2); light(G, near, s > 0 ? -0.55 : -1.75, s > 0 ? 1.75 : 0.55, 50.72, 52.12, 5.45, 2); } H(G);
  if (near) { const L = ctx.geo(); H(L); L.use(C.red, { sty: STY.metal, rough: 0.5 }); [...'BRIDGE CAFE'].forEach((c, i) => c === ' ' || letters(L, c, -2.5 + i * 0.5, 53.1, 3.22, 0.42, { t: 0.18, d: 0.08, back: true })); ctx.put('letters', L, { feature: 0.05 }); }
  // the railing on the retaining wall behind it (the wall itself: ground.js)
  const T = ctx.thin(), Q = []; for (let u = -9.2; u < 20.4; u += near ? 1.85 : 3.7) Q.push(H.w(-u, UPPER + 0.1, -WALL)); railing(T, Q, 1.1, near ? 0.15 : 0); ctx.wires('railing', T, { round: true });
  ctx.put('bridge cafe', G); glow(ctx, H, [[-3.9, 2.75], [-1, 2.75], [1.6, 2.75], [4.4, 2.75]], 52.32);
}

export function restRooms(ctx, near) {
  const G = ctx.geo(), H = frame(...REST, TURN + PI), m = near ? 7 : 3; H(G); const main = d => rounded(-5.1, 6.5, -5.32, 5.32, [1.6, 0.2, 0.2, 1.6], d, m), bay = d => rounded(-6.5, -5.05, -2.35, 2.35, [0, 0.7, 0.7, 0], d, m), drum = d => rounded(-2.1, 2.1, -3.5, 3.5, [2.08, 2.08, 2.08, 2.08], d, m);
  const beige = seed => G.use(C.beige, { sty: STY.concrete, rough: 0.88, seed });
  for (const [out, y] of [[main, 53.36], [bay, 53.3]]) { beige(3); G.loft(out(-0.22), 48.9, out(-0.22), y - 0.7); edge(G, out, y - 0.7, y, near); G.use(C.tan, { sty: STY.roof, rough: 0.95 }); G.cap2(out(-0.09), y - 0.05); G.use(C.beige, { sty: STY.concrete, rough: 0.9, ao: 0.7 }); G.loft(out(-0.24), y - 0.69, out(near ? 0 : -0.01), y - 0.69); }
  beige(6); G.loft(drum(0), 53.2, drum(0), 54.38); G.use(C.red, { sty: STY.metal, rough: 0.55 }); G.loft(drum(0.05), 54.36, drum(0.05), 54.48); G.cap2(drum(0.05), 54.48);
  // a door for each side, high windows between them
  for (const x of [-3.4, 4.1]) light(G, near, x - 0.55, x + 0.55, 50, 52.35, 5.1, 1); for (const x of [-1.5, 0.3, 2.1]) light(G, near, x - 0.6, x + 0.6, 51.75, 52.35, 5.1, 2);
  ctx.put('rest rooms', G); glow(ctx, H, [[-3.4, 5.6], [0.3, 5.6], [4.1, 5.6]], 52.6);
}
