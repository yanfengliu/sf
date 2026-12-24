// Where people stand, look and stroll at the places without a roof: the free ground of each place, and what they look at there.
//   const A = await spots(sheet, g, W)         g: ground(sheet) of footways.mjs, W: the world of the simulation
//   A.area(l)                                  → { cells: Float32Array of x, z, room …, n, view: [x, z] | 'in' | 'out' | null, reach } for a place in the open, or the sidewalk in front of a door
//   A.free(x, z)                               may one stand here?       A.clear(ax, az, bx, bz) may one walk straight from here to there?
import { load } from '../../data/index.mjs'; import { AT } from '../../../src/life/world.js'; import { AIR } from '../../../src/life/where.js'; import { roll } from '../../../src/life/rand.js'; import { G } from './footways.mjs';
const hyp = Math.hypot, PAVED = new Set([G.WALK, G.MADE, G.STAIR, G.APRON]), OPEN = new Set([...PAVED, G.LOT, G.GREEN]);
// Named places that are more than a point. r: how far people spread, on: paved ground only or any; at: the middle where the point of the map is in the water or on a roof; view: what they look at.
const PLACES = [
  [/^the top of the crooked block/, { r: 17, at: [5, -58], view: [62, -70], on: PAVED }],
  [/^the foot of the crooked block/, { r: 24, at: [131, -80], view: [66, -70], on: PAVED }],
  [/^Fisherman's Wharf$/, { r: 170, on: PAVED, z: [-790, -640] }],
  [/^Ghirardelli Square$/, { r: 62, on: OPEN }],
  [/^Aquatic Cove$/, { r: 70, at: [-345, -668], view: [-330, -860], on: OPEN, low: 0.5 }],
  [/^Aquatic Park Historic/, { r: 60, at: [-300, -625], view: [-330, -860], on: OPEN }],
  [/^Hyde Street Harbor/, { r: 45, at: [140, -745], view: [150, -860], on: OPEN }],
  [/^the cable car turntable/, { r: 15, inner: 5.5, view: 'in', on: OPEN }],
  [/^Umbrella Alley/, { r: 16, on: OPEN }],
  [/^the corner of|^the steep block/, { r: 14, view: 'out', on: PAVED }],
  [/^View on Golden Gate|^the Vallejo steps/, { r: 12, view: [-900, -1500], on: OPEN }],
];
const KIND = { sight: { r: 16, on: OPEN }, spot: { r: 9, on: PAVED }, park: { r: 24, on: OPEN }, playground: { r: 12, on: OPEN, view: 'in' }, court: { r: 9, on: OPEN }, dogpark: { r: 18, on: OPEN }, beach: { r: 50, on: OPEN, low: 0.4 }, market: { r: 30, on: OPEN }, carpark: { r: 14, on: OPEN } };
const SHAPE = { playground: /play area/, court: /court/, dogpark: /dog/, park: /./ };

export async function spots(sheet, g, W) {
  const grounds = await load('grounds', { sheet, reach: 60 }), parks = await load('parks', { sheet, reach: 60 }), known = new Map(), low = v => !(v >= 0.45);
  const holds = (shape, x, z) => (shape ?? []).some(poly => { let k = false; const r = poly[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; });
  const wet = (x, z, h) => { const y = g.height(x, z); return y === y && y < h; }, free = (x, z, on = OPEN, h = 0.9) => on.has(g.kind(x, z)) && g.room(x, z, 'any') >= 0.33 && !wet(x, z, h);
  const clear = (ax, az, bx, bz) => { const d = hyp(bx - ax, bz - az), n = Math.ceil(d / 0.25); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (g.room(x, z, 'any') < 0.24 || !OPEN.has(g.kind(x, z)) || wet(x, z, 0.4)) return false; } return true; };
  // The free ground round a point: a place every half metre, moved about by chance so that nobody stands on a grid. Near something (a wall, a rail, the curb) counts more than in the middle of the way.
  const gather = (x, z, { r, inner = 0, on = OPEN, shape = null, low: h = 0.9, z: band = null }) => {
    const out = [], B = shape ? shape.flatMap(p => p[0]).reduce((b, [u, v]) => [Math.min(b[0], u), Math.min(b[1], v), Math.max(b[2], u), Math.max(b[3], v)], [1e9, 1e9, -1e9, -1e9]) : [x - r, z - r, x + r, z + r], step = Math.max(0.5, Math.sqrt((B[2] - B[0]) * (B[3] - B[1]) / 40000));
    for (let i = 0, u = B[0]; u < B[2]; u += step, i++) for (let j = 0, v = B[1]; v < B[3]; v += step, j++) { const a = u + roll(1, 'cell', i, j) * step, b = v + roll(2, 'cell', i, j) * step; if (shape ? !holds(shape, a, b) : hyp(a - x, b - z) > r || hyp(a - x, b - z) < inner) continue; if (band && (b < band[0] || b > band[1]) || !free(a, b, on, h)) continue; const paved = PAVED.has(g.kind(a, b)), side = paved ? Math.min(g.room(a, b, 'walk'), 1.6) : 1; if (paved && side < 0.3) continue; out.push(a, b, side); }
    return Float32Array.from(out);
  };
  const area = l => {
    let a = known.get(l); if (a) return a; const air = l < AT.HOME && AIR.has(W.kind(l)), name = air ? W.names[W.place.pname[l]] : '', own = air ? PLACES.find(([r]) => r.test(name))?.[1] : null, kind = air ? W.kind(l) : '', [x, z] = own?.at ?? W.xz(l); let q = own ?? (air ? KIND[kind] : null), shape = null;
    if (!own && SHAPE[kind]) { const fits = [...grounds.filter(s => SHAPE[kind].test(s.kind) && kind !== 'park'), ...(kind === 'park' ? parks : [])].filter(s => holds(s.shape, x, z)); shape = fits[0]?.shape ?? null; }
    if (!q) { const s = W.spot(l), [u, v] = s >= 0 ? W.walk.at(s) : [x, z]; q = { r: l >= AT.STOP ? 6 : 9, on: PAVED, view: l >= AT.STOP ? 'road' : null }; a = { cells: gather(u, v, q), x: u, z: v }; if (a.cells.length < 18) a.cells = gather(u, v, { ...q, r: 18 }); }
    else { a = { cells: gather(x, z, { ...q, shape }), x, z }; for (let r = 30; a.cells.length < 30 && r < 130; r *= 1.7) a.cells = gather(x, z, { ...q, shape: null, inner: 0, r, on: OPEN }); }
    a.n = a.cells.length / 3; a.view = q.view ?? null; a.name = name; a.kind = kind; known.set(l, a); return a;
  };
  return { area, free, clear, known };
}
