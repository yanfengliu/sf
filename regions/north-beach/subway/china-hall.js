import { sign } from './china-signs.js';
import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { bulb, charcoal, enamel, glaze, jade, joint, lift, liftGlass, nickel, pearl, rail, steel, stone, strip, white } from './kit.js';
import { edge, end, hall, hallRamp, inside, join, lanes, passage, side, toe, upper, wide, world, yAt } from './china-plan.js';
import { flight } from './flight.js';
import { escalator } from './escalator.js';

const oxide = 0x607e73, lintel = 39.54;
function stairs(T) {
  const { G, F, line, W, ctx } = T;
  // Two belts meet the landing beneath the skylight. The centre cover is
  // a folded sheet of steel. Both drop to the same height as the stair.
  const moving = lanes.map((x, i) => flight(world(x, inside.start), 80.58, hall, passage, wide, i === 0));
  for (const f of moving) escalator(T, f);
  ctx.special('movingSteps', 'Chinatown, glass hall', moving);
  G.use(0x6d7679, steel);
  for (const [a, b] of [[6.07, 6.49], [8.19, 9.55], [11.25, 11.58]]) {
    const u = (a + b) / 2;
    G.box(a, hall - 0.26, -6.12, b, hall + 0.16, inside.start);
    strip(G, [u, hall + 0.04, inside.start], [u, passage + 0.04, end], b - a, 0.31);
    G.box(a, passage - 0.23, end, b, passage + 0.16, end + 1.12);
  }
  // Visible faces of the lower landing. A turn beyond these gates
  // stands in for the unseen stretches of the descent to the trains.
  G.use(0x475a59, enamel);
  G.box(-0.24, passage - 0.14, 3.79, 2.53, 36.89, 4.1);
  G.box(6.02, passage - 0.14, 3.79, 11.62, 36.46, 4.48);
  for (const [a, b] of [[-0.24, 2.43], [6.02, 11.53]]) {
    G.use(0x242b2f, glaze);
    G.box(a + 0.15, passage - 0.03, 3.74, b - 0.15, passage + 2.68, 3.8);
    G.use(0x9db2ac, pearl);
    G.cbox((a + b) / 2, passage + 2.68, 3.69, b - a - 0.36, 0.04, 0.13);
    if (F) {
      F.use(0x8d9c97, steel);
      for (let u = a + 0.28; u < b - 0.18; u += 0.117) F.cbox(u, passage + 1.33, 3.71, 0.021, 2.6, 0.036);
      F.use(0x9f7542, enamel);
      for (const y of [passage + 0.22, passage + 1.02, passage + 2.45]) F.cbox((a + b) / 2, y, 3.68, b - a - 0.3, 0.05, 0.05);
    }
  }
  G.use(0x74827e, enamel);
  G.box(2.32, passage - 0.08, inside.start, 2.5, 35.8, 4.43);
  G.use(charcoal, stone);
  G.box(5.84, passage - 0.12, -6.27, 6.23, 36.44, 4.35);
  G.box(11.41, passage - 0.12, -5.03, 11.66, 36.47, 4.5);
  for (const x of [0.05, 2.12]) rail(T, [x, hall, inside.start - 0.19], [x, passage, toe(inside) + 0.05], 0.92);
  if (F) {
    F.use(0x5d6564, steel);
    for (let i = 0; i < inside.n; i++) {
      const v = inside.start + i * inside.width;
      F.cbox(1.05, yAt(inside, i) + 0.004, v - 0.028, 2.25, 0.011, 0.047);
    }
    W.use(nickel);
    for (const v of [-4.05, -2.27, -0.49, 1.29, 3.07]) line([2.5, hallRamp(v), v], [2.5, hallRamp(v) + 0.73, v], 0.023);
  }
  rail(T, [2.59, hall, inside.start], [2.59, side, 6.4], 0.93);
}

function ramp(T) {
  const { G, F, place } = T;
  G.use(oxide, enamel);
  G.box(-0.53, 34.82, 3.87, 2.47, lintel, 6.42);
  G.box(-0.68, 35.21, 6.4, -0.53, lintel, join);
  G.box(-0.57, 35.73, join - 0.2, edge(join), lintel, join);
  G.box(2.36, 35.1, 3.79, 2.47, lintel, 6.39);
  G.use(0x273835, glaze);
  G.box(5.86, 35.16, 3.52, 6.28, 38.48, 5.3);
  G.use(jade, glaze);
  G.box(5.18, 35.67, 5.28, 5.91, 38.47, 6.42);
  G.use(white, stone);
  G.box(4.93, 35.69, 6.28, 5.34, 39.86, 6.49);
  G.box(4.21, 35.69, 10.49, 4.63, 39.65, join);
  // The secondary door is cut into a beige-clad wall in the diagonal.
  const v = 8.44, u = edge(v), angle = Math.PI / 2 - Math.atan(0.16);
  for (const g of [G, F]) if (g) place(g, u, v, angle);
  G.use(0xbda785, joint);
  G.box(-2.64, 38.58, -0.21, 2.61, 40.39, 0.08, '');
  G.box(-2.68, 35.66, -0.24, -2.04, 38.68, 0.08);
  G.box(2.04, 35.66, -0.24, 2.73, 38.68, 0.08);
  if (F) {
    F.use(0x726347, steel);
    for (const h of [39.15, 39.78]) F.cbox(0, h, 0.086, 5.25, 0.014, 0.009);
    for (let x = -2.34; x < 2.61; x += 1.13) F.cbox(x, 39.48, 0.085, 0.013, 1.8, 0.011);
    F.use(0xb8b7ae, steel);
    for (const x of [-2.02, 2.02]) F.cbox(x, 37.19, 0.04, 0.085, 2.73, 0.11);
    F.cbox(0, 38.53, -0.07, 4.09, 0.08, 0.38);
    F.use(0x668886, glaze);
    F.box(-2.02, 35.82, -0.06, -1.28, 38.46, -0.04);
    F.box(-2.05, 35.82, -0.053, -1.26, 36.03, 0.002);
    F.use(charcoal, steel);
    for (const x of [-1.39, -1.34]) F.cbox(x, 36.93, 0.034, 0.026, 0.74, 0.04);
  }
  place(G);
  if (F) place(F);
}

function ceiling(T) {
  const { G, F, ctx, place } = T;
  G.use(0xaaa598, enamel);
  G.box(-0.49, lintel, -19.58, 12.27, lintel + 0.09, inside.start, '');
  G.box(-0.48, 39.46, inside.start, 6.14, 39.61, 4.39, '');
  G.box(-0.57, 39.46, 4.39, 5.12, 39.61, join, '');
  for (const [x, z] of [[3.7, -15.2], [9.3, -14.03], [6.1, -7.8], [3.99, 7.84], [8.94, 2.42]]) {
    ctx.glow(place.w(x, z === 2.42 ? 35.6 : 38.54, z), { cd: 225, tone: 1, reach: 7.3 });
  }
  if (!F) return;
  for (const [x0, x1, z0, z1, y] of [[0, 12.18, -19.4, -4.88, lintel], [0, 5.21, -4.88, 11, 39.46]]) {
    F.use(0x64665f, steel);
    for (let z = z0 + 0.72; z < z1; z += 0.69) F.cbox((x0 + x1) / 2, y - 0.002, z, x1 - x0, 0.008, 0.012);
    for (let x = 0.68; x < x1; x += 0.69) F.cbox(x, y - 0.003, (z0 + z1) / 2, 0.012, 0.006, z1 - z0);
    for (let z = z0 + 1.76; z < z1; z += 3.45) for (let x = 1.73; x < x1; x += 3.45) {
      F.use(0x454842, steel);
      F.tube(x, y - 0.055, z, x, y, z, 0.125, 0.125, 14);
      F.use(0xece7cd, bulb);
      F.tube(x, y - 0.047, z, x, y - 0.061, z, 0.11, 0.11, 14, true);
    }
  }
}

// The first stops on the public southbound line. A schematic with no
// map graphic, logos or timetables. The lettering and the route use the
// wall behind the entry so they can be read from the lifts.
function lineBoard({ F, place }, x, z, turn) {
  if (!F) return;
  place(F, x, z, turn);
  F.use(0x393e40, steel);
  F.cbox(0, 36.66, 0, 2.57, 1.53, 0.085);
  F.use(0xeae8df, pearl);
  F.cbox(0, 36.66, 0.044, 2.485, 1.452, 0.013);
  F.use(0x16292c, enamel);
  F.cbox(0, 37.18, 0.057, 2.485, 0.389, 0.021);
  F.use(0xf6ecce, bulb);
  letters(F, 'SOUTHBOUND', 0, 37.098, 0.077, 0.146, { d: 0.008 });
  F.use(0x91493e, enamel);
  F.cbox(-0.951, 36.421, 0.06, 0.035, 0.85, 0.012);
  for (const [j, name] of ['CHINATOWN', 'UNION SQUARE', 'YERBA BUENA', 'BRANNAN'].entries()) {
    const y = 36.841 - j * 0.242;
    F.use(0x242d2d, enamel);
    F.tube(-0.951, y, 0.065, -0.951, y, 0.071, 0.057, 0.057, 13, true);
    letters(F, name, -0.782, y - 0.061, 0.072, 0.121, { d: 0.006, a: 0 });
    F.use(j ? 0xe9e6d4 : 0x923d34, enamel);
    F.tube(-0.951, y, 0.072, -0.951, y, 0.078, 0.034, 0.034, 13, true);
  }
  place(F);
}

function panels({ F, W, line }) {
  if (!F) return;
  // Vertical seams and dark horizontal joints in the sage wall boards.
  W.use(0x384844);
  for (let y = 35.61; y < 39.5; y += 0.574) {
    line([-0.34, y, -19.396], [12.02, y, -19.396], 0.007);
    line([-0.359, y, -19.36], [-0.359, y, -14.08], 0.008);
    line([-0.508, y, 6.42], [-0.508, y, 11.05], 0.009);
    line([2.48, y, 4], [2.48, y, 6.38], 0.008);
  }
  for (let x = 0.35; x < 12; x += 1.49) line([x, 35.1, -19.396], [x, 39.49, -19.396], 0.006);
  for (let z = 6.52; z < 11; z += 1.5) line([-0.508, 35.9, z], [-0.508, 39.49, z], 0.008);
  F.use(0x404541, steel);
  F.box(-0.55, 35.79, 6.42, -0.44, 36.03, 11.08);
  F.box(-0.45, 35.04, -19.42, 12.02, 35.21, -19.34);
  F.box(2.43, 35.04, 3.88, 2.51, 36.04, 6.39);
  // Clamps and polished returns on the glass over the moving stairs.
  F.use(0xb1b7b2, steel);
  for (const x of [5.96, 11.48]) for (const y of [36.45, 36.67]) {
    F.cbox(x, y, -1.12, 0.265, 0.037, 9.78);
  }
  F.use(0x8dada8, glaze);
  for (let z = -4.56; z < 3.61; z += 1.035) {
    F.cbox(6.05, 37.51, z, 0.108, 2.21, 0.021);
    for (const y of [36.83, 38.45]) F.cbox(6.05, y, z, 0.18, 0.08, 0.071);
  }
  W.use(0x64716b);
  line([6.055, 38.54, -4.75], [6.055, 38.54, 3.66], 0.028);
  for (const v of [-17.68, -13.42, -9.15, -5.72]) {
    F.use(0xb6b7b1, steel);
    F.cbox(10.85, 39.512, v, 0.73, 0.036, 0.47);
    W.use(0x5c625f);
    for (let j = -5; j <= 5; j++) {
      const z = v + j * 0.039;
      line([10.54, 39.483, z], [11.16, 39.483, z], 0.011);
    }
  }
}

export function hallInside(T) {
  const { G, F } = T;
  G.use(oxide, enamel);
  G.box(-0.72, 34.14, -19.55, -0.37, 39.85, -4.87);
  G.box(-0.77, passage - 0.11, -4.87, -0.22, 39.58, 3.88);
  G.use(0x55746e, glaze);
  G.box(-0.4, 34.96, -14.07, -0.18, 39.75, -5.77);
  liftGlass(T, -0.119, hall, lintel, -14.04, -5.8);
  for (const z of [-11.95, -7.99]) lift(G, F, z, 0, hall, 2.74);
  G.use(0x587166, joint);
  G.box(-0.4, 34.31, upper + 0.08, 12.14, 39.97, -19.41);
  G.use(charcoal, steel);
  G.box(1.67, hall - 0.02, -19.45, 2.97, hall + 2.42, -19.34);
  G.use(0x949d90, enamel);
  G.box(1.73, hall - 0.01, -19.36, 2.91, hall + 2.34, -19.32);
  if (F) {
    F.use(0xc9c9c1, steel);
    F.cbox(2.36, 36.1, -19.29, 1.08, 0.09, 0.042);
    sign(T, 9.72, -14.54, 38.25, -Math.PI / 2, lintel, true);
    sign(T, 8.82, -7.42, 38.27, Math.PI, lintel, false);
    for (const [x, z] of [[2.2, -16.51], [5.36, -5.01], [10.84, -18.2]]) {
      F.use(0x343939, steel);
      F.cbox(x, 39.27, z, 0.12, 0.48, 0.11);
      F.use(0xd9dac7, pearl);
      F.cbox(x, 39.01, z, 0.18, 0.045, 0.16);
    }
    panels(T);
    lineBoard(T, 11.976, -8.59, -Math.PI / 2);
  }
  stairs(T);
  ramp(T);
  ceiling(T);
}
