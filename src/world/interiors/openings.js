// Where the windows, doors and garage doors of a house are, and how high its floors lie. A stand-in until `buildings` offers openings(record) itself:
// it runs the house generator and reads them back out of the finished geometry, so what the inside gets is exactly what the outside shows, hand-made houses included.
import { build } from '../buildings/house.js';
import { MAT } from '../buildings/geo.js';
import { Kit } from '../buildings/kit.js';
import { styleOf } from '../buildings/style.js';

const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// The street side the house is entered from and the height of its floors, by the same reckoning as buildings/house.js.
export function levelsOf(r) {
  const ring = r.ring, n = ring.length, P = i => ring[((i % n) + n) % n], gnd = i => r.g[((i % n) + n) % n], st = styleOf(r); let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const [u, v] of ring) { b0 = Math.min(b0, u); b1 = Math.min(b1, v); b2 = Math.max(b2, u); b3 = Math.max(b3, v); }
  const runs = []; { let i0 = 0; while (i0 < n && r.e[i0].k === 'f' && r.e[(i0 + n - 1) % n].k === 'f' && r.e[(i0 + n - 1) % n].st === r.e[i0].st) i0++; if (i0 === n) i0 = 0; for (let k = 0; k < n;) { const i = (i0 + k) % n, e = r.e[i]; if (e.k !== 'f') { k++; continue; } let m = 1; while (k + m < n && r.e[(i + m) % n].k === 'f' && r.e[(i + m) % n].st === e.st) m++; runs.push({ i, m, st: e.st }); k += m; } }
  const faces = []; for (const w of runs) { let s = 0; const dir = q => Math.atan2(P(w.i + q + 1)[1] - P(w.i + q)[1], P(w.i + q + 1)[0] - P(w.i + q)[0]); for (let q = 1; q <= w.m; q++) { if (q === w.m) { faces.push({ ...w, i: (w.i + s) % n, m: w.m - s }); break; } const a = len(P(w.i + q), P(w.i + q + 1)), prev = len(P(w.i + q - 1), P(w.i + q)); if (a > 3.2 && (prev > 3.2 || q - s > 2)) { let L0 = 0, d0 = 0; for (let z = s; z < q; z++) { const l = len(P(w.i + z), P(w.i + z + 1)); if (l > L0) { L0 = l; d0 = dir(z); } } const t = Math.abs(Math.sin(dir(q) - d0)); if (t > 0.8 && L0 > 3.2) { faces.push({ ...w, i: (w.i + s) % n, m: q - s }); s = q; } } } }
  for (const f of faces) { f.L = 0; for (let q = 0; q < f.m; q++) f.L += len(P(f.i + q), P(f.i + q + 1)); f.gar = (r.gar || []).filter(q => ((q.e - f.i + n) % n) < f.m); f.score = f.gar.length * 3 + (f.st && r.st && f.st.startsWith(r.st) ? 4 : 0) + (r.e[f.i].d < 6 ? 1 : 0) + Math.min(f.L, 12) * 0.05 - (f.L < 3 ? 6 : 0); } faces.sort((a, b) => b.score - a.score);
  const main = faces[0], roof = roofOf(r), gf = main ? (() => { let a = 0; for (let q = 0; q <= main.m; q++) a += gnd(main.i + q); return a / (main.m + 1); })() : Math.max(...r.g), hasGar = !!main?.gar.length;
  const topFront = main ? (() => { const a = P(main.i), b = P(main.i + main.m), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [(b0 + b2) / 2, (b1 + b3) / 2], l = len(m, c) || 1; return roof(m[0] + (c[0] - m[0]) / l * 1.2, m[1] + (c[1] - m[1]) / l * 1.2); })() : r.h;
  const span = topFront - gf, gh = span < 4.6 ? (hasGar ? 2.45 : 0.15) : hasGar || st.kind === 'apartment' ? Math.min(st.gh, span * 0.5) : st.kind === 'edwardian' ? 1.15 : st.kind === 'marina' ? 0.75 : 0.25, G = gf + gh, nf = Math.max(1, Math.round((topFront - 0.25 - G) / st.fh)), fh = clamp((topFront - 0.25 - G) / nf, 2.45, 4.4);
  return { st, main, faces, gf, gh, G, nf, fh, topFront, hasGar };
}
// Height of the roof at a point of the plan.
export function roofOf(r) {
  let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const [u, v] of r.ring) { b0 = Math.min(b0, u); b1 = Math.min(b1, v); b2 = Math.max(b2, u); b3 = Math.max(b3, v); }
  const eu = [b0 - 0.01, ...r.us, b2 + 0.01], ev = [b1 - 0.01, ...r.vs, b3 + 0.01], nu = eu.length - 1;
  return (u, v) => { let i = 0, j = 0; while (i < nu - 1 && u > eu[i + 1]) i++; while (j < ev.length - 2 && v > ev[j + 1]) j++; const c = r.cell[j * nu + i], m = r.roof[c < 0 ? 0 : c]; return m.h ?? Math.min(...m.p.map(p => p[2] + p[0] * u + p[1] * v)); };
}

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
