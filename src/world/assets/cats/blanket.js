// The folded blanket the cat of the flat sleeps on: a few layers of wool on a seat, pressed down where the cat lies (nest.js), rolled at the folds, with the crease that tail and paws have pushed up. No three.js.
//   const B = blanket({ mid: [0, 0.09], top: 0.45 }), T = new Draped(B, B.P, B.light);   T.draw(pen)        (../../interiors/draped.js), in the frame of the chair: metres, x to the right of whoever stands before it, y up from the floor, z to its front
// mid: the middle of the seat, top: how high the seat is there, w, d: how wide and deep the folded blanket is, high: one layer of wool with the air over it.
// What comes back also says where the cat belongs: cat.at is the place and the height its frame stands at, its back to the back of the chair (dir of the cat: the way the seat's own left points)
import { press } from './nest.js';
const { PI, abs, cos, exp, floor, max, min, round, sin } = Math, soft = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
export function blanket({ mid = [0, 0], top = 0.45, w = 0.43, d = 0.44, layers = 4, high = 0.0085, cell = 0.0055 } = {}) {
  const pile = layers * high, bow = PI * high * 0.62, h = layers * d + (layers - 1) * bow, nu = round(w / 0.01) + 1, nv = round(h / cell) + 1, P = new Float32Array(nu * nv * 3), light = [new Uint8Array(nu * nv), new Uint8Array(nu * nv)], at = [0, 0.01], own = 0.05 /* it lies a little to the front */;
  // no fold lies exactly over the one below it, no layer is quite straight, no edge is a ruler
  const odd = (j, k) => { const a = sin(j * 12.9898 + k * 78.233) * 43758.5453; return a - floor(a) - 0.5; }, row = k => Array.from({ length: layers }, (_, j) => odd(j, k)), ends = row(1).map(v => v * 0.012), skew = row(2).map(v => v * 0.022), side = row(3).map(v => v * 0.009), turn = row(4).map(v => v * 20), edge = (j, a) => 0.0032 * sin(a * 17 + turn[j]) + 0.0016 * sin(a * 43 + turn[j] * 2);
  // the crease its tail and paws have pushed up before them, and a shallow one behind its back. x, z from the middle of the seat
  const crease = (x, z) => { const m = 0.186 + 0.016 * sin(x * 13 + 0.6), b = -0.125 - 0.03 * sin(x * 9 + 1.1); return 0.0085 * exp(-(((z - m) / 0.0125) ** 2)) * soft((x + 0.13) / 0.12) * soft((0.215 - x) / 0.1) + 0.004 * exp(-(((z - b) / 0.016) ** 2)) * soft((0.16 - abs(x - 0.02)) / 0.1); };
  const level = (j, x, z) => { const p = press(x, z, { at }), sink = p * 0.45, room = max(pile * 0.42, pile - (p - sink)), k = (j + 0.5) / layers, wave = 0.0011 * sin(x * 31 + j * 2.1) * sin(z * 27 + j) + 0.0007 * sin(x * 67 - z * 41 + j * 3), lie = 1 - soft((p - 0.001) / 0.006); return top - sink + room * k + (wave + (j === layers - 1 ? crease(x, z) : j === layers - 2 ? crease(x, z) * 0.45 : 0)) * lie * (0.3 + 0.7 * k); };
  for (let v = 0; v < nv; v++) {
    const s = v / (nv - 1) * h, j = min(layers - 1, floor(s / (d + bow))), e = s - j * (d + bow), back = j & 1, q = e > d ? (e - d) / bow : 0, run = min(e, d), next = min(layers - 1, j + 1), out = back ? -1 : 1; // on the way through a fold q goes from 0 to 1
    for (let u = 0; u < nu; u++) {
      const a = (u / (nu - 1) - 0.5) * w, on = k => { const r = back ? d / 2 - run : run - d / 2, wavy = edge(k >> 1, a) * (r / d * 2); return [side[k] + a + 0.0022 * sin(r * 21 + turn[k]) * (a / w * 2) - r * skew[k], own + r + wavy + a * skew[k]]; }, o = (v * nu + u) * 3; let [x, z] = on(j), y = 0;
      if (q > 0) { const [x1, z1] = on(next), y0 = level(j, x, z), y1 = level(next, x1, z1), r = (y1 - y0) / 2, k = soft(q); x += (x1 - x) * k; z += (z1 - z) * k + out * (r * 1.5 + ends[j] * 0.5) * sin(PI * q); y = (y0 + y1) / 2 - r * 1.06 * cos(PI * q); }
      else { const first = j > 0 ? soft(1 - e / 0.03) : 0, last = j < layers - 1 ? soft(1 - (d - e) / 0.03) : 0; y = level(j, x, z) + 0.0011 * (first - last); }
      P[o] = mid[0] + x; P[o + 1] = y; P[o + 2] = mid[1] + z;
      // what of it gets light: the top, the folds, and a finger's breadth in from the sides
      const open = exp(-min(a + w / 2, w / 2 - a) / 0.007), near = exp(-min(e, d - e) / 0.006) * 0.7, hid = 0.16 + 0.6 * max(open, near), k = v * nu + u; light[back ? 1 : 0][k] = round(255 * (q > 0 ? 0.95 : j === layers - 1 ? 1 : hid)); light[back ? 0 : 1][k] = round(255 * (q > 0 ? 0.4 : hid)); } }
  return { nu, nv, w, h, thick: high * 0.86, name: 'nest', P, light, cat: { at: [mid[0] + at[0], top + pile - high * 0.07, mid[1] + at[1]] } };
}
