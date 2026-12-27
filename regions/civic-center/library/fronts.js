// The two sides of the library that answer the Civic Center: seven bays on Larkin Street, fifteen on Fulton Street, and the walls round their corners.
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { mould, letters, shift } from '../../../src/world/assets/landmarks/kit.js';
import { BRONZE, DARK, GRANITE, M, STEEL, TAN, cheeks, pane, pierced, side, whole } from './plan.js';

// Upper wall from Hyde Street round by Fulton and Larkin to Grove Street: the end blocks stand 0.44 m before the middle, everything below the belt 0.26 m before what is above it.
export const LINE = [[339.7, 49.4], [341.27, 49.4], [341.27, 37.03], [329.2, 37.03], [329.2, 37.47], [258.4, 37.47], [258.4, 37.03], [246.15, 37.03], [246.15, 49.4], [246.59, 49.4], [246.59, 81.5], [246.15, 81.5], [246.15, 93.82], [258, 93.82], [258, 92.3]];
const LOW = 0.26, FOOT = 15.5, BASE = 19.93, BELT = [25.45, 26.7], SILL = 28.54, HEAD = SILL + 8 * M, BAND = 37.5, ATTIC = 38.55, EAVE = 40.45, TOP = 42.28, DOOR = 22.69, H = 1.5 * M, BAY = 6 * M;
// side, plane, from, to (to the right as seen), middles of the bays with their kind: x crosses in every pane, h only above, c clear; then whether doors stand below, and whether the window under it has five panes
const five = (c, d) => [-2, -1, 0, 1, 2].map(k => [c + k * BAY, Math.abs(k) === 2 ? 'x' : 'h', d.includes(k), k === 0]), four = (c, s) => [3, 4, 5, 6].map(k => [c + s * k * BAY, 'c']);
const FACES = [
  { at: 1, k: 'e', z: 341.27, a: -49.4, b: -37.03, B: [[-43.2, 'x']] },
  { at: 2, k: 'n', z: -37.03, a: -341.27, b: -329.2, B: [[-335.3, 'x']] },
  { at: 4, k: 'n', z: -37.47, a: -329.2, b: -258.4, mid: -293.8, B: [...four(-293.8, -1).reverse(), ...five(-293.8, [-1, 1]), ...four(-293.8, 1)] },
  { at: 6, k: 'n', z: -37.03, a: -258.4, b: -246.15, B: [[-252.3, 'x']] },
  { at: 7, k: 'w', z: -246.15, a: 37.03, b: 49.4, B: [[43.2, 'x']] },
  { at: 9, k: 'w', z: -246.59, a: 49.4, b: 81.5, mid: 65.41, B: five(65.41, [-1, 0, 1]), sign: true },
  { at: 11, k: 'w', z: -246.15, a: 81.5, b: 93.82, B: [[87.7, 'x']] },
  { at: 12, k: 's', z: 93.82, a: 246.15, b: 258, B: [[252.2, 'x']] }];

// What is left of a line when [segment, from, to] (metres along that segment) are cut out of it
function pieces(P, C) {
  const out = []; let q = [P[0]];
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), on = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
    for (const [, s, t] of C.filter(c => c[0] === i).sort((x, y) => x[1] - y[1])) { q.push(on(s)); out.push(q); q = [on(t)]; }
    q.push(b);
  }
  out.push(q); return out;
}
// Crosses in a field of three panes by n, drawn as the long diagonals they are
function crosses(G, x0, y0, n, z) {
  const w = 0.028 * Math.SQRT2;
  for (const s of [1, -1]) for (let k = -2; k < n; k++) {
    const p = Math.max(0, -k), q = Math.min(3, n - k), X = t => x0 + (s > 0 ? t : 3 - t) * M, Y = t => y0 + (k + t) * M, [a, b] = s > 0 ? [p, q] : [q, p];
    G.quad(X(a), Y(a) - w, z, X(b), Y(b) - w, z, X(b), Y(b) + w, z, X(a), Y(a) + w, z);
  }
}

// One bay: c its middle, z the upper wall, zl the lower one
function bay(G, near, use, [c, kind, door, quint], z, zl, us, seed) {
  const L = c - H, R = c + H, stone = () => use(GRANITE, 'lbStone');
  // the tall window: eight rows of three panes, the fourth from above white
  const net = kind === 'c' || near ? 'lbPane' : 'lbNet'; use(STEEL, kind === 'h' ? 'lbPane' : net, { seed }); pane(G, L, R, SILL, SILL + 4 * M, z + 0.012, 3, 4); use(STEEL, net, { seed }); pane(G, L, R, SILL + 5 * M, HEAD, z + 0.012, 3, 3); use(STEEL, 'lbMilk', { seed }); pane(G, L, R, SILL + 4 * M, SILL + 5 * M, z + 0.012, 3, 1);
  if (kind !== 'c' && near) { use(0x77746b, 'metal', { rough: 0.55 }); crosses(G, L, kind === 'x' ? SILL : SILL + 4 * M, kind === 'x' ? 8 : 4, z + 0.05); }
  // its frame in two steps: [inner edge, outer edge, foot, top, front, where its upper strip begins]
  stone(); for (const [w0, w1, y0, y1, p, t] of near ? [[H, 1.62, SILL, 36.32, z + 0.2, HEAD], [1.62, 1.92, BELT[1], 36.86, z + 0.11, 36.32]] : [[H, 1.92, BELT[1], 36.86, z + 0.16, HEAD]]) {
    G.wall(c - w1, p, c - w0, p, y0, y1, c - w1 - us, y0 - SILL, c - w0 - us, y1 - SILL); G.wall(c + w0, p, c + w1, p, y0, y1, c + w0 - us, y0 - SILL, c + w1 - us, y1 - SILL); G.wall(c - w0, p, c + w0, p, t, y1, c - w0 - us, t - SILL, c + w0 - us, y1 - SILL);
    G.quad(c - w1, y0, z, c - w1, y0, p, c - w1, y1, p, c - w1, y1, z); G.quad(c + w1, y0, p, c + w1, y0, z, c + w1, y1, z, c + w1, y1, p); G.quad(c - w1, y1, p, c + w1, y1, p, c + w1, y1, z, c - w1, y1, z);
  }
  { const p = z + (near ? 0.2 : 0.16); G.quad(L, SILL, p, L, SILL, z, L, HEAD, z, L, HEAD, p); G.quad(R, SILL, z, R, SILL, p, R, HEAD, p, R, HEAD, z); G.quad(L, HEAD, z, R, HEAD, z, R, HEAD, p, L, HEAD, p); }
  G.box(c - 1.97, 36.86, z, c + 1.97, 36.97, z + 0.32, 'k');
  // below it: the flared sill, a panel with a small window, and the belt that hangs down under it
  const y = 27.87, f = zl + 0.06, e = zl + 0.2, l = L - 0.04, r = R + 0.04; use(door && !quint ? TAN : BRONZE, 'lbSteel');
  G.quad(L, y, f, R, y, f, r, SILL, e, l, SILL, e, 0, 0.1, 3 * M, 0.8); G.quad(l, SILL, e, r, SILL, e, R, SILL, z, L, SILL, z); if (near) { G.tri(L, y, z, L, y, f, l, SILL, e); G.tri(L, y, z, l, SILL, e, L, SILL, z); G.tri(R, y, f, R, y, z, r, SILL, e); G.tri(R, y, z, R, SILL, z, r, SILL, e); }
  G.wall(L, zl + 0.04, R, zl + 0.04, 24.72, 27.6, 0, 0, 3 * M, 2.88); use(0xc3c2bd, 'lbStone'); G.wall(L, zl + 0.05, R, zl + 0.05, 27.6, y, 0, 0.1, 3 * M, 0.37); use(STEEL, 'lbLow', { seed: seed + 3 });
  if (quint) { pane(G, L, R, 26.6, 27.5, zl + 0.052, 3, 1); pane(G, L, L + M, 24.76, 26.6, zl + 0.052, 1, 2); pane(G, R - M, R, 24.76, 26.6, zl + 0.052, 1, 2); } else pane(G, c - M / 2, c + M / 2, 24.76, 26.6, zl + 0.052, 1, 1);
  stone(); G.box(c - 1.47, 23.9, zl, c + 1.47, 24.72, zl + 0.13, 'k'); if (near) { use(DARK, 'dark'); for (const q of [24.12, 24.32]) G.box(c - 1.476, q, zl, c + 1.476, q + 0.028, zl + 0.136, 'ktb'); }
  // ground floor: doors under a row of small panes, or a window of two panes by three
  if (door) {
    const p = c - 2 * M, q = c + 2 * M, i = zl - 0.85; stone(); cheeks(G, [p, q, FOOT, DOOR], zl, i); use(STEEL, 'lbDoor', { seed }); pane(G, p, q, 19.3, 21.5, i, 4, 1); use(0xa8a59c, 'metal', { rough: 0.5 }); G.box(p, 21.5, i, q, 21.8, i + 0.12, 'klr');
    use(STEEL, 'lbLow', { seed }); pane(G, p, q, 21.8, DOOR, i, 4, 1); use(0x9b9a95, 'stone'); G.quad(p, 19.31, zl + 0.5, q, 19.31, zl + 0.5, q, 19.31, i, p, 19.31, i);
  } else { const h = [c - M, c + M, BASE, DOOR], i = near ? zl - 0.22 : zl + 0.012; if (near) { use(0x85867f, 'metal'); cheeks(G, h, zl, i); } use(STEEL, 'lbLow', { seed: seed + 5 }); pane(G, ...h, i, 2, 3); }
  // attic: two small windows
  use(STEEL, 'lbLow', { seed: seed + 9 }); for (const s of [-0.7, 0.7]) pane(G, c + s - 0.4, c + s + 0.4, 38.68, 40.13, z + 0.012, 1, 1);
}

// Between the five middle bays: a steel column in its niche with a tapering block of stone on its head
function column(G, near, use, c, z) {
  use(0x8b8d91, 'lbStone'); cheeks(G, [c - 0.84, c + 0.84, BELT[1], 35.7], z, z - 0.95); G.wall(c - 0.84, z - 0.95, c + 0.84, z - 0.95, BELT[1], 35.7);
  use(0xc6c5c1, 'lbSteel', { rough: 0.35 }); G.lathe(c, z - 0.33, [[0.53, BELT[1]], [0.53, 35.7]], near ? 20 : 8, { smooth: true });
  use(0xbfbeba, 'concrete'); G.box(c - 0.64, 35.7, z - 0.02, c + 0.64, 35.83, z + 0.28, 'k'); const p = 0.52, q = 0.37, s = z + 0.24, t = z + 0.16, y0 = 35.83, y1 = 37.45;
  G.quad(c - p, y0, s, c + p, y0, s, c + q, y1, t, c - q, y1, t); G.quad(c - p, y0, z, c - p, y0, s, c - q, y1, t, c - q, y1, z); G.quad(c + p, y0, s, c + p, y0, z, c + q, y1, z, c + q, y1, t);
  if (near) { use(DARK, 'dark'); G.quad(c - 0.012, y0, s + 0.006, c + 0.012, y0, s + 0.006, c + 0.012, y1, t + 0.006, c - 0.012, y1, t + 0.006); }
}

export function fronts(G, near, use) {
  const cut = [], doors = []; let seed = 0;
  for (const F of FACES) {
    const { z, a, b, B } = F, zl = z + LOW, us = B[0][0] + M / 2, niche = F.mid === undefined ? [] : [-1.5, -0.5, 0.5, 1.5].map(k => F.mid + k * BAY); side(G, F.k);
    for (const [c, , d] of B) { cut.push([F.at, c - H - a, c + H - a]); if (d) doors.push([F.at, c - 2 * M - a, c + 2 * M - a]); }
    const out = F.mid === undefined ? LOW : -LOW; use(GRANITE, 'lbStone'); pierced(G, a - out, b + out, FOOT, BELT[0], zl, B.filter(q => near || q[2]).map(([c, , d]) => d ? [c - 2 * M, c + 2 * M, FOOT, DOOR] : [c - M, c + M, BASE, DOOR]), us, BELT[0]);
    pierced(G, a, b, BELT[1], BAND, z, niche.map(c => [c - 0.84, c + 0.84, BELT[1], 35.7]), us, SILL); pierced(G, a, b, ATTIC, EAVE, z, [], us, ATTIC + 0.1);
    for (const q of B) bay(G, near, use, q, z, zl, us, seed += 7);
    if (F.mid === undefined) continue;
    use(GRANITE, 'lbStone'); for (let i = 0; i <= B.length; i++) { const c = B[0][0] + (i - 0.5) * BAY; if (near) { use(DARK, 'dark'); G.box(c - 0.575, 38.775, z, c + 0.575, 40.025, z + 0.02, 'k'); use(GRANITE, 'lbStone'); } G.box(c - 0.55, 38.8, z, c + 0.55, 40, z + 0.07, 'k'); } // raised squares between the small windows
    for (const c of niche) column(G, near, use, c, z);
    use(0xb9bbbd, 'lbStone'); G.box(F.mid - 10.9, 37.45, z, F.mid + 10.9, 38.12, z + 0.3, 'k'); if (near) { use(DARK, 'dark'); for (const q of [37.66, 37.88]) G.box(F.mid - 10.906, q, z, F.mid + 10.906, q + 0.025, z + 0.306, 'ktb'); }
    if (F.sign && near) { use(0x3c3b38, 'metal', { rough: 0.5 }); [...'SAN FRANCISCO PUBLIC LIBRARY'].forEach((q, i) => q !== ' ' && letters(G, q, F.mid + (i - 13.5) * M, 22.97, zl + 0.03, 0.33, { t: 0.13, d: 0.025, serif: 0.05 })); } // one letter to a panel
  }
  // ---- what runs round the building: foot, belt, band under the attic, flared cornice, parapet
  whole(G); use(GRANITE, 'lbStone'); const wide = shift(LINE, LOW); for (let i = 0; i + 1 < LINE.length; i++) if (!FACES.some(F => F.at === i)) for (const [P, y0, y1] of [[wide, FOOT, BELT[0]], [LINE, BELT[1], EAVE]]) G.wall(...P[i], ...P[i + 1], y0, y1, 0.05, y0 - SILL, 0.05 + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), y1 - SILL); // sides of the steps
  use(GRANITE, 'lbBlock'); for (const P of pieces(LINE, doors)) mould(G, P, near ? [[0.42, FOOT], [0.42, 19.62], [0.38, 19.68], [0.27, BASE]] : [[0.42, FOOT], [0.42, 19.65], [0.27, BASE]], { caps: true });
  use(GRANITE, 'lbStone'); const belts = pieces(LINE, cut); for (const P of belts) mould(G, P, [...near ? [[LOW, BELT[0]]] : [], [0.36, BELT[0]], [0.36, BELT[1]], [0, BELT[1]]], { caps: near });
  mould(G, LINE, near ? [[0, BAND], [0.07, BAND], [0.07, 37.76], [0.12, 37.78], [0.12, 38.12], [0.2, 38.15], [0.2, ATTIC], [0, ATTIC]] : [[0.1, BAND], [0.1, 38.13], [0.2, 38.15], [0.2, ATTIC], [0, ATTIC]]);
  use(0xc9cbcd, 'lbStone'); mould(G, LINE, near ? [[0, EAVE - 0.05], [0.1, EAVE - 0.05], [0.1, EAVE + 0.05], [0.98, 41.12]] : [[0.05, EAVE], [1, 41.12]]); // the underside gets its light from the street: lighter stone
  use(GRANITE, 'lbStone'); mould(G, LINE, near ? [[0.98, 41.12], [1.03, 41.12], [1.03, 41.32], [-0.01, 41.32], [-0.01, TOP], [-0.3, TOP], [-0.3, 42.03]] : [[1, 41.12], [1.03, 41.32], [-0.01, 41.32], [-0.01, TOP], [-0.3, TOP]]);
  if (near) { use(DARK, 'dark'); for (const P of belts) for (const y of [25.71, 25.97]) mould(G, P, [[0.366, y], [0.366, y + 0.03]]); for (const [d, y] of [[0.126, 37.93], [0.206, 38.33], [1.036, 41.2]]) mould(G, LINE, [[d, y], [d, y + 0.025]]); }
  // a leaf of bronze on the parapet over every joint
  use(0x6f706a, 'metal', { rough: 0.55 });
  for (let i = 1; i < LINE.length - 2; i++) {
    const [a, b] = [LINE[i], LINE[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / M), e = (l - (n - 1) * M) / 2, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; if (n < 2) continue;
    for (let k = 0; k < n; k++) { const x = a[0] + ux * (e + k * M) + uz * 0.14, z = a[1] + uz * (e + k * M) - ux * 0.14; if (near) G.lathe(x, z, [[0.018, TOP], [0.018, 42.44], [0.1, 42.62], [0.07, 42.74], [0, 42.86]], 5); else G.quad(x - ux * 0.08, 42.42, z - uz * 0.08, x + ux * 0.08, 42.42, z + uz * 0.08, x + ux * 0.08, 42.84, z + uz * 0.08, x - ux * 0.08, 42.84, z - uz * 0.08); }
  }
}
