// Every building of San Francisco outside the detailed blocks -> public/world/homes/
//   node --max-old-space-size=12000 tools/bake/city.mjs
// --keep-city-garages leaves survey entries north of the line as last printed
// when the next survey is already in progress in other districts.
// With HOMES set to a trial folder, SF_SEAT and SF_LAND select the
// matching seat/houses.json and land.bin from a private ground bake.
// Outline from the city's survey (heights of 2010), age and use from the assessor's roll. Each wall is told whether it looks on a street, on a yard, or against the house next door.
// What was built, rebuilt or torn down since: houses/stock.mjs. Roofs and heights as the laser scan of 2023 shows them: houses/roofs.mjs, which works in the axes of the houses this bake writes, and houses/towers.mjs for what stands on a large building with an outline of its own. What kind of house each is: houses/types.mjs, which reads them too. Use, homes and address of the houses found late: houses/late.mjs. So: stock, city, roofs and types, city, shops.mjs. HOMES=<folder> writes the houses elsewhere, for the first of the two runs. --south: only the houses south of the county line, into two files of their own (houses/south.mjs).
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { footprints, area2, bbox, hashStr, OUT } from '../build/geo.mjs'; import { RAW, WORK, toLocal } from '../data/lib.mjs'; import { EXT, SEA, clamp, simplifyRing, weave } from './lib.mjs'; import { pack, unpack } from './pack.mjs'; import { mover } from './outline-offset.mjs'; import { outlineOf } from './houses/outlines.mjs'; import { knownAt } from '../../src/world/buildings/known.js'; import { axesOf, ROOF_AXIS, foretell, sampler, SECTIONS, SOUTH, WALL_A, WALL_B, WALL_L } from '../../src/world/town/record.js'; import { bodyOf, roofOf } from '../../src/world/buildings/levels.js'; import { sortRoofs, writeRoof } from '../../src/world/town/roof.js'; import { T } from '../../src/world/buildings/types.js'; import { REPLACED as A } from '../../src/world/assets/landmarks/replaced.js'; import { FOOTPRINT_IDS as B } from '../../src/world/assets/waterfront/data.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), all = n => { const d = path.join(RAW, 'datasf', n), o = []; for (const f of fs.readdirSync(d)) o.push(...JSON.parse(fs.readFileSync(path.join(d, f)))); return o; };
import { islandHouses, islandReplacement } from './ground/island-houses.mjs';
import { cityGrid } from './ground/terraces.mjs';
import { surveyHouse, fitStreet } from './houses/stable.mjs';
import { openShops } from '../../src/world/buildings/shops.js';
import * as beyond from './houses/south.mjs'; import { frontages } from './houses/frontages.mjs';
if ((process.env.SF_SEAT || process.env.SF_LAND) && !process.env.HOMES) throw new Error('Set HOMES to a trial folder when using SF_SEAT or SF_LAND');
const landFile = process.env.SF_LAND || path.join(OUT, 'land.bin');
const seatFile = process.env.SF_SEAT || path.join(WORK, 'seat/houses.json');
if (process.env.SF_LAND && !fs.existsSync(landFile)) throw new Error('Missing trial land at ' + landFile);
if (process.env.SF_SEAT && !fs.existsSync(seatFile)) throw new Error('Missing trial corner heights at ' + seatFile);
const south = process.argv.includes('--south') ? beyond : null, FILES = south ? SOUTH : Array.from({ length: SECTIONS }, (_, k) => k), dem = cityGrid(), ground = (x, z) => Math.max(-12, dem.at(x, z)); await south?.open(); // the same surface the page draws

// ---- Records -------------------------------------------------------------------------------------------------------------------------------------------------
const roll = new Map(); for (const a of south ? [] : all('assessor')) roll.set(a.parcel_number, a); log('assessor', roll.size);
const own = f => { const p = path.join(WORK, 'houses', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p)) : null; }, STOCK = own('stock.json') ?? { gone: [], under: [], added: [] }, ROOFS = own(south ? 'roofs.south.json' : 'roofs.json') ?? {}, SORT = own('types.json'), TONES = own('tones.json') ?? {}, WALLS = own('walls.json') ?? {}, WELLS = own('wells.json') ?? {}, TOWERS = own('towers.json') ?? {}, LATE = own('late.json') ?? {}, gone = new Set(STOCK.gone), under = new Set(STOCK.under);
const useOf = o => { const u = /^(apart|resid|house|detach|terrace|dorm|condo)/.test(o.kind ?? '') ? 'MRES' : /office/.test(o.kind ?? '') ? 'COMO' : /hotel/.test(o.kind ?? '') ? 'COMH' : /retail|commercial/.test(o.kind ?? '') ? 'COMR' : /indust|warehouse/.test(o.kind ?? '') ? 'IND' : /school|univ|college|hospital|public|civic|church|museum/.test(o.kind ?? '') ? 'GOVT' : ''; return o.late && u || (o.use ?? u); }; // the roll still knows what stood there before
// What houses/late.mjs found out about a building the roll does not know yet. The address in the letters of the roll, so that both kinds read alike.
const CODE = { Ave: 'AV', St: 'ST', Blvd: 'BL', Ter: 'TE', Way: 'WY', Cir: 'CR', Hwy: 'HW', Plz: 'PZ', Aly: 'AL', Dr: 'DR', Ct: 'CT', Ln: 'LN', Pl: 'PL', Rd: 'RD', Park: 'PK', Row: 'RW' }, better = f => { if (!f) return {}; const w = f.street.split(' '), code = CODE[w.at(-1)]; return { use: f.use, units: f.homes, addr: f.no ? `0000 ${f.no} ${(code ? w.slice(0, -1) : w).join(' ').toUpperCase()} ${code ?? ''}0000` : '' }; };
const lidded = (S, top) => !S || !top ? S : [S[0], S[1], S[2], S[3].map(k => typeof k === 'number' ? Math.min(k, top) : k), S[4].filter(u => u[4] + u[5] < top + 3), ...S.slice(5)];
const move = mover(); // the survey drifts by up to a metre against the lidar
const HEIR = new Map(STOCK.added.filter(o => o.late).flatMap(o => o.instead.map(id => [id, o.id]))), SEATS = []; // houses that made way for one found late: it takes their place in the files
function* stock() { if (south) { yield* south.stock(footprints, move, ground, STOCK.added); return; } for (const b of footprints()) if (!gone.has(b.id) || HEIR.has(b.id)) { const whole = move(b.rings)[0], raw = outlineOf(b.id, whole); const up = STOCK.raised?.[b.id]; yield { ...b, raw, ...(raw === whole ? {} : { whole }), ...(up ? { h: up, hmax: up, top: b.gnd + up, late: 1 } : {}) }; } for (const o of STOCK.added) { const y = Math.min(...o.ring.map(p => ground(...p))); yield { id: o.id, blklot: o.lot ?? '', gnd: y, top: y + o.h, h: o.h, hmax: o.h, raw: o.ring, more: o, late: o.late }; } }
const list = []; for (const b of stock()) {
  const { raw } = b, away = Math.hypot(raw[0][0], raw[0][1]), ring = simplifyRing(raw, away < 1700 ? 0.3 : away < 3200 ? 0.5 : 0.8, true), A = Math.abs(area2(ring)) / 2; if (ring.length < 3 || ring.length > 250 || A < 14 || !(b.h > 2.2)) continue; if (area2(ring) < 0) ring.reverse(); const whole = b.whole && simplifyRing(b.whole, away < 1700 ? 0.3 : away < 3200 ? 0.5 : 0.8, true); if (whole && area2(whole) < 0) whole.reverse(); const [x0, z0, x1, z1] = bbox(whole ?? ring), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; let lo = 1e9, hi = -1e9; for (const p of ring) { const y = ground(p[0], p[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (HEIR.has(b.id)) { SEATS.push({ id: b.id, heir: HEIR.get(b.id), cx, cz, A }); continue; }
  const top = Math.max(lo + 2.8, b.top), a = roll.get(b.blklot) ?? roll.get(b.blklot.slice(0, 7)); list.push({ id: b.id, late: b.late ?? 0, ring, ...(whole ? { whole } : {}), A, cx, cz, lo, hi, base: Math.min(lo, b.gnd) - 1.0, top, peak: b.hmax - b.h, use: b.more ? useOf(b.more) : a?.use_code ?? '', cls: b.more?.class ?? a?.property_class_code ?? '', year: b.more ? b.more.year : +a?.year_property_built || 0, units: b.more ? b.more.units || b.more.homes || 0 : +a?.number_of_units || 0, addr: a?.property_location ?? '', ...better(LATE[b.id]), facts: b.more?.facts, skip: !!b.city || cx > EXT[0] && cx < EXT[2] && cz > EXT[1] && cz < EXT[3] }); }
log('buildings', list.length, 'with a record', list.filter(b => b.year).length);

// ---- Who stands where: one cell per metre ---------------------------------------------------------------------------------------------------------------------
const X0 = -9600, Z0 = -3600, N = 15360, who = new Uint32Array(N * N);
list.forEach((b, k) => { const [x0, z0, x1, z1] = bbox(b.ring); for (let j = Math.max(0, Math.floor(z0 - Z0)); j <= Math.min(N - 1, Math.ceil(z1 - Z0)); j++) { const z = Z0 + j + 0.5, xs = []; for (let i = 0, n = b.ring.length; i < n; i++) { const p = b.ring[i], q = b.ring[(i + 1) % n]; if ((p[1] > z) !== (q[1] > z)) xs.push(p[0] + (z - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } xs.sort((a, c) => a - c); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - X0 - 0.5)); x <= Math.min(N - 1, Math.floor(xs[i + 1] - X0 - 0.5)); x++) who[j * N + x] = k + 1; } void x0; void x1; });
const at = (x, z) => { const i = Math.floor(x - X0), j = Math.floor(z - Z0); return i < 0 || j < 0 || i >= N || j >= N ? 0 : who[j * N + i]; }; log('raster');
const SEG = 40, segs = new Map(); let ns = 0; for (const s of south ? south.streets() : all('streets')) { if (!s.line || /PAPER|FREEWAY|PEDESTRI|PSEUDO|PARKING/.test(s.layer)) continue; const p = s.p ?? s.line.coordinates.map(c => toLocal(c[0], c[1])); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; ns++; for (let x = Math.floor((Math.min(a[0], b[0]) - 6) / SEG); x <= Math.floor((Math.max(a[0], b[0]) + 6) / SEG); x++) for (let z = Math.floor((Math.min(a[1], b[1]) - 6) / SEG); z <= Math.floor((Math.max(a[1], b[1]) + 6) / SEG); z++) { const k = x * 4096 + z; (segs.get(k) ?? segs.set(k, []).get(k)).push([a, b]); } } } log('street pieces', ns);
// Distance straight ahead to the middle of a street, unless a house is in the way.
function streetAhead(x, z, nx, nz, self) { let best = 99; const seen = new Set(); for (let t = 0; t <= 32; t += 16) { const k = Math.floor((x + nx * t) / SEG) * 4096 + Math.floor((z + nz * t) / SEG); if (seen.has(k)) continue; seen.add(k); for (const [a, b] of segs.get(k) ?? []) { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 1) continue; const q = nx * dz - nz * dx; if (Math.abs(q) < 0.62 * l) continue; const wx = a[0] - x, wz = a[1] - z, u = (wx * dz - wz * dx) / q, v = (wx * nz - wz * nx) / q; if (u > 1.5 && u < 32 && v > -7 / l && v < 1 + 7 / l && u < best) best = u; } }
  if (best < 99) for (let t = 2; t < best - 3; t += 1.5) { const w = at(x + nx * t, z + nz * t); if (w && w !== self) return 99; } return best; }

// ---- Roof colours: houses/tones.mjs reads them; for a house it has not seen, the middle tone of the evened-out picture, leaves left out
const photo = async (file, x0, z0, size) => { const { data, info } = await sharp(path.join(WORK, file), { limitInputPixels: false }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { data, W: info.width, H: info.height, x0, z0, size }; }, near = await photo('naip_near.jpg', -1536, -2048, 3072), wide = await photo('naip_city.jpg', -9600, -3600, 15360); log('pictures');
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
function roofColour(b) { const [x0, z0, x1, z1] = bbox(b.ring), n = x0 > near.x0 && z0 > near.z0 && x1 < near.x0 + near.size && z1 < near.z0 + near.size ? near : wide, px = []; for (let q = 0; q < 60; q++) { const x = x0 + (x1 - x0) * ((q * 0.618034 + 0.31) % 1), z = z0 + (z1 - z0) * ((q * 0.754878 + 0.17) % 1); if (!inside(b.ring, x, z)) continue; const i = clamp(Math.floor((x - n.x0) / n.size * n.W), 0, n.W - 1), j = clamp(Math.floor((z - n.z0) / n.size * n.H), 0, n.H - 1), o = (j * n.W + i) * 3, r = n.data[o], g = n.data[o + 1], c = n.data[o + 2]; if (g > r + 8 && g > c + 8) continue; px.push([r, g, c]); } if (px.length < 5) return [112, 108, 100]; px.sort((a, c) => a[0] + a[1] + a[2] - c[0] - c[1] - c[2]); return px[Math.floor(px.length * 0.58)]; }

// ---- Walls and styles ---------------------------------------------------------------------------------------------------------------------------------------------
export const KIND = { FRONT: 0, SIDE: 1, REAR: 2, HIDDEN: 3, ABOVE: 4 }; // ABOVE: only the part over the neighbour's roof is seen
export const STYLE = { VICTORIAN: 0, STUCCO: 1, POSTWAR: 2, MODERN: 3, APARTMENTS: 4, SHOPS: 5, SHED: 6, OFFICE: 7, GLASS: 8, TOWER: 9, INSTITUTION: 10 };
// Buildings the detailed models take the place of are left out; the last three are Sutro Tower's legs, which the survey took for a building.
const taken = new Set([...A, ...B, '201006.0062170_0', '201006.0009087_0', '201006.0168289_0']), out = list.filter(b => !b.skip && !taken.has(b.id)), n = out.length, tally = {}, kinds = [0, 0, 0, 0, 0]; let np = 0; for (const b of out) np += b.ring.length;
const O = new Uint16Array(n * 2), Y = new Int16Array(n * 3), M = new Uint8Array(n * 4), P = new Int16Array(np * 2), K = new Uint8Array(np), LO = new Uint8Array(n), OV = [], GD = new Int8Array(np), RC = new Int8Array(n * 4), RD = new Uint8Array(n), WC = new Uint8Array(n), YR = new Uint16Array(n), US = new Uint8Array(n * 2), where = [], USES = ['SRES', 'MRES', 'COMR', 'COMO', 'COMM', 'COMH', 'IND', 'GOVT', 'MISC'], index = new Map(list.map((b, k) => [b, k + 1])); let o = 0, pitched = 0;
// The ground as the page draws it at every corner, above the coarse ground in steps of 5 cm, so that doors, garages and steps meet the sidewalk (tools/bake/seat.mjs, which needs a first run of this bake).
const SEAT = fs.existsSync(seatFile) ? JSON.parse(fs.readFileSync(seatFile)) : {}, coarse = await (async () => { const [l] = await unpack(fs.readFileSync(landFile)); return sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }); })(); let seated = 0;
{ const late = new Map(out.filter(b => b.late).map(b => [b.id, b])), SHOP = ['201006.0158245_0', '201006.0107103_0'] /* shops.bin has a shop under their number */, spare = []; for (const s of SEATS.filter(s => !taken.has(s.id) && !(s.cx > EXT[0] && s.cx < EXT[2] && s.cz > EXT[1] && s.cz < EXT[3])).sort((a, b) => SHOP.includes(b.id) - SHOP.includes(a.id) || b.A - a.A)) { const v = late.get(s.heir); if (v && !v.seat) { v.seat = s; v.late = 0; } else spare.push(s); } for (const s of spare) { let v = null, d = 1e9; for (const b of late.values()) if (!b.seat && Math.hypot(b.cx - s.cx, b.cz - s.cz) < d) { d = Math.hypot(b.cx - s.cx, b.cz - s.cz); v = b; } if (v) { v.seat = s; v.late = 0; } } log('found late', late.size, 'in the place of others', [...late.values()].filter(b => b.seat).length); }
out.forEach(v => { const { cx, cz } = v.seat ?? v, x = cx - X0, z = cz - Z0; v.key = Math.floor(x / 160) + Math.floor(z / 160) * 96; v.way = weave(x % 160 * 6, z % 160 * 6); }); out.sort((a, b) => a.late - b.late || a.key - b.key || a.way - b.way); // block by block, next-door houses after one another; those found late come last, so that all others keep their numbers (residents, shops and addresses know houses by them)
// First the walls: what they look on, and the roof in the axes that follow from them.
const key = b => `${Math.round((b.cx - X0) * 4)},${Math.round((b.cz - Z0) * 4)}`, HALF = Math.PI / 2; let scanned = 0, odd = 0, welled = 0, tower = 0;
const fronts = frontages(beyond.ways, coarse, at, wide, beyond.local);
function houseAxes(b, P, W) {
  const K = W.map(w => w.kind), normal = axesOf(P, K);
  if (!south && b.cz < beyond.LINE) return normal;
  const angle = ROOFS[key(b)]?.[8]; if (angle === undefined) return normal;
  // The scan was fitted before the street was found. A quarter turn is
  // harmless (spun below), but even a slight skew can lose a gable.
  const miss = a => Math.abs(a - angle - HALF * Math.round((a - angle) / HALF));
  if (miss(Math.atan2(normal[1], normal[0])) <= 0.01) return normal;
  let best = 0.01;
  for (let e = 0; e < P.length; e++) {
    const p = P[e], q = P[(e + 1) % P.length], d = miss(Math.atan2(p[1] - q[1], q[0] - p[0]));
    if (d < best) { best = d; b.axis = e; }
  }
  if (b.axis === undefined) return normal;
  K[b.axis] |= ROOF_AXIS; return axesOf(P, K);
}
out.forEach(b => {
  const rawLow = b.lo, rawBase = b.base;
  let drawn = SEAT[key(b)]; if (drawn && b.whole?.length === drawn.length && drawn.length !== b.ring.length) drawn = b.ring.map(p => { let k = 0; b.whole.forEach((q, i) => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b.whole[k][0] - p[0], b.whole[k][1] - p[1])) k = i; }); return drawn[k]; }); /* measured for the outline before it was corrected (houses/outlines.mjs): every corner takes what the nearest old one has */ const self = index.get(b), m = b.ring.length, W = []; b.o = o; o += m; if (drawn?.length === m) { seated++; let low = b.lo; b.ring.forEach((p, i) => { if (drawn[i] > -32768) { GD[b.o + i] = clamp(drawn[i], -127, 127); low = Math.min(low, coarse(...p) + GD[b.o + i] / 20); } }); b.lo = Math.max(b.lo - 5, low); b.base = Math.min(b.base, b.lo - 1); }
  for (let i = 0; i < m; i++) { const p = b.ring[i], q = b.ring[(i + 1) % m], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1e-3, nx = dz / l, nz = -dx / l; // outward for a ring with positive area in x east, z south
    let hit = 0, far = 0; const by = []; for (const t of [0.12, 0.38, 0.62, 0.88]) { let w = 0; for (const d of [0.8, 1.5]) { const v = at(p[0] + dx * t + nx * d, p[1] + dz * t + nz * d); if (v && v !== self) { w = v; break; } } if (w) { hit++; by.push([w, p[0] + dx * t, p[1] + dz * t]); } else { const v = at(p[0] + dx * t + nx * 3, p[1] + dz * t + nz * 3); if (v && v !== self) far++; } }
    const x = p[0] + dx / 2, z = p[1] + dz / 2, visible = hit < 3 && l > 1.6;
    const byRoad = visible && (south || b.cz >= beyond.LINE) ? fronts.street(x, z, nx, nz, self) : null;
    const street = south || b.cz >= beyond.LINE ? byRoad : visible && streetAhead(x, z, nx, nz, self) < 99;
    W.push({ kind: hit >= 3 ? KIND.HIDDEN : street ? KIND.FRONT : KIND.SIDE, nx, nz, l, near: hit + far, by });
    if (byRoad) W[i].road = byRoad; }
  for (let i = 0; i < m; i++) { if (W[(i + m - 1) % m].kind !== KIND.FRONT || W[i].kind !== KIND.SIDE) continue; let j = 0, l = 0; while (j < m && W[(i + j) % m].kind === KIND.SIDE && W[(i + j) % m].l < 2.4) l += W[(i + j++) % m].l; if (W[(i + j) % m].kind === KIND.FRONT && (l < 9 || j < 2)) for (let q = 0; q < j; q++) W[(i + q) % m].kind = KIND.FRONT; } // sides of bays and the facets of a corner tower belong to the front
  const f = W.filter(w => w.kind === KIND.FRONT).sort((a, c) => c.l - a.l)[0]; for (const w of W) if (w.kind === KIND.SIDE && f && w.nx * f.nx + w.nz * f.nz < -0.6) w.kind = KIND.REAR; else if (w.kind === KIND.SIDE && !f) w.kind = w.near ? KIND.SIDE : KIND.REAR; b.W = W;
  // The roof of the scan, over the foot as it is now.
  const X = X0 + Math.round((b.cx - X0) * 4) / 4, Z = Z0 + Math.round((b.cz - Z0) * 4) / 4, P = b.ring.map(p => [Math.round((p[0] - X) * 25) / 25, Math.round((p[1] - Z) * 25) / 25]), [c, s] = houseAxes(b, P, W), R = P.map(([x, z]) => [x * c - z * s, x * s + z * c]); b.X = X; b.Z = Z; b.P = P;
  if (south || b.cz >= beyond.LINE) {
    const S = ROOFS[key(b)], lent = south && (S ? south.lentTo(S, X, Z) : !b.facts?.scanned);
    surveyHouse(b, GD, coarse, rawLow, rawBase, drawn, lent);
  }
  const foot = Math.round(b.lo * 25) / 25; b.tall = b.top - b.lo; b.towers = []; if (under.has(b.id)) return;
  let Q = knownAt(b.cx, b.cz)?.set?.traced ? null : TOWERS[key(b)], got = Q ? settled(Q.base, c, s, R, foot, WELLS[key(b)]) : null;
  if (!got) {
    Q = null;
    const S = ROOFS[key(b)], minimum = south ? south.uphill(b, S, rawLow, ground) : 0;
    got = settled(lidded(south ? south.roofAt(S, X, Z, foot) : S, LATE[b.id]?.lid), c, s, R, foot, WELLS[key(b)], minimum);
    if (!got) {
      if (minimum > b.tall) { b.tall = minimum; b.top = foot + minimum; }
      return;
    }
  }
  const heights = (g, X, Z, c, s) => (x, z) => foot + g.top.at(clamp((x - X) * c - (z - Z) * s, g.box[0] + 0.1, g.box[2] - 0.1), clamp((x - X) * s + (z - Z) * c, g.box[1] + 0.1, g.box[3] - 0.1)), whole = heights(got, X, Z, c, s), nth = new Map();
  if (Q) Q.list.forEach((t, j) => { // towers: records of their own, each wall with the neighbours that stand against it
    const ring = t.ring, [X, Z] = t.o, P = ring.map(p => [Math.round((p[0] - X) * 25) / 25, Math.round((p[1] - Z) * 25) / 25]), [c, s] = axesOf(P, P.map(() => 0)), g = settled(t.roof, c, s, P.map(([x, z]) => [x * c - z * s, x * s + z * c]), foot); if (!g) return; nth.set(j, b.towers.length); tower++;
    b.towers.push({ ...g, X, Z, P, ring, on: nth.get(t.on) ?? 255, over: heights(g, X, Z, c, s), W: ring.map((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1e-3, nx = dz / l, nz = -dx / l, by = []; for (const f of [0.12, 0.38, 0.62, 0.88]) for (const d of [0.8, 1.5]) { const v = at(p[0] + dx * f + nx * d, p[1] + dz * f + nz * d); if (v && v !== self) { by.push([v, p[0] + dx * f, p[1] + dz * f]); break; } } return { nx, nz, by }; }) }); });
  if (b.towers.length) { const off = ([u, v]) => !b.towers.some(t => inside(t.ring, X + u * c + v * s, Z - u * s + v * c)); got.roof.wells = got.roof.wells.filter(off); got.roof.up = got.roof.up.filter(off); }
  welled += got.roof.wells.length; b.roof = got.roof; b.box = got.box; b.tall = Math.max(got.body, ...b.towers.filter(t => Math.abs(area2(t.ring)) / 2 > b.A * 0.12).map(t => t.body)); b.whole = whole; b.over = !b.towers.length ? whole : (x, z) => { for (let k = b.towers.length - 1; k >= 0; k--) if (inside(b.towers[k].ring, x, z)) return b.towers[k].over(x, z); return whole(x, z); }; b.top = foot + Math.ceil(got.all * 25 - 0.5) / 25; scanned++;
});
// An entry of roofs.json or towers.json over the foot as it is now, on a plan R in its axes, which are turned by the cosine c and the sine s; W: light wells. -> the roof, how high the body of the house is, all: its highest point, top: its heights; null where it does not fit.
function settled(S, c, s, R, foot, W = [], minimum = 0) {
  if (!S || S[7] < 10 || S[6] > 1.4 || S[8] === undefined) return null; const box = bbox(R), turn = Math.atan2(s, c) - S[8], q = Math.round(turn / HALF), d = foot - S[9]; if (Math.abs(turn - q * HALF) > 0.01) { odd++; return null; } const spin = spun([...S.slice(0, 5), W], ((q % 4) + 4) % 4); if (!spin) { odd++; return null; }
  const kinds = spin.kinds.map(k => k.h !== undefined ? { h: k.h - d } : { p: k.p.map(([a, e, y]) => [a, e, y - d]) }), rec = { ring: R, us: spin.us, vs: spin.vs, cell: spin.cell, roof: kinds }, top = roofOf(rec), body = bodyOf(rec, top); if (body < 2.2) { odd++; return null; }
  // Keep all planes of a borrowed roof together when the uphill side
  // needs more height. The second pass has no minimum.
  if (body < minimum) return settled(S, c, s, R, foot - (minimum - body), W);
  // The highest point, sheds and ridges included: the stored height of the house.
  const eu = [box[0], ...spin.us, box[2]], ev = [box[1], ...spin.vs, box[3]]; let all = 0; for (let j = 0; j < ev.length - 1; j++) for (let i = 0; i < eu.length - 1; i++) { const k = kinds[Math.max(0, spin.cell[j * (eu.length - 1) + i])]; if (k.h !== undefined) all = Math.max(all, k.h); else for (let y = 0; y <= 6; y++) for (let x = 0; x <= 6; x++) { const u = eu[i] + (eu[i + 1] - eu[i]) * x / 6, v = ev[j] + (ev[j + 1] - ev[j]) * y / 6; all = Math.max(all, Math.min(...k.p.map(p => p[0] * u + p[1] * v + p[2]))); } } const up = spin.up.filter(([, , w, d, t]) => t < 1.6 * Math.min(w, d) + 1.6 && (t < 9 || Math.min(w, d) > 6)); for (const [u, v, , , t] of up) all = Math.max(all, top.at(u, v) + t);
  for (const [u, v, w, d, , glass] of spin.wells) if (glass) up.push([u, v, w, d, 0.6]); const wells = spin.wells.filter(w => !w[5]).map(([u, v, w, e, y]) => [u, v, w, e, y - d]).filter(([u, v, , , y]) => top.at(u, v) - y > 1.9);
  return { roof: { us: spin.us, vs: spin.vs, cell: spin.cell, kinds, up, wells, par: S[5] }, box, body, all, top };
}
// A roof turned by a quarter as often as q says: where the street front, and with it the axes, came out differently than when the scan was read.
function spun(S, q) { let [us, vs, cell, kinds, up, wells] = S; const some = kinds.find(k => k !== null); kinds = kinds.map(k => k ?? some).map(k => typeof k === 'number' ? { h: k } : { p: k }); while (q--) { const nu = us.length + 1, nv = vs.length + 1, c = []; for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) c.push(cell[(nv - 1 - i) * nu + j]); // u' = -v, v' = u
    [us, vs] = [vs.map(v => -v).reverse(), us]; cell = c; kinds = kinds.map(k => k.p ? { p: k.p.map(([a, b, y]) => [-b, a, y]) } : k); up = up.map(([u, v, w, d, t, y]) => [-v, u, d, w, t, y]); wells = wells.map(([u, v, w, d, ...y]) => [-v, u, d, w, ...y]); } return { us, vs, cell, kinds, up, wells }; }
log('walls', o, 'roofs of the scan', scanned, 'left out', odd, 'light wells', welled, 'towers', tower); o = 0; const TW = { of: [], o: [], top: [], on: [], m: [], p: [], k: [], above: [], over: [], roof: [] }; /* over: how many entries of above each has */ const PLAIN = [T.EDWARD_FLATS, T.SUNSET_PLAIN, T.POSTWAR_ROW, T.MODERN_HOUSE, T.APT_STUCCO, T.STUCCO_SHOPS, T.SHED, T.OFFICE_MID, T.OFFICE_GLASS, T.TOWER_60S, T.SCHOOL]; let known = 0; /* for houses types.mjs has not seen */ const SOLD = new Map();
if (south) {
  // Shops have house numbers. Match by position through the last complete
  // pair of tables, since newly found or duplicate outlines move the numbers.
  const trial = process.env.HOMES, useTrial = trial && fs.existsSync(path.join(trial, 'shops.bin')), folder = useTrial ? trial : path.join(OUT, 'homes');
  const items = await unpack(fs.readFileSync(path.join(useTrial ? trial : OUT, 'shops.bin')));
  const it = items.find(it => it.name === 'south'), shops = openShops(items).south;
  if (it) for (const k of SOUTH) {
    const [h] = await unpack(fs.readFileSync(path.join(folder, k + '.bin'))), o = h.data.o.array;
    for (const [id, list] of shops) { const j = id - it.first - h.from; if (j < 0 || j >= h.n) continue; SOLD.set(o[2 * j] + ',' + o[2 * j + 1], list); }
  }
}
// A named shop divides its windows and doors differently from a plain
// storefront. Check the same frontage as the street bake will see.
const cityShops = !south && fs.existsSync(path.join(OUT, 'shops.bin')) ? openShops(await unpack(fs.readFileSync(path.join(OUT, 'shops.bin')))).city : null;
const RB = Array(n).fill(null);
out.forEach((b, k) => {
  const h = hashStr(b.id), r = (h >>> 8 & 0xffff) / 65536, tall = b.tall, fl = south && b.facts?.levels || clamp(Math.round(tall / (tall > 24 ? 3.6 : 3.15)), 1, 255), m = b.ring.length, res = /RES/.test(b.use), y = b.year || (res || !b.use ? 1905 + r * 50 : 1920 + r * 60);
  const S = STYLE, st = tall > 30 ? (/COMO|COMH/.test(b.use) || (!res && tall > 60) ? (y > 1965 ? (r < 0.6 ? S.GLASS : S.OFFICE) : S.OFFICE) : S.TOWER) : /IND/.test(b.use) ? S.SHED : /GOVT|MISC/.test(b.use) ? (b.A > 500 ? S.INSTITUTION : S.STUCCO) : /COM/.test(b.use) ? (b.A > 1400 && fl < 3 ? S.SHED : fl > 4 ? S.OFFICE : S.SHOPS) : fl >= 4 && (b.units > 6 || b.A > 330) ? (y > 1950 ? S.POSTWAR : S.APARTMENTS) : y < 1916 ? S.VICTORIAN : y < 1951 ? S.STUCCO : y < 1992 ? S.POSTWAR : S.MODERN; tally[st] = (tally[st] || 0) + 1;
  YR[k] = b.year; { const w = WALLS[key(b)], near = (l, v) => l.reduce((b, x, i) => Math.abs(x - v) < Math.abs(l[b] - v) ? i : b, 0); if (w) WC[k] = 1 + (near(WALL_L, w[0]) * 6 + near(WALL_A, w[1])) * 7 + near(WALL_B, w[2]); } { const t = TONES[key(b)], [r, g, c] = t ?? roofColour(b).map(v => v * 0.8), q = Math.round(g / 4), light = (a, b, c) => 0.2126 * (a / 255) ** 2.2 + 0.7152 * (b / 255) ** 2.2 + 0.0722 * (c / 255) ** 2.2; if (t?.length > 6) RD[k] = clamp(Math.round(t[6] * 0.3), 1, 15) << 4 | clamp(Math.round(Math.log2(light(t[3], t[4], t[5]) / light(r, g, c)) * 2) + 8, 0, 15); /* a second tone: share of the roof in 1/30, and how many half stops lighter or darker, 8 for none */ RC.set([q, Math.round((r - g) / 4), Math.round((c - g) / 4), clamp(Math.round(b.peak * 5), 0, 127)], k * 4); } /* green, and how far red and blue lie from it */ US[k * 2] = USES.indexOf(b.use) + 1; US[k * 2 + 1] = Math.min(255, b.units); where.push(b.addr); O.set([Math.round((b.X - X0) * 4), Math.round((b.Z - Z0) * 4)], k * 2); const { W } = b;
  for (const w of W) { w.from = clamp(Math.round((ground(b.ring[W.indexOf(w)][0] / 2 + b.ring[(W.indexOf(w) + 1) % m][0] / 2 + w.nx * 0.5, b.ring[W.indexOf(w)][1] / 2 + b.ring[(W.indexOf(w) + 1) % m][1] / 2 + w.nz * 0.5) - b.base) * 4), 0, 255); if (w.kind !== KIND.HIDDEN) continue; // against the house next door: seen as far as it stands above that one
    let mine = -1e9, over = 1e9; for (const [v, x, z] of w.by) { const nb = list[v - 1]; mine = Math.max(mine, b.over ? b.over(x - w.nx * 0.4, z - w.nz * 0.4) : b.top); over = Math.min(over, nb.over ? nb.over(x + w.nx * 1.4, z + w.nz * 1.4) : nb.top); } if (mine - over >= 0.5) { w.kind = KIND.ABOVE; w.from = clamp(Math.floor((over - b.base) * 2) - 1, 0, 255); } }
  for (const t of b.towers) { // towers, whose walls are blind as far up as a neighbour stands against them
    const n = t.P.length, R = new Int32Array(n * 2), was = TW.above.length; TW.of.push(k); TW.o.push(Math.round((t.X - X0) * 4), Math.round((t.Z - Z0) * 4)); TW.top.push(Math.ceil(t.all * 25 - 0.5)); TW.on.push(t.on); TW.m.push(n); TW.roof.push(writeRoof(t.roof, Math.ceil(t.all * 25 - 0.5) / 25, t.box));
    t.P.forEach((p, i) => { R[i * 2] = Math.round(p[0] * 25); R[i * 2 + 1] = Math.round(p[1] * 25); for (const c of [0, 1]) TW.p.push(R[i * 2 + c] - foretell(R, i, c)); const w = t.W[i]; let kind = KIND.FRONT; if (w.by.length > 2) { let mine = -1e9, over = 1e9, low = 1e9; for (const [v, x, z] of w.by) { const nb = list[v - 1]; mine = Math.max(mine, t.over(x - w.nx * 0.4, z - w.nz * 0.4)); low = Math.min(low, b.whole(x - w.nx * 0.4, z - w.nz * 0.4)); over = Math.min(over, nb.over ? nb.over(x + w.nx * 1.4, z + w.nz * 1.4) : nb.top); } if (over > low + 1) { kind = mine - over >= 0.5 ? KIND.ABOVE : KIND.HIDDEN; if (kind === KIND.ABOVE) TW.above.push(clamp(Math.floor((over - b.base) * 2) - 1, 0, 255)); } } TW.k.push(kind); }); TW.over.push(TW.above.length - was); }
  // Pitched roofs where the scan says nothing: the highest point stands well above the middle height, on a house small and simple enough to carry one.
  let box = null; if (!b.roof && b.A < 280 && b.A > 32 && fl < 5) for (let i = 0; i < m; i++) { const { nx, nz, l } = W[i]; if (l < 2.5) continue; const ux = -nz, uz = nx; let a = 1e9, c = -1e9, d = 1e9, e = -1e9; for (const s of b.ring) { const u = s[0] * ux + s[1] * uz, v = -s[0] * uz + s[1] * ux; a = Math.min(a, u); c = Math.max(c, u); d = Math.min(d, v); e = Math.max(e, v); } const ar = (c - a) * (e - d); if (!box || ar < box) box = ar; }
  const burned = b.cx * 0.986564 + b.cz * 0.163374 > -441 && b.cz < 4600, chance = burned ? 0.03 : y < 1916 ? 0.36 : y < 1951 ? (/SRES/.test(b.use) ? 0.30 : 0.08) : 0.08, // east of Van Ness everything went up after the fire of 1906, with flat roofs
    gable = box && b.A / box > 0.72 && b.peak > 1.2 && b.peak < 5 && r < chance && st !== S.SHED, rise = gable ? clamp(b.peak * 1.7, 1.6, 4.2) : 0; if (gable) pitched++; if (b.roof) { RB[k] = writeRoof(b.roof, Math.round((b.top - b.lo) * 25) / 25, b.box); if (b.roof.kinds.some(q => q.p)) pitched++; }
  Y.set([Math.round(b.lo * 25), Math.round((b.lo - b.base) * 25), Math.round((b.top - rise * 0.5 - b.lo) * 25)], k * 3); const told = knownAt(b.cx, b.cz), kind = south ? south.kindFor(b, fl, SOLD.get(key(b))?.length ?? 0) : SORT?.[key(b)], sort = kind && [told?.type ?? LATE[b.id]?.type ?? kind[0], ...kind.slice(1)]; if (sort) { LO[k] = sort[1] | sort[2] << 4; known++; } M.set([m, SORT ? sort?.[0] ?? PLAIN[st] : st, fl, gable ? Math.round(rise * 10) + ((h >>> 28) < 5 ? 128 : 0) : 0], k * 4); // top bit: hipped
  const R = new Int32Array(m * 2); b.ring.forEach((p, i) => { R[i * 2] = Math.round((p[0] - b.X) * 25); R[i * 2 + 1] = Math.round((p[1] - b.Z) * 25); for (const c of [0, 1]) P[o * 2 + c] = R[i * 2 + c] - foretell(R, i, c); K[o] = W[i].kind | (W[i].near ? 8 : 0) | (b.axis === i && b.roof ? ROOF_AXIS : 0); if (W[i].kind === KIND.ABOVE) OV.push(W[i].from); kinds[W[i].kind]++; o++; });
});
// Garages, from the driveways that sheet-ground.mjs traced to a wall: two a house at most (wall, 0.1 m along it, 0.1 m wide), 255 where nobody looked. Run that bake first, then this one again.
const GA = new Uint8Array(n * 6).fill(255); { const dir = path.join(WORK, 'garages'), of = new Map(); for (let i = 0; i < n; i++) of.set(`${O[i * 2]},${O[i * 2 + 1]}`, i); let none = 0, some = 0, lost = 0, off = 0; if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) { const { gar, known } = JSON.parse(fs.readFileSync(path.join(dir, f))); for (const k of known) { const i = of.get(k); if (i === undefined) { lost++; continue; } if (GA[i * 6 + 2] === 255) { GA.fill(0, i * 6, i * 6 + 6); none++; } } for (const [k, l] of Object.entries(gar)) { const i = of.get(k); if (i === undefined) { lost++; continue; } GA.fill(0, i * 6, i * 6 + 6); const L = l.filter(([e]) => e < out[i].ring.length); off += l.length - L.length; L.forEach(([e, s, w], j) => GA.set([e, Math.round(s * 10), Math.round(w * 10)], i * 6 + j * 3)); some++; } } log('garages at', some, 'houses, looked at', none, 'more, unknown places', lost, 'on walls the outline has lost', off); }
if (!south && process.argv.includes('--keep-city-garages')) {
  let checked = 0;
  for (const file of FILES) {
    const [before] = await unpack(fs.readFileSync(path.join(OUT, 'homes', file + '.bin'))), was = before.data.o.array;
    for (let j = 0; j < before.n; j++) {
      const i = before.from + j;
      if (O[i * 2] !== was[j * 2] || O[i * 2 + 1] !== was[j * 2 + 1]) {
        if (SORT && before.typed && islandReplacement(i, X0 + O[i * 2] / 4, Z0 + O[i * 2 + 1] / 4,
          before.x0 + was[j * 2] / 4, before.z0 + was[j * 2 + 1] / 4)) continue;
        throw new Error('House numbers changed at ' + i + '. Rebuild the full garage survey.');
      }
      if (out[i].cz < beyond.LINE) GA.set(before.data.gar.array.subarray(j * 6, j * 6 + 6), i * 6);
    }
    checked += before.n;
  }
  if (checked !== n) throw new Error('House count changed. Rebuild the full garage survey.');
}
// The curb survey stops at the county line, even in the city files. A traced
// driveway wins. Else take the setback and a possible drive from the street.
for (let i = 0; i < n; i++) {
  const b = out[i]; if (!south && b.cz < beyond.LINE) continue;
  if (b.fit) b.fit.shops = south ? SOLD.get(key(b)) : cityShops?.get(i);
  const plan = fronts.plan(b, index.get(b), M[i * 4 + 1], SOLD.has(key(b)));
  LO[i] = (LO[i] & 240) | plan.depth;
  if (GA[i * 6 + 2] === 255 || !GA[i * 6 + 2]) { GA.fill(0, i * 6, i * 6 + 6); if (plan.garage) GA.set(plan.garage, i * 6); }
}
log('beyond the county line', fronts.tally);
// Files of about equal size, cut between cells, so that several helpers of the page can each unpack their own.
{ const DIR = path.join(process.env.HOMES ?? path.join(OUT, 'homes')), at = new Uint32Array(n + 1), over = new Uint32Array(n + 1); fs.mkdirSync(DIR, { recursive: true }); for (let i = 0; i < n; i++) { at[i + 1] = at[i] + M[i * 4]; over[i + 1] = over[i]; for (let j = at[i]; j < at[i + 1]; j++) if ((K[j] & 7) === KIND.ABOVE) over[i + 1]++; } const above = Uint8Array.from(OV); let a = 0, bytes = 0, ta = 0, tp = 0, tv = 0;
  for (let k = 0; k < FILES.length; k++) { let b = a + 1; while (b < n && (k === FILES.length - 1 || at[b] < at[n] * (k + 1) / FILES.length || out[b].key === out[b - 1].key)) b++; const cut = (v, s) => v.subarray(a * s, b * s), items = [{ name: 'homes', n: b - a, from: a, x0: X0, z0: Z0, ...(SORT ? { typed: 1 } : {}), data: { o: { array: cut(O, 2), size: 2 }, y: { array: cut(Y, 3), size: 3 }, m: { array: cut(M, 4), size: 4 }, p: { array: P.subarray(at[a] * 2, at[b] * 2), size: 2 }, k: K.subarray(at[a], at[b]), above: above.subarray(over[a], over[b]), rise: GD.subarray(at[a], at[b]), year: cut(YR, 1), rc: { array: cut(RC, 4), size: 4 }, rd: cut(RD, 1), wc: cut(WC, 1), use: { array: cut(US, 2), size: 2 }, gar: { array: cut(GA, 6), size: 6 }, ...(SORT ? { lot: cut(LO, 1) } : {}), ...Object.fromEntries(sortRoofs(RB.slice(a, b)).map((c, i) => ['r' + i, c])) } }];
    let tb = ta, q = tp, v = tv; while (tb < TW.of.length && TW.of[tb] < b) { q += TW.m[tb]; v += TW.over[tb++]; } if (tb > ta) items.push({ name: 'towers', n: tb - ta, first: n + ta, data: { of: Uint16Array.from(TW.of.slice(ta, tb), i => i - a), o: { array: Uint16Array.from(TW.o.slice(ta * 2, tb * 2)), size: 2 }, top: Uint16Array.from(TW.top.slice(ta, tb)), on: Uint8Array.from(TW.on.slice(ta, tb)), corners: Uint8Array.from(TW.m.slice(ta, tb)), p: { array: Int16Array.from(TW.p.slice(tp * 2, q * 2)), size: 2 }, k: Uint8Array.from(TW.k.slice(tp, q)), above: Uint8Array.from(TW.above.slice(tv, v)), ...Object.fromEntries(sortRoofs(TW.roof.slice(ta, tb)).map((c, i) => ['r' + i, c])) } }); ta = tb; tp = q; tv = v; // towers are numbered after all houses
    fitStreet(items[0], out, coarse, RB);
    // The preliminary survey has no type or tower tables yet.
    if (!south && SORT && k === 0) islandHouses(items, coarse);
    const p = pack(items); fs.writeFileSync(path.join(DIR, `${FILES[k]}.bin`), p); bytes += p.length; a = b; } log(FILES.length, 'files of houses,', (bytes / 1e6).toFixed(2), 'MB'); }
// Addresses are only read when somebody clicks a house. "0000 2801 LEAVENWORTH         ST0000" -> 2801 Leavenworth St
const word = w => w.replace(/^0+(?=\d)/, '').toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()), street = a => { const m = /^(\S+)\s+(\S+)\s+(.+?)\s+([A-Z]{2})?\d{4}/.exec(a ?? ''); return m && +m[2] ? `${+m[2]} ${m[3].trim().split(/\s+/).map(word).join(' ')}${m[4] ? ' ' + word(m[4]) : ''}` : ''; }; { const names = [''], ix = new Map([['', 0]]), no = new Uint16Array(n), st = new Uint16Array(n); where.map(street).forEach((a, i) => { const m = /^(\d+) (.+)$/.exec(a); if (!m) return; no[i] = +m[1]; if (!ix.has(m[2])) { ix.set(m[2], names.length); names.push(m[2]); } st[i] = ix.get(m[2]); }); if (!south) fs.writeFileSync(path.join(process.env.HOMES ?? OUT, 'addresses.bin'), pack([{ name: 'addresses', names, data: { no, st } }], { report: true })); }
log(n, 'buildings', seated, 'on grown streets', np, 'walls', 'styles', JSON.stringify(tally), 'kinds', kinds.join(), 'pitched', pitched, 'of known kind', known, 'below sea', out.filter(b => b.lo < SEA).length);
