// Things for work. Frames as in goods.table.js; metres for somebody of 1.75 m, whoever is smaller or taller has them drawn in their own size.
import { Shape, M, tools, PAINT, KIND } from './shapes.js'; const { lathe, loft } = tools, make = f => fine => { const s = new Shape(); f(s, fine, fine ? 1 : 0); return s; }, paint = (n, c, r, more = {}) => { M[n] = PAINT.length; PAINT.push({ c, r, ...more }); };
paint('BRISTLE', [.050, .075, .115], .9, { k: KIND.WOOD }); paint('TIPS', [.115, .135, .155], .95, { k: KIND.WOOD });
// An upright broom: y from the middle of its lower edge up the shaft, z out of its flat side, x along its width. top: where the upper hand holds it; r: radius of the shaft, half: half its width at the bottom. The lower edge is cut aslant (cut: rise per width), so that it lies flat
// on the ground when the shaft leans to the side where x is positive: towards whoever sweeps.
export const BROOM = { top: 1.24, long: 1.29, r: .0118, cut: .27, half: .148 };
export const WORK = {
  broom: make((s, f) => {
    const n = f ? 10 : 5, at = (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), q = Math.min(1.30, 1 / Math.max(Math.abs(c), Math.abs(e))), w = .098 + .050 * v, d = .0165 + .015 * v * v, x = c * q * w * (1 + .02 * Math.sin(a * 9) * v), z = e * q * d; return [x, .128 * (1 - v) + v * (x * BROOM.cut + (f ? .004 * Math.sin(a * 23) + .003 * Math.sin(a * 11 + 1) : 0)) + .010 * (1 - v) * (x / w), z]; };
    lathe(s, n, [[.0108, .150, M.PLASTIC], [BROOM.r, .152, M.PLASTIC], [BROOM.r, BROOM.long - .110, M.PLASTIC], [BROOM.r + .0016, BROOM.long - .109, M.BLACK], [BROOM.r + .0014, BROOM.long - .006, M.BLACK], [.008, BROOM.long, M.BLACK], [0, BROOM.long, M.BLACK]]);
    loft(s, [[0, .200, 0, .0150, .0150], [0, .176, 0, .0190, .0175], [0, .160, 0, .0620, .0185], [0, .148, 0, .0980, .0190], [0, .122, 0, .1030, .0195]], f ? 18 : 8, M.BLACK);
    for (const [v0, v1, m] of [[0, .72, M.BRISTLE], [.72, 1, M.TIPS]]) tools.sheet(s, (u, v) => at(u, v0 + (v1 - v0) * v), f ? 36 : 10, f && !v0 ? 3 : 1, m); if (f) tools.sheet(s, (u, v) => { const p = at(u, 1); return [p[0] * v, p[1] * v, p[2] * v]; }, 18, 1, M.TIPS);
  }),
};
