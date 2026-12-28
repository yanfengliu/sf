// Geometry shared by the station entrances. The thin writer takes city
// coordinates. The solid writers on T use the local axes of the entrance.
import { STY } from '../../../src/world/assets/landmarks/kit.js';
import { frame } from '../../../src/world/assets/landmarks/parts.js';

export const glaze = { sty: STY.glass, rough: 0.13 }, enamel = { sty: STY.smooth, rough: 0.47 };
export const steel = { sty: STY.metal, rough: 0.34 }, stone = { sty: STY.concrete, rough: 0.78 };
export const joint = { sty: STY.stone, rough: 0.68 }, roof = { sty: STY.roof, rough: 0.88 };
export const bulb = { sty: STY.glass, rough: 0.24, ex: 14 }, pearl = { sty: STY.glass, rough: 0.26, ex: 2.4 };
export const charcoal = 0x33363a, nickel = 0xb6b5ad, jade = 0x47787c, white = 0xe3dfd3;
export function kit(ctx, near, at, angle) {
  const place = frame(...at, angle), G = ctx.geo(), W = ctx.thin(), F = near ? ctx.geo() : null;
  place(G);
  if (F) place(F);
  const line = (a, b, r) => W.seg(...place.w(...a), ...place.w(...b), r);
  return { ctx, G, W, F, line, place, near };
}
export function slab(G, P, a, b) {
  const p = P.slice().reverse();
  G.prism(p, a, b);
  G.cap2(p, a, false);
}
export function strip(G, a, b, w, h) {
  G.beam(...a, ...b, w, h, 0, 1, 0, true);
}

// Two steel leaves in a brushed surround, reveals, button and lamp.
export function lift(G, F, v, x, y, h, width = 1.62) {
  const a = v - width / 2, b = v + width / 2;
  G.use(0x505654, steel);
  G.box(x - 0.18, y, a - 0.08, x, y + h + 0.18, b + 0.08);
  G.use(nickel, steel);
  G.box(x, y, a, x + 0.01, y + h, b);
  if (!F) return;
  F.use(0xc9c7bd, steel);
  for (const z of [a - 0.065, b + 0.065]) F.cbox(x + 0.05, y + h / 2, z, 0.12, h, 0.105);
  F.cbox(x + 0.05, y + h + 0.07, v, 0.12, 0.14, width + 0.24);
  F.use(0x323738, roughMetal);
  F.cbox(x + 0.016, y + h / 2, v, 0.008, h, 0.014);
  F.cbox(x + 0.112, y + h + 0.08, v, 0.02, 0.125, 0.43);
  F.cbox(x + 0.091, y + 1.14, b + 0.25, 0.045, 0.24, 0.08);
  F.use(0xeff5d6, bulb);
  F.cbox(x + 0.13, y + h + 0.08, v - 0.12, 0.01, 0.051, 0.06);
  F.cbox(x + 0.118, y + 1.14, b + 0.25, 0.01, 0.024, 0.025);
  for (const z of [v - 0.257, v + 0.257]) {
    F.use(0x485659, roughMetal);
    F.cbox(x + 0.022, y + h * 0.519, z, 0.012, h * 0.784, 0.33);
    F.use(0x1d2c31, glaze);
    F.cbox(x + 0.03, y + h * 0.519, z, 0.01, h * 0.768, 0.311);
    F.use(0x73908e, glaze);
    F.cbox(x + 0.038, y + h * 0.75, z, 0.006, h * 0.103, 0.308);
  }
  F.use(0x3c4344, roughMetal);
  F.cbox(x + 0.089, y + h + 0.268, v, 0.063, 0.212, width + 0.149);
  F.use(0xceb772, pearl);
  for (let j = 0; j < 3; j++) F.cbox(x + 0.127, y + h + 0.268, a + 0.13 + j * 0.123, 0.014, 0.058, 0.058);
  F.use(0x92b590, pearl);
  for (let j = 0; j < 3; j++) F.cbox(x + 0.127, y + h + 0.22 + j * 0.031, b - 0.105, 0.014, 0.024, 0.127 - j * 0.044);
  F.use(0x7b8682, steel);
  F.cbox(x + 0.115, y + 0.012, v, 0.245, 0.023, width + 0.19);
  F.use(0x343738, steel);
  for (const dx of [0.059, 0.114]) F.cbox(x + dx, y + 0.024, v, 0.009, 0.006, width);
}
const roughMetal = { sty: STY.metal, rough: 0.57 };

export function rail({ F, line, W }, a, b, h = 1, gap = 1.4) {
  const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / gap));
  const p = (t, k = 0) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + k, a[2] + (b[2] - a[2]) * t];
  W.use(nickel);
  line(p(0, h), p(1, h), 0.028);
  if (!F) return;
  F.use(0xb0b3ae, steel);
  for (let j = 0; j <= n; j++) {
    const t = (j + 0.14) / (n + 0.28);
    F.tube(...p(t, -0.14), ...p(t, h), 0.021, 0.021, 8);
    F.cbox(...p(t, 0.01), 0.085, 0.021, 0.085);
  }
  line(p(0, h - 0.25), p(1, h - 0.25), 0.018);
}

// Bolt-fixed panels to either side of the lift doors. Place the pane
// edges in front of the backing, the surrounds in front of the glass.
export function liftGlass({ F, W, line }, x, y, top, a, b, bright = false) {
  if (!F) return;
  const colours = bright ? [0x56908b, 0x639da0, 0x599694, 0x699fa1] : [0x38635d, 0x42746b, 0x2e5653, 0x557b72];
  const n = 8, step = (b - a) / n;
  W.use(0x9eb3ab);
  for (let i = 0; i < n; i++) {
    const u = a + i * step, v = u + step;
    F.use(colours[i % colours.length], glaze);
    F.box(x - 0.035, y + 0.12, u + 0.008, x, top - 0.07, v - 0.008);
    F.use(bright ? 0x729992 : 0x274440, glaze);
    F.box(x, y + 2.89, u + 0.01, x + 0.008, top - 0.08, v - 0.01);
    line([x + 0.011, y + 0.15, u], [x + 0.011, top - 0.09, u], 0.008);
    if (i % 2 === 0) {
      F.use(0x65827d, glaze);
      F.cbox(x + 0.033, (top + y) / 2, u, 0.07, top - y - 0.15, 0.023);
    }
    F.use(0xb3b9b4, steel);
    for (const z of [u + 0.084, v - 0.084]) for (const h of [y + 0.23, y + 2.78, y + 3, top - 0.18]) {
      F.tube(x + 0.009, h, z, x + 0.034, h, z, 0.023, 0.023, 7, true);
    }
  }
  F.use(0xb0aea4, steel);
  F.box(x - 0.043, y, a, x + 0.048, y + 0.139, b);
  for (const h of [y + 2.89, top - 0.064]) F.cbox(x + 0.02, h, (a + b) / 2, 0.052, 0.028, b - a);
}
