import { STY, shade } from '../../../src/world/assets/landmarks/kit.js';
import { body, egg, folds, limb, melt, once, person, place, sculpt } from '../sculpt.js';
import { plate, oval, ridge, rosette, vine } from '../kit.js';
import { STONE } from './plan.js';

// The carved people of City Hall: the groups in its two great pediments and the giants that carry the western balcony. Free shapes after photographs of the whole, not copies of the works.
// A standing woman with one arm stretched out, a long robe and a cloak; 1.75 tall.
export const city = once(() => {
  const p = person({ head: [0.02, 1.64, 0.11], neck: [0, 1.44, 0.06], waist: [0, 1.12, 0.06], hip: [0.02, 0.92, 0.05], sh: [[-0.18, 1.4, 0.05], [0.18, 1.4, 0.05]], el: [[-0.33, 1.13, 0.1], [0.45, 1.34, 0.14]], ha: [[-0.44, 0.92, 0.18], [0.72, 1.38, 0.22]] }, { hair: 1, bust: 1, face: [0.35, 0, 0.94] });
  const robe = folds(body([limb([0, 1.0, 0.04], [0, 0.55, 0.06], 0.15, 0.21)], [limb([0, 0.55, 0.06], [0, 0.04, 0.04], 0.21, 0.28), 0.08], [limb([0.1, 0.86, 0.1], [0.16, 0.48, 0.22], 0.09, 0.08), 0.06], [limb([0.16, 0.48, 0.22], [0.15, 0.05, 0.16], 0.08, 0.06), 0.06]), [0, 1, 0], 6.5, 0.03), belt = folds(limb([-0.1, 1.2, 0.09], [0.1, 1.2, 0.09], 0.11), [0, 1, 0.1], 9, 0.02), cloak = folds(body([limb([-0.2, 1.42, -0.03], [-0.3, 0.2, -0.02], 0.09, 0.17)], [limb([0.16, 1.42, -0.04], [0.5, 1.22, 0.02], 0.08, 0.06), 0.06], [limb([0.42, 1.24, 0.02], [0.46, 0.72, 0.0], 0.07, 0.05), 0.05]), [0.1, 1, 0], 8, 0.022);
  return sculpt((x, y, z) => Math.max(melt(melt(p(x, y, z), robe(x, y, z), 0.03), Math.min(belt(x, y, z), cloak(x, y, z)), 0.03), -y), [-0.56, 0, -0.24, 0.84, 1.82, 0.42], 0.07);
});
// A woman lying at ease, propped on her elbow, her legs under a cloth to the left.
const resting = cell => () => {
  const p = person({ head: [0.4, 0.98, 0.14], neck: [0.35, 0.79, 0.1], waist: [0.2, 0.47, 0.08], hip: [0.02, 0.26, 0.1], sh: [[0.17, 0.76, 0.12], [0.52, 0.7, 0.08]], el: [[0.02, 0.54, 0.24], [0.66, 0.42, 0.12]], ha: [[-0.16, 0.44, 0.3], [0.56, 0.18, 0.24]], kn: [[-0.42, 0.4, 0.2], [-0.4, 0.26, 0.26]], ft: [[-0.84, 0.12, 0.16], [-0.8, 0.08, 0.26]] }, { hair: 1, bust: 1, face: [-0.6, 0, 0.8] });
  const cloth = folds(body([limb([0.02, 0.24, 0.1], [-0.42, 0.34, 0.2], 0.15, 0.11)], [limb([-0.42, 0.34, 0.2], [-0.84, 0.08, 0.18], 0.11, 0.07), 0.06], [limb([-0.1, 0.08, 0.2], [-0.8, 0.04, 0.24], 0.1, 0.06), 0.06]), [-1, 0.1, 0.1], 7, 0.024), seat = egg([0.2, 0.05, 0.02], [0.5, 0.2, 0.2]);
  return sculpt((x, y, z) => Math.max(melt(melt(p(x, y, z), cloth(x, y, z), 0.03), seat(x, y, z), 0.04), -y), [-1.02, 0, -0.14, 0.82, 1.14, 0.48], cell);
};
export const rest = once(resting(0.07)), child = once(resting(0.115));
// A strong man sitting with his back half turned.
const sitting = cell => () => {
  const p = person({ head: [0.14, 1.06, 0.04], neck: [0.1, 0.87, 0.08], waist: [0.02, 0.54, 0.14], hip: [0, 0.27, 0.1], sh: [[-0.15, 0.82, 0.14], [0.33, 0.8, 0.08]], el: [[-0.36, 0.6, 0.2], [0.48, 0.52, 0.16]], ha: [[-0.4, 0.34, 0.3], [0.56, 0.26, 0.2]], kn: [[-0.38, 0.42, 0.24], [0.42, 0.36, 0.26]], ft: [[-0.6, 0.06, 0.24], [0.66, 0.06, 0.32]] }, { m: 1.22, face: [0.8, 0, 0.6] }), cloth = folds(body([limb([-0.1, 0.2, 0.16], [-0.42, 0.34, 0.24], 0.13, 0.1)], [limb([0.02, 0.14, 0.18], [0.34, 0.1, 0.26], 0.12, 0.09), 0.05]), [1, 0.1, 0], 7, 0.02), seat = egg([0.05, 0.02, 0.04], [0.55, 0.22, 0.2]);
  return sculpt((x, y, z) => Math.max(melt(melt(p(x, y, z), cloth(x, y, z), 0.03), seat(x, y, z), 0.04), -y), [-0.76, 0, -0.16, 0.82, 1.22, 0.46], cell);
};
export const sitter = once(sitting(0.07)), second = once(sitting(0.105));
// A bearded giant to the hips, both arms over his bowed head, a cloth round his middle; 1.55 from the cloth to the hands.
export const giant = once(() => {
  const p = person({ head: [0.05, 1.2, 0.34], neck: [0.02, 1.04, 0.2], waist: [0, 0.62, 0.12], hip: [0, 0.42, 0.08], sh: [[-0.25, 1.04, 0.14], [0.25, 1.02, 0.14]], el: [[-0.42, 1.3, 0.26], [0.4, 1.34, 0.24]], ha: [[-0.1, 1.46, 0.24], [0.12, 1.47, 0.2]] }, { m: 1.38, beard: true, face: [0.1, -0.45, 0.88] });
  const cloth = folds(body([limb([-0.12, 0.44, 0.12], [0.12, 0.44, 0.12], 0.15)], [limb([0, 0.42, 0.1], [0, 0.0, 0.07], 0.18, 0.13), 0.06], [limb([0.14, 0.44, 0.18], [0.02, 0.06, 0.16], 0.07, 0.05), 0.04]), [0.2, 1, 0], 7, 0.026), load = egg([0, 1.5, 0.08], [0.24, 0.1, 0.2]), back = limb([0, 0.0, -0.05], [0, 1.4, -0.05], 0.14, 0.2);
  return sculpt((x, y, z) => Math.max(melt(melt(p(x, y, z), cloth(x, y, z), 0.03), Math.min(load(x, y, z), back(x, y, z)), 0.05), -y, y - 1.56), [-0.56, 0, -0.18, 0.54, 1.56, 0.56], 0.074);
});

// Group in a pediment: the city with her shield in the middle, plenty at rest on one side, work on the other, a ship, the sea and a child at the ends, all on a ground of leaves. y: floor, z: ground of the field. turned: the other way round, with other neighbours.
const BACK = [[-7.7, 0], [7.9, 0], [7.8, 0.32], [6.6, 0.75], [5.6, 1.02], [4.7, 1.5], [3.9, 1.75], [2.6, 2.3], [1.7, 2.75], [0.9, 3.0], [-0.6, 3.05], [-1.3, 2.75], [-2.6, 2.05], [-3.7, 1.72], [-4.9, 1.2], [-6.1, 0.9], [-7.2, 0.35]];
export function group(G, y, z, turned = false) {
  const s = turned ? -1 : 1, o = { col: STONE, flip: turned, back: false }, f = (M, x, k, a = 0, h = 0, q = 0.12) => place(G, M, { x: x * s, y: y + h, z: z + q, k, turn: a * s, ...o }), P = L => turned ? L.map(([a, b]) => [-a, b]).reverse() : L, W = 0xc2bfb7;
  G.use(shade(W, 0.9), { sty: STY.flute }); plate(G, P(BACK.map(([a, b]) => [a, y + b])), z, 0.16, 0.1); f(city(), 0.2, 2.02, 0, 0.1, 0.24); f(rest(), -3.7, 1.86, 0, 0, 0.24); f(sitter(), 3.0, 1.7, 0, 0, 0.28); f(second(), 4.0, 1.3, 0.5, 0.02, 0.12); f(child(), 6.2, 1.0, 0, 0, 0.2); f(second(), -6.5, 0.8, 0.3, 0, 0.18);
  G.use(shade(W, 0.98), { sty: STY.flute }); plate(G, oval(-1.45 * s, y + 1.3, 0.66, 1.02, 16), z + 0.2, 0.28, 0.1, { dome: 0.08 }); ridge(G, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return [-1.45 * s + 0.56 * Math.cos(a), y + 1.3 + 0.9 * Math.sin(a)]; }), 0.13, z + 0.46, 0.07, { closed: true }); rosette(G, -1.45 * s, y + 1.3, z + 0.54, 0.3, 0.08, 7);
  // fruit at her feet, leaves behind the men, rigging of the ship, waves
  for (const [a, b, r] of [[-2.3, 0.22, 0.24], [-2.05, 0.42, 0.22], [-1.95, 0.16, 0.22], [-2.55, 0.42, 0.18], [-2.2, 0.66, 0.17]]) rosette(G, a * s, y + b, z + 0.4, r, 0.24, 6); for (const [a, b, r, d] of [[1.45, 1.6, 0.42, 1], [2.0, 2.05, 0.34, -1], [1.25, 2.35, 0.32, 1], [1.55, 0.75, 0.38, -1], [-2.45, 1.75, 0.32, -1], [-0.95, 2.55, 0.3, -1], [-4.7, 0.95, 0.3, 1]]) vine(G, a * s, y + b, z + 0.12, r, d * s, { t: 0.16, d: 0.22, n: 8, leaves: 5 });
  for (const e of [-1, 1]) { const x = v => v * e * s; for (const [a, b, r, d] of e > 0 ? [[7.35, 0.26, 0.24, 1]] : [[5.6, 0.5, 0.34, -1], [7.2, 0.22, 0.2, 1]]) vine(G, x(a), y + b, z + 0.12, r, d * e * s, { t: 0.18, d: 0.2, n: 8, leaves: 3 }); }
  plate(G, P([[4.5, y + 0.35], [5.5, y + 0.5], [5.4, y + 0.95], [4.6, y + 1.0]]), z + 0.12, 0.3, 0.16, { dome: 0.1 }); for (const a of [4.45, 4.85, 5.2]) ridge(G, P([[a, y + 0.9], [a + 0.1, y + 1.95 - (a - 4.4) * 0.85]]).sort((p, q) => p[1] - q[1]), 0.09, z + 0.14, 0.1);
}
// The same from afar: one flat shape and the city in front of it.
export function groupFar(G, y, z, turned = false) { const s = turned ? -1 : 1, F = L => { const P = L.map(([a, b]) => [a * s, y + b]); if (turned) P.reverse(); for (let i = 1; i + 1 < P.length; i++) G.tri(P[0][0], P[0][1], z + 0.3, P[i][0], P[i][1], z + 0.3, P[i + 1][0], P[i + 1][1], z + 0.3); }; G.use(shade(STONE, 0.94), { sty: STY.flute }); F([[0.2, 0], [7.9, 0], [6.6, 0.75], [3.9, 1.8], [1.2, 3.0], [0.45, 3.7], [-0.1, 3.7], [-0.7, 3.0], [-2.6, 2.05], [-6.1, 0.9], [-7.7, 0]]); }
