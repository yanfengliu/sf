// The high platforms between the tracks of the Embarcadero and of King Street, as regions/embarcadero draws them (plan.js: HIGH): riders of the streetcars wait up there, near the shelters first, and come up by the ramps at the ends.
// At 4th and King the two middle sections of the N fit the short platform. The T stops around the corner.
//   deckOf(name of a stop)          its platform, or null; .spots(g) → [x, z, room to the edge, metres to a shelter] with the ground plan of the sheet (footways.mjs), the nearest to a shelter first
//     .halt(xy, cum, at)            for a way of the timetable on its tracks ([x, z], metres so far, metres to the stop): where the front of a train of two cars stands beside the middle of the platform, and whether that lies on the left
//   raised(afirst, cxz, mid)        for the page: { ci, cy, ra, rxz, ry }: heights of all spots on a platform (1/50 m), and the ramps of the places they belong to: foot and top from the middle of the sheet, height of both
import { HIGH } from '../../../regions/embarcadero/plan.js'; import { roll } from '../../../src/life/rand.js'; import { FACTS } from '../../../src/world/life/models.js';
const STOP = { 'The Embarcadero & Folsom St': 'Folsom', 'The Embarcadero & Brannan St': 'Brannan', 'King St & 2nd St': '2nd and King', 'King St & 4th St': '4th and King' }, TRAIN = 45.8 /* metres: two cars */, EDGE = 0.8 /* metres kept from the edge: the yellow strip */, STEP = 0.42, EACH = 0.45 /* square metres for one person when it is full */, hyp = Math.hypot, mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const DECKS = HIGH.map(h => {
  // Its two long edges, and points between them: u along, v across, both 0 to 1.
  const side = h.deck.map(l => { const at = [0]; for (let i = 1; i < l.length; i++) at.push(at[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return u => { const d = u * at.at(-1); let i = 1; while (i < l.length - 1 && at[i] < d) i++; return mix(l[i - 1], l[i], (d - at[i - 1]) / (at[i] - at[i - 1] || 1)); }; }), at = (u, v) => mix(side[0](u), side[1](u), v), A = at(0, 0.5), Z = at(1, 0.5), long = hyp(Z[0] - A[0], Z[1] - A[1]), wide = hyp(side[0](0.5)[0] - side[1](0.5)[0], side[0](0.5)[1] - side[1](0.5)[1]), ux = (Z[0] - A[0]) / long, uz = (Z[1] - A[1]) / long;
  const high = (x, z) => { let up = 0, all = 0; for (const [X, W, y] of h.y) { const w = 1 / (hyp(X - x, W - z) ** 2 + 0.01); up += y * w; all += w; } return up / all; }, on = (x, z) => { const b = (x - A[0]) * ux + (z - A[1]) * uz, c = at(Math.max(0, Math.min(1, b / long)), 0.5); return b > 0 && b < long && Math.abs((x - c[0]) * -uz + (z - c[1]) * ux) < wide / 2; };
  const ramps = h.ramps.map(r => { const p = mix(r.ring[0][0], r.ring[1][0], 0.5), t = mix(r.ring[0].at(-1), r.ring[1].at(-1), 0.5), m = at(0.5, 0.5), out = hyp(p[0] - m[0], p[1] - m[1]) > hyp(t[0] - m[0], t[1] - m[1]), up = (x, z) => { const l = r.y.map(([X, W, y]) => [hyp(X - x, W - z), y]).sort((a, b) => a[0] - b[0]); return (l[0][1] + l[1][1]) / 2; }, [foot, top] = out ? [p, t] : [t, p]; return { foot, top, y: [up(...foot), up(...top)] }; });
  const spots = g => { const l = []; for (let i = 0, n = Math.floor((long - 1.6) / STEP); i <= n; i++) for (let j = 0, m = Math.floor((wide - 2 * EDGE) / STEP); j <= m; j++) {
    const v = (EDGE + j * (wide - 2 * EDGE) / m + (roll(1, 'across the deck', i, j) - 0.5) * 0.2) / wide, [x, z] = at((0.8 + i * STEP + (roll(1, 'along the deck', i, j) - 0.5) * 0.3) / long, v); if (g.room(x, z, 'any') < 0.35) continue; let roof = Infinity, off = false; for (const [X, W] of h.roofs) { const b = Math.abs((x - X) * ux + (z - W) * uz); roof = Math.min(roof, b); if (b < 2.2 && Math.abs((x - X) * -uz + (z - W) * ux) < 0.65) off = true; /* the bench and the back of the shelter */ } if (!off) l.push([x, z, Math.max(0.35, Math.min(v, 1 - v) * wide - 0.6), roof]); } return l.sort((p, q) => p[3] - q[3]); };
  // On King the service tracks extend past the dots at the ends of the timetable.
  // The following leg of the trip uses them to turn back. Bring them up to the platform first.
  const terminal = h.name === '4th and King', pole = Object.keys(STOP).find(k => STOP[k] === h.name);
  const along = (u, v) => [c0[0] + u * ux - v * uz, c0[1] + u * uz + v * ux];
  const extend = terminal ? (line, first) => {
    const offset = wide / 2 + FACTS.lrv.width / 2 + 0.1;
    if (first) line.unshift(along(32, -offset));
    else line.push(along(23, offset));
  } : null;
  const halt = (xy, cum, at) => { const [mx, mz] = c0; let low = 1e9, s = at, side = 0; for (let i = 1; i < xy.length; i++) { if (cum[i] < at - 160 || cum[i - 1] > at + 160) continue; const l = cum[i] - cum[i - 1] || 1, vx = (xy[i][0] - xy[i - 1][0]) / l, vz = (xy[i][1] - xy[i - 1][1]) / l, u = Math.max(0, Math.min(l, (mx - xy[i - 1][0]) * vx + (mz - xy[i - 1][1]) * vz)), dx = mx - xy[i - 1][0] - vx * u, dz = mz - xy[i - 1][1] - vz * u, d = hyp(dx, dz); if (d < low) { low = d; s = cum[i - 1] + u; side = dx * -vz + dz * vx; } } return low < wide / 2 + 3 ? { at: Math.min(cum.at(-1), s + (terminal ? FACTS.lrv.length : Math.min(TRAIN, long) / 2)), left: side < 0, short: terminal } : null; }, c0 = at(0.5, 0.5);
  // The only footway in the walking graph reaches the southwest ramp.
  return { name: h.name, pole, stop: terminal ? '4th St & King St/Caltrain' : pole, line: terminal ? 'N' : null, extend, along, ux, uz, halt, long, wide, high, on, ramps: terminal ? ramps.slice(1) : ramps, spots, room: Math.floor(long * (wide - 2 * EDGE) / EACH), middle: c0 };
}).filter(d => d.stop);
export { DECKS }; export const deckOf = name => DECKS.find(d => d.pole === name) ?? null;
const KING = deckOf('King St & 4th St');
// The map joins the two crossings halfway down the ramp. Cross both tracks beyond its foot,
// leaving room for the ends of both cars. Keep the painted crossings over the traffic lanes.
export function kingApproach(points, crossing) {
  const { along, middle: [x, z], ux, uz } = KING, uv = ([a, b]) => [(a - x) * ux + (b - z) * uz, (b - z) * ux - (a - x) * uz];
  const near = p => { const [u, v] = uv(p); return Math.abs(u - 17) < 2.5 && Math.abs(v) < 2; };
  const back = near(points.at(-1));
  if (!back && !near(points[0])) return null;
  const p = back ? [...points].reverse() : points, [u, v] = uv(p.at(-1)), start = along(24.8, 0);
  if (crossing && Math.abs(v) < 16) return null;
  const side = Math.sign(v), edge = side > 0 ? 22.8 : 10.3;
  const line = crossing ? [start, along(24.8, side * 6.3), along(edge, side * 6.3), p.at(-1)] : [start, p.at(-1)];
  return back ? line.reverse() : line;
}
export function raised(afirst, cxz, [mx, mz]) {
  const o = { ci: [], cy: [], ra: [], rxz: [], ry: [] }; for (let a = 0; a < afirst.length - 1; a++) { const c0 = afirst[a], d = afirst[a + 1] > c0 && DECKS.find(d => d.on(cxz[c0 * 2], cxz[c0 * 2 + 1])); if (!d) continue; for (let c = c0; c < afirst[a + 1]; c++) if (d.on(cxz[c * 2], cxz[c * 2 + 1])) { o.ci.push(c); o.cy.push(Math.round(d.high(cxz[c * 2], cxz[c * 2 + 1]) * 50)); } for (const r of d.ramps) { o.ra.push(a); o.rxz.push(r.foot[0] - mx, r.foot[1] - mz, r.top[0] - mx, r.top[1] - mz); o.ry.push(...r.y.map(y => Math.round(y * 50))); } } return o;
}
