// The savanna of the zoo, in the afternoon. A giraffe eats from a bundle of twigs that hangs four metres high: it strips the leaves off with a pull, a twig snaps back, then it grinds them slowly from side to side. Two zebras pull hay out of a heap. Somewhere a hoof comes down on dry ground. No animal has a voice here, and no bird: what sounds is leaves, straw and earth.
import { TAU, clamp, dice, white, band, low, high, curveOf, add, secs, span, times, pluck, product, level, ring, wander } from '../dsp.mjs'; import { place, stereo } from '../space.mjs'; import { at as curveAt } from '../world.mjs'; import { crackle } from './home.mjs';
const { exp, sin, PI } = Math, bump = (t, a, w) => exp(-(((t - a) / w) ** 2)), ground = (S, x, z, up) => [x, S.at(0)[1] - curveAt(S.W.above, 0) + up, z];
// leaves stripped off a twig: a tear that grows denser until the twig is free and springs back
const strip = d => { const L = d.between(0.34, 0.55), n = secs(L + 0.35), much = curveOf(n, t => 1500 * clamp(t / L) ** 2 * span(t, 0.02, L, 0.02, 0.05) + 320 * bump(t, L + 0.10, 0.05)), x = crackle(n, much, d, 0.95, [1300, 6000]); add(x, times(band(white(n, d), 2400, 0.6), much.map(v => (v / 1500) ** 1.2)), 0, 0.4); const f = d.between(420, 760); add(x, ring([[f, 1, 0.05], [f * 2.4, 0.6, 0.03], [f * 4.7, 0.3, 0.016]], 0.09, 0.0008), secs(L), 0.8); return level(high(x, 260, 0.6), 1); };
// one turn of the jaw: fresh leaves between broad teeth, wet and soft, no crunch
const grind = d => { const L = d.between(0.36, 0.48), n = secs(L + 0.08), w = wander(n, 18, d), g = curveOf(n, (t, i) => sin(PI * clamp(t / L)) ** 1.6 * exp(0.5 * w[i])), x = add(band(white(n, d), 760, 1.0), band(white(n, d), 1500, 1.1), 0, 0.45); times(x, g); add(x, crackle(n, g.map(v => 240 * v), d, 0.8, [700, 2600]), 0, 0.5); return level(x, 1); };
const hay = d => { const L = d.between(0.3, 0.6), n = secs(L + 0.1), x = crackle(n, curveOf(n, t => 700 * sin(PI * clamp(t / L)) ** 2), d, 1.1, [1800, 7000]); return level(high(x, 700, 0.6), 1); };
// a hoof as broad as a plate, on dry earth with a little sand on it
const hoof = (d, big) => { const n = secs(0.24), y = add(product(band(white(n, d), big ? 82 : 130, 1.3), pluck(n, 0.006, 0.040)), product(band(white(n, d), big ? 240 : 380, 1.0), pluck(n, 0.003, 0.018)), 0, 0.6); add(y, product(band(white(n, d), 1900, 0.7), pluck(n, 0.004, 0.014)), 0, 0.10); return level(high(y, 58, 0.7), 1); };

export function browse(S) {
  const { N, T, cue } = S, out = stereo(N), Z = cue.zoo; if (!Z) return out; const d = dice('browse'), put = (x, t, p, g, o = {}) => { if (t < T) place(S, out, x, t, p, { near: 2, fall: 0.75, bend: 0, gain: g, ...o }); };
  const at = ground(S, ...Z.twigs, 4.1); for (let t = -1.2; t < T; ) { put(strip(d), t, at, 0.34 * d.between(0.7, 1)); let u = t + d.between(0.75, 0.95); const many = 2 + d.int(2); for (let k = 0; k < many; k++, u += d.near(0.66, 0.06)) put(grind(d), u, [at[0] - 0.4, at[1] + 0.1, at[2]], 0.13 * d.between(0.7, 1)); t = u + d.between(0.05, 0.35); }
  for (const p of Z.hay) { const e = dice(`hay ${p[0]}`); for (let t = e.between(-0.8, 0.4); t < T; t += e.between(1.1, 2.2)) put(hay(e), t, ground(S, ...p, 0.6), 0.30 * e.between(0.5, 1)); } return out;
}
// Z.walks: [x, z, when a stride begins, seconds of a stride, how far it goes with each, heavy or light]. A giraffe sets down the hind foot, then the fore foot of the same side soon after it, then the other side
export function hooves(S) {
  const { N, T, cue } = S, out = stereo(N), Z = cue.zoo; if (!Z) return out; for (const [x, z, t0, stride, dx, dz, big] of Z.walks) { const d = dice(`hooves ${x}`); for (let k = -1; t0 + k * stride < T; k++) for (const [u, g, off] of [[0, 1, -1.2], [0.1875, 0.85, 1.2], [0.5, 0.95, -1.2], [0.6875, 0.8, 1.2]]) { const t = t0 + (k + u) * stride + 0.006 * d.gauss(); if (t >= 0 && t < T) place(S, out, hoof(d, big), t, ground(S, x + dx * (k + u) + off * (dx / (Math.hypot(dx, dz) || 1)), z + dz * (k + u) + off * (dz / (Math.hypot(dx, dz) || 1)), 0.05), { near: 3, fall: 0.7, bend: 0, gain: (big ? 0.75 : 0.45) * g * d.between(0.8, 1) }); } } return out;
}
void TAU; void low;
