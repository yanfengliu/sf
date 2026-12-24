// How the viaducts are made: what carries the deck, how far it spans, what it stands on. Types, years and spans come from the federal inventory of bridges (set `bridges` of tools/data), shapes and paint from street photographs. Which stretch is of which make is told in tools/bake/freeways/bents.mjs.
//   under  steel: plate girders side by side · beam: cast girders side by side · tee: ribs cast with the deck · box: one hollow girder · slab: a plate
//   deep   metres from the deck's surface to the lowest edge; gap: from girder to girder
//   span, most  usual and longest distance between columns
//   col    post: square steel post on a plinth · round · rect · oct: with cut corners; a, b: half its size along and across the road
//   cap    steel or drop: a beam below the girders, cw wide and ch deep · flush: hidden in the deck
//   one    decks up to this width stand on single columns; every: distance between columns across; inset: of the outer ones from the deck's edge
//   wall   which parapet (WALLS), with ground: true also where the road lies on the ground; coat: paint of the steel; tone: of the concrete
export const COAT = { none: 0, mint: 1, slate: 2, green: 3 }, TONE = { grey: 0, warm: 1, pale: 2, dark: 3 };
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
  walk: { tall: 1.12, in: [[-0.44, 0], [-0.40, 0.21], [-0.06, 0.24], [-0.02, 0.62]], out: [[0.27, 0.62], [0.30, -0.04], [0.68, -0.06], [0.68, -0.45]], pipe: [0.12, 1.09, 0.055], post: 2.44 }
};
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
  { id: 'over64', wall: 'old', under: 'box', deep: 1.4, span: 26, most: 46, col: 'round', a: 0.6, b: 0.6, cap: 'flush', one: 9.5, every: 5.6, inset: 2.8, tone: TONE.grey },
  { id: 'foot', wall: 'steep', under: 'box', deep: 0.75, span: 24, most: 45, col: 'rect', a: 0.35, b: 0.6, cap: 'flush', one: 9, every: 4, inset: 1, tone: TONE.grey },
  { id: 'track', wall: 'steep', under: 'box', deep: 1.8, span: 24, most: 36, col: 'oct', a: 0.8, b: 1.1, cap: 'flush', one: 12, every: 6, inset: 2, tone: TONE.grey }
];
export const workOf = Object.fromEntries(WORKS.map((w, i) => [w.id, i]));
// Over low ground the girders are shallower: at least 4.6 m stay free for whoever drives below.
export const depth = (W, high) => Math.max(0.62 * W.deep, Math.min(W.deep, high - 4.6));
export const capOf = (W, high) => W.cap === 'flush' ? 0 : Math.max(0.45 * W.ch, Math.min(W.ch, high - W.deep - 3.6));
// How many columns stand beside each other under a deck of this width, and where, seen from its middle.
export function across(W, wide) { if (wide <= W.one) return [0]; const room = wide - 2 * W.inset, n = Math.max(2, Math.round(room / W.every) + 1), half = Math.max(room, 2.4) / 2; return Array.from({ length: n }, (_, i) => -half + 2 * half * i / (n - 1)); }
