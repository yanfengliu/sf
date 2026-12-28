import { bulb, charcoal, enamel, nickel, rail, steel, strip } from './kit.js';
import { axis, base, end, low, motor, n, north, pitch, south, split, start, stop, width, world, yAt } from './ellis-plan.js';
import { flight } from './flight.js';
import { escalator } from './escalator.js';

const mid = (south + split) / 2;
function side({ G, F, W, line }) {
  const front = split + 0.057, back = split - 0.073;
  G.use(0xa8a7a0, steel);
  for (const [a, b, h, y] of [[end - 0.35, end, low, low], [end, start, low, base], [start, start + 0.35, base, base]]) {
    const upper = (x, H, v) => [x, H + 1.047, v];
    G.quad(a, h - 0.79, front, b, y - 0.79, front, ...upper(b, y, front), ...upper(a, h, front));
    G.quad(b, y - 0.79, back, a, h - 0.79, back, ...upper(a, h, back), ...upper(b, y, back));
    G.quad(...upper(a, h, front), ...upper(b, y, front), ...upper(b, y, back), ...upper(a, h, back));
    if (!F) continue;
    W.use(0x737874);
    for (let j = 0; j < (b - a > 1 ? 7 : 1); j++) {
      const t = j / 7, x = a + (b - a) * t, H = h + (y - h) * t;
      line([x, H - 0.1, front + 0.002], upper(x, H, front + 0.002), 0.005);
    }
    F.use(0xe4e2ce, bulb);
    strip(F, [a, h + 0.23, front + 0.002], [b, y + 0.23, front + 0.002], 0.01, 0.025);
  }
  for (const [x, y] of [[end - 0.35, low], [start + 0.35, base]]) G.cbox(x, y + 0.48, split - 0.008, 0.024, 1.136, 0.133);
}

export function stair(T) {
  const { G, F, W, ctx, line } = T;
  const belt = flight(world(motor, axis), 170.58, base, low, width);
  escalator(T, belt);
  ctx.special('movingSteps', 'Ellis Street entrance', [belt]);
  side(T);
  G.use(0x828582, steel);
  strip(G, [stop, low + 0.063, north + 0.081], [motor, base + 0.063, north + 0.081], 0.124, 0.364);
  strip(G, [end, low + 0.063, south - 0.046], [start, base + 0.063, south - 0.046], 0.038, 0.34);
  for (const v of [split + 0.173, mid, south - 0.172]) {
    rail(T, [end, low, v], [start, base, v], 0.956, 1.195);
    W.use(nickel);
    for (const [x, h, d] of [[end, low, -0.304], [start, base, 0.297]]) {
      line([x, h + 0.956, v], [x + d, h + 0.956, v], 0.028);
      line([x + d, h + 0.956, v], [x + d, h + 0.706, v], 0.028);
      if (!F) continue;
      F.use(nickel, steel);
      F.tube(x + d, h + 0.685, v, x + d, h + 0.979, v, 0.029, 0.029, 12, true);
      F.tube(x + d, h + 0.696, v, x, h + 0.696, v, 0.022, 0.022, 8);
    }
  }
  if (!F) return;
  for (let i = 0; i < n; i++) {
    const x = start - pitch * i, y = yAt(i);
    F.use(charcoal, enamel);
    F.cbox(x + 0.027, y + 0.004, mid, 0.036, 0.008, south - split - 0.143);
    F.use(0xc6c4b9, steel);
    F.cbox(x + 0.001, y - 0.016, mid, 0.01, 0.032, south - split - 0.143);
  }
  F.use(0xaf9e77, steel);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 44; j++) {
    const x = start + 0.19 + i * 0.061, v = split + 0.245 + 0.061 * j;
    F.tube(x, base, v, x, base + 0.007, v, 0.012, 0.009, 7, true);
  }
}
