// Things for work. Frames as in goods.table.js; metres for somebody of 1.75 m, whoever is smaller or taller has them drawn in their own size.
import { Shape, M, tools, PAINT, KIND } from './shapes.js'; const { lathe, loft, lump } = tools, make = f => fine => { const s = new Shape(); f(s, fine, fine ? 1 : 0); return s; }, paint = (n, c, r, more = {}) => { M[n] = PAINT.length; PAINT.push({ c, r, ...more }); };
paint('BRISTLE', [.050, .075, .115], .9, { k: KIND.WOOD }); paint('TIPS', [.115, .135, .155], .95, { k: KIND.WOOD }); paint('SLAT', [.46, .31, .17], .7, { k: KIND.WOOD }); paint('CRUST', [.47, .25, .085], .7, { k: KIND.FOOD }); paint('PEEL', [.72, .24, .018], .45, { k: KIND.FOOD }); paint('APPLE', [.42, .045, .022], .3); paint('CABBAGE', [.17, .28, .065], .6, { k: KIND.LEAF });
// A plain board: twelve triangles.
const board = (s, x0, x1, y0, y1, z0, z1, m) => { for (const [n, a, b, c, d] of [[[0, 1, 0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [[0, -1, 0], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]]]) { const [p, q, r, t] = [a, b, c, d].map(v => s.v(...v, ...n, m)); s.tri(p, q, r); s.tri(p, r, t); } };
// An upright broom: y from the middle of its lower edge up the shaft, z out of its flat side, x along its width. top: where the upper hand holds it; r: radius of the shaft, half: half its width at the bottom. The lower edge is cut aslant (cut: rise per width), so that it lies flat
// on the ground when the shaft leans to the side where x is positive: towards whoever sweeps.
export const BROOM = { top: 1.24, long: 1.29, r: .0118, cut: .27, half: .148 };
// A crate of 42 by 30 by 22 cm: the origin is in the middle between its two handles, which run along z at x to either side; top and deep: how far it reaches above and below them; z: half its depth, r: radius of a handle.
export const CRATE = { x: .203, z: .150, r: .0125, top: .0125, deep: .205 };
const crate = (wood, band) => make((s, f) => {
  const { x, z, r, deep } = CRATE, n = f ? 8 : 4; for (const e of [1, -1]) {
    s.rope([[e * x, 0, -z], [e * x, 0, z]], r, n, wood); board(s, e * x - .007, e * x + .007, -deep, -.047, -z + .009, z - .009, wood); if (f) for (const d of [1, -1]) board(s, e * x - .010, e * x + .010, -deep, 0, d * (z - .020) - .011, d * (z - .020) + .011, wood);
    if (f) for (const [a, b] of [[-deep, -.146], [-.133, -.074], [-.061, .006]]) board(s, -x - .012, x + .012, a, b, e * z - .0045, e * z + .0045, a > -.07 ? band : wood); else board(s, -x - .012, x + .012, -deep, .006, e * z - .0045, e * z + .0045, wood);
  } board(s, -x, x, -deep, -deep + .008, -z, z, wood);
});
// What lies in it, in the same frame; the hands need the ends for their fingers.
const heap = (rows, f, under) => make((s, fine) => { board(s, -.19, .19, -.112, -.100, -.142, .142, under); for (const [x, y, z, a, h, b, m, seed] of rows) lump(s, x, y, z, a, h, b, fine ? f : 5, m, seed, .06); });
const FRUIT = [[-.138, -.092, -.092], [-.048, -.088, -.096], [.046, -.092, -.090], [.140, -.088, -.094], [-.142, -.090, .002], [.052, -.094, .006], [.144, -.090, .000], [-.136, -.088, .094], [-.044, -.092, .092], [.050, -.088, .096], [.140, -.092, .092], [-.056, -.056, -.006], [.096, -.040, .046]].map(([x, y, z], n) => { const r = .043 + .004 * Math.sin(n * 7.3); return [x, y, z, r, r * (.93 + .06 * Math.sin(n * 3.1)), r * .99, [2, 7, 11].includes(n) ? M.APPLE : M.PEEL, n + 1]; });
export const WORK = {
  broom: make((s, f) => {
    const n = f ? 10 : 5, at = (u, v) => { const a = u * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), q = Math.min(1.30, 1 / Math.max(Math.abs(c), Math.abs(e))), w = .098 + .050 * v, d = .0165 + .015 * v * v, x = c * q * w * (1 + .02 * Math.sin(a * 9) * v), z = e * q * d; return [x, .128 * (1 - v) + v * (x * BROOM.cut + (f ? .004 * Math.sin(a * 23) + .003 * Math.sin(a * 11 + 1) : 0)) + .010 * (1 - v) * (x / w), z]; };
    lathe(s, n, [[.0108, .150, M.PLASTIC], [BROOM.r, .152, M.PLASTIC], [BROOM.r, BROOM.long - .110, M.PLASTIC], [BROOM.r + .0016, BROOM.long - .109, M.BLACK], [BROOM.r + .0014, BROOM.long - .006, M.BLACK], [.008, BROOM.long, M.BLACK], [0, BROOM.long, M.BLACK]]);
    loft(s, [[0, .200, 0, .0150, .0150], [0, .176, 0, .0190, .0175], [0, .160, 0, .0620, .0185], [0, .148, 0, .0980, .0190], [0, .122, 0, .1030, .0195]], f ? 18 : 8, M.BLACK);
    for (const [v0, v1, m] of [[0, .72, M.BRISTLE], [.72, 1, M.TIPS]]) tools.sheet(s, (u, v) => at(u, v0 + (v1 - v0) * v), f ? 36 : 10, f && !v0 ? 3 : 1, m); if (f) tools.sheet(s, (u, v) => { const p = at(u, 1); return [p[0] * v, p[1] * v, p[2] * v]; }, 18, 1, M.TIPS);
  }),
  crate: crate(M.SLAT, M.SLAT), bin: crate(M.PLASTIC, M.PLASTIC),
  fruit: heap(FRUIT, 8, M.DARK), greens: heap([[-.10, -.10, -.06, .070, .085, .066, M.CABBAGE, 1], [.02, -.10, -.065, .066, .092, .068, M.GREENS, 2], [.115, -.10, .015, .062, .078, .085, M.CABBAGE, 3], [-.105, -.10, .068, .066, .078, .062, M.GREENS, 4], [.00, -.10, .066, .072, .084, .064, M.CABBAGE, 5]], 9, M.GREENS), loaves: heap([-1.5, -.5, .5, 1.5].map((i, n) => [i * .080, -.095, (n % 2 ? .006 : -.008), .037, .074 + .006 * (n % 3), .128, M.CRUST, n + 2]), 9, M.PAPER),
};
