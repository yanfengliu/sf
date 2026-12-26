// The two stairwells at the south portal of the Stockton Street Tunnel: from the walk in the tunnel over two turns up to railed openings in the sidewalk of Bush Street. Where they run and how high: tunnel-plan.js.
// Railing, rims and the lit passage under the sidewalk after a photograph of 2013 (Commons, 8585180814), the upper flights from laser points of 2023; what lies below the street is a guess.
// Everything is told in u (metres out of the tunnel), t (metres from the middle of the arch outwards) and y (over the sea); side turns t to the west or the east.
import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { CURB, FOOT, FRAME, LAND, LOW, RUN, STAIRS, TURN, UP, WALK } from './tunnel-plan.js';

const { abs, exp, hypot, max, min, round } = Math, WALLS = 0xaaa290, STEP = 0x78726a, RIM = 0x6f8781, WORN = 0x8f8a7c, STEEL = 0x4a5b58, YELLOW = 0xb58a2c, HOUSING = 0xb9b6ab;
const TOP = WALK + CURB.high, HEADER = 36.6, LOWER = 34.1, DOOR = 31.86; // ceilings: behind the opening, over the turn, behind the door in the tunnel's wall
const [N0, N1] = RUN.upper, [S0, S1] = RUN.lower;

function well(ctx, G, D, W, s, near) {
  const e = s.side, at = (u, t, y) => [-e * t, y, u], world = (u, t, y) => G.place(...at(u, t, y)), wall = u => s.wall[0] + (s.wall[1] - s.wall[0]) * (u - S1) / (S0 - S1), slope = s.cover + 0.475;
  // How much of the sky a place sees: much under the opening, little under the sidewalk, almost nothing below; the lamps do the rest.
  const light = (u, t, y) => { const open = 1 - 0.6 * min(1, max(0, (TOP - y) / 3.1)) ** 0.8; return max(0.07, t <= s.end + 0.01 && y > 33.5 ? open : 0.36 * exp(-(t - s.end + max(0, 36 - y) * 0.6) / 1.9)); };
  // A flat face with its corners in order; it looks to the side n points to [u, t, y].
  const face = (P, n) => { const Q = P.map(p => at(...p)), m = [-e * n[1], n[2], n[0]], a = Q[1].map((v, i) => v - Q[0][i]), b = Q[2].map((v, i) => v - Q[0][i]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = hypot(...c), back = c[0] * m[0] + c[1] * m[1] + c[2] * m[2] < 0, k = back ? -1 / l : 1 / l; if (l < 1e-6) return;
    const o = P.map((p, i) => { G.ao = round(127 * light(...p)); return G.v(...Q[i], c[0] * k, c[1] * k, c[2] * k, ...(abs(n[2]) > 0.7 ? [p[1], p[0]] : abs(n[0]) > abs(n[1]) ? [p[1], p[2]] : [p[0], p[2]])); }); for (const [i, j] of [[1, 2], [2, 3]]) back ? G.t(o[0], o[j], o[i]) : G.t(o[0], o[i], o[j]); };
  // A wall along the stairs at u, looking to side n: path of [t, foot, top], cut into short pieces so that the light can fade along it.
  const along = (u, n, path) => { for (let i = 0; i + 1 < path.length; i++) { const a = path[i], b = path[i + 1], k = max(1, round((b[0] - a[0]) / 1.2)), p = j => a.map((v, h) => v + (b[h] - v) * j / k); for (let j = 0; j < k; j++) { const q = p(j), r = p(j + 1), m = q.map((v, h) => h ? (q[1] + q[2]) / 2 : v), w = (r[1] + r[2]) / 2; face([[u, q[0], q[1]], [u, r[0], r[1]], [u, r[0], w], [u, q[0], m[1]]], [n, 0, 0]); face([[u, q[0], m[1]], [u, r[0], w], [u, r[0], r[2]], [u, q[0], q[2]]], [n, 0, 0]); } } };
  const ceiling = (u0, u1, path) => { for (let i = 0; i + 1 < path.length; i++) { const [a, y] = path[i], [b, z] = path[i + 1]; if (b - a > 1e-3) face([[u0, a, y], [u1, a, y], [u1, b, z], [u0, b, z]], [0, 0, -1]); } };
  // Steps down from t0 in direction d. The risers lean in under the edge above them.
  const flight = (u0, u1, t0, d, { n, tread }, y0, y1, last) => { const h = (y0 - y1) / n, c = 0.022; for (let k = 0; k < n; k++) { const t = t0 + d * k * tread, y = y0 - k * h; G.use(shade(STEP, 0.96 + 0.05 * ((k * 7 + (d > 0 ? 3 : 0)) % 4) / 3), { sty: STY.concrete, rough: 0.92, seed: 9 + k % 5 }); face([[u0, t - d * c, y - h], [u1, t - d * c, y - h], [u1, t, y], [u0, t, y]], [0, d, 0]); const end = k === n - 1 ? last : t + d * tread; face([[u0, t - d * c, y - h], [u1, t - d * c, y - h], [u1, end, y - h], [u0, end, y - h]], [0, 0, 1]);
    if (near && (k || d < 0)) { G.use(0x3d3b37, { sty: STY.concrete, rough: 0.95 }); for (const o of [0.03, 0.065]) face([[u0 + 0.05, t - d * o, y + 0.004], [u1 - 0.05, t - d * o, y + 0.004], [u1 - 0.05, t - d * (o + 0.016), y + 0.004], [u0 + 0.05, t - d * (o + 0.016), y + 0.004]], [0, 0, 1]); } } };

  // ---- steps, landing, turn, the floor behind the door
  flight(N0, N1, s.head, 1, UP, WALK, LAND, s.cover); flight(N0, N1, s.cover, 1, LOW, LAND, TURN, s.turn); flight(S0, S1, s.turn, -1, LOW, TURN, FOOT, s.cover - 0.2);
  G.use(STEP, { sty: STY.concrete, rough: 0.92, seed: 4 }); face([[N0, s.turn - 0.02, TURN], [S1, s.turn - 0.02, TURN], [S1, s.back, TURN], [N0, s.back, TURN]], [0, 0, 1]); face([[S0, wall(S0) - 0.02, FOOT], [S1, wall(S1) - 0.02, FOOT], [S1, s.cover - 0.2, FOOT], [S0, s.cover - 0.2, FOOT]], [0, 0, 1]);
  // ---- walls and ceilings
  G.use(WALLS, { sty: STY.concrete, rough: 0.9, seed: 12 });
  const open = [[s.head - CURB.start, WALK - 0.12, TOP], [s.head, WALK - 0.3, TOP], [min(s.land, s.end), WALK - 0.3 - (min(s.land, s.end) - s.head) * (WALK - LAND) / (s.land - s.head), TOP], ...(s.end > s.land ? [[s.end, LAND - 0.2, TOP]] : [])], under = [[s.end, open.at(-1)[1], HEADER], ...(s.end < s.land ? [[s.land, LAND - 0.2, HEADER]] : []), [s.cover, LAND - 0.2, HEADER], [s.turn, TURN - 0.2, LOWER]];
  along(N0, 1, [...open]); along(N0, 1, [...under, [s.back, TURN - 0.2, LOWER]]); along(N1, -1, open); along(N1, -1, under);
  const low = u => [[wall(u) - 0.02, FOOT - 0.2, DOOR], [slope, FOOT - 0.2, DOOR], [s.turn, TURN - 0.3, LOWER]]; along(S0, 1, low(S0)); along(S1, -1, [...low(S1), [s.back, TURN - 0.2, LOWER]]);
  face([[N1, s.turn, TURN - 0.1], [S0, s.turn, TURN - 0.1], [S0, s.turn, LOWER], [N1, s.turn, LOWER]], [0, 1, 0]); face([[N0, s.back, TURN - 0.1], [S1, s.back, TURN - 0.1], [S1, s.back, LOWER], [N0, s.back, LOWER]], [0, -1, 0]); face([[N0, s.end, HEADER], [N1, s.end, HEADER], [N1, s.end, TOP], [N0, s.end, TOP]], [0, -1, 0]);
  G.use(shade(WALLS, 0.92), { sty: STY.concrete, rough: 0.9, seed: 15 }); ceiling(N0, N1, [[s.end, HEADER], [s.cover, HEADER], [s.turn, LOWER]]); ceiling(N0, S1, [[s.turn, LOWER], [s.back, LOWER]]); face([[S0, wall(S0) - 0.02, DOOR], [S1, wall(S1) - 0.02, DOOR], [S1, slope, DOOR], [S0, slope, DOOR]], [0, 0, -1]); ceiling(S0, S1, [[slope, DOOR], [s.turn, LOWER]]);
  // frame of the door in the tunnel's wall, where its rough edge would show
  G.use(shade(WALLS, 0.8), { sty: STY.concrete, rough: 0.85, ao: 0.4 }); { const q = u => at(u, wall(u) - 0.005, 0), a = q(S1 + 0.045), b = q(S0 - 0.05); for (const p of [a, b]) G.beam(p[0], FOOT - 0.4, p[2], p[0], DOOR + 0.12, p[2], 0.13, 0.09, 1, 0, 0); G.beam(a[0], DOOR + 0.06, a[2], b[0], DOOR + 0.06, b[2], 0.13, 0.15, 0, 1, 0, true); }

  // ---- the rim: painted concrete, worn bright along its edges
  const t0 = s.head - CURB.start, t1 = s.end + CURB.out, c = 0.03, foot = WALK - 0.55, U0 = CURB.north, U1 = CURB.south; G.ao = 127;
  const flat = (a, b, p, q, y) => { G.use(WORN, { sty: STY.concrete, rough: 0.88, seed: 21 }); const o = G.n; face([[a, p, y], [b, p, y], [b, q, y], [a, q, y]], [0, 0, 1]); for (let i = o; i < G.n; i++) G.N[i] = (G.N[i] & 0xffffff | 127 << 24) >>> 0; };
  flat(U0 + c, N0, t0 + c, t1 - c, TOP); flat(N1, U1 - c, t0 + c, t1 - c, TOP); flat(N0, N1, s.end, t1 - c, TOP);
  const bright = fn => { const o = G.n; fn(); for (let i = o; i < G.n; i++) G.N[i] = (G.N[i] & 0xffffff | 120 << 24) >>> 0; }; G.use(RIM, { sty: STY.concrete, rough: 0.8, seed: 23 });
  bright(() => { for (const [a, b, n] of [[[U0, t0], [U0, t1], [-1, 0]], [[U1, t0], [U1, t1], [1, 0]], [[U0, t1], [U1, t1], [0, 1]], [[U0, t0], [N0, t0], [0, -1]], [[N1, t0], [U1, t0], [0, -1]]]) { face([[...a, foot], [...b, foot], [...b, TOP - c], [...a, TOP - c]], [...n, 0]); const i = p => [p[0] - n[0] * c + (n[1] && (p[0] === U0 || p[0] === U1) ? c * Math.sign(-2.9 - p[0]) : 0), p[1] - n[1] * c + (n[0] ? (p[1] === t0 ? c : -c) : 0)]; face([[...a, TOP - c], [...b, TOP - c], [...i(b), TOP], [...i(a), TOP]], [n[0] * 0.7, n[1] * 0.7, 0.6]); } });
  // the edge of the uppermost step, in steel
  G.use(0x6d6a63, { sty: STY.metal, rough: 0.6 }); { const a = at(N0, s.head - 0.07, WALK), b = at(N1, s.head + 0.004, WALK); G.box(min(a[0], b[0]), WALK - 0.08, N0, max(a[0], b[0]), WALK + 0.008, N1, 'b'); }

  // ---- railing: three pipes and thin cables between posts on the rim, open where the steps begin
  const bar = (p, q, r, col, seg = 10) => { const a = at(...p), b = at(...q); W.use(col, 0.55); W.seg(...G.place(...a), ...G.place(...b), r * 0.9); D.use(col, { sty: STY.smooth, rough: 0.5 }); D.tube(...a, ...b, r, r, near ? seg : 4, near); }, ball = (p, r, col) => { if (!near) return; const [x, y, z] = at(...p); D.use(col, { sty: STY.smooth, rough: 0.5 }); D.lathe(x, z, [[0, y - r], [r * 0.7, y - r * 0.7], [r, y], [r * 0.7, y + r * 0.7], [0, y + r]], 10, { smooth: true }); };
  const line = [[N0 - 0.075, t0 + 0.1], [N0 - 0.075, s.end + 0.22], [N1 + 0.115, s.end + 0.22], [N1 + 0.115, t0 + 0.1]];
  for (let i = 0; i < 3; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = i === 1 ? 1 : max(2, round(l / 1.4)); for (const h of [0.9, 0.6, 0.27]) bar([...a, TOP + h], [...b, TOP + h], 0.029, STEEL); if (near) for (const h of [0.76, 0.49, 0.38, 0.16, 0.06]) { W.use(0x8c908d, 0.5); W.seg(...world(...a, TOP + h), ...world(...b, TOP + h), 0.0035); }
    for (let k = i ? 1 : 0; k <= n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; bar([...p, TOP - 0.02], [...p, TOP + 0.9], 0.029, STEEL); for (const h of [0.9, 0.6, 0.27]) ball([...p, TOP + h], 0.04, STEEL); if (near) { const [x, , z] = at(...p, 0); D.use(STEEL, { sty: STY.smooth, rough: 0.6 }); D.cyl(x, z, 0.065, TOP, TOP + 0.014, 12); } } }
  // yellow handrails on both sides of every flight
  const hand = (u, P, o) => { const Q = P.map(([t, y]) => [u, t, y + 0.86]); for (let i = 0; i + 1 < Q.length; i++) bar(Q[i], Q[i + 1], 0.02, YELLOW, 8); for (const q of Q.slice(1, -1)) ball(q, 0.0205, YELLOW); if (!near) return; for (let i = 0; i + 1 < Q.length; i++) { const l = abs(Q[i + 1][1] - Q[i][1]), k = round(l / 1.6); for (let j = 1; j <= k; j++) { const q = Q[i].map((v, h) => v + (Q[i + 1][h] - v) * (j - 0.5) / k); D.use(shade(YELLOW, 0.8), { sty: STY.smooth, rough: 0.6 }); D.tube(...at(...q), ...at(u - o, q[1], q[2] - 0.055), 0.008, 0.008, 6); } } };
  for (const [u, o] of [[N0 + 0.085, 0.085], [N1 - 0.085, -0.085]]) { hand(u, [[s.head - 0.12, WALK], [s.head, WALK], [s.land, LAND + 0.14], [s.land + 0.3, LAND + 0.14]], o); hand(u, [[s.cover - 0.25, LAND], [s.cover, LAND], [s.turn, TURN + 0.15], [s.turn + 0.3, TURN + 0.15]], o); bar([u, s.head - 0.12, WALK + 0.86], [o > 0 ? line[0][0] : line[3][0], s.head - 0.12, WALK + 0.86], 0.02, YELLOW, 8); }
  for (const [u, o] of [[S0 + 0.085, 0.085], [S1 - 0.085, -0.085]]) hand(u, [[s.cover - 0.28, FOOT + 0.02], [s.cover, FOOT + 0.15], [s.turn, TURN], [s.turn + 0.25, TURN]], o);

  // ---- tubes in wire guards under the ceilings, on day and night
  const lamp = (u, t, y, along) => { const w = along ? 0.075 : 0.62, l = along ? 0.62 : 0.075, [x, , z] = at(u, t, 0); G.use(HOUSING, { sty: STY.smooth, rough: 0.6, ao: 0.3 }); G.box(x - l, y - 0.07, z - w, x + l, y + 0.06, z + w, 't'); G.use(0xf3f4ee, { sty: STY.smooth, rough: 0.4, ex: 150 }); G.box(x - l + 0.03, y - 0.105, z - w + 0.03, x + l - 0.03, y - 0.07, z + w - 0.03, 't'); ctx.glow(world(u, t, y - 0.35), { cd: 230, tone: 1, reach: 5.5 }); };
  const mid = (N0 + N1) / 2; if (s.cover - s.end > 2) lamp(mid, (s.end + s.cover) / 2, HEADER, true); lamp(mid, s.cover + 0.62, HEADER - 0.42, false); lamp((N0 + S1) / 2, (s.turn + s.back) / 2, LOWER, false); lamp((S0 + S1) / 2, s.cover - 0.05, DOOR, false);
}

export default (ctx, near) => {
  const G = ctx.geo(), D = ctx.geo(), W = ctx.thin(), [X, Z, R] = FRAME; for (const g of [G, D]) g.at(X, 0, Z, R);
  for (const s of STAIRS) well(ctx, G, D, W, s, near);
  ctx.put('tunnel stairs', G); ctx.put('tunnel stairs, rails', D, { feature: 0.04 }); ctx.wires('tunnel stairs, lines', W, { round: true });
};
