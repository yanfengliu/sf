// The street sides of a house, the one it is entered from, and how high its floors lie. The generator (house.js) and the rooms inside (../interiors/) both ask here, so they always agree.
import { clamp } from './geo.js';
import { styleOf } from './style.js';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Height of the roof above the foot of the house at a point of its plan; flat(u, v): is it level there? The plan is cut into cells by lines at eu and ev, nu cells a row.
export function roofOf(r) {
  let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const [u, v] of r.ring) { b0 = Math.min(b0, u); b1 = Math.min(b1, v); b2 = Math.max(b2, u); b3 = Math.max(b3, v); }
  const eu = [b0 - 0.01, ...r.us, b2 + 0.01], ev = [b1 - 0.01, ...r.vs, b3 + 0.01], nu = eu.length - 1, cellAt = (u, v) => { let i = 0, j = 0; while (i < nu - 1 && u > eu[i + 1]) i++; while (j < ev.length - 2 && v > ev[j + 1]) j++; const c = r.cell[j * nu + i]; return c < 0 ? 0 : c; };
  return { box: [b0, b1, b2, b3], eu, ev, nu, at: (u, v) => { const m = r.roof[cellAt(u, v)]; return m.h ?? Math.min(...m.p.map(p => p[2] + p[0] * u + p[1] * v)); }, flat: (u, v) => r.roof[cellAt(u, v)].h !== undefined };
}

// faces: the street sides, each a run of m walls from wall i on; main: the one with the address, the garages and the entrance; back: where a house without any street side is entered, else -1.
// gf: height of the ground before the main face; gh: from there to the first full floor, whose height is G; nf floors of fh metres each; topFront: height of the roof behind the main face.
export function levelsOf(r, st = styleOf(r), roof = roofOf(r)) {
  const ring = r.ring, n = ring.length, P = i => ring[((i % n) + n) % n], gnd = i => r.g[((i % n) + n) % n], [b0, b1, b2, b3] = roof.box;
  const runs = []; { let i0 = 0; while (i0 < n && r.e[i0].k === 'f' && r.e[(i0 + n - 1) % n].k === 'f' && r.e[(i0 + n - 1) % n].st === r.e[i0].st) i0++; if (i0 === n) i0 = 0; for (let k = 0; k < n;) { const i = (i0 + k) % n, e = r.e[i]; if (e.k !== 'f') { k++; continue; } let m = 1; while (k + m < n && r.e[(i + m) % n].k === 'f' && r.e[(i + m) % n].st === e.st) m++; runs.push({ i, m, st: e.st }); k += m; } }
  // A long wrap-around run on one street name is split where it turns a corner.
  const faces = []; for (const w of runs) { let s = 0; const dir = q => Math.atan2(P(w.i + q + 1)[1] - P(w.i + q)[1], P(w.i + q + 1)[0] - P(w.i + q)[0]); for (let q = 1; q <= w.m; q++) { if (q === w.m) { faces.push({ ...w, i: (w.i + s) % n, m: w.m - s }); break; } const a = len(P(w.i + q), P(w.i + q + 1)), prev = len(P(w.i + q - 1), P(w.i + q)); if (a > 3.2 && (prev > 3.2 || q - s > 2)) { let L0 = 0, d0 = 0; for (let z = s; z < q; z++) { const l = len(P(w.i + z), P(w.i + z + 1)); if (l > L0) { L0 = l; d0 = dir(z); } } const t = Math.abs(Math.sin(dir(q) - d0)); if (t > 0.8 && L0 > 3.2) { faces.push({ ...w, i: (w.i + s) % n, m: q - s }); s = q; } } } }
  for (const f of faces) { f.L = 0; for (let q = 0; q < f.m; q++) f.L += len(P(f.i + q), P(f.i + q + 1)); f.gar = (r.gar || []).filter(q => ((q.e - f.i + n) % n) < f.m); f.score = f.gar.length * 3 + (f.st && r.st && f.st.startsWith(r.st) ? 4 : 0) + (r.e[f.i].d < 6 ? 1 : 0) + Math.min(f.L, 12) * 0.05 - (f.L < 3 ? 6 : 0); } faces.sort((a, b) => b.score - a.score);
  const main = faces[0]; let back = -1; if (!main) { let best = 1.9; r.e.forEach((e, i) => { const l = len(P(i), P(i + 1)) * (e.k === 'o' ? 1 : e.k === 'a' ? 0.7 : 0); if (l > best) { best = l; back = i; } }); }
  const gf = main ? (() => { let a = 0; for (let q = 0; q <= main.m; q++) a += gnd(main.i + q); return a / (main.m + 1); })() : Math.max(...r.g), hasGar = !!main?.gar.length, topFront = main ? (() => { const a = P(main.i), b = P(main.i + main.m), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [(b0 + b2) / 2, (b1 + b3) / 2], l = len(m, c) || 1; return roof.at(m[0] + (c[0] - m[0]) / l * 1.2, m[1] + (c[1] - m[1]) / l * 1.2); })() : r.h;
  const span = topFront - gf, gh = span < 4.6 ? (hasGar ? 2.45 : 0.15) : hasGar || st.kind === 'apartment' ? Math.min(st.gh, span * 0.5) : st.kind === 'edwardian' ? 1.15 : st.kind === 'marina' ? 0.75 : 0.25, G = gf + gh, nf = Math.max(1, Math.round((topFront - 0.25 - G) / st.fh)), fh = clamp((topFront - 0.25 - G) / nf, 2.45, 4.4);
  return { st, faces, main, back, gf, gh, G, nf, fh, topFront, hasGar };
}
