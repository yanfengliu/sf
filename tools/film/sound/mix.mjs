// Puts the layers together. At any moment one thing leads: it keeps its place, and everything else steps back a little for as long as it really sounds. Then the whole is brought to its loudness, the peaks stay below their line, and with the closing lid everything is still.
import { LEVELS, LOUD, TOP } from './levels.mjs'; import { RATE, STEP, clamp, dB, high, mix, points, ramp, soft, toDb } from './dsp.mjs'; import { stereo } from './space.mjs'; import { brake, course, lufs, loudness, powers } from './loud.mjs';
const { max, min, exp, sqrt, floor, round } = Math;

// Who leads from when on, read from the film: [second, [layers], how many decibels the others step back]. Two names: both lead together.
export function leads(S) {
  const { M, T } = S, L = [[0, ['close'], 3]], put = (t, who, back = 5) => { if (t !== null && t !== undefined && Number.isFinite(t) && t < T) L.push([max(0, t), who, back]); }, bed = S.cast.flower?.at, from = (p, r, t, or) => { const a = p ? S.around(p, r, t)[0] : t; return a < t - 0.05 ? a : t - or; }; // from: when we come within r metres of it, or so many seconds before, if we never do
  if (M.leap) { put(M.leap - 0.35, ['wings'], 4); put(M.leap + 3.1 * M.hangs, ['wind', 'wings'], 4); }
  if (M.bell) { put(M.struck - 0.04, ['church'], 5); put(M.bellFar < 60 ? clamp(S.around(S.PLACES.nave, 180, M.bell)[1], M.bell + 1.1, M.bell + 3.5) : M.bell + 0.3, ['wind', 'wings'], 4); }
  if (M.takeoff) { if (Object.values(S.cast).filter(o => o.kind === 'person' && o.from < M.takeoff && o.to > M.takeoff).length > 4) put(from(bed, 89, M.takeoff, 3.4), ['crowd'], 6); put(from(bed, 2.8, M.takeoff, 2.2), ['bee'], 10); /* so close to a petal the city is far away */ if (M.car?.from > M.takeoff) put(M.car.from - 0.15, ['bee'], 7); else put(max(M.takeoff + 0.45, S.cast.chase?.from ?? 0), ['wings', 'calls'], 6); } if (M.car && M.car.from < M.takeoff) put(M.car.from - 0.6, ['car'], 5); /* first through the car, then to the flower */ else if (M.car) put(max(M.car.to + 0.55, S.around(t => M.car.frame(t)([0, 1, 0]), 3.2, M.car.to, 6)[1]), ['wings', 'calls'], 6);
  if (M.cab) { put(M.cab.from - 0.95, ['carbell', 'cable'], 4); put(M.cab.from + 0.45, ['cable'], 4); put(M.cab.to + 0.9, ['carbell'], 4); put(max(M.cab.to + 2.1, S.around(t => M.cab.frame(t)([0, 1.5, 0]), 16, M.cab.to, 6)[1]), ['wings', 'wind', 'calls'], 4); }
  if (M.landing) { put(from(S.bird('chase')(M.landing).at, 12.4, M.landing, 1.05), ['washing'], 4); put(M.landing - 0.35, ['wings'], 4); } if (M.flat) { put(M.flat.from - 0.12, ['coffee', 'rush'], 4); put(M.flat.from + 0.5, ['coffee'], 6); if (M.guest) { put(M.guest - 0.42, ['wings'], 6); put(max(M.guest + 0.9, M.flat.from + 2.75), ['home', 'coffee'], 5); } else put(M.flat.from + 2.75, ['home', 'coffee'], 5); if (M.bricks) put(M.bricks - 0.26, ['home'], 7); if (M.cat) put(from(S.cast.cat.at, 1, M.cat, 0.75), ['cat'], 6); put(M.flat.to - 0.25, ['home', 'rush'], 4); put(M.flat.to + 0.5, Object.values(S.cast).some(o => o.kind === 'gull') ? ['gulls', 'wind'] : ['wind', 'bridge'], 4); }
  { const up = Object.values(S.cast).filter(o => o.kind === 'pigeon' && !o.n && o.leave).map(o => o.leave.t).sort((a, b) => a - b); if (up.length) { put(up[0] + 0.08, ['pigeons'], 3); put(up.at(-1) + 0.45, ['wings', 'wind', 'calls'], 4); } } // they go up before us
  if (M.hover) { put(M.hover.from + 0.05, ['gulls'], 9); put(M.hover.to - 0.03, ['wind'], 5); } // beside the gull everything holds its breath
  if (M.bridge) { put(M.bridge[0] - 0.5, ['horns'], 3); const noon = M.hours?.(11.2); if (noon) put(M.bridge[0] + 0.15, ['gulls', 'horns'], 3); put(M.bridge[0] + (noon ? 1.1 : 0.7), ['bridge'], 4); put(M.bridge[1] + 0.35, ['bridge', 'wind'], 4); }
  if (M.panes?.length) { put(M.evening[0] + 0.55, ['evenings', 'wings'], 6); for (const p of M.panes) { put(p.t - 0.3, ['evenings'], 6); put(p.t + 0.5, ['evenings', 'wings'], 6); } /* before each window the wings hold their breath */ put(M.panes.at(-1).t + 0.55, ['street', 'calls'], 5); put(M.panes.at(-1).t + 1.15, ['street'], 5); put(M.evening[1] + 1.35, ['calls', 'flock'], 4); } else if (M.roost) { const h = S.cast.homeward, on = (M.bridge?.[1] ?? 0) + 1.2; if (h) put(max(h.from, on - 1.2) + 1.4, ['wings', 'wind'], 4); put(max(M.roost - 5, S.cast.stream ? 0 : (S.cast.convoy?.from ?? 0) + 0.4, on), ['calls', 'flock'], 4); } // straight home from the bridge
  if (M.roost) put(M.roost + 0.75, ['close', 'calls'], 5);
  return L.sort((a, b) => a[0] - b[0]);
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
      // the lid: from its first movement on everything fades, and when it is shut there is nothing left
      const a = S.M.lidFrom, b = S.M.lid; for (const s of ['L', 'R']) { const y = sum[s]; for (let i = 0; i < 240; i++) y[i] *= i / 240; if (a && b) for (let i = round(a * RATE); i < y.length; i++) { const u = (i / RATE - a) / (b - a); y[i] *= u >= 1 ? 0 : (1 - soft(u)) ** 1.5; } else for (let i = 0; i < 2400; i++) y[y.length - 1 - i] *= i / 2400; }
      const heard = {}; let gain = 0, braked = 0; for (let k = 0; k < 2; k++) { const l = loudness(sum); if (l < -100) break; const g = LOUD - l, k1 = dB(g); gain += g; for (const s of ['L', 'R']) { const y = sum[s]; for (let i = 0; i < y.length; i++) y[i] *= k1; } braked = min(braked, brake(sum, TOP - 0.1)); if (Math.abs(LOUD - loudness(sum)) < 0.15) break; }
      for (const [name, c] of share) heard[name] = all.get(name).C.map((v, i) => max(-120, v + toDb(c[min(m - 1, round((i + 0.5) * 0.1 * RATE / STEP))]) + gain)); // what of each layer is left in the end, in LUFS over 0.4 s, ten times a second
      return { ...sum, braked, gain, leads: L, heard, parts: names.filter(k => share.has(k)).map(name => ({ name, ...all.get(name).X, c: share.get(name), g: dB(gain) })) }; // parts: each layer from sample `at` on, times its curve c, times g
    },
  };
}
export { mix, clamp, ramp, lufs };
