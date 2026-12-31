import { Geo } from './geo.js';
import { build } from './house.js';
// The geometry of many houses in one set of arrays, with the index range (start, count) and the first vertex (at) of each.
// trouble(record, error): told about a house that cannot be built, which then has no triangles; without it the error goes on.
const NOTHING = { pos: [], nor: [], col: [], uv: [], sd: [], idx: [] };
export function merge(list, lod, trouble = null) {
  // The far houses are built one at a time. finish() copies only the used portion,
  // so the next house can write over these same six arrays, even after a failed build.
  const room = lod === 2 && list.length > 1 ? new Geo(true) : null;
  const parts = list.map(r => { try { return build(r, lod, null, room); } catch (e) { if (!trouble) throw e; trouble(r, e); return NOTHING; } }); let v = 0, n = 0; for (const p of parts) { v += p.pos.length / 3; n += p.idx.length; }
  const o = { pos: new Float32Array(v * 3), nor: new Int8Array(v * 4), col: new Uint8Array(v * 4), uv: new Int16Array(v * 4), sd: new Uint8Array(v * 4), idx: new Uint32Array(n), start: new Uint32Array(list.length), count: new Uint32Array(list.length), at: new Uint32Array(list.length) }; v = n = 0;
  parts.forEach((p, k) => { o.pos.set(p.pos, v * 3); o.nor.set(p.nor, v * 4); o.col.set(p.col, v * 4); o.uv.set(p.uv, v * 4); o.sd.set(p.sd, v * 4); for (let i = 0; i < p.idx.length; i++) o.idx[n + i] = p.idx[i] + v; o.start[k] = n; o.at[k] = v; o.count[k] = p.idx.length; v += p.pos.length / 3; n += p.idx.length; }); return o;
}
