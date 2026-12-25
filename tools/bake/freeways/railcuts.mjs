// The mouths of the city's rail tunnels, and the open cuts in which the tracks climb from them to the street: for each a line midway between its two tracks, from inside the tunnel out into the open. In Duboce Avenue every track has a cut of its own, for one of them dives much deeper.
//   railcuts()   list like that of crossings.mjs: { line, parts, length, city: 'under', rail: true, called, two, tracks: [line, line], mouth: metres along the line }
import { load } from '../../data/index.mjs';
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), key = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
// at: where the map lets both tracks go below ground; out, in: metres of line outside and inside.
export const PORTALS = [
  { name: 'Duboce Avenue portal, south track', at: [[-649.3, 3548.9]], out: 150, in: 60 },
  { name: 'Sunset Tunnel, east', at: [[-1294.7, 3586.9], [-1295.0, 3583.9]], out: 110, in: 60 },
  { name: 'Sunset Tunnel, west', at: [[-2543.0, 3907.6], [-2543.8, 3904.3]], out: 96, in: 60 },
  { name: 'Twin Peaks Tunnel, west', at: [[-4000.3, 6696.3], [-4002.9, 6694.6]], out: 70, in: 40 },
  { name: 'Embarcadero portal', at: [[2536.3, 1033.2], [2527.9, 1035.8]], out: 150, in: 60 },
  { name: 'Fourth Street portal', at: [[1822.8, 2342.3], [1825.8, 2339.3]], out: 150, in: 60 },
  { name: 'San Jose Avenue, south', at: [[-1342.2, 7813.4], [-1348.6, 7815.3]], out: 90, in: 20 },
  { name: 'San Jose Avenue, north', at: [[-1320.3, 7758.8], [-1324.0, 7756.7]], out: 90, in: 20 },
  { name: 'Duboce Avenue portal, north track', at: [[-649.6, 3545.1]], out: 150, in: 60 }
];
let net; const ways = () => net ??= load('rails').filter(t => t.line?.length > 1 && /^(light_rail|rail|subway|tram)$/.test(t.kind));
// The track that runs on from a place, inside or outside, as straight as it can, so many metres far.
function follow(p, deep, far) {
  const out = [p]; let d = 0, last = null, dir = null, here = p, first = true; while (d < far) {
    let best = null; for (const t of ways()) for (const L of [t.line, [...t.line].reverse()]) { if (t === last) continue; const i = L.findIndex(q => dist(q, here) < (first ? 0.4 : 0.15)); if (i < 0 || i >= L.length - 1) continue; if (first && !!t.tunnel !== deep) continue; const l = dist(L[i], L[i + 1]) || 1, u = [(L[i + 1][0] - L[i][0]) / l, (L[i + 1][1] - L[i][1]) / l], c = dir ? u[0] * dir[0] + u[1] * dir[1] : 1; if (c < 0.9) continue; if (!best || c > best.c) best = { c, L, i, t }; }
    if (!best) break; for (let k = best.i + 1; k < best.L.length && d < far; k++) { const a = best.L[k - 1], b = best.L[k], l = dist(a, b); if (l < 0.01) continue; dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; const m = Math.min(l, far - d); out.push([a[0] + dir[0] * m, a[1] + dir[1] * m]); d += m; } here = out.at(-1); last = best.t; first = false; if (key(here) === key(p)) break; } return out;
}
const lengths = P => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i - 1], P[i])); return L; };
// The point of a line nearest to a place.
const nearest = (P, q) => { let best = P[0], d = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))), c = [a[0] + dx * t, a[1] + dz * t], e = dist(c, q); if (e < d) { d = e; best = c; } } return [best, d]; };
export function railcuts() {
  return PORTALS.map(p => { const tracks = p.at.map(q => { const a = follow(q, true, p.in), b = follow(q, false, p.out); return [...a.slice(1).reverse(), ...b]; }), [A, B = A] = tracks, L = lengths(A), line = []; let run = 0; for (let s = 0, i = 1; s <= L.at(-1); s += 2) { while (i < A.length - 1 && L[i] < s) i++; const t = Math.min(1, (s - L[i - 1]) / (L[i] - L[i - 1] || 1)), q = [A[i - 1][0] + (A[i][0] - A[i - 1][0]) * t, A[i - 1][1] + (A[i][1] - A[i - 1][1]) * t], [r, d] = nearest(B, q); if (d > 14) break; line.push([(q[0] + r[0]) / 2, (q[1] + r[1]) / 2]); }
    const M = lengths(line), at = [0, 1].map(k => (p.at[0][k] + p.at.at(-1)[k]) / 2); let mouth = 0, d = 1e9; line.forEach((q, i) => { const e = dist(q, at); if (e < d) { d = e; mouth = M[i]; } }); void run; return { line, parts: [{ from: 0, to: M.at(-1), name: p.name, kind: 'rail', bridge: null, tunnel: null, layer: 0, lanes: 0 }], length: M.at(-1), main: false, city: 'under', rail: true, called: p.name, two: tracks.length > 1, tracks, mouth }; });
}
