// Chance, always the same for the same question. Every concern has its own stream, so a change in one place does not reshuffle another:
//   roll(seed, 'coffee', person, day)   one number from 0 to 1        stream(seed, 'names', person)   a function that gives one after the other
const NAMES = new Map(); let next = 1;
const concern = c => { if (typeof c === 'number') return c; let n = NAMES.get(c); if (n === undefined) { n = 0; for (let i = 0; i < c.length; i++) n = Math.imul(n ^ c.charCodeAt(i), 0x5bd1e995) + next | 0; NAMES.set(c, n); } return n; };
const mix = (h, v) => { h = Math.imul(h ^ v, 0x9e3779b1); return h ^ h >>> 15; }, end = h => { h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); h = Math.imul(h ^ h >>> 16, 0x85ebca6b); return (h ^ h >>> 14) >>> 0; };
export const hash = (seed, what, a = 0, b = 0, c = 0) => end(mix(mix(mix(mix(mix(0x2545f491, seed), concern(what)), a), b), c));
export const roll = (seed, what, a = 0, b = 0, c = 0) => hash(seed, what, a, b, c) / 4294967296;
export function stream(seed, what, a = 0, b = 0, c = 0) { let s = hash(seed, what, a, b, c); return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Shapes for a number u from 0 to 1.
export function normal(u) { // the bell curve, turned around (Acklam)
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  u = Math.min(1 - 1e-9, Math.max(1e-9, u)); if (u < 0.02425) { const q = Math.sqrt(-2 * Math.log(u)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } if (u > 0.97575) return -normal(1 - u);
  const q = u - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
export const bell = (u, mean, spread, lo = -Infinity, hi = Infinity) => Math.max(lo, Math.min(hi, mean + spread * normal(u)));
// Which of the weights a number falls on.
export function pick(u, weights) { let s = 0; for (const w of weights) s += w; u *= s; for (let i = 0; i < weights.length; i++) { u -= weights[i]; if (u < 0) return i; } return weights.length - 1; }
