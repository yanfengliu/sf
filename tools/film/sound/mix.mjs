// Puts the layers together. At any moment one thing leads: it keeps its place, and everything else steps back a little for as long as it really sounds. Then the whole is brought to its loudness, the peaks stay below their line, and with the picture it comes out of the dark and goes back into it.
import { LEVELS, LOUD, TOP } from './levels.mjs'; import { RATE, STEP, clamp, dB, high, mix, points, ramp, soft, toDb } from './dsp.mjs'; import { stereo } from './space.mjs'; import { brake, course, lufs, loudness, powers } from './loud.mjs'; import { yardOf } from './layers/washing.mjs'; import { hornAt } from './layers/bells.mjs';
const { max, min, exp, floor, round } = Math;

// Who leads from when on, read from the film: [second, [layers], how many decibels the others step back]. Two names: both lead together. It is whatever one is closest to; where nothing is close it is the air and the streets, and nobody steps back
export function leads(S) {
  const { M, T, PLACES } = S, L = [[0, ['air', 'traffic'], 0]], put = (t, who, back) => { if (t !== null && t !== undefined && Number.isFinite(t) && t < T) L.push([max(0, t), who, back]); }, bed = t => put(t, ['air', 'traffic'], 0);
  if (M.flat) { put(M.flat.from - 1.5, ['home', 'pot'], 2); put(S.around(PLACES.teapot, 5, M.flat.to)[0], ['tea', 'home'], 3); put(M.flat.to + 0.4, ['leaves', 'air'], 1); const yard = yardOf(S); if (yard !== null) { put(yard - 1, ['washing', 'leaves'], 2); bed(yard + 1.6); } }
  if (M.cab) { put((S.cue.rings?.[0]?.[0] ?? M.ring) - 0.1, ['carbell', 'air'], 1); put(S.around(t => M.cab.frame(t)([0, 1.5, 0]), 22, M.cab.mid)[0], ['cable'], 3); put(S.around(t => M.cab.frame(t)([0, 1.5, 0]), 16, M.cab.mid)[1], ['street', 'leaves', 'traffic', 'air'], 0); }
  if (M.car) { put(M.car.from - 1.2, ['car'], 2); put(M.car.to + 1, ['street', 'leaves', 'traffic', 'air'], 0); }
  if (M.church !== null) { put(M.church - 3, ['church', 'air'], 4); bed(M.church + 3); } if (M.lane) { put(M.lane[0], ['street', 'cars', 'traffic'], 2); bed(M.lane[1]); }
  if (M.bridge !== null) { put(M.bridge - 2, ['traffic', 'bridge', 'air'], 0); put(hornAt(S) - 0.3, ['horns', 'air', 'shore'], 1); } if (M.dome) { put(M.dome.from - 0.5, ['dome', 'fountain'], 3); bed(M.dome.to + 0.5); } return L.sort((a, b) => a[0] - b[0]);
}
export const leader = (S, t, L = leads(S)) => { let q = L[0]; for (const p of L) if (p[0] <= t) q = p; return q; };

const trimmed = X => { let a = Infinity, b = -1; for (const s of ['L', 'R']) { const x = X[s]; let i = 0; while (i < x.length && x[i] === 0) i++; let j = x.length - 1; while (j >= i && x[j] === 0) j--; a = min(a, i); b = max(b, j); } return b < a ? null : { at: a, L: X.L.slice(a, b + 1), R: X.R.slice(a, b + 1) }; }; // only the part where something sounds
export function mixer(S, { dry = false } = {}) {
  const all = new Map(), m = points(S.N);
  return {
    add(name, X, level = 0, P = powers(X)) { const C = course(X, 0.4, P); all.set(name, { X: trimmed(X), g: dB(level), C }); return C.map(v => v + level); },
    done() {
      const sum = stereo(S.N), L = leads(S), T = i => min(S.T, i * STEP / RATE), names = [...Object.keys(LEVELS).filter(k => all.has(k)), ...[...all.keys()].filter(k => !(k in LEVELS))]; // always in the same order, whoever is ready first
      const lead = new Float32Array(m), back = new Float32Array(m), who = new Array(m); { const loud = new Float32Array(m); let q = 0; for (let i = 0; i < m; i++) { const t = T(i); while (q + 1 < L.length && L[q + 1][0] <= t) q++; who[i] = L[q]; let v = -120; for (const n of L[q][1]) { const c = all.get(n); if (c) v = max(v, c.C[min(c.C.length - 1, floor(t * 10))] + toDb(c.g)); } loud[i] = v; back[i] = L[q][2] * soft((v + 52) / 16); } // nobody steps back for somebody who is silent
        for (let i = 1; i < m; i++) back[i] = back[i - 1] + (1 - exp(-STEP / RATE / 0.16)) * (back[i] - back[i - 1]); for (let i = m - 2; i >= 0; i--) back[i] = back[i + 1] + (1 - exp(-STEP / RATE / 0.12)) * (back[i] - back[i + 1]); }
      const share = new Map(); for (const name of names) { const { X, g } = all.get(name); if (!X) continue; const c = new Float32Array(m); share.set(name, c); if (dry) c.fill(g); else { for (let i = 0; i < m; i++) c[i] = who[i][1].includes(name) ? 0 : 1; for (let i = 1; i < m; i++) c[i] = c[i - 1] + (1 - exp(-STEP / RATE / 0.16)) * (c[i] - c[i - 1]); for (let i = m - 2; i >= 0; i--) c[i] = c[i + 1] + (1 - exp(-STEP / RATE / 0.12)) * (c[i] - c[i + 1]); for (let i = 0; i < m; i++) c[i] = g * dB(-back[i] * c[i]); }
        for (const s of ['L', 'R']) { const x = X[s], y = sum[s], n = x.length; for (let i = 0, p = X.at; i < n;) { const k = floor(p / STEP), d = (c[k + 1] - c[k]) / STEP, e = min(n, (k + 1) * STEP - X.at); let v = c[k] + d * (p - k * STEP); for (; i < e; i++, p++) { y[p] += x[i] * v; v += d; } } } }
      if (dry) return { ...sum, braked: 0, gain: 0, leads: L };
      for (const s of ['L', 'R']) sum[s] = high(sum[s], 30, 0.7); // what no loudspeaker gives back only moves its membrane
      // the picture comes out of the dark and goes back into it, and so does the sound, which begins to go a little earlier. Nothing starts with the film: it is all there already
      { const f = S.film.shots?.at(-1)?.fade ?? {}, g = S.film.shots?.[0]?.fade ?? {}, u = round(max(0.05, 3.2 * (f.out ?? 0)) * RATE), v = round(max(0.02, 3 * (g.in ?? 0)) * RATE); for (const s of ['L', 'R']) { const y = sum[s]; for (let i = 0; i < u; i++) y[y.length - 1 - i] *= soft(i / u) ** 1.3; for (let i = 0; i < v; i++) y[i] *= soft(i / v); } }
      const heard = {}; let gain = 0, braked = 0; for (let k = 0; k < 2; k++) { const l = loudness(sum); if (l < -100) break; const g = LOUD - l, k1 = dB(g); gain += g; for (const s of ['L', 'R']) { const y = sum[s]; for (let i = 0; i < y.length; i++) y[i] *= k1; } braked = min(braked, brake(sum, TOP - 0.1)); if (Math.abs(LOUD - loudness(sum)) < 0.15) break; }
      for (const [name, c] of share) heard[name] = all.get(name).C.map((v, i) => max(-120, v + toDb(c[min(m - 1, round((i + 0.5) * 0.1 * RATE / STEP))]) + gain)); // what of each layer is left in the end, in LUFS over 0.4 s, ten times a second
      return { ...sum, braked, gain, leads: L, heard, parts: names.filter(k => share.has(k)).map(name => ({ name, ...all.get(name).X, c: share.get(name), g: dB(gain) })) }; // parts: each layer from sample `at` on, times its curve c, times g
    },
  };
}
export { mix, clamp, ramp, lufs };
