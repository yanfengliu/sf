// The surface of an old pollard as a distance: how far a place is from the wood. All arms grow together into one skin; on it sit what a hundred winters of cutting leave behind: rings that bulge one above the other, a collar of warts under the head, scars with a healed rim and grey wood in the middle, knuckles, and on every fist knobs and the stubs of last winter's rods.
// Only for the helper that builds the wood seen from close by (net.js, wood.worker.js).
import { add, cross, dirOf, len, mul, noise, norm, orth, rng, sub } from '../util.js';

const CELL = 0.20, ROOM = 0.105, TAU = Math.PI * 2; // the wood is sorted into cubes of CELL; each knows what comes within ROOM of it
const key = (i, j, k) => (i + 512) + (j + 512) * 1024 + (k + 512) * 1048576, sat = x => x < 0 ? 0 : x > 1 ? 1 : x, step = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// How far the nearest of many scattered points is, in cells: what lies round each of them stands out like a dome, packed side by side as warts are on a burl.
const roll = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return (h ^ h >>> 15) >>> 0; };
function dome(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let m = 9; for (let a = i - 1; a < i + 2; a++) for (let b = j - 1; b < j + 2; b++) for (let c = k - 1; c < k + 2; c++) { const h = roll(a, b, c), u = a + (h & 1023) / 1023 - x, v = b + (h >>> 10 & 1023) / 1023 - y, w = c + (h >>> 20 & 1023) / 1023 - z, d = u * u + v * v + w * w; if (d < m) m = d; } return 1 - Math.min(1, m); }
const smin = (a, b, k) => { const h = k - Math.abs(a - b); return h <= 0 ? Math.min(a, b) : Math.min(a, b) - h * h / (4 * k); };

export class Form {
  constructor({ S, fists, knots, fork, R0 }, seed) {
    const N = S.n, r = rng(seed + 991); Object.assign(this, { S, fork, R0, seed, cubes: new Map(), warts: [], scars: [], stubs: [] });
    // Pieces of wood, one chain after the other. A side branch begins inside its parent, no thicker than itself.
    const seg = []; N.forEach((q, i) => { if (q.par < 0) return; const p = N[q.par], own = p.chain === q.chain, rb = q.r * q.b, ra = own ? p.r * p.b : rb * 1.18, d = sub(q.p, p.p); seg.push({ p: q.par, a: p.p, d, l2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 + 1e-12, ra, rb, c: q.chain, i, k0: own ? p.knot : q.knot, k1: q.knot }); }); seg.sort((a, b) => a.c - b.c || a.i - b.i); this.seg = seg;
    const F = this.f = new Float64Array(seg.length * 11); seg.forEach((s, j) => { const b = seg[j - 1], e = seg[j + 1], m0 = b?.c === s.c && b.i === s.p ? (s.rb - b.ra) / 2 : s.rb - s.ra, m1 = e?.c === s.c && e.p === s.i ? (e.rb - s.ra) / 2 : s.rb - s.ra; F.set([...s.a, ...s.d, 1 / s.l2, s.ra, s.rb, m0, m1], j * 11); }); // thickness runs on smoothly from piece to piece
    this.c = Int32Array.from(seg, s => s.c); this.trunk(N.filter(q => q.chain === 0));
    seg.forEach((s, j) => this.sort('seg', j, s.a, add(s.a, s.d), Math.max(s.ra, s.rb)));
    this.rings = []; for (let y = r.r(0.16, 0.3); y < fork - 0.12; y += r.r(0.15, 0.30)) this.rings.push({ y, w: r.r(0.035, 0.07), amp: r.r(0.006, 0.019), a: r() * TAU, k: r.r(0.25, 0.75) });
    this.lobes = [r() * TAU, r() * TAU, 2.5 + 0.5 * r.i(2)];
    this.adorn(r, N, fists, knots);
  }
  // Axis, thickness and knots of the trunk by height, smoothed over a hand's breadth: taken piece by piece it would crease where the foot spreads.
  trunk(Q) {
    const A = Q.map(q => [q.p[1], q.p[0], q.p[2], q.r * q.b, q.knot]).sort((a, b) => a[0] - b[0]), n = Math.ceil((A.at(-1)[0] - A[0][0]) / 0.02) + 1, at = y => { let i = 0; while (i < A.length - 2 && A[i + 1][0] < y) i++; const a = A[i], b = A[i + 1], t = sat((y - a[0]) / (b[0] - a[0])); return a.map((v, c) => v + (b[c] - v) * t); }, raw = Array.from({ length: n }, (_, i) => at(A[0][0] + i * 0.02));
    this.low = A[0][0]; this.high = A.at(-1)[0]; this.T = raw.map((_, i) => { const o = [0, 0, 0, 0]; let w = 0; for (let j = -7; j <= 7; j++) { const g = Math.exp(-j * j / 12), q = raw[Math.max(0, Math.min(n - 1, i + j))]; w += g; for (let c = 0; c < 4; c++) o[c] += g * q[c + 1]; } return o.map(v => v / w); });
  }
  stemAt(y) { const e = (Math.max(this.low, Math.min(this.high, y)) - this.low) / 0.02, i = Math.min(this.T.length - 2, Math.floor(e)), t = e - i, a = this.T[i], b = this.T[i + 1]; this.sx = a[0] + (b[0] - a[0]) * t; this.sz = a[1] + (b[1] - a[1]) * t; this.sr = a[2] + (b[2] - a[2]) * t; this.sk = a[3] + (b[3] - a[3]) * t; }
  sort(kind, j, a, b, q) { const e = q + ROOM, lo = [0, 1, 2].map(c => Math.floor((Math.min(a[c], b[c]) - e) / CELL)), hi = [0, 1, 2].map(c => Math.floor((Math.max(a[c], b[c]) + e) / CELL)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); let o = this.cubes.get(k); if (!o) this.cubes.set(k, o = { seg: [], warts: [], scars: [], stubs: [] }); o[kind].push(j); } }
  cube(x, y, z) { return this.cubes.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))); }
  // The bare limbs, grown together: of every chain the piece whose middle is nearest, and how thick it is there.
  limbs(o, x, y, z) {
    const L = o.seg, F = this.f, C = this.c; let d = 1, rd = 0, kd = 0, td = 0, c = -1, m = 1e9, mj = -1, mt = 0, mX = 0, mZ = 0, best = 1; this.at = -1;
    for (let n = 0; n <= L.length; n++) {
      const j = n < L.length ? L[n] : -1, cj = j < 0 ? -2 : C[j];
      if (cj !== c) { if (c >= 0) { const q = mj * 11, t = mt, t2 = t * t, t3 = t2 * t; let rr = (2 * t3 - 3 * t2 + 1) * F[q + 7] + (t3 - 2 * t2 + t) * F[q + 9] + (3 * t2 - 2 * t3) * F[q + 8] + (t3 - t2) * F[q + 10], l = Math.sqrt(m), dc = l - rr; const g = this.seg[mj], tt = g.c === 0 ? 1 : 0; let kk = g.k0 + (g.k1 - g.k0) * t; if (tt) { this.stemAt(y); mX = x - this.sx; mZ = z - this.sz; const over = Math.max(0, y - this.high); rr = this.sr; dc = Math.sqrt(mX * mX + mZ * mZ + over * over) - rr; kk = this.sk; } if (dc < best) { best = dc; this.at = mj; this.t = t; this.rr = rr; } if (tt) { this.X = mX; this.Z = mZ; } // what follows from thickness and knots goes over smoothly from limb to limb
        if (d >= 1) { d = dc; rd = rr; kd = kk; td = tt; } else { const k = 0.012 + 0.55 * Math.min(rr, rd), w = sat(0.5 + 0.5 * (d - dc) / k); rd += (rr - rd) * w; kd += (kk - kd) * w; td += (tt - td) * w; d = smin(d, dc, k); } } c = cj; m = 1e9; if (j < 0) break; }
      const q = j * 11, u = x - F[q], v = y - F[q + 1], w = z - F[q + 2], a = F[q + 3], b = F[q + 4], e = F[q + 5]; let t = (u * a + v * b + w * e) * F[q + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t; const X = u - a * t, Y = v - b * t, Z = w - e * t, l = X * X + Y * Y + Z * Z; if (l < m) { m = l; mj = j; mt = t; mX = X; mZ = Z; }
    }
    this.r = rd; this.k = kd; this.stem = td; return d;
  }
  // How knotted the wood is at a place on it, 0 to 1: patches with ragged borders, not bands.
  knotty(x, y, z) { const k = this.k; return k <= 0.02 ? 0 : step(0.34, 0.74, k + 0.42 * noise(x * 8.3, y * 8.3 + this.seed, z * 8.3) * (k < 0.9 ? 1 : 0.5)); }
  // ... with what the years have done to them.
  base(o, x, y, z) {
    let d = this.limbs(o, x, y, z); if (d > ROOM || d < -0.09) return d; const rr = this.r, s = this.seed; let e = 0.10 * rr * noise(x * 2.3 + s, y * 1.9, z * 2.3) + (0.19 - 0.11 * this.stem) * rr * noise(x * 6.1 + s, y * 4.6, z * 6.1) + 0.0035 * noise(x * 17, y * 13 + s, z * 17); const kn = d > -0.06 ? this.knotty(x, y, z) : 0;
    if (kn > 0) { const w = 0.35 * noise(x * 11, y * 11, z * 11); e += kn * Math.min(1, rr / 0.07) * (0.017 * dome(x * 19 + w, y * 19 + w, z * 19 + s) + 0.0065 * dome(x * 47 + s, y * 47 + w, z * 47) - 0.006); }
    const on = this.stem * (1 - step(this.fork - 0.10, this.fork + 0.12, y)); if (on > 0) { let f = 0;
      const a = Math.atan2(this.Z, this.X); for (const q of this.rings) { const t = (y - q.y + 0.03 * Math.sin(a + q.a * 3)) / q.w; if (t > -3 && t < 3) f += q.amp * Math.exp(-t * t) * (1 - q.k + q.k * Math.sin(a + q.a)); }
      const h = Math.max(0, y), g = Math.exp(-h / 0.17), b = Math.sin(a * this.lobes[2] + this.lobes[0] + 0.7 * noise(x * 3, y * 3, z * 3)); f += g * (0.058 * b * b * b * b + 0.012 * Math.sin(a * 2 + this.lobes[1])); f += 0.012 * Math.exp(-((y - 0.9) ** 2) / 0.35) * Math.sin(a * 3 + this.lobes[1] + y * 1.3); e += f * on;
    }
    return d - e;
  }
  dist(x, y, z) {
    const o = this.cube(x, y, z); if (!o) return 1; let d = o.seg.length ? this.base(o, x, y, z) : 1;
    for (const j of o.warts) { const w = this.warts[j], u = x - w.p[0], v = y - w.p[1], t = z - w.p[2], l = Math.sqrt(u * u + v * v + t * t) - w.r; if (l - d < w.k) d = smin(d, l, w.k); }
    for (const j of o.stubs) { const w = this.stubs[j], u = x - w.p[0], v = y - w.p[1], t = z - w.p[2], h = u * w.d[0] + v * w.d[1] + t * w.d[2], l = Math.max(Math.sqrt(Math.max(0, u * u + v * v + t * t - h * h)) - w.r * (1 + 0.5 * sat(1 - h / w.l)), h - w.l, -h - 0.02); d = smin(d, l, 0.004); }
    for (const j of o.scars) { const w = this.scars[j]; this.wound(w, x, y, z); const { h, a, b, q } = this; if (h < -w.r || h > w.r * 1.2 || q > 2.1) continue; const rim = (q - 1.14) / (q < 1.14 ? 0.30 : 0.44);
      d -= w.shut ? w.rim * 1.25 * Math.exp(-q * q * 1.3) - w.deep * 1.1 * Math.exp(-(((a + 0.16 * Math.sin(b * 2.6 + w.r * 999)) / (0.03 + 0.17 * Math.max(0, 1 - b * b))) ** 2)) * (1 - step(0.6, 1.0, Math.abs(b))) : w.rim * Math.exp(-rim * rim) * (1 + 0.35 * noise(x * 21, y * 21, z * 21)) - w.deep * (1 - step(0.60, 1.0, q)); } // shut: the rims have met, only a slit is left
    return d;
  }
  // Where a place lies within a scar: height above it, and across and along in parts of its size. No saw and no healing makes a circle.
  wound(w, x, y, z) { const u = x - w.p[0], v = y - w.p[1], t = z - w.p[2]; this.h = u * w.d[0] + v * w.d[1] + t * w.d[2]; const a = this.a = (u * w.x[0] + v * w.x[1] + t * w.x[2]) / w.r, b = this.b = (u * w.z[0] + v * w.z[1] + t * w.z[2]) / (w.r * w.long); this.q = Math.sqrt(a * a + b * b) * (1 + 0.16 * noise(a * 1.3 + w.r * 999, b * 1.3, 0) + 0.05 * noise(a * 3.7, b * 3.7, w.r * 999)); }
  // From a place in the air along d until the wood is met.
  hit(p, d, far = 0.5) { let t = 0; for (let n = 0; n < 60 && t < far; n++) { const x = p[0] + d[0] * t, y = p[1] + d[1] * t, z = p[2] + d[2] * t, o = this.cube(x, y, z), s = o?.seg.length ? this.base(o, x, y, z) : 0.05; if (s < 0.001) return [x, y, z]; t += Math.min(0.05, Math.max(0.0008, s * 0.8)); } return null; }
  normal(p, far = 0.004) { const g = [0, 1, 2].map(c => { const a = p.slice(), b = p.slice(); a[c] += far; b[c] -= far; const A = this.cube(...a), B = this.cube(...b); return (A ? this.base(A, ...a) : 1) - (B ? this.base(B, ...b) : 1); }); return norm(g); }
  // A spot on the skin beside the axis at p, seen along the direction d from outside.
  skin(p, d, rr) { const q = this.hit(add(p, d, rr * 1.9 + 0.05), mul(d, -1), rr * 2 + 0.1); return q && { p: q, n: this.normal(q) }; }
  wart(p, r, k) { const j = this.warts.length; this.warts.push({ p, r, k }); this.sort('warts', j, p, p, r + k); }
  stub(p, d, r, l) { const j = this.stubs.length; this.stubs.push({ p, d, r, l }); this.sort('stubs', j, p, add(p, d, l), r * 1.6); }
  scar({ p, n }, r, long, rim, deep, up = [0, 1, 0], shut = false) { const x = norm(cross(up, n)), ok = len(cross(up, n)) > 0.05, X = ok ? x : orth(n), j = this.scars.length; this.scars.push({ p, d: n, x: X, z: cross(X, n), r, long, rim, deep, shut }); this.sort('scars', j, p, p, r * 2.1 * Math.max(1, long)); }
  adorn(r, N, fists, knots) {
    const { fork, R0 } = this, trunk = N.filter(q => q.trunk && q.p[1] > 0), near = y => trunk.reduce((a, q) => Math.abs(q.p[1] - y) < Math.abs(a.p[1] - y) ? q : a), round = (y, a) => { const q = near(y); return this.skin([q.p[0], y, q.p[2]], dirOf(a, r.s(0.2)), q.r * q.b); };
    const S = []; // healed first, so that warts sit beside scars and not in them
    for (let k = 0, y = r.r(0.38, 0.55); y < fork - 0.1 && k < 12; k++, y += r.r(0.10, 0.26)) { const s = round(y, r() * TAU); if (s) S.push([s, r.r(0.026, 0.062), r.r(0.95, 1.45), r.r(0.007, 0.016), r.r(0.008, 0.022), undefined, r() < 0.45]); }
    N.forEach((q, i) => { if (q.trunk || i % 4 || q.r < 0.05 || r() < 0.35) return; const s = this.skin(q.p, norm(add(mul(orth(q.d), r.s(1)), cross(q.d, orth(q.d)), r.s(1))), q.r * q.b); if (s) S.push([s, q.r * r.r(0.32, 0.62), r.r(0.9, 1.3), q.r * r.r(0.06, 0.13), q.r * r.r(0.08, 0.20), q.d, r() < 0.4]); });
    for (const q of S) this.scar(...q); const free = (p, m) => this.scars.every(s => len(sub(s.p, p)) > s.r * 1.25 + m);
    for (let k = 0; k < 16; k++) { const s = round(fork - Math.abs(r.g()) * 0.3, r() * TAU), q = r.r(0.020, 0.055); if (s && free(s.p, q)) this.wart(add(s.p, s.n, -q * r.r(0.5, 0.8)), q, 0.03); }
    for (let k = 0; k < 4; k++) { const s = round(r.r(0.25, fork - 0.3), r() * TAU), q = r.r(0.035, 0.070); if (!s || !free(s.p, q)) continue; this.wart(add(s.p, s.n, -q * 0.55), q, 0.06); for (let j = 0; j < 9; j++) { const d = norm([s.n[0] + r.s(0.9), s.n[1] + r.s(0.9), s.n[2] + r.s(0.9)]), e = q * r.r(0.22, 0.42); this.wart(add(add(s.p, s.n, -q * 0.55), d, q * 0.90), e, 0.014); } }
    for (const { i } of knots) { const q = N[i], X = orth(q.d), Z = cross(q.d, X), m = 2 + r.i(3); for (let k = 0; k < m; k++) { const a = r() * TAU, d = add(mul(X, Math.cos(a)), Z, Math.sin(a)), s = this.skin(add(q.p, q.d, r.s(0.045)), d, q.r * q.b), e = r.r(0.014, 0.032) * Math.min(1.3, q.r / 0.06); if (!s) continue; this.wart(add(s.p, s.n, -e * r.r(0.4, 0.7)), e, 0.018); if (r() < 0.35) this.stub(add(s.p, s.n, -0.004), norm(add(s.n, [0, 1, 0], 0.5)), r.r(0.0065, 0.012), r.r(0.010, 0.026)); } }
    for (const { i, d, q } of fists) { const p = N[i].p, m = 7 + r.i(5); for (let k = 0; k < m; k++) { const y = 1 - (k + 0.5) / m * 1.5, a = k * 2.4 + i, h = Math.sqrt(Math.max(0, 1 - y * y)), X = orth(d), Z = cross(d, X), v = norm(add(add(add(mul(d, y * 0.9), [0, 1, 0], 0.35), X, Math.cos(a) * h), Z, Math.sin(a) * h)), e = q * r.r(0.34, 0.62); this.wart(add(p, v, q * r.r(0.90, 1.22)), e, 0.017); const c = r.i(3); for (let j = 0; j < c; j++) { const t = norm([v[0] + r.s(0.5), v[1] + 0.3 + r.s(0.4), v[2] + r.s(0.5)]), b = add(add(p, v, q * 1.2), t, e * 0.8); this.stub(b, t, r.r(0.0065, 0.012), r.r(0.006, 0.026)); } } }
  }
  // What kind of skin lies at a place on the wood: burl (0 smooth bark, 1 knotted), cut (0 bark, above it the bare wood of a scar: 1 in its middle), thickness of the piece, and the node it belongs to.
  what(x, y, z) {
    const o = this.cube(x, y, z), out = { burl: 0, cut: 0, thick: 0.05, node: 0, t: 0 }; if (!o) return out; if (o.seg.length) { this.limbs(o, x, y, z); if (this.at >= 0) { const s = this.seg[this.at]; out.node = s.i; out.t = this.t; out.thick = this.rr; out.burl = this.knotty(x, y, z); } }
    for (const j of o.warts) { const w = this.warts[j], l = Math.hypot(x - w.p[0], y - w.p[1], z - w.p[2]) - w.r; out.burl = Math.max(out.burl, 1 - step(0.000, 0.016, l)); }
    for (const j of o.stubs) { const w = this.stubs[j], u = x - w.p[0], v = y - w.p[1], t = z - w.p[2], h = u * w.d[0] + v * w.d[1] + t * w.d[2], q = Math.sqrt(Math.max(0, u * u + v * v + t * t - h * h)); if (q < w.r * 1.25 && h > w.l - 0.0035) out.cut = Math.max(out.cut, 1 - 0.8 * q / (w.r * 1.25)); }
    for (const j of o.scars) { const w = this.scars[j]; this.wound(w, x, y, z); const { h, a, b, q } = this; if (Math.abs(h) > w.r * 1.2) continue; if (w.shut) { if (Math.abs(a) < 0.10 && Math.abs(b) < 0.75) out.cut = Math.max(out.cut, 0.35); } else if (q < 0.95) out.cut = Math.max(out.cut, 1 - q); if (q < 1.9) out.burl *= step(0.9, 1.9, q); }
    return out;
  }
}
