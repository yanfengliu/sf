import { DECK, DEEP, FOLD, HAND, HANGERS, LG, LUG, RC, SPANS, STRUTS, TL, cable, half, slope } from './plan.js';

// Measures that only the close parts need, so they stand apart from plan.js, which is there from the start: what is up on the bridge for the people who look after it, and what stands along the sidewalks.
// RIG: the painters' frame on the second strut of the south tower, where its arms reach out to the south and how high.
// CRADLES: the platforms they hang from the tower. One before that strut, one before the south face of the west leg, where it stands against the sky for whoever looks from the city. s: its middle, wide, t: its ends, floor: height of its floor, top: where its wires hang from, wall: what its rollers lean on, AIR metres from its floor; the painter's strokes end where the folded ribs of the strut do, pots: at which end the paint stands.
const AIR = 0.25, hung = (wall, wide, o) => ({ s: wall - AIR - wide / 2, wide, wall, ...o });
export const RIG = { t: [-4.4, 0.2], reach: DEEP + FOLD + AIR + 0.38, y: 2.25 };
export const CRADLES = [
  hung(-DEEP - FOLD, 0.76, { t: [RIG.t[0] - 0.12, RIG.t[1] + 0.12], floor: 188.18, top: STRUTS[1].top + RIG.y - 0.12, pots: 1 }),
  hung(-half(7) - 0.02, 0.7, { t: [-TL - 1.5, -TL + 1.5], floor: 205.4, top: DECK + 0.1, pots: -1 }),
];
// How high over the cable's middle a hand rope runs at s: from post to post at the bands, 7 cm lower half way. At a tower it runs up to the pedestal on the saddle, where a turnbuckle keeps it tight.
const over = s => RC * Math.hypot(1, slope(s)) + HAND.up;
export const handRope = s => { let i = 0; while (i < HANGERS.length - 2 && HANGERS[i + 1] < s) i++; let a = HANGERS[i], b = HANGERS[i + 1], p = over(a), q = over(b), slack = 0.28; for (const m of [0, LG]) if (a < m && b > m) { slack = 0.1; if (s < m) { b = m - LUG.s; q = LUG.y - cable(b); } else { a = m + LUG.s; p = LUG.y - cable(a); } } const u = Math.max(0, Math.min(1, (s - a) / (b - a))); return p + (q - p) * u - slack * u * (1 - u); };

// ---- the sidewalks ----
// Pieces on the deck are drawn with x along the bridge, y above the road and z away from the road, each from a line of its own: FENCE the outer railing, KERB the steel girder beside the road with the railing of 2003 on it. PANEL: how long a panel is drawn; set in place it becomes as long as it has to be.
export const FENCE = 13.4, KERB = 9.72, PANEL = 7.608;
// NEAR, NEARLAMP: how many pixels a metre has to cover before the railings are bodies instead of what fence.js draws, and lamp posts instead of thin lines.
export const NEAR = 26, NEARLAMP = 12;
// The two railings, for their near version (walk.js) as well as for the far one (fence.js). bay: from post to post. bars: gap from one to the next, width along the rail, depth across it, lower and upper end. foot, top: the rails, [lower edge, upper edge, depth, how far beside the line]. post: like the bars.
export const RAILS = [
  { bars: [0.2536, 0.1, 0.075, 0.42, 1.39], foot: [0.35, 0.43, 0.11, 0], top: [1.385, 1.486, 0.13, 0], post: [3.804, 0.19, 0.15, 0.25, 1.585] },
  { bars: [3.804, 0.08, 0.016, 0.52, 1.42], foot: [0, 0, 0, 0], top: [1.382, 1.454, 0.072, 0.065], post: [3.804, 0, 0, 0, 0] },
];
// Panels of the deck: [from, to, number of the panel in its span, does its outer railing begin later or end sooner because a tower stands there?].
export const PANELS = SPANS.flatMap(([a, b, n, cut]) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n, i, i === 0 && cut[0] ? 1 : i === n - 1 && cut[1] ? -1 : 0]));
