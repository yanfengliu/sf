// Where the windows, doors and garage doors of a house are. A stand-in until `buildings` offers openings(record) itself:
// it runs the house generator and reads them back out of the finished geometry, so what the inside gets is exactly what the outside shows, hand-made houses included.
import { build } from '../buildings/house.js';
import { MAT } from '../buildings/geo.js';
import { Kit } from '../buildings/kit.js';

// The wall lines of a house that was modelled by hand: its floors step back where the survey outline does not. -> [{ a, b, y0, y1 }], or null for a grown house.
export function wallsOf(r) {
  if (!r.o2?.traced) return null; const out = [], wall = Kit.prototype.wall; Kit.prototype.wall = function (a, b, y0, top, ...q) { out.push({ a, b, y0: this.y(y0), y1: this.y(Array.isArray(top) ? Math.min(...top.map(p => p[1])) : top) }); return wall.call(this, a, b, y0, top, ...q); };
  try { build(r, 1); } finally { Kit.prototype.wall = wall; } return out;
}

// -> [{ kind: 'window' | 'door' | 'garage' | 'shop', a, b, n, y0, y1, w, cover, seed }]: a and b are the two ends in the record's own axes, going from a to b with the inside on the left.
// n points out of the house, heights are as in the record (above r.y), cover is what hangs behind the glass today (0 nothing, 1 sheer, 2 drapes, 3 roller blind, 4 slats). Windows also have frame (kind of sash and its panes, as in buildings/parts.js) and col, the colour of the sash.
export function openings(r) {
  const g = build(r, 1), c = Math.cos(r.a), s = Math.sin(r.a), nv = g.pos.length / 3, out = [];
  for (let i = 0; i < nv; i++) {
    const q = i * 4, m = g.col[q + 3]; if (m !== MAT.GLASS && m !== MAT.DOOR && m !== MAT.GARAGE) continue; const nx = g.nor[q] / 127, ny = g.nor[q + 1] / 127, nz = g.nor[q + 2] / 127; if (Math.abs(ny) > 0.3) continue;
    const hw = g.uv[q + 2] / 256, hh = g.uv[q + 3] / 256; if (hw < 0.08 || hh < 0.08) continue; const x = g.pos[i * 3] - r.o[0], z = g.pos[i * 3 + 2] - r.o[1], y = g.pos[i * 3 + 1] - r.y, l = Math.hypot(nx, nz) || 1;
    const n = [(nx * c - nz * s) / l, (nx * s + nz * c) / l], t = [-n[1], n[0]], du = g.uv[q] / 256, dv = g.uv[q + 1] / 256, cu = x * c - z * s - t[0] * du, cv = x * s + z * c - t[1] * du, cy = y - dv; // t runs along the wall with the outside on the right
    let dup = false; for (let k = out.length - 1; k >= 0 && !dup; k--) { const o = out[k]; dup = o.m === m && Math.abs(o.cu - cu) < 0.1 && Math.abs(o.cv - cv) < 0.1 && Math.abs(o.cy - cy) < 0.1; } if (dup) continue;
    out.push({ m, cu, cv, cy, kind: m === MAT.GLASS ? 'window' : m === MAT.DOOR ? 'door' : 'garage', a: [cu - t[0] * hw, cv - t[1] * hw], b: [cu + t[0] * hw, cv + t[1] * hw], n, y0: cy - hh, y1: cy + hh, w: 2 * hw, seed: g.sd[q], cover: m === MAT.GLASS ? g.sd[q + 1] : 0, ...(m === MAT.GLASS ? { frame: g.sd[q + 3], col: [g.col[q], g.col[q + 1], g.col[q + 2]] } : {}) });
  }
  for (const o of out) { delete o.m; delete o.cu; delete o.cv; delete o.cy; } return out;
}
