import { STY, mould, shift } from '../../src/world/assets/landmarks/kit.js';
import { PITCH, canopy, chance, patina, seams, skin } from './copper.js';
import { TOWER, spot } from './de-young.plan.js';

// The Hamon Observation Tower: upright to the museum's roof, then its long sides turn until the top lies along the streets of the city and no longer along the house.
// The short sides stay in their planes; every line up the long sides is straight. Measured in the laser points: 34 cm sideways for every metre of height.
const TURN = 0.3385, LOW = 87.65, HIGH = 111.5, V0 = -8, V1 = -36.28, L = V0 - V1, B = 12.21, FLOORS = [90.35, 94.55, 98.85, 103.05, 107.35], k = y => Math.max(0, Math.min(HIGH, y) - LOW) * TURN, K = k(HIGH);
const SOUTH = { len: B, at: (s, y) => [58.29 - k(y) + s, y, V0] }, NORTH = { len: B, at: (s, y) => [70.5 + k(y) - s, y, V1] }, EASTSIDE = { len: L, at: (s, y) => [70.5 - k(y) + 2 * k(y) * s / L, y, V0 - s] }, WESTSIDE = { len: L, at: (s, y) => [58.29 + k(y) - 2 * k(y) * s / L, y, V1 + s] };
const CROWN = [[58.29 - K, V0], [70.5 - K, V0], [70.5 + K, V1], [58.29 + K, V1]], straight = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { len: l, at: (s, y) => [a[0] + (b[0] - a[0]) * s / l, y, a[1] + (b[1] - a[1]) * s / l] }; }, BOX = CROWN.map((p, i) => straight(p, CROWN[(i + 1) % 4])); // south, east, north, west
// At the two corners that lean outwards the floors stop short of the skin: bays of open lattice [from, to, width on the short side, on the long side].
const BAYS = [[107.55, 111.42, 2.0, 6.0], [103.25, 106.8, 1.5, 4.5], [100.78, 102.5, 1.1, 3.3], [98.95, 99.95, 1.0, 3.0], [94.75, 98.35, 0.7, 2.1]], EDGE = [[113.95, 119.0, 0.8, 0.9]], SLIT = [100.05, 100.65];
const BLACK = 0x1c1918, DARK = 0x2a2624, SLAB = 0x6a6863;
const look = off => (s, t) => ['holes', 'tower', 0.42 + 0.5 * canopy(s + off, t, 5)];

// The open corner between the side a, which begins there, and the side b, which ends there: what stands behind the lattice, and the lattice itself.
function bays(G, W, W2, near, a, b, list) {
  const put = (w, p, q, r) => { const [x, y, z] = spot(p[0], p[2], p[1]), [d, e, f] = spot(q[0], q[2], q[1]); w.seg(x, y, z, d, e, f, r); }, seg = (p, q, r) => put(W, p, q, r), fine = (p, q, r) => put(W2, p, q, r);
  for (const [y0, y1, wa, wb] of list) { const P = (f, s, y) => f.at(f === a ? s : f.len - s, y), A0 = P(a, wa, y0), B0 = P(b, wb, y0), A1 = P(a, wa, y1), B1 = P(b, wb, y1), both = [[a, wa], [b, wb]], C0 = P(a, 0, y0), C1 = P(a, 0, y1);
    G.use(0x45423f, { sty: STY.dyCopper }); G.quad(...B0, ...A0, ...A1, ...B1, 0, y0, wb, y1); G.use(SLAB, { sty: STY.concrete }); G.tri(...C0, ...A0, ...B0); G.use(0x474342, { sty: STY.dyCopper }); G.tri(...C1, ...B1, ...A1);
    // The skin runs on as a net of holes; through it one sees the tubes that carry it.
    const step = near ? PITCH : 0.355, r = near ? 0.0125 : 0.062; W.use(0x4f4d4d, 0.9); for (let y = y0 + step / 2; y < y1; y += step) for (const [f, w] of both) seg(P(f, 0, y), P(f, w, y), r);
    if (near) { W2.use(0x4f4d4d, 0.9); for (const [f, w] of both) for (let s = 0.12; s < w; s += 0.142) fine(P(f, s, y0), P(f, s, y1), 0.012); }
    W.use(0x272321, 0.9); W2.use(0x272321, 0.9); seg(C0, C1, 0.05); for (const [f, w] of both) { for (let s = 1.32; s < w - 0.1; s += 1.32) { seg(P(f, s, y0), P(f, s, y1), 0.05); if (near) fine(P(f, s - 1.32, y0), P(f, s, y1), 0.034); } if (near) for (let y = y0 + 0.02; y < y1; y += 1.276) fine(P(f, 0, y), P(f, w, y), 0.026); } }
}

// G: the building, D: small things near by, S: seams, W: lattice in world coordinates, W2: what is seen of it only from close by.
export function tower(G, D, S, W, W2, near) {
  const side = (f, o) => { const p = { at: f.at, len: f.len, foot: LOW, top: HIGH, bent: true, wide: 8, high: 5, ...o }; skin(G, near, p); if (S) seams(S, p); }, slit = f => [0, f.len, ...SLIT], OPEN = near ? BAYS : BAYS.slice(0, 3), first = () => OPEN.map(([a, b, w]) => [0, w, a, b]), last = f => OPEN.map(([a, b, , w]) => [f.len - w, f.len, a, b]);
  side(SOUTH, { holes: [slit(SOUTH), ...first()], look: look(0), seed: 61 }); side(NORTH, { holes: [slit(NORTH), ...first()], look: look(40), seed: 62 }); side(EASTSIDE, { holes: [slit(EASTSIDE), ...last(EASTSIDE)], look: look(80), seed: 63 }); side(WESTSIDE, { holes: [slit(WESTSIDE), ...last(WESTSIDE)], look: look(120), seed: 64, foot: 86.9 });
  // The part that belongs to the house below, down to the yard in the north and to the lower court in the south.
  const base = (a, b, foot, seed) => { const w = straight(a, b), p = { at: w.at, len: w.len, foot, top: LOW, look: (s, t) => t < 81.95 ? ['dimples', 'tower', 0.9 * canopy(s, t, 6)] : look(seed)(s, t), seed, wide: 8, high: 8 }; skin(G, near, p); if (S) seams(S, p); };
  base(TOWER[0], TOWER[1], 71.4, 65); base(TOWER[1], TOWER[2], 71.4, 66); base(TOWER[2], TOWER[3], 68.9, 67);
  bays(G, W, W2, near, SOUTH, WESTSIDE, OPEN); bays(G, W, W2, near, NORTH, EASTSIDE, OPEN);
  // The dark gap half-way up.
  for (const f of [SOUTH, EASTSIDE, NORTH, WESTSIDE]) { const n = near ? Math.round(f.len / 1.5) : 4, mid = [64.4, (V0 + V1) / 2], inn = (s, y) => { const p = f.at(s, y), d = Math.hypot(p[0] - mid[0], p[2] - mid[1]); return [p[0] + (mid[0] - p[0]) * 0.55 / d, y, p[2] + (mid[1] - p[2]) * 0.55 / d]; };
    for (let i = 0; i < n; i++) { const a = f.len * i / n, b = f.len * (i + 1) / n; G.use(f.len < 13 ? 0x4c5254 : BLACK, { sty: STY.dyCopper, rough: 0.5 }); G.quad(...inn(a, SLIT[0]), ...inn(b, SLIT[0]), ...inn(b, SLIT[1]), ...inn(a, SLIT[1])); G.use(DARK); G.quad(...f.at(a, SLIT[0]), ...f.at(b, SLIT[0]), ...inn(b, SLIT[0]), ...inn(a, SLIT[0])); if (near) { G.quad(...inn(a, SLIT[1]), ...inn(b, SLIT[1]), ...f.at(b, SLIT[1]), ...f.at(a, SLIT[1])); if (i) { const p = f.at(a, SLIT[0]), q = f.at(a, SLIT[1]), m = inn(a, SLIT[0]); D.use(DARK, { sty: STY.dyCopper }); D.beam((p[0] + m[0]) / 2, p[1], (p[2] + m[2]) / 2, (q[0] + m[0]) / 2, q[1], (q[2] + m[2]) / 2, 0.09, 0.09, 1, 0, 0); } } } }

  // The floor for looking out: a pierced edge, set back from it glass on all four sides, above the glass a black frame with pierced panels, and over it hangs the closed box.
  G.use(0x3f3c3b, { sty: STY.dyCopper }); mould(G, CROWN, [[0.02, 111.44], [0.13, 111.46]], { closed: true }); mould(G, CROWN, [[0.13, 111.75], [-1.2, 111.75]], { closed: true }); shift(CROWN, 0.13, true).forEach((a, i, A) => { const b = A[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / PITCH; G.use(patina('tower', 5 * i, 111, { f: 0.95 }), { sty: near ? STY.dyHole4 : STY.dyCopper }); G.quad(a[0], 111.46, a[1], b[0], 111.46, b[1], b[0], 111.75, b[1], a[0], 111.75, a[1], 0, 0, l, 0.29 / PITCH); });
  const RIM = shift(CROWN, -1.1, true), HEAD = 113.02; for (let i = 0; i < 4; i++) { const a = RIM[i], b = RIM[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.33), turn = Math.atan2(a[1] - b[1], b[0] - a[0]);
    G.at(a[0], 0, a[1], turn); G.use(0xa9b7ba, { sty: STY.dyPane, seed: 70 + i }); G.quad(0, 111.75, 0, l, 111.75, 0, l, HEAD, 0, 0, HEAD, 0, 0, 0, n, 1); G.use(BLACK, { sty: STY.dyCopper }); G.quad(0, HEAD, 0, l, HEAD, 0, l, 113.52, 0, 0, 113.52, 0, 0, 0, l, 0.5); G.at();
    if (near) { D.at(a[0], 0, a[1], turn); for (let j = 0; j <= n; j++) { const x = Math.min(l - 0.07, Math.max(0.07, l * j / n)); D.use(BLACK, { sty: STY.dyCopper, rough: 0.5 }); D.box(x - 0.05, HEAD, 0.004, x + 0.05, 113.5, 0.1, 'kt'); D.use(0x55595b, { sty: STY.dyCopper }); D.box(x - 0.01, 111.75, 0.004, x + 0.01, HEAD, 0.016, 'ktb'); if (j < n) { const p = x + 0.05, q = l * (j + 1) / n - 0.05; D.use(0x5b5d5e, { sty: STY.dyHole3, rough: 0.7 }); D.quad(p, HEAD + 0.05, 0.006, q, HEAD + 0.05, 0.006, q, 113.48, 0.006, p, 113.48, 0.006, 0, 0, Math.round((q - p) / PITCH), 6); } }
      D.use(BLACK, { sty: STY.dyCopper, rough: 0.5 }); for (const [y0, y1] of [[HEAD - 0.04, HEAD + 0.05], [113.3, 113.345], [113.44, 113.5]]) D.box(0, y0, 0.012, l, y1, 0.09, 'klr'); D.at(); } }
  G.use(DARK, { sty: STY.dyCopper }); mould(G, CROWN, [[-1.2, 113.5], [0, 113.5]], { closed: true });
  BOX.forEach((f, i) => { const p = { at: f.at, len: f.len, foot: 113.5, top: 119.2, look: look(160 + 40 * i), seed: 71 + i, wide: 8, high: 5, holes: EDGE.map(([a, b, w, l]) => i % 2 ? [f.len - l, f.len, a, b] : [0, w, a, b]) }; skin(G, near, p); if (S) seams(S, p); });
  bays(G, W, W2, near, BOX[0], BOX[3], EDGE); bays(G, W, W2, near, BOX[2], BOX[1], EDGE);
  G.use(0x4d4a48, { sty: STY.dyCopper }); mould(G, CROWN, [[0, 119.2], [-0.18, 119.2], [-0.18, 118.6]], { closed: true }); const R = shift(CROWN, -0.18, true); G.quad(...R.flatMap(([x, z]) => [x, 118.6, z]), 0, 0, 12, 32); const H = shift(CROWN, -3.4, true).map(([x, z], i) => i === 1 || i === 2 ? [x, z] : [x, z]); G.use(0x4a4745); mould(G, H, [[0, 118.6], [0, 119.85]], { closed: true }); G.quad(...H.flatMap(([x, z]) => [x, 119.85, z]), 0, 0, 6, 24);

  // What shines through the skin: by day pale edges of floors and flights of stairs on the south side, after dark the lit rooms on the east side.
  const strip = (g, f, s0, y0, s1, y1, h, o) => { const N = f === SOUTH ? [0, 0, 1] : null, q = (s, y) => { const p = f.at(s, y); if (N) return [p[0], p[1], p[2] + o]; const e = f.at(s + 0.1, y), dx = e[0] - p[0], dz = e[2] - p[2], l = Math.hypot(dx, dz); return [p[0] - dz / l * o, p[1], p[2] + dx / l * o]; }; g.quad(...q(s0, y0), ...q(s1, y1), ...q(s1, y1 + h), ...q(s0, y0 + h), s0 / PITCH, y0 / PITCH, s1 / PITCH, (y0 + h) / PITCH); };
  if (near) for (const y of FLOORS) { for (let s = 2.2; s < B - 0.4; s += 1.33) { const e = Math.min(B - 0.3, s + 1.2); D.use(0x7d7871, { sty: STY.dyHole2 }); strip(D, SOUTH, s, y - 0.2, e, y - 0.2, 0.19, 0.008); D.use(0x6c6761, { sty: STY.dyHole2 }); strip(D, SOUTH, s, y - 0.5, e, y - 0.5, 0.12, 0.008); } const n = 9; for (let i = 0; i < n; i++) { D.use(0x716c67, { sty: STY.dyHole2 }); const s0 = 2.7 + 4.7 * i / n, s1 = 2.7 + 4.7 * (i + 1) / n, t = y - 1.65 - 3.35 * i / n - 0.2; if (t > LOW + 0.3) strip(D, SOUTH, s0, t, s1, t, 0.4, 0.008); } }
  for (const [j, y] of [...FLOORS, 111.4].entries()) for (let i = 0; i < 10; i++) { const s = 7.5 + 1.75 * i, lamp = chance(i, j, 78) > 0.35, on = chance(i, j, 77), e = Math.round(on < 0.25 ? 0 : 60 + 70 * on), t = y - 2.6; if (t < LOW) continue; if (e) { G.use(patina('tower', s, t, { f: 0.86 }), { sty: STY.dyCopper, ex: e }); strip(G, EASTSIDE, s, t, s + 1.55, t, 0.95, 0.012); } if (lamp) G.use(patina('tower', s, y, { f: 0.86 }), { sty: STY.dyCopper, ex: 225 }); if (lamp) strip(G, EASTSIDE, s + 0.6, y - 0.75, s + 0.85, y - 0.75, 0.2, 0.012); }
}
