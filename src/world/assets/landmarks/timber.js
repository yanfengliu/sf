import { STY, plain } from './styles.js';
import { shade } from './mesh.js';
import { dice } from './rocks.js';
import { beside, rails } from '../../ponds/decks.js';

// Footbridges and piers of planks on posts, from a line in ponds/decks.js.
plain('wood', 'concrete', { weather: [0.24, 0.06, 0.3, 0] }); // weathered boards: no joints of its own
plain('planks', 'concrete', { joint: [0.146, 0, 0.012, 0.6], weather: [0.26, 0, 0.3, 0] }); // a floor of boards laid across, for versions seen from afar
const DECK = 0x9b9283, RAIL = 0x8c7f6c, POST = 0x74685a, PILE = 0x574d42;
export function walkway(ctx, near, D, name, { seed = 1 } = {}) {
  const G = ctx.geo(), rnd = dice(seed), L = beside(D.line, -D.half - 0.05), R = beside(D.line, D.half + 0.05), n = D.line.length, grey = D.concrete, w = STY.wood; let run = 0, ux = 1, uz = 0;
  const bar = (p, q, a, b, col, s = w) => { G.at().use(shade(col, 0.88 + 0.24 * rnd()), { sty: s, rough: 0.95 }); const v = Math.abs(q[1] - p[1]) > 0.98 * Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); G.beam(p[0], p[1], p[2], q[0], q[1], q[2], a, b, v ? ux : 0, v ? 0 : 1, v ? uz : 0, true); }; // a member from p to q ([x, y, z])
  for (let i = 0; i + 1 < n; i++) {
    const a = D.line[i], b = D.line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; [ux, uz] = u; const l0 = L[i], l1 = L[i + 1], r0 = R[i], r1 = R[i + 1], y0 = a[2], y1 = b[2], up = (p, dy) => [p[0], p[2] + dy, p[1]], mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    // The floor: single boards from near by, one striped surface from afar.
    if (near && !grey) { const m = Math.max(1, Math.round(l / 0.146)), g = 0.006 / l; for (let k = 0; k < m; k++) { const t0 = k / m + g / 2, t1 = (k + 1) / m - g / 2, e = 0.005 * rnd(), p = mix(l0, l1, t0), q = mix(r0, r1, t0), s = mix(r0, r1, t1), v = mix(l0, l1, t1), P = [p, q, s, v].map(c => [c[0], c[2] - e, c[1]]), B = P.map(c => [c[0], c[1] - 0.045, c[2]]); G.at().use(shade(DECK, 0.8 + 0.36 * rnd()), { sty: w, rough: 0.96, seed: k });
        G.quad(...P[0], ...P[1], ...P[2], ...P[3]); G.quad(...B[1], ...B[0], ...P[0], ...P[1]); G.quad(...B[3], ...B[2], ...P[2], ...P[3]); G.quad(...B[0], ...B[3], ...P[3], ...P[0]); G.quad(...B[2], ...B[1], ...P[1], ...P[2]); } }
    else { G.at().use(grey ? 0xa39f94 : DECK, { sty: grey ? STY.concrete : STY.planks, rough: 0.95 }); G.quad8(...up(l0, 0), ...up(r0, 0), ...up(r1, 0), ...up(l1, 0), run, 0, run, 2 * D.half, run + l, 2 * D.half, run + l, 0); const h = grey ? 0.3 : 0.05; G.quad(...up(r0, -h), ...up(l0, -h), ...up(l1, -h), ...up(r1, -h)); G.quad(...up(l0, -h), ...up(l0, 0), ...up(l1, 0), ...up(l1, -h)); G.quad(...up(r1, -h), ...up(r1, 0), ...up(r0, 0), ...up(r0, -h)); }
    // Beams under it, posts into the ground, braces where they stand high.
    if (!grey) for (const t of [0.12, 0.5, 0.88]) { const p = mix(l0, r0, t), q = mix(l1, r1, t); bar(up(p, -0.19), up(q, -0.19), 0.1, 0.27, POST); }
    const bents = Math.max(1, Math.round(l / (D.bent ?? 3.6))), foot = D.water - 0.9; for (let k = i ? 1 : 0; k <= bents; k++) { const t = k / bents, p = mix(l0, l1, t), q = mix(r0, r1, t), y = p[2] - (grey ? 0.3 : 0.32); if (y - foot < 0.5) continue; const o = grey ? 0.32 : 0.24; bar([p[0], y - o / 2, p[1]], [q[0], y - o / 2, q[1]], 0.24, o, grey ? 0x8f8b81 : POST, grey ? STY.concrete : w);
      const legs = [0.12, 0.88].map(s => mix(p, q, s)); for (const e of legs) { G.at(e[0], 0, e[1], rnd() * 3).use(shade(grey ? 0x8a867b : PILE, 0.9 + 0.2 * rnd()), { sty: grey ? STY.concrete : w, rough: 0.95 }); G.cyl(0, 0, 0.15, foot, y - o, near ? 10 : 6, false); } if (y - D.water > 2 && !grey) { bar([legs[0][0], D.water + 0.3, legs[0][1]], [legs[1][0], y - 0.4, legs[1][1]], 0.07, 0.2, POST); bar([legs[1][0], D.water + 0.3, legs[1][1]], [legs[0][0], y - 0.4, legs[0][1]], 0.07, 0.2, POST); } }
    run += l; }
  // Railings: posts every two metres and a bit, a flat rail on top, three below it.
  if (D.rail) { const s = grey ? STY.smooth : w, col = grey ? 0x6f7470 : RAIL, post = grey ? 0.06 : 0.1; for (const r of rails(D)) for (let i = 0; i + 1 < r.length; i++) { const p = r[i], q = r[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(l / 2.3)); ux = (q[0] - p[0]) / l; uz = (q[1] - p[1]) / l; for (let k = i ? 1 : 0; k <= m; k++) { const c = p.map((v, j) => v + (q[j] - v) * k / m); bar([c[0], c[2] - 0.3, c[1]], [c[0], c[2] + D.rail - 0.04, c[1]], post, post, col, s); }
    const at = (c, h) => [c[0], c[2] + h, c[1]]; bar(at(p, D.rail - 0.02), at(q, D.rail - 0.02), grey ? 0.07 : 0.15, 0.045, col, s); for (const f of [0.2, 0.46, 0.72]) bar(at(p, D.rail * f), at(q, D.rail * f), 0.035, grey ? 0.035 : 0.1, col, s); } }
  if (!D.rail) for (const E of [L, R]) for (let i = 0; i + 1 < n; i++) bar([E[i][0], E[i][2] + 0.07, E[i][1]], [E[i + 1][0], E[i + 1][2] + 0.07, E[i + 1][1]], 0.15, 0.14, RAIL); // a low kerb instead
  ctx.put(name, G);
}
