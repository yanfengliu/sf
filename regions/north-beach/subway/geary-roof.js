import { charcoal, joint, nickel, steel, stone, strip } from './kit.js';
import { east, mouth, ramp, rise, seam, step, top, west, wide } from './geary-plan.js';

// Granite on a shallow crossfall. The north edge fits the upper walk.
// At its other edge the slab also carries the grille above the pavement.
function cap({ G, F, W, line }) {
  const a = west, b = east, A = top(a), B = top(b), underside = 22.32;
  G.use(0x858481, stone);
  G.quad(a, A, seam, a, A, mouth, b, B, mouth, b, B, seam);
  G.use(0x8a7061, joint);
  G.quad(a, underside, mouth, b, underside, mouth, b, B, mouth, a, A, mouth);
  G.quad(a, underside, seam, a, underside, mouth, a, A, mouth, a, A, seam);
  G.quad(b, underside, mouth, b, underside, seam, b, B, seam, b, B, mouth);
  G.quad(b, underside, seam, b, underside, mouth, a, underside, mouth, a, underside, seam);
  G.use(0xac9784, joint);
  strip(G, [a, A - 0.049, mouth], [31.72, top(31.72) - 0.049, mouth], 0.13, 0.092);
  if (!F) return;
  W.use(0x55534f);
  for (let x = a + 0.86; x < b; x += 0.9) line([x, top(x) + 0.001, seam], [x, top(x) + 0.001, mouth], 0.005);
  for (let z = seam + 0.82; z < mouth; z += 0.9) line([a, A + 0.001, z], [b, B + 0.001, z], 0.005);
}

// Four steel rails return to the top of the edge beam. Keep the lower
// lobby open beneath them, including the two handrails of the ramp.
function frame({ G, F, W, line }, x, z, u, v, y, h, ramp = false) {
  const n = Math.ceil(Math.hypot(u - x, v - z) / 1.39);
  const p = (t, k) => [x + t * (u - x), y + t * (h - y) + k, z + t * (v - z)];
  W.use(nickel);
  const levels = ramp ? [0.93, 0.65] : [1.084, 0.93, 0.72, 0.51, 0.3];
  for (const k of F ? levels : [levels[0]]) line(p(0, k), p(1, k), k === levels[0] ? 0.03 : 0.016);
  G.use(0xb8b6ad, steel);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    G.tube(...p(t, -0.033), ...p(t, levels[0]), 0.029, 0.029, F ? 10 : 4);
    if (F) {
      F.use(0x88877e, steel);
      F.cbox(...p(t, 0.015), 0.127, 0.032, 0.12);
    }
  }
}

export function upper(T) {
  const { G, F } = T;
  cap(T);
  for (const [a, b, u, v] of [
    [west + 0.06, 28.83, west + 0.06, mouth - 0.08],
    [west + 0.06, mouth - 0.08, 31.59, mouth - 0.08],
    [east - 0.055, 28.67, east - 0.055, mouth - 0.08],
  ]) frame(T, a, b, u, v, top(a), top(u));
  for (const [z, u] of [[27.03, 37.07], [28.66, 38.16]]) {
    frame(T, 31.42, z, u, z, ramp(31.42), ramp(u), true);
  }
  for (const z of [25.78, 28.74]) frame(T, step - 0.11, z, step + 3 * wide + 0.08, z, rise(0), rise(4), true);
  G.use(0x715b4c, joint);
  G.box(west, 22.21, 25.08, 37.99, 22.91, 25.68);
  G.use(0xb7ac9d, stone);
  G.box(west, 22.9, 25.04, 37.99, 22.99, 25.74);
  if (F) {
    F.use(charcoal, steel);
    for (let i = 0; i < 4; i++) {
      const x = step + i * wide;
      F.cbox(x + 0.036, rise(i + 1) + 0.003, 27.28, 0.054, 0.008, 2.97);
    }
  }
}
