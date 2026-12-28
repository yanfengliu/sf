import { letters, ribbon } from '../../../src/world/assets/landmarks/kit.js';
import { bulb, charcoal, enamel, nickel, pearl, rail, steel, stone, strip, white } from './kit.js';
import { axis, east, first, foot, hall, low, mid, middle, motor, mouth, n, next, north, pitch, screen, seam, south, split, west, width, world, yAt } from './geary-plan.js';
import { flight } from './flight.js';
import { escalator } from './escalator.js';

const ivory = 0xeae7d7, lintel = 22.26;
function steps(T) {
  const { G, F, W, ctx, line } = T;
  const belt = flight(world(motor, axis), -9.42, hall, low, width);
  escalator(T, belt);
  ctx.special('movingSteps', 'Union Square, Geary entrance', [belt]);
  // Two stair flights with a short landing. The centre rail follows the
  // landing between them. The stainless panel beside the escalator is
  // tall enough to screen the difference in height between the flights.
  G.use(0x858888, steel);
  for (const [a, b, h, y] of [[25.49, first, hall, hall], [first, mid, hall, yAt(n)],
    [mid, next, yAt(n), yAt(n)], [next, foot, yAt(n), low], [foot, 39.32, low, low]]) {
    const p = (x, Y, z) => [x, Y + 1.03, z];
    const front = split + 0.032, back = split - 0.095;
    G.quad(a, h - 0.72, front, b, y - 0.72, front, ...p(b, y, front), ...p(a, h, front));
    G.quad(b, y - 0.72, back, a, h - 0.72, back, ...p(a, h, back), ...p(b, y, back));
    G.quad(...p(a, h, front), ...p(b, y, front), ...p(b, y, back), ...p(a, h, back));
    if (F) {
      W.use(0x6a6d6b);
      line([a, h - 0.12, front + 0.003], p(a, h, front + 0.003), 0.005);
    }
  }
  G.box(25.48, hall - 0.09, split - 0.097, 25.52, hall + 1.03, split + 0.033);
  G.box(39.3, low - 0.08, split - 0.097, 39.32, low + 1.03, split + 0.033);
  for (const v of [split + 0.14, middle, south - 0.11]) {
    rail(T, [first - 0.07, hall, v], [mid + 0.02, yAt(n), v], 0.97);
    rail(T, [mid + 0.02, yAt(n), v], [next - 0.08, yAt(n), v], 0.97);
    rail(T, [next - 0.08, yAt(n), v], [foot, low, v], 0.97);
    if (F) {
      W.use(nickel);
      F.use(nickel, steel);
      for (const [x, y, dx] of [[first - 0.07, hall, -0.19], [foot, low, 0.26]]) {
        line([x, y + 0.97, v], [x + dx, y + 0.97, v], 0.029);
        line([x + dx, y + 0.97, v], [x + dx, y + 0.65, v], 0.029);
        F.tube(x + dx, y + 0.64, v, x + dx, y + 0.99, v, 0.03, 0.03, 10, true);
      }
    }
  }
  if (!F) return;
  for (const [x, j] of [[first, 0], [next, n]]) for (let i = 0; i < n; i++) {
    const u = x + i * pitch, h = yAt(i + j);
    F.use(0x525252, enamel);
    F.cbox(u - 0.024, h + 0.004, (south + split) / 2, 0.027, 0.009, south - split - 0.062);
    F.use(0x989892, steel);
    F.cbox(u - 0.004, h - 0.019, (south + split) / 2, 0.011, 0.028, south - split - 0.062);
  }
  F.use(0xa09972, stone);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 42; j++) {
    const u = first - 0.12 - i * 0.055, v = split + 0.136 + j * 0.055;
    F.tube(u, hall, v, u, hall + 0.007, v, 0.012, 0.008, 6, true);
  }
}

function overhead({ G, F, ctx, place, line, W }) {
  G.use(ivory, pearl);
  G.box(23.91, lintel, seam, 30.46, 22.34, mouth, '');
  const plane = x => lintel - 0.505 * (x - 30.46);
  G.quad(30.46, lintel, north, screen, plane(screen), north,
    screen, plane(screen), south, 30.46, lintel, south);
  G.box(30.43, lintel, south, 31.69, 22.34, mouth, '');
  // Polished returns hide the thickness of the wall above the lower end.
  G.use(0x8a8a85, steel);
  G.box(31.17, 21.08, north, 31.62, 22.34, south, '');
  G.box(35.83, 18.74, north, 36.32, 19.71, south, '');
  for (const [x, v] of [[25.27, 32.77], [28.9, 33.12], [33.58, 32.71], [38.22, 33.68], [35.53, 37.44]]) {
    const y = v > mouth ? 21.48 : x < 30.46 ? 21.71 : plane(x) - 0.59;
    ctx.glow(place.w(x, y, v), { cd: v > mouth ? 180 : 395, tone: 1, reach: 6.8 });
  }
  if (!F) return;
  for (const x of [24.44, 26.08, 27.72, 29.36, 30.98, 32.62, 34.26, 35.9, 37.54, 39.18]) {
    const y = Math.min(lintel, plane(x));
    F.use(0x797a78, steel);
    F.box(x - 0.048, y - 0.083, north, x + 0.048, y + 0.058, x < 30.4 ? 35.8 : south, '');
    W.use(0x777872);
    line([x - 0.814, y - 0.002, north], [x - 0.814, y - 0.002, south], 0.004);
    for (const v of [31.53, 33.69, 34.79]) {
      F.use(0x383e3b, steel);
      F.tube(x, y - 0.107, v, x, y + 0.105, v, 0.12, 0.12, 14);
      F.use(0xfff4d8, bulb);
      F.tube(x, y - 0.101, v, x, y - 0.116, v, 0.102, 0.102, 14, true);
    }
  }
}

function lining({ G, F, W, line, place }) {
  // The street gate is wider than the stair. Its return makes a guard
  // along the south side of the first flight, with a low glass rail.
  G.use(0xe7e5dd, pearl);
  G.box(west, hall - 0.11, seam, 23.99, 22.34, mouth);
  G.box(west, low - 0.11, seam - 0.07, east, 22.34, north + 0.027);
  G.box(first - 0.03, low - 0.1, south - 0.027, 31.62, hall + 0.19, south + 0.18);
  G.box(31.49, low - 0.11, south - 0.027, east, 22.34, south + 0.19);
  G.box(screen - 0.035, low - 0.12, north, screen + 0.04, 22.36, south);
  G.use(0x535b5c, steel);
  strip(G, [26.03, hall + 0.22, south + 0.08], [31.59, hall + 0.22, south + 0.08], 0.17, 0.074);
  W.use(nickel);
  line([26.02, 20.59, south + 0.06], [31.59, 20.59, south + 0.06], 0.034);
  for (let k = 0; k < 6; k++) {
    const x = 26.06 + k * 1.09;
    G.use(0x999d98, steel);
    G.box(x - 0.018, hall + 0.1, south + 0.046, x + 0.018, 20.6, south + 0.09);
  }
  if (!F) return;
  W.use(0x7d807e);
  for (const v of [north + 0.031, south - 0.031]) {
    const x0 = v < split ? 24.01 : 31.63;
    for (let x = x0; x < screen; x += 1.22) line([x, low, v], [x, lintel, v], 0.003);
    for (let y = low + 0.53; y < lintel; y += 1.21) line([x0, y, v], [screen, y, v], 0.003);
  }
  F.use(0x858884, steel);
  for (const v of [north + 0.045, south - 0.045]) {
    for (const [a, b, h, y] of [[first, mid, hall, yAt(n)], [mid, next, yAt(n), yAt(n)], [next, foot, yAt(n), low]]) {
      strip(F, [a, h + 0.083, v], [b, y + 0.083, v], 0.038, 0.32);
    }
  }
  // A ribbed bronze panel closes the model at the foot of the staircase.
  F.use(0x66635f, steel);
  F.box(screen - 0.064, low, 30.99, screen - 0.03, 15.19, 34.97);
  W.use(0xaaa89f);
  for (let v = 31.03; v < 34.96; v += 0.072) line([screen - 0.078, low, v], [screen - 0.078, 15.18, v], 0.013);
  place(F, screen - 0.081, 32.94, -Math.PI / 2);
  F.use(0x303732, enamel);
  F.cbox(0, 14.78, 0, 2.96, 0.37, 0.047);
  F.use(0xe6f0c3, bulb);
  letters(F, 'UNION SQUARE', 0, 14.68, 0.035, 0.189, { d: 0.009 });
  place(F);
}

function signs({ F, place }) {
  if (!F) return;
  place(F, 24.02, 33.11, Math.PI / 2);
  F.use(0x434543, enamel);
  letters(F, 'UNION SQUARE / MARKET STREET STATION', 0, 21.346, 0.014, 0.157, { d: 0.012, gap: 0.174 });
  F.use(0xb7bcc1, steel);
  F.cbox(1.66, 20.46, 0.032, 0.535, 0.99, 0.059);
  F.use(0x86342f, enamel);
  F.cbox(1.66, 20.47, 0.066, 0.441, 0.905, 0.025);
  place(F, 28.37, 30.74, 0);
  F.use(charcoal, steel);
  F.cbox(0, 21.84, 0, 2.4, 0.34, 0.052);
  F.use(white, bulb);
  letters(F, 'TRAINS', -0.18, 21.76, 0.029, 0.169, { d: 0.007 });
  ribbon(F, [[0.61, 21.922], [0.76, 21.779], [0.767, 21.903]], 0.021, 0.035, 0.008);
  ribbon(F, [[0.76, 21.779], [0.64, 21.779]], 0.021, 0.035, 0.008);
  place(F, 29.04, 33.15, Math.PI / 2);
  F.use(0x272d31, steel);
  F.cbox(0, 21.74, 0, 1.29, 0.36, 0.071);
  F.use(0x78817b, steel);
  for (const t of [-0.46, 0.46]) F.cbox(t, 22.06, 0, 0.027, 0.47, 0.027);
  F.use(0x95ecc0, bulb);
  letters(F, 'EXIT', 0, 21.639, 0.042, 0.19, { d: 0.01 });
  place(F, 29.04, 33.15, -Math.PI / 2);
  F.use(0xf7f8dd, bulb);
  letters(F, 'TRAINS', 0, 21.661, 0.042, 0.16, { d: 0.01 });
  place(F);
}
export function below(T) {
  steps(T);
  lining(T);
  overhead(T);
  signs(T);
}
