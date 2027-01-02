// Where the fog of a film comes from and how it streams through the Golden Gate (film.js). Worked out once, when a film gets ready, from the shape of the ground; the shade of the hills once more whenever the sun has moved.
// The layer is taken for water that runs through a bed: where hills stand in its way it goes round them and runs faster, close to the shore it drags. From that follow two things for every place: how fast the air goes there, and where it was some time ago.
// A head of fog looks up its shape at the place where it was. So it is stretched along a shore, bends round a cliff and is drawn out behind it, and as the stream stays the same, all of it moves on without anything being faded over.
export const MAP = { x: -9200, z: -5400, cell: 24, w: 512, h: 448 }; // x, z: where its north-western corner lies for the Golden Gate
const { cell: CELL, w: W, h: H } = MAP, S = 2, w = W / S, h = H / S, C = CELL * S, TOP = 96, { max, min, hypot } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
export const LONG = 64, SHORT = 14, SPEED = 10.5; // seconds: how long the large heads and the small ones have been under way; metres a second in the middle of the strait

// Smoothed n times along both ways.
function blur(a, w, h, n = 1) { const b = new Float32Array(a.length); for (let k = 0; k < n; k++) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[y * w + max(x - 1, 0)] + 2 * a[i] + a[y * w + min(x + 1, w - 1)]) / 4; } for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[max(y - 1, 0) * w + x] + 2 * b[i] + b[min(y + 1, h - 1) * w + x]) / 4; } } return a; }
const sampler = (a, w, h, n = 1) => (x, y, k = 0) => { x = clamp(x, 0, w - 1.001); y = clamp(y, 0, h - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, o = (j * w + i) * n + k; return (a[o] * (1 - u) + a[o + n] * u) * (1 - v) + (a[o + w * n] * (1 - u) + a[o + w * n + n] * u) * v; };

// groundAt(x, z) in metres; way(x, z): metres behind the open ocean (fog.bin). -> { base: speed x, speed z, ground, way; past: how far back the air was LONG ago (x, z) and SHORT ago (x, z) }, four numbers for every place of MAP
export function stream(groundAt, way, X0 = MAP.x, Z0 = MAP.z) {
  const G = new Float32Array(W * H), K = new Float32Array(w * h), P = new Float32Array(w * h), U = new Float32Array(w * h), V = new Float32Array(w * h);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const g = groundAt(X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL); G[j * W + i] = Number.isFinite(g) ? g : 0; }
  const low = blur(Float32Array.from({ length: w * h }, (_, o) => { const i = o % w * S, j = (o / w | 0) * S; return (G[j * W + i] + G[j * W + i + 1] + G[(j + 1) * W + i] + G[(j + 1) * W + i + 1]) / 4; }), w, h, 2); for (let o = 0; o < w * h; o++) K[o] = max(TOP - low[o], 1.2);
  // The height of the water's table that drives it: 1 in the west, 0 in the east.
  for (let o = 0; o < w * h; o++) P[o] = 1 - (o % w) / (w - 1); const link = (a, b) => 2 * K[a] * K[b] / (K[a] + K[b]), E = new Float32Array(w * h), N = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i; if (i < w - 1) E[o] = link(o, o + 1); if (j < h - 1) N[o] = link(o, o + w); }
  for (let k = 0; k < 420; k++) for (let c = 0; c < 2; c++) for (let j = 0; j < h; j++) for (let i = 1 + (j + c & 1); i < w - 1; i += 2) { const o = j * w + i, e = E[o], q = E[o - 1], s = N[o], n = j ? N[o - w] : 0, t = e + q + s + n; P[o] += 1.93 * ((e * P[o + 1] + q * P[o - 1] + (s ? s * P[o + w] : 0) + (n ? n * P[o - w] : 0)) / t - P[o]); }
  const open = blur(Float32Array.from(K), w, h, 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = j * w + i, a = max(i - 1, 0), b = min(i + 1, w - 1), c = max(j - 1, 0), d = min(j + 1, h - 1), drag = 0.35 + 0.65 * soft(0.25, 0.95, open[o] / TOP); U[o] = (P[j * w + a] - P[j * w + b]) / (b - a) * drag; V[o] = (P[c * w + i] - P[d * w + i]) / (d - c) * drag; }
  blur(U, w, h, 2); blur(V, w, h, 2); const u = sampler(U, w, h), v = sampler(V, w, h), at = (x, z) => [(x - X0) / C - 0.5, (z - Z0) / C - 0.5], gate = X0 < -6400 && X0 + W * CELL > -5400 && Z0 < -2400 && Z0 + H * CELL > -1400, sea = gate ? [] : Array.from(K.keys()).filter(o => K[o] > TOP - 3), k = gate ? SPEED / hypot(u(...at(-5900, -1950)), v(...at(-5900, -1950))) : 0.7 * SPEED * max(sea.length, 1) / max(sea.reduce((s, o) => s + hypot(U[o], V[o]), 0), 1e-9); /* over the open sea it goes more slowly than in the narrows */ for (let o = 0; o < w * h; o++) { const x = U[o] * k, z = V[o] * k, l = hypot(x, z), m = 15 * Math.tanh(l / 15) / max(l, 1e-6); U[o] = x * m; V[o] = z * m; }
  const base = new Float32Array(W * H * 4), past = new Float32Array(W * H * 4), D = new Float32Array(w * h * 4), step = 2;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let x = i, y = j; const o = (j * w + i) * 4; for (let t = 0; t < LONG; t += step) { if (t === SHORT) { D[o + 2] = (x - i) * C; D[o + 3] = (y - j) * C; } const f = step / C, mx = x - u(x, y) * f / 2, my = y - v(x, y) * f / 2, a = u(mx, my), b = v(mx, my); x -= a * f; y -= b * f; } D[o] = (x - i) * C; D[o + 1] = (y - j) * C; }
  const d = sampler(D, w, h, 4); let wide = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) wide[j * w + i] = way(X0 + (i + 0.5) * C, Z0 + (j + 0.5) * C); wide = sampler(blur(wide, w, h, 3), w, h);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, x = (i + 0.5) / S - 0.5, y = (j + 0.5) / S - 0.5; base[o] = u(x, y); base[o + 1] = v(x, y); base[o + 2] = G[j * W + i]; base[o + 3] = wide(x, y); for (let q = 0; q < 4; q++) past[o + q] = d(x, y, q); }
  return { base, past };
}
// How high one has to be at a place to see the sun over the hills, and over how many metres its disc, half a degree wide, comes out. L: the way to the sun.
export function hills(base, L) {
  const out = new Float32Array(W * H * 4), f = hypot(L.x, L.z), dx = L.x / f, dz = L.z / f, up = L.y / f, step = 1.5, most = Math.min(260, Math.ceil(300 / max(up, 0.02) / (CELL * step)));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let high = -99, far = 0; for (let k = 2; k < most; k++) { const x = i + dx * k * step + 0.5 | 0, z = j + dz * k * step + 0.5 | 0; if (x < 0 || z < 0 || x >= W || z >= H) break; const y = base[(z * W + x) * 4 + 2] - k * step * CELL * up; if (y > high) { high = y; far = k * step * CELL; } } const o = (j * W + i) * 4; out[o] = high; out[o + 1] = max(far * 0.0094, 2); }
  return out;
}
