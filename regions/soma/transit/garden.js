// What lies where in the park on the Transit Center: lawns, small buildings, free beds between them. park.js draws it. Own axes as in plan.js.
import { DOMES, HILLS, NORTHWALK, SOUTHWALK, deckLine, smooth } from './plan.js';

export const dice = s => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// lawns, as the aerial photograph shows them
export const LAWNS = [[[-207.2, -14], [-205.8, -18.4], [-200, -19.6], [-193, -17.6], [-184, -17.2], [-172.9, -18.2], [-172.9, 11.7], [-184, 11.6], [-193, 12.6], [-201, 13.2], [-205.8, 11.8], [-207.4, 7], [-207.2, -4]], [[-72, 3], [-70.5, -4], [-66, -9.5], [-56, -13.6], [-46, -13.8], [-39.4, -12], [-38.2, -4], [-38.4, 6], [-36, 13.4], [-44, 15.2], [-55, 16.3], [-64, 15.2], [-71, 12]]].map(P => smooth(P, 1.6, true));
// the small buildings: at [u0, v0, u1, v1], foot (the deck if left out), roof, top of the frame round it, cladding, colour of the roof
export const BOXES = [
  { at: [-172.8, -12.3, -160.6, 8], top: 35.87, rim: 36.6, wall: 0x8e9291, roof: 0xb5b4ae }, { at: [-160.6, -12.3, -153.8, 7.8], top: 34.93, rim: 35.1, wall: 0x46504f, roof: 0x93a1a4 }, { at: [-122.8, -5.4, -116.8, 4.6], top: 32.25, rim: 32.9, wall: 0x2d3837, roof: 0xc3c2bb }, { at: [-23, -5.4, -11.8, 5.3], top: 32.55, rim: 33.3, wall: 0x2d3837, roof: 0xc3c2bb },
  { at: [100.3, -5.3, 108, 7.8], top: 30.59, rim: 30.9, wall: 0x2d3837, roof: 0xb9b8b0 }, { at: [94.7, -5.3, 100.3, 4.4], top: 31.9, rim: 32.5, wall: 0x2d3837, roof: 0xc3c2bb }, { at: [190.8, -4.2, 198.7, 9.2], top: 32.59, rim: 33.2, wall: 0x2d3837, roof: 0xc3c2bb }, { at: [198.7, -1.4, 201.2, 6.4], foot: 29.3, top: 29.62, rim: 29.7, wall: 0x8e9291, roof: 0xa9aaa4 },
  { at: [-219.3, -9.4, -214.4, 5.2], foot: 3, top: 29.65, rim: 30.2, wall: 0x9c9e99, roof: 0xa9aaa4 }, { at: [44.4, 8.9, 50.6, 12.5], foot: 28.9, top: 29.29, rim: 29.35, wall: 0x6b4e33, roof: 0xb5b4ae }, { at: [44.4, 13.3, 50.6, 17.1], foot: 28.9, top: 29.32, rim: 29.38, wall: 0x6b4e33, roof: 0xb5b4ae }, { at: [61, -31.3, 69.5, -25.4], foot: 25, top: 31.68, rim: 31.8, wall: 0xa6aaa9, roof: 0xb5b4ae },
];
export const PLAY = [-11.6, 12.2]; // the rings of the playground
const FLOORS = [[-172.8, -19, -146.4, 13.8], [-12, -5.2, 22, 5], [21, -4.3, 66, 4.3], [31.2, -13.4, 52.2, 18.2], [28, -40, 70.5, -17], [-39.2, -9.4, -22.6, 7.7], [98.6, -29.8, 104.4, -19.6], [-98, -18, -95.8, 15.4], [-126.4, -14, -122.8, 13.4], [-31.4, -13.6, -28.2, 14.6], [92, 4.6, 94, 17.6], ...BOXES.map(b => b.at)];
export const WAYS = [[smooth(NORTHWALK, 3), 2.42], [smooth(SOUTHWALK, 3), 1.72]];
const EDGE = deckLine(3).map(([u, v, a, b]) => [u - a * 0.33, v - b * 0.33]), to = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); };
const near = (p, L, closed) => { let d = 1e9; for (let i = closed ? 0 : 1; i < L.length; i++) { const a = L[(i || L.length) - 1], b = L[i]; if (Math.min(a[0], b[0]) - d > p[0] || Math.max(a[0], b[0]) + d < p[0]) continue; d = Math.min(d, to(p, a, b)); } return d; };
const inside = (P, u, v) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
// from where to where the park reaches at u
export const span = u => { let lo = 1e9, hi = -1e9; for (let i = 0; i < EDGE.length; i++) { const p = EDGE[i], q = EDGE[(i + 1) % EDGE.length]; if ((p[0] - u) * (q[0] - u) <= 0 && p[0] !== q[0]) { const v = p[1] + (q[1] - p[1]) * (u - p[0]) / (q[0] - p[0]); lo = Math.min(lo, v); hi = Math.max(hi, v); } } return [lo, hi]; };
export const REACH = [Math.min(...EDGE.map(p => p[0])), Math.max(...EDGE.map(p => p[0]))];
// How many metres of bed lie round a place: 0 or less where a walk, a lawn, a building or the wall is
export function room(u, v) {
  if (!inside(EDGE, u, v)) return -1; let d = near([u, v], EDGE, true); for (const [a, b, c, e] of FLOORS) { const x = Math.max(a - u, 0, u - c), y = Math.max(b - v, 0, v - e); d = Math.min(d, Math.hypot(x, y)); if (d <= 0) return 0; }
  for (const g of DOMES) d = Math.min(d, (Math.hypot((u - g.at[0]) / (g.palms ? 13.4 : 12.9), (v - g.at[1]) / (g.palms ? 9.3 : 9.8)) - 1) * 9.3); for (const h of HILLS) d = Math.min(d, (Math.hypot((u - h.at[0]) / h.r[0], (v - h.at[1]) / h.r[1]) - 1) * h.r[1]); d = Math.min(d, Math.hypot((u - PLAY[0]) / 5.9, (v - PLAY[1]) / 4.3) * 5 - 5); if (d <= 0) return 0;
  for (const [L, w] of WAYS) d = Math.min(d, near([u, v], L, false) - w); if (d <= 0) return 0; for (const L of LAWNS) { if (inside(L, u, v)) return 0; d = Math.min(d, near([u, v], L, true)); } return Math.max(0, d);
}

// ---- low plants in the free beds between the measured crowns, close together and only a little away from the walks. Its answer is written down in trees.js, so that the page need not work it out.
export function scatter(trees, most = 640) {
  const out = [], taken = []; for (const [k, L] of Object.entries(trees)) for (const [u, v, , r] of L) taken.push([u, v, k === 'shrub' ? r : 0.9]);
  const rnd = dice(4242), low = [['shrub', 1.1, 1], ['shrub', 1.7, 1.15], ['shrub', 0.9, 0.95], ['juniper', 1.3, 1.2], ['shrub', 2.3, 1.3], ['cordyline', 1.5, 0.8]];
  for (let i = 0; i < 9000 && out.length < most; i++) { const u = REACH[0] + (REACH[1] - REACH[0]) * rnd(), v = -30 + 60 * rnd(), k = low[Math.floor(rnd() * low.length * 0.999)], s = 0.8 + 0.45 * rnd(), r = k[2] * s; if (room(u, v) < 0.62 * r + 0.1 || taken.some(t => Math.abs(t[0] - u) < 3 && Math.hypot(t[0] - u, t[1] - v) < 0.72 * r + t[2] * 0.75)) continue; taken.push([u, v, r]); out.push([k[0], +u.toFixed(1), +v.toFixed(1), +(k[1] * s).toFixed(1), +r.toFixed(2)]); }
  return out;
}
