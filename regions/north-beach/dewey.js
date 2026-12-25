// The Dewey Monument in the middle of Union Square (1903): pedestal, shaft and capital of pale granite by Newton Tharp, on top Victory with trident and wreath by Robert Aitken, in bronze.
// Heights from the laser scan of 2023 (tip of the trident 53.83 m above the sea, abacus 47.9), widths of pedestal and shaft from photographs. The figure is modelled anew after its outline from two sides.
import { STY, ball, letters, plain, ribbon, shade } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { body, egg, limb, place, sculpt } from './sculpt.js';
import { AT, TURN } from './union-plan.js';

plain('dmStone', 'concrete', { joint: [0, 2.32, 0.012, 0.22], weather: [0.1, 0.2, 0.08, 0] });
plain('dmBlock', 'concrete', { weather: [0.12, 0.22, 0.09, 0] });
plain('dmBronze', 'metal', { weather: [0.22, 0.24, 0.2, 0] });
const { PI, atan2, cos, hypot, max, min, sin } = Math, clamp = (x, a, b) => min(b, max(a, x));

// Victory stands on one foot and leans into the wind that carries dress and other leg behind her. x to her left (east), y up from the ball, z ahead (south).
const HAND = [0.3, 3.5, 0.36], ROD = [-0.33, 0.95, -0.32], along = (t, a = 0, b = 0) => { const l = hypot(...ROD), d = ROD.map(k => k / l), s = [d[2] / hypot(d[0], d[2]), 0, -d[0] / hypot(d[0], d[2])], u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]]; return HAND.map((h, i) => h + d[i] * t + s[i] * a + u[i] * b); };
const victory = cell => {
  const wind = (x, y, z) => { const p = 2.3 - y, q = 0.6 - z, d = hypot(p, q); return 0.046 * clamp(d - 0.35, 0, 1) * sin(atan2(p, q) * 27 + x * 11 + 0.9 * sin(d * 5.5)); }; // folds spread like rays from the girdle
  const cloth = body([egg([0, 2.42, 0.2], [0.2, 0.23, 0.155])], [egg([0, 2.12, 0.18], [0.155, 0.22, 0.135]), 0.12], [egg([0, 1.74, 0.13], [0.23, 0.32, 0.215]), 0.14], [limb([0.03, 1.6, 0.15], [0.02, 0.62, 0.17], 0.19, 0.115), 0.12], [limb([0, 1.62, 0.05], [-0.02, 0.98, -0.84], 0.24, 0.1), 0.16], [limb([-0.06, 1.3, -0.08], [-0.12, 0.36, -0.36], 0.21, 0.09), 0.14], [limb([0.1, 1.25, -0.15], [0.17, 0.5, -0.62], 0.17, 0.07), 0.12], [limb([-0.05, 1.3, -0.3], [-0.17, 0.64, -0.86], 0.16, 0.055), 0.12], [limb([0, 2.24, 0.02], [0.03, 1.95, -0.42], 0.1, 0.04), 0.08]);
  const flesh = body([egg([0, 2.89, 0.2], [0.092, 0.135, 0.115])], [egg([0, 2.94, 0.1], [0.098, 0.095, 0.095]), 0.03], [limb([0, 2.6, 0.17], [0, 2.82, 0.19], 0.075, 0.058), 0.04], [limb([-0.2, 2.56, 0.18], [0.2, 2.56, 0.18], 0.09), 0.06],
    [limb([0.2, 2.57, 0.18], [0.31, 2.98, 0.28], 0.075, 0.056), 0.03], [limb([0.31, 2.98, 0.28], HAND, 0.055, 0.04), 0.02], [egg(HAND, [0.05, 0.065, 0.055]), 0.02], [limb([-0.2, 2.56, 0.18], [-0.46, 2.62, 0.42], 0.075, 0.056), 0.03], [limb([-0.46, 2.62, 0.42], [-0.46, 2.94, 0.62], 0.055, 0.042), 0.02],
    [limb([0.02, 0.66, 0.15], [0, 0.13, -0.02], 0.085, 0.048), 0.05], [limb([0, 0.09, -0.05], [0, 0.045, 0.16], 0.05, 0.036), 0.03], [limb([-0.02, 0.98, -0.84], [-0.01, 0.88, -1.05], 0.07, 0.046), 0.04], [limb([-0.01, 0.88, -1.05], [0.01, 0.7, -1.12], 0.046, 0.032), 0.03]);
  const n = [-0.9, 0, 0.436], wreath = (x, y, z) => { const p = x + 0.47, q = y - 3.2, r = z - 0.7, h = p * n[0] + r * n[2], w = -p * n[2] + r * n[0], a = atan2(q, w); return (hypot(hypot(w, q) - 0.245, h) - 0.043 - 0.016 * sin(a * 13 + h * 30)) * 0.8; };
  return sculpt((x, y, z) => min(cloth(x, y, z) * 0.85 + wind(x, y, z), flesh(x, y, z), wreath(x, y, z)), [-0.85, -0.06, -1.24, 0.6, 3.62, 1.02], cell);
};

// Acanthus leaf: foot at radius r and height y, seen in the direction a; rises h, turns its tip outwards by o. Both sides, with a rib and a ragged edge.
function leaf(G, a, r, y, h, o, w, n) {
  const s = sin(a), c = cos(a), P = (out, up, side) => [s * out + c * side, up, c * out - s * side], L = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, bend = max(0, t - 0.62) / 0.38; return [r + 0.05 + 0.17 * t + o * bend ** 1.7, y + h * (t < 0.84 ? t * 1.14 : 0.957 + 0.05 * sin((t - 0.84) / 0.16 * PI) - 0.2 * ((t - 0.84) / 0.16) ** 1.5), w * (t > 0.96 ? 0.2 : (1.08 - 0.5 * t * t) * (i % 2 ? 1.18 : 0.84))]; });
  for (let i = 0; i < n; i++) { const [p, u, k] = L[i], [q, v, m] = L[i + 1], A = P(p, u, -k), B = P(p + 0.075, u, 0), C = P(p, u, k), D = P(q, v, -m), E = P(q + 0.075, v, 0), F = P(q, v, m); G.quad(...A, ...B, ...E, ...D); G.quad(...B, ...C, ...F, ...E); G.quad(...B, ...A, ...D, ...E); G.quad(...C, ...B, ...E, ...F); }
}

// An outline with the same four sides: points [out, along] of one side, left to right seen from outside
const sides = list => [[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([a, b]) => list.map(([d, l]) => [a * d + b * l, b * d - a * l]));

const LINES = { e: ['SECRETARY OF THE NAVY', 'JOHN D. LONG', 'TO', 'COMMODORE', 'GEORGE DEWEY', 'APRIL 24 1898', '', 'WAR HAS COMMENCED', 'BETWEEN THE UNITED', 'STATES AND SPAIN', 'PROCEED AT ONCE', 'TO THE PHILIPPINE', 'ISLANDS AND CAPTURE', 'OR DESTROY', 'THE SPANISH FLEET'], s: ['ERECTED BY', 'THE CITIZENS OF', 'SAN FRANCISCO', 'TO COMMEMORATE', 'THE VICTORY OF', 'THE AMERICAN NAVY', 'UNDER COMMODORE', 'GEORGE DEWEY', 'AT MANILA BAY', 'MAY FIRST', 'MDCCCXCVIII'] };

export default (ctx, near) => {
  const f = frame(...AT, TURN), G = ctx.geo(), seg = near ? 40 : 14, stone = 0xa49d92, pale = 0xaca599; f(G);
  const box = (h, y0, y1, col, h1 = h) => { G.use(col, { sty: STY.dmBlock, rough: 0.82, seed: 3 }); const P = [[-h, h], [h, h], [h, -h], [-h, -h]], Q = P.map(([x, z]) => [x * h1 / h, z * h1 / h]); G.loft(P, y0, Q, y1); G.cap2(Q, y1); if (y0 > 27) G.cap2(P, y0, false); };
  // a round seat of warm granite, on it the pedestal in steps, its corners set back
  G.use(0xa08c74, { sty: STY.dmBlock, rough: 0.85, seed: 5 }); G.lathe(0, 0, [[3.05, 22.7], [3.05, 24.04], [2.98, 24.13], [2.4, 24.13], [1.5, 24.16]], near ? 64 : 26);
  box(1.62, 23.6, 24.74, stone); box(1.36, 24.74, 25.1, stone); G.use(stone, { sty: STY.dmBlock, rough: 0.82, seed: 3 });
  const die = (h, y0, y1, h1) => { const k = 0.17, j = 0.05, p = q => sides([[q - j, k - q], [q, k - q], [q, q - k], [q - j, q - k], [q - j, q - j]]); G.loft(p(h), y0, p(h1), y1); };
  die(1.14, 25.1, 27.86, 1.075); box(1.14, 27.86, 28.02, pale); box(1.19, 28.02, 28.3, pale, 1.15); box(0.99, 28.3, 28.64, pale); G.use(stone, { sty: STY.dmBlock, rough: 0.82, seed: 3 });
  G.lathe(0, 0, [[0.92, 28.64], [0.955, 28.69], [0.96, 28.75], [0.94, 28.81], [0.89, 28.85]], seg, { smooth: true }); G.lathe(0, 0, [[0.89, 28.85], [0.87, 28.85], [0.87, 28.92]], seg); G.lathe(0, 0, [[0.87, 28.92], [0.82, 28.97], [0.8, 29.05]], seg, { smooth: true });
  G.use(pale, { sty: STY.dmStone, rough: 0.8, seed: 9 }); G.lathe(0, 0, [[0.8, 29.04], [0.8, 32], [0.785, 36], [0.755, 40], [0.71, 44], [0.69, 45.55]], seg, { smooth: true });
  // capital: bell, two rows of eight leaves, scrolls under the corners, abacus with hollow sides; above it a bud of twelve lobes that carries the ball
  G.use(pale, { sty: STY.dmBlock, rough: 0.84, seed: 4 }); G.lathe(0, 0, [[0.69, 45.55], [0.77, 45.6], [0.79, 45.68], [0.76, 45.76], [0.69, 45.82]], seg, { smooth: true }); G.use(shade(pale, 0.8), { sty: STY.dmBlock, rough: 0.9, seed: 4 }); G.lathe(0, 0, [[0.66, 45.8], [0.66, 46.5], [0.74, 47.1], [0.98, 47.56]], seg, { smooth: true });
  G.use(pale, { sty: STY.dmBlock, rough: 0.84, seed: 4 }); for (let i = 0; i < 8; i++) { leaf(G, i * PI / 4, 0.67, 45.82, 0.88, 0.27, 0.27, near ? 11 : 3); leaf(G, (i + 0.5) * PI / 4, 0.64, 45.84, 1.44, 0.34, 0.27, near ? 13 : 3); }
  for (let i = 0; i < 4; i++) { f(G, 0, 0, PI / 4 + i * PI / 2); const n = near ? 26 : 6; ribbon(G, Array.from({ length: n + 1 }, (_, k) => { const t = k / n, m = max(0, t - 0.36) / 0.64, w = m * PI * (near ? 3.3 : 1.3), q = 0.215 * (1 - 0.74 * m); return t < 0.36 ? [0.72 + 0.6 * (t / 0.36) ** 1.7, 46.72 + 0.775 * (t / 0.36) ** 0.75] : [1.32 + q * sin(w), 47.28 + q * cos(w)]; }), near ? 0.075 : 0.13, 0.12, 0.24, { back: true }); } f(G); // scrolls, bent like a ribbon
  { const e = 1.17, m = near ? 8 : 4, P = sides(Array.from({ length: m + 1 }, (_, i) => { const l = (2 * i / m - 1) * (e - 0.12); return [e - 0.25 * cos(l / (e - 0.12) * PI / 2), l]; })), k = q => P.map(([x, z]) => [x * q, z * q]); G.sweep(P, 0, [[-0.1, 47.5], [0, 47.56], [0, 47.7], [0.04, 47.74], [0.04, 47.9]]); G.cap2(k(1.035), 47.9); G.cap2(k(0.93), 47.5, false); }
  for (let i = 0; i < 4; i++) ball(G, sin(i * PI / 2) * 0.96, 47.7, cos(i * PI / 2) * 0.96, 0.15, near ? 10 : 6);
  { const lobe = (r, y, d) => ({ P: Array.from({ length: near ? 72 : 24 }, (_, i, n = near ? 72 : 24) => { const a = -i / n * 2 * PI, k = r * (1 + d * Math.abs(cos(a * 6))); return [k * cos(a), k * sin(a)]; }), y }); G.skin([lobe(0.82, 47.88, 0), lobe(0.84, 48.05, 0), lobe(0.7, 48.14, 0.05), lobe(0.72, 48.36, 0.09), lobe(0.66, 48.64, 0.13), lobe(0.5, 48.92, 0.13), lobe(0.36, 49.14, 0.1), lobe(0.24, 49.3, 0), lobe(0.02, 49.34, 0)]); }
  G.use(0x4c5f55, { sty: STY.dmBronze, rough: 0.55, seed: 2 }); ball(G, 0, 49.5, 0, 0.215, near ? 18 : 10);
  place(G, victory(near ? 0.042 : 0.085), { y: 49.69, col: 0x5d7a6a, sty: STY.dmBronze, rough: 0.62, dark: 0.3, seed: 2 });
  // her trident: a rod of three metres with three prongs, brighter than the rest
  G.use(0x8f9a94, { sty: STY.smooth, rough: 0.34, seed: 1 }); const at = (t, a, b) => { const [x, y, z] = along(t, a, b); return [x, y + 49.69, z]; }, rod = (p, q, r, s = r) => G.tube(...p, ...q, r, s, near ? 8 : 4, true);
  rod(at(-2.38), at(0.42), 0.021); rod(at(0.3, -0.13), at(0.3, 0.13), 0.019); for (const a of [-0.13, 0, 0.13]) rod(at(0.3, a), at(a ? 0.6 : 0.68, a * 1.12), 0.02, 0.007);
  ctx.put('Dewey Monument', G);
  if (near) { // the inscriptions, cut into two sides of the pedestal
    const F = ctx.geo(); F.use(0x5e5850, { sty: STY.dmBlock, rough: 0.9 }); for (const [side, turn, h] of [['e', PI / 2, 0.088], ['s', 0, 0.112]]) { f(F, 0, 0, turn); LINES[side].forEach((text, i) => { const y = 27.52 - i * h * 1.62 - 0.02, z = 1.14 - (y - 25.1) / 2.76 * 0.065; if (text) letters(F, text, 0, y, z + 0.007, h, { t: 0.15, d: 0.004, gap: 0.2 }); }); } ctx.put('Dewey Monument, inscriptions', F, { feature: 0.03, shadow: false });
  }
  for (const [u, v, h] of [[-20.5, 12.25, 27.2], [20.5, 12.25, 27.2], [-9.5, -16.6, 29.2], [9.5, -16.6, 29.2]]) ctx.flood(f.w(u, h, v), f.w(0, v > 0 ? 40 : 44, 0), { cd: 17000, tone: 1, wide: 0.42, reach: 42 }); // floodlights on masts around it
};
