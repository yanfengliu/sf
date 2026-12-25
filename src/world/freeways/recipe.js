// The recipe of the freeways (tools/bake/freeways.mjs), opened: roads as smooth lines with a cross section every 4 m. Used by the helper that grows the shapes, by the page, and by whoever drives on them.
//   place(s, l)   the point of the deck s metres along the road and l metres to the right of its line
//   row(s, k)     its cross section: five knots from the left edge over both edge lines to the right edge
export const EVERY = 4, SLOTS = 8, KNOTS = 5, EDGE = { seam: 0, barrier: 1, air: 2, wall: 3, soil: 4 }, KIND = { none: 0, solid: 1, dash: 2, slow: 3, dot: 4, dots: 5, gold: 6 };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export class Road {
  constructor(meta, D) { Object.assign(this, meta); this.D = D; this.len = (this.n - 1) * EVERY; this.cuts ??= []; const ends = [0, ...this.cuts.map(c => c.s), this.len]; this.runs = []; for (let i = 1; i < ends.length; i++) this.runs.push([ends[i - 1], ends[i]]); }
  // The line: a curve through all stations.
  at(s, o = {}) { const { xz, y } = this.D, f = clamp(s / EVERY, 0, this.n - 1), i = Math.min(this.n - 2, f | 0), t = f - i, A = this.first, a = (A + Math.max(0, i - 1)) * 2, b = (A + i) * 2, c = b + 2, d = (A + Math.min(this.n - 1, i + 2)) * 2, t2 = t * t, t3 = t2 * t, h0 = -0.5 * t3 + t2 - 0.5 * t, h1 = 1.5 * t3 - 2.5 * t2 + 1, h2 = -1.5 * t3 + 2 * t2 + 0.5 * t, h3 = 0.5 * t3 - 0.5 * t2, g0 = -1.5 * t2 + 2 * t - 0.5, g1 = 4.5 * t2 - 5 * t, g2 = -4.5 * t2 + 4 * t + 0.5, g3 = 1.5 * t2 - t;
    const x0 = i ? xz[a] : 2 * xz[b] - xz[c], z0 = i ? xz[a + 1] : 2 * xz[b + 1] - xz[c + 1], last = i + 2 > this.n - 1, x3 = last ? 2 * xz[c] - xz[b] : xz[d], z3 = last ? 2 * xz[c + 1] - xz[b + 1] : xz[d + 1]; o.x = h0 * x0 + h1 * xz[b] + h2 * xz[c] + h3 * x3; o.z = h0 * z0 + h1 * xz[b + 1] + h2 * xz[c + 1] + h3 * z3; const dx = g0 * x0 + g1 * xz[b] + g2 * xz[c] + g3 * x3, dz = g0 * z0 + g1 * xz[b + 1] + g2 * xz[c + 1] + g3 * z3, m = Math.hypot(dx, dz) || 1; o.ux = dx / m; o.uz = dz / m;
    const ya = i ? y[A + i - 1] : 2 * y[A + i] - y[A + i + 1], yd = last ? 2 * y[A + i + 1] - y[A + i] : y[A + i + 2]; o.y = h0 * ya + h1 * y[A + i] + h2 * y[A + i + 1] + h3 * yd; return o; }
  // The two stations a place is read from, and how far between them; both on the same side of every tip. k: which run between tips.
  span(s, k) { const f = clamp(s / EVERY, 0, this.n - 1); let i = Math.min(this.n - 2, f | 0); if (k !== undefined) { const [a, b] = this.runs[k], lo = a <= 0 ? 0 : Math.floor(a / EVERY) + 1, hi = b >= this.len ? this.n - 1 : Math.floor(b / EVERY); if (hi > lo) i = clamp(i, lo, hi - 1); else return [clamp(lo <= hi ? lo : Math.round(f), 0, this.n - 1), 0, 0]; } return [i, 1, f - i]; }
  runAt(s, before = false) { const R = this.runs; let k = 0; while (k < R.length - 1 && (before ? s > R[k][1] : s >= R[k][1])) k++; return k; }
  read(A, size, j, s, k, most = 0.6) { const [i, d, t] = this.span(s, k), p = (this.first + i) * size + j, v = A[p + d * size] - A[p]; return t >= 0 && t <= 1 ? A[p] + v * t : (t < 0 ? A[p] : A[p + d * size]) + clamp(v, -most, most) * (t < 0 ? Math.max(t, -1.5) : Math.min(t - 1, 1.5)); } // past the last station on this side of a tip it runs on, but gently
  near(A, size, j, s, k) { const [i, d, t] = this.span(s, k); return A[(this.first + (t > 0.5 ? i + d : i)) * size + j]; }
  // Offsets and heights of the knots at s, in run k.
  row(s, k = this.runAt(s), o = { l: new Float64Array(KNOTS), h: new Float64Array(KNOTS) }) { const { e, h } = this.D, r = j => this.read(e, 4, j, s, k), a = r(0), d = Math.max(a + 0.5, r(3)), b = clamp(r(1), a, d), c = clamp(r(2), b, d); o.l[0] = a; o.l[1] = b; o.l[2] = (b + c) / 2; o.l[3] = c; o.l[4] = d; for (let j = 0; j < KNOTS; j++) o.h[j] = this.read(h, KNOTS, j, s, k); return o; }
  height(row, l) { const { l: L, h } = row; let q = 0; while (q < 3 && l > L[q + 1]) q++; const w = L[q + 1] - L[q]; return h[q] + (h[q + 1] - h[q]) * (w > 0.01 ? clamp((l - L[q]) / w, -0.6, 1.6) : 0); }
  place(s, l, k = this.runAt(s)) { const p = this.at(s); return [p.x - p.uz * l, p.y + this.height(this.row(s, k), l), p.z + p.ux * l]; }
  // [along, beside] of a point near s
  of(x, z, s) { let l = 0; const p = {}; for (let q = 0; q < 6; q++) { this.at(s, p); const dx = x - p.x, dz = z - p.z, a = dx * p.ux + dz * p.uz; l = -dx * p.uz + dz * p.ux; s += a; if (Math.abs(a) < 0.002) break; } return [s, l]; }
  part(s) { const P = this.parts; let i = 0; while (i < P.length - 1 && s >= P[i].to) i++; return P[i]; }
}
export function open(items) {
  const [head] = items, D = Object.fromEntries(Object.keys(head.data).map(k => [k, head.data[k].array])); if (!D.rim) for (const k of ['rim', 'walk', 'curb']) D[k] = new Uint8Array(D.xz.length); /* a recipe from before the streets' bridges */ if (!D.lip) { D.lip = new Int8Array(D.xz.length); D.hard = new Uint8Array(D.xz.length); } const roads = head.roads.map(m => m && new Road(m, D)); for (const r of roads) if (r) r.bents = [];
  // Bents: where the columns stand; l: metres beside the line, foot: the ground there, cap: the ends of the beam across, t: how far along the road their line moves for every metre to the right, guard: cars pass close by.
  const { bi, bs, bl } = D, m = bs.length / (bi.length / 4 || 1); for (let i = 0, q = 0; i * 4 < bi.length; i++) { const [road, work, n, how] = bi.subarray(i * 4, i * 4 + 4), [s, deep, ch, c0, c1, t = 0] = bs.subarray(i * m, i * m + m), l = [], foot = []; for (let k = 0; k < n; k++, q += 2) { l.push(bl[q]); foot.push(bl[q + 1]); } roads[road].bents.push({ s, work, deep, ch, l, foot, cap: how & 1 ? [c0, c1] : null, hung: !!(how & 2), guard: !!(how & 4), t: Math.abs(t) < 0.02 ? 0 : t }); }
  for (const [id, s, dir, t, low] of head.ends) if (t && roads[id]) (roads[id].abut ??= []).push({ s, dir, t, low }); // walls at the ends that lie aslant
  return { D, roads, lines: head.lines, ends: head.ends, tubes: head.tubes ?? [], gear: head.gear ?? {}, fields: head.fields ?? [], tracks: head.tracks ?? [], dig: head.dig ?? [], marks: head.marks ?? [], total: head.total };
}
