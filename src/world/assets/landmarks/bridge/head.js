import { STY } from '../styles.js';
import { offset } from '../mesh.js';
import { BACK, CAGE, CELL, DECK, DEEP, EDGE, IO, LANDING, LANTERN, PI, PLINTH, RC, RINGS, SHAFTS, STRUTS, TL, TREADS, at, cable, half } from './plan.js';
import { RIG } from './work.js';
import { along, bar, bolt, box, carry, ladder, norm, paint, rail, spin, turn } from './parts.js';

// What stands on a tower of the Golden Gate Bridge and hangs on its walls, as one sees it from close by: the platforms over the legs with rails, the cast saddles, the pedestals with their cages and red lamps, the sleeves in which the cables come in, walkways, hatches, doors, galleries. Measures from photographs, see docs/work/bridge.md.
// Frame of the tower: x along the bridge to the north, y metres above the sea, z across it to the east. m: 1 the east leg, -1 the west one; o(v): v metres outwards from the middle of a leg.
const DARK = 0x2c2622, GREY = 0xa9a69c, RED = 0x7d0e0b, ROUND = 5.7, back = s => BACK[0][1] - ROUND + Math.sqrt(ROUND * ROUND - s * s); // the line of a saddle's back
const block = (G, t, [y0, a0, b0], [y1, a1, b1]) => { const R = (a, b) => [[-a, t + b], [a, t + b], [a, t - b], [-a, t - b]]; G.loft(R(a0, b0), y0, R(a1, b1), y1); G.cap2(R(a0, b0), y0, false); G.cap2(R(a1, b1), y1); };
export const SLOPE = [1, -1].map(e => (PI - cable(e * 16.2)) / 16.2); // how steeply the cables come up to a saddle: from the main span, from the side span

function platform(G, L, m) {
  const t = m * TL, o = v => t + m * v, a = half(7) + EDGE, b = half(3) + EDGE, y = DECK, f = half(7) - 0.05, g = half(3) - 0.05; paint(G, 1);
  block(G, t, [y - 0.3, a, b], [y, a, b]); block(G, t, [y - 0.055, a + 0.018, b + 0.018], [y + 0.004, a + 0.018, b + 0.018]); block(G, t, [y - 0.302, a + 0.018, b + 0.018], [y - 0.262, a + 0.018, b + 0.018]);
  // A board on edge along the rail, so that no tool falls down.
  for (const e of [1, -1]) box(G, [e * (a - 0.02), y - 0.01, t - b], [e * (a - 0.032), y + 0.11, t + b]); box(G, [-a, y - 0.01, o(b - 0.02)], [a, y + 0.11, o(b - 0.032)]); for (const e of [1, -1]) box(G, [e * a, y - 0.01, o(0.032 - b)], [e * (DEEP + 0.02), y + 0.11, o(0.02 - b)]);
  L.use(IO); const p = a - 0.05, q = b - 0.05; rail(L, [[DEEP, y, o(-q)], [p, y, o(-q)], [p, y, o(q)], [-p, y, o(q)], [-p, y, o(-q)], [-DEEP, y, o(-q)]], { gap: 1.09 });
  // Brackets under it: high thin ones on the two faces along the bridge, short broad ones between the cells of the others.
  for (const e of [1, -1]) for (let i = -2; i <= 2; i++) { const z = t + i * 0.79, P = [[f, y - 3.72], [f + 0.09, y - 3.72], [f + 0.2, y - 2.4], [f + 0.5, y - 0.62], [f + 0.57, y - 0.29], [f, y - 0.29]].map(([s, h]) => [e * s, h]); carry(G, P, z - 0.028, z + 0.028); }
  for (let i = 0; i < 8; i++) { const s = (i - 3.5) * CELL; for (const e of [1, -1]) { if (e < 0 && Math.abs(s) < DEEP + 0.2) continue; carry(G, [[g, y - 1.5], [g + 0.1, y - 1.5], [g + 0.17, y - 1.12], [g + 0.52, y - 0.5], [g + 0.58, y - 0.29], [g, y - 0.29]].map(([v, h]) => [o(e * v), h]), s - 0.14, s + 0.14, false); } }
  // The way up out of the leg: a coaming with its lid.
  const hs = -(a - 0.42), hz = o(b - 0.42); box(G, [hs - 0.33, y, hz - 0.33], [hs + 0.33, y + 0.2, hz + 0.33]); box(G, [hs - 0.36, y + 0.2, hz - 0.36], [hs + 0.36, y + 0.235, hz + 0.36]); bar(G, [hs - 0.12, y + 0.29, hz], [hs + 0.12, y + 0.29, hz], 0.025); for (const d of [0.22, -0.22]) box(G, [hs + d - 0.05, y + 0.12, hz - m * 0.37], [hs + d + 0.05, y + 0.25, hz - m * 0.33]);
}

function saddle(G, m) {
  const t = m * TL, e2 = [1, -1], n = 16, S = Array.from({ length: n + 1 }, (_, i) => 3.2 * (2 * i / n - 1)), band = (lo, hi, k = 1) => [...S.map(s => [s * k, back(s * k) + lo]), ...S.slice().reverse().map(s => [s * k, back(s * k) + hi])];
  paint(G, 5, 0.64); box(G, [-3.62, DECK - 0.02, t - 1.5], [3.62, DECK + 0.1, t + 1.5]); paint(G, 5, 0.64); G.ao = 84; carry(G, [[-3.4, DECK + 0.05], [3.4, DECK + 0.05], [3.2, 225.4], ...S.slice(1, n).reverse().map(s => [s, back(s) - 0.6]), [-3.2, 225.4]], t - 0.3, t + 0.3); G.ao = 127;
  // The groove for the cable: two walls with a lip, closed by a cover of plates.
  for (const e of e2) { carry(G, band(-0.7, 0), t + e * 0.55, t + e * 0.72); carry(G, band(-0.1, 0.014), t + e * 0.71, t + e * 0.795); carry(G, band(-0.71, -0.62), t + e * 0.71, t + e * 0.765); } carry(G, band(-0.1, 0.03, 0.985), t - 0.575, t + 0.575);
  paint(G, 9, 0.62); for (const s of [-2.3, -1.45, 1.45, 2.3]) carry(G, [-1, 1].flatMap(k => [[s + 0.06 * k, k]]).flatMap(([x, k]) => k < 0 ? [[x, back(x) + 0.02], [x, back(x) + 0.044]] : [[x, back(x) + 0.044], [x, back(x) + 0.02]]), t - 0.58, t + 0.58);
  // Ribs from the foot up to the groove, those at the ends lean inwards; where two of the three castings meet, two stand side by side, held together by bolts. A level web runs through all of them.
  const R = [0, 0.4, 0.78, 1.06, 1.21, 1.6, 2, 2.4, 2.8, 3.2]; paint(G, 5, 0.64); G.ao = 112;
  for (const q of e2) for (const v of R) { if (!v && q < 0) continue; const s = q * v, top = s * 0.955, h = back(top) - 0.65, k = (top - s) / (h - DECK), th = v > 1 && v < 1.3 ? 0.03 : 0.024; turn(G, [[1, 0, 0], [k, 1, 0], [0, 0, 1], [s - k * DECK, 0, 0]], () => { for (const e of e2) carry(G, [[0.28, DECK + 0.08], [1.4, DECK + 0.08], [1.36, DECK + 0.2], [1.13, DECK + 0.48], [0.96, DECK + 0.95], [0.84, DECK + 1.5], [0.72, h - 0.02], [0.72, h + 0.05], [0.28, h + 0.05]].map(([w, y]) => [t + e * w, y]), -th, th, false); }); }
  for (const e of e2) box(G, [-3.3, 225.0, t + e * 0.28], [3.3, 225.045, t + e * 0.885]); G.ao = 127;
  for (const q of e2) for (const e of e2) { for (const [y, w] of [[224.25, 0.95], [224.62, 0.82], [225.3, 0.7], [225.68, 0.62], [224.25, 0.55], [225.3, 0.45]]) { const x = q * (y > 225 ? 1.0 : 1.03); bolt(G, [x, y, t + e * w], [-q, 0, 0], 0.038, 0.05); bolt(G, [q * (y > 225 ? 1.21 : 1.235), y, t + e * w], [q, 0, 0], 0.038, 0.05); }
    for (let i = 0; i < 9; i++) { const v = 0.2 + i * 0.4; bolt(G, [q * v, DECK + 0.1, t + e * 1.43], [0, 1, 0], 0.036, 0.055); if (v < 3.1) bolt(G, [q * v, back(v) + 0.012, t + e * 0.755], [q * v / ROUND, 1, 0], 0.03, 0.04); if (v < 2.9) bolt(G, [q * v, back(v) + 0.028, t + e * 0.52], [q * v / ROUND, 1, 0], 0.018, 0.02, 5); } }
}

function pedestal(G, L, m) {
  const t = m * TL, o = v => t + m * v, [[y0, a0, b0], [y1, a1, b1]] = PLINTH, w = y => { const k = (y - y0) / (y1 - y0); return [a0 + (a1 - a0) * k, b0 + (b1 - b0) * k]; }; paint(G, 2);
  block(G, t, PLINTH[0], PLINTH[1]); block(G, t, [y0, a0 + 0.07, b0 + 0.07], [y0 + 0.17, a0 + 0.055, b0 + 0.065]); for (const e of [1, -1]) for (const f of [1, -1]) { const p = (y, d) => { const [a, b] = w(y); return [e * (a - d), y, t + f * (b - d)]; }; bar(G, p(y0, 0.036), p(y1, 0.036), 0.1, 0.1, [1, 0, 0]); } // angles over its edges
  { const [a, b] = w(227.95); box(G, [-0.25, 227.62, o(b - 0.03)], [0.25, 228.36, o(b + 0.028)]); box(G, [-0.21, 227.66, o(b)], [0.21, 228.32, o(b + 0.045)]); for (const y of [227.78, 228.2]) box(G, [-0.27, y - 0.04, o(b)], [-0.19, y + 0.04, o(b + 0.06)]); bar(G, [0.15, 227.9, o(b + 0.07)], [0.15, 228.08, o(b + 0.07)], 0.02); for (const e of [1, -1]) box(G, [e * (a - 0.03), 227.7, t - 0.24], [e * (a + 0.025), 228.2, t + 0.24]); }
  // A ledge to stand on, on the south and on the outside.
  { const y = 227.35, [a, b] = w(y); box(G, [-a - 0.32, y, t - b - 0.05], [-a + 0.05, y + 0.035, t + b + 0.05]); box(G, [-a, y, o(b - 0.05)], [a, y + 0.035, o(b + 0.3)]); for (const z of [-0.5, 0, 0.5]) carry(G, [[-a + 0.02, y - 0.26], [-a - 0.3, y], [-a + 0.02, y]], t + z - 0.012, t + z + 0.012); for (const s of [-0.75, 0, 0.75]) carry(G, [[o(b - 0.04), y - 0.26], [o(b + 0.28), y], [o(b - 0.04), y]], s - 0.012, s + 0.012, false); }
  // The cage with the lamp.
  const [c, d, f, r] = CAGE; paint(G, 6); block(G, t, [f - 0.05, c, d], [f, c, d]); for (const e of [1, -1]) { box(G, [-c, f - 0.15, t + e * (d - 0.16)], [c, f - 0.045, t + e * (d - 0.22)]); box(G, [e * c, f - 0.01, t - d], [e * (c - 0.012), f + 0.1, t + d]); box(G, [-c, f - 0.01, t + e * d], [c, f + 0.1, t + e * (d - 0.012)]); }
  L.use(IO); const p = c - 0.03, q = d - 0.03; rail(L, [[-p, f, t - q], [p, f, t - q], [p, f, t + q], [-p, f, t + q], [-p, f, t - q]], { at: [r - f, 0.5], gap: 0.85, r: 0.019, post: 0.022, ends: false }); L.seg(-p, f, t - q, -p, r, t - q, 0.022);
  ladder(L, [0.35, 226.45, o(0.98)], [0.35, r + 0.02, o(d + 0.06)], [1, 0, 0]); ladder(L, [2.75, DECK, o(1.62)], [2.45, 226.75, o(0.86)], [1, 0, 0]);
  L.use(0x6d6a64); for (const e of [1, -1]) for (const g of [1, -1]) { L.seg(e * p, r, t + g * q, e * 3.9, DECK + 1.04, t + g * 2.1, 0.006); }
  if (m > 0) { // a broad post with a drum of ribbed glass
    paint(G, 6); G.lathe(0, t, [[0.17, f - 0.02], [0.17, 229.98], [0.26, 230.02], [0.26, 230.09], [0.2, 230.09]], 16); G.use(RED, { rough: 0.14, sty: STY.metal, seed: 0 }); const g = [[0.19, 230.09]]; for (let i = 0; i < 6; i++) g.push([0.215, 230.12 + i * 0.078], [0.193, 230.16 + i * 0.078]); G.lathe(0, t, g, 20, { smooth: true }); paint(G, 6); G.lathe(0, t, [[0.18, 230.54], [0.245, 230.55], [0.245, 230.6], [0.1, LANTERN - 0.02], [0, LANTERN]], 16); L.use(IO); for (let i = 0; i < 6; i++) { const u = i * Math.PI / 3, x = Math.cos(u) * 0.25, z = t + Math.sin(u) * 0.25; L.seg(x, 230.06, z, x, 230.57, z, 0.007); }
  } else { paint(G, 6); G.lathe(0, t, [[0.24, f - 0.02], [0.24, 229.62], [0.3, 229.65], [0.3, 229.72], [0.2, 229.73]], 16); G.use(RED, { rough: 0.14, sty: STY.metal, seed: 0 }); const g = [[0.25, 229.72]]; for (let i = 0; i < 10; i++) g.push([0.265 - i * 0.0125, 229.75 + i * 0.085], [0.238 - i * 0.0125, 229.79 + i * 0.085]); G.lathe(0, t, g, 20, { smooth: true }); paint(G, 6); G.lathe(0, t, [[0.13, 230.58], [0.17, 230.6], [0.17, 230.64], [0, LANTERN]], 16); }
  // Above it a caged lamp on a thin rod, a lightning rod, and on the east leg what measures the wind.
  L.use(IO); L.seg(-p, r, o(q), -p, 232.3, o(q), 0.017); L.use(0x8d8a82); L.seg(p, r, o(-q), p, 231.75, o(-q), 0.009); G.use(RED, { rough: 0.2, sty: STY.metal, seed: 0 }); G.lathe(-p, o(q), [[0, 232.3], [0.06, 232.33], [0.075, 232.42], [0.05, 232.52], [0, 232.55]], 10, { smooth: true }); L.use(0x55504a); for (let i = 0; i < 6; i++) { const u = i * Math.PI / 3, x = -p + Math.cos(u) * 0.12, z = o(q) + Math.sin(u) * 0.12; L.path([[-p, 232.27, o(q)], [x, 232.33, z], [x, 232.52, z], [-p, 232.62, o(q)]], 0.006); }
}

// A mast with the cups and the vane that tell the bridge how it blows. at: its foot; the cups turn and are drawn by themselves (index.js), here is what stands still.
export const WIND = { s: half(7) + EDGE - 0.09, z: TL + half(3) + EDGE - 0.09, y: DECK, up: 3.3, arm: 0.42 };
function wind(G, L) { const { s, z, y, up, arm } = WIND; L.use(0xb7b4aa); L.seg(s, y, z, s, y + up, z, 0.022); L.seg(s - arm, y + up, z, s + arm, y + up, z, 0.013); L.seg(s - arm, y + up, z, s - arm, y + up + 0.2, z, 0.011); L.seg(s + arm, y + up, z, s + arm, y + up + 0.2, z, 0.011); L.seg(s, y + 2.1, z, s - 0.8, y + 0.05, z - 0.55, 0.008); paint(G, 0, 0.45, 0x8b8881); box(G, [s - 0.09, y + 1.35, z - 0.2], [s + 0.09, y + 1.72, z - 0.03]); }

// The sleeve round a cable where it leaves the saddle: two halves held together by bolts along both sides, a ribbed flare at the saddle and a double collar at its lower end. e: 1 towards the main span.
function sleeve(G, L, m, e) {
  const t = m * TL, k = SLOPE[e > 0 ? 0 : 1], d = norm([e, -k, 0]), c = Math.abs(d[0]), O = [0, PI, t], a = s => s / c, put = (s, h, z) => [d[0] * a(s) + e * k * c * h, PI + d[1] * a(s) + c * h, t + z]; // s metres from the middle of the tower, h above the axis, z beside it
  paint(G, 8); spin(G, O, d, [[a(3.1), 0], [a(3.1), 0.74], [a(3.14), 0.76], [a(3.22), 0.76], [a(3.55), 0.6], [a(3.6), 0.555], [a(6.8), 0.555], [a(6.8), 0.6], [a(6.86), 0.69], [a(6.94), 0.69], [a(6.94), 0.6], [a(7.1), 0.6], [a(7.1), 0.69], [a(7.18), 0.69], [a(7.22), 0.6], [a(7.36), 0.5], [a(7.36), RC - 0.02]], 32);
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12 * Math.PI * 2, h = Math.sin(u), z = Math.cos(u); bolt(G, put(7.18, 0.645 * h, 0.645 * z), d, 0.03, 0.05); bolt(G, put(6.86, 0.645 * h, 0.645 * z), d.map(v => -v), 0.03, 0.05); turn(G, [d, [0, 1, 2].map(j => (j === 0 ? e * k * c : j === 1 ? c : 0) * h + (j === 2 ? z : 0)), [0, 1, 2].map(j => -(j === 0 ? e * k * c : j === 1 ? c : 0) * z * e + (j === 2 ? h * e : 0)), O], () => { carry(G, [[a(3.2), 0.5], [a(3.2), 0.735], [a(3.62), 0.57], [a(3.62), 0.5]], -0.016, 0.016); }); }
  for (const f of [1, -1]) { bar(G, put(3.6, 0, f * 0.6), put(6.82, 0, f * 0.6), 0.15, 0.075, [0, 1, 0]); for (let i = 0; i < 14; i++) { const s = 3.76 + i * 0.226; bolt(G, put(s, 0.036, f * 0.632), [e * k, 1, 0], 0.028, 0.05); bolt(G, put(s, -0.036, f * 0.632), [-e * k, -1, 0], 0.028, 0.06); } }
  // What the ropes of the men's handrail are led over here, and their ends at the cage with turnbuckles.
  L.use(IO); const [cs, , , top] = CAGE, H = RC + 1.1; for (const f of [1, -1]) { const foot = put(7.02, 0.68, f * 0.12), head_ = [e * 7.02, PI - k * 7.02 + H, t + f * 0.42]; L.seg(...foot, ...head_, 0.016); L.seg(...put(7.02, 0.62, f * 0.42), ...head_, 0.012); const end = [e * cs, top - 0.08, t + f * 0.5], g = norm(end.map((v, i) => v - head_[i])), q = end.map((v, i) => v - g[i] * 0.5); L.use(0x7d7468); L.seg(...head_, ...q, 0.0095); L.use(0x6a5a50); L.seg(...q, ...end, 0.02); L.use(IO); } L.seg(...put(7.02, 0.68, 0.12), ...put(7.02, 0.68, -0.12), 0.016);
}

// Rails, lamps and boxes on the uppermost strut, and what the painters keep on the second.
function walks(G, L) {
  const [A, B] = STRUTS, y = A.top, e2 = [1, -1], q = DEEP - 0.07, [t0, t1] = LANDING.t, in_ = TL - half(3) - EDGE + 0.05; L.use(IO);
  for (const e of e2) rail(L, [[e * q, DECK, in_], [e * q, DECK, t0], [e * q, y, t1], [e * q, y, -t1], [e * q, DECK, -t0], [e * q, DECK, -in_]], { gap: 1.95, ends: false }); paint(G, 4);
  for (const m of e2) for (let i = 1; i < 5; i++) { const u = i / 5, z = m * (t0 + (t1 - t0) * u), h = LANDING.y + 0.02 + (y - LANDING.y) * u; box(G, [-0.75, h, z - 0.13], [0.75, h + 0.03, z + 0.13]); }
  for (const e of e2) box(G, [e * (DEEP - 0.012), y - 0.01, -t1], [e * (DEEP - 0.024), y + 0.1, t1]);
  L.seg(1.72, y + 0.12, -t1, 1.72, y + 0.12, t1, 0.03); L.seg(1.6, y + 0.1, -t1, 1.6, y + 0.1, t1, 0.018);
  // A cupboard of the lamps' supply at the end of the landing, a smaller one, an antenna in its white drum.
  paint(G, 7, 0.55); box(G, [-1.55, y + 0.12, -7.3], [-0.95, y + 1.42, -6.15]); box(G, [-1.6, y + 1.42, -7.36], [-0.9, y + 1.47, -6.1]); for (const z of [-7.2, -6.25]) for (const s of [-1.5, -1]) box(G, [s - 0.03, y - 0.01, z - 0.03], [s + 0.03, y + 0.14, z + 0.03]); for (const z of [-7.0, -6.45]) box(G, [-1.565, y + 0.2, z - 0.25], [-1.54, y + 1.34, z + 0.25]); box(G, [0.9, y, 3.6], [1.35, y + 0.85, 4.3]); box(G, [0.87, y + 0.85, 3.57], [1.38, y + 0.89, 4.33]);
  L.use(0x9b978d); L.seg(1.98, y, -4.1, 1.98, y + 2.35, -4.1, 0.045); paint(G, 0, 0.4, 0xc4bfb2); spin(G, [1.98, y + 1.95, -4.1], [-0.55, 0, 0.83], [[0.05, 0], [0.05, 0.4], [0.42, 0.42], [0.44, 0.4], [0.47, 0]], 24);
  // The red lamp in the middle: a pipe with its flanges, a drum of ribbed glass, a ladder.
  paint(G, 6); G.lathe(0, 0, [[0.52, y - 0.01], [0.52, y + 0.05], [0.34, y + 0.06], [0.34, 225.52], [0.44, 225.56], [0.44, 225.64], [0.34, 225.65], [0.34, 225.86], [0.52, 225.92], [0.52, 226.0], [0.3, 226.0]], 24); for (let i = 0; i < 8; i++) { const u = (i + 0.5) * Math.PI / 4, c = Math.cos(u), d = Math.sin(u); bolt(G, [0.44 * c, y + 0.05, 0.44 * d], [0, 1, 0], 0.028, 0.045); turn(G, [[c, 0, d], [0, 1, 0], [-d, 0, c], [0, 0, 0]], () => { carry(G, [[0.33, y + 0.04], [0.5, y + 0.04], [0.33, y + 0.42]], -0.01, 0.01); }); }
  G.use(RED, { rough: 0.12, sty: STY.metal, seed: 0 }); { const g = [[0.35, 226.0]]; for (let i = 0; i < 8; i++) g.push([0.385, 226.03 + i * 0.08], [0.355, 226.07 + i * 0.08]); G.lathe(0, 0, g, 28, { smooth: true }); } paint(G, 6); G.lathe(0, 0, [[0.33, 226.62], [0.42, 226.63], [0.42, 226.68], [0.12, 226.78], [0, 226.79]], 24); L.use(IO); for (let i = 0; i < 8; i++) { const u = i * Math.PI / 4, x = Math.cos(u) * 0.43, z = Math.sin(u) * 0.43; L.seg(x, 225.96, z, x, 226.65, z, 0.008); } ladder(L, [0.47, y, 0], [0.47, 226.02, 0], [0, 0, 1], { w: 0.38 });
  // Two thin wires from cage to cage.
  L.use(0x4c4843); for (const s of [0.5, -0.5]) { const P = Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [s, 230.1 - 0.35 * (1 - u * u), u * (TL - CAGE[1])]; }); L.path(P, 0.0055); }
  // The second strut: the winch of the painters' scaffolds, a frame on wheels with two small houses and a sheave above, a short rail and a box.
  const h = B.top; rig(G, L, h); L.use(IO); rail(L, [[-q, h, -6.2], [-q, h, -4.6]], {}); rail(L, [[q, h, -6.2], [q, h, 6.2]], { gap: 2.05 }); paint(G, 3, 0.6, 0x4a3029); box(G, [-0.9, h + 0.1, 4.4], [0.1, h + 1.05, 5.4]); box(G, [-0.95, h + 1.05, 4.35], [0.15, h + 1.1, 5.45]); for (const s of [-0.8, 0]) box(G, [s - 0.05, h - 0.01, 4.4], [s + 0.05, h + 0.12, 5.4]);
}
function rig(G, L, h) {
  const [a, b] = RIG.t, e2 = [1, -1]; paint(G, 10, 0.5, 0xa84a30); for (const s of [0.75, -0.75]) bar(G, [s, h + 0.26, a - 0.3], [s, h + 0.26, b + 0.3], 0.1, 0.14); for (const z of [a, (a + b) / 2, b]) bar(G, [-0.75, h + 0.26, z], [0.75, h + 0.26, z], 0.1, 0.12); for (const z of [a, b]) for (const s of [0.75, -0.75]) spin(G, [s - 0.05, h + 0.1, z], [1, 0, 0], [[0, 0], [0, 0.1], [0.1, 0.1], [0.1, 0]], 12);
  // the houses over the two motors
  for (const z of [a + 0.15, b - 0.15]) { paint(G, 11, 0.55, 0x9d8f7c); box(G, [-0.55, h + 0.36, z - 0.48], [0.55, h + 1.12, z + 0.48]); paint(G, 12, 0.5, 0x7d776c); carry(G, [[-0.68, h + 1.08], [0.68, h + 1.08], [0.68, h + 1.12], [0, h + 1.5], [-0.68, h + 1.12]], z - 0.6, z + 0.6); paint(G, 13, 0.6, DARK); box(G, [-0.565, h + 0.5, z - 0.3], [-0.54, h + 0.98, z + 0.3]); }
  // two arms over the southern edge with their struts, a sheave at the end of each
  L.use(0xa84a30); for (const z of [a + 0.15, b - 0.15]) { const w = h + RIG.y; L.seg(0.72, h + 0.3, z + 0.3, 0, w, z, 0.034); L.seg(0.72, h + 0.3, z - 0.3, 0, w, z, 0.034); L.seg(-0.72, h + 0.3, z + 0.3, 0, w, z, 0.034); L.seg(-0.72, h + 0.3, z - 0.3, 0, w, z, 0.034); L.seg(0.72, h + 0.34, z, 0, w + 0.16, z, 0.012); paint(G, 10, 0.5, 0xa84a30); bar(G, [0.2, w, z], [-RIG.reach - 0.1, w, z], 0.09, 0.14); L.seg(-0.74, h + 0.34, z, -RIG.reach * 0.8, w - 0.05, z, 0.03); L.seg(0, w + 0.55, z, -RIG.reach, w + 0.06, z, 0.011); L.seg(0, w, z, 0, w + 0.56, z, 0.026); L.seg(0, w + 0.55, z, 0.72, h + 0.34, z, 0.011); paint(G, 0, 0.4, 0x5b5751); spin(G, [-RIG.reach, w - 0.12, z - 0.03], [0, 0, 1], [[0, 0], [0, 0.11], [0.02, 0.09], [0.04, 0.09], [0.06, 0.11], [0.06, 0]], 14); }
  L.use(0xa84a30); L.seg(0, h + RIG.y + 0.05, a + 0.15, 0, h + RIG.y + 0.05, b - 0.15, 0.026); void e2;
}

// A door as on a ship: a frame, a leaf with a rounded look, hinges and dogs. The face looks along d (x or z); at: the middle of its sill on the wall.
function door(G, L, [x, y, z], d, w = 0.72, h = 1.72) {
  const F = d[0] ? [[0, 0, -d[0]], [0, 1, 0], [d[0], 0, 0], [x, y, z]] : [[d[2], 0, 0], [0, 1, 0], [0, 0, d[2]], [x, y, z]], P = (a, b, c) => [[c - a, 0], [a - c, 0], [a, c], [a, b - c], [a - c, b], [c - a, b], [-a, b - c], [-a, c]]; paint(G, 14);
  turn(G, F, () => { carry(G, P(w / 2 + 0.1, h + 0.2, 0.18).map(([a, b]) => [a, b - 0.1]), -0.03, 0.035); carry(G, P(w / 2, h, 0.12), 0, 0.075); for (const v of [0.28, h - 0.28]) box(G, [-w / 2 - 0.09, v - 0.06, 0], [-w / 2 + 0.05, v + 0.06, 0.1]); for (const v of [0.22, h * 0.36, h * 0.64, h - 0.22]) bar(G, [w / 2 - 0.07, v, 0.09], [w / 2 + 0.03, v + 0.05, 0.09], 0.025); spin(G, [0.06, h * 0.52, 0.07], [0, 0, 1], [[0, 0.02], [0.05, 0.02], [0.05, 0.12], [0.075, 0.12], [0.075, 0]], 12); }); void L;
}
// A small plate over a hand hole, with its bolts.
const hatch = (G, s, y, z, e, w = 0.55, h = 0.85) => { paint(G, 15); box(G, [e * (Math.abs(s) - 0.03), y - h / 2 - 0.06, z - w / 2 - 0.06], [e * (Math.abs(s) + 0.014), y + h / 2 + 0.06, z + w / 2 + 0.06]); box(G, [e * (Math.abs(s) - 0.03), y - h / 2, z - w / 2], [e * (Math.abs(s) + 0.032), y + h / 2, z + w / 2]); for (const a of [1, -1]) box(G, [e * Math.abs(s), y + a * h * 0.3 - 0.05, z - w / 2 - 0.05], [e * (Math.abs(s) + 0.05), y + a * h * 0.3 + 0.05, z - w / 2 + 0.03]); bar(G, [e * (Math.abs(s) + 0.055), y - 0.09, z + w * 0.34], [e * (Math.abs(s) + 0.055), y + 0.09, z + w * 0.34], 0.02); };

// The gallery that runs round a leg, y: its floor. Its outline follows the stepped plan of the cells.
function gallery(G, L, m, y) {
  const t = m * TL, R = SHAFTS.map((_, k) => at(k, y)).filter(Boolean), Q = []; for (let i = 0; i < R.length; i++) { const [a, b] = R[i]; Q.push([a, b]); if (R[i + 1]) Q.push([R[i + 1][0], b]); } // a quarter of the outline, from the end along the bridge to the side
  const q4 = [...Q.map(([a, b]) => [a, b]), ...Q.slice().reverse().map(([a, b]) => [-a, b]), ...Q.map(([a, b]) => [-a, -b]), ...Q.slice().reverse().map(([a, b]) => [a, -b])].reverse().map(([a, b]) => [a, t + b]), P = offset(q4, 0.55), n = P.length; paint(G, 1);
  G.prism(P, y - 0.12, y); G.cap2(P, y - 0.12, false); { const P2 = offset(q4, 0.568); G.prism(P2, y - 0.05, y + 0.004); G.cap2(P2, y - 0.05, false); }
  L.use(IO); const W = offset(q4, 0.5).map(([x, z]) => [x, y, z]); rail(L, [...W, W[0]], { at: [1.15, 0.6], gap: 1.12, ends: false }); L.seg(...W[0], W[0][0], y + 1.15, W[0][2], 0.026);
  for (let i = 0; i < n; i++) { const a = q4[i], b = q4[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(l / CELL)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; if (l < 0.5) continue; for (let j = 0; j <= k; j++) { const v = Math.min(l - 0.06, Math.max(0.06, l * j / k)), p = [a[0] + ux * v, 0, a[1] + uz * v]; turn(G, [[-uz, 0, ux], [0, 1, 0], [-ux, 0, -uz], p], () => { carry(G, [[-0.06, y - 0.72], [0.05, y - 0.72], [0.52, y - 0.2], [0.52, y - 0.1], [-0.06, y - 0.1]], -0.025, 0.025); }); } }
}

// Everything on one tower above the road's third strut, G and L filled for index.js. south: is this the tower on the San Francisco side?
export function top(G, L) {
  for (const m of [1, -1]) {
    const o = v => m * (TL + v); platform(G, L, m); saddle(G, m); pedestal(G, L, m); sleeve(G, L, m, 1); sleeve(G, L, m, -1); for (const y of RINGS.slice(0, 1)) gallery(G, L, m, y);
    for (const e of [1, -1]) for (const [y, a] of [[218.2, 0], [206.8, 1], [199.9, 0], [187.6, 1], [171.4, 0]]) { const s = at(0, y)[0]; hatch(G, e * s, y, m * TL + (a ? CELL * e : 0), e); }
    const S = STRUTS[1], T = STRUTS[2]; door(G, L, [0.55, S.top + S.k * TREADS[0][2] + 0.04, m * S.end], [0, 0, -m]); door(G, L, [0.55, T.top + T.k * TREADS[0][2] + 0.04, m * (TL - at(1, 163)[1])], [0, 0, -m]);
    L.use(IO); { const f = TL - at(1, 166)[1] - 0.12; ladder(L, [-1.1, T.top + T.k, m * f], [-1.1, RINGS[0] + 1.1, m * f], [1, 0, 0]); } void o;
  }
  walks(G, L); wind(G, L);
}
