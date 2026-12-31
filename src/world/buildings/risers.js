// What climbs an old front between its windows, close to the eye only (62 m): an iron pipe with hubs and clamps that goes into the wall at every floor; beside it a conduit with its boxes, and cables tied to it; cables that came over the edge of the roof and go in at a window, what was left of them in a coil on a nail; a small enamel plate; and the rust and the lime that have run from all of it.
// house.js calls it last of all, after brickwork.js, so that signs, plates and pots stay where they were: relief() knows what is there. Upright things tell the eye which way it moves when it passes a wall at arm's length. Shares are estimates from photographs of Grant Avenue, Stockton Street, Waverly Place and Ross Alley: in Chinatown nearly every old front has such a strip, elsewhere one in six.
import { GLYPH, faded, wide } from './brickwork.js';
import { MAT, bar, clamp, rng } from './geo.js';
import { shade } from './parts.js';

const { min, max, floor, ceil, round, abs, cos, sin, hypot, PI } = Math, C = 0.04; // side of a cell, metres
const CABLE = [[30, 30, 32], [30, 30, 32], [196, 194, 186], [74, 74, 74], [158, 152, 138]], IRON = [[190, 184, 166], [150, 153, 150], [94, 84, 74]], ZINC = [156, 159, 157], ENAMEL = [[[26, 54, 112], [232, 230, 218]], [[164, 30, 32], [234, 228, 210]], [[20, 82, 60], [232, 228, 212]], [[232, 228, 212], [28, 46, 100]]], WORDS = ['ROOMS', 'HOTEL', 'TAILOR', 'LAUNDRY', 'ROOMS', 'BATHS', 'PRINTING', 'HERBS', 'TO LET'];
const unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// How far everything that is drawn already stands before the wall, the most in every cell; an opening counts as 9, and so does what lies outside.
function relief(F, L, y0, y1, holes) {
  const g = F.g, P = g.pos, W = ceil(L / C), H = ceil((y1 - y0) / C), far = new Float32Array(W * H), [ax, az] = F.a, [tx, tz] = F.t, [nx, nz] = F.n;
  const set = (s0, s1, a, b, d) => { const i0 = max(0, floor(s0 / C)), i1 = min(W - 1, floor(s1 / C)), j1 = min(H - 1, floor((b - y0) / C)); for (let j = max(0, floor((a - y0) / C)); j <= j1; j++) for (let k = j * W + i0, e = j * W + i1; k <= e; k++) if (far[k] < d) far[k] = d; };
  for (let k = 0; k < g.m; k += 3) {
    let a = 1e9, b = -1e9, s0 = 1e9, s1 = -1e9, d0 = 1e9, d1 = -1e9; for (let q = 0; q < 3; q++) { const i = g.idx[k + q] * 3, x = P[i] - ax, z = P[i + 2] - az, y = P[i + 1], s = x * tx + z * tz, d = x * nx + z * nz - F.d0; if (y < a) a = y; if (y > b) b = y; if (s < s0) s0 = s; if (s > s1) s1 = s; if (d < d0) d0 = d; if (d > d1) d1 = d; }
    if (d1 > 0.006 && d0 < 1.4 && s1 > 0 && s0 < L && b > y0 && a < y1) set(s0, s1, a, b, d1);
  }
  for (const h of holes) set(h.s0, h.s1, h.y0, h.y1, 9);
  return (s0, s1, a, b) => { const i0 = floor(s0 / C), i1 = floor(s1 / C), j0 = floor((a - y0) / C), j1 = floor((b - y0) / C); let d = 0; if (i0 < 0 || i1 >= W || j0 < 0 || j1 >= H) return 9; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) d = max(d, far[j * W + i]); return d; };
}
// The bare strips between the windows of a front that stand above each other, its two ends among them: [from, to, the windows on both sides].
function strips(wins, L) {
  const rows = new Map(), all = new Map(); for (const h of wins) { const k = round(h.y0 * 10); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(h); }
  for (const row of rows.values()) { row.sort((p, q) => p.s0 - q.s0); for (let i = 0; i <= row.length; i++) { const a = i ? row[i - 1].s1 : 0, b = i < row.length ? row[i].s0 : L, k = round((a + b) * 10); if (b - a < 0.26 || b - a > 3) continue; const q = all.get(k) ?? { a, b, side: [] }; q.a = max(q.a, a); q.b = min(q.b, b); q.side.push([i ? row[i - 1] : null, row[i] ?? null]); all.set(k, q); } }
  return [...all.values()].filter(q => q.side.length >= min(2, rows.size) && q.b - q.a > 0.26).sort((p, q) => p.a - q.a);
}

// The widest lane of a strip that is bare from its lowest window to its highest: { a, b, f: how far the wall itself stands out there, lo, hi: how far down and up it goes }. A ledge that runs through the whole strip does not count, for it is cut out round a pipe; sills, plates and other pipes do. The lane ends below the ledge over its highest window.
function lane(q, bare, base, y0, high) {
  const n = floor((q.b - q.a) / C), at = i => q.a + (i + 0.5) * (q.b - q.a) / n, ground = Array.from({ length: n }, (_, i) => base(at(i))), hs = q.side.flat().filter(Boolean), low = min(...hs.map(h => h.y0)) - 0.45, up = max(...hs.map(h => h.y1)) + 0.1, shut = new Uint8Array(n);
  for (let y = max(low, y0 + 0.1); y < min(up, high); y += C) { const d = ground.map((g, i) => bare(at(i), at(i), y, y) - g); if (min(...d) > 0.03 && max(...d) < 0.4) continue; for (let i = 0; i < n; i++) if (d[i] > 0.03) shut[i] = 1; }
  let best = null; for (let i = 0; i < n;) { let j = i; while (j < n && !shut[j] && ground[j] === ground[i]) j++; if (j > i && (!best || j - i > best[1] - best[0])) best = [i, j]; i = max(j, i + 1); } if (!best) return null;
  const w = (q.b - q.a) / n, a = q.a + best[0] * w + 0.004, b = q.a + best[1] * w - 0.004, f = ground[best[0]]; let lo = max(low, y0 + 0.1), hi = up; while (lo - C > y0 && bare(a, b, lo - C, lo) - f <= 0.03) lo -= C; while (hi + C < high && bare(a, b, hi, hi + C) - f <= 0.03) hi += C; return { a, b, f, lo, hi };
}

// A round tube through points, bent without a gap.
function tube(g, pts, r, n) {
  let x = null, was = null; const R = n === 4 ? r * 1.2 : r; for (let i = 0; i < pts.length; i++) {
    const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], t = unit([0, 1, 2].map(k => b[k] - a[k])); if (!x) x = cross(t, abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); const d = x[0] * t[0] + x[1] * t[1] + x[2] * t[2]; x = unit(x.map((v, k) => v - d * t[k])); const z = cross(t, x), N = Array.from({ length: n }, (_, k) => { const w = k / n * 2 * PI; return [0, 1, 2].map(j => x[j] * cos(w) + z[j] * sin(w)); }), now = [N, N.map(v => v.map((c, k) => pts[i][k] + c * R))];
    if (was) for (let k = 0; k < n; k++) { const e = (k + 1) % n, m = unit(N[k].map((v, j) => v + N[e][j] + was[0][k][j] + was[0][e][j])); g.quad(was[1][k], was[1][e], now[1][e], now[1][k], m); g.bend(was[0][k], was[0][e], N[e], N[k]); } was = now;
  }
}
// The flat ring that closes a hub, and the hub.
const rim = (F, s, y, d, r0, r1, up, n) => { const at = (k, r) => F.p(s + cos(k / n * 2 * PI) * r, y, d + sin(k / n * 2 * PI) * r); for (let k = 0; k < n; k++) F.g.quad(at(k, r0), at(k + 1, r0), at(k + 1, r1), at(k, r1), [0, up, 0]); };
const hub = (F, s, y0, y1, d, r, R, n) => { bar(F.g, F.p(s, y0, d), F.p(s, y1, d), R, n); rim(F, s, y1, d, r * 0.95, R, 1, n); rim(F, s, y0, d, r * 0.95, R, -1, n); };
// Upright from y0 to y1, d before the wall, both ends bent into it.
const upright = (F, s, y0, y1, d, r, n, turn = 0.07) => { const end = (y, up) => [[y + up * turn, -0.03], [y + up * turn, d - turn], [y + up * turn * 0.87, d - turn * 0.5], [y + up * turn * 0.5, d - turn * 0.13]]; const P = [...end(y0, -1).filter(p => p[1] < d), [y0, d], [y1, d], ...end(y1, 1).reverse()].filter((p, i) => p[1] > -0.031); tube(F.g, P.map(([y, q]) => F.p(s, y, q)), r, n); };
// A band round a pipe with its two bolts, on a stem that stands on a plate in the wall.
function clamp_(F, s, y, d, r, col, sd) {
  F.g.pen(MAT.METAL, col, sd); F.box(s - r - 0.005, s + r + 0.005, y, y + 0.028, d - r - 0.005, d + r + 0.005); for (const k of [-1, 1]) { const a = s + k * (r + 0.005), b = s + k * (r + 0.027); F.box(min(a, b), max(a, b), y + 0.002, y + 0.026, d - 0.005, d + 0.005); const c = (a + b) / 2; F.box(c - 0.006, c + 0.006, y + 0.007, y + 0.021, d + 0.005, d + 0.014, 'FLRTB'); }
  F.box(s - 0.007, s + 0.007, y + 0.006, y + 0.022, 0.004, d - r, 'LRTB'); F.box(s - 0.024, s + 0.024, y - 0.016, y + 0.044, 0, 0.005);
}
// What has run down the wall from a place: tone in its middle, gone at its edges and at its foot. kind: the free byte of its corners, for lime on bricks.
function drip(F, skin, s, y, half, long, tone, R, kind) {
  const g = F.g, n = F.out, c = skin.col; skin.pen(); if (kind) g.s[1] = kind; let was = null, x = s; for (const [t, w, k] of [[0, 0.55, 1], [0.18, 1, 0.95], [0.55, 0.85, 0.55], [1, 0.45, 0]]) {
    const row = [-1, 0, 1].map(e => { g.c = e ? c : mix(c, tone, k).map(round); const p = F.p(x + e * half * w, y - long * t, 0.0032); return g.v(p[0], p[1], p[2], n[0], n[1], n[2], x + e * half * w + F.s0, y - long * t, y - long * t - skin.gnd, skin.hi - y + long * t); });
    if (was) for (let i = 0; i < 2; i++) { g.tri(was[i], was[i + 1], row[i + 1]); g.tri(was[i], row[i + 1], row[i]); } was = row; x += (R() - 0.5) * half * 0.5;
  } g.c = c;
}
const rust = (c, k) => [c[0] * (1 - 0.30 * k), c[1] * (1 - 0.60 * k), c[2] * (1 - 0.80 * k)].map(round);
// A cable goes in at a window: from a place on the wall in a loop, lower than its hole, so that rain drips off.
const enter = (F, s, y, d, to, r) => { const w = Math.sign(to - s), l = abs(to - s); tube(F.g, [[s, y, d], [s + w * l * 0.08, y - 0.07, d + 0.006], [s + w * l * 0.32, y - 0.115, d + 0.012], [s + w * l * 0.62, y - 0.095, d + 0.010], [s + w * l * 0.88, y - 0.045, d + 0.004], [to + w * 0.02, y - 0.03, -0.05]].map(p => F.p(...p)), r, 4); };

// w: as for fitFront() in fixtures.js.
export function risers(F, w) {
  const { L, top, belt, holes, seed, piers = [], china } = w, skins = F.skin ?? [], old = w.kind !== 'modern' && w.year < 1960; if (!old || L < 3 || !skins.length) return;
  const A = rng(seed * SALT + round(L * 19)), masonry = skins.some(k => k.mat === MAT.BRICK || k.mat === MAT.STUCCO), climbs = A() < (china ? 0.86 : masonry && w.floors > 2 ? 0.16 : 0), hangs = A() < (china ? 0.80 : w.floors > 2 ? 0.22 : 0.08), shows = china && rng(seed * PLATE + round(L * 5))() < 0.42; if (!climbs && !hangs && !shows) return;
  const wins = holes.filter(h => !h.t && h.y0 > belt - 0.05 && h.s1 - h.s0 > 0.5 && h.s1 - h.s0 < 2.6); if (!wins.length) return;
  const high = max(top(0.3), top(L / 2), top(L - 0.3)), y0 = belt + 0.05, bare = relief(F, L, y0, high + 0.1, holes), list = strips(wins, L), sd = seed & 255, g = F.g, at = y => skins.find(k => y > k.y0 && y < k.y1) ?? skins[skins.length - 1], brick = s => s.mat === MAT.BRICK && !w.painted, lime = s => faded(s.col, [214, 208, 192]), taken = [];
  const face = (a, b) => { let d = 0; for (const [p, q, k] of piers) if (b > p && a < q) { if (a < p || b > q) return null; d = k; } return d; }, base = s => piers.find(p => s > p[0] && s < p[1])?.[2] ?? 0; // how far the wall itself stands out there; null: across the edge of a pier
  const run = (s, y, half, long, tone, kind) => { const k = at(y), end = min(long, y - max(k.y0, y0) - 0.02); if (end > 0.12 && bare(s - half, s + half, y - end, y - end) < 9) drip(F, k, s, y, half, end, tone(k), A, kind); };

  // ---- the strip with the pipe
  if (climbs) {
    const lanes = list.filter(q => q.b - q.a > 0.2 && q.side.some(([p, n]) => p && n)).map(q => [q, lane(q, bare, base, y0, high)]).filter(([, l]) => l && l.b - l.a > 0.15 && l.hi - l.lo > 2.4), [q, l] = lanes[floor(A() * lanes.length)] ?? [], k = A() < 0.5 ? 1 : -1, form = A(), col = form < 0.62 ? IRON[floor(A() * 3)] : form < 0.8 ? shade(w.trim, 0.96) : shade(w.wall, 0.84), thick = [0.029, 0.038, 0.050][floor(A() * 2.99)], more = A() < 0.8, room = A();
    if (l) { const W = l.b - l.a, r = min(thick, (W - 0.07) / 2), beside = more && W > 2 * r + 0.16, need = 2 * r + (beside ? 0.15 : 0.066), start = (W - need) * room, s = k > 0 ? l.a + start + r + 0.033 : l.b - start - r - 0.033, d = r + 0.031, e0 = l.lo + 0.10, e1 = l.hi - 0.10, open = (y, h) => bare(s - r, s + r, y, y + h) - l.f <= 0.03; F.d0 += l.f; taken.push([l.a - 0.02, l.b + 0.02]); g.pen(MAT.METAL, col, sd); upright(F, s, e0, e1, d, r, 10);
      const band = A() < 0.5 ? shade(col, 0.92) : [104, 98, 90]; for (let y = e0 + 0.35 + 0.5 * A(); y < e1 - 0.15; y += 1.35 + 0.3 * A()) { if (!open(y - 0.03, 0.1)) y += 0.45; if (!open(y - 0.03, 0.1)) continue; clamp_(F, s, y, d, r, band, sd); if (A() < 0.75) run(s + k * r * (0.5 + 0.9 * A()), y - 0.014, 0.016 + 0.016 * A(), 0.25 + 0.7 * A() ** 1.5, c => rust(c.col, 0.35 + 0.5 * A())); }
      g.pen(MAT.METAL, col, sd); for (let y = e0 + 0.9 * A() + 0.3; y < e1 - 0.2; y += 1.524) if (open(y, 0.06)) hub(F, s, y, y + 0.062, d, r, r + 0.0085, 10);
      // at every floor a branch goes into the wall, through a hole that somebody closed with mortar
      for (const [p, n] of q.side) { const h = p ?? n, y = h.y0 - 0.34 - 0.2 * A(), x = s - k * (r + 0.075); if (A() < 0.2 || y < e0 + 0.3 || y > e1 - 0.3 || base(x - 0.05) !== l.f || base(x + 0.05) !== l.f || bare(x - 0.045, x + 0.045, y - 0.03, y + 0.12) > l.f + 0.02) continue; g.pen(MAT.METAL, col, sd); hub(F, s, y - 0.07, y + 0.02, d, r, r + 0.0085, 10); tube(g, [F.p(s, y - 0.03, d), F.p(s - k * (r + 0.02), y + 0.022, d), F.p(x + k * 0.012, y + 0.045, d - 0.012), F.p(x, y + 0.05, d - 0.035), F.p(x, y + 0.05, -0.03)], r * 0.72, 8);
        g.pen(MAT.STUCCO, [150, 144, 131], sd, 9); { const q = Array.from({ length: 9 }, (_, i) => { const t = i / 9 * 2 * PI, h = r * 0.72 + 0.006 + 0.024 * A(); return [x + cos(t) * h, y + 0.05 + sin(t) * h]; }); g.poly([[x, y + 0.05], ...q, q[0]].map(([u, v]) => F.p(u, v, 0.005)), F.out); } if (brick(at(y))) run(x + 0.01 * (A() - 0.5), y - r * 0.72, 0.026 + 0.018 * A(), 0.45 + 0.6 * A(), lime, 4); }
      // the conduit beside it, on struts, with a box where somebody needed one
      const c = s + k * (r + 0.085), v = 0.0117, dc = v + 0.027; if (beside) {
        const c0 = e0 + 0.02, c1 = e1 - 0.5 * A(), free = (y, h) => bare(c - 0.03, c + 0.03, y, y + h) - l.f <= 0.03; g.pen(MAT.METAL, ZINC, sd); upright(F, c, c0, c1, dc, v, 7, 0.05); for (let y = c0 + 0.5 + A(); y < c1 - 0.2; y += 3.05) if (free(y, 0.05)) hub(F, c, y, y + 0.045, dc, v, v + 0.0028, 7);
        for (let y = c0 + 0.3 + 0.4 * A(); y < c1 - 0.1; y += 1.2 + 0.25 * A()) { if (!free(y, 0.03)) continue; g.pen(MAT.METAL, [128, 126, 120], sd); F.box(c - 0.034, c + 0.034, y, y + 0.021, 0, 0.025); F.box(c - v - 0.002, c + v + 0.002, y + 0.003, y + 0.018, 0.025, dc + v + 0.002, 'FLRTB'); if (A() < 0.6) run(c + (A() < 0.5 ? -0.028 : 0.028), y, 0.010 + 0.010 * A(), 0.12 + 0.45 * A(), z => rust(z.col, 0.3 + 0.4 * A())); }
        for (const [p, n] of q.side) { const h = p ?? n, y = h.y0 + 0.25 + 0.9 * A(), near = k > 0 ? n : p; if (A() < 0.42 || y > c1 - 0.2 || !free(y - 0.06, 0.12)) continue; g.pen(MAT.METAL, A() < 0.5 ? ZINC : [112, 114, 112], sd); F.box(c - 0.052, c + 0.052, y - 0.052, y + 0.052, 0.004, 0.058); F.box(c - 0.055, c + 0.055, y - 0.055, y + 0.055, 0.058, 0.0605); for (const e of [-1, 1]) hub(F, c, e > 0 ? y + 0.052 : y - 0.074, e > 0 ? y + 0.074 : y - 0.052, dc, v, v + 0.006, 7); g.pen(MAT.METAL, [60, 60, 60], sd); for (const e of [-1, 1]) F.box(c + e * 0.034 - 0.004, c + e * 0.034 + 0.004, y + e * 0.034 - 0.004, y + e * 0.034 + 0.004, 0.0605, 0.063);
          if (near) { g.pen(MAT.METAL, [118, 120, 118], sd); enter(F, c + k * 0.052, y - 0.02, 0.030, k > 0 ? near.s0 : near.s1, 0.0065); } run(c - 0.03 + 0.06 * A(), y - 0.055, 0.02, 0.2 + 0.4 * A(), z => rust(z.col, 0.4)); } }
      // cables tied to the pipe; each leaves it at a floor of its own
      const n = floor(A() * 3.4), to_ = i => s + k * (r + 0.005 + (i + 0.5) * 0.0112); for (let i = 0; i < n; i++) { const e = [0.0042, 0.0055, 0.0036][floor(A() * 3)], x = to_(i), tone = CABLE[floor(A() * CABLE.length)], pair = q.side[floor(A() * q.side.length)], to = k > 0 ? pair[1] : pair[0], z = i % 2 ? 0.010 : 0.018, top_ = e1 - 0.1 - 0.5 * A(), foot = to && !beside && to.y1 < top_ ? to.y0 + 0.35 + (to.y1 - to.y0 - 0.6) * A() : e0 + 0.3, P = [F.p(x, top_ + 0.05, -0.03), F.p(x, top_, z)]; let y = top_; while (y - 0.72 > foot) { y -= 0.36; P.push(F.p(x + k * 0.012 * (A() - 0.2), y, z + 0.012 * A())); y -= 0.36; P.push(F.p(x, y, z)); } P.push(F.p(x, foot, z)); if (foot === e0 + 0.3) P.push(F.p(x, foot - 0.05, -0.03)); g.pen(MAT.METAL, tone, sd); tube(g, P, e, 4); if (foot !== e0 + 0.3) enter(F, x, foot, z, k > 0 ? to.s0 : to.s1, e); }
      if (n) { g.pen(MAT.METAL, A() < 0.5 ? [36, 36, 38] : [206, 204, 196], sd); const x = to_(n - 0.4), loop = [[x, 0.004], [x, 0.026], ...[20, 80, 140, 200].map(v => [s + k * cos(v / 180 * PI) * (r + 0.002), d + sin(v / 180 * PI) * (r + 0.002)]), [s, 0.027], [x, 0.004]]; for (let y = e1 - 0.6; y > e0 + 0.6; y -= 0.85 + 0.4 * A()) { const dy = 0.012 * (A() - 0.5); tube(g, loop.map(([u, v], i) => F.p(u, y + dy * (i < 4 ? i : 7 - i), v)), 0.0021, 3); } }
      F.d0 -= l.f;
    }
  }

  // ---- cables from the roof: over its edge, over every ledge on the way, clipped to the wall where there is a wall
  if (hangs && list.length) for (let D = rng(seed * ROPES + round(L * 23)), i = 0, n = 1 + floor(D() * (china ? 3.6 : 1.4)); i < n; i++) {
    const q = list[floor(D() * list.length)], s = q.a + 0.07 + (q.b - q.a - 0.14) * D(), k = 1 + floor(D() * 2.3), half = 0.006 + k * 0.006, f = face(s - half - 0.02, s + half + 0.02), y1 = top(s); if (f === null || taken.some(([a, b]) => s + half + 0.02 > a && s - half - 0.02 < b)) continue; const pair = q.side[floor(D() * D() * q.side.length)], to = (D() < 0.5 ? pair[0] ?? pair[1] : pair[1] ?? pair[0]), foot = to.y1 - 0.25 - 0.5 * D() * (to.y1 - to.y0), prof = []; let from = y1 + 0.012, blocked = false;
    for (let y = y1 - 0.02; y > foot; y -= C) { const d = bare(s - half, s + half, y, y) - f; if (d > 5) { blocked = true; break; } if (d > 0.30) { from = y - C; prof.length = 0; } else if (d > 0.026) prof.push([y, d]); } if (blocked || from - foot < 1.6) continue; taken.push([s - half - 0.03, s + half + 0.03]); F.d0 += f;
    // clips where the wall is bare; between two of them the cable lies tight over what stands out
    const clips = []; for (let y = from - (from > y1 ? 0.5 : 0.25); y > foot + 0.3;) { if (!prof.some(p => abs(p[0] - y) < 0.12)) { clips.push(y); y -= 0.9 + 1.1 * D(); } else y -= 0.05; } clips.push(foot);
    for (let j = 0; j < k; j++) { const e = [0.0034, 0.0042, 0.0050][floor(D() * 3)], x = s + (j - (k - 1) / 2) * 0.012, tone = CABLE[floor(D() * CABLE.length)], P = from > y1 ? [[y1 - 0.05, -0.10], [y1 + e + 0.002, -0.03]] : [[from + 0.02, -0.03]], line = [[from > y1 ? y1 : from, e + 0.004], ...prof.map(p => [p[0], p[1] + e + 0.002]), ...clips.map(y => [y, e + 0.003, 1])].sort((a, b) => b[0] - a[0]); let part = [];
      const lay = () => { const hull = []; for (const p of part) { while (hull.length > 1) { const [a, b] = hull.slice(-2); if ((b[1] - a[1]) * (a[0] - p[0]) <= (p[1] - a[1]) * (a[0] - b[0])) hull.pop(); else break; } hull.push(p); } for (let m = 0; m < hull.length; m++) { if (m && hull[m - 1][0] - hull[m][0] > 0.4) { const u = hull[m - 1], v = hull[m]; for (const t of [0.3, 0.7]) P.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t + 0.010 * D(), (D() - 0.5) * 0.016]); } P.push(hull[m]); } };
      for (const p of line) { part.push(p); if (p[2]) { lay(); part = [p]; } } g.pen(MAT.METAL, tone, sd); tube(g, P.map(([y, d, o = 0]) => F.p(x + (o === 1 ? 0 : o), y, d)), e, 4); enter(F, x, foot, e + 0.003, to.s0 > s ? to.s0 : to.s1, e); }
    g.pen(MAT.METAL, [138, 136, 130], sd); for (const y of clips) F.box(s - half - 0.004, s + half + 0.004, y - 0.005, y + 0.005, 0, 0.0125, 'FLRTB');
    // what was left over, in a coil on a nail
    if (D() < 0.4 && clips.length > 2) { const y = clips[clips.length - 2] - 0.24, x = s, R0 = 0.085 + 0.03 * D(), e = 0.0042; if (bare(x - R0 - 0.02, x + R0 + 0.02, y - R0 - 0.02, y + R0 + 0.04) <= f + 0.012 && x - R0 > q.a && x + R0 < q.b) { g.pen(MAT.METAL, CABLE[floor(D() * 3)], sd); for (let t = 0; t < 3; t++) { const u = R0 * (0.94 + 0.10 * D()), cx = x + 0.010 * (D() - 0.5), dy = -0.006 * t * D(), turn = Array.from({ length: 17 }, (_, m) => F.p(cx + sin(m / 16 * 2 * PI) * u * 0.94, y + dy + cos(m / 16 * 2 * PI) * u, 0.008 + t * 0.0075 + 0.006 * (1 - cos(m / 16 * 2 * PI)))); tube(g, turn, e, 4); } g.pen(MAT.METAL, [96, 84, 74], sd); bar(g, F.p(x, y + R0 - 0.008, -0.01), F.p(x, y + R0 - 0.004, 0.045), 0.0035, 5); } }
    F.d0 -= f;
  }

  // ---- the plate, below a window
  if (shows) { const B = rng(seed * PLATE + round(L * 7)), text = WORDS[floor(B() * WORDS.length)], cap = 0.075 + 0.03 * B(), W = wide(text) * cap + 0.085, H = cap + 0.085, [ground, ink] = ENAMEL[floor(B() * ENAMEL.length)], pick = [...wins].sort((p, q) => p.y0 - q.y0 || p.s0 - q.s0), from = floor(B() * pick.length), dip = 0.38 + 0.22 * B(), side = B(); for (let i = 0; i < pick.length; i++) {
    const h = pick[(from + i) % pick.length], s = h.s0 + W / 2 + 0.02 + (h.s1 - h.s0 - W - 0.04) * side, y = h.y0 - dip - H, f = face(s - W / 2 - 0.02, s + W / 2 + 0.02); if (f === null || h.s1 - h.s0 < W || y < y0 + 0.2 || bare(s - W / 2 - 0.02, s + W / 2 + 0.02, y - 0.02, y + H + 0.02) > f + 0.008) continue; F.d0 += f; const a = s - W / 2, b = s + W / 2, m = 0.011, p = 0.007, d = 0.0125; // lies on four screws; whoever stands before it sees s grow to the left
    g.pen(MAT.METAL, ground, sd); F.box(a, b, y, y + H, 0.006, d); g.pen(MAT.METAL, ink, sd); for (const [e0, e1, y2, y3] of [[a + m, b - m, y + m, y + m + p], [a + m, b - m, y + H - m - p, y + H - m], [a + m, a + m + p, y + m + p, y + H - m - p], [b - m - p, b - m, y + m + p, y + H - m - p]]) F.front(e0, e1, y2, y3, d + 0.0016); let x = s + wide(text) * cap / 2; for (const c of text) { if (c === ' ') { x -= 0.36 * cap; continue; } const [adv, parts] = GLYPH[c]; for (const q of parts) g.quad(...q.map(([u, v]) => F.p(x - u * cap, y + H / 2 - cap / 2 + v * cap, d + 0.0016)), F.out); x -= (adv + 0.13) * cap; }
    g.pen(MAT.METAL, [86, 66, 52], sd); for (const u of [a + 0.024, b - 0.024]) for (const v of [y + 0.024, y + H - 0.024]) F.box(u - 0.005, u + 0.005, v - 0.005, v + 0.005, d, d + 0.0035); for (const u of [a + 0.03, b - 0.03]) if (B() < 0.8) run(u, y, 0.014 + 0.01 * B(), 0.15 + 0.4 * B(), z => rust(z.col, 0.35 + 0.3 * B())); F.d0 -= f; break; } }
}
const SALT = 570, ROPES = 333, PLATE = 185; // any numbers would do; with these the house that the film falls past at arm's length has a light pipe between the windows it passes, cables beside it and a plate under one of them
