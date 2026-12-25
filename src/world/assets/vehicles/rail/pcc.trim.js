// Small things on the sides of the PCC car: covers, louvres, brackets, lamps, the pipe below the skirt. Positions from the line scan of car 1058.
import { body, band, sAt, SF, SR, Y, ZF, ZR } from './pcc.shape.js';
import { abs, PI, atan2, add, unit, cross, span, rounded, round3, sheet, normal, rivets, weave, run, pane, grow, lerp, brick, bend, hose } from './shape.js';
import { LOOK as F, lamp } from './look.js';
import { along, DOOR, edge } from './pcc.body.js';
import { truck } from './bogie.js';

// A raised cover with rounded corners on the side: [z0, z1] × [y0, y1], standing d proud
function cover(m, [z0, z1], [y0, y1], d, r = 0.03, k = 3) {
  const s0 = sAt(z0, 1.2), s1 = sAt(z1, 1.2), c = [(s0 + s1) / 2, (y0 + y1) / 2], L = rounded(s1 - s0, y1 - y0, r, k, c), at = (P, o) => P.map(([s, y]) => add(body(s, y), normal(body, s, y), o)), i = grow(L, -0.008), n = normal(body, ...c);
  weave(m, [at(L, -0.004), at(L, d - 0.007), at(grow(L, -0.0025), d - 0.002), at(i, d)], { loop: true, out: p => add(p, body(...c), -1) }); pane(m, at(i, d), n, {});
}
// Louvres: slats that stand out at the bottom over dark gaps
function louvres(m, [z0, z1], [y0, y1], n, q) {
  const x = y => body((z0 + z1) / 2, y)[0], h = (y1 - y0) / n; m.use(F.gap); m.quad([x(y0) + 0.001, y0, z1], [x(y0) + 0.001, y0, z0], [x(y1) + 0.001, y1, z0], [x(y1) + 0.001, y1, z1], [1, 0, 0]); if (q) return; m.use(F.tint);
  for (let i = 0; i < n; i++) { const a = y0 + h * (i + 0.34), b = y0 + h * (i + 1), u = x(a) + 0.01, v = x(b) + 0.003; m.quad([u, a, z1], [u, a, z0], [v, b, z0], [v, b, z1], unit([1, 0.03, 0])); m.quad([x(a), a, z1], [x(a), a, z0], [u, a, z0], [u, a, z1], [0, -1, 0]); }
}
// Thin joint in the sheet along one height or one position
const jointH = (m, C, y) => { m.use(F.gap); sheet(m, (s, h) => add(body(s, h), normal(body, s, h), 0.0009), C, [y - 0.0018, y + 0.0018]); }, jointV = (m, z, y0, y1) => { m.use(F.gap); const s = sAt(z, 1.2), w = 0.0018; sheet(m, (t, h) => add(body(t, h), normal(body, t, h), 0.0009), [s - w, s + w], [y0, lerp(y0, y1, 0.5), y1]); };
// Round cap with a slot
function cap(m, z, y, r) { const s = sAt(z, y), p = body(s, y), n = normal(body, s, y); m.use(F.tint); round3(m, p, n, [[r, 0], [r - 0.004, 0.006], [r * 0.62, 0.007], [r * 0.58, 0.003], [0, 0.003]], 14); m.use(F.gap); m.quad(add(p, n, 0.0042, [0, 1, 0], -0.02, [0, 0, 1], 0.004), add(p, n, 0.0042, [0, 1, 0], -0.02, [0, 0, 1], -0.004), add(p, n, 0.0042, [0, 1, 0], 0.02, [0, 0, 1], -0.004), add(p, n, 0.0042, [0, 1, 0], 0.02, [0, 0, 1], 0.004), n); }
// Holder for flags near the front corner: a folded bracket on the band of the small windows
function bracket(m) { const s = sAt(-6.52, 2.394), p = band(s, 2.47), n = normal(band, s, 2.47), a = atan2(-n[0], -n[2]); m.use(F.silver); m.at({ p: add(p, n, 0.02), r: [0, a, 0] }, () => { m.box(0.012, 0.085, 0.04, { at: [0.02, 0, 0] }); m.box(0.05, 0.02, 0.03, { at: [0, 0.035, -0.012] }); m.box(0.05, 0.02, 0.03, { at: [0, -0.035, -0.012] }); m.box(0.05, 0.1, 0.006, { at: [0, 0, 0.018] }); }); }

export function sides(m, q) {
  m.mirrorX((M, w) => {
    const right = w > 0;
    if (!q) { // the edge of the sheet shows as a line under the belt
      for (const [a, b] of right ? [[DOOR.front[1] + 0.02, DOOR.mid[0] - 0.02], [DOOR.mid[1] + 0.02, SR - 0.95]] : [[sAt(-6.6), sAt(-5.11)], [sAt(-4.96), SR - 0.95]]) jointH(M, along(a, b, 0), 1.427);
      bracket(M); jointV(M, -6.80, 0.262, 0.5); M.use(F.steel); rivets(M, [0.29, 0.34, 0.39, 0.44].map(y => { const s = sAt(-6.83, y); return [body(s, y), normal(body, s, y)]; }), 0.005, 0.0025, 4);
      for (const z of right ? [-3.55, 3.62] : [-1.83, 2.02]) jointV(M, z, edge(z) + 0.004, 0.6);
    }
    if (right) { // red lamp over the centre door, small plates
      const s = 1.094, p = band(s, 2.565), n = normal(band, s, 2.565); M.use(F.chrome); round3(M, p, n, [[0.05, -0.002], [0.048, 0.008], [0.036, 0.012]], q ? 8 : 14); M.use(lamp('#6d0a0d', 0.05)); round3(M, p, n, [[0.038, 0.008], [0.03, 0.022], [0, 0.03]], q ? 8 : 12); if (!q) { cap(M, 5.2, 1.0, 0.04); M.use(F.black); M.box(0.012, 0.05, 0.05, { at: [1.256, 0.672, 2.72] }); } return;
    }
    M.use(F.tint); cover(M, [-6.752, -6.483], [1.03, 1.385], 0.026, 0.035, q ? 1 : 3);
    if (!q) { // riveted cover of the wires that run up behind the driver
      const z0 = -5.1, z1 = -4.973; M.use(F.tint); cover(M, [z0, z1], [0.745, 1.432], 0.006, 0.006, 1); cover(M, [-5.064, -5.009], [0.79, 1.39], 0.03, 0.02, 2); M.use(F.steel); rivets(M, [z0 + 0.012, z1 - 0.012].flatMap(z => span(0.775, 1.4, 8).map(y => { const s = sAt(z, y); return [add(body(s, y), normal(body, s, y), 0.006), normal(body, s, y)]; })), 0.005, 0.0025, 4); cap(M, 0.717, 0.982, 0.045); }
    { const s = sAt(-5.06, 2.03), p = body(s, 2.03), n = normal(body, s, 2.03); M.use(F.white); round3(M, p, n, [[0.064, 0], [0.062, 0.018], [0.05, 0.04], [0.026, 0.052], [0, 0.055]], q ? 8 : 14, { squash: 0.86 }); }
    for (const [a, b] of [[0.113, 0.565], [0.624, 1.028], [1.075, 1.486]]) louvres(M, [a, b], [0.392, 0.592], 5, q); louvres(M, [1.572, 1.876], [0.292, 0.602], 8, q); louvres(M, [-0.25, 0.076], [0.292, 0.602], 8, q);
    if (q) return; jointV(M, 0.082, 0.26, 0.606); jointV(M, 1.535, 0.26, 0.606); M.use(F.steel); rivets(M, [[0.2, 0.355], [0.85, 0.355], [1.49, 0.355], [1.92, 0.32], [1.92, 0.42], [1.92, 0.53]].map(([z, y]) => [body(z, y), [1, 0, 0]]), 0.009, 0.004, 5);
    M.use(F.white); M.rod([1.2, 0.2, 0.06], [1.2, 0.2, 1.584], 0.022, 8, { caps: true }); M.use(F.steel); for (const z of [0.1, 0.462, 0.82, 1.18, 1.516]) { M.at({ p: [1.2, 0.2, z] }, () => brick(M, 0.05, 0.05, 0.03, { bevel: 0.008 })); M.rod([1.195, 0.2, z], [1.17, 0.27, z], 0.008, 4); }
  });
  return m;
}
// Underside: the pan below the floor, boxes between the trucks, both trucks, the board that keeps things off the rails, tow bar and hose below the rear bumper
export function under(m, q) {
  const y = 0.585, C = [[-6.86, 0.5], [-6.55, 0.98], [-6, 1.12], [-5, 1.18], [5, 1.18], [5.8, 1.1], [6.35, 0.86], [6.62, 0.45]]; m.use(F.grime); weave(m, C.map(([z, x]) => [[-x, y, z], [x, y, z]]), { out: [0, -1, 0] });
  for (const z of [-3.467, 3.467]) m.at({ p: [0, 0, z] }, () => truck(m, q));
  m.use(F.under); for (const [x, z, w, h, d, b] of [[-0.83, 0.82, 0.62, 0.32, 1.56, 0.255], [0.8, -0.4, 0.6, 0.3, 1.5, 0.27], [0.75, 1.5, 0.5, 0.26, 0.9, 0.3], [-0.8, -1.05, 0.5, 0.26, 1.1, 0.31], [0, 0, 0.36, 0.2, 3.2, 0.39]]) m.box(w, h, d, { at: [x, b + h / 2, z] });
  m.use(F.board); m.box(1.94, 0.09, 0.035, { at: [0, 0.145, -6.62] }); m.box(1.5, 0.16, 0.04, { at: [0, 0.19, 4.845] }); if (q) return m;
  m.use(F.under); for (const [z, h] of [[-6.6, 0.17], [4.845, 0.26]]) for (const x of [-0.5, 0.5]) { m.box(0.05, y - h, 0.012, { at: [x, (y + h) / 2, z + 0.02] }); m.rod([x, h + 0.02, z + 0.02], [x, y, z + (z < 0 ? 0.32 : -0.32)], 0.012, 5, { caps: false }); }
  m.box(0.34, 0.13, 0.5, { at: [0, 0.505, 6.4] }); m.use(F.silver); m.box(0.3, 0.11, 0.004, { at: [-0.29, 0.42, 6.76] }); m.use(F.rust); m.box(0.3, 0.11, 0.42, { at: [-0.29, 0.42, 6.547] }); m.use(F.iron); m.box(0.05, 0.06, 0.03, { at: [-0.1, 0.475, 6.76] }); m.box(0.05, 0.06, 0.03, { at: [-0.4, 0.485, 6.76] });
  // hose for the air of a second car, its cap on a chain
  m.use(F.dull); m.tube(bend([[0.3, 0.56, 6.42], [0.31, 0.47, 6.6], [0.37, 0.3, 6.68]], 0.06, 3), 0.036, 9, { caps: false }); m.use(F.iron); m.rod([0.367, 0.31, 6.677], [0.384, 0.255, 6.7], 0.044, 9); m.use(F.steel); m.rod([0.384, 0.257, 6.7], [0.396, 0.215, 6.712], 0.022, 7); m.use(F.alu); hose(m, [[0.27, 0.5, 6.62], [0.265, 0.36, 6.66], [0.285, 0.275, 6.68], [0.32, 0.31, 6.68], [0.36, 0.33, 6.68]], 0.005, 4);
  // long tubes of brake and cable along the middle
  m.use(F.dull); for (const x of [-0.24, 0.24]) m.rod([x, 0.55, -2.4], [x, 0.55, 2.4], 0.022, 5, { caps: false }); return m;
}
void SF; void ZF; void ZR; void Y; void abs; void PI; void cross; void run;
