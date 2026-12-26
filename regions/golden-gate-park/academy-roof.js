import { hex, offset, shade } from '../../src/world/assets/landmarks/mesh.js';
import { noise } from '../../src/world/assets/landmarks/kit.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { dice, mix } from './garden.js';
import { BACK, BAYSIDE, BAYZ, BOXES, COURT, DECK, INNER, LANTERN, LIDS, LIFT, PORCH, SIDE, SLITS, SOIL, STACKS, TOP, turf, upright } from './academy.plan.js';

// The planted roof of the California Academy of Sciences: soil on seven hills, round skylights, the glass roof of the court, the platform for visitors. Axes and measures: academy.plan.js.
plain('caTurf', 'concrete', { weather: [0.16, 0, 0.2, 0] });
plain('caPaver', 'concrete', { joint: [0.76, 0.76, 0.012, 0.35], weather: [0.08, 0.05, 0.08, 0] });
plain('caGlass', 'concrete', { joint: [1.38, 1.84, 0.05, 0.45], weather: [0.03, 0.02, 0.03, 0] }); // panes with whitish dots, in frames: seen from above and, lit through, from below
const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math, EDGE = 40.3;

// Quad that takes its light from the direction N, whichever way it looks: glass seen from below. Panes one can stand under take N = north(G), half sky and half sunlit ground: the sun itself must not count there, for the renderer's short contact shadow darkens everything lit from behind that is nearer than 90 m, but for a white slit beside each rib.
export const north = G => [G.s, 0, -G.c];
export const through = (G, a, b, c, d, [u0, v0, u1, v1], N = [0, 1, 0]) => { const o = G.v(...a, ...N, u0, v0); G.v(...b, ...N, u1, v0); G.v(...c, ...N, u1, v1); G.v(...d, ...N, u0, v1); G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3); };

const smooth = (a, b, t) => { const k = max(0, min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
// What grows where: green cushions, dry grass between them, drifts in yellow flower; the hills are greener, with reddish-brown patches.
const tone = (x, z, near) => {
  const a = noise(x / 11 + 40, 1.5, z / 9), b = noise(x / 3.1, 7.5, z / 2.7 + 30), c = near ? noise(x / 0.9, 3.1, z / 0.8 + 11) : 0.5, y = noise(x / 13 + 9, 4.5, z / 10 + 70);
  const green = mix(0x2f381b, 0x4f5727, b * 0.35 + c * 0.65), dry = mix(0x46402a, 0x6c5f3a, c), k = 0.85 * smooth(0.42, 0.7, a * 0.42 + b * 0.3 + c * 0.28);
  const flat = mix(mix(green, dry, k), 0x5e5722, 0.5 * smooth(0.58, 0.76, y) * (0.4 + 0.6 * c)), h = smooth(0.4, 1.8, turf(x, z) - SOIL); if (!h) return flat;
  return mix(flat, mix(mix(0x2e3a1c, 0x4d5529, 0.3 * b + 0.7 * c), 0x453520, (0.25 + 0.6 * c) * smooth(0.5, 0.7, noise(x / 6 + 3, 8.5, z / 5 + 21))), 0.8 * h);
};
const bare = (x, z) => (x > COURT[0] - 0.4 && x < COURT[1] + 0.4 && z > COURT[2] - 0.4 && z < COURT[3] + 0.4) || (x > DECK[0] && x < DECK[1] && z > DECK[2] && z < DECK[3]) || (abs(x) < PORCH && z > INNER) || (abs(x) > BAYSIDE && z > BAYZ[0] && z < BAYZ[1]) || (abs(x) < 11.3 && z < -41);
const lines = (P, step) => P.flatMap((p, i) => { if (i === P.length - 1) return [p]; const n = max(1, ceil((P[i + 1] - p) / step - 0.2)); return Array.from({ length: n }, (_, k) => p + (P[i + 1] - p) * k / n); });

// Distance from the platform for visitors; from there the meadow is seen close by.
const away = (x, z) => hypot(max(DECK[0] - x, 0, x - DECK[1]), max(DECK[2] - z, 0, z - DECK[3])), dense = d => Math.exp(-((d / 7) ** 1.15));
let soil = null; // height of the soil as it is drawn, between the corners of its net
function field(G, near) {
  const step = near ? 1.05 : 3.4, fine = (P, lo, hi) => near ? P.flatMap((p, i) => { const q = P[i + 1]; return q !== undefined && p >= lo && q <= hi && q - p > 0.7 ? [p, (p + q) / 2] : [p]; }) : P, X = fine(lines([-SIDE, -BAYSIDE, -PORCH, -11.3, 0, 11.3, PORCH, DECK[0], DECK[1], BAYSIDE, SIDE], step), 9, 50), Z = fine(lines([BACK, -41, BAYZ[0], -11.2, 3.6, 18.6, BAYZ[1], DECK[2], INNER, DECK[3], EDGE], step), 14, EDGE), id = new Int32Array(X.length * Z.length).fill(-1);
  const bump = near ? (x, z) => 0.24 * (noise(x / 1.9, 5.2, z / 1.7) - 0.5) + 0.2 * (noise(x / 0.9 + 5, 2.2, z / 0.95) - 0.5) : () => 0, high = (a, b) => turf(a, b) + bump(a, b);
  G.use(0x4a4a26, { sty: STY.caTurf, rough: 0.96 });
  const at = (i, j) => { const k = j * X.length + i; if (id[k] >= 0) return id[k]; const x = X[i], z = Z[j], e = near ? 0.5 : 1.4, nx = (high(x - e, z) - high(x + e, z)) / (2 * e), nz = (high(x, z - e) - high(x, z + e)) / (2 * e), l = hypot(nx, 1, nz); G.C = hex(tone(x, z, near), 0.96); G.ao = near ? floor(127 - 45 * dense(away(x, z))) : 127; return id[k] = G.v(x, high(x, z), z, nx / l, 1 / l, nz / l, x, z); };
  for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < X.length; i++) { if (bare((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2)) continue; const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); G.t(d, c, b); G.t(d, b, a); }
  const find = (L, v) => { let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= v ? a = m : b = m; } return a; };
  soil = (x, z) => { const i = find(X, x), j = find(Z, z), s = (x - X[i]) / (X[i + 1] - X[i]), t = (z - Z[j]) / (Z[j + 1] - Z[j]), b = high(X[i + 1], Z[j]), d = high(X[i], Z[j + 1]); if (s + t > 1) { const c = high(X[i + 1], Z[j + 1]); return c + (1 - s) * (d - c) + (1 - t) * (b - c); } const a = high(X[i], Z[j]); return a + s * (b - a) + t * (d - a); };
}
// The kerb of pale metal that holds the soil, all round.
const KERB = [[-SIDE, EDGE], [-PORCH, EDGE], [-PORCH, INNER], [PORCH, INNER], [PORCH, EDGE], [SIDE, EDGE], [SIDE, BAYZ[1]], [BAYSIDE, BAYZ[1]], [BAYSIDE, BAYZ[0]], [SIDE, BAYZ[0]], [SIDE, BACK], [11.3, BACK], [11.3, -41], [-11.3, -41], [-11.3, BACK], [-SIDE, BACK], [-SIDE, BAYZ[0]], [-BAYSIDE, BAYZ[0]], [-BAYSIDE, BAYZ[1]], [-SIDE, BAYZ[1]]];
function kerb(G) { const Q = offset(KERB, -0.24), y = SOIL + 0.13; G.use(0x70756f, { sty: STY.smooth, rough: 0.6 }); G.loft(KERB, TOP - 0.05, KERB, y); G.ring(KERB, Q, y); G.loft(Q.slice().reverse(), y - 0.3, Q.slice().reverse(), y); }

const taken = (x, z) => bare(x, z) || LIDS.some(l => abs(l[0] - x) < 0.9 && abs(l[1] - z) < 0.9) || SLITS.some(s => x > s[0] - 0.2 && x < s[1] + 0.2 && z > s[2] - 0.2 && z < s[3] + 0.2);
// Cushions of leaves and stalks over the whole roof, thinner where the meadow of the platform begins.
function plants(G) {
  const R = dice(77); let n = 0; G.use(0x4a5a26, { sty: STY.ggLeaf, rough: 0.8 });
  while (n++ < 9000) { const x = (R() * 2 - 1) * SIDE, z = BACK + R() * (EDGE - BACK); if (R() > smooth(5, 19, away(x, z)) || taken(x, z)) continue;
    const y = soil(x, z) - 0.05, T = tone(x, z, true), tall = noise(x / 6, 9.1, z / 6), k = 4 + floor(R() * 3), h = 0.14 + 0.42 * tall * R(), flower = R() < 0.05 ? [0x8d7c26, 0x86836c, 0x6e4a62][floor(R() * 3)] : 0;
    for (let i = 0; i < k; i++) { const a = i * 2.4 + R(), c = cos(a), s = sin(a), r = 0.05 + 0.16 * R(), w = 0.05 + 0.07 * R(), l = 0.12 + 0.24 * R(), t = 0.75 + 0.6 * R(), X = x + c * r, Z = z + s * r; G.C = hex(flower && i === 0 ? flower : shade(T, t), 0.8); G.ao = 80; const o = G.v(X - s * w, y, Z + c * w, c * 0.35, 0.9, s * 0.35, 0, 0); G.v(X + s * w, y, Z - c * w, c * 0.35, 0.9, s * 0.35, 1, 0); G.ao = 127; G.v(X + c * l, y + h * (0.6 + 0.5 * R()), Z + s * l, c * 0.2, 0.96, s * 0.2, 0.5, 1); G.t(o, o + 2, o + 1); } }
}
// The meadow as visitors see it from the platform: blades of grass and straw, leaves close to the soil, flowers in drifts, each denser and lower or taller by patches. Blades turn their face to the platform.
function meadow(G) {
  const R = dice(78), D = DECK; G.use(0x4a5a26, { sty: STY.ggLeaf, rough: 0.85 });
  const tri = (a, b, c, N, col, lo) => { G.C = hex(col, 0.85); G.ao = lo; const o = G.v(...a, ...N, 0, 0); G.v(...b, ...N, 1, 0); G.ao = 127; G.v(...c, ...N, 0.5, 1); G.t(o, o + 1, o + 2); };
  for (let i = floor(D[0] - 24); i < D[1] + 24; i++) for (let j = floor(D[2] - 24); j < EDGE; j++) {
    const d0 = away(i + 0.5, j + 0.5); if (d0 > 23.5) continue; const clump = 0.35 + 1.3 * smooth(0.34, 0.66, noise(i / 1.7, 6.2, j / 1.7)), n = 150 * dense(d0) * clump, high = 0.35 + 1.1 * noise(i / 4.4, 2.6, j / 4.1), drift = smooth(0.56, 0.72, noise(i / 3.8 + 50, 3.3, j / 3.4)), sort = noise(i / 9 + 7, 1.1, j / 9);
    for (let q = 0; q < n; q++) {
      const x = i + R(), z = j + R(), kind = R(), d = away(x, z); if (d < 0.04 || z > EDGE - 0.3 || taken(x, z)) continue; const y = soil(x, z) - 0.015, T = tone(x, z, true), t = 0.72 + 0.75 * R();
      if (kind < 0.36) { const a = 6.283 * R(), c = cos(a), s = sin(a), l = 0.06 + 0.09 * R(), w = 0.018 + 0.02 * R(), e = 0.12 + 0.75 * R(), h = 0.05 * R(); tri([x - s * w, y + h, z + c * w], [x + c * l * cos(e), y + h + l * sin(e), z + s * l * cos(e)], [x + s * w, y + h, z - c * w], [-c * 0.3, 0.92, -s * 0.3], shade(mix(T, 0x3e5a22, 0.5), t), 90); continue; }
      const nx = max(D[0], min(D[1], x)) - x, nz = max(D[2], min(D[3], z)) - z, v = Math.atan2(nz, nx) + (R() - 0.5) * 1.9, c = cos(v), s = sin(v), a = 6.283 * R(), h = (0.1 + 0.22 * R()) * high, l = h * (0.1 + 0.5 * R()), w = 0.006 + 0.006 * R(), X = x + cos(a) * l, Z = z + sin(a) * l, straw = R() < 0.36; // (c, s) looks to the platform, (s, -c) runs to the right for somebody who stands there
      tri([x - s * w, y, z + c * w], [x + s * w, y, z - c * w], [X, y + h, Z], [c * 0.25, 0.94, s * 0.25], shade(straw ? mix(T, 0x9a8450, 0.6) : mix(T, 0x4f6a28, 0.35), t), 62);
      if (kind > 1 - 0.16 * drift) { const f = 0.012 + 0.014 * R(), col = shade(sort < 0.42 ? 0xc4971e : sort < 0.5 ? 0xb9b7a4 : sort < 0.6 ? 0xb65f1a : 0x7d4f86, 0.8 + 0.4 * R()), Y = y + h * 1.02; tri([X - s * f, Y - f * 0.5, Z + c * f], [X + s * f, Y - f * 0.5, Z - c * f], [X, Y + f * 1.3, Z], [c * 0.3, 0.92, s * 0.3], col, 120); tri([X - s * f, Y + f * 0.6, Z + c * f], [X, Y - f * 1.2, Z], [X + s * f, Y + f * 0.6, Z - c * f], [c * 0.3, 0.92, s * 0.3], col, 120); }
    }
  }
}

// Something round standing on the slope: prof = [[distance from the middle, height above the soil, colour], …], from outside to the middle. lean: radians by which it is tipped about its uphill edge.
function round(G, x, z, prof, seg, { lean = 0, r = 0.7 } = {}) {
  const n = upright(x, z), y = turf(x, z), l = hypot(n[0], n[2]) || 1, d = l > 0.02 ? [n[0] / l, 0, n[2] / l] : [0, 0, 1], t = [d[2], 0, -d[0]], q = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]], s = Math.sign(q[0] * d[0] + q[2] * d[2]) || 1, D = q.map(v => v * s), c = cos(lean), e = sin(lean);
  const at = (rad, h, a) => { const u = rad * cos(a), v0 = rad * sin(a) + r, v = lean ? v0 * c - h * e - r : v0 - r, w = lean ? v0 * e + h * c : h; return [x + t[0] * u + D[0] * v + n[0] * w, y + t[1] * u + D[1] * v + n[1] * w, z + t[2] * u + D[2] * v + n[2] * w]; }, turn = (t[1] * D[2] - t[2] * D[1]) * n[0] + (t[2] * D[0] - t[0] * D[2]) * n[1] + (t[0] * D[1] - t[1] * D[0]) * n[2] > 0 ? 1 : -1;
  for (let k = 0; k + 1 < prof.length; k++) { const [r0, h0, col] = prof[k], [r1, h1] = prof[k + 1]; if (col !== undefined) G.use(col, { sty: STY.smooth, rough: 0.35 }); for (let i = 0; i < seg; i++) { const a = turn * i / seg * 2 * PI, b = turn * (i + 1) / seg * 2 * PI; if (r1 < 1e-3) G.tri(...at(r0, h0, a), ...at(r0, h0, b), ...at(0, h1, 0)); else G.quad(...at(r0, h0, a), ...at(r0, h0, b), ...at(r1, h1, b), ...at(r1, h1, a)); } }
}
function lids(G, near) {
  LIDS.forEach(([x, z, r], i) => {
    if (!near) return round(G, x, z, [[r * 1.08, 0.02, 0xb4b9b6], [0, 0.42]], 6);
    const open = r === 0.66 && i % 13 === 3 && hypot(x - 29.1, z - 2.5) > 5 && x > 15; round(G, x, z, [[r * 1.14, -0.12, 0x6d726f], [r * 1.14, 0.2, 0x858a87], [r * 1.02, 0.24, 0x5a5f5d], [r * 0.99, 0.18, open ? 0x0c0f10 : 0xb4b9b6], ...(open ? [[0, 0.17]] : [[r * 0.8, 0.27], [r * 0.45, 0.33], [0, 0.35]])], 16);
    if (open) round(G, x, z, [[r * 1.04, 0.24, 0x858a87], [r * 1.04, 0.3, 0xb4b9b6], [r * 0.6, 0.38], [0, 0.41]], 16, { lean: 0.6, r });
  });
  // long windows in the two small hills at the back: three sashes each, lying on the slope
  for (const [a, b, c, d] of SLITS) for (let k = 0; k < 3; k++) { const p = c + (d - c) * k / 3 + 0.05, q = c + (d - c) * (k + 1) / 3 - 0.05, n = near ? 4 : 2, m = near ? 3 : 1, y = (x, z) => turf(x, z) + 0.16, w = near ? 0.09 : 0; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const z0 = p + (q - p) * j / n, z1 = p + (q - p) * (j + 1) / n, x0 = a + (b - a) * i / m, x1 = a + (b - a) * (i + 1) / m; G.use(0x39454a, { sty: STY.smooth, rough: 0.16 }); G.quad(x0, y(x0, z1), z1, x1, y(x1, z1), z1, x1, y(x1, z0), z0, x0, y(x0, z0), z0); }
    if (near) { G.use(0x7d827f, { sty: STY.smooth, rough: 0.5 }); for (const x of [a, b]) for (let j = 0; j < n; j++) { const z0 = p + (q - p) * j / n, z1 = p + (q - p) * (j + 1) / n; G.beam(x, y(x, z0) - 0.06, z0, x, y(x, z1) - 0.06, z1, w, 0.2); } for (const z of [p, q]) for (let i = 0; i < m; i++) { const x0 = a + (b - a) * i / m, x1 = a + (b - a) * (i + 1) / m; G.beam(x0, y(x0, z) - 0.06, z, x1, y(x1, z) - 0.06, z, w, 0.2); } } }
}

// The glass roof over the court: from its rim, which follows the hollows, up to a flat lantern in the middle.
function court(G, S, near) {
  const [a, b, c, d] = COURT, [p, q, r, s] = LANTERN, nx = near ? 8 : 3, nz = near ? 16 : 6, M = 88.46, loop = [], push = (x, z, u, w) => loop.push([x, z, u, w]), L = (k, n) => k / n;
  for (let i = 0; i < nx; i++) push(a + (b - a) * L(i, nx), d, p + (q - p) * L(i, nx), s); for (let i = 0; i < nz; i++) push(b, d + (c - d) * L(i, nz), q, s + (r - s) * L(i, nz)); for (let i = 0; i < nx; i++) push(b + (a - b) * L(i, nx), c, q + (p - q) * L(i, nx), r); for (let i = 0; i < nz; i++) push(a, c + (d - c) * L(i, nz), p, r + (s - r) * L(i, nz));
  const n = loop.length, w = 0.32, out = loop.map(([x, z]) => [x + (x === a ? -w : x === b ? w : 0), z + (z === c ? -w : z === d ? w : 0)]), Y = out.map(([x, z]) => turf(x, z) + 0.3), J = i => (i + 1) % n, row = near ? 4 : 1;
  for (let i = 0; i < n; i++) { const j = J(i), [x0, z0, u0, w0] = loop[i], [x1, z1, u1, w1] = loop[j], [o0, e0] = out[i], [o1, e1] = out[j], y0 = Y[i], y1 = Y[j];
    G.use(0x858b89, { sty: STY.smooth, rough: 0.55 }); G.quad(o0, y0 - 0.7, e0, o1, y1 - 0.7, e1, o1, y1, e1, o0, y0, e0); G.quad(o0, y0, e0, o1, y1, e1, x1, y1, z1, x0, y0, z0); G.quad(x1, y1 - 0.5, z1, x0, y0 - 0.5, z0, x0, y0, z0, x1, y1, z1);
    for (let k = 0; k < row; k++) { const t = k / row, v = (k + 1) / row, P = (X, Z, U, V, y, f) => [X + (U - X) * f, y - 0.32 + (M - y + 0.32) * (f - 0.10 * sin(f * PI)), Z + (V - Z) * f], A = P(x0, z0, u0, w0, y0, t), B = P(x1, z1, u1, w1, y1, t), C = P(x1, z1, u1, w1, y1, v), D = P(x0, z0, u0, w0, y0, v), uv = [0, k * 1.84, 1.38, k * 1.84 + 1.84]; S.use(0x74878a, { sty: STY.caGlass, rough: 0.3 }); S.quad8(...A, ...B, ...C, ...D, uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
      S.use(0x8f9c9b, { sty: STY.caGlass, rough: 0.6 }); const h = e => [e[0], e[1] + 0.012, e[2]]; through(S, h(D), h(C), h(B), h(A), [0, 1.84, 1.38, 0]); if (near) { G.use(0x9a9f9c, { sty: STY.smooth, rough: 0.5 }); G.beam(A[0], A[1] + 0.02, A[2], D[0], D[1] + 0.02, D[2], 0.06, 0.14); if (k) G.beam(A[0], A[1] + 0.02, A[2], B[0], B[1] + 0.02, B[2], 0.05, 0.1); } } }
  G.use(0x9a9f9c, { sty: STY.smooth, rough: 0.5 }); const T = 89.05, box = [[p, s], [q, s], [q, r], [p, r]]; G.loft(box, M - 0.16, box, T); S.use(0xa9b4b3, { sty: STY.caGlass, rough: 0.3 }); S.quad(p, T, s, q, T, s, q, T, r, p, T, r, 0, 0, 1.38 * 8, 1.84 * 8); S.use(0x9ba6a4, { sty: STY.caGlass, rough: 0.6 }); through(S, [p, T + 0.012, r], [q, T + 0.012, r], [q, T + 0.012, s], [p, T + 0.012, s], [0, 0, 1.38 * 8, 1.84 * 8]); if (near) { G.use(0x9a9f9c, { sty: STY.smooth, rough: 0.5 }); for (let i = 1; i < 8; i++) G.box(p, T, r + (s - r) * i / 8 - 0.03, q, T + 0.05, r + (s - r) * i / 8 + 0.03); }
}

// The platform on which visitors stand, with the glass lift and the stair down.
function deck(G, wire, near) {
  const [a, b, c, d, y] = DECK, [e, f, g, h, t] = LIFT, SIDEC = 0x77756e, FLOORC = 0x807d74, hole = [22.2, 30, 30.2, 32.3];
  G.use(SIDEC, { sty: STY.concrete, rough: 0.9 }); G.box(a, SOIL - 0.6, c, b, y, d, 'bt'); G.use(FLOORC, { sty: STY.caPaver, rough: 0.9 }); const flat = (x0, x1, z0, z1, Y = y) => G.quad(x0, Y, z1, x1, Y, z1, x1, Y, z0, x0, Y, z0, x0, -z1, x1, -z0);
  if (near) { flat(a, hole[0], c, d); flat(hole[1], b, c, d); flat(hole[0], hole[1], c, hole[2]); flat(hole[0], hole[1], hole[3], d); for (let i = 0; i < 12; i++) { const x1 = hole[1] - i * 0.3, Y = y - (i + 1) * 0.17; flat(i === 11 ? hole[0] : x1 - 0.3, x1, hole[2], hole[3], Y); G.quad(x1, Y, hole[2], x1, Y, hole[3], x1, Y + 0.17, hole[3], x1, Y + 0.17, hole[2]); } G.use(0x5c5a54, { sty: STY.concrete, rough: 0.9 }); G.quad(hole[0], y - 2.1, hole[2], hole[1], y - 2.1, hole[2], hole[1], y, hole[2], hole[0], y, hole[2]); G.quad(hole[1], y - 2.1, hole[3], hole[0], y - 2.1, hole[3], hole[0], y, hole[3], hole[1], y, hole[3]); G.quad(hole[0], y - 2.1, hole[3], hole[0], y - 2.1, hole[2], hole[0], y, hole[2], hole[0], y, hole[3]); } else flat(a, b, c, d);
  G.use(FLOORC, { sty: STY.caPaver, rough: 0.9 }); G.box(b, SOIL - 0.3, 24.2, 44.4, 89.32, 25.9, 'bl');
  // the lift: a tower of clear panes in a white frame, the red cabin inside
  G.use(0x5a6a6d, { sty: STY.smooth, rough: 0.16 }); G.box(e + 0.1, y + 0.02, g + 0.1, f - 0.1, t - 0.1, h - 0.1); G.use(0x9c2f28, { sty: STY.smooth, rough: 0.5 }); const mid = (e + f) / 2; for (const [z, k] of [[h - 0.08, 1], [g + 0.08, -1]]) { const x0 = mid - 0.85, x1 = mid + 0.85; k > 0 ? G.quad(x0, y + 0.06, z, x1, y + 0.06, z, x1, y + 2.5, z, x0, y + 2.5, z) : G.quad(x1, y + 0.06, z, x0, y + 0.06, z, x0, y + 2.5, z, x1, y + 2.5, z); }
  G.use(0xb3b6b1, { sty: STY.smooth, rough: 0.5 }); const w = 0.13; G.box(e - 0.05, t - 0.16, g - 0.05, f + 0.05, t, h + 0.05, ''); if (near) { for (const x of [e, e + (f - e) / 3, e + (f - e) * 2 / 3, f - w]) for (const z of [g, h - w]) G.box(x, y, z, x + w, t - 0.16, z + w); for (const x of [e, f - w]) G.box(x, y, (g + h) / 2 - w / 2, x + w, t - 0.16, (g + h) / 2 + w / 2); for (const k of [1.25, 2.5, 3.75]) { for (const z of [g, h - w]) G.box(e + w, y + k, z + 0.02, f - w, y + k + 0.08, z + w - 0.02, ''); for (const x of [e, f - w]) G.box(x + 0.02, y + k, g + w, x + w - 0.02, y + k + 0.08, h - w, ''); } } else for (const x of [e, f - w]) for (const z of [g, h - w]) G.box(x, y, z, x + w, t - 0.16, z + w);
  const rail = P => { for (let i = 0; i + 1 < P.length; i++) { const [x0, z0] = P[i], [x1, z1] = P[i + 1], l = hypot(x1 - x0, z1 - z0), n = max(1, Math.round(l / (near ? 1.5 : 4.4))); for (const k of near ? [0.14, 0.42, 0.7, 1.08] : [1.08]) wire([x0, y + k, z0], [x1, y + k, z1], k > 1 ? 0.03 : 0.012, 0xaeb1ac); for (let j = 0; j < n; j++) wire([x0 + (x1 - x0) * j / n, y, z0 + (z1 - z0) * j / n], [x0 + (x1 - x0) * j / n, y + 1.08, z0 + (z1 - z0) * j / n], 0.022, 0xaeb1ac); } };
  rail([[b - 0.1, 24.1], [b - 0.1, c + 0.1], [a + 0.1, c + 0.1], [a + 0.1, d - 0.1], [b - 0.1, d - 0.1], [b - 0.1, 26]]); if (near) rail([[30, 30.1], [22.1, 30.1], [22.1, 32.4], [30, 32.4]]);
}

export function roof(ctx, near, F, wire) {
  const T = ctx.geo(), G = ctx.geo(), S = ctx.geo(); for (const g of [T, G, S]) F(g);
  field(T, near); kerb(G); lids(G, near); court(G, S, near); deck(G, wire, near);
  G.use(0x5d625f, { sty: STY.louvre, rough: 0.6 }); for (const [a, b, c, d, y] of BOXES) G.box(a, SOIL - 0.3, c, b, y, d); G.use(0x4c504e, { sty: STY.smooth, rough: 0.6 }); for (const [x, z] of STACKS) G.box(x - 0.6, SOIL - 0.3, z - 0.55, x + 0.6, 93.4, z + 0.55);
  if (near) for (const k of [-1, 1]) for (let i = 0; i <= 14; i++) { const x = k * (30.4 + i * 2.06); wire([x, SOIL, -42.45], [x, 89.95, -42.45], 0.018, 0x8d918e); if (i) wire([x - k * 2.06, 89.9, -42.45], [x, 89.9, -42.45], 0.01, 0x8d918e); }
  ctx.put('planted roof', T, {}); ctx.put('roof fittings', G, {}); ctx.put('glass of the court', S, { shadow: false });
  if (near) { const P = ctx.geo(), M = ctx.geo(); F(P); F(M); plants(P); meadow(M); ctx.put('plants on the roof', P, { feature: 0.16, shadow: false }); ctx.put('meadow at the platform', M, { feature: 0.045, shadow: false }); }
}
