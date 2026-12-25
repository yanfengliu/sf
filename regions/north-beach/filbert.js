import { ccw, shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import '../../src/world/assets/landmarks/rocks.js';
import { AT, BALCONY, FENCE, FLIGHTS, LANDINGS, ROUND, TURN, aslant, world } from './filbert-plan.js';
import { coat, dice, layers, mix, noise, raise, soft } from './filbert-green.js';
import cliff from './filbert-cliff.js';

// The lower Filbert Steps, from Sansome Street up the cliff that the quarries left of Telegraph Hill. Two flights between plastered walls round a half circle, then open flights of concrete planks: one along the house, two aslant up the slope on a single beam.
// Places and heights from the laser scan of 2023 (filbert-plan.js), looks from photographs: seen from the court and from above in 2025, from across the street in 2013, on the stairs in 2014.
plain('nbPlaster', 'concrete', { weather: [0.09, 0.22, 0.07, 0] });
plain('nbPlank', 'concrete', { weather: [0.26, 0.2, 0.2, 0] });
const PLASTER = 0xa2a4ab, PATCH = 0x98a1a6, PIPE = 0x9b9fa5, PLANK = 0x78746b, BEAM = 0x8a776c, STEEL = 0x9d9b91, CAP = 0x5d4b40, POLE = 0x4b3933, TAR = 0x3f2a22, BARE = 0x9a6e52, C = Math.cos(TURN), S = Math.sin(TURN), { hypot, PI, max, min, round, sin, cos, sqrt } = Math;
const home = G => G.at(AT[0], 0, AT[1], TURN), onto = (G, f) => { const [x, z] = world(...f.at), a = f.to[0] * C + f.to[1] * S, b = f.to[1] * C - f.to[0] * S; return G.at(x, 0, z, Math.atan2(-b, a)); }; // the frame of a flight: x up the way, z to its right
const arc = ([x, z], r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return [x + r * cos(a), z + r * sin(a)]; });

// A wall between two lines, R on the right as one walks along it. foot: height, top: one for each place. Where it bends softly it is shaded as round.
function wall(G, R, L, foot, top) {
  const out = (P, i, s) => { const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(a[1] - b[1]) / l * s, (b[0] - a[0]) / l * s]; }, bend = (P, i, j, s) => { const m = out(P, i, s), k = j === i ? i - 1 : i + 1; if (k < 0 || k > P.length - 2) return m; const o = out(P, k, s), x = m[0] + o[0], z = m[1] + o[1], l = hypot(x, z); return m[0] * o[0] + m[1] * o[1] < 0.85 ? m : [x / l, z / l]; };
  const side = (P, i, s, u0, u1) => { const [p, q] = s > 0 ? [i, i + 1] : [i + 1, i], put = (j, y, u) => { const [x, z] = bend(P, i, j, s); return G.v(P[j][0], y, P[j][1], x, 0, z, u, y); }, a = put(p, foot, u0), b = put(q, foot, u1), c = put(q, T(q), u1), d = put(p, T(p), u0); G.t(a, b, c); G.t(a, c, d); };
  let run = 0; const T = i => Array.isArray(top) ? top[i] : top, face = (a, b, t0, t1, u0, u1) => G.quad8(a[0], foot, a[1], b[0], foot, b[1], b[0], t1, b[1], a[0], t0, a[1], u0, foot, u1, foot, u1, t1, u0, t0);
  for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], c = L[i + 1], d = L[i], u = run + hypot(b[0] - a[0], b[1] - a[1]), t0 = T(i), t1 = T(i + 1); side(R, i, 1, run, u); side(L, i, -1, u, run); G.quad8(a[0], t0, a[1], b[0], t1, b[1], c[0], t1, c[1], d[0], t0, d[1], run, 0, u, 0, u, 0.23, run, 0.23); run = u; }
  const n = R.length - 1; face(L[0], R[0], T(0), T(0), 0, 0.23); face(R[n], L[n], T(n), T(n), 0, 0.23);
}
const slab = (G, ring, y, thick) => { const P = ccw(ring); G.prism(P, y - thick, y); G.cap2(P, y - thick, false); };
// A round pipe along places in space, without a seam at its bends.
function pipe(G, P, r, seg = 7) {
  const n = P.length, unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let s = null, o = -1, run = 0;
  for (let i = 0; i < n; i++) { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)], t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); if (!s) s = unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); const k = s[0] * t[0] + s[1] * t[1] + s[2] * t[2]; s = unit([s[0] - t[0] * k, s[1] - t[1] * k, s[2] - t[2] * k]); const q = cross(s, t); if (i) run += hypot(P[i][0] - a[0], P[i][1] - a[1], P[i][2] - a[2]);
    const m = G.n; for (let e = 0; e <= seg; e++) { const w = e / seg * 2 * PI, c = cos(w), d = sin(w), x = s[0] * c + q[0] * d, y = s[1] * c + q[1] * d, z = s[2] * c + q[2] * d; G.v(P[i][0] + x * r, P[i][1] + y * r, P[i][2] + z * r, x, y, z, w * r, run); } if (o >= 0) for (let e = 0; e < seg; e++) { G.t(o + e, o + e + 1, m + e + 1); G.t(o + e, m + e + 1, m + e); } o = m; }
}
// The same members once more as lines: they carry on where a bar is finer than a pixel.
const thin = (W, a, b, r) => { const p = world(a[0], a[2]), q = world(b[0], b[2]); W.seg(p[0], a[1], p[1], q[0], b[1], q[1], r); };
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), up = (p, h) => [p[0], p[2] + h, p[1]]; // places of the rails: [x, z, height of the way beside them]

// Steel railing: posts, a baluster over every tread, a thin rail below, on top a flat brown cap.
function railing(T, P, { cap = true, high = 1.02, gap = 0.258 } = {}) {
  const { bars, sticks, W, near } = T, b = (G, p, q, w, h = w) => G.beam(...p, ...q, w, h, 0, 1, 0, true);
  for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 2.06)), m = max(1, round(l / gap)); W.use(cap ? CAP : STEEL, 0.6); thin(W, up(p, high), up(q, high), 0.02); if (!near) continue;
    W.use(STEEL, 0.6); thin(W, up(p, 0.12), up(q, 0.12), 0.008); bars.use(STEEL, { sty: STY.smooth, rough: 0.6 }); b(bars, up(p, 0.12), up(q, 0.12), 0.03, 0.012);
    for (let k = i ? 1 : 0; k <= n; k++) { const e = between(p, q, k / n); thin(W, up(e, -0.12), up(e, high), 0.018); b(bars, up(e, -0.12), up(e, high), 0.045); }
    for (let k = 1; k < m; k++) { if (Math.abs(k / m * n - round(k / m * n)) * l / n < gap * 0.4) continue; const e = between(p, q, k / m); thin(W, up(e, 0.12), up(e, high), 0.0065); sticks.use(STEEL, { sty: STY.smooth, rough: 0.6 }); b(sticks, up(e, 0.12), up(e, high), 0.016); }
    bars.use(cap ? CAP : STEEL, { sty: STY.paint, rough: 0.7 }); b(bars, up(p, high + 0.015), up(q, high + 0.015), cap ? 0.09 : 0.04, 0.035); }
}
// Two pipes above each other on posts; where they begin (loop) they bend round into one another. foot: from which height above the way the posts stand.
function pipes(T, P, { high = 0.95, low = 0.58, loop = false, foot = 0.18 } = {}) {
  const { bars, W, near } = T, r = 0.024, top = P.map(p => up(p, high)), bot = P.map(p => up(p, low)); let line = null;
  if (loop) { const a = top[0], b = top[1], l = hypot(a[0] - b[0], a[2] - b[2]), d = [(a[0] - b[0]) / l, 0, (a[2] - b[2]) / l], h = (high - low) / 2; line = [...bot.slice().reverse(), ...[-60, -30, 0, 30, 60].map(e => { const w = e * PI / 180; return [a[0] + d[0] * h * cos(w), a[1] - h + h * sin(w), a[2] + d[2] * h * cos(w)]; }), ...top]; }
  for (const L of line ? [line] : [bot, top]) { W.use(PIPE, 0.6); for (let i = 0; i + 1 < L.length; i++) thin(W, L[i], L[i + 1], 0.02); if (near) { bars.use(PIPE, { sty: STY.smooth, rough: 0.55 }); pipe(bars, L, r, 8); } } if (!near) return;
  const run = [0], s0 = loop ? 0.04 : 0.15; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = run.at(-1), n = max(1, round((all - 0.15 - s0) / 1.9));
  for (let k = 0; k <= n; k++) { const s = s0 + (all - 0.15 - s0) * k / n; let i = 1; while (i < P.length - 1 && run[i] < s) i++; const e = between(P[i - 1], P[i], (s - run[i - 1]) / (run[i] - run[i - 1] || 1)); W.use(PIPE, 0.6); thin(W, up(e, foot), up(e, high), 0.02); pipe(bars, [up(e, foot), up(e, high)], r, 8); }
}

// Treads as planks of concrete, one over the other with nothing between them.
function planks(G, f, seed) { onto(G, f); const h = (f.head - f.foot) / f.n, R = dice(seed); for (let k = 1; k < f.n; k++) { G.use(shade(PLANK, 0.92 + 0.16 * R()), { sty: STY.nbPlank, rough: 0.9, seed: seed * 20 + k }); G.box((k - 1) * f.tread - 0.012, f.foot + k * h - 0.068, -f.wide / 2, k * f.tread + 0.03, f.foot + k * h, f.wide / 2, ''); } }
// The one beam below the flights on the slope: its upper side is notched, so that every plank lies level on a tooth.
function beam(G, f, z, wide, near) {
  onto(G, f).use(BEAM, { sty: STY.nbPlank, rough: 0.92, ao: 0.8 }); const h = (f.head - f.foot) / f.n, t = f.tread, a = z - wide / 2, b = z + wide / 2, y = x => f.foot - 0.074 + h / t * x, x0 = -0.12, x1 = (f.n - 1) * t + 0.05, k = 1 / sqrt(1 + (h / t) ** 2);
  G.beam(x0, y(x0) - 0.225, z, x1, y(x1) - 0.225, z, wide, 0.45 * k, 0, 1, 0, true); if (!near) return;
  for (let i = 1; i < f.n; i++) { const p = (i - 1) * t + 0.03, q = i * t, top = f.foot + i * h - 0.069; G.quad(p, y(p) - 0.01, a, p, y(p) - 0.01, b, p, top, b, p, top, a); G.tri(p, y(p) - 0.01, b, q, top, b, p, top, b); G.tri(p, y(p) - 0.01, a, p, top, a, q, top, a); }
}
// Square pier whose head spreads along the beam it carries.
function pier(G, x, z, top, foot, { w = 0.48, d = 0.42, spread = 0.42, head = 0.42 } = {}) { G.use(BEAM, { sty: STY.nbPlank, rough: 0.92, ao: 0.8 }); const R = (e, o = 0) => ccw([[x - e / 2, z - d / 2 - o], [x + e / 2, z - d / 2 - o], [x + e / 2, z + d / 2 + o], [x - e / 2, z + d / 2 + o]]); if (!spread) return void G.prism(R(w), foot, top, { cap: false }); G.prism(R(w), foot, top - head, { cap: false }); G.loft(R(w), top - head, R(w + spread * 2), top); }

export default (ctx, near) => {
  const G = ctx.geo(), bars = near ? ctx.geo() : null, sticks = near ? ctx.geo() : null, W = ctx.thin(), T = { bars, sticks, W, near }, { a: A, b: B, c1, c2, d1, d2, w1, w2 } = FLIGHTS, seg = near ? 14 : 7;
  for (const g of [G, bars, sticks]) if (g) home(g);

  // ---- plastered walls. The outer one goes up beside the first flight, round the half circle and up again on the far side of the second.
  const ends = 0.171 / 0.30, rise = z => 6.261 + 0.22 + (-0.40 - z) * ends, back = z => 7.80 + 0.22 + (z + 2.95) * 0.171 / 0.28, [cx, cz] = ROUND.at, TOP = 8.28;
  const out = arc([cx, cz], ROUND.outer, 0, -180, seg), inn = arc([cx, cz], ROUND.inner, 0, -180, seg);
  G.use(PATCH, { sty: STY.nbPlaster, rough: 0.93, seed: 3 }); wall(G, [[7.58, -0.32], [7.58, -0.45], [7.58, -2.8], [7.58, -2.85]], [[7.35, -0.32], [7.35, -0.45], [7.36, -2.8], [7.36, -2.85]], 5.6, [rise(-0.4), rise(-0.45), rise(-2.8), rise(-2.8) + 0.03]);
  G.use(PLASTER, { sty: STY.nbPlaster, rough: 0.93, seed: 5 }); wall(G, out, inn, 5.6, TOP); const turn = -2.95 + (TOP - 8.02) * 0.28 / 0.171;
  wall(G, [[4.42, -2.85], [4.35, turn], [4.35, 0.7], [4.35, 1.44]], [[4.64, -2.85], [4.6, turn], [4.6, 0.7], [4.6, 1.44]], 5.6, [TOP, TOP, back(0.7), back(0.7)]); wall(G, [[4.35, 1.44], [4.35, 3.22]], [[4.6, 1.44], [4.6, 3.22]], 5.6, 10.02); wall(G, [[4.35, 2.76], [4.35, 3.22]], [[4.6, 2.76], [4.6, 3.22]], 10.02, 10.48);
  // the high one between the two flights, seen from the court down to the pavers
  G.seed = 9; G.tag(); wall(G, [[5.87, -3.06], [5.87, -2.95], [5.87, 0.7], [5.87, 1.14]], [[6.1, -3.06], [6.1, -2.95], [6.1, 0.7], [6.1, 1.14]], 5.6, [7.95, back(-2.95), back(0.7), back(0.7)]); wall(G, [[5.87, 1.14], [5.87, 3.2]], [[6.1, 1.14], [6.1, 3.2]], 5.6, 9.44); wall(G, [[5.87, 2.9], [5.87, 3.2]], [[6.1, 2.9], [6.1, 3.2]], 9.43, 10.48);
  // the balcony: half a circle over the court
  const [bx, bz] = BALCONY.at, tilt = 76; wall(G, arc([bx, bz], BALCONY.outer, tilt + 12, -tilt - 12, seg), arc([bx, bz], BALCONY.inner, tilt + 8, -tilt - 8, seg), 9.42, 10.48); G.use(PLASTER, { sty: STY.nbPlaster, rough: 0.93, ao: 0.7 }); G.cap2(ccw([...arc([bx, bz], BALCONY.outer - 0.01, 90, -90, seg), [5.88, bz - 1], [5.88, bz + 1]]), 9.425, false); G.use(0x8b8882, { sty: STY.concrete, rough: 0.93 }); G.cap2(ccw([...arc([bx, bz], BALCONY.inner + 0.03, 90, -90, seg), [5.98, bz - 0.78], [5.98, bz + 0.78]]), 10.02, true);
  if (near) { // the door into the house at the head of the walls
    bars.use(0xc9c6bd, { sty: STY.paint, rough: 0.7 }); for (const x of [4.66, 5.68]) bars.box(x, 10.0, 3.09, x + 0.07, 12.2, 3.27, 'k'); bars.box(4.66, 12.13, 3.09, 5.75, 12.2, 3.27, 'k'); bars.use(0xa79c88, { sty: STY.paint, rough: 0.6 }); bars.box(4.73, 10.0, 3.12, 5.68, 12.13, 3.27, 'k'); bars.use(0x6f6c66, { sty: STY.smooth, rough: 0.4 }); bars.box(4.82, 11.0, 3.075, 4.9, 11.05, 3.12, 'k');
  } else { G.use(0xa79c88, { sty: STY.paint, rough: 0.6 }); G.box(4.7, 10.0, 3.1, 5.72, 12.17, 3.27, 'k'); }

  // ---- the open stairs
  let n = 1; for (const f of [c1, c2, d1, d2]) planks(G, f, n++); const tooth = 0.055; beam(G, d1, tooth, 0.3, near); beam(G, d2, tooth, 0.3, near);
  for (const f of [c1, c2]) { onto(G, f).use(BEAM, { sty: STY.nbPlank, rough: 0.92, ao: 0.85 }); const h = (f.head - f.foot) / f.n, t = f.tread, x1 = (f.n - 1) * t, y = x => f.foot + h + 0.12 + h / t * x, k = 1 / sqrt(1 + (h / t) ** 2); for (const z of [-0.56, 0.56]) G.beam(-0.1, y(-0.1) - 0.21, z, x1 + 0.03, y(x1 + 0.03) - 0.21, z, 0.18, 0.42 * k, 0, 1, 0, true); }
  home(G).use(PLANK, { sty: STY.nbPlank, rough: 0.9, seed: 90 }); for (const k of ['mid', 'turn', 'half', 'top', 'side']) slab(G, LANDINGS[k].ring, LANDINGS[k].y, 0.12);
  G.use(BEAM, { sty: STY.nbPlank, rough: 0.92, ao: 0.85 }); for (const z of [1.45, 2.57]) G.box(1.62, 11.33, z, 2.9, 11.71, z + 0.18, ''); G.box(-4.5, 14.88, 1.9, -2.76, 15.09, 2.3, '');
  onto(G, d2); G.use(BEAM, { sty: STY.nbPlank, rough: 0.92, ao: 0.8 }); G.box(-1.42, 18.33, tooth - 0.15, 0.06, 18.73, tooth + 0.15, ''); G.box((d2.n - 1) * d2.tread - 0.04, 21.98, tooth - 0.15, (d2.n - 1) * d2.tread + 1.0, 22.37, tooth + 0.15, ''); pier(G, -0.68, tooth, 18.34, 14.4); pier(G, (d2.n - 1) * d2.tread + 0.55, tooth, 21.99, 18.6, { spread: 0.3 });
  home(G); pier(G, 2.25, 2.1, 11.46, 8.4, { w: 0.34, d: 0.9, spread: 0 }); pier(G, -3.72, 2.1, 14.89, 11.4, { spread: 0 }); pier(G, -9.55, -7.0, 23.42, 20.4, { spread: 0.3, head: 0.3 });

  // ---- railings
  const nose = (f, x) => f.foot + (f.head - f.foot) / f.n * (1 + x / f.tread), D = (s, d, y) => [...aslant(s, d), y], last = (d2.n - 1) * d2.tread + 4.264;
  railing(T, [[4.45, 1.45, 10.13], [2.86, 1.45, 11.62], [1.66, 1.45, 11.68], [-2.82, 1.45, 15.24], D(-1.74, 0.55, 15.36), D(2.9, 0.55, 18.88), D(4.2, 0.55, 18.95), D(last, 0.55, 22.52), [-8.58, -9.35, 22.5], [-9.7, -9.35, 22.5]]);
  railing(T, [[4.45, 2.75, 10.13], [2.86, 2.75, 11.62], [1.66, 2.75, 11.68], [-2.82, 2.75, 15.24], [-4.58, 2.75, 15.22], [-4.58, 1.8, 15.22]]); railing(T, [D(2.85, -0.62, 18.86), D(4.35, -0.62, 18.86)]);
  railing(T, [[-9.0, -8.0, 23.55], [-8.95, -5.95, 23.55], [-11.2, -5.95, 23.55]], { cap: false, gap: 0.3 });
  for (const [z, x] of [[-9.24, -9.9], [-8.22, -12.1]]) railing(T, [...(x > -12 ? [[x, z, 22.62]] : []), [-12.0, z, 24.02], [-12.95, z + (z < -9 ? -0.32 : -0.12), 24.08], [-18.95, z + (z < -9 ? -0.32 : -0.12), 28.02], [-23.4, z, 28.17]], { cap: false, gap: 0.45 });
  const curve = arc([cx, cz], 1.47, near ? -8 : 0, near ? -172 : -180, near ? 14 : 5), hang = z => 7.80 + (z + 2.95) * 0.171 / 0.28;
  pipes(T, [[7.465, -0.37, 6.25], [7.465, -2.72, 7.6], ...curve.map(p => [...p, 7.63]), [4.475, -2.7, 7.7], [4.475, 0.55, 9.97], [4.475, 0.75, 10.03], [4.475, 1.36, 10.03]], { loop: true });
  pipes(T, [[6.2, -0.37, 6.25], [6.2, -2.72, 7.6], [6.2, -3.02, 7.63], [6.12, -3.14, 7.63], [5.985, -3.1, 7.66], [5.985, -2.9, 7.78], [5.985, 0.55, 9.97], [5.985, 0.75, 10.03], [5.985, 1.02, 10.03], ...arc([bx, bz], 0.91, -80, 80, near ? 10 : 4).map(p => [...p, 10.03]), [5.985, 3.0, 10.03], [5.985, 3.14, 10.03]], { loop: true, high: 0.97, low: 0.68, foot: 0.2 });

  // ---- the wooden pole beside the stairs with its two street lamps
  const [px, pz] = [2.9, -2.6], lean = y => px + (y - 7) * 0.004, rows = near ? 52 : 4, sides = near ? 13 : 7, y0 = 7.0, y1 = 22.7; home(G);
  // bark-brown, tarred and dark where it is sound, long paler streaks where the weather has taken that off: the colours run into each other
  const foot = G.n, wide = y => 0.175 - (y - y0) * 0.0042; for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) { const e = i % sides, a = e / sides * 2 * PI, y = y0 + (y1 - y0) * j / rows, q = near ? noise(e * 1.9, y * 0.42, 3) * 0.62 + noise(e * 5.3, y * 2.6, 9) * 0.38 : 0.5; G.use(mix(mix(TAR, POLE, soft(0.22, 0.5, q)), BARE, soft(0.5, 0.78, q)), { sty: STY.nbPlank, rough: 0.95, seed: 40 }); G.v(lean(y) + wide(y) * cos(a), y, pz + wide(y) * sin(a), cos(a), 0, sin(a), i * 0.09, y); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const a = foot + j * (sides + 1) + i, b = a + 1, d = a + sides + 1, c = d + 1; G.t(a, d, c); G.t(a, c, b); }
  G.use(POLE, { sty: STY.nbPlank }); G.lathe(lean(y1), pz, [[0.11, y1], [0, y1 + 0.02]], sides);
  const Q = near ? bars : G; home(Q); for (const [y, dx, dz, far] of [[16.6, 0, 1, 0.74], [22.3, -1, 0, 1]]) { const p = (e, h, s = 0) => { const a = e < 0.2 ? e : 0.1 + (e - 0.1) * far; return [lean(y) + dx * a - dz * s, y + h, pz + dz * a + dx * s]; }; Q.use(0x8d9297, { sty: STY.smooth, rough: 0.5 }); pipe(Q, [p(0.1, -0.1), p(0.5, 0.12), p(1.0, 0.27), p(1.35, 0.3)], 0.03, near ? 8 : 5); // a cobra's head: flat above, a shallow bowl below
    const ring = (a, w, h) => near ? [[-w, h], [-w * 0.6, h + 0.07], [0, h + 0.09], [w * 0.6, h + 0.07], [w, h], [w * 0.7, h - 0.05], [0, h - 0.08], [-w * 0.7, h - 0.05]].map(([s, e]) => p(a, e, s)) : [[-w, h], [0, h + 0.09], [w, h], [0, h - 0.08]].map(([s, e]) => p(a, e, s)), L = [ring(1.25, 0.05, 0.3), ring(1.42, 0.12, 0.31), ring(1.75, 0.16, 0.32), ring(1.98, 0.1, 0.32), ring(2.04, 0.02, 0.32)], m = L[0].length; Q.use(0x9aa2a9, { sty: STY.smooth, rough: 0.45 }); for (let i = 0; i + 1 < L.length; i++) for (let k = 0; k < m; k++) { const e = (k + 1) % m; Q.quad(...L[i][k], ...L[i][e], ...L[i + 1][e], ...L[i + 1][k]); }
    const [lx, ly, lz] = p(1.72, 0.2), at = world(lx, lz); ctx.flood([at[0], ly, at[1]], [at[0], ly - 9, at[1]], { cd: 2300, tone: 1, wide: 1.5, reach: 20 }); ctx.beacon([at[0], ly, at[1]], { cd: 500, tone: [1.36, 0.94, 0.56], size: 0.16 }); }
  if (near) { bars.use(0x7f8283, { sty: STY.smooth, rough: 0.6 }); pipe(bars, [[px + 0.02, 7.2, pz - 0.2], [px + 0.03, 12, pz - 0.185], [px + 0.05, 17, pz - 0.165]], 0.022, 6); }

  // ---- the fence across the end of the road
  { const L = ctx.thin(), M = ctx.thin(), foot = 6.02, h = 2.0; let k = 0; for (let i = 0; i + 1 < FENCE.length; i++) { const p = FENCE[i], q = FENCE[i + 1], l = hypot(q[0] - p[0], q[1] - p[1]), at = s => [p[0] + (q[0] - p[0]) * s / l, p[1] + (q[1] - p[1]) * s / l], P = (s, y) => { const e = at(s); return [e[0], y, e[1]]; }, g = 0.085; L.use(0x8f9393, 0.6); thin(L, P(0, foot + h), P(l, foot + h), 0.02);
    const c = max(1, round(l / 2.5)); for (let j = i ? 1 : 0; j <= c; j++) { thin(L, P(l * j / c, foot - 0.2), P(l * j / c, foot + h + 0.03), 0.028); k++; } if (!near) continue; M.use(0x8a8f90, 0.6); thin(M, P(0, foot + 0.06), P(l, foot + 0.06), 0.002);
    for (let s = -h; s < l; s += g) { const s0 = max(0, s), s1 = min(l, s + h); if (s1 - s0 < 0.05) continue; thin(M, P(s0, foot + s0 - s), P(s1, foot + s1 - s), 0.0016); thin(M, P(s0, foot + h - (s0 - s)), P(s1, foot + h - (s1 - s)), 0.0016); } }
    ctx.wires('filbert fence', L, { round: true }); if (near) ctx.wires('filbert fence, mesh', M, { round: true }); }

  // ---- creepers on the walls: creeping fig over the outer wall and round the half circle, a dark mass under the balcony, weeds along the foot
  const FIG = () => ({ many: 860, side: [0x20251a, 0x51563a], size: 0.052, lift: 0.05, kite: true }), DEEP = () => ({ many: 640, side: [0x1f2719, 0x5b6848], size: 0.06, lift: 0.06, kite: true }), net = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), fine = (many, few) => net(near ? many : few);
  const path = [[7.58, -1.0], [7.58, -1.6], [7.58, -2.3], ...arc([cx, cz], 1.58, 0, -118, 9)], len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const fig = (u, v) => { const s = u * len.at(-1); let i = 1; while (i < path.length - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / (len[i] - len[i - 1]), a = path[i - 1], b = path[i], x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, l = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, coping = z > -2.8 && x > 7.5 ? rise(z) : TOP, full = soft(0, 0.3, u) * soft(1, 0.86, u), low = 5.95 + (1 - soft(0.42, 0.66, u)) * (0.95 + 0.25 * noise(s * 2.2, 1, 4)) + (1 - soft(0, 0.12, u)) * 0.4, high = coping + 0.04 + full * (0.2 * noise(s * 0.95, 6, 1) + 0.16 * noise(s * 3.1, 2, 5));
    const bulge = (0.05 + 0.3 * full * sin(PI * min(1, 0.12 + 0.85 * (1 - v)))) * (0.65 + 0.7 * noise(s * 1.7, v * 4, 8)), y = v < 0.16 ? high - (0.16 - v) * 0.5 : high - (high - low) * (v - 0.16) / 0.84, o = v < 0.16 ? -0.34 + v / 0.16 * (0.34 + bulge) : bulge * soft(1.04, 0.9, v) + 0.012; return [x + nx * o, y, z + nz * o]; };
  const K = layers(ctx, near); for (const g of [K.mean, K.dark, K.leaf]) if (g) home(g); coat(K, fig, fine(34, 9), fine(16, 4), FIG, { seed: 21 });
  const bush = (u, v) => { const a = (90 - 180 * u) * PI / 180, y = 9.4 - 3.3 * v, q = (0.8 + 0.2 * soft(0, 0.2, v)) * (1 - 0.6 * soft(0.62, 1, v + 0.3 * (noise(u * 4, 1, 7) - 0.5))), k = q * (0.8 + 0.4 * noise(u * 4, y * 1.3, 2)), e = 0.6; return [6.14 + 0.72 * k * Math.abs(cos(a)) ** e, y, 2.1 + (0.18 + 0.9 * k) * Math.sign(sin(a)) * Math.abs(sin(a)) ** e]; };
  coat(K, bush, fine(24, 7), fine(20, 5), DEEP, { seed: 22 });
  const weeds = (u, v) => { const x = 7.6 + 0.42 * v, z = -0.55 - 2.9 * (1 - u); return [x, 5.99 + 0.12 * noise(z * 3, x * 4, 2) * sin(PI * u) * (1 - v * 0.7), z]; }; coat(K, (u, v) => weeds(1 - v, 1 - u), fine(5, 1), fine(22, 3), p => ({ many: 420 * soft(0.38, 0.62, noise(p[2] * 2.1, 3, p[0] * 2.1)), col: 0x3b3a26, side: [0x3d5424, 0x86a252], size: 0.06, lift: 0.12, kite: true }), { seed: 23 });

  ctx.put('filbert steps', G); cliff(ctx, near); raise(ctx, K, 'filbert creepers'); if (near) { ctx.put('filbert rails', bars, { feature: 0.045 }); ctx.put('filbert balusters', sticks, { feature: 0.016 }); } ctx.wires('filbert lines', W, { round: true });
};
