// How fast people walk, up and down hills and stairs. Used when the streets are prepared and when somebody goes along them.
export const WAY = { WALK: 0, SIGNAL: 1, MARKED: 2, PLAIN: 3, STEPS: 4, PATH: 5, PLAZA: 6, INDOOR: 7, ROAD: 8, LINK: 9 }; // sidewalk; crossing with a light, painted, unpainted; stairs; path; square; inside; street without a sidewalk; a few steps in between
export const CROSSING = k => k >= WAY.SIGNAL && k <= WAY.PLAIN;
export const SPEED = 1.35; // m/s on the flat, a grown-up at ease (field studies find 1.2 to 1.5)
export const UNIT = 0.25; // seconds in one unit of stored time
// Seconds for d metres that rise by h. Paved slopes after Irmischer and Clarke (2018), set to 1 on the flat; stairs by the metres climbed.
const flat = 0.11 + Math.exp(-25 / 1800);
export function slowed(d, h, steps = false) {
  if (d <= 0) return 0;
  if (steps) return Math.max(d / SPEED * 1.1, h > 0 ? h / 0.28 : -h / 0.38);
  const s = Math.max(-0.45, Math.min(0.45, h / d)) * 100; return d / SPEED * flat / (0.11 + Math.exp(-((s + 5) * (s + 5)) / 1800));
}
