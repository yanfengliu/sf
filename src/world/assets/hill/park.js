// Pioneer Park round the foot of Coit Tower: what stands and lies on the ground that ground.js lays. Benches, bins, a lamp, the notice board, clipped shrubs, the railing of the deck, fallen leaves, bark and twigs, tufts of grass where the mower does not reach. Two versions, as docs/work/landmarks.md asks for.
import { STY } from '../landmarks/styles.js';
import { inside, shade } from '../landmarks/mesh.js';
import { areas, walls } from './ground.js';
import { groundAt } from './level.js';
import { forms } from './forms.js';
import { BARK, dice, GUM as PALE, leaf, RED } from './litter.js';
import { BENCHES, BINS, BOARD, CORNER, EDGE, GUM, LAMPS, PARK, SHRUBS } from './places.js';
import { DECK, PARAPET, STAIR_S, STAIR_W, arc, noise, world } from './plan.js';
import { BODY, lump, mix, mound, shrub, straps } from './plants.js';
import { bench, bin, board, cup, GLOBE, lamp, pipes, stand } from './props.js';
const { PI, abs, cos, exp, floor, hypot, max, min, sin, sqrt } = Math, on = ([a, b]) => { const [x, z] = world(a, b); return [x, groundAt(x, z)?.y ?? 90, z]; };

// ---- where leaves come to lie: under the gum, along walls and curbs, in drifts everywhere else
const LINES = walls.flatMap(w => w.line.slice(1).map((q, i) => ({ a: w.line[i], b: q, half: w.thick / 2 }))), CELLS = new Map(), cell = (x, z) => floor(x) * 8192 + floor(z), gap = (x, z) => { let d = 9; for (const { a, b, half } of CELLS.get(cell(x, z)) ?? []) { const ux = b[0] - a[0], uz = b[1] - a[1], L = ux * ux + uz * uz || 1, t = max(0, min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / L)); d = min(d, hypot(x - a[0] - ux * t, z - a[1] - uz * t) - half); } return d; };
for (const l of LINES) for (let x = floor(min(l.a[0], l.b[0]) - 0.9); x <= max(l.a[0], l.b[0]) + 0.9; x++) for (let z = floor(min(l.a[1], l.b[1]) - 0.9); z <= max(l.a[1], l.b[1]) + 0.9; z++) { const k = cell(x, z); if (!CELLS.has(k)) CELLS.set(k, []); CELLS.get(k).push(l); } // the walls near every square metre
const BLOCK = [[-9.9, -9.9], [9.9, -9.9], [9.9, 9.9], [-9.9, 9.9]], GRASS = /lawn|Bare soil|Tuft/, STAIRS = /stairs|Boxes|Island|car park|Car park|Seats|New concrete|landing/;
function fallen(G, W, n) {
  const R = dice(5), [gx, gz] = world(...GUM); let put = 0; for (let i = 0; i < n * 30 && put < n; i++) {
    const a = -15.8 + R() * 30, b = -34 + R() * 25.5, k = R(), kind = R(), size = R(), turn = R() * 2 * PI, bow = R(), tint = R(); if (inside(BLOCK, a, b)) continue; const [x, z] = world(a, b), under = exp(-(((x - gx) ** 2 + (z - gz) ** 2) / 90)), drift = noise(x / 1.7 + 4, z / 1.7 + 9), fine = noise(x / 0.45 + 40, z / 0.45), base = (0.06 + 0.42 * max(0, drift - 0.42) + 0.5 * under) * (0.4 + 1.2 * fine); if (k > base + 0.12 + 0.75 * (0.25 + drift)) continue; const w = gap(x, z); if (w < 0.02 || k > base + 0.12 + 0.75 * exp(-w / 0.14) * (0.25 + drift)) continue;
    const g = groundAt(x, z); if (!g || STAIRS.test(g.name) || k > base + 0.75 * exp(-w / 0.14) * (0.25 + drift) + (/Bed|slope|Slope/.test(g.name) ? 0.12 : 0)) continue; const soft = GRASS.test(g.name); put++; const y = g.y + (soft ? 0.022 + 0.02 * bow : 0.004);
    if (kind < 0.045 + 0.10 * under) { const L = 0.18 + 0.5 * size; leaf(G, x, y, z, L, 0.022 + 0.03 * tint, turn, 0.05 * (bow - 0.4), BARK[floor(tint * 2.99)], STY['hill-leaf']); } else if (kind < 0.13) { const L = 0.10 + 0.42 * size, c = cos(turn) * L / 2, s = sin(turn) * L / 2; W.use(0x6b5a48, 0.9); W.seg(x - c, y + 0.004, z - s, x + c, y + 0.006 + 0.03 * bow, z + s, 0.0018 + 0.003 * tint); }
    else { const red = kind > 0.80, L = red ? 0.05 + 0.045 * size : 0.07 + 0.085 * size; leaf(G, x, y, z, L, L * (red ? 0.40 : 0.15 + 0.09 * tint), turn, (bow - 0.32) * 0.36, (red ? RED : PALE)[floor(tint * (red ? 3.99 : 6.99))], STY['hill-leaf'], bow > 0.75 ? 0.025 : 0); }
  }
}
// Grass that the mower leaves standing: along the walls of the lawn, round its worn places, in the joints at the foot of the walls.
function tufts(G) {
  const R = dice(11), tuft = (x, y, z, high, n, dry) => { for (let i = 0; i < n; i++) { const a = R() * 2 * PI, h = high * (0.55 + 0.6 * R()), out = h * (0.25 + 0.7 * R()), r = 0.03 * R(), w = 0.0028 + 0.0022 * R(), px = x + cos(a) * r, pz = z + sin(a) * r, g = a + PI / 2 + (R() - 0.5), c = cos(g) * w, s = sin(g) * w, col = shade(mix(0x43562a, dry > R() ? 0x9a8a5a : 0x66783a, R()), 0.85 + 0.35 * R()), nx = cos(a) * 0.35, nz = sin(a) * 0.35, b = G.n, turn = R() < 0.5; G.use(col, { sty: STY['hill-leaf'], rough: 0.7, ao: 0.55 }); G.v(px - c, y - 0.01, pz - s, nx, 0.9, nz, 0, 0); G.v(px + c, y - 0.01, pz + s, nx, 0.9, nz, 0, 0); G.use(col, { sty: STY['hill-leaf'], rough: 0.7, ao: 0.95 }); G.v(px + cos(a) * out * 0.45 + c * 0.8, y + h * 0.7, pz + sin(a) * out * 0.45 + s * 0.8, nx, 0.9, nz, 0, 0); G.v(px + cos(a) * out * 0.45 - c * 0.8, y + h * 0.7, pz + sin(a) * out * 0.45 - s * 0.8, nx, 0.9, nz, 0, 0); G.v(px + cos(a) * out, y + h * 0.95, pz + sin(a) * out, nx, 0.9, nz, 0, 0); if (turn) { G.t(b, b + 1, b + 2); G.t(b, b + 2, b + 3); G.t(b + 3, b + 2, b + 4); } else { G.t(b, b + 2, b + 1); G.t(b, b + 3, b + 2); G.t(b + 3, b + 4, b + 2); } } };
  for (const a of areas) { if (!/Worn lawn|Bare soil/.test(a.name)) continue; const soil = a.name === 'Bare soil', P = a.ring; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], L = hypot(q[0] - p[0], q[1] - p[1]); for (let s = R() * 0.1; s < L; s += 0.05 + 0.13 * R()) { const t = s / L, o = (R() + R() - 1) * 0.24, x = p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / L * o, z = p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / L * o, g = groundAt(x, z); if (g && GRASS.test(g.name)) tuft(x, g.y, z, soil ? 0.05 + 0.05 * R() : 0.045 + 0.04 * R(), 5 + floor(R() * 4), soil ? 0.5 : 0.3); } } }
  for (const { a, b, half } of LINES) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let s = R() * 0.2; s < L; s += 0.09 + 0.26 * R()) for (const m of [-1, 1]) { const t = s / L, o = m * (half + 0.015 + 0.05 * R() * R()), x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * o, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * o, g = groundAt(x, z); if (!g || STAIRS.test(g.name)) continue; if (GRASS.test(g.name)) tuft(x, g.y, z, 0.07 + 0.09 * R(), 5 + floor(R() * 4), 0.25); else if (/path|Plaza/i.test(g.name) && R() < 0.10) tuft(x, g.y, z, 0.03 + 0.05 * R(), 4, 0.5); } }
}

// ---- soft edges and small dirt: crumbs of the one kind of ground scattered over the other, soil that rain washes out of beds, old chewing gum where many people walk
const num = c => parseInt(c.slice(1), 16), toneOf = n => num(areas.find(a => a.name === n).pave.colour), GREEN = toneOf('Pioneer Park, lawn'), STRAW = toneOf('Worn lawn');
function crumbs(G) {
  const R = dice(23), bit = (x, y, z, r, long, col, n) => { const t = R() * 2 * PI, c = cos(t), s = sin(t), o = G.n; G.use(shade(col, 0.86 + 0.28 * R()), { sty: STY['hill-leaf'], rough: 0.92 }); G.v(x, y + 0.0015, z, 0, 1, 0, 0, 0); for (let i = 0; i < n; i++) { const a = -i / n * 2 * PI, k = r * (0.62 + 0.62 * R()), u = cos(a) * k * long, v = sin(a) * k; G.v(x + u * c - v * s, y, z + u * s + v * c, 0, 1, 0, 0, 0); } for (let i = 0; i < n; i++) G.t(o, o + 1 + i, o + 1 + (i + 1) % n); }, far = (x, z) => hypot(x - PARK.at[0], z - PARK.at[1]) > EDGE - 0.3;
  for (const a of areas) { // the rims of the worn places
    const kind = /Worn lawn|Bare soil|Litter/.exec(a.name)?.[0]; if (!kind) continue; const P = a.ring, own = num(a.pave.colour), other = kind === 'Worn lawn' ? GREEN : kind === 'Bare soil' ? STRAW : 0x3d3f29, wide = kind === 'Litter' ? 0.8 : kind === 'Bare soil' ? 0.34 : 0.55; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], L = hypot(q[0] - p[0], q[1] - p[1]) || 1; for (let l = R() * 0.1; l < L; l += (kind === 'Litter' ? 0.12 : 0.035) + 0.07 * R()) { const t = l / L, o = (R() + R() + R() - 1.5) * wide, x = p[0] + (q[0] - p[0]) * t - (q[1] - p[1]) / L * o, z = p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / L * o, g = far(x, z) ? null : groundAt(x, z); if (!g || !(kind === 'Litter' ? /slope|Slope/ : GRASS).test(g.name)) continue; const k = R(), close = 1 - abs(o) / wide; bit(x, g.y + 0.003 + 0.002 * R(), z, (0.012 + 0.10 * k * k * k) * (0.45 + 0.8 * close), 1 + 1.3 * R(), inside(P, x, z) ? other : own, k > 0.6 ? 8 : 5); } }
  }
  for (const { a, b, half } of LINES) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let l = R() * 0.1; l < L; l += 0.03 + 0.14 * R()) { const m = R() < 0.5 ? -1 : 1, f = R(), o = m * (half + 0.01 + 0.30 * f * f), t = l / L, x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * o, z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * o, g = far(x, z) ? null : groundAt(x, z); if (!g || !/path|Plaza|terrace|bend|Round place|Broad/.test(g.name)) continue; bit(x, g.y + 0.002, z, 0.005 + 0.02 * R() * R(), 1 + R(), R() < 0.7 ? 0x4e4438 : 0x6b6152, 4); } }
  for (let i = 0; i < 900; i++) { const a = -13.4 + R() * 25, b = -17 + R() * 32, x0 = world(a, b), k = R(); if (inside(BLOCK, a, b) || noise(a / 2.1 + 3, b / 2.1) < 0.35 + 0.35 * k) continue; const g = groundAt(...x0); if (g && /path|Plaza|terrace|bend/.test(g.name) && gap(...x0) > 0.05) bit(x0[0], g.y + 0.0015, x0[1], 0.008 + 0.012 * R(), 1 + 0.4 * R(), k < 0.2 ? 0x8f877c : 0x3c3833, 7); }
}

// ---- what gardeners have planted in the beds: clumps of strap leaves with rusty tips, blue balls of agapanthus on bare stalks, small shrubs, bare mulch between them
// How far apart they stand, by the name of the ground. G: where to, fine: leaf for leaf, or each plant as a plain lump of its colour.
const BEDS = { 'Planted slope by the west stair': 0.52, 'Bed along the terrace': 0.72, 'Round beds': 0.7, 'Boxes beside the lower stairs': 0.75, 'Slope to the boulevard': 1.5 }, STRAP = [0x3a4a26, 0x73843f], BUSH = [0x2f4120, 0x475d30];
function bed(G, fine, name) {
  const dense = BEDS[name], wild = name[0] === 'S', R = dice(77 + dense * 100), keep = [...BINS, ...LAMPS, BOARD.at, ...BENCHES.map(q => q.at)].map(p => world(...p)); let nr = 0; for (const a of areas) { if (a.name !== name) continue; const xs = a.ring.map(p => p[0]), zs = a.ring.map(p => p[1]);
    for (let x = min(...xs); x < max(...xs); x += dense) for (let z = min(...zs); z < max(...zs); z += dense) {
      const px = x + (R() - 0.5) * dense * 0.8, pz = z + (R() - 0.5) * dense * 0.8, k = R(), n = noise(px / 1.9 + 20, pz / 1.9), big = R(), tall = R(), tone = R(); if (hypot(px - PARK.at[0], pz - PARK.at[1]) > EDGE - 1 || !inside(a.ring, px, pz) || gap(px, pz) < 0.12 || keep.some(q => hypot(q[0] - px, q[1] - pz) < 0.55)) continue; const g = groundAt(px, pz); if (!g || g.name !== name) continue; nr++;
      const bush = (r, h, deep, tones, poor) => fine ? mound(G, [px, g.y - deep, pz, r, h], floor(k * 900) + 3, true, [], false, tones, poor) : lump(G, px, g.y - deep, pz, r * BODY.mound[0], h * BODY.mound[1], tones, k * 9), tuft = (size, bloom) => fine ? straps(G, px, g.y, pz, dice(9000 + nr), size, bloom) : lump(G, px, g.y - 0.02, pz, size * BODY.straps[0], size * BODY.straps[1], STRAP, k * 9);
      if (wild) { if (k < 0.62) { const r = 0.34 + 0.55 * big ** 1.6; bush(r, r * (0.85 + 0.6 * tall), 0.10, [[0x33431f, 0x4e6231], [0x3b4824, 0x5a6a35], [0x2e3d22, 0x47592f]][floor(tone * 2.99)], true); } else if (k < 0.8) tuft(0.4 + 0.2 * big, k < 0.7 ? 2 : 0); }
      else if (n < 0.46 && k < 0.8) tuft(0.34 + 0.22 * big, k < 0.3 ? 1 + floor(tone * 2.5) : 0); else if (n > 0.52 && k < 0.42 && gap(px, pz) > 0.34) { const r = 0.26 + 0.30 * big * big; bush(r, r * (1.2 + 0.7 * tall), 0.04, k < 0.2 ? [0x45572f, 0x6f8048] : BUSH, false); } } }
}

// ---- the two tall shrubs at the southern corners of the gallery stand in round beds: a curb of concrete a hand high, its upper edges broken, soil below its rim, strap leaves round the foot of the shrub, moss on the side that never sees the sun
function corner(G, fine, [a, b, r], rad, seed) {
  const [x, y, z] = on([a, b]), R = dice(seed), n = fine ? 48 : 10, w = 0.13, ring = q => Array.from({ length: n }, (_, i) => [x + sin(i / n * 2 * PI) * q, z + cos(i / n * 2 * PI) * q]), top = y + 0.15; G.at(0, 0, 0, 0);
  const wet = k => G.use(mix(0x918b80, 0x6d705c, k), { sty: STY.concrete, rough: 0.92, seed: seed % 50 });
  if (fine) { wet(0.45); G.loft(ring(rad + 0.004), y - 0.1, ring(rad), y + 0.05); wet(0.12); G.loft(ring(rad), y + 0.05, ring(rad), top - 0.016); wet(0); G.loft(ring(rad), top - 0.016, ring(rad - 0.016), top); G.ring(ring(rad - 0.016), ring(rad - w + 0.016), top); wet(0.2); G.loft(ring(rad - w + 0.016), top, ring(rad - w), top - 0.016); G.loft([...ring(rad - w)].reverse(), y + 0.02, [...ring(rad - w)].reverse(), top - 0.016);
    for (let i = 0; i < 7; i++) { const t = (i + 0.2 * R()) / 7 * 2 * PI, s = sin(t), c = cos(t), px = c * 0.004, pz = -s * 0.004, q = (o, h) => [x + s * o, h, z + c * o]; G.use(0x35322d, { sty: STY['hill-leaf'], rough: 1 }); const A = q(rad + 0.0015, y + 0.004), B = q(rad + 0.0015, top - 0.01), C = q(rad - 0.012, top + 0.0015), D = q(rad - w + 0.012, top + 0.0015); G.quad(A[0] - px, A[1], A[2] - pz, A[0] + px, A[1], A[2] + pz, B[0] + px, B[1], B[2] + pz, B[0] - px, B[1], B[2] - pz); G.quad(C[0] - px, C[1], C[2] - pz, C[0] + px, C[1], C[2] + pz, D[0] + px, D[1], D[2] + pz, D[0] - px, D[1], D[2] - pz); } } // open joints
  else { wet(0.1); G.loft(ring(rad), y - 0.1, ring(rad), top); G.ring(ring(rad), ring(rad - w), top); }
  G.use(0x4a3e32, { sty: STY['hill-leaf'], rough: 0.95 }); G.cap2(ring(rad - w), y + 0.075, true);
  for (let i = 0; i < 17; i++) { const t = (i + 0.7 * R()) / 17 * 2 * PI, d = rad - w - 0.17 - 0.16 * R(), k = R(), size = 0.23 + 0.13 * R(), px = x + sin(t) * d, pz = z + cos(t) * d; if (fine) straps(G, px, y + 0.07, pz, dice(seed * 40 + i), size, k < 0.22 ? 1 : 0); else if (i % 2 === 0) lump(G, px, y + 0.05, pz, size * BODY.straps[0] * 1.4, size * BODY.straps[1], STRAP, k * 9); }
}

// ---- pipe rails beside the stair to the west path, bent back at both ends
function rails(G) {
  const f = STAIR_W, y = t => f.y[0] + (f.y[1] - f.y[0]) * t, a = t => f.foot[0] + (f.head[0] - f.foot[0]) * t; G.at(0, 0, 0, 0); G.use(0x7c8790, { sty: STY.smooth, rough: 0.45 }); for (const [b, posts] of [[f.foot[1] + f.wide / 2 - 0.09, false], [f.foot[1] - f.wide / 2 + 0.09, true]]) {
    const P = [[-0.14, 0.62, 0], [-0.17, 0.90, 0], [0, 0.92, 0], [1, 0.92, 0], [1.10, 0.92, 0.16], [1.10, 0.62, 0.16]].map(([t, h, l]) => { const [x, z] = world(a(t), b); return [x, y(min(1, max(0, t))) + h + l * 0, z]; }); for (let i = 1; i < P.length; i++) G.tube(...P[i - 1], ...P[i], 0.021, 0.021, 10); if (posts) for (const t of [0.02, 0.5, 0.98]) { const [x, z] = world(a(t), b); G.tube(x, y(t) - 0.12, z, x, y(t) + 0.92, z, 0.021, 0.021, 10); } else for (const t of [0.05, 0.5, 0.95]) { const [x, z] = world(a(t), b), [u, v] = world(a(t), b + 0.12); G.tube(x, y(t) + 0.90, z, u, y(t) + 0.86, v, 0.009, 0.009, 6); } }
}

// ---- the railing on the low wall of the deck: flat bar on top, square pickets a hand apart, a round handrail inside
function railing(G, W) {
  const r = DECK.r + 0.02, y0 = DECK.wall, y1 = y0 + 0.92, A = arc(0, 0, r, DECK.from + 0.6, DECK.to - 7, 80), I = arc(0, 0, r - 0.09, DECK.from + 0.6, DECK.to - 7, 80), at = ([a, b]) => world(a, b); G.at(0, 0, 0, 0); G.use(0x8b8d8a, { sty: STY.smooth, rough: 0.5 });
  for (let i = 0; i < A.length - 1; i++) { const [x0, z0] = at(A[i]), [x1, z1] = at(A[i + 1]); G.beam(x0, y1, z0, x1, y1, z1, 0.05, 0.012, 0, 1, 0, i === 0 || i === A.length - 2); G.beam(x0, y0 + 0.09, z0, x1, y0 + 0.09, z1, 0.03, 0.012, 0, 1, 0); const [u0, v0] = at(I[i]), [u1, v1] = at(I[i + 1]); G.tube(u0, y0 + 0.62, v0, u1, y0 + 0.62, v1, 0.019, 0.019, 8); }
  for (let i = 0; i <= 80; i += 10) { const [x, z] = at(A[i]), [u, v] = at(I[i]); G.beam(x, y0 - 0.02, z, x, y1, z, 0.038, 0.038, x - u, 0, z - v); G.beam(x, y0 + 0.57, z, u, y0 + 0.60, v, 0.012, 0.012); } W.use(0x858785, 1); for (let i = 0; i < 80; i++) { const [x, z] = at(A[i]), [u, v] = at(A[i + 1]); W.seg(x + (u - x) * 0.5, y0 + 0.09, z + (v - z) * 0.5, x + (u - x) * 0.5, y1 - 0.006, z + (v - z) * 0.5, 0.0065); }
}

// A bench, a bin and the notice board as one sees them from sixty metres and more
const wood = G => G.use(0x86735c, { sty: STY.smooth, rough: 0.8 }), iron = (G, c = 0x2a352e) => G.use(c, { sty: STY.smooth, rough: 0.6 });
function plainBench(G) { iron(G); for (const x of [-0.74, 0.74]) G.box(x - 0.03, 0, -0.1, x + 0.03, 0.37, 0.42, 'tb'); wood(G); G.box(-0.91, 0.38, 0, 0.91, 0.45, 0.45, ''); G.box(-0.91, 0.5, -0.13, 0.91, 0.88, -0.05, ''); }
function plainBoard(G) { iron(G, 0x33413a); for (const x of [-0.62, 0.62]) G.box(x - 0.045, 0, -0.045, x + 0.045, 2.05, 0.045, 'tb'); G.box(-0.575, 0.93, -0.03, 0.575, 1.88, 0.02, ''); G.box(-0.7, 1.9, -0.08, 0.7, 1.96, 0.11, 'b'); G.use(0x5c6046, { sty: STY.smooth, rough: 0.5 }); for (const [a, b, z] of [[-0.53, 0.53, 0.03], [0.53, -0.53, -0.04]]) G.quad(a, 0.975, z, b, 0.975, z, b, 1.835, z, a, 1.835, z); }

export default (ctx, near) => {
  const F = forms(ctx, near, 'park'), twigs = ctx.thin(), pickets = ctx.thin();
  SHRUBS.forEach(([a, b, r, h], i) => F.two(`shrub ${i}`, 14, (G, fine) => shrub(G, on([a, b]), r * 1.06, h, 31 + i, fine)));
  F.two('beds at the corners', 16, (G, fine) => CORNER.forEach((rad, i) => corner(G, fine, SHRUBS[i], rad, 61 + i)));
  F.two('furniture', 16, (G, fine) => { BENCHES.forEach((q, i) => { stand(G, on(q.at), q.face); fine ? bench(G, i * 3) : plainBench(G); }); for (const p of BINS) { stand(G, on(p), 40); if (fine) bin(G); else { iron(G); G.lathe(0, 0, [[0.29, 0], [0.32, 0.9], [0, 0.93]], 7); } } stand(G, on(BOARD.at), BOARD.face); fine ? board(G) : plainBoard(G); for (const p of LAMPS) { stand(G, on(p), 75); lamp(G, fine); } });
  for (const p of LAMPS) { const [x, y, z] = on(p); ctx.glow([x, y + GLOBE, z], { cd: 160, reach: 14 }); }
  for (const name in BEDS) F.two(name[0].toLowerCase() + name.slice(1), 16, (G, fine) => bed(G, fine, name));
  F.small('rails', 17, G => { railing(G, pickets); rails(G); pipes(G, STAIR_S, STAIR_S.wide / 2 - 0.1); });
  F.small('leaves', 66, G => { fallen(G, twigs, 3600); crumbs(G); const [x, z] = world(12.46, 4.72); stand(G, [x, PARAPET.top + 0.002, z], 60); cup(G); }); // and a cup that somebody has left on the parapet
  F.small('grass', 100, tufts); F.end();
  if (near) { ctx.wires('park twigs', twigs, { round: true, feature: 0.012 }); ctx.wires('park pickets', pickets, { round: true, feature: 0.05 }); }
};
