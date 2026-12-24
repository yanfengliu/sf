// Reads an OpenStreetMap file (.osm.pbf) whole: places of nodes, tags, ways, relations. No package needed; the format is protocol buffers inside zlib blocks.
import fs from 'node:fs'; import zlib from 'node:zlib';
class R { constructor(b, s = 0, e = b.length) { this.b = b; this.p = s; this.e = e; }
  v() { let r = 0, s = 1, x; do { x = this.b[this.p++]; r += (x & 127) * s; s *= 128; } while (x & 128); return r; }
  z() { const n = this.v(); return n % 2 ? -(n + 1) / 2 : n / 2; }
  sub() { const n = this.v(), r = new R(this.b, this.p, this.p + n); this.p += n; return r; }
  skip(w) { if (w === 0) this.v(); else if (w === 1) this.p += 8; else if (w === 2) { const n = this.v(); this.p += n; } else this.p += 4; }
  *f() { while (this.p < this.e) { const t = this.v(); yield [Math.floor(t / 8), t & 7]; } }
  pk(z) { const s = this.sub(), o = []; while (s.p < s.e) o.push(z ? s.z() : s.v()); return o; }
  str() { const s = this.sub(); return s.b.toString('utf8', s.p, s.e); } }
// → { day, nodes: Map(id → [lon, lat]), tagged: [[id, tags]], ways: Map(id → { id, tags, refs }), rels: Map(id → { id, tags, m: [[type 0 node 1 way 2 relation, id, role]] }) }
export function readPbf(file) {
  const buf = fs.readFileSync(file), nodes = new Map(), tagged = [], ways = new Map(), rels = new Map(); let day = null;
  for (let p = 0; p < buf.length;) {
    const hl = buf.readUInt32BE(p); p += 4; const h = new R(buf, p, p + hl); p += hl; let type, size; for (const [f, w] of h.f()) { if (f === 1) type = h.str(); else if (f === 3) size = h.v(); else h.skip(w); }
    const b = new R(buf, p, p + size); p += size; let raw; for (const [f, w] of b.f()) { if (f === 3) { const s = b.sub(); raw = zlib.inflateSync(s.b.subarray(s.p, s.e)); } else if (f === 1) { const s = b.sub(); raw = s.b.subarray(s.p, s.e); } else b.skip(w); }
    if (type === 'OSMHeader') { const o = new R(raw); for (const [f, w] of o.f()) if (f === 32) day = new Date(o.v() * 1000).toISOString().slice(0, 10); else o.skip(w); continue; } if (type !== 'OSMData') continue;
    const pb = new R(raw), st = [], groups = []; let gran = 100, la0 = 0, lo0 = 0;
    for (const [f, w] of pb.f()) { if (f === 1) { const s = pb.sub(); for (const [ff, ww] of s.f()) { if (ff === 1) st.push(s.str()); else s.skip(ww); } } else if (f === 2) groups.push(pb.sub()); else if (f === 17) gran = pb.v(); else if (f === 19) la0 = pb.v(); else if (f === 20) lo0 = pb.v(); else pb.skip(w); }
    const tags = (ks, vs) => { const o = {}; for (let i = 0; i < ks.length; i++) o[st[ks[i]]] = st[vs[i]]; return o; };
    for (const g of groups) for (const [f, w] of g.f()) {
      if (f === 2) { const d = g.sub(); let ids, la, lo, kv = []; for (const [ff, ww] of d.f()) { if (ff === 1) ids = d.pk(1); else if (ff === 8) la = d.pk(1); else if (ff === 9) lo = d.pk(1); else if (ff === 10) kv = d.pk(0); else d.skip(ww); }
        let id = 0, a = 0, o = 0, k = 0; for (let i = 0; i < ids.length; i++) { id += ids[i]; a += la[i]; o += lo[i]; nodes.set(id, [(lo0 + gran * o) * 1e-9, (la0 + gran * a) * 1e-9]); if (kv.length) { let t = null; while (kv[k] !== 0 && k < kv.length) { (t ??= {})[st[kv[k]]] = st[kv[k + 1]]; k += 2; } k++; if (t) tagged.push([id, t]); } } }
      else if (f === 3) { const d = g.sub(); let id, ks = [], vs = [], rf = []; for (const [ff, ww] of d.f()) { if (ff === 1) id = d.v(); else if (ff === 2) ks = d.pk(0); else if (ff === 3) vs = d.pk(0); else if (ff === 8) rf = d.pk(1); else d.skip(ww); } let c = 0; ways.set(id, { id, tags: tags(ks, vs), refs: rf.map(x => c += x) }); }
      else if (f === 4) { const d = g.sub(); let id, ks = [], vs = [], ro = [], me = [], ty = []; for (const [ff, ww] of d.f()) { if (ff === 1) id = d.v(); else if (ff === 2) ks = d.pk(0); else if (ff === 3) vs = d.pk(0); else if (ff === 8) ro = d.pk(0); else if (ff === 9) me = d.pk(1); else if (ff === 10) ty = d.pk(0); else d.skip(ww); } let c = 0; rels.set(id, { id, tags: tags(ks, vs), m: me.map((x, i) => [ty[i], c += x, st[ro[i]]]) }); }
      else g.skip(w);
    }
  }
  return { day, nodes, tagged, ways, rels };
}
// The rings of an area made of several ways: pieces joined end to end, holes put into the outer ring they lie in. → [[outer, hole, ...], ...] as lists of node numbers, or [] if a piece is missing.
export function rings(rel, ways, inside) {
  const join = role => { const left = rel.m.filter(m => m[0] === 1 && (m[2] === role || role === 'outer' && (m[2] === '' || m[2] === 'outline'))).map(m => ways.get(m[1])?.refs).filter(r => r?.length > 1).map(r => [...r]), out = []; while (left.length) { let r = left.pop(); for (let go = true; go && r[0] !== r.at(-1);) { go = false; for (let i = 0; i < left.length; i++) { const q = left[i]; if (q[0] === r.at(-1)) r = r.concat(q.slice(1)); else if (q.at(-1) === r.at(-1)) r = r.concat(q.reverse().slice(1)); else continue; left.splice(i, 1); go = true; break; } } if (r[0] === r.at(-1) && r.length > 3) out.push(r); } return out; };
  const outer = join('outer').map(r => [r]); for (const h of join('inner')) { const o = outer.length === 1 ? outer[0] : outer.find(o => inside(o[0], h[0])); if (o) o.push(h); } return outer;
}
