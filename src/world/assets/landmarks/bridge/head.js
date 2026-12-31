import { STY } from '../styles.js';
import { offset } from '../mesh.js';
import { BOWL, CAGE, CELL, DECK, DEEP, DISHES, EDGE, IO, LANDING, LANTERN, LUG, PI, RC, RINGS, SHAFTS, STRUTS, TL, TREADS, at, back, cable, half } from './plan.js';
import { RIG, handRope } from './work.js';
import { along, bar, box, carry, channel, iron, ladder, norm, nut, paint, rail, rivet, spin, turn } from './parts.js';

// What stands on a tower of the Golden Gate Bridge and hangs on its walls, as one sees it from close by: the platforms over the legs with rails, the cast saddles, the pedestals with their cages, the sleeves in which the cables come in, walkways, hatches, doors, galleries; and what only one of the two towers has. Measures from photographs, see docs/work/bridge.md.
// Frame of the tower: x along the bridge towards the main span, y metres above the sea, z across it, for the south tower to the east. m: 1 or -1, which leg; o(v): v metres outwards from the middle of a leg.
const DARK = 0x2c2622, WHITE = 0xd9d8d2, CLAMP = 0x9a9b98, SAND = 0xcc6236, e2 = [1, -1], [LOWER, UPPER] = [224.96, 225.97]; // SAND: the walkway, paint with sand in it against slipping; LOWER, UPPER: the two level webs of a saddle
const block = (G, t, [y0, a0, b0], [y1, a1, b1]) => { const R = (a, b) => [[-a, t + b], [a, t + b], [a, t - b], [-a, t - b]]; G.loft(R(a0, b0), y0, R(a1, b1), y1); G.cap2(R(a0, b0), y0, false); G.cap2(R(a1, b1), y1); };
export const SLOPE = [1, -1].map(e => (PI - cable(e * 16.2)) / 16.2); // how steeply the cables come up to a saddle: from the main span, from the side span

function platform(G, L, m) {
  const t = m * TL, o = v => t + m * v, a = half(7) + EDGE[0], b = half(3) + EDGE[1], y = DECK, g = half(3) - 0.05; paint(G, 1);
  // A plate on a frame of channels that stands back a little under it, over a row of short broad brackets on the long sides.
  block(G, t, [y - 0.06, a, b], [y, a, b]); block(G, t, [y - 0.32, a - 0.09, b - 0.09], [y - 0.05, a - 0.09, b - 0.09]); block(G, t, [y - 0.33, a - 0.02, b - 0.02], [y - 0.285, a - 0.02, b - 0.02]);
  for (let i = 0; i < 8; i++) { const s = (i - 3.5) * CELL; for (const e of e2) { if (e < 0 && Math.abs(s) < DEEP + 0.2) continue; carry(G, [[g, y - 1.5], [g + 0.1, y - 1.5], [g + 0.17, y - 1.12], [g + 0.5, y - 0.5], [g + 0.56, y - 0.32], [g, y - 0.32]].map(([v, h]) => [o(e * v), h]), s - 0.14, s + 0.14, false); } }
  // Its rails: angle irons, the feet of the posts bolted to the outside of the plate.
  const p = a + 0.012, q = b + 0.012, w = LANDING.half + 0.14; for (const [A, B, n] of [[[-p, o(q)], [p, o(q)], [0, 0, m]], [[p, o(-q)], [p, o(q)], [1, 0, 0]], [[-p, o(-q)], [-p, o(q)], [-1, 0, 0]], [[w, o(-q)], [p, o(-q)], [0, 0, -m]], [[-p, o(-q)], [-w, o(-q)], [0, 0, -m]]]) {
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / l, 0, (B[1] - A[1]) / l], k = Math.max(1, Math.round((l - 0.84) / 1.3)), P = (v, h) => [A[0] + d[0] * v, y + h, A[1] + d[2] * v]; paint(G, 6);
    for (let i = 0; i <= k; i++) { const v = 0.42 + (l - 0.84) * i / k - 0.045; iron(G, P(v, -0.2), P(v, 1.07), d, n, 0.09, 0.07); for (const h of [-0.15, -0.03]) rivet(G, P(v + 0.05, h).map((c, j) => c + n[j] * 0.012), n, 0.02); } iron(G, P(-0.05, 1.085), P(l + 0.05, 1.085), [0, -1, 0], n, 0.075, 0.09); iron(G, P(-0.03, 0.55), P(l + 0.03, 0.55), [0, -1, 0], n, 0.06, 0.05); }
}

// The cast saddle a cable lies in: a trough, carried by deep ribs with two level webs between them.
function saddle(G, L, m) {
  const t = m * TL, o = v => t + m * v, n = 22, S = Array.from({ length: n + 1 }, (_, i) => 3.2 * (2 * i / n - 1)), B = DECK + 0.3, band = (lo, hi, k = 1) => [...S.map(s => [s * k, lo(s * k)]), ...S.slice().reverse().map(s => [s * k, hi(s * k)])];
  paint(G, 5, 0.64); box(G, [-3.7, DECK - 0.02, t - 1.5], [3.7, DECK + 0.09, t + 1.5]); box(G, [-3.52, DECK + 0.05, t - 1.43], [3.52, B, t + 1.43]);
  // Behind the ribs it is dark. The wall of the trough, thicker where the ribs run into it, its lower edge level or a hand's breadth under the back.
  G.ao = 50; carry(G, band(() => B - 0.05, s => back(s) - 0.2, 0.99), t - 0.3, t + 0.3); G.ao = 88; carry(G, band(s => back(s) - 0.98, s => back(s) - 0.06), t - 0.57, t + 0.57); G.ao = 127; for (const e of e2) carry(G, band(s => Math.min(UPPER, back(s) - 0.36), back), t + e * 0.56, t + e * 0.72); carry(G, band(s => back(s) - 0.12, s => back(s) + 0.014, 0.998), t - 0.735, t + 0.735);
  // The ribs; where two of the castings meet, two stand side by side, held together by bolts.
  for (const q of e2) for (const v of [0.21, 0.65, 1.06, 1.19, 1.6, 2, 2.4, 2.79, 3.17]) { const s = q * v, h = back(s) - 0.2, th = v > 1 && v < 1.3 ? 0.032 : 0.026; G.ao = 112; for (const e of e2) carry(G, [[0.28, B - 0.02], [1.41, B - 0.02], [1.4, LOWER + 0.04], [1.0, LOWER + 0.72], [0.8, Math.min(UPPER + 0.1, h - 0.1)], [0.725, h], [0.6, h], [0.6, LOWER + 0.5], [0.28, LOWER + 0.5]].map(([w, y]) => [t + e * w, y]), s - th, s + th, false); }
  for (const e of e2) { box(G, [-3.2, LOWER - 0.024, t + e * 0.28], [3.2, LOWER + 0.024, t + e * 1.41]); box(G, [-3.0, UPPER - 0.022, t + e * 0.55], [3.18, UPPER + 0.022, t + e * 0.86]); } G.ao = 127;
  for (const q of e2) for (const e of e2) { for (const [y, w] of [[224.3, 1.2], [224.3, 0.8], [224.66, 1.2], [224.66, 0.8], [225.2, 1.14], [225.2, 0.8], [225.55, 0.92], [225.8, 0.8]]) { nut(G, [q * 1.03, y, t + e * w], [-q, 0, 0], 0.036, 0.05); nut(G, [q * 1.22, y, t + e * w], [q, 0, 0], 0.036, 0.05); }
    for (const v of [0.2, 0.65, 1.55, 2.35, 2.95]) nut(G, [q * v, back(q * v) - 0.13, t + e * 0.72], [0, 0, e], 0.05, 0.04); for (let i = 0; i < 9; i++) nut(G, [q * (0.2 + i * 0.4), DECK + 0.09, t + e * 1.465], [0, 1, 0], 0.03, 0.05); }
  for (let i = -21; i <= 21; i++) if (Math.abs(i) > 6) for (const e of e2) rivet(G, [i * 0.15, back(i * 0.15) + 0.014, t + e * 0.69], [0, 1, 0], 0.022); // on the cover, along both edges
  // What is fixed to it on the side of the walkway: a cabinet, pipes, the ladder up to the pedestal.
  paint(G, 7, 0.55); box(G, [0.36, 224.56, o(-1.42)], [0.92, 225.14, o(-1.6)]); box(G, [0.34, 225.1, o(-1.4)], [0.94, 225.16, o(-1.62)]); for (const [s, y] of [[0.4, 224.6], [0.88, 224.6], [0.4, 225.05], [0.88, 225.05], [0.4, 224.83], [0.88, 224.83]]) nut(G, [s, y, o(-1.6)], [0, 0, -m], 0.016, 0.02, 5);
  L.use(IO); L.seg(-3.4, DECK + 0.4, o(-1.5), 3.4, DECK + 0.4, o(-1.5), 0.026); L.path([[0.52, 224.6, o(-1.52)], [0.52, 224.36, o(-1.52)], [0.3, 224.24, o(-1.54)], [-0.9, 224.24, o(-1.54)], [-1, 223.82, o(-1.6)]], 0.026); L.seg(0.7, 224.6, o(-1.52), 0.7, 223.8, o(-1.56), 0.026); L.path([[-0.36, DECK, o(-1.56)], [-0.36, 224.9, o(-1.46)], [-0.36, 226, o(-0.92)], [-0.36, 228.62, o(-0.68)]], 0.014);
  ladder(L, [0, B, o(-1.47)], [0, 227.1, o(-0.8)], [1, 0, 0], { w: 0.36, r: 0.015, rung: 0.011, step: 0.3 }); ladder(L, [0, 227.1, o(-0.8)], [0, 228.72, o(-0.7)], [1, 0, 0], { w: 0.36, r: 0.015, rung: 0.011, step: 0.3 });
}

// The pedestal on a saddle: riveted plates that lean together, ledges to stand on, plates from which the men's ropes run down, and on top a cage of angle irons round a post.
function pedestal(G, L, m) {
  const t = m * TL, o = v => t + m * v, [y0, a0, b0] = [227.2, 0.95, 0.655], [y1, a1, b1] = [228.68, 0.4, 0.6], w = y => { const k = (y - y0) / (y1 - y0); return [a0 + (a1 - a0) * k, b0 + (b1 - b0) * k]; }; paint(G, 2);
  block(G, t, [226.6, 1.13, 0.69], [226.87, 1.04, 0.67]); block(G, t, [226.86, 1.045, 0.672], [y0, 0.97, 0.657]); block(G, t, [y0 - 0.01, a0, b0], [y1, a1, b1]);
  for (let i = 0; i < 12; i++) { const y = 227.32 + i * 0.113, [a, b] = w(y); for (const e of e2) for (const f of e2) { rivet(G, [e * (a - 0.045), y, t + f * b], [0, 0, f], 0.017); rivet(G, [e * a, y, t + f * (b - 0.05)], [e, 0.37, 0], 0.02); } }
  for (const e of e2) { box(G, [e * 0.2, y0 - 0.022, o(-0.62)], [e * 1.05, y0, o(-1.06)]); box(G, [e * 0.2, y0 - 0.11, o(-1.045)], [e * 1.05, y0, o(-1.06)]); for (const s of [0.21, 1.04]) carry(G, [[o(-0.6), 226.84], [o(-1.05), 227.1], [o(-1.05), y0 - 0.01], [o(-0.6), y0 - 0.01]], e * s - 0.008, e * s + 0.008, false); }
  // Lugs for the ropes, from the floor of the cage down to where a rope is pinned to them.
  for (const e of e2) for (const f of e2) { carry(G, [[0.38, 228.66], [0.62, 228.66], [0.84, 228.24], [0.86, 228.12], [0.78, 228.04], [0.56, 227.98]].map(([s, y]) => [e * s, y]), t + f * LUG.t - 0.016, t + f * LUG.t + 0.016); spin(G, [e * LUG.s, LUG.y, t + f * LUG.t - 0.05], [0, 0, 1], [[0, 0], [0, 0.045], [0.1, 0.045], [0.1, 0]], 8); }
  // The cage: a floor in a frame of channels, and on it to the left and to the right a rail of angle irons with two storeys and cut corners, open in the middle, where chains hang across.
  const [c, d, f, r] = CAGE, h1 = f + 0.5, u = 0.295; paint(G, 6); block(G, t, [f - 0.03, c, d], [f, c, d]); for (const e of e2) { box(G, [e * c, f - 0.12, t - d], [e * (c - 0.018), f + 0.006, t + d]); box(G, [-c, f - 0.12, t + e * d], [c, f + 0.006, t + e * (d - 0.018)]); }
  for (const e of e2) {
    const corner = (P, Q, y, dn) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]), x = (Q[0] - P[0]) / l, z = (Q[1] - P[1]) / l; for (const [A, k] of [[P, 1], [Q, -1]]) turn(G, [[x * k, 0, z * k], [0, 1, 0], [-z * k, 0, x * k], [A[0], y, A[1]]], () => carry(G, [[0, 0], [0.15, 0], [0.06, dn * 0.09], [0, dn * 0.09]], -0.007, 0.007)); };
    for (const z of e2) { const s0 = e * u, s1 = e * (c - 0.012), zz = t + z * (d - 0.012), out = [0, 0, z]; for (const [s, X] of [[s0, e], [s1, -e]]) iron(G, [s, f, zz], [s, r, zz], [X, 0, 0], [0, 0, -z], 0.075, 0.075); for (const y of [r, h1]) { iron(G, [s0, y, zz], [e * (c + (y === r ? 0.05 : 0.03)), y, zz], [0, -1, 0], out, 0.09, 0.05); corner([s0 + e * 0.07, zz], [s1 - e * 0.07, zz], y - 0.08, -1); } corner([s0 + e * 0.07, zz], [s1 - e * 0.07, zz], f, 1); L.use(0x7b4a34); L.seg(s0 - e * 0.03, f + 0.05, zz + z * 0.02, s0 - e * 0.03, r - 0.05, zz + z * 0.02, 0.011); }
    const s = e * (c - 0.012), [z0, z1] = [t - d + 0.012, t + d - 0.012]; for (const y of [r, h1]) { iron(G, [s, y, z0], [s, y, z1], [0, -1, 0], [e, 0, 0], 0.09, 0.05); corner([s, z0 + 0.07], [s, z1 - 0.07], y - 0.08, -1); } corner([s, z0 + 0.07], [s, z1 - 0.07], f, 1); }
  L.use(0x6d4535); for (const z of e2) for (const y of [r - 0.07, h1 - 0.02]) L.path(Array.from({ length: 7 }, (_, i) => { const x = i / 3 - 1; return [x * (u - 0.02), y - 0.11 * (1 - x * x), t + z * (d - 0.01)]; }), 0.009);
  paint(G, 2); box(G, [-0.14, f - 0.01, t - 0.14], [0.14, LANTERN[0], t + 0.14]); for (let i = 0; i < 11; i++) for (const e of e2) for (const z of e2) rivet(G, [e * 0.115, f + 0.06 + i * 0.085, t + z * 0.14], [0, 0, z], 0.014);
  // Two cameras under white hoods that look down along the cables.
  for (const e of e2) { const y = m > 0 ? 228.74 : 229.14; paint(G, 6); box(G, [e * (c - 0.02), y - 0.08, o(-0.5)], [e * (c + 0.24), y - 0.055, o(-0.36)]); box(G, [e * (c + 0.12), y - 0.06, o(-0.45)], [e * (c + 0.16), y + 0.04, o(-0.41)]); G.use(WHITE, { rough: 0.45, sty: STY.metal, seed: 0 }); turn(G, [[e * 0.9, -0.43, 0], [e * 0.43, 0.9, 0], [0, 0, e], [e * (c + 0.17), y + 0.08, o(-0.43)]], () => box(G, [-0.17, -0.045, -0.055], [0.19, 0.055, 0.055])); }
}

// A mast with the cups and the vane that tell the bridge how it blows. at: its foot; the cups turn and are drawn by themselves (index.js), here is what stands still.
export const WIND = { s: half(7) + EDGE[0] - 0.09, z: TL + half(3) + EDGE[1] - 0.09, y: DECK, up: 3.3, arm: 0.42 };
function wind(G, L) { const { s, z, y, up, arm } = WIND; L.use(0xb7b4aa); L.seg(s, y, z, s, y + up, z, 0.022); L.seg(s - arm, y + up, z, s + arm, y + up, z, 0.013); L.seg(s - arm, y + up, z, s - arm, y + up + 0.2, z, 0.011); L.seg(s + arm, y + up, z, s + arm, y + up + 0.2, z, 0.011); L.seg(s, y + 2.1, z, s - 0.8, y + 0.05, z - 0.55, 0.008); paint(G, 0, 0.45, 0x8b8881); box(G, [s - 0.09, y + 1.35, z - 0.2], [s + 0.09, y + 1.72, z - 0.03]); }

// The sleeve round a cable where it leaves the saddle: a hood under the wall of the trough, a collar, two halves held together by bolts along both sides, a double collar at the lower end. e: 1 towards the main span.
function sleeve(G, L, m, e) {
  const t = m * TL, k = SLOPE[e > 0 ? 0 : 1], d = norm([e, -k, 0]), c = Math.abs(d[0]), O = [0, PI, t], a = s => s / c, put = (s, h, z) => [d[0] * a(s) + e * k * c * h, PI + d[1] * a(s) + c * h, t + z]; // s metres from the middle of the tower, h above the axis, z beside it
  paint(G, 8); spin(G, O, d, [[a(2.9), 0], [a(2.9), 0.64], [a(3.83), 0.64], [a(3.83), 0.69], [a(3.88), 0.72], [a(4.14), 0.72], [a(4.2), 0.68], [a(4.2), 0.6], [a(4.26), 0.58], [a(6.8), 0.56], [a(6.8), 0.6], [a(6.86), 0.69], [a(6.94), 0.69], [a(6.94), 0.6], [a(7.1), 0.6], [a(7.1), 0.69], [a(7.18), 0.69], [a(7.22), 0.6], [a(7.36), 0.5], [a(7.36), RC - 0.02]], 32);
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12 * Math.PI * 2, h = Math.sin(u), z = Math.cos(u); nut(G, put(7.18, 0.645 * h, 0.645 * z), d, 0.03, 0.05); nut(G, put(6.86, 0.645 * h, 0.645 * z), d.map(v => -v), 0.03, 0.05); }
  for (const f of e2) { bar(G, put(4.02, 0, f * 0.74), put(4.02, 0, f * 0.86), 0.16, 0.2, [0, 1, 0]); bar(G, put(4.2, 0, f * 0.6), put(6.82, 0, f * 0.6), 0.15, 0.075, [0, 1, 0]); for (let i = 0; i < 12; i++) { const s = 4.32 + i * 0.216; nut(G, put(s, 0.036, f * 0.632), [e * k, 1, 0], 0.028, 0.05); nut(G, put(s, -0.036, f * 0.632), [-e * k, -1, 0], 0.028, 0.06); } }
  // The men's ropes end at the pedestal: an eye on its pin, a long turnbuckle, a socket (rope.js goes on from there).
  for (const f of e2) { const z = t + f * LUG.t, A = [e * LUG.s, LUG.y, z], g = e * 2.3, B = [g, cable(g) + handRope(g), z], q = norm(B.map((v, i) => v - A[i])), P = (v, h = 0) => [A[0] + q[0] * v - e * q[1] * h * e, A[1] + q[1] * v + q[0] * e * h, z], l = Math.hypot(B[0] - A[0], B[1] - A[1]); L.use(0x8a4632); L.seg(...P(0), ...P(0.42), 0.017); for (const h of [0.036, -0.036]) L.seg(...P(0.44, h), ...P(1.1, h), 0.011); L.seg(...P(1.08), ...P(1.36), 0.016); L.seg(...P(1.36), ...P(l), 0.0095); paint(G, 9, 0.6, 0x8e4a34); for (const [v, w, r] of [[0.4, 0.1, 0.034], [1.04, 0.1, 0.034], [1.34, 0.16, 0.03]]) spin(G, P(v), q, [[0, 0], [0, r * 0.7], [w * 0.3, r], [w * 0.7, r], [w, r * 0.7], [w, 0]], 7); spin(G, [A[0], A[1], z - 0.03], [0, 0, 1], [[0, 0], [0, 0.04], [0.06, 0.04], [0.06, 0]], 8); }
}

// The walkway over the uppermost strut with its rails, and what the painters keep on the second.
function walks(G, L) {
  const [A, B] = STRUTS, y = A.top, [t0, t1] = LANDING.t, [t2, t3] = LANDING.up, h1 = LANDING.y; paint(G, 4, 0.9, SAND);
  box(G, [-0.61, y - 0.01, -t1], [0.61, y + 0.008, t1]); for (const m of e2) { box(G, [-0.61, h1 - 0.01, m * (t0 - 0.02)], [0.61, h1 + 0.008, m * t3]); box(G, [-0.61, DECK - 0.03, m * (t2 - 0.02)], [0.61, DECK, m * (TL - half(3) - 0.6)]); }
  // Steps of grating between two cheeks: four up to the landing, two more to the platform.
  for (const m of e2) for (const [a, b, lo, hi, n] of [[t1, t0, y, h1, 4], [t3, t2, h1, DECK, 2]]) { paint(G, 4, 0.8, SAND); for (let i = 1; i < n; i++) { const z = m * (a + (b - a) * i / n), h = lo + (hi - lo) * i / n; box(G, [-0.6, h - 0.05, z - 0.13], [0.6, h, z + 0.13]); } paint(G, 6); for (const s of [0.61, -0.61]) carry(G, [[m * (a - 0.16), lo], [m * (a - 0.16), lo + 0.12], [m * (b - 0.05), hi + 0.06], [m * (b + 0.02), hi], [m * (b + 0.02), lo]], s - 0.008, s + 0.008, false); }
  // Rails: channels on angle irons, every post held by a slanting bar on its outside; a kerb along both edges, a pipe with cables under one rail.
  const line = [[-t2 - 0.1, DECK], [-t3 + 0.1, h1], [-t0 - 0.1, h1], [-t1 + 0.1, y], [t1 - 0.1, y], [t0 + 0.1, h1], [t3 - 0.1, h1], [t2 + 0.1, DECK]], floor = z => { const v = Math.abs(z); return v < t1 ? y : v < t0 + 0.1 ? y + (h1 - y) * Math.min(1, (v - t1 + 0.1) / (t0 - t1 + 0.1)) : v < t3 ? h1 : h1 + (DECK - h1) * Math.min(1, (v - t3 + 0.1) / (t2 - t3 + 0.2)); };
  for (const e of e2) { paint(G, 6); const s = e * 0.68; for (let i = 0; i + 1 < line.length; i++) { const [z, h] = line[i], [w, k] = line[i + 1]; channel(G, [s, h + 1.08, z], [s, k + 1.08, w], [1, 0, 0], [0, 1, 0], 0.12, 0.055); iron(G, [s - e * 0.04, h + 0.56, z], [s - e * 0.04, k + 0.56, w], [0, -1, 0], [e, 0, 0], 0.075, 0.06); }
    for (const z of [1.2, 3.6, 6, 7.3, 8.6, 10.3, 11.1]) for (const m of e2) { const h = floor(z), foot = z > 11 ? DECK : z > 8 ? h1 - 0.02 : y, out = z > 11 ? 0.75 : z > 8 ? 0.68 : 0.8; iron(G, [s - e * 0.045, h - 0.01, m * z - 0.045], [s - e * 0.045, h + 1.03, m * z - 0.045], [e, 0, 0], [0, 0, 1], 0.09, 0.09); if (z > 10 && z < 11) continue; iron(G, [s + e * 0.04, h + 0.98, m * z - 0.03], [s + e * out, foot, m * z - 0.03], [0, 0, 1], [e, 1, 0], 0.075, 0.06); box(G, [s + e * (out - 0.13), foot - 0.01, m * z - 0.07], [s + e * (out + 0.13), foot + 0.016, m * z + 0.07]); for (const d of [0.09, -0.09]) nut(G, [s + e * (out + d), foot + 0.016, m * z + 0.045], [0, 1, 0], 0.02, 0.022, 5); }
    iron(G, [e * 1.86, y - 0.005, -7.35], [e * 1.86, y - 0.005, 7.35], [0, 1, 0], [e, 0, 0], 0.1, 0.07); }
  L.use(IO); L.path([[0.6, y + 0.98, -7.2], [0.6, y + 0.98, 7.2], [0.6, h1 + 0.98, 8.5], [0.6, h1 + 0.98, 10.2]], 0.024);
  // A hatch in the walkway, a strip of grating on either side of it, a lamp in its basket at a post.
  paint(G, 6); box(G, [-0.33, y, 3.95], [0.33, y + 0.03, 4.95]); bar(G, [-0.1, y + 0.05, 4.85], [0.1, y + 0.05, 4.85], 0.018); for (const z of [4, 4.45, 4.9]) box(G, [0.31, y, z - 0.05], [0.37, y + 0.05, z + 0.05]); paint(G, 0, 0.9, DARK); for (const z of [3.68, 5.2]) box(G, [-0.6, y, z - 0.09], [0.6, y + 0.012, z + 0.09]);
  for (const m of e2) { const s = -m * 0.56, z = m * 10.3, h = h1 + 0.72; paint(G, 6); spin(G, [s, h + 0.14, z], [0, 1, 0], [[0, 0], [0, 0.05], [0.03, 0.05], [0.09, 0.028], [0.09, 0]], 8); G.use(0xc9c6b8, { rough: 0.15, sty: STY.metal, seed: 0 }); G.lathe(s, z, [[0, h], [0.035, h + 0.02], [0.04, h + 0.14]], 8, { smooth: true }); L.use(CLAMP); for (let i = 0; i < 4; i++) { const u = i * Math.PI / 2 + 0.4, x = Math.cos(u) * 0.052, v = Math.sin(u) * 0.052; L.path([[s + x, h + 0.14, z + v], [s + x, h + 0.02, z + v], [s, h - 0.03, z]], 0.004); } }
  // The second strut: the winch of the painters' scaffolds, a frame on wheels with two small houses and a sheave above, a short rail and a box.
  const h = B.top, q = DEEP - 0.07; rig(G, L, h); L.use(IO); rail(L, [[-q, h, -6.2], [-q, h, -4.6]], {}); rail(L, [[q, h, -6.2], [q, h, 6.2]], { gap: 2.05 }); paint(G, 3, 0.6, 0x4a3029); box(G, [-0.9, h + 0.1, 4.4], [0.1, h + 1.05, 5.4]); box(G, [-0.95, h + 1.05, 4.35], [0.15, h + 1.1, 5.45]); for (const s of [-0.8, 0]) box(G, [s - 0.05, h - 0.01, 4.4], [s + 0.05, h + 0.12, 5.4]);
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

// ---- what only one of the towers has ----
// The lamp that turns on the pedestal of the eastern leg: a drum of ribbed glass on a foot, a ring round its middle.
function beacon(G, m) {
  const t = m * TL, [y, z] = LANTERN; paint(G, 6); G.lathe(0, t, [[0.2, y - 0.02], [0.2, y + 0.03], [0.155, y + 0.05], [0.155, y + 0.09], [0.12, y + 0.09]], 16); G.use(0x8f3a2e, { rough: 0.12, sty: STY.metal, seed: 0 }); for (const b of [y + 0.09, y + 0.36]) { const g = [[0.12, b]]; for (let i = 0; i < 4; i++) g.push([0.142, b + 0.03 + i * 0.056], [0.128, b + 0.055 + i * 0.056]); g.push([0.1, b + 0.24]); G.lathe(0, t, g, 18, { smooth: true }); }
  paint(G, 6); G.lathe(0, t, [[0.12, y + 0.32], [0.16, y + 0.325], [0.16, y + 0.37], [0.12, y + 0.375]], 18); G.use(0xb9b7b0, { rough: 0.3, sty: STY.metal, seed: 0 }); G.lathe(0, t, [[0.12, y + 0.58], [0.15, y + 0.59], [0.15, y + 0.62], [0.05, z - 0.06], [0, z - 0.055]], 16); paint(G, 6); G.lathe(0, t, [[0.045, z - 0.07], [0.045, z], [0, z]], 10); L6(G, t, y);
}
const L6 = (G, t, y) => { paint(G, 6); for (let i = 0; i < 4; i++) { const u = (i + 0.5) * Math.PI / 2, x = Math.cos(u) * 0.155, z = Math.sin(u) * 0.155; box(G, [x - 0.006, y + 0.08, t + z - 0.006], [x + 0.006, y + 0.6, t + z + 0.006]); } };
// A dish: the bowl, its rim with a ring of holes behind, the drum in the middle of its back with clips round it, before it the bent pipe of the feed held by three wires. o: middle of the rim, v: where it looks, side: 1 or -1, on which side its feed bends.
function dish(G, L, o, v) {
  const [R, deep, drum] = BOWL, F = along(o, v.map(c => -c)), n = 48, front = r => deep * (1 - (r / 1.46) ** 2), P = (a, x, z) => [0, 1, 2].map(k => o[k] + F[0][k] * x + F[1][k] * a + F[2][k] * z), rs = [0, 0.35, 0.7, 1, 1.25, 1.46]; paint(G, 0);
  turn(G, F, () => {
    G.lathe(0, 0, rs.map(r => [r, front(r)]), n, { smooth: true }); G.lathe(0, 0, [[1.46, 0], [R, 0], [R, 0.13], [1.28, 0.13]], n); G.lathe(0, 0, [1.28, 1.1, 0.9, 0.7, 0.5].map(r => [r, front(r) + 0.02]), n, { smooth: true }); G.lathe(0, 0, [[0.565, 0.4], [0.565, drum], [0.47, drum], [0.47, drum - 0.05], [0, drum - 0.05]], 28);
    for (let i = 0; i < 20; i++) { const u = i / 20 * Math.PI * 2, c = Math.cos(u), s = Math.sin(u); box(G, [c * 0.585 - 0.03, drum - 0.05, s * 0.585 - 0.03], [c * 0.585 + 0.03, drum + 0.015, s * 0.585 + 0.03]); }
    paint(G, 0, 0.9, 0x34110b); G.ao = 40; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), b = a + Math.PI / 24, k = (r, w) => [Math.cos(b + w) * r, Math.sin(b + w) * r]; if (i % 3) G.lathe(c * 1.39, s * 1.39, [[0.055, 0.125], [0.055, 0.1335], [0, 0.1335]], 8); else { const q = [k(1.45, 0.035 - Math.PI / 24), k(1.45, -0.035 - Math.PI / 24), k(1.32, -0.014 - Math.PI / 24), k(1.32, 0.014 - Math.PI / 24)]; G.prism(q, 0.125, 0.1335); } } G.ao = 127;
  });
  L.use(IO); L.path([P(deep, 0, 0), P(-0.45, 0, 0), P(-0.55, 0.04, 0.04), P(-0.58, 0.15, 0.1), P(-0.5, 0.2, 0.12)], 0.022); L.use(0x5a3a30); for (const u of [0.5, 2.6, 4.7]) L.seg(...P(-0.5, 0, 0), ...P(front(1), Math.cos(u), Math.sin(u)), 0.0035);
}
// The frame on the walkway that carries the two dishes, with the stays that hold their rims, a pipe, and the white antenna behind it.
function radio(G, L) {
  const y = STRUTS[0].top, Y = 225.7, M = 224.71, [near, far] = [-0.33, -1.3], X = [1, 0, 0], U = [0, 1, 0]; paint(G, 6);
  for (const [z, k] of [[near, 1], [far, -1]]) { for (const s of [0.55, -0.55]) iron(G, [s, y, z], [s, Y - 0.02, z], [-Math.sign(s), 0, 0], [0, 0, -k], 0.1, 0.1); channel(G, [-0.7, Y, z], [0.9, Y, z], [0, 0, 1], U, 0.14, 0.1); channel(G, [-0.6, M, z], [0.92, M, z], [0, 0, 1], U, 0.12, 0.09); for (const s of e2) { iron(G, [s * 0.05, Y - 0.12, z + k * 0.06], [s * 1.3, y + 0.01, z + k * 0.06], [0, 1, 0], [0, 0, k], 0.1, 0.07); box(G, [s * 1.3 - 0.14, y - 0.01, z + k * 0.06 - 0.09], [s * 1.3 + 0.14, y + 0.018, z + k * 0.06 + 0.09]); } carry(G, [[-0.2, Y - 0.25], [0.2, Y - 0.25], [0.24, Y - 0.05], [-0.24, Y - 0.05]], z + k * 0.05, z + k * 0.062); for (const [x, h] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, -0.2], [0.12, -0.2]]) nut(G, [x, Y + h, z + k * 0.07], [0, 0, k], 0.022, 0.03, 6);
    carry(G, [[-0.62, Y - 0.005], [-0.04, Y - 0.005], [-0.06, Y + 0.075], [-0.52, Y + 0.05]], z - 0.01, z + 0.01); carry(G, [[0.12, Y - 0.005], [0.86, Y - 0.005], [0.78, Y + 0.09], [0.14, Y + 0.05]], z - 0.01, z + 0.01); }
  for (const s of [0.55, -0.55]) for (const h of [Y, M]) iron(G, [s, h, far], [s, h, near], [0, -1, 0], X, 0.09, 0.07);
  for (const [s, z] of [[0.84, -0.44], [-0.82, -1.08]]) { spin(G, [s, 224.2, z], U, [[0, 0], [0, 0.057], [1.52, 0.057], [1.52, 0]], 14); for (const h of [224.42, 225.02, 225.5]) spin(G, [s, h, z], U, [[0, 0.05], [0, 0.085], [0.07, 0.085], [0.07, 0.05]], 14); }
  // from the pipes to the drums of the dishes, and the stays
  DISHES.forEach(({ at: o, look: v }, i) => { dish(G, L, o, v); const [s, z] = i ? [-0.82, -1.08] : [0.84, -0.44], c = o.map((a, k) => a - v[k] * (BOWL[2] - 0.06)); paint(G, 6); for (const h of [0.28, -0.28]) bar(G, [s, c[1] + h, z], [c[0], c[1] + h, c[2]], 0.05, 0.12); });
  L.use(IO); const S = [[[0.55, 225.1, -0.24], [2.0, 224.93, 0.86]], [[0.56, 224.91, -0.26], [-1.6, 224.47, 0.4]]]; for (const [a, b] of S) { L.seg(...a, ...b, 0.031); const d = norm(b.map((q, k) => q - a[k])); G.use(CLAMP, { rough: 0.4, sty: STY.metal, seed: 0 }); spin(G, a.map((q, k) => q + d[k] * 0.02), d, [[0, 0.03], [0, 0.05], [0.07, 0.05], [0.07, 0.03]], 10); }
  L.use(DARK); L.path([[-1.1, 224.4, -0.95], [-0.5, 224.62, -0.8], [0, 224.6, -0.78], [0.5, 224.7, -0.6], [0.95, 224.6, -0.5]], 0.026); L.path([[0.02, 225.6, -0.4], [0.03, 224.4, -0.42], [0.3, 222.8, -0.36]], 0.012);
  L.use(IO); L.seg(0, 224.62, -0.46, 0, 226.4, -0.46, 0.034); paint(G, 6); spin(G, [0, 226.36, -0.46], U, [[0, 0], [0, 0.066], [0.1, 0.066], [0.1, 0.05], [0.72, 0.05], [0.75, 0.056], [0.77, 0.05], [0.77, 0]], 14); L.seg(0, 224.6, -1.58, 0, 226.42, -1.58, 0.03); G.use(CLAMP, { rough: 0.4, sty: STY.metal, seed: 0 }); for (const h of [225.95, 226.24]) { spin(G, [0, h, -1.58], U, [[0, 0.03], [0, 0.048], [0.05, 0.048], [0.05, 0.03]], 12); box(G, [-0.09, h + 0.01, -1.6], [0.09, h + 0.04, -1.56]); } L.use(WHITE); L.seg(0, 226.4, -1.58, 0, 229.6, -1.58, 0.024); L.use(0x5c6b5c); L.seg(0, 229.58, -1.58, 0, 229.66, -1.58, 0.028);
}
// south: is this the tower on the San Francisco side? The other one stands turned round, so its eastern leg is the other one of the two.
export function crown(G, L, south) { beacon(G, south ? 1 : -1); if (!south) return; radio(G, L); wind(G, L); }

// Everything both towers have above the road's third strut, G and L filled for close.js.
export function top(G, L) {
  for (const m of e2) {
    platform(G, L, m); saddle(G, L, m); pedestal(G, L, m); sleeve(G, L, m, 1); sleeve(G, L, m, -1); for (const y of RINGS.slice(0, 1)) gallery(G, L, m, y);
    for (const e of e2) for (const [y, a] of [[218.2, 0], [206.8, 1], [199.9, 0], [187.6, 1], [171.4, 0]]) { const s = at(0, y)[0]; hatch(G, e * s, y, m * TL + (a ? CELL * e : 0), e); }
    const S = STRUTS[1], T = STRUTS[2]; door(G, L, [0.55, S.top + S.k * TREADS[0][2] + 0.04, m * S.end], [0, 0, -m]); door(G, L, [0.55, T.top + T.k * TREADS[0][2] + 0.04, m * (TL - at(1, 163)[1])], [0, 0, -m]);
    L.use(IO); { const f = TL - at(1, 166)[1] - 0.12; ladder(L, [-1.1, T.top + T.k, m * f], [-1.1, RINGS[0] + 1.1, m * f], [1, 0, 0]); }
  }
  walks(G, L);
}
