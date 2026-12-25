// The PCC car down the road (level 2) and at the end of the street (level 3): the same outline and the same bands of colour, panes as dark glass, nothing inside.
import { body, band, roof, sAt, tAt, paintLine, hem, WIN, TOP, SF, SR, ZF, ZR, Y } from './pcc.shape.js';
import { span, min, max, abs, add, normal, sheet, weave, round3, lerp } from './shape.js';
import { LOOK as F, lamp } from './look.js';
import { DOOR } from './pcc.body.js';
import { xf, xb, sign } from './pcc.ends.js';
import { PIVOT } from './pcc.roof.js';
const PANE = { color: '#263632', kind: 'LAMP', metal: 7 / 255, aux: 3 / 255, rough: 0.12 } /* by night it shines as the lit cabin behind it does */, SHADE = { color: '#15130f', kind: 'PLAIN', rough: 1 }, ROOF = { ...F.roof, kind: 'PLAIN', rough: 0.6 };
const lifted = (S, d) => (s, y) => add(S(s, y), normal(S, s, y), d), quad = (m, S, a, b, y0, y1) => sheet(m, S, [a, b], [y0, y1]);
// Columns on the ends and along the side
const cols = (a, b) => [SF, SF + 0.42, SF + 0.68, SF + 0.86, SF + 1.05, SF + 1.45, sAt(-5.6), ZF, -3.2, -1.2, 1.1, 3.2, ZR, sAt(5.9), SR - 1.12, SR - 0.88, SR - 0.62, SR - 0.32, SR].filter(s => s > a + 0.05 && s < b - 0.05).reduce((o, s) => (o.splice(o.length - 1, 0, s), o), [a, b]);

export function middle(m, D) {
  m.mirrorX((M, w) => {
    const right = w > 0, all = cols(SF, SR), low = s => { const z = body(s, 0.6)[2], h = hem(z); return min(0.6, z < -6.75 ? 0.29 : h); }, out = lifted(body, 0.012), glass = lifted(body, 0.004), top = lifted(band, 0.004);
    const hemC = [SF, SF + 0.5, SF + 0.86, SF + 1.45, ...[-4.8, -4.61, -4.3, -2.45, -2.1, -1.77, 2.06, 2.33, 2.6, 4.3, 4.7, 5.04, 5.5, 6.02, 6.3].map(z => sAt(z, 0.6)), SR - 0.86, SR - 0.45, SR]; M.use(F.tint); sheet(M, body, hemC, [low, 0.62]); sheet(M, body, all, [0.72, 1.45]); sheet(M, body, all, [1.472, 1.56]); M.use(F.silver); sheet(M, body, all, [0.62, 0.72]); M.use(F.cream); sheet(M, body, all, [1.45, 1.472]); sheet(M, body, all, [1.56, 1.85, Y.lip0]); sheet(M, lifted(band, 0.004), all, [Y.lip0, Y.lip1]);
    // bumpers stand out
    M.use(F.silver); for (const [a, b] of [[SF, SF + 1.02], [SR - 0.98, SR]]) { const C = span(a, b, 4), R = [[0.02, 0.785], [0.07, 0.775], [0.07, 0.515], [0.02, 0.505]].map(([d, y]) => C.map(s => add(body(s, 0.66), normal(body, s, 0.66), a === SF ? d : d * 0.6, [0, 1, 0], y - 0.66))); weave(M, R, { out: p => [p[0], 0, p[2]] }); }
    // band of the small windows, its edge, the roof
    const c = z => sAt(z, 2.394), B = [c(-6.8), c(-6.6), c(-6.25), c(-5.7), -4, -1.3, 1.3, 4, c(5.8), c(6.2), c(6.55)], P = s => max(2.396, paintLine(body(s, 2.394)[2])); M.use(F.tint); sheet(M, band, B, [Y.lip1, P]);
    const E = [...new Set([...cols(SF, SR).filter(s => s < B[0] - 0.02 || s > B[B.length - 1] + 0.02), ...B])].sort((p, q) => p - q), t0 = s => (s < B[0] - 1e-6 || s > B[B.length - 1] + 1e-6 ? 0 : tAt(P(s))), R = [0, 0.3, 0.68, 1].map(v => E.map(s => roof(s, lerp(t0(s), 1, v)))); M.use(ROOF); weave(M, R, { out: [0.3, 1, 0], fix: { 3: E.map(() => [0, 1, 0]) } });
    // panes
    M.use(PANE); for (let k = 0; k < WIN.length; k++) if (!right || (k > 0 && (k < 8 || k > 10))) quad(M, glass, sAt(WIN[k][0]) + 0.02, sAt(WIN[k][1]) - 0.02, Y.sill + 0.02, Y.head - 0.015); for (let k = 0; k < 16; k++) if (!right || (k > 0 && (k < 8 || k > 10))) quad(M, top, c(TOP[k]) - 0.26, c(TOP[k]) + 0.26, 2.415, 2.588);
    const arched = (P, y0) => { const y = s => { let i = 0; while (i < P.length - 2 && s > P[i + 1][0]) i++; return lerp(P[i][1], P[i + 1][1], (s - P[i][0]) / (P[i + 1][0] - P[i][0])); }; sheet(M, lifted(body, 0.012), P.map(p => p[0]), [y0, y]); };
    arched([[SF + 0.04, 2.318], [SF + 0.42, 2.318], [SF + 0.68, 2.318], [SF + 0.8, 2.28], [SF + 0.86, 2.12], [SF + 0.93, 1.8]], 1.64); arched([[SR - 0.7, 2.29], [SR - 0.62, 2.33], [SR - 0.32, 2.33], [SR - 0.06, 2.33]], 1.64); arched([[sAt(5.9), 2.075], [sAt(6.2), 2.07], [sAt(6.4), 1.9], [sAt(6.5), 1.7]], 1.65);
    if (!right) quad(M, glass, sAt(-6.72), sAt(-5.96), 1.68, 2.27); else for (const [k, inset] of [['front', 0.02], ['mid', 0.02]]) { // doors with their panes in one piece
      const [a, b] = DOOR[k], W = (b - a - inset * 2) / 4; M.use(F.rubber); quad(M, lifted(body, 0.003), a, b, 0.345, 2.35); for (let i = 0; i < 4; i++) { const s0 = a + inset + i * W + 0.02, s1 = s0 + W - 0.04, g = i === 0 || i === 3 ? 0.1 : 0.07, O = lifted(body, 0.008), T = lifted(body, 0.012); M.use(F.tint); quad(M, O, s0, s1, 0.35, 1.57); M.use(F.cream); quad(M, O, s0, s1, 1.57, 2.34); M.use(PANE); quad(M, T, s0 + g * 0.6, s1 - g * 0.4, 1.63, 2.13); quad(M, T, s0 + g * 0.6, s1 - g * 0.4, 0.875, 1.15); quad(M, T, s0 + g * 0.6, s1 - g * 0.4, 0.455, 0.775); } }
    void out; void abs;
  });
  sign(m, 1, D.roll); under(m); gear(m);
  // headlamp, bell cover, tail lamps, turn signals, mirror
  const n = [0, 0, -1]; m.use(F.lens); round3(m, [0, 1.071, -7.29], n, [[0.115, 0], [0, 0.02]], 8); m.use(F.black); round3(m, [0, 1.447, -7.22], n, [[0.12, 0.08], [0, 0.13]], 7); round3(m, [0, 1.447, 6.9], [0, 0, 1], [[0.11, 0.05], [0, 0.09]], 7); m.mirrorX(M => { M.use(lamp('#7e0b0e', 0.16)); round3(M, add(body(xb(0.565, 1.316), 1.316), [0, 0, 1], 0.05), [0.25, 0, 1], [[0.085, 0], [0, 0.02]], 7); M.use(F.tint); const p = body(xf(0.68, 1.353), 1.353); M.box(0.25, 0.135, 0.1, { at: [p[0], p[1], p[2] - 0.03] }); M.use(lamp('#c4560a', 0.09)); M.quad([p[0] + 0.05, 1.33, p[2] - 0.085], [p[0] - 0.05, 1.33, p[2] - 0.085], [p[0] - 0.05, 1.38, p[2] - 0.085], [p[0] + 0.05, 1.38, p[2] - 0.085], n); });
  m.use(F.steel); m.box(0.19, 0.2, 0.04, { at: [1.005, 2.085, -7.01] }); m.rod([0.92, 2.38, -6.85], [1.005, 2.2, -7.01], 0.014, 3, { caps: false }); return m;
}
// Floor pan, trucks and what lies between them as one dark mass
function under(m) { m.use(SHADE); m.box(1.7, 0.3, 12.2, { at: [0, 0.48, -0.15] }); for (const z of [-3.467, 3.467]) { m.box(1.46, 0.2, 1.05, { at: [0, 0.2, z] }); m.box(1.3, 0.3, 2.0, { at: [0, 0.4, z] }); } m.box(1.1, 0.2, 3.4, { at: [0, 0.32, 0] }); }
// Walkways, shroud, bases and the pole that is tied down
function gear(m) {
  m.use({ color: '#24272a', kind: 'PLAIN', rough: 0.8 }); m.box(0.55, 0.1, 3.82, { at: [0, 3.146, -3.236] }); m.box(0.55, 0.1, 1.72, { at: [0, 3.146, 4.22] }); m.box(0.4, 0.12, 0.56, { at: [0, 3.29, -2.99] }); m.box(0.18, 0.1, 0.5, { at: [0, 3.46, -3.2] }); m.rod([0, 3.44, -3.4], [0, 3.505, -7.37], 0.022, 3, { caps: false });
  m.use(ROOF); weave(m, [[-0.26, 0.42, 0.1], [-0.05, 0.6, 0.28], [2.6, 0.6, 0.285], [3.35, 0.5, 0.08]].map(([z, w, h]) => [[w, 3.08, z], [w * 0.96, 3.13 + h * 0.62, z], [w * 0.66, 3.13 + h, z], [-w * 0.66, 3.13 + h, z], [-w * 0.96, 3.13 + h * 0.62, z], [-w, 3.08, z]]), { out: [0, 1, 0] }); m.quad([-0.42, 3.05, -0.26], [0.42, 3.05, -0.26], [0.28, 3.22, -0.26], [-0.28, 3.22, -0.26], [0, 0.2, -1]); m.use(F.iron); m.box(0.2, 0.12, 0.16, { at: [0, PIVOT[1] - 0.05, PIVOT[2]] });
}
// Level 3: five bands around the car, a dark strip for the windows, a dark mass below
export function away(m) {
  const C = [SF, SF + 0.72, SF + 1.1, ZF, ZR, SR - 1.05, SR - 0.62, SR], strip = (M, S, look, Y0) => { M.use(look); sheet(M, S, C, Y0); };
  m.mirrorX(M => { strip(M, body, F.tint, [0.4, 1.5]); strip(M, body, F.cream, [1.5, 1.66]); strip(M, body, { ...PANE, color: '#434740', aux: 2 / 255, rough: 0.35 }, [1.66, 2.08]); strip(M, body, F.cream, [2.08, 2.394]); strip(M, band, { ...F.tint }, [2.394, 2.74]); M.use(ROOF); weave(M, [tAt(2.74), 0.7, 1].map(t => C.map(s => roof(s, t))), { out: [0.2, 1, 0], fix: { 2: C.map(() => [0, 1, 0]) } }); });
  m.use(SHADE); m.box(1.7, 0.42, 9.2, { at: [0, 0.24, 0] }); m.use(ROOF); m.box(1.1, 0.26, 3.5, { at: [0, 3.26, 1.5] }); m.use({ color: '#24272a', kind: 'PLAIN', rough: 0.8 }); m.box(0.5, 0.1, 3.8, { at: [0, 3.15, -3.2] }); return m;
}
