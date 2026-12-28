import { STY, plain } from '../../../src/world/assets/landmarks/kit.js';
import { frame } from '../../../src/world/assets/landmarks/parts.js';
import { AXIS, POLES, STANDARDS } from './plan.js';

const P = frame(...AXIS), TAU = 2 * Math.PI;
const IRON = 0x343432, BRASS = 0xa48755;
const metal = { sty: STY.metal, rough: 0.41 };
plain('unGranite', 'stone', { weather: [0.11, 0.25, 0.09, 0.02] });

// Frosted globe with three narrow metal straps. Each shaft is one dressed stone.
function standard(ctx, G, F, W, [u, v, h]) {
  const side = Math.sign(v), r = 0.55, y = 4.31;
  P(G, u, v, side < 0 ? Math.PI : 0, h);
  G.use(0xb9b6ab, { sty: STY.unGranite, rough: 0.67, seed: Math.floor(u) });
  G.box(-0.332, -0.11, -0.332, 0.332, 3.62, 0.332, 'bt');
  G.use(IRON, metal);
  G.cbox(0, 3.665, 0, 0.718, 0.09, 0.718);
  G.lathe(0, 0, [[0.24, 3.71], [0.16, 3.76], [0.22, 3.82]], F ? 16 : 8);
  const n = F ? 12 : 6;
  const curve = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n * Math.PI;
    return [i === n ? 0 : r * Math.sin(t), y - r * Math.cos(t)];
  });
  G.use(0xe4e7da, { sty: STY.smooth, rough: 0.48, ex: 198 });
  G.lathe(0, 0, curve, 24, { smooth: true });
  ctx.glow(P.w(u, h + y, v), { cd: 405, tone: 1, reach: 14 });
  if (!F) {
    G.use(IRON, metal);
    G.cbox(0, 3.306, 0.52, 0.4, 0.28, 0.38);
    return;
  }

  P(F, u, v, side < 0 ? Math.PI : 0, h);
  F.use(BRASS, metal); F.cyl(0, 0, 0.192, 3.732, 3.763, 18);
  F.use(IRON, metal); F.cyl(0, 0, 0.064, y + 0.542, y + 0.571, 12);
  W.use(0x383832);
  for (let j = 0; j < 3; j++) {
    const arc = [];
    for (let i = 0; i <= 24; i++) {
      const a = TAU * i / 24, x = 0.555 * Math.cos(a), z = 0.555 * Math.sin(a);
      arc.push(P.w(u + (j === 1 ? 0 : x), y + h + (j ? z : 0), v + (j === 1 ? x : j === 2 ? 0 : z)));
    }
    W.path(arc, 0.0125);
  }
  // Tilted floodlight on the garden side and its yoke.
  F.use(0x545553, metal); F.cbox(0, 3.045, 0.353, 0.137, 0.284, 0.052);
  F.tube(0, 3.07, 0.36, 0, 3.19, 0.583, 0.036, 0.036);
  for (const s of [-1, 1]) F.tube(0, 3.19, 0.58, s * 0.165, 3.22, 0.595, 0.018);
  F.use(0x343634, metal);
  const hood = (x, t, d) => [x, 3.306 + t * 0.78 - d * 0.626, 0.579 + t * 0.626 + d * 0.78];
  const corners = [[-0.2, -0.14], [0.2, -0.14], [0.2, 0.14], [-0.2, 0.14]];
  F.quad(...[...corners].reverse().flatMap(([x, t]) => hood(x, t, -0.076)));
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    F.quad(...hood(...a, -0.076), ...hood(...b, -0.076), ...hood(...b, 0.045), ...hood(...a, 0.045));
  }
  F.quad(...corners.flatMap(([x, t]) => hood(x, t, 0.045)));
  F.use(0xadafa8, { sty: STY.smooth, rough: 0.32, ex: 72 });
  F.quad(...corners.flatMap(([x, t]) => hood(0.88 * x, 0.84 * t, 0.049)));
}

// Shallow ribbed shoe and gold-coloured shaft. Both staffs were bare in the scan.
function mast(G, W, [u, v, h], near) {
  P(G, u, v, 0, h);
  const r = 0.172;
  G.use(0x6f6851, metal);
  G.lathe(0, 0, [[1.02, -0.11], [1.02, 0.039], [0.21, 0.104], [r, 0.127]], near ? 40 : 20);
  G.use(BRASS, metal);
  G.lathe(0, 0, [[r, 0.09], [0.134, 10.4], [0.059, 24.83], [0.082, 24.91]], near ? 14 : 8, { smooth: true });
  G.lathe(0, 0, [[0, 24.85], [0.103, 24.9], [0.126, 24.99], [0.088, 25.086], [0, 25.12]], near ? 14 : 8, { smooth: true });
  if (!near) return;
  W.use(0xc7ad7e);
  for (let j = 0; j < 40; j++) {
    const a = TAU * j / 40, c = Math.cos(a), s = Math.sin(a);
    W.seg(...P.w(u + 0.212 * c, h + 0.113, v + 0.212 * s), ...P.w(u + c, h + 0.047, v + s), 0.013);
  }
  G.use(0x796449, metal);
  G.cbox(0.176, 1.38, 0, 0.068, 0.24, 0.065);
  W.use(0xccbea0);
  for (const s of [-1, 1]) W.seg(...P.w(u + 0.196, h + 1.38, v + s * 0.029), ...P.w(u + 0.076, h + 24.81, v + s * 0.025), 0.008);
}

export default function promenade(ctx, near) {
  const G = ctx.geo(), F = near ? ctx.geo() : null, W = near ? ctx.thin() : null;
  for (const p of STANDARDS) standard(ctx, G, F, W, p);
  for (const p of POLES) mast(G, W, p, near);
  ctx.put('Granite standards and masts', G);
  if (F) {
    ctx.put('Finials and garden lights', F, { feature: 0.028 });
    ctx.wires('Globe straps and mast fittings', W, { round: true });
  }
}
