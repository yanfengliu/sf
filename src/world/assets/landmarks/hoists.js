// Hoists go through the same local frames, rotations and final placement
// as the pole. Keep the two eyelets as unindexed points until put().
export function hoist(g, x, y, z, width, height, design, { seed = 0, lines = false, down = [0, -1, 0] } = {}) {
  const point = h => g.v(x + h * down[0], y + h * down[1], z + h * down[2], 0, 0, 1, 0, 0);
  (g.hoists ??= []).push({ top: point(0), bottom: point(height), width, design, seed, lines });
}

export function collect(g, out) {
  const point = i => [g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]];
  for (const { top, bottom, width, design, seed, lines } of g.hoists) {
    const a = point(top), b = point(bottom);
    out.push({ a, b, width, design, seed, lines });
  }
}

// The ordinary flags used on roofs and piers. Bands and emblems are
// specified once in fabric coordinates and carried by the same mesh.
const white = 0xe9e7e2, red = 0xa5202f, blue = 0x27305c, gold = 0xd8a92c;
const star = (x, y, r, col = white) => ({
  col,
  P: Array.from({ length: 10 }, (_, i) => {
    const a = i * Math.PI / 5, d = i % 2 ? r * .42 : r;
    return [x + .57 * d * Math.sin(a), y - d * Math.cos(a)];
  }),
});
export const standards = {
  us: {
    bars: [...Array.from({ length: 13 }, (_, i) => [i < 7 ? .4 : 0, 1, i / 13, (i + 1) / 13, i % 2 ? white : red]), [0, .4, 0, 7 / 13, blue]],
    marks: Array.from({ length: 9 }, (_, j) => Array.from({ length: 6 - j % 2 }, (_, i) =>
      star(.4 * (i + .5 + .5 * (j % 2)) / 6, 7 / 13 * (j + 1) / 10, .031))).flat(),
  },
  ca: {
    bars: [[0, 1, .83, 1, 0xa8283a], [0, 1, 0, .83, 0xeeebe3]],
    marks: [star(.11, .17, .092, 0xa8283a),
      { col: 0x54623b, P: [[.26, .63], [.42, .55], [.74, .61], [.70, .66], [.28, .67]] },
      { col: 0x6b4a30, P: [[.27, .47], [.34, .40], [.35, .36], [.39, .37], [.47, .31], [.62, .31], [.70, .39], [.71, .5], [.67, .60], [.58, .60], [.60, .54], [.44, .52], [.41, .61], [.34, .61], [.36, .49], [.29, .52]] }],
  },
  sf: {
    bars: [[0, 1, 0, 1, gold], [.05, .95, .09, .91, 0xf0ede4]],
    marks: [{ col: 0x4a3a35, P: [[.31, .27], [.47, .42], [.48, .27], [.53, .31], [.51, .43], [.69, .28], [.62, .48], [.54, .52], [.57, .64], [.43, .64], [.46, .52], [.38, .48]] }],
  },
};

export function flag(g, x, y, z, width, height, kind, options) {
  hoist(g, x, y, z, width, height, standards[kind] ?? { bars: [[0, 1, 0, 1, kind]] }, options);
}
