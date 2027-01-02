// Who plays when, and how hard: by rule, as people do it who know each other, and never by chance. The bass drum is the clock. Everybody else has a place a few thousandths of a second before or behind it.
import { BAR, RATE, SIX, TAU, clamp } from './core.mjs';
const { floor, round, sin, max } = Math;

// Where the second of two sixteenths falls: 0.5 is a machine, 0.667 a triplet. This is a light step, more in the wrists than in the feet
export const SWING = { kick: 0.5, hat: 0.532, open: 0.5, shaker: 0.54, conga: 0.535, left: 0.53, right: 0.535, bass: 0.528, zheng: 0.52, vibe: 0.525, clav: 0.535, snare: 0.54, comp: 0.53, block: 0.535, section: 0.515 };
// Milliseconds before (-) or behind (+) the clock. Some lean forward on an early note and sit back on a beat
const LEAN = {
  kick: () => 0, snare: (p, v) => v < 0.5 ? 6 : 3.5, clap: () => 2, snap: () => 3, hat: p => p % 4 ? 1 : -1.5, open: p => p < 8 ? -4 : 1.5, ride: () => -2, crash: () => 0, shaker: p => p % 2 ? 2 : -3, tamb: () => 3, conga: p => p >= 8 ? 4 : 1, bellc: p => p < 8 ? -3 : 1, block: () => 2, tom: p => 2 - (p - 8) * 0.5,
  bass: p => p % 4 === 0 ? 4 : p >= 14 ? -1.5 : 2.5, left: p => p % 4 === 2 ? -3.5 : -1, right: p => p % 4 ? 5 : 3, comp: p => p % 4 === 0 ? 6 : p >= 14 ? -2 : 3, clav: p => p % 2 ? 1 : -3,
  zheng: p => p === 0 ? -2 : p >= 14 ? -5 : p >= 8 ? 5 : 2, vibe: p => p === 0 ? 2 : 6, glint: () => 1, bell: () => 0, section: (p, v, n) => n?.short ? -6 : (n?.rise ?? 0.06) < 0.05 ? -8 : -24, pad: () => -45,
};
// The band breathes: all of it slowly to and fro by two thousandths, still on every cut; and each player a little for himself, in waves that never meet again at the same place
const WHOLE = [0, 8, 11, 13, 16, 19, 21, 24, 27, 29, 32], still = b => { for (let i = 1; i < WHOLE.length; i++) if (b < WHOLE[i]) { const u = (b - WHOLE[i - 1]) / (WHOLE[i] - WHOLE[i - 1]); return sin(Math.PI * clamp(u)); } return 0; };
const OWN = Object.fromEntries(Object.keys(LEAN).map((k, i) => [k, [0.137 + 0.0193 * i, (i * 0.618034) % 1]]));
export function when(bar, pos, who, v = 0.8, n = null) {
  const e = floor(pos / 2) * 2, r = pos - e, w = SWING[who] ?? 0.53, s = Number.isInteger(pos) || r < 1 ? e + (r <= 1 ? r * 2 * w : 2 * w + (r - 1) * 2 * (1 - w)) : e + 2 * w + (r - 1) * 2 * (1 - w), b = bar - 1 + pos / 16, [f, ph] = OWN[who] ?? [0.2, 0], play = bar < 7 && (who === 'zheng' || who === 'comp') ? 2.2 : 1;
  const ms = (LEAN[who]?.(pos, v, n) ?? 0) * play + (who === 'kick' ? 0 : 1.9 * sin(TAU * b / 5.3) * still(b) + 1.3 * play * sin(TAU * (b * 16 * f + ph)));
  return max(0, round((bar - 1) * BAR + s * SIX + ms * RATE / 1000));
}
// How hard: as written, leaning on the beats, with the small waves of an arm that plays on and on
export const touch = (bar, pos, who, v) => { const [f, ph] = OWN[who] ?? [0.2, 0], q = ((bar * 16 + floor(pos)) * 0.618034) % 1; return clamp(v * (1 + 0.045 * sin(TAU * (bar * 16 + pos) * f * 0.7 + ph * 9) + 0.05 * (q - 0.5)), 0.02, 1.08); };
