// What hangs and stands at the mouths of the city's tunnels, as street photographs show it: how high a truck may be, the names, and the great letters painted on the walls of Stockton Street. Pure, for the helper (gear.js).
import { STUFF, clamp, disc, face, plate, pole, side, spot, strip, tower } from './plates.js';
import { FRONT } from './portals.js';
import { Tube } from './tube.js';
import { sections } from './tunnels.js';

const T = STUFF, SIGNS = {
  high: { k: 'o', t: ["13'-6''"], w: 1.2 }, lights: { k: 'o', a: 's', w: 1.08 }, low: { k: 'o', t: ["13'-0''"], w: 1.0 }, levy: { k: 'p', t: ['ROBERT C LEVY', 'TUNNEL'], c: 0.118, w: 1.16, h: 0.62, bg: 2, ink: 0, rim: 0 }, quiet: { k: 'p', t: ['QUIET', 'THROUGH', 'TUNNEL'], c: 0.148, w: 0.92, h: 0.76 },
  board: { k: 'm', t: ['QUIET', 'THROUGH', 'TUNNEL'], w: 0.74, h: 0.74, c: 0.135, ink: 11 }, bike: { k: 'b' }, limit: { k: 'w', t: ['SPEED', 'LIMIT', '25'], z: 0.5 }, square: { k: 't', t: ['UNION SQUARE'], c: 1.02 }, china: { k: 't', t: ['CHINATOWN'], c: 1.2 }, year: { k: 't', t: ['1952'], c: 0.17 } };
const NAMES = Object.keys(SIGNS); export const HANGS = Object.values(SIGNS);

// The four characters behind UNION SQUARE, every stroke a line of points in a square of one, as a broad brush leaves them.
const BRUSH = [
  [[.04, .92, .46, .95], [.13, .92, .13, .22], [.36, .94, .36, .02], [.13, .70, .36, .71], [.13, .48, .36, .49], [.02, .20, .46, .30], [.60, .98, .52, .84, .63, .82, .53, .62, .67, .64], [.84, .98, .76, .84, .87, .82, .77, .62, .93, .64], [.54, .50, .54, .32, .66, .32], [.66, .56, .64, .18, .54, .02], [.80, .56, .80, .02], [.80, .32, .93, .32, .93, .50]],
  [[.50, .98, .30, .74, .06, .52], [.50, .98, .70, .74, .97, .52], [.30, .56, .70, .57], [.24, .38, .24, .02], [.24, .38, .76, .38, .76, .02], [.24, .05, .76, .05]],
  [[.50, 1, .54, .90], [.14, .86, .94, .87], [.16, .86, .14, .40, .02, .02], [.34, .74, .80, .74], [.46, .81, .46, .62], [.68, .81, .68, .62], [.26, .62, .91, .62], [.36, .52, .36, .24], [.36, .52, .80, .52, .80, .24], [.36, .38, .80, .38], [.36, .25, .80, .25], [.58, .62, .58, .25], [.46, .18, .30, .02], [.68, .18, .87, .02]],
  [[.02, .66, .34, .68], [.18, .92, .18, .26], [0, .20, .36, .33], [.48, .96, .48, .66], [.48, .96, .84, .96, .84, .66], [.48, .81, .84, .81], [.48, .66, .84, .66], [.38, .54, .98, .55], [.52, .52, .36, .26], [.50, .40, .92, .40, .88, .06, .78, .10], [.64, .38, .46, .08], [.78, .38, .60, .02]] ];

export function hang(o, F, first) {
  const { S, W, faces } = o, no = k => first + NAMES.indexOf(k), ZINC = 0x888d8d;
  // A sign whose reader looks along (dx, dz); x, z: its middle; y: its lower edge. Behind it plain sheet.
  const board = (k, x, z, y, dx, dz, how = 0, back = true) => { const f = faces[no(k)], M = { x, z, ux: -dz, uz: dx }, size = Math.max(1, Math.round(Math.min(f.w, f.h) * 10)), P = plate(S, M, -f.w / 2, y, f, no(k), 0.012, how, how === 2 ? 0 : size); if (back) face(S, P.map(([u, h]) => { const [a, c] = spot(M, u - f.w / 2, 0); return [a, y + h, c]; }), side(M, 0, -1), P, T.sheet, size); return M; };
  // ---- Broadway: on the nose of the island below the front of the house over the eastern mouth the height sign for those who come, and lights ahead for those who leave
  const west = F.roads[162], east = F.roads[163]; if (west && FRONT.mason) {
    const q = FRONT.mason, [x, z] = spot(q, 20.34, 0.42), [s] = west.of(x, z, 95), y = west.place(clamp(s, 0, west.len), west.row(s).l[0])[1] + 0.04; W.use(0x3b3d3c); pole(W, x, z, y + 0.1, y + 3.42, 0.062, 0.05, 3);
    board('high', x + q.ux * 0.085, z + q.uz * 0.085, y + 1.98, -q.ux, -q.uz); board('lights', x - q.ux * 0.085, z - q.uz * 0.085, y + 1.55, q.ux, q.uz); S.piece(); }
  // the pier below Hyde Street, for those who drive east: the tunnel's name of today, and a wish
  if (east) { const [x, z] = [88.86, 576.9], [s, l] = east.of(x, z, 137), p = east.at(s), y = p.y + east.height(east.row(s), l); for (const [k, h] of [['levy', 3.68], ['quiet', 2.88]]) board(k, x - p.ux * 0.05, z - p.uz * 0.05, y + h, p.ux, p.uz); S.piece(); }
  if (FRONT.larkin) { const q = FRONT.larkin, [x, z] = spot(q, 9.8, 1.45); board('year', x, z, 58.24, -q.ux, -q.uz, 0, false); S.piece(); }
  // ---- Stockton Street
  const r = F.roads[164], tube = F.tubes.find(t => t.road === 164); if (!r || !tube) return; const U = new Tube(tube), q = FRONT.south, y = 29.15;
  if (q) { // over the southern arch: a small lit box; the height, askew over the round picture; a post before the inner column
    const c = -0.4, V = (u, l) => spot(q, u, l), [bx, bz] = V(1.32, c + 0.15), M = { x: bx, z: bz, ux: q.uz, uz: -q.ux }, h = y + 6.28; { const [u, l] = [1.18, c + 0.15], B = { x: V(u, l)[0], z: V(u, l)[1], ux: q.ux, uz: q.uz }; tower(S, B, -0.12, 0.13, -0.42, 0.42, h - 0.05, h + 0.79, 0.02, T.dark, 0, { top: true, bottom: true }); } board('board', M.x, M.z, h, -q.ux, -q.uz, 2, false);
    { const [x, z] = V(1.08, -5.0); board('low', x, z, y + 5.72, -q.ux, -q.uz); }
    const [x, z] = V(1.86, -7.12), f = r.of(x, z, 313.6), g = r.place(f[0], r.row(f[0]).l[0])[1] + 0.14; W.use(ZINC); pole(W, x, z, g - 0.1, g + 2.86, 0.03, 0.03, 2); board('limit', x + q.ux * 0.04, z + q.uz * 0.04, g + 1.62, -q.ux, -q.uz); board('bike', x + q.ux * 0.04, z + q.uz * 0.04, g + 2.33, -q.ux, -q.uz); S.piece();
    // the kerb beside it, red: nobody stops here
    const L = []; for (let s = 313; s <= 331; s += 1.5) { const p = r.at(s), e = r.row(s).l[0]; const [px, py, pz] = r.place(s, e), n = r.at(s + 0.4), m = r.at(s - 0.4), e1 = r.row(s + 0.4).l[0], e0 = r.row(s - 0.4).l[0], ax = n.x - n.uz * e1 - m.x + m.uz * e0, az = n.z + n.ux * e1 - m.z - m.ux * e0, d = Math.hypot(ax, az); L.push({ x: px, y: py, z: pz, nx: az / d, nz: -ax / d }); } strip(S, L, [[-0.012, -0.02], [-0.012, 0.142], [0.02, 0.152], [0.152, 0.154]], T.kerb);
  }
  // ---- painted on its walls, black: they lean, and they run up the hill with the road. f: which wall; s0: where the word begins; way: 1 read with the road, -1 against it; up: its foot over the road
  const ROWS = sections(U), ground = (f, s) => { const w = r.row(s); return r.at(s).y + w.h[f ? 4 : 0]; }, line = (f, s) => { const p = r.at(s), l = U.wall(f, s) + (f ? -0.018 : 0.018); return [p.x - p.uz * l, p.z + p.ux * l]; }, wall = (f, up, lean) => (s, way, t, h) => { const at = s + way * (t + lean * h); let i = 0; while (i < ROWS.length - 2 && at > ROWS[i + 1]) i++; const a = line(f, ROWS[i]), b = line(f, ROWS[i + 1]), m = (at - ROWS[i]) / (ROWS[i + 1] - ROWS[i]); return [a[0] + (b[0] - a[0]) * m, ground(f, at) + up + h, a[1] + (b[1] - a[1]) * m]; }, looks = (f, s) => { const p = r.at(s); return f ? [p.uz, 0, -p.ux] : [-p.uz, 0, p.ux]; };
  const word = (k, f, s0, way, up, wide) => { const i = no(k), t = faces[i], n = Math.ceil(t.w * wide), V = wall(f, up, 0.17); for (let j = 0; j < n; j++) { const a = t.w * j / n, b = t.w * (j + 1) / n; face(S, [V(s0, way, a * wide, 0), V(s0, way, b * wide, 0), V(s0, way, b * wide, t.h), V(s0, way, a * wide, t.h)], looks(f, s0 + way * (a + b) / 2 * wide), [[a, 0], [b, 0], [b, t.h], [a, t.h]], T.sign, 0, i & 255, i >> 8); } S.piece(); return t.w * wide; };
  const run = word('square', 1, 306.1, -1, 1.40, 1.1); word('china', 0, 39.5, 1, 1.12, 1.12); /* where the walls run straight, behind the wider mouths */
  const V = wall(1, 1.24, 0.17), size = 1.16, N = looks(1, 294); BRUSH.forEach((strokes, k) => { const x0 = run + 0.38 + k * 1.3; for (const L of strokes) for (let i = 0; i + 3 < L.length; i += 2) { const [ax, ay, bx, by] = L.slice(i, i + 4), d = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / d, ny = (bx - ax) / d, w = [0.046 - 0.004 * i, 0.034], e = 0.02, P = [[ax - (bx - ax) / d * e, ay - (by - ay) / d * e, w[0]], [bx + (bx - ax) / d * e, by + (by - ay) / d * e, w[1]]], C = [[0, 1], [1, 1], [1, -1], [0, -1]].map(([p, g]) => [P[p][0] + nx * P[p][2] * g, P[p][1] + ny * P[p][2] * g]); face(S, C.map(([u, h]) => V(306.1, -1, x0 + u * size, h * size)), N, C, T.dark, 1); } S.piece(); });
}
