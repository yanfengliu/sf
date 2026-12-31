import { DECK, DEEP, FOLD, HAND, HANGERS, LG, RC, STRUTS, TL, half, slope } from './plan.js';

// Measures of what is up on the Golden Gate Bridge for the people who look after it: the painters' frame and platforms, and the ropes to hold on to along the cables. Only the close parts need them, so they stand apart from plan.js, which is there from the start.
// RIG: the painters' frame on the second strut of the south tower, where its arms reach out to the south and how high.
// CRADLES: the platforms they hang from the tower. One before that strut, one before the south face of the west leg, where it stands against the sky for whoever looks from the city. s: its middle, wide, t: its ends, floor: height of its floor, top: where its wires hang from, wall: what its rollers lean on, pots: at which end the paint stands.
export const RIG = { t: [-4.4, 0.2], reach: DEEP + 1.25, y: 2.25 };
export const CRADLES = [
  { s: -3.42, wide: 0.76, t: [RIG.t[0] - 0.12, RIG.t[1] + 0.12], floor: 188.62, top: STRUTS[1].top + RIG.y - 0.12, wall: -DEEP - FOLD, pots: 1 },
  { s: -half(7) - 0.78, wide: 0.7, t: [-TL - 1.5, -TL + 1.5], floor: 205.4, top: DECK + 0.1, wall: -half(7) - 0.02, pots: -1 },
];
// How high over the cable's middle a hand rope runs at s: from post to post at the bands, 7 cm lower half way. At a tower it ends over the collar of the sleeve, 7.02 m from its middle.
const over = s => RC * Math.hypot(1, slope(s)) + HAND.up;
export const handRope = s => { let i = 0; while (i < HANGERS.length - 2 && HANGERS[i + 1] < s) i++; let a = HANGERS[i], b = HANGERS[i + 1], p = over(a), q = over(b); for (const m of [0, LG]) if (a < m && b > m) { if (s < m) { b = m - 7.02; q = RC + HAND.up; } else { a = m + 7.02; p = RC + HAND.up; } } const u = Math.max(0, Math.min(1, (s - a) / (b - a))); return p + (q - p) * u - 0.28 * u * (1 - u); };
