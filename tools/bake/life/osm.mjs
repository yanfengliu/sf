// What the simulation needs from OpenStreetMap (ODbL), cut out of the whole city's file in one pass:
//   paths.json   footways, steps, paths, lanes on foot: { t, p }         places.json  whatever has a use, a name or hours: { id, t, x, z, a (m² of its outline) }
//   routes.json  lines of every operator: { t, stops: [{ x, z, name, role }], line: [[x, z], ...] }
// node tools/bake/life/osm.mjs
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { RAW, WORK, toLocal } from '../../data/lib.mjs'; import { ready } from '../../data/names.mjs'; import { clean } from '../../data/sets/osm.mjs';
const OUT = path.join(WORK, 'life'), T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a);

// Protocol buffers, only as far as the format needs them.
class Reader {
  constructor(b, p = 0, e = b.length) { this.b = b; this.p = p; this.e = e; }
  int() { let r = 0, s = 1, x; do { x = this.b[this.p++]; r += (x & 127) * s; s *= 128; } while (x & 128); return r; }
  zig() { const n = this.int(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  sub() { const n = this.int(), r = new Reader(this.b, this.p, this.p + n); this.p += n; return r; }
  skip(w) { if (w === 0) this.int(); else if (w === 1) this.p += 8; else if (w === 2) { const n = this.int(); this.p += n; } else this.p += 4; }
  * fields() { while (this.p < this.e) { const t = this.int(); yield [Math.floor(t / 8), t & 7]; } }
  list(zig) { const s = this.sub(), o = []; while (s.p < s.e) o.push(zig ? s.zig() : s.int()); return o; }
  text() { const s = this.sub(); return s.b.toString('utf8', s.p, s.e); }
}
const nodes = new Map(), nodeTags = new Map(), ways = new Map(), rels = new Map();
const buf = fs.readFileSync(path.join(RAW, 'osm/SanFrancisco.osm.pbf'));
for (let p = 0; p < buf.length;) {
  const n = buf.readUInt32BE(p); p += 4; let type, size, raw;
  const head = new Reader(buf, p, p + n); p += n; for (const [f, w] of head.fields()) { if (f === 1) type = head.text(); else if (f === 3) size = head.int(); else head.skip(w); }
  const blob = new Reader(buf, p, p + size); p += size; for (const [f, w] of blob.fields()) { if (f === 1) { const s = blob.sub(); raw = s.b.subarray(s.p, s.e); } else if (f === 3) { const s = blob.sub(); raw = zlib.inflateSync(s.b.subarray(s.p, s.e)); } else blob.skip(w); }
  if (type === 'OSMData') block(new Reader(raw));
}
function block(b) {
  const words = [], groups = []; let gran = 100, lat0 = 0, lon0 = 0;
  for (const [f, w] of b.fields()) { if (f === 1) { const s = b.sub(); for (const [g, v] of s.fields()) if (g === 1) words.push(s.text()); else s.skip(v); } else if (f === 2) groups.push(b.sub()); else if (f === 17) gran = b.int(); else if (f === 19) lat0 = b.int(); else if (f === 20) lon0 = b.int(); else b.skip(w); }
  const tags = (k, v) => { const t = {}; for (let i = 0; i < k.length; i++) t[words[k[i]]] = words[v[i]]; return t; }, at = (lat, lon) => [(lon0 + gran * lon) * 1e-9, (lat0 + gran * lat) * 1e-9];
  for (const g of groups) for (const [f, w] of g.fields()) {
    if (f === 2) { // many nodes at once
      const d = g.sub(); let id, lat, lon, kv = []; for (const [q, v] of d.fields()) { if (q === 1) id = d.list(true); else if (q === 8) lat = d.list(true); else if (q === 9) lon = d.list(true); else if (q === 10) kv = d.list(false); else d.skip(v); }
      let i = 0, a = 0, o = 0, k = 0; for (let j = 0; j < id.length; j++) { i += id[j]; a += lat[j]; o += lon[j]; nodes.set(i, at(a, o)); if (!kv.length) continue; let t = null; while (kv[k]) { (t ??= {})[words[kv[k]]] = words[kv[k + 1]]; k += 2; } k++; if (t) nodeTags.set(i, t); }
    } else if (f === 1) { const d = g.sub(); let id, k = [], v = [], a, o; for (const [q, x] of d.fields()) { if (q === 1) id = d.zig(); else if (q === 2) k = d.list(false); else if (q === 3) v = d.list(false); else if (q === 8) a = d.zig(); else if (q === 9) o = d.zig(); else d.skip(x); } nodes.set(id, at(a, o)); if (k.length) nodeTags.set(id, tags(k, v)); }
    else if (f === 3) { const d = g.sub(); let id, k = [], v = [], r = []; for (const [q, x] of d.fields()) { if (q === 1) id = d.int(); else if (q === 2) k = d.list(false); else if (q === 3) v = d.list(false); else if (q === 8) r = d.list(true); else d.skip(x); } let a = 0; for (let i = 0; i < r.length; i++) r[i] = a += r[i]; ways.set(id, { t: tags(k, v), r }); }
    else if (f === 4) { const d = g.sub(); let id, k = [], v = [], role = [], ref = [], kind = []; for (const [q, x] of d.fields()) { if (q === 1) id = d.int(); else if (q === 2) k = d.list(false); else if (q === 3) v = d.list(false); else if (q === 8) role = d.list(false); else if (q === 9) ref = d.list(true); else if (q === 10) kind = d.list(false); else d.skip(x); } let a = 0; rels.set(id, { t: tags(k, v), m: ref.map((r, i) => ({ kind: kind[i], id: a += r, role: words[role[i]] })) }); }
    else g.skip(w);
  }
}
log(`${nodes.size} nodes, ${ways.size} ways, ${rels.size} relations`);

const local = id => { const q = nodes.get(id); if (!q) return null; const [x, z] = toLocal(q[0], q[1]); return [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; }, line = r => r.map(local).filter(Boolean);
const inCity = q => q && q[0] > -10000 && q[0] < 6500 && q[1] > -3600 && q[1] < 11800;
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
const middle = p => { let s = 0, x = 0, z = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; z += (a[1] + b[1]) * c; } return Math.abs(s) < 1 ? p[0] : [Math.round(x / s / 3 * 10) / 10, Math.round(z / s / 3 * 10) / 10]; };
fs.mkdirSync(OUT, { recursive: true }); const save = (n, d) => { const f = path.join(OUT, n); fs.writeFileSync(f, JSON.stringify(d)); log(n, d.length, (fs.statSync(f).size / 1e6).toFixed(1) + ' MB'); };

// Ways to walk that are not the sidewalk of a street.
const ON_FOOT = /^(footway|steps|path|pedestrian|corridor|living_street|cycleway|track)$/, CLOSED = /^(no|private)$/, KEEP = ['highway', 'name', 'footway', 'surface', 'step_count', 'handrail', 'ramp', 'incline', 'indoor', 'layer', 'bridge', 'tunnel', 'lit', 'width', 'crossing', 'foot', 'access', 'opening_hours'];
const few = (t, keys) => { const o = {}; for (const k of keys) if (t[k] !== undefined) o[k] = t[k]; return o; };
save('paths.json', [...ways.values()].filter(w => ON_FOOT.test(w.t.highway ?? '') && !CLOSED.test(w.t.access ?? '') && !CLOSED.test(w.t.foot ?? '')).map(w => ({ t: few(w.t, KEEP), p: line(w.r), n: w.r })).filter(w => w.p.length > 1 && w.p.some(inCity)));

// Ways to drive, and what stands at their corners.
const DRIVE = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service)(_link)?$/, LANE = ['highway', 'name', 'oneway', 'maxspeed', 'lanes', 'service', 'layer', 'bridge', 'tunnel', 'access', 'junction', 'parking:both', 'parking:left', 'parking:right', 'cycleway', 'bus'];
save('roads.json', [...ways.values()].filter(w => DRIVE.test(w.t.highway ?? '') && !CLOSED.test(w.t.access ?? '') && !(w.t.highway === 'service' && /parking_aisle|driveway|drive-through/.test(w.t.service ?? ''))).map(w => ({ t: few(w.t, LANE), p: line(w.r), n: w.r })).filter(w => w.p.length > 1 && w.p.some(inCity)));
save('corners.json', [...nodeTags].filter(([, t]) => /^(traffic_signals|stop|crossing|turning_circle|elevator)$/.test(t.highway ?? '') || t.entrance || t.barrier === 'gate').map(([id, t]) => { const q = local(id); return { id, t: few(t, ['highway', 'crossing', 'direction', 'stop', 'entrance', 'barrier', 'access', 'crossing:markings']), x: q[0], z: q[1] }; }).filter(q => inCity([q.x, q.z])));

// Whatever has a use.
const USE = ['amenity', 'shop', 'tourism', 'leisure', 'office', 'craft', 'healthcare', 'club', 'historic', 'sport', 'public_transport', 'railway', 'aeroway', 'landuse', 'social_facility', 'emergency', 'man_made'], SKIP = /^(bench|waste_basket|fire_hydrant|bicycle_parking|vending_machine|recycling|drinking_water|parking_space|parking_entrance|parking|street_lamp|surveillance|swimming_pool|pitch|garden|artwork|information|telephone|post_box|crossing|level_crossing|switch|signal|tram_crossing|milestone|buffer_stop|construction|residential|grass|commercial|retail|industrial|railway|brownfield|greenfield|flagpole|mast|tower|monitoring_well|phone|picnic_table|bbq|toilets|loading_dock|platform|stop_position)$/;
const useful = t => USE.some(k => t[k] && !SKIP.test(t[k])) || (t.amenity === 'parking' || t.amenity === 'toilets') && t.name || t.leisure === 'pitch' && t.name || t.tourism === 'artwork' && t.name && false;
const places = []; await ready(); // names of private persons stay out: where one is held back, the tag name:held says so
for (const [id, t] of nodeTags) if (useful(t)) { const q = local(id); if (inCity(q)) places.push({ id: 'n' + id, t: clean(t), x: q[0], z: q[1], a: 0 }); }
for (const [id, w] of ways) if (useful(w.t)) { const p = line(w.r); if (p.length > 2 && inCity(p[0])) { const [x, z] = middle(p); places.push({ id: 'w' + id, t: clean(w.t), x, z, a: Math.round(area(p)) }); } }
for (const [id, r] of rels) if (useful(r.t) && r.t.type === 'multipolygon') { const p = r.m.filter(m => m.kind === 1 && m.role !== 'inner' && ways.has(m.id)).map(m => line(ways.get(m.id).r)).sort((a, b) => b.length - a.length)[0]; if (p?.length > 2 && inCity(p[0])) { const [x, z] = middle(p); places.push({ id: 'r' + id, t: clean(r.t), x, z, a: Math.round(area(p)) }); } }
save('osmplaces.json', places);

// Lines of buses, streetcars, cable cars, trains and ferries.
const RIDE = /^(bus|trolleybus|tram|light_rail|cable_car|subway|train|ferry)$/, routes = [];
for (const [id, r] of rels) if (r.t.type === 'route' && RIDE.test(r.t.route ?? '')) {
  const stops = [], pts = [];
  for (const m of r.m) {
    if (/stop|platform/.test(m.role) || m.kind === 0) { const q = m.kind === 0 ? local(m.id) : m.kind === 1 && ways.has(m.id) ? middle(line(ways.get(m.id).r)) : null, t = m.kind === 0 ? nodeTags.get(m.id) : ways.get(m.id)?.t; if (q) stops.push({ x: q[0], z: q[1], name: t?.name ?? null, role: m.role, id: m.id }); continue; }
    if (m.kind !== 1 || !ways.has(m.id)) continue; let p = line(ways.get(m.id).r); if (!p.length) continue;
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); if (pts.length) { const e = pts[pts.length - 1]; if (far(e, p[p.length - 1]) < far(e, p[0])) p.reverse(); } else { const next = r.m.slice(r.m.indexOf(m) + 1).find(q => q.kind === 1 && !/stop|platform/.test(q.role) && ways.has(q.id)); if (next) { const q = line(ways.get(next.id).r); if (q.length && Math.min(far(p[0], q[0]), far(p[0], q[q.length - 1])) < Math.min(far(p[p.length - 1], q[0]), far(p[p.length - 1], q[q.length - 1]))) p.reverse(); } }
    pts.push(...p);
  }
  if (stops.some(s => inCity([s.x, s.z])) || pts.some(inCity)) routes.push({ id, t: r.t, stops, line: pts });
}
save('routes.json', routes); const by = {}; for (const r of routes) (by[`${r.t.network ?? r.t.operator ?? '?'} ${r.t.route}`] ??= []).push(r.t.ref ?? r.t.name); for (const [k, v] of Object.entries(by)) console.log('  ', k, [...new Set(v)].join(' ').slice(0, 300));
