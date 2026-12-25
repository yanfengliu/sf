// Sizes of the California Street cable cars (Nos. 49 to 60, open at both ends with a closed cabin between), solved from photographs of cars 55, 57, 58, 59 and 60 and checked against the published 30 ft 3 in x 8 ft x 10 ft 2 in.
// Metres, rail tops at y = 0, front towards -z. The car is the same from either end: turned by half a turn it lies on itself, so one half of everything is built and put in twice.
import { table, bend, abs, hypot, clamp, lerp, max, min, sin, cos, onSkin, lace, frames, run, pane, smooth, PI } from './shape.js';
import { wall } from './milan.shape.js';
export const Y = { tread: 0.405, riser: 0.518, sill0: 0.605, sill1: 0.737, floor: 0.765, bump0: 0.585, blue: 1.023, sill: 1.582, sash: 1.614, belt: 1.61, head: 2.576, soffit: 2.588, bead: 2.622, end: 2.716, board: 2.752, pane0: 2.822, pane1: 2.952, eave: 2.972, top: 3.022, crown: 3.11 };
export const CAB = 1.62, JOINT = 0.305, EDGE = 1.024, NOSE = 4.469, CORNER = 4.40, POST = 1.052, POSTS = [3.565, 2.40], POLE = 1.136, POLES = [4.35, ...POSTS], TRUCK = 2.96, BASE = 1.58, WHEEL = 0.28, RAIL = 0.5685, SIDE = 1.153, FASCIA = 1.155, CLERE = 0.603, LOFT = 3.60; // cabin end, door joint, edge of the end panels and where they stand, outer face of the posts, grab poles, trucks, side walls, roof edge, walls and ends of the raised roof
export const side = table([[0.60, 1.052], [0.765, 1.063], [0.965, 1.083], [1.105, 1.103], [1.325, 1.13], [1.575, SIDE], [1.6, SIDE]]); // half width of the cabin at a height
export const POSTZ = [-1.5615, -0.781, 0, 0.781, 1.5615], WINZ = [-1.171, -0.3905, 0.3905, 1.171]; // posts between the side windows and the middles of these
export const PANEZ = [0, 0.395, 0.79, 1.185, 1.60, 2.04, 2.425, 2.81, 3.20, 3.58]; // posts between the panes of the raised roof
export const DOOR = { half: 0.335, top: 2.686, r: 0.16 }; // doorway of the cabin

// Walls as skins for the tools of shape.js (s runs to the left for somebody who stands outside): the end wall is made of three flat panels, the outer ones turned back by five degrees
export const MID = wall(JOINT, -NOSE, -JOINT, -NOSE), PANEL = s => wall(s * JOINT, -NOSE, s * EDGE, -CORNER);
export const skin = (w, d = 0) => Object.assign((s, y) => w.P((w.turn > 0 ? -1 : 1) * s, y, d), { k: w.turn > 0 ? -1 : 1, w });
export const flank = (d = 0) => (z, y) => [side(y) + d, y, z], FRONT = (d = 0) => (x, y) => [x, y, -CAB - d], BACK = (d = 0) => (x, y) => [-x, y, -CAB + d]; // right side of the cabin; its front wall seen from the open part, and from within
// Opening with an arched head, counter-clockwise when s points right: middle, half width, bottom, height at the corners, rise of the arch
export const arch = (c, h, y0, y1, rise, n = 8) => { const R = (h * h + rise * rise) / (2 * rise), a = Math.asin(h / R), o = [[c + h, y0]]; for (let i = 0; i <= n; i++) { const t = a - 2 * a * i / n; o.push([c + R * sin(t), y1 + rise - R + R * cos(t)]); } o.push([c - h, y0]); return o; };
export const rect = (a, b, y0, y1) => [[max(a, b), y0], [max(a, b), y1], [min(a, b), y1], [min(a, b), y0]];
// The doorway as an open line from its right foot over the rounded head to the left one; o: so much larger
export const doorway = (o = 0, y0 = Y.floor, n = 4) => { const h = DOOR.half + o, t = DOOR.top + o, r = DOOR.r + o, p = [[h, y0]]; for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; p.push([h - r + r * cos(a), t - 0.012 - r + r * sin(a)]); } p.push([0, t]); for (let i = n; i >= 0; i--) { const a = i / n * PI / 2; p.push([-h + r - r * cos(a), t - 0.012 - r + r * sin(a)]); } p.push([-h, y0]); return p; };
// The ring between two loops with the same number of points, inner one first
export function collar(m, S, A, B, { flip = 1, loop = true } = {}) { const r = L => L.map(([s, y]) => onSkin(m, S, s, y, { flip })); return lace(m, r(A), r(B), { loop, flip: flip > 0 }); }
// Sash with its pane: ring from the glass opening to its outer edge at depth d of the skin function, step to the glass (finish `lit`: at night the light of the cabin falls on it), pane; `back` adds the inside
export function sash(m, mk, wood, glass, inner, outer, d, { q = 0, deep = 0.018, back = null, lit = wood } = {}) {
  const S = mk(-d), g = -deep * 0.8; m.use(wood); collar(m, S, inner, outer); if (!q) { run(m, frames(S, inner), [[0, -0.003], [0.004, 0.0008]]); m.use(lit); run(m, frames(S, inner), [[0, g], [0, -0.003]]); } m.use(glass); const G = mk(g - d), n = nor(G, inner[0]); pane(m, inner.map(([s, y]) => G(s, y)), n); if (back) { m.use(back); collar(m, mk(-d - 0.036), inner, outer, { flip: -1 }); if (!q) run(m, frames(mk(-d - 0.036), inner), [[0, 0], [0, 0.036 - deep]]); }
}
const nor = (S, [s, y]) => { const e = 0.01, a = S(s, y), b = S(s + e, y), c = S(s, y + e), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = hypot(...n); return n.map(q => q / l); };

// Roof. Its edge seen from above: straight sides, round corners, ends bowed by 11 cm. Points of the front half from the right side over the front to the left; o: so much further out
export const bow = x => -(4.60 - 0.0909 * x * x);
export function eaves(o = 0, { n = 5, k = 6, from = 0, cuts = [] } = {}) { const X = FASCIA + o, c = 0.12 + o, P = [[X, 0, -from], ...cuts.map(z => [X, 0, -z]), [X, 0, bow(X) - o]], e = cuts.length; for (let i = 1; i < 2 * k; i++) { const x = lerp(X, -X, i / (2 * k)); P.push([x, 0, bow(x) - o]); } P.push([-X, 0, bow(X) - o], ...[...cuts].reverse().map(z => [-X, 0, -z]), [-X, 0, -from]); return bend(P, P.slice(1, -1).map((p, i) => (i === e || i === P.length - 3 - e ? c : 0)), n); }
// Upper face of the lower roof: an arch from side to side, highest where the raised part stands on it; over the open end it sinks to an almost flat edge, hidden behind the letter board
export const rim = z => lerp(Y.board, Y.end, smooth((abs(z) - 3.50) / 0.07));
export const deck = (x, z) => { const e = clamp((abs(z) - LOFT) / 0.95); return 2.675 + (0.187 - 0.17 * e * e) * (1 - x * x / 1.0404); };
// Raised roof: crown over a half width of 77 cm
export const LOFTX = 0.77, LOFTZ = 3.92;
export const crown = (x, z) => { const u = clamp(abs(x) / LOFTX), e = clamp((abs(z) - 3.35) / (LOFTZ - 3.35)); return Y.top + (Y.crown - Y.top) * (1 - u * u) * (1 - 0.2 * e * e); };
export function loft(o = 0, { n = 5, from = 0, cuts = [] } = {}) { const X = LOFTX + o, Z = LOFTZ + o, A = [[X, 0, -from], ...cuts.map(z => [X, 0, -z]), [X, 0, -Z + 0.07], [0.42, 0, -Z + 0.012], [0.2, 0, -Z], [0, 0, -Z - 0.004]], P = [...A, ...A.slice(0, -1).reverse().map(([x, , z]) => [-x, 0, z])], e = cuts.length; return bend(P, P.slice(1, -1).map((p, i) => (i === e || i === P.length - 3 - e ? 0.21 : 0)), n); }

// Bench: section from the nose of the seat over the hollowed seat and the back up to its rounded top, and the panelled front that leans in towards the floor
export const SEAT = [[0.795, 1.163], [0.788, 1.178], [0.768, 1.187], [0.70, 1.181], [0.62, 1.171], [0.54, 1.170], [0.482, 1.180], [0.447, 1.207], [0.428, 1.25], [0.415, 1.337], [0.402, 1.43], [0.390, 1.515], [0.378, 1.546], [0.355, 1.560]], BENCH = [-4.40, -2.34];
