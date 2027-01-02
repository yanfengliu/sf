// What gathers on the walls of a house in a hundred years: downpipes with their straps, the mast of the electric line behind the parapet, boxes and cables, grilles and caps of vents, a dish, meters in a row, a line of tar where a wall rises above the neighbor's roof; patches where paint was mended or hides what somebody had sprayed there, and streaks below the ends of window sills.
// The small things stand only near the eye, up to 62 m: where the next version of the house takes over they are about as thin as a pixel, or hardly darker than the wall behind them. What is long or large (pipes, the line of tar, a dish, the box of the meters) is kept up to 170 m in a plainer form; lod tells which. Shares are estimates from photographs of the Sunset, the Richmond, the Mission and Alamo Square. What a house has follows from its seed.
import { MAT, bar, clamp, rng } from './geo.js';
import { mix, shade } from './parts.js';
import { hang, stand } from './hung.js';
import { dusts, under } from './ledges.js';

const GREY = [[150, 152, 150], [122, 124, 124], [168, 166, 158]], TAR = [44, 42, 40];
const hits = (holes, s0, s1, y0, y1, m = 0.05) => holes.some(h => h.s0 < s1 + m && h.s1 > s0 - m && h.y0 < y1 + m && h.y1 > y0 - m);

// The paint. w: { gnd, hi: as the wall has them (geo.js, wall), pen(): sets its material, col: its colour, seed, side: it faces a yard or a neighbor rather than the street, brick: a wall of old bricks }. The pieces wear the wall's own material and coordinates, so that boards, joints and grain run through them.
export function age(F, s0, s1, yb, top, holes, w) {
  if (s1 + F.s0 > 127 || top > 127 || s1 - s0 < 0.6) return; w.pen();
  const g = F.g, L = s1 - s0, R = rng(w.seed * 977 + Math.round(L * 91) + Math.round(top * 13)), worn = R() ** 1.6 + (w.side ? 0.35 : 0), n = F.out; /* the sides and the back of a house wait longer for the painter than its front */
  const at = (s, y, d, c) => { g.c = c; const p = F.p(s, y, d); return g.v(p[0], p[1], p[2], n[0], n[1], n[2], s + F.s0, y, F.over(s, y, w.gnd), w.hi - y); };
  // damp that climbs out of the ground into stone, cement and plaster: darker up to a line that wanders, with a pale edge of salt where it dries
  if (w.raw) { const D = rng(w.seed * 397 + Math.round(L * 53)), soil = s => F.soil ? F.soil(s) : w.gnd, H = 0.16 + 0.40 * D(), k = 0.10 + 0.13 * D(), salt = D() < 0.6 ? 0.04 + 0.07 * D() : 0, m = Math.max(2, Math.ceil(L / 0.35)); if (D() < 0.62 && yb < Math.min(soil(s0), soil(s1)) - 0.25) { let was = null, h = H, p = 0, u = 0; for (let i = 0; i <= m; i++) {
    const s = s0 + 0.01 + (L - 0.02) * i / m, y = soil(s); h = clamp(h + 0.5 * H * (D() - 0.5), 0.55 * H, 1.5 * H); const now = y + h + 0.1 > top ? null : [[-0.24, 1 - 1.15 * k], [0.55 * h, 1 - k], [h, 1 - 0.3 * k], [h + 0.025, 1 + salt], [h + 0.10, 1]].map(([e, t]) => at(s, y + e, 0.0014, shade(w.col, t)));
    if (was && now && !hits(holes, p, s, Math.min(y, u) - 0.24, Math.max(y, u) + 1.5 * H + 0.1, 0)) for (let j = 0; j < 4; j++) { g.tri(was[j], was[j + 1], now[j + 1]); g.tri(was[j], now[j + 1], now[j]); } was = now; p = s; u = y; } } }
  // streaks: dark at the end of the sill, gone at their edges and at their foot; they run through the dust below the sill (ledges.js)
  const dust = w.trim === undefined ? [] : dusts(s0, s1, w, w.trim, w.seed);
  const mark = (s, y, half, long, k) => {
    const S = [-half, -0.3 * half, 0.38 * half, half], Y = [0, 0.38 * long, long]; for (const q of dust) if (s > q.a && s < q.b && Math.abs(q.y - y) < 0.2) for (const e of [y - q.y, y - q.y + 0.28 * q.long, y - q.y + q.long]) if (e > 0.01 && e < long - 0.02) Y.push(e); Y.sort((a, b) => a - b);
    const v = Y.map(e => S.map((x, i) => { const p = s + x * (1 - 0.3 * e / long), h = y - e, q = e / long, t = under(dust, p, h) * (i % 3 ? 1 - k * (1 - q) * (i > 1 ? 0.8 : 1) : 1); return at(p, h, 0.003, t < 1 ? shade(w.col, t) : w.col); }));
    for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i < 3; i++) { g.tri(v[j][i], v[j][i + 1], v[j + 1][i + 1]); g.tri(v[j][i], v[j + 1][i + 1], v[j + 1][i]); }
  };
  if (holes.length < 60) for (const h of holes) if (!h.t && h.y0 - yb > 0.7) for (const s of [h.s0 - 0.03, h.s1 + 0.03]) {
    const k = (0.10 + 0.22 * R()) * (0.35 + 0.9 * worn), long = Math.min(0.35 + 0.95 * R(), h.y0 - yb - 0.12), half = 0.05 + 0.06 * R();
    if (R() < 0.62 && s - half > s0 && s + half < s1 && long > 0.25 && !hits(holes, s - half, s + half, h.y0 - long, h.y0 - 0.08, 0)) mark(s, h.y0 - 0.055, half, long, k);
  }
  // soot and dust below a sill, between the streaks at its ends, where no rain comes to wash them off
  if (w.brick && holes.length < 60) { const Q = rng(w.seed * 613 + Math.round(L * 37)); for (const h of holes) { const k = (0.10 + 0.20 * Q()) * (0.5 + 0.7 * worn), long = Math.min(0.35 + 0.60 * Q(), h.y0 - yb - 0.15), y = h.y0 - 0.055; if (h.t || long < 0.25 || h.s1 - h.s0 < 0.7 || h.s0 < s0 || h.s1 > s1 || hits(holes, h.s0, h.s1, y - long, y - 0.05, 0)) continue;
    const c = shade(w.col, 1 - k), S = [h.s0 + 0.08, h.s0 + 0.28, h.s1 - 0.28, h.s1 - 0.08], a = S.map((s, i) => at(s, y, 0.0026, i % 3 ? c : w.col)), b = S.map(s => at(s, y - long, 0.0026, w.col)); for (let i = 0; i < 3; i++) { g.tri(a[i], a[i + 1], b[i + 1]); g.tri(a[i], b[i + 1], b[i]); } } }
  // patches: along the foot where a hand can reach, now and then higher up
  const patch = (a, b, y0, y1, d, c) => { if (a < s0 + 0.05 || b > s1 - 0.05 || y0 < yb || y1 > top - 0.1 || hits(holes, a, b, y0, y1)) return; const q = [at(a, y0, d, c), at(b, y0, d, c), at(b, y1, d, c), at(a, y1, d, c)]; g.tri(q[0], q[3], q[2]); g.tri(q[0], q[2], q[1]); };
  const tint = () => { const k = 0.90 + 0.17 * R(), m = (w.col[0] + w.col[1] + w.col[2]) / 3; return w.col.map(v => clamp(Math.round((v * 0.86 + m * 0.14) * k), 0, 255)); };
  if (L > 2.5) for (let i = 0; i < Math.min(5, Math.ceil(L / 5)); i++) {
    const low = R() < 0.7, a = s0 + 0.2 + (L - 2.2) * R(), b = a + 0.5 + 1.4 * R(), y0 = low ? (F.soil ? F.soil(a) : w.gnd) + 0.15 + 0.5 * R() : yb + 0.8 + Math.max(0, top - yb - 2.2) * R(), y1 = y0 + (low ? 0.7 + 0.7 * R() : 0.3 + 0.8 * R()), c = tint(); if (R() > (w.side ? (low ? 0.42 : 0.30) : low ? 0.10 : 0.07)) continue;
    patch(a, b, y0, y1, 0.0035, c); if (R() < 0.6) patch(a + (b - a) * (0.3 + 0.4 * R()), b + 0.35 * R(), y0 + 0.2 * R(), y1 - 0.25 * R(), 0.0045, c);
  }
  g.c = w.col;
}

// A downpipe from y1 down to y0 with a strap every two metres and a shoe at its foot.
export function pipe(F, s, y0, y1, col, seed, lod, r = 0.036) {
  if (!(y1 > y0 + 0.8)) return; const g = F.g, d = r + 0.03; g.pen(MAT.METAL, col, seed); if (lod) { F.box(s - r, s + r, y0 + 0.05, y1, 0, d + r, 'FLR'); return; } bar(g, F.p(s, y0 + 0.12, d), F.p(s, y1, d), r, 7); bar(g, F.p(s, y0 + 0.14, d), F.p(s, y0 + 0.03, d + 0.10), r, 6);
  for (let y = y0 + 0.9; y < y1 - 0.3; y += 2.05) F.box(s - r - 0.018, s + r + 0.018, y, y + 0.035, 0, d + r + 0.004, 'FTB');
}
// A plate with slits, for the air of a boiler or a crawl space.
function grille(F, s, y, w, h, col, seed) {
  const g = F.g, n = Math.max(2, Math.round(h / 0.05)); g.pen(MAT.METAL, col, seed); F.box(s - w / 2, s + w / 2, y, y + h, 0, 0.014, 'FLRT'); g.pen(MAT.DARK, [18, 18, 18], seed);
  for (let i = 0; i < n; i++) F.front(s - w / 2 + 0.02, s + w / 2 - 0.02, y + h * (i + 0.3) / n, y + h * (i + 0.72) / n, 0.016);
}
// The hood of a fan or a dryer.
export function cap(F, s, y, col, seed) { const g = F.g; g.pen(MAT.METAL, shade(col, 0.66), seed); F.front(s - 0.108, s + 0.108, y - 0.02, y + 0.172, 0.006); /* the plate behind it: without its edge a hood in the colour of the wall is not seen, only its dark mouth */ g.pen(MAT.METAL, col, seed); F.box(s - 0.085, s + 0.085, y, y + 0.15, 0, 0.075, 'FLRT'); g.pen(MAT.DARK, [20, 20, 20], seed); F.front(s - 0.065, s + 0.065, y - 0.025, y + 0.005, 0.03); }
// A dish on an arm, turned to the south. turn: angle of the house.
function dish(g, p, turn, seed, lod) {
  const X = Math.cos(turn), Z = Math.sin(turn), S = [0.17 * X - 0.98 * Z, 0.17 * Z + 0.98 * X], N = [S[0] * 0.80, 0.60, S[1] * 0.80], U = [-S[1], 0, S[0]], V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]], c = [p[0] + N[0] * 0.14, p[1] + 0.42, p[2] + N[2] * 0.14], M = lod ? 7 : 12, back = N.map(v => -v), pole = [p[0], p[1] + 0.42, p[2]];
  const at = (a, r, d) => [0, 1, 2].map(i => c[i] + (U[i] * Math.cos(a) * 0.92 + V[i] * Math.sin(a)) * r + N[i] * d);
  g.pen(MAT.METAL, [84, 86, 88], seed); bar(g, p, pole, 0.02, lod ? 3 : 5); if (!lod) { bar(g, pole, c, 0.02, 4); bar(g, at(-Math.PI / 2, 0.27, 0.03), at(-Math.PI / 2, 0.12, 0.34), 0.009, 4); } g.pen(MAT.METAL, [186, 188, 188], seed);
  for (let i = 0; i < M; i++) { const a = i / M * 6.2832, b = (i + 1) / M * 6.2832; g.poly([c, at(a, 0.27, 0.05), at(b, 0.27, 0.05)], N); g.poly([[0, 1, 2].map(k => c[k] - N[k] * 0.012), at(a, 0.27, 0.036), at(b, 0.27, 0.036)], back); }
}

// A front on the street. w: { L, lo(s): the ground, top(s): upper edge of the wall, belt: where the ground floor ends, holes: every opening, bays: [[s0, s1]], wall, trim: colours, piers: [[s0, s1, how far they stand out]], seed, turn, year, kind, floors, sells, lod }
export function fitFront(F, w) {
  const { L, lo, top, belt, holes, bays, piers = [], seed, lod } = w; if (L < 2.6) return;
  const g = F.g, R = rng(seed * 401 + Math.round(L * 7)), sd = seed & 255, solid = [...holes, ...bays.map(([s0, s1]) => ({ s0, s1, y0: belt - 0.3, y1: 99 }))], free = (a, b, y0, y1) => a > 0.03 && b < L - 0.03 && !hits(solid, a, b, y0, y1), old = w.kind !== 'modern' && w.year < 1975, pick = l => l[Math.floor(R() * l.length)];
  const west = R() < 0.5, near = west ? 0.13 : L - 0.13, far = L - near, in_ = west ? 1 : -1, level = (s, to) => Math.abs(top(clamp(s, 0.12, L - 0.12)) - top(clamp(s + to * 0.8, 0.12, L - 0.12))) < 0.05, tone = R() < 0.62 ? shade(w.wall, 0.94) : R() < 0.5 ? shade(w.trim, 0.96) : pick(GREY); // the pipe hangs at one end of the front, the wires come in at the other
  if (R() < (old ? 0.46 : 0.12)) for (const s of [near, far]) if (free(s - 0.08, s + 0.08, lo(s) + 0.1, top(s) - 0.1) && stand(F, piers, s - 0.06, s + 0.06, () => pipe(F, s, lo(s), top(s) - 0.08, tone, sd, lod))) break;
  if (old && w.floors < 5 && rng(seed * 613 + 1)() < 0.07 && level(near, in_)) { const s = clamp(near + in_ * 0.3, 0.35, L - 0.35); dish(g, F.p(s, top(s) - 0.05, -0.12), w.turn, sd, lod); }
  if (w.kind === 'marina' && !w.sells && rng(seed * 811 + 3)() < 0.3) for (const h of w.holes) if (!h.t && h.y0 > belt && h.s1 - h.s0 > 0.8 && h.s1 - h.s0 < 3.2) { // a shelf for flower pots under the windows, on brackets
    const a = h.s0 - 0.12, b = h.s1 + 0.12, y = h.y0 - 0.36; if (!free(a, b, y - 0.1, y + 0.12) || y - 0.12 < belt + 0.15) continue; g.pen(MAT.TRIM, w.trim, sd, 0); F.box(a, b, y, y + 0.05, 0, 0.19, lod ? 'FTB' : 'FLRTB'); if (!lod) for (let i = 0, n = Math.max(2, Math.round((b - a) / 0.55)); i < n; i++) { const s = a + 0.1 + (b - a - 0.2) * i / (n - 1); F.box(s - 0.025, s + 0.025, y - 0.09, y, 0, 0.14, 'FLRB'); }
  }
  if (lod) return;
  if (old && w.floors < 5 && R() < 0.44 && level(far, -in_)) {
    const s = clamp(far - in_ * 0.25, 0.3, L - 0.3), y = top(s), h = 0.75 + 0.5 * R(); g.pen(MAT.METAL, pick(GREY), sd); bar(g, F.p(s, y - 0.5, -0.34), F.p(s, y + h, -0.34), 0.024, 6); bar(g, F.p(s, y + h, -0.34), F.p(s, y + h - 0.05, -0.20), 0.032, 5);
    g.pen(MAT.METAL, [70, 70, 72], sd); bar(g, F.p(s, y + h - 0.22, -0.34), F.p(s, y + h - 0.22, -0.26), 0.02, 4);
  }
  if (!w.sells) {
    const s = far - in_ * 0.24, y = lo(s) + 1.25 + 0.3 * R(), end = belt + 0.1; // a box, and the cable that comes to it along the foot of the main floor
    if (R() < 0.42 && free(s - 0.12, s + 0.12, y - 0.05, y + 0.35)) stand(F, piers, s - 0.11, s + 0.11, () => {
      g.pen(MAT.METAL, R() < 0.5 ? shade(w.wall, 0.9) : pick(GREY), sd); F.box(s - 0.1, s + 0.1, y, y + 0.28, 0, 0.085); g.pen(MAT.METAL, R() < 0.7 ? shade(w.wall, 0.84) : [58, 58, 60], sd); /* most cables were painted with the wall */
      if (free(s - 0.02, s + 0.02, y + 0.28, end)) { bar(g, F.p(s, y + 0.28, 0.008), F.p(s, end, 0.008), 0.0065, 4); let e = s; while (e > 0.2 && e < L - 0.2 && !bays.some(([a, b]) => e > a - 0.1 && e < b + 0.1) && !hits(holes, e - 0.02, e + 0.02, end - 0.03, end + 0.03)) e -= in_ * 0.15; if (Math.abs(e - s) > 0.5 && !piers.length) bar(g, F.p(s, end, 0.01), F.p(e, end, 0.01), 0.0065, 4); }
    });
    for (let i = 0, k = R() < 0.55 ? 1 + (R() < 0.3) : 0; i < 9 && k; i++) { const c = 0.35 + (L - 0.7) * R(), y0 = R() < 0.6 ? lo(c) + 0.28 : belt - 0.62; if (y0 < belt - 0.4 && free(c - 0.2, c + 0.2, y0 - 0.05, y0 + 0.22) && stand(F, piers, c - 0.17, c + 0.17, () => grille(F, c, y0, 0.32, 0.17, R() < 0.6 ? shade(w.wall, 0.9) : pick(GREY), sd))) k--; }
  }
  for (let i = 0, k = R() < 0.4 ? 1 : 0; i < 8 && k; i++) { const c = 0.4 + (L - 0.8) * R(), y = belt + 0.35 + (top(c) - belt - 1.4) * R(); if (y > belt + 0.3 && y < top(c) - 0.9 && free(c - 0.16, c + 0.16, y - 0.1, y + 0.25) && stand(F, piers, c - 0.1, c + 0.1, () => cap(F, c, y, shade(w.wall, 0.95), sd))) k--; }
  hang(F, w, solid, free);
}

// A wall that faces a yard, a lane or the neighbor. nb: height of the neighbor's roof where one stands against it; bare: he ends so many metres before the wall does, counted from its first end or, below 0, from its last; flats: homes in the house
export function fitSide(F, w) {
  const { L, lo, top, holes, seed, nb, lod } = w; if (L < 2.4) return;
  const g = F.g, R = rng(seed * 353 + Math.round(L * 11) + 5), sd = seed & 255, free = (a, b, y0, y1) => a > 0.05 && b < L - 0.05 && !hits(holes, a, b, y0, y1), foot = s => nb === undefined ? lo(s) : Math.max(nb, lo(s)), pick = l => l[Math.floor(R() * l.length)], tone = R() < 0.55 ? shade(w.col, 0.93) : pick(GREY);
  if (nb !== undefined) { // the neighbor's roof was sealed against this wall once, with tar or sheet metal: a strip a hand wide, no straighter than the brush that left it, and faded since. It must not be wider, for the neighbor often ends before this wall does, and then all of it shows
    if (top(L / 2) - nb < 0.6) return; const tin = R() >= 0.7, Q = rng(seed * 419 + Math.round(L * 7)), a = Math.max(0.02, w.bare ?? 0), b = L - 0.02 + Math.min(0, w.bare ?? 0), n = lod ? 1 : Math.max(1, Math.round((b - a) / 0.9)), k = 0.40 + 0.25 * R();
    const skin = F.skin?.[0]; if (tin || !skin || lod) for (let i = 0; i < n; i++) { g.pen(MAT.DARK, tin ? shade([150, 150, 146], 0.86 + 0.2 * Q()) : mix(TAR, w.col, k + 0.12 * Q()), sd); F.front(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, nb - 0.05 - 0.05 * Q(), nb + 0.06 + 0.07 * Q(), 0.006); }
    else { // brushed on: it follows the boards or the plaster under it, its edges wander, it is thin at the top and worn through in places
      skin.pen(); const N = F.out, m = Math.max(2, Math.round((b - a) / 0.32)), put = (s, y, c) => { g.c = c; const p = F.p(s, y, 0.0042); return g.v(p[0], p[1], p[2], N[0], N[1], N[2], s + F.s0, y, F.over(s, y, skin.gnd), skin.hi - y); }; let was = null, bare = Q(); for (let i = 0; i <= m; i++) { bare = clamp(bare + 0.7 * (Q() - 0.5), 0, 1); const s = a + (b - a) * i / m, y = nb + 0.02 * (Q() - 0.5), c = mix(TAR, w.col, k * (0.5 + 0.7 * bare)), now = [put(s, y + 0.045 + 0.06 * Q(), mix(c, w.col, 0.35 + 0.4 * bare)), put(s, y + 0.03, c), put(s, y - 0.035 - 0.05 * Q(), c)]; if (was) for (let j = 0; j < 2; j++) { g.tri(was[j], now[j], now[j + 1]); g.tri(was[j], now[j + 1], was[j + 1]); } was = now; } } }
  const n = nb === undefined ? Math.max(1, Math.round(L / 9)) : 0; for (let i = 0; i < n; i++) if (R() < 0.66) for (const s of [clamp(L * (i + 0.5) / n + (R() - 0.5) * 3, 0.22, L - 0.22), R() < 0.5 ? 0.2 : L - 0.2]) if (free(s - 0.09, s + 0.09, foot(s), top(s))) { pipe(F, s, foot(s), top(s) - 0.12, tone, sd, lod, 0.04); break; }
  const M = rng(seed * 733 + Math.round(L * 5)), k = Math.min(w.flats, 8); if (nb === undefined && k > 2 && M() < 0.3) for (const s of [0.9, L - 0.9 - 0.3 * k]) { // the meters
    const b = s + 0.3 * k, y = Math.max(lo(s), lo(b)) + 1.05; if (s < 0.2 || !free(s - 0.1, b + 0.1, y - 0.15, y + 0.75)) continue;
    g.pen(MAT.METAL, GREY[Math.floor(M() * GREY.length)], sd); F.box(s - 0.05, b + 0.05, y, y + 0.55, 0, 0.12, lod ? 'FLRT' : 'FLRTB'); if (lod) break;
    bar(g, F.p(s + 0.1, y + 0.55, 0.05), F.p(s + 0.1, Math.min(top(s) - 0.1, y + 3.2), 0.05), 0.03, 6); g.pen(MAT.METAL, [196, 198, 198], sd); for (let i = 0; i < k; i++) bar(g, F.p(s + 0.15 + 0.3 * i, y + 0.33, 0.12), F.p(s + 0.15 + 0.3 * i, y + 0.33, 0.22), 0.075, 8); break;
  }
  if (lod) return;
  for (let i = 0; i < Math.min(8, L * 0.5); i++) { const s = 0.4 + (L - 0.8) * R(), y0 = foot(s), y = y0 + 0.5 + (top(s) - y0 - 1.3) * R(); if (R() < 0.42 && y > y0 + 0.4 && free(s - 0.16, s + 0.16, y - 0.1, y + 0.25)) cap(F, s, y, R() < 0.5 ? shade(w.col, 0.95) : pick(GREY), sd); }
  if (R() < 0.4) { const s = 0.5 + (L - 1) * R(), y0 = foot(s) + 0.4; if (top(s) - y0 > 1.5 && free(s - 0.12, s + 0.12, y0, top(s))) { g.pen(MAT.METAL, pick(GREY), sd); bar(g, F.p(s, y0, 0.03), F.p(s, top(s) - 0.05, 0.03), 0.016, 5); } } // a pipe with wires in it
}
