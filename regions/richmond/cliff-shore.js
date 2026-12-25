import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { shift } from '../../src/world/assets/landmarks/kit.js';
import { rubble } from '../../src/world/assets/landmarks/rocks.js';
import { cushion, dice, mix, pick } from '../marina/plants.js';
import { CH } from './cliff-plan.js';
import { BANK, EDGE, ROAD, SEAWARD, SOUTH } from './cliff-lines.js';
import { BANKS, ROCK } from './cliff-scan.js';
import { clamp, even, noise, scan, skin } from './relief.js';
import { rim } from './cliff-sea.js';

// The plaza of the Cliff House over the rocks (an entry of its own): the parapet of posts and panels on its retaining wall, the path to the lookout and on to the sidewalk, the bank with ice plants and the old wall that carries the road. Lines and heights: cliff-lines.js, cliff-scan.js.
plain('chSoil', 'rock', { weather: [0.2, 0.05, 0.22, 0] });
const { hypot, atan2, round, max, min } = Math, flat = P => P.map(p => p.slice(0, 2));
// Places in even steps along a line with heights: [u, v, turn, height, length up to it].
const posts = (P, step) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = D.at(-1), n = max(1, round(L / step)); return Array.from({ length: n + 1 }, (_, k) => { const s = L * k / n; let i = 1; while (i < P.length - 1 && D[i] < s - 1e-6) i++; const t = (s - D[i - 1]) / (D[i] - D[i - 1]), a = P[i - 1], b = P[i], q = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t); return [q[0], q[1], atan2(a[1] - b[1], b[0] - a[0]), q[2], s]; }); };
// The piece of such a line between two of its lengths, with the places where it bends.
const part = (P, s0, s1) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const at = s => { let i = 1; while (i < P.length - 1 && D[i] < s) i++; const t = (s - D[i - 1]) / (D[i] - D[i - 1]); return P[i].map((v, k) => P[i - 1][k] + (v - P[i - 1][k]) * t); }; return [at(s0), ...P.filter((_, i) => D[i] > s0 + 0.05 && D[i] < s1 - 0.05), at(s1)]; };

// One stretch of the parapet, seen from the sea (left to right). high: its height over the ground behind it; deep: how far its foundation reaches down.
function parapet(G, H, F, P, high, deep) {
  const Q = flat(P), top = P.map(p => p[2]), foot = i => top[i] - high; G.use(0xa8a294, { sty: STY.concrete, rough: 0.9 }); rim(G, Q, min(...top) - high - 0.1, top, 0.24);
  G.use(0xa19b8d, { sty: STY.chFin, rough: 0.95 }); CH(G); const O = shift(Q, 0.1), B = shift(Q, 0.75); for (let i = 0; i + 1 < P.length; i++) { const a = B[i], b = B[i + 1], c = O[i + 1], d = O[i], l = hypot(b[0] - a[0], b[1] - a[1]), h0 = foot(i), h1 = foot(i + 1); G.quad(a[0], h0 - deep, a[1], b[0], h1 - deep, b[1], c[0], h1, c[1], d[0], h0, d[1], 0, h0 - deep, l, h0); G.quad(d[0], h0, d[1], c[0], h1, c[1], Q[i + 1][0], h1, Q[i + 1][1], Q[i][0], h0, Q[i][1]); }
  const N = posts(P, 3.4); for (const [u, v, r, y] of N) { CH(H, u, v, r); H.use(0xaca698, { sty: STY.concrete, rough: 0.9 }); H.box(-0.2, y - high - 0.4, -0.32, 0.2, y + 0.05, 0.08); H.use(0xb2ac9f, { sty: STY.concrete, rough: 0.9 }); H.box(-0.24, y + 0.05, -0.36, 0.24, y + 0.13, 0.12, ''); }
  if (F) for (let i = 0; i + 1 < N.length; i++) { // raised frames round the panels, on both sides, bent and tilted with the wall
    const line = part(P, N[i][4] + 0.2, N[i + 1][4] - 0.2); F.use(0xb0aa9c, { sty: STY.concrete, rough: 0.9 });
    for (let k = 0; k + 1 < line.length; k++) {
      const a = line[k], b = line[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]), n = F.n, y = a[2]; if (l < 0.02) continue; CH(F, a[0], a[1], atan2(a[1] - b[1], b[0] - a[0]));
      for (const [z0, z1, q] of [[0, 0.05, 'k'], [-0.29, -0.24, 'f']]) { F.box(0, y - 0.16, z0, l, y + 0.03, z1, q); F.box(0, y - high + 0.13, z0, l, y - high + 0.38, z1, q); if (!k) F.box(0, y - high + 0.38, z0, 0.14, y - 0.16, z1, q); if (k + 2 === line.length) F.box(l - 0.14, y - high + 0.38, z0, l, y - 0.16, z1, q); }
      const [ax, , az] = CH.w(a[0], 0, a[1]), [bx, , bz] = CH.w(b[0], 0, b[1]), dx = bx - ax, dz = bz - az, d2 = dx * dx + dz * dz; if (b[2] !== y) for (let q = n; q < F.n; q++) F.P[q * 3 + 1] += (b[2] - y) * ((F.P[q * 3] - ax) * dx + (F.P[q * 3 + 2] - az) * dz) / d2;
    }
  }
}

// ---- the old wall that carries the road: at the white stair a coat of plaster that is coming off, further on rough stone
const PLASTER = ROAD.slice(0, 5), STONES = ROAD.slice(4);
function oldWall(H, S, near) {
  const face = (P, col, sty, m) => { // one net of places, each with its own colour
    const L = []; for (let i = 0; i + 1 < P.length; i++) { const A = P[i], B = P[i + 1], n = max(1, round(hypot(B[0] - A[0], B[1] - A[1]) / (near ? 0.55 : 3))); for (let k = 0; k < n; k++) L.push(A.map((a, d) => a + (B[d] - a) * k / n)); } L.push(P.at(-1));
    const o = H.n; let s = 0; L.forEach((p, i) => { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) s += hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); // outside: to the left when one walks south
      for (let j = 0; j <= m; j++) { const y = 16.6 + (p[2] - 16.6) * j / m, d = 0.05 * (p[2] - y) + (near ? 0.12 * (noise(p[0] * 1.3, y * 1.1, p[1] * 1.3) - 0.5) : 0), q = [p[0] + nx * d, y, p[1] + nz * d]; H.use(col(q), { sty, rough: 0.95 }); H.v(...q, nx, 0.05, nz, s, y); } });
    for (let i = 0; i + 1 < L.length; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; H.t(a, b, b + 1); H.t(a, b + 1, a + 1); }
  };
  CH(H); face(PLASTER, ([u, y, v]) => { const a = clamp(noise(u * 0.55, y * 0.6, v * 0.55) * 1.9 - 0.45), off = clamp((noise(u * 0.9 + 5, y * 1.3, v * 0.9) - 0.63) * 14); return mix(mix(0xa39577, 0x897a5f, a), 0x74654c, off * 0.8); }, STY.chFin, near ? 9 : 2); face(STONES, ([u, y, v]) => mix(0x9a8d72, 0x85775d, noise(u, y, v)), STY.chRubble, near ? 5 : 2);
  H.use(0x93866d, { sty: STY.concrete, rough: 0.95 }); rim(H, flat(ROAD), 19, ROAD.map(p => p[2] + 0.03), 0.45); if (!S) return;
  for (let i = 0; i + 1 < STONES.length - 2; i++) { const a = STONES[i], b = STONES[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), lo = [20.2, 19.7, 19.9, 19.6, 19.5, 19.4, 18.4, 18][i] ?? 18; CH(S, a[0], a[1], atan2(a[1] - b[1], b[0] - a[0])); rubble(S, 0, l, () => lo, x => a[2] + (b[2] - a[2]) * x / l - 0.02, 0.07, 1, { size: [0.5, 0.3], joint: 0.035, out: 0.035, fine: 0.7, seed: 11 + i, colours: [[0x9b8a6c, 4], [0x857458, 3], [0xa89a80, 2], [0x75694f, 2], [0x8c8474, 1]] }); }
}

// ---- the bank of ice plants between the path and the wall, the rock at the lookout
const LOW = even(BANK, 45), HIGH = even([[10.7, 27.3], [10.85, 28.5], [11.4, 33], [12.2, 38], [12.4, 44], [12.35, 50], [12.55, 55], [12.75, 60], [12.95, 65], [13.2, 69], [13.4, 70.6]], 45);
const plants = (u, v, y) => noise(u * 0.55 + 3, y * 0.8, v * 0.42) * 0.65 + noise(u * 1.9, y, v * 1.7 + 7) * 0.35;
function bank(G, near) {
  const bump = (u, y, v) => near ? 0.24 * (noise(u * 2.1, y * 2, v * 2.1) - 0.5) + 0.1 * (noise(u * 5.3, y * 5, v * 5.3) - 0.5) : 0;
  const green = (u, y, v) => mix(0x5a5f2c, 0x4a5526, clamp(noise(u * 3, y, v * 3) * 1.6 - 0.3)), bare = (u, y, v) => mix(0x82745c, 0x665a47, clamp(noise(u * 2.2, y * 3, v * 2.2) * 1.8 - 0.4));
  CH(G); skin(G, scan(BANKS, 6), LOW, HIGH, { fine: near ? 4 : 1, fineAcross: near ? 3 : 1, bump, sty: STY.chSoil, sink: (a, b) => 0.16 * clamp(1 - b * 9), paint: (u, y, v) => [(plants(u, v, y) > 0.44 ? green : bare)(u, y, v), 0.86 + 0.3 * noise(u * 4.1, y * 4, v * 4.1)] });
}
function carpet(G) {
  const R = dice(41), H = scan(BANKS, 6), a = LOW, b = HIGH;
  for (let k = 0; k < 700; k++) {
    const s = R() * 44, q = 0.06 + 0.9 * R(), i = min(43, Math.floor(s)), t = s - i, j = min(4, Math.floor(q * 5)), w = q * 5 - j, P = [0, 1].map(d => (a[i][d] + (a[i + 1][d] - a[i][d]) * t) * (1 - q) + (b[i][d] + (b[i + 1][d] - b[i][d]) * t) * q), y = (H[i][j] * (1 - w) + H[i][j + 1] * w) * (1 - t) + (H[i + 1][j] * (1 - w) + H[i + 1][j + 1] * w) * t;
    if (plants(P[0], P[1], y) < 0.42 || P[1] < 31.5) continue; const [x, , z] = CH.w(P[0], 0, P[1]), grey = R() < 0.06 && q > 0.2;
    cushion(G, R, x, z, y - 0.05, grey ? { r: 0.55, h: 0.7, n: 100, leaf: 0.075, cols: [0x59604e, 0x7c8572, 0x8d9484] } : { r: 0.28 + 0.22 * R(), h: 0.1 + 0.07 * R(), n: 38, leaf: 0.075, cols: pick(R, [[0x55602a, 0x757a35, 0x8b8638], [0x59602c, 0x6f6f31, 0x8f7c3a], [0x5b552c, 0x7d6b36, 0x86583a]]) });
  }
}
function lookoutRock(G, near) {
  const H = scan(ROCK, 23).map(r => r.filter((_, j) => near || j % 2 === 0)), edge = t => clamp(1 - min(t, 1 - t) * 11), bump = (u, y, v) => near ? 0.5 * (noise(u * 1.2, y * 1.6, v * 1.2) - 0.5) + 0.2 * (noise(u * 3.4, y * 3, v * 3.4) - 0.5) : 0, hidden = y => 2.6 * clamp((15.9 - y) / 2); // below its head the knob is the cliff itself (cliff-rocks.js): there this skin stays inside
  CH(G); skin(G, H, [[-12, 54.5], [-0.5, 54.5]], [[-12, 65.5], [-0.5, 65.5]], { fine: near ? 2 : 1, sty: STY.chSoil, sink: (a, b) => 1.6 * max(edge(a), edge(b)), bump: (u, y, v) => bump(u, y, v) - hidden(y), paint: (u, y, v, s) => [noise(u * 0.7, y * 0.5, v * 0.7) > 0.5 + s * 0.6 ? 0x5c6034 : mix(0x86765c, 0x655945, clamp(noise(u * 1.7, y * 2.5, v * 1.7) * 1.7 - 0.35)), 0.85 + 0.32 * noise(u * 4.3, y * 4, v * 4.3)] });
}

export function plaza(ctx, near) {
  const G = ctx.geo(), H = ctx.geo(), F = near ? ctx.geo() : null; parapet(G, H, F, EDGE, 1.13, 7.8); parapet(G, H, F, SOUTH, 0.92, 4); G.use(0xa19b8d, { sty: STY.chFin, rough: 0.95 }); rim(G, flat(SEAWARD), 13, SEAWARD.map(p => p[2]), 0.4);
  ctx.put('parapet and its foundation', G); ctx.put('posts', H); if (near) ctx.put('panels', F, { feature: 0.05 });
  const O = ctx.geo(), S = near ? ctx.geo() : null; oldWall(O, S, near); ctx.put('old wall', O); if (near) ctx.put('stones of the old wall', S, { feature: 0.12 });
  const B = ctx.geo(); bank(B, near); lookoutRock(B, near); ctx.put('bank and rock', B); if (near) { const L = ctx.geo(); carpet(L); ctx.put('ice plants', L, { feature: 0.05 }); }
}
