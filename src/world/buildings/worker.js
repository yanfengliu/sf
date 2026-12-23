import { build } from './house.js';
import { merge } from './merge.js';
// Builds house geometry off the main thread. { all } fills the light version of every record at once; { i, lod } makes one house.
let recs = [];
onmessage = ({ data }) => {
  if (data.recs) recs = data.recs;
  if (data.all !== undefined) { const m = merge(recs, data.all); postMessage({ all: m }, Object.values(m).filter(a => a.buffer).map(a => a.buffer)); }
  if (data.i !== undefined) { const g = build(recs[data.i], data.lod); postMessage({ i: data.i, lod: data.lod, g }, [g.pos.buffer, g.nor.buffer, g.col.buffer, g.uv.buffer, g.sd.buffer, g.idx.buffer]); }
};
