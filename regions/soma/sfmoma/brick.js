// The museum of 1995: a long front block, two blocks behind it with a cleft between them, two towers, and in their middle the slanted eye in its collar of striped granite.
import { face } from '../transit/skin.js';
import { BRICK, COURSE, DARK, GROOVE, HOLE, NIGHT, PANE, ROW, SLOT, STONE, TOOTH } from './plan.js';

const R = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], SIDES = [0, 1, 3]; // front, right, left; the back of every block stands against the next one
const DOOR = 12.3, HALL = 14; // top and half width of the open entrance hall

export function brick(G, near, use) {
  const sides = (P, f) => { for (const i of SIDES) { const a = P[i], b = P[(i + 1) % 4]; f(a, b, Math.hypot(b[0] - a[0], b[1] - a[1])); } };
  // a wall with something cut into it every h metres. From afar it is one surface; near by the brick shows its courses, and only the narrow strip p…q of every cell is drawn with the cut in it
  const cut = (a, b, y0, y1, sty, h, v0, n, p, q) => {
    const at = v => y0 + (v - v0) * h, whole = (s, t) => { if (t > s + 1e-3) { use(COURSE, 'brick'); G.wall(...a, ...b, s, t); } }, strip = (s, t) => { use(BRICK, sty); G.wall(...a, ...b, s, t, 0, v0 + (s - y0) / h, n, v0 + (t - y0) / h); }; if (!near) return strip(y0, y1);
    let y = y0; for (let k = Math.floor(v0); at(k + p) < y1; k++) { const s = Math.max(y0, at(k + p)), t = Math.min(y1, at(k + q)); if (t <= s) continue; whole(y, s); strip(s, t); y = t; } whole(y, y1);
  };
  // black coping, parapet, sunk roof
  const lid = (x0, z0, x1, z1, y) => { const P = R(x0 - 0.09, z0 - 0.09, x1 + 0.09, z1 + 0.09), Q = R(x0 + 0.35, z0 + 0.35, x1 - 0.35, z1 - 0.35); use(NIGHT, 'smooth', { rough: 0.5 }); G.prism(P, y - 0.14, y + 0.06, { cap: false }); G.ring(P, Q, y + 0.06); use(BRICK, 'brick'); G.prism([...Q].reverse(), y - 0.8, y + 0.06, { cap: false }); use(0x8b8880, 'roof'); G.cap2(Q, y - 0.8); };

  // ---- front block: nine grooves, eight rows of slots that step down towards the window in the middle, a smooth course over the entrance
  sides(R(-31.1, -8.35, 31.2, 0), (a, b, l) => { cut(a, b, 14.22, 23, 'moSteps', GROOVE, 0, l / 6, -0.05, 0.12); use(COURSE, 'brick'); G.wall(...a, ...b, DOOR, 14.22); }); lid(-31.1, -8.35, 31.2, 0, 23);
  use(BRICK, 'moSlots'); for (let k = 0; k < 8; k++) { const y = 21.96 - GROOVE * k, s = 1.6 + 0.87 * (7 - k); G.wall(s, 0.012, 30.6, 0.012, y - 0.74, y - 0.38, 0, 0, (30.6 - s) / SLOT, 1); G.wall(-30.6, 0.012, -s, 0.012, y - 0.74, y - 0.38, 0, 0, (30.6 - s) / SLOT, 1); } G.wall(-HALL, 0.012, HALL, 0.012, DOOR, DOOR + 0.32, 0, 0, 2 * HALL / SLOT, 1);
  use(NIGHT, 'smooth', { rough: 0.5 }); for (const s of [-1, 1]) G.box(Math.min(s * 0.4, s * 0.52), 13.86, 0, Math.max(s * 0.4, s * 0.52), 23.06, 0.1, 'bk'); G.box(-0.52, 13.74, 0, 0.52, 13.9, 0.1, 'k'); G.wall(-0.41, 0.05, 0.41, 0.05, 19.6, 23); use(NIGHT, 'moSlit', { rough: 0.3 }); G.wall(-0.41, 0.05, 0.41, 0.05, 13.88, 19.6, 0, 0, 1, 3);
  // ground floor: striped foot, side windows, the entrance hall with four striped columns (all but the striped foot is a guess: trees hide it)
  for (const [a, b] of [[-31.1, -HALL], [HALL, 31.2]]) {
    use(COURSE, 'brick'); G.prism(R(a, -8.35, b, 0), 7.6, DOOR, { cap: false });
    for (let i = 0; i < 6; i++) { use(i % 2 ? STONE : DARK, 'smooth', { rough: 0.5 }); G.box(a - 0.06, i ? 8.6 + i * 0.43 : 7.6, -8.4, b + 0.06, 9.03 + i * 0.43, 0.07, i === 5 ? 'bk' : 'bkt'); }
    for (const k of [0, 1]) { const u = a + 3.2 + k * 6.6; use(0x33312e, 'smooth', { rough: 0.5 }); for (const [p, q, y, h] of [[-0.14, 0.06, 8.8, 12.04], [2.03, 2.17, 8.8, 12.04], [4.14, 4.34, 8.8, 12.04], [-0.14, 4.34, 12, 12.2]]) G.box(u + p, y, 0, u + q, h, 0.2, 'k'); use(0x5d6664, 'moBase', { rough: 0.25 }); G.wall(u, 0.09, u + 4.2, 0.09, 9.05, 12, 0, 0.5, 2, 1); }
  }
  use(NIGHT, 'smooth'); G.box(-HALL, 7.6, -8.3, HALL, 9.03, 0, 'bk'); use(0x51564f, 'moBase', { rough: 0.3 }); G.wall(-HALL, -4.2, HALL, -4.2, 9.03, DOOR, 0, 0, 12, 1); use(0xa39f95, 'concrete', { ex: 26 }); G.cap2(R(-HALL, -4.3, HALL, 0), DOOR, false);
  for (const x of [-12.4, -4.4, 4.4, 12.4]) for (let i = 0; i < 8; i++) { use(i % 2 ? STONE : DARK, 'smooth', { rough: 0.5 }); G.cyl(x, -0.64, 0.62, 9 + i * 0.4125, 9.4125 + i * 0.4125, near ? 18 : 8, false); }

  // ---- second step: grooves close together under a smooth band
  for (const [a, b] of [[-31.1, -3.65], [3.65, 31.3]]) { sides(R(a, -49, b, -8.35), (p, q, l) => { cut(p, q, 22.1, 31.967, 'moRows', ROW, 23.13 - 9.867 / ROW, l / 6, -0.08, 0.22); use(BRICK, 'brick'); G.wall(...p, ...q, 31.967, 33); }); lid(a, -49, b, -8.35, 33); }
  // ---- two towers: rows of five holes between single grooves, toothed corners, a smooth head; the black wall between them
  for (const [x0, x1] of [[-22.5, -12.3], [12.3, 22.7]]) {
    const Y = 44.37, y0 = 32.1;
    sides(R(x0, -48.9, x1, -34.5), (a, b, l) => {
      const n = Math.floor((l - 2) / HOLE[0]), m = (l - n * HOLE[0]) / 2, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], P = (t, o = 0) => [a[0] + d[0] * t - d[1] * o, a[1] + d[1] * t + d[0] * o], W = (s, t, y, h, uv = [], o = 0) => G.wall(...P(s, o), ...P(t, o), y, h, ...uv);
      use(BRICK, 'brick'); W(0, l, Y, 47); use(COURSE, 'brick'); W(TOOTH[0], m, y0, Y); W(l - m, l - TOOTH[0], y0, Y); cut(P(m), P(l - m), y0, Y, 'moDots', HOLE[1], 10 - (Y - y0) / HOLE[1], n, 0.4, 0.6);
      use(BRICK, 'moTooth'); for (const t of [0, l - TOOTH[0]]) W(t, t + TOOTH[0], y0, Y, [0, 0, 1, (Y - y0) / TOOTH[1]]); use(0x2b1c15, 'concrete', { rough: 0.95 }); for (let k = 0; k < 5; k++) W(0, l, Y - 2.55 * k - 0.04, Y - 2.55 * k + 0.04, [], 0.012);
    }); lid(x0, -48.9, x1, -34.5, 47);
  }
  use(NIGHT, 'smooth', { rough: 0.6 }); G.prism(R(-12.3, -48.9, 12.3, -36.4), 32, 46, { roof: 0x6f6d68 });
  // the low black link in the cleft with its white windows, the gate beside the building, roof lights
  use(NIGHT, 'smooth'); G.box(-3.65, 22.1, -22.4, 3.65, 25.65, -8.7, 'bk'); use(NIGHT, 'moSlit', { rough: 0.3 }); G.wall(-0.42, -8.66, 0.42, -8.66, 22.9, 25.62, 0, 0, 1, 4); for (const s of [-1, 1]) for (const y of [24.12, 24.94]) { const a = s < 0 ? -1.87 : 0.62; use(0xd6d6d1, 'smooth'); G.wall(a, -8.66, a + 1.25, -8.66, y, y + 0.6); use(0x8ba19b, 'moGlass', { rough: 0.2 }); for (const o of [0.07, 0.65]) G.wall(a + o, -8.63, a + o + 0.53, -8.63, y + 0.06, y + 0.54, 0, 0, 1, 1); }
  use(0x55605c, 'smooth'); G.box(31.3, 7.8, -1.7, 34.6, 12, -1.4, 'b'); use(0x9ba3a0, 'smooth', { rough: 0.3 });
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) for (const z of [-17.5, -27, -38.5]) { const x = s * (6.4 + i * 2.55); if (z < -34 && Math.abs(x) < 24) continue; if (Math.hypot(x, z + 2 - EYE[2]) > 11.5) G.box(x - 0.6, 32.1, z, x + 0.6, 32.75, z + 5.4); }
  for (let i = 0; i < 21; i++) G.box(-28.9 + i * 2.88, 22.1, -7.7, -27.6 + i * 2.88, 22.7, -3.2);
  eye(G, near, use);
}

// ---- the eye: a cylinder cut at 45 degrees. Points on the cut by place across, along the slope and height above it; angle 0 is the front, where the cut is lowest
const EYE = [0, 44.05, -31], RAD = 9.45, RIM = 6.9, LOOK = [0, 0.7, 0.7], COLLAR = 1.26;
const slope = (p, q, h = 0) => [p, EYE[1] + 0.7064 * q + 0.7078 * h, EYE[2] - 0.7078 * q + 0.7064 * h], on = (r, a, h = 0) => slope(r * Math.sin(a), -r * Math.cos(a) * 1.4128, h), top = a => EYE[1] - RAD * 0.998 * Math.cos(a);

function eye(G, near, use) {
  const shell = (a, y) => [RAD * Math.sin(a), y, EYE[2] + RAD * Math.cos(a)], inward = p => EYE.map((v, i) => v - p[i]), n = near ? 56 : 24;
  // the shaft: pale and dark bands every 85 centimetres, up to the collar
  for (let i = 2; i < 37; i++) for (const [u, v, c] of [[-0.235, 0.235, STONE], [0.235, 0.62, DARK]]) {
    const y0 = 22.8 + 0.855 * i + u, y1 = 22.8 + 0.855 * i + v; use(c, 'smooth', { rough: 0.55 });
    for (let j = 0; j < n; j++) { const a = j / n * 2 * Math.PI, b = (j + 1) / n * 2 * Math.PI, m = (a + b) / 2, x = RAD * Math.sin(m), z = EYE[2] + RAD * Math.cos(m), t = w => top(w) - COLLAR; if ((y1 < 32.2 && (Math.abs(x) > 4.6 || z < EYE[2])) || (y1 < 45.8 && z < -37.6) || (t(a) <= y0 && t(b) <= y0)) continue; const p = (w, y) => shell(w, Math.min(y, Math.max(y0, t(w)))); face(G, p(a, y0), p(b, y0), p(b, y1), p(a, y1), [Math.sin(m), 0, Math.cos(m)]); }
  }
  // the collar: 68 pale and 67 dark stripes run over the slanted face, down the outside and into the groove; a black slit takes the place of the last dark one
  const A = 0.0423, w = (2 * Math.PI - 2 * A) / 135;
  for (let i = 0; i < 135; i++) { const a = A + i * w, b = a + w, m = a + w / 2; use(i % 2 ? DARK : STONE, 'smooth', { rough: 0.55 }); face(G, on(RIM, a), on(RIM, b), on(RAD, b), on(RAD, a), LOOK); face(G, shell(a, top(a) - COLLAR), shell(b, top(b) - COLLAR), shell(b, top(b)), shell(a, top(a)), [Math.sin(m), 0, Math.cos(m)]); face(G, on(RIM, a, -1.5), on(RIM, b, -1.5), on(RIM, b), on(RIM, a), inward(on(RIM, m))); }
  const front = EYE[2] + RAD + 0.02; use(0x141516, 'dark', { rough: 0.95 }); face(G, slope(-0.42, -9.72, 0.015), slope(0.42, -9.72, 0.015), slope(0.42, -13.36, 0.015), slope(-0.42, -13.36, 0.015), LOOK); face(G, on(RIM, -A, -1.5), on(RIM, A, -1.5), on(RIM, A), on(RIM, -A), inward(on(RIM, 0))); G.wall(-0.42, front, 0.42, front, 33.2, 34.64); use(NIGHT, 'moSlit', { rough: 0.3 }); G.wall(-0.42, front, 0.42, front, 25, 33.2, 0, 0, 1, 8.2 / PANE);
  // the groove, and in it the glass roof: a pale spine between two dark lines, bars every 1.43 m on both sides that fall towards it
  const m = near ? 48 : 24, turn = f => { for (let i = 0; i < m; i++) f(i / m * 2 * Math.PI, (i + 1) / m * 2 * Math.PI); };
  use(0x232527, 'smooth', { rough: 0.6 }); turn((a, b) => face(G, on(6.12, a, -1.5), on(6.12, b, -1.5), on(RIM, b, -1.5), on(RIM, a, -1.5), LOOK)); use(0x4a5051, 'smooth', { rough: 0.5 }); turn((a, b) => face(G, on(6.12, a, -1.5), on(6.12, b, -1.5), on(6.12, b, -0.15), on(6.12, a, -0.15), inward(on(RIM, (a + b) / 2)).map(v => -v)));
  use(0x7c8b87, 'smooth', { rough: 0.18, ex: 24 }); turn((a, b) => face(G, slope(0, 0, -0.15), on(6.12, a, -0.15), on(6.12, b, -0.15), on(6.12, b, -0.15), LOOK));
  use(0x363c3c, 'smooth', { rough: 0.5 }); for (const s of [-1, 1]) { G.beam(...slope(s * 0.38, -8.6, -0.09), ...slope(s * 0.38, 8.6, -0.09), 0.1, 0.16, ...LOOK); for (let k = 0; k < 17; k++) { const q = 7.45 - 1.43 * k, T = []; for (let t = 0.38; t < 6.1; t += 0.05) if ((t / 6.05) ** 2 + ((q + 1.3 * t) / 8.55) ** 2 < 1) T.push(t); if (T.length > 4) G.beam(...slope(s * T[0], q + 1.3 * T[0], -0.09), ...slope(s * T.at(-1), q + 1.3 * T.at(-1), -0.09), 0.1, 0.16, ...LOOK); } }
}
