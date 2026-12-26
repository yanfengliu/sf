// Where people stand, look and stroll at the places without a roof: the free ground of each place, and what they look at there.
//   const A = await spots(sheet, g, W)         g: ground(sheet) of footways.mjs, W: the world of the simulation
//   A.area(l)                                  → { cells: Float32Array of x, z, room …, n, view: [x, z] | 'in' | 'out' | null, reach } for a place in the open, or the sidewalk in front of a door
//   A.free(x, z)                               may one stand here?       A.clear(ax, az, bx, bz) may one walk straight from here to there?
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from '../../data/lib.mjs'; import { load } from '../../data/index.mjs'; import { AT } from '../../../src/life/world.js'; import { openAir } from '../../../src/life/where.js'; import { roll } from '../../../src/life/rand.js'; import { G } from './footways.mjs'; import { hands } from '../../lib/hand.mjs'; import { STONES } from '../../../src/world/ground/made.js'; import { SPOTS } from './gate.mjs';
const hyp = Math.hypot, PAVED = new Set([G.WALK, G.MADE, G.STAIR, G.APRON]), OPEN = new Set([...PAVED, G.LOT, G.GREEN]);
const WALKED = new Set([G.WALK, G.MADE, G.STAIR]);
// Of what was laid by hand: 1 one walks on it, 2 a lawn, 3 nobody stands there (beds, water, raked gravel, the ground under stairs).
const NEVER = /\b(lake|pond|pool|fountain|basin|reservoir|lagoon|marsh|tank|baths|creek)\b|^water|dry (garden|stream)|pagoda, (gravel|kerb)|grating|light well|under the net|kerb of|slope|streetcar tracks|under the (?!trees)/i, AROUND = /\b(round|over|beside|before) the\b/i, LAWN = STONES.indexOf('lawn'), sort = (a, paves) => a.pave?.soft ? paves[a.pave.id]?.stone === LAWN ? 2 : 3 : NEVER.test(a.name) && !(AROUND.test(a.name) && !/^fountain/i.test(a.name)) ? 3 : 1;
// Gardens with a fence. paths: the names of what one walks on there; most: how many are out on them at once; rooms: where all others are at that time (page.mjs).
export const GARDENS = [{ name: /^Japanese Tea Garden$/, r: 64, at: [-4432, 3508], paths: /^Tea Garden, (path|gravel path|terrace|terrace at the shop|court behind the gate|pagoda, slabs|path on the tongue|way to the south gate)$/, most: 150, rooms: /^(Tea House|Japanese Tea Garden Gift Shop)$/ }];
// Named places that are more than a point. r: how far people spread, on: paved ground only or any; parts: [x, z, r] … where they stand if not all round one middle; at: the middle where the point of the map is in the water or on a roof; view: what they look at; cells: exactly these places.
const PLACES = [
  ...GARDENS.map(q => [q.name, { r: q.r, at: q.at, paths: q.paths, on: OPEN }]),
  [/^(the )?Golden Gate Bridge$/, { r: 36, at: [-4909, -672], view: [-5140, -1350], on: OPEN }], // the visitor plaza
  [/^the south tower of the Golden Gate/, { cells: SPOTS.tower, view: [1500, 900] }],
  [/^the Golden Gate Bridge above Fort/, { cells: SPOTS.fort, view: [1500, 900] }],
  [/^the middle of the Golden Gate/, { cells: SPOTS.middle, view: [1500, 900] }],
  [/^the top of the crooked block/, { r: 7, at: [2, -64], parts: [[1, -66, 7], [5, -49, 5], [13, -52, 5]], view: [62, -70], on: WALKED }],
  [/^the foot of the crooked block/, { r: 24, at: [131, -80], view: [66, -70], on: WALKED }],
  [/^Fisherman's Wharf$/, { r: 170, on: PAVED, z: [-790, -640] }],
  [/^Ghirardelli Square$/, { r: 62, on: OPEN }],
  [/^Aquatic Cove$/, { r: 70, at: [-345, -668], view: [-330, -860], on: OPEN, low: 0.5 }],
  [/^Aquatic Park Historic/, { r: 60, at: [-300, -625], view: [-330, -860], on: OPEN }],
  [/^Hyde Street Harbor/, { r: 45, at: [140, -745], view: [150, -860], on: OPEN }],
  [/^the cable car turntable/, { r: 15, inner: 5.5, view: 'in', on: OPEN }],
  [/^Umbrella Alley/, { r: 16, on: OPEN }],
  [/^the corner of|^the steep block/, { r: 14, view: 'out', on: PAVED }],
  [/^Pier 39$/, { r: 16, at: [791.3, -957], parts: [[827.1, -879.9, 16], [803.9, -929.8, 16], [791.3, -957, 16], [781.1, -990.8, 14], [768.4, -1018, 18], [756.4, -1081.9, 16], [813.6, -1077.6, 16]], on: OPEN }], // the street between the houses, the square with the carousel, the end of the pier
  [/^Pier 39 Sea Lions/, { r: 22, at: [724, -1029.4], view: [686.4, -1011.9], on: OPEN }], // at the rail above the floats
  [/^Eagle Island$/, { r: 44, inner: 22, at: [-6967, 7662], view: [-6962, 7671], on: OPEN }], // the bald eagles of the zoo, seen across the water
  [/^Pier 39 Marina/, { r: 14, at: [817.8, -1068.5], view: [900, -1000], on: OPEN }],
  [/^Painted Ladies$/, { r: 24, at: [-1197, 2806], view: [-1150, 2806], on: OPEN }], // on the lawn of Alamo Square, across the street from the houses
  [/^View on Golden Gate|^the Vallejo steps/, { r: 12, view: [-900, -1500], on: OPEN }],
];
const KIND = { sight: { r: 16, on: OPEN }, spot: { r: 9, on: PAVED }, park: { r: 24, on: OPEN, lawn: true }, playground: { r: 12, on: OPEN, view: 'in', lawn: true }, court: { r: 9, on: OPEN, lawn: true }, dogpark: { r: 18, on: OPEN, lawn: true }, beach: { r: 50, on: OPEN, low: 0.4, lawn: true }, market: { r: 30, on: OPEN, lawn: true }, carpark: { r: 14, on: OPEN } };
// How many people are there at most at the same time, by the number of the place or stop (page.mjs writes it down whenever it has run a day of the whole city). Each needs a good square metre; when the usual ground is full, they stand farther out.
const CROWDS = path.join(ROOT, 'data/work/life/crowds.json'), EACH = 1.5; let most = null; const crowd = (l, places) => { if (!most) { most = new Map(); const all = fs.existsSync(CROWDS) ? JSON.parse(fs.readFileSync(CROWDS, 'utf8')) : {}; if (all.of === places) for (const day of Object.values(all.days)) for (const [k, n] of Object.entries(day)) most.set(+k, Math.max(most.get(+k) ?? 0, n)); } return most.get(l >= AT.STOP ? 2e6 + l - AT.STOP : l) ?? 0; };
const SHAPE = { playground: /play area/, court: /court/, dogpark: /dog/, park: /./ };

export async function spots(sheet, g, W) {
  const grounds = await load('grounds', { sheet, reach: 60 }), parks = await load('parks', { sheet, reach: 60 }), known = new Map(), low = v => !(v >= 0.45);
  const holds = (shape, x, z) => (shape ?? []).some(poly => { let k = false; const r = poly[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) k = !k; return k; });
  const wet = (x, z, h) => { const y = g.height(x, z); return y === y && y < h; }, { paves } = await hands(), by = (x, z, q) => { const a = g.hand(x, z); return q?.paths ? !!a && q.paths.test(a.name) : !a || sort(a, paves) <= (q?.lawn === false ? 1 : 2); }, free = (x, z, on = OPEN, h = 0.9, q = null) => on.has(g.kind(x, z)) && g.room(x, z, 'any') >= 0.33 && !wet(x, z, h) && by(x, z, q);
  const clear = (ax, az, bx, bz) => { const d = hyp(bx - ax, bz - az), n = Math.ceil(d / 0.25); for (let i = 1; i < n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (g.room(x, z, 'any') < 0.24 || !OPEN.has(g.kind(x, z)) || wet(x, z, 0.4) || !by(x, z)) return false; } return true; };
  // The free ground round a point: a place every half metre, moved about by chance so that nobody stands on a grid. Near something (a wall, a rail, the curb) counts more than in the middle of the way.
  const gather = (x, z, { r, inner = 0, on = OPEN, shape = null, low: h = 0.9, z: band = null, paths = null, lawn = false }) => {
    const out = [], B = shape ? shape.flatMap(p => p[0]).reduce((b, [u, v]) => [Math.min(b[0], u), Math.min(b[1], v), Math.max(b[2], u), Math.max(b[3], v)], [1e9, 1e9, -1e9, -1e9]) : [x - r, z - r, x + r, z + r], step = Math.max(0.5, Math.sqrt((B[2] - B[0]) * (B[3] - B[1]) / 40000));
    for (let i = 0, u = B[0]; u < B[2]; u += step, i++) for (let j = 0, v = B[1]; v < B[3]; v += step, j++) { const a = u + roll(1, 'cell', i, j) * step, b = v + roll(2, 'cell', i, j) * step; if (shape ? !holds(shape, a, b) : hyp(a - x, b - z) > r || hyp(a - x, b - z) < inner) continue; if (band && (b < band[0] || b > band[1]) || !free(a, b, on, h, { paths, lawn })) continue; const paved = PAVED.has(g.kind(a, b)), side = paved ? Math.min(g.room(a, b, 'walk'), 1.6) : 1; if (paved && side < 0.3) continue; out.push(a, b, side); }
    out.step = step; return out;
  };
  // Along the same sidewalks: what can be reached from the usual ground without stepping onto the street.
  const along = (x, z, r, cells) => { const seen = new Set(), key = (i, j) => (i + 4096) * 8192 + j + 4096, list = []; const ok = (i, j) => { const k = key(i, j); if (seen.has(k) || hyp(i, j) * 0.5 > r) return; if (!PAVED.has(g.kind(x + i * 0.5, z + j * 0.5)) || g.room(x + i * 0.5, z + j * 0.5, 'any') < 0.12) return; seen.add(k); list.push(i, j); }; for (let c = 0; c < cells.length; c += 3) ok(Math.round((cells[c] - x) * 2), Math.round((cells[c + 1] - z) * 2)); for (let c = 0; c < list.length; c += 2) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) ok(list[c] + i, list[c + 1] + j); return (a, b) => { const i = Math.round((a - x) * 2), j = Math.round((b - z) * 2); return seen.has(key(i, j)) || seen.has(key(i + 1, j)) || seen.has(key(i, j + 1)) || seen.has(key(i - 1, j)) || seen.has(key(i, j - 1)); }; };
  // The usual ground, and more of it round about for the hours when many come, the nearest first.
  const wider = (a, l, q, shape, centres) => {
    if (q.paths) { a.usual = a.cells.length / 3; return; } const need = crowd(l, W.nPlaces) * EACH, size = list => list.length / 3 * (list.step ?? 0.5) ** 2; let cells = a.cells; a.usual = cells.length / 3; if (size(cells) >= need) return; const street = l >= AT.STOP || a.kind === 'spot', limit = street ? 48 : 170, far = (x, z) => Math.min(...centres.map(([u, v, r]) => hyp(x - u, z - v) - r)), one = street ? along(centres[0][0], centres[0][1], limit, cells) : null; let more = [];
    for (let k = 1.3; ; k *= 1.3) { const list = []; let step = 0.5; for (const [u, v, r] of centres) { const R = Math.min(limit, Math.max(r, 6) * k), got = gather(u, v, { ...q, shape: null, inner: 0, r: R, on: street ? PAVED : q.on ?? OPEN }); step = Math.max(step, got.step); for (let i = 0; i < got.length; i += 3) { const x = got[i], z = got[i + 1]; if (far(x, z) <= 0 || shape && holds(shape, x, z) || one && !one(x, z) || centres.length > 1 && centres.some(c => c[0] !== u && hyp(x - c[0], z - c[1]) - c[2] < hyp(x - u, z - v) - r)) continue; list.push([far(x, z), x, z, got[i + 2]]); } } more = list.sort((p, q) => p[0] - q[0]); if (size(cells) + more.length * step * step >= need || Math.max(...centres.map(c => Math.max(c[2], 6))) * k > limit) { let n = more.length; if (size(cells) + n * step * step > need * 1.15) n = Math.ceil((need * 1.15 - size(cells)) / (step * step)); more.length = Math.max(0, Math.min(more.length, n)); break; } }
    const out = new Float32Array(cells.length + more.length * 3); out.set(cells); more.forEach((c, i) => { out[cells.length + i * 3] = c[1]; out[cells.length + i * 3 + 1] = c[2]; out[cells.length + i * 3 + 2] = c[3]; }); a.cells = out; a.room = size(cells) + more.length * 0.25; a.need = need;
  };
  const area = l => {
    let a = known.get(l); if (a) return a; const air = openAir(W, l), name = air ? W.names[W.place.pname[l]] : '', own = air ? PLACES.find(([r]) => r.test(name))?.[1] : null, kind = air ? W.kind(l) : '', [x, z] = own?.at ?? W.xz(l); let q = own ? { lawn: true, ...own } : air ? KIND[kind] : null, shape = null;
    if (own?.cells) { a = { cells: Float32Array.from(own.cells), x, z, view: own.view, name, kind }; a.n = a.usual = a.cells.length / 3; known.set(l, a); return a; }
    if (!own && SHAPE[kind]) { const fits = [...grounds.filter(s => SHAPE[kind].test(s.kind) && kind !== 'park'), ...(kind === 'park' ? parks : [])].filter(s => holds(s.shape, x, z)); shape = fits[0]?.shape ?? null; }
    if (!q) { const s = W.spot(l), [u, v] = s >= 0 ? W.walk.at(s) : [x, z]; q = { r: l >= AT.STOP ? 6 : 9, on: PAVED, view: l >= AT.STOP ? 'road' : null }; a = { cells: gather(u, v, q), x: u, z: v }; if (a.cells.length < 18) a.cells = gather(u, v, { ...q, r: 18 }); }
    else { a = { cells: q.parts ? Float32Array.from(q.parts.flatMap(([u, v, r]) => [...gather(u, v, { ...q, r })])) : gather(x, z, { ...q, shape }), x, z }; for (let r = 30; a.cells.length < 30 && r < 130; r *= 1.7) a.cells = gather(x, z, { ...q, shape: null, inner: 0, r, on: OPEN }); }
    a.view = q.view ?? null; a.name = name; a.kind = kind; if (a.cells.length) wider(a, l, q, shape, q.parts ?? [[a.x, a.z, shape ? 1e3 : q.r]]); a.n = a.cells.length / 3; known.set(l, a); return a;
  };
  return { area, free, clear, known };
}
