// The lots of the detailed sheet. Its streets, walks, stairs and beds were made by hand (streets.bin) and stay as they are. What lies between its houses is drawn once more, a hair higher, by the shader of the grown sheets, with the looks, fences and courts of its yard.bin.
import { GROUND as M } from '../heights.js';
import { PLACE } from './facts.js';
import { Out, tiles } from './grow.js'; import { Lay } from './lay.js'; import { lots } from './lots.js';
const LIFT = 0.003;

// items: the tiles of streets.bin. y: yard.bin. -> the same as grow() gives for a sheet: tiles of triangles, and what Lay needs for asking heights.
export function lotsOf(items, y, box) {
  let nv = 0, ni = 0; const known = (x, z) => { const i = Math.floor((x - box[0]) / (box[2] - box[0]) * y.W), k = Math.floor((z - box[1]) / (box[3] - box[1]) * y.H); return i >= 0 && k >= 0 && i < y.W && k < y.H && y.id[k * y.W + i] > 0; }, parts = [];
  for (const it of items) {
    const P = it.data.position.array, T = it.data.aT.array, I = it.data.index.array, list = [], as = new Int32Array(P.length / 3).fill(-1), from = []; let n = 0;
    for (let q = 0; q < I.length; q += 3) { const a = I[q], b = I[q + 1], c = I[q + 2]; if (T[a * 4] !== M.LOT || !known((P[a * 3] + P[b * 3] + P[c * 3]) / 3, (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3)) continue; for (const v of [a, b, c]) { if (as[v] < 0) { as[v] = n++; from.push(v); } list.push(as[v]); } }
    if (list.length) { parts.push([it, from, list, nv]); nv += n; ni += list.length; }
  }
  const O = Object.assign(new Out(nv + 20000), { n: nv, i: ni }); let f = 0;
  for (const [it, from, list, at] of parts) { const { position: p, normal: n, aG: g, aT: t } = it.data; from.forEach((v, k) => { const o = at + k; for (let e = 0; e < 3; e++) { O.P[o * 3 + e] = p.array[v * 3 + e] + (e === 1 ? LIFT : 0); O.N[o * 4 + e] = n.array[v * 4 + e]; } for (let e = 0; e < 4; e++) O.G[o * 4 + e] = g.array[v * 4 + e]; O.T[o * 4] = M.LOT; O.T[o * 4 + 2] = 128; }); for (const v of list) O.I[f++] = v + at; }
  const lay = new Lay(O.P.slice(0, nv * 3), O.I.slice(0, ni), new Uint8Array(ni / 3).fill(PLACE.LOT), box); lots(y, { O, lay, box, PLACE }); return { ...tiles(O, box), lay };
}
