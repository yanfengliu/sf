// The street sides of a house, the one it is entered from, and how high its floors lie. The generator (house.js) and the rooms inside (../interiors/) both ask here, so they always agree.
import { clamp, inPoly, rng } from './geo.js';
import { styleOf } from './style.js';
import { LOBBY, shopFloor, trading } from './shops.js';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Height of the roof above the foot of the house at a point of its plan; flat(u, v): is it level there? The plan is cut into cells by lines at eu and ev, nu cells a row.
export function roofOf(r) {
  let b0 = 1e9, b1 = 1e9, b2 = -1e9, b3 = -1e9; for (const [u, v] of r.ring) { b0 = Math.min(b0, u); b1 = Math.min(b1, v); b2 = Math.max(b2, u); b3 = Math.max(b3, v); }
  const eu = [b0 - 0.01, ...r.us, b2 + 0.01], ev = [b1 - 0.01, ...r.vs, b3 + 0.01], nu = eu.length - 1, cellAt = (u, v) => { let i = 0, j = 0; while (i < nu - 1 && u > eu[i + 1]) i++; while (j < ev.length - 2 && v > ev[j + 1]) j++; const c = r.cell[j * nu + i]; return c < 0 ? 0 : c; };
  const at = (u, v) => { const m = r.roof[cellAt(u, v)]; return m.h ?? Math.min(...m.p.map(p => p[2] + p[0] * u + p[1] * v)); };
  // Recovering height from a parapet must not create new window rows
  // or change the floor count and move a street door.
  const eaves = r.o2?.tops?.clearance ? (u, v) => r.roof[cellAt(u, v)].eave ?? at(u, v) : at;
  return { box: [b0, b1, b2, b3], eu, ev, nu, at, eaves, flat: (u, v) => r.roof[cellAt(u, v)].h !== undefined };
}

// Cuts light wells and low corners into the roof of a record: [middle u, v, size along u, v, height of the floor] each. The new parts of the roof carry well: 1 for a shaft with walls all round it, 2 for a corner that is open to one side.
export const shaft = (r, [u, v, w, d, , open]) => !open && Math.min(w, d) < 4.5 && [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([i, j]) => inPoly(r.ring, u + i * (w / 2 + 0.04), v + j * (d / 2 + 0.04)));
// What the scan leaves between a well and a wall of the house less than a metre away is the wall to the neighbour, and that is no higher than his house: it is cut down to it. Where nobody stands there, or his roof lies below the floor of the well, the well is open to that side. roof: the one without wells; -> the wells for sink, with a sixth word 1 for those one can look into from the side, and the walls that were cut down as entries of their own.
export function reached(r, roof, wells) {
  const n = r.ring.length, out = [];
  for (const w of wells) {
    const b = [w[0] - w[2] / 2, w[1] - w[3] / 2, w[0] + w[2] / 2, w[1] + w[3] / 2], cut = []; let open = 0;
    for (const k of [0, 1]) for (const s of [-1, 1]) {
      const c = b[s < 0 ? k : k + 2]; let far = 0, nb = 0, all = true;
      for (const f of [0.1, 0.5, 0.9]) {
        const m = b[1 - k] + (b[3 - k] - b[1 - k]) * f; let t = 0.95, e = -1;
        for (let i = 0; i < n; i++) { const p = r.ring[i], q = r.ring[(i + 1) % n]; if (p[1 - k] > m === q[1 - k] > m) continue; const d = (p[k] + (q[k] - p[k]) * (m - p[1 - k]) / (q[1 - k] - p[1 - k]) - c) * s; if (d > -0.02 && d < t) { t = d; e = i; } }
        if (e < 0) { all = false; break; } far = Math.max(far, t); const x = r.e[e]; nb = Math.max(nb, x.k === 'p' ? x.nb ?? 99 : x.k === 'f' ? 99 : 0);
      }
      if (!all || far < 0.04) continue; const m = (b[1 - k] + b[3 - k]) / 2, a = c + s * far / 2, own = k ? roof.at(m, a) : roof.at(a, m); if (nb > own - 0.8) continue;
      if (own - Math.max(nb, w[4]) > 1.2) open = 1; if (nb > w[4] + 1) cut.push([k, c, s, far + 0.05, nb]); else b[s < 0 ? k : k + 2] = c + s * (far + 0.05);
    }
    out.push([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[2] - b[0], b[3] - b[1], w[4], open]);
    for (const [k, c, s, d, h] of cut) { const a = c + s * d / 2, m = (b[1 - k] + b[3 - k]) / 2, l = b[3 - k] - b[1 - k]; out.push(k ? [m, a, l, d, h, 1] : [a, m, d, l, h, 1]); }
  }
  return out;
}
export function sink(r, wells) {
  const [b0, b1, b2, b3] = roofOf(r).box, lines = (old, k, lo, hi) => { const l = old.slice(); for (const w of wells) for (const s of [-1, 1]) { const c = w[k] + s * w[k + 2] / 2; if (c > lo + 0.12 && c < hi - 0.12 && !l.some(q => Math.abs(q - c) < 0.12)) l.push(c); } return l.sort((a, b) => a - b); };
  const us = lines(r.us, 0, b0, b2), vs = lines(r.vs, 1, b1, b3), eu = [b0, ...us, b2], ev = [b1, ...vs, b3], cell = [], find = (l, c) => { let i = 0; while (i < l.length && c > l[i]) i++; return i; }, nu = r.us.length + 1;
  for (let j = 0; j + 1 < ev.length; j++) for (let i = 0; i + 1 < eu.length; i++) { const u = (eu[i] + eu[i + 1]) / 2, v = (ev[j] + ev[j + 1]) / 2, k = wells.findIndex(w => Math.abs(u - w[0]) < w[2] / 2 && Math.abs(v - w[1]) < w[3] / 2); cell.push(k < 0 ? r.cell[find(r.vs, v) * nu + find(r.us, u)] : r.roof.length + k); }
  Object.assign(r, { us, vs, cell, roof: [...r.roof, ...wells.map(w => ({ h: w[4], well: shaft(r, w) ? 1 : 2 }))] }); finless(r);
}

// A strip of roof less than 0.75 m broad that stands more than a metre above both its sides is no part of a house but a leftover of the fit, between two cuts or beside a light well: it takes the roof of its higher neighbour. Strips along the edge of the plan stay, there a wall may stand.
export function finless(r) {
  const { eu, ev, nu } = roofOf(r), h = (c, u, v) => { const m = r.roof[Math.max(0, c)]; return m.h ?? Math.min(...m.p.map(p => p[2] + p[0] * u + p[1] * v)); }; let cell = null;
  for (const k of [0, 1]) { const E = k ? ev : eu, O = k ? eu : ev, n = E.length - 1; for (let i = 1; i + 1 < n; i++) for (let e = i; e + 1 < n && e < i + 3 && E[e + 1] - E[i] < 0.75; e++) for (let j = 0; j + 1 < O.length; j++) {
    const o = (O[j] + O[j + 1]) / 2, P = s => k ? [o, s] : [s, o], C = q => k ? q * nu + j : j * nu + q, now = q => (cell ?? r.cell)[C(q)], pa = P(E[i] - 0.05), pb = P(E[e + 1] + 0.05); if (!inPoly(r.ring, ...pa) || !inPoly(r.ring, ...pb)) continue;
    const a = h(now(i - 1), ...pa), b = h(now(e + 1), ...pb); let low = 1e9; for (let q = i; q <= e; q++) low = Math.min(low, h(now(q), ...P((E[q] + E[q + 1]) / 2))); if (low < Math.max(a, b) + 1) continue; cell ??= r.cell.slice(); for (let q = i; q <= e; q++) cell[C(q)] = now(a > b ? i - 1 : e + 1); } }
  if (cell) r.cell = cell;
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

// The walls between two levels of a roof: [{ p, q, L, parts: [[s0, s1, top0, top1, low0, low1, level on top?, part of the roof at their foot]] }], each facing the lower side, which is on the right going from p to q.
export function stepsOf(r, roof = roofOf(r)) {
  const { eu, ev, nu } = roof, out = []; if (r.roof.length < 2) return out; const H = (k, u, v) => r.roof[k].h ?? Math.min(...r.roof[k].p.map(p => p[2] + p[0] * u + p[1] * v)), rings = [r.ring, ...(r.holes ?? [])];
  for (const axis of [0, 1]) (axis ? r.vs : r.us).forEach((c, z) => {
    const cross = []; for (const R0 of rings) for (let i = 0; i < R0.length; i++) { const a = R0[i], b = R0[(i + 1) % R0.length], p = axis ? a[1] : a[0], q = axis ? b[1] : b[0]; if ((p < c) !== (q < c)) cross.push((axis ? a[0] : a[1]) + ((axis ? b[0] : b[1]) - (axis ? a[0] : a[1])) * (c - p) / (q - p)); } cross.sort((a, b) => a - b); const at = w => axis ? [w, c] : [c, w], E = axis ? eu : ev;
    for (let g = 0; g + 1 < cross.length; g += 2) for (let m = 0; m + 1 < E.length; m++) { const lo = Math.max(cross[g], E[m]), hi = Math.min(cross[g + 1], E[m + 1]); if (hi - lo < 0.1) continue; const cell = s => Math.max(0, r.cell[axis ? (z + s) * nu + m : m * nu + z + s]), A = cell(0), B = cell(1); if (A === B) continue; // A: towards smaller numbers
      const W = [lo, hi]; for (const k of [A, B]) for (const p of r.roof[k].p ?? []) for (const q of r.roof[k].p) { const d = axis ? p[0] - q[0] : p[1] - q[1], e = (axis ? p[1] - q[1] : p[0] - q[0]) * c + p[2] - q[2]; if (Math.abs(d) > 1e-4) { const w = -e / d; if (w > lo + 0.02 && w < hi - 0.02) W.push(w); } } W.sort((a, b) => a - b);
      let run = null; const end = () => { if (!run) return; const { a, b, side, parts } = run, turn = axis ? side > 0 : side < 0, L = b - a, P = at(turn ? b : a), Q = at(turn ? a : b); out.push({ p: P, q: Q, L, parts: (turn ? parts.map(([s, e, t0, t1, l0, l1, f, k]) => [L - e, L - s, t1, t0, l1, l0, f, k]).reverse() : parts) }); run = null; }; // side: 1 where the higher part lies towards smaller numbers
      const piece = (a, b, a0, a1, b0, b1) => { const side = a0 + a1 > b0 + b1 ? 1 : -1; if (Math.max(Math.abs(a0 - b0), Math.abs(a1 - b1)) < 0.07) { end(); return; } if (run && run.side !== side) end(); run ??= { a, side, parts: [] }; run.b = b; const top = side > 0 ? A : B; run.parts.push(side > 0 ? [a - run.a, b - run.a, a0, a1, b0, b1, r.roof[top].h !== undefined, B] : [a - run.a, b - run.a, b0, b1, a0, a1, r.roof[top].h !== undefined, A]); };
      for (let i = 0; i + 1 < W.length; i++) { const a = W[i], b = W[i + 1]; if (b - a < 0.02) continue; const [a0, a1, b0, b1] = [H(A, ...at(a + 1e-3)), H(A, ...at(b - 1e-3)), H(B, ...at(a + 1e-3)), H(B, ...at(b - 1e-3))], d0 = a0 - b0, d1 = a1 - b1; if (d0 * d1 < -1e-3) { const t = d0 / (d0 - d1), m = a + (b - a) * t, h = a0 + (a1 - a0) * t; piece(a, m, a0, h, b0, h); piece(m, b, h, a1, h, b1); } else piece(a, b, a0, a1, b0, b1); } end(); }
  }); return out;
}

// Is wall i the cut-off corner of a house: short, and the outline turns outwards at both of its ends?
export function cutOff(ring, i) { const n = ring.length, D = k => { const a = ring[((k % n) + n) % n], b = ring[(((k + 1) % n) + n) % n], l = len(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; }, p = D(i - 1), c = D(i), q = D(i + 1), turn = (a, b) => a[0] * b[1] - a[1] * b[0]; return c[2] <= 3.4 && p[2] > c[2] * 0.8 && q[2] > c[2] * 0.8 && turn(p, c) > 0.3 && turn(c, q) > 0.3; }

// The street sides of a plan, each a run of m walls from wall i on, L metres long. e: { k: 'f' for a wall on the street, st: which street } per wall. The bake of the shops counts with the same sides.
export function sidesOf(ring, e) {
  const n = ring.length, P = i => ring[((i % n) + n) % n], runs = []; { let i0 = 0; while (i0 < n && e[i0].k === 'f' && e[(i0 + n - 1) % n].k === 'f' && e[(i0 + n - 1) % n].st === e[i0].st) i0++; if (i0 === n) i0 = 0; for (let k = 0; k < n;) { const i = (i0 + k) % n, w = e[i]; if (w.k !== 'f') { k++; continue; } let m = 1; while (k + m < n && e[(i + m) % n].k === 'f' && e[(i + m) % n].st === w.st) m++; runs.push({ i, m, st: w.st }); k += m; } }
  // A long wrap-around run on one street name is split where it turns a corner.
  const faces = []; for (const w of runs) { let s = 0; const dir = q => Math.atan2(P(w.i + q + 1)[1] - P(w.i + q)[1], P(w.i + q + 1)[0] - P(w.i + q)[0]); for (let q = 1; q <= w.m; q++) { if (q === w.m) { faces.push({ ...w, i: (w.i + s) % n, m: w.m - s }); break; } const a = len(P(w.i + q), P(w.i + q + 1)), prev = len(P(w.i + q - 1), P(w.i + q)); if (a > 3.2 && (prev > 3.2 || q - s > 2 || q - s === 2 && cutOff(ring, w.i + q - 1))) { let L0 = 0, d0 = 0; for (let z = s; z < q; z++) { const l = len(P(w.i + z), P(w.i + z + 1)); if (l > L0) { L0 = l; d0 = dir(z); } } const t = Math.abs(Math.sin(dir(q) - d0)); if (t > 0.8 && L0 > 3.2) { faces.push({ ...w, i: (w.i + s) % n, m: q - s }); s = q; } } } }
  for (const f of faces) { f.L = 0; for (let q = 0; q < f.m; q++) f.L += len(P(f.i + q), P(f.i + q + 1)); } return faces;
}

// The same sides, the one with the address first; f.gar: its garages, f.sells: does it have shop windows (known shops, or without any the main side; an office lobby looks on every street).
export function facesOf(r) {
  const n = r.ring.length, faces = sidesOf(r.ring, r.e), on = (f, q) => ((q.e - f.i + n) % n) < f.m; for (const f of faces) { f.gar = (r.gar || []).filter(q => on(f, q)); f.shops = r.shops ? r.shops.filter(q => on(f, q)) : []; f.score = f.gar.length * 3 + (f.st && r.st && f.st.startsWith(r.st) ? 4.5 : f.st ? 0.5 : 0) + /* a wall without a street's name may look at a slope or a yard */ (r.e[f.i].d < 6 ? 1 : 0) + Math.min(f.L, 12) * 0.05 - (f.L < 3 ? 6 : 0) + f.shops.length * 4; } faces.sort((a, b) => b.score - a.score);
  const t = trading(r); faces.forEach((f, i) => { if (r.shops) f.shops.push(...r.shops.filter(q => q.e === undefined && (q.side ?? 0) === i)); }); const any = faces.some(f => f.shops.length); faces.forEach((f, i) => { f.sells = t === LOBBY ? f.L > 4 : !!t && (any ? f.shops.length > 0 : i === 0); }); return faces;
}

// The building line of a street side. s runs along it from the side's first corner (or against it, if t was turned), d outwards; at(s, d) is a point of the plan, by default on the line, which lies at d = base.
// segs: what the side consists of, in order: 'main' a wall on the line, 'bay' something before it (p: its corners from wall to wall), 'side' a wall that belongs to neither.
export function lineOf(r, f) {
  const n = r.ring.length, pts = []; for (let q = 0; q <= f.m; q++) pts.push(r.ring[(f.i + q) % n]); let bl = 0, t = [1, 0]; for (let q = 0; q < f.m; q++) { let s = 0; const d = [pts[q + 1][0] - pts[q][0], pts[q + 1][1] - pts[q][1]], l = Math.hypot(...d) || 1; for (let z = 0; z < f.m; z++) { const e = [pts[z + 1][0] - pts[z][0], pts[z + 1][1] - pts[z][1]]; if (Math.abs(e[0] * d[1] - e[1] * d[0]) / l < 0.12 * Math.hypot(...e)) s += Math.abs(e[0] * d[0] + e[1] * d[1]) / l; } if (s > bl + 0.01) { bl = s; t = [d[0] / l, d[1] / l]; } }
  { let w = 0; for (let q = 0; q < f.m; q++) { const e = [pts[q + 1][0] - pts[q][0], pts[q + 1][1] - pts[q][1]]; if (Math.abs(e[0] * t[1] - e[1] * t[0]) < 0.12 * Math.hypot(...e)) w += e[0] * t[0] + e[1] * t[1]; } if (w < 0) t = [-t[0], -t[1]]; } const m = [t[1], -t[0]], o = pts[0], S = pts.map(p => (p[0] - o[0]) * t[0] + (p[1] - o[1]) * t[1]), D = pts.map(p => (p[0] - o[0]) * m[0] + (p[1] - o[1]) * m[1]);
  // building line: the set-back plane that still carries a fair share of the width
  const planes = []; for (let q = 0; q < f.m; q++) if (Math.abs(D[q + 1] - D[q]) < 0.12 && S[q + 1] > S[q]) { const d = (D[q] + D[q + 1]) / 2, c = planes.find(p => Math.abs(p.d - d) < 0.22); if (c) { c.l += S[q + 1] - S[q]; } else planes.push({ d, l: S[q + 1] - S[q] }); } planes.sort((a, b) => a.d - b.d); const W = Math.max(...S) - Math.min(...S), far = Math.max(...D), base = (planes.find(p => p.l > Math.max(0.9, W * 0.12) && far - p.d < 2.1) || planes.sort((a, b) => b.l - a.l)[0] || { d: 0 }).d;
  const at = (s, d = base) => [o[0] + t[0] * s + m[0] * d, o[1] + t[1] * s + m[1] * d]; const segs = []; let q = 0; while (q < f.m) { if (Math.abs(D[q] - base) < 0.26 && Math.abs(D[q + 1] - base) < 0.26) { segs.push({ k: 'main', s0: S[q], s1: S[q + 1], q }); q++; continue; } let z = q; while (z < f.m && !(Math.abs(D[z] - base) < 0.26 && Math.abs(D[z + 1] - base) < 0.26)) z++; const p = pts.slice(q, z + 1), s0 = S[q], s1 = S[z], dd = Math.max(...D.slice(q, z + 1)) - base, un = Math.min(...D.slice(q, z + 1)) - base; if (dd > 0.26 && dd < 2.1 && un > -0.4 && s1 - s0 < Math.max(6.2, W * 0.62) && s1 - s0 > 0.7) { const c = p.slice(); if (Math.abs(D[q] - base) > 0.2) c.unshift(at(s0)); if (Math.abs(D[z] - base) > 0.2) c.push(at(s1)); segs.push({ k: 'bay', s0, s1, p: c, q, d: dd }); } else for (let y = q; y < z; y++) segs.push({ k: 'side', a: pts[y], b: pts[y + 1], q: y }); q = z; }
  return { o, t, m, S, D, W, base, at, segs };
}

// Does the living room lie at the start of the wall w? Over the garage, where there is one.
export function livingAt(r, f, ln, w) {
  const n = r.ring.length, gar = f.gar.map(v => { const p = r.ring[v.e], q = r.ring[(v.e + 1) % n], k = v.s / (len(p, q) || 1); return (p[0] + (q[0] - p[0]) * k - ln.o[0]) * ln.t[0] + (p[1] + (q[1] - p[1]) * k - ln.o[1]) * ln.t[1]; }).filter(s => s > w.s0 && s < w.s1); return gar.length ? gar[0] < (w.s0 + w.s1) / 2 : rng(r.seed * 13 + f.i * 7 + 5)() < 0.5;
}
// The stretches of a front with the bays B of baysOf put in; changes segs.
export function cutBays(segs, B) { if (!B.length) return segs; const w = B[0].w, list = []; let s = w.s0; for (const b of B) { if (b.s0 - s > 0.02) list.push({ k: 'main', s0: s, s1: b.s0, q: w.q }); list.push(b); s = b.s1; } if (w.s1 - s > 0.02) list.push({ k: 'main', s0: s, s1: w.s1, q: w.q }); segs.splice(segs.indexOf(w), 1, ...list); return segs; }
// The bays that a house of a known kind (types.js) has and the outline of the survey leaves out: [{ s0, s1, d, p, w }] along the line ln = lineOf(r, f), in order; w is the wall they hang on. The house, its light version and the rooms all ask here.
export function baysOf(r, lv, f, ln = lineOf(r, f)) {
  const { st } = lv, first = f === lv.main, half = first && !lv.shopTop && st.half, b = half || st.bay, out = []; if (st.type === undefined || !b || ln.segs.some(x => x.k === 'bay')) return out;
  const w = ln.segs.filter(x => x.k === 'main').sort((p, q) => q.s1 - q.s0 - p.s1 + p.s0)[0], n = r.ring.length; if (!w || lv.topFront - Math.max(lv.G, lv.shopTop) < 2.2) return out; const L = w.s1 - w.s0, R = rng(r.seed * 13 + f.i * 7 + 5), { at, base } = ln, luck = R();
  const gar = f.gar.map(v => { const p = r.ring[v.e], q = r.ring[(v.e + 1) % n], k = v.s / (len(p, q) || 1); return (p[0] + (q[0] - p[0]) * k - ln.o[0]) * ln.t[0] + (p[1] + (q[1] - p[1]) * k - ln.o[1]) * ln.t[1]; }).filter(s => s > w.s0 && s < w.s1), start = livingAt(r, f, ln, w);
  const add = (a, bw, p) => out.push({ k: 'bay', made: 1, half: half ? 1 : 0, w, q: w.q, s0: a, s1: a + bw, d: b.d, p });
  if (half) { // one half of the front stands forward, its free corner square or round
    if (L < 5 || L > 12) return out; const bw = clamp(b.q * L, 2.8, 5.4), a = start ? w.s0 : w.s1 - bw, c = Math.min(0.42, b.d * 0.8), arc = [[-c, 0], [-0.29 * c, -0.29 * c], [0, -c]], free = b.round ? arc : [[0, 0]], from = [at(a, base + b.d)], to = free.map(([s, d]) => at(a + bw + s, base + b.d + d));
    add(a, bw, start ? [at(a), ...from, ...to, at(a + bw)] : [at(a), ...(b.round ? arc.slice().reverse().map(([s, d]) => at(a - s, base + b.d + d)) : from), at(a + bw, base + b.d), at(a + bw)]); return out;
  }
  if (L < 3.8 || !first && b.n !== 9 && (L < 6.5 || luck > 0.45)) return out;
  const N = b.n === 9 ? Math.max(1, Math.round((L - 0.3) / b.P)) : !first ? Math.max(1, Math.round(L / 8)) : b.n === 2 ? (L > 12 ? Math.round(L / 5) : L > 5.7 ? 2 : 1) : L > 9.6 ? Math.round(L / 5.2) : 1, cell = L / N;
  let bw = clamp(b.q * cell, 1.8, 3.7); if (N === 1) bw = Math.min(bw, b.n === 9 ? L - 0.7 : L - 1.55); else bw = Math.min(bw, N === 2 && st.loggia ? (L - 2.1) / 2 - 0.25 : cell - 0.55); if (bw < 1.55) return out;
  const k = Math.min(b.k, bw * 0.27), shape = a => b.round ? [0, 0.1, 0.36, 0.64, 0.9, 1].map(x => at(a + bw * x, base + b.d * Math.sqrt(1 - (2 * x - 1) ** 2))) : [at(a), at(a + k, base + b.d), at(a + bw - k, base + b.d), at(a + bw)];
  for (let i = 0; i < N; i++) { const c = N === 1 ? (b.n === 9 || !first ? L / 2 : gar.length ? gar[0] - w.s0 : start ? 0.3 + bw / 2 : L - 0.3 - bw / 2) : b.n === 2 && N === 2 ? (i ? L - 0.28 - bw / 2 : 0.28 + bw / 2) : cell * (i + 0.5), a = w.s0 + clamp(c - bw / 2, 0.22, L - bw - 0.22); add(a, bw, shape(a)); } return out;
}

// From the ground to the first full floor. span: from the ground to the roof. The light version of the city (../town/massing.js) asks here as well.
// The ground along the foot of wall i: metres from its start -> height above r.y; .low, .high, .mean of it. r.e[i].g is a line of its own [s, h, s, h, …] where the straight one between the two corners will not do (tools/bake/houses/foot.mjs).
export function groundOf(r, i) {
  const n = r.ring.length, k = ((i % n) + n) % n, a = r.g[k], b = r.g[(k + 1) % n], q = r.e[k].g, L = len(r.ring[k], r.ring[(k + 1) % n]) || 1, f = q ? s => { let j = 2; while (j < q.length - 2 && s > q[j]) j += 2; const w = q[j] - q[j - 2]; return w > 0 ? q[j - 1] + (q[j + 1] - q[j - 1]) * clamp((s - q[j - 2]) / w, 0, 1) : q[j + 1]; } : s => a + (b - a) * clamp(s / L, 0, 1);
  f.low = Math.min(a, b); f.high = Math.max(a, b); f.mean = (a + b) / 2; if (q) { f.low = f.high = q[1]; let m = 0; for (let j = 2; j < q.length; j += 2) { f.low = Math.min(f.low, q[j + 1]); f.high = Math.max(f.high, q[j + 1]); m += (q[j - 1] + q[j + 1]) / 2 * (q[j] - q[j - 2]); } const w = q.at(-2) - q[0]; f.mean = w > 0 ? m / w : q[1]; } return f;
}
export const groundFloor = (r, st, span, hasGar) => r.base ? (st.glazed ? 0.3 : 0.9) /* on a roof */ : trading(r) ? shopFloor(r, st, span) || 0.15 : span < 4.6 ? (hasGar && !(st.type !== undefined && span > 3.1 && r.area > 60) ? 2.45 : hasGar ? 0.3 : 0.15) : hasGar || st.kind === 'apartment' ? Math.min(st.gh, span * 0.5) : st.kind === 'edwardian' ? 1.15 : st.kind === 'marina' ? 0.75 : 0.25;

// shopTop: how high the shop windows with their signs may reach, 0 without shops. faces: the street sides, each a run of m walls from wall i on; main: the one with the address, the garages and the entrance; back: where a house without any street side is entered, else -1.
// gf: height of the ground before the main face; gh: from there to the first full floor, whose height is G; nf floors of fh metres each; topFront: height of the roof behind the main face.
// The height most of a house has: the middle one of the roof at 64 places over its outline.
function bulkOf(r, roof) { const [b0, b1, b2, b3] = roof.box, l = []; for (let i = 0; i < 64; i++) { const u = b0 + (b2 - b0) * ((i & 7) + 0.5) / 8, v = b1 + (b3 - b1) * ((i >> 3) + 0.5) / 8; if (inPoly(r.ring, u, v)) l.push(roof.at(u, v)); } return l.sort((a, b) => a - b)[l.length >> 1] ?? 0; }
// A tower of a house has the storeys of the house: where both stand in one wall their windows are in line.
function storeysOf(base, G, fh, top) { const B = levelsOf(base); if (Math.abs(B.fh - fh) > 0.5 || B.nf < 3) return null; const g = B.G + B.fh * Math.max(0, Math.ceil((G - 0.9 - B.G) / B.fh)); return { G: g, fh: B.fh, nf: Math.max(1, Math.floor((top - g) / B.fh + 0.15)) }; }
export function levelsOf(r, st = styleOf(r), roof = roofOf(r)) {
  const ring = r.ring, n = ring.length, P = i => ring[((i % n) + n) % n], gnd = i => r.g[((i % n) + n) % n], [b0, b1, b2, b3] = roof.box;
  const faces = facesOf(r);
  const main = faces[0]; let back = -1; if (!main) { let best = 1.9; r.e.forEach((e, i) => { const l = len(P(i), P(i + 1)) * (e.k === 'o' ? 1 : e.k === 'a' ? 0.7 : 0); if (l > best) { best = l; back = i; } }); }
  const gf = main ? (() => { let l = 0, m = 0, own = false; for (let q = 0; q < main.m; q++) { const i = (main.i + q) % n, w = len(P(i), P(i + 1)); if (r.e[i].g) own = true; l += w; m += groundOf(r, i).mean * w; } if (own && l > 0) return m / l; let a = 0; for (let q = 0; q <= main.m; q++) a += gnd(main.i + q); return a / (main.m + 1); })() : Math.max(...r.g), hasGar = !!main?.gar.length, topFront = main ? (() => { const a = P(main.i), b = P(main.i + main.m), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [(b0 + b2) / 2, (b1 + b3) / 2], l = len(m, c) || 1; return r.eave ?? (roof.eaves ?? roof.at)(m[0] + (c[0] - m[0]) / l * 1.2, m[1] + (c[1] - m[1]) / l * 1.2); })() : r.h; // eave: under a pitched front the storeys end there
  const span = topFront - gf, gh = groundFloor(r, st, span, hasGar), G = gf + gh, hall = trading(r) && gh < 1, blind = st.blind && span > 30 && !r.towers?.length ? st.blind : 0, rows = topFront - 0.25 - G - blind, body = !hall && main && r.h > 22 && topFront < 0.75 * r.h ? bulkOf(r, roof) : 0, own = Math.round((body - 0.25 - G) / st.fh), high = own > 5 && topFront < 0.75 * body && rows / st.fh < 5.5 /* a low hall or a canopy before a tall house: its storeys count by the house, or it would have none */, nf = hall ? 1 : high ? own : Math.max(1, Math.round(rows / st.fh)), fh = clamp((high ? body - 0.25 - G : rows) / nf, 2.45, hall ? 5.2 : 4.4); // blind: metres of bare wall above the last windows of a tall building. hall: a single floor, all of it shop
  const with_ = r.base && !hall ? storeysOf(r.base, G, fh, topFront - 0.25 - blind) : null; if (with_) return { st, faces, main, back, gf, gh: with_.G - gf, ...with_, topFront, blind, hasGar, shopTop: trading(r) ? with_.G : 0 };
  return { st, faces, main, back, gf, gh, G, nf, fh, topFront, blind, hasGar, shopTop: !trading(r) ? 0 : hall ? Math.min(topFront + 0.1, gf + 5.4) : G };
}
