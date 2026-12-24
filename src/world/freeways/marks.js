// What is painted on the decks besides lines: bars of hatched fields, stop lines, arrows, diamonds of carpool lanes, words. The recipe tells each by a few numbers; here they become trapezoids and words for the table that the deck's shader reads.
// Pure, for the helper. Places are [l, s]: metres to the right of the road's line and along it. A driver reads arrows and words upright, so their top lies further along.
//   ['b', s, l, s, l, metres wide, 1 yellow]  a bar from one point to another, its ends run along the road      ['s', …] the same with square ends
//   ['a', which, s, l, metres long]           an arrow and its foot: a ahead, l left, r right, al, ar, ml and mr: change to the lane at the left, at the right
//   ['w', word, s, l]                         a word and its middle                                             ['d', s, l] a diamond and its middle
export const LETTER = 2.44, BROAD = 0.66; // how high the letters of a word are along the road, and how wide a letter as tall as this would be drawn: seen at a slant they look right
// A trapezoid: middle, the direction in which its width is measured, half of its axis, half its width at the foot and at the head.
const bar = (l0, s0, l1, s1, wide, gold = 0) => { const dl = l1 - l0, ds = s1 - s0, m = Math.hypot(dl, ds) || 1; return { c: [(l0 + l1) / 2, (s0 + s1) / 2], a: [0, 1], b: [dl / 2, ds / 2], w: [wide / 2 / Math.max(0.12, Math.abs(dl) / m), wide / 2 / Math.max(0.12, Math.abs(dl) / m)], gold }; };
const square = (l0, s0, l1, s1, w0, w1 = w0, gold = 0) => { const dl = l1 - l0, ds = s1 - s0, m = Math.hypot(dl, ds) || 1; return { c: [(l0 + l1) / 2, (s0 + s1) / 2], a: [ds / m, -dl / m], b: [dl / 2, ds / 2], w: [w0 / 2, w1 / 2], gold }; };
function arrow(which, s, l, n) {
  const P = (x, y) => [l + x, s + y * n], line = (x0, y0, x1, y1, w) => square(...P(x0, y0), ...P(x1, y1), w), head = (x0, y0, x1, y1, w) => square(...P(x0, y0), ...P(x1, y1), w, 0), T = 0.17;
  if (which === 'ml' || which === 'mr') { const d = which === 'ml' ? -1 : 1; return [line(0, 0, 0.35 * d, 0.34, T), line(0.35 * d, 0.33, 1.15 * d, 0.68, T), head(1.02 * d, 0.62, 1.72 * d, 1, 1.05)]; }
  const out = [], turn = d => { out.push(line(0, 0.30, 0.40 * d, 0.47, T), square(l + 0.36 * d, s + 0.47 * n, l + 0.92 * d, s + 0.47 * n, 0.26 * n, 0)); };
  if (which.includes('a')) out.push(line(0, 0, 0, 0.74, T), head(0, 0.72, 0, 1, 0.72)); else out.push(line(0, 0, 0, 0.32, T)); if (which.includes('l')) turn(-1); if (which.includes('r')) turn(1); return out;
}
// word(text): its number in the table of words, and how wide it is when its capitals are 1 high.
export function shapes(mark, word) {
  const [k, ...m] = mark; if (k === 'b' || k === 's') { const [s0, l0, s1, l1, wide, gold = 0] = m; return { quads: [(k === 'b' ? bar : square)(l0, s0, l1, s1, wide, ...(k === 'b' ? [gold] : [wide, gold]))], words: [] }; }
  if (k === 'a') return { quads: arrow(...m), words: [] }; if (k === 'd') { const [s, l] = m, a = 1.83, b = 0.50; return { quads: [[0, -a, b, 0], [b, 0, 0, a], [0, a, -b, 0], [-b, 0, 0, -a]].map(([x0, y0, x1, y1]) => square(l + x0, s + y0, l + x1, s + y1, 0.15)), words: [] }; }
  const [text, s, l] = m, w = word(text); return { quads: [], words: [{ no: w.no, l: l - w.wide * BROAD / 2, s: s - LETTER / 2, s1: s + LETTER / 2 }] };
}
// All marks for the shader. put(road, station, what): called once for every stretch between two stations that something lies on. Gives the texels: per stretch its trapezoids (two texels each), then its words.
export function paint(F, word, put, EVERY = 4) {
  const at = new Map(), data = [], add = (road, s0, s1, k, v) => { const r = F.roads[road]; if (!r) return; for (let i = Math.max(0, Math.floor(s0 / EVERY)); i <= Math.min(r.n - 2, Math.floor(s1 / EVERY)); i++) { const key = road * 65536 + i, o = at.get(key) ?? { road, i, quads: [], words: [] }; o[k].push(v); at.set(key, o); } };
  for (const [road, ...m] of F.marks) { const { quads, words } = shapes(m, word); for (const q of quads) { const r = Math.abs(q.b[1]) + Math.max(...q.w) * Math.abs(q.a[1]) + 0.2; add(road, q.c[1] - r, q.c[1] + r, 'quads', q); } for (const w of words) add(road, w.s - 0.5, w.s1 + 0.5, 'words', w); }
  let lost = 0; for (const o of at.values()) { const Q = o.quads.slice(0, 15), W = o.words.slice(0, 3); lost += o.quads.length - Q.length + o.words.length - W.length; put(o.road, o.i, (data.length / 8) | Q.length << 16 | W.length << 20); for (const q of Q) data.push(q.c[0] + (q.gold ? 1000 : 0), q.c[1], ...q.a, ...q.b, ...q.w); for (const w of W) data.push(w.l, w.s, BROAD, LETTER, w.no, 0, 0, 0); }
  if (lost) console.warn('freeways: too many marks in one place,', lost, 'left out'); return new Uint32Array(Float32Array.from(data).buffer);
}
