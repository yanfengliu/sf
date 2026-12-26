import { STY } from './windmill.js';

// The small house over the pumps beside the Dutch Windmill: place, size and hipped roof from the laser scan of 2023 and the aerial picture of 2022; walls and door are a guess (notes.md). x to the east, z to the south.
export default (ctx, near) => {
  const G = ctx.geo(), a = 2.75, b = 3.45, e = 10.02; G.at(-7908.4, 0, 3480.3, 0);
  G.use(0x8a867a, { sty: STY.wmCast, rough: 0.95 }); G.box(-a, 7.3, -b, a, e, b, 'bt'); G.use(0x6f6b60, { sty: STY.wmPaint, rough: 0.95 }); G.box(-a - 0.05, 7.3, -b - 0.05, a + 0.05, 8.35, b + 0.05, 'b');
  const o = [[-a - 0.3, b + 0.3], [a + 0.3, b + 0.3], [a + 0.3, -b - 0.3], [-a - 0.3, -b - 0.3]], t = [[-0.05, 0.75], [0.05, 0.75], [0.05, -0.75], [-0.05, -0.75]]; G.use(0x5f665f, { sty: STY.wmSlate, rough: 0.85 }); G.loft(o, e, t, 11.62); G.use(0x55574f, { sty: STY.wmPaint, rough: 0.85 }); G.prism(o, e - 0.16, e + 0.004, { cap: false }); G.loft([[-a + 0.05, b - 0.05], [a - 0.05, b - 0.05], [a - 0.05, -b + 0.05], [-a + 0.05, -b + 0.05]], e - 0.155, o, e - 0.16);
  // a double door to the east, louvres on the other sides
  G.at(-7908.4 + a, 0, 3480.3, Math.PI / 2); G.use(0x33473d, { sty: STY.wmPlank, rough: 0.8 }); G.box(-0.85, 7.9, 0, 0.85, 9.7, 0.03); G.use(0x7a766a, { sty: STY.wmPaint, rough: 0.85 }); for (const [x0, y0, x1, y1] of [[-0.97, 7.6, -0.85, 9.82], [0.85, 7.6, 0.97, 9.82], [-0.85, 9.7, 0.85, 9.82]]) G.box(x0, y0, 0, x1, y1, 0.07, ''); if (near) { G.use(0x1c211e, { sty: STY.wmPaint, rough: 0.9 }); G.box(-0.01, 7.9, 0.03, 0.01, 9.7, 0.036); }
  for (const [x, z, w] of [[0, b, 0], [-a, 0, -Math.PI / 2], [0, -b, Math.PI]]) { G.at(-7908.4 + x, 0, 3480.3 + z, w); G.use(0x23272a, { sty: STY.wmPaint, rough: 0.9 }); G.box(-0.5, 8.95, 0, 0.5, 9.6, 0.012); G.use(0x6e6f66, { sty: STY.wmPaint, rough: 0.8 }); const n = near ? 6 : 3; for (let i = 0; i < n; i++) { const y = 8.97 + 0.62 * i / n; G.box(-0.5, y, 0.012, 0.5, y + 0.62 / n * 0.55, 0.05, ''); } }
  ctx.put('pump house', G, {});
};
