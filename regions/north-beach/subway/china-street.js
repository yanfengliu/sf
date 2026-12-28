import { cross, edge, join, outdoor, steps, toe, turn, west, yAt } from './china-plan.js';
import { spread } from './china-ground.js';
import { bulb, joint, nickel, rail, steel, stone, strip } from './kit.js';

function landings(T) {
  const { F, W, line } = T;
  const [high, low] = outdoor;
  for (const z of [spread[0] + 0.24, spread[1] - 0.28]) {
    for (const f of outdoor) {
      rail(T, [f.start, f.high, z], [toe(f), f.low, z], 0.97, 0.99);
      if (F) {
        W.use(nickel);
        line([f.start, f.high + 0.97, z], [f.start - 0.22, f.high + 0.97, z], 0.029);
        line([toe(f), f.low + 0.97, z], [toe(f) + 0.22, f.low + 0.97, z], 0.029);
      }
    }
    rail(T, [toe(high), high.low, z], [low.start, high.low, z], 0.97);
  }
  const f = steps[1];
  for (const x of [west + 0.35, edge(join) - 0.31]) {
    rail(T, [x, f.high, cross(f.start, x)], [x, f.low, cross(toe(f), x)], 0.95);
  }
  if (!F) return;
  F.use(0x4b4c4a, steel);
  for (const run of outdoor) for (let i = 0; i < run.n; i++) {
    const x = run.start + i * run.width;
    F.box(x - 0.064, yAt(run, i) - 0.02, 16.25, x - 0.014, yAt(run, i) + 0.005, 21.03);
  }
  for (let i = 0; i < f.n; i++) {
    const v = f.start + i * f.width - 0.04, y = yAt(f, i) + 0.003;
    strip(F, [west + 0.23, y, cross(v, west + 0.23)], [4.21, y, cross(v, 4.21)], 0.043, 0.009);
  }
  for (const x of [5.11, 11.84]) {
    F.use(0xb9a968, stone);
    for (let j = 0; j < 5; j++) for (let k = 0; k < 65; k++) {
      const y = x < 6 ? turn : 37.09;
      F.cbox(x - j * 0.058, y + 0.007, 16.76 + k * 0.059, 0.026, 0.009, 0.026, 'b');
    }
  }
}

// Wide tiers between the two doors rise toward the outside stair. Their
// caps follow the outer corners visible in the point cloud.
function terraces({ G, F }) {
  const seats = [[11.23, 36.75, 8.07], [12.09, 37.27, 9.57], [12.91, 37.8, 10.28],
    [13.75, 38.33, 9.61], [14.59, 38.87, 8.83], [15.42, 39.4, 6.67]];
  const a = 4.43;
  G.use(0x9f998a, joint);
  G.box(a - 0.13, 35.6, join, a + 0.09, 40.41, 13.04);
  G.box(a - 0.13, 36.27, 13.04, a + 0.09, 39.82, 16.18);
  for (let i = 0; i < seats.length; i++) {
    const [v, y, b] = seats[i], next = seats[i + 1]?.[0] ?? 16.13;
    G.use(0xa49d8c, stone);
    G.box(a, 35.73, v, b, y, next);
    G.use(0xc6beab, stone);
    G.box(a, y - 0.092, v - 0.02, b + 0.021, y + 0.021, next + 0.014);
    if (F) {
      F.use(nickel, steel);
      for (let u = a + 0.61; u < b - 0.12; u += 0.96) F.cbox(u, y + 0.033, v + 0.069, 0.023, 0.038, 0.17);
    }
  }
  // Stepped granite edges beside both sides of the street flight, with
  // the top horizontal at the rest. Leave the approach and stair clear.
  for (const [z, d] of [[16.08, 0.22], [21.066, 0.18]]) {
    const finish = (a, b, y) => {
      G.use(0xa8a08e, joint);
      G.box(a, 35.9, z - d / 2, b, y + 0.22, z + d / 2);
      if (F) {
        F.use(0xbeb7aa, stone);
        F.cbox((a + b) / 2, y + 0.24, z, b - a + 0.001, 0.041, d + 0.015);
        if (b - a > 0.35 || a > 5 && a % 0.93 > 0.34) return;
        F.use(0x504b45, steel);
        const front = z + (z < 18 ? 1 : -1) * (d / 2 + 0.007);
        F.cbox((a + b) / 2, y + 0.124, front, 0.133, 0.082, 0.023);
        F.use(0xecce92, bulb);
        F.cbox((a + b) / 2, y + 0.119, front, 0.11, 0.031, 0.031);
      }
    };
    const [hi, lo] = outdoor;
    finish(4.37, hi.start, turn);
    for (const f of outdoor) for (let k = 1; k < f.n; k++) {
      const x = f.start + k * f.width;
      finish(x - f.width, x, yAt(f, k));
    }
    finish(toe(hi), lo.start, lo.high);
    finish(toe(lo), 11.69, lo.low);
  }
  G.use(0xb0a892, joint);
  G.box(west, 36.18, 20.98, 4.38, 40.84, 21.18);
}

export function streetStair(T) {
  terraces(T);
  landings(T);
}
