// The LRV4 down the road (level 2) and at the end of the street (level 3): the same outline, the same bands of colour, dark panes, nothing inside. One half of the car as in lrv.shape.js.
import { HALF, K, NOSE, END, Y, BASE, RING, HOOD, side, cab, flank, winTop, winLow, redLine, base, outer, inner, ringAt, dome, glass, fascia, crownY } from './lrv.shape.js';
import { add, lerp, max, min, span, sheet, surf, weave, round3 } from './shape.js';
import { F, lamp } from './lrv.look.js';
import { PANES, CLEARY } from './lrv.body.js';
import { panto } from './lrv.roof.js';
import { cells } from './figures.js';
const PANE = { color: '#15181b', kind: 'PLAIN', rough: 0.09 }, CLEAR = { color: '#5b6064', kind: 'PLAIN', rough: 0.08 }, SHADE = { color: '#12110f', kind: 'PLAIN', rough: 1 }, LAMPS = { color: '#6e7276', kind: 'PLAIN', rough: 0.2 }, UP = [0, 1, 0], AHEAD = [0, 0, -1];
// By night a pane shines as the lit cabin behind it does through the glass
const glow = (o, a) => ({ ...o, kind: 'LAMP', metal: 6 / 255, aux: a / 255 });
const off = (S, d) => (u, v) => add(S(u, v), [1, 0, 0], d), ahead = (S, d) => (x, y) => add(S(x, y), AHEAD, d), quad = (m, S, a, b, y0, y1) => sheet(m, S, [a, b], [y0, y1]);

export function middle(m, lead, D) {
  m.mirrorX(m => {
    const band = (look, a, b, ...R) => { m.use(look); sheet(m, side, [a, b], R); };
    band(F.skirt, K, -1.1, Y.hem, Y.red); band(F.skirt, 1.06, 5.86, Y.hem, Y.red); band(F.red, K, END, Y.red, Y.band); band(F.white, K, END, Y.band, Y.sill); band(F.white, K, END, Y.head, 2.95, Y.seam); for (const [a, b] of [[K, -1.142], [3.199, 5.095], [6.575, END]]) band(F.white, a, b, Y.sill, Y.head); for (const [a, b] of [[-1.142, 3.199], [5.095, 6.575]]) band(PANE, a, b, Y.sill, Y.head); for (const [, , a, b] of PANES) { m.use(glow(CLEAR, 2)); quad(m, off(side, 0.004), a, b, ...CLEARY); }
    m.use(F.white); weave(m, [K, END].map(z => [HOOD[0], HOOD[2], HOOD[5]].map(([x, y]) => [x, y, z])), { out: [1, 0.3, 0] }); m.use(F.inner); m.quad([1.166, 3.38, END], [1.166, 3.38, K], [1.19, Y.deck, K], [1.19, Y.deck, END], [-1, 0, 0]);
    // doors: panes, rubber, joints of the shell, rain bars
    const O = off(side, 0.004); m.use(glow({ ...CLEAR, color: '#363c42' }, 4)); for (const [z, w] of [[-1.896, 0.2], [3.783, 0.19], [4.513, 0.19]]) quad(m, O, z - w, z + w, 1.07, 2.655); m.use(F.line); const line = (z, w, a, b) => sheet(m, O, [z - w, z + w], [a, ...[Y.red, Y.band, Y.sill, Y.head].filter(y => y > a && y < b), b]); line((K + NOSE) / 2, 0.015, 0.25, 2.95); line(-2.433, 0.043, 0.3, 2.94); line(4.148, 0.018, 0.3, 2.94); for (const z of [-1.364, 3.409, 4.885]) line(z, 0.007, 0.3, 2.94); line(0.3165, 0.007, 0.82, Y.seam); quad(m, O, K, END, Y.seam - 0.008, Y.seam + 0.01); for (const [a, b] of [[-2.462, -1.33], [3.345, 4.916]]) quad(m, off(side, 0.012), a, b, 2.932, 2.962);
    // side of the cab
    const C = [0, 0.35, 0.68, 1], S = (s, v) => flank(s, v); m.use(F.red); sheet(m, S, C, [() => 0.8, redLine]); m.use(F.white); sheet(m, S, C, [redLine, s => max(redLine(s) + 1e-3, winLow(s))]); m.use({ ...CLEAR, color: '#262b30' }); sheet(m, S, C, [winLow, winTop]); m.use(F.white); surf(m, (s, v) => { const y = lerp(winTop(s), base(s), v); return cab(lerp(flank(0, min(y, 2.76))[2], NOSE, s), y); }, C, [0, 1], { flip: true });
    m.use(F.skirt); const A = [[-3.47, 0.686], [-3.09, 0.68], [-2.88, 0.42], [K, 0.207]]; weave(m, [A.map(([z, y]) => cab(z, y)), A.map(([z]) => cab(z, 0.81))], { out: [1, 0, -0.4] });
  });
  // red ring, roof of the cab, glass with the sign, chin with its lamps, bumper
  const V = [0, 4, 8, BASE, 14, 17, 21], W = [...V, RING, ...V.map(i => 2 * RING - i).reverse()]; m.use(F.red); surf(m, (u, i) => ringAt(i, u), [0, 0.45, 1], W, { ev: 0.02 }); m.use(F.white); surf(m, dome, [0, 0.34, 1], W.filter(i => i >= BASE && i <= 2 * RING - BASE), { ev: 0.02 });
  m.use(F.band); const X = [-0.84, -0.545, -0.27, 0.005, 0.28, 0.555, 0.84]; sheet(m, (x, y) => glass(x * lerp(0.86, 1, min(1, (y - 1.4) / 1.3)), y), X, [1.4, 2.0, 2.65, 2.93, x => crownY(x) + 0.01]); m.use({ color: '#ffac33', rough: 0.35, kind: 'SCREEN' }); surf(m, ahead(glass, 0.012), span(0.555, -0.545, 4), [2.79, 2.926]); m.use(lead ? lamp('#ffb23a', 0.24) : lamp('#ff2414', 0.17)); for (const x of [0.666, -0.659]) quad(m, ahead(glass, 0.012), x - 0.028, x + 0.028, 2.797, 2.93); if (D?.lfig) for (const c of cells('2087', D.lfig, lead ? D.lA : D.lB)) { m.use({ ...F.band, decal: c.decal }); surf(m, ahead(glass, 0.012), [0.222 - 0.444 * c.a, 0.222 - 0.444 * c.b], [2.984, 3.1]); }
  m.use(F.chin); sheet(m, fascia, [-0.72, 0, 0.72], [0.86, 1.4]); if (D && D.stop) { m.use({ ...F.chin, decal: D.stop }); surf(m, ahead(fascia, 0.03), [0.133, -0.185], [0.916, 1.092]); m.use({ ...F.chin, decal: D.pass }); surf(m, ahead(fascia, 0.03), [-0.186, -0.695], [0.8985, 1.004]); } for (const s of [-1, 1]) { m.use(LAMPS); quad(m, ahead(fascia, 0.034), s * 0.48 - 0.15, s * 0.48 + 0.15, 1.03, 1.175); m.use(lead ? lamp('#e8eef7', 0.3) : lamp('#ff1408', 0.09)); quad(m, ahead(fascia, 0.04), s * 0.48 - 0.145, s * 0.48 + 0.145, lead ? 1.035 : 1.085, lead ? 1.07 : 1.12); }
  m.use(F.bumper); const bz = x => -3.806 + 0.25 * x * x; weave(m, [[0.69, 0.06], [0.72, 0], [0.86, 0], [0.87, 0.08]].map(([y, d]) => [-0.735, 0, 0.735].map(x => [x, y, bz(x) + d])), { out: AHEAD }); m.use(F.cast); m.box(0.48, 0.3, 0.05, { at: [-0.01, 0.44, -4.0] }); m.use(F.dull); m.box(0.84, 0.28, 0.24, { at: [0, 0.45, -3.86] }); m.use(SHADE); m.box(0.26, 0.2, 0.8, { at: [0, 0.46, -3.4] }); m.box(1.8, 0.4, 0.1, { at: [0, 0.6, -3.05] });
  // underneath: dark hull, bogies with the discs of their wheels
  m.use(SHADE); m.box(2.5, 0.52, 1.24, { at: [0, 0.54, -1.8] }); m.box(2.5, 0.52, 4.7, { at: [0, 0.54, 3.43] }); m.box(2.3, 0.02, 9.2, { at: [0, 0.81, 2.1] }); for (const z of lead ? [0, HALF] : [0]) { m.use({ ...F.frame, color: '#1d1c1b' }); m.box(1.98, 0.34, 2.3, { at: [0, 0.47, z] }); for (const e of [-0.95, 0.95]) for (const s of [-1, 1]) { m.use(F.tread); round3(m, [s * 0.8, 0.31, z + e], [s, 0, 0], [[0.31, -0.06], [0.31, 0], [0, 0.01]], 8); } }
  // roof: deck, boxes, pantograph on the leading half
  m.use(F.deck); m.quad([-1.2, Y.deck, END], [1.2, Y.deck, END], [1.2, Y.deck, K], [-1.2, Y.deck, K], UP); const box = (look, w, h, a, b, x = 0) => { m.use(look); m.box(w, h, b - a, { at: [x, Y.deck + h / 2, (a + b) / 2] }); };
  if (lead) { box(F.mesh, 1.4, 0.28, -1.45, -0.45); box(F.boxtop, 1.96, 0.315, 2.4, 5.62); box(F.lid, 0.7, 0.32, 5.76, 6.72, 0.73); box(F.lid, 0.88, 0.32, 5.76, 6.72, -0.64); panto(m, 1); } else { box(F.meshpale, 1.4, 0.28, -1.72, -0.82); box(F.slab, 1.96, 0.315, 0, 1.86); box(F.lidworn, 1.96, 0.315, 1.95, 5.03); box(F.box, 1.7, 0.18, 5.3, 6.5); }
  // joint
  m.use(F.endwall); m.mirrorX(m => weave(m, [[0.8, 2.8, 2.95, Y.seam].map(y => [side(END, y)[0], y, END]), [0.8, 2.8, 2.95, Y.seam].map(y => [1.0, y, END])], { out: [0, 0, 1] })); m.use(F.fold); const L = [[1.1, 0.8], [1.18, 1.5], [1.18, 1.9], [1.07, 2.8], [0.9, 2.97]], R = z => [...L.map(([x, y]) => [x, y, z]), ...L.map(([x, y]) => [-x, y, z]).reverse()]; weave(m, [R(END), R(HALF + 0.05)], { out: p => [p[0], p[1] - 1.9, 0] }); return m;
}

// Four walls without top and bottom
const hull = (m, w, y0, y1, a, b) => { const C = [[w, b], [w, a], [-w, a], [-w, b]]; C.forEach(([x, z], i) => { const [u, v] = C[(i + 1) % 4]; m.quad([x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]); }); };
// At the end of the street a pane and its frame, a door and its glass are one field of the colour they have together
const GLAZED = glow({ color: '#41464b', rough: 0.2 }, 2), DOOR = glow({ color: '#8f9193', rough: 0.45 }, 1);
export function away(m, lead) {
  m.mirrorX(m => {
    const row = (look, a, b, ...R) => { m.use(look); sheet(m, side, [a, b], R); }; row(F.skirt, NOSE, END, 0.3, Y.red); row(F.red, NOSE, END, Y.red, Y.band); row(F.white, NOSE, END, Y.band, Y.sill); row(DOOR, NOSE, -1.142, Y.sill, Y.head); row(GLAZED, -1.142, 3.199, Y.sill, Y.head); row(DOOR, 3.199, 5.095, Y.sill, Y.head); row(GLAZED, 5.095, END, Y.sill, Y.head); row(F.white, NOSE, END, Y.head, Y.seam); m.quad([1.277, Y.seam, END], [1.277, Y.seam, NOSE], [1.18, 3.385, NOSE], [1.18, 3.385, END], [1, 0.3, 0]);
    const S = (s, v) => flank(s, v), C = [0, 1]; m.use(F.red); sheet(m, S, C, [() => 0.8, redLine]); m.use(F.white); sheet(m, S, C, [redLine, s => max(redLine(s) + 1e-3, winLow(s))]); m.use({ ...CLEAR, color: '#262b30' }); sheet(m, S, C, [winLow, winTop]); m.use(F.white); surf(m, (s, v) => { const y = lerp(winTop(s), base(s), v); return cab(lerp(flank(0, min(y, 2.76))[2], NOSE, s), y); }, C, C, { flip: true }); m.use(F.skirt); weave(m, [[cab(-3.47, 0.686), cab(K, 0.25)], [cab(-3.47, 0.81), cab(K, 0.81)]], { out: [1, 0, -0.4] });
  });
  const I = [0, 13, 18, 32, 37, 50]; m.use(F.red); weave(m, [I.map(i => outer(i)), I.map(i => inner(i))], { out: AHEAD }); m.use(F.band); const id = I.map(i => m.vert(inner(i), [0, 0.26, -1])); for (let k = 4; k > 0; k--) m.face(id[0], id[k + 1], id[k]); m.use(F.white); surf(m, dome, [0, 1], [BASE, 14, 18, 2 * RING - 18, 2 * RING - 14, 2 * RING - BASE], { ev: 0.02 });
  m.use(lead ? lamp('#e8eef7', 0.3) : lamp('#ff1408', 0.09)); for (const s of [-1, 1]) quad(m, ahead(fascia, 0.05), s * 0.48 - 0.15, s * 0.48 + 0.15, 1.03, 1.12); m.use(SHADE); m.quad([0.9, 0.32, -3.0], [-0.9, 0.32, -3.0], [-0.72, 0.88, -3.52], [0.72, 0.88, -3.52], AHEAD);
  m.use(F.deck); m.quad([-1.2, 3.25, END], [1.2, 3.25, END], [1.2, 3.25, K], [-1.2, 3.25, K], UP); m.use(lead ? F.boxtop : F.lidworn); weave(m, [[-0.95, 3.25], [-0.95, 3.48], [0.95, 3.48], [0.95, 3.25]].map(([x, y]) => (lead ? [2.4, 6.7] : [0, 5]).map(z => [x, y, z])), { out: UP }); m.use(SHADE); for (const z of lead ? [0, HALF] : [0]) hull(m, 1.05, 0.2, 0.75, z - 1.15, z + 1.15);
  m.use(F.fold); weave(m, [[1.12, 0.8], [1.12, 2.95], [-1.12, 2.95], [-1.12, 0.8]].map(([x, y]) => [END, HALF + 0.05].map(z => [x, y, z])), { out: p => [p[0], p[1] - 1.9, 0] });
  if (lead) { m.use(F.arm); m.rod([0, 3.55, 1.32], [0, 4.495, -0.081], 0.04, 3, { caps: false }); m.rod([0, 4.495, -0.081], [0, 5.55, 2.06], 0.05, 3, { caps: false }); m.quad([-0.85, 5.6, 2.24], [0.85, 5.6, 2.24], [0.85, 5.64, 1.88], [-0.85, 5.64, 1.88], UP); } return m;
}
export const PARTS = { middle: (m, q, D) => middle(m, true, D), middleB: (m, q, D) => middle(m, false, D), away: m => away(m, true), awayB: m => away(m, false) };
