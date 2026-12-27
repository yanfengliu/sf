// What one sees of the library from above: flat roof with a round well over the great hall and its cone of glass, a folded roof hovering beside it, two vaulted galleries with a ridge of glass, a triangular court.
import { draw } from '../../../src/world/assets/landmarks/kit.js';
import { DARK, DECK, GRANITE, M, SHEET, STEEL, pane, side, whole } from './plan.js';

const Y = 42.05, HALL = [293.8, 65.7], R = 10.4;
// a vault from one eave over a ridge of glass to the other: [distance, height]
const vault = (a, ya, b, yb, c, yc, d, yd, n) => { const arc = (p, yp, q, yq, up) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = up ? 1 - (1 - t) ** 2 : t * t; return [p + (q - p) * t, yp + (yq - yp) * k]; }); return [[[a, Y], ...arc(a, ya, b, yb, true)], [...arc(c, yc, d, yd, false), [d, Y]]]; };

export function roofs(G, near, use) {
  whole(G); use(DECK, 'roof'); const flat = (x0, z0, x1, z1, y = Y) => G.quad(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z0, x0, z0, x1, z1), [hx, hz] = HALL, q = 10.6;
  flat(246.4, 37.25, 341.1, 49.4); flat(246.4, 49.4, 339.6, 54); flat(246.4, 54, hx - q, 93.6); flat(hx - q, 54, hx + q, hz - q); flat(hx - q, hz + q, hx + q, 93.2); flat(hx + q, 54, 313.3, 79.2); flat(hx + q, 79.2, 308.2, 93.2);
  // square with a round hole
  const n = near ? 48 : 24, at = (i, r) => { const a = i / n * Math.PI * 2; return [hx + r * Math.cos(a), hz + r * Math.sin(a)]; }, edge = i => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = q / Math.max(Math.abs(c), Math.abs(s)); return [hx + c * k, hz + s * k]; };
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [edge(i), edge(i + 1), at(i + 1, R), at(i, R)]; G.quad(b[0], Y, b[1], a[0], Y, a[1], d[0], Y, d[1], c[0], Y, c[1]); }
  // the hall: wall of the well, gutter, cone of glass with a round cap
  use(0xb9b8b2, 'concrete'); G.lathe(hx, hz, [[R + 0.5, Y], [R + 0.5, 42.3], [R, 42.3], [R, 37.6]], n, { a0: 0 }); use(0x7f807d, 'concrete'); G.lathe(hx, hz, [[R, 37.62], [9.4, 37.62], [9.4, 38.6]], n);
  use(STEEL, 'lbDome'); G.lathe(hx, hz, [[9.4, 38.6], [2.2, 42.2]], 24, { cells: [24, 6] }); use(0xc3c6c4, 'metal', { rough: 0.45 }); G.lathe(hx, hz, [[2.3, 42.2], [2.3, 42.36], [1.2, 42.62], [0, 42.7]], 24, { smooth: true });
  // folded roof: a valley from corner to corner, the other two corners lifted; panes under it
  { const A = [267.2, 60.2, 46.3], B = [279.4, 52.4, 44.95], C = [292.6, 70.4, 47.2], D = [280.1, 78.6, 44.95], P = [A, D, C, B], t = 0.4, mid = [280, 65.5], tri = (a, b, c, dy, f) => f ? G.tri(a[0], a[2] - dy, a[1], c[0], c[2] - dy, c[1], b[0], b[2] - dy, b[1]) : G.tri(a[0], a[2] - dy, a[1], b[0], b[2] - dy, b[1], c[0], c[2] - dy, c[1]);
    use(SHEET, 'seamed', { rough: 0.55 }); tri(A, D, B, 0); tri(D, C, B, 0); use(0x9b9d9c, 'metal', { rough: 0.5 }); tri(A, D, B, t, true); tri(D, C, B, t, true); P.forEach((a, i) => { const b = P[(i + 1) % 4]; G.quad(a[0], a[2] - t, a[1], b[0], b[2] - t, b[1], b[0], b[2], b[1], a[0], a[2], a[1]); });
    const I = P.map(p => { const k = 0.9; return [mid[0] + (p[0] - mid[0]) * k, mid[1] + (p[1] - mid[1]) * k, 44.95 + (p[2] - 44.95) * k - t]; }); use(STEEL, 'lbPane', { seed: 5 }); I.forEach((a, i) => { const b = I[(i + 1) % 4], w = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2); G.quad8(a[0], 40.5, a[1], b[0], 40.5, b[1], b[0], b[2], b[1], a[0], a[2], a[1], 0, 0, w, 0, w, 3, 0, 3); }); }
  // triangular court behind Fulton Street, 4.4 m deep
  use(0x7c7d7a, 'roof'); G.tri(313.3, 37.6, 54, 313.3, 37.6, 69.4, 336, 37.6, 54); side(G, 'e'); use(GRANITE, 'lbStone'); G.wall(-69.4, 313.3, -54, 313.3, 37.6, Y); use(STEEL, 'lbPane'); pane(G, -68, -55, 38.2, 38.2 + 3 * M, 313.312, 14, 3); side(G, 's'); use(GRANITE, 'lbStone'); G.wall(313.3, 54, 336, 54, 37.6, Y); use(STEEL, 'lbPane'); pane(G, 314.5, 334, 38.2, 38.2 + 3 * M, 54.012, 21, 3);
  // ---- the galleries along Fulton and Larkin Street
  const m = near ? 5 : 3, glass = (c, r, y, top) => Array.from({ length: near ? 7 : 5 }, (_, i, a = i / (near ? 6 : 4) * Math.PI) => [c + r * Math.cos(a), y + (top - y) * Math.sin(a)]), sheet = (x0, x1, S) => { use(SHEET, 'seamed', { rough: 0.55 }); draw(G, x0, x1, S); };
  side(G, 's'); { const [p, r] = vault(53.35, 43.8, 51.3, 44.65, 50.2, 44.65, 48.1, 43.8, m), S = [...p, ...r]; sheet(262, 329, p); sheet(262, 329, r); use(STEEL, 'lbDome'); draw(G, 262, 329, glass(50.75, 0.55, 44.62, 45.45), { cell: [1.2, 9] }); G.wall(258, 48.6, 328, 48.6, 44, 44.6, 0, 0, 58, 1); side(G, 'e'); use(0x8f9496, 'metal'); G.wall(-53.35, 329, -48.1, 329, Y, 43.8); for (let i = 1; i + 2 < S.length; i++) G.quad(-S[i][0], 43.8, 329, -S[i + 1][0], 43.8, 329, -S[i + 1][0], S[i + 1][1], 329, -S[i][0], S[i][1], 329); }
  side(G, 'w'); { const [p, r] = vault(-256.8, 43.9, -260, 44.75, -261.6, 44.75, -264.6, 43.75, m), S = [...p, ...r]; sheet(48.1, 83.3, p); sheet(48.1, 83.3, r); use(STEEL, 'lbDome'); draw(G, 50, 83.3, glass(-260.8, 0.8, 44.72, 45.5), { cell: [1.2, 9] }); side(G, 's'); use(0x8f9496, 'metal'); G.wall(256.8, 83.3, 264.6, 83.3, Y, 43.75); for (let i = 1; i + 2 < S.length; i++) G.quad(-S[i][0], 43.75, 83.3, -S[i + 1][0], 43.75, 83.3, -S[i + 1][0], S[i + 1][1], 83.3, -S[i][0], S[i][1], 83.3); }
  // machines, a dish that looks up
  side(G, 's'); use(0xa5a7a6, 'metal'); G.box(287.8, Y, 42.2, 291.2, 42.6, 47.6); G.box(295.7, Y, 41.6, 299.5, 43.1, 47.4); G.box(292.4, Y, 43.2, 294.4, 43.5, 45.4); G.box(325.4, Y, 43, 328, 43, 45.6); use(0xd5d6d3, 'paint', { rough: 0.6 }); G.lathe(279.6, 83.3, [[0.25, Y], [0.25, 43.3], [1.1, 43.6], [1.7, 44.4]], near ? 20 : 10, { smooth: true }); G.lathe(279.6, 83.3, [[1.7, 44.4], [1.1, 43.66], [0, 43.4]], near ? 20 : 10, { smooth: true });
}

// The forecourt on Fulton Street: landing with ramps before the two doors, planter, walls of the way down to the yard
export function forecourt(G, near, use) {
  side(G, 's'); use(GRANITE, 'lbBlock'); G.box(323, 13, 24.05, 352.43, 19.45, 25.15); G.box(323, 13, 33.1, 352.43, 19.45, 34.15); G.box(313.2, 15, 24.05, 323, 20.25, 35.1); use(0x5b6a3f, 'smooth', { rough: 0.95 }); G.quad(313.6, 20.26, 34.7, 322.6, 20.26, 34.7, 322.6, 20.26, 24.45, 313.6, 20.26, 24.45);
}
