import { STY } from '../../src/world/assets/landmarks/kit.js';
import '../../src/world/assets/landmarks/timber.js'; // its weathered wood
import { BRIDGE, FENCES, MARSH, PIER, UNDER } from './plan.js';

// The timber bridges of Crissy Field: what stands under and beside the decks that ground.js lays, and the rope fences along the promenade.
// Heights, widths and the lines of the handrails are measured in the laser survey of 2023; how the piles, beams and rails are joined is made after bridges of this kind.
const WOOD = [0x8c8272, 0x7f7566, 0x978c7a, 0x86796a], BEAM = 0x6f6353, PILE = 0x5b5145, DARK = 0x3a342b, POST = 0xa89c86, ROPE = 0x9a8f7a, EARTH = 0x5d5240;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Places along a line: at(s) -> [x, z, dx, dz], length.
function way(line) { const S = [0]; for (let i = 1; i < line.length; i++) S.push(S[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const long = S.at(-1); return { long, at(s) { let i = 1; while (i < line.length - 1 && S[i] < s) i++; const a = line[i - 1], b = line[i], l = S[i] - S[i - 1], t = (s - S[i - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; } }; }
// A bar from a to b ([x, z]), w wide, its foot and head at each end.
function bar(G, a, b, w, fa, ha, fb = fa, hb = ha) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2, R = [a[0] + nx, a[1] + nz], L = [a[0] - nx, a[1] - nz], r = [b[0] + nx, b[1] + nz], e = [b[0] - nx, b[1] - nz];
  G.quad(R[0], fa, R[1], r[0], fb, r[1], r[0], hb, r[1], R[0], ha, R[1]); G.quad(e[0], fb, e[1], L[0], fa, L[1], L[0], ha, L[1], e[0], hb, e[1]); // right and left of the way
  G.quad(L[0], ha, L[1], R[0], ha, R[1], r[0], hb, r[1], e[0], hb, e[1]); G.quad(R[0], fa, R[1], L[0], fa, L[1], e[0], fb, e[1], r[0], fb, r[1]); // top, underside
  G.quad(L[0], fa, L[1], R[0], fa, R[1], R[0], ha, R[1], L[0], ha, L[1]); G.quad(r[0], fb, r[1], e[0], fb, e[1], e[0], hb, e[1], r[0], hb, r[1]); // ends
}
// A round post.
const pile = (G, x, z, r, y0, y1, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832; G.quad(x + r * Math.cos(b), y0, z + r * Math.sin(b), x + r * Math.cos(a), y0, z + r * Math.sin(a), x + r * Math.cos(a), y1, z + r * Math.sin(a), x + r * Math.cos(b), y1, z + r * Math.sin(b)); } };

const KINDS = {
  BRIDGE: { D: BRIDGE, bents: [0, 8.7, 17.4, 26.1], legs: 4, leg: 0.18, bay: 2.17, high: 1.07, post: 0.14, side: 0.2, deep: 0.62, cables: 5, curb: 0.16 },
  MARSH: { D: MARSH, bents: 4.75, legs: 2, leg: 0.13, bay: 1.9, high: 1.05, post: 0.09, side: 0.09, deep: 0.34, cables: 4, curb: 0.09 },
  PIER: { D: PIER, bents: 6.1, legs: 2, leg: 0.16, bay: 2.03, high: 0.92, post: 0.1, side: 0.12, deep: 0.36, cables: 0, rails: [0.5], curb: 0 },
};

export const deck = name => (ctx, near) => {
  const K = KINDS[name], { D } = K, W = way(D.line), G = ctx.geo(), F = near && ctx.geo(), T = ctx.thin(), U = UNDER[name], n = D.y.length - 1;
  const top = s => { const k = Math.min(n - 1e-6, Math.max(0, s / W.long * n)), i = Math.floor(k); return D.y[i] + (D.y[i + 1] - D.y[i]) * (k - i); }, bed = s => { const k = Math.min(U.length - 1.001, Math.max(0, s / W.long * (U.length - 1))), i = Math.floor(k), a = U[i], b = U[i + 1], t = k - i; return Math.min(...[2, 3, 4].map(e => a[e] + (b[e] - a[e]) * t)); };
  const to = (s, t) => { const [x, z, dx, dz] = W.at(s); return [x - dz * t, z + dx * t]; }, half = D.wide / 2;
  // The land under it, a little lower than what lies beside; where the lagoon stands the water is enough
  G.use(EARTH, { sty: STY.dark, rough: 0.95 });
  for (let i = 1; i < U.length; i++) { const a = U[i - 1], b = U[i], sa = (i - 1) / (U.length - 1) * W.long, sb = i / (U.length - 1) * W.long; if (Math.max(...a.slice(2), ...b.slice(2)) < 1.32) continue; for (const [p, q, e, f] of [[-half - 0.3, 0, 2, 3], [0, half + 0.3, 3, 4]]) { const A = to(sa, p), B = to(sa, q), C = to(sb, q), E = to(sb, p); G.quad(A[0], a[e] - 0.05, A[1], B[0], a[f] - 0.05, B[1], C[0], b[f] - 0.05, C[1], E[0], b[e] - 0.05, E[1]); } }
  // Beams and the underside
  const step = name === 'BRIDGE' ? 4.35 : 4.75, m = Math.max(1, Math.round(W.long / step));
  for (let i = 0; i < m; i++) { const a = i / m * W.long, b = (i + 1) / m * W.long, ya = top(a), yb = top(b);
    G.use(DARK, { sty: STY.wood, rough: 0.95, ao: 0.6 }); { const A = to(a, -half), B = to(a, half), C = to(b, half), E = to(b, -half); G.quad(B[0], ya - 0.2, B[1], A[0], ya - 0.2, A[1], E[0], yb - 0.2, E[1], C[0], yb - 0.2, C[1]); }
    G.use(BEAM, { sty: STY.wood, rough: 0.9, seed: i }); for (const t of [-1, 1]) bar(G, to(a, t * (half + K.side / 2 + 0.004)), to(b, t * (half + K.side / 2 + 0.004)), K.side, ya - K.deep, ya - 0.012, yb - K.deep, yb - 0.012);
    if (near) { F.use(DARK, { sty: STY.wood, rough: 0.95, ao: 0.7 }); for (const t of name === 'BRIDGE' ? [-0.6, -0.2, 0.2, 0.6] : [0]) bar(F, to(a, t * half), to(b, t * half), K.side, ya - K.deep + 0.06, ya - 0.2, yb - K.deep + 0.06, yb - 0.2); } }
  // Bents: posts in the bed with a beam across
  const at = Array.isArray(K.bents) ? K.bents.map(s => Math.min(W.long, s)) : Array.from({ length: Math.round(W.long / K.bents) + 1 }, (_, i) => i / Math.round(W.long / K.bents) * W.long);
  at.forEach((s, i) => { const y = top(s) - K.deep, g = Math.min(bed(s), 1.25) - 0.9, o = half - K.leg - 0.05; G.use(BEAM, { sty: STY.wood, rough: 0.95, seed: 90 + i }); const [x, z, dx, dz] = W.at(s), h = K.leg * 1.1; bar(G, [x + dz * (half + 0.12), z - dx * (half + 0.12)], [x - dz * (half + 0.12), z + dx * (half + 0.12)], h * 2, y - 0.3, y - 0.004); G.use(PILE, { sty: STY.wood, rough: 0.95, seed: 50 + i }); for (let k = 0; k < K.legs; k++) { const p = to(s, -o + 2 * o * k / (K.legs - 1)); pile(G, p[0], p[1], K.leg, g, y - 0.3, near ? 10 : 5); } });
  if (name === 'BRIDGE') { G.use(0x8d887d, { sty: STY.concrete, rough: 0.9 }); for (const s of [0.02, W.long - 0.02]) { const o = s < 1 ? -0.25 : 0.25, a = to(s + o, -half - 0.35), b = to(s + o, half + 0.35); bar(G, a, b, 0.45, 0.2, top(s) - 0.2); } }
  // Rails: posts, a flat handrail, steel cables between; a low beam along the edge keeps wheels on the deck
  const N = Math.round(W.long / K.bay), e = half - K.post / 2 - 0.02;
  for (const t of [-1, 1]) for (let i = 0; i <= N; i++) { const s = i / N * W.long, y = top(s), p = to(Math.min(W.long - 0.06, Math.max(0.06, s)), t * e), [, , dx, dz] = W.at(s), q = K.post / 2;
    { G.use(WOOD[Math.floor(rnd(i * 3 + t) * 4)], { sty: STY.wood, rough: 0.9, seed: i }); bar(G, [p[0] - dx * q, p[1] - dz * q], [p[0] + dx * q, p[1] + dz * q], K.post, y + 0.002, y + K.high - 0.05); }
    if (i === N) continue; const s2 = (i + 1) / N * W.long, a = to(s, t * e), b = to(s2, t * e), y2 = top(s2); G.use(WOOD[Math.floor(rnd(i * 5 + t + 7) * 4)], { sty: STY.wood, rough: 0.88, seed: 40 + i }); bar(G, a, b, K.post + 0.05, y + K.high - 0.05, y + K.high, y2 + K.high - 0.05, y2 + K.high);
    if (K.curb) { G.use(WOOD[Math.floor(rnd(i * 7 + t) * 4)], { sty: STY.wood, rough: 0.9, seed: i }); bar(G, to(s, t * (e - K.post / 2 - K.curb / 2 - 0.01)), to(s2, t * (e - K.post / 2 - K.curb / 2 - 0.01)), K.curb, y + 0.05, y + 0.05 + K.curb, y2 + 0.05, y2 + 0.05 + K.curb); }
    for (const h of K.rails ?? []) { G.use(WOOD[1], { sty: STY.wood, rough: 0.9 }); bar(G, a, b, 0.05, y + h, y + h + 0.1, y2 + h, y2 + h + 0.1); }
    if (K.cables) { T.use(0x8f9294); for (let c = 0; c < K.cables; c++) { const h = 0.2 + (K.high - 0.32) * c / (K.cables - 1); T.seg(a[0], y + h, a[1], b[0], y2 + h, b[1], 0.005); } } }
  ctx.put('deck', G); if (near) ctx.put('parts', F, { feature: 0.09 }); if (K.cables) ctx.wires('cables', T, { round: true });
};

// Square posts with two sagging ropes, every three to four metres along the promenade. half: which of the two parts, west or east of x = -3345.
export const fence = half => (ctx, near) => {
  const G = ctx.geo(), T = ctx.thin();
  FENCES.forEach((run, f) => { const mine = p => (p[0] < -3345) === (half === 0); run.forEach((p, i) => { const [x, z, g] = p; if (!mine(p)) return; const h = 1.02 + 0.1 * (rnd(i + f * 40) - 0.5), a = 0.16 + 0.12 * (rnd(i * 2 + f) - 0.5), c = Math.cos(a) * 0.065, s = -Math.sin(a) * 0.065;
    { G.use(i % 7 === 3 ? 0x94886f : POST, { sty: STY.wood, rough: 0.92, seed: i + f * 50 }); bar(G, [x - c, z - s], [x + c, z + s], 0.13, g - 0.4, g + h); }
    const q = run[i + 1]; if (!q) return; T.use(ROPE); for (const [y, sag] of [[0.9, 0.1], [0.48, 0.07]]) { const n = near ? 5 : 2; let o = [x, g + y, z]; for (let k = 1; k <= n; k++) { const t = k / n, e = [x + (q[0] - x) * t, g + y + (q[2] - g) * t - sag * 4 * t * (1 - t), z + (q[1] - z) * t]; T.seg(...o, ...e, 0.009); o = e; } } }); });
  ctx.put('posts', G, near ? { feature: 0.12 } : {}); ctx.wires('ropes', T, { round: true });
};
