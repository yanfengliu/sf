// How loud something is and how high its peaks go, by the rules of the broadcasters (ITU-R BS.1770), the brake that keeps the peaks below a line, and WAV files.
import fs from 'node:fs'; import { RATE, clamp, points, STEP, faint, still } from './dsp.mjs';
const { max, min, abs, log10, exp, sin, cos, PI, ceil, round } = Math, SILENCE = -120;

// The ear's weighting: a shelf for the head and a slope for the bass, coefficients of the standard for 48 kHz
const K1 = [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], K2 = [1, -2, 1, -1.99004745483398, 0.99007225036621];
function weigh(x) {
  const n = x.length, y = new Float32Array(n), [p0, p1, p2, p3, p4] = K1, [, q1, q2, q3, q4] = K2; let a = 0, b = 0, c = 0, d = 0; for (let i = 0; i < n;) { const e = min(n, i + 256); if (faint(a, b) && faint(c, d)) { a = b = c = d = 0; if (still(x, i, e)) { i = e; continue; } }
    for (; i < e; i++) { const v = x[i], u = p0 * v + a; a = p1 * v - p3 * u + b; b = p2 * v - p4 * u; const w = u + c; c = q1 * u - q3 * w + d; d = q2 * u - q4 * w; y[i] = w; } } return y;
}
// Power of both sides together, summed up in pieces of `piece` seconds
export function powers({ L, R }, piece = 0.1) { const n = round(piece * RATE), m = Math.floor(L.length / n), P = new Float64Array(m), l = weigh(L), r = weigh(R); for (let k = 0; k < m; k++) { let s = 0; for (let i = k * n; i < (k + 1) * n; i++) s += l[i] * l[i] + r[i] * r[i]; P[k] = s / n; } return P; }
export const lufs = p => p > 0 ? max(SILENCE, -0.691 + 10 * log10(p)) : SILENCE;
// The whole piece: windows of 400 ms, those below -70 and those 10 below the mean do not count
export function loudness(S, P = powers(S)) { const W = []; for (let i = 0; i + 4 <= P.length; i++) W.push((P[i] + P[i + 1] + P[i + 2] + P[i + 3]) / 4); const mean = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0, A = W.filter(p => lufs(p) > -70), g = lufs(mean(A)) - 10; return lufs(mean(A.filter(p => lufs(p) > g))); }
// The course of the loudness: one value every 0.1 s, over windows of `long` seconds (0.4: at the moment, 3: for a while)
export const course = (S, long = 0.4, P = powers(S)) => { const h = long / 0.2; return Array.from(P, (_, i) => { const a = max(0, round(i - h + 0.5)), b = min(P.length, round(i + h + 0.5)); let s = 0; for (let k = a; k < b; k++) s += P[k]; return lufs(s / max(1, b - a)); }); };
// How far the loud and the quiet passages lie apart (EBU Tech 3342)
export function range(S, P = powers(S)) { const W = []; for (let i = 0; i + 30 <= P.length; i += 10) { let s = 0; for (let k = 0; k < 30; k++) s += P[i + k]; W.push(s / 30); } const A = W.filter(p => lufs(p) > -70), g = lufs(A.reduce((a, b) => a + b, 0) / max(1, A.length)) - 20, B = A.map(lufs).filter(v => v > g).sort((a, b) => a - b); return B.length ? B[round(0.95 * (B.length - 1))] - B[round(0.1 * (B.length - 1))] : 0; }

// Peaks between the samples: four times as many, by a filter of 12 points each
const PHASES = [0, 1, 2, 3].map(p => { const h = new Float64Array(12); let s = 0; for (let i = 0; i < 12; i++) { const x = i - 5.5 + 0.5 - p / 4, w = 0.5 + 0.5 * cos(PI * clamp(x / 6.2, -1, 1)); h[i] = (abs(x) < 1e-9 ? 1 : sin(PI * x) / PI / x) * w; s += h[i]; } return h.map(v => v / s); });
// from: below this nobody asks what lies between the samples (between two samples a sound can hardly rise to three times of what they are)
export function truePeaks(x, from = 0.02) { const n = x.length, y = new Float32Array(n); for (let i = 0; i < n; i++) { let m = abs(x[i]); if (m > from) for (let p = 1; p < 4; p++) { const h = PHASES[p]; let s = 0; if (i >= 5 && i + 7 <= n) for (let k = 0, j = i - 5; k < 12; k++, j++) s += x[j] * h[k]; else for (let k = 0; k < 12; k++) { const j = i + k - 5; if (j >= 0 && j < n) s += x[j] * h[k]; } if (s < 0) s = -s; if (s > m) m = s; } y[i] = m; } return y; }
export const truePeak = ({ L, R }) => { let top = 1e-9; for (const x of [L, R]) for (let i = 0; i < x.length; i++) { const v = abs(x[i]); if (v > top) top = v; } const from = top * 0.3; for (const x of [L, R]) { const y = truePeaks(x, from); for (let i = 0; i < y.length; i++) if (y[i] > top) top = y[i]; } return 20 * log10(top); };

// The brake: looks `ahead` ms in front, takes back both sides together before a peak comes and lets go within `back` ms. top: decibels. Gives back how much it took at most.
export function brake({ L, R }, top = -1.5, ahead = 4, back = 120) {
  const n = L.length, T = 10 ** (top / 20), a = truePeaks(L, T * 0.3), b = truePeaks(R, T * 0.3), w = round(ahead / 1000 * RATE), need = new Float32Array(n), q = new Int32Array(n); for (let i = 0; i < n; i++) { const p = max(a[i], b[i]); need[i] = p > T ? T / p : 1; }
  const least = new Float32Array(n); { let h = 0, t = 0; for (let i = 0; i < n + w; i++) { if (i < n) { while (t > h && need[q[t - 1]] >= need[i]) t--; q[t++] = i; } const c = i - w; if (c >= 0) { while (q[h] < c - w) h++; least[c] = need[q[h]]; } } } // the smallest within w samples to both sides
  const g = new Float32Array(n), up = 1 - exp(-1 / (back / 1000 * RATE)); let v = 1; for (let i = 0; i < n; i++) { v = least[i] < v ? least[i] : v + up * (least[i] - v); g[i] = v; }
  let s = 0, most = 1; const box = new Float32Array(n); for (let i = -w; i < n; i++) { s += (i + w < n ? g[i + w] : 1); if (i - 1 >= 0) s -= g[i - 1]; else if (i > -w) s -= 0; if (i >= 0) box[i] = s / min(w + 1, i + w + 1); } for (let i = 0; i < n; i++) { const k = min(box[i], need[i]); if (k < most) most = k; L[i] *= k; R[i] *= k; } return 20 * log10(most);
}

// ---- files
export function writeWav(file, { L, R }, bits = 24) {
  const n = L.length, w = bits / 8, b = Buffer.alloc(44 + n * 2 * w); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2 * w, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(bits === 32 ? 3 : 1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2 * w, 28); b.writeUInt16LE(2 * w, 32); b.writeUInt16LE(bits, 34); b.write('data', 36); b.writeUInt32LE(n * 2 * w, 40);
  let o = 44; const put = bits === 32 ? v => { b.writeFloatLE(v, o); o += 4; } : v => { b.writeIntLE(clamp(round(v * 8388608), -8388608, 8388607), o, 3); o += 3; }; for (let i = 0; i < n; i++) { put(L[i]); put(R[i]); } fs.writeFileSync(file, b); return b.length;
}
export function readWav(file) {
  const b = fs.readFileSync(file); if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') throw new Error(`${file} is not a WAV file`); let p = 12, f = null, d = null; while (p + 8 <= b.length) { const id = b.toString('latin1', p, p + 4), size = b.readUInt32LE(p + 4), q = p + 8; if (id === 'fmt ') f = { kind: b.readUInt16LE(q), sides: b.readUInt16LE(q + 2), rate: b.readUInt32LE(q + 4), bits: b.readUInt16LE(q + 14) }; if (id === 'data') d = [q, min(size, b.length - q)]; p = q + size + size % 2; }
  if (!f || !d) throw new Error(`${file} holds no sound`); const w = f.bits / 8, n = Math.floor(d[1] / w / f.sides), out = Array.from({ length: f.sides }, () => new Float32Array(n)); let o = d[0]; for (let i = 0; i < n; i++) for (let s = 0; s < f.sides; s++, o += w) out[s][i] = f.kind === 3 ? b.readFloatLE(o) : f.bits === 24 ? b.readIntLE(o, 3) / 8388608 : b.readInt16LE(o) / 32768; return { rate: f.rate, L: out[0], R: out[1] ?? out[0] };
}
export { STEP, points, ceil };
