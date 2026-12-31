// What skin is made of from very near, in three small pictures that repeat, made by arithmetic in a helper like leather (leather.js): the net of fine lines on the back of a hand, wrinkles as they lie across a joint, the fine creases of a palm (its long furrows are drawn by the shader, fine.bare.js).
import { SIZE, dice, field, cells, waves, creases, pictures } from './leather.js';
const { exp, max } = Math, ease = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
export const COVERS = [16, 32, 44]; // millimetres each picture covers
// Lines of two sizes, a millimetre apart and less than half of one. Where one is missing two fields run into each other; in between the skin bulges a little, and there are pores.
function net(R) {
  const n = SIZE, mm = COVERS[0], h = new Float32Array(n * n), low = new Float32Array(n * n), big = cells(15, R, 20), small = cells(37, R, 46), wx = waves(6, 7, R), wy = waves(7, 6, R), fx = waves(29, 31, R), fy = waves(31, 29, R), wide = field(5, R), pores = field(64, R);
  for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++, o++) { const u = x / n, v = y / n, a = u + wx(u, v) * .035 + fx(u, v) * .004, b = v + wy(u, v) * .035 + fy(u, v) * .004, [e, , w] = big(a, b), [f, , q] = small(a, b), s = ease(.08, .42, w) * (.45 + .55 * wide(u, v)), t = ease(.25, .60, q); low[o] = max(.052 * s * exp(-((e * mm / 17 / .075) ** 1.4)), .024 * t * exp(-((f * mm / 41 / .045) ** 1.4))); h[o] = .016 * ease(0, .5, e) * s - low[o] - .022 * ease(.84, .97, pores(u, v)); }
  return { h, low, top: .06 };
}
export function skin(seed = 11) {
  const R = dice(seed); return pictures([net(R),
    creases(R, { lines: [[2, 11, .26, .30, .72], [3, 18, .15, .22, .70], [5, 34, .06, .13, .75]], nets: [[20, 36, .035, .10, .70]], soft: [[2, 9, .30], [4, 15, .12]] }, COVERS[1]),
    creases(R, { lines: [[4, 9, .030, .12, .40]], nets: [[9, 10, .040, .10, .62], [19, 22, .040, .085, .74], [38, 44, .028, .07, .88]], soft: [[6, 7, .10]] }, COVERS[2])], COVERS);
}
