// Lays out the National Cemetery of the Presidio and writes plan.js: sections between the drives and walks of the open map, rows along the slope, openings of the wall.
//   node regions/presidio/cemetery/lay.mjs          (reads data/raw/osm, public/world/{land,trees,bushes,things}.bin)
import fs from 'node:fs';
const HERE = new URL('./', import.meta.url), ROOT = new URL('../../../', HERE);
const { readPbf } = await import(new URL('tools/data/pbf.mjs', ROOT)); const { place, SHIFT } = await import(new URL('tools/data/kit.mjs', ROOT));
const { unpack } = await import(new URL('tools/bake/pack.mjs', ROOT)); const { sampler } = await import(new URL('src/world/town/record.js', ROOT));
const bin = async f => (await unpack(fs.readFileSync(new URL('public/world/' + f, ROOT))))[0];
const L = await bin('land.bin'), land = sampler({ x0: L.x0, z0: L.z0, res: L.res, W: L.W, H: L.H, k: L.k, b: L.b, a: L.data.city.array });
export async function around(cx, cz, R) {
  const o = readPbf(new URL('data/raw/osm/SanFrancisco.osm.pbf', ROOT).pathname.slice(process.platform === 'win32' ? 1 : 0)), xy = id => { const n = o.nodes.get(id); return n ? place(n[0], n[1], SHIFT.osm) : null; }, near = p => Math.hypot(p[0] - cx, p[1] - cz) < R;
  const ways = [], points = []; for (const w of o.ways.values()) { if (!Object.keys(w.tags).length) continue; const p = w.refs.map(xy).filter(Boolean); if (p.length > 1 && p.some(near)) ways.push({ id: w.id, t: w.tags, p, closed: w.refs[0] === w.refs.at(-1) }); }
  for (const [id, t] of o.tagged) { const p = xy(id); if (p && near(p)) points.push({ t, p }); }
  return { ways, points };
}
export const wide = t => t.highway === 'footway' || t.highway === 'path' || t.highway === 'steps' || t.highway === 'cycleway' || t.highway === 'pedestrian' ? 2 : t.highway === 'service' ? 4 : /tertiary|secondary|primary/.test(t.highway) ? 9.5 : 6.2;
export const inPoly = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
// Trunks of trees and whole shrubs: [x, z, radius that stays free].
export async function green(cx, cz, R) {
  const out = []; for (const [f, trunk] of [['trees.bin', true], ['bushes.bin', false]]) { const t = await bin(f), at = t.data.at.array, sz = t.data.size.array; for (let i = 0; i < t.n; i++) { const x = at[i * 2], z = at[i * 2 + 1]; if (Math.hypot(x - cx, z - cz) < R) out.push([x, z, trunk ? Math.max(0.9, Math.min(2.2, sz[i * 2 + 1] * 0.28)) : sz[i * 2 + 1] * 0.9 + 0.2]); } }
  const t = await bin('things.bin'), at = t.data.at.array; for (let i = 0; i < t.n; i++) { const x = at[i * 2], z = at[i * 2 + 1]; if (Math.hypot(x - cx, z - cz) < R) out.push([x, z, 0.8]); }
  return out;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('cemetery/lay.mjs')) {
  const map = await around(-3910, 216, 420), trees = await green(-3910, 216, 420);
  // (The map's outline reaches past the eastern wall around the Golden Gate Club and the chapel: there the wall of the map is the boundary.)
  const full = map.ways.find(w => w.id === 158606174).p.slice(0, -1), walls = map.ways.filter(w => w.t.barrier === 'wall').flatMap(w => w.p).filter(p => p[0] > -3830 && p[1] > 60 && p[1] < 240);
  const at0 = full.findIndex(p => Math.hypot(p[0] + 3816, p[1] - 233) < 6), at1 = full.findIndex(p => Math.hypot(p[0] + 3695, p[1] - 60) < 6), east = [...new Map(walls.map(p => [p.join(), p])).values()].sort((a, b) => b[1] - a[1]);
  const ring = at0 >= 0 && at1 > at0 ? [...full.slice(0, at0 + 1), ...east, ...full.slice(at1)] : full;
  const roads = map.ways.filter(w => w.t.highway), houses = map.ways.filter(w => w.t.building && w.closed), lots = map.ways.filter(w => w.closed && (w.t.amenity === 'parking' || w.t.historic === 'monument'));
  const FLAG = [-3755, 100], UNKNOWN = [-4002, 182], gates = map.points.filter(q => q.t.barrier === 'gate' && ring.some((a, i) => segD(q.p[0], q.p[1], a, ring[(i + 1) % ring.length]) < 25 || inPoly(q.p[0], q.p[1], ring))).map(q => q.p);
  // free ground on a grid of 0.5 m
  const S = 0.5, xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), W = Math.ceil((Math.max(...xs) - x0) / S), H = Math.ceil((Math.max(...zs) - z0) / S), free = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) { const z = z0 + (j + 0.5) * S, cut = []; for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[k], b = ring[i]; if ((a[1] > z) !== (b[1] > z)) cut.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); } cut.sort((a, b) => a - b); for (let c = 0; c + 1 < cut.length; c += 2) for (let i = Math.max(0, Math.ceil((cut[c] - x0) / S)); i < Math.min(W, (cut[c + 1] - x0) / S); i++) free[j * W + i] = 1; }
  const blot = (x, z, r, test) => { for (let j = Math.max(0, Math.floor((z - r - z0) / S)); j <= Math.min(H - 1, (z + r - z0) / S); j++) for (let i = Math.max(0, Math.floor((x - r - x0) / S)); i <= Math.min(W - 1, (x + r - x0) / S); i++) if (test(x0 + (i + 0.5) * S, z0 + (j + 0.5) * S)) free[j * W + i] = 0; };
  const line = (a, b, r) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k < n; k++) { const p = [0, 1].map(q => a[q] + (b[q] - a[q]) * k / n), q = [0, 1].map(q => a[q] + (b[q] - a[q]) * (k + 1) / n); blot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, r + 2.5, (x, z) => segD(x, z, p, q) < r); } };
  for (const w of roads) for (let i = 1; i < w.p.length; i++) line(w.p[i - 1], w.p[i], wide(w.t) / 2 + 0.9);
  for (let i = 0; i < ring.length; i++) line(ring[i], ring[(i + 1) % ring.length], 2.6);
  for (const w of [...houses, ...lots]) { const m = w.t.building ? 3.5 : 2; for (let i = 1; i < w.p.length; i++) line(w.p[i - 1], w.p[i], m); const bx = w.p.map(p => p[0]), bz = w.p.map(p => p[1]), mx = (Math.min(...bx) + Math.max(...bx)) / 2, mz = (Math.min(...bz) + Math.max(...bz)) / 2; blot(mx, mz, Math.hypot(Math.max(...bx) - Math.min(...bx), Math.max(...bz) - Math.min(...bz)) / 2 + 1, (x, z) => inPoly(x, z, w.p)); }
  for (const [x, z, r] of trees) blot(x, z, r + 0.2, (a, b) => Math.hypot(a - x, b - z) < r + 0.2);
  for (const [p, r] of [[FLAG, 11], [UNKNOWN, 10], ...gates.map(g => [g, 7])]) blot(p[0], p[1], r, (a, b) => Math.hypot(a - p[0], b - p[1]) < r);
  // sections: what hangs together
  const part = new Int32Array(W * H), parts = []; for (let o = 0; o < W * H; o++) { if (!free[o] || part[o]) continue; const id = parts.length + 1, cells = [o]; part[o] = id; for (let q = 0; q < cells.length; q++) { const c = cells[q], i = c % W; for (const n of [c - 1, c + 1, c - W, c + W]) if (n >= 0 && n < W * H && free[n] && !part[n] && Math.abs(n % W - i) <= 1) { part[n] = id; cells.push(n); } } parts.push(cells); }
  const segs = roads.flatMap(w => w.p.slice(1).map((b, i) => [w.p[i], b]));
  const at = (x, z) => { const i = Math.floor((x - x0) / S), j = Math.floor((z - z0) / S); return i < 0 || j < 0 || i >= W || j >= H ? 0 : part[j * W + i]; };
  const sections = []; let count = 0, flats = 0, olds = 0;
  const big = parts.map((cells, k) => ({ cells, id: k + 1, area: cells.length * S * S })).filter(p => p.area > 40).sort((a, b) => b.area - a.area);
  for (const p of big) {
    let cx = 0, cz = 0, gx = 0, gz = 0; for (const c of p.cells) { cx += x0 + (c % W + 0.5) * S; cz += z0 + (Math.floor(c / W) + 0.5) * S; } cx /= p.cells.length; cz /= p.cells.length;
    for (let q = 0; q < p.cells.length; q += 97) { const c = p.cells[q], x = x0 + (c % W + 0.5) * S, z = z0 + (Math.floor(c / W) + 0.5) * S; gx += land(x + 6, z) - land(x - 6, z); gz += land(x, z + 6) - land(x, z - 6); }
    // the rows run along the slope, and stand parallel to the drive beside them where that is almost the same
    let yaw = Math.atan2(-gx, -gz); let best = 1e9, road = null; for (const [a, b] of segs) { const d = segD(cx, cz, a, b); if (d < best && Math.hypot(b[0] - a[0], b[1] - a[1]) > 8) { best = d; road = [a, b]; } }
    if (road) { const along = Math.atan2(road[1][0] - road[0][0], road[1][1] - road[0][1]); for (const turn of [Math.PI / 2, -Math.PI / 2]) { const d = Math.atan2(Math.sin(along + turn - yaw), Math.cos(along + turn - yaw)); if (Math.abs(d) < 0.42) yaw = along + turn; } }
    const kind = p.area > 180 && p.area < 1500 && Math.hypot(cx - UNKNOWN[0], cz - UNKNOWN[1]) < 120 && !olds ? (olds++, 2) : p.area > 300 && p.area < 1300 && flats < 2 && Math.hypot(cx - FLAG[0], cz - FLAG[1]) > 120 ? (flats++, 1) : 0;
    const du = kind === 2 ? 2.7 : kind === 1 ? 1.05 : 1.13, dv = kind === 2 ? 3.4 : kind === 1 ? 1.9 : 2.44, fx = Math.sin(yaw), fz = Math.cos(yaw), ux = fz, uz = -fx, R = Math.sqrt(p.cells.length) * S * 4 + 60, runs = [];
    const ok = (x, z) => at(x, z) === p.id;
    for (let m = Math.ceil(-R / dv); m <= R / dv; m++) { let from = null, n = 0; for (let k = Math.ceil(-R / du); k <= R / du + 1; k++) { const x = cx + ux * k * du + fx * m * dv, z = cz + uz * k * du + fz * m * dv, good = k <= R / du && ok(x, z) && ok(x + ux * 0.3, z + uz * 0.3) && ok(x - ux * 0.3, z - uz * 0.3) && ok(x + fx * 0.2, z + fz * 0.2) && ok(x - fx * 0.2, z - fz * 0.2); if (good) { from ??= k; n++; } else if (from !== null) { if (n > (kind ? 1 : 3)) { runs.push(m, from, n); if (!kind) count += n; } from = null; n = 0; } } }
    if (runs.length) sections.push([+cx.toFixed(2), +cz.toFixed(2), +yaw.toFixed(4), du, dv, kind, runs]);
  }
  // the wall follows the boundary and opens where a road or walk goes through
  const cuts = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); let gaps = []; for (const w of roads) for (let s = 1; s < w.p.length; s++) { const c = w.p[s - 1], d = w.p[s], den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (!den) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; if (t >= -0.02 && t <= 1.02 && u >= 0 && u <= 1) gaps.push([t * len - wide(w.t) / 2 - 0.8, t * len + wide(w.t) / 2 + 0.8]); }
    for (const g of gates) if (segD(g[0], g[1], a, b) < 4) { const t = ((g[0] - a[0]) * (b[0] - a[0]) + (g[1] - a[1]) * (b[1] - a[1])) / len; gaps.push([t - 3.2, t + 3.2]); }
    gaps.sort((p, q) => p[0] - q[0]); let from = 0; for (const [g0, g1] of [...gaps, [len, len]]) { if (g0 - from > 0.6) cuts.push([from, Math.min(g0, len)].flatMap(t => [0, 1].map(q => +(a[q] + (b[q] - a[q]) * t / len).toFixed(2)))); from = Math.max(from, g1); } }
  // gates: the road that goes through gives their direction
  const doors = gates.map(g => { let best = 1e9, dir = 0, w = 5; for (const r of roads) for (let s = 1; s < r.p.length; s++) { const d = segD(g[0], g[1], r.p[s - 1], r.p[s]); if (d < best) { best = d; dir = Math.atan2(r.p[s][0] - r.p[s - 1][0], r.p[s][1] - r.p[s - 1][1]); w = wide(r.t); } } return best < 8 ? [+g[0].toFixed(2), +g[1].toFixed(2), +dir.toFixed(3), w] : null; }).filter(Boolean);
  fs.writeFileSync(new URL('plan.js', HERE), `// Made by lay.mjs from the open map, the city's trees and the coarse ground: do not edit. sections: [x, z, the way the stones face (radians from south towards east), step along a row, between rows,\n// kind (0 upright stones, 1 flat markers, 2 old private monuments), runs (row, first place in it, how many)]. wall: pieces [x0, z0, x1, z1]. gates: [x, z, way of the road, its width].\nexport const COUNT = ${count};\nexport const FLAG = ${JSON.stringify(FLAG)}, UNKNOWN = ${JSON.stringify(UNKNOWN)};\nexport const RING = ${JSON.stringify(ring.map(p => p.map(v => +v.toFixed(1))))};\nexport const sections = ${JSON.stringify(sections)};\nexport const wall = ${JSON.stringify(cuts)};\nexport const gates = ${JSON.stringify(doors)};\n`);
  console.log('ring', ring.length, 'east wall', east.length, 'stones', count, 'sections', sections.length, 'runs', sections.reduce((s, q) => s + q[6].length / 3, 0), 'flat', flats, 'old', olds, 'wall', cuts.length, 'gates', doors.length, 'bytes', fs.statSync(new URL('plan.js', HERE)).size);
}
