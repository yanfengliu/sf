// Front of the California car (the other end is the same one turned round): three flat panels with their rivets under three arched windows, the middle one a door; the round moulding between them; headlight sunk into its ring;
// bumper of oak faced with iron and the pocket of the drawbar let into it; the fender plate that hangs before the truck.
import { round3, rivets, pane, frames, run, pierced, weave, brick, lerp, span, clamp, abs, sin, cos, PI, wave } from './shape.js';
import { board, bar, rail, row, q4 } from './milan.shape.js';
import { Y, MID, PANEL, skin, arch, rect, NOSE, JOINT, POST } from './calcar.shape.js';
import { lamp } from './look.js';
export const GLASS = [1.705, 2.458, 0.030]; // panes of the front: bottom, height at the corners, rise of the arch
const TOP = 2.60, walls = () => [[PANEL(1), 0.3630, 1], [MID, JOINT, 0], [PANEL(-1), 0.3630, -1]];

// Panels, windows and corner posts
function panels(m, q, F) {
  for (const [w, mid, side] of walls()) {
    const S = skin(w), c = S.k * mid, L = w.L, s0 = Math.min(0, S.k * L), s1 = Math.max(0, S.k * L), O = arch(c, 0.236, ...GLASS, q ? 4 : 8), E = arch(c, 0.236, ...GLASS, q ? 4 : 8);
    m.use(F.maroon); if (side || q) board(m, w, q ? [0, L] : span(0, L, 3), q ? [Y.floor, 1.2, 1.602] : [Y.floor, 0.94, 1.2, 1.45, 1.602], { dent: q ? 0 : 0.012 }); else pierced(m, S, [s0, s1], [Y.floor, 1.602], Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 2 * PI; return [c + 0.104 * cos(a), 1.03 + 0.104 * sin(a)]; }), { rings: 2 });
    const g = side ? [0.047, L - 0.045] : [0.012, L - 0.012], R4 = rect(S.k * g[0], S.k * g[1], 1.634, 2.553), k = side && !q ? 0.012 : 0, Z = skin(w, -k); m.use(F.ochre);
    if (k) { pierced(m, S, [s0, s1], [1.602, TOP], R4); run(m, frames(S, R4), [[0, -k], [0, 0]]); } pierced(m, Z, k ? [Math.min(S.k * g[0], S.k * g[1]), Math.max(S.k * g[0], S.k * g[1])] : [s0, s1], k ? [1.634, 2.553] : [1.602, TOP], O.map(([a, b]) => [c + (a - c) * 1.012, b + (b < 1.8 ? -0.004 : 0.004)])); if (!q) run(m, frames(Z, E), [[0, -0.026 + k], [0, -0.004], [0.0045, 0.0005]]);
    m.use(F.glass); { const P = E.map(([a, b]) => skin(w, -0.022)(a, b)), o = m.vert(skin(w, -0.022)(c, 2.0), w.n), id = P.map(p => m.vert(p, w.n)); for (let i = 0; i < id.length; i++) m.face(o, id[(i + 1) % id.length], id[i]); }
    // inside: varnished panel below, frame round the pane above
    m.use(F.endin); board(m, w, [0, L], [Y.floor - 0.02, 1.2, 1.60], { d: -0.045, back: true }); pierced(m, skin(w, -0.045), [s0, s1], [1.60, 2.66], E, { flip: -1 }); if (!q) run(m, frames(skin(w, -0.045), E), [[0, 0], [0, 0.0238]]);
    if (q) continue;
    if (!side) { m.use(F.ochre2); run(m, frames(S, R4), [[0, 0.0008], [0.0035, 0.0008]]); } m.use(F.ochre); bar(m, w, mid - 0.246, mid + 0.246, 1.694, 1.706, -k, 0.0075 - k);
    m.use(F.gap); if (!side) for (const a of [0.0005, L - 0.0045]) board(m, w, [a, a + 0.004], [Y.floor, TOP], { d: 0.0034 });
    // rivets round every plate, painted over
    m.use(F.maroon); const X = side ? row(0.028, L - 0.022, 0.108) : row(0.026, L - 0.026, 0.111), R = [...X.flatMap(a => [[a, 1.565], [a, 0.785]]), ...row(0.785, 1.565, 0.111).slice(1, -1).flatMap(y => [[X[0], y], [X[X.length - 1], y]])]; rivets(m, R.map(([a, y]) => [w.P(a, y), w.n]), 0.0062, 0.0036, 5);
  }
  // corner posts and what stands behind them
  m.mirrorX(M => { M.use(F.ochre); if (q) M.box(0.054, TOP - Y.floor, 0.056, { at: [POST - 0.027, (TOP + Y.floor) / 2, -4.372] }); else brick(M, 0.054, TOP - Y.floor, 0.056, { at: [POST - 0.027, (TOP + Y.floor) / 2, -4.372], bevel: 0.005 }); if (!q) rivets(M, [0.83, 1.05, 1.52, 1.95, 2.42].map(y => [[POST, y, -4.378], [1, 0, 0]]), 0.007, 0.003, 5); });
  if (q) { m.use(F.black); bar(m, MID, 0, MID.L, 1.6, 1.62, 0, 0.012, { ends: false }); for (const s of [1, -1]) bar(m, PANEL(s), 0, PANEL(s).L + 0.02, 1.6, 1.62, 0, 0.012); return; }
  // half round moulding over the panels with its screws
  const B = rail([[POST + 0.004, 0, -4.396], [JOINT, 0, -NOSE], [-JOINT, 0, -NOSE], [-POST - 0.004, 0, -4.396]], 1.61); const HR = [[-0.0125, 0], [-0.011, 0.008], [-0.005, 0.0135], [0.005, 0.0135], [0.011, 0.008], [0.0125, 0]]; m.use(F.black); run(m, B, HR, { loop: false }); for (const e of [B[0], B[B.length - 1]]) pane(m, HR.map(([o, d]) => [e.p[0] + e.n[0] * d, e.p[1] + o, e.p[2] + e.n[2] * d]), [Math.sign(e.p[0]), 0, 0.2]); for (const s of [1, -1]) { const w = PANEL(s); m.use(F.screw); rivets(m, row(0.05, w.L - 0.03, 0.21).map(a => [w.P(a, 1.61, 0.0132), w.n]), 0.0045, 0.001, 5); }
}
// Hinges on one side of the door, latches of brass, bulb of the bell line
function fittings(m, F) {
  const w = MID, h = (y0, y1, use) => { const a = w.L - 0.001; m.use(use); m.rod(w.P(a, y0, 0.006), w.P(a, y1, 0.006), 0.0065, 6, { caps: true }); bar(m, w, a - 0.03, a + 0.001, y0 + 0.004, y1 - 0.004, 0, 0.0018); };
  h(1.385, 1.485, F.ribbon); h(0.880, 0.994, F.maroon); h(1.70, 1.785, F.ochre); h(2.30, 2.385, F.ochre);
  const latch = (w, a, d = 0) => { m.use(F.brass); bar(m, w, a - 0.031, a + 0.031, 1.644, 1.668, d, d + 0.005); const p = w.P(a - 0.012, 1.656, d + 0.006); round3(m, p, w.n, [[0.010, 0], [0.009, 0.014], [0, 0.017]], 8); }; latch(MID, 0.052); latch(PANEL(-1), 0.545, -0.012); latch(PANEL(1), 0.545, -0.012);
}
// Round lamp behind a black ring with six screws
export function headlight(m, q, F, D) {
  const n = MID.n, p = [0, 1.03, -NOSE]; m.use(F.black);
  if (q) { round3(m, p, n, [[0.150, 0], [0.142, 0.022], [0.066, 0.016]], 12); m.use(F.lens); round3(m, p, n, [[0.066, 0.017], [0, 0.022]], 10); return; }
  round3(m, p, n, [[0.150, 0], [0.150, 0.014], [0.144, 0.022], [0.118, 0.024], [0.110, 0.019], [0.102, -0.012], [0.090, -0.036]], 28); m.use(F.gap); round3(m, p, n, [[0.090, -0.036], [0.070, -0.040]], 20); m.use(F.dull); round3(m, p, n, [[0.079, -0.038], [0.074, -0.026], [0.064, -0.026], [0.060, -0.034]], 20); m.use(D?.lens ? { ...F.lens, decal: D.lens } : F.lens); round3(m, p, n, [[0.062, -0.033], [0.045, -0.027], [0.022, -0.023], [0, -0.022]], 18);
  // its housing and the hatch round it, seen from the gripman's place
  { const z = -NOSE + 0.0455; m.use(F.iron); round3(m, [0, 1.03, z], [0, 0, 1], [[0.112, 0], [0.112, 0.030], [0.084, 0.034], [0, 0.030]], 12); m.use(F.lining); for (const [a, b, c, d] of [[-0.250, 0.250, 1.500, 1.510], [-0.250, 0.250, 0.830, 0.840], [-0.250, -0.240, 0.840, 1.500], [0.240, 0.250, 0.840, 1.500]]) q4(m, [a, c, z + 0.0006], [b, c, z + 0.0006], [b, d, z + 0.0006], [a, d, z + 0.0006], [0, 0, 1]); }
  m.use(F.screw); rivets(m, Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * 2 * PI; return [[p[0] + 0.132 * sin(a), p[1] + 0.132 * cos(a), p[2] - 0.0235], n]; }), 0.0055, 0.002, 6);
}
// Plan of the bumper, d further in than its outer face
const bump = (d, n) => { const X = 1.20 - d, z = x => -(4.54 - 0.0972 * x * x) + d, P = [[X, 0, -4.17], [X, 0, z(X) + 0.002]]; for (let i = 1; i < n; i++) { const x = lerp(X, -X, i / n); P.push([x, 0, z(x)]); } P.push([-X, 0, z(X) + 0.002], [-X, 0, -4.17]); return P; };
export function bumper(m, q, F) {
  const n = q ? 4 : 10, A = bump(0, n), B = bump(0.010, n), C = bump(0.16, n).map(([x, , z]) => [clamp(x, -1.04, 1.04), 0, z]), up = (P, y) => P.map(([x, , z]) => [x, y, z]), from = m.count; m.use(F.bumper);
  weave(m, [up(A, Y.bump0 + 0.010), up(A, 0.68), up(A, 0.755)], { out: p => (abs(p[0]) > 1.19 ? [Math.sign(p[0]), 0, -0.2] : [0, 0, -1]) }); if (!q) { weave(m, [up(A, 0.755), up(B, Y.floor)], { out: p => [p[0] * 0.3, 1, -1] }); weave(m, [up(B, Y.bump0), up(A, Y.bump0 + 0.010)], { out: p => [p[0] * 0.3, -1, -1] }); }
  const T = q ? A : B, ty = q ? 0.755 : Y.floor; weave(m, [up(T, ty), up(C, ty)], { out: [0, 1, 0] }); weave(m, [up(T, Y.bump0), up(C, Y.bump0)], { out: [0, -1, 0] }); for (const s of [1, -1]) q4(m, [s * 1.20, Y.bump0, -4.17], [s * 1.02, Y.bump0, -4.17], [s * 1.02, ty, -4.17], [s * 1.20, ty, -4.17], [0, 0, 1]);
  if (!q) for (let i = from; i < m.count; i++) { const k = 1 + 0.35 * wave(m.pos[i * 3] * 9, m.pos[i * 3 + 1] * 23 + m.pos[i * 3 + 2] * 7); for (let c = 0; c < 3; c++) m.col[i * 4 + c] = Math.min(255, Math.round(m.col[i * 4 + c] * k)); }
  // pocket of the drawbar: a flat iron frame round a dark slot
  const [x1, x0, z, b] = [0.120, 0.076, -4.558, -4.53], [y0, h0, h1, y1] = [0.610, 0.650, 0.702, 0.742], N = [0, 0, -1], plate = (a, c, d, e, zz) => q4(m, [a, d, zz], [c, d, zz], [c, e, zz], [a, e, zz], N); m.use(F.bumper); plate(-x1, x1, y0, h0, z); plate(-x1, x1, h1, y1, z); for (const s of [1, -1]) { plate(s * x0, s * x1, h0, h1, z); q4(m, [s * x1, y0, z], [s * x1, y0, b], [s * x1, y1, b], [s * x1, y1, z], [s, 0, 0]); if (!q) q4(m, [s * x0, h0, z], [s * x0, h0, b], [s * x0, h1, b], [s * x0, h1, z], [-s, 0, 0]); }
  q4(m, [-x1, y1, z], [x1, y1, z], [x1, y1, b], [-x1, y1, b], [0, 1, 0]); if (!q) { m.use(F.worn); q4(m, [-x0, h0, z], [x0, h0, z], [x0, h0, b], [-x0, h0, b], [0, 1, 0]); m.use(F.screw); rivets(m, [1, -1].flatMap(s => [0.628, 0.724].map(y => [[s * 0.098, y, z], N])), 0.008, 0.003, 6); } m.use(F.gap); plate(-x0, x0, h0, h1, -4.5412);
}
// Fender: a plate with rounded ends and an oval hole, leaning so that its foot is in front, on dark hangers
export function fender(m, q, F) {
  const H = [[-0.655, 0.392], [-0.657, 0.338], [-0.672, 0.300], [-0.715, 0.268], [-0.760, 0.238], [-0.784, 0.200], [-0.782, 0.160], [-0.760, 0.125], [-0.722, 0.102], [-0.680, 0.092]], T = q ? H.filter((_, i) => i % 3 === 0) : H, O = [...T, ...[...T].reverse().map(([x, y]) => [-x, y])], hole = Array.from({ length: q ? 6 : 14 }, (_, i) => { const a = i / (q ? 6 : 14) * 2 * PI; return [0.040 * cos(a), 0.206 + 0.063 * sin(a)]; }), lean = 0.10;
  const at = (x, y, d = 0) => [x, y, -(4.222 - (y - 0.09) * lean) - d], n = [0, lean / Math.hypot(1, lean), -1 / Math.hypot(1, lean)];
  m.use(F.fender); m.at({ p: at(0, 0), r: [Math.atan(lean), PI, 0] }, () => { const k = Math.hypot(1, lean); m.extrude(O.map(([x, y]) => [x, y * k]), 0.016, { holes: [hole.map(([x, y]) => [x, y * k])], bevel: q ? 0 : 0.003 }); });
  if (!q) { m.use(F.screw); rivets(m, [[0.628, 0.352], [0.718, 0.175], [0.30, 0.345], [0.15, 0.125]].flatMap(([x, y]) => [[at(x, y, 0.0165), n], [at(-x, y, 0.0165), n]]), 0.011, 0.006, 6); }
  m.use(F.beam); for (const s of [1, -1]) m.box(0.07, 0.10, 0.40, { at: [s * 0.42, 0.41, -3.97] }); m.box(1.10, 0.075, 0.06, { at: [0, 0.395, -4.15] });
}
// Red lamps under the ends of the bumper on the castings that carry the steps
export function tail(m, q, F) { for (const s of [1, -1]) { m.use(F.riser); m.box(0.10, 0.012, 0.09, { at: [s * 0.93, 0.545, -4.405] }); if (!q) m.box(0.02, 0.05, 0.05, { at: [s * 0.93, 0.565, -4.38] }); m.use(F.dull); round3(m, [s * 0.93, 0.512, -4.425], [0, 0, -1], [[0.027, 0], [0.027, 0.012]], q ? 6 : 10); m.use(lamp('#8a0a0c', 0.12)); round3(m, [s * 0.93, 0.512, -4.425], [0, 0, -1], [[0.026, 0.012], [0.018, 0.030], [0, 0.036]], q ? 6 : 10); } }
export function ends(m, q, F, D) { panels(m, q, F); if (!q) fittings(m, F); headlight(m, q, F, D); bumper(m, q, F); fender(m, q, F); tail(m, q, F); }
