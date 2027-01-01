// The top of the poplar the parrots sleep on by the Embarcadero, ../roost.js: an old stem with seven branches that storms have bent out level, stubs of others, and rising shoots with twigs of their own, some broken off; the younger ones carry the leaves (crown.js).
// Metres from ORIGIN, x east, y up, z south. No three.js in here: tools/smalltest.mjs builds it in Node.
import { rng, clamp, sat, mix, smooth, add, sub, mul, dot, len, norm, orth, rotAbout, noise } from '../util.js';
import { dice, seedAt } from '../shape.js';
import { Pile, curve, stick } from './grow.js';

export const ORIGIN = [2021.6, 24, 621.6];
// The living tree below it, one of the forest's own kind: where it stands, how high it and its leaves reach, how wide it is. Its looks follow from its place as with every tree that was planted by hand (regions/*/trees.js), so it is the same tree whoever plants it.
const X = 2022, Z = 621.5, number = seedAt(X, Z);
export const TREE = { id: 'poplar', x: X, z: Z, ground: 3.5, H: 19.5, R: 1.75, number, seed: dice(number + 1, 3) };
const P = list => list.map(([x, y, z]) => [x - ORIGIN[0], y - ORIGIN[1], z - ORIGIN[2]]);
// Every branch: places it goes through, its radius in millimetres by the share of its length. The first is the stem; the second carries the hero.
const PLAN = [
  { name: 'stem', at: [[2022.00, 20.3, 621.50], [2022.03, 21.6, 621.47], [2021.98, 22.8, 621.43], [2022.02, 23.8, 621.49], [2022.06, 24.8, 621.56], [2022.02, 25.55, 621.60], [2022.05, 26.05, 621.66], [2022.09, 26.32, 621.69]], r: [[0, 62], [0.3, 47], [0.55, 36], [0.72, 27], [0.86, 17], [1, 9.5]], tip: 'break' },
  { name: 'hero', at: [[2022.02, 23.70, 621.48], [2021.88, 23.95, 621.36], [2021.66, 24.21, 621.29], [2021.47, 24.375, 621.42], [2021.365, 24.455, 621.65], [2021.30, 24.488, 621.90], [2021.225, 24.503, 622.17], [2021.13, 24.520, 622.45], [2021.00, 24.565, 622.75], [2020.91, 24.66, 622.98], [2020.87, 24.80, 623.14]], r: [[0, 22], [0.12, 17.5], [0.3, 13], [0.45, 10.4], [0.55, 9.6], [0.68, 8.7], [0.8, 6.8], [0.92, 4.2], [1, 2.4]] },
  { name: 'south', at: [[2022.04, 24.32, 621.53], [2022.15, 24.60, 621.78], [2022.20, 24.79, 622.12], [2022.16, 24.885, 622.50], [2022.06, 24.925, 622.90], [2021.95, 24.965, 623.25], [2021.90, 25.08, 623.52]], r: [[0, 17], [0.2, 13], [0.45, 10], [0.7, 8.4], [0.88, 5.6], [1, 2.6]] },
  { name: 'north', at: [[2022.02, 24.05, 621.50], [2021.98, 24.40, 621.22], [2021.90, 24.655, 620.86], [2021.86, 24.775, 620.46], [2021.90, 24.83, 620.05], [2021.98, 24.87, 619.70], [2022.05, 24.99, 619.44]], r: [[0, 18], [0.2, 13.5], [0.45, 10.2], [0.7, 8.2], [0.88, 5.4], [1, 2.5]] },
  { name: 'below', at: [[2021.98, 22.90, 621.43], [2021.73, 23.24, 621.62], [2021.56, 23.43, 621.95], [2021.47, 23.515, 622.35], [2021.45, 23.555, 622.75], [2021.50, 23.63, 623.10], [2021.57, 23.77, 623.36]], r: [[0, 19], [0.2, 14], [0.45, 11], [0.7, 8.8], [0.88, 5.6], [1, 2.6]] },
  { name: 'high', at: [[2022.05, 25.06, 621.57], [2022.15, 25.34, 621.36], [2022.22, 25.51, 621.05], [2022.20, 25.575, 620.72], [2022.12, 25.61, 620.40], [2022.00, 25.70, 620.10]], r: [[0, 12.5], [0.25, 10], [0.55, 8.4], [0.8, 6], [1, 2.4]], tip: 'break' },
  { name: 'east', at: [[2022.01, 23.55, 621.47], [2022.34, 23.93, 621.44], [2022.62, 24.145, 621.28], [2022.80, 24.245, 620.97], [2022.88, 24.285, 620.62], [2022.90, 24.32, 620.28], [2022.86, 24.41, 619.98]], r: [[0, 18], [0.25, 13], [0.5, 10.2], [0.75, 8], [0.9, 5], [1, 2.6]] },
  { name: 'back', at: [[2022.00, 23.28, 621.45], [2022.29, 23.64, 621.74], [2022.50, 23.855, 622.05], [2022.59, 23.95, 622.42], [2022.57, 24.00, 622.80], [2022.50, 24.09, 623.15], [2022.42, 24.22, 623.40]], r: [[0, 18.5], [0.25, 13.5], [0.5, 10.4], [0.75, 8.2], [0.9, 5], [1, 2.5]] },
];
const line = (list, x) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] < x) i++; const [a, p] = list[i], [b, q] = list[i + 1], t = sat((x - a) / (b - a)); return mix(p, q, t); };
export const BOUGHS = PLAN.map((b, i) => { const c = curve(P(b.at), [0, 1, 0], 0.004); return { ...b, i, c, r: s => line(b.r, s / c.L) * 0.001 }; });
// How a held stick bends: 0 where it is held, 1 at its tip
export const bend = (b, s) => { const x = sat(s / b.c.L); return x * x * (3 - x) / 2; };
// Where birds sit. s: ten times the number of the branch and the metres along it. faces: compass heading in which the bird looks. The first is the hero's, the second its mate's.
const nearest = (b, z) => { let best = 9, s = 0; for (let x = b.c.L * 0.25; x < b.c.L; x += 0.002) { const d = Math.abs(b.c.at(x).p[2] + ORIGIN[2] - z); if (d < best) { best = d; s = x; } } return s; };
const SIT = [[1, 621.90, 292], [1, 622.158, 286], [3, 620.52, 268], [3, 620.33, 275], [2, 622.36, 262], [2, 622.55, 270], [2, 622.76, 281], [4, 622.24, 280], [4, 622.46, 270], [5, 620.92, 258], [5, 620.74, 266], [6, 620.86, 262], [6, 620.66, 90], [7, 622.34, 285], [7, 622.55, 96], [3, 620.12, 262]];
export const SEATS = SIT.map(([k, z, faces]) => ({ on: k, s: 10 * k + nearest(BOUGHS[k], z), faces }));
export const at = s => { const k = Math.min(BOUGHS.length - 1, Math.max(0, Math.floor(s / 10))), b = BOUGHS[k], d = s - 10 * k, f = b.c.at(d), r = b.r(d) * swell(b, d); return { bough: b, d, at: add(f.p, f.A, r), axis: f.p, along: f.T, up: f.A, radius: r, bend: bend(b, d) }; };

// ---- Knots, spurs, shoots and twigs ------------------------------------------------------------------------------------------------------------------------------------------
// Where a branch swells: at every knot, but not where somebody sits
const KNOTS = BOUGHS.map(b => { const q = rng(900 + b.i * 13), out = [], seats = SEATS.filter(s => s.on === b.i).map(s => s.s - 10 * b.i); for (let s = b.i ? 0.12 : 0.9, n = 0; s < b.c.L - 0.03; s += q.r(0.045, 0.12) * (b.i ? 1 : 1.7), n++) { const near = Math.min(9, ...seats.map(x => Math.abs(x - s))); if (near < 0.055) continue; const x = q(), kind = b.i === 0 ? (x < 0.35 ? 'stub' : x < 0.65 ? 'spur' : 'scar') : x < 0.56 ? 'spur' : x < 0.74 ? 'stub' : 'scar'; out.push({ s, kind, angle: n * 2.4 + q.s(0.7), size: q(), seed: 1000 + b.i * 100 + n, near }); } return out; });
export const swell = (b, s) => { let k = 1; for (const n of KNOTS[b.i]) { const d = s - n.s; if (d > -0.05 && d < 0.05) k += (0.05 + 0.11 * n.size) * Math.exp(-((d / (0.006 + b.r(n.s) * 0.55)) ** 2)); } return k; };

// A thinner limb that goes on to the north where the hero's branch turns off to the south; it moves with that branch.
const FORK = curve(P([[2021.60, 24.265, 621.30], [2021.50, 24.40, 621.18], [2021.41, 24.555, 620.98], [2021.30, 24.69, 620.70], [2021.17, 24.81, 620.42], [2021.08, 24.96, 620.18], [2021.03, 25.16, 620.02]]), [0, 1, 0], 0.004), FORK_R = [[0, 10.6], [0.12, 9.2], [0.45, 7.0], [0.8, 4.4], [1, 2.2]];

// ---- What has to stay free: room for a sleeping parrot on every seat, for a lens that comes to the hero from the west, and for its landing from above and behind; the same for the seat on the other side of the tree that looks to the east. Lines with a radius, in metres.
let room = null; export const free = () => room ??= [...SEATS.flatMap(s => { const a = at(s.s).axis, f = s.faces * Math.PI / 180, back = [-Math.sin(f), 0, Math.cos(f)]; return [[add(a, [0, 1, 0], 0.05), add(a, [0, 1, 0], 0.19), 0.085], [add(a, back, 0.03), add(add(a, back, 0.11), [0, 1, 0], -0.15), 0.045]]; }), ...[[[2013.5, 24.56, 622], [2021.05, 24.56, 622], 0.26], ...LANDING.slice(1).map((q, i) => [LANDING[i], q, 0.23]), [[2023.22, 24.48, 620.72], [2027, 24.98, 620.15], 0.26], ...LANDING_EAST.slice(1).map((q, i) => [LANDING_EAST[i], q, 0.23])].map(([a, b, r]) => [...P([a, b]), r])];
// The way the hero comes in on, down from the south-east: nothing stands within 23 cm of it but the branch it lands on
export const LANDING = [[2023.6, 26.35, 625.4], [2022.5, 25.75, 623.95], [2021.75, 25.28, 622.85], [2021.40, 24.86, 622.12]];
// The same way turned half round: down from the north-west to the seat on branch 6 that looks to the east
export const LANDING_EAST = [[2020.70, 26.18, 617.16], [2021.80, 25.58, 618.61], [2022.55, 25.11, 619.71], [2022.90, 24.69, 620.44]];
const away = (p, [a, b, r]) => { const d = sub(b, a), t = sat(dot(sub(p, a), d) / Math.max(1e-9, dot(d, d))); return len(sub(p, add(a, d, t))) - r; };
export const clears = (pts, r) => pts.every(p => free().every(q => away(p, q) > r));

// Shoots: long thin twigs, one every hand's breadth, to the left and to the right in turn, all of them turning upwards, each with a few twigs of its own. b: { c, r(s), from: where the first one stands, seats, busy(points): something else is there, short: how much shorter they are at the end of the branch }
function shoots(b, seed) {
  const q = rng(seed), out = []; for (let s = b.from, n = 0; s < b.c.L - 0.05; s += q.r(0.055, 0.15) * (b.wide ?? 1), n++) for (let go = 0; go < 7; go++) {
    if (b.seats?.some(x => Math.abs(x - s) < 0.075)) break; const f = b.c.at(s), side = (n + go) % 2 ? 1 : -1, o = norm(add(mul(f.B, side), f.A, q.r(-0.35, 1.1))), long = q.r(0.10, 0.52) * (1 - (b.short ?? 0.40) * s / b.c.L) * (go > 3 ? 0.5 : 1), m = Math.max(3, Math.round(long / 0.035)), up = q.r(0.035, 0.11), pts = [f.p, add(f.p, norm(add(o, f.T, 0.6)), b.r(s) * 1.4)]; let d = norm(add(o, f.T, q.r(0.5, 1.1))), p = pts[1];
    for (let i = 0; i < m; i++) { d = norm(add(add(d, rotAbout(orth(d), d, q() * 6.28), 0.15), [0, 1, 0], up)); p = add(p, d, long / m); pts.push(p); } if (!clears(pts.slice(1), 0.006) || b.busy?.(pts)) continue;
    const c = curve(pts, f.T, 0.004), r0 = Math.min(b.r(s) * 0.55, q.r(0.0021, 0.0034) * (0.75 + 0.9 * long)), kids = [], ph = q(), broken = q() < 0.45;
    for (let x = q.r(0.05, 0.10), k = 0; x < c.L - 0.03; x += q.r(0.04, 0.12), k++) { const g = c.at(x), a = k * 2.5 + q.r(-0.6, 0.6), v = add(mul(g.A, Math.cos(a)), g.B, Math.sin(a)), l = q.r(0.012, 0.15) * (1 - 0.5 * x / c.L); let e = norm(add(v, g.T, q.r(0.6, 1.3))), w = add(g.p, e, r0 * 0.4); const P2 = [g.p, w], z = Math.max(2, Math.round(l / 0.03)); for (let i = 0; i < z; i++) { e = norm(add(add(e, rotAbout(orth(e), e, q() * 6.28), 0.18), [0, 1, 0], up)); w = add(w, e, l / z); P2.push(w); } if (clears(P2, 0.004) && !b.busy?.(P2)) kids.push({ x, c: curve(P2, g.T, 0.004), seed: q() * 1000 }); }
    out.push({ s, c, r0, ph, kids, broken, long }); break;
  } return out;
}

// ---- Where a branch leaves the stem ----------------------------------------------------------------------------------------------------------------------------------
// Wood flows from one into the other: both skins are laid onto one surface that rounds off the corner, and each dives under the other where the other is nearer.
const skinOf = (b, p, s) => { for (let i = 0; i < 8; i++) { const f = b.c.at(s), k = dot(sub(p, f.p), f.T), t = clamp(s + k, 0, b.c.L); if (Math.abs(t - s) < 2e-5) break; s = t; } const v = sub(p, b.c.at(s).p), l = len(v) || 1e-9; return { d: l - b.R(s), n: mul(v, 1 / l), s }; };
function weld(M, own, [from, to], reach, other, guess, K) { // the corners from..to of M belong to `own`, whose place along it stands in S; reach: from where to where along it
  for (let i = from; i < to; i++) {
    const s = M.S[i * 4 + 2] - own.offset; if (s < reach[0] || s > reach[1]) continue; let p = M.P.slice(i * 3, i * 3 + 3), n = null, gap = 1;
    for (let k = 0; k < 3; k++) { const a = skinOf(own, p, s), b = skinOf(other, p, guess); if (b.d > K * 1.2 || b.d < -K * 0.6) break; const h = Math.max(K - Math.abs(a.d - b.d), 0) / K, F = Math.min(a.d, b.d) - h * h * K / 4, w = a.d < b.d ? 1 - h / 2 : h / 2, g = norm(add(mul(a.n, w), b.n, 1 - w)); p = add(p, g, -F - Math.max(0, a.d - b.d) * 0.6); n = g; gap = Math.abs(a.d - b.d); }
    if (!n) continue; for (let k = 0; k < 3; k++) { M.P[i * 3 + k] = p[k]; M.N[i * 3 + k] = n[k]; } M.K[i * 4 + 1] *= 1 - 0.5 * Math.exp(-gap / 0.0035);
  }
}

// All limbs, with the thinner one that goes on to the north: i: number of the branch, c: its way, R(s): its thickness, own(s): how it moves there (see top below), and the shoots that stand on it. Worked out once: the wood and the leaves (crown.js) hang on the same.
let all = null; export function limbs() {
  if (all) return all;
  const L = BOUGHS.map(b => ({ i: b.i, c: b.c, r: b.r, offset: b.i * 4.5, R: s => b.r(s) * swell(b, s) * (b.i ? 1 + 0.22 * Math.exp(-s / (b.r(0) * 2.2)) : 1), own: s => [b.i ? bend(b, s) : 0, 0, 0, b.i], seats: SEATS.filter(s => s.on === b.i).map(s => s.s - 10 * b.i), from: b.i ? b.c.L * 0.20 : 2.75, wide: b.i ? 1 : 2.2, tip: b.tip, knots: KNOTS[b.i], at: b.i ? 0.02 : 0 })), root = skinOf(L[1], FORK.at(0).p, 0.7).s, share = bend(BOUGHS[1], root);
  L.push({ i: 1, c: FORK, r: s => line(FORK_R, s / FORK.L) * 0.001, offset: 36.5, R: s => line(FORK_R, s / FORK.L) * 0.001 * (1 + 0.25 * Math.exp(-s / 0.02)), own: s => [share + 0.30 * sat(s / FORK.L) ** 2, 0, 0, 1], from: 0.14, wide: 1, knots: [], at: 0.004, fork: true, root });
  for (const b of L) b.shoots = held(b, [...shoots(b, 7000 + (b.fork ? 9 : b.i) * 37), ...soft(shoots({ ...b, from: b.i ? b.from * 0.6 : 2.60, wide: b.i ? 0.62 : 0.9 }, 7500 + (b.fork ? 9 : b.i) * 41))]);
  return all = L;
}
const soft = list => list.map(n => ({ ...n, soft: true, broken: false })), held = (b, list) => { for (const n of list) { n.foot = b.own(n.s).slice(); n.foot[2] = n.ph; n.k = (n.long / 0.4) ** 1.3; n.own = x => n.k * sat(x / n.c.L) ** 2; for (const t of n.kids) t.own = x => n.own(t.x) + 0.35 * (t.c.L / 0.12) * sat(x / t.c.L) ** 2; } return list; };
// Room for the rest of the flock: pairs a hand's breadth apart on every branch that is thick and level enough, wherever no twig is in the way. The wood is as it is; only the leaves make room for them.
const roomy = (k, s) => { const b = BOUGHS[k], f = b.c.at(s), r = b.r(s); if (r < 0.0045 || r > 0.017 || Math.abs(f.T[1]) > 0.50 || s < 0.25) return false; const a = add(f.p, [0, 1, 0], 0.045), z = add(f.p, [0, 1, 0], 0.17); if (SEATS.some(q => len(sub(at(q.s).axis, f.p)) < 0.105)) return false; if (way0.some(q => away(add(f.p, [0, 1, 0], 0.09), q) < 0.06)) return false; for (const l of limbs()) for (const n of l.shoots) { if (len(sub(n.c.at(0).p, f.p)) > n.c.L + 0.5) continue; for (const c of [n.c, ...n.kids.map(t => t.c)]) for (let x = 0; x <= c.L; x += 0.02) if (away(c.at(x).p, [a, z, 0.042]) < 0) return false; } for (const o of BOUGHS) if (o !== b) for (let x = 0; x <= o.c.L; x += 0.03) if (away(o.c.at(x).p, [a, z, 0.05]) < 0) return false; return true; };
const way0 = [[[2013.5, 24.56, 622], [2021.05, 24.56, 622], 0.26], ...LANDING.slice(1).map((q, i) => [LANDING[i], q, 0.23])].map(([a, b, r]) => [...P([a, b]), r]);
export const MORE = (() => { const q = rng(5151), out = []; for (let k = 1; k < BOUGHS.length; k++) { let last = -1; for (let s = 0.25; s < BOUGHS[k].c.L - 0.12; s += 0.01) { if (s - last < 0.10 || out.some(o => o.on !== k && len(sub(at(o.s).axis, BOUGHS[k].c.at(s).p)) < 0.13) || !roomy(k, s)) continue; const T = BOUGHS[k].c.at(s).T, h = Math.atan2(T[0], -T[2]) * 57.29578, side = q() < 0.72 ? 1 : -1, w = [h + 90, h - 90].map(x => ((x % 360) + 360) % 360).sort((a, b) => Math.abs(((a - 275 + 540) % 360) - 180) - Math.abs(((b - 275 + 540) % 360) - 180)); out.push({ on: k, s: 10 * k + s, faces: Math.round(w[side > 0 ? 0 : 1] + q.s(14) + 360) % 360 }); last = s; } } return out; })();
// What the lens wants to see behind the hero while it comes in from the west: the clock tower and the lights on the bridge. Twigs and leaves stand round this window like a frame. From each place: headings and heights in degrees, and how many of a hundred shoots stay in it.
const LENS = [[[2014.3, 24.35, 622], [76, 90, -0.5, 8], 14], [[2014.3, 24.35, 622], [95.6, 99.2, 0.2, 7.5], 5], [[2016.3, 24.42, 622], [95.6, 99.3, 0.2, 8], 5], [[2018.3, 24.5, 622], [73, 95.5, -2, 10], 6], [[2018.3, 24.5, 622], [95.5, 99.5, 0.2, 9], 5], [[2020.3, 24.56, 622], [66, 100, -5, 15], 0], [[2020.95, 24.57, 621.98], [62, 104, -8, 20], 0]].map(([p, w, k]) => [sub(p, ORIGIN), w, k / 100]);
export const inWindow = (p, chance) => LENS.some(([e, [a, b, c, d], keep]) => { const v = sub(p, e), h = Math.atan2(v[0], -v[2]) * 57.29578, up = Math.atan2(v[1], Math.hypot(v[0], v[2])) * 57.29578; return v[0] > 0.02 && h > a && h < b && up > c && up < d && chance >= keep; });
// The flock sits among the leaves, not in them
const birds = MORE.map(m => at(m.s).axis); export const sits = p => birds.some(b => { const y = Math.min(0.17, Math.max(0.03, p[1] - b[1])); return Math.hypot(p[0] - b[0], p[1] - b[1] - y, p[2] - b[2]) < 0.055; });
// The crown as it stands: the limbs without the twigs that would be bare in that window, and with the rest of the leafy shoots, grown now that it is settled where the flock sits. Most of them stand on the stem and towards the ends of the branches.
let whole = null; export function crowned() {
  if (whole) return whole; const bare = n => { let k = 0; for (let i = 1; i <= 6; i++) if (inWindow(n.c.at(n.c.L * i / 6).p, n.ph)) k++; return k > 2; }, busy = pts => pts.some(sits);
  return whole = limbs().map(b => ({ ...b, shoots: [...b.shoots, ...held(b, soft([...shoots({ ...b, busy, short: 0.05, from: b.i ? b.c.L * 0.30 : 1.75, wide: b.i ? 0.50 : 0.42 }, 8100 + (b.fork ? 9 : b.i) * 43), ...(b.i ? shoots({ ...b, busy, short: -0.10, from: b.c.L * 0.62, wide: 0.55 }, 8600 + (b.fork ? 9 : b.i) * 47) : [])]))].filter(n => !bare(n)) }));
}
// fine: 2 for the lens, 1 from three metres on, 0 for a distance where a twig is a stroke. W: share of the branch's bend, of the twig's own, its phase, number of the branch
export function top(fine = 2) {
  const wood = new Pile('P', 'N', 'S', 'W', 'K', 'L'), hero = SEATS[0].s - 10; let part = 40;
  const lumps = (o, k = 1) => (s, a) => 1 + k * 0.05 * noise(s * 13 + o, Math.cos(a) * 0.9, Math.sin(a) * 0.9 + 3) + k * 0.028 * noise(s * 49 + o, Math.cos(a) * 1.9 + 7, Math.sin(a) * 1.9);
  // the scars of every spring stand round a twig like rings
  const rings = (L, seed) => { const q = rng(Math.round(seed * 7) + 3), at = []; for (let x = q.r(0.02, 0.07); x < L; x += q.r(0.03, 0.11)) at.push([x, q.r(0.12, 0.34)]); return x => { let k = 1; for (const [y, h] of at) { const d = (x - y) / 0.0022; if (d > -3 && d < 3) k += h * Math.exp(-d * d); } return k; }; };
  // soft: this year's, smooth, and so thin among its leaves that fewer corners do
  const twig = (c, r0, foot, seed, own, { broken = false, R = 0, rough = 1, soft = false } = {}) => { const here = part, ring = fine > 1 && !soft ? rings(c.L, seed) : () => 1; part += c.L + 0.07; stick(wood, c, { r: x => mix(r0, r0 * (broken ? 0.62 : 0.34), sat(x / c.L)) * (1 + 0.9 * Math.exp(-Math.max(0, x - R) / (r0 * 1.6))) * ring(x), from: R * 0.35, step: [0.14, soft ? 0.045 : 0.032, soft ? 0.010 : 0.0045][fine], sides: [3, soft ? 4 : 5, soft ? 7 : r0 > 0.0022 ? 14 : 9][fine], sway: x => [foot[0], own(x), foot[2], foot[3]], offset: here, bump: fine > 1 && !soft ? lumps(here, 0.8 * rough) : null, tip: fine > 1 && broken ? 'break' : 'point', age: () => soft ? 1 : 0 }); };
  const L = crowned(), h = L[1], root = L.at(-1).root, spans = [];
  for (const b of L) {
    const start = wood.n, shape = { r: b.R, sway: b.own, bump: fine ? lumps(b.offset * 1.55) : null, offset: b.offset, age: () => 0 };
    if (fine > 1 && b === h) { const a = Math.max(0.1, hero - 0.62), z = Math.min(b.c.L - 0.05, hero + 0.62); let last = stick(wood, b.c, { ...shape, from: b.at, to: a, step: 0.006, sides: 48, tip: 'none' }); last = stick(wood, b.c, { ...shape, from: a, to: z, step: 0.0026, sides: 48, first: last, tip: 'none' }); stick(wood, b.c, { ...shape, from: z, step: 0.005, sides: 48, first: last, tip: 'point' }); }
    else stick(wood, b.c, { ...shape, from: b.at, step: [0.14, 0.035, 0.007][fine], sides: [5, 10, b.i ? 26 : 40][fine], tip: fine > 1 ? b.tip ?? 'point' : 'point' });
    spans.push([start, wood.n]);
  }
  if (fine) L.forEach((b, k) => { if (!k) return; const stem = b.fork ? h : L[0], own = spans[k], its = spans[b.fork ? 1 : 0], K = b.R(0) * (b.fork ? 0.8 : 1.0), s = skinOf(stem, b.c.at(0).p, b.fork ? root : clamp(b.c.at(0).p[1] + ORIGIN[1] - 20.3, 0, stem.c.L)).s; weld(wood, b, own, [0, b.R(0) * 9], stem, s, K); weld(wood, stem, its, [s - 0.16, s + 0.16], b, 0.03, K); });
  if (!fine) return { wood };
  for (const b of L) {
    for (const n of b.knots) {
      if (n.kind === 'scar') continue; const q = rng(n.seed), f = b.c.at(n.s), R = b.r(n.s); let angle = n.angle; if (n.near < 0.16) angle = Math.PI + 0.9 * Math.sin(n.angle); // below where birds sit close by
      const o = add(mul(f.A, Math.cos(angle)), f.B, Math.sin(angle)), T0 = norm(add(add(o, f.T, 0.75), [0, 1, 0], b.i ? 0.10 : 0.5)), long = n.kind === 'spur' ? q.r(0.008, 0.035) : q.r(0.015, 0.09) * (b.i ? 1 : 2.2), r0 = Math.min(R * 0.62, n.kind === 'spur' ? q.r(0.0020, 0.0032) : q.r(0.0028, 0.0060) * (b.i ? 1 : 1.6)), pts = [f.p, add(f.p, T0, R * 1.5)], m = Math.max(2, Math.round(long / 0.03)); let d = T0, p = pts[1];
      for (let i = 0; i < m; i++) { d = norm(add(add(d, rotAbout(orth(d), d, q() * 6), 0.10), [0, 1, 0], 0.10)); p = add(p, d, long / m); pts.push(p); }
      if (fine < 2 && long < 0.03) continue; const c = curve(pts, f.T, 0.003), foot = b.own(n.s), here = part, spur = n.kind === 'spur'; part += c.L + 0.07; const ring = x => spur ? 1 + 0.16 * Math.max(0, Math.sin(x * 2100 + n.seed)) ** 3 + 0.35 * smooth(c.L - 0.006, c.L, x) : 1;
      stick(wood, c, { r: x => mix(r0, spur ? r0 * 0.5 : r0 * 0.86, sat(x / c.L)) * (1 + 0.8 * Math.exp(-Math.max(0, x - R) / (r0 * 1.5))) * ring(x), from: R * 0.35, step: fine > 1 ? (spur ? 0.0014 : 0.004) : 0.03, sides: fine > 1 ? (spur ? 10 : 16) : 5, sway: () => [foot[0], 0, 0, b.i], offset: here, bump: fine > 1 ? lumps(here, 0.8) : null, tip: fine > 1 && !spur ? 'break' : 'point', age: () => 0 });
    }
    for (const n of b.shoots) { twig(n.c, n.r0, n.foot, n.ph * 999, n.own, { broken: n.broken, R: b.r(n.s), soft: n.soft }); for (const t of n.kids) twig(t.c, n.r0 * 0.62, n.foot, t.seed, t.own, { broken: !n.soft && t.seed % 1 < 0.3, R: n.r0 * 0.7, rough: 0.6, soft: n.soft }); }
  }
  return { wood };
}
