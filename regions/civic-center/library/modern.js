// The other two sides of the library, which answer Market Street: the wall on Grove Street with its two open frames, the stair tower, the low building with a terrace on Hyde Street, and the steel block turned out of the grid.
import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { DARK, GRANITE, M, POLISHED, SHEET, STEEL, block, cheeks, pane, pierced, side } from './plan.js';

const FOOT = 15.5, TOP = 42.28, W3 = 1.5 * M, ROWS = [24.95, 29.5, 34.05], CHEEK = 0x6b6d70;
const SOUTH = 93.3, COLS = [0, 1, 2, 3, 4].map(k => 266.4 + k * 6 * M), PAIR = [297, 304.3], FRAMES = [[308.6, 317.3, 34.05, 41.4], [319.3, 327.6, 34.05, 41.4]], GATE = [297.3, 305.9, FOOT, 22.65];
const TOWER = { s: [93.82, 328.3, 341.25, 334.8], e: [341.25, -93.82, -81, -87.4], n: [-81, -341.25, -328.3, -334.8], w: [-328.3, 81, 93.82, 87.4] };

export function modern(G, near, use) {
  let seed = 40; const stone = (sty = 'lbStone', col = GRANITE) => use(col, sty);
  // a hole with metal cheeks, d deep, and a pane of nx by ny cells at its back
  const opening = (h, z, d, sty, nx, ny, col = CHEEK) => { if (!near) { use(STEEL, sty === 'lbWide' ? 'lbDeep' : sty, { seed: seed += 3 }); return pane(G, ...h, z + 0.012, nx, ny); } use(col, 'metal', { rough: 0.6 }); cheeks(G, h, z, z - d); use(STEEL, sty, { seed: seed += 3 }); pane(G, ...h, z - d, nx, ny); };
  // the square windows: one large sheet of glass under a transom
  const square = (h, z) => { opening(h, z, 0.45, 'lbWide', 1, 1); if (near) use(0x77787a, 'metal'), G.box(h[0], h[3] - 0.78, z - 0.45, h[1], h[3] - 0.7, z - 0.39, 'klr'); };
  // a band of polished granite between and beside the holes
  const band = (a, b, y0, y1, z, H) => { use(POLISHED, 'lbStone', { rough: 0.3 }); let x = a; for (const [p, q] of [...H.sort((s, t) => s[0] - t[0]), [b, b]]) { if (p - x > 0.02) G.wall(x, z + 0.006, p, z + 0.006, y0, y1, 0.02, 0.02, p - x, 0.9); x = q; } };

  // ---- Grove Street
  side(G, 's'); {
    const z = SOUTH, us = COLS[0] + M / 2, wide = COLS.flatMap(c => ROWS.map(y => [c - W3, c + W3, y, y + 3 * M])), low = COLS.map(c => [c - W3, c + W3, 20.4, 23.16]), slim = PAIR.flatMap(c => ROWS.map(y => [c - M, c + M, y, y + 3 * M]));
    const grid = [[308.4, 316.7, 29.3, 32.98], [308.4, 316.7, 24.95, 28.63], [309.3, 316.66, 21.2, 23.96]], east = [[320.3 - W3, 320.3 + W3, 29.5, 32.26], [325, 326.4, 29.5, 32.26], [320.3 - W3, 320.3 + W3, 24.95, 27.71], [325, 326.4, 24.95, 27.71]], tall = [320.3, 323.2, 326.1].map(c => [c - M, c + M, 20.4, 24.08]);
    stone(); pierced(G, 262.2, 328.3, FOOT, TOP, z, [...near ? [...wide, ...low, ...slim, ...grid, ...east, ...tall] : [], ...FRAMES, GATE], us, ROWS[0]);
    for (const h of [...wide, ...low]) square(h, z); for (const h of slim) opening(h, z, 0.4, 'lbPane', 2, 3); for (const h of grid) opening(h, z, 0.4, 'lbPane', Math.round((h[1] - h[0]) / M), Math.round((h[3] - h[2]) / M)); for (const h of east) opening(h, z, 0.4, 'lbPane', h[1] - h[0] > 2 ? 3 : 2, 3); for (const h of tall) opening(h, z, 0.3, 'lbLow', 2, 4);
    band(262.2, 294.4, 24.95, 24.95 + M, z, COLS.map(c => [c - W3, c + W3])); band(322, 328.3, 24.95, 24.95 + M, z, [[325, 326.4]]);
    use(STEEL, 'lbLow', { seed }); for (const c of [...COLS, ...PAIR]) pane(G, c - 0.3, c + 0.3, 39, 40.9, z + 0.012, 1, 1);
    use(POLISHED, 'lbStone', { rough: 0.35 }); G.box(262.2, 37.95, z, 308.2, 38.2, z + 0.24, 'k'); G.box(262.2, 37.5, z, 308.2, 37.7, z + 0.1, 'k');
    stone('lbBlock'); for (const [a, b] of [[262.2, GATE[0]], [GATE[1], 328.3]]) { G.box(a, FOOT, z, b, 20.05, z + 0.2, 'kb'); if (near) { use(DARK, 'dark'); for (const y of [19.62, 19.82]) G.box(a - 0.005, y, z, b + 0.005, y + 0.03, z + 0.206, 'ktb'); stone('lbBlock'); } }
    use(STEEL, 'lbLow', { seed }); for (const c of [312, 323.2, 327]) pane(G, c - 0.35, c + 0.35, 18.4, 19.3, z + 0.212, 1, 1);
    // the entrance: three steps, doors 1.7 m back, the name over it
    const [a, b, , t] = GATE, i = z - 1.7; stone(); cheeks(G, GATE, z, i); use(STEEL, 'lbDoor', { seed }); pane(G, a, b, 18.45, 20.75, i, 9, 1); use(STEEL, 'lbLow', { seed }); pane(G, a, b, 20.9, t, i, 9, 2); use(0xa8a59c, 'metal'); G.box(a, 20.75, i, b, 20.9, i + 0.1, 'klr'); use(0x96958f, 'stone'); for (let k = 0; k < 3; k++) G.box(a, FOOT, i, b, 18.45 - k * 0.16, z - 0.2 + k * 0.34, 'kb');
    if (near) { use(0x3c3b38, 'metal', { rough: 0.5 }); letters(G, 'SAN FRANCISCO PUBLIC LIBRARY', 302.4, 23.35, z + 0.03, 0.34, { t: 0.13, d: 0.025, serif: 0.05, gap: 0.34 }); }
    // two banners across the pavement
    side(G, 'e'); for (const [x, c] of [[296.2, 0x24467e], [307.2, 0x9fb79a]]) for (const s of [1, -1]) { use(c, 'paint', { rough: 0.9 }); const p = -(z + 2.35), q = -(z + 0.35), f = x + s * 0.012; s > 0 ? G.wall(p, f, q, f, 24.6, 33.4) : G.wall(q, f, p, f, 24.6, 33.4); if (near) G.box(-(z + 2.6), s > 0 ? 33.42 : 24.5, x - 0.04, -z, s > 0 ? 33.5 : 24.58, x + 0.04, 'l'); }
    for (const [x, c] of [[296.2, 0xe2c65a], [307.2, 0x2f5a6c]]) for (const s of [1, -1]) upright(G, use, 'LIBRARY', c, x + s * 0.02, z + 1.35, s);
    // behind the two frames: the inner face of the wall, a terrace before the steel block
    side(G, 'n'); const zi = -92.3, back = FRAMES.map(([p, q, r, s]) => [-q, -p, r, s]); stone(); pierced(G, -328.3, -308.2, 33, TOP, zi, back, -us, ROWS[0]); side(G, 's'); for (const h of FRAMES) cheeks(G, h, z, 92.3); G.box(262.2, TOP - 0.02, 92.3, 328.3, TOP, z, 'bfklr'); side(G, 'e'); stone(); G.wall(-92.3, 308.2, -79, 308.2, 33, TOP);
    side(G, 's'); use(0x8f8d86, 'tile'); G.quad(308.2, 33.2, 92.3, 328.3, 33.2, 92.3, 328.3, 33.2, 79, 308.2, 33.2, 79);
  }
  // ---- slits of green glass where the two manners of building meet: beside Larkin Street's end block and at the back of Fulton Street's
  side(G, 's'); stone(); G.wall(258, 92.3, 262.2, 92.3, FOOT, 41.2); G.wall(339.7, 49.4, 341.27, 49.4, FOOT, TOP); use(STEEL, 'lbMint'); pane(G, 258.3, 258.3 + 2 * M, 20.2, 20.2 + 22 * M, 92.312, 2, 22); stone(); G.box(258, 41.1, 86, 262.2, 41.2, 92.3, 'bklr');
  side(G, 'e'); stone(); G.wall(-93.82, 258, -92.3, 258, FOOT, TOP); G.wall(-52.4, 339.7, -49.4, 339.7, FOOT, TOP); use(STEEL, 'lbMint'); pane(G, -52.2, -52.2 + 3 * M, 20.3, 20.3 + 22 * M, 339.712, 3, 22); side(G, 'w'); stone(); G.wall(92.3, -262.2, SOUTH, -262.2, FOOT, TOP);

  // ---- the stair tower: square windows in the middle, bands with small windows at the corners, a slot under the open top
  for (const k of ['s', 'e', 'n', 'w']) {
    const [z, a, b, c] = TOWER[k], full = k === 's' || k === 'e', slot = [a + 1.4, b - 1.4, 42.75, 43.7], big = ROWS.map(y => [c - W3, c + W3, y, y + 3 * M]), top = [c - W3, c + W3, 38.65, 41.41]; side(G, k);
    stone(); pierced(G, a, b, full ? FOOT : k === 'n' ? 28 : 33, 45.95, z, full && near ? [slot, top, ...big] : [slot], c + M / 2, ROWS[0]); use(CHEEK, 'metal'); cheeks(G, slot, z, z - 0.8); use(DARK, 'dark'); G.wall(slot[0], z - 0.8, slot[1], z - 0.8, slot[2], slot[3]);
    if (!full) continue; for (const h of big) opening(h, z, 0.4, 'lbPane', 3, 3); opening(top, z, 0.3, 'lbWide', 1, 1);
    for (const y of [29.5, 31.3, 34.05, 35.9]) { const p = a + 2.3, q = b - 2.3; band(a, p, y, y + M, z, [[p - M, p]]); band(q, b, y, y + M, z, [[q, q + M]]); use(STEEL, 'lbLow', { seed: seed += 3 }); for (const x of [p - M, q]) pane(G, x, x + M, y, y + M, z + 0.008, 1, 1); }
    band(a, b, 24.95, 24.95 + M, z, [[c - W3, c + W3]]); stone('lbBlock'); G.box(a, FOOT, z, b, 20.05, z + 0.2, 'kb');
  }
  side(G, 's'); stone(); { const [x0, z0, x1, z1] = [328.3, 81, 341.25, 93.82], e = 0.8, R = (p, q, r, s, y) => G.quad(p, y, s, r, y, s, r, y, q, p, y, q); R(x0, z0, x1, z0 + e, 45.95); R(x0, z1 - e, x1, z1, 45.95); R(x0, z0 + e, x0 + e, z1 - e, 45.95); R(x1 - e, z0 + e, x1, z1 - e, 45.95); use(0x7d7f80, 'concrete'); R(x0 + e, z0 + e, x1 - e, z1 - e, 44.2);
    for (const [k, p, q, r] of [['s', z0 + e, x0 + e, x1 - e], ['n', -(z1 - e), -(x1 - e), -(x0 + e)], ['e', x0 + e, -(z1 - e), -(z0 + e)], ['w', -(x1 - e), z0 + e, z1 - e]]) { side(G, k); G.wall(q, p, r, p, 44.2, 45.95); } side(G, 's'); use(0xa4a6a5, 'metal'); G.box(330.4, 44.2, 84.6, 333.2, 45.7, 90.8); G.box(334.2, 44.2, 85.2, 338.6, 45.5, 90.2); }

  // ---- Hyde Street: low building under a terrace, five bays
  { const z = 352.21, mid = [0, 1, 2, 3, 4].map(k => -56.8 - k * 5.4), low = mid.map(c => [c - W3, c + W3, 21.3, 24.06]), slim = mid.map(c => [c - M / 2, c + M / 2, 24.95, 27.9]), h = slim.map(q => [q[0], q[1]]);
    side(G, 'e'); stone(); pierced(G, -82.85, -51.8, 20.05, 28.5, z, near ? [...low, ...slim] : [], mid[0] + M / 2, 21.3); for (const q of low) opening(q, z, 0.32, 'lbPane', 3, 3); for (const [p, q, r, t] of slim) { opening([p, q, r, t], z, 0.32, 'lbLow', 1, 2); use(STEEL, 'lbMilk'); pane(G, p, q, t - M, t, near ? z - 0.31 : z + 0.02, 1, 1); } band(-82.85, -51.8, 25.8, 26.75, z, h);
    side(G, 's'); stone(); G.wall(341.25, 82.85, z, 82.85, 15.5, 28.5, 0, 15.5 - 21.3, z - 341.25, 7.2); band(341.25, z, 25.8, 26.75, 82.85, [[343.1, 345.86]]); use(0x8f9194, 'lbStone'); G.wall(343.1, 82.862, 345.86, 82.862, 24.95, 27.71, 0, 0, 3 * M, 3 * M); side(G, 'n'); stone(); G.wall(-z, -51.8, -339.7, -51.8, 19, 28.5);
    side(G, 's'); use(0x8f8d86, 'tile'); G.quad(328, 28.48, 82.85, z, 28.48, 82.85, z, 28.48, 51.8, 328, 28.48, 51.8);
    side(G, 'e'); stone('lbBlock'); G.wall(-82.85, 352.43, -36.73, 352.43, FOOT, 19.7); G.quad(-82.85, 19.7, 352.43, -51.8, 19.7, 352.43, -51.8, 20.05, z, -82.85, 20.05, z); use(STEEL, 'lbLow'); for (const c of mid) pane(G, c - 0.3, c + 0.3, 17.9, 18.8, 352.442, 1, 1);
    // flat roof beside Fulton Street, walled light well at the corner of Grove Street
    side(G, 's'); stone('lbBlock'); G.box(341.4, 19.7, 36.73, 352.43, 20.3, 51.8, 'bk'); side(G, 'n'); G.wall(-352.43, -36.73, -341.4, -36.73, FOOT, 20.3); side(G, 's'); use(0x83837f, 'roof'); G.quad(341.6, 20.31, 51.6, 352.2, 20.31, 51.6, 352.2, 20.31, 36.95, 341.6, 20.31, 36.95);
    stone(); G.box(341.25, FOOT, 93.65, 348.4, 22.05, 94.05); G.box(352.03, FOOT, 82.85, 352.43, 22.05, 89.7); G.box(348.4, FOOT, 89.7, 352.43, 23.3, 94.1); use(0x4b4e52, 'metal'); G.box(348.32, 23.3, 89.62, 352.51, 23.42, 94.18); G.box(341.2, 22.05, 93.6, 348.4, 22.13, 94.1); G.box(351.98, 22.05, 82.85, 352.48, 22.13, 89.62); G.box(351.75, 22.5, 82.85, 352.05, 23.05, 89.7, ''); use(0x8a8984, 'tile'); G.quad(341.25, 19.35, 93.7, 352.1, 19.35, 93.7, 352.1, 19.35, 82.8, 341.25, 19.35, 82.8);
  }

  // ---- the steel block, turned by 33 degrees: small windows in five rows, a tall one in the short side, a low vault for a roof
  { const S = [38.65, 35.9, 34.05, 31.3, 29.45], skin = () => use(0xc4beb7, 'lbSteel', { rough: 0.42 }), rise = z => 43.55 + 1.4 * (1 - ((z + 0.5) / 9.4) ** 2), n = near ? 14 : 6;
    // y0: foot of the wall; lo: the lowest row that anybody sees. Rain has run down from the edge of the roof: single sheets near the top are browner
    const wall = (turn, z, a, b, C, y0, lo = y0, lo2 = lo > y0 || y0 > 30) => { block(G, turn); skin(); const g = C[0] + M / 2; G.wall(a, z, b, z, y0, TOP, a - g, y0 - 29.45, b - g, TOP - 29.45); if (!lo2) for (let i = Math.ceil((a - g) / M); i < Math.floor((b - g) / M); i++) for (let j = 9; j < 14; j++) { const h = Math.abs(Math.sin(i * 12.99 + j * 78.23 + turn * 9.1) * 43758.55) % 1; if (h > (j - 8) * 0.13 || g + i * M < 3 && j < 12) continue; use(h * 97 % 1 > 0.45 ? 0xb6ada2 : 0xbdb5ab, 'lbSteel', { rough: 0.5 }); G.wall(g + i * M, z + 0.006, g + i * M + M, z + 0.006, 29.45 + j * M, Math.min(TOP, 29.45 + j * M + M), 0, 0, M, Math.min(M, TOP - 29.45 - j * M)); } use(STEEL, 'lbPane', { seed: seed += 11 }); for (const c of C) for (const y of S) if (y > lo) pane(G, c - M / 2, c + M / 2, y, y + M, z + 0.012, 1, 1); }, row = (a, m, s = 2 * M) => Array.from({ length: m }, (_, i) => a + i * s);
    const sun = row(18.3 - 20 * 2 * M, 21); wall(0, 10.7, -20, 19.7, sun.filter(c => c > 4), 28.4); use(STEEL, 'lbPane', { seed }); for (const c of sun) if (c < -9) for (const y of S.slice(0, 3)) pane(G, c - M / 2, c + M / 2, y, y + M, 10.712, 1, 1); wall(Math.PI, 11.9, -19.7, 20, row(-18.3, 17), 28.4, 38); wall(Math.PI / 2, 19.7, -10.7, 11.9, [-8.9, -7.06, -5.22, -3.38, 3.38, 5.22, 7.06, 8.9], 28.4); use(STEEL, 'lbPane'); pane(G, -W3, W3, 28.6, 28.6 + 14 * M, 19.72, 3, 14); wall(-Math.PI / 2, 20, -11.9, 10.7, row(-9.2, 11), 33);
    block(G); use(0x7c7e7f, 'roof'); for (const [a, b] of [[8.6, 10.7], [-11.9, -9.6]]) G.quad(-20, TOP, b, 19.7, TOP, b, 19.7, TOP, a, -20, TOP, a); skin(); G.wall(-20, 8.7, 19.7, 8.7, TOP, 43.6); G.at(G.ox, 0, G.oz, Math.atan2(G.s, G.c) + Math.PI); G.wall(-19.7, 9.7, 20, 9.7, TOP, 43.6);
    block(G); const Z = Array.from({ length: n + 1 }, (_, i) => 8.9 - 18.8 * i / n); let v = 0; use(SHEET, 'seamed', { rough: 0.55 }); for (let i = 0; i < n; i++) { const [p, q] = [Z[i], Z[i + 1]], l = Math.hypot(q - p, rise(q) - rise(p)); G.quad(-20.12, rise(p), p, 19.82, rise(p), p, 19.82, rise(q), q, -20.12, rise(q), q, 0, v, 39.9, v + l); v += l; }
    G.wall(-20.12, 8.9, 19.82, 8.9, 43.35, rise(8.9)); for (const [t, z, s] of [[Math.PI / 2, 19.7, -1], [-Math.PI / 2, 20, 1]]) { block(G, t); skin(); for (let i = 0; i < n; i++) { const [p, q] = s < 0 ? [Z[i], Z[i + 1]] : [Z[n - i], Z[n - i - 1]]; G.quad(s * p, TOP, z, s * q, TOP, z, s * q, rise(q), z, s * p, rise(p), z, s * p, TOP - 29.45, s * q, 0.9 + TOP - 29.45); } }
  }
}

// A word that runs down a banner. x: its plane, z: the middle of the cloth, s: which way it looks
function upright(G, use, word, col, x, z, s) {
  use(col, 'paint', { rough: 0.9 }); const h = 1.05, B = []; let n0 = G.n; side(G, 's'); letters(G, word, 0, -h / 2, 0, h, { t: 0.15, d: 0, serif: 0.05 });
  // the letters are drawn lying in the plane z = 0 at the origin of City Hall's axes; every corner is then turned by a quarter and hung up
  const c = G.c, k = G.s, P = G.P; for (let i = n0; i < G.n; i++) { const X = P[i * 3] - G.ox, Y = P[i * 3 + 1], Zz = P[i * 3 + 2] - G.oz, a = X * c - Zz * k; B.push([a, Y, i]); }
  for (const [a, b, i] of B) { const y = 29 - a, along = z + s * -b, X = x, Zp = along; P[i * 3] = G.ox + X * c + Zp * k; P[i * 3 + 1] = y; P[i * 3 + 2] = G.oz - X * k + Zp * c; const nx = s, q = [nx * c, -nx * k]; G.N[i] = ((Math.round(q[0] * 127) & 255) | ((Math.round(q[1] * 127) & 255) << 16) | (G.N[i] & 0xff000000)) >>> 0; }
}
