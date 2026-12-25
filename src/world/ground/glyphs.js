// Eight-foot block letters as convex pieces in a 1 x 1 box, u to the right and v up the page. Used by the page and by the bake scripts.
// The strokes that lie across the street are three times as thick as those along it, and bowls have round corners.
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], K = 0.24, V = 0.15, M = 0.5, X = 0.42, Y = 0.17;
// a quarter of an oval ring: centre, turns from (0 = right, 1 = up, 2 = left, 3 = down)
const arc = (x, y, q, rx = X, ry = Y, n = 3) => Array.from({ length: n }, (_, i) => { const at = (t, a, b) => [x + Math.cos((q + t / n) * Math.PI / 2) * a, y + Math.sin((q + t / n) * Math.PI / 2) * b]; return [at(i, rx - K, ry - V), at(i, rx, ry), at(i + 1, rx, ry), at(i + 1, rx - K, ry - V)]; });
// the bowl of P and R, and the four round corners of O
const bowl = (lo, hi) => [box(K, hi - V, 1 - X, hi), box(K, lo, 1 - X, lo + V), ...arc(1 - X, hi - Y, 0), ...arc(1 - X, lo + Y, 3), box(1 - K, lo + Y, 1, hi - Y)];
export const GLYPH = {
  S: [...arc(1 - X, 1 - Y, 0), ...arc(X, 1 - Y, 1), box(X, 1 - V, 1 - X, 1), box(0, 0.65, K, 1 - Y), ...arc(X, 0.65, 2, X, 0.225), box(X, M - V / 2, 1 - X, M + V / 2), ...arc(1 - X, 0.35, 0, X, 0.225), box(1 - K, Y, 1, 0.35), ...arc(1 - X, Y, 3), box(X, 0, 1 - X, V), ...arc(X, Y, 2)],
  T: [box(0, 1 - V, 1, 1), box(M - K / 2, 0, M + K / 2, 1 - V)], O: [...arc(1 - X, 1 - Y, 0), ...arc(X, 1 - Y, 1), ...arc(X, Y, 2), ...arc(1 - X, Y, 3), box(X, 0, 1 - X, V), box(X, 1 - V, 1 - X, 1), box(0, Y, K, 1 - Y), box(1 - K, Y, 1, 1 - Y)],
  P: [box(0, 0, K, 1), ...bowl(0.40, 1)], L: [box(0, 0, K, 1), box(K, 0, 1, V)],
  K: [box(0, 0, K, 1), [[K, 0.36], [1, 1], [0.70, 1], [K, 0.60]], [[0.36, 0.52], [0.68, 0], [1, 0], [0.52, 0.68]]],
  E: [box(0, 0, K, 1), box(K, 0, 1, V), box(K, M - V / 2, 0.86, M + V / 2), box(K, 1 - V, 1, 1)], F: [box(0, 0, K, 1), box(K, M - V / 2, 0.86, M + V / 2), box(K, 1 - V, 1, 1)],
  N: [box(0, 0, 0.23, 1), box(0.77, 0, 1, 1), [[0.23, 0.72], [0.77, 0.0], [0.77, 0.28], [0.23, 1]]], U: [box(0, Y, K, 1), box(1 - K, Y, 1, 1), box(X, 0, 1 - X, V), ...arc(X, Y, 2), ...arc(1 - X, Y, 3)],
  B: [box(0, 0, K, 1), ...bowl(M - V / 2, 1), ...bowl(0, M + V / 2)], Y: [box(M - K / 2, 0, M + K / 2, 0.46), [[0.38, 0.40], [0.62, 0.46], [0.27, 1], [0, 1]], [[0.38, 0.46], [0.62, 0.40], [1, 1], [0.73, 1]]],
  R: [box(0, 0, K, 1), ...bowl(0.42, 1), [[0.44, 0.43], [0.72, 0], [1, 0], [0.72, 0.43]]],
  C: [...arc(1 - X, 1 - Y, 0), ...arc(X, 1 - Y, 1), ...arc(X, Y, 2), ...arc(1 - X, Y, 3), box(X, 0, 1 - X, V), box(X, 1 - V, 1 - X, 1), box(0, Y, K, 1 - Y), box(1 - K, Y, 1, 0.26), box(1 - K, 0.74, 1, 1 - Y)],
  A: [[[0, 0], [0.24, 0], [0.62, 1], [0.38, 1]], [[0.76, 0], [1, 0], [0.62, 1], [0.38, 1]], box(0.22, 0.24, 0.78, 0.24 + V)],
  H: [box(0, 0, K, 1), box(1 - K, 0, 1, 1), box(K, M - V / 2, 1 - K, M + V / 2)], W: [[[0, 1], [0.12, 0], [0.32, 0], [0.18, 1]], [[0.12, 0], [0.32, 0], [0.56, 0.66], [0.44, 0.66]], [[0.68, 0], [0.88, 0], [0.56, 0.66], [0.44, 0.66]], [[0.68, 0], [0.88, 0], [1, 1], [0.82, 1]]],
};
