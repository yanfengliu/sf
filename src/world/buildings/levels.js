// The street sides of a house, the one it is entered from, and how high its floors lie. The generator (house.js) and the rooms inside (../interiors/) both ask here, so they always agree.
import { clamp } from './geo.js';
import { styleOf } from './style.js';
import { LOBBY, shopFloor, trading } from './shops.js';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Height of the roof above the foot of the house at a point of its plan; flat(u, v): is it level there? The plan is cut into cells by lines at eu and ev, nu cells a row.
export function roofOf(r) {
  let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const [u, v] of r.ring) { b0 = Math.min(b0, u); b1 = Math.min(b1, v); b2 = Math.max(b2, u); b3 = Math.max(b3, v); }
  const eu = [b0 - 0.01, ...r.us, b2 + 0.01], ev = [b1 - 0.01, ...r.vs, b3 + 0.01], nu = eu.length - 1, cellAt = (u, v) => { let i = 0, j = 0; while (i < nu - 1 && u > eu[i + 1]) i++; while (j < ev.length - 2 && v > ev[j + 1]) j++; const c = r.cell[j * nu + i]; return c < 0 ? 0 : c; };
  return { box: [b0, b1, b2, b3], eu, ev, nu, at: (u, v) => { const m = r.roof[cellAt(u, v)]; return m.h ?? Math.min(...m.p.map(p => p[2] + p[0] * u + p[1] * v)); }, flat: (u, v) => r.roof[cellAt(u, v)].h !== undefined };
}

// Height of the roof along a wall from a to b, 12 cm inside it: [metres along, height, level there?]. A step between two levels is two points 4 mm apart.
export function roofLine(r, roof, a, b) {
  const L = len(a, b), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], A = [a[0] - t[1] * 0.12, a[1] + t[0] * 0.12], P = s => [A[0] + t[0] * s, A[1] + t[1] * s], cut = [0, L]; if (r.roof.length < 2 && r.roof[0].h !== undefined) return [[0, r.roof[0].h, true], [L, r.roof[0].h, true]];
  const add = s => { if (s > 0.03 && s < L - 0.03) cut.push(s); }; for (const k of [0, 1]) if (Math.abs(t[k]) > 1e-4) for (const c of k ? r.vs : r.us) add((c - A[k]) / t[k]); for (const { p } of r.roof) if (p) for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) { const x = p[i][0] - p[j][0], y = p[i][1] - p[j][1], d = x * t[0] + y * t[1]; if (Math.abs(d) > 1e-4) add(-(x * A[0] + y * A[1] + p[i][2] - p[j][2]) / d); }
  cut.sort((x, y) => x - y); const o = []; for (let i = 0; i + 1 < cut.length; i++) { const p = cut[i], q = cut[i + 1]; if (q - p < 0.02 && i + 2 < cut.length) { cut[i + 1] = p; continue; } const e = Math.min(0.01, (q - p) / 4), h0 = roof.at(...P(p + e)), h1 = roof.at(...P(q - e)), f = roof.flat(...P((p + q) / 2)), k = (h1 - h0) / Math.max(1e-6, q - p - 2 * e), y0 = h0 - k * e, y1 = h1 + k * e, w = o.at(-1), v = o.at(-2);
    if (!w) o.push([p, y0, f]); else if (Math.abs(w[1] - y0) > 0.03 || w[2] !== f) o.push([p + 0.004, y0, f]); else if (v && Math.abs((w[1] - v[1]) / Math.max(1e-6, w[0] - v[0]) - k) < 0.01) o.pop(); o.push([q, y1, f]); } return o;
}

// How high the body of a house is: its highest level that covers at least an eighth of the plan, a pitched one at half its rise.
export function bodyOf(r, roof = roofOf(r)) {
  const { eu, ev, nu } = roof, a = r.roof.map(() => 0), y = r.roof.map(k => k.h ?? 0); let all = 0; for (let j = 0; j < ev.length - 1; j++) for (let i = 0; i < nu; i++) { const k = Math.max(0, r.cell[j * nu + i]), w = (eu[i + 1] - eu[i]) * (ev[j + 1] - ev[j]), p = r.roof[k].p; a[k] += w; all += w; if (p) { let s = 0; for (const [e, f] of [[0.03, 0.03], [0.97, 0.03], [0.03, 0.97], [0.97, 0.97], [0.5, 0.5]]) s += Math.min(...p.map(q => q[2] + q[0] * (eu[i] + (eu[i + 1] - eu[i]) * e) + q[1] * (ev[j] + (ev[j + 1] - ev[j]) * f))) / 5; y[k] = Math.max(y[k], s); } }
  const good = y.filter((v, k) => a[k] > all * 0.12); return Math.max(...(good.length ? good : y)); }

// The walls between two levels of a roof: [{ p, q, L, parts: [[s0, s1, top0, top1, low0, low1, level on top?]] }], each facing the lower side, which is on the right going from p to q.
export function stepsOf(r, roof = roofOf(r)) {
  const { eu, ev, nu } = roof, out = []; if (r.roof.length < 2) return out; const H = (k, u, v) => r.roof[k].h ?? Math.min(...r.roof[k].p.map(p => p[2] + p[0] * u + p[1] * v)), rings = [r.ring, ...(r.holes ?? [])];
  for (const axis of [0, 1]) (axis ? r.vs : r.us).forEach((c, z) => {
    const cross = []; for (const R0 of rings) for (let i = 0; i < R0.length; i++) { const a = R0[i], b = R0[(i + 1) % R0.length], p = axis ? a[1] : a[0], q = axis ? b[1] : b[0]; if ((p < c) !== (q < c)) cross.push((axis ? a[0] : a[1]) + ((axis ? b[0] : b[1]) - (axis ? a[0] : a[1])) * (c - p) / (q - p)); } cross.sort((a, b) => a - b); const at = w => axis ? [w, c] : [c, w], E = axis ? eu : ev;
    for (let g = 0; g + 1 < cross.length; g += 2) for (let m = 0; m + 1 < E.length; m++) { const lo = Math.max(cross[g], E[m]), hi = Math.min(cross[g + 1], E[m + 1]); if (hi - lo < 0.1) continue; const cell = s => Math.max(0, r.cell[axis ? (z + s) * nu + m : m * nu + z + s]), A = cell(0), B = cell(1); if (A === B) continue; // A: towards smaller numbers
      const W = [lo, hi]; for (const k of [A, B]) for (const p of r.roof[k].p ?? []) for (const q of r.roof[k].p) { const d = axis ? p[0] - q[0] : p[1] - q[1], e = (axis ? p[1] - q[1] : p[0] - q[0]) * c + p[2] - q[2]; if (Math.abs(d) > 1e-4) { const w = -e / d; if (w > lo + 0.02 && w < hi - 0.02) W.push(w); } } W.sort((a, b) => a - b);
      let run = null; const end = () => { if (!run) return; const { a, b, side, parts } = run, turn = axis ? side > 0 : side < 0, L = b - a, P = at(turn ? b : a), Q = at(turn ? a : b); out.push({ p: P, q: Q, L, parts: (turn ? parts.map(([s, e, t0, t1, l0, l1, f]) => [L - e, L - s, t1, t0, l1, l0, f]).reverse() : parts) }); run = null; }; // side: 1 where the higher part lies towards smaller numbers
      const piece = (a, b, a0, a1, b0, b1) => { const side = a0 + a1 > b0 + b1 ? 1 : -1; if (Math.max(Math.abs(a0 - b0), Math.abs(a1 - b1)) < 0.07) { end(); return; } if (run && run.side !== side) end(); run ??= { a, side, parts: [] }; run.b = b; const top = side > 0 ? A : B; run.parts.push(side > 0 ? [a - run.a, b - run.a, a0, a1, b0, b1, r.roof[top].h !== undefined] : [a - run.a, b - run.a, b0, b1, a0, a1, r.roof[top].h !== undefined]); };
      for (let i = 0; i + 1 < W.length; i++) { const a = W[i], b = W[i + 1]; if (b - a < 0.02) continue; const [a0, a1, b0, b1] = [H(A, ...at(a + 1e-3)), H(A, ...at(b - 1e-3)), H(B, ...at(a + 1e-3)), H(B, ...at(b - 1e-3))], d0 = a0 - b0, d1 = a1 - b1; if (d0 * d1 < -1e-3) { const t = d0 / (d0 - d1), m = a + (b - a) * t, h = a0 + (a1 - a0) * t; piece(a, m, a0, h, b0, h); piece(m, b, h, a1, h, b1); } else piece(a, b, a0, a1, b0, b1); } end(); }
  }); return out;
}

// The street sides of a plan, each a run of m walls from wall i on, L metres long. e: { k: 'f' for a wall on the street, st: which street } per wall. The bake of the shops counts with the same sides.
export function sidesOf(ring, e) {
  const n = ring.length, P = i => ring[((i % n) + n) % n], runs = []; { let i0 = 0; while (i0 < n && e[i0].k === 'f' && e[(i0 + n - 1) % n].k === 'f' && e[(i0 + n - 1) % n].st === e[i0].st) i0++; if (i0 === n) i0 = 0; for (let k = 0; k < n;) { const i = (i0 + k) % n, w = e[i]; if (w.k !== 'f') { k++; continue; } let m = 1; while (k + m < n && e[(i + m) % n].k === 'f' && e[(i + m) % n].st === w.st) m++; runs.push({ i, m, st: w.st }); k += m; } }
  // A long wrap-around run on one street name is split where it turns a corner.
  const faces = []; for (const w of runs) { let s = 0; const dir = q => Math.atan2(P(w.i + q + 1)[1] - P(w.i + q)[1], P(w.i + q + 1)[0] - P(w.i + q)[0]); for (let q = 1; q <= w.m; q++) { if (q === w.m) { faces.push({ ...w, i: (w.i + s) % n, m: w.m - s }); break; } const a = len(P(w.i + q), P(w.i + q + 1)), prev = len(P(w.i + q - 1), P(w.i + q)); if (a > 3.2 && (prev > 3.2 || q - s > 2)) { let L0 = 0, d0 = 0; for (let z = s; z < q; z++) { const l = len(P(w.i + z), P(w.i + z + 1)); if (l > L0) { L0 = l; d0 = dir(z); } } const t = Math.abs(Math.sin(dir(q) - d0)); if (t > 0.8 && L0 > 3.2) { faces.push({ ...w, i: (w.i + s) % n, m: q - s }); s = q; } } } }
  for (const f of faces) { f.L = 0; for (let q = 0; q < f.m; q++) f.L += len(P(f.i + q), P(f.i + q + 1)); } return faces;
}

// The same sides, the one with the address first; f.gar: its garages, f.sells: does it have shop windows (known shops, or without any the main side; an office lobby looks on every street).
export function facesOf(r) {
  const n = r.ring.length, faces = sidesOf(r.ring, r.e), on = (f, q) => ((q.e - f.i + n) % n) < f.m; for (const f of faces) { f.gar = (r.gar || []).filter(q => on(f, q)); f.shops = r.shops ? r.shops.filter(q => on(f, q)) : []; f.score = f.gar.length * 3 + (f.st && r.st && f.st.startsWith(r.st) ? 4 : 0) + (r.e[f.i].d < 6 ? 1 : 0) + Math.min(f.L, 12) * 0.05 - (f.L < 3 ? 6 : 0) + f.shops.length * 4; } faces.sort((a, b) => b.score - a.score);
  const t = trading(r); faces.forEach((f, i) => { if (r.shops) f.shops.push(...r.shops.filter(q => q.e === undefined && (q.side ?? 0) === i)); }); const any = faces.some(f => f.shops.length); faces.forEach((f, i) => { f.sells = t === LOBBY ? f.L > 4 : !!t && (any ? f.shops.length > 0 : i === 0); }); return faces;
}

// From the ground to the first full floor. span: from the ground to the roof. The light version of the city (../town/massing.js) asks here as well.
export const groundFloor = (r, st, span, hasGar) => trading(r) ? shopFloor(r, st, span) || 0.15 : span < 4.6 ? (hasGar ? 2.45 : 0.15) : hasGar || st.kind === 'apartment' ? Math.min(st.gh, span * 0.5) : st.kind === 'edwardian' ? 1.15 : st.kind === 'marina' ? 0.75 : 0.25;

// shopTop: how high the shop windows with their signs may reach, 0 without shops. faces: the street sides, each a run of m walls from wall i on; main: the one with the address, the garages and the entrance; back: where a house without any street side is entered, else -1.
// gf: height of the ground before the main face; gh: from there to the first full floor, whose height is G; nf floors of fh metres each; topFront: height of the roof behind the main face.
export function levelsOf(r, st = styleOf(r), roof = roofOf(r)) {
  const ring = r.ring, n = ring.length, P = i => ring[((i % n) + n) % n], gnd = i => r.g[((i % n) + n) % n], [b0, b1, b2, b3] = roof.box;
  const faces = facesOf(r);
  const main = faces[0]; let back = -1; if (!main) { let best = 1.9; r.e.forEach((e, i) => { const l = len(P(i), P(i + 1)) * (e.k === 'o' ? 1 : e.k === 'a' ? 0.7 : 0); if (l > best) { best = l; back = i; } }); }
  const gf = main ? (() => { let a = 0; for (let q = 0; q <= main.m; q++) a += gnd(main.i + q); return a / (main.m + 1); })() : Math.max(...r.g), hasGar = !!main?.gar.length, topFront = main ? (() => { const a = P(main.i), b = P(main.i + main.m), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [(b0 + b2) / 2, (b1 + b3) / 2], l = len(m, c) || 1; return r.eave ?? roof.at(m[0] + (c[0] - m[0]) / l * 1.2, m[1] + (c[1] - m[1]) / l * 1.2); })() : r.h; // eave: under a pitched front the storeys end there
  const span = topFront - gf, gh = groundFloor(r, st, span, hasGar), G = gf + gh, hall = trading(r) && gh < 1, nf = hall ? 1 : Math.max(1, Math.round((topFront - 0.25 - G) / st.fh)), fh = clamp((topFront - 0.25 - G) / nf, 2.45, hall ? 5.2 : 4.4); // hall: a single floor, all of it shop
  return { st, faces, main, back, gf, gh, G, nf, fh, topFront, hasGar, shopTop: !trading(r) ? 0 : hall ? Math.min(topFront + 0.1, gf + 5.4) : G };
}
