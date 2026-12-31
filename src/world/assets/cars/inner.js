// Where the inside of a car's body is: places under its skin, the edges of doors and windows, and the few numbers by which everything else is put in. For cabin.js; metres in the frame of the car.
//   const K = inner(spec, shape)
//   K.side(z, y, d) -> [x, y, z, nx, ny, nz]   the right side of the body, d below its skin; the normal points into the car
//   K.belt(z)   height of the lower edge of the windows;   K.front(y), K.split(y), K.rear(y)   z of the gaps of the doors;   K.loops   the windows from the front, each { edge, belt }: lists of [a, b, outA, outB, z, y] in the chart of the body
import { E } from './mesh.js';

const { hypot, max, min, abs } = Math;
const along = (L, x, k = 0) => { const n = L[0].length; if (x <= L[0][k]) return L[0]; for (let i = 1; i < L.length; i++) if (x <= L[i][k]) { const t = (x - L[i - 1][k]) / (L[i][k] - L[i - 1][k] || 1); return Array.from({ length: n }, (_, j) => L[i - 1][j] + (L[i][j] - L[i - 1][j]) * t); } return L.at(-1); };

export function inner(o, sh) {
  const L2 = o.L / 2, wr = sh.wrap, c = o.cabin ?? {}, g = o.glass, at = (ch, a, b, d = 0) => { const H = ch.at(a, b); return [H[0] - H[3] * d, H[1] - H[4] * d, H[2] - H[5] * d - L2, -H[3], -H[4], -H[5]]; }, side = (z, y, d = 0) => { const q = sh.W([z + L2, y]); return at(wr, q[0], q[1], d); };
  const loops = sh.P.side.win.map(l => {
    const n = l.length, sg = l.reduce((s, p, i) => { const q = l[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1, P = l.map((p, i) => { const a = l[(i + n - 1) % n], b = l[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], w = hypot(x, y) || 1, H = at(wr, p[0], p[1]); return [p[0], p[1], sg * y / w, -sg * x / w, H[2], H[1], p[2]]; }), low = P.map(p => p[6] === E.BELT);
    let k = low.findIndex((v, i) => !v && low[(i + n - 1) % n]); if (k < 0) k = 0; const R = [...P.slice(k), ...P.slice(0, k)], m = R.findIndex(p => p[6] === E.BELT), edge = R.slice(0, m), belt = R.slice(m), full = (L, d) => { const u = [L[0]]; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], q = Math.ceil(hypot(a[0] - b[0], a[1] - b[1]) / d); for (let j = 1; j <= q; j++) u.push(a.map((v, e) => v + (b[e] - v) * j / q)); } return u; };
    return { edge: full([belt.at(-1), ...edge, belt[0]], 0.022), belt: full([edge.at(-1), ...belt, edge[0]], 0.03), z0: min(...P.map(p => p[4])), z1: max(...P.map(p => p[4])), top: max(...P.map(p => p[5])) };
  });
  const low = loops.flatMap(l => l.belt.slice(1, -1).map(p => [p[4], p[5]])).sort((a, b) => a[0] - b[0]), belt = z => along(low, z)[1], line = L => { const P = (L ?? []).map(p => { const H = at(wr, p[0], p[1]); return [H[1], H[2]]; }).sort((a, b) => a[0] - b[0]); return P.length ? y => along(P, y)[1] : null; };
  // Upright edges of a window as functions of the height: chart points.
  const edgeAt = (i, front) => { const l = loops[i], zm = (l.z0 + l.z1) / 2, P = l.edge.filter(p => (front ? p[2] < -0.3 : p[2] > 0.3) && (front ? p[4] < zm : p[4] > zm)).map(p => [p[5], ...p.slice(0, 4), p[4]]).sort((a, b) => a[0] - b[0]); return P.length ? y => along(P, y) : null; };
  // The same as places along the chart, by the height in it, for whatever runs on past the window.
  const rail = (i, front) => { const l = loops[i], zm = (l.z0 + l.z1) / 2, P = l.edge.filter(p => (front ? p[2] < -0.3 : p[2] > 0.3) && (front ? p[4] < zm : p[4] > zm)).map(p => [p[1], p[0]]).sort((a, b) => a[0] - b[0]); return P.length ? b => along(P, b)[1] : null; };
  const scr = sh.P.screen[0].filter(p => p[0] > 0.3 && p[1] > 0.12).map(p => { const H = at(sh.screen, p[0], p[1]); return [H[1], p[0], p[1]]; }).sort((a, b) => a[0] - b[0]);
  const w0 = g.base, zs = sh.skin.wind.c0.at(w0) - L2, yt = w0 - (c.drop ?? 0.055), zr = (c.dash ?? zs + L2 + 0.42) - L2, s = c.seats ?? { front: [2.12, 0.52], rear: [2.93, 0.55] };
  const half = side(zr, min(yt - 0.05, 0.9))[0] - 0.100; // from the middle to the end of the dashboard at its edge
  const F = line(sh.doorFront), S = line(sh.doorSplit), R = line(sh.doorRear), pane = (a, b) => { if (!a || !b) return -1; const m = (a(1.1) + b(1.1)) / 2; return loops.findIndex(l => l.z0 < m && l.z1 > m); };
  return { win: [pane(F, S), pane(S, R)] /* which window belongs to the front door, which to the one behind */, rail, half, floor: s.front[1] - 0.32 /* the soles of whoever sits in front */, o, sh, c, L2, at, side, loops, belt, front: F, split: S, rear: R, edgeAt, screen: y => along(scr, y), roof: (x, z, d = 0.045) => { const H = sh.skin.fromTop(abs(x), z + L2); return [x, H[1] - H[4] * d, H[2] - H[5] * d - L2, -H[3] * (x < 0 ? -1 : 1), -H[4], -H[5]]; }, wind: y => sh.skin.wind.c0.at(y) - L2, w0, zs, yt, zr, px: c.px ?? 0.37, wheel: [-(c.px ?? 0.37), yt - 0.03, zr + 0.18], tilt: -0.42, seat: [s.front[0] - L2, s.front[1]], bench: s.rear ? [s.rear[0] - L2, s.rear[1]] : null, tone: c.tone ?? '#2a2b2d', trim: c.trim ?? '#2b2c2e' };
}
