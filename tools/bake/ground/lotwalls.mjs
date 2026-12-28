// Retaining walls behind the sidewalk. San Francisco's houses stand on terraces: the lot begins with a wall of half a metre to four metres, and steps lead through it to the door.
// The map's lot lines have points at the corners of a block only, so this walks along each of them metre by metre, looks across it in the laser terrain and says where the ground jumps.
//   lotwalls(lines, { at, built, doors, taken, lot }) -> { lines, flights, gates, steep, say }
// at(x, z): surveyed height. built(x, z): a house stands there. doors: what tools/bake/life/doors.mjs finds, for the openings. lot(x, z): the property there, { box }, or undefined. taken(x, z): somebody else's place (stairways of the map, walls that are there already, ground laid by hand).
// lines: the same lines, cut where a wall is the border now; the walls are LINE.WALL as in stands.mjs (higher ground on the right, heights of foot, ground above and top). flights: the steps in the openings and up the bank to every door that needs them, as the map's own.
// steep: garages that no car could drive up to. Where the wall before one is high enough, its door stands in the wall itself, at the height of the sidewalk: gates, [{ x, z, y, out }].
import { LINE, PLACE, WALLS } from '../../../src/world/ground/facts.js';
import { dist } from '../lib.mjs';
import { doorReach } from '../houses/reach.mjs';
import { COUNTY } from './south.mjs';

const { WALK, LOT } = PLACE, LEAST = 0.5, KEEP = 0.3, SHORT = 3, HALF = 0.8 /* of an opening for people */, CAR = 1.55, CLIMB = 0.32 /* the steepest drive */, GATE = 2.3, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// How the ground lies across the line at one place: r runs into the lot. -> { v: height of the wall, lo, hi, sharp } or null where a house stands on the line
export function look(at, built, x, z, nx, nz) {
  let far = 5; for (let r = 0.3; r <= 5; r += 0.4) if (built(x + nx * r, z + nz * r)) { far = r - 0.3; break; } if (far < 1.7) return null;
  const p = r => at(x + nx * r, z + nz * r); let J = -9, m = 0; for (let r = -1.4; r <= Math.min(1.6, far - 0.9); r += 0.25) { const j = p(r + 0.9) - p(r - 0.9); if (j > J) { J = j; m = r; } }
  const lo = Math.min(p(m - 1.2), p(Math.max(-2.3, m - 1.7))), a = Math.min(far, m + 1.2), hi = p(a), b = Math.min(far, m + 3.4), back = b - a > 0.8 ? clamp((p(b) - hi) / (b - a), 0, 1) : 0, whole = p(a) - p(m - 1.2), v = hi - Math.min(back, 0.3) * 0.7 * Math.max(0, a) - lo;
  return { v, lo, hi: lo + v, far, sharp: J > 0.84 * whole && J > back * 2.4 + 0.15 };
}

// The line a mason would choose for the top: level stretches and straight slopes, a step where one ends higher than the next begins. s: places, y: heights there, w: how sure each is. -> [{ s0, s1, y0, y1 }], end to end
export function coping(s, y, w) {
  const n = y.length, A = new Float64Array(6 * (n + 1)); for (let i = 0; i < n; i++) { const o = i * 6, q = w[i], u = s[i] - s[0], v = y[i] - y[0]; [q, q * u, q * v, q * u * u, q * u * v, q * v * v].forEach((g, k) => { A[o + 6 + k] = A[o + k] + g; }); }
  const fit = (a, b) => { const g = k => A[b * 6 + k] - A[a * 6 + k], W = g(0) || 1e-9, mu = g(1) / W, mv = g(2) / W, uu = g(3) - W * mu * mu, uv = g(4) - W * mu * mv, vv = g(5) - W * mv * mv, m = uu > 1e-6 ? clamp(uv / uu, -0.45, 0.45) : 0, bent = vv - 2 * m * uv + m * m * uu + 0.15; return vv <= bent ? { e: vv, m: 0, mu, mv } : { e: bent, m, mu, mv }; };
  const cost = new Float64Array(n + 1).fill(1e18), from = new Int32Array(n + 1), how = []; cost[0] = 0; const LEASTRUN = Math.min(3, n); for (let b = LEASTRUN; b <= n; b++) for (let a = 0; a <= b - LEASTRUN; a++) { if (cost[a] > 1e17) continue; const f = fit(a, b), c = cost[a] + f.e + 0.5; if (c < cost[b]) { cost[b] = c; from[b] = a; how[b] = f; } }
  const out = []; for (let b = n; b > 0; b = from[b]) { const a = from[b], f = how[b], s0 = a ? (s[a - 1] + s[a]) / 2 : s[0], s1 = b < n ? (s[b - 1] + s[b]) / 2 : s[n - 1], at = q => y[0] + f.mv + f.m * (q - s[0] - f.mu); out.unshift({ s0, s1, y0: at(s0), y1: at(s1) }); }
  for (let i = 1; i < out.length; i++) { const a = out[i - 1], b = out[i]; if (Math.abs(a.y1 - b.y0) < 0.2) a.y1 = b.y0 = (a.y1 + b.y0) / 2; } return out;
}

// What a lot's wall is made of: by the lot, so that both sides of its steps match and neighbours differ. Shares by eye, after many photographs; parks and big grounds have cast concrete or stone.
const rnd = (a, b) => { let h = Math.imul(Math.round(a * 4), 374761393) ^ Math.imul(Math.round(b * 4), 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const PAINT = [0, 0, 0, 1, 1, 1, 11, 11, 2, 2, 2, 3, 3, 4, 4, 5, 6, 7, 8, 9, 10];
export function madeOf(lot) {
  if (!lot) return WALLS.CONCRETE; const [x0, z0, x1, z1] = lot.box, x = (x0 + x1) / 2, z = (z0 + z1) / 2, u = rnd(x, z), v = rnd(x + 31, z - 17), pick = n => Math.floor(v * n); if ((x1 - x0) * (z1 - z0) > 4000) return u < 0.62 ? WALLS.CONCRETE + 8 * pick(3) : WALLS.STONE + 8 * pick(3);
  return u < 0.42 ? WALLS.STUCCO + 8 * PAINT[pick(PAINT.length)] : u < 0.70 ? WALLS.CONCRETE + 8 * pick(3) : u < 0.81 ? WALLS.BRICK + 8 * pick(5) : u < 0.89 ? WALLS.STONE + 8 * pick(3) : u < 0.95 ? WALLS.BLOCK + 8 * pick(3) : WALLS.BOARDS + 8 * pick(3);
}

export function lotwalls(lines, { at, built, doors = [], taken = () => false, lot = () => undefined }) {
  const out = [], flights = [], gates = [], steep = [], say = { metres: 0, runs: 0, openings: 0, garages: 0, gates: 0, steep: 0, climbs: 0, turned: 0, tight: 0, high: 0 }, C = 24, grid = new Map(), key = (a, b) => a * 65536 + b; for (const d of doors) { const k = key(Math.floor(d.x / C), Math.floor(d.z / C)), l = grid.get(k); if (l) l.push(d); else grid.set(k, [d]); }
  // The doors that look across a line: s along it, w behind it, x, z on it, nx, nz the way in.
  const facing = S => { const all = [], seen = new Set(); for (const q of S) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const d of grid.get(key(Math.floor(q.x / C) + i, Math.floor(q.z / C) + k)) ?? []) { if (seen.has(d)) continue; seen.add(d); for (const e of S) { const ax = d.x - e.x, az = d.z - e.z, u = ax * e.dx + az * e.dz, w = -ax * e.dz + az * e.dx; if (Math.abs(u) > 0.52 || w < 0.6 || w > 15 || -(d.out[0] * -e.dz + d.out[1] * e.dx) < 0.7) continue; const h = { s: e.s + u, w, d, x: e.x + e.dx * u, z: e.z + e.dz * u, nx: -e.dz, nz: e.dx, car: d.kind === 'garage' }; if (h.car && Math.abs(d.y - at(h.x - h.nx * 0.5, h.z - h.nz * 0.5)) > CLIMB * w) { h.steep = true; steep.push(d); } all.push(h); break; } } return all; };
  // Up or down the bank from the sidewalk (or from `deep` on, where the steps in a wall end) as far as the stoop of the house: how far steps have to go, `deep` where a path will do.
  const climb = (h, deep = 0) => { const d = h.d, Y = t => at(h.x + h.nx * t, h.z + h.nz * t), f = h.w - Math.max(0, d.y - at(d.x + d.out[0] * 0.5, d.z + d.out[1] * 0.5)) * 1.5 - 0.15; if (f < deep + 0.7) return deep; const rise = Math.abs(Y(f) - Y(deep || -0.4)), run = f - deep; return rise > 0.42 && rise > 0.2 * run && rise < 1.05 * run ? f : deep; };
  // Where such a flight begins: at the sidewalk, or further in where the bank does; early enough that steps no steeper than 0.85 stay above it.
  const start = (h, f) => { const Y = t => at(h.x + h.nx * t, h.z + h.nz * t), g = Y(-0.4), sign = Math.sign(Y(f) - g) || 1; let a = f; for (let s = 0.1; s <= f; s += 0.1) { const r = (Y(s) - g) * sign; if (r > 0.07) a = Math.min(a, sign > 0 ? s - r / 0.85 : s - 0.1); } return a < 0.5 ? -0.1 : Math.min(a, f - 0.7); };
  const stuff = (h, f) => { const o = lot(h.x + h.nx, h.z + h.nz); return o && f > 1.4 && rnd(o.box[0] + 7, o.box[1] - 3) < 0.17 ? { surface: 'brick' } : {}; };
  for (const l of lines) {
    if (l.k !== LINE.LOT || l.p.length < 2) { out.push(l); continue; }
    const L = [0]; for (let i = 1; i < l.p.length; i++) L.push(L[i - 1] + dist(l.p[i - 1], l.p[i])); const len = L.at(-1); if (len < SHORT) { out.push(l); continue; }
    const n = Math.max(3, Math.round(len)), S = []; { let j = 1; for (let i = 0; i <= n; i++) { const s = len * i / n; while (j < L.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1] || 1), a = l.p[j - 1], b = l.p[j], d = dist(a, b) || 1; S.push({ s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / d, dz: (b[1] - a[1]) / d }); } }
    for (const q of S) { const e = taken(q.x, q.z) ? null : look(at, built, q.x, q.z, -q.dz, q.dx); q.v = e && e.sharp ? e.v : 0; q.weak = e ? e.v : 0; q.lo = e?.lo ?? 0; q.hi = e?.hi ?? 0; q.house = !e; }
    { /* at a corner of the block the survey's cells reach around it: what they say counts little */ const bend = []; for (let i = 1; i < l.p.length - 1; i++) { const [a, b, c] = [l.p[i - 1], l.p[i], l.p[i + 1]], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]]; if (u[0] * v[0] + u[1] * v[1] < 0.8 * Math.hypot(...u) * Math.hypot(...v)) bend.push(L[i]); } for (const q of S) q.near = bend.some(b => Math.abs(b - q.s) < 1.9); }
    const faces = facing(S), up = []; const free = () => { for (const h of faces) { if (h.car || h.walled || taken(h.x, h.z) || up.some(s => Math.abs(s - h.s) < 1.5)) continue; const f = climb(h); if (!f) continue; const a = start(h, f); up.push(h.s); say.climbs++; flights.push({ door: h.d, free: true, long: f - a, p: [[h.x + h.nx * a, h.z + h.nz * a], [h.x + h.nx * f, h.z + h.nz * f]], t: { highway: 'steps', width: '1.3', ...stuff(h, f) }, n: 0, lot: true }); } };
    // runs: a wall is there where the step is clear, and goes on where it gets lower or the survey is blurred
    const on = S.map(q => q.v >= LEAST ? 2 : q.weak >= KEEP && !q.house ? 1 : 0); for (let i = 1; i < on.length - 1; i++) if (!on[i] && !S[i].house && on[i - 1] && (on[i + 1] || on[i + 2])) on[i] = 1;
    const runs = []; for (let a = 0; a <= n;) { if (!on[a]) { a++; continue; } let b = a; while (b < n && on[b + 1]) b++; let c = a, d = b; while (c <= b && on[c] < 2) c++; while (d >= a && on[d] < 2) d--; /* half a metre more at each end, where the wall runs out */ if (d - c + 1 >= SHORT) runs.push([Math.max(a, c - 1), Math.min(b, d + 1)]); a = b + 1; }
    if (!runs.length) { out.push(l); free(); continue; }
    let from = 0; const flat = (a, b) => { if (b - a < 0.05) return; const p = [S1(a)]; for (let i = 0; i < L.length; i++) if (L[i] > a + 0.02 && L[i] < b - 0.02) p.push(l.p[i]); p.push(S1(b)); out.push({ ...l, p }); }, S1 = s => { let j = 1; while (j < L.length - 1 && L[j] < s) j++; const t = clamp((s - L[j - 1]) / (L[j] - L[j - 1] || 1), 0, 1), a = l.p[j - 1], b = l.p[j]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
    for (const [a, b] of runs) {
      const r = S.slice(a, b + 1), m = r.length, even = f => r.map((_, i) => { let s = 0, g = 0; for (let j = -4; j <= 4; j++) { const q = r[i + j]; if (!q || q.house) continue; const e = Math.exp(-j * j / 5) * (q.v ? 1 : 0.3) * (q.near ? 0.04 : 1); s += q[f] * e; g += e; } return s / g; }), lo = even('lo'), hi = even('hi').map((y, i) => Math.max(y, lo[i] + 0.12)), s0 = r[0].s, s1 = r[m - 1].s, calm = r.map((q, i) => { const g = [-2, -1, 0, 1, 2].map(j => r[i + j]).filter(e => e && !e.house && e.v && !e.near).map(e => e.hi).sort((a, b) => a - b); return g.length ? g[g.length >> 1] : hi[i]; }), TOP = coping(r.map(q => q.s), calm, r.map(q => (q.house ? 0.05 : q.v ? 1 : 0.3) * (q.near ? 0.05 : 1))), crown = (s, after = false) => { let t = TOP[0]; for (const q of TOP) if (after ? s >= q.s0 - 1e-6 : s > q.s0 + 1e-6) t = q; return t.y0 + (t.y1 - t.y0) * clamp((s - t.s0) / (t.s1 - t.s0 || 1), 0, 1); }, over = (s, after) => { const F = val(lo, s), T = Math.max(crown(s, after) + 0.04, F + 0.1); return [F, clamp(val(hi, s), Math.max(F, T - 0.5), T - 0.03), T]; }, val = (V, s) => { const q = clamp((s - s0) / (s1 - s0 || 1) * (m - 1), 0, m - 1), i = Math.min(m - 2, q | 0); return V[i] + (V[i + 1] - V[i]) * (q - i); };
      // each lot has built its own
      const own = r.map(q => lot(q.x - q.dz * 0.9, q.z + q.dx * 0.9)); for (let i = 1; i < m - 1; i++) if (own[i] !== own[i - 1] && own[i - 1] === own[i + 1]) own[i] = own[i - 1];
      const plots = [{ s: -1e9, code: madeOf(own[0]) }]; for (let i = 1; i < m; i++) if (own[i] !== own[i - 1]) { const b = (r[i - 1].s + r[i].s) / 2, t = TOP.find(q => q.s0 > s0 && Math.abs(q.s0 - b) < 1.6); plots.push({ s: t ? t.s0 : b, code: madeOf(own[i]) }); } const made = s => { let c = plots[0].code; for (const q of plots) if (s >= q.s - 1e-6) c = q.code; return c; };
      // ways through it: in front of every door, and before every garage
      const holes = faces.filter(h => h.s > s0 - 0.5 && h.s < s1 + 0.5), shut = holes.filter(h => h.steep); for (const h of holes) h.walled = true; for (const h of shut) holes.splice(holes.indexOf(h), 1);
      holes.sort((p, q) => p.s - q.s); const way = []; for (const h of holes) { const e = way.at(-1), half = h.car ? CAR : HALF, A = h.s - half, B = h.s + half; if (e && A < e.b + 0.5) { e.b = Math.max(e.b, B); e.w = Math.min(e.w, h.w); if (h.car && !e.car) { e.car = true; e.y = h.d.y; } e.many++; if (!h.car) e.door = h; continue; } way.push({ a: A, b: B, w: h.w, car: h.car, y: h.d.y, door: h.car ? null : h, many: 1 }); }
      // where the bank goes on beside the end of a wall, the wall turns the corner into the lot, as far as there is a difference to hold
      const turn = (s, sg) => { const q = sg < 0 ? r[0] : r[m - 1], [F, H] = over(s, sg < 0); if (H - F < 0.45) return null; const X = q.x + q.dx * sg * 0.9, Z = q.z + q.dz * sg * 0.9, Y = d => Math.max(F, at(X - q.dz * d, Z + q.dx * d)); let d = 0.4; while (d < 6 && !built(q.x - q.dz * (d + 0.25), q.z + q.dx * (d + 0.25)) && H - Y(d) > 0.3) d += 0.3; if (built(X - q.dz * 0.5, Z + q.dx * 0.5) || d < 0.7) return null; say.turned++; return { deep: d, foot: t => Y(t) }; };
      let at0 = s0, open = turn(s0, -1); const flush = (e0, start, e1, end) => { // the wall from e0 to e1, with the cheek of the opening before it and of the one after it
        if (e1 - e0 < 0.25) return; const P = [], Y = [], Z = [], put = (p, y, z) => { P.push(p); Y.push(y); Z.push(z); }, lead = (s, h, out_) => { const c = S1(s), q = r[clamp(Math.round((s - s0) / (s1 - s0 || 1) * (m - 1)), 0, m - 1)], [F, H, T] = over(s, out_), N = Math.max(1, Math.ceil(h.deep / 2)), list = []; for (let i = 1; i <= N; i++) { const t = i / N; list.push([[c[0] - q.dz * h.deep * t, c[1] + q.dx * h.deep * t], [Math.min(H, h.foot ? h.foot(h.deep * t) : F + (h.end(s) - F) * t), H, T]]); } if (out_) list.reverse(); for (const [p, y] of list) put(p, y, made(s + (out_ ? 0.05 : -0.05))); };
        if (start) lead(e0, start, true); const N = [e0]; for (let i = 0; i < m; i++) if (r[i].s > e0 + 0.3 && r[i].s < e1 - 0.3) N.push(r[i].s); for (const s of L) if (s > e0 + 0.05 && s < e1 - 0.05) N.push(s); for (const t of TOP) if (t.s0 > e0 + 0.12 && t.s0 < e1 - 0.12) N.push(t.s0 - 0.035, t.s0 + 0.035); for (const q of plots) if (q.s > e0 + 0.12 && q.s < e1 - 0.12 && !TOP.some(t => Math.abs(t.s0 - q.s) < 0.12)) N.push(q.s); N.push(e1); N.sort((p, q) => p - q); for (let i = 0; i < N.length; i++) { const s = N[i]; if (i && s - N[i - 1] < 0.03) continue; const step = TOP.find(t => Math.abs(Math.abs(s - t.s0) - 0.035) < 1e-6); if (!step && i && i < N.length - 1 && TOP.some(t => Math.abs(s - t.s0) < 0.12)) continue; put(S1(s), over(step ? step.s0 : s, step ? s > step.s0 : i === 0), made(i === N.length - 1 ? s - 0.05 : s)); } if (end) lead(e1, end, false);
        const keep = [0]; for (let i = 1; i < P.length - 1; i++) { const a = keep.at(-1), b = i + 1; let ok = b - a > 8 || Z[i] !== Z[a]; for (let k = a + 1; k < b && !ok; k++) { const t = dist(P[a], P[k]) / (dist(P[a], P[b]) || 1), g = [P[a][0] + (P[b][0] - P[a][0]) * t, P[a][1] + (P[b][1] - P[a][1]) * t]; ok = dist(g, P[k]) > 0.03 || [0, 1, 2].some(e => Math.abs(Y[a][e] + (Y[b][e] - Y[a][e]) * t - Y[k][e]) > 0.04); } if (ok) keep.push(i); } keep.push(P.length - 1);
        out.push({ k: LINE.WALL, p: keep.map(i => P[i]), y: keep.map(i => Y[i]), made: keep.map(i => Z[i]), sides: keep.slice(1).map(() => [LOT, WALK]), lot: true }); say.metres += e1 - e0; say.runs++; };
      for (const h of shut) { const a = h.s - 1.4, b = h.s + 1.4; if (a < s0 || b > s1 || way.some(e => e.a < b + 0.2 && e.b > a - 0.2)) continue; const [F0, , T0] = over(a), [F1, , T1] = over(b); if (Math.min(T0, T1) - Math.max(F0, F1) < GATE) continue; gates.push({ x: h.x, z: h.z, y: (F0 + F1) / 2, out: [-h.nx, -h.nz], code: made(h.s) }); say.gates++; }
      flat(from, s0);
      for (const h of way) {
        const c = clamp((h.a + h.b) / 2, s0, s1), [F, H] = over(c), v = H - F; if (h.b < s0 + 0.2 || h.a > s1 - 0.2) continue; h.a = Math.max(h.a, at0 + 0.02); h.b = Math.min(h.b, s1); if (h.b - h.a < 0.9) continue;
        if (h.car) { const e = clamp(h.y, F, H); h.deep = Math.max(0.6, h.w - 0.1); h.end = () => e; say.garages++; }
        else { const stoop = Math.max(0, h.door.d.y - H) * 1.5, room = h.w - stoop - 0.6; h.deep = clamp(1.65 * v, 0.4, Math.max(0.95 * v, room)); if (room < 0.95 * v) say.tight++; h.end = s => over(s)[1]; say.openings++; const p = S1(c), q = r[clamp(Math.round((c - s0) / (s1 - s0 || 1) * (m - 1)), 0, m - 1)], f = climb(h.door, h.deep); flights.push({ door: h.door.d, p: [[p[0] + q.dz * 0.1, p[1] - q.dx * 0.1] /* the first riser stands on the sidewalk */, [p[0] - q.dz * f, p[1] + q.dx * f]], t: { highway: 'steps', width: String(Math.round((h.b - h.a - 0.4) * 10) / 10), ...stuff(h.door, f) }, n: 0, lot: true }); }
        flush(at0, open, h.a, h); flat(h.a, h.b); at0 = h.b; open = h; }
      flush(at0, open, s1, at0 < s1 - 0.25 ? turn(s1, 1) : null); from = s1; say.high = Math.max(say.high, ...hi.map((y, i) => y - lo[i])); }
    flat(from, len); free(); }
  // One flight to a door: the one through a wall, or the longest over the bank.
  const best = new Map(); for (const f of flights) if (!f.free) best.set(f.door, f); for (const f of flights) if (f.free) { const b = best.get(f.door); if (!b || b.free && b.long < f.long) best.set(f.door, f); }
  const one = [];
  for (const flight of flights) {
    const { door: d, free, long, ...f } = flight;
    if (free && best.get(d) !== flight) { say.climbs--; continue; }
    if (d.z >= COUNTY && d.recess > 0) {
      // A tread belongs on the street side of the jamb. Stop even its
      // closest corner outside, leaving the recessed landing clear.
      const [a, b] = f.p, [nx, nz] = d.out, length = dist(a, b);
      const normal = q => (q[0] - d.x) * nx + (q[1] - d.z) * nz;
      const span = Math.abs((b[0] - a[0]) * nz - (b[1] - a[1]) * nx) / (length || 1);
      const edge = d.recess + 0.18 + 0.5 * Number(f.t.width) * span;
      const from = normal(a), end = normal(b);
      if (end < edge) {
        const t = (from - edge) / Math.max(from - end, 0.01);
        if (length * t < 0.55) { if (free) say.climbs--; continue; }
        f.p[1] = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      }
    }
    one.push(f);
  }
  say.steep = steep.length; say.metres = Math.round(say.metres); say.high = +say.high.toFixed(1); return { lines: out, flights: one, gates, steep, say };
}

// Every front door and garage of these sheets as the page draws them (the rules of tools/bake/life/doors.mjs, once for the whole city). -> Map name -> [{ x, z, y: sill, kind, out }]
export async function frontDoors(names) {
  const fs = await import('node:fs'), { unpack } = await import('../pack.mjs'), { GRID, boxOf } = await import('../../../src/world/sheets.js'), { openings } = await import('../../../src/world/buildings/openings.js'), { houseSections } = await import('./sections.mjs'), { centre, recordOf, sampler } = await import('../../../src/world/town/record.js'), { openShops } = await import('../../../src/world/buildings/shops.js');
  const read = async f => unpack(fs.readFileSync('public/world/' + f)), shopFile = process.env.SF_HOMES && process.env.SF_HOMES + '/shops.bin', shops = openShops(shopFile ? await unpack(fs.readFileSync(shopFile)) : await read('shops.bin')), l = (process.env.SF_LAND ? await unpack(fs.readFileSync(process.env.SF_LAND)) : await read('land.bin')).find(q => q.data.city), at = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }), out = new Map(names.map(n => [n, []])), box = names.map(n => [n, boxOf(n)]), M = 24; let bad = 0;
  for await (const { table: T, south } of houseSections()) { const shop = south ? shops.south : shops.city; for (let i = 0; i < T.n; i++) { const [x, z] = centre(T, i), to = box.filter(([, b]) => x > b[0] - M && x < b[2] + M && z > b[1] - M && z < b[3] + M); if (!to.length) continue; const own = shop.get(T.from + i); let r = recordOf(T, T.from + i, at), L; if (own) r = { ...r, shops: own }; try { L = openings(r, { survey: true }); } catch { bad++; continue; } const c = Math.cos(r.a), sn = Math.sin(r.a);
    for (const d of L) { if (d.kind !== 'door' && d.kind !== 'garage' || d.over) continue; const u = (d.a[0] + d.b[0]) / 2, v = (d.a[1] + d.b[1]) / 2, o = { x: r.o[0] + u * c + v * sn, z: r.o[1] - u * sn + v * c, y: r.y + (d.floor ?? d.y0), kind: d.kind, width: dist(d.a, d.b), recess: doorReach(r, d), owner: `${T.o[i * 2]},${T.o[i * 2 + 1]}`, out: [d.n[0] * c + d.n[1] * sn, -d.n[0] * sn + d.n[1] * c] }; for (const [n] of to) out.get(n).push(o); } } }
  void GRID; if (bad) console.log(bad, 'houses without doors'); return out;
}
