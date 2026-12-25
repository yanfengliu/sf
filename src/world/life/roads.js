// The streets for whoever drives on the page: lanes, the curves across the junctions, stop lines, lights. From public/world/life/roads.bin (tools/bake/life/lanes.mjs). No three.js: it runs in the helper of the page and in Node.
//   const R = new Roads(items)          a link is a street in one direction: number of the street * 2, + 1 from b to a
//   R.exits(link)                       the links one may go on with at its end, the straightest first, turning round last
//   R.code(links) / R.read(...)         a way as numbers of exits, and back
//   R.lane(link, i)                     → piece from behind the junction to the stop line, i = 0 the lane next to the middle
//   R.curve(link, i, next, j)           → piece across the junction
//   piece = { id, x, z, s, v, n, len, q }     corners, metres along, speed one can drive there; q: whoever is on it, the first one first (driving.js); lanes also have ins: the curves that lead into them, and keep: [from, to] where people cross
//   R.clash(A, B)                       → [from, to on A, from, to on B] where two curves come closer than those on them are wide, or null
//   const P = new Paths(items)          the same streets for bicycles (tools/bake/life/bikes.mjs): one line in each direction, at the edge or in the painted lane; P.grade(link) how steep it goes up; legs(grade, motor) how fast one rides there, m/s
export const TURN = { left: 0, ahead: 1, right: 2, back: 3 }, SIGN = { none: 0, stop: 1, light: 2 };
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SLOW = 1.5 /* m/s² when slowing down for a bend */, STEP = 1.3;
export class Roads {
  constructor(items) {
    const of = n => Object.fromEntries(Object.entries(items.find(i => i.name === n).data).map(([k, v]) => [k, v.array ?? v])), E = of('edges'), N = of('nodes'); Object.assign(this, { nx: N.nx, a: E.ea, b: E.eb, f: E.ef, p: E.ep, el: E.el, eh: E.eh, eo: E.eo, kind: E.ek, ev: E.ev, et: E.et, es: E.es, eg: E.eg, y: E.ey ?? null, xf: E.xf ?? null, xs: E.xs, stamp: items.find(i => i.name === 'nodes').stamp ?? 0 }); const m = this.m = E.ea.length, n = this.n = N.nx.length / 2; this.len = new Float32Array(m); this.pieces = new Map(); this.list = []; this.pairs = new Map(); this.lit = null; this.lights = new Map();
    for (let e = 0; e < m; e++) { let d = 0; for (let i = E.ef[e] + 1; i < E.ef[e + 1]; i++) d += hyp(E.ep[i * 2] - E.ep[i * 2 - 2], E.ep[i * 2 + 1] - E.ep[i * 2 - 1]); this.len[e] = d; }
    const first = this.first = new Uint32Array(n + 1); for (let l = 0; l < m * 2; l++) if (this.lanes(l)) first[this.from(l) + 1]++; for (let v = 0; v < n; v++) first[v + 1] += first[v]; this.next = new Uint32Array(first[n]); { const at = first.slice(0, n); for (let l = 0; l < m * 2; l++) if (this.lanes(l)) this.next[at[this.from(l)]++] = l; }
    const into = this.into = new Uint32Array(n + 1); for (let l = 0; l < m * 2; l++) if (this.lanes(l)) into[this.to(l) + 1]++; for (let v = 0; v < n; v++) into[v + 1] += into[v]; this.come = new Uint32Array(into[n]); { const at = into.slice(0, n); for (let l = 0; l < m * 2; l++) if (this.lanes(l)) this.come[at[this.to(l)]++] = l; } this.ex = new Array(m * 2);
    // Stubs: a cross street that begins with a piece of a few metres, up to a mere joint. lead: such a piece towards the junction → the link before it; tail: away from the junction → the link behind it; clear: link * 2 + end → metres to stay away from there.
    // Nobody waits or turns in the middle of the crossing then: the lane of a stub lies where the one before it ends or the one behind it begins.
    this.lead = new Map(); this.tail = new Map(); this.clear = new Map(); const arms = v => { const s = new Set(); for (let i = first[v]; i < first[v + 1]; i++) s.add(this.next[i] >> 1); for (let i = into[v]; i < into[v + 1]; i++) s.add(this.come[i] >> 1); return [...s]; };
    for (let e = 0; e < m; e++) { if (this.len[e] >= 9 || E.ek[e] < 2 || E.eg[e] & 4) continue; for (const v of [E.ea[e], E.eb[e]]) { const w = v === E.ea[e] ? E.eb[e] : E.ea[e], A = arms(v), J = arms(w); if (v === w || A.length < 3 || J.length !== 2) continue; const b = J[0] === e ? J[1] : J[0], out = v === E.ea[e] ? e * 2 : e * 2 + 1, on = E.ea[b] === w ? b * 2 : b * 2 + 1; if (this.len[b] < 16) continue;
      const [dx, dz] = this.heading(out, 0); let half = 4; for (const x of A) if (x !== e) { const [ax, az] = this.heading(E.ea[x] === v ? x * 2 : x * 2 + 1, 0); if (Math.abs(ax * dz - az * dx) > 0.5) half = Math.max(half, (E.eh[x * 2] + E.eh[x * 2 + 1]) / 20); } const need = clamp(half + 4, 8, 14) - this.len[e];
      if (this.lanes(out) && this.lanes(on)) { this.tail.set(out, on); this.clear.set(on * 2, need + 3); } if (this.lanes(out ^ 1) && this.lanes(on ^ 1)) { this.lead.set(out ^ 1, on ^ 1); this.clear.set((on ^ 1) * 2 + 1, need); } } }
  }
  corners(l) { const e = l >> 1, i0 = this.f[e], n = this.f[e + 1] - i0, p = this.p, o = []; for (let i = 0; i < n; i++) { const k = l & 1 ? i0 + n - 1 - i : i0 + i; o.push([p[k * 2], p[k * 2 + 1], this.y ? this.y[k] : 0]); } return o; }
  get base() { return 0; } // numbers of the pieces: those of the bicycles lie above, so that clash() can take one of each
  get wide() { return 1.175; } // half of what two cars keep between their middles
  get aside() { return 2.6; } // m/s² sideways that people bear in a bend
  from(l) { return l & 1 ? this.b[l >> 1] : this.a[l >> 1]; }
  to(l) { return l & 1 ? this.a[l >> 1] : this.b[l >> 1]; }
  lanes(l) { return this.el[l]; } // columns: ahead, back
  sign(l) { const s = this.es[l >> 1]; return l & 1 ? s & 3 : s >> 2 & 3; }
  speed(l) { return this.ev[l >> 1] / 10; }
  deck(l) { return (this.eg[l >> 1] & 2) !== 0; }
  // Whose street is the bigger one: 0 freeway … 7; a ramp gives way like the smallest.
  rank(l) { const e = l >> 1; return this.eg[e] & 4 ? 6.5 : this.kind[e]; }
  // Seconds the simulation allows for a link, about: only the shares of a trip matter.
  cost(l) { return this.len[l >> 1] / this.speed(l) + (this.sign(l) ? 5 : 0); }
  // Direction at the beginning (end 0) or the end (1) of a link, over eight metres.
  heading(l, end) { const e = l >> 1, i0 = this.f[e], i1 = this.f[e + 1] - 1, p = this.p, near = end === (l & 1) ? i0 : i1, step = near === i0 ? 1 : -1; let d = 0, k = near; while (k !== (step > 0 ? i1 : i0) && d < 8) { d += hyp(p[(k + step) * 2] - p[k * 2], p[(k + step) * 2 + 1] - p[k * 2 + 1]); k += step; } const s = end ? 1 : -1, dx = (p[near * 2] - p[k * 2]) * s, dz = (p[near * 2 + 1] - p[k * 2 + 1]) * s, L = hyp(dx, dz) || 1; return [dx / L, dz / L]; }
  // Degrees one turns from one link into the next: to the right is positive.
  bend(l, m) { const [ax, az] = this.heading(l, 1), [bx, bz] = this.heading(m, 0); return Math.atan2(ax * bz - az * bx, ax * bx + az * bz) * 57.2958; }
  exits(l) { let o = this.ex[l]; if (o) return o; const v = this.to(l), r = []; for (let i = this.first[v]; i < this.first[v + 1]; i++) { const m = this.next[i]; r.push([m, m === (l ^ 1) ? 999 : Math.abs(this.bend(l, m))]); } r.sort((p, q) => p[1] - q[1] || p[0] - q[0]); return this.ex[l] = r.map(q => q[0]); }
  // A number for the order of all exits: trips written as turns hold as long as it stays the same.
  mark() { let h = 7; for (let l = 0; l < this.m * 2; l++) if (this.lanes(l)) { const o = this.exits(l); h = Math.imul(h ^ l * 8 + o.length, 0x01000193) >>> 0; for (const m of o) h = Math.imul(h ^ m, 0x01000193) >>> 0; } return h; }
  turn(l, m) { if (m === (l ^ 1)) return TURN.back; const d = this.bend(l, m); return Math.abs(d) > 150 ? TURN.back : d > 38 ? TURN.right : d < -38 ? TURN.left : TURN.ahead; }
  code(links) { const o = []; for (let i = 1; i < links.length; i++) { const k = this.exits(links[i - 1]).indexOf(links[i]); if (k < 0) return null; o.push(k); } return o; }
  read(l, C, from, to, out, at) { out[at++] = l; for (let i = from; i < to; i++) { l = this.exits(l)[C[i]]; out[at++] = l; } return at; }

  // ---- pieces of road
  piece(x, z, top, y = null) {
    const n = x.length, s = new Float32Array(n), v = new Float32Array(n); for (let i = 1; i < n; i++) s[i] = s[i - 1] + hyp(x[i] - x[i - 1], z[i] - z[i - 1]);
    // How much the way bends here: all corners within a metre and a half, over the length they stand for
    const w = new Float32Array(n), { aside } = this; for (let i = 1; i < n - 1; i++) { const ax = x[i] - x[i - 1], az = z[i] - z[i - 1], bx = x[i + 1] - x[i], bz = z[i + 1] - z[i]; w[i] = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)); }
    for (let i = 0; i < n; i++) { let a = i, b = i, k = w[i]; while (a > 0 && s[i] - s[a - 1] <= 1.5) k += w[--a]; while (b < n - 1 && s[b + 1] - s[i] <= 1.5) k += w[++b]; k /= clamp(s[b] - s[a] + (b < n - 1 ? s[b + 1] - s[b] : 0) / 2 + (a ? s[a] - s[a - 1] : 0) / 2, 3, 9); v[i] = Math.min(top, Math.sqrt(aside / Math.max(k, 1e-4))); }
    for (let i = n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * SLOW * (s[i + 1] - s[i]))); const p = { id: this.base + this.list.length, wide: this.wide, x: Float32Array.from(x), z: Float32Array.from(z), y, s, v, n, len: s[n - 1], q: [], link: -1, lane: 0, node: -1 }; this.list.push(p); return p;
  }
  // The middle line of a link between two places, moved to the right. That of a stub may lie on the street before or behind it.
  line(l, d0, d1, off) {
    let W = this.corners(l), d = 0; const L0 = this.len[l >> 1], b = d0 < 0 ? this.lead.get(l) : undefined, c = d1 > L0 ? this.tail.get(l) : undefined; if (b !== undefined) { W = [...this.corners(b).slice(0, -1), ...W]; d = -this.len[b >> 1]; } if (c !== undefined) W = [...W, ...this.corners(c).slice(1)]; const n = W.length, at = i => W[i], P = []; let A = at(0); const cut = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    for (let i = 1; i < n; i++) { const B = at(i), L = hyp(B[0] - A[0], B[1] - A[1]); if (d + L > d0 && !P.length) P.push(cut(A, B, clamp((d0 - d) / (L || 1), 0, 1))); if (P.length) { if (d + L >= d1) { P.push(cut(A, B, clamp((d1 - d) / (L || 1), 0, 1))); break; } P.push(B); } d += L; A = B; } if (P.length < 2) { const a = at(n - 2), b = at(n - 1); P.length = 0; P.push(a, b); }
    const x = [], z = [], y = []; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], c = P[i]; let ax = c[0] - a[0], az = c[1] - a[1], bx = b[0] - c[0], bz = b[1] - c[1]; const la = hyp(ax, az), lb = hyp(bx, bz); if (la < 1e-6) { ax = bx; az = bz; } else { ax /= la; az /= la; } if (lb < 1e-6) { bx = ax; bz = az; } else { bx /= lb; bz /= lb; if (la < 1e-6) { ax = bx; az = bz; } } let mx = ax + bx, mz = az + bz; const m = hyp(mx, mz) || 1; mx /= m; mz /= m; const k = off / Math.max(0.6, mx * ax + mz * az); const X = c[0] - mz * k, Z = c[1] + mx * k; if (x.length && hyp(X - x[x.length - 1], Z - z[z.length - 1]) < 0.05 && i < P.length - 1) continue; x.push(X); z.push(Z); y.push(c[2]); }
    // A corner just before the end, moved to the side, can lie beyond that end: then the last bit would lead backwards
    const cut2 = i => { x.splice(i, 1); z.splice(i, 1); y.splice(i, 1); }; while (x.length > 2 && hyp(x[x.length - 1] - x[x.length - 2], z[x.length - 1] - z[x.length - 2]) < 1.2) cut2(x.length - 2); while (x.length > 2 && hyp(x[1] - x[0], z[1] - z[0]) < 1.2) cut2(1); return { x, z, y };
  }
  off(l, i) { const e = l >> 1; return (this.eo[e * 3 + (l & 1)] + i * this.eo[e * 3 + 2]) / 100; }
  narrow(l) { return (this.eg[l >> 1] & 8) !== 0; } // parked cars leave room for one direction at a time
  // Metres from the beginning of a link to where its lanes begin, and to the stop line.
  span(l) { const e = l >> 1, L = this.len[e], [a, b] = l & 1 ? [this.et[e * 4 + 3], this.et[e * 4]] : [this.et[e * 4 + 1], this.et[e * 4 + 2]], d0 = a / 10, d1 = L - b / 10; return d1 - d0 > 0.6 ? [d0, d1] : [clamp((d0 + d1) / 2 - 0.3, 0, Math.max(0, L - 0.6)), clamp((d0 + d1) / 2 + 0.3, Math.min(L, 0.6), L)]; }
  lane(l, i) {
    const k = l * 8 + i; let p = this.pieces.get(k); if (p) return p; let [d0, d1] = this.span(l); const e = l >> 1, all = this.len[e], cross = []; if (this.xf) { const hr = this.eh[e * 2] / 10, hl = this.eh[e * 2 + 1] / 10, o = this.off(l, i) * (l & 1 ? -1 : 1), u = (o + hl / 2) / Math.max(1, (hr + hl) / 2); for (let w = this.xf[e]; w < this.xf[e + 1]; w++) { const r = this.xs[w * 2] / 10, a = this.xs[w * 2 + 1] / 10, s = a + (r - a) * clamp(u, -0.6, 1.6); cross.push(l & 1 ? all - s : s); } let end = d1, from = d0; for (const s of cross) { if (s > d1 - 9 && s < d1 + 4 && s - 2.4 < end) end = s - 2.4; if (s < d0 + 9 && s > d0 - 4 && s + 1.6 > from) from = s + 1.6; } if (end - from > 4) { d0 = from; d1 = end; } }
    let stop = d1; { const c0 = this.clear.get(l * 2), c1 = this.clear.get(l * 2 + 1), a = this.lead.get(l), b = this.tail.get(l); if (c0 !== undefined) d0 = Math.max(d0, Math.min(c0, all * 0.3)); if (c1 !== undefined) { stop = Math.min(d1, Math.max(all - c1, all * 0.7)); d1 = stop - 3.2; } if (a !== undefined) { d1 = this.lane(a, Math.min(i, this.lanes(a) - 1)).stop - this.len[a >> 1]; d0 = d1 - 2; } else if (b !== undefined) { d1 = all + this.lane(b, Math.min(i, this.lanes(b) - 1)).d0 - 1.2; d0 = d1 - 2; } }
    const q = this.line(l, d0, d1, this.off(l, i)); p = this.piece(q.x, q.z, this.speed(l), this.deck(l) && this.y ? Float32Array.from(q.y) : null); p.link = l; p.lane = i; p.d0 = d0; p.stop = stop; p.node = this.to(l); p.ins = []; p.keep = []; for (const c of cross) { const s = c - d0; if (s > -1 && s < p.len + 1.5) p.keep.push([Math.max(0, s - 1.7), s + 1.7]); } p.keep.sort((a, b) => a[0] - b[0]); this.pieces.set(k, p); return p;
  }
  curve(l, i, m, j) {
    const k = (l * 8 + i) * 524288 + m * 8 + j; let p = this.pieces.get(k); if (p) return p; const A = this.lane(l, i), B = this.lane(m, j), a = A.n - 1, x0 = A.x[a], z0 = A.z[a], x1 = B.x[0], z1 = B.z[0], d0 = this.dirOf(A, a), d1 = this.dirOf(B, 0), D = hyp(x1 - x0, z1 - z0), cr = d0[0] * d1[1] - d0[1] * d1[0], th = Math.abs(Math.atan2(cr, d0[0] * d1[0] + d0[1] * d1[1])); let h0 = D * 0.38, h1 = h0, g0 = 0, g1 = 0;
    if (th > 2.6) h0 = h1 = Math.max(D * 0.67, 4); else if (Math.abs(cr) > 0.12) { const wx = x1 - x0, wz = z1 - z0, t = (wx * d1[1] - wz * d1[0]) / cr, u = (wx * d0[1] - wz * d0[0]) / cr, c = 4 / 3 * Math.tan(th / 4) / Math.tan(th / 2); if (t > 0.3 && u < -0.3) { const w = Math.min(t, -u); h0 = h1 = w * c; g0 = t - w; g1 = -u - w; } } // a round arc between the two lines, as wide as there is room; what is longer on one side is straight
    const x = [], z = [], X0 = x0 + d0[0] * g0, Z0 = z0 + d0[1] * g0, X1 = x1 - d1[0] * g1, Z1 = z1 - d1[1] * g1, n0 = Math.ceil(g0 / STEP - 0.2), n1 = Math.ceil(g1 / STEP - 0.2), n2 = Math.max(2, Math.ceil(hyp(X1 - X0, Z1 - Z0) * (1 + th * 0.12) / STEP)); for (let q = 0; q < n0; q++) { x.push(x0 + (X0 - x0) * q / n0); z.push(z0 + (Z0 - z0) * q / n0); }
    for (let q = n0 > 0 || g0 < 0.01 ? 0 : 1; q <= n2; q++) { const t = q / n2, r = 1 - t, a0 = r * r * r, a1 = 3 * r * r * t, a2 = 3 * r * t * t, a3 = t * t * t; x.push(X0 * a0 + (X0 + d0[0] * h0) * a1 + (X1 - d1[0] * h1) * a2 + X1 * a3); z.push(Z0 * a0 + (Z0 + d0[1] * h0) * a1 + (Z1 - d1[1] * h1) * a2 + Z1 * a3); } for (let q = 1; q <= n1; q++) { x.push(X1 + (x1 - X1) * q / n1); z.push(Z1 + (z1 - Z1) * q / n1); } x[0] = x0; z[0] = z0; const n = x.length - 1; x[n] = x1; z[n] = z1;
    let y = null; if (A.y || B.y) { const ya = A.y ? A.y[a] : NaN, yb = B.y ? B.y[0] : NaN; if (ya === ya && yb === yb) y = Float32Array.from(x, (_, q) => ya + (yb - ya) * q / n); } p = this.piece(x, z, Math.max(this.speed(l), this.speed(m)), y); p.link = m; p.lane = j; p.node = this.to(l); p.curve = true; p.from = A; p.turn = this.turn(l, m); (B.ins ??= []).push(p); this.pieces.set(k, p); return p;
  }
  dirOf(p, i) { const a = Math.max(0, i - 1), b = Math.min(p.n - 1, i + 1), dx = p.x[b] - p.x[a], dz = p.z[b] - p.z[a], l = hyp(dx, dz) || 1; return [dx / l, dz / l]; }
  // The lane one comes into: right turns into the right one, left turns into the left one, straight on into the one that lies ahead.
  onto(l, i, m) { const n = this.lanes(m), t = this.turn(l, m); if (n < 2) return 0; if (t === TURN.right) return n - 1; if (t !== TURN.ahead) return 0; const A = this.lane(l, i), a = A.n - 1, [dx, dz] = this.dirOf(A, a); let best = 0, low = 1e9; for (let j = 0; j < n; j++) { const B = this.lane(m, j), d = Math.abs((B.x[0] - A.x[a]) * -dz + (B.z[0] - A.z[a]) * dx); if (d < low - 0.3) { low = d; best = j; } } return best; }
  // The point of the middle line m metres from the beginning of a link; and where on a piece one is nearest to a point.
  point(l, m) { const e = l >> 1, i1 = this.f[e + 1] - 1, p = this.p; let u = l & 1 ? this.len[e] - m : m; for (let i = this.f[e]; i < i1; i++) { const x = p[i * 2], z = p[i * 2 + 1], dx = p[i * 2 + 2] - x, dz = p[i * 2 + 3] - z, d = hyp(dx, dz); if (u <= d || i === i1 - 1) { const t = clamp(u / (d || 1), 0, 1); return [x + dx * t, z + dz * t]; } u -= d; } return [p[i1 * 2], p[i1 * 2 + 1]]; }
  find(p, x, z) { let b = 1e9, s = 0; for (let i = 1; i < p.n; i++) { const ax = p.x[i - 1], az = p.z[i - 1], dx = p.x[i] - ax, dz = p.z[i] - az, w = dx * dx + dz * dz, t = w ? clamp(((x - ax) * dx + (z - az) * dz) / w, 0, 1) : 0, d = hyp(x - ax - dx * t, z - az - dz * t); if (d < b) { b = d; s = p.s[i - 1] + (p.s[i] - p.s[i - 1]) * t; } } return s; }
  // A place on a piece.
  at(p, s, o) { const S = p.s, n = p.n; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const u = (s - S[a]) / (S[b] - S[a] || 1); o.x = p.x[a] + (p.x[b] - p.x[a]) * u; o.z = p.z[a] + (p.z[b] - p.z[a]) * u; o.v = p.v[a] + (p.v[b] - p.v[a]) * clamp(u, 0, 1); o.dx = p.x[b] - p.x[a]; o.dz = p.z[b] - p.z[a]; o.y = p.y ? p.y[a] + (p.y[b] - p.y[a]) * clamp(u, 0, 1) : NaN; return o; }
  clash(A, B) {
    if (A === B) return null; const k = A.id * 1048576 + B.id; let r = this.pairs.get(k); if (r !== undefined) return r; const near = (A.wide + B.wide) ** 2; let a0 = 1e9, a1 = -1, b0 = 1e9, b1 = -1; for (let i = 0; i < A.n; i++) for (let j = 0; j < B.n; j++) { const dx = A.x[i] - B.x[j], dz = A.z[i] - B.z[j]; if (dx * dx + dz * dz > near) continue; if (A.s[i] < a0) a0 = A.s[i]; if (A.s[i] > a1) a1 = A.s[i]; if (B.s[j] < b0) b0 = B.s[j]; if (B.s[j] > b1) b1 = B.s[j]; } r = a1 < 0 ? null : [a0, a1, b0, b1]; this.pairs.set(k, r); this.pairs.set(B.id * 1048576 + A.id, r && [b0, b1, a0, a1]); return r;
  }

  // ---- the lights that are drawn: at (x, z), d (direction of the busier street), length of a round and of both slots, seconds walkers go ahead, when the round begins
  setLights(L) { this.lit = L; this.lights.clear(); const g = this.grid = new Map(); if (L) for (let i = 0; i < L.round.length; i++) { const k = Math.floor(L.at[i * 2] / 40) * 4096 + Math.floor(L.at[i * 2 + 1] / 40), l = g.get(k); if (l) l.push(i); else g.set(k, [i]); } }
  light(l) { let q = this.lights.get(l); if (q !== undefined) return q; q = null; const L = this.lit; if (L) { const v = this.to(l), x = this.nx[v * 2], z = this.nx[v * 2 + 1], i = Math.floor(x / 40), j = Math.floor(z / 40), [dx, dz] = this.heading(l, 1); let low = 32; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of this.grid.get((i + a) * 4096 + j + b) ?? []) { const d = hyp(L.at[k * 2] - x, L.at[k * 2 + 1] - z); if (d < low) { low = d; q = { no: k, street: Math.abs(dx * L.d[k * 2] + dz * L.d[k * 2 + 1]) > 0.7 ? 0 : 1 }; } } } this.lights.set(l, q); return q; }
  // What it shows at t (clock of the page): 0 red, 1 yellow, 2 green. left: seconds until that changes. The same rule as Plan in things/signals.js.
  shows(q, t, o) { const L = this.lit, k = q.no, round = L.round[k], a = L.a[k], b = L.b[k], u = (((t - L.from[k]) % round) + round) % round, own = q.street ? u - a : u, slot = q.street ? b : a, stop = slot - 4.6; if (own < 0 || own >= slot) { o.left = (own < 0 ? -own : round - own) + L.ahead[k]; return 0; } if (own < L.ahead[k]) { o.left = L.ahead[k] - own; return 0; } if (own < stop) { o.left = stop - own; return 2; } if (own < stop + 3.4) { o.left = stop + 3.4 - own; return 1; } o.left = round; return 0; }
}

// How fast one rides where the street rises by this much (0.05: five metres in a hundred), with the legs alone or with a motor: 85 watts on the flat, up to 160 uphill, the motor adds 330 up to its limit; against weight, tyres and air. Downhill they let it roll and brake where it gets steep.
export function legs(g, motor = 0) {
  if (g < -0.012) return Math.min(g < -0.14 ? 5 : g < -0.09 ? 6.5 : 7.8, 5.3 + (-g - 0.012) * 55); const P = 85 + 75 * Math.min(1, Math.max(0, g) / 0.04) + (motor ? 330 : 0), F = (motor ? 100 : 85) * 9.81 * (Math.max(0, g) + 0.008); let a = 0, b = 12; for (let i = 0; i < 14; i++) { const v = (a + b) / 2; if (F * v + 0.33 * v * v * v < P) a = v; else b = v; } return clamp(a, 1.4, motor ? 6.6 : 5.3);
}
export class Paths extends Roads {
  constructor(items) { super(items); const q = items.find(i => i.name === 'bikes'), d = k => q.data[k].array ?? q.data[k]; this.bikes = !!q; if (q) Object.assign(this, { bo: d('bo'), bg: d('bg'), bl: d('bl') }); }
  get base() { return 524288; }
  get wide() { return 0.47; }
  get aside() { return 2.1; } // they lean by twelve degrees at most
  lanes(l) { return this.el[l] ? 1 : 0; }
  off(l) { return this.bo[l] / 100; }
  // The line ends before a corner, and begins behind it, where there is room for a turn of three metres; and early enough for a gentle swerve where it lies farther to the side in the next street.
  span(l) {
    const old = (this.cut ??= new Map()).get(l); if (old) return old; const q = super.span(l), L = this.len[l >> 1], all = q[1] - q[0]; if (!this.bikes) return q; let a = q[0], b = q[1]; for (const m of this.exits(l)) if (m !== (l ^ 1)) b = Math.min(b, L + this.meet(l, m)[0]); const v = this.from(l); for (let i = this.into[v]; i < this.into[v + 1]; i++) { const k = this.come[i]; if (k !== (l ^ 1)) a = Math.max(a, this.meet(k, l)[1]); }
    const least = Math.min(all, Math.max(4, all * 0.4)); if (b - a < least) { const f = (all - least) / Math.max(0.01, all - (b - a)); a = q[0] + (a - q[0]) * f; b = q[1] + (b - q[1]) * f; } const r = [a, b]; this.cut.set(l, r); return r;
  }
  // Metres from the junction to where a turn from l into m should leave the line of l (below zero: before it) and reach that of m.
  meet(l, m) {
    const [ax, az] = this.heading(l, 1), [bx, bz] = this.heading(m, 0), p = this.off(l), q = this.off(m), cr = ax * bz - az * bx, on = ax * bx + az * bz, wx = -bz * q + az * p, wz = bx * q - ax * p; if (on < -0.94) return [9, -9]; if (Math.abs(cr) < 0.35 && on > 0) { const w = Math.min(7, Math.sqrt(40 * Math.abs(wx * az - wz * ax)) / 2); return [-w, w]; }
    const T = Math.min(5, 3.2 * Math.tan(Math.abs(Math.atan2(cr, on)) / 2)); return [(wx * bz - wz * bx) / cr - T, -(ax * wz - az * wx) / cr + T];
  }
  painted(l) { return (this.bl[l >> 3] >> (l & 7) & 1) !== 0; }
  grade(l) { return (l & 1 ? -this.bg[l >> 1] : this.bg[l >> 1]) / 100; }
  speed(l) { return Math.max(legs(this.grade(l)), legs(this.grade(l), 1)); } // the fastest of them; each one's own legs: driving.js
  cost(l) { return this.len[l >> 1] / legs(this.grade(l)) + (this.sign(l) ? 5 : 0); }
}
