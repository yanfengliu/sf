import { arc as A, letters, ribbon, width } from '../../src/world/assets/landmarks/kit.js';

// Small letters to go with the capitals of kit.js: strokes in a box one capital high, small letters 0.62 of it.
const bowl = x => [...A(x, 0.3, 0.24, 0.3, 90, 450, 14)], stem = (x, y0 = 0, y1 = 0.62) => [[x, y0], [x, y1]], hump = (x, w, y = 0.38) => [[x, y - 0.02], ...A(x + w / 2, y, w / 2, 0.62 - y, 180, 0, 7), [x + w, 0]];
const SMALL = {
  a: [0.62, bowl(0.3), stem(0.54)], b: [0.62, stem(0.07, 0, 1), bowl(0.31)], c: [0.56, [...A(0.3, 0.31, 0.24, 0.31, 45, 315, 12)]], d: [0.62, bowl(0.3), stem(0.54, 0, 1)], e: [0.6, [[0.06, 0.32], ...A(0.3, 0.31, 0.24, 0.31, 2, 320, 14)]], f: [0.4, [[0.15, 0], [0.15, 0.78], ...A(0.31, 0.78, 0.16, 0.2, 180, 80, 5)], [[0.02, 0.62], [0.36, 0.62]]], g: [0.62, bowl(0.3), [[0.54, 0.62], [0.54, -0.06], ...A(0.3, -0.06, 0.24, 0.2, 0, -150, 8)]],
  h: [0.58, stem(0.07, 0, 1), hump(0.07, 0.44)], i: [0.16, stem(0.08), [[0.08, 0.84], [0.08, 0.95]]], j: [0.3, [[0.2, 0.62], [0.2, -0.1], ...A(0.06, -0.1, 0.14, 0.16, 0, -100, 5)], [[0.2, 0.84], [0.2, 0.95]]], k: [0.54, stem(0.07, 0, 1), [[0.47, 0.62], [0.07, 0.24]], [[0.2, 0.36], [0.5, 0]]], l: [0.16, stem(0.08, 0, 1)], m: [0.92, stem(0.07), hump(0.07, 0.38), hump(0.45, 0.38)], n: [0.58, stem(0.07), hump(0.07, 0.44)], o: [0.6, bowl(0.3)],
  p: [0.62, stem(0.07, -0.28), bowl(0.31)], q: [0.62, bowl(0.3), stem(0.54, -0.28)], r: [0.4, stem(0.07), [[0.07, 0.36], ...A(0.29, 0.38, 0.22, 0.24, 180, 75, 6)]], s: [0.5, [...A(0.25, 0.46, 0.18, 0.16, 30, 270, 8), ...A(0.25, 0.15, 0.2, 0.15, 90, -150, 8)]], t: [0.4, [[0.17, 0.9], [0.17, 0.14], ...A(0.31, 0.14, 0.14, 0.14, 180, 280, 4)], [[0.03, 0.62], [0.36, 0.62]]], u: [0.58, [[0.07, 0.62], [0.07, 0.24], ...A(0.29, 0.24, 0.22, 0.24, 180, 360, 8), [0.51, 0.62]], stem(0.51)],
  v: [0.54, [[0.02, 0.62], [0.27, 0], [0.52, 0.62]]], w: [0.8, [[0.02, 0.62], [0.2, 0], [0.4, 0.58], [0.6, 0], [0.78, 0.62]]], x: [0.52, [[0.04, 0], [0.48, 0.62]], [[0.04, 0.62], [0.48, 0]]], y: [0.54, [[0.02, 0.62], [0.28, 0.02]], [[0.52, 0.62], [0.18, -0.26]]], z: [0.52, [[0.05, 0.62], [0.46, 0.62], [0.05, 0], [0.48, 0]]], '·': [0.2, [[0.1, 0.28], [0.1, 0.4]]],
};
SMALL['é'] = [...SMALL.e, [[0.26, 0.78], [0.42, 0.94]]];
const wide = (c, gap) => c === ' ' ? 0.36 : (SMALL[c] ? SMALL[c][0] : width(c, 1, 0)) + gap;
export const measure = (text, h, gap = 0.14) => { let w = -gap; for (const c of text) w += wide(c, gap); return w * h; };
// Writes a line whose left end, middle or right end (a: 0, 0.5, 1) stands at x, foot of the letters at y, front at z, facing +z of the writer's frame. h: height of a capital.
export function write(G, text, x, y, z, h, { t = 0.15, d = 0.03, a = 0, gap = 0.14 } = {}) {
  let u = x - measure(text, h, gap) * a; for (const c of text) { const g = SMALL[c]; if (g) for (const S of g.slice(1)) { const p = S[0], q = S.at(-1), round = S.length > 3 && Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6; ribbon(G, (round ? S.slice(0, -1) : S).map(([r, s]) => [u + r * h, y + (t / 2 + s * (1 - t)) * h]), t * h, z, d, { closed: round }); } else if (c !== ' ') letters(G, c, u, y, z, h, { t, d, a: 0, gap: 0 }); u += wide(c, gap) * h; }
}
