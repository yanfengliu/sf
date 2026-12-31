// Shapes the parts of Coit Tower share. Outlines are [x, z] and run left to right as seen from outside; z looks out of the wall.
import { AT, ROT, polar } from './plan.js';
const { PI, sin, cos, sqrt, hypot, max, min } = Math;
export const at = (g, r = 0) => g.at(AT[0], 0, AT[1], ROT + r); // the frame of the tower, turned to one of its sides
export const turn = (r, l) => { const c = cos(r), s = sin(r); return l.map(([x, z]) => [x * c + z * s, z * c - x * s]); }; // out of the frame of a side into that of the tower
export const round = (R, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => polar(R, a0 + (a1 - a0) * i / n));
export const mirror = l => l.map(([x, z]) => [-x, z]).reverse();
// The frame of a flat piece that runs from a to b in the frame a side has now: x along it, z out of it.
export function along(g, a, b) { const p = g.place(a[0], 0, a[1]), q = g.place(b[0], 0, b[1]); return g.at(p[0], 0, p[2], Math.atan2(p[2] - q[2], q[0] - p[0])); }
// A groove as part of a profile [[out, height], …]: slanting lips, d deep, w above and below its middle.
export const joint = (y, d = 0.02, w = 0.014) => [[0, y - w], [-d, y - w * 0.35], [-d, y + w * 0.35], [0, y + w]];
// A fluted body: n hollows, `deep` in their middle, sharp ridges between them, the first at angle a0. cuts: [[height, radius], …] from below; s: strips of a hollow; only: the hollows wanted; skip(k, y): strips to leave out.
export function fluted(G, x, z, cuts, n, deep, s, { a0 = PI / 2, wide = 2 * PI * cuts[0][1] / n, only = Array.from({ length: n }, (_, i) => i), skip = null } = {}) {
  const da = -2 * PI / n; for (const i of only) for (let j = 0; j + 1 < cuts.length; j++) { const [y0, r0] = cuts[j], [y1, r1] = cuts[j + 1]; let was = -1;
    for (let k = 0; k <= s; k++) { const t = k / s, a = a0 + da * (i + t), c = cos(a), q = sin(a), dip = deep * 4 * t * (1 - t), slope = deep * 4 * (1 - 2 * t) / -da, r = r0 - dip; let nx = c * r + q * slope, nz = q * r - c * slope; const m = hypot(nx, nz), lean = (r0 - r1) / (y1 - y0); nx /= m; nz /= m;
      const v = G.v(x + r * c, y0, z + r * q, nx, lean, nz, (i + t) * wide, y0); G.v(x + (r1 - dip) * c, y1, z + (r1 - dip) * q, nx, lean, nz, (i + t) * wide, y1); if (was >= 0 && !skip?.(k - 1, (y0 + y1) / 2)) { G.t(was, v, v + 1); G.t(was, v + 1, was + 1); } was = v; } }
}
// The level ring between the hollows (radius r) and a round edge e outside or inside of them.
export function scallops(G, y, r, deep, n, s, e, up) { for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) { const [[a, b, h], [c, d, l]] = [k, k + 1].map(m => { const t = m / s, w = PI / 2 - 2 * PI / n * (i + t); return [cos(w), sin(w), r - deep * 4 * t * (1 - t)]; }), P = [[a * h, y, b * h], [c * l, y, d * l], [c * e, y, d * e], [a * e, y, b * e]]; level(G, P, P.map(v => [v[0], v[2]]), up); } }
// Four corners in one level, given in any order round the edge: turned so that the face looks up or down.
export function level(G, P, uv, up) { const [a, b, c] = P, n = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), Q = (n > 0) === up ? P : [...P].reverse(), U = (n > 0) === up ? uv : [...uv].reverse(); G.quad8(...Q[0], ...Q[1], ...Q[2], ...Q[3], ...U[0], ...U[1], ...U[2], ...U[3]); }
// A flat wall at z with round-headed holes [{ x, w, sill, spring, rise }] side by side, d deep. Nothing behind them: one looks through. behind: the same wall seen from the other side.
export function holes(G, x0, x1, y0, y1, z, list, d, seg, behind = false) {
  const q = (a, b, c, e) => { if (c - a < 1e-4 || e - b < 1e-4) return; behind ? G.quad(c, b, z, a, b, z, a, e, z, c, e, z, -c, b, -a, e) : G.quad(a, b, z, c, b, z, c, e, z, a, e, z, a, b, c, e); }; let u = x0;
  for (const o of list) { const l = o.x - o.w / 2, r = o.x + o.w / 2; q(u, y0, l, y1); q(l, y0, r, o.sill);
    for (let i = 0; i < seg; i++) { const a = PI * (1 - i / seg), b = PI * (1 - (i + 1) / seg), xa = o.x + cos(a) * o.w / 2, ya = o.spring + sin(a) * o.rise, xb = o.x + cos(b) * o.w / 2, yb = o.spring + sin(b) * o.rise; behind ? G.quad8(xb, yb, z, xa, ya, z, xa, y1, z, xb, y1, z, -xb, yb, -xa, ya, -xa, y1, -xb, y1) : G.quad8(xa, ya, z, xb, yb, z, xb, y1, z, xa, y1, z, xa, ya, xb, yb, xb, y1, xa, y1);
      if (d) { const c0 = -cos(a), s0 = -sin(a), c1 = -cos(b), s1 = -sin(b), v = G.v(xa, ya, z - d, c0, s0, 0, 0, ya); G.v(xb, yb, z - d, c1, s1, 0, 0, yb); G.v(xb, yb, z, c1, s1, 0, d, yb); G.v(xa, ya, z, c0, s0, 0, d, ya); G.t(v, v + 1, v + 2); G.t(v, v + 2, v + 3); } }
    if (d) { G.quad(l, o.sill, z, l, o.sill, z - d, l, o.spring, z - d, l, o.spring, z, 0, o.sill, d, o.spring); G.quad(r, o.sill, z - d, r, o.sill, z, r, o.spring, z, r, o.spring, z - d, 0, o.sill, d, o.spring); G.quad(l, o.sill, z, r, o.sill, z, r, o.sill, z - d, l, o.sill, z - d, l, 0, r, d); } u = r; }
  q(u, y0, x1, y1);
}
// A flat wall at z with a square hole x0..x1, y0..y1 in it, d deep.
export function gap(G, X0, X1, Y0, Y1, z, [x0, x1, y0, y1], d, { sill = true } = {}) { const q = (a, b, c, e) => { if (c - a > 1e-4 && e - b > 1e-4) G.quad(a, b, z, c, b, z, c, e, z, a, e, z, a, b, c, e); }; q(X0, Y0, x0, Y1); q(x1, Y0, X1, Y1); q(x0, Y0, x1, y0); q(x0, y1, x1, Y1); if (!d) return; G.quad(x0, y0, z, x0, y0, z - d, x0, y1, z - d, x0, y1, z, 0, y0, d, y1); G.quad(x1, y0, z - d, x1, y0, z, x1, y1, z, x1, y1, z - d, 0, y0, d, y1); if (sill) G.quad(x0, y0, z, x1, y0, z, x1, y0, z - d, x0, y0, z - d, x0, 0, x1, d); G.quad(x0, y1, z - d, x1, y1, z - d, x1, y1, z, x0, y1, z, x0, 0, x1, d); }
// Where a round wall of radius R stands out at x.
export const out = (R, x) => sqrt(max(0, R * R - min(x * x, R * R)));
