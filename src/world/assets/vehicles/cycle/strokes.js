// Plain capitals and figures laid as thin strokes on a surface: for small things that need no place on the lettering sheet.
import { face } from './tools.js';
const { PI, cos, sin, hypot } = Math;
const arc = (x, y, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return [x + rx * cos(a), y + ry * sin(a)]; });
// Each sign: [width, line, line …] with lines through [x, y], height 1. A line that ends where it began is closed.
const A = {
  P: [0.60, [[0.08, 0], [0.08, 0.92], [0.30, 0.92], ...arc(0.30, 0.70, 0.22, 0.22, 90, -90, 7).slice(1), [0.08, 0.48]]], L: [0.52, [[0.08, 1], [0.08, 0.08], [0.50, 0.08]]], O: [0.84, arc(0.42, 0.5, 0.34, 0.42, 90, 450, 18)], V: [0.70, [[0.02, 1], [0.35, 0.03], [0.68, 1]]], E: [0.56, [[0.52, 0.92], [0.08, 0.92], [0.08, 0.08], [0.52, 0.08]], [[0.08, 0.51], [0.46, 0.51]]], R: [0.64, [[0.08, 0], [0.08, 0.92], [0.30, 0.92], ...arc(0.30, 0.70, 0.22, 0.22, 90, -90, 7).slice(1), [0.08, 0.48]], [[0.30, 0.48], [0.58, 0]]],
  0: [0.60, arc(0.30, 0.5, 0.22, 0.42, 90, 450, 12)], 1: [0.40, [[0.06, 0.78], [0.22, 0.95], [0.22, 0]]], 2: [0.58, [...arc(0.29, 0.70, 0.21, 0.22, 170, -30, 6), [0.08, 0.08], [0.54, 0.08]]], 3: [0.58, [...arc(0.27, 0.72, 0.20, 0.20, 150, -80, 6), ...arc(0.27, 0.30, 0.23, 0.22, 80, -150, 6)]], 4: [0.62, [[0.42, 0], [0.42, 0.95], [0.05, 0.28], [0.58, 0.28]]], 5: [0.58, [[0.50, 0.92], [0.12, 0.92], [0.10, 0.55], ...arc(0.27, 0.32, 0.23, 0.24, 100, -150, 7)]], 6: [0.60, [[0.44, 0.95], [0.12, 0.45], ...arc(0.30, 0.30, 0.21, 0.22, 150, 510, 11)]], 7: [0.56, [[0.04, 0.92], [0.52, 0.92], [0.20, 0]]], 8: [0.60, arc(0.30, 0.72, 0.18, 0.20, -90, 270, 10), arc(0.30, 0.29, 0.22, 0.22, 90, 450, 10)], 9: [0.60, [[0.16, 0.05], [0.48, 0.55], ...arc(0.30, 0.70, 0.21, 0.22, -30, 330, 11)]],
};
const split = (P, s) => P.flatMap((p, i) => { if (!i) return [p]; const q = P[i - 1], n = Math.max(1, Math.ceil(hypot(p[0] - q[0], p[1] - q[1]) / s)); return Array.from({ length: n }, (_, k) => [q[0] + (p[0] - q[0]) * (k + 1) / n, q[1] + (p[1] - q[1]) * (k + 1) / n]); });
// S.at(a, y) -> [x, y, z, nx, ny, nz]; the text runs from a0 over the width w with the height h, t: thickness of the strokes, step: longest straight piece on a curved surface.
export function strokes(b, S, text, { a0, y0, h, w, t, step = 0 }) {
  const L = [...text].map(k => A[k]), full = L.reduce((s, l) => s + l[0], 0), gap = L.length > 1 ? (w / h - full) / (L.length - 1) : 0; let x = 0;
  for (const [wide, ...lines] of L) {
    for (const line of lines) {
      const P = step ? split(line, step / h) : line;
      const n = P.length, ring = hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1e-6, m = ring ? n - 1 : n, id = [];
      for (let i = 0; i < m; i++) { const p = P[i], q = i || ring ? P[(i + m - 1) % m] : null, r = i < m - 1 || ring ? P[(i + 1) % m] : null, u = q ? [p[0] - q[0], p[1] - q[1]] : null, v = r ? [r[0] - p[0], r[1] - p[1]] : null, e = k => { const l = hypot(...k); return [-k[1] / l, k[0] / l]; }, a = e(u ?? v), c = e(v ?? u), d = 1 + a[0] * c[0] + a[1] * c[1], k = t / 2 / h * Math.min(1.9, 2 / Math.max(0.2, d)); const N = [(a[0] + c[0]) / 2 * k, (a[1] + c[1]) / 2 * k]; id.push([1, -1].map(g => b.v(...S.at(a0 + (x + p[0] + N[0] * g) * h, y0 + (p[1] + N[1] * g) * h)))); }
      for (let i = 0; i < (ring ? m : m - 1); i++) { const p = id[i], q = id[(i + 1) % m]; face(b, p[0], q[0], q[1]); face(b, p[0], q[1], p[1]); }
    }
    x += wide + gap;
  }
}
