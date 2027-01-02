// What the shots of the minute have in common: rows of places and looks that become camera points on the calmest way through them (../smooth.mjs).
import { curve } from '../../../src/app/film/plan.js'; import { calmest } from '../smooth.mjs';
const { sin, cos, PI, hypot, atan2, asin, min, max, floor } = Math, D = PI / 180;
export const add = (a, ...b) => a.map((v, i) => v + b.reduce((s, q) => s + q[i], 0)), mul = (a, k) => a.map(v => v * k), sub = (a, b) => a.map((v, i) => v - b[i]), r4 = L => L.map(v => +v.toFixed(4)), r2 = v => +v.toFixed(2);
export const dir = (h, p = 0) => [sin(h * D) * cos(p * D), sin(p * D), -cos(h * D) * cos(p * D)], facing = d => [atan2(d[0], -d[2]) / D, asin(d[1] / hypot(...d)) / D]; // degrees from north to the east, degrees upwards
export const line = (L, tame = true) => { const c = L[0].slice(1).map((_, k) => curve(L.map(r => r[0]), L.map(r => r[k + 1]), false, tame)); return t => c.map(f => f(t)); }; // rows [second, numbers...] -> numbers at a second
export const leg = pts => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + hypot(...sub(pts[i], pts[i - 1]))); const c = [0, 1, 2].map(k => curve(s, pts.map(p => p[k]), true, false)), f = m => c.map(q => q(m)); f.long = s.at(-1); return f; }; // a round line through places, by metres, that does not come to rest at its ends
// Metres gone at a second. rows: [second, metres a second]. f.long: how far that leads
export const pace = rows => { const v = curve(rows.map(r => r[0]), rows.map(r => r[1]), false, true), a = rows[0][0], b = rows.at(-1)[0], n = 1200, h = (b - a) / n, S = [0]; for (let i = 0; i < n; i++) S.push(S[i] + (v(a + i * h) + v(a + (i + 1) * h)) / 2 * h); const f = t => { const u = min(1, max(0, (t - a) / (b - a))), i = min(n - 1, floor(u * n)), k = u * n - i; return S[i] + (S[i + 1] - S[i]) * k; }; f.long = S[n]; return f; };
// way: [second, x, y, z, room, far]: room: metres the way may pass from it, far: metres to what is looked at there, from which follows how much hurry is calm. looks: [second, heading, pitch, degrees of room]. → camera points, one every tenth of a second
export function camera({ way, looks, from, to, lens }) {
  const at = calmest(way.map(([t, x, y, z, room, far]) => ({ t, v: [x, y, z], room, ease: 1.7 * far })), { from, to }), gaze = calmest([...looks].sort((a, b) => a[0] - b[0]).map(([t, h, p, room = 1]) => ({ t, v: [h, p], room, ease: 45 })), { from, to }), P = [];
  const n = Math.round((to - from) * 10); for (let i = 0; i <= n; i++) { const t = min(to, from + i / 10), m = min(t, to - .02), far = max(6, 75 * hypot(...sub(at(m + .01), at(max(from, m - .01))))); P.push({ t: +t.toFixed(3), at: r4(at(t)), look: r4(add(at(t), mul(dir(...gaze(t)), far))) }); } // what it looks at is never nearer than it flies in a second and a half, or the view would swing between two points
  Object.assign(P[0], { lens, speed: 1, f: 0, shutter: 180 }); return { points: P, at, gaze };
}
// A number of the picture (hold, lift, ev, crisp …) that changes over the shot: rows [second, value], put onto the camera points
export const dial = (P, k, rows) => { for (const [t, v] of rows) { const q = P.find(p => Math.abs(p.t - t) < .004); if (q) q[k] = v; else P.push({ t: +t.toFixed(3), [k]: v }); } P.sort((a, b) => a.t - b.t); return P; };
