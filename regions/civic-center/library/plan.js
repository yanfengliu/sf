// Main Library of 1996: axes, colours, surfaces and the two tools that every wall of it uses.
// Axes: those of City Hall, x to the east along Fulton Street, z to the south, y above the sea. For a wall the frame is turned (side): x then runs to the right as one stands before it and z comes out of it.
import { plain, win } from '../../../src/world/assets/landmarks/styles.js';

export const O = [43.389, 2465.57], TURN = 0.16511, M = 0.92; // M: one panel of granite, one pane of glass; a bay has six
export const world = (x, z) => [O[0] + x * Math.cos(TURN) + z * Math.sin(TURN), O[1] - x * Math.sin(TURN) + z * Math.cos(TURN)];
const SIDE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };
export const side = (G, k) => G.at(O[0], 0, O[1], TURN + SIDE[k]);
export const whole = G => G.at(O[0], 0, O[1], TURN);
// The two blocks turned out of the grid: the large one with the vaulted roof; x along it, z towards Grove Street
export const BLOCK = [329.3, 72.5], SLANT = 33.2 * Math.PI / 180; export const block = (G, turn = 0) => G.at(...(([x, z]) => [x, 0, z])(world(...BLOCK)), TURN + SLANT + turn);

export const GRANITE = 0x8e9196, POLISHED = 0x474d55, BRONZE = 0x77766f, TAN = 0x928a7f, STEEL = 0xb0aea8, FRAME = 0x9d9c95, SHEET = 0x59656f, DECK = 0x7d7d79, DARK = 0x2a2c2e;
const soot = [0.05, 0.09, 0.04, 0];
plain('lbStone', 'concrete', { joint: [M, M, 0.024, 0.72], weather: soot });
plain('lbBlock', 'concrete', { joint: [2 * M, M, 0.026, 0.72], weather: soot });
plain('lbSteel', 'metal', { joint: [M, M, 0.026, 0.66], weather: [0.1, 0.3, 0.05, 0] });
const glass = { depth: 0.12, panes: [1, 1], glass: '#33403f', shine: 0.42, frame: '#a3a29a', bar: [0, 0], blinds: 0.22, lit: 0.3, tilt: 0.01, rough: 0.05, kind: 'metal', weather: [0.03, 0.05, 0, 0] };
win('lbPane', { cell: [M, M], open: [0.035, 0.035, 0.965, 0.965], ...glass, depth: 0.05 });                       // the grids of the tall windows, pane by pane
win('lbNet', { cell: [M, M], open: [0.035, 0.035, 0.965, 0.965], ...glass, depth: 0.05, panes: [2, 2], bar: [0.08, 0.08], frame: '#77746b' }); // the crosses in them, seen from afar
win('lbMilk', { cell: [M, M], open: [0.035, 0.035, 0.965, 0.965], ...glass, depth: 0.03, glass: '#98a19f', shine: 0.12, blinds: 0 }); // their one white row
win('lbLow', { cell: [M, M], open: [0.05, 0.05, 0.95, 0.95], ...glass, depth: 0.1, frame: '#85867f' });            // windows on the ground floor
win('lbWide', { cell: [3 * M, 3 * M], open: [0.02, 0.02, 0.98, 0.98], ...glass, depth: 0.08, frame: '#77787a', blinds: 0.45 }); // the square windows on Grove Street
win('lbDeep', { cell: [3 * M, 3 * M], open: [0.012, 0.012, 0.988, 0.988], ...glass, depth: 0.45, frame: '#6b6d70', blinds: 0.45 }); // the same from afar, set back by the shader
win('lbDoor', { cell: [M, 2.2], open: [0.05, 0.02, 0.95, 0.97], ...glass, glass: '#2b3331', lit: 3.12 });          // the halls behind the doors
win('lbMint', { cell: [M, M], open: [0.05, 0.05, 0.95, 0.95], ...glass, depth: 0.03, glass: '#3f555f', shine: 0.3, blinds: 0, lit: 0.6 }); // the slits of green glass
win('lbDome', { cell: [1, 1], open: [0.05, 0.03, 0.95, 0.97], ...glass, depth: 0.05, glass: '#4b6064', shine: 0.35, frame: '#c3c6c4', blinds: 0, lit: 3.1 });

// Wall in the plane z with rectangular holes [left, right, bottom, top]. Joints are counted from (us, vy).
export function pierced(G, a, b, y0, y1, z, H, us, vy) {
  const W = (p, q, s, t) => { if (q - p > 1e-3 && t - s > 1e-3) G.wall(p, z, q, z, s, t, p - us, s - vy, q - us, t - vy); };
  const X = [...new Set([a, b, ...H.flatMap(h => [h[0], h[1]])])].filter(q => q >= a && q <= b).sort((p, q) => p - q);
  for (let i = 0; i + 1 < X.length; i++) { const m = (X[i] + X[i + 1]) / 2; let y = y0; for (const h of H.filter(h => h[0] < m && h[1] > m).sort((p, q) => p[2] - q[2])) { W(X[i], X[i + 1], y, h[2]); y = h[3]; } W(X[i], X[i + 1], y, y1); }
}
// The four cheeks of a hole, from the wall at z back to the pane at z0
export function cheeks(G, [a, b, c, d], z, z0) { G.quad(a, c, z, a, c, z0, a, d, z0, a, d, z, 0, c, z - z0, d); G.quad(b, c, z0, b, c, z, b, d, z, b, d, z0, 0, c, z - z0, d); G.quad(a, c, z, b, c, z, b, c, z0, a, c, z0, 0, 0, b - a, z - z0); G.quad(a, d, z0, b, d, z0, b, d, z, a, d, z, 0, 0, b - a, z - z0); }
// A pane of nx by ny cells of a window style
export const pane = (G, a, b, c, d, z, nx, ny) => G.wall(a, z, b, z, c, d, 0, 0, nx, ny);
