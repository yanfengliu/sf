// Tools for houses whose street fronts are built by hand from photographs, while their other walls, their roofs and what stands on them follow the survey.
// A front is described the way somebody sees it who stands before it: x in metres from the left end, heights in metres above the sea. The kit below it counts from the right; only this file knows that.
import earcut from 'earcut';
import { Kit, MAT, bar, clamp, hex, shade, sweep } from '../../src/world/buildings/kit.js';
import { blocks, entry, entryFrame, fireEscape } from '../../src/world/buildings/parts.js';
import { Face, inPoly, note } from '../../src/world/buildings/geo.js';
import { roofLine, roofOf, stepsOf } from '../../src/world/buildings/levels.js';
import { sideLights } from '../../src/world/buildings/style.js';
import { TRADES } from '../../src/world/buildings/trades.js';

const col = c => typeof c === 'string' ? hex(c) : c, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), on = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// The part of a flat polygon where a·x + b·y + c <= 0.
const clip = (p, a, b, c) => { const o = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length], d = a * q[0] + b * q[1] + c, e = a * r[0] + b * r[1] + c; if (d <= 1e-7) o.push(q); if (d < -1e-7 && e > 1e-7 || d > 1e-7 && e < -1e-7) o.push(on(q, r, d / (d - e))); }); return o; };

// Cornices from bottom to top: [metres out, height below the top edge], made for a height of 0.8 m.
const CROWN = {
  classic: [[0, -0.8], [0.035, -0.79], [0.045, -0.74], [0.03, -0.7], [0.03, -0.44], [0.07, -0.41], [0.1, -0.35], [0.15, -0.31], [0.44, -0.285], [0.445, -0.15], [0.47, -0.14], [0.49, -0.08], [0.54, -0.03], [0.55, 0.012], [0.53, 0.02], [0, 0.05]],
  slab: [[0, -0.8], [0.04, -0.79], [0.04, -0.5], [0.09, -0.46], [0.13, -0.38], [0.13, -0.34], [0.86, -0.3], [0.87, -0.14], [0.9, -0.12], [0.95, -0.02], [0.95, 0.02], [0, 0.07]], // a wide flat eave
  mould: [[0, -0.36], [0.03, -0.35], [0.03, -0.2], [0.08, -0.15], [0.1, -0.08], [0.2, -0.05], [0.21, 0.01], [0, 0.03]],
  step: [[0, -0.12], [0.05, -0.11], [0.06, 0], [0.06, 0.04], [-0.2, 0.04]],
};
const BAND = [[0, -0.09], [0.03, -0.075], [0.055, -0.02], [0.06, 0.02], [0, 0.045]];

// Openings over each other share an upright strip of the wall, the wall between two strips is one piece. The pieces overlap by a hair, so no light shines through their joints.
const columns = (holes, p, q, e) => { const C = []; for (const w of [...holes].sort((a, b) => a.s0 - b.s0)) { const l = C.at(-1); if (l && w.s0 < l[1] + 0.1) { l[1] = Math.max(l[1], w.s1); l[2].push(w); } else C.push([w.s0, w.s1, [w]]); } const o = []; let s = p; for (const c of C) { if (c[0] - s > 0.02) o.push([Math.max(p, s - e), c[0] + e, []]); else c[0] = s; o.push(c); s = c[1]; } if (q - s > 0.02) o.push([Math.max(p, s - e), q, []]); else if (o.length) o.at(-1)[1] = q; return o; };

// o: wall trim sash side roof (colours), mat sideMat (materials), painted (its bricks wear paint, joints too), win (what all windows share), floors (heights of the floors, for windows in the other walls)
export class House extends Kit {
  constructor(r, lod, o) { super(r, lod, o.wall, o.trim ?? 'F1EEE6'); this.o = o; this.wallMat = o.mat ?? MAT.STUCCO; this.sideCol = col(o.side ?? o.wall); this.sideMat = o.sideMat ?? MAT.STUCCO; this.near = lod === 0; this.tops = new Map(); this.caps = []; this.rf = roofOf(r); }
  wall(a, b, yb, pts, hs, o = {}) { return super.wall(a, b, yb, pts, hs, this.o.painted && !o.board && (o.mat ?? this.wallMat) === MAT.BRICK ? { ...o, board: 6 } : o); }
  // The middle version of a window: two sashes over each other become one with a thick bar, and a frame that wears the colour of its sash becomes part of it. Changes q, returns how far the opening grows for that, at most by room.
  plainer(q, room = 1) {
    if (this.lod !== 1) return 0; if (Array.isArray(q.n) && !q.nx && !q.ny && q.n.every(v => v.split === 0.5 && !v.nx && !v.ny && !v.lx && !v.ly)) { q.n = q.n.map(v => ({ w: v.w, nx: 1, ny: 2 })); q.bar = 0.03; }
    const t = q.trim ?? 0; if (!t || t > Math.min(room, 0.08) || (Array.isArray(q.n) ? q.n.length : q.n ?? 1) !== 1 || q.seg || q.arch || q.trans || q.head || !q.trimCol || String(col(q.trimCol)) !== String(col(q.sashCol ?? q.trimCol))) return 0;
    q.trim = 0; q.stile = (q.stile ?? 0.05) + t; if (q.sill) q.sill = { ...(q.sill === true ? {} : q.sill), w: (q.sill.w ?? 0.05) - 0.04 }; return t;
  }
  // ... and its bars are painted on one pane, the way the houses of the whole city draw them at that distance
  panes(F, h, d, sc) { const v = Array.isArray(h.n) ? h.n.length === 1 && h.n[0] : h.n === 1 && {}, nx = v?.nx ?? h.nx ?? 1, ny = v?.ny ?? h.ny ?? 1; if (this.lod !== 1 || h.t !== 'win' || !v || v.split || h.trans || h.arch || h.seg || nx !== 1 || ny > 2) return super.panes(F, h, d, sc); const cs = (h.s0 + h.s1) / 2, cy = (h.y0 + h.y1) / 2; this.g.pen(MAT.GLASS, sc, h.seed, h.cover, h.room, ny > 1 ? 9 : 12); F.front(h.s0, h.s1, h.y0, h.y1, d - 0.02, (s, y) => [s - cs, y - cy, (h.s1 - h.s0) / 2, (h.y1 - h.y0) / 2]); }
  sill(F, h, tc) { const k = h.sill === true ? {} : h.sill, t = h.trim || 0.04, w = k.w ?? 0.05, p = k.out ?? 0.1; if (this.lod !== 1 || p > 0.15) return super.sill(F, h, tc); this.pen(MAT.TRIM, k.col ?? tc, h.seed, 0); F.box(h.s0 - t - w, h.s1 + t + w, h.y0 - (k.h ?? 0.1), h.y0, 0, p, 'FT'); }
  P(i) { const n = this.r.ring.length; return this.r.ring[((i % n) + n) % n]; }
  // Places of the world [x, z], or of a frame [X, Z, turn] in which a photograph was measured, in the plan of the record.
  uv(list, frame = null) { const { o, a } = this.r, c = Math.cos(a), s = Math.sin(a); return list.map(([x, z]) => { const [X, Z] = frame ? [frame[0] + x * Math.cos(frame[2]) + z * Math.sin(frame[2]), frame[1] - x * Math.sin(frame[2]) + z * Math.cos(frame[2])] : [x, z], dx = X - o[0], dz = Z - o[1]; return [dx * c - dz * s, dx * s + dz * c]; }); }
  // Ground beside the house, at the place of its outline that is nearest to p.
  low(p) { const { ring, g } = this.r; let best = 1e9, y = 0; ring.forEach((a, i) => { const b = this.P(i + 1), l = len(a, b) || 1e-6, t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l / l, 0, 1), d = len(on(a, b, t), p); if (d < best - 1e-6) { best = d; y = g[i] + (g[(i + 1) % ring.length] - g[i]) * t; } }); return y + this.base; }
  // The front over the walls i to j of the outline, counted as `trace.mjs house` prints them: i lies at the right hand of somebody who looks at it. pts: other corners than those of the outline.
  street(i, j = i, pts = null) { const n = this.r.ring.length, w = []; for (let k = i; ; k++) { w.push(k % n); if (k % n === j % n) break; } return new Front(this, pts ?? [...w.map(k => this.P(k)), this.P(w.at(-1) + 1)], w); }

  // A front over any points of the plan [u, v], from the viewer's right to left, for what stands before the walls: towers, box signs.
  free(pts) { return new Front(this, pts, []); }
  // Where the lines a-b and c-d of the plan cross.
  meet(a, b, c, d) { const x = b[0] - a[0], y = b[1] - a[1], z = d[0] - c[0], w = d[1] - c[1], D = x * w - y * z; if (Math.abs(D) < 1e-6) return b; const t = ((c[0] - a[0]) * w - (c[1] - a[1]) * z) / D; return [a[0] + x * t, a[1] + y * t]; }
  // The corner X between a and b as a curve of n flat pieces, each l long: its points.
  round(a, X, b, n, l) { const A = Math.atan2(X[1] - a[1], X[0] - a[0]); let T = Math.atan2(b[1] - X[1], b[0] - X[0]) - A; T = Math.atan2(Math.sin(T), Math.cos(T)); let c = 0; for (let i = 0; i < n; i++) c += l * Math.cos(T * (i + 1) / (n + 1) - T / 2); const d = c / 2 / Math.cos(T / 2), P = [[X[0] - Math.cos(A) * d, X[1] - Math.sin(A) * d]]; for (let i = 0; i < n; i++) { const q = A + T * (i + 1) / (n + 1), p = P.at(-1); P.push([p[0] + Math.cos(q) * l, p[1] + Math.sin(q) * l]); } return P; }
  // The wall's colour with a share t of another one in it, for things that are only drawn near by.
  mix(c, t, on = this.wallCol) { return mixed(col(on), col(c), t); }
  // A cornice along points of the plan, y: its upper edge, size: 1 for the usual one of 0.8 m, every, block: distance and size [w, h, d] of the blocks below it.
  crown(line, y, kind = 'classic', { c = this.trimCol, size = 1, out = size, every = 0, block = [0.13, 0.13, 0.36], drop = 0.285, taper = 0, closed = false, mat = MAT.TRIM } = {}) {
    const P = CROWN[kind].map(p => [p[0] * out, p[1] * size]), far = this.lod > 1; this.pen(mat, c, 2); sweep(this.g, line, far ? [P[0], P[Math.floor(P.length * 0.55)], P.reduce((a, b) => b[0] >= a[0] ? b : a), P.at(-1)] : this.lod ? P.filter((_, i) => i % 2 === 0 || i === P.length - 1) : P, { y: this.y(y), closed });
    if (!every || this.lod > 1 || this.lod && block[1] <= 0.12) return this; const q = { every, w: block[0], h: block[1], d: block[2], y: this.y(y - drop * size), off: 0.03 * out, col: shade(col(c), 0.97), taper }, run = closed ? [...line, line[0]] : line; if (this.lod) stubs(this.g, run, q); else blocks(this.g, run, q); return this;
  }
  // A thin moulding round a run of points. From afar (plain: from the second level on) only its face is left.
  strip(line, y, c = this.trimCol, k = 1, plain = false) { if (this.lod < (plain ? 1 : 2)) return this.belt(line, y, BAND.map(p => [p[0] * k, p[1] * k]), c); this.pen(MAT.TRIM, c, 3); sweep(this.g, line, [[0.055 * k, -0.085 * k], [0.055 * k, 0.04 * k]], { y: this.y(y), ends: false }); return this; }

  // Back sides, tops and ends of the walls built by hand, whatever line their upper edges follow: straight, stepped or curved.
  rims(w = 0.26) {
    const { g, rf } = this, Y = this.base, at = (c, s) => { const l = c.line; let i = 0; while (i < l.length - 2 && s > l[i + 1][0]) i++; const [p, u] = l[i], [q, v] = l[i + 1]; return q - p < 1e-6 ? Math.max(u, v) : u + (v - u) * clamp((s - p) / (q - p), 0, 1); }, spot = (c, p) => { const t = [(c.b[0] - c.a[0]) / c.L, (c.b[1] - c.a[1]) / c.L], x = p[0] - c.a[0], y = p[1] - c.a[1], s = x * t[0] + y * t[1]; return Math.abs(x * t[1] - y * t[0]) < 0.06 && s > -0.01 && s < c.L + 0.01 ? s : null; };
    // only what no other wall stands on
    const free = this.caps.filter(c => !this.caps.some(o => { if (o === c) return false; const s = spot(o, on(c.a, c.b, 0.5)); return s !== null && Math.abs(o.y0 - at(c, c.L / 2)) < 0.08 && at(o, s) > at(c, c.L / 2) + 0.05; }));
    for (const c of free) {
      const F = this.face(c.a, c.b), N = [-F.n[0], 0, -F.n[1]], roof = s => { const q = F.p(clamp(s, 0.05, c.L - 0.05), 0, -w - 0.12); return Y + rf.at(q[0], q[2]); }, side = this.o.back ?? this.sideCol, top = c.cope ?? this.o.cope ?? shade(col(c.col), 0.95), T = c.line.filter((p, i, l) => !i || p[0] - l[i - 1][0] > 1e-4 || Math.abs(p[1] - l[i - 1][1]) > 1e-4);
      for (let i = 0; i + 1 < T.length; i++) {
        const [s0, h0] = T[i], [s1, h1] = T[i + 1]; if (s1 - s0 < 1e-3) { const a = Math.min(h0, h1), b = Math.max(h0, h1), k = h1 > h0 ? -1 : 1; if (b - a > 0.02) { this.pen(c.mat, c.col, 3); g.quad(F.p(s0, this.y(a), 0), F.p(s0, this.y(a), -w), F.p(s0, this.y(b), -w), F.p(s0, this.y(b), 0), [F.t[0] * k, 0, F.t[1] * k]); } continue; }
        const r0 = Math.min(roof(s0), roof((s0 + s1) / 2), roof(s1)) - 0.05; if (Math.max(h0, h1) < r0 + 0.08) continue; const lo = Math.min(r0, h0, h1); this.pen(this.sideMat, side, 3); g.quad(F.p(s1, this.y(lo), -w), F.p(s0, this.y(lo), -w), F.p(s0, this.y(h0), -w), F.p(s1, this.y(h1), -w), N);
        const l = Math.hypot(s1 - s0, h1 - h0), up = [-(h1 - h0) / l * F.t[0], (s1 - s0) / l, -(h1 - h0) / l * F.t[1]]; if (c.capped) continue; this.pen(MAT.TRIM, top, 3); if (Math.abs(h1 - h0) < 0.02 && this.lod < 2) { const e = this.o.lip ?? 0.03; F.box(s0, s1, this.y(h0) - 0.05, this.y(h0) + 0.02, -w - 0.025, e, 'FT'); g.quad(F.p(s0, this.y(h0) - 0.05, -w - 0.025), F.p(s1, this.y(h0) - 0.05, -w - 0.025), F.p(s1, this.y(h0) + 0.02, -w - 0.025), F.p(s0, this.y(h0) + 0.02, -w - 0.025), N); } else g.quad(F.p(s0, this.y(h0), 0), F.p(s1, this.y(h1), 0), F.p(s1, this.y(h1), -w), F.p(s0, this.y(h0), -w), up);
      }
      for (const [s, k] of [[0, -1], [c.L, 1]]) { const p = F.p(s, 0, 0), h = at(c, s), n = Math.max(roof(s) - 0.05, ...free.map(o => { if (o === c) return -1e9; const q = spot(o, [p[0], p[2]]); return q === null ? -1e9 : at(o, q); })); if (h - n > 0.06) { this.pen(c.mat, c.col, 3); g.quad(F.p(s, this.y(n), 0), F.p(s, this.y(n), -w), F.p(s, this.y(h), -w), F.p(s, this.y(h), 0), [F.t[0] * k, 0, F.t[1] * k]); } }
    }
    // bays that rise into the coping: the wall behind them, seen from the roof
    for (const f of this.fronts ?? []) for (const b of f.bays) if (b.full) {
      const F = b.g.f, [u, , v] = F.p((b.s0 + b.s1) / 2, 0, -w - 0.12), lo = this.y(Y + rf.at(u, v) - 0.05), hi = this.y(b.top) - 0.01; if (hi < lo + 0.1) continue; this.pen(this.sideMat, this.o.back ?? this.sideCol, 3); g.quad(F.p(b.s1, lo, -w), F.p(b.s0, lo, -w), F.p(b.s0, hi, -w), F.p(b.s1, hi, -w), [-F.n[0], 0, -F.n[1]]); if (this.lod > 1) continue; this.pen(MAT.TRIM, this.o.cope ?? shade(this.wallCol, 0.95), 3); g.quad(F.p(b.s0, hi, 0), F.p(b.s1, hi, 0), F.p(b.s1, hi, -w), F.p(b.s0, hi, -w), [0, 1, 0]);
    } return this;
  }
  // A part of the house that is higher than its record says, behind a front built by hand. pts: its plan, from the front's right corner over its left one and round the back; y: its flat roof; par: how far its walls rise over that
  raise(pts, y, { par = 0.5, c = this.sideCol, mat = this.sideMat, cover = 1, roof = '8E8A82' } = {}) { const n = pts.length; for (let i = 1; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], lo = this.base + Math.min(this.rf.at(...a), this.rf.at(...b)) - 0.1; this.wall(a, b, lo, y + par, [], { mat, col: c, low: lo }); if (par > 0.08) this.parapet([a, b], y, par, { w: 0.2, col: c, mat }); } return this.flat(pts, y, cover, roof); }
  // Everything nobody built by hand: walls with the heights of the roof, the levels of the roof with the steps between them, their edges, and what stands on top.
  // plain: windows of the other walls are only painted from the second level on
  rest({ windows = true, plain = false } = {}) {
    if (typeof process !== 'undefined') for (const f of this.fronts ?? []) for (const w of f.holes) console.log(`${this.r.name ?? this.r.id}: an opening found no wall: x ${(f.L - w.g.s0 - w.s1).toFixed(2)} to ${(f.L - w.g.s0 - w.s0).toFixed(2)}, heights ${w.y0?.toFixed(2)} to ${(w.y1 ?? w.top)?.toFixed(2)}; walls bend at ${f.segs.map(q => (f.L - q.s0).toFixed(2)).reverse().join(' ')}`);
    const { r, lod, rf, g } = this, n = r.ring.length, Y = this.base, par = i => clamp(r.e[i].r ?? (r.e[i].k === 'f' ? 0.5 : 0.18), 0.1, r.e[i].k === 'f' ? 2.4 : 1.2), floors = this.o.floors ?? [];
    for (let i = 0; i < n; i++) {
      const a = this.P(i), b = this.P(i + 1), L = len(a, b), e = r.e[i]; if (this.tops.has(i) || L < 0.03) continue; const pr = roofLine(r, rf, a, b).map(p => [p[0], Y + p[1] + (p[2] ? par(i) : 0)]), hi = Math.min(...pr.map(p => p[1])), lo = Math.min(r.g[i], r.g[(i + 1) % n]) + Y, over = e.k === 'p' ? (e.nb ?? r.h) + Y : Math.max(r.g[i], r.g[(i + 1) % n]) + Y;
      const free = windows && L > 2.2 && (e.k !== 'p' || sideLights(r, i, hi - over, L)), holes = []; if (free) for (const f of floors) { if (f + 0.8 < over + 0.5 || f + 2.5 > hi - 0.2) continue; const m = Math.max(1, Math.floor((L - 0.8) / (e.k === 'o' ? 2.3 : 4.2))); for (let k = 0; k < m; k++) if (this.R() < (e.k === 'o' ? 0.88 : 0.55)) { const c = L * (k + 0.5) / m; holes.push(this.win(c - 0.42, c + 0.42, f + 0.8, f + 2.3, { k: 'dh', trim: 0.07, sill: true, n: [{ w: 1, split: 0.5 }], sashCol: this.o.sideSash ?? 'DAD6CA' })); } }
      const near = this.lod; if (plain && near) this.lod = 2; this.wall(a, b, lo - 0.8, pr, holes, { mat: this.sideMat, col: this.sideCol, low: lo }); this.lod = near;
    }
    for (const h of r.holes ?? []) h.forEach((a, i) => { const b = h[(i + 1) % h.length]; if (len(a, b) > 0.05) this.wall(a, b, Y + Math.min(...r.g), roofLine(r, rf, a, b).map(p => [p[0], Y + p[1] + 0.2]), [], { mat: this.sideMat, col: this.sideCol }); });
    // the levels of the roof, cut along the grid of the record
    const flatOf = k => r.rm?.[k] ?? [...r.rc, 0], v = [], H = []; for (const p of r.ring) v.push(p[0], p[1]); for (const h of r.holes ?? []) { H.push(v.length / 2); for (const p of h) v.push(p[0], p[1]); } const ix = earcut(v, H), { eu, ev, nu } = rf;
    for (let t = 0; t < ix.length; t += 3) for (let j = 0; j < ev.length - 1; j++) for (let i = 0; i < nu; i++) {
      let p = [0, 1, 2].map(k => [v[ix[t + k] * 2], v[ix[t + k] * 2 + 1]]); for (const q of [[-1, 0, eu[i]], [1, 0, -eu[i + 1]], [0, -1, ev[j]], [0, 1, -ev[j + 1]]]) if (p.length > 2) p = clip(p, ...q); if (p.length < 3) continue; const k = Math.max(0, r.cell[j * nu + i]), m = r.roof[k], c = flatOf(k); g.pen(c[3] === 3 ? MAT.WOOD : c[3] === 0 ? MAT.GRAVEL : MAT.MEMBRANE, c.slice(0, 3), r.seed & 255, c[3] === 3 ? 1 : c[3] ?? 0);
      if (m.h !== undefined) { g.poly(p.map(q => [q[0], m.h, q[1]]), [0, 1, 0], q => [q[0], q[2], 0, 0]); continue; } g.pen(MAT.ROOF_SHINGLE, c.slice(0, 3), r.seed & 255, 2); m.p.forEach((s, a) => { let q = p; m.p.forEach((w, b) => { if (a !== b && q.length > 2) q = clip(q, s[0] - w[0], s[1] - w[1], s[2] - w[2]); }); if (q.length > 2) g.poly(q.map(w => [w[0], s[0] * w[0] + s[1] * w[1] + s[2], w[1]]), [-s[0], 1, -s[1]], w => [w[0], w[2], 0, 0]); });
    }
    for (const { p, q, L, parts } of stepsOf(r, rf)) { if (L < 0.1) continue; const low = Math.min(...parts.map(w => Math.min(w[4], w[5]))); this.wall(p, q, Y + low - 0.05, parts.flatMap(([s0, s1, t0, t1, , , f], i) => [[i ? s0 + 0.004 : s0, Y + t0 + (f ? 0.12 : 0)], [s1, Y + t1 + (f ? 0.12 : 0)]]), [], { mat: this.sideMat, col: this.sideCol }); }
    // inner side and coping of the walls that rise over the roof
    for (let i = 0; i < n; i++) { const a = this.P(i), b = this.P(i + 1), L = len(a, b); if (L < 0.06 || this.tops.has(i)) continue; const pr = roofLine(r, rf, a, b); for (let k = 0; k + 1 < pr.length; k += 1) { const [s0, h0, f0] = pr[k], [s1, h1] = pr[k + 1]; if (s1 - s0 < 0.05 || Math.abs(h1 - h0) > 0.05 || !f0) continue; if (lod > 1) { const F = this.face(a, b), y = Y + h0, t = par(i), u = Math.hypot(t, 0.18); this.pen(this.sideMat, shade(this.sideCol, 0.95), 3); g.quad(F.p(s0, y + t, 0), F.p(s1, y + t, 0), F.p(s1, y, -0.18), F.p(s0, y, -0.18), [-F.n[0] * t / u, 0.18 / u, -F.n[1] * t / u]); } else if (par(i) > 0.06) this.parapet([on(a, b, s0 / L), on(a, b, s1 / L)], Y + h0, par(i), { w: 0.18, col: this.sideCol, mat: this.sideMat }); } }
    this.rims();
    // what stands on the roof
    for (const [u, w, a, d, h, base] of r.up ?? []) {
      if (!inPoly(r.ring, u, w) || this.caps.some(c => { const t = [(c.b[0] - c.a[0]) / c.L, (c.b[1] - c.a[1]) / c.L], x = u - c.a[0], z = w - c.a[1], s = x * t[0] + z * t[1], R = Math.hypot(a, d) / 2; return Math.abs(x * t[1] - z * t[0]) < R + 0.3 && s > -R && s < c.L + R; })) continue; const y = rf.at(u, w); if (Math.abs(y - base) > 1.2) continue; const A = a * d, y0 = Y + y, seed = this.Q();
      if (A < 0.75 && h > 0.75) { const s = clamp(Math.min(a, d), 0.42, 0.8) / 2; this.box(u - s, w - s, u + s, w + s, y0, y0 + h, seed < 0.5 ? MAT.BRICK : MAT.STUCCO, seed < 0.5 ? '8C5442' : shade(this.sideCol, 0.95)); this.box(u - s - 0.05, w - s - 0.05, u + s + 0.05, w + s + 0.05, y0 + h, y0 + h + 0.09, MAT.CONCRETE, '968F86'); this.pipe([u, y0 + h, w], [u, y0 + h + 0.32, w], 0.1, '6E4636', 8); }
      else if (A < 0.6) this.vent(u, w, y0, Math.max(0.35, h), 0.055); else if (h < 0.75 && A < 6) this.skylight(u - a / 2, w - d / 2, u + a / 2, w + d / 2, y0, 0.24);
      else { this.box(u - a / 2, w - d / 2, u + a / 2, w + d / 2, y0, y0 + h, h > 1.7 ? this.sideMat : MAT.METAL, h > 1.7 ? this.sideCol : 'A9ABA6'); if (h > 1.7 && lod < 2) { this.box(u - a / 2 - 0.04, w - d / 2 - 0.04, u + a / 2 + 0.04, w + d / 2 + 0.04, y0 + h, y0 + h + 0.1, MAT.METAL, shade(this.sideCol, 0.86)); } }
    } return this;
  }
}

class Front {
  constructor(h, pts, walls) { this.h = h; this.walls = walls; (h.fronts ??= []).push(this); this.segs = []; this.bays = []; this.holes = []; let s = 0; for (let i = 0; i + 1 < pts.length; i++) { const L = len(pts[i], pts[i + 1]); if (L < 0.02) continue; this.segs.push({ a: pts[i], b: pts[i + 1], L, s0: s, f: h.face(pts[i], pts[i + 1]) }); s += L; } this.L = s; }
  // the straight piece with the middle of x0..x1, and both ends in its own measure
  at(x0, x1 = x0) { const p = this.L - x1, q = this.L - x0, m = (p + q) / 2, g = this.segs.find(k => m <= k.s0 + k.L + 1e-6) ?? this.segs.at(-1); return { g, F: g.f, s0: p - g.s0, s1: q - g.s0 }; }
  spans() { return this.segs.map(g => [this.L - g.s0 - g.L, this.L - g.s0]).reverse(); } // x0, x1 of the straight pieces, from left to right
  low(x) { const { g, s0 } = this.at(x); return this.h.low(on(g.a, g.b, clamp(s0 / g.L, 0, 1))); }

  // ---- openings: they wait until wall() draws the wall around them
  add(x0, x1, hole) { const { g, s0, s1 } = this.at(x0, x1); this.holes.push({ ...hole, g, s0, s1 }); return this; }
  // seg: rise of a flat arch that cuts the upper corners of the opening. Otherwise the words of Kit.win.
  win(x0, x1, y0, y1, o = {}) {
    const h = this.h, q = { ...h.o.win, ...o }, t = h.plainer(q); x0 -= t; x1 += t; y1 += t; const w = h.win(0, 1, y0, y1, q), { seg } = w; if (seg && h.lod < 2) w.after = (F, s0, s1, wall) => h.arch(F, { ...w, s0, s1, y0: h.y(y0), y1: h.y(y1), spring: h.y(y1 - seg), trim: 0 }, wall.mat ?? h.wallMat, col(wall.col ?? h.wallCol), 1, h.trimCol); return this.add(x0, x1, w);
  }
  // Windows of one width at the places xs, in one or more storeys [[y0, y1], …].
  rows(xs, w, ys, o = {}) { for (const [y0, y1] of ys) for (const x of xs) this.win(x - w / 2, x + w / 2, y0, y1, o); return this; }
  door(x0, x1, y0, y1, o = {}) { return this.add(x0, x1, this.h.door(0, 1, y0, y1, o)); }
  dark(x0, x1, y0, y1, o = {}) { return this.add(x0, x1, this.h.hole(0, 1, y0, y1, o)); }
  // A shop, in the words of docs/work/buildings.md, "Shops by hand"; look.door and look.bladeAt count from the left here.
  shop(x0, x1, top, o = {}) { const L = { ...o.look }; for (const k of ['door', 'bladeAt']) if (typeof L[k] === 'number') L[k] = 1 - L[k]; const need = Math.max(this.low(x0), this.low((x0 + x1) / 2), this.low(x1)) + 2.66; /* with less room the kit leaves a shop out without a word */ return this.add(x0, x1, { ...this.h.shop(0, 1, Math.max(top, need), { ...o, look: L }), free: o.free }); }
  // Several shops side by side from x0 on: { w, … } as above, { door: 1, w, … } for the way to the flats, { gap: w } for bare wall.
  shops(x0, x1, top, list) { const k = (x1 - x0) / list.reduce((a, q) => a + (q.w ?? q.gap), 0); let x = x0; for (const q of list) { const w = (q.w ?? q.gap) * k; if (q.door) this.entry(x + 0.1, x + w - 0.1, q.top ?? Math.min(top - 0.25, this.low(x + w / 2) + 2.75), q); else if (!q.gap) this.shop(x, x + w, top, q); x += w; } return this; }
  // A porch with the door to the flats. o: doors, r (depth), step, gate, arch, col (door), porch (its walls)
  entry(x0, x1, y1, o = {}) {
    const h = this.h, y = this.low((x0 + x1) / 2), floor = y + (o.step ?? 0.15), W = h.wallCol, st = { porchCol: col(o.porch ?? W), trimCol: col(o.trim ?? h.trimCol), doorCol: col(o.col ?? '3A2A20'), doorKind: o.kind ?? 1, stepCol: col(o.stone ?? 'B4AEA2'), baseMat: h.wallMat, baseCol: W, entryArch: !!o.arch, entryTrim: !!o.frame }, seed = Math.floor(h.R() * 256);
    return this.add(x0, x1, { t: 'none', cut: h.lod < 2, y0: y - 0.35, y1, seed, after: (F, s0, s1, wall) => { const op = { s0, s1, y0: h.y(y - 0.35), y1: h.y(y1), gnd: h.y(y), floor: h.y(floor), r: o.r ?? 0.8, doors: o.doors ?? 1, seed, gate: o.gate ?? 0 }; if (wall.col) st.baseCol = col(wall.col); if (wall.mat !== undefined) st.baseMat = wall.mat; entry(F, op, st, h.lod, h.R); if (o.arch || o.frame) entryFrame(F, { ...op, y0: op.gnd }, st, h.lod); } });
  }

  // ---- shop fronts whose panes stand where a photograph shows them
  // What the panes of one shop share: its size (so that one room lies behind all of them), its trade and the colour of its bars.
  store(x0, x1, floor, top, { trade = 'shop', name = '', frame = '1E2022', fam = 'wood', cover = 0 } = {}) { const { g, s0, s1 } = this.at(x0, x1), a = on(g.a, g.b, s0 / g.L), b = on(g.a, g.b, s1 / g.L); this.unit = { a, b, floor, top, trade, name, frame: col(frame), fam, cover, seed: Math.floor(this.h.R() * 256), unit: this.units = (this.units ?? -1) + 1 }; return this; }
  // One pane of it. bars: places of upright bars, n: so many panes instead, t: their thickness, rim: width of the frame, z: how deep the glass lies, over: a light above the doors, clear: 0 bare 1 sheer …
  pane(x0, x1, y0, y1, o = {}) {
    const h = this.h, u = this.unit, n = o.n ?? (o.bars?.length ?? 0) + 1, w = h.win(0, 1, y0, y1, { n, trim: 0, sill: false, sashCol: o.frame ?? u.frame, cover: o.clear ?? u.cover, stile: o.rim ?? 0.05 }); if (h.lod > 1) return this.add(x0, x1, w);
    const { g, s0: p0 } = this.at(x0, x1), F0 = g.f; return this.add(x0, x1, { t: 'none', cut: true, y0, y1, seed: w.seed, after: (F, s0, s1, wall) => { const c = wall.col ? col(wall.col) : h.wallCol, z = -(o.z ?? 0.14); h.pen(wall.mat ?? h.wallMat, o.reveal ?? c, 3); h.g.ao = 0.8; F.reveal(s0, s1, h.y(y0), h.y(y1), z - 0.03); h.g.ao = 1; this.glaze(F, s0, s1, y0, y1, z, { ...o, u, bars: (o.bars ?? Array.from({ length: n - 1 }, (_, i) => x0 + (x1 - x0) * (i + 1) / n)).map(x => s0 + x1 - x), at: s => s - s0 + p0, F0 }); } });
  }
  // Glass with its frame and bars on any upright face of a front.
  glaze(F, s0, s1, y0, y1, z, { bars = [], cross = [], t = 0.045, rim = 0.05, frame, clear, over = false, at = s => s, F0 = F, door = null, room = null, u = this.unit /* the store() the glass belongs to; walls draw after the last one of the front */ } = {}) {
    const h = this.h, g = h.g, S = h.lod ? 'F' : 'FLRTB', a = h.y(y0), b = h.y(y1), fc = frame ?? u.frame, A = (u.a[0] - F0.a[0]) * F0.t[0] + (u.a[1] - F0.a[1]) * F0.t[1], B = (u.b[0] - F0.a[0]) * F0.t[0] + (u.b[1] - F0.a[1]) * F0.t[1], cx = (A + B) / 2, hw = Math.abs(B - A) / 2, cy = h.y((u.floor + u.top) / 2), hh = (u.top - u.floor) / 2, T = TRADES[u.trade] ?? TRADES.shop, c = clear ?? u.cover;
    h.pen(MAT.TRIM, fc, 3); for (const [p, q, v, w] of [[s0, s0 + rim, a, b], [s1 - rim, s1, a, b], [s0 + rim, s1 - rim, a, a + rim], [s0 + rim, s1 - rim, b - rim, b]]) F.box(p, q, v, w, z - 0.02, z + 0.03, S); for (const s of bars) F.box(s - t / 2, s + t / 2, a + rim, b - rim, z - 0.02, z + 0.025, S === 'F' ? 'F' : 'FLR'); for (const y of cross) F.box(s0 + rim, s1 - rim, h.y(y) - t / 2, h.y(y) + t / 2, z - 0.02, z + 0.025, S === 'F' ? 'F' : 'FTB');
    g.pen(MAT.GLASS, [30, 34, 38], u.seed, c, 16 + (room ?? T.room), 0); F.front(s0 + rim, s1 - rim, a + rim, b - rim, z, (s, y) => [at(s) - cx, y - cy, hw, hh]);
    if (g.open) note(F, door ? 'door' : 'shop', s0, s1, a, b, z, { fam: u.fam, bar: '#' + col(fc).map(v => Math.round(v).toString(16).padStart(2, '0')).join(''), unit: u.unit, trade: u.trade, name: u.name, lobby: false, floor: h.y(u.floor), seed: u.seed, cover: c, from: u.a, to: u.b, line: [u.a, u.b], panes: bars.length + 1, ...(over ? { over: 1 } : {}), ...(door ? { door: 'shop', glass: 1, leaves: door } : {}) });
  }
  // A recess with slanted sides and doors at its back, x0..x1 on the wall, b0..b1 at the back, r deep. left, right: 'glass', or the colour of a wall; doors: how many leaves; sill: foot of the glass beside them; tile: colour of the floor; art(face, 'left' | 'right'): what hangs on the sides
  porch(x0, x1, y1, { b0 = x0 + 0.5, b1 = x1 - 0.5, r = 0.9, floor = Math.max(this.low(x0), this.low(x1)) + 0.04, left = 'glass', right = 'glass', doors = 1, sill = 0.5, head = y1 - 0.1, col: dc, tile = '6A6660', mosaic = 1, lamp = true, base = null, art = null } = {}) {
    const h = this.h, u = this.unit, fc = dc ?? u?.frame ?? '1E2022', yb = Math.min(this.low(x0), this.low(x1)) - 0.3, far = h.lod > 1;
    return this.add(x0, x1, { t: 'none', cut: !far, y0: yb, y1, seed: 1, after: (F, s0, s1, wall) => {
      if (far) { h.pen(MAT.DARK, '1C1B1A', 3); F.front(s0, s1, h.y(floor), h.y(y1), 0.012); return; }
      const g = h.g, S = x => s0 + x1 - x, at = (s, z) => { const q = F.p(s, 0, z); return [q[0], q[2]]; }, a = h.y(floor), b = h.y(y1), w0 = S(b1), w1 = S(b0), W = wall.col ? col(wall.col) : h.wallCol, WM = wall.mat ?? h.wallMat, P = (s, z, y) => F.p(s, y, z), poly = [[s0, 0], [s1, 0], [w1, -r], [w0, -r]];
      g.ao = 0.75; h.pen(MAT.TILE, tile, 5, 8 + mosaic); g.poly(poly.map(([s, z]) => P(s, z, a)), [0, 1, 0], q => [q[0], q[2], 0, 0]); h.pen(WM, W, 3); F.front(s0, s1, h.y(yb), a, 0.004); g.ao = 0.55; h.pen(MAT.TRIM, 'D8D2C4', 3); g.poly(poly.map(([s, z]) => P(s, z, b)), [0, -1, 0], q => [q[0], q[2], 0, 0]); if (lamp) { const c = F.p((s0 + s1) / 2, b - 0.015, -r / 2); h.pen(MAT.LAMP, 'FFECC8', 3); g.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [c[0] + x * 0.09, c[1], c[2] + z * 0.09]), [0, -1, 0]); }
      g.ao = 0.75; for (const [k, p, q, zp, zq, name] of [[right, s0, w0, 0, -r, 'right'], [left, w1, s1, -r, 0, 'left']]) { const f = new Face(g, at(p, zp), at(q, zq)); if (f.L < 0.05) continue; if (k === 'glass' && u) { h.pen(MAT.TRIM, base ?? fc, 3); f.front(0, f.L, a, a + sill, 0.01); this.glaze(f, 0, f.L, floor + sill, y1 - 0.02, 0, { u }); } else { h.pen(WM, k === 'glass' ? W : k, 3); f.front(0, f.L, a, b, 0); } art?.(f, name); }
      const B = new Face(g, at(w0, -r), at(w1, -r)), n = doors, d0 = 0.05, d1 = B.L - 0.05, dw = (d1 - d0) / n; h.pen(MAT.TRIM, fc, 3); B.box(0, d0, a, b, -0.03, 0.03, 'FL'); B.box(d1, B.L, a, b, -0.03, 0.03, 'FR'); B.box(d0, d1, h.y(head) - 0.06, h.y(head), -0.03, 0.03, 'FTB'); if (y1 - head > 0.2 && u) this.glaze(B, d0, d1, head, y1 - 0.02, -0.01, { u, over: true, rim: 0.03 }); else B.front(d0, d1, h.y(head), b, 0);
      if (u) for (let i = 0; i < n; i++) { this.glaze(B, d0 + dw * i + 0.006, d0 + dw * (i + 1) - 0.006, floor + 0.02, head - 0.06, -0.02, { u, rim: 0.1, door: 1 }); h.pen(MAT.METAL, 'A88A4E', 3); const q = n > 1 ? (i ? d0 + dw * i + 0.06 : d0 + dw - 0.06) : d0 + 0.07; bar(g, B.p(q, a + 0.86, 0.05), B.p(q, a + 1.2, 0.05), 0.011, h.lod ? 4 : 6); } g.ao = 1;
    } });
  }

  // ---- walls
  // From height yb to top (or [[x, y], …] from left to right) with all openings that lie between; bays cut their piece out of it. o: mat col board, from, to (x), capped: something else covers its top
  wall(yb, top, o = {}) {
    const h = this.h, list = Array.isArray(top), hi = list ? Math.max(...top.map(p => p[1])) : top; for (const i of this.walls) h.tops.set(i, Math.max(h.tops.get(i) ?? -1e9, hi));
    for (const g of this.segs) {
      const from = o.to === undefined ? 0 : clamp(this.L - o.to - g.s0, 0, g.L), to = o.from === undefined ? g.L : clamp(this.L - o.from - g.s0, 0, g.L), strips = []; let s = from; if (to - from < 0.02) continue;
      for (const b of this.bays.filter(b => b.g === g && b.y0 < hi - 0.02 && b.y1 > yb + 0.02 && b.s1 > from && b.s0 < to).sort((p, q) => p.s0 - q.s0)) { if (b.s0 - s > 0.02) strips.push([s, b.s0, yb, 0]); if (b.y0 > yb + 0.02) strips.push([b.s0, b.s1, yb, b.y0]); if (b.y1 < hi - 0.02) strips.push([b.s0, b.s1, b.y1, 0]); s = b.s1; } if (to - s > 0.02) strips.push([s, to, yb, 0]);
      for (const [p, q, y0, cut] of strips) {
        const lineOf = (u, v) => cut ? cut : list ? edge(top.map(([x, y]) => [this.L - x - g.s0, y]).reverse(), u, v) : top, line = lineOf(p, q), tall = Array.isArray(line) ? Math.max(...line.map(v => v[1])) : line, mine = this.holes.filter(w => w.g === g && w.s0 >= p - 0.02 && w.s1 <= q + 0.02 && (w.t === 'shop' ? w.top <= tall + 0.02 && w.top > y0 + 1 : w.y1 <= tall + 0.02 && w.y1 > y0 + 0.05)); this.holes = this.holes.filter(w => !mine.includes(w));
        const a = on(g.a, g.b, p / g.L), b = on(g.a, g.b, q / g.L); if (!cut) h.caps.push({ a, b, L: q - p, y0, line: list ? line : [[0, line], [q - p, line]], mat: o.mat ?? h.wallMat, col: o.col ?? h.wallCol, capped: o.capped, cope: o.cope }); for (const [u, v, own] of h.lod < 2 ? columns(mine, p, q, h.lod ? 0.003 : 0.001) : [[p, q, mine]]) { const a = on(g.a, g.b, u / g.L), b = on(g.a, g.b, v / g.L), F = h.wall(a, b, y0, lineOf(u, v), own.map(w => ({ ...w, s0: w.s0 - u, s1: w.s1 - u })), { ...o, low: h.low(on(a, b, 0.5)), ground: s => h.low(on(a, b, clamp(s / (v - u), 0, 1))) }); for (const w of own) w.after?.(F, w.s0 - u, w.s1 - u, o); }
      }
    } return this;
  }
  // A bay window. x: its middle, w: width on the wall, d: how far it stands out, k: how much of the width each slanted side takes, y0, y1: foot and head, ys: storeys [[y0, y1], …] of its windows, front, side: widths of the windows in front (a list from left to right) and in each side,
  // flank: { ys, o } where the windows in the slanted sides differ from those in front
  // round: number of flat pieces of a round bay (then front lists for each piece from left to right how wide its window is), foot: how far its underside slants down, full: does the cornice of the house run round it, o: for the windows, belts: heights of mouldings, col, mat, panel (colour of the fields under the windows)
  bay({ x, w, d = 0.85, k = 0.7, y0, y1, ys, front = [], side = 0, round = 0, foot = 0, full = false, belts = [], o = {}, flank = null, col: c, mat, panel, lid }) {
    const h = this.h, { g, F, s0, s1 } = this.at(x - w / 2, x + w / 2), at = (s, e) => { const q = F.p(s, 0, e); return [q[0], q[2]]; }, R = Array.isArray(round) ? bow(round, [13, 26, 60][h.lod]) : null, P = R ? [Math.PI, ...R.map(q => q[0])].map(t => at((s0 + s1) / 2 + Math.cos(t) * w / 2, Math.sin(t) * d)) : round ? Array.from({ length: round + 1 }, (_, i) => { const t = Math.PI * i / round; return at((s0 + s1) / 2 - Math.cos(t) * w / 2, Math.sin(t) * d); }) : [at(s0, 0), at(s0 + k, d), at(s1 - k, d), at(s1, 0)], n = P.length - 1, opt = { ...h.o.win, ...o }, wc = c ?? h.wallCol, wm = mat ?? h.wallMat;
    for (let i = 0; i < n; i++) {
      const L = len(P[i], P[i + 1]), hs = []; if (L < 0.03) continue; const lay = R ? (R[i][1] < 0 ? [] : [front[R[i][1]]]) : round ? (front[n - 1 - i] ? [front[n - 1 - i]] : []) : i === 1 ? [...front].reverse() : side ? [side] : [], sum = lay.reduce((a, b) => a + b, 0), gap = (L - sum) / (lay.length + 1);
      const own = flank && !R && !round && i !== 1; for (const [a, b] of own ? flank.ys ?? ys : ys) { let s = gap; for (const v of lay) { if (v > 0.2) { const q = { ...opt, ...(own ? flank.o : {}) }, t = h.plainer(q, gap - 0.02); hs.push(h.win(s - t, s + Math.min(v, L - 0.12) + t, a, b + t, q)); } s += v + gap; } } const f = h.wall(P[i], P[i + 1], y0, y1, hs, { mat: wm, col: wc, low: y0 - 9 });
      if (panel && h.lod < 2) for (const [a] of ys) { let s = gap; h.pen(MAT.TRIM, panel, 3); for (const v of lay) { if (v > 0.3 && a - y0 > 0.75) f.box(s, s + v, h.y(a - 0.66), h.y(a - 0.2), 0, 0.03, h.lod ? 'F' : 'FLRTB'); s += v + gap; } }
    }
    const wall = P.map(p => { const t = ((p[0] - F.a[0]) * F.t[0] + (p[1] - F.a[1]) * F.t[1]); return at(t, 0); }); if (foot) h.corbel(P, wall, y0, y0 - foot, shade(col(wc), 0.92)); else h.ceiling([...P].reverse(), y0, shade(col(wc), 0.8), wm);
    for (const y of belts) h.strip(P, y); if (!full) { if (h.lod > 1) h.strip(P, y1 - 0.02, lid ?? h.trimCol, 1.6); else h.crown(P, y1 + 0.05, 'mould', { c: lid ?? h.trimCol }); }
    h.pen(MAT.MEMBRANE, '969288', 1); h.g.poly(P.map(p => [p[0], h.y(full ? y1 - 0.01 : y1 + 0.05), p[1]]), [0, 1, 0]); // its flat top
    this.bays.push({ g, s0, s1, y0: foot ? y0 - foot : y0, y1: full ? 1e9 : y1, top: y1, P, full, fronts: (R ? R.flatMap((q, i) => q[1] < 0 ? [] : [i]) : round ? [] : [2, 1, 0]).sort((a, b) => b - a).map(i => [P[i], P[i + 1]]) }); return this;
  }
  // The outline of the front in plan between x0 and x1, round all bays that reach the cornice.
  line(x0 = 0, x1 = this.L) { const o = [], p0 = this.L - x1, p1 = this.L - x0, put = p => { if (!o.length || len(o.at(-1), p) > 0.04) o.push(p); }; for (const g of this.segs) { const a = Math.max(0, p0 - g.s0), b = Math.min(g.L, p1 - g.s0); if (b - a < 0.02) continue; put(on(g.a, g.b, a / g.L)); for (const q of this.bays.filter(q => q.g === g && q.full && q.s0 > a - 0.01 && q.s1 < b + 0.01).sort((p, q) => p.s0 - q.s0)) q.P.forEach(put); put(on(g.a, g.b, b / g.L)); } return o; }
  crown(y, kind, { from, to, ...o } = {}) { this.h.crown(this.line(from, to), y, kind, o); return this; }
  strip(y, c, k, from, to) { this.h.strip(this.line(from, to), y, c, k); return this; }

  // ---- things on the wall
  // A raised (or with d1 < d0 sunk) block of the wall; it follows the bends of the front.
  box(x0, x1, y0, y1, d0, d1, c = this.h.trimCol, mat = MAT.TRIM, sides = null) { const h = this.h, p = this.L - x1, q = this.L - x0; h.pen(mat, c, 3); for (const g of this.segs) { const a = Math.max(p, g.s0) - g.s0, b = Math.min(q, g.s0 + g.L) - g.s0; if (b - a > 0.004) g.f.box(a, b, h.y(y0), h.y(y1), d0, d1, sides ?? (h.lod && Math.abs(d1 - d0) < (h.lod > 1 ? 0.12 : 0.056) ? 'F' : h.lod ? 'FTB' : 'FLRTB')); } return this; }
  // Flat words: a sign board with lines of letters [[text, x, y, height, { face, col, how, align }], …]. deep: how far it stands out.
  board(x0, x1, y0, y1, c, lines = [], { deep = 0.05, edge = null, glow = 0, rim = 0 } = {}) {
    const { F, s0, s1 } = this.at(x0, x1), h = this.h, a = h.y(y0), b = h.y(y1); if (deep > (h.lod > 1 ? 0.12 : 0.02)) { h.pen(MAT.TRIM, edge ?? shade(col(c), 0.75), 3); F.box(s0, s1, a, b, 0, deep, 'LRTB'); if (rim && h.lod < 2) for (const [p, q, u, v] of [[s0, s1, a, a + rim], [s0, s1, b - rim, b], [s0, s0 + rim, a, b], [s1 - rim, s1, a, b]]) F.box(p, q, u, v, deep - 0.01, deep + 0.015, h.lod ? 'F' : 'FLRTB'); }
    const ink = lines.length && h.lod > 1 ? mixed(col(c), col(lines[0][4]?.col ?? '1E1E1E'), 0.16) : col(c); h.pen(MAT.SIGN, ink, 3, Math.round(glow * 255)); F.front(s0, s1, a, b, deep); for (const l of lines) this.text(l[0], l[1], l[2], l[3], { on: c, d: deep + 0.006, light: glow && glint(glow, c, l[4]?.col ?? '1E1E1E'), ...l[4] }); return this;
  }
  // Points of a flat arch from x0 to x1 that rises from height y by up, for mould() and for the upper edge of a wall.
  arc(x0, x1, y, up, n = this.h.lod ? this.h.lod > 1 ? 6 : 10 : 20) { const c = (x1 - x0) / 2, R = (c * c + up * up) / 2 / up, a = Math.asin(Math.min(1, c / R)), t = up > c ? Math.PI - a : a; return Array.from({ length: n + 1 }, (_, i) => { const q = (i / n * 2 - 1) * t; return [(x0 + x1) / 2 + Math.sin(q) * R, y + up - R + Math.cos(q) * R]; }); }
  // A raised moulding along points [x, y] of the wall: w wide, measured to the right of its way (below a line that runs from left to right), from d0 to d deep.
  mould(pts, w, d, c = this.h.trimCol, { d0 = 0, mat = MAT.TRIM } = {}) {
    const h = this.h, { F } = this.at(pts.reduce((a, p) => a + p[0], 0) / pts.length), g0 = this.segs.find(q => q.f === F).s0, n = pts.length, D = [], at = ([x, y], z) => F.p(this.L - x - g0, h.y(y), z), dir = ([x, y], k = 1) => [-F.t[0] * x * k, y * k, -F.t[1] * x * k]; for (let i = 0; i + 1 < n; i++) { const x = pts[i + 1][0] - pts[i][0], y = pts[i + 1][1] - pts[i][1], l = Math.hypot(x, y) || 1; D.push([y / l, -x / l]); }
    const Q = pts.map((p, i) => { const a = D[Math.max(0, i - 1)], b = D[Math.min(n - 2, i)], x = a[0] + b[0], y = a[1] + b[1], k = 2 * w / Math.max(0.5, x * x + y * y); return [p[0] + x * k, p[1] + y * k]; }); h.pen(mat, c, 3);
    for (let i = 0; i + 1 < n; i++) { const a = pts[i], b = pts[i + 1], p = Q[i], q = Q[i + 1]; h.g.quad(at(a, d), at(b, d), at(q, d), at(p, d), F.out); if (h.lod && d - d0 < (h.lod > 1 ? 0.15 : 0.056)) continue; h.g.quad(at(a, d0), at(b, d0), at(b, d), at(a, d), dir(D[i], -1)); h.g.quad(at(p, d0), at(q, d0), at(q, d), at(p, d), dir(D[i])); }
    if (h.lod < 2) for (const [i, k] of [[0, 1], [n - 1, -1]]) { const e = D[k > 0 ? 0 : n - 2]; h.g.quad(at(pts[i], d0), at(Q[i], d0), at(Q[i], d), at(pts[i], d), dir([e[1], -e[0]], k)); } return this;
  }
  // Windows side by side with posts of width t between them and a frame round all of them.
  bank(x0, x1, y0, y1, n, { t = 0.18, frame = 0.12, d = 0.05, c = this.h.trimCol, ...o } = {}) { if (this.h.lod) { this.win(x0 - t / 2, x1 + t / 2, y0, y1, { trim: 0, sill: false, ...o, sashCol: c, stile: t / 2, n: this.h.lod > 1 ? 1 : Array.from({ length: n }, () => ({ w: 1, nx: 1, ny: Array.isArray(o.n ?? this.h.o.win?.n) ? 2 : 1 })) }); if (this.h.lod > 1) return this; } else { const w = (x1 - x0 - t * (n - 1)) / n; for (let i = 0; i < n; i++) { const x = x0 + i * (w + t); this.win(x, x + w, y0, y1, { trim: 0, sill: false, ...o }); if (i) this.box(x - t, x, y0, y1, 0, d, c); } } if (frame) { this.box(x0 - frame, x0, y0, y1, 0, d, c); this.box(x1, x1 + frame, y0, y1, 0, d, c); this.box(x0 - frame, x1 + frame, y1, y1 + frame, 0, d, c); this.box(x0 - frame - 0.04, x1 + frame + 0.04, y0 - frame, y0, 0, d + 0.04, c); } return this; }
  // Letters one by one along an arch: x, y the middle of its circle, r its radius, a its half angle in degrees.
  arcText(t, x, y, r, a, cap, o = {}) { const c = [...t], k = c.length - 1; c.forEach((ch, i) => { if (ch === ' ') return; const q = (i / k - 0.5) * 2 * a * Math.PI / 180; this.text(ch, x + Math.sin(q) * r, y + Math.cos(q) * r, cap, o); }); return this; }
  // Flat shapes of paint, one over the other: [[colour, [[x, y], …]], …]. big: how many of them, from the first, are still seen from far away.
  paint(list, { d = 0.006, big = 6, mat = MAT.SIGN } = {}) { const h = this.h; list.slice(0, h.lod > 1 ? big : 1e9).forEach(([c, pts], i) => { const { F } = this.at(pts.reduce((a, p) => a + p[0], 0) / pts.length), g0 = this.segs.find(q => q.f === F).s0, P = pts.map(([x, y]) => [this.L - x - g0, h.y(y)]), ix = earcut(P.flat()); h.pen(mat, c, 3); for (let k = 0; k < ix.length; k += 3) h.g.poly([0, 1, 2].map(j => F.p(P[ix[k + j]][0], P[ix[k + j]][1], d + i * 0.0025)), F.out); }); return this; }
  text(t, x, y, cap, o = {}) { const { F, s0 } = this.at(x); this.h.letters(F, t, s0, y, cap, o); return this; }
  // A sign standing out from the wall at x: y0..y1 high, from z0 to z1 out. words: [[text, height above y0, letter height, { … }], …] or a string written downwards.
  blade(x, y0, y1, z0, z1, c, words, { t = 0.1, col: ink = 'F4EFE2', face = 'sans', glow = 0, how = 'paint', edge = null, size = 0 } = {}) {
    const h = this.h, { F, s0: s } = this.at(x), at = (k, z) => { const q = F.p(s + k, 0, z); return [q[0], q[2]]; }, a = h.y(y0), b = h.y(y1), far = h.lod > 1, w = z1 - z0; h.pen(MAT.METAL, edge ?? shade(col(c), 0.6), 3); if (!far) for (const y of [y0 + (y1 - y0) * 0.12, y1 - (y1 - y0) * 0.12]) bar(h.g, F.p(s, h.y(y), 0), F.p(s, h.y(y), z0 + 0.05), 0.02, h.lod ? 3 : 4);
    const ends = h.face(at(-t, z1), at(t, z1)); ends.front(0, ends.L, a, b, 0); if (!far) { const back = h.face(at(t, z0), at(-t, z0)); back.front(0, back.L, a, b, 0); } h.g.quad(F.p(s - t, b, z0), F.p(s + t, b, z0), F.p(s + t, b, z1), F.p(s - t, b, z1), [0, 1, 0]); h.g.quad(F.p(s - t, a, z0), F.p(s + t, a, z0), F.p(s + t, a, z1), F.p(s - t, a, z1), [0, -1, 0]);
    for (const [k, p, q] of [[-t, z0, z1], [t, z1, z0]]) { const f = h.face(at(k, p), at(k, q)); h.pen(MAT.SIGN, far ? mixed(col(c), col(ink), 0.2) : c, 3, Math.round(glow * 255)); f.front(0, w, a, b, 0); if (far) continue; const O = { face, col: ink, on: c, how, light: glow && glint(glow, c, ink), d: 0.006 }; if (typeof words === 'string') { const n = [...words].length, e = size || Math.min(w * 0.95, (y1 - y0 - 0.2) / n); [...words].forEach((ch, i) => { if (ch !== ' ') h.letters(f, ch, w / 2, y1 - (y1 - y0 - n * e) / 2 - (i + 1) * e + e * 0.16, e * 0.7, { ...O, max: w * 0.86 }); }); } else for (const [str, y, cap, more] of words) h.letters(f, str, w / 2, y0 + y, cap, { ...O, max: w * 0.88, ...(glow && more?.col ? { light: glint(glow, c, more.col) } : {}), ...more }); } return this;
  }
  // An awning over x0..x1 from height y1 on the wall down to y0 at its edge. kind: 'slope', 'dome'; val: height of its hanging edge, words on it.
  // ends: are its sides at the left and at the right open to view
  awning(x0, x1, y0, y1, out, c, { kind = 'slope', val = 0.2, words = '', face = 'serif', ink = 'F2ECDC', stripe = 0, ends = [1, 1], edge = null } = {}) {
    const h = this.h, g = h.g, { F, s0, s1 } = this.at(x0, x1), N = kind === 'dome' ? (h.lod > 1 ? 3 : h.lod ? 5 : 7) : 1, a = h.y(y0), b = h.y(y1), at = i => { const t = i / N; return kind === 'dome' ? [0.03 + out * Math.sin(t * Math.PI / 2), a + (b - a) * Math.cos(t * Math.PI / 2)] : [0.03 + out * t, b + (a - b) * t]; }, C = col(c), both = (pts, n, uv, C = col(c)) => { h.pen(MAT.CLOTH, C, 7, stripe ? 3 : 0, 0xff, 0); g.poly(pts, n, uv); if (h.lod) return; h.pen(MAT.CLOTH, shade(C, 0.55), 7, stripe ? 3 : 0, 0xff, 0); g.poly(pts, n.map(v => -v), uv); };
    for (let i = 0; i < N; i++) { const [z0, p] = at(i), [z1, q] = at(i + 1), l = Math.hypot(z1 - z0, p - q) || 1, u = (p - q) / l, v = (z1 - z0) / l; both([F.p(s0, p, z0), F.p(s1, p, z0), F.p(s1, q, z1), F.p(s0, q, z1)], [F.n[0] * u, v, F.n[1] * u], w => [(w[0] - F.a[0]) * F.t[0] + (w[2] - F.a[1]) * F.t[1], w[1], 0, 0]); }
    const z = 0.03 + out; if (val) both([F.p(s0, a - val, z), F.p(s1, a - val, z), F.p(s1, a, z), F.p(s0, a, z)], F.out, w => [(w[0] - F.a[0]) * F.t[0] + (w[2] - F.a[1]) * F.t[1], w[1], 0, 0], col(edge ?? c)); for (const [s, k, open] of [[s0, -1, ends[1]], [s1, 1, ends[0]]]) if (open) both([F.p(s, a - val * 0.4, 0.03), ...(val ? [F.p(s, a - val, z)] : []), ...Array.from({ length: N + 1 }, (_, i) => { const [e, y] = at(N - i); return F.p(s, y, e); })], [F.t[0] * k, 0, F.t[1] * k], () => [0, 0, 0, 0]);
    if (words && h.lod < 2) h.letters(F, words, (s0 + s1) / 2, y0 - val * 0.78, val * 0.55, { face, col: ink, on: edge ?? c, d: z + 0.006, max: (s1 - s0) * 0.85 }); return this;
  }
  // Half a dome of cloth over a round-headed opening, its stripes running down from the top, with a fringe. ink: colour of the stripes, n: how many
  shell(x0, x1, y0, y1, out, c, { ink = null, n = 9, val = 0.09, fringe = '4A4038' } = {}) {
    const h = this.h, g = h.g, { F, s0, s1 } = this.at(x0, x1), m = (s0 + s1) / 2, w = (s1 - s0) / 2, a = h.y(y0), H = h.y(y1) - a, far = h.lod > 1, C = col(c), I = ink ? col(ink) : C, R = far ? 2 : h.lod ? 3 : 5, cuts = [0];
    if (far) for (let i = 1; i < 5; i++) cuts.push(i / 4); else for (let i = 0; i < n; i++) cuts.push((i + 0.32) / n, (i + 0.68) / n); if (!far) cuts.push(1);
    const put = (t, b, k) => { const al = t * Math.PI, be = b * Math.PI / 2, x = Math.cos(be) * Math.cos(al), z = Math.cos(be) * Math.sin(al), y = Math.sin(be), p = F.p(m + w * x, a + H * y, 0.03 + out * z), q = [x / w, y / H, z / out], l = Math.hypot(...q) * k; return g.v(...p, (F.t[0] * q[0] + F.n[0] * q[2]) / l, q[1] / l, (F.t[1] * q[0] + F.n[1] * q[2]) / l); };
    cuts.slice(1).forEach((t1, i) => { const t0 = cuts[i], cl = far ? mixed(C, I, ink ? 0.36 : 0) : i % 2 ? I : C; for (const k of h.lod ? [1] : [1, -1]) { h.pen(MAT.CLOTH, k > 0 ? cl : shade(cl, 0.55), 7, 0, 0xff, 0); for (let j = 0; j < R; j++) { const P = [put(t0, j / R, k), put(t1, j / R, k), put(t1, (j + 1) / R, k), put(t0, (j + 1) / R, k)]; if (k > 0) { g.tri(P[0], P[1], P[2]); if (j < R - 1) g.tri(P[0], P[2], P[3]); } else { g.tri(P[0], P[2], P[1]); if (j < R - 1) g.tri(P[0], P[3], P[2]); } } }
      if (val && !far) { h.pen(MAT.CLOTH, col(fringe), 7, 0, 0xff, 0); const at = (t, y) => F.p(m + w * Math.cos(t * Math.PI), y, 0.03 + out * Math.sin(t * Math.PI)), u = (t0 + t1) / 2 * Math.PI, N = [F.t[0] * Math.cos(u) + F.n[0] * Math.sin(u), 0, F.t[1] * Math.cos(u) + F.n[1] * Math.sin(u)]; for (const s of h.lod ? [1] : [1, -1]) g.poly([at(t0, a - val), at(t1, a - val), at(t1, a), at(t0, a)], N.map(v => v * s)); } }); return this;
  }
  // c: its colour, when it is not black
  escape(x0, x1, ys, c = null) { const { F, s0, s1 } = this.at(x0, x1), g = this.h.g, C = c && col(c); if (C) { const pen = g.pen; g.pen = (m, _, ...o) => pen.call(g, m, C, ...o); } fireEscape(F, s0, s1, ys.map(y => this.h.y(y)), this.h.lod, 5); if (C) delete g.pen; return this; }
  lamp(x, y, c) { const { F, s0 } = this.at(x); this.h.lantern(F, s0, y, c); return this; }
  pipe(x, y0, y1, c, r = 0.045, d = 0.07) { if (this.h.lod > 1) return this; const { F, s0 } = this.at(x), a = F.p(s0, 0, d); this.h.pipe([a[0], y0, a[2]], [a[0], y1, a[2]], r, c); return this; }
}
// The pieces of a bowed bay from its right end to its left one: [angle where a piece ends, number of its window or −1]. list: [[from, to], …] of the windows in degrees from the left end
const bow = (list, step) => { const o = [[0, -1]], q = Math.PI / 180, bend = (a, b) => { const n = Math.max(1, Math.round((b - a) / step)); if (b - a > 0.5) for (let i = 1; i <= n; i++) o.push([(a + (b - a) * i / n) * q, -1]); }; let a = 0; list.forEach(([p, r], i) => { bend(a, p); o.push([r * q, i]); a = r; }); bend(a, 180); return o.slice(1).reverse().map(([, w], i, l) => [i + 1 < l.length ? o[l.length - 1 - i][0] : 0, w]); };
// How strongly letters shine on a lit box: ink darker than its ground holds the light back.
const glint = (glow, ground, ink) => { const l = c => { const q = col(c); return q[0] * 0.3 + q[1] * 0.6 + q[2] * 0.1; }; return l(ink) < l(ground) ? glow * 0.12 : glow; };
// Blocks under a cornice as seen from more than 60 m: front and sides, the shade below them is the cornice's own.
const stubs = (g, pts, { every, w, h, d, y, off, col: c }) => { for (let i = 0; i + 1 < pts.length; i++) { const f = new Face(g, pts[i], pts[i + 1]), n = Math.floor((f.L + 0.001) / every); if (n < 1) continue; g.pen(MAT.TRIM, c, 3); for (let k = 0; k < n; k++) { const s = (k + 0.5) * f.L / n; f.box(s - w / 2, s + w / 2, y - h, y, off, off + d, 'FLR'); } } };
const mixed = (a, b, t) => a.map((v, i) => Math.round(255 * ((v / 255) ** 2.2 * (1 - t) + (b[i] / 255) ** 2.2 * t) ** (1 / 2.2)));
// The piece p..q of a line of heights [[s, y], …], counted from p on.
function edge(T, p, q) { const at = (s, e) => { let i = 0; while (i < T.length - 2 && (e > 0 ? s >= T[i + 1][0] - 1e-6 : s > T[i + 1][0] + 1e-6)) i++; const [a, u] = T[i], [b, v] = T[i + 1]; return b - a < 1e-6 ? (e > 0 ? v : u) : u + (v - u) * clamp((s - a) / (b - a), 0, 1); }; return [[0, at(p, 1)], ...T.filter(t => t[0] > p + 0.01 && t[0] < q - 0.01).map(t => [t[0] - p, t[1]]), [q - p, at(q, -1)]]; }
export { Face, Front, MAT, bar, blocks, clamp, col, hex, shade, sweep };
