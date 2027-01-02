import { egg } from '../../src/world/assets/landmarks/kit.js';
import { net, rnd, sheet, tint } from '../richmond/kit.js';

// The carving beside the arch of the Temple of Music: on the right a woman who blows a long trumpet, on the left one with a lyre, each leaning along the curve with a cloth round her hips, laurel behind them. Own shapes after photographs of Robert Aitken's figures: their pose and size, not a copy of them.
// Everything is raised work on the plane z = 0 of a template, x and y as in the front of the building (temple.js).
const H = Math.hypot, mix = (a, b, t) => a + (b - a) * t;
// A limb: half round along a line of points [x, y, half its width, how far it stands out].
function limb(G, P, m = 7, tone = 1) {
  const n = P.length - 1, T = P.map((_, j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(n, j + 1)], l = H(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  net(G, m, n, (i, j) => { const [x, y, r, d] = P[j], a = Math.PI * i / m, c = -Math.cos(a) * r, s = Math.sin(a); return [x + T[j][1] * c, y - T[j][0] * c, d * (0.15 + 0.85 * s) - (i === 0 || i === m ? 0.14 * d + 0.004 : 0)]; }, { tone: i => (i === 0 || i === m ? 0.66 : i === 1 || i === m - 1 ? 0.86 : 1.02) * tone });
}
// More points between those of a line, so that it bends softly.
const soft = (P, k = 3) => { const at = (i, c) => P[Math.max(0, Math.min(P.length - 1, i))][c], out = []; for (let i = 0; i + 1 < P.length; i++) for (let s = 0; s < k; s++) { const t = s / k; out.push([0, 1, 2, 3].map(c => { const a = at(i - 1, c), b = at(i, c), d = at(i + 1, c), e = at(i + 2, c); return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); })); } out.push(P.at(-1)); return out; };
// A leaf of laurel from (x, y) towards the angle a, l long.
function leaf(G, x, y, a, l, w, up) { const c = Math.cos(a), s = Math.sin(a), S = [0, 0.75, 1, 0.8, 0.05]; net(G, 2, 4, (i, j) => { const t = j / 4, e = (i - 1) * w * S[j], r = l * t; return [x + c * r + s * e, y + s * r - c * e, up * (0.35 + 0.65 * Math.sin(t * 2.4)) + (i === 1 ? 0.03 : -0.005)]; }, { tone: (i, j) => i === 1 ? 1.04 : j ? 0.84 : 0.7 }); }

const MAID = { // the right-hand one; x is measured from the middle of the arch
  right: { body: [[4.74, 86.42, 0.13, 0.2], [4.86, 86.24, 0.3, 0.3], [5.04, 86.02, 0.43, 0.42], [5.2, 85.72, 0.36, 0.38], [5.33, 85.42, 0.28, 0.33], [5.46, 85.12, 0.38, 0.4], [5.6, 84.84, 0.43, 0.44], [5.74, 84.56, 0.36, 0.38]], head: [4.6, 86.84], face: -1,
    legs: [[[5.68, 84.8, 0.28, 0.4], [5.98, 84.34, 0.27, 0.42], [6.24, 83.82, 0.2, 0.36], [6.36, 83.5, 0.165, 0.3], [6.47, 83.12, 0.17, 0.28], [6.57, 82.72, 0.1, 0.2], [6.62, 82.46, 0.08, 0.17], [6.58, 82.2, 0.1, 0.19], [6.53, 82.04, 0.05, 0.1]], [[5.5, 84.75, 0.26, 0.28], [5.78, 84.32, 0.22, 0.27], [6.04, 83.86, 0.17, 0.22], [6.2, 83.46, 0.13, 0.17], [6.35, 83.0, 0.1, 0.13], [6.46, 82.7, 0.06, 0.1]]],
    arms: [[[4.92, 86.22, 0.14, 0.34], [4.66, 86.02, 0.125, 0.42], [4.36, 85.9, 0.1, 0.42], [4.1, 86.12, 0.095, 0.4], [3.82, 86.42, 0.07, 0.36], [3.66, 86.64, 0.06, 0.32], [3.62, 86.8, 0.05, 0.26]], [[4.98, 86.3, 0.12, 0.18], [4.72, 86.34, 0.1, 0.24], [4.46, 86.38, 0.085, 0.26], [4.26, 86.58, 0.075, 0.28], [4.12, 86.74, 0.06, 0.28]]] },
  left: { body: [[4.78, 86.46, 0.13, 0.2], [4.9, 86.26, 0.3, 0.3], [5.02, 86.02, 0.42, 0.42], [5.3, 85.74, 0.35, 0.38], [5.58, 85.46, 0.28, 0.33], [5.84, 85.18, 0.37, 0.4], [6.02, 84.88, 0.41, 0.44], [6.12, 84.56, 0.35, 0.38]], head: [4.66, 86.9], face: -1,
    legs: [[[6.08, 84.82, 0.28, 0.4], [6.24, 84.3, 0.27, 0.42], [6.34, 83.8, 0.2, 0.36], [6.38, 83.46, 0.165, 0.3], [6.46, 83.06, 0.17, 0.28], [6.56, 82.66, 0.1, 0.2], [6.62, 82.4, 0.08, 0.17], [6.58, 82.14, 0.1, 0.19], [6.52, 82.0, 0.05, 0.1]], [[5.86, 84.8, 0.25, 0.28], [5.96, 84.34, 0.22, 0.27], [6.08, 83.86, 0.17, 0.22], [6.18, 83.46, 0.13, 0.17], [6.3, 83.04, 0.1, 0.13], [6.42, 82.74, 0.06, 0.1]]],
    arms: [[[4.84, 86.24, 0.14, 0.34], [4.52, 86.12, 0.125, 0.42], [4.16, 86.06, 0.1, 0.42], [3.86, 86.22, 0.095, 0.4], [3.58, 86.46, 0.07, 0.36], [3.44, 86.66, 0.06, 0.32], [3.42, 86.8, 0.05, 0.26]], [[4.96, 86.34, 0.12, 0.18], [4.6, 86.4, 0.1, 0.22], [4.28, 86.48, 0.085, 0.24], [3.98, 86.66, 0.07, 0.26], [3.78, 86.86, 0.055, 0.26]]] },
};

// s 1: the right side of the arch, -1: the left. Everything is drawn for the right and turned over by `X`.
export function carved(G, s, { R, spring, top, x1 }) {
  const M = s > 0 ? MAID.right : MAID.left, C = G.C, side = P => s > 0 ? P : P.map(([x, ...r]) => [-x, ...r]), body = [...M.body, ...M.legs[0], ...M.arms[0], [...M.head, 0.42]];
  // laurel: stems that fan out from behind her, leaves in pairs; none over her body, the arch or the edge of the field
  const free = (x, y) => H(x, y - spring) > R + 0.1 && x < x1 - 0.1 && y < top - 0.06 && body.every(([a, b, r]) => H(x - a, y - b) > r * 0.9); let k = 0;
  const stems = [[[1.15, 87.3], [2.2, 87.2], [3.2, 86.95], [4.2, 86.7]], [[2.1, 87.02], [2.9, 86.8], [3.7, 86.4]], [[5.0, 86.5], [5.6, 86.9], [6.3, 87.25]], [[5.3, 86.2], [5.9, 86.4], [6.55, 86.75]], [[5.5, 85.9], [6.1, 85.9], [6.6, 86.15]], [[4.9, 86.9], [5.2, 87.2], [5.7, 87.35]], [[5.9, 85.3], [6.3, 85.45], [6.62, 85.6]], [[6.1, 84.7], [6.5, 84.9], [6.64, 85.1]], [[6.45, 84.2], [6.6, 83.8], [6.66, 83.3]]];
  G.C = tint(C, 0.93); for (const L of stems) { const P = soft(L.map(([x, y]) => [x, y, 0.022, 0.07]), 5), D = side(P); limb(G, D, 3); for (let i = 0; i < P.length; i++) { const [x, y] = P[i], [a, b] = P[Math.max(0, i - 1)], [c, d] = P[Math.min(P.length - 1, i + 1)], t = Math.atan2(d - b, c - a); for (const e of i === P.length - 1 ? [0] : [-1, 1]) { const w = t + e * (0.75 + 0.3 * rnd(k, 3)), l = 0.24 + 0.13 * rnd(k, 5), q = [x + Math.cos(w) * l, y + Math.sin(w) * l]; k++; if (!free(x + Math.cos(w) * l * 0.5, y + Math.sin(w) * l * 0.5) || !free(...q)) continue; leaf(G, s * x, y, s > 0 ? w : Math.PI - w, l, 0.075 + 0.02 * rnd(k, 7), 0.1 + 0.07 * rnd(k, 9)); } } }
  // cloth: round her hips, and a loose end that the wind has taken behind her back
  G.C = tint(C, 0.98); const [hx, hy] = M.body[6], fly = [[[hx + 0.1, hy - 0.02], [hx + 0.48, hy - 0.2]], [[hx + 0.38, hy + 0.5], [hx + 0.86, hy + 0.36]], [[hx + 0.46, hy + 0.98], [hx + 1.0, hy + 0.96]], [[hx + 0.2, hy + 1.4], [hx + 0.82, hy + 1.66]]].map(E => E.map(([x, y]) => [Math.min(x, x1 - 0.06), y])), wrap = [[[hx - 0.02, hy - 1.02], [hx + 0.72, hy - 1.2]], [[hx - 0.2, hy - 0.6], [hx + 0.62, hy - 0.72]], [[hx - 0.42, hy - 0.16], [hx + 0.5, hy - 0.22]], [[hx - 0.44, hy + 0.2], [hx + 0.38, hy + 0.14]]].map(E => E.map(([x, y]) => [Math.max(Math.min(x, x1 - 0.04), Math.sqrt(Math.max(0, (R + 0.05) ** 2 - (y - spring) ** 2))), y]));
  const turned = E => s > 0 ? E : E.map(L => L.slice().reverse().map(([x, y]) => [-x, y])); sheet(G, turned(fly), 5, 0.16, 0.05);
  // the far leg and arm first, then the body, then what is nearest
  G.C = C; limb(G, side(soft(M.legs[1], 2)), 6, 0.9); limb(G, side(soft(M.arms[1], 2)), 6, 0.92); limb(G, side(soft(M.body, 3)), 10); sheet(G, turned(wrap), 7, 0.4, 0.055); limb(G, side(soft(M.legs[0].slice(2), 3)), 8);
  { const [x, y] = M.body[2]; for (const [a, b] of [[-0.2, 0.0], [0.1, -0.13]]) egg(G, s * (x + a), y + b - 0.08, 0.325, 0.155, 0.15, 0.13, { seg: 10, rings: 6 }); }
  limb(G, side(soft(M.arms[0], 3)), 8);
  // head in profile, hair tied at the back
  { const [x, y] = M.head; egg(G, s * x, y, 0.14, 0.27, 0.35, 0.3, { seg: 12, rings: 8 }); egg(G, s * (x - 0.2), y - 0.06, 0.16, 0.1, 0.1, 0.16, { seg: 8, rings: 5 }); egg(G, s * (x - 0.13), y - 0.24, 0.16, 0.12, 0.1, 0.16, { seg: 8, rings: 5 }); G.C = tint(C, 0.9); for (let i = 0; i < 9; i++) { const a = -0.5 + i / 8 * 3.1; egg(G, s * (x + Math.cos(a) * 0.24), y + 0.04 + Math.sin(a) * 0.29, 0.15, 0.115, 0.105, 0.2, { seg: 7, rings: 5 }); } egg(G, s * (x + 0.36), y + 0.02, 0.1, 0.17, 0.15, 0.2, { seg: 8, rings: 5 }); G.C = C; }
  // trumpet or lyre
  if (s > 0) limb(G, [[4.36, 86.8, 0.03, 0.3], [3.6, 86.88, 0.034, 0.3], [2.6, 87.0, 0.04, 0.27], [1.85, 87.1, 0.05, 0.24], [1.6, 87.13, 0.07, 0.24], [1.44, 87.15, 0.12, 0.24], [1.36, 87.16, 0.17, 0.22]], 7);
  else { const U = (w, h, r) => soft([[-3.3 - w, 87.22 + 0.02, r, 0.26], [-3.3 - w * 1.15, 87.0, r, 0.28], [-3.3 - w * 0.7, 86.74, r * 1.3, 0.28], [-3.3, 86.66, r * 1.5, 0.28], [-3.3 + w * 0.7, 86.74, r * 1.3, 0.28], [-3.3 + w * 1.15, 87.0, r, 0.28], [-3.3 + w, 87.24, r, 0.26]], 3); limb(G, U(0.24, 0.5, 0.032), 6); limb(G, [[-3.58, 87.2, 0.025, 0.27], [-3.02, 87.22, 0.025, 0.27]], 5); for (const x of [-0.1, -0.03, 0.04, 0.11]) limb(G, [[-3.3 + x, 86.72, 0.007, 0.26], [-3.3 + x, 87.2, 0.007, 0.26]], 2, 0.9); }
}
