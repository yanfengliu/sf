import { STY, plain } from './styles.js';

// Sutro Tower. Every number is measured in the 2023 laser scan (USGS, public domain: 100,000 points on the tower alone), the colour bands in photographs.
// Three legs stand on a circle around one axis, lean in as far as the waist and out again above it. A leg is a three-sided box clad in ribbed panels; heights are above the sea.
plain('ribs', 'ribbed', { joint: [0.36, 0, 0.09, 0.2], weather: [0.2, 0.22, 0.12, 0] });
const X = -2900.93, Z = 5150.66, FOOT = 254, WAIST = 423, TOP = 487.7, MAST = 552, DIR = [Math.PI, -Math.PI / 3, Math.PI / 3]; // west, north, south leg
const radius = h => h < WAIST ? 25.4 - (h - 268) * 0.0958 : 10.55 + (h - WAIST) * 0.1137;
const WHITE = 0xd8d6cd, RED = 0xb57d6e, FRESH = 0x8c4636, STEEL = 0x8d908e, ROPE = 0x3c3f40;
const BANDS = [[FOOT, 303.7, WHITE], [303.7, 327.2, RED], [327.2, 364.4, WHITE], [364.4, 391.9, RED], [391.9, 417.2, WHITE], [417.2, WAIST, RED], [WAIST, 443.7, RED], [443.7, 467.4, WHITE], [467.4, 482.6, RED]];
// A point of leg k at height h: r outwards from the leg's axis, t to its side.
const leg = (k, h, r = 0, t = 0) => { const c = Math.cos(DIR[k]), s = Math.sin(DIR[k]), R = radius(h) + r; return [X + c * R - s * t, h, Z + s * R + c * t]; };
const lerp = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
// Quad with its front away from `from`.
function facing(G, a, b, c, d, from, u, v) { const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], o = n[0] * (a[0] - from[0]) + n[1] * (a[1] - from[1]) + n[2] * (a[2] - from[2]); if (o >= 0) G.quad(...a, ...b, ...c, ...d, 0, v[0], u, v[1]); else G.quad(...b, ...a, ...d, ...c, 0, v[0], u, v[1]); }

export function sutro(ctx) {
  const tile = ctx.tile(X, 402, Z, 152), G = ctx.geo(tile, 1 << 12), F = ctx.geo(tile), W = ctx.thin(), S = ctx.thin(), C = ctx.thin();
  // ---- Legs. Cross-section from the outer edge round: [out, aside]
  const EDGE = [[0.92, -0.24], [0.92, 0.24], [-0.98, 1.42], [-1.28, 1.02], [-1.28, -1.02], [-0.98, -1.42]];
  for (let k = 0; k < 3; k++) {
    for (const [y0, y1, col] of BANDS) for (let i = 0; i < 6; i++) { const p = EDGE[i], q = EDGE[(i + 1) % 6], open = k === 0 && i === 3; G.use(open ? 0x3a3a38 : col, { sty: open ? STY.dark : STY.ribs, rough: 0.8, seed: k * 17 + i, ao: open ? 0.6 : 1 }); facing(G, leg(k, y0, ...p), leg(k, y0, ...q), leg(k, y1, ...q), leg(k, y1, ...p), leg(k, (y0 + y1) / 2, 0, 0), Math.hypot(q[0] - p[0], q[1] - p[1]), [y0, y1]); }
    // The west leg shows its lattice on the inner side, and the feed lines climb along one of its flanks.
    if (k === 0) { let y = 262; for (const [y0, y1, col] of BANDS) { W.use(col, 0.7); for (; y < y1 - 0.5; y += 3.05) { const a = leg(k, y, -1.33, -1), b = leg(k, y, -1.33, 1), c = leg(k, y + 1.52, -1.33, y % 2 < 1 ? 1 : -1); W.seg(...a, ...b, 0.07); W.seg(...a, ...c, 0.05); W.seg(...leg(k, y + 1.52, -1.33, 1), ...leg(k, y + 3.05, -1.33, -1), 0.05); } } }
    const run = k === 2 ? [1.12, 0.34] : k === 0 ? [0.05, 0.98] : null; if (run) { F.use(0x4c4c4a, { sty: STY.dark, rough: 0.6 }); for (const [y0, y1] of [[262, WAIST], [WAIST, 480]]) for (const o of [-0.2, 0, 0.2]) F.tube(...leg(k, y0, run[0] - o * 0.5, run[1] + o), ...leg(k, y1, run[0] - o * 0.5, run[1] + o), 0.085, 0.085, 5); S.use(0x6a6b69); for (let y = 264; y < 480; y += 3.05) S.seg(...leg(k, y, run[0] + 0.25, run[1] - 0.45), ...leg(k, y, run[0] - 0.25, run[1] + 0.45), 0.04); }
    // Collars every three metres, as the scan shows them
    S.use(0xb9b7ae); for (let y = 262; y < 480; y += 3.05) { S.seg(...leg(k, y, 0.97, -0.3), ...leg(k, y, 0.97, 0.3), 0.06); if (y > 268 && Math.abs(y - 310) > 6 && k > 0) S.seg(...leg(k, y, 0.95, 0), ...leg(k, y, 1.55, 0), 0.035); }
    G.use(0x9a978c, { sty: STY.concrete }); { const p = leg(k, 257); G.at(p[0], 0, p[2], -DIR[k]); G.box(-2.4, 248, -2.4, 2.4, 257.6, 2.4); G.at(); }
  }
  // ---- The sides between two legs. side(s, h, u, d): u from -1 at one leg to 1 at the other, d outwards from the line between the axes.
  const side = (s, h, u, d = 0) => { const a = leg(s, h), b = leg((s + 1) % 3, h), m = lerp(a, b, (u + 1) / 2), n = [(a[0] + b[0]) / 2 - X, (a[2] + b[2]) / 2 - Z], l = Math.hypot(...n); return [m[0] + n[0] / l * d, h, m[2] + n[1] / l * d]; };
  // Three girders like tents: upright outside, sloping inside, with rounded shoulders where they meet the legs.
  for (const [y0, y1, col] of [[307.3, 312.6, 0x9c5f50], [366.3, 371.6, 0xa95c4b], [420.6, 426.0, RED]]) for (let s = 0; s < 3; s++) {
    const L = Math.hypot(side(s, y0, 1)[0] - side(s, y0, -1)[0], side(s, y0, 1)[2] - side(s, y0, -1)[2]), e = 1 - 1.5 / (L / 2), N = 10, mid = side(s, (y0 + y1) / 2, 0, 0), up = u => y1 + 1.9 * Math.max(0, (Math.abs(u) - (e - 3.4 / L * 2)) / (3.4 / L * 2)) ** 2.2 * (Math.abs(u) <= e ? 1 : 0), dn = u => y0 - 2.1 * Math.max(0, (Math.abs(u) - (e - 4.4 / L * 2)) / (4.4 / L * 2)) ** 2.2; G.use(col, { sty: STY.ribs, rough: 0.82, seed: 40 + s });
    const U = Array.from({ length: N * 2 + 1 }, (_, i) => { const f = i / N - 1; return e * Math.sign(f) * Math.abs(f) ** 0.55; });
    for (let i = 0; i < N * 2; i++) { const a = U[i], b = U[i + 1], w = (b - a) * L / 2, v = [y0, y1]; facing(G, side(s, dn(a), a, 1.42), side(s, dn(b), b, 1.42), side(s, up(b), b, 1.02), side(s, up(a), a, 1.02), mid, w, v); facing(G, side(s, y1 - 2.3, a, -1.35), side(s, y1 - 2.3, b, -1.35), side(s, y1, b, 1.0), side(s, y1, a, 1.0), mid, w, v); facing(G, side(s, dn(a) + 0.6, a, -1.1), side(s, dn(b) + 0.6, b, -1.1), side(s, y1 - 2.3, b, -1.35), side(s, y1 - 2.3, a, -1.35), mid, w, v); facing(G, side(s, dn(a), a, 1.42), side(s, dn(b), b, 1.42), side(s, dn(b) + 0.6, b, -1.1), side(s, dn(a) + 0.6, a, -1.1), side(s, y1, 0, 0), w, v); }
    // Railings, short whips and dishes on the ledge
    S.use(0xa9a79f); for (const h of [0.55, 1.05]) S.seg(...side(s, y1 + h, -e * 0.86, 1), ...side(s, y1 + h, e * 0.86, 1), 0.025); for (let u = -0.8; u <= 0.81; u += 0.16) S.seg(...side(s, y1, u * e, 1), ...side(s, y1 + 1.05, u * e, 1), 0.02);
    if (y1 < 400) { S.use(0xc9c9c4); for (const u of [-0.62, -0.31, -0.05, 0.27, 0.55]) S.seg(...side(s, y1, u, 1.2), ...side(s, y1 + 3.2 + ((s * 7 + u * 31) % 2.5), u, 1.2), 0.035); }
    if (y1 < 320) for (const u of s === 1 ? [-0.55, -0.28, 0.08, 0.4, 0.6] : [-0.4, 0.45]) { const p = side(s, y1 - 1.4, u, 2.2); F.use(0xd9d8d2, { sty: STY.smooth, rough: 0.5 }); F.at(p[0], p[1], p[2], Math.atan2(p[0] - X, p[2] - Z)); F.lathe(0, 0, [[0.2, -0.9], [0.2, 0.9]], 8); F.box(-0.9, -0.9, 0, 0.9, 0.9, 0.35, ''); F.at(); S.use(0x77756f); S.seg(...side(s, y1 - 1.4, u, 1.2), ...p, 0.07); }
  }
  // Crossed ties in every bay, with a joint in the middle
  for (const [a, b] of [[262, 306.5], [313.5, 365.5], [372.5, 419.5], [427, 449.6], [456, 482.2]]) for (let s = 0; s < 3; s++) { S.use(0xb7b6ae); const p = side(s, a, -0.93), q = side(s, b, 0.93), r = side(s, a, 0.93), t = side(s, b, -0.93); for (const o of [-0.11, 0.11]) { const n = side(s, a, 0, o), m = side(s, a, 0), d = [n[0] - m[0], 0, n[2] - m[2]], sh = P => [P[0] + d[0], P[1], P[2] + d[2]]; S.seg(...sh(p), ...sh(q), 0.045); S.seg(...sh(r), ...sh(t), 0.045); } }
  for (let s = 1; s < 2; s++) { S.use(0xc4c3bb); S.seg(...side(s, 396.6, -0.95), ...side(s, 396.6, 0.95), 0.09); S.seg(...side(s, 396.6, -0.95), ...side(s, 395.3, 0, 1.4), 0.05); S.seg(...side(s, 395.3, 0, 1.4), ...side(s, 396.6, 0.95), 0.05); }
  // ---- Open trusses: a white one of three chords, and at the top a red box that reaches out sixteen metres beyond the legs on both sides
  const truss = (s, chords, u0, u1, n, col, r, webs) => { W.use(col, 0.85); for (const [y, d, a = 0] of chords) W.seg(...side(s, y, u0 + a, d), ...side(s, y, u1 - a, d), r); const at = (c, f) => side(s, chords[c][0], u0 + (u1 - u0) * f, chords[c][1]); for (const [p, q] of webs) for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n; W.seg(...at(i % 2 ? p : q, f0), ...at(i % 2 ? q : p, f1), r * 0.7); } };
  for (let s = 0; s < 3; s++) truss(s, [[455.2, 1.05], [450.7, 1.35], [452.6, -1.1]], -0.94, 0.94, 8, 0xe2e1da, 0.13, [[0, 1], [0, 2], [1, 2]]);
  const half = Math.hypot(side(0, 485, 1)[0] - side(0, 485, -1)[0], side(0, 485, 1)[2] - side(0, 485, -1)[2]) / 2, arm = 1 + 15.8 / half;
  for (let s = 0; s < 3; s++) { const w = 2.9 / half; truss(s, [[TOP, 1.25], [TOP, -1.35], [482.8, 1.25, w], [482.8, -1.35, w]], -arm, arm, 22, FRESH, 0.15, [[0, 1]]); W.use(FRESH, 0.85); const N = 20, a = arm - w; for (const d of [1.25, -1.35]) { for (let i = 0; i < N; i++) { const p = -a + 2 * a * i / N, q = -a + 2 * a * (i + 1) / N, m = (p + q) / 2; W.seg(...side(s, 482.8, p, d), ...side(s, TOP, m, d), 0.1); W.seg(...side(s, TOP, m, d), ...side(s, 482.8, q, d), 0.1); } for (const e of [-1, 1]) W.seg(...side(s, TOP, e * arm, d), ...side(s, 482.8, e * a, d), 0.13); } for (const y of [485.2]) for (const d of [1.25, -1.35]) W.seg(...side(s, y, -a - 0.04, d), ...side(s, y, a + 0.04, d), 0.07); for (const e of [-1, 1]) for (const y of [TOP]) W.seg(...side(s, y, e * arm, 1.25), ...side(s, y, e * arm, -1.35), 0.13);
    F.use(0x7d4b41, { sty: STY.dark }); facing(F, side(s, TOP + 0.05, -arm, 0.7), side(s, TOP + 0.05, arm, 0.7), side(s, TOP + 0.05, arm, -0.8), side(s, TOP + 0.05, -arm, -0.8), [X, 0, Z], half * 2 * arm, [0, 1.5]); S.use(0xa86a58); for (const d of [0.75, -0.85]) for (const h of [0.55, 1.05]) S.seg(...side(s, TOP + h, -arm, d), ...side(s, TOP + h, arm, d), 0.025); }
  // ---- Masts: a lattice on each leg, a slender pole on top
  for (let k = 0; k < 3; k++) {
    const y1 = [530, 526, 512][k], c = leg(k, TOP), ax = [X + (c[0] - X) * 1.0, Z + (c[2] - Z) * 1.0], Q = [0, 1, 2].map(i => { const a = DIR[k] + i * Math.PI * 2 / 3; return [ax[0] + Math.cos(a) * 1.18, ax[1] + Math.sin(a) * 1.18]; }), tone = y => k === 2 ? (y < 499 ? FRESH : 0xdedcd4) : y < 501 ? FRESH : y < 515 ? 0xcfcdc6 : STEEL;
    for (let y = 482.8, i = 0; y < y1; y += 2.05, i++) { const t = Math.min(y1, y + 2.05); W.use(tone(y), 0.9); for (let j = 0; j < 3; j++) { const a = Q[j], b = Q[(j + 1) % 3]; W.seg(a[0], y, a[1], a[0], t, a[1], 0.1); W.seg(a[0], y, a[1], b[0], y, b[1], 0.05); const f = (i + j) % 2; W.seg(...(f ? [a[0], y, a[1], b[0], t, b[1]] : [b[0], y, b[1], a[0], t, a[1]]), 0.045); } }
    const pole = k === 2 ? [[y1, 527, 0.36, 0xe0ded6], [527, 540, 0.27, 0xb5715c], [540, MAST, 0.17, 0xdedcd4]] : [[y1, MAST - 0.6, 0.42, 0xc08a7b], [MAST - 0.6, MAST, 0.16, 0xc9c8c2]]; for (const [a, b, r, col] of pole) { W.use(col); W.seg(ax[0], a, ax[1], ax[0], b, ax[1], r); }
    F.use(tone(484), { sty: STY.metal, rough: 0.6 }); F.tube(ax[0] + 0.4, TOP, ax[1] + 0.5, ax[0] + 0.4, 499, ax[1] + 0.5, 0.42, 0.42, 9); F.use(0x8b8d8a, { sty: STY.metal }); F.at(ax[0], 0, ax[1]); F.cbox(0, y1, 0, 2.6, 0.18, 2.6); F.at();
    ctx.beacon([ax[0], MAST + 0.5, ax[1]], { cd: 2000, every: 1.5, size: 0.24 }); for (const h of [TOP + 0.8]) ctx.beacon(leg(k, h, 1.4), { cd: 32 }); ctx.beacon(leg(k, 454, 1.6), { cd: 32 }); ctx.beacon(leg(k, 424, 1.6), { cd: 1200, every: 1.5, size: 0.2 }); ctx.beacon(leg(k, 370, 1.6), { cd: 32 }); ctx.beacon(leg(k, 311, 1.6), { cd: 1200, every: 1.5, size: 0.2 });
    // Stays from the ends of the arms
    C.use(ROPE); for (const s of [k, (k + 2) % 3]) { const e = s === k ? -1 : 1; for (const h of [503, 516, 529, 543]) C.seg(...side(s, TOP, e * arm * 0.985, h % 2 ? 1 : -1), ax[0], Math.min(h, MAST - 2), ax[1], 0.022); }
  }
  // The slender aerial that hangs between the second and the third girder
  { const x = X + 0.9, z = Z + 5.5; W.use(STEEL, 0.8); for (const [a, b] of [[371.6, 385], [404, 418.5]]) for (let y = a, i = 0; y < b; y += 1.6, i++) { const t = Math.min(b, y + 1.6); for (const [p, q] of [[-0.45, -0.45], [0.45, -0.45], [0, 0.5]]) W.seg(x + p, y, z + q, x + p, t, z + q, 0.05); W.seg(x - 0.45, y, z - 0.45, x + 0.45, t, z - 0.45, 0.03); W.seg(x + 0.45, y, z - 0.45, x, t, z + 0.5, 0.03); W.seg(x, y, z + 0.5, x - 0.45, t, z - 0.45, 0.03); } W.use(0xa4513f, 0.8); W.seg(x, 385, z, x, 404, z, 0.16); }
  // Drum aerials on the arms of the south-western flank, five in a row
  F.use(0xe4e3dd, { sty: STY.smooth, rough: 0.45 }); for (let i = 0; i < 5; i++) { const y = 441.5 + i * 3.3, a = leg(1, y, 0.4, -1.1), b = leg(1, y, 1.6, -2.6); S.use(0x9d9c95); S.seg(...a, ...b, 0.06); F.at(b[0], y, b[2], 0.4); F.lathe(0, 0, [[0.05, -0.75], [0.6, -0.62], [0.78, 0], [0.6, 0.62], [0.05, 0.75]], 12, { smooth: true }); F.at(); }
  ctx.put('sutro', G, { tile }); ctx.put('sutro', F, { tile, feature: 0.5 }); ctx.wires('sutro lattice', W, { round: false, order: 1 }); ctx.wires('sutro ties', S, { order: 2, feature: 0 }); ctx.wires('sutro stays', C, { order: 2 });
}
