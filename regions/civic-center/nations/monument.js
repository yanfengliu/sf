import { STY } from '../../../src/world/assets/landmarks/kit.js';
import { frame } from '../../../src/world/assets/landmarks/parts.js';
import { AXIS, MONUMENT } from './plan.js';
import { bronze } from './bronze.js';

const P = frame(...AXIS);
const body = { sty: STY.concrete, rough: 0.79 };
const plaque = { sty: STY.patina, rough: 0.46, ao: 0.82 };

// Profile at the centre of the monument. Widths and depths are half spans.
function pedestal(G) {
  const profile = [
    [16.47, 3.58, 2.26, 0xaba696], [16.932, 3.58, 2.26, 0xc6bfae],
    [16.953, 3.553, 2.234, 0xbdb6a7], [16.953, 3.026, 1.54, 0x9e998b],
    [17.132, 3.026, 1.54, 0x8c877b], [17.147, 3.056, 1.572, 0xc5c0b2],
    [17.19, 3.056, 1.572, 0xb8b3a4], [17.19, 2.36, 1.07, 0x837d6f],
    [17.25, 2.36, 1.07, 0xbcb6a6], [17.28, 2.313, 1.031, 0xa7a191],
    [17.49, 2.142, 0.905, 0xc5bcaa], [17.53, 2.142, 0.905, 0xa49b8c],
    [17.558, 2.104, 0.876, 0xb1aa9c], [17.625, 2.078, 0.85, 0xbdb6a5],
    [19.329, 2.078, 0.85, 0x767064], [19.35, 2.126, 0.894, 0xafaa9a],
    [19.397, 2.126, 0.894, 0x9e9787], [19.495, 2.265, 1.048, 0x80786a],
    [19.523, 2.439, 1.227, 0xb9b5a6], [19.669, 2.439, 1.227, 0xb0ab9c],
    [19.694, 2.415, 1.208, 0xc9c2b1], [19.694, 2.18, 1.01, 0xa29b8e],
    [19.748, 2.18, 1.01, 0xbdb9aa], [19.794, 1.985, 0.875],
  ];
  const ring = ([y, x, z]) => [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]];
  for (let i = 1; i < profile.length; i++) {
    const a = ring(profile[i - 1]), b = ring(profile[i]);
    G.use(profile[i - 1][3], body);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      G.quad(...a[j], ...a[k], ...b[k], ...b[j]);
    }
  }
  G.quad(...ring(profile.at(-1)).flat());
  G.use(0x302f2b, plaque);
  G.box(-1.85, 19.791, -0.776, 1.856, 19.861, 0.776, 'b');
  G.use(0x44504a, plaque);
  G.box(-1.804, 19.858, -0.736, 1.812, 19.884, 0.736, 'b');
}

function dedication(G, near) {
  P(G, ...MONUMENT, -Math.PI / 2, 18.47);
  G.use(0x34322f, plaque);
  G.cbox(0, 0, 2.108, 1.127, 1.118, 0.066);
  if (!near) return;
  G.use(0x50483a, plaque);
  for (const s of [-1, 1]) {
    G.cbox(0, 0.535 * s, 2.15, 1.098, 0.024, 0.02);
    G.cbox(0.537 * s, 0, 2.15, 0.024, 1.044, 0.02);
    for (const t of [-1, 1]) G.tube(0.48 * s, 0.48 * t, 2.139, 0.48 * s, 0.48 * t, 2.165, 0.016, 0.011, 8, true);
  }
  for (const [h, width] of [[0.313, 0.58], [0.227, 0.72], [0.067, 0.614], [-0.092, 0.753], [-0.154, 0.496], [-0.303, 0.383]]) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * width / 3;
      G.cbox(x, h, 2.145, width * 0.28, 0.017, 0.011, 'b');
    }
  }
}

// A suggestion of the low relief on the long faces, without the heraldry.
function leaves(G, side, near) {
  P(G, ...MONUMENT, side > 0 ? 0 : Math.PI, 18.48);
  G.use(0x324639, plaque);
  G.quad(-0.183, -0.197, 0.9, 0.183, -0.197, 0.9, 0.205, 0.248, 0.9, -0.205, 0.248, 0.9);
  G.quad(-0.087, -0.29, 0.901, 0.087, -0.29, 0.901, 0.183, -0.197, 0.9, -0.183, -0.197, 0.9);
  for (const s of [-1, 1]) {
    const path = a => [s * 0.304 * Math.cos(a), 0.406 * Math.sin(a), 0.891];
    const count = near ? 16 : 6;
    G.use(0x37473c, plaque);
    for (let i = 0; i < count; i++) {
      const a = -1.58 + 2.98 * i / count, b = -1.58 + 2.98 * (i + 1) / count;
      G.tube(...path(a), ...path(b), 0.049, 0.049, near ? 8 : 5);
    }
    if (!near) continue;
    const vein = (x, y, u, v) => G.tube(s * x, y, 0.92, s * u, v, 0.953, 0.012, 0.01, 6);
    G.use(0x63806c, plaque);
    vein(0.012, -0.19, 0.15, 0.156);
    vein(0.064, -0.051, 0.134, -0.025);
    vein(0.09, 0.015, 0.097, 0.144);
    for (let i = 0; i < 15; i++) {
      const a = -1.47 + 0.19 * i, [x, y, z] = path(a);
      G.use(i % 2 ? 0x496455 : 0x536a59, plaque);
      const p = (r, h, d) => [x + s * (Math.cos(a) * r - Math.sin(a) * h), y + Math.sin(a) * r + Math.cos(a) * h, z + d];
      G.tube(...p(0.009, -0.03, 0.032), ...p(0.052, 0.017, 0.056), 0.016, 0.032, 6);
      G.tube(...p(0.052, 0.017, 0.056), ...p(0.073, 0.073, 0.051), 0.032, 0.003, 6);
    }
  }
  G.use(0x486053, plaque);
  G.lathe(0, 0.901, [[0, 0.314], [0.077, 0.38], [0.055, 0.447], [0, 0.505]], near ? 12 : 6, { smooth: true });
}

export default function monument(ctx, near) {
  const G = ctx.geo(), B = ctx.geo();
  P(G, ...MONUMENT);
  pedestal(G);
  dedication(G, near);
  for (const side of [-1, 1]) leaves(G, side, near);
  ctx.put('Stepped pedestal and reliefs', G);
  P(B, ...MONUMENT, 0, 19.884);
  bronze(B, near);
  ctx.put('Horse and rider', B);
}
