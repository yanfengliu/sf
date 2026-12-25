// Could one look into a room from outside without looking through a window? From the inner face of every outside wall of every room a level line goes out, at the foot, half way up and under the ceiling, and from the ceilings of the highest rooms one goes straight up.
// Some surface of the house as it is drawn (buildings/house.js) has to lie before it and show its back; where none does, the floor would stand in the open. Used by check.mjs.
import { build } from '../../../src/world/buildings/house.js'; import { holds } from '../../../src/world/interiors/shape.js'; import { groundOf } from '../../../src/world/buildings/levels.js';

const CELL = 0.5; // m, squares the surfaces are sorted into
// The triangles of a house in the metres of its record. meets(o, d): what lies on the line from o = [u, y, v] along d, level or straight up. -> { covered, far, n }: the first surface shows its back, or the line leaves more solids than it enters (the foot of a chimney under the roof does not count); its distance and normal, or far null
function surfaces(r) {
  const g = build(r, 0), co = Math.cos(r.a), si = Math.sin(r.a), n = g.pos.length / 3, V = new Float64Array(n * 3), I = g.idx ?? g.index, bins = new Map(); let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
  for (let i = 0; i < n; i++) { const dx = g.pos[i * 3] - r.o[0], dz = g.pos[i * 3 + 2] - r.o[1], u = dx * co - dz * si, v = dx * si + dz * co; V[i * 3] = u; V[i * 3 + 1] = g.pos[i * 3 + 1] - r.y; V[i * 3 + 2] = v; u0 = Math.min(u0, u); v0 = Math.min(v0, v); u1 = Math.max(u1, u); v1 = Math.max(v1, v); }
  const nx = Math.ceil((u1 - u0) / CELL) + 1, nz = Math.ceil((v1 - v0) / CELL) + 1, reach = Math.hypot(u1 - u0, v1 - v0) + 2, col = u => Math.floor((u - u0) / CELL), row = v => Math.floor((v - v0) / CELL);
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], x0 = col(Math.min(V[a], V[b], V[c])), x1 = col(Math.max(V[a], V[b], V[c])), z0 = row(Math.min(V[a + 2], V[b + 2], V[c + 2])), z1 = row(Math.max(V[a + 2], V[b + 2], V[c + 2])); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const k = z * nx + x; (bins.get(k) ?? bins.set(k, []).get(k)).push(t); } }
  return (o, d) => {
    const done = new Set(), seen = new Set(), best = { covered: false, far: null, n: null }; let back = false, sum = 0, far = 1e9; const look = k => { if (seen.has(k)) return; seen.add(k); for (const t of bins.get(k) ?? []) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = V[b] - V[a], ay = V[b + 1] - V[a + 1], az = V[b + 2] - V[a + 2], bx = V[c] - V[a], by = V[c + 1] - V[a + 1], bz = V[c + 2] - V[a + 2], mx = ay * bz - az * by, my = az * bx - ax * bz, mz = ax * by - ay * bx, l = mx * mx + my * my + mz * mz, dn = mx * d[0] + my * d[1] + mz * d[2]; if (l < 1e-14 || Math.abs(dn) < 1e-3 * Math.sqrt(l) || done.has(t)) continue;
      const w = ((V[a] - o[0]) * mx + (V[a + 1] - o[1]) * my + (V[a + 2] - o[2]) * mz) / dn; if (w < (dn > 0 ? -0.05 : 0.02)) continue; const px = o[0] + d[0] * w - V[a], py = o[1] + d[1] * w - V[a + 1], pz = o[2] + d[2] * w - V[a + 2], q = ((ay * pz - az * py) * mx + (az * px - ax * pz) * my + (ax * py - ay * px) * mz) / l, p = ((py * bz - pz * by) * mx + (pz * bx - px * bz) * my + (px * by - py * bx) * mz) / l;
      if (p >= 0 && q >= 0 && p + q < 1) { done.add(t); sum += dn > 0 ? 1 : -1; } if (w < far && p >= -1e-3 && q >= -1e-3 && p + q <= 1.001) { far = w; back = dn > 0; const s = Math.sqrt(l); best.far = w; best.n = [mx / s, my / s, mz / s]; } } };
    if (d[1]) look(row(o[2]) * nx + col(o[0])); else for (let s = 0; s <= reach && !(back && far < s - CELL * 1.5); s += CELL * 0.4) { const x = col(o[0] + d[0] * s), z = row(o[2] + d[2] * s); if (x >= 0 && z >= 0 && x < nx && z < nz) look(z * nx + x); else if (s > 1) break; }
    best.covered = back || sum > 0; return best;
  };
}

// G: what layout() gives for the house. -> { walls, wallsBare, tops, topsBare, list: what is wrong and where }
export function lookout(r, { P, W }) {
  const S = P.S, meets = surfaces(r), out = { walls: 0, wallsBare: 0, tops: 0, topsBare: 0, list: [] }, m = r.ring.length, along = r.ring.map((_, i) => groundOf(r, i)), wide = r.ring.map((p, i) => Math.hypot(r.ring[(i + 1) % m][0] - p[0], r.ring[(i + 1) % m][1] - p[1])), party = S.kinds.filter(k => k.k === 'p');
  const crossing = (o, d) => { let far = 1e9, g = -1e9; r.ring.forEach((a, i) => { const b = r.ring[(i + 1) % m], ex = b[0] - a[0], ez = b[1] - a[1], D = d[0] * ez - d[2] * ex; if (Math.abs(D) < 1e-9) return; const t = ((a[0] - o[0]) * ez - (a[1] - o[2]) * ex) / D, k = ((a[0] - o[0]) * d[2] - (a[1] - o[2]) * d[0]) / D; if (t > 0.05 && t < far && k >= 0 && k <= 1) { far = t; g = along[i](k * wide[i]); } }); return [far, g]; }; // where the line leaves the outline, and how high the ground lies there
  const soil = o => { let best = 1.2, y = -1e9; r.ring.forEach((a, i) => { const j = (i + 1) % m, b = r.ring[j], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((o[0] - a[0]) * dx + (o[2] - a[1]) * dz) / (dx * dx + dz * dz || 1))), e = Math.hypot(a[0] + dx * k - o[0], a[1] + dz * k - o[2]); if (e < best) { best = e; y = along[i](k * wide[i]); } }); return y; };
  const near = (l, x, z) => { let e = 1e9; for (const p of l.loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], dx = p[i][0] - a[0], dz = p[i][1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z)); } return e; };
  const beside = (x, z) => party.some(k => { const l = Math.hypot(k.b[0] - k.a[0], k.b[1] - k.a[1]) || 1, tx = (k.b[0] - k.a[0]) / l, tz = (k.b[1] - k.a[1]) / l, e = (x - k.a[0]) * tx + (z - k.a[1]) * tz; return e > -200 && e < l + 200 && Math.abs((x - k.a[0]) * tz - (z - k.a[1]) * tx) < 450; }); // the house next door stands there
  for (const z of P.zones) {
    const M = W.get(z.id), l = P.at.get(z.k); if (!M?.segs?.length || /well|lift/.test(z.use ?? '')) continue; const at = (p, s, e) => M.segs.find(q => q !== s && Math.hypot(q[e][0] - p[0], q[e][1] - p[1]) < 3), say = (o, what, e) => { if (out.list.length < 400) out.list.push(`${z.name} ${z.id} ${what} at ${o.map(v => v.toFixed(2)).join(' ')}, ${e.far === null ? 'nothing before it' : 'sees the front of a surface ' + e.far.toFixed(2) + ' m away'}`); };
    const dents = l.dents ??= l.loops.flatMap(p => p.filter((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0; })); // corners that stand into the floor: a line from beside them may slip past the wall around the corner
    for (const s of M.segs) {
      if (s.to !== -1 || s.parts.some(p => p.to >= 0) || s.L < 200) continue; const before = at(s.a, s, 'b'), after = at(s.b, s, 'a'), g0 = before && before.t[0] * s.t[1] - before.t[1] * s.t[0] < -0.05 ? 360 : 60, g1 = after && s.t[0] * after.t[1] - s.t[1] * after.t[0] < -0.05 ? 360 : 60, L = s.L - g0 - g1; if (L < 40) continue;
      for (let i = 0, N = Math.max(1, Math.round(L / 500)); i <= N; i++) {
        const u = g0 + L * i / N, x = s.a[0] + s.t[0] * u, y = s.a[1] + s.t[1] * u; if ([...s.wins, ...s.doors].some(w => w.s0 < u + 80 && w.s1 > u - 80) || near(l, x, y) > 40 || dents.some(c => Math.hypot(c[0] - x, c[1] - y) < 420) || beside(x, y)) continue;
        const f = s.foot?.find(f => f[0] < u + 5 && f[1] > u - 5), low = Math.max(f ? f[2] / 1000 : s.cap !== undefined ? s.cap / 1000 : 0, 0), c = s.top?.find(q => q[1] > u) ?? s.top?.at(-1), high = c ? (c[2] + (c[3] - c[2]) * (u - c[0]) / (c[1] - c[0])) / 1000 : s.low !== undefined ? s.low / 1000 : z.h, a = S.house(x, y), b = S.house(x - s.n[0] * 1000, y - s.n[1] * 1000), d = [b[0] - a[0], 0, b[1] - a[1]];
        const [far, dirt] = crossing([a[0], 0, a[1]], d), earth = Math.max(S.ground(x - s.n[0] * 400, y - s.n[1] * 400), soil([a[0], 0, a[1]])) + (far > 0.9 && far < 1e9 ? 0.4 : 0.03);
        for (const h of [low + 0.04, low + 0.3, (low + high) / 2, high - 0.3, high - 0.05]) { const o = [a[0], z.y + h, a[1]]; if (o[1] < earth) continue; out.walls++; const e = meets(o, d); if (!e.covered && !(e.far === null && far > 0.45 && dirt > o[1] - 0.15)) { out.wallsBare++; say(o, 'wall', e); } }
      }
    }
    if (P.zones.some(q => q.k === z.k + 1 && q !== z && holds(q.loops, ...middle(z)))) continue; const [x0, z0, x1, z1] = M.segs.reduce((b, s) => [Math.min(b[0], s.a[0]), Math.min(b[1], s.a[1]), Math.max(b[2], s.a[0]), Math.max(b[3], s.a[1])], [1e9, 1e9, -1e9, -1e9]);
    for (let x = x0 + 250; x < x1; x += 700) for (let y = z0 + 250; y < z1; y += 700) { if (!holds(M.loops, x, y) || P.zones.some(q => q.k > z.k && holds(q.loops, x, y))) continue; const a = S.house(x, y), o = [a[0], z.y + (M.lid ? M.lid.at(x, y) / 1000 : z.h) - 0.02, a[1]]; out.tops++; const e = meets(o, [0, 1, 0]); if (!e.covered) { out.topsBare++; say(o, 'ceiling', e); } }
  }
  return out;
}
const middle = z => { const b = z.b ?? [0, 0, 0, 0]; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
