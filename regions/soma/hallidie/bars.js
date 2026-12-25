import { STY, plain } from '../../../src/world/assets/landmarks/kit.js';
import { street } from './plan.js';

// Hallidie Plaza: things that run along a line of the plan: kerbs, bars, railings, handrails. A line is a list of [u, v, height]; the pit lies on its right hand.
export const BRONZE = 0x55524a, WORN = 0x6d685a, STONE = 0xa29c91, FACE = 0x969188, STEEL = 0x9c9d9b;
const weather = [0.12, 0.26, 0.1, 0.06]; plain('hpPanel', 'concrete', { joint: [1.22, 0, 0.014, 0.42], weather }); plain('hpCap', 'concrete', { joint: [2.44, 0, 0.008, 0.25], weather: [0.14, 0.12, 0.14, 0.06] }); plain('hpRib', 'concrete', { joint: [0.3, 0, 0.03, 0.55], weather });

// The line moved to its left by d (to the right where d is negative), corners mitred.
export function moved(L, d) {
  const n = L.length, dir = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  return L.map((p, i) => { const e = i ? dir(L[i - 1], p) : dir(p, L[1]), f = i < n - 1 ? dir(p, L[i + 1]) : e, x = e[1] + f[1], y = -(e[0] + f[0]), l = Math.hypot(x, y) || 1, k = d / Math.max(0.35, (x * e[1] - y * e[0]) / l) / l; return [p[0] + x * k, p[1] + y * k, p[2]]; });
}
// A section [[to the left, up]…] carried along the line, told from the lower right over the top to the lower left. shut: also its underside.
export function strip(G, L, sec, { shut = false, ends = true } = {}) {
  const S = shut ? [...sec, sec[0]] : sec, R = S.map(([d]) => moved(L, d)), at = (i, k) => [R[k][i][0], L[i][2] + S[k][1], R[k][i][1]]; let u = 0;
  for (let i = 0; i + 1 < L.length; i++) {
    const l = Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]); let v = 0;
    for (let k = 0; k + 1 < S.length; k++) { const h = Math.hypot(S[k + 1][0] - S[k][0], S[k + 1][1] - S[k][1]); G.quad(...at(i, k), ...at(i + 1, k), ...at(i + 1, k + 1), ...at(i, k + 1), u, v, u + l, v + h); v += h; } u += l;
  }
  if (ends) for (const [i, s] of [[0, 1], [L.length - 1, 0]]) for (let k = 1; k + 1 < sec.length; k++) { const a = at(i, 0), b = at(i, k), c = at(i, k + 1); s ? G.tri(...a, ...b, ...c) : G.tri(...a, ...c, ...b); }
}
export const bar = (w, y0, y1) => [[-w / 2, y0], [-w / 2, y1], [w / 2, y1], [w / 2, y0]];
// More places along a line at street level, so that it follows the ground. up: metres above it.
export const follow = (side, L, up = 0, step = 3) => L.flatMap((p, i) => {
  const q = L[i + 1]; if (!q) return [[p[0], p[1], street(side, p[0], p[1]) + up]];
  const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (_, k) => { const u = p[0] + (q[0] - p[0]) * k / n, v = p[1] + (q[1] - p[1]) * k / n; return [u, v, street(side, u, v) + up]; });
});
// Places along a line, evenly spaced between its corners: [u, v, y, direction, first or last of a stretch].
export function along(L, pitch) {
  const out = []; for (let i = 0; i + 1 < L.length; i++) { const [a, b, c] = L[i], [d, e, f] = L[i + 1], l = Math.hypot(d - a, e - b), n = Math.max(1, Math.round(l / pitch)), r = Math.atan2(b - e, d - a); for (let k = i ? 1 : 0; k <= n; k++) out.push([a + (d - a) * k / n, b + (e - b) * k / n, c + (f - c) * k / n, r, !k || k === n]); }
  return out;
}

// The railing at street level: square posts, a flat rail on top, one below, flat bars between. corners: the line without the places in between, so that posts and bars run on evenly.
export function railing(T, side, corners, { high = 1.07, up = 0.12, pitch = 1.62, gap = 0.152 } = {}) {
  const { near, G, B } = T, L = follow(side, corners, up, near ? 3 : 9), y = (u, v) => street(side, u, v) + up, flat = corners.map(p => [p[0], p[1], 0]); G.use(BRONZE, { sty: STY.metal, rough: 0.5 });
  strip(G, L, bar(0.1, high - 0.055, high), { shut: near }); if (near) strip(G, L, bar(0.05, 0.12, 0.17), { shut: true });
  for (const [u, v, , r] of along(flat, pitch)) { G.at(u, 0, v, r); const b = y(u, v), w = 0.05; G.box(-w, b - 0.05, -w, w, b + high - 0.03, w, near ? 'b' : 'bt'); } G.at();
  // the bars are thin members, which stay smooth at every distance; from afar they are a mere tint, so three lines lengthwise cover as much of what is behind
  B.use(BRONZE); if (near) for (const [u, v] of along(flat, gap)) { const b = y(u, v); B.seg(u, b + 0.12, v, u, b + high - 0.04, v, 0.029); }
  else for (let i = 0; i + 1 < L.length; i++) for (const h of [0.27, 0.57, 0.87]) B.seg(L[i][0], L[i][2] + h, L[i][1], L[i + 1][0], L[i + 1][2] + h, L[i + 1][1], 0.07);
}
// The kerb a railing stands on, 0.4 m wide, its edge a little over the wall.
export const kerb = (G, L, { out = 0.04, wide = 0.42, high = 0.12, deep = 0.5, col = STONE, near = true } = {}) => { G.use(col, { sty: STY.hpCap, rough: 0.85 }); strip(G, L, near ? [[-out, -deep], [-out, high - 0.02], [-out + 0.02, high], [wide - 0.02, high], [wide, high - 0.02], [wide, -0.3]] : [[-out, -deep], [-out, high], [wide, high], [wide, -0.1]]); };
// A handrail: flat bronze on square posts; P: the ground under it.
export function hand(T, P, { high = 0.9, pitch = 1.9, w = 0.075 } = {}) {
  const { G, near } = T; G.use(WORN, { sty: STY.metal, rough: 0.45 }); strip(G, P, bar(w, high - (near ? 0.05 : 0.09), high), { shut: near, ends: near });
  for (const [u, v, y, r, end] of along(P, near ? pitch : 9)) { if (!near && !end) continue; G.at(u, 0, v, r); G.box(-0.03, y - 0.06, -0.03, 0.03, y + high - 0.04, 0.03, 'bt'); } G.at();
}
// The low rail on the parapets.
export function low(T, L, h = 0.24) {
  const { G, near } = T; G.use(BRONZE, { sty: STY.metal, rough: 0.5 }); strip(G, L, bar(0.05, h - 0.035, h), { shut: near });
  if (near) for (const [u, v, y, r] of along(L, 1.5)) { G.at(u, 0, v, r); G.box(-0.02, y - 0.02, -0.02, 0.02, y + h - 0.03, 0.02, 'bt'); } G.at();
}
