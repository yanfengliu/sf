// Where the cars run that are too far away to be driven one by one (streams.js): every lane of the city as a chain of points, and on it as many cars as such a street carries. Runs in a helper and in Node (tools/nighttest.mjs).
// The streets are those the near cars drive on (public/world/life/roads.bin), so both keep to the same lanes.
import { Roads } from '../../life/roads.js';

// STEP: metres from one point of a lane to the next. A point is four whole numbers: x and z from the corner of the map in quarters of a metre, its height over LOW in fiftieths, and the kind of its street.
export const STEP = 16, CORNER = [-9600, -3600], FINE = 0.25, LOW = -20, HIGH = 0.02, ROW = 2048;
// Cars on a kilometre of one lane in the busiest hour, by the rank of the street: freeway, trunk road, the three sizes of through streets, links, streets with houses, alleys. From counts of the city: 38,000 cars a day on Geary, 85,000 on 19th Avenue, 240,000 on the 101, of which the busiest hour has 7.5 percent.
export const CARS = [24, 26, 25, 15, 7, 3.5, 0.9, 0];
// How fast one gets along, stops at red lights and all, as a share of the speed one drives between them.
const PACE = [1.12, 0.64, 0.60, 0.58, 0.60, 0.60, 0.66, 0.5], DAY = 86400;
// One red light and the next green: everybody on a street with lights slows down and speeds up again in this time, in waves that run along the street.
export const BEAT = 75, WAVE = 700, SURGE = 0.8;

const mixed = n => { n = Math.imul(n ^ n >>> 15, 0x2C1B3C6D); n = Math.imul(n ^ n >>> 12, 0x297A2D39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };

// items: roads.bin, unpacked. height(x, z): the ground from afar.
// -> way: points of all lanes, ROW in a line. lanes: for each its first point, how many, its length in metres, laps a day, and the swing of its waves in metres. cars: for each lane number, place on it, rank by which it comes and goes with the hour, and a number of its own, all 0 to 65535.
export function streamsOf(items, height) {
  const R = new Roads(items), n = R.m * 2, next = new Int32Array(n).fill(-1), prev = new Int32Array(n).fill(-1), order = []; for (let l = 0; l < n; l++) if (R.lanes(l) && CARS[R.kind[l >> 1]] > 0) order.push(l); order.sort((a, b) => R.rank(a) - R.rank(b) || a - b);
  // Whoever comes to the end of a street goes straight on, best into a street of the same size.
  for (const l of order) { let best = -1, low = 48; for (const m of R.exits(l)) { if (m === (l ^ 1) || prev[m] >= 0 || !(CARS[R.kind[m >> 1]] > 0)) continue; const b = Math.abs(R.bend(l, m)) + 9 * Math.abs(R.rank(l) - R.rank(m)); if (b < low) { low = b; best = m; } } if (best >= 0) { next[l] = best; prev[best] = l; } }
  const way = [], lanes = [], cars = [], seen = new Uint8Array(n);
  const chain = first => {
    const links = []; for (let l = first; l >= 0 && !seen[l]; l = next[l]) { seen[l] = 1; links.push(l); } let long = 0, time = 0, load = 0, wide = 0, lit = 0; for (const l of links) { const d = R.len[l >> 1], k = R.kind[l >> 1]; long += d; time += d / Math.max(2, R.speed(l) * PACE[k]); load += d * CARS[k]; wide += d * R.lanes(l); lit += k > 0 && k < 5 ? d : 0; } if (long < 90) return;
    const many = Math.max(1, Math.min(6, Math.round(wide / long))), seed = links[0] * 97 + 13, busy = (0.65 + 0.7 * mixed(seed)) * load / long / 1000;
    for (let i = 0; i < many; i++) {
      const X = [], Y = [], Z = []; for (const l of links) { const [d0, d1] = R.span(l), q = R.line(l, d0, d1, R.off(l, Math.min(i, R.lanes(l) - 1))), deck = R.deck(l); for (let j = 0; j < q.x.length; j++) { X.push(q.x[j]); Z.push(q.z[j]); Y.push(deck ? q.y[j] : NaN); } }
      const S = [0]; for (let j = 1; j < X.length; j++) S.push(S[j - 1] + Math.hypot(X[j] - X[j - 1], Z[j] - Z[j - 1])); const L = S.at(-1), steps = Math.max(2, Math.round(L / STEP)), most = L * busy, N = Math.floor(most + mixed(seed + 7 * i + 1)); if (!N || L < 60) continue;
      const lane = lanes.length / 5; lanes.push(way.length / 4, steps, L, Math.max(1, Math.round(DAY * (long / time) / L)), lit > long / 2 ? Math.min(L / 8, SURGE * long / time * BEAT / 6.2832) : 0);
      for (let k = 0, j = 0; k <= steps; k++) { const s = k / steps * L; while (j < S.length - 2 && S[j + 1] < s) j++; const u = Math.max(0, Math.min(1, (s - S[j]) / (S[j + 1] - S[j] || 1))), x = X[j] + (X[j + 1] - X[j]) * u, z = Z[j] + (Z[j + 1] - Z[j]) * u; let a = Y[j], b = Y[j + 1]; if (!(a === a) || !(b === b)) { const g = height(x, z); if (!(a === a)) a = g; if (!(b === b)) b = g; } const y = a + (b - a) * u; way.push(Math.round((x - CORNER[0]) / FINE), Math.round((z - CORNER[1]) / FINE), Math.max(0, Math.round((y - LOW) / HIGH)), R.kind[links[0] >> 1]); }
      for (let c = 0; c < N; c++) { const h = seed * 31 + i * 977 + c * 131; cars.push(lane, Math.floor((c + 0.15 + 0.7 * mixed(h)) / N * 65535), Math.floor(mixed(h + 5) * 65536), Math.floor(mixed(h + 11) * 65536)); }
    }
  };
  for (const l of order) if (prev[l] < 0) chain(l); for (const l of order) if (!seen[l]) chain(l); // the second round: rings without a beginning
  // In the order of their ranks, so that at a quiet hour only the first of them have to be looked at.
  const m = cars.length / 4, by = Uint32Array.from({ length: m }, (_, i) => i).sort((a, b) => cars[a * 4 + 2] - cars[b * 4 + 2] || a - b), sorted = new Uint16Array(m * 4); for (let i = 0; i < m; i++) for (let k = 0; k < 4; k++) sorted[i * 4 + k] = cars[by[i] * 4 + k];
  const points = way.length / 4, flat = new Uint16Array(ROW * Math.ceil(points / ROW) * 4); flat.set(way); return { points, way: flat, n: m, cars: sorted, lanes: Float32Array.from(lanes) };
}
// In the helper: it fetches what it needs itself, both files lie ready since the page began.
export async function streams() {
  const [{ unpack }, { heightIn }] = await Promise.all([import('../../pack.js'), import('../../heights.js')]), get = async f => unpack(await (await fetch('/world/' + f)).arrayBuffer()), [roads, [l]] = await Promise.all([get('life/roads.bin'), get('land.bin')]), land = { x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array };
  return streamsOf(roads, (x, z) => heightIn(land, x, z));
}
