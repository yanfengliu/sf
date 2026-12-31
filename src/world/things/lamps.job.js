// Gets the street lamps ready for ../../engine/lamps.js: where each light hangs, how strong it is, which squares of the map it reaches and where the houses stop it. Runs in a helper (see ../models.js).
import { AROUND, GRID, KELVIN, REACH, WAYS, cellOf, isOld, spread } from '../../engine/lamps.table.js';

// The light of each kind of lamp in the frame of its post (arms along -z, as in assets/furniture): places, manner (see spread()), lumens, colour (see kelvin in engine/lamps.js).
const LED = 0, GLOBE = 1, LANTERN = 2, PENDANT = 3;
export const LIGHTS = {
  light_hyde: { at: [[0, 9.32, -2.67]], as: LED, lm: 9000, tone: 0 }, light_painted: { at: [[0, 8.44, -2.22]], as: LED, lm: 6200, tone: 0 }, light_straight: { at: [[0, 7.69, -1.92]], as: LED, lm: 5600, tone: 0 }, light_lombard: { at: [[0, 8.36, -2.17]], as: LED, lm: 5800, tone: 3 }, lamp_concrete: { at: [[0, 8.61, -2.37]], as: LED, lm: 9500, tone: 0 }, lamp_twin: { at: [[0, 9.80, -2.42], [0, 9.80, 2.42]], as: LED, lm: 11000, tone: 0 }, pole_light: { at: [[0, 7.38, -2.30]], as: LED, lm: 5400, tone: 1 },
  // Along the paths of parks and squares (night/parks.js), in the same acorn: 75 watts of LED. The city's own list has 60 watts of LED or 100 of sodium in most of its acorns.
  lamp_park: { at: [[0, 4.20, 0]], as: GLOBE, lm: 8500, tone: 0 },
  // On the bridges (assets/landmarks/bridges.js): sodium behind amber glass on the Golden Gate, white lamps over and under the roadways of the Bay Bridge.
  bridge_gate: { at: [[0, 9.35, 0]], as: PENDANT, lm: 25000, tone: 2 }, bridge_bay: { at: [[0, 10.32, 0]], as: LED, lm: 15000, tone: 1 }, bridge_low: { at: [[0, 6.2, 0]], as: LED, lm: 7000, tone: 1 }, bridge_east: { at: [[0, 17.5, 0]], as: LED, lm: 24000, tone: 1 }, tower_uplight: { at: [[0, 0, 0]], as: GLOBE, lm: 2500, tone: 2 },
  // At the outer railing of each sidewalk of the Golden Gate Bridge, x and z of the glass itself: 250 watts of sodium, of which the amber glass lets 60 percent out.
  bridge_side: { at: [[0, 6.5, 0]], as: PENDANT, lm: 16000, tone: 2 },
  // a parklet's two strings of nine small bulbs, about 90 lumens each (assets/furniture/cafe.js)
  parklet_roof: { at: [[-1.45, 2.26, 0], [1.45, 2.26, 0]], as: GLOBE, lm: 800, tone: 3 },
  lamp_lantern: { at: [[0, 4.30, 0]], as: LANTERN, lm: 3600, tone: 3 }, lamp_dragon: { at: [[0, 4.97, 0]], as: LANTERN, lm: 3400, tone: 3 }, lamp_acorn: { at: [[0, 4.20, 0]], as: GLOBE, lm: 4400, tone: 0 }, lamp_acorn_bay: { at: [[0, 4.20, 0]], as: GLOBE, lm: 4400, tone: 0 }, lamp_tear: { at: [[0, 7.24, -1.4]], as: PENDANT, lm: 7200, tone: 0 }, lamp_tear2: { at: [[0, 7.24, -1.4], [0, 7.24, 1.4]], as: PENDANT, lm: 7200, tone: 0 }, lamp_bay: { at: [[0, 7.24, -1.4], [0, 7.24, 1.4]], as: PENDANT, lm: 7200, tone: 0 }, lamp_globes: { at: [[0, 9.36, 0], [-0.62, 8.84, 0], [0.62, 8.84, 0]], as: GLOBE, lm: 4600, tone: 3 },
  lamp_lot: { at: [[0, 7.14, -0.48]], as: LED, lm: 13000, tone: 1 }, lamp_lot2: { at: [[0, 7.14, -0.48], [0, 7.14, 0.48]], as: LED, lm: 11000, tone: 1 },
};
// On the freeways (src/world/freeways): a post gives the place of the light itself above the roadway; the masts carry a ring of floodlights 30 m up.
for (const h of [9, 10, 11, 12, 13]) LIGHTS['freeway_' + h] = { at: [[0, h, 0]], as: LED, lm: 17000, tone: 1 }; LIGHTS.freeway_mast = { at: [[0, 0, 0]], as: LED, lm: 160000, tone: 1 };
// On the quays and piers of the northern waterfront (night/wharf.js): the place of the glass itself, by its height. On the high posts it hangs on an arm.
for (const h of [3.7, 4.5, 4.7, 5.1, 5.3]) LIGHTS['quay_' + h] = { at: [[0, h, 0]], as: GLOBE, lm: 4200, tone: 0 }; LIGHTS['quay_7.4'] = { at: [[0, 7.3, 0]], as: LED, lm: 6500, tone: 0 };
const LUX = 5.72 / 33400; // as in engine/sky.js
// Candelas per lumen of each manner: one over its share summed over all directions.
const perLumen = [0, 1, 2, 3].map(cls => { let sum = 0; const A = 48, B = 48; for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) sum += spread(cls, 1 - (i + 0.5) / A * 2, Math.cos((j + 0.5) / B * 2 * Math.PI)); return 1 / (sum * 4 * Math.PI / (A * B)); });

// Lumens on every square metre (red, green, blue in squares of AROUND.cell), spread as far as light finds its way from street to yard and from wall to wall, and the height of the streets (NaN where nobody knows it) -> the bytes of AROUND in the engine.
export function quarter(map, low) {
  const M = AROUND.n, blur = (from, s) => { const R = Math.ceil(s * 2.6), w = Array.from({ length: R * 2 + 1 }, (_, i) => Math.exp(-0.5 * ((i - R) / s) ** 2)), t = w.reduce((a, b) => a + b); let A = from; for (const step of [1, M]) { const o = new Float32Array(A.length); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const at = step === 1 ? i : j; for (let q = -R; q <= R; q++) if (at + q >= 0 && at + q < M) for (let k = 0; k < 3; k++) o[(j * M + i) * 3 + k] += A[(j * M + i + q * step) * 3 + k] * w[q + R] / t; } A = o; } return A; }, close = blur(map, 0.8), wide = blur(map, 3.5), out = new Uint8Array(M * M * 4);
  for (let k = 0; k < 24; k++) { const was = low.slice(); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { if (was[j * M + i] === was[j * M + i]) continue; let s = 0, m = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, z = j + b, v = x >= 0 && z >= 0 && x < M && z < M ? was[z * M + x] : NaN; if (v === v) { s += v; m++; } } if (m) low[j * M + i] = s / m; } }
  for (let i = 0; i < M * M; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.min(255, Math.round(Math.sqrt((close[i * 3 + k] * 0.65 + wide[i * 3 + k] * 0.35) / AROUND.full) * 255)); out[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(((low[i] || 0) - AROUND.low) / AROUND.step))); } return out;
}

// kinds: names; posts: x, y, z, turn, number of the name for each. houses: { n, start, o, y, p, x0, z0 } as in town/record.js; rings: further outlines, x and z of their corners, ends: where each ends.
// task: something else to prepare for the night (night/), which comes through the same door.
export async function lamps({ task, boxes, kinds, posts, houses: T, rings, ends }) {
  if (task === 'streams') return (await import('./night/streams.job.js')).streams(); if (task === 'small') return (await import('./night/small.job.js')).small(boxes);
  const L = kinds.map(k => LIGHTS[k]); let n = 0; for (let i = 0; i < posts.length; i += 5) n += L[posts[i + 4]].at.length;
  const head = new Float32Array(2048 * Math.ceil(n / 1024) * 4), foot = new Float32Array(n * 2); let h = 0;
  for (let i = 0; i < posts.length; i += 5) {
    const [x, y, z, yaw, k] = posts.subarray(i, i + 5), q = L[k], c = Math.cos(yaw), s = Math.sin(yaw), r = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
    for (const a of q.at) { const o = h * 8, side = a[2] > 0 ? 1 : -1; head[o] = x + a[0] * c + a[2] * s; head[o + 1] = y + a[1]; head[o + 2] = z - a[0] * s + a[2] * c; head[o + 3] = Math.atan2(side * c, side * s); head[o + 4] = q.lm * perLumen[q.as] * LUX * (0.92 + 0.16 * r); head[o + 5] = cellOf(x, z); head[o + 6] = q.as + 8 * (q.tone === 1 && isOld(x, z) ? 2 : q.tone); head[o + 7] = y; foot[h * 2] = x; foot[h * 2 + 1] = z; h++; }
  }
  // ---- squares: which lamps reach them
  const { x0, z0, cell: C, n: N } = GRID, count = new Uint32Array(N * N), each = (i, f) => { const x = head[i * 8] - x0, z = head[i * 8 + 2] - z0; for (let b = Math.max(0, Math.floor((z - REACH) / C)); b <= Math.min(N - 1, Math.floor((z + REACH) / C)); b++) for (let a = Math.max(0, Math.floor((x - REACH) / C)); a <= Math.min(N - 1, Math.floor((x + REACH) / C)); a++) { const dx = Math.max(a * C - x, 0, x - (a + 1) * C), dz = Math.max(b * C - z, 0, z - (b + 1) * C); if (dx * dx + dz * dz < REACH * REACH) f(b * N + a); } };
  for (let i = 0; i < n; i++) each(i, k => count[k]++); const from = new Uint32Array(N * N + 1); for (let k = 0; k < N * N; k++) from[k + 1] = from[k] + Math.min(127, count[k]); const list = new Uint16Array(2048 * Math.ceil(from[N * N] / 2048)), fill = new Uint8Array(N * N); let most = 0;
  for (let i = 0; i < n; i++) each(i, k => { if (fill[k] < 127) list[from[k] + fill[k]++] = i; }); const cell = new Uint32Array(N * N); for (let k = 0; k < N * N; k++) { cell[k] = from[k] * 128 + fill[k]; most = Math.max(most, count[k]); }
  // ---- around: lumens on every square metre, spread as far as light finds its way from street to yard and from wall to wall. A house adds what its own windows and porch give away.
  const M = AROUND.n, Q = AROUND.cell, map = new Float32Array(M * M * 3), pour = (x, z, lm, tone) => { const a = (x - x0) / Q - 0.5, b = (z - z0) / Q - 0.5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, c = KELVIN[tone], l = lm / (Q * Q) / (c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722); for (const [p, q, w] of [[i, j, (1 - u) * (1 - v)], [i + 1, j, u * (1 - v)], [i, j + 1, (1 - u) * v], [i + 1, j + 1, u * v]]) if (p >= 0 && q >= 0 && p < M && q < M) for (let k = 0; k < 3; k++) map[(q * M + p) * 3 + k] += l * w * c[k]; };
  for (let i = 0; i < n; i++) pour(head[i * 8], head[i * 8 + 2], head[i * 8 + 4] / LUX / perLumen[head[i * 8 + 6] % 8], Math.floor(head[i * 8 + 6] / 8)); for (let i = 0; i < T.n; i++) pour(T.x0 + T.o[i * 2] / 4, T.z0 + T.o[i * 2 + 1] / 4, 350, 3);
  const low = new Float32Array(M * M).fill(NaN), sum = new Float32Array(M * M), many = new Float32Array(M * M), tread = (x, y, z) => { const a = Math.floor((x - x0) / Q), b = Math.floor((z - z0) / Q); if (a >= 0 && b >= 0 && a < M && b < M) { sum[b * M + a] += y; many[b * M + a]++; } }; for (let i = 0; i < n; i++) tread(head[i * 8], head[i * 8 + 7], head[i * 8 + 2]); for (let i = 0; i < T.n; i++) tread(T.x0 + T.o[i * 2] / 4, T.y[i * 3 + 2] / 50, T.z0 + T.o[i * 2 + 1] / 4); for (let i = 0; i < M * M; i++) if (many[i]) low[i] = sum[i] / many[i]; const around = quarter(map, low);
  // ---- walls: one over the distance of the nearest in every direction
  const walls = new Uint16Array(2048 * Math.ceil(n * WAYS / 2048)), near = new Float32Array(n * WAYS), B = 40, W = Math.ceil(N * C / B), at = new Map(); for (let i = 0; i < n; i++) { const k = Math.floor((head[i * 8 + 2] - z0) / B) * W + Math.floor((head[i * 8] - x0) / B); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }
  const STEP = 2 * Math.PI / WAYS, ways = Array.from({ length: WAYS }, (_, j) => [Math.cos((j + 0.5) * STEP), Math.sin((j + 0.5) * STEP)]), far = REACH + 4; let ring = new Float64Array(256);
  const house = m => { // the outline in `ring`, m corners
    let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (let j = 0; j < m; j++) { const x = ring[j * 2], z = ring[j * 2 + 1]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (z < b0) b0 = z; if (z > b1) b1 = z; }
    for (let b = Math.floor((b0 - far - z0) / B); b <= Math.floor((b1 + far - z0) / B); b++) for (let a = Math.floor((a0 - far - x0) / B); a <= Math.floor((a1 + far - x0) / B); a++) for (const i of at.get(b * W + a) ?? []) {
      const X = head[i * 8], Z = head[i * 8 + 2]; if (X < a0 - far || X > a1 + far || Z < b0 - far || Z > b1 + far) continue; let holds = false; for (let j = 0, q = m - 1; j < m; q = j++) { const zj = ring[j * 2 + 1], zq = ring[q * 2 + 1]; if ((zj > Z) !== (zq > Z) && X < (ring[q * 2] - ring[j * 2]) * (Z - zj) / (zq - zj) + ring[j * 2]) holds = !holds; } if (holds) continue;
      for (let j = 0, q = m - 1; j < m; q = j++) { const ax = ring[q * 2] - X, az = ring[q * 2 + 1] - Z, bx = ring[j * 2] - X, bz = ring[j * 2 + 1] - Z, cr = ax * bz - az * bx; if (cr === 0) continue; const ex = bx - ax, ez = bz - az, u = Math.max(0, Math.min(1, -(ax * ex + az * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(ax + ex * u, az + ez * u) > far) continue;
        const [sx, sz, tx, tz] = cr > 0 ? [ax, az, bx, bz] : [bx, bz, ax, az]; let lo = Math.atan2(sz, sx), wide = Math.atan2(tz, tx) - lo; if (wide < 0) wide += 2 * Math.PI; for (let g = Math.ceil(lo / STEP - 0.5); (g + 0.5) * STEP <= lo + wide; g++) { const w = ways[g & (WAYS - 1)], v = (w[0] * ez - w[1] * ex) / (ax * ez - az * ex), o = i * WAYS + (g & (WAYS - 1)); if (v > near[o]) near[o] = v; } }
    }
  };
  for (let i = 0; i < T.n; i++) { if (T.y[i * 3 + 1] - T.y[i * 3 + 2] < 150) continue; const s = T.start[i], m = T.start[i + 1] - s, X = T.x0 + T.o[i * 2] / 4, Z = T.z0 + T.o[i * 2 + 1] / 4; if (m * 2 > ring.length) ring = new Float64Array(m * 4); for (let j = 0; j < m; j++) { ring[j * 2] = X + T.p[(s + j) * 2] / 50; ring[j * 2 + 1] = Z + T.p[(s + j) * 2 + 1] / 50; } house(m); }
  for (let k = 0, s = 0; k < ends.length; s = ends[k++]) { const m = ends[k] - s; if (m * 2 > ring.length) ring = new Float64Array(m * 4); for (let j = 0; j < m * 2; j++) ring[j] = rings[s * 2 + j]; house(m); }
  for (let i = 0; i < near.length; i++) walls[i] = Math.min(65535, Math.round(Math.min(near[i], 1.9) * 32768));
  return { n, head, cell, list, walls, around, most };
}
