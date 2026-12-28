// Streets, sidewalks, curbs, yards, the crooked block, tracks and markings for the detailed area.
// Output: public/world/streets.bin (tiled ground meshes) and public/world/lines.bin (lines other builders and the page need).
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import path from 'node:path';
import Delaunator from 'delaunator';
import C from '@kninnug/constrainautor';
import { covers } from '../../src/world/assets/waterfront.js';
import { OUT, footprints, rng } from '../build/geo.mjs';
import { WORK } from '../data/lib.mjs';
import { pack, inOrder } from './pack.mjs';
import { CLS, layout } from './layout.mjs';
import { surfaces, curbLines, curbAt, heroMargin, runs } from './surface.mjs';
import { Drape } from './drape.mjs';
import { parkOpening, parkFlight, parkPins, underPark } from '../../regions/russian-hill/francisco.plan.js';
import { keepCourtFloor, courtFlight, courtPins, underCourt } from '../../regions/russian-hill/court.plan.js';
import { lowerRecesses } from './houses/recesses.mjs';
import { bedLid, bedLoops, crookedDetail, crookedPlan, edgeHeights, roadside, seat } from './crooked.mjs';
import { cheapest } from './ground/cheapest.mjs'; import { homeWalls, on, onTop, wallSegments, wallTops } from './home-walls.mjs'; import { BRICKS } from './home-streets.mjs';
import { bankWalls, edgeSide } from './bankwall.mjs'; import { cornerHedges } from './corner.mjs'; import { markings } from './markings.mjs'; import { REDS } from './surveyed-marks.mjs';
import { EXT, Mesh, SEA, Segments, bbox, clamp, dist, fromGrid, inBox, inPoly, project, resample, smoothValues, smoothstep, toGrid } from './lib.mjs';

const Constrain = C.default?.default || C.default || C, t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
export const MAT = { ASPHALT: 0, WALK: 1, LOT: 2, BRICK: 3, SOIL: 4, DRIVE: 5, STAIR: 6, CURB: 7, WALL: 8, PAINT: 9, PATCH: 10, COVER: 11, TILE: 12, TERRACE: 13, KERB: 14 };

const L = layout({ log }), { blocks, cls, X, S } = L;
// Walls between two levels stand as solid bodies in the ground: a flat top of their own class, upright faces down to whatever lies beside them.
const HW = parkOpening(homeWalls()), tops = wallTops(HW), capS = wallSegments(HW), capAt = (x, z) => { const q = capS.near(x, z, 1.2); return q.tag ? { ...on(q, x, z), w: q.tag.w } : null; }; for (const t of tops) cls.fill([t.ring], CLS.CAP);
const { ground, raw } = surfaces(cls), curbs = curbLines(L, ground, { log });

// ---- street centrelines, all oriented the same way so left and right mean the same thing everywhere
const smoothLine = (p, step, sigma) => { const q = resample(p, step), xs = smoothValues(q.map(a => a[0]), sigma / step), zs = smoothValues(q.map(a => a[1]), sigma / step); return q.map((_, i) => [i === 0 ? q[0][0] : i === q.length - 1 ? q.at(-1)[0] : xs[i], i === 0 ? q[0][1] : i === q.length - 1 ? q.at(-1)[1] : zs[i]]); };
const track = id => { let p = S.osm.ways.find(w => w.id === id).p.slice(); if (p[0][1] > p.at(-1)[1]) p.reverse(); return p; };
const west = track(144346227), east = track(197979148);
// The two Hyde Street tracks are described by the line midway between them, running north to south.
const medianRaw = resample(west.filter(p => p[1] > -470 && p[1] < 440), 3).map(p => { const q = project(east, p[0], p[1]), a = east[q.i], b = east[q.i + 1]; return [(p[0] + a[0] + (b[0] - a[0]) * q.t) / 2, (p[1] + a[1] + (b[1] - a[1]) * q.t) / 2]; });
const northEnd = east.filter(p => p[1] < -462).map(p => [p[0] - 1.53, p[1] - 0.26]);
const drawn = smoothLine([...northEnd, ...medianRaw], 2, 5), HALF = 1.525;
// The map has the tracks 0.6 to 0.9 m too far west; the double yellow line midway between them in the lidar picture gives the true place (tools/bake/paint.mjs, .../hyde-track.json).
const OFF = JSON.parse(fs.readFileSync(path.join(WORK, 'hyde-track.json'))).offset, offAt = z => { if (z <= OFF[0][0]) return OFF[0][1]; for (let i = 1; i < OFF.length; i++) if (z <= OFF[i][0]) return OFF[i - 1][1] + (OFF[i][1] - OFF[i - 1][1]) * (z - OFF[i - 1][0]) / (OFF[i][0] - OFF[i - 1][0]); return OFF.at(-1)[1]; };
const median = drawn.map((p, i) => { const a = drawn[Math.max(0, i - 1)], b = drawn[Math.min(drawn.length - 1, i + 1)], l = dist(a, b) || 1, o = offAt(p[1]); return [p[0] + (b[1] - a[1]) / l * o, p[1] - (b[0] - a[0]) / l * o]; });
const ways = S.roads.filter(r => r.kind !== 'service' || r.name).map(r => { const a = toGrid(...r.p[0]), b = toGrid(...r.p.at(-1)), flip = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? a[0] > b[0] : a[1] > b[1]; return { ...r, axis: Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 'u' : 'v', p: flip ? r.p.slice().reverse() : r.p }; });
const roadSeg = new Segments(12); ways.forEach((w, i) => roadSeg.line(w.p, false, i));
const lateral = (line, x, z) => { // signed offset (positive to the right of travel) and distance along, continued past the ends
  const q = project(line, x, z), a = line[q.i], b = line[q.i + 1], l = dist(a, b) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, px = x - a[0], pz = z - a[1]; return [-(dx * pz - dz * px) * -1, q.s - q.t * l + dx * px + dz * pz, dx, dz];
};
const HYDE = -1;
function streetOf(x, z) {
  if (z < 425 && z > -556 && project(median, x, z).d < 6.5) return HYDE;
  let q = roadSeg.near(x, z, 30); return q.tag ?? 0;
}
const streetCoord = (id, x, z) => id === HYDE ? lateral(median, x, z) : lateral(ways[id].p, x, z);
// How far into a junction a spot is, 0 mid-block to 1 in the middle.
function junction(id, x, z) {
  const axis = id === HYDE ? 'v' : ways[id].axis; let d = 99; for (const w of nearWays(x, z)) if (w.axis !== axis && w.name) d = Math.min(d, project(w.p, x, z).d); if (axis === 'u') d = Math.min(d, project(median, x, z).d); return 1 - smoothstep(5.5, 11, d);
}
const wayCells = new Map(); ways.forEach(w => { const b = bbox(w.p); for (let i = Math.floor((b[0] - 24) / 32); i <= Math.floor((b[2] + 24) / 32); i++) for (let k = Math.floor((b[1] - 24) / 32); k <= Math.floor((b[3] + 24) / 32); k++) { const q = i + ',' + k; if (!wayCells.has(q)) wayCells.set(q, []); wayCells.get(q).push(w); } });
const nearWays = (x, z) => wayCells.get(Math.floor(x / 32) + ',' + Math.floor(z / 32)) || [];

// ---- crooked block: stairs become their own surface so the ground opens for them
// Francisco Park and the chocolate factory have surveyed flights and their own landings.
const extra = S.steps.filter(w => !parkFlight(w.p) && !courtFlight(w.p) && w.p.length > 1 && w.p.every(p => heroMargin(p[0], p[1]) > 4) && !w.p.every(p => p[0] > -4 && p[0] < 137 && p[1] > -93 && p[1] < -43)).map(w => ({ id: 'x' + w.id, w: +w.t.width || 1.7, mat: /brick/.test(w.t.surface || '') ? 'brick' : 'concrete', p: w.p }));
// A flight ends where the street begins: the map draws many of them a little too far.
for (const w of extra) { const q = resample(w.p, 0.1), ok = q.map(p => { const c = cls.at(p[0], p[1]); return c !== CLS.ROAD && c !== CLS.CAP; }); let best = [0, 0], a = -1; for (let i = 0; i <= q.length; i++) { if (i < q.length && ok[i]) { if (a < 0) a = i; } else if (a >= 0) { if (i - a > best[1]) best = [a, i - a]; a = -1; } } if (best[1] === q.length || best[1] < 6) continue; const [s, n] = best, e = s + n - 1, inner = []; let l = 0; for (let i = 0; i < w.p.length; i++) { if (i) l += dist(w.p[i - 1], w.p[i]); if (l > s * 0.1 + 0.15 && l < e * 0.1 - 0.15) inner.push(w.p[i]); } log('flight', w.id, 'cut from', (q.length / 10).toFixed(1), 'to', (n / 10).toFixed(1), 'm at', q[s].map(v => v.toFixed(0)).join()); w.p = [q[s], ...inner, q[e]]; }
const plan = crookedPlan(X), strips = [];
for (const w of [...X.walks, ...extra]) { const N = w.p.map((_, i) => { const a = w.p[Math.max(0, i - 1)], b = w.p[Math.min(w.p.length - 1, i + 1)], l = dist(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); const l = w.p.map((q, i) => [q[0] + N[i][0] * w.w / 2, q[1] + N[i][1] * w.w / 2]), r = w.p.map((q, i) => [q[0] - N[i][0] * w.w / 2, q[1] - N[i][1] * w.w / 2]); strips.push([...l, ...r.reverse()]); }
for (const s of strips) cls.fill([s], CLS.STAIR, v => v !== CLS.BRICK && v !== CLS.DRIVE && v !== CLS.ROAD); cls.edges(8);
const bed = b => ({ ring: b.ring, box: bbox(b.ring) }), polys = { brick: [bed(X)], stair: strips.map(r => bed({ ring: r })), drive: X.drives.map(bed), bed: X.beds.map(bed), parcel: L.parcels.map(p => ({ ring: p.rings[0], holes: p.rings.slice(1), box: bbox(p.rings[0]) })) };
const hit = (list, x, z) => list.some(o => x >= o.box[0] && x <= o.box[2] && z >= o.box[1] && z <= o.box[3] && inPoly(o.ring, x, z) && !(o.holes || []).some(h => inPoly(h, x, z)));
const shut = r => [...r, r[0]], brickRim = shut(X.ring), driveRims = X.drives.map(d => shut(d.ring)), rim = (r, x, z) => project(r, x, z).d;
// Class of a point. The raster answers away from borders; exact outlines decide next to them. A sliver left between a bed's rounded tip, the road and a driveway is driveway.
const behind = edgeSide(L.setbacks);
function classAt(x, z) {
  const i = Math.floor((x - EXT[0]) / 0.25), k = Math.floor((z - EXT[1]) / 0.25); if (i < 0 || k < 0 || i >= cls.W || k >= cls.H) return 255; const o = k * cls.W + i; if (cls.d[o] > 1) return cls.v[o]; if (onTop(tops, x, z)) return CLS.CAP; if (cls.v[o] === CLS.WALK || cls.v[o] === CLS.LOT) { const s = behind(x, z); if (s !== null) return s ? CLS.LOT : CLS.WALK; }
  if (x > -5 && x < 137 && z > -95 && z < -40) { if (hit(polys.brick, x, z)) return CLS.BRICK; if (hit(polys.drive, x, z)) return CLS.DRIVE; if (hit(polys.stair, x, z)) return CLS.STAIR; if (hit(polys.bed, x, z)) return CLS.BED; if (rim(brickRim, x, z) < 0.9 && driveRims.some(r => rim(r, x, z) < 0.8)) return CLS.DRIVE; }
  else if (hit(polys.stair, x, z) && [0, -1, 1, -cls.W, cls.W].some(d => cls.v[o + d] === CLS.STAIR)) return CLS.STAIR;
  const inside = blocks.some(b => x >= b.box[0] && x <= b.box[2] && z >= b.box[1] && z <= b.box[3] && inPoly(b.p, x, z)); if (!inside) return cls.v[o] === CLS.LOT ? CLS.LOT : CLS.ROAD; const v = cls.v[o]; if (v === CLS.LOT || v === CLS.WALK) return v; for (const r of [1, 2, 3, 5]) { const w = [r, -r, r * cls.W, -r * cls.W, r * cls.W + r, r * cls.W - r, -r * cls.W + r, -r * cls.W - r].map(d => cls.v[o + d]).find(q => q === CLS.LOT || q === CLS.WALK); if (w !== undefined) return w; } return CLS.LOT;
}

// ---- one planar triangulation for every surface
const P = [], key = new Map(), chains = [], onCurb = new Map();
const pt = (x, z) => { const k = Math.round(x * 40) * 1e6 + Math.round(z * 40); let i = key.get(k); if (i === undefined) { i = P.push([x, z]) - 1; key.set(k, i); } return i; };
const chain = (p, closed) => { const id = p.map(q => inBox(EXT, q[0], q[1], -0.01) ? pt(q[0], q[1]) : -1); for (let i = 0; i < id.length - (closed ? 0 : 1); i++) { const a = id[i], b = id[(i + 1) % id.length]; if (a >= 0 && b >= 0 && a !== b) chains.push([a, b]); } return id; };
const dense = (l, step) => l.flatMap((p, i) => { const q = l[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.round(dist(p, q) / step)); return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }); // keeps every corner, so neighbours that share an outline are cut at the same points
// Tops of the walls first; a street's outline stops at a wall and is tied to its nearest corner, because it would run inside the wall.
const rims = tops.map(t => dense([...t.ring, t.ring[0]], 0.5)); for (const r of rims) chain(r); for (const b of BRICKS) if (b.seam) chain(dense(b.seam, 0.5));
const tie = q => { let b = null, d = 1.6; for (const r of rims) for (const p of r) { const e = dist(p, q); if (e < d) { d = e; b = p; } } return b ?? q; };
for (const r of curbs.list) {
  const mark = (id, i) => { if (id >= 0 && !onCurb.has(id)) onCurb.set(id, { r, i }); }; if (!r.kind.includes('wall')) { chain(r.p, true).forEach(mark); continue; }
  for (const [s, len] of runs(r.kind.map(k => k !== 'wall'))) { const at = Array.from({ length: len }, (_, q) => (s + q) % r.p.length), p = at.map(i => r.p[i]); chain([tie(p[0]), ...p, tie(p.at(-1))]).slice(1, -1).forEach((id, q) => mark(id, at[q])); }
}
chain(resample(X.north, 0.35)); chain(resample(X.south, 0.35)); { const n = X.north.length, r = X.ring; chain(resample([r[n - 1], r[n]], 0.35)); chain(resample([r.at(-1), r[0]], 0.35)); chain(resample([...X.paved, X.paved[0]], 0.35)); }
for (const b of [...X.beds, ...X.drives]) { const e = b.edge; if (b.back.length) chain(dense(e.length ? [e.at(-1), ...b.back, e[0]] : [...b.back, b.back[0]], 0.4)); } for (const s of strips) chain(resample(s, 0.45, true), true); for (const j of plan.joints) chain(resample(j, 0.45).filter(q => hit(polys.brick, q[0], q[1])));
{ const e = []; for (let x = EXT[0]; x < EXT[2]; x += 5) e.push([x, EXT[1]]); for (let z = EXT[1]; z < EXT[3]; z += 5) e.push([EXT[2], z]); for (let x = EXT[2]; x > EXT[0]; x -= 5) e.push([x, EXT[3]]); for (let z = EXT[3]; z > EXT[1]; z -= 5) e.push([EXT[0], z]); chain(e, true); }
// Edges of the paving at walls and banks, and the short returns to the lot line at their ends.
for (const s of L.setbacks) { const n = s.line.length; chain(dense([s.ring[2 * n - 1], ...s.line.map(q => [q[0], q[1]]), s.ring[n]], 0.5)); }
// Property lines wherever they separate a sidewalk from a lot.
let lines = 0; for (const p of L.parcels) for (const ring of p.rings) for (let i = 0; i < ring.length; i++) {
  const a = ring[i], b = ring[(i + 1) % ring.length], l = dist(a, b); if (l < 0.3 || !inBox(EXT, a[0], a[1]) || !inBox(EXT, b[0], b[1])) continue; const nx = -(b[1] - a[1]) / l * 0.6, nz = (b[0] - a[0]) / l * 0.6, near = heroMargin(a[0], a[1]) > 0, n = Math.max(1, Math.round(l / (near ? 0.9 : 3))); let run = [];
  const flush = () => { if (run.length > 1) { chain(run); lines++; } run = []; };
  for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, u = cls.at(x + nx, z + nz), w = cls.at(x - nx, z - nz); if (u !== w && (u === CLS.LOT || w === CLS.LOT)) run.push([x, z]); else flush(); } flush();
}
log('outline points', P.length, 'property lines', lines);
const homes = new Segments(16), foot = []; for (const f of footprints()) { const r = f.rings[0].map(q => [q[0] + 1.0, q[1] + 0.5]); if (r.some(q => inBox(EXT, q[0], q[1]))) foot.push({ ...f, rings: [r, ...f.rings.slice(1).map(h => h.map(q => [q[0] + 1.0, q[1] + 0.5]))], box: bbox(r) }); }
const footCells = new Map(); foot.forEach(f => { for (let i = Math.floor(f.box[0] / 16); i <= Math.floor(f.box[2] / 16); i++) for (let k = Math.floor(f.box[1] / 16); k <= Math.floor(f.box[3] / 16); k++) { const q = i * 4096 + k; if (!footCells.has(q)) footCells.set(q, []); footCells.get(q).push(f); } });
const underHouse = (x, z) => (footCells.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || []).some(f => inPoly(f.rings[0], x, z));
const fill = (step, want, ok) => { for (let u = -820; u < 820; u += step) for (let v = -1080; v < 620; v += step) { const [x, z] = fromGrid(u, v); if (!inBox(EXT, x, z, 0.5) || !ok(x, z)) continue; const o = Math.floor((z - EXT[1]) / 0.25) * cls.W + Math.floor((x - EXT[0]) / 0.25); if (cls.v[o] !== want || cls.d[o] * 0.25 < Math.min(1.6, step * 0.45)) continue; pt(x, z); } };
const hero = (x, z) => heroMargin(x, z) > -4, hydeN = (x, z) => !hero(x, z) && z < 0 && project(median, x, z).d < 16;
// Doors with ground above their sill get points of their own, so that the level place before them keeps its shape.
const DOORS = fs.existsSync('data/work/houses/thresholds.json') ? JSON.parse(fs.readFileSync('data/work/houses/thresholds.json')) : [], doorS = new Segments(4); for (const t of DOORS) doorS.add(t.a, t.b, t);
const front = new Set(); // points on the face of a house at its doors: behind them the ground is left out
let pads = 0, cuts = 0; for (const t of DOORS) { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], w = Math.hypot(dx, dz) || 1, at = (u, v) => [t.a[0] + dx / w * u + t.n[0] * v, t.a[1] + dz / w * u + t.n[1] * v], c = p => cls.at(p[0], p[1]);
  if ([[-0.3, 0], [w + 0.3, 0]].every(([u]) => { const p = at(u, t.recess), k = c(p); return inBox(EXT, p[0], p[1], 0.5) && (k === CLS.WALK || k === CLS.LOT || k === CLS.DRIVE); })) for (const id of chain(t.recess > 0.2 ? [at(-0.3, 0), at(-0.3, t.recess), at(w + 0.3, t.recess), at(w + 0.3, 0)] : [at(-0.3, t.recess), at(w + 0.3, t.recess)])) if (id >= 0) front.add(id);
  if (![[0.1, 0.1], [w - 0.1, 0.1], [w / 2, 0.7], [w / 2, 1.2]].some(([u, v]) => { const p = at(u, t.recess + v), k = c(p); return (k === CLS.WALK || k === CLS.LOT || k === CLS.DRIVE) && ground(k, p[0], p[1])[0] > t.sill + 0.03; })) continue; pads++; const n = Math.max(1, Math.round((w + 0.6) / 0.6)); for (const v of [0.02, 0.6, 1.2, 1.7, 2.2]) for (const u of [-1.3, -0.8, ...Array.from({ length: n + 1 }, (_, i) => -0.3 + (w + 0.6) * i / n), w + 0.8, w + 1.3]) { const p = at(u, t.recess + v), o = Math.floor((p[1] - EXT[1]) / 0.25) * cls.W + Math.floor((p[0] - EXT[0]) / 0.25); if (inBox(EXT, p[0], p[1], 0.5) && cls.d[o] > 1) pt(p[0], p[1]); }
  // A stoop or a sill of the old scan stands between the opening and the walk: it is cut away as wide as the opening, up to where the ground lies at the sill again.
  const over = v => [0.15, w / 2, w - 0.15].some(u => { const p = at(u, t.recess + v), k = c(p); return (k === CLS.WALK || k === CLS.LOT || k === CLS.DRIVE || k === CLS.BED) && ground(k, p[0], p[1])[0] > t.sill + 0.04; }); let cut = 0; for (let v = 0.1; v < 2.55; v += 0.1) if (!over(v)) { cut = v; break; } if (cut < 0.15) continue; t.cut = cut; cuts++;
  for (let v = 0.02; v < cut + 0.25; v += 0.4) for (const u of [-0.36, -0.2, w / 2, w + 0.2, w + 0.36]) { const p = at(u, t.recess + Math.min(v, cut)); if (inBox(EXT, p[0], p[1], 0.5)) pt(p[0], p[1]); } } log('doors with higher ground before them', pads, 'of', DOORS.length, 'way cut through a stoop', cuts);
fill(1.2, CLS.ROAD, hero); fill(0.8, CLS.WALK, hero); fill(1.6, CLS.LOT, (x, z) => hero(x, z) && !underHouse(x, z)); fill(5.0, CLS.LOT, (x, z) => hero(x, z) && underHouse(x, z));
fill(0.45, CLS.BRICK, hero); fill(0.45, CLS.BED, hero); fill(0.5, CLS.DRIVE, hero); fill(1.6, CLS.ROAD, hydeN); fill(4, CLS.ROAD, (x, z) => !hero(x, z) && !hydeN(x, z)); fill(2.2, CLS.WALK, (x, z) => !hero(x, z)); fill(6, CLS.LOT, (x, z) => !hero(x, z));
const sides = roadside(X, ground, classAt, CLS), loops = bedLoops(X, ground, classAt, CLS, sides), lid = bedLid(loops), verge = edgeHeights(sides, loops); for (const [x, z] of verge.rows) pt(x, z);
for (const [x, z] of [...parkPins(), ...courtPins()]) pt(x, z);
const F = new Float64Array(P.length * 2); P.forEach((p, i) => { F[i * 2] = p[0]; F[i * 2 + 1] = p[1]; }); const D = new Delaunator(F), con = new Constrain(D); let bad = 0; for (const [a, b] of chains) try { con.constrainOne(a, b); } catch { bad++; } log('points', P.length, 'triangles', D.triangles.length / 3, 'outline edges', chains.length, 'skipped', bad);

// ---- classify, then give each surface its own vertices and heights
const nT = D.triangles.length / 3, tc = new Uint8Array(nT), ts = new Int16Array(nT); let sea = 0;
for (let t = 0; t < nT; t++) {
  const a = P[D.triangles[t * 3]], b = P[D.triangles[t * 3 + 1]], c = P[D.triangles[t * 3 + 2]], x = (a[0] + b[0] + c[0]) / 3, z = (a[1] + b[1] + c[1]) / 3; if (Math.max(dist(a, b), dist(b, c), dist(c, a)) > 60) { tc[t] = 255; continue; }
  tc[t] = classAt(x, z); if (tc[t] === CLS.ROAD) ts[t] = streetOf(x, z);
}
// On the crooked block the strips beside the flights are paved, and little leftovers between two outlines go to the neighbour they share most of their border with.
{
  const mid = t => { const q = [0, 1, 2].map(k => P[D.triangles[t * 3 + k]]); return [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3]; }, area = t => { const [a, b, c] = [0, 1, 2].map(k => P[D.triangles[t * 3 + k]]); return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }, zone = new Set(); let swept = 0;
  for (let t = 0; t < nT; t++) { const [x, z] = mid(t); if (tc[t] === 255 || x < -2 || x > 133 || z < -93 || z > -43) continue; zone.add(t); if (tc[t] === CLS.LOT && X.walks.some(w => project(w.p, x, z).d < w.w / 2 + 0.5)) tc[t] = CLS.WALK; }
  const seen = new Set(); for (const t0 of zone) { if (seen.has(t0) || tc[t0] === CLS.ROAD || tc[t0] === CLS.STAIR) continue; const part = [t0], side = new Map(); let sum = 0; seen.add(t0);
    for (let q = 0; q < part.length; q++) { const t = part[q]; sum += area(t); for (let k = 0; k < 3; k++) { const o = D.halfedges[t * 3 + k]; if (o < 0) continue; const u = Math.floor(o / 3); if (tc[u] === tc[t0]) { if (zone.has(u) && !seen.has(u)) { seen.add(u); part.push(u); } } else if (tc[u] !== 255 && tc[u] !== CLS.STAIR) side.set(tc[u], (side.get(tc[u]) || 0) + dist(P[D.triangles[t * 3 + k]], P[D.triangles[t * 3 + (k + 1) % 3]])); } }
    if (sum > 0.35 || !side.size) continue; const to = [...side].sort((a, b) => b[1] - a[1])[0][0]; for (const t of part) tc[t] = to; swept++; }
  log('leftovers joined to a neighbour', swept);
}
// Where no line runs between roadway, sidewalk and lots the border follows the raster in teeth: it takes the short way instead, and its free corners are drawn into a smooth line.
{
  const N = P.length, line = new Set(); for (const [a, b] of chains) line.add(a < b ? a * N + b : b * N + a); const T = D.triangles, soft = new Set([CLS.ROAD, CLS.WALK, CLS.LOT]), ends = [], size = new Float64Array(nT), next = e => e % 3 === 2 ? e - 2 : e + 1, was = Int32Array.from(tc), now = Int32Array.from(tc), free = e => { const a = T[e], b = T[next(e)]; return !line.has(a < b ? a * N + b : b * N + a); };
  for (let t = 0; t < nT; t++) { const [a, b, c] = [0, 1, 2].map(k => P[T[t * 3 + k]]); size[t] = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }
  for (let e = 0; e < nT * 3; e++) { const o = D.halfedges[e]; if (o < e || !free(e)) continue; const t = (e / 3) | 0, u = (o / 3) | 0; if (soft.has(tc[t]) && soft.has(tc[u])) ends.push([t, u, 2 * dist(P[T[e]], P[T[next(e)]])]); }
  const n = cheapest(now, (t, c) => was[t] === c ? 0 : soft.has(was[t]) ? size[t] : Infinity, ends, [...soft]); let len = 0; for (let t = 0; t < nT; t++) if (now[t] !== was[t]) { tc[t] = now[t]; ts[t] = tc[t] === CLS.ROAD ? streetOf(...[0, 1].map(k => (P[T[t * 3]][k] + P[T[t * 3 + 1]][k] + P[T[t * 3 + 2]][k]) / 3)) : 0; }
  const held = new Uint8Array(N), nb = new Map(), of = new Map(); for (const c of chains) for (const i of c) held[i] = 1; for (let e = 0; e < nT * 3; e++) { const t = (e / 3) | 0, o = D.halfedges[e], a = T[e], b = T[next(e)]; (of.get(a) ?? of.set(a, []).get(a)).push(t); if (o < 0) { held[a] = held[b] = 1; continue; } if (o < e || tc[t] === tc[(o / 3) | 0]) continue; if (!soft.has(tc[t]) || !soft.has(tc[(o / 3) | 0])) { held[a] = held[b] = 1; continue; } len += dist(P[a], P[b]); for (const [i, j] of [[a, b], [b, a]]) (nb.get(i) ?? nb.set(i, []).get(i)).push(j); }
  const turn = t => { const [a, b, c] = [0, 1, 2].map(k => P[T[t * 3 + k]]); return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); }; let moved = 0; for (let r = 0; r < 4; r++) for (const [i, l] of nb) { if (held[i] || l.length !== 2 || onCurb.has(i)) continue; const p = P[i], a = P[l[0]], b = P[l[1]], q = [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4], s = of.get(i).map(t => Math.sign(turn(t))); P[i] = q; if (of.get(i).some((t, k) => Math.sign(turn(t)) !== s[k] || Math.abs(turn(t)) < 0.01)) { P[i] = p; continue; } moved++; }
  log('borders without a line', Math.round(len), 'm; pieces that changed sides', n, 'corners moved', moved);
}
const H = new Map(), hk = (i, c) => i * 8 + c, openBed = (x, z) => X.beds.some(b => b.open && (inPoly(b.ring, x, z) || b.ring.some((q, i) => { const r = b.ring[(i + 1) % b.ring.length], l2 = (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2 || 1, t = clamp(((x - q[0]) * (r[0] - q[0]) + (z - q[1]) * (r[1] - q[1])) / l2, 0, 1); return Math.hypot(q[0] + (r[0] - q[0]) * t - x, q[1] + (r[1] - q[1]) * t - z) < 0.04; })));
// Beside a wall the ground is as high as the scan found it there, on both sides; a fitted plane would climb the wall or float above it.
const beside = (x, z, c, h) => { const q = capS.near(x, z, 1.7); if (!q.tag) return h; const o = on(q, x, z), d = Math.max(0, q.d - q.tag.w.wide / 2), low = o.side < 0, w = 1 - smoothstep(0.1, 1.5, d); return h * (1 - w) + ((low ? o.foot : o.up) + (low ? o.sl : o.sh) * d) * w; };
// In front of a door the ground is no higher than its sill, across the opening and 1.2 m deep, and runs into the sidewalk within another metre; under the house it stays below the floor the house brings along.
let sunk = 0;
const sills = (x, z, h) => { for (const q of doorS.around(x, z, 5)) { const t = q.tag, dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], w = Math.hypot(dx, dz) || 1, u = ((x - t.a[0]) * dx + (z - t.a[1]) * dz) / w, v = (x - t.a[0]) * t.n[0] + (z - t.a[1]) * t.n[1], ex = h - t.sill; if (v < -0.4 || !(ex > -0.1)) continue; if (t.cut && v < t.recess + t.cut + 0.05 && u > -0.25 && u < w + 0.25) { h = Math.min(h, t.sill - (v < t.recess - 0.04 ? 0.1 : 0.012)); sunk++; continue; } if (t.cut && v > -0.1 && v < t.recess + t.cut + 0.6) { const beyond = Math.max(-0.25 - u, u - w - 0.25), lid = t.sill + 0.02 + beyond * 0.55; if (h > lid) { h = lid; sunk++; } continue; } const side = Math.max(0, -0.3 - u, u - w - 0.3), out = Math.max(0, v - t.recess - 1.2); if (v < t.recess + 0.04 && side < 0.05) { h = Math.min(h, t.sill - (v < t.recess - 0.04 ? 0.1 : 0.012)); sunk++; continue; } if (v < t.recess - 0.04) continue; if (ex <= 0 || ex > 0.6) continue; const f = smoothstep(0, 1, Math.hypot(side, out)); if (f < 1) { h = t.sill + ex * f; sunk++; } } return h; };
// At the rim of a flight on a bank the planes laid through its narrow strip and through the slope beside it shoot past: there the ground keeps to what the laser measured within an arm's length.
const RIM = [-0.3, 0, 0.3].flatMap(a => [-0.3, 0, 0.3].map(b => [a, b]));
function besideSteps(x, z, c, h) {
  if (heroMargin(x, z) < 1 || x > -5 && x < 137 && z > -95 && z < -40 || c !== CLS.STAIR && (c !== CLS.LOT && c !== CLS.WALK && c !== CLS.BED || !RIM.some(([a, b]) => cls.at(x + a * 1.4, z + b * 1.4) === CLS.STAIR))) return h; let lo = 1e9, hi = -1e9;
  for (const [a, b] of RIM) { const v = raw.at(x + a, z + b); if (v > -50) { lo = Math.min(lo, v); hi = Math.max(hi, v); } } return hi < lo ? h : clamp(h, lo - 0.08, hi + 0.08);
}
function height(i, c) {
  const k = hk(i, c); let h = H.get(k); if (h !== undefined) return h; const [x, z] = P[i], cu = onCurb.get(i); if (c === CLS.CAP) { h = capAt(x, z).top; H.set(k, h); return h; }
  if (cu && c === CLS.ROAD) h = cu.r.hr[cu.i]; else if (cu && cu.r.kind[cu.i] === 'curb') h = cu.r.top[cu.i];
  else { const g = ground(c === CLS.STAIR ? CLS.STAIR : c, x, z); h = besideSteps(x, z, c, g[0]); if (c === CLS.WALK || c === CLS.LOT) { const q = curbAt(curbs.seg, x, z, 1.05); if (q && q.kind === 'curb') { const w = 1 - smoothstep(0.05, 1.0, q.d); if (q.hw == null) h = h * (1 - w) + q.top * w; else h += clamp(q.top - q.hw, -0.25, 0.25) * w; if (q.d < 0.6) h = clamp(h, q.top - 0.12, q.top + 0.16); } } }
  if (c === CLS.BED) h = openBed(x, z) ? verge.behind(x, z, ground(CLS.LOT, x, z)[0]) : verge.behind(x, z, Math.min(h, lid(x, z)), true); else if (c === CLS.BRICK) h = verge.brick(x, z, h);
  if (HW.length && c !== CLS.STAIR) h = beside(x, z, c, h); if (c === CLS.WALK || c === CLS.LOT || c === CLS.DRIVE || c === CLS.BED) h = sills(x, z, h);
  if (c === CLS.WALK || c === CLS.LOT) h = underPark(x, z, underCourt(x, z, h));
  if (!(h > -50)) h = SEA; H.set(k, h); return h;
}
// Where a yard, a driveway and a sidewalk meet, scan noise leaves ragged little steps. Small steps are closed, large ones get an even top edge.
{
  const rank = { [CLS.WALK]: 0, [CLS.DRIVE]: 1, [CLS.LOT]: 2 }, border = new Map(); // key: vertex and the lower-ranked class -> { i, c, o, near }
  for (let e = 0; e < D.triangles.length; e++) {
    const o = D.halfedges[e]; if (o < e) continue; const ca = tc[Math.floor(e / 3)], cb = tc[Math.floor(o / 3)]; if (ca === cb || !(ca in rank) || !(cb in rank)) continue; const c = rank[ca] > rank[cb] ? ca : cb, up = c === ca ? cb : ca, i = D.triangles[e], j = D.triangles[e % 3 === 2 ? e - 2 : e + 1];
    for (const [p, q] of [[i, j], [j, i]]) { const k = hk(p, c); let b = border.get(k); if (!b) border.set(k, b = { i: p, c, up, near: new Set() }); b.near.add(q); }
  }
  for (const b of border.values()) b.d = b.raw = height(b.i, b.c) - height(b.i, b.up);
  const next = b => [...b.near].map(q => border.get(hk(q, b.c))).filter(Boolean);
  for (let it = 0; it < 2; it++) { for (const b of border.values()) { const l = new Set([b]); for (let h = 0; h < 3; h++) for (const x of [...l]) for (const y of next(x)) l.add(y); const v = [...l].map(x => x.d).sort((p, q) => p - q); b.m = v[v.length >> 1]; } for (const b of border.values()) b.d = b.m; }
  for (let it = 0; it < 14; it++) { for (const b of border.values()) { const l = next(b); b.m = l.length ? b.d * 0.4 + 0.6 * l.reduce((s, x) => s + x.d, 0) / l.length : b.d; } for (const b of border.values()) b.d = b.m; }
  const cellsB = new Map(); let shut = 0; for (const b of border.values()) { const t = Math.abs(b.d), [bx, bz] = P[b.i], steep = bx > -5 && bx < 137 && bz > -95 && bz < -40, v = b.d * (steep ? smoothstep(0.34, 0.66, t) : smoothstep(0.18, 0.42, t)); if (v === 0) shut++; b.fix = height(b.i, b.up) + v - height(b.i, b.c); const [x, z] = P[b.i], k = Math.floor(x / 2.5) * 65536 + Math.floor(z / 2.5) + b.c * 4294967296; if (!cellsB.has(k)) cellsB.set(k, []); cellsB.get(k).push(b); }
  const todo = []; for (let t = 0; t < nT; t++) { const c = tc[t]; if (c !== CLS.LOT && c !== CLS.DRIVE) continue; for (let k = 0; k < 3; k++) todo.push(hk(D.triangles[t * 3 + k], c)); }
  const fixed = new Map(); for (const k of new Set(todo)) { const c = k % 8, i = (k - c) / 8, b = border.get(k); if (b) { fixed.set(k, height(i, c) + b.fix); continue; } const [x, z] = P[i], gx = Math.floor(x / 2.5), gz = Math.floor(z / 2.5); let s = 0, w = 0, dm = 9; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const q of cellsB.get((gx + u) * 65536 + gz + v + c * 4294967296) || []) { const d = Math.hypot(P[q.i][0] - x, P[q.i][1] - z), a = 1 / (d * d + 0.05); s += q.fix * a; w += a; if (d < dm) dm = d; } if (w) fixed.set(k, height(i, c) + s / w * (1 - smoothstep(0.2, 2.4, dm))); }
  for (const [k, h] of fixed) { const c = k % 8, i = (k - c) / 8; H.set(k, sills(P[i][0], P[i][1], h)); }
  const met = new Map(); for (let t = 0; t < nT; t++) { const c = tc[t]; if (c === CLS.WALK || c === CLS.LOT || c === CLS.DRIVE) for (let q = 0; q < 3; q++) { const i = D.triangles[t * 3 + q], [x, z] = P[i]; if (x > 0 && x < 132 && z > -92 && z < -44) met.set(hk(i, c), [x, z, i, c]); } } for (const [k, [x, z, i, c]] of met) H.set(k, verge.behind(x, z, height(i, c), false, c === CLS.DRIVE));
  // A flight that runs down a bank or along the top of one: the scan's slope beside it is wider than the steps, so the ground comes up to their edge and falls away within the next two metres. Else one looks under the steps into nothing.
  { const lift = new Map(), crooked = (x, z) => x > -5 && x < 137 && z > -95 && z < -40; let n = 0;
    for (let e = 0; e < D.triangles.length; e++) { const o = D.halfedges[e]; if (o < 0 || tc[Math.floor(e / 3)] !== CLS.STAIR) continue; const c = tc[Math.floor(o / 3)]; if (c !== CLS.LOT && c !== CLS.WALK) continue; for (const i of [D.triangles[e], D.triangles[e % 3 === 2 ? e - 2 : e + 1]]) { const [x, z] = P[i], k = hk(i, c); if (lift.has(k) || crooked(x, z)) continue; const d = height(i, CLS.STAIR) - 0.12 - height(i, c); if (d > 0.05 && d < 4.5) lift.set(k, { x, z, c, d, y: height(i, c) + d }); } }
    if (lift.size) { const near = new Map(), key = (x, z, c) => (Math.floor(x / 2.4) + 4096) * 65536 + (Math.floor(z / 2.4) + 4096) * 8 + c; for (const l of lift.values()) { const k = key(l.x, l.z, l.c); if (!near.has(k)) near.set(k, []); near.get(k).push(l); }
      const all = new Set(); for (let t = 0; t < nT; t++) { const c = tc[t]; if (c === CLS.LOT || c === CLS.WALK) for (let k = 0; k < 3; k++) all.add(hk(D.triangles[t * 3 + k], c)); }
      const add = []; for (const k of all) { const c = k % 8, i = (k - c) / 8, [x, z] = P[i], own = lift.get(k); if (own) { add.push([k, height(i, c) + own.d]); continue; } let best = null, dm = 2.3; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const l of near.get(key(x + u * 2.4, z + v * 2.4, c)) ?? []) { const r = Math.hypot(l.x - x, l.z - z); if (r < dm) { dm = r; best = l; } } if (best) { const h = height(i, c); add.push([k, Math.max(h, Math.min(best.y, h + best.d * (1 - smoothstep(0.1, 2.2, dm))))]); } /* never above the edge it comes up to */ }
      for (const [k, h] of add) { H.set(k, h); n++; } }
    log('ground raised beside flights', lift.size, n); }
  log('ground lowered for doors', sunk); log('yard borders', border.size, 'closed', shut);
}
const recessed = (x, z) => doorS.around(x, z, 6).some(({ tag: t }) => { const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], w = Math.hypot(dx, dz) || 1, u = ((x - t.a[0]) * dx + (z - t.a[1]) * dz) / w, v = (x - t.a[0]) * t.n[0] + (z - t.a[1]) * t.n[1]; return u > -0.28 && u < w + 0.28 && v > -0.02 && v < t.recess - 0.02; }); // kept, a little below the floor the house brings along, so that whoever asks for the height there gets a true answer
const TILE = 64, tiles = new Map(), tileOf = (x, z) => { const i = Math.floor(x / TILE), k = Math.floor(z / TILE), q = i * 1000 + k; let m = tiles.get(q); if (!m) { m = new Mesh('g'); m.ox = i * TILE; m.oz = k * TILE; m.ids = new Map(); tiles.set(q, m); } return m; };
const NX = new Map(); for (let t = 0; t < nT; t++) { const c = tc[t]; if (c === 255 || c === CLS.STAIR) continue; const [i, j, k] = [D.triangles[t * 3], D.triangles[t * 3 + 1], D.triangles[t * 3 + 2]], a = P[i], b = P[j], d = P[k], ha = height(i, c), hb = height(j, c), hd = height(k, c); const ux = b[0] - a[0], uy = hb - ha, uz = b[1] - a[1], vx = d[0] - a[0], vy = hd - ha, vz = d[1] - a[1]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } for (const q of [i, j, k]) { const m = hk(q, c), n = NX.get(m) || [0, 0, 0]; n[0] += nx; n[1] += ny; n[2] += nz; NX.set(m, n); } }
log('heights', H.size);
const roadD = new Drape(2), walkD = new Drape(2), brickD = new Drape(2), wet = (i, c) => height(i, c) < SEA + 0.15;
const MATOF = { [CLS.ROAD]: MAT.ASPHALT, [CLS.WALK]: MAT.WALK, [CLS.LOT]: MAT.LOT, [CLS.BRICK]: MAT.BRICK, [CLS.BED]: MAT.SOIL, [CLS.DRIVE]: MAT.DRIVE, [CLS.CAP]: MAT.KERB }, bricks = BRICKS.map(b => ({ ring: b.ring, box: bbox(b.ring) })), toneOf = w => Math.abs(Math.sin(w.line[0][0] * 3.17 + w.line[0][1] * 9.41) * 24634.63) % 1;
// The finished surface at a spot of the crooked block, without the brick, the beds and the flights.
const cellsS = new Map(); for (let t = 0; t < nT; t++) { const c = tc[t]; if (c !== CLS.WALK && c !== CLS.LOT && c !== CLS.DRIVE) continue; const q = [0, 1, 2].map(k => P[D.triangles[t * 3 + k]]); if (q[0][0] < -2 || q[0][0] > 134 || q[0][1] < -94 || q[0][1] > -42) continue; const b = bbox(q); for (let i = Math.floor(b[0]); i <= Math.floor(b[2]); i++) for (let k = Math.floor(b[1]); k <= Math.floor(b[3]); k++) { const g = i * 4096 + k; if (!cellsS.has(g)) cellsS.set(g, []); cellsS.get(g).push(t); } }
const surface = (x, z) => { for (const t of cellsS.get(Math.floor(x) * 4096 + Math.floor(z)) || []) { const [a, b, c] = [0, 1, 2].map(k => D.triangles[t * 3 + k]), [A, B, C] = [P[a], P[b], P[c]], d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]), u = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (z - A[1])) / d, v = ((B[0] - A[0]) * (z - A[1]) - (x - A[0]) * (B[1] - A[1])) / d; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) return height(a, tc[t]) * (1 - u - v) + height(b, tc[t]) * u + height(c, tc[t]) * v; } return NaN; };
seat(loops, surface, CLS);
const detail = crookedDetail({ X, plan, ground, classAt, CLS, MAT, log, loops, lid, sides, surface }); detail.json?.hedges.push(...cornerHedges((x, z) => ground(CLS.LOT, x, z)[0], L.setbacks));
function vertex(m, i, c, sid) {
  const k = hk(i, c) * 4096 + (c === CLS.ROAD ? sid + 2 : 0); let v = m.ids.get(k); if (v !== undefined) return v; const [x, z] = P[i], n = NX.get(hk(i, c)) || [0, 1, 0], h = height(i, c); let g = [0, 0, 0, 0], t = [MATOF[c], 0, 0, 0];
  if (c === CLS.ROAD) { const [lat, al] = streetCoord(sid, x, z), q = curbs.seg.near(x, z, 9); g = [lat, al, q.d, junction(sid, x, z)]; t[1] = sid === HYDE ? 1 : 0; if (x > 40 && x < 62 && z > -150 && z < -69) t[1] = 2; }
  else if (c === CLS.WALK) { const q = curbs.seg.near(x, z, 9); g = [0, 0, q.d, 0]; t[1] = q.tag && q.tag.r.cut[q.tag.i] ? 1 : 0; }
  else if (c === CLS.BRICK) g = detail.brick(x, z);
  else if (c === CLS.CAP) { const q = capAt(x, z), f = h - q.foot; g = [q.s, f, f, 0]; t = [MAT.KERB, q.w.look, 0, toneOf(q.w)]; }
  else if (c === CLS.LOT) { const q = curbs.seg.near(x, z, 9); g = [0, 0, q.d, 0]; }
  v = m.v(x, h, z, n[0], n[1], n[2], g, t); m.ids.set(k, v); return v;
}
// Bare concrete a little below every flight, so no gap beside a step looks into nothing.
function footing(m, i) { const k = -hk(i, 7) * 4096 - 5; let v = m.ids.get(k); if (v !== undefined) return v; const [x, z] = P[i]; v = m.v(x, height(i, CLS.STAIR) - 0.32, z, 0, 1, 0, [0, 0, 9, 0], [MAT.LOT, 0, 0, 0]); m.ids.set(k, v); return v; }
// The same surface laid in brick: courses follow the street grid.
function paver(m, i, c) { const k = -1 - hk(i, c); let v = m.ids.get(k); if (v !== undefined) return v; const [x, z] = P[i], n = NX.get(hk(i, c)) || [0, 1, 0], q = curbs.seg.near(x, z, 9), g = toGrid(x, z); v = m.v(x, height(i, c), z, n[0], n[1], n[2], [g[1] + 200, g[0] + 200, q.d, 0], [MAT.WALK, 2, 0, 17]); m.ids.set(k, v); return v; }
for (let t = 0; t < nT; t++) {
  const c = tc[t]; if (c === 255) continue; const id = [D.triangles[t * 3], D.triangles[t * 3 + 1], D.triangles[t * 3 + 2]], [a, b, d] = id.map(i => P[i]), x = (a[0] + b[0] + d[0]) / 3, z = (a[1] + b[1] + d[1]) / 3;
  if (c === CLS.STAIR) { const m = tileOf(x, z); m.tri(...id.map(i => footing(m, i))); continue; }
  if (c === CLS.LOT && !(x > -5 && x < 137 && z > -135 && z < -15) && id.every(i => front.has(i) || underHouse(P[i][0], P[i][1])) && underHouse(x, z) && !recessed(x, z) &&
      !keepCourtFloor(x, z) && !id.some(i => keepCourtFloor(...P[i]))) continue; // the public passage occupies part of the old building footprint
  const m = tileOf(x, z); if (c === CLS.BRICK) detail.panelTri(m, id.map(i => [P[i][0], height(i, c), P[i][1], NX.get(hk(i, c))])); else if (c === CLS.WALK && x < 3 && x > -5 && inPoly(X.paved, x, z) || c === CLS.ROAD && hit(bricks, x, z)) m.tri(...id.map(i => paver(m, i, c))); else m.tri(...id.map(i => vertex(m, i, c, ts[t])));
  const q = id.map(i => [P[i][0], height(i, c), P[i][1]]); if (c === CLS.ROAD) roadD.add(q[0], q[1], q[2], ts[t]); else if (c === CLS.WALK) walkD.add(q[0], q[1], q[2], c); else if (c === CLS.BRICK) brickD.add(q[0], q[1], q[2], c);
}
log('surface done, tiles', tiles.size, 'under water', sea);
if (process.env.EDGE) { const [side, x0, x1] = process.env.EDGE.split(','); const q = sides.find(q => q.side === side); q.p.forEach((p, i) => { if (p[0] > +x0 && p[0] < +x1) console.log('EDGE', p[0].toFixed(2), p[1].toFixed(2), 'class after', q.cl[i], 'road', q.road[i].toFixed(2), 'H', q.H0[i].toFixed(2), q.H1[i].toFixed(2)); }); for (const l of loops) l.S.forEach((s, i) => { if (s.p[0] > +x0 && s.p[0] < +x1 && (side === 'north') === (s.p[1] < -75 || (s.p[0] < 40 && s.p[1] < -66))) console.log('LOOP', l.id, i, s.p.map(v => v.toFixed(2)).join(), 'c', s.c, 'lo', s.lo.toFixed(2), 'T-lo', (s.T - s.lo).toFixed(2), 'F', s.F.toFixed(2), 'in', s.in.map(v => v.toFixed(2)).join()); }); }
if (process.env.MAP) { const [x0, z0, x1, z1] = process.env.MAP.split(',').map(Number), o = []; for (let t = 0; t < nT; t++) { const id = [0, 1, 2].map(k => D.triangles[t * 3 + k]), q = id.map(i => P[i]); if (q.some(p => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1)) o.push([tc[t], ...id.map((i, k) => [...q[k], tc[t] === 255 ? 0 : height(i, tc[t])])]); } fs.writeFileSync('.cache/map.json', JSON.stringify(o)); process.exit(0); } // a look at the triangles of one spot

// ---- walls where neighbouring surfaces sit at different heights (curbs and the crooked block's kerbs are built separately)
let wallArea = 0; const own = new Set([CLS.BRICK, CLS.STAIR]);
for (let e = 0; e < D.triangles.length; e++) {
  const o = D.halfedges[e]; if (o < e) continue; const ta = Math.floor(e / 3), tb = Math.floor(o / 3), ca = tc[ta], cb = tc[tb]; if (ca === cb || ca === 255 || cb === 255) continue; const i = D.triangles[e], j = D.triangles[e % 3 === 2 ? e - 2 : e + 1];
  if (ca === CLS.CAP || cb === CLS.CAP) { // faces of the walls: down to the ground beside them and a little below it
    const tu = ca === CLS.CAP ? ta : tb, c = ca === CLS.CAP ? cb : ca, p = P[i], q = P[j], l = dist(p, q) || 1, A = capAt(p[0], p[1]), B = capAt(q[0], q[1]), T = [height(i, CLS.CAP), height(j, CLS.CAP)], deep = c === CLS.STAIR ? 0.7 : 0.25, g = [height(i, c), height(j, c)]; if (T[0] < g[0] && T[1] < g[1]) continue; let nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; const tri = [0, 1, 2].map(k => P[D.triangles[tu * 3 + k]]), gx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 - p[0], gz = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 - p[1]; if (nx * gx + nz * gz > 0) { nx = -nx; nz = -nz; }
    const end = Math.abs(A.s - B.s) < l * 0.5, s0 = A.s, s1 = end ? A.s + l : B.s, f = [T[0] - g[0], T[1] - g[1]]; tileOf(p[0], p[1]).face([[p[0], g[0] - deep, p[1]], [q[0], g[1] - deep, q[1]], [q[0], T[1], q[1]], [p[0], T[0], p[1]]], [nx, 0, nz], [[s0, -deep, f[0], 0], [s1, -deep, f[1], 0], [s1, f[1], f[1], 0], [s0, f[0], f[0], 0]], [MAT.KERB, A.w.look, 0, toneOf(A.w)]); wallArea += (f[0] + f[1]) / 2 * l; continue;
  }
  if ((ca === CLS.BED || cb === CLS.BED) && !openBed((P[i][0] + P[j][0]) / 2, (P[i][1] + P[j][1]) / 2)) continue; // every other bed has its own wall all round
  if (own.has(ca) || own.has(cb)) { // the flights and the kerbs bring their own faces; this closes what they leave open
    if (own.has(ca) && own.has(cb)) continue; if ((ca === CLS.BRICK || cb === CLS.BRICK) && ca !== CLS.ROAD && cb !== CLS.ROAD) continue; const up = own.has(ca) ? cb : ca, low = own.has(ca) ? ca : cb, tu = own.has(ca) ? tb : ta, h = [height(i, up), height(j, up)], g = [height(i, low), height(j, low)]; if (Math.max(h[0] - g[0], h[1] - g[1]) < (low === CLS.STAIR ? -0.45 : 0.01)) { if (low === CLS.STAIR && P[i][0] > -5 && P[i][0] < 137 && P[i][1] > -95 && P[i][1] < -40 || Math.max(g[0] - h[0], g[1] - h[1]) < 0.02) continue; const p = P[i], q = P[j], l = dist(p, q) || 1; for (const s of [1, -1]) tileOf(p[0], p[1]).face([[p[0], h[0] - 0.05, p[1]], [q[0], h[1] - 0.05, q[1]], [q[0], g[1], q[1]], [p[0], g[0], p[1]]], [-(q[1] - p[1]) / l * s, 0, (q[0] - p[0]) / l * s], [[0, 0, 1, 0], [l, 0, 1, 0], [l, 0.2, 1, 0], [0, 0.2, 1, 0]], [MAT.KERB, 0, 0, 0]); continue; }
    const p = P[i], q = P[j], l = dist(p, q) || 1; let nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; const tri = [0, 1, 2].map(k => P[D.triangles[tu * 3 + k]]), gx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 - p[0], gz = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 - p[1]; if (nx * gx + nz * gz > 0) { nx = -nx; nz = -nz; }
    const bot = [Math.min(h[0], g[0]) - (low === CLS.STAIR ? 0.6 : 0.1), Math.min(h[1], g[1]) - (low === CLS.STAIR ? 0.6 : 0.1)], al = p[0] * -nz + p[1] * nx, gh = (h[0] - bot[0] + h[1] - bot[1]) / 2; tileOf(p[0], p[1]).face([[p[0], bot[0], p[1]], [q[0], bot[1], q[1]], [q[0], h[1], q[1]], [p[0], h[0], p[1]]], [nx, 0, nz], [[al, 0, gh, 0], [al + l, 0, gh, 0], [al + l, h[1] - bot[1], gh, 0], [al, h[0] - bot[0], gh, 0]], [MAT.KERB, 0, 0, 0]); continue;
  }
  const pair = [ca, cb].sort().join(''); if (pair === '01' || pair === '02') { const q = onCurb.get(i); if (q && q.r.kind[q.i] === 'curb') continue; }
  let a = [height(i, ca), height(j, ca)], b = [height(i, cb), height(j, cb)]; if (Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) < 0.015) continue; if (wet(i, ca) && wet(i, cb)) continue;
  // Face the lower side.
  const hi = a[0] + a[1] > b[0] + b[1] ? ta : tb, p = P[i], q = P[j], l = dist(p, q) || 1; let nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; const tri = [0, 1, 2].map(k => P[D.triangles[hi * 3 + k]]), gx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3 - p[0], gz = (tri[0][1] + tri[1][1] + tri[2][1]) / 3 - p[1]; if (nx * gx + nz * gz > 0) { nx = -nx; nz = -nz; }
  const top = [Math.max(a[0], b[0]), Math.max(a[1], b[1])], bot = [Math.min(a[0], b[0]) - 0.02, Math.min(a[1], b[1]) - 0.02], m = tileOf(p[0], p[1]), al = p[0] * -nz + p[1] * nx, gh = (top[0] - bot[0] + top[1] - bot[1]) / 2; wallArea += gh * l;
  m.face([[p[0], bot[0], p[1]], [q[0], bot[1], q[1]], [q[0], top[1], q[1]], [p[0], top[0], p[1]]], [nx, 0, nz], [[al, 0, gh, 0], [al + l, 0, gh, 0], [al + l, top[1] - bot[1], gh, 0], [al, top[0] - bot[0], gh, 0]], [MAT.WALL, 0, 0, 0]);
}
bankWalls(tileOf, L.setbacks, { ground, CLS, MAT, log }); log('retaining walls', Math.round(wallArea), 'm2');

// ---- curbs: battered face, rounded nose, 15 cm top
let curbAll = 0, curbKept = 0; const R0 = rng(7), hash = p => { const v = Math.sin(p[0] * 12.9898 + p[1] * 78.233) * 43758.5453; return v - Math.floor(v); }, JUNCTIONS = [[-8.2, -55], [134.6, -80.6]]; // photographs show plain curbs at these two
for (const r of curbs.list) {
  const n = r.p.length, paint = new Uint8Array(n); if (r.hero) { // red tips beside driveways, painted zones near corners
    for (const [i, len] of runs(r.cut)) { const d = R0(); if (d < 0.62 && !JUNCTIONS.some(q => dist(q, r.p[i]) < 24)) for (let k = 1; k <= Math.round((0.5 + R0() * 0.9) / r.ds); k++) { if (d < 0.45) paint[(i - k + n) % n] = 1; if (d > 0.18) paint[(i + len - 1 + k) % n] = 1; } }
    for (let i = 0; i < n; i++) if (REDS.some(([a, b]) => { const l = dist(a, b), t = clamp(((r.p[i][0] - a[0]) * (b[0] - a[0]) + (r.p[i][1] - a[1]) * (b[1] - a[1])) / (l * l), 0, 1); return dist(r.p[i], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) < 0.9; })) paint[i] = 1;
    for (const i of r.pads) if (hash(r.p[i]) < 0.3 && !JUNCTIONS.some(q => dist(q, r.p[i]) < 24)) for (let k = 2; k < 11 / r.ds; k++) if (R0() < 0.985) for (const s of [-1, 1]) { const q = (i + s * k + n) % n; if (!r.cut[q] && !r.ramp[q] && ((r.p[i][0] * 7 + r.p[i][1] * 3) & 1)) paint[q] = 1; } }
  let along = 0; const row = i => { const [x, z] = r.p[i], [nx, nz] = r.N[i], y = r.hr[i], s = r.step[i], T = y + s; return [[0, y - 0.06, -1, 0.1], [0.0, y + s * 0.3, -1, 0.05], [0.022, T - Math.min(0.022, s * 0.5), -0.92, 0.35], [0.045, T + 0.005, -0.25, 0.97], [0.152, T + 0.007, 0, 1], [0.155, T - 0.02, 0.6, 0.8]].map(([d, h, hn, vn]) => [x + nx * d, h, z + nz * d, nx * hn, vn, nz * hn]); };
  // Runs of samples between gaps. A sample stays only where leaving it out would move the stone by more than 3 mm, turn it by 2 degrees, or change its paint.
  const drop = (R, a, b) => { let worst = 0, at = -1; for (let k = a + 1; k < b; k++) { const t = (k - a) / (b - a); let e = 0; for (let j = 0; j < 6; j++) for (let c = 0; c < 6; c++) { const v = Math.abs(R[a].q[j][c] + (R[b].q[j][c] - R[a].q[j][c]) * t - R[k].q[j][c]) * (c < 3 ? 1 : 0.09); if (v > e) e = v; } if (e > worst) { worst = e; at = k; } } return worst > 0.003 ? at : -1; };
  const run = R => { if (R.length < 2) return; const keep = new Set([0, R.length - 1]); for (let k = 1; k < R.length; k++) if (R[k].paint !== R[k - 1].paint) { keep.add(k); keep.add(k - 1); } const fix = [...keep].sort((a, b) => a - b); for (let q = 1; q < fix.length; q++) for (let k = fix[q - 1]; k < fix[q]; k += Math.round(14 / r.ds)) keep.add(k); const list = [...keep].sort((a, b) => a - b), todo = []; for (let q = 1; q < list.length; q++) todo.push([list[q - 1], list[q]]); while (todo.length) { const [a, b] = todo.pop(), k = drop(R, a, b); if (k > 0) { keep.add(k); todo.push([a, k], [k, b]); } }
    const L = [...keep].sort((a, b) => a - b); for (let q = 1; q < L.length; q++) { const A = R[L[q - 1]], B = R[L[q]], M = tileOf(A.q[0][0], A.q[0][2]), V = (Q, i) => Q.q.map((w, j) => M.v(w[0], w[1], w[2], w[3], w[4], w[5], [Q.u, j / 5, r.step[Q.i], 0], [MAT.CURB, paint[Q.i], 0, 0])), a = V(A), b = V(B); for (let j = 0; j < 5; j++) M.quad(a[j], b[j], b[j + 1], a[j + 1]); curbAll += L[q] - L[q - 1]; curbKept++; } };
  let R = []; for (let k = 0; k <= n; k++) { const i = k % n, ok = r.kind[i] === 'curb' && inBox(EXT, r.p[i][0], r.p[i][1], 0.2) && r.hr[i] > SEA + 0.1; if (!ok) { run(R); R = []; along += r.ds; continue; } R.push({ q: row(i), i, u: along, paint: paint[i] }); along += r.ds; } run(R);
}
log('curbs', curbAll, 'pieces drawn as', curbKept);
detail.build({ tileOf, extra });
const marks = markings({ S, L, X, curbs, median, HALF, ways, roadD, walkD, brickD, tileOf, MAT, log, project, lateral, ground });

// ---- walls hanging from the outer border hide any gap against the coarser terrain beyond
for (let e = 0; e < D.triangles.length; e++) if (D.halfedges[e] < 0) { const t = Math.floor(e / 3), c = tc[t]; if (c === 255 || c === CLS.STAIR) continue; const i = D.triangles[e], j = D.triangles[e % 3 === 2 ? e - 2 : e + 1], p = P[i], q = P[j]; if (wet(i, c) && wet(j, c)) continue; const l = dist(p, q) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; for (const s of [1, -1]) tileOf(p[0], p[1]).face([[p[0], height(i, c) - 4, p[1]], [q[0], height(j, c) - 4, q[1]], [q[0], height(j, c), q[1]], [p[0], height(i, c), p[1]]], [nx * s, 0, nz * s], [[0, 0, 9, 9]], [MAT.LOT, 0, 0, 0]); }

const items = []; for (const m of tiles.values()) if (m.i.length) items.push(m.item());
log('ground inside doors', lowerRecesses(items, DOORS));
let nv = 0, ni = 0;
for (const it of items) { nv += it.data.position.array.length / 3; ni += it.data.index.array.length / 3; }
// Where the wharf models bring their own ground the triangles still count for heights but are not drawn: they stand at the end of their tile, after the first `keep` numbers.
let hidden = 0; for (const it of items) { const I = it.data.index.array, p = it.data.position.array, on = [], off = []; for (let i = 0; i < I.length; i += 3) { const x = (p[I[i] * 3] + p[I[i + 1] * 3] + p[I[i + 2] * 3]) / 3, z = (p[I[i] * 3 + 2] + p[I[i + 1] * 3 + 2] + p[I[i + 2] * 3 + 2]) / 3; (x > -690 && x < 1040 && z > -1180 && z < -525 && covers(x, z) ? off : on).push(I[i], I[i + 1], I[i + 2]); } if (off.length) { it.keep = on.length; hidden += off.length / 3; it.data.index.array = I.constructor.from([...on, ...off]); } }
for (const it of items) { const d = it.data, o = inOrder(d.index.array, { position: [d.position.array, 3], normal: [d.normal.array, 4], aG: [d.aG.array, 4], aT: [d.aT.array, 4] }); it.data = { position: { array: o.position, size: 3, step: [1 / 256, 1 / 1024, 1 / 256] }, normal: { array: o.normal, size: 4, norm: true }, aG: { array: o.aG, size: 4, step: 1 / 128 }, aT: { array: o.aT, size: 4 }, index: { array: Uint16Array.from(o.index) } }; }
// A trial leaves the public streets, shared line cache and neighbouring sheets alone.
const trial = process.env.SF_HOME_STREETS;
if (trial) fs.mkdirSync(trial, { recursive: true });
const buf = pack(items, { report: true }); fs.writeFileSync(path.join(trial || OUT, 'streets.bin'), buf);
// ---- lines for the page: tracks with heights, curbs for parking, kerbs and beds for planting
const lineH = (p, step = 1) => resample(p, step).map(q => { const h = roadD.height(q[0], q[1]) ?? ground(CLS.ROAD, q[0], q[1])[0]; return [q[0], h, q[1]]; });
const J = { median: lineH(median.filter(p => inBox(EXT, p[0], p[1], 1))), half: HALF, ...detail.json, ...marks, streets: ways.filter(w => w.name && w.p.some(p => heroMargin(p[0], p[1]) > -260)).map(w => ({ id: w.id, name: w.name, kind: w.kind, oneway: w.oneway, axis: w.axis, p: w.p })), curbs: curbs.list.map(r => ({ hero: r.hero, ds: r.ds, name: r.block.name, p: r.p.map((q, i) => [q[0], r.hr[i], q[1], r.N[i][0], r.N[i][1], r.top[i]]), flag: r.kind.map((k, i) => k !== 'curb' ? 'x' : r.cut[i] ? 'd' : r.ramp[i] ? 'r' : r.seen[i] === 'car' ? 'c' : r.seen[i] === 'tree' ? 't' : '-').join('') })) };
{ const s = JSON.stringify(J, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); fs.writeFileSync(path.join(trial || WORK, 'lines.json'), s); fs.writeFileSync(path.join(trial || OUT, 'lines.bin'), pack([{ name: 'lines', lines: JSON.parse(s), data: {} }])); } // the first for the other scripts, the second for the page
log('wrote', (buf.byteLength / 1e6).toFixed(1), 'MB', items.length, 'tiles', nv, 'vertices', Math.round(ni), 'triangles,', hidden, 'of them under the wharf');
// The sheets around it meet its border where it lies now.
if (!trial) execFileSync(process.execPath, ['--max-old-space-size=3000', fileURLToPath(new URL('./ground/hem.mjs', import.meta.url)), 'J3'], { stdio: 'inherit', env: { ...process.env, CREW: process.env.CREW ?? '4' } });
