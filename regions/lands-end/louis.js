import { STY, plain, win } from '../../src/world/assets/landmarks/kit.js';

// Louis', the diner above the Sutro Baths (1937 to 2020). Outline, storeys and roofs from the raw points of the laser survey of 2023; boards, brick and shakes of the street front after a photograph of 2003 (Commons, "Louis' Restaurant.jpg", CC BY-SA 4.0).
// The sides towards the sea are not in that photograph: windows along the whole dining room are assumed. The sign over the door is left out.
plain('louisBoards', 'stone', { joint: [0.2, 40, 0.014, 0], weather: [0.1, 0.2, 0.12, 0] }); plain('louisBrick', 'brick', { joint: [0.215, 0.076, 0.014, 0.3], weather: [0.3, 0.16, 0.3, 0] });
win('louisSea', { cell: [1.55, 1.9], open: [0.035, 0.05, 0.965, 0.95], depth: 0.07, panes: [1, 1], bar: [0.05, 0.05], glass: '#1c2529', shine: 0.4, frame: '#4c231b', blinds: 0.1, lit: 0, tilt: 0.004, rough: 0.06, weather: [0.1, 0.1, 0.05, 0] });
win('louisPane', { cell: [0.86, 1.5], open: [0.08, 0.03, 0.92, 0.97], depth: 0.06, panes: [1, 1], bar: [0.05, 0.05], glass: '#20292c', shine: 0.4, frame: '#5a2318', blinds: 0.2, lit: 0, tilt: 0.004, rough: 0.06, weather: [0.1, 0.1, 0.05, 0] });
const RED = 0x5b281e, DARK = 0x4a2119, BRICK = 0x94452f, FOOT = 0x8d8373, SHAKE = 0x8a8166, ROOF = 0x8f8b82;
const MAIN = [[-8198.5, 2520], [-8188.7, 2519.6], [-8189, 2514.2], [-8190.4, 2506.9], [-8199.5, 2508.9]], ANNEX = [[-8188.7, 2521], [-8183.9, 2520.8], [-8185.3, 2512.2], [-8189.2, 2512.6]];

export default (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), body = (P, foot, floor, top) => { G.use(FOOT, { sty: STY.concrete, seed: 4 }); G.prism(P, foot, floor, { cap: false }); G.use(RED, { sty: STY.louisBoards, seed: 5 }); G.prism(P, floor, top + 0.18, { cap: false }); G.use(ROOF, { sty: STY.roof, seed: 6 }); G.cap2(P, top); };
  body(MAIN, 28.5, 35.3, 39.4); body(ANNEX, 30, 35.4, 38.65);
  // the dining room's windows look out to sea: north and west
  const pane = (a, b, y0, y1, sty, from = 0, to = 1, out = 0.04) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * out, nz = (b[0] - a[0]) / l * out, p = t => [a[0] + (b[0] - a[0]) * t + nx, a[1] + (b[1] - a[1]) * t + nz], [px, pz] = p(from), [qx, qz] = p(to), n = Math.max(1, Math.round(l * (to - from) / 1.55)); G.use(0x5b281e, { sty: STY[sty], seed: 8 }); G.quad(px, y0, pz, qx, y0, qz, qx, y1, qz, px, y1, pz, 0, 0, n * 1.55, 1.9); };
  pane(MAIN[3], MAIN[4], 36.35, 38.45, 'louisSea', 0.04, 0.96); pane(MAIN[4], MAIN[0], 36.35, 38.45, 'louisSea', 0.04, 0.68); pane(MAIN[2], MAIN[3], 36.35, 38.45, 'louisSea', 0.3, 0.94);
  // the street front: x from its left corner, z out to the sidewalk
  const [a, b] = MAIN, L = Math.hypot(b[0] - a[0], b[1] - a[1]), R = Math.atan2(a[1] - b[1], b[0] - a[0]); G.at(a[0], 0, a[1], R); F.at(a[0], 0, a[1], R);
  G.use(BRICK, { sty: STY.louisBrick, seed: 9 }); G.box(-0.02, 33.5, 0, 4.35, 36.7, 0.12); G.box(5.65, 33.5, 0, 8.05, 38.2, 0.12); G.box(9.05, 33.5, 0, L + 0.02, 38.2, 0.12);
  G.use(RED, { sty: STY.louisPane, seed: 11 }); G.quad(0.28, 36.72, 0.05, 4.16, 36.72, 0.05, 4.16, 38.18, 0.05, 0.28, 38.18, 0.05, 0, 0, 0.86 * 4, 1.5); G.quad(6.35, 36.75, 0.13, 7.25, 36.75, 0.13, 7.25, 38.1, 0.13, 6.35, 38.1, 0.13, 0, 0, 0.86, 1.5); G.quad(4.5, 35.55, 0.03, 5.5, 35.55, 0.03, 5.5, 37.75, 0.03, 4.5, 37.75, 0.03, 0, 0, 0.86, 1.5);
  G.use(DARK, { sty: STY.louisBoards, seed: 12 }); G.box(8.12, 35.2, 0, 8.98, 37.6, 0.05); G.box(-0.06, 38.2, 0, L + 0.06, 38.78, 0.16);
  // mansard of wood shakes along the street, with a short piece round both corners
  { const o = 0.4, i = 0.5, y0 = 38.72, y1 = 40.5, z = -3.2, t = 1.15, X = L; G.use(SHAKE, { sty: STY.shingle, seed: 14 });
    G.quad(-o, y0, o, X + o, y0, o, X - i, y1, -i, i, y1, -i, 0, 0, X, 2); G.quad(-o, y0, z, -o, y0, o, i, y1, -i, i, y1, z, 0, 0, 3.4, 2); G.quad(X + o, y0, o, X + o, y0, z, X - i, y1, z, X - i, y1, -i, 0, 0, 3.4, 2);
    G.use(DARK, { sty: STY.louisBoards, seed: 15 }); G.quad(t, y0, z, -o, y0, z, i, y1, z, t, y1, z); G.quad(X + o, y0, z, X - t, y0, z, X - t, y1, z, X - i, y1, z); G.quad(X - t, y0, -t, t, y0, -t, t, y1, -t, X - t, y1, -t); G.quad(t, y0, -t, t, y0, z, t, y1, z, t, y1, -t); G.quad(X - t, y0, z, X - t, y0, -t, X - t, y1, -t, X - t, y1, z);
    G.quad(i, y1, -i, X - i, y1, -i, X - t, y1, -t, t, y1, -t); G.quad(i, y1, z, i, y1, -i, t, y1, -t, t, y1, z); G.quad(X - i, y1, -i, X - i, y1, z, X - t, y1, z, X - t, y1, -t); G.quad(-o, y0, 0, X + o, y0, 0, X + o, y0, o, -o, y0, o); }
  // machines on the roof
  G.use(DARK, { sty: STY.metal, rough: 0.7, seed: 17 }); G.box(7.2, 39.3, -5.2, 8.3, 40.25, -4.1); G.box(8.5, 39.3, -5.6, 9.4, 40.05, -4.3); G.use(0x9a9a96, { sty: STY.metal, rough: 0.5, seed: 18 }); G.box(3.2, 39.3, -8.8, 4.3, 40.0, -7.6);
  if (near) { F.use(DARK, { sty: STY.smooth, rough: 0.6, seed: 19 }); for (const x of [0.2, 1.17, 2.14, 3.11, 4.08]) F.box(x, 36.66, 0.04, x + 0.09, 38.22, 0.13); F.box(0.2, 36.62, 0.02, 4.2, 36.72, 0.17); F.box(4.4, 35.5, 0.02, 4.5, 37.85, 0.12); F.box(5.5, 35.5, 0.02, 5.6, 37.85, 0.12); F.box(4.4, 37.75, 0.02, 5.6, 37.85, 0.12); F.use(0xd9d5ca, { sty: STY.smooth, rough: 0.6, seed: 20 }); F.box(6.27, 36.66, 0.12, 7.33, 36.75, 0.2); F.box(6.27, 38.1, 0.12, 7.33, 38.18, 0.17); F.box(6.27, 36.7, 0.12, 6.35, 38.15, 0.16); F.box(7.25, 36.7, 0.12, 7.33, 38.15, 0.16); }
  G.at(); F.at(); ctx.put('louis', G); if (near) ctx.put('louis-frames', F, { feature: 0.08 });
};
