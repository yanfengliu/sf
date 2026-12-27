import { STY, letters, plain, width } from '../../../src/world/assets/landmarks/kit.js';
import { along, bar, strip } from '../hallidie/bars.js';
import { LIFTS, SLOPE, STATIONS, WALL, outline, place, round, street } from './plan.js';

// The ways down into the stations of Market Street, one kit for all: steps, moving stairs, parapets, the passage under the sidewalk, the glass houses with their floating roofs, posts with the name, lifts. The holes are ground (ground.js), sizes come from plan.js.
// Every part is drawn in the entrance's own axes: x = u down the stairs, z = v to the right hand of somebody walking down, y metres above the sea.
export const FAR = 2.4;
const RAD = Math.PI / 180, RISE = 0.17, TREAD = RISE / SLOPE; // FAR: how far the passage goes on behind the closed end
const weather = [0.06, 0.1, 0.06, 0.02];
plain('seSlab', 'stone', { joint: [1.22, 0, 0.008, 0.5], weather }); plain('seTile', 'stone', { joint: [0.13, 0.13, 0.012, 0.3], weather }); plain('seCourse', 'stone', { joint: [0.42, 0.105, 0.008, 0.35], weather }); plain('seWall', 'concrete', { joint: [1.22, 2.44, 0.014, 0.4], weather: [0.12, 0.26, 0.1, 0.06] }); plain('seComb', 'metal', { joint: [0.034, 0, 0.012, 0.5] });
const GRANITE = 0x2c3036, STEEL = 0x9a9b99, DULL = 0x777873, BRONZE = 0x5b554b, POST = 0x857d70, BLOCK = 0x73706b, KERB = 0x9a948a, CREAM = 0xc9c3b2, WHITE = 0xd6d3c9, STONE = 0x8d897f, INK = 0x17191b;
const NAME = { embarcadero: 'EMBARCADERO', montgomery: 'MONTGOMERY', powell: 'POWELL STREET', civic: 'CIVIC CENTER', vanness: 'VAN NESS', church: 'CHURCH', castro: 'CASTRO' };
// landing half way: its depth and length
const REST = { embarcadero: [2.12, 1.1], montgomery: [3.23, 2.9], powell: [3.23, 2.9], civic: [2.38, 1.1], vanness: [2.04, 1.0] };
const POSTS = { 'embarcadero A3': [-3.4, -1.75], 'montgomery B3': [-3.6, 1.8], 'powell B3': [-5.9, 1.8], 'civic A2': [12.4, 0] };

// every tread: from, to, depth below the street at the first step
export function treads(e) { const L = e.rest ?? REST[e.station], stop = e.end + FAR, out = []; let u = 0, d = 0, rest = !L; while (u < stop) { d += RISE; let w = TREAD; if (!rest && d > L[0] - 0.05) { w = L[1]; rest = true; } if (e.floor && d > e.floor - 0.05) w = stop - u; out.push([u, u + w, d]); u += w; } return out; }
const depth = (e, u) => u <= 0 ? 0 : (e.steps.find(s => u < s[1]) ?? e.steps.at(-1))[2];
// An upright face at v, from u = a to b, between two heights at either end. It looks to +v (s > 0) or to -v. slant: tiles laid as diamonds.
export function side(G, s, v, a, b, a0, a1, b0, b1, slant = false) { if (s < 0) [a, b, a0, a1, b0, b1] = [b, a, b0, b1, a0, a1]; const t = slant ? (u, y) => [(u + y) * Math.SQRT1_2, (y - u) * Math.SQRT1_2] : (u, y) => [u, y]; G.quad8(a, a0, v, b, b0, v, b, b1, v, a, a1, v, ...t(a, a0), ...t(b, b0), ...t(b, b1), ...t(a, a1)); }
// A band across v from a to b along the line Q of [u, y], its light running smoothly round the bends; outside is to the left of the way.
export function band(G, Q, a, b) { let p = -1; Q.forEach(([x, y], j) => { const A = Q[Math.max(0, j - 1)], B = Q[Math.min(Q.length - 1, j + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l, i = G.v(x, y, b, nx, ny, 0, j * 0.1, b), k = G.v(x, y, a, nx, ny, 0, j * 0.1, a); if (p >= 0) { G.t(p, i, k); G.t(p, k, p + 1); } p = i; }); }
// A word that runs downwards, letters lying on their side. face: '-u' (seen by somebody arriving), '+v', '-v'. at: [u, v, y] of its upper end, in the middle of the letters.
function word(ctx, G, text, [u, v, y], h, face, col, o = {}) {
  const T = ctx.geo(), W = { '-u': (x, a, z) => [-z, -x, a], '+v': (x, a, z) => [a, -x, z], '-v': (x, a, z) => [-a, -x, -z] }[face]; T.use(col, { sty: STY.smooth }); letters(T, text, 0, -h / 2, 0, h, { a: 0, t: 0.17, d: 0, ...o }); G.use(col, { sty: STY.smooth, rough: 0.6 });
  const b = G.n, q = (N, s) => (N << s >> 24) / 127; for (let i = 0; i < T.n; i++) { const p = W(T.P[i * 3], T.P[i * 3 + 1], T.P[i * 3 + 2]), N = T.N[i], n = W(q(N, 24), q(N, 16), q(N, 8)); G.v(u + p[0], y + p[1], v + p[2], ...n, 0, 0); } for (let i = 0; i < T.m; i += 3) G.t(b + T.I[i], b + T.I[i + 1], b + T.I[i + 2]);
}

export function stairs({ G, F, L, near }, e, v0, v1) {
  const y0 = street(e, 0, (v0 + v1) / 2), face = { sty: STY.concrete, rough: 0.85 };
  if (near) for (const [a, b, d] of e.steps) { const y = y0 - d; G.use(e.tint?.[0] ?? STONE, { ...face, ao: a > e.end - 1 ? 0.3 : 0.85 }); G.quad(a, y, v1, b, y, v1, b, y, v0, a, y, v0, a, v1, b, v0); G.use(e.tint?.[1] ?? 0x7d796f, { ...face, ao: a > e.end - 1 ? 0.3 : 0.75 }); G.quad(b, y - RISE - 0.01, v0, b, y - RISE - 0.01, v1, b, y, v1, b, y, v0); F.use(d < 0.2 ? 0xc9a52c : 0x35342f, { sty: STY.smooth, rough: 0.8 }); F.quad(b - 0.055, y + 0.004, v1 - 0.03, b - 0.005, y + 0.004, v1 - 0.03, b - 0.005, y + 0.004, v0 + 0.03, b - 0.055, y + 0.004, v0 + 0.03); }
  else { G.use(e.tint?.[1] ?? 0x837f75, { ...face, ao: 0.7 }); const r = e.rest ?? REST[e.station], K = [[0, RISE * 0.6]]; if (r) { const a = r[0] / SLOPE; K.push([a, r[0]], [a + r[1], r[0]]); } if (e.floor) K.push([e.steps.at(-1)[0], e.steps.at(-1)[2]]); K.push([e.end + FAR, e.steps.at(-1)[2]]); for (let i = 0; i + 1 < K.length; i++) { const [a, d] = K[i], [b, f] = K[i + 1]; if (b > a) G.quad(a, y0 - d, v1, b, y0 - f, v1, b, y0 - f, v0, a, y0 - d, v0); } }
  // handrails: at the wall and, between two walls, one down the middle
  if (!near) return; L.use(0x8f8f8b); const rail = v => { const P = [[-0.35, y0 + 0.92, v]]; let last = null; for (const [a, b, d] of e.steps) { if (b - a > 0.5 || !last) P.push([a, y0 - d + 0.92 + (last ? 0 : RISE), v]); if (b - a > 0.5) P.push([b, y0 - d + 0.92, v]); last = [b, y0 - d + 0.92, v]; } P.push(last); L.path(P, 0.022); return P; };
  rail(v1 - 0.09); if (!e.moving) { rail(v0 + 0.09); rail(0); for (const u of [-0.35, 0.05, 1.7, 3.4, 5.2, 7]) if (u < e.end) L.seg(u, y0 - depth(e, u), 0, u, y0 - depth(e, u) + 0.9, 0, 0.02); }
}

// One moving stair between two balustrades of steel with round ends and black handrails. v0 lies at the wall, v1 towards the steps.
export function mover({ G, F, L, near }, e, v0, v1) {
  const start = e.first ?? (e.station === 'montgomery' || e.station === 'powell' ? 1.65 : 2.0), stop = e.end + FAR, y0 = street(e, start, (v0 + v1) / 2), H = 0.95, r = 0.42, seg = near ? 10 : 3, c = [start - 0.95, y0 + H - r], fall = u => y0 - Math.max(0, u - start) * SLOPE, steel = { sty: STY.metal, rough: 0.34 };
  const nose = Array.from({ length: seg + 1 }, (_, i) => { const a = (270 - 180 * i / seg) * RAD; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; }), run = [[start - 0.1, y0 + H], ...(near ? [[start + 0.28, y0 + H - 0.07]] : []), [start + 0.6, fall(start + 0.6) + H], [stop, fall(stop) + H]], Q = [...nose, ...run], below = u => street(e, 0, v1) - Math.max(0, u) * SLOPE - 0.35;
  for (const [a, b, out] of [[v0, v0 + 0.26, false], [v1 - 0.3, v1, true]]) {
    G.use(STEEL, steel); band(G, Q, a, b);
    for (const [s, v] of out ? [[1, b], [-1, a]] : [[1, b]]) {
      const foot = s > 0 && out ? below : u => fall(u) - 0.02, P = [[c[0], c[1] + r], ...run]; G.use(s > 0 && out ? 0x87887f : 0xa09a86, { ...steel, rough: 0.42 }); for (let j = 0; j + 1 < P.length; j++) side(G, s, v, P[j][0], P[j + 1][0], foot(P[j][0]), P[j][1], foot(P[j + 1][0]), P[j + 1][1]);
      for (let j = 0; j < seg; j++) s > 0 ? G.tri(...c, v, ...nose[j + 1], v, ...nose[j], v) : G.tri(...c, v, ...nose[j], v, ...nose[j + 1], v);
    }
    const m = (a + b) / 2; L.use(INK); const up = Q.map(([x, y], j) => { const A = Q[Math.max(0, j - 1)], B = Q[Math.min(Q.length - 1, j + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]); return [x - (B[1] - A[1]) / l * 0.03, y + (B[0] - A[0]) / l * 0.03, m]; }); L.path(up, 0.045);
  }
  // the plate before it lies over the hole; the steps; the wall towards the stairs where no balustrade stands yet
  const a = v0, b = v1; G.use(0x66696b, { sty: STY.seComb, rough: 0.5 }); G.quad8(-0.02, street(e, 0, b) + 0.012, b, start + 0.06, y0 + 0.012, b, start + 0.06, y0 + 0.012, a, -0.02, street(e, 0, a) + 0.012, a, b, 0, b, start, a, start, a, 0); G.use(0x8b8d88, steel); side(G, 1, v1, -0.02, c[0] + 0.02, below(0), street(e, 0, v1) + 0.012, below(c[0]), y0 + 0.012);
  const p = v0 + 0.26, q = v1 - 0.3, n = Math.round((stop - start) / 0.4), w = (stop - start) / n;
  if (near) for (let i = 0; i < n; i++) { const x = start + i * w, y = fall(x + w) + 0.02, dim = x > e.end - 1 ? 0.3 : 0.8; G.use(0x3a3b3c, { sty: STY.seComb, rough: 0.55, ao: dim }); G.quad8(x, y, q, x + w, y, q, x + w, y, p, x, y, p, q, x, q, x + w, p, x + w, p, x); G.use(0x2b2c2d, { sty: STY.seComb, rough: 0.6, ao: dim }); G.quad8(x, y, p, x, y, q, x, y + w * SLOPE, q, x, y + w * SLOPE, p, p, 0, q, 0, q, 0.23, p, 0.23); F.use(0xb99a30, { sty: STY.smooth, rough: 0.7 }); F.quad(x + w - 0.04, y + 0.005, q, x + w, y + 0.005, q, x + w, y + 0.005, p, x + w - 0.04, y + 0.005, p); for (const [g, h] of [[p, p + 0.03], [q - 0.03, q]]) F.quad(x, y + 0.005, h, x + w, y + 0.005, h, x + w, y + 0.005, g, x, y + 0.005, g); }
  else { G.use(0x333435, { sty: STY.metal, rough: 0.6, ao: 0.7 }); G.quad(start, y0, q, stop, fall(stop), q, stop, fall(stop), p, start, y0, p); }
}

// The inside of the hole and the passage behind it: walls, the end hanging down like a curtain with the name on it, ceiling, lamps.
function inside(T, e) {
  const { ctx, G, F, near } = T, w = e.half - WALL - 0.02, s0 = street(e, 0, 0), bent = round(e), a = bent ? e.end - e.half : e.end - WALL - 0.02, stop = e.end + FAR, lid = s0 - 0.92, slab = e.kind === 'square' || e.kind === 'round', diamond = e.kind === 'square' || e.kind === 'glass', B = u => s0 - Math.max(0, u) * SLOPE - 0.6;
  const skin = o => e.kind === 'bars' ? [0x9d978b, { sty: STY.seWall, rough: 0.85, ...o }] : diamond ? [CREAM, { sty: STY.seTile, rough: 0.35, ...o }] : [0xb1aa9a, { sty: STY.seCourse, rough: 0.45, ...o }], top = (u, v) => street(e, u, v) + (slab ? e.high - 0.1 : 0.005);
  for (const s of [-1, 1]) {
    const first = slab ? begin(e, s) + 0.02 : 0; G.use(...skin({ ao: 0.85 })); if (first < 0) side(G, -s, s * w, first, 0, street(e, first, s * w) - 0.05, top(first, s * w), street(e, 0, s * w) - 0.05, top(0, s * w), diamond);
    const n = near ? 4 : 2; for (let i = 0; i < n; i++) { const p = a * i / n, q = a * (i + 1) / n; G.use(...skin({ ao: 0.85 - 0.12 * i })); side(G, -s, s * w, p, q, B(p), top(p, s * w), B(q), top(q, s * w), diamond); }
    G.use(...skin({ ao: 0.22 })); side(G, -s, s * w, a, stop, B(a), lid, B(stop), lid, diamond);
  }
  // the curtain at the end
  G.use(e.kind === 'bars' ? 0x9d978b : WHITE, { sty: e.kind === 'bars' ? STY.seWall : STY.smooth, rough: 0.6, ao: 0.8 }); const P = bent ? outline(e, WALL + 0.02, 0, near ? 14 : 6).slice(1, -1) : [[a, -w], [a, w]]; let t = 0; for (let i = 0; i + 1 < P.length; i++) { const [p, q] = P[i], [r, z] = P[i + 1], l = Math.hypot(r - p, z - q); G.quad8(p, lid, q, r, lid, z, r, top(r, z), z, p, top(p, q), q, t, lid, t + l, lid, t + l, top(r, z), t, top(p, q)); t += l; }
  G.use(0xaaa698, { sty: STY.smooth, ao: 0.16, ex: 40 }); G.quad(a, lid, -w, stop, lid, -w, stop, lid, w, a, lid, w); G.use(...skin({ ao: 0.12, ex: 36 })); G.quad(stop, B(stop) - 0.2, -w, stop, B(stop) - 0.2, w, stop, lid, w, stop, lid, -w);
  G.use(0xf4f1e6, { sty: STY.smooth, ex: 150, ao: 0.4 }); for (const v of [-0.75, 0.75]) G.quad(e.end + 0.15, lid - 0.015, v - 0.07, stop - 0.2, lid - 0.015, v - 0.07, stop - 0.2, lid - 0.015, v + 0.07, e.end + 0.15, lid - 0.015, v + 0.07);
  if (near && e.kind !== 'bars') { const u = (bent ? e.end - WALL - 0.02 : a) - 0.03, h = 0.09, x = width(NAME[e.station], h) / 2 + 0.12, y = lid + 0.2; F.use(INK, { sty: STY.smooth, rough: 0.5 }); F.box(u - 0.05, y, -x, u, y + 0.2, x, ''); flatWord(ctx, F, NAME[e.station], [u - 0.055, y + 0.055], h); }
  ctx.glow(at(e, e.end + 0.7, 0, lid - 0.5), { cd: 260, tone: 1, reach: 9 });
}
export const at = (e, u, v, y) => { const [x, z] = place(e)(u, v); return [x, y, z]; };
// a word on a face that looks to -u, letters upright: [u, y] of its foot
export function flatWord(ctx, G, text, [u, y], h, col = 0xf1efe6) { const T = ctx.geo(); T.use(col, { sty: STY.smooth }); letters(T, text, 0, 0, 0, h, { t: 0.17, d: 0 }); G.use(col, { sty: STY.smooth, ex: 120 }); const b = G.n; for (let i = 0; i < T.n; i++) G.v(u, y + T.P[i * 3 + 1], T.P[i * 3], -1, 0, 0, 0, 0); for (let i = 0; i < T.m; i += 3) G.t(b + T.I[i], b + T.I[i + 1], b + T.I[i + 2]); }

// where a parapet of stone begins on the left (s < 0) and on the right: before it stands a panel of bars, at Montgomery and Powell on the right the sign with the name
const begin = (e, s) => e.station === 'vanness' ? -e.front : e.kind === 'square' && s > 0 ? 0.3 - e.front : 1.9 - e.front;
const path = (e, d, u0, n) => outline(e, d, u0, n).map(([u, v]) => [u, v, street(e, u, v)]);
// Panels of upright steel bars with a boxy post at either end, beside the landing.
function gate({ G, L, near }, e, a, b, v, col, high) { G.use(col, { sty: STY.metal, rough: 0.4 }); const y = u => street(e, u, v); for (const u of [a + 0.1, b - 0.1]) G.box(u - 0.1, y(u) - 0.1, v - 0.13, u + 0.1, y(u) + high, v + 0.13, 'b'); for (const h of [0.14, high - 0.1]) G.beam(a + 0.2, y(a) + h, v, b - 0.2, y(b) + h, v, 0.06, 0.06); L.use(col); if (near) { const n = Math.round((b - a - 0.4) / 0.15); for (let i = 1; i < n; i++) { const u = a + 0.2 + (b - a - 0.4) * i / n; L.seg(u, y(u) + 0.14, v, u, y(u) + high - 0.1, v, 0.02); } } else for (const h of [0.4, 0.7]) L.seg(a + 0.2, y(a) + h, v, b - 0.2, y(b) + h, v, 0.06); }

const FOOT = -0.8; // so deep the walls reach into the ground outside: beside some of them the roadway lies lower than the sidewalk
function parapet(T, e) {
  const { ctx, G, F, L, near } = T, h = e.high, n = near ? 14 : 6, w = e.half - WALL / 2;
  if (e.kind === 'bars') {
    const u0 = -e.front, K = path(e, WALL, u0, n); G.use(KERB, { sty: STY.concrete, rough: 0.85 }); strip(G, K, near ? [[-0.04, -0.5], [-0.04, 0.15], [-0.02, 0.17], [WALL - 0.02, 0.17], [WALL, 0.15], [WALL, FOOT]] : [[-0.04, -0.5], [-0.04, 0.17], [WALL, 0.17], [WALL, FOOT]]);
    const R = path(e, WALL / 2, u0 + 0.3, n); G.use(BRONZE, { sty: STY.metal, rough: 0.5 }); strip(G, R, bar(0.1, h - 0.05, h), { shut: near }); if (near) strip(G, R, bar(0.05, 0.27, 0.32), { shut: true }); L.use(BRONZE);
    if (near) for (const [u, v] of along(R, 0.155)) { const y = street(e, u, v); L.seg(u, y + 0.29, v, u, y + h - 0.03, v, 0.021); } else for (let i = 0; i + 1 < R.length; i++) for (const k of [0.42, 0.68, 0.94]) L.seg(R[i][0], R[i][2] + k, R[i][1], R[i + 1][0], R[i + 1][2] + k, R[i + 1][1], 0.055);
    for (const v of [-w, w, ...(e.moving ? [0.02] : [])]) { const y = street(e, u0 + 0.2, v); G.use(POST, { sty: STY.metal, rough: 0.36 }); G.box(u0, y - 0.05, v - 0.17, u0 + 0.38, y + h + 0.03, v + 0.17, 'b'); if (near) { F.use(0x322f2a, { sty: STY.metal, rough: 0.5 }); for (const s of [-1, 1]) F.box(u0 + 0.05, y + 0.2, v + s * 0.171 - 0.004, u0 + 0.33, y + h - 0.12, v + s * 0.171 + 0.004, ''); } }
    return;
  }
  const K = path(e, WALL, begin(e, -1), n), z = K.length - 1; K[z] = [begin(e, 1), K[z][1], street(e, begin(e, 1), K[z][1])]; G.use(GRANITE, { sty: STY.seSlab, rough: 0.32 }); strip(G, K, [[-0.02, h - 0.1], [-0.02, h], [WALL, h], [WALL, FOOT]]);
  for (const s of [-1, 1]) { const u0 = begin(e, s); G.use(GRANITE, { sty: STY.seSlab, rough: 0.32 }); const v0 = s > 0 ? e.half - WALL - 0.03 : -e.half, v1 = v0 + WALL + 0.03, y = street(e, u0, s * w); G.wall(u0, v0, u0, v1, y + FOOT, y + h - 0.001); if (u0 > 0.5 - e.front) gate(T, e, -e.front, u0 - 0.02, s * w, STEEL, h - 0.03); }
  // the name on a white box at the right hand of somebody arriving
  if (e.kind === 'square') { const u = -e.front - 0.03, v = w, y = street(e, u, v), t = h + 0.08; G.use(0x85877f, { sty: STY.metal, rough: 0.4 }); G.box(u, y - 0.05, v - 0.24, u + 0.34, y + t, v + 0.24, 'b'); G.use(0xe6e4dc, { sty: STY.smooth, rough: 0.5, ex: 100 }); G.quad(u - 0.008, y + 0.1, v - 0.2, u - 0.008, y + 0.1, v + 0.2, u - 0.008, y + t - 0.05, v + 0.2, u - 0.008, y + t - 0.05, v - 0.2); if (near) { const H = Math.min(0.17, 0.17 * (t - 0.3) / width(NAME[e.station], 0.17)); word(ctx, F, NAME[e.station], [u - 0.012, v, y + (t + 0.05) / 2 + width(NAME[e.station], H) / 2], H, '-u', INK); } }
}

// A glass house of the new kind: a roof that floats on round columns, thin at its edges, clear walls between slender posts, a block of steel with the name on the side of the street.
function house(T, e) {
  const { ctx, G, F, L, near } = T, a = -5.2, b = a + e.roof, side_ = (e.name[0] === 'A' ? 1 : -1) * (e.turn > 180 ? 1 : -1), y0 = street(e, 0, 0), wide = 3.12, high = y0 + 5.02, low = y0 + 4.72, w = e.half - 0.1, front = -2.3, back = e.end + 0.45, seg = near ? 14 : 6;
  // roof: its top slopes a little to the houses; the underside is a shallow keel
  const Y = v => v * side_ > 0.6 ? high : high + (low - high) * (0.6 - v * side_) / (wide + 0.6), out = [[a, -wide], [b, -wide], [b, wide], [a, wide]], inn = [[a + 2.6, -wide + 1.3], [b - 1.5, -wide + 1.3], [b - 1.5, wide - 1.3], [a + 2.6, wide - 1.3]], EDGE = 0.1, belly = y0 + 4.28; G.use(0x55585a, { sty: STY.metal, rough: 0.55 });
  for (const [p, q] of [[-wide, side_ * 0.6], [side_ * 0.6, wide]]) G.quad(a, Y(p), q, b, Y(p), q, b, Y(p), p, a, Y(p), p);
  const rim = (P, y, hgt) => { for (let i = 0; i < 4; i++) { const p = P[(i + 1) % 4], q = P[i]; G.quad(p[0], y(p) - hgt, p[1], q[0], y(q) - hgt, q[1], q[0], y(q), q[1], p[0], y(p), p[1]); } }; G.use(0x3d4042, { sty: STY.metal, rough: 0.5 }); rim(out, p => Y(p[1]), EDGE);
  G.use(0xf3f0e7, { sty: STY.smooth, rough: 0.7, ex: 26 }); for (let i = 0; i < 4; i++) { const p = out[i], q = out[(i + 1) % 4], r = inn[(i + 1) % 4], s = inn[i]; G.quad(p[0], Y(p[1]) - EDGE, p[1], q[0], Y(q[1]) - EDGE, q[1], r[0], belly, r[1], s[0], belly, s[1]); } G.quad(inn[0][0], belly, inn[0][1], inn[1][0], belly, inn[1][1], inn[2][0], belly, inn[2][1], inn[3][0], belly, inn[3][1]);
  // block with the name, columns
  const bv = side_ * (w + 0.02), top = y0 + 3.02; G.use(BLOCK, { sty: STY.metal, rough: 0.36 }); G.box(front - 0.05, y0 - 0.15, bv - 0.28, front + 1.25, top, bv + 0.28, 'b'); const col = (u, v, foot, r = 0.115) => { G.use(0x9fa09c, { sty: STY.metal, rough: 0.35 }); G.cyl(u, v, r, foot, belly + 0.06, seg, false); };
  col(front + 0.25, bv, top - 0.02); col(front + 0.85, bv, top - 0.02); col(front + 0.1, -bv, street(e, front, -bv) - 0.05); for (const u of [back - 0.35, back - 0.95]) for (const s of [-1, 1]) col(u, s * (w - 0.02), street(e, u, s * w) - 0.05, 0.09);
  if (near) { const H = 0.17, s = NAME[e.station], l = width(s, H); word(ctx, F, s, [front - 0.06, bv, y0 + 0.45 + l], H, '-u', 0xe4e2da); word(ctx, F, s, [front + 0.2, bv + side_ * 0.29, y0 + 0.45 + l], H, side_ > 0 ? '+v' : '-v', 0xe4e2da); }
  // plinth and clear walls: posts, a rail on top, one at hand height
  const W = [[front + (side_ < 0 ? 1.25 : 0.2), -w], [back, -w], [back, w], [front + (side_ > 0 ? 1.25 : 0.2), w]]; G.use(0x7f807b, { sty: STY.metal, rough: 0.45 });
  for (let i = 0; i < 3; i++) { const [p, q] = W[i], [r, s] = W[i + 1], l = Math.hypot(r - p, s - q), n = Math.max(2, Math.round(l / 1.5)), yp = street(e, p, q), yr = street(e, r, s); G.beam(p, yp + 0.06, q, r, yr + 0.06, s, 0.12, 0.3); G.beam(p, y0 + 2.66, q, r, y0 + 2.66, s, 0.07, 0.07); L.use(0x8b8c87); for (let k = 0; k <= n; k++) { const u = p + (r - p) * k / n, v = q + (s - q) * k / n; L.seg(u, yp, v, u, y0 + 2.66, v, near ? 0.028 : 0.035); } L.seg(p, yp + 1.05, q, r, yr + 1.05, s, 0.02); }
  for (const u of [front + 1.2, (front + back) / 2 + 0.6, back - 1]) ctx.glow(at(e, u, 0, belly - 0.35), { cd: 330, tone: 1, reach: 9 });
}

// A tall post of steel with the name in a white field on both broad faces.
function post({ ctx, G, F, near }, e, [u, v]) { const y = street(e, u, v), H = 0.3, s = NAME[e.station], l = width(s, H); G.use(0x9b9c98, { sty: STY.metal, rough: 0.35 }); G.box(u - 0.14, y - 0.2, v - 0.36, u + 0.14, y + 5.6, v + 0.36, 'b'); for (const f of [-1, 1]) { const x = u + f * 0.146; G.use(0xe9e7df, { sty: STY.smooth, rough: 0.5, ex: 100 }); const q = [v - 0.3, v + 0.3]; if (f > 0) q.reverse(); G.quad(x, y + 5.45 - l - 0.5, q[0], x, y + 5.45 - l - 0.5, q[1], x, y + 5.45, q[1], x, y + 5.45, q[0]); } if (near) word(ctx, F, s, [u - 0.152, v, y + 5.2], H, '-u', INK); }

// The glass lift on the sidewalk.
function lift({ ctx, G, F, near }, [x, z, y0, along_, across]) {
  const e = { x, z, turn: 315, y: y0, along: along_, across }, h = 1.225, top = y0 + 4.15; G.at(x, 0, z, -315 * RAD); F?.at(x, 0, z, -315 * RAD);
  G.use(0x8d8a82, { sty: STY.concrete, rough: 0.85 }); G.box(-h - 0.12, y0 - 0.3, -h - 0.12, h + 0.12, y0 + 0.1, h + 0.12, 'b'); G.use(0x6b6962, { sty: STY.metal, rough: 0.45 }); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) G.box(u * h - 0.09, y0, v * h - 0.09, u * h + 0.09, top, v * h + 0.09, 'bt'); G.box(-h - 0.1, top - 0.16, -h - 0.1, h + 0.1, top, h + 0.1, ''); for (const y of [y0 + 0.1, y0 + 2.95]) G.box(-h - 0.05, y, -h - 0.05, h + 0.05, y + 0.14, h + 0.05, '');
  G.use(0x39434a, { sty: STY.smooth, rough: 0.12, ex: 34 }); G.box(-h + 0.02, y0 + 0.2, -h + 0.02, h - 0.02, y0 + 2.96, h - 0.02, 'bt'); G.use(0x596066, { sty: STY.smooth, rough: 0.3, ex: 60 }); G.box(-h + 0.02, y0 + 3.08, -h + 0.02, h - 0.02, top - 0.15, h - 0.02, 'bt');
  G.use(0x6b6962, { sty: STY.metal, rough: 0.45 }); for (const s of [-1, 1]) { G.box(-0.04, y0 + 0.2, s * h - 0.05, 0.04, top - 0.1, s * h + 0.05, 'bt'); G.box(s * h - 0.05, y0 + 0.2, -0.04, s * h + 0.05, top - 0.1, 0.04, 'bt'); } G.box(-h - 1.0, y0 + 2.62, -h - 0.15, -h + 0.05, y0 + 2.74, h + 0.15, ''); // the roof over the door
  G.use(0x8f908c, { sty: STY.metal, rough: 0.35 }); G.box(-h - 0.07, y0 + 0.12, -0.72, -h + 0.03, y0 + 2.4, 0.72, 'b'); if (near) { F.use(0x2a2b2b, { sty: STY.metal }); F.box(-h - 0.078, y0 + 0.14, -0.008, -h - 0.06, y0 + 2.3, 0.008, 'b'); } G.at(); F?.at(); ctx.glow(at(e, -2, 0, y0 + 2.4), { cd: 130, tone: 1, reach: 6 });
}

// All entrances of a station.
export const station = id => (ctx, near) => {
  const all = near ? null : ctx.geo(), L = ctx.thin();
  for (const o of STATIONS[id]) {
    const e = { ...o, station: id }, G = all ?? ctx.geo(), F = near ? ctx.geo() : null, l = L, n = l.n, w = e.half - WALL - 0.02; e.steps = treads(e); const T = { ctx, near, G, F, L: l }; for (const g of [G, F]) g?.at(e.x, 0, e.z, -e.turn * RAD);
    stairs(T, e, e.moving ? -0.1 : -w, w); if (e.moving) mover(T, e, -w, -0.1); inside(T, e); e.kind === 'glass' ? house(T, e) : parapet(T, e); const p = POSTS[`${id} ${e.name}`]; if (p) post(T, e, p);
    // thin members into the city's axes
    const c = Math.cos(e.turn * RAD), s = Math.sin(e.turn * RAD); for (let i = n; i < l.n; i++) for (const Q of [l.A, l.B]) { const j = i * 4, u = Q[j], v = Q[j + 2]; Q[j] = e.x + u * c - v * s; Q[j + 2] = e.z + u * s + v * c; }
    G.at(); F?.at(); if (near) { ctx.put(`entrance ${e.name}`, G); ctx.put(`entrance ${e.name}, small`, F, { feature: 0.03 }); }
  }
  if (LIFTS[id]) { const G = all ?? ctx.geo(), F = near ? ctx.geo() : null; lift({ ctx, G, F, near }, LIFTS[id]); if (near) { ctx.put('lift', G); ctx.put('lift, small', F, { feature: 0.03 }); } }
  if (all) ctx.put('entrances', all); ctx.wires('rails', L, { round: true });
};
