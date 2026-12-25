// One compact record per building in the detailed area: squared-up outline, which sides face a street, roof shape, garages, entrance, age and use.
// The page turns these records into geometry. Output: public/world/buildings.bin, and the same as data/work/buildings.json for the other scripts
// Afterwards always: node tools/bake/houses/first.mjs, which gives these houses the kinds, true roofs and measured colours that the rest of the city has, then shops.mjs
import { FOOTPRINT_IDS } from '../../src/world/assets/waterfront/data.js'; import { REPLACED } from '../../src/world/assets/landmarks/replaced.js';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { OUT, footprints, hashStr, rng } from '../build/geo.mjs'; import { mover } from './outline-offset.mjs';
import { RAW, WORK } from '../data/lib.mjs';
import { CLS, layout } from './layout.mjs'; import { pack } from './pack.mjs';
import { surfaces, heroMargin } from './surface.mjs';
import { roofs } from './roofs.mjs';
import { EXT, HERO, Segments, area2, bbox, clamp, dist, inBox, inPoly, reflectance, simplifyRing, toByte, toLinear } from './lib.mjs';
import { OVERRIDES } from './known-buildings.mjs';

const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
const GRID = 9.403 * Math.PI / 180, R2 = v => Math.round(v * 100) / 100;
const L = layout({ log: () => {} }), { ground } = surfaces(L.cls), S = L.S;
const streets = JSON.parse(fs.readFileSync(path.join(WORK, 'lines.json')));

// ---- facts about each property
const lots = new Map(), mapOf = new Map();
for (const f of fs.readdirSync(path.join(RAW, 'datasf/parcels'))) for (const r of JSON.parse(fs.readFileSync(path.join(RAW, 'datasf/parcels', f)))) { mapOf.set(r.blklot, r.mapblklot); if (!lots.has(r.mapblklot)) lots.set(r.mapblklot, { recs: [], no: +r.from_address_num || 0, street: r.street_name || '', zoning: r.zoning_code }); }
for (const f of fs.readdirSync(path.join(RAW, 'datasf/assessor'))) for (const r of JSON.parse(fs.readFileSync(path.join(RAW, 'datasf/assessor', f)))) { const m = lots.get(mapOf.get(r.parcel_number) || r.parcel_number); if (m) m.recs.push(r); }
const facts = lot => {
  const m = lots.get(mapOf.get(lot) || lot); if (!m) return { year: 0, stories: 0, units: 1, use: '', no: 0, street: '' };
  const pick = k => { const c = new Map(); for (const r of m.recs) { const v = +r[k]; if (v > 0) c.set(v, (c.get(v) || 0) + 1); } return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] || 0; };
  const units = m.recs.length > 1 ? m.recs.length : pick('number_of_units'), loc = (m.recs[0]?.property_location || '').trim(), no = m.no || +(loc.slice(5, 9)) || +loc.slice(0, 4) || 0;
  return { year: pick('year_property_built'), stories: pick('number_of_stories'), units: Math.max(1, units), use: m.recs[0]?.use_code || '', con: m.recs[0]?.construction_type || '', no, street: m.street || '' };
};
const bare = s => s.toUpperCase().replace(/ (STREET|AVENUE|TERRACE|PLACE|LANE|ALLEY|COURT|WAY)$/, ''), roadSeg = new Segments(12), laneSeg = new Segments(12); for (const r of S.roads) if (r.name) roadSeg.line(r.p, false, bare(r.name)); for (const w of S.osm.ways) if (w.t?.name && /^(residential|service|living_street|pedestrian|footway|path|steps)$/.test(w.t.highway || '')) laneSeg.line(w.p, false, bare(w.t.name));
// Rooms, residents and colours are kept by the number of a house, so a better measured ground must not move the numbers: sheds that it brings in come last, and a garage dug into the slope stays, although little of it rises above the ground behind. Places as in rec.o.
const LATE = [[-46, 333], [237, 266]], DUG = [[382, 290]], among = (l, c) => l.some(q => dist(q, c) < 4);

// ---- outlines
const all = [], move = mover(); for (const f of footprints()) { const r = move(f.rings), b = bbox(r[0]), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (!inBox(EXT, c[0], c[1])) continue; const A = Math.abs(area2(r[0])) / 2; if (A < 9) continue; all.push({ ...f, rings: r, box: b, area: A, hero: inBox(HERO, b[0], b[1]) && inBox(HERO, b[2], b[3]) }); }
const cells = new Map(); all.forEach((f, i) => { for (let a = Math.floor(f.box[0] / 16); a <= Math.floor(f.box[2] / 16); a++) for (let b = Math.floor(f.box[1] / 16); b <= Math.floor(f.box[3] / 16); b++) { const k = a * 4096 + b; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); } });
const houseAt = (x, z, not) => { for (const i of cells.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || []) if (i !== not && x >= all[i].box[0] && x <= all[i].box[2] && z >= all[i].box[1] && z <= all[i].box[3] && inPoly(all[i].rings[0], x, z)) return i; return -1; };

// Square up: edges close to the building's axes become exactly parallel to them, and nearly aligned walls line up.
function square(p) {
  p = simplifyRing(p, 0.14); const n = p.length, T9 = Math.tan(0.17), E = [];
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv); E.push({ a, b, l, k: Math.abs(dv) < T9 * Math.abs(du) ? 'u' : Math.abs(du) < T9 * Math.abs(dv) ? 'v' : 'x', o: Math.abs(du) > Math.abs(dv) ? (a[1] + b[1]) / 2 : (a[0] + b[0]) / 2 }); }
  for (let go = true; go && E.length > 4;) { go = false; for (let i = 0; i < E.length; i++) { const e = E[i], f = E[(i + 1) % E.length]; if (e !== f && e.k !== 'x' && e.k === f.k && Math.abs(e.o - f.o) < 0.3) { e.o = (e.o * e.l + f.o * f.l) / (e.l + f.l); e.l += f.l; e.b = f.b; E.splice(E.indexOf(f), 1); go = true; break; } } }
  for (const k of ['u', 'v']) { const s = E.filter(e => e.k === k).sort((a, b) => a.o - b.o); let i = 0; while (i < s.length) { let j = i, w = 0, o = 0; while (j < s.length && s[j].o - s[i].o < 0.2) { w += s[j].l; o += s[j].o * s[j].l; j++; } for (let q = i; q < j; q++) s[q].o = o / w; i = j; } }
  const out = [], push = q => { if (!out.length || dist(out.at(-1), q) > 0.06) out.push(q); };
  for (let i = 0; i < E.length; i++) { const e = E[(i + E.length - 1) % E.length], f = E[i], q = f.a; if (e.k === 'x' && f.k === 'x') push(q); else if (e.k === f.k) { if (e.k === 'u') { push([q[0], e.o]); push([q[0], f.o]); } else { push([e.o, q[1]]); push([f.o, q[1]]); } } else if (e.k === 'x' || f.k === 'x') { const g = e.k === 'x' ? f : e; push(g.k === 'u' ? [q[0], g.o] : [g.o, q[1]]); } else push(e.k === 'u' ? [f.o, e.o] : [e.o, f.o]); }
  if (out.length > 2 && dist(out[0], out.at(-1)) < 0.06) out.pop(); const A = area2(out) / 2, B = area2(p) / 2; return out.length > 3 && Math.abs(A - B) < 0.12 * Math.abs(B) + 1 ? out : p;
}

const naip = await sharp(path.join(WORK, 'naip_hero.jpg')).raw().toBuffer({ resolveWithObject: true }), nw = naip.info.width, nh = naip.info.height;
// ---- What a roof is covered with, level by level. The aerial photo gives the colour; its shadows and its yellowish cast come out with the help of the laser, which sees no shadows.
export const COVER = { GRAVEL: 0, SHEET: 1, COAT: 2, DECK: 3 };
const laser = (() => { const f = path.join(WORK, 'lidar/hero.int1.u16'); if (!fs.existsSync(f)) return () => 0; const b = fs.readFileSync(f), v = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), W = (HERO[2] - HERO[0]) * 10, H = (HERO[3] - HERO[1]) * 10; return (x, z) => { const i = Math.floor((x - HERO[0]) * 10), j = Math.floor((z - HERO[1]) * 10); return i < 0 || j < 0 || i >= W || j >= H ? 0 : v[j * W + i]; }; })();
const surveyed = fs.existsSync('tools/bake/roofs-seen.json') ? JSON.parse(fs.readFileSync('tools/bake/roofs-seen.json')) : {};
function roofLook(rec, ring, toW) {
  const nu = rec.us.length + 1, K = rec.roof.length, S = Array.from({ length: K }, () => ({ px: [], la: [], n: 0 })), b = bbox(ring), step = Math.max(0.35, Math.sqrt((b[2] - b[0]) * (b[3] - b[1]) / 2500));
  for (let v = b[1] + step / 2; v < b[3]; v += step) for (let u = b[0] + step / 2; u < b[2]; u += step) { if (!inPoly(ring, u, v)) continue; let i = 0, j = 0; while (i < rec.us.length && rec.us[i] < u) i++; while (j < rec.vs.length && rec.vs[j] < v) j++; const c = rec.cell[j * nu + i] ?? 0, k = S[c < 0 ? 0 : c]; if (!k) continue; const w = toW(u, v); k.n++; const p = photo(w[0] + 0.55, w[1]).map(toLinear), q = laser(w[0], w[1]); if (q) k.la.push(q); if (p[1] > p[0] * 1.09 && p[1] > p[2] * 1.12) continue; k.px.push([p[0] * 1.178 - 0.061, p[1] * 1.19 - 0.068, p[2] * 1.22 - 0.086].map(x => Math.max(0.012, x))); }
  const Y = p => 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2], r = rng(rec.seed + 311), main = S.reduce((m, k, i) => (k.n > S[m].n ? i : m), 0);
  const rm = S.map(k => { k.px.sort((p, q) => Y(p) - Y(q)); k.la.sort((p, q) => p - q); const la = k.la.length > 12 ? reflectance(k.la[k.la.length >> 1]) : 0, lit = k.px.filter(p => Y(p) > Math.max(0.03, la * 0.42)), use = lit.length > 5 ? lit : k.px, mid = use.length ? use[Math.floor(use.length * 0.5)] : [0.2, 0.2, 0.2]; let y = Y(mid); if (la && y < la * 0.45) y = la * 0.75; else if (la) y = Math.exp(0.7 * Math.log(y) + 0.3 * Math.log(la));
    const o = Math.max(0.01, Y(mid)), hi = Math.max(...mid), lo = Math.min(...mid), sat = (hi - lo) / (hi + 0.02), keep = 0.22 + 0.7 * clamp((sat - 0.34) / 0.25, 0, 1), c = mid.map(v => clamp(y * (1 + (v / o - 1) * keep), 0.018, 0.80)), warm = (c[0] - c[2]) / (c[0] + c[2]), area = k.n * step * step;
    const t = y > 0.44 ? COVER.COAT : sat > 0.45 && mid[0] > mid[2] && y < 0.2 && area > 7 && area < 70 ? COVER.DECK : y < 0.085 ? COVER.SHEET : r() < (warm > 0.03 ? 0.72 : 0.3) ? COVER.GRAVEL : COVER.SHEET; return [...c.map(toByte), t]; });
  const seen = surveyed[rec.id]; if (seen) for (const [k, c] of Object.entries(seen.c)) if (rm[k]) { const y = Y(c.map(toLinear)), warm = c[0] - c[2]; rm[k] = [...c, y > 0.44 ? COVER.COAT : warm > 45 ? COVER.DECK : warm > 9 ? COVER.GRAVEL : COVER.SHEET]; }
  return { rc: rm[main]?.slice(0, 3) ?? [120, 116, 108], rm };
}
const photo = (x, z) => { const i = clamp(Math.floor((x - EXT[0]) / (EXT[2] - EXT[0]) * nw), 0, nw - 1), j = clamp(Math.floor((z - EXT[1]) / (EXT[3] - EXT[1]) * nh), 0, nh - 1), o = (j * nw + i) * 3; return [naip.data[o], naip.data[o + 1], naip.data[o + 2]]; };

// ---- garages: walk from each driveway cut straight into the block until a house is met. A long cut serves two or three doors side by side
const GONE = new Set([...FOOTPRINT_IDS, ...REPLACED]); // drawn by the waterfront and landmark models instead
const garages = new Map(), addGarage = (x, z, nx, nz, w, reach) => { for (let d = 0.6; d < reach; d += 0.25) { const i = houseAt(x + nx * d, z + nz * d, -1); if (i >= 0) { if (!garages.has(i)) garages.set(i, []); garages.get(i).push({ x: x + nx * (d - 0.2), z: z + nz * (d - 0.2), w }); return true; } } return false; };
for (const c of streets.curbs) if (c.hero) { const n = c.flag.length; for (let i = 0; i < n; i++) if (c.flag[i] === 'd' && c.flag[(i + n - 1) % n] !== 'd') { let k = 0; while (c.flag[(i + k) % n] === 'd' && k < n) k++; const parts = k * c.ds > 5.9 ? Math.round(k * c.ds / 4) : 1, w = k * c.ds / parts; for (let q = 0; q < parts; q++) { const m = c.p[(i + Math.floor(k * (q + 0.5) / parts)) % n]; addGarage(m[0], m[2], m[3], m[4], w, 16); } } }
for (const d of L.X?.drives || []) { const e = d.edge, m = d.back[d.back.length >> 1]; if (!e?.length) continue; const c = e[e.length >> 1], l = dist(c, m) || 1; addGarage(m[0], m[1], (m[0] - c[0]) / l, (m[1] - c[1]) / l, 3.2, 6); }

// ---- records
const out = [], stats = {}; let bays = 0, lanes = 0;
const mid = f => [(f.box[0] + f.box[2]) / 2, (f.box[1] + f.box[3]) / 2], late = i => all[i].area < 60 && among(LATE, mid(all[i])) ? 1 : 0;
for (const id of all.map((_, i) => i).sort((a, b) => late(a) - late(b) || a - b)) {
  const f = all[id], c = mid(f); // main direction
  let sx = 0, sy = 0; for (let i = 0; i < f.rings[0].length; i++) { const a = f.rings[0][i], b = f.rings[0][(i + 1) % f.rings[0].length], l = dist(a, b), t = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 4; sx += Math.cos(t) * l * l; sy += Math.sin(t) * l * l; }
  let ang = Math.atan2(sy, sx) / 4; for (const k of [-2, -1, 0, 1, 2]) if (Math.abs(ang + k * Math.PI / 2 - GRID) <= Math.PI / 4 + 1e-6) { ang += k * Math.PI / 2; break; } if (Math.abs(ang - GRID) < 0.045) ang = GRID;
  const cs = Math.cos(ang), sn = Math.sin(ang), toL = p => [(p[0] - c[0]) * cs - (p[1] - c[1]) * sn, (p[0] - c[0]) * sn + (p[1] - c[1]) * cs], toW = (u, v) => [c[0] + u * cs + v * sn, c[1] - u * sn + v * cs];
  const rings = f.rings.map((r, i) => { let q = square(r.map(toL)); if ((area2(q) > 0) !== (i === 0)) q = q.slice().reverse(); return q; }).filter((r, i) => i === 0 || Math.abs(area2(r)) > 6);
  const known = OVERRIDES.find(k => k.lot === f.blklot && (!k.near || dist(k.near, c) < 9)); if (known?.ring) rings[0] = known.ring; // the outline as built, where the survey drew something else in
  const ring = rings[0], n = ring.length, F = facts(f.blklot);
  const gnd = (u, v) => { const [x, z] = toW(u, v), k = L.cls.at(x, z); return ground(k === CLS.ROAD || k > 6 ? CLS.WALK : k, x, z)[0]; };
  // edges
  const E = []; for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], l = dist(a, b), nu = (b[1] - a[1]) / l, nv = -(b[0] - a[0]) / l, e = { k: 's', d: 99, l }; let party = 0, far = 0, front = 0, dsum = 0, s = 0, names = {}, nbh = [];
    const m = Math.max(1, Math.min(7, Math.round(l / 1.2))); for (let q = 0; q < m; q++) {
      const t = (q + 0.5) / m, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; s++; const w1 = toW(u + nu * 0.45, v + nv * 0.45), h1 = houseAt(w1[0], w1[1], id); if (h1 >= 0) { party++; nbh.push(h1); continue; } const w2 = toW(u + nu * 1.4, v + nv * 1.4); if (houseAt(w2[0], w2[1], id) >= 0) { far++; continue; }
      for (let d = 0.5; d < 17; d += 0.5) { const [x, z] = toW(u + nu * d, v + nv * d); if (houseAt(x, z, id) >= 0) break; const k = L.cls.at(x, z); if (k === CLS.WALK || k === CLS.ROAD || k === CLS.BRICK || (k === CLS.STAIR && d > 1)) { front++; dsum += d; const nm = roadSeg.near(x, z, 14).tag; if (nm) names[nm] = (names[nm] || 0) + 1; break; } }
    }
    if (party / s >= 0.5) { e.k = 'p'; const o = nbh[nbh.length >> 1]; e.nb = o; } else if (front / s >= 0.5) { e.k = 'f'; e.d = dsum / front; e.st = Object.entries(names).sort((x, y) => y[1] - x[1])[0]?.[0] || ''; } else if ((far + party) / s >= 0.5) e.k = 'a'; else e.k = 'o';
    E.push(e);
  }
  // No street side at all: the house stands on a path, a stair or a lane that the ground does not show as a street (Macondray Lane, Havens Street). The walls that look at such a line are its front, those on the line its address names before others.
  if (!E.some(e => e.k === 'f')) { const seen = []; E.forEach((e, i) => { if (e.k === 'p' || e.l < 1.9) return; const a = ring[i], b = ring[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], nu = (b[1] - a[1]) / e.l, nv = -(b[0] - a[0]) / e.l; for (let d = 0.5; d < 20; d += 0.5) { const [x, z] = toW(m[0] + nu * d, m[1] + nv * d); if (houseAt(x, z, id) >= 0) break; const st = laneSeg.near(x, z, 0.9)?.tag; if (st) { seen.push({ i, d, st }); break; } } }); const own = seen.filter(q => q.st === F.street), l = own.length ? own : seen, m = Math.min(...l.map(q => q.d)); for (const q of l) if (q.d < m + 5) { E[q.i] = { ...E[q.i], k: 'f', d: q.d, st: q.st }; lanes++; } }
  // short pieces between front pieces belong to the front (sides of bays)
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) if (E[i].k !== 'f' && E[i].k !== 'p' && E[i].l < 1.9) { const a = E[(i + n - 1) % n], b = E[(i + 1) % n]; if (a.k === 'f' && b.k === 'f' && a.st === b.st) { E[i] = { ...E[i], k: 'f', d: Math.min(a.d, b.d), st: a.st }; } }
  const rf = f.hero ? roofs(rings, toW) : null, hs = ring.map(p => { const q = [0, 1, 2, 3].map(k => gnd(p[0] + [0.5, -0.5, 0, 0][k], p[1] + [0, 0, 0.5, -0.5][k])); return Math.min(...q); }), y0 = Math.min(...hs), main = rf ? rf.main : y0 + clamp(f.h, 3, 80);
  if (main - Math.max(...hs) < 1.9 && f.area < 60 && !among(DUG, c)) continue; if (rf && !(main > 0)) continue;
  const rec = { id: out.length, lot: f.blklot, no: F.no, st: F.street, o: c.map(R2), a: +ang.toFixed(5), y: R2(y0), ring: ring.map(p => p.map(R2)), year: F.year, fl: F.stories, un: F.units, use: F.use, con: F.con, area: Math.round(f.area), hero: f.hero ? 1 : 0, seed: hashStr(f.id) % 100000, _i: id };
  if (rings.length > 1) rec.holes = rings.slice(1).map(r => r.map(p => p.map(R2)));
  rec.g = hs.map(h => R2(h - y0)); rec.e = E.map((e, i) => { const o = { k: e.k }; if (e.k === 'f') { o.d = R2(e.d); o.st = e.st; } if (e.k === 'p') o.nb = e.nb; if (rf?.rimLift) { const a = ring[i], b = ring[(i + 1) % n], l = dist(a, b); if (l > 1.2) { const v = rf.rimLift(a, b, [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); if (v > 0.14) o.r = R2(Math.min(v, 1.5)); } } return o; });
  rec.us = rf ? rf.us.map(R2) : []; rec.vs = rf ? rf.vs.map(R2) : []; rec.cell = rf ? rf.cell : [0]; rec.roof = rf ? rf.kinds.map(k => k.flat ? { h: R2(k.p[0].c - y0) } : { p: k.p.map(p => [+p.a.toFixed(3), +p.b.toFixed(3), R2(p.c - y0)]) }) : [{ h: R2(main - y0) }]; if (rf && rf.clutter.length) rec.up = rf.clutter.map(k => [...k.slice(0, 5).map(R2), R2(k[5] - y0)]); rec.h = R2(main - y0);
  { const look = roofLook(rec, ring, toW); rec.rc = look.rc; rec.rm = look.rm; }
  // garage doors sit on the closest street wall
  const gar = []; for (const g of garages.get(id) || []) { const p = toL([g.x, g.z]); let b = null; for (let i = 0; i < n; i++) { if (E[i].k !== 'f' || E[i].l < 2.3) continue; const a = ring[i], q = ring[(i + 1) % n], t = clamp(((p[0] - a[0]) * (q[0] - a[0]) + (p[1] - a[1]) * (q[1] - a[1])) / (E[i].l ** 2), 0, 1), d = Math.hypot(a[0] + (q[0] - a[0]) * t - p[0], a[1] + (q[1] - a[1]) * t - p[1]); if (d < 3 && (!b || d < b.d)) b = { d, i, s: t * E[i].l }; } if (b && !gar.some(q => q.e === b.i && Math.abs(q.s - b.s) < 2.6)) gar.push({ e: b.i, s: R2(b.s), w: R2(clamp(g.w - 0.9, 2.3, 5)) }); } if (gar.length) rec.gar = gar;
  if (known?.set) rec.o2 = known.set;
  for (const e of E) stats[e.k] = (stats[e.k] || 0) + 1; if (GONE.has(f.id)) rec.gone = 1; f.rec = rec; out.push(rec);
}
// Party walls: how high the neighbour hides this wall, in this building's own heights.
for (const r of out) for (const e of r.e) if (e.nb != null) { const o = all[e.nb].rec; e.nb = o ? R2(o.y + o.h - r.y) : undefined; if (e.nb === undefined) { e.k = 'a'; delete e.nb; } }
for (const r of out) delete r._i;
fs.writeFileSync(path.join(WORK, 'buildings.json'), JSON.stringify(out)); fs.writeFileSync(path.join(OUT, 'buildings.bin'), pack([{ name: 'buildings', list: out, data: {} }])); const hero = out.filter(r => r.hero); void bays; void heroMargin; void rng;
log('walls on a lane or stair', lanes); log('buildings', out.length, 'detailed', hero.length, 'edges', JSON.stringify(stats), 'pitched', hero.filter(r => r.roof.some(k => k.p)).length, 'garages', out.reduce((a, r) => a + (r.gar?.length || 0), 0), 'roof objects', out.reduce((a, r) => a + (r.up?.length || 0), 0), (fs.statSync(path.join(OUT, 'buildings.bin')).size / 1e6).toFixed(2) + ' MB');
