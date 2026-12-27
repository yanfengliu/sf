// How the viaducts are made: what carries the deck, how far it spans, what it stands on. Types, years and spans come from the federal inventory of bridges (set `bridges` of tools/data), shapes and paint from street photographs. Which stretch is of which make is told in tools/bake/freeways/bents.mjs.
//   under  steel: plate girders side by side · beam: cast girders side by side · tee: ribs cast with the deck · box: one hollow girder · slab: a plate
//   deep   metres from the deck's surface to the lowest edge; gap: from girder to girder
//   span, most  usual and longest distance between columns
//   col    post: square steel post on a plinth · round · rect · oct: with cut corners; a, b: half its size along and across the road
//   cap    steel or drop: a beam below the girders, cw wide and ch deep · flush: hidden in the deck
//   one    decks up to this width stand on single columns; every: distance between columns across; inset: of the outer ones from the deck's edge
//   wall   which parapet (WALLS), with ground: true also where the road lies on the ground; coat: paint of the steel; tone: of the concrete
export const COAT = { none: 0, mint: 1, slate: 2, green: 3, blue: 4 }, TONE = { grey: 0, warm: 1, pale: 2, dark: 3 };
// Parapets as the laser sees them, points of thousands of metres laid over each other: [outward, up] in metres from the measured edge.
//   in    the side towards the road, from its foot to the top; out: from the top down the outside, over the ledge that some have, to the lowest edge of the fascia
//   tall  the height it is drawn for (measured stretches that differ are stretched to theirs); pipe: [outward, up, radius] of a steel pipe on posts, every so many metres
//   bars: [outward, up, half its size] of square steel rails, painted red, on posts every so many metres; they stand on kerbs, also where the road lies on the ground and in tunnels
//   cast  1: with rows of recesses on the outside, 2: scored every two metres
export const WALLS = {
  jersey: { tall: 0.81, in: [[-0.41, 0], [-0.39, 0.08], [-0.17, 0.33], [-0.04, 0.81]], out: [[0.21, 0.81], [0.24, 0.02], [0.62, 0], [0.62, -0.42]] },
  recess: { tall: 0.80, in: [[-0.41, 0], [-0.39, 0.08], [-0.17, 0.33], [-0.04, 0.80]], out: [[0.26, 0.80], [0.30, -0.18], [0.66, -0.20], [0.66, -0.52]], cast: 1 },
  old: { tall: 0.75, in: [[-0.40, 0], [-0.05, 0.24], [0.09, 0.50], [0.13, 0.57]], out: [[0.44, 0.57], [0.47, -0.08], [0.72, -0.10], [0.72, -0.46]], pipe: [0.28, 0.76, 0.062], post: 2.44, cast: 2 },
  batter: { tall: 0.72, in: [[-0.12, 0], [0.0, 0.50], [0.04, 0.60]], out: [[0.17, 0.60], [0.52, 0.02], [0.56, -0.45]], pipe: [0.11, 0.80, 0.05], post: 2.44, cast: 2 },
  steep: { tall: 0.90, in: [[-0.16, 0], [0.0, 0.90]], out: [[0.31, 0.90], [0.33, -0.50]] },
  low: { tall: 0.47, in: [[-0.09, 0], [0.05, 0.47]], out: [[0.27, 0.47], [0.62, 0.02], [0.64, -0.40]] },
  sloped: { tall: 0.80, in: [[-0.13, 0], [-0.02, 0.80]], out: [[0.21, 0.80], [0.36, 0.25], [0.60, 0.02], [0.78, -0.25], [0.80, -0.55]] },
  presidio: { tall: 0.80, in: [[-0.20, 0], [-0.17, 0.27]], out: [[0.22, 0.27], [0.36, 0.22], [0.60, 0.02], [0.78, -0.25], [0.80, -0.55]], bars: [[-0.04, 0.745, 0.085], [-0.04, 0.500, 0.065]], post: 2.44 },
  high: { tall: 1.08, in: [[0, 0], [0.06, 1.08]], out: [[0.50, 1.08], [0.56, 0], [0.74, -0.20], [0.76, -0.50]] },
  // At the outer edge of a street's walk; heights over the roadway, the walk lies a kerb's height above it.
  //   pipes  a low parapet with two steel pipes on bent posts, over I-280 since 1964 · solid: a plain one as high as a railing · plain: one that needs a fence · picket: steel bars between two rails · bare: only the edge of the slab, with whatever stands on it
  pipes: { tall: 1.33, in: [[0, 0], [0.02, 0.78]], out: [[0.31, 0.78], [0.33, 0.06], [0.60, 0.02], [0.62, -0.42]], pipes: [[0.13, 1.07, 0.048], [0.08, 1.30, 0.048]], post: 2.44, skin: 0x8d9092 },
  solid: { tall: 1.30, in: [[0, 0], [0.01, 1.30]], out: [[0.24, 1.30], [0.26, 0.10], [0.42, 0.05], [0.42, -0.45]] },
  plain: { tall: 0.90, in: [[0, 0], [0.01, 0.90]], out: [[0.26, 0.90], [0.28, 0.04], [0.40, 0.00], [0.40, -0.50]] },
  picket: { tall: 1.28, in: [[0, 0], [0.02, 0.36]], out: [[0.24, 0.36], [0.26, -0.28]], pipes: [[0.12, 1.26, 0.034], [0.12, 0.46, 0.022]], post: 2.6, bars: 0, picket: [0.12, 0.46, 1.26], skin: 0xa08d6e },
  bare: { tall: 1.22, in: [[0, 0], [0.02, 0.30]], out: [[0.22, 0.30], [0.24, -0.34]], pipes: [[0.10, 1.20, 0.032], [0.10, 0.92, 0.022], [0.10, 0.62, 0.022]], post: 2.0, skin: 0x5d6063 },
  spars: { tall: 1.38, in: [[0, 0], [0.02, 0.24]], out: [[0.20, 0.24], [0.22, -0.55]], pipes: [[0.10, 1.36, 0.027], [0.10, 1.20, 0.011], [0.10, 1.06, 0.011], [0.10, 0.92, 0.011], [0.10, 0.78, 0.011], [0.10, 0.64, 0.011], [0.10, 0.50, 0.011], [0.10, 0.36, 0.011]], post: 2.1, skin: 0x26282b }, // the drawbridges: black, with thin rails
  walk: { tall: 1.12, in: [[-0.44, 0], [-0.40, 0.21], [-0.06, 0.24], [-0.02, 0.62]], out: [[0.27, 0.62], [0.30, -0.04], [0.68, -0.06], [0.68, -0.45]], pipe: [0.12, 1.09, 0.055], post: 2.44 }
};
// Edges of streets, on bridges and in cuts: a kerb, a walk behind it, and at the walk's outer edge ...
//   kerb  nothing, or the other roadway (a median) · wall  a parapet · cut  the wall of the cut the street runs in, a slope or a street above it · rail  a railing of pipes on a low step · guard  the other way round: a low wall with a pipe on it along the roadway, the walk behind it (in tunnels)
export const RIM = { none: 0, kerb: 1, wall: 2, cut: 3, rail: 4, guard: 5 };
export const WORKS = [
  { id: 'box60', wall: 'jersey', under: 'box', deep: 1.5, span: 30, most: 46, col: 'oct', a: 0.75, b: 1.05, cap: 'flush', one: 13.5, every: 8.5, inset: 3.6, tone: TONE.grey },
  { id: 'steel55', wall: 'old', under: 'steel', deep: 1.55, gap: 2.6, span: 19.5, most: 37, col: 'post', a: 0.42, b: 0.42, cap: 'steel', cw: 0.75, ch: 1.15, one: 9.4, every: 8, inset: 3.0, coat: COAT.mint, tone: TONE.grey },
  { id: 'steel50', wall: 'high', under: 'steel', deep: 1.45, gap: 2.5, span: 19.5, most: 32, col: 'post', a: 0.38, b: 0.38, cap: 'steel', cw: 0.7, ch: 1.0, one: 7.5, every: 6.4, inset: 2.4, coat: COAT.green, tone: TONE.grey },
  { id: 'steel05', wall: 'steep', under: 'steel', deep: 2.0, gap: 2.95, span: 39, most: 58, col: 'round', a: 0.78, b: 0.78, cap: 'drop', cw: 2.1, ch: 1.75, one: 11, every: 19, inset: 0.85, coat: COAT.slate, tone: TONE.warm },
  { id: 'box08', wall: 'recess', under: 'box', deep: 2.0, slope: 0.55, span: 35, most: 51, col: 'oct', a: 0.9, b: 1.3, cap: 'flush', one: 14, every: 10, inset: 4.4, tone: TONE.pale },
  { id: 'box98', wall: 'low', under: 'box', deep: 1.9, slope: 0.4, span: 37, most: 52, col: 'round', a: 1.0, b: 1.0, cap: 'flush', one: 14, every: 9, inset: 4.0, tone: TONE.pale },
  { id: 'box71', wall: 'batter', under: 'box', deep: 1.75, span: 31, most: 51, col: 'round', a: 0.88, b: 0.88, cap: 'flush', one: 12.5, every: 9.5, inset: 3.8, tone: TONE.grey },
  { id: 'box65', wall: 'old', under: 'box', deep: 1.65, span: 28, most: 41, col: 'rect', a: 0.8, b: 1.15, cap: 'flush', one: 12.5, every: 10, inset: 3.6, tone: TONE.dark },
  { id: 'box74', wall: 'walk', under: 'box', deep: 1.4, span: 28, most: 43, col: 'round', a: 0.76, b: 0.76, cap: 'flush', one: 13, every: 7.5, inset: 3.4, tone: TONE.grey },
  { id: 'box15', wall: 'presidio', ground: true, under: 'box', deep: 3.0, slope: 0.7, span: 68, most: 86, col: 'oct', a: 1.1, b: 1.9, cap: 'flush', one: 26, every: 12, inset: 5.5, tone: TONE.pale },
  { id: 'slab15', wall: 'presidio', ground: true, under: 'slab', deep: 0.85, span: 18, most: 28, col: 'round', a: 0.46, b: 0.46, cap: 'flush', one: 5, every: 4.4, inset: 1.9, tone: TONE.pale },
  { id: 'slab70', wall: 'jersey', under: 'slab', deep: 0.55, span: 9.1, most: 13, col: 'round', a: 0.24, b: 0.24, cap: 'drop', cw: 0.9, ch: 0.75, one: 3, every: 3.0, inset: 1.2, tone: TONE.grey },
  { id: 'tee39', wall: 'sloped', under: 'tee', deep: 1.25, gap: 2.35, span: 15.4, most: 20, col: 'rect', a: 0.42, b: 0.42, cap: 'drop', cw: 0.8, ch: 0.8, one: 4, every: 4.4, inset: 1.6, tone: TONE.warm },
  { id: 'plate54', wall: 'old', under: 'slab', deep: 0.95, span: 17, most: 32, col: 'round', a: 0.42, b: 0.42, cap: 'flush', one: 5, every: 5.0, inset: 2.2, tone: TONE.grey },
  // Bridges of the city's streets. rail: the wall at the outer edge of a walk; where there is no walk it is wall as everywhere.
  { id: 'over64', wall: 'old', rail: 'pipes', under: 'box', deep: 1.4, span: 25, most: 46, col: 'rect', a: 0.5, b: 1.1, cap: 'flush', one: 9.5, every: 6.6, inset: 3.2, tone: TONE.grey },
  { id: 'tee30', wall: 'solid', rail: 'solid', under: 'tee', deep: 1.35, gap: 2.3, span: 19, most: 38, col: 'rect', a: 0.38, b: 0.5, cap: 'drop', cw: 0.75, ch: 0.7, one: 4, every: 4.6, inset: 1.5, tone: TONE.warm },
  { id: 'blue53', wall: 'high', rail: 'picket', under: 'steel', deep: 1.55, gap: 2.1, span: 36, most: 56, col: 'round', a: 0.45, b: 0.45, cap: 'drop', cw: 1.1, ch: 1.1, one: 5, every: 5.6, inset: 1.7, coat: COAT.blue, tone: TONE.grey },
  { id: 'slab80', wall: 'steep', rail: 'plain', under: 'slab', deep: 0.75, span: 15, most: 27, col: 'round', a: 0.4, b: 0.4, cap: 'drop', cw: 1.0, ch: 0.9, one: 4, every: 4.6, inset: 1.6, tone: TONE.pale },
  { id: 'frame52', wall: 'solid', rail: 'solid', under: 'slab', deep: 0.95, span: 11, most: 16, col: 'rect', a: 0.56, b: 9, cap: 'flush', one: 99, every: 6, inset: 3, tone: TONE.grey },
  { id: 'bus17', wall: 'steep', rail: 'plain', under: 'box', deep: 2.0, slope: 0.5, span: 38, most: 58, col: 'oct', a: 0.95, b: 1.35, cap: 'flush', one: 14, every: 8, inset: 3.6, tone: TONE.pale },
  { id: 'leaf33', wall: 'spars', rail: 'spars', clear: true /* no fence: what the scan sees over the walk is the bridge's own steel */, under: 'steel', deep: 1.5, gap: 2.4, span: 40, most: 60, col: 'round', a: 0.9, b: 0.9, cap: 'drop', cw: 2.4, ch: 1.6, one: 5, every: 9, inset: 1.6, coat: COAT.slate, tone: TONE.grey },
  { id: 'foot', wall: 'steep', under: 'box', deep: 0.75, span: 24, most: 45, col: 'rect', a: 0.35, b: 0.6, cap: 'flush', one: 9, every: 4, inset: 1, tone: TONE.grey },
  { id: 'track', wall: 'steep', under: 'box', deep: 1.8, span: 24, most: 36, col: 'oct', a: 0.8, b: 1.1, cap: 'flush', one: 12, every: 6, inset: 2, tone: TONE.grey },
  { id: 'steel70', wall: 'steep', rail: 'plain', under: 'steel', deep: 1.9, gap: 2.5, span: 37, most: 56, col: 'round', a: 0.55, b: 0.55, cap: 'drop', cw: 1.4, ch: 1.3, one: 5, every: 5.4, inset: 1.6, coat: COAT.slate, tone: TONE.grey }
];
// The wall at an edge: that of the walk where there is one.
export const wallAt = (W, walk) => WALLS[walk > 0.3 ? W.rail ?? W.wall : W.wall];
export const workOf = Object.fromEntries(WORKS.map((w, i) => [w.id, i]));
// Over low ground the girders are shallower: at least 4.6 m stay free for whoever drives below.
export const depth = (W, high) => Math.max(0.62 * W.deep, Math.min(W.deep, high - 4.6));
export const capOf = (W, high) => W.cap === 'flush' ? 0 : Math.max(0.45 * W.ch, Math.min(W.ch, high - W.deep - 3.6));
// How many columns stand beside each other under a deck of this width, and where, seen from its middle.
export function across(W, wide) { if (wide <= W.one) return [0]; const room = wide - 2 * W.inset, n = Math.max(2, Math.round(room / W.every) + 1), half = Math.max(room, 2.4) / 2; return Array.from({ length: n }, (_, i) => -half + 2 * half * i / (n - 1)); }
