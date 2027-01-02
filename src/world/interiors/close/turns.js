// In which order the n moments of a film picture let the sun through a net (hung.js). The map of its shade only knows yes and no. In a picture that stands alone neighbouring cells share the open ones between them; in a film all cells of a place are open in the same moments and shut in the others, as many of each as the cloth lets light through: then a soft edge is not made up of holes, and no grain is left.
// Front and back of the cloth take turns in different orders, so that two layers leave open what both of them leave open. Each order takes the same step again and again round the n moments; the two steps are as unlike as n allows to each other, and after that to the step in which the dots of a picture take turns (beat() in engine/shutter.js).
const shared = (a, b) => (b ? shared(b, a % b) : a), lap = (i, n) => Math.min(i % n, n - i % n);
// How near two of the n places (i a, i b) come to each other on a sheet of n by n whose edges are joined, squared: the farther, the more evenly they lie
const apart = (a, b, n) => { let d = Infinity; for (let i = 1; i < n; i++) d = Math.min(d, lap(i * a, n) ** 2 + lap(i * b, n) ** 2); return d; };
// -> [step of the front, step of the back]
export function turns(n) {
  let beat = Math.max(1, Math.round(n * 0.618034)); while (shared(beat, n) > 1) beat++; beat = lap(beat, n); const all = Array.from({ length: n >> 1 }, (_, i) => i + 1).filter(k => shared(k, n) === 1), good = all.filter(k => k > 1 && k !== beat), list = good.length > 1 ? good : all; let best = -1, pair = [list[0], list.at(-1)];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const v = apart(list[i], list[j], n) * 1e5 + Math.min(apart(list[i], beat, n), apart(list[j], beat, n)); if (v > best) { best = v; pair = [list[i], list[j]]; } } return pair;
}
// Is the cloth open at this place in moment i of n? open: the share of light it lets through, place: any number that changes slowly along the cloth, d: chance of the cell, 0 to 1. The same sum stands in the shader.
export const lets = (i, n, step, open, place, d = 0.5) => (((i * step % n) + d) / n + place) % 1 < open;
