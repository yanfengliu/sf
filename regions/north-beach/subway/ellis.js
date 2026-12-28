import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { AT, TURN, back, base, clear, end, landing, low, north, sill, south, start, threshold } from './ellis-plan.js';
import { bulb, charcoal, enamel, glaze, kit, nickel, pearl, steel, strip } from './kit.js';
import { gate } from './ellis-gate.js';
import { stair } from './ellis-stair.js';

const cream = 0xe6dfce, ceiling = clear - 0.154, mid = (north + south) / 2;
const plane = u => ceiling - (base - low) * Math.max(0, Math.min(1, (start - u) / (start - end)));
const lower = plane(end);
function overhead({ G, F, W, ctx, line, place }) {
  G.use(cream, pearl);
  G.box(start, ceiling, north, 3.04, clear + 0.013, south, '');
  G.box(back, lower, north, end, lower + 0.161, south, '');
  G.quad(end, lower, north, start, ceiling, north, start, ceiling, south, end, lower, south);
  for (const x of [1.658, -2.14, -5.94, -9.721]) {
    ctx.glow(place.w(x, plane(x) - 0.49, mid), { cd: 294, tone: 1, reach: 5.85 });
  }
  if (!F) return;
  for (let k = 0; k < 13; k++) {
    const x = 2.36 - 1.052 * k, h = plane(x);
    W.use(0xa19b87);
    line([x + 0.416, plane(x + 0.416) - 0.005, north], [x + 0.416, plane(x + 0.416) - 0.005, south], 0.003);
    if (k > 2 && k % 2 === 1) continue;
    for (const d of [-1.46, 0, 1.46]) {
      const v = mid + d, slope = x < start && x > end, a = slope ? 0.083 : 0.031;
      F.use(0x90806b, steel);
      F.tube(x, h - a, v, x, h + 0.085, v, 0.113, 0.115, 18, true);
      F.use(0xfff7db, bulb);
      F.tube(x, h - a + 0.009, v, x, h - a - 0.009, v, 0.089, 0.089, 18, true);
    }
  }
  for (const x of [start, end]) {
    F.use(0x545555, steel);
    F.cbox(x, plane(x) - 0.037, mid, 0.118, 0.087, south - north);
  }
  // Exit board suspended from the landing, clear of the rising stair.
  place(F, 0.098, mid, -Math.PI / 2);
  F.use(0x83817c, steel);
  for (const x of [-0.695, 0.695]) F.cbox(x, 16.404, 0, 0.027, 0.572, 0.032);
  F.use(charcoal, enamel);
  F.cbox(0, 16.081, 0, 1.712, 0.387, 0.105);
  F.use(0xe8f1d3, bulb);
  letters(F, 'ELLIS STREET', 0, 15.998, 0.059, 0.151, { d: 0 });
  place(F, 0.098, mid, Math.PI / 2);
  letters(F, 'TRAINS', 0, 15.988, 0.059, 0.183, { d: 0 });
  place(F);
}

function sides({ G, F, W, line }) {
  for (const sign of [-1, 1]) {
    const z = sign > 0 ? south : north, a = z - sign * 0.032, b = z + sign * 0.074;
    const wall = (x, u, colour, mat) => {
      G.use(colour, mat);
      G.box(x, low - 0.176, Math.min(a, b), u, clear + 0.014, Math.max(a, b));
    };
    wall(back, -2.08, 0xe1dfd3, pearl);
    wall(-2.08, 0.152, 0xa68357, enamel);
    wall(0.152, 3.062, 0x3a3230, glaze);
    if (!F) continue;
    const v = a - sign * 0.006;
    W.use(0x908b7d);
    for (let x = back + 0.605; x < -2.081; x += 0.946) line([x, low, v], [x, plane(x), v], 0.004);
    for (let y = low + 0.57; y < ceiling; y += 0.606) line([back, y, v], [-2.081, y, v], 0.004);
    W.use(0x815c42);
    for (let x = -2.067; x < 0.149; x += 0.081) line([x, 11.906, v], [x, plane(x), v], 0.006);
    W.use(0x78706b);
    for (let x = 0.158; x < 3; x += 0.913) line([x, base, v], [x, ceiling, v], 0.004);
    for (let i = 0; i < 5; i++) {
      W.use(i % 2 ? 0x524d46 : 0x5d514d);
      const p = t => [0.166 + t * 0.146,
        base + 0.219 + i * 0.582 + 0.032 * t + 0.058 * Math.sin(1.39 * t + i) + 0.013 * Math.sin(t * 2.885), v];
      for (let j = 1; j < 20; j++) line(p(j - 1), p(j), 0.0025);
    }
    F.use(nickel, steel);
    for (const [x, h, u, y] of [[back, low, end, low], [end, low, start, base], [start, base, landing, base], [landing, base, threshold - 0.213, sill(v) + 0.01]]) {
      strip(F, [x, h + 0.053, v], [u, y + 0.053, v], 0.031, 0.121);
    }
    for (const x of [-2.08, 0.151]) F.cbox(x, 14.55, v, 0.023, 4.08, 0.016);
  }
}

function lobby({ G, F, W, line, place }) {
  // Stop at the foot of the entrance. The pale panels beyond the
  // landing mark the edge of the public model below street level.
  G.use(0xdad8d3, pearl);
  G.box(back - 0.11, low - 0.12, north - 0.02, back + 0.035, lower + 0.071, south + 0.02);
  G.use(0x83867d, steel);
  G.box(back, low - 0.061, north + 0.032, back + 0.083, low + 0.175, south - 0.032);
  G.use(0x879d9c, glaze);
  G.box(back, low + 0.18, mid - 1.84, back + 0.072, lower, mid + 1.84);
  G.use(0x252c30, enamel);
  G.cbox(back + 0.084, low + 2.82, mid, 0.052, 0.443, 4.1);
  if (!F) return;
  W.use(nickel);
  for (let j = -25; j <= 25; j++) {
    const z = mid + j * 0.073;
    line([back + 0.08, low + 0.178, z], [back + 0.08, lower, z], 0.011);
  }
  F.use(0xe2e2dd, enamel);
  for (const d of [-2.05, 2.05]) {
    const x = back - 0.358, z = mid + d;
    F.tube(x, low, z, x, lower + 0.013, z, 0.499, 0.499, 20, true);
    F.use(nickel, steel);
    F.tube(x, low, z, x, low + 0.197, z, 0.508, 0.508, 20, true);
    F.use(0xe2e2dd, enamel);
  }
  place(F, back + 0.114, mid, Math.PI / 2);
  F.use(0xdcedda, bulb);
  letters(F, 'POWELL ST / UNION SQUARE', 0, low + 2.729, 0.005, 0.167, { d: 0 });
  place(F);
}
export default function station(ctx, near) {
  const T = kit(ctx, near, AT, TURN);
  stair(T);
  sides(T);
  overhead(T);
  lobby(T);
  gate(T);
  ctx.put('Ellis Street station entrance', T.G);
  if (near) ctx.put('Ellis vestibule, stairs and signs', T.F, { feature: 0.052 });
  ctx.wires('Ellis rails and joints', T.W, { round: true });
}
