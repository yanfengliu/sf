import { shade } from '../../src/world/assets/landmarks/mesh.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { ISLAND, ROCKS, W, arc, flip } from './palace-plan.js';
import { away, length, pieces, skin, walk, wave } from './palace-shore.js';
import { agapanthus, clump, cushion, dice, fern, mix, pick, settle } from './plants.js';

// The palace's side of the lagoon of the Palace of Fine Arts: the boulders of its shore, ground cover that hangs over them, ferns and sedges on the bark, the island, stakes with a rope, stone desks that tell the story.
// Places: palace-plan.js. Shapes and colours: photographs (notes.md). Heights of the banks: laser scan of 2023, 2.3 to 2.5 m behind the boulders; the water stands at 1.64 m.
plain('pfaRock', 'rock', { weather: [0.3, 0.12, 0.3, 0] });
const WATER = 1.64, TAU = 2 * Math.PI, { cos, sin, hypot, min, max, floor, PI } = Math, PARTS = 4;

// ---- boulders: a cube of 26 corners, blown up to a ball and cut off by a few planes
const CUBE = (() => { const at = new Map(), P = [], F = [], put = (a, b, c) => { const k = `${a},${b},${c}`; if (!at.has(k)) { const l = hypot(a, b, c); at.set(k, P.length); P.push([a, b, c].map(v => v * (0.42 + 0.58 / l))); } return at.get(k); }; for (const [e, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-1, 1]) for (let i = -1; i < 1; i++) for (let j = -1; j < 1; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const p = [0, 0, 0]; p[e] = s; p[u] = a; p[v] = b; return put(...p); }); F.push(s > 0 ? q : q.reverse()); } return { P, F }; })();
const STONE = [0x8b8478, 0x7e786c, 0x938d80, 0x756e62, 0x867e72, 0x6f685d];
function boulder(G, R, x, y, z, a, h, b) {
  const cut = Array.from({ length: 5 }, () => { const t = R() * TAU, e = R() * 1.7 - 0.7, k = Math.sqrt(1 - min(0.98, e * e)); return [k * cos(t), e, k * sin(t), 0.55 + 0.34 * R()]; }), P = CUBE.P.map(p => { let [u, v, w] = p.map(q => q * (0.88 + 0.24 * R())); for (const [i, j, k, d] of cut) { const o = u * i + v * j + w * k - d; if (o > 0) { u -= i * o; v -= j * o; w -= k * o; } } return [u * a, v * h, w * b]; }), N = P.map(() => [0, 0, 0]);
  for (const f of CUBE.F) for (const [i, j, k] of [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]) { const [p, q, r] = [P[i], P[j], P[k]], ex = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], fx = r[0] - p[0], fy = r[1] - p[1], fz = r[2] - p[2], n = [ey * fz - ez * fy, ez * fx - ex * fz, ex * fy - ey * fx]; for (const t of [i, j, k]) { N[t][0] += n[0]; N[t][1] += n[1]; N[t][2] += n[2]; } }
  const [X, Z] = W(x, z), col = pick(R, STONE), s = G.n, seed = floor(R() * 255); G.at(X, y, Z, R() * TAU);
  P.forEach((p, i) => { const n = N[i], l = hypot(...n) || 1, up = y + p[1] - WATER; G.use(up < 0.16 ? mix(0x4c4a38, col, max(0, up / 0.16) * 0.5) : col, { sty: STY.pfaRock, rough: 0.9, seed, ao: max(0.35, min(1, 0.72 + p[1] / h * 0.4)) }); G.v(...p, n[0] / l, l === 1 && !n[1] ? 1 : n[1] / l, n[2] / l, p[0] + p[2] * 0.6, p[1]); });
  for (const f of CUBE.F) { G.t(s + f[0], s + f[1], s + f[2]); G.t(s + f[0], s + f[2], s + f[3]); } G.at();
}
function boulders(G) {
  const R = dice(7), put = (x, z, nx, nz, o, y, k) => boulder(G, R, x + nx * o, y, z + nz * o, k * (0.9 + 0.5 * R()), k * (0.62 + 0.3 * R()), k * (0.75 + 0.35 * R()));
  walk(ROCKS, () => 0.62 + 0.5 * R(), (x, z, nx, nz) => { put(x, z, nx, nz, -0.24 + 0.2 * R(), WATER + 0.08 * R(), 0.3 + 0.2 * R()); if (R() < 0.8) put(x, z, nx, nz, 0.18 + 0.22 * R(), 2.02 + 0.14 * R(), 0.26 + 0.17 * R()); if (R() < 0.24) put(x, z, nx, nz, 0.7 + 0.5 * R(), 2.3 + 0.08 * R(), 0.18 + 0.14 * R()); });
}
// The same shore from afar, and what shows between the boulders: a sloping band.
function bank(G, step, col, sink) {
  const row = []; walk(ROCKS, step, (x, z, nx, nz, s) => row.push([x, z, nx, nz, s])); const S = [[-0.42, 1.2, 0.5], [-0.34, WATER + 0.02, 0.6], [-0.1, 2.12, 0.92], [0.5, 2.42, 1], [1.1, 2.1, 1]], s = G.n;
  for (const [x, z, nx, nz, d] of row) S.forEach(([o, y, k], j) => { const [X, Z] = W(x + nx * (o + sink), z + nz * (o + sink)), [ax, az] = W(nx, nz), [bx, bz] = W(0, 0), up = j > 2 ? 0.95 : 0.35, h = Math.sqrt(1 - up * up), t = 0.5 + 0.5 * sin(d * 3.1) * cos(d * 1.7 + j); G.use(shade(mix(col[0], col[1], t), k), { sty: STY.pfaRock, rough: 0.92, ao: k }); G.v(X, y - sink * 0.6, Z, -(ax - bx) * h, up, -(az - bz) * h, d, y); });
  const m = S.length; for (let i = 0; i + 1 < row.length; i++) for (let j = 0; j + 1 < m; j++) { const a = s + i * m + j, b = a + m; G.t(a, a + 1, b + 1); G.t(a, b + 1, b); }
}

// ---- what grows on the bark behind the boulders, in PARTS pieces along the shore: yellow stonecrop over the stones, low bushes, ferns, sedges
const SEDUM = [0x6f7429, 0x96923a], MAT = [0x46582b, 0x66783a], GREY = [0x526147, 0x6f7c5d], DARK = [0x3b5228, 0x587237], FERN = [0x3f6328, 0x638a38], GOLD = [0x4d5a26, 0x7b7f3c, 0xa99b58], DEW = [0x4c6030, 0x75894a, 0x98a566];
function growth(Gs) {
  const R = dice(41), L = length(ROCKS); walk(ROCKS, 1.2, (x, z, nx, nz, s) => {
    const G = Gs[min(PARTS - 1, floor(s / L * PARTS))], put = (o, f) => { const [X, Z] = W(x + nx * o + 0.3 * (R() - 0.5), z + nz * o + 0.3 * (R() - 0.5)); f(X, Z, 2.36 + 0.05 * o); }, bed = wave(s * 0.13, s * 0.05);
    if (R() < 0.46) put(0.35 + 0.25 * R(), (X, Z, y) => cushion(G, R, X, Z, y - 0.12, { r: 0.4 + 0.25 * R(), h: 0.15 + 0.07 * R(), n: 64, leaf: 0.075, cols: bed > 0.45 ? SEDUM : MAT }));
    for (const o of [1.05, 1.95, 2.9]) { const k = R(); if (k < 0.17) put(o, (X, Z, y) => fern(G, R, X, Z, y, { high: 0.5, wide: 0.9, n: 9, cols: FERN })); else if (k < 0.26) put(o, (X, Z, y) => cushion(G, R, X, Z, y, { r: 0.42 + 0.3 * R(), h: 0.3 + 0.2 * R(), n: 96, leaf: 0.095, cols: R() < 0.5 ? DARK : GREY })); else if (k < 0.46) put(o, (X, Z, y) => clump(G, R, X, Z, y, { high: 0.48, wide: 0.75, n: 38, thick: 0.0064, cols: R() < 0.5 ? GOLD : DEW })); else if (k < 0.54) put(o, (X, Z, y) => cushion(G, R, X, Z, y, { r: 0.4 + 0.3 * R(), h: 0.13 + 0.08 * R(), n: 60, leaf: 0.08, cols: MAT })); }
  });
}
// Taller things before the two colonnades, in thickets with gaps between them: bushes of several heads, New Zealand flax with its stiff swords, lilies of the Nile in flower. k: share of the leaves, for the version from afar
const BUSH = [[0x2e4220, 0x4c6a2e], [0x39521f, 0x6b8634], [0x33462b, 0x5c7548]], FLAX = [[0x37461f, 0x5c7032, 0x8f9a52], [0x3f2f22, 0x664633, 0x8c6b48]], FREE = [[-71.4, 34.5], [-72.7, 33.3], [-69.2, 27.8], [69.2, 27.8]];
function tall(Gs, k = 1) {
  const R = dice(47), L = length(ROCKS); walk(ROCKS, 1.35, (x, z, nx, nz, s) => {
    const G = Gs[min(Gs.length - 1, floor(s / L * Gs.length))], roll = [R(), R(), R(), R()], thick = wave(s * 0.21 + 1.3, s * 0.083) * 0.6 + 0.4 * wave(s * 0.57, s * 0.31 + 2); if (Math.abs(x) < 39 && z > -6) return; // the shore before the rotunda stays low
    const o = 1.0 + 1.7 * roll[0], px = x + nx * o, pz = z + nz * o; if (FREE.some(([a, b]) => hypot(px - a, pz - b) < 2.6) || LINES.some(l => away(l, px, pz) < 1.0) || roll[1] > 0.25 + 1.1 * thick) return; const [X, Z] = W(px, pz), y = 2.34;
    if (roll[2] < 0.24) clump(G, R, X, Z, y, { high: 1.25 + 0.7 * roll[3], wide: 1.5 + 0.5 * roll[3], n: max(9, Math.round(38 * k)), thick: 0.024 / Math.sqrt(k), cols: FLAX[roll[3] < 0.72 ? 0 : 1], bow: 0.35 });
    else if (roll[2] < 0.46) for (let i = 0; i < 3; i++) { const [a, b] = W(px + 1.1 * (R() - 0.5), pz + 1.1 * (R() - 0.5)); agapanthus(G, R, a, b, y, { high: 0.8 + 0.2 * R(), stems: 3 + floor(5 * R()), col: roll[3] < 0.7 ? 0x6a74bb : 0xd9dbd2, k }); }
    else { const cols = BUSH[floor(roll[3] * 2.99)], r = 0.62 + 0.5 * R(); for (let i = 0; i < 4; i++) { const a = i * 1.9 + 6 * R(), d = i ? r * 0.75 : 0, [u, v] = W(px + d * cos(a), pz + d * sin(a)), q = i ? r * (0.55 + 0.3 * R()) : r; cushion(G, R, u, v, y - 0.05, { r: q, h: q * (1.05 + 0.45 * R()), n: Math.round(230 * q * k), leaf: 0.115 / Math.sqrt(k), cols }); } }
  });
}
function island(G) { const R = dice(43); walk([...ISLAND, ISLAND[0]], 1.35, (x, z, nx, nz) => { for (const o of [0.25, 1.15]) { const [X, Z] = W(x + nx * (o + 0.3 * R()), z + nz * (o + 0.3 * R())), k = R(); if (k < 0.5) clump(G, R, X, Z, 1.8, { high: 0.66, wide: 0.95, n: 40, thick: 0.007, cols: R() < 0.5 ? GOLD : DEW }); else if (k < 0.75) fern(G, R, X, Z, 1.85, { high: 0.6, wide: 1, cols: FERN }); else cushion(G, R, X, Z, 1.8, { r: 0.5, h: 0.45, n: 96, leaf: 0.095, cols: DARK }); } }); }
// The mass of those plants from afar.
function rows(step) { const L = []; walk(ROCKS, step * 1.2, (x, z, nx, nz, s) => { const q = wave(s * 0.9, s * 0.31), h = 0.33 + 0.16 * q, col = mix(0x5c6a35, 0x77833f, wave(s * 1.7, s)); L.push([[0.55, -0.2, 0.6], [0.95, h * 0.8, 0.9], [2.0, h, 1], [3.1, h * 0.8, 0.9], [3.5, -0.2, 0.6]].map(([o, k, l], j) => [x + nx * o, z + nz * o, 2.36 + 0.05 * o + k, mix(shade(col, l), 0x6a5240, j === 2 ? 0.2 : 0.35), l])); }); return L; }
function far(G, step) { const L = []; walk([...ISLAND, ISLAND[0]], step * 1.4, (x, z, nx, nz, s) => { const h = 0.66 + 0.16 * wave(s, s * 0.6), col = mix(0x52632f, 0x6f7d40, wave(s * 1.7, s)); L.push([[-0.2, -0.2, 0.6], [0, h * 0.8, 0.9], [0.8, h, 1], [1.5, h * 0.8, 0.9], [1.7, -0.2, 0.6]].map(([o, k, l]) => [x + nx * o, z + nz * o, 1.8 + k, shade(col, l), l])); }); skin(G, [...L, L[0]]); }
// Stakes and a rope on the lake side of the paths.
const PATH = [[34.6, -16.6], [33.9, -11.8], [32.3, -6.2], [32, 0], [33.8, 5.7], [35.9, 10.7], [37.1, 16.8], [37.3, 23.2], [35, 28.6], [29.6, 33.2]], LINES = [PATH, flip(PATH), arc(89.5, 24, 47.4, 16), flip(arc(89.5, 24, 47.4, 16)), [[69.9, 12], [69.9, 27]], [[-69.9, 27], [-69.9, 12]]];
function fence(L) { const R = dice(5); for (const line of LINES) { let last = null; walk(line, 2.3, (x, z) => { const [X, Z] = W(x + 0.1 * (R() - 0.5), z + 0.1 * (R() - 0.5)), y = 2.52, h = 0.78 + 0.08 * R(); L.use(0x8a7350).seg(X, y - 0.3, Z, X, y + h, Z, 0.034); const top = [X, y + h - 0.12, Z]; if (last) { const m = [(last[0] + X) / 2, (last[1] + top[1]) / 2 - 0.16, (last[2] + Z) / 2], q = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 0.045 : 0)); L.use(0xcfc6ae).path([last, q(last, m, 0.5), m, q(m, top, 0.5), top], 0.011); } last = top; }); } }
// A desk of cast stone with a dark plate that tells what one sees: [place, direction it faces (plan, degrees)].
function desks(G) { for (const [x, z, d] of [[69.2, 27.8, 90], [-69.2, 27.8, -90], [-26.6, 36.6, -20], [32.6, -14.4, 60], [-112.6, 92, 170]]) { const [X, Z] = W(x, z); G.at(X, 2.36, Z, (99.45 + d) * PI / 180); G.use(0x9b8d78, { sty: STY.pfaRock, rough: 0.9 }); const w = 0.48, a = 0.32, b = 0.62; G.quad(-w, -0.4, 0.34, w, -0.4, 0.34, w, a, 0.27, -w, a, 0.27); G.quad(w, -0.4, -0.34, -w, -0.4, -0.34, -w, b, -0.24, w, b, -0.24); G.quad8(w, -0.4, 0.34, w, -0.4, -0.34, w, b, -0.24, w, a, 0.27, 0, 0, 1, 0, 1, 1, 0, 1); G.quad8(-w, -0.4, -0.34, -w, -0.4, 0.34, -w, a, 0.27, -w, b, -0.24, 0, 0, 1, 0, 1, 1, 0, 1); G.quad(-w, a, 0.27, w, a, 0.27, w, b, -0.24, -w, b, -0.24); G.use(0x2b2f33, { sty: STY.smooth, rough: 0.35 }); G.quad(-w + 0.06, a + 0.045, 0.21, w - 0.06, a + 0.045, 0.21, w - 0.06, b - 0.022, -0.18, -w + 0.06, b - 0.022, -0.18); } G.at(); }

export default (ctx, near) => {
  const put = (name, G, o) => ctx.put(name, settle(G), o);
  const S = rows(2.6); if (!near) { const G = ctx.geo(), M = ctx.geo(); bank(G, 3.1, [0x7a7367, 0x5f5b4c], 0); desks(G); skin(M, S); far(M, 2.6); tall([M], 0.08); put('boulders from afar', G); put('plants from afar', M); return; }
  const A = ctx.geo(), B = ctx.geo(), I = ctx.geo(), J = ctx.geo(), L = ctx.thin(), P = Array.from({ length: PARTS }, () => ctx.geo()); bank(A, 2.4, [0x5f5846, 0x4b4536], 0.12); boulders(B); desks(A); fence(L); growth(P); island(I); far(J, 2.6);
  put('bank', A); put('boulders', B); const T = Array.from({ length: PARTS }, () => ctx.geo()); tall(T); T.forEach((G, i) => put('bushes and flax ' + i, G, { feature: 0.12 })); P.forEach((G, i) => { const M = ctx.geo(); skin(M, pieces(S, PARTS)[i]); put('plants from afar ' + i, M, { until: 13 }); put('plants ' + i, G, { feature: 0.064 }); }); put('island from afar', J, { until: 13 }); put('island', I, { feature: 0.064 }); ctx.wires('stakes and rope', L, { round: true });
};
