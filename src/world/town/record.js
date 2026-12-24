// Every other house in San Francisco: turns an entry of homes.bin into the record the house generator reads (see buildings/house.js).
// Outline, height, age and use are real. So are most garages. Roof hatches, chimneys and shop fronts are placed by rule, always the same way for the same house.
import { rng } from '../buildings/geo.js';
export const KIND = { FRONT: 0, SIDE: 1, REAR: 2, HIDDEN: 3, ABOVE: 4 }, STYLE = { VICTORIAN: 0, STUCCO: 1, POSTWAR: 2, MODERN: 3, APARTMENTS: 4, SHOPS: 5, SHED: 6, OFFICE: 7, GLASS: 8, TOWER: 9, INSTITUTION: 10 };
export const USES = ['', 'SRES', 'MRES', 'COMR', 'COMO', 'COMM', 'COMH', 'IND', 'GOVT', 'MISC'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

// The corners of a house are stored as what remains after a guess: the fourth corner of a rectangle follows from the other three.
export const foretell = (P, i, k) => i === 0 ? 0 : i < 3 ? P[(i - 1) * 2 + k] : P[(i - 3) * 2 + k] + P[(i - 1) * 2 + k] - P[(i - 2) * 2 + k];
// The houses come in files of about equal size, public/world/homes/0.bin and so on, each a run of whole cells, so that every helper unpacks only its own (tools/bake/city.mjs).
export const SECTIONS = 12;
// Unfolds one of them in place. from: number of its first house. o: centre; y: foundation, eave, ground; p: corners, all in 1/50 m; k: per wall its kind and the height from which it is seen; rise: at each corner how far the ground as drawn lies above the coarse one, in 5 cm; rc: roof colour and how far the top stands above it.
export function unfold(item) {
  const { data: D, n } = item, m = D.m.array, p = D.p.array, y = D.y.array, c = D.rc.array, start = new Uint32Array(n + 1), P = new Int16Array(p.length), K = new Uint8Array(p.length), C = new Uint8Array(n * 4), k = D.k.array, above = D.above.array; let a = 0;
  for (let i = 0; i < n; i++) { const s = start[i], e = start[i + 1] = s + m[i * 4], q = P.subarray(s * 2, e * 2); for (let j = 0; j < e - s; j++) for (let x = 0; x < 2; x++) q[j * 2 + x] = foretell(q, j, x) + p[(s + j) * 2 + x]; for (let j = s; j < e; j++) { K[j * 2] = k[j]; if ((k[j] & 7) === KIND.ABOVE) K[j * 2 + 1] = above[a++]; } }
  for (let i = 0; i < P.length; i++) P[i] *= 2; for (let i = 0; i < n * 3; i += 3) { const lo = y[i], b = lo - y[i + 1], t = lo + y[i + 2]; y[i] = b * 2; y[i + 1] = t * 2; y[i + 2] = lo * 2; } for (let i = 0; i < n * 4; i += 4) { const g = c[i]; C[i] = clamp((g + c[i + 1]) * 4, 0, 255); C[i + 1] = clamp(g * 4, 0, 255); C[i + 2] = clamp((g + c[i + 2]) * 4, 0, 255); C[i + 3] = c[i + 3] * 2; }
  return { n, from: item.from ?? 0, x0: item.x0, z0: item.z0, start, o: D.o.array, y, m, p: P, k: K, year: D.year.array, rc: C, use: D.use.array, gar: D.gar?.array ?? new Uint8Array(n * 6).fill(255), rise: D.rise?.array ?? new Int8Array(k.length) };
}
// Houses a to b as a table of their own, and several tables that follow each other as one.
const PER = { o: 2, y: 3, m: 4, year: 1, rc: 4, use: 2, gar: 6 }, WALL = { p: 2, k: 2, rise: 1 };
export function part(T, a, b) { const i = a - T.from, j = b - T.from, s = T.start[i], e = T.start[j], q = { n: b - a, from: a, x0: T.x0, z0: T.z0, start: T.start.slice(i, j + 1).map(v => v - s) }; for (const k in PER) q[k] = T[k].slice(i * PER[k], j * PER[k]); for (const k in WALL) q[k] = T[k].slice(s * WALL[k], e * WALL[k]); return q; }
export function join(list) { if (list.length === 1) return list[0]; const n = list.reduce((a, t) => a + t.n, 0), w = list.reduce((a, t) => a + t.start[t.n], 0), q = { n, from: list[0].from, x0: list[0].x0, z0: list[0].z0, start: new Uint32Array(n + 1) }; for (const k in PER) q[k] = new list[0][k].constructor(n * PER[k]); for (const k in WALL) q[k] = new list[0][k].constructor(w * WALL[k]); let i = 0, s = 0; for (const t of list) { for (const k in PER) q[k].set(t[k], i * PER[k]); for (const k in WALL) q[k].set(t[k], s * WALL[k]); for (let j = 0; j <= t.n; j++) q.start[i + j] = t.start[j] + s; i += t.n; s += t.start[t.n]; } return q; }
// Houses that stand in the same 160 m cell follow one another in the file. -> their cell and [from, to] for every cell.
export const CELL = 160, ACROSS = 96;
export function runsOf(T) { const key = i => { const [x, z] = centre(T, i); return Math.floor((x - T.x0) / CELL) + Math.floor((z - T.z0) / CELL) * ACROSS; }, runs = [], cells = []; for (let i = 0, a = 0, k = key(0); i <= T.n; i++) { const q = i < T.n ? key(i) : -1; if (q !== k) { runs.push([a + T.from, i + T.from]); cells.push(k); a = i; k = q; } } return { runs, cells }; } // rounding splits a few cells in two
const seedOf = i => (Math.imul(i + 1, 0x9E3779B1) >>> 0) % 100000;
export const centre = (T, i) => [T.x0 + T.o[i * 2] / 4, T.z0 + T.o[i * 2 + 1] / 4];
export const sampler = ({ x0, z0, res, W, H, a, k, b }) => (x, z) => { const fx = clamp((x - x0) / res - 0.5, 0, W - 1.01), fz = clamp((z - z0) / res - 0.5, 0, H - 1.01), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * W + i; return ((a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + W] * (1 - u) + a[o + W + 1] * u) * v) * k + b; };

const SPECIAL = {
  [STYLE.SHED]: (R, y) => ({ kind: 'slab', wallMat: undefined, op: 'fx', winW: 2.6, winH: 1.3, sillH: 2.3, gap: 3.2 + R() * 4, fh: 4.4, gh: 4.2, cornice: 'coping', balcony: null, bays: 0, shed: 1, year: y }),
  [STYLE.OFFICE]: (R, y) => y < 1950 ? { kind: 'apartment', winW: 1.25, winH: 2.0, gap: 0.95, sillH: 0.8, fh: 3.7, gh: 5.2, escape: false, bays: 0, shop: 1, year: y } : { kind: 'slab', op: 'fx', winW: 1.5 + R() * 1.2, winH: 1.7 + R() * 0.5, gap: 0.3 + R() * 0.8, sillH: 0.8, fh: 3.75, gh: 4.8, cornice: 'coping', balcony: null, bays: 0, shop: 1, year: y },
  [STYLE.GLASS]: (R, y) => ({ kind: 'slab', op: 'fx', winW: 1.45, winH: 2.5 + R() * 0.7, gap: 0.10, sillH: 0.45, fh: 3.9, gh: 5.5, cornice: 'coping', balcony: null, bays: 0, shop: 1, curtain: 1, year: y, wall: ['5B6670', '3D4348', '8A929A', 'B9BDBE', '4A5A66', '6E6A62'][Math.floor(R() * 6)] }),
  [STYLE.TOWER]: (R, y) => y < 1946 ? { kind: 'apartment', gap: 1.3, fh: 3.1, bays: 0, year: y } : { kind: 'slab', winW: 1.8 + R() * 0.9, gap: 0.7 + R(), fh: 2.85, balcony: R() < 0.6 ? 'solid' : null, bays: 0, year: y },
  [STYLE.INSTITUTION]: (R, y) => ({ kind: y < 1945 ? 'apartment' : 'slab', winW: 1.5, winH: 2.2, gap: 0.45 + R() * 0.8, sillH: 0.95, fh: 4.0, gh: 1.2, balcony: null, escape: false, bays: 0, year: y }),
};

// House number `id` of the city. ground(x, z): height of the terrain.
export function recordOf(T, id, ground) {
  const i = id - T.from, n = T.m[i * 4], style = T.m[i * 4 + 1], pit = T.m[i * 4 + 3], s = T.start[i], [X, Z] = centre(T, i), foot = T.y[i * 3 + 2] / 50, base = T.y[i * 3] / 50, seed = seedOf(id), R = rng(seed * 31 + 7), P = [], K = []; let best = 0, dir = [1, 0];
  for (let e = 0; e < n; e++) { P.push([T.p[(s + e) * 2] / 50, T.p[(s + e) * 2 + 1] / 50]); K.push(T.k[(s + e) * 2] & 7); }
  for (let e = 0; e < n; e++) { const a = P[e], b = P[(e + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), w = l * (K[e] === KIND.FRONT ? 3 : 1); if (w > best) { best = w; dir = [dx / l, dz / l]; } }
  const c = dir[0], sn = -dir[1], ring = P.map(([x, z]) => [x * c - z * sn, x * sn + z * c]), h = T.y[i * 3 + 1] / 50 - foot; let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9, area = 0; ring.forEach((p, e) => { const q = ring[(e + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); }); area = Math.abs(area) / 2;
  const year = T.year[i], res = style < 5, front = []; const E = K.map((k, e) => { const from = T.k[(s + e) * 2 + 1], near = T.k[(s + e) * 2] & 8; if (k === KIND.FRONT) { front.push(e); return { k: 'f', d: 3, st: 'A' }; } return k === KIND.HIDDEN ? { k: 'p', nb: h + 9 } : k === KIND.ABOVE ? { k: 'p', nb: base + from / 2 + 0.5 - foot } : { k: k === KIND.SIDE && near ? 'a' : 'o' }; });
  const rec = { id: 'c' + id, no: 0, st: 'A', o: [X, Z], a: Math.atan2(sn, c), y: foot, ring, year, fl: T.m[i * 4 + 2], un: T.use[i * 2 + 1], use: USES[T.use[i * 2]], area: Math.round(area), hero: 0, seed, g: P.map(([x, z], e) => Math.max(0, ground(X + x, Z + z) + T.rise[s + e] / 20 - foot)), e: E, us: [], vs: [], cell: [0], roof: [{ h }], h, rc: [T.rc[i * 4], T.rc[i * 4 + 1], T.rc[i * 4 + 2]], style };
  const y0 = year || (style === STYLE.VICTORIAN ? 1908 : style === STYLE.STUCCO ? 1932 : style === STYLE.POSTWAR ? 1964 : style === STYLE.MODERN ? 1999 : 1938); if (SPECIAL[style]) rec.o2 = SPECIAL[style](R, y0); else if (!year) rec.o2 = { year: y0 }; if (style === STYLE.SHOPS) rec.o2 = { ...rec.o2, year: y0, shop: 1, gh: 3.6 };
  if (pit) { // ridge along the longer side of the house
    const rise = (pit & 127) / 10, hip = pit & 128, along = u1 - u0 > v1 - v0, hw = (along ? v1 - v0 : u1 - u0) / 2, hl = (along ? u1 - u0 : v1 - v0) / 2, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, k = rise / hw, p = []; for (const q of [1, -1]) { p.push(along ? [0, q * k, h + rise - q * k * cv] : [q * k, 0, h + rise - q * k * cu]); if (hip) p.push(along ? [q * k, 0, h + hl * k - q * k * cu] : [0, q * k, h + hl * k - q * k * cv]); } rec.roof = [{ p }]; rec.pitch = { along, hw, hl, cu, cv, k, hip: hip ? 1 : 0, rise };
  } else { // hatches, machine rooms, skylights and chimneys
    const peak = T.rc[i * 4 + 3] / 10, up = [], put = (w, d, t, f0 = 0.15, f1 = 0.85) => { for (let q = 0; q < 6; q++) { const u = u0 + (u1 - u0) * (f0 + (f1 - f0) * R()), v = v0 + (v1 - v0) * (f0 + (f1 - f0) * R()); if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => inside(ring, u + a * (w / 2 + 0.5), v + b * (d / 2 + 0.5))) && up.every(o => Math.abs(o[0] - u) > (o[2] + w) / 2 + 0.3 || Math.abs(o[1] - v) > (o[3] + d) / 2 + 0.3)) { up.push([u, v, w, d, t, h]); return; } } };
    if (peak > 1.7) { if (area > 420) { const f = 0.24 + 0.22 * R(); put((u1 - u0) * f, (v1 - v0) * f, Math.min(peak, h > 40 ? 9 : 4.5), 0.35, 0.65); } else if (peak > 2.1 && R() < 0.5) put(1.3 + R() * 0.8, 2.2 + R() * 1.1, clamp(peak - 0.3, 1.9, 2.6), 0.3, 0.8); }
    if (area > 40) { for (let q = Math.floor(R() * (area > 300 ? 6 : 3)); q > 0; q--) put(0.8 + R() * 0.5, 1.0 + R() * 0.9, 0.55); for (let q = 1 + Math.floor(R() * 3); q > 0; q--) put(0.4, 0.4, 0.45); if (y0 < 1950 && R() < 0.5) put(0.75, 0.75, 1.0 + R() * 0.6, 0.06, 0.94); if (area > 900) for (let q = 0; q < 5; q++) put(1.6 + R() * 2, 1.6 + R() * 2, 1.1 + R() * 0.5); } if (up.length) rec.up = up;
  }
  // Garages: two at most, each the wall, how far along it and how wide, in 0.1 m. They stand where the city's survey has a driveway; where it has not looked (255) a rule decides.
  if (T.gar[i * 6 + 2] !== 255) { const g = [0, 3].map(q => ({ e: T.gar[i * 6 + q], s: T.gar[i * 6 + q + 1] / 10, w: T.gar[i * 6 + q + 2] / 10 })).filter(q => q.w); if (g.length) rec.gar = g; }
  else if (res && front.length && h > 5) { const P0 = y0 < 1916 ? 0.62 : 0.92, big = front.map(e => [e, Math.hypot(ring[(e + 1) % n][0] - ring[e][0], ring[(e + 1) % n][1] - ring[e][1])]).filter(q => q[1] > 3.3).sort((a, b) => b[1] - a[1]); if (big.length && R() < P0) { const [e, L] = big[0], two = L > 8 && R() < 0.2, w = two ? 4.6 : 2.6, side = R() < 0.5; rec.gar = [{ e, s: L < 4.6 ? L / 2 : side ? w / 2 + 0.55 : L - w / 2 - 0.55, w }]; if (L > 14 && area > 300) rec.gar.push({ e, s: L / 2, w: 2.6 }); } }
  return rec;
}
