// Minimal OpenStreetMap PBF reader (ODbL data, credited in the app). Extracts tagged features for a set of boxes.
// SF_OSM=<folder> node tools/data/osm.mjs city writes just city.json there for a trial.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
import { RAW, WORK, toLocal } from './lib.mjs'; import { ready } from './names.mjs'; import { clean } from './sets/osm.mjs';
class R { constructor(b, s = 0, e = b.length) { this.b = b; this.p = s; this.e = e; }
  v() { let r = 0, s = 1, x; do { x = this.b[this.p++]; r += (x & 127) * s; s *= 128; } while (x & 128); return r; }
  z() { const n = this.v(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  sub() { const n = this.v(), r = new R(this.b, this.p, this.p + n); this.p += n; return r; }
  skip(w) { if (w === 0) this.v(); else if (w === 1) this.p += 8; else if (w === 2) { const n = this.v(); this.p += n; } else this.p += 4; }
  *f() { while (this.p < this.e) { const t = this.v(); yield [Math.floor(t / 8), t & 7]; } }
  pk(z) { const s = this.sub(), o = []; while (s.p < s.e) o.push(z ? s.z() : s.v()); return o; }
  str() { const s = this.sub(); return s.b.toString('utf8', s.p, s.e); } }
const buf = fs.readFileSync(path.join(RAW, 'osm/SanFrancisco.osm.pbf'));
const nodes = new Map(), ntags = [], ways = new Map(), rels = [];
for (let p = 0; p < buf.length;) {
  const hl = buf.readUInt32BE(p); p += 4; const h = new R(buf, p, p + hl); p += hl; let type, size;
  for (const [f, w] of h.f()) { if (f === 1) type = h.str(); else if (f === 3) size = h.v(); else h.skip(w); }
  const b = new R(buf, p, p + size); p += size; let raw; for (const [f, w] of b.f()) { if (f === 3) { const s = b.sub(); raw = zlib.inflateSync(s.b.subarray(s.p, s.e)); } else if (f === 1) { const s = b.sub(); raw = s.b.subarray(s.p, s.e); } else b.skip(w); }
  if (type !== 'OSMData') continue;
  const pb = new R(raw), st = [], groups = []; let gran = 100, la0 = 0, lo0 = 0;
  for (const [f, w] of pb.f()) { if (f === 1) { const s = pb.sub(); for (const [ff, ww] of s.f()) { if (ff === 1) st.push(s.str()); else s.skip(ww); } } else if (f === 2) groups.push(pb.sub()); else if (f === 17) gran = pb.v(); else if (f === 19) la0 = pb.v(); else if (f === 20) lo0 = pb.v(); else pb.skip(w); }
  for (const g of groups) for (const [f, w] of g.f()) {
    if (f === 2) { const d = g.sub(); let ids, la, lo, kv = []; for (const [ff, ww] of d.f()) { if (ff === 1) ids = d.pk(1); else if (ff === 8) la = d.pk(1); else if (ff === 9) lo = d.pk(1); else if (ff === 10) kv = d.pk(0); else d.skip(ww); }
      let id = 0, a = 0, o = 0, k = 0; for (let i = 0; i < ids.length; i++) { id += ids[i]; a += la[i]; o += lo[i]; const lon = (lo0 + gran * o) * 1e-9, lat = (la0 + gran * a) * 1e-9; nodes.set(id, [lon, lat]); if (kv.length) { let t; while (kv[k] !== 0 && k < kv.length) { (t ??= {})[st[kv[k]]] = st[kv[k + 1]]; k += 2; } k++; if (t) ntags.push([id, t]); } } }
    else if (f === 3) { const d = g.sub(); let id, ks = [], vs = [], rf = []; for (const [ff, ww] of d.f()) { if (ff === 1) id = d.v(); else if (ff === 2) ks = d.pk(0); else if (ff === 3) vs = d.pk(0); else if (ff === 8) rf = d.pk(1); else d.skip(ww); } let c = 0; ways.set(id, { id, tags: Object.fromEntries(ks.map((k, i) => [st[k], st[vs[i]]])), refs: rf.map(x => c += x) }); }
    else if (f === 4) { const d = g.sub(); let id, ks = [], vs = [], ro = [], me = [], ty = []; for (const [ff, ww] of d.f()) { if (ff === 1) id = d.v(); else if (ff === 2) ks = d.pk(0); else if (ff === 3) vs = d.pk(0); else if (ff === 8) ro = d.pk(0); else if (ff === 9) me = d.pk(1); else if (ff === 10) ty = d.pk(0); else d.skip(ww); } let c = 0; rels.push({ id, tags: Object.fromEntries(ks.map((k, i) => [st[k], st[vs[i]]])), m: me.map((x, i) => [ty[i], c += x, st[ro[i]]]) }); }
    else g.skip(w);
  }
}
console.log('nodes', nodes.size, 'tagged', ntags.length, 'ways', ways.size, 'relations', rels.length);
// Keep the approach to the streets at the last houses (z = 11745), not just their first blocks.
const boxes = { hero: [-420, -900, 620, 420], alcatraz: [-1200, -3400, 600, -2200], city: [-9500, -3600, 5200, 11820], peninsula: [-7800, 11640, 2800, 12420], gate: [-7500, -5200, -3800, 700], bay: [-9000, -9500, 9000, 2500], shores: [-40000, -40000, 40000, 40000] };
const keep = { hero: () => true, alcatraz: () => true, city: t => t.highway || t.natural || t.leisure || t.landuse === 'cemetery' || t.man_made === 'pier' || /^(cable_car|tram|light_rail|rail)$/.test(t.railway || '') || t.amenity === 'school' || t.barrier || t.height > 60, gate: t => t.bridge || t.man_made || t.highway || t.natural || t.barrier, bay: t => t.natural === 'coastline' || t.man_made === 'pier' || t.man_made === 'bridge' || t.natural === 'water' || t.place === 'island' || t['bridge:support'],
  // Road widths for the aerial view beyond the last city streets.
  peninsula: t => !!t.highway && !t.indoor && t.tunnel !== 'yes',
  shores: t => t.building && t.building !== 'no' }; // buildings outside the city, whose own come from DataSF
const loc = id => { const n = nodes.get(id); if (!n) return null; const [x, z] = toLocal(n[0], n[1]); return [+x.toFixed(2), +z.toFixed(2)]; };
const POINT = ['highway', 'emergency', 'amenity', 'crossing', 'kerb', 'barrier', 'public_transport', 'railway', 'power', 'natural', 'leisure', 'shop', 'tourism', 'office', 'craft', 'man_made', 'historic', 'entrance']; // what is kept of single points in the whole city
const dir = process.env.SF_OSM || path.join(WORK, 'osm');
fs.mkdirSync(dir, { recursive: true }); await ready(); // no name of a private person goes into these files
for (const [k, [x0, z0, x1, z1]] of Object.entries(boxes)) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(k)) continue; // node tools/data/osm.mjs city: only that one
  const inb = q => q && q[0] >= x0 && q[0] <= x1 && q[1] >= z0 && q[1] <= z1, out = { nodes: [], ways: [], rels: [] };
  for (const [id, t] of ntags) { const q = loc(id); if (inb(q) && (k === 'hero' || k === 'alcatraz' || k === 'city' && POINT.some(p => p in t))) out.nodes.push({ id, t: clean(t), p: q }); }
  const used = new Set(); for (const w of ways.values()) if (keep[k](w.tags)) { const pts = w.refs.map(loc).filter(Boolean); if (pts.some(inb) && !(k === 'shores' && pts[0][0] > -5700 && pts[0][0] < 4300 && pts[0][1] > -2350 && pts[0][1] < 10900)) { out.ways.push({ id: w.id, t: clean(w.tags), p: pts }); used.add(w.id); } }
  for (const r of rels) if (r.tags.type === 'multipolygon' && keep[k](r.tags)) { const rings = r.m.filter(m => m[0] === 1 && ways.has(m[1])).map(m => ({ role: m[2], p: ways.get(m[1]).refs.map(loc).filter(Boolean) })); if (rings.some(g => g.p.some(inb))) out.rels.push({ id: r.id, t: clean(r.tags), rings }); }
  const file = path.join(dir, k + '.json'); fs.writeFileSync(file + '.new', JSON.stringify(out)); fs.renameSync(file + '.new', file); console.log(k, out.nodes.length, out.ways.length, out.rels.length, (fs.statSync(file).size / 1e6).toFixed(1) + 'MB');
}
