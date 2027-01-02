// The last desk: the six stems become one song. Whatever happens here is a colour or a gain that all six get alike, so the six files added up are the song, sample for sample.
import { BAR, LEN, RATE, eq, ease, mixIn, secs, squeeze, stereo } from './core.mjs'; import { brake, loudness, truePeak } from '../loud.mjs'; import { LOUD, TOP } from './levels.mjs';
const { abs } = Math, copy = S => ({ L: S.L.slice(), R: S.R.slice() });
// What a gain did, read off from before and after
function gainOf(before, after) { const g = new Float32Array(LEN); let k = 1; for (let i = 0; i < LEN; i++) { const a = before.L[i], b = before.R[i]; if (abs(a) > abs(b) ? abs(a) > 1e-5 : abs(b) > 1e-5) k = abs(a) > abs(b) ? after.L[i] / a : after.R[i] / b; g[i] = k; } return g; }
const apply = (S, g) => { for (const x of [S.L, S.R]) for (let i = 0; i < LEN; i++) x[i] *= g[i]; return S; };
export const COLOUR = [['hp', 27, 0, 0.7], ['low', 90, 0.5], ['peak', 300, -0.6, 0.8], ['peak', 1100, -1.4, 0.6], ['peak', 4800, 1.2, 0.8], ['high', 9000, 1]];
// The whole by bars, in decibels: the court of the Legion is quieter, so that the bridge can be wide
const WAY = [[1, 0], [27.9, 0], [28, -2.2], [29, -1.8], [29.9, -0.4], [30, 0.3], [33, 0.3]];
export function master(stems, { loud = LOUD, top = TOP } = {}) {
  const names = Object.keys(stems), sum = () => { const S = stereo(); for (const k of names) mixIn(S, stems[k]); return S; }; for (const k of names) { eq(stems[k], ...COLOUR); let j = 1; for (let i = 0; i < LEN; i++) { const b = 1 + i / BAR; while (b >= WAY[j][0]) j++; const [a, p] = WAY[j - 1], [c, q] = WAY[j], g = 10 ** ((p + (q - p) * (b - a) / (c - a)) / 20); stems[k].L[i] *= g; stems[k].R[i] *= g; } }
  const end = secs(1.1); for (const k of names) for (const x of [stems[k].L, stems[k].R]) { for (let i = LEN - end; i < LEN; i++) x[i] *= 1 - ease((i - LEN + end) / (end - secs(0.02))); } // gone at 60.0
  let S = sum(); const at = -13 + (loudness(S) + 15); { const a = copy(S), took = squeeze(S, { at: at + 4, ratio: 2, quick: 25, slow: 140, rms: 8, knee: 8 }); const g = gainOf(a, S); for (const k of names) apply(stems[k], g); stems.glue = took; } delete stems.glue;
  let took = 0; for (let round = 0; round < 4; round++) { S = sum(); const g = 10 ** ((loud - loudness(S)) / 20); for (const k of names) for (const x of [stems[k].L, stems[k].R]) for (let i = 0; i < LEN; i++) x[i] *= g; S = sum(); const a = copy(S), t = brake(S, top - 0.1, 3, 70); took = Math.min(took, t); const q = gainOf(a, S); for (const k of names) apply(stems[k], q); if (abs(loudness(S) - loud) < 0.05) break; }
  S = sum(); return { S, brake: took, loud: loudness(S), top: truePeak(S) };
}
void RATE;
