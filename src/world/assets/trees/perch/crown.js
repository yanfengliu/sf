// The leaves of the poplar the parrots sleep on, ../roost.js: where each one hangs on the twigs of poplar.js, how large it is and how it is bent. The card draws a leaf from these numbers (poplarleaf.js).
// No three.js in here: tools/smalltest.mjs hangs them up in Node.
import { rng, sat, mix, smooth, add, sub, mul, dot, cross, len, norm } from '../util.js';
import { MORE, ORIGIN, at, clears, limbs } from './poplar.js';

export const PER = 20; // numbers of a leaf: where its stalk leaves the twig, chance number | way of the stalk, its length | upper side of the blade, how far it hangs (0 along the stalk, 1 straight down) | length of the blade, its width as a share of that, bend, age (0 full grown, 1 just unfolded) | how the twig moves there (poplar.js)
// What the lens wants to see behind the hero while it comes in from the west: the clock tower and the lights on the bridge. Leaves stand round this window like a frame. From each place: headings and heights in degrees, and how many of a hundred leaves stay in it.
const LENS = [[[2014.3, 24.35, 622], [76, 90, -0.5, 8], 45], [[2018.3, 24.5, 622], [73, 95, -2, 10], 12], [[2020.3, 24.56, 622], [66, 100, -5, 15], 0], [[2020.95, 24.57, 621.98], [62, 104, -8, 20], 0]].map(([p, w, k]) => [sub(p, ORIGIN), w, k / 100]);
const inWindow = (p, chance) => LENS.some(([e, [a, b, c, d], keep]) => { const v = sub(p, e), h = Math.atan2(v[0], -v[2]) * 57.29578, up = Math.atan2(v[1], Math.hypot(v[0], v[2])) * 57.29578; return v[0] > 0.02 && h > a && h < b && up > c && up < d && chance >= keep; });

// The flock sits among the leaves, not in them
const birds = MORE.map(m => at(m.s).axis), sits = p => birds.some(b => { const y = Math.min(0.17, Math.max(0.03, p[1] - b[1])); return Math.hypot(p[0] - b[0], p[1] - b[1] - y, p[2] - b[2]) < 0.055; });
let all = null;
// -> { rows, n, ball: [middle, radius] }
export function crown() {
  if (all) return all; const q = rng(8123), rows = [];
  const hang = (p, round, T, foot, own, size, age) => { // round: away from the twig, T: the twig's own way
    const out = norm(add(add(mul(round, 0.9), T, q.r(0.25, 0.9)), [0, 1, 0], q.r(-0.1, 0.35))), L = size * q.r(0.82, 1.14), stalk = L * q.r(0.60, 0.95) * (1 - 0.5 * age), sag = sat(q.r(0.30, 0.86) - 0.35 * age), way = norm(add(mul(out, 1 - sag), [0, -1, 0], sag)), end = add(p, add(mul(out, 0.55), way, 0.45), stalk), mid = add(end, way, L * 0.45); let up = norm(add(add(mul(round, 0.45), [0, 1, 0], 0.7), [q.s(1), q.s(1), q.s(1)], 0.62));
    const chance = q(); up = norm(add(up, way, -dot(up, way))); const bend = q.s(0.55) + 0.25, wide = q.r(0.92, 1.12) * (1 - 0.25 * age), seed = q(); const all3 = [end, mid, add(end, way, L)]; if (!clears(all3, 0.014) || inWindow(mid, chance) || all3.some(sits)) return;
    rows.push([...p, seed, ...out, stalk, ...up, sag, L, wide, bend, age, foot[0], own, foot[2], foot[3]]);
  };
  const along = (c, r, foot, own, from, size, gap, tip) => { let a = q() * 6.28; for (let x = from; x < c.L; x += q.r(gap * 0.72, gap * 1.3)) { a += 2.4 + q.s(0.4); const f = c.at(x), o = add(mul(f.A, Math.cos(a)), f.B, Math.sin(a)), t = x / c.L; hang(add(f.p, o, r(x)), o, f.T, foot, own(x), size * mix(1.08, 0.82, t * t), tip * smooth(0.86, 1, t) * q.r(0.4, 1)); } const f = c.at(c.L), o = add(mul(f.A, Math.cos(a + 2.4)), f.B, Math.sin(a + 2.4)); hang(f.p, norm(add(f.T, o, 0.5)), f.T, foot, own(c.L), size * 0.72, tip * 0.8); };
  for (const b of limbs()) {
    for (const n of b.shoots) { const thin = x => n.r0 * mix(1, 0.4, x / n.c.L), size = n.soft ? 0.060 : 0.050; if (!n.broken) along(n.c, thin, n.foot, n.own, n.c.L * (n.soft ? 0.16 : 0.40), size, 0.026, 1); for (const t of n.kids) if (n.soft || t.seed % 1 >= 0.3) along(t.c, () => n.r0 * 0.4, n.foot, t.own, Math.min(0.02, t.c.L * 0.3), size * 0.88, 0.022, 0.6); }
    // the short spurs on old wood carry a small bunch each
    for (const n of b.knots) { if (n.kind !== 'spur' || n.near < 0.16) continue; const f = b.c.at(n.s), o = add(mul(f.A, Math.cos(n.angle)), f.B, Math.sin(n.angle)), R = b.r(n.s) + 0.012, foot = b.own(n.s), m = 2 + q.i(4); for (let i = 0; i < m; i++) { const a = i * 2.4 + q.s(0.5), s = norm(add(o, add(mul(f.T, Math.cos(a)), cross(o, f.T), Math.sin(a)), 0.9)); hang(add(f.p, o, R), s, o, [foot[0], 0, n.size, b.i], 0, 0.048, 0); } }
  }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const r of rows) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], r[k]); hi[k] = Math.max(hi[k], r[k]); } return all = { rows: new Float32Array(rows.flat()), n: rows.length, ball: [lo.map((x, k) => (x + hi[k]) / 2), len(sub(hi, lo)) / 2 + 0.15] };
}
// The three meshes of a leaf, from near to far. Corners: across the blade -1 to 1 (or round the stalk, 0 to 1), along 0 to 1, 0 blade or 1 stalk. In the second the stalk is a flat strip, the third has none.
const grid = (us, vs, sort, G, I) => { const b = G.length / 3; for (const v of vs) for (const u of us) G.push(u, v, sort); const w = us.length; for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < w; i++) { const a = b + j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } };
export function meshes() {
  const make = f => { const G = [], I = []; f(G, I); return { G: new Float32Array(G), I: new Uint16Array(I) }; };
  return [make((G, I) => { grid([-1, -0.72, -0.36, 0, 0.36, 0.72, 1], [0, 0.035, 0.085, 0.15, 0.23, 0.33, 0.45, 0.58, 0.71, 0.83, 0.93, 1], 0, G, I); grid([0, 0.2, 0.4, 0.6, 0.8, 1], [0, 0.25, 0.5, 0.75, 1], 1, G, I); }), make((G, I) => { grid([-1, 0, 1], [0, 0.10, 0.28, 0.50, 0.75, 1], 0, G, I); grid([0, 0.5], [0, 0.5, 1], 1, G, I); }), make((G, I) => { G.push(0, 0, 0, 1, 0.28, 0, 0, 1, 0, -1, 0.28, 0); I.push(0, 1, 2, 0, 2, 3); })];
}
