// Three pieces of ground of the Savanna that repeat without a seam, drawn by chance numbers when somebody comes near: trodden earth with clods, pebbles and old hoof prints; grass as it lies and stands seen from above; litter under the trees (bark, needles, sickle leaves of the gum, cones).
// Every texel: slope to the east, slope to the south, height, tone. Runs in the field's helper (field.worker.js) and in Node. look.js lays each of them three times over itself, turned, so that nobody finds the repeat.
const { PI, abs, cos, exp, floor, hypot, max, min, round, sin, sqrt } = Math;
export const N = 2048, TILES = [{ name: 'earth', size: 3.6, deep: 0.050, steep: 1.8 }, { name: 'grass', size: 2.4, deep: 0.045, steep: 2.8 }, { name: 'litter', size: 2.8, deep: 0.050, steep: 2.2 }]; // size: metres of the piece, deep: metres between height 0 and 1, steep: slope at the ends of its scale
const dice = seed => { let h = Math.imul(seed + 17, 374761393) | 0; return () => { h = Math.imul(h ^ h >>> 15, 2246822519) + 0x9e3779b9 | 0; const t = Math.imul(h ^ h >>> 13, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Smooth chance numbers from -1 to 1 with `cells` waves over the piece, added to H with the weight a (or multiplied by a mask).
function waves(n, H, cells, a, seed, mask = null) {
  const R = dice(seed), G = new Float32Array(cells * cells); for (let i = 0; i < G.length; i++) G[i] = R() * 2 - 1;
  const I = new Int32Array(n * 4), W = new Float32Array(n * 4); for (let x = 0; x < n; x++) { const u = x / n * cells, i = floor(u), f = u - i, f2 = f * f, f3 = f2 * f; for (let k = 0; k < 4; k++) I[x * 4 + k] = (i + k - 1 + cells) % cells; W[x * 4] = (1 - 3 * f + 3 * f2 - f3) / 6; W[x * 4 + 1] = (4 - 6 * f2 + 3 * f3) / 6; W[x * 4 + 2] = (1 + 3 * f + 3 * f2 - 3 * f3) / 6; W[x * 4 + 3] = f3 / 6; }
  const T = new Float32Array(cells * n); for (let j = 0; j < cells; j++) for (let x = 0; x < n; x++) { const q = x * 4, o = j * cells; T[j * n + x] = G[o + I[q]] * W[q] + G[o + I[q + 1]] * W[q + 1] + G[o + I[q + 2]] * W[q + 2] + G[o + I[q + 3]] * W[q + 3]; }
  const k = a * 2.1; for (let y = 0; y < n; y++) { const q = y * 4, a0 = I[q] * n, a1 = I[q + 1] * n, a2 = I[q + 2] * n, a3 = I[q + 3] * n, w0 = W[q] * k, w1 = W[q + 1] * k, w2 = W[q + 2] * k, w3 = W[q + 3] * k, o = y * n; if (mask) for (let x = 0; x < n; x++) H[o + x] += (T[a0 + x] * w0 + T[a1 + x] * w1 + T[a2 + x] * w2 + T[a3 + x] * w3) * mask[o + x]; else for (let x = 0; x < n; x++) H[o + x] += T[a0 + x] * w0 + T[a1 + x] * w1 + T[a2 + x] * w2 + T[a3 + x] * w3; }
  return H;
}
// The same field without what is finer than r texels (two passes of a running mean).
function blur(n, H, r) {
  const k = 2 * r + 1, A = new Float32Array(n * n), B = new Float32Array(n * n), m = n - 1;
  const rows = (S, D) => { for (let y = 0; y < n; y++) { const o = y * n; let s = 0; for (let x = -r; x <= r; x++) s += S[o + (x & m)]; for (let x = 0; x < n; x++) { D[o + x] = s / k; s += S[o + (x + r + 1 & m)] - S[o + (x - r & m)]; } } };
  const cols = (S, D) => { const s = new Float32Array(n); for (let y = -r; y <= r; y++) { const o = (y & m) * n; for (let x = 0; x < n; x++) s[x] += S[o + x]; } for (let y = 0; y < n; y++) { const o = y * n, p = (y + r + 1 & m) * n, q = (y - r & m) * n; for (let x = 0; x < n; x++) { D[o + x] = s[x] / k; s[x] += S[p + x] - S[q + x]; } } };
  rows(H, A); cols(A, B); rows(B, A); cols(A, B); return B;
}
// Calls f(texel, u, v) for every texel within r texels of a place, u and v measured in the axes of a thing turned by `turn`, in texels.
const over = (n, x, y, r, turn, f) => { const c = cos(turn), s = sin(turn), m = n - 1, R = Math.ceil(r), X = round(x), Y = round(y), fx = x - X, fy = y - Y; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const dx = i - fx, dy = j - fy; f((Y + j & m) * n + (X + i & m), dx * c + dy * s, dy * c - dx * s); } };

// A stalk or a twig that lies on what is there already: bends a little, rests on the highest spot it crosses. p: metres of width, length, thickness; lift: how far its tip stands up.
function strip(n, e, H, T, R, x, y, turn, wide, long, thick, tone, bow, { lift = 0, taper = 0.6, rest = 1 } = {}) {
  const L = long / e, w = max(0.9, wide / e / 2), S = Math.ceil(L), m = n - 1, c = cos(turn), s = sin(turn), b = bow * L, P = []; let top = -1e9, sum = 0;
  for (let i = 0; i <= S; i++) { const t = i / S, q = (t - 0.5) * L, d = b * (1 - 4 * (t - 0.5) ** 2), px = x + q * c - d * s, py = y + q * s + d * c; P.push(px, py); const h = H[(round(py) & m) * n + (round(px) & m)]; top = max(top, h); sum += h; }
  const mean = sum / (S + 1), at = mean + (top - mean) * 0.45 * rest;
  for (let i = 0; i <= S; i++) { const t = i / S, px = P[i * 2], py = P[i * 2 + 1], ww = w * (1 - taper * t * t), z = at + lift * t * t, k = Math.ceil(ww + 0.5), X = round(px), Y = round(py); for (let v = -k; v <= k; v++) for (let u = -k; u <= k; u++) { const dx = X + u - px, dy = Y + v - py, d = abs(dy * c - dx * s); if (d > ww + 0.5) continue; const o = (Y + v & m) * n + (X + u & m), f = d / (ww + 0.5), h = z + thick * sqrt(max(0, 1 - f * f)); if (h > H[o]) { H[o] = h; T[o] = tone * (0.9 + 0.1 * (1 - f)); } } }
}

// The print of a cloven hoof, 0 to 1: two halves side by side, blunt and broad behind, drawn together in front. u: along it, -1 the heel, 1 the tips; v: across, -1 to 1. soft_: how far its edges have crumbled. look.js has the same for the fresh ones.
export const hoof = (u, v, soft_) => { const a = abs(v), q = (u + 0.1) / 1.1, w = 0.98 * sqrt(max(0, 1 - q * q)) * (1 - 0.26 * max(0, u)), g = 0.06 + 0.055 * (u + 1); return abs(u) > 1.3 ? 0 : soft(-soft_, soft_, min(w - a, (a - g) * 1.1)) * (1 - 0.35 * soft(0.25, 0, a)); };

// ---- trodden earth. Tone: 0 to 0.2 dark crumbs, 0.2 to 0.72 the soil from damp to dusty, above it straw.
function earth(n, e) {
  const R = dice(3), H = new Float32Array(n * n), T = new Float32Array(n * n).fill(0.5), loose = new Float32Array(n * n), m = n - 1, A = n * e * n * e, at = (x, y) => H[(y & m) * n + (x & m)];
  waves(n, loose, 5, 0.5, 41); waves(n, loose, 12, 0.4, 42); waves(n, loose, 31, 0.3, 43); for (let i = 0; i < loose.length; i++) loose[i] = soft(-0.12, 0.40, loose[i]);
  waves(n, H, 3, 0.006, 1); waves(n, H, 7, 0.005, 2); waves(n, H, 15, 0.0036, 3);
  // weeks of hooves: pits without a shape any more, one over the other, each with a low rim
  const pit = (x, y, a, k, f, d, edge, s1, s2) => over(n, x, y, k * 1.9, a, (o, u, v) => { const t = Math.atan2(v, u), r = hypot(u / k, v / k / f) / (1 + 0.16 * sin(2 * t + s1) + 0.11 * sin(3 * t + s2) + 0.05 * sin(7 * t + s1 * 3)), s = 1 - soft(1 - edge, 1 + edge * 0.6, r), q = (r - 1.12) / 0.26; H[o] += -d * s * (1 - 0.3 * u / k) + d * 0.42 * exp(-q * q) * (0.7 + 0.5 * sin(t + s2)) * soft(1.9, 1.5, r); });
  for (let i = 0; i < 26 * A; i++) pit(R() * n, R() * n, R() * 2 * PI, (0.035 + 0.060 * R()) / e, 0.66 + 0.3 * R(), 0.003 + 0.0085 * R() * R(), 0.25 + 0.4 * R(), R() * 6.3, R() * 6.3);
  waves(n, H, 33, 0.0021, 4); waves(n, H, 67, 0.0015, 5);
  for (let i = 0; i < 1.6 * A; i++) { const x = R() * n, y = R() * n, a = R() * 2 * PI, l = 0.105 + 0.10 * R(), k = l / 2 / e, w = k * (0.72 + 0.1 * R()), d = 0.004 + 0.007 * R(), old = 0.16 + 0.24 * R(), f1 = R() * 6.3, base = at(x | 0, y | 0); over(n, x, y, k * 1.6, a, (o, u, v) => { const t = Math.atan2(v, u), j = 1 + 0.05 * sin(5 * t + f1) + 0.04 * sin(9 * t - f1), U = u / k * j, V = v / w * j, s = hoof(U, V, old), r = hypot(U, V), q = (r - 1.12) / 0.2, c = soft(1.5, 1.2, abs(U)); H[o] += (base - H[o]) * s * 0.4 - d * s * (0.75 + 0.35 * U) + d * 0.35 * exp(-q * q) * soft(1.55, 1.3, r) * c; }); }
  const firm = new Float32Array(n * n); for (let i = 0; i < firm.length; i++) firm[i] = 0.45 + 0.75 * loose[i];
  waves(n, H, 131, 0.0011, 6, firm); waves(n, H, 263, 0.00075, 7, firm); waves(n, H, 541, 0.00052, 8, firm); waves(n, H, 1021, 0.00030, 9, firm);
  const low0 = blur(n, H, round(0.03 / e));
  // crumbs of every size, from a grain to a fist: the larger, the fewer; they gather where the earth is loose and in the pits
  for (let i = 0; i < 7800 * A; i++) {
    const x = R() * n, y = R() * n, o0 = (y | 0) * n + (x | 0), k = R(), hole = clamp((low0[o0] - H[o0]) / 0.003, -0.5, 1); if (k > 0.14 + 0.80 * loose[o0] + 0.25 * hole) continue; const big = R() ** -0.47, r0 = 0.00125 * big; if (r0 > 0.019) continue; const r = r0 / e, a = R() * 2 * PI, f = 0.62 + 0.38 * R(), h = r0 * (0.65 + 0.6 * R()), base = H[o0] - h * 0.30, t = 0.5 + 0.15 * (R() - 0.45), t1 = R() * 2 * PI, t2 = 0.35 * (R() - 0.5), F = r0 > 0.0035 ? Array.from({ length: 5 }, (_, j) => [t1 + j * 1.257 + R() * 0.9, 0.70 + 0.30 * R()]) : null;
    over(n, x, y, r + 0.5, a, (o, u, v) => { const U = u / r, V = v / r / f; let d = hypot(U, V); if (F) for (const [b, s] of F) d = max(d, (U * cos(b) + V * sin(b)) / s); if (d >= 1.05) return; const z = base + h * min(1, max(0, 1 - d * d) * (F ? 1.9 : 1)) * (1 + t2 * U); if (z > H[o]) { H[o] = z; T[o] = t; } });
  }
  // pebbles, far fewer: grey, tan and nearly black
  for (let i = 0; i < 90 * A; i++) { const k = R(), r = (k > 0.985 ? 0.010 + 0.008 * R() : k > 0.82 ? 0.005 + 0.005 * R() : 0.002 + 0.003 * R()) / e, x = R() * n, y = R() * n, a = R() * 2 * PI, f = 0.62 + 0.36 * R(), h = r * e * (0.5 + 0.35 * R()), b = at(x | 0, y | 0) - h * 0.45, c = R(), t = c < 0.2 ? 0.27 : c < 0.75 ? 0.40 + 0.14 * R() : 0.62 + 0.07 * R(); over(n, x, y, r + 1, a, (o, u, v) => { const U = u / r, V = v / r / f, d = U * U + V * V; if (d >= 1) return; const z = b + h * sqrt(1 - d); if (z > H[o]) { H[o] = z; T[o] = t; } }); }
  // tone: dust lies pale in the hollows, what stands out is trodden darker; damp spots, dark crumbs of dung and bark
  const low = blur(n, H, round(0.010 / e)), wide = blur(n, H, round(0.05 / e)), tone = new Float32Array(n * n); waves(n, tone, 7, 0.5, 51); waves(n, tone, 23, 0.45, 52); waves(n, tone, 83, 0.35, 53); waves(n, tone, 307, 0.3, 54); waves(n, tone, 1023, 0.45, 55);
  for (let i = 0; i < T.length; i++) { const c = clamp((H[i] - low[i]) / 0.0028, -1, 1), g = clamp((H[i] - wide[i]) / 0.008, -1, 1); T[i] = clamp(T[i] + 0.075 * tone[i] - 0.05 * loose[i] + 0.06 * (c < 0 ? c * 1.2 : c * 0.5) - 0.045 * g, 0.2, 0.72); }
  const bits = new Float32Array(n * n); waves(n, bits, 9, 0.6, 61); waves(n, bits, 26, 0.5, 62);
  for (let i = 0; i < 420 * A; i++) { const x = R() * n, y = R() * n; if (R() > 0.15 + 0.9 * soft(-0.1, 0.6, bits[(y | 0) * n + (x | 0)])) continue; const r = (0.0014 + 0.0045 * R() * R()) / e, a = R() * 2 * PI, h = r * e * 0.7, b = at(x | 0, y | 0) - h * 0.1, t = 0.06 + 0.12 * R(), f = 0.35 + 0.6 * R(); over(n, x, y, r + 1, a, (o, u, v) => { const d = (u / r) ** 2 + (v / r / f) ** 2; if (d < 1) { const z = b + h * sqrt(1 - d); if (z > H[o]) { H[o] = z; T[o] = t; } } }); }
  for (let i = 0; i < 260 * A; i++) { const x = R() * n, y = R() * n, q = soft(-0.05, 0.7, -bits[(y | 0) * n + (x | 0)]); if (R() > 0.06 + 0.7 * q * q) continue; strip(n, e, H, T, R, x, y, R() * 2 * PI, 0.0018 + 0.0016 * R(), 0.012 + 0.085 * R() ** 2.4, 0.0010 + 0.0008 * R(), R() < 0.25 ? 0.14 : 0.74 + 0.20 * R(), 0.16 * (R() - 0.5)); }
  return [H, T];
}

// ---- grass from above. Tone: 0 the dark between the stalks, up to 1 the palest stalk; what colour that is, green or dry, look.js decides.
function grass(n, e) {
  const R = dice(5), H = new Float32Array(n * n), T = new Float32Array(n * n).fill(0.12), A = n * e * n * e, m = n - 1; waves(n, H, 5, 0.005, 1); waves(n, H, 13, 0.0045, 2); waves(n, H, 41, 0.0026, 3); waves(n, H, 127, 0.0013, 4); waves(n, H, 401, 0.0007, 5); waves(n, T, 90, 0.05, 6); waves(n, T, 500, 0.06, 7);
  const thick = new Float32Array(n * n), comb = new Float32Array(n * n); waves(n, thick, 6, 0.5, 11); waves(n, thick, 17, 0.5, 12); waves(n, comb, 4, 1.4, 13); waves(n, comb, 9, 0.9, 14); const on = (F, x, y) => F[(y & m) * n + (x & m)];
  // what has died and been trodden flat, grey below, paler above; feet and wind have combed it, now this way, now that
  for (let i = 0; i < 4200 * A; i++) { const x = R() * n, y = R() * n, k = i / (4200 * A), a = on(comb, x | 0, y | 0) * 2.2 + (R() + R() + R() - 1.5) * 1.5; strip(n, e, H, T, R, x, y, a, 0.0024 + 0.0024 * R(), 0.025 + 0.11 * R() * R(), 0.0013, 0.14 + 0.16 * k + 0.30 * R() * R() * (0.4 + k), 0.20 * (R() - 0.5), { rest: 0.7 }); }
  // tufts: blades rise from a heart as wide as a coin and fall over, most to one side; the inner ones are seen short
  for (let i = 0; i < 330 * A; i++) { const x = R() * n, y = R() * n, q = on(thick, x | 0, y | 0); if (R() > 0.45 + 0.9 * q) continue; const big = 0.5 + 0.7 * R() + 0.3 * q, k = floor(9 + 15 * R()), lean = on(comb, x | 0, y | 0) * 2.2 + (R() - 0.5) * 2, t0 = 0.36 + 0.22 * R(), heart = (0.006 + 0.022 * R()) / e; for (let j = 0; j < k; j++) { const a = lean + (R() + R() - 1) * 2.6, up = R(), L = (0.020 + 0.058 * up) * big, b = R() * 2 * PI, r = heart * sqrt(R()), d = L / e * 0.5; strip(n, e, H, T, R, x + cos(b) * r + cos(a) * d, y + sin(b) * r + sin(a) * d, a, 0.0024 + 0.0024 * R(), L, 0.0015, clamp(t0 + 0.45 * (R() - 0.40), 0.18, 1), 0.24 * (R() - 0.5), { lift: 0.003 + 0.010 * (1 - up), taper: 0.7 }); } }
  for (let i = 0; i < 90 * A; i++) strip(n, e, H, T, R, R() * n, R() * n, R() * 2 * PI, 0.0018 + 0.0014 * R(), 0.05 + 0.14 * R(), 0.0014, 0.66 + 0.30 * R(), 0.16 * (R() - 0.5), { lift: 0.006 * R() }); // single long stalks over it all
  return [H, T];
}

// ---- under the trees. Tone: dark duff, needles, bark, leaves paler.
function litter(n, e) {
  const R = dice(7), H = new Float32Array(n * n), T = new Float32Array(n * n).fill(0.14), A = n * e * n * e, m = n - 1; waves(n, H, 4, 0.008, 1); waves(n, H, 11, 0.006, 2); waves(n, H, 31, 0.0032, 3); waves(n, H, 97, 0.0020, 4); waves(n, H, 331, 0.0012, 5); waves(n, T, 21, 0.04, 6); waves(n, T, 210, 0.07, 7); waves(n, T, 690, 0.06, 8);
  for (let i = 0; i < 5200 * A; i++) strip(n, e, H, T, R, R() * n, R() * n, R() * 2 * PI, 0.0011 + 0.0011 * R(), 0.012 + 0.030 * R(), 0.0009, 0.12 + 0.30 * R() * R() + (R() < 0.08 ? 0.3 : 0), 0.25 * (R() - 0.5)); // needles and shreds
  // chips and scales of bark: pieces with crooked ends, grain along them
  for (let i = 0; i < 300 * A; i++) { const l = 0.008 + 0.055 * R() ** 2.2, w = l * (0.18 + 0.4 * R()), a = R() * 2 * PI, x = R() * n, y = R() * n, t = 0.22 + 0.40 * R(), h = 0.0015 + 0.004 * R(), tx = 0.35 * (R() - 0.5), ty = 0.5 * (R() - 0.5), s1 = R(), s2 = R(), L = l / e / 2, W = w / e / 2; let b = -1e9; over(n, x, y, min(L, 6), a, o => { b = max(b, H[o]); }); b = b * 0.5 + H[(y & m) * n + (x & m)] * 0.5; over(n, x, y, L + 1, a, (o, u, v) => { const U = u / L, V = v / W; if (abs(U) > 1 - 0.16 * abs(sin(V * 5 + s1 * 9)) || abs(V) > 1 - 0.3 * abs(sin(U * 3.1 + s2 * 7))) return; const z = b + h * (1 - 0.3 * V * V) + u * e * tx + v * e * ty + 0.0004 * sin(V * 11 + s1 * 20); if (z > H[o]) { H[o] = z; T[o] = clamp(t + 0.10 * sin(V * 13 + s2 * 20) * (0.4 + 0.6 * s1), 0, 1); } }); }
  // leaves of the blue gum: sickles a hand long, tan, grey and reddish, a rib along the middle
  const drift = new Float32Array(n * n); waves(n, drift, 4, 0.6, 21); waves(n, drift, 11, 0.5, 22);
  for (let i = 0; i < 95 * A; i++) { const l = 0.05 + 0.09 * R(), w = 0.0065 + 0.0065 * R(), a = R() * 2 * PI, x = R() * n, y = R() * n, t = 0.30 + 0.62 * R() ** 1.4; if (R() > 0.08 + 1.1 * soft(-0.2, 0.75, drift[(y & m) * n + (x & m)])) continue; const bow = 0.30 * (R() - 0.5), curl = 0.006 + 0.012 * R(), L = l / e / 2, W = w / e, tilt = 0.5 * (R() - 0.5); let b = -1e9; over(n, x, y, 5, a, o => { b = max(b, H[o]); }); over(n, x, y, L + 2, a, (o, u, v) => { const U = u / L; if (abs(U) >= 1) return; const c = v - bow * L * (1 - U * U), ww = W * (1 - U * U) ** 0.75 * (1 - 0.35 * U), V = c / ww; if (abs(V) >= 1) return; const z = b + 0.002 + curl * U * U * 0.6 + 0.0025 * V * V + v * e * tilt; if (z > H[o]) { H[o] = z; T[o] = clamp(t * (abs(V) < 0.10 ? 1.1 : 1) + 0.05 * sin(u * 0.9 + V * 3), 0, 1); } }); }
  for (let i = 0; i < 9 * A; i++) { const r = (0.011 + 0.006 * R()) / e, x = R() * n, y = R() * n, a = R() * 9, b = H[(y | 0) * n + (x | 0)]; over(n, x, y, r, a, (o, u, v) => { const d = hypot(u, v) / r; if (d >= 1) return; const g = abs(sin(Math.atan2(v, u) * 3.5 + d * 4)), z = b + r * e * 1.3 * sqrt(1 - d * d) - 0.0022 * (1 - soft(0.1, 0.45, g)); if (z > H[o]) { H[o] = z; T[o] = 0.16 + 0.16 * g; } }); } // cones of the cypress
  for (let i = 0; i < 30 * A; i++) strip(n, e, H, T, R, R() * n, R() * n, R() * 2 * PI, 0.003 + 0.006 * R(), 0.06 + 0.25 * R(), 0.004 + 0.004 * R(), 0.25 + 0.3 * R(), 0.14 * (R() - 0.5), { taper: 0.5 });
  return [H, T];
}
const MAKE = { earth, grass, litter };

// One piece as it goes to the graphics card: n x n texels of four bytes.
export function tile(k, n = N) {
  const { name, size, deep, steep } = TILES[k], e = size / n, [H, T] = MAKE[name](n, e), out = new Uint8Array(n * n * 4), m = n - 1, near = blur(n, H, max(1, round(0.004 / e))), far = blur(n, H, max(2, round(0.016 / e))), q = 127 / steep / (2 * e); let mean = 0; for (let i = 0; i < H.length; i++) mean += H[i]; mean /= H.length;
  for (let y = 0; y < n; y++) { const o = y * n, a = (y - 1 & m) * n, b = (y + 1 & m) * n; for (let x = 0; x < n; x++) { const i = o + x, dx = (H[o + (x + 1 & m)] - H[o + (x - 1 & m)]) * q, dy = (H[b + x] - H[a + x]) * q, hole = clamp((near[i] - H[i]) / 0.0022, 0, 1) * 0.35 + clamp((far[i] - H[i]) / 0.006, 0, 1) * 0.45; out[i * 4] = clamp(round(dx) + 128, 1, 255); out[i * 4 + 1] = clamp(round(dy) + 128, 1, 255); out[i * 4 + 2] = clamp(round(((H[i] - mean) / deep + 0.5) * 255), 0, 255); out[i * 4 + 3] = clamp(round(T[i] * (name === 'earth' ? 1 - 0.28 * hole : 1 - 0.55 * hole) * 255), 0, 255); } }
  return out;
}
