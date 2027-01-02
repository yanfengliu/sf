// Master surfaces for car bodies. A body is one solid: side walls, bonnet, nose, tail, roof and screens are explicit functions of two
// coordinates, joined by curvature-continuous fillets. Panels, windows and lamps are trimmed from that single surface (see mesh.js),
// so highlights run straight through the shut lines the way they do on a real car.
//
// Design frame: x to the right of the centre line, y up, s metres rearwards from the front bumper.

// ---------------------------------------------------------------- curves
// Every curve is given by a control polygon [[t, v], ...] and evaluated as a clamped cubic B-spline: it cannot overshoot or wobble.
function sampleB(T, V, t0, h, m, out, off) {
  const n = T.length, X = new Float64Array(n + 4), Y = new Float64Array(n + 4); for (let i = 0; i < n + 4; i++) { const k = Math.max(0, Math.min(n - 1, i - 2)); X[i] = T[k]; Y[i] = V[k]; }
  const spans = n + 1, e0 = (V[1] - V[0]) / (T[1] - T[0]), e1 = (V[n - 1] - V[n - 2]) / (T[n - 1] - T[n - 2]); let k = 0;
  const end = i => (X[i + 1] + 4 * X[i + 2] + X[i + 3]) / 6;
  for (let j = 0; j < m; j++) {
    const t = t0 + j * h; if (t <= T[0]) { out[off + j] = V[0] + e0 * (t - T[0]); continue; } if (t >= T[n - 1]) { out[off + j] = V[n - 1] + e1 * (t - T[n - 1]); continue; }
    while (k < spans - 1 && end(k) < t) k++; while (k > 0 && end(k - 1) > t) k--;
    const a = X[k], b = X[k + 1], c = X[k + 2], d = X[k + 3], x0 = (a + 4 * b + c) / 6, x1 = (b + 4 * c + d) / 6; let f = x1 > x0 ? (t - x0) / (x1 - x0) : 0;
    for (let it = 0; it < 6; it++) { const g = 1 - f, p = (g * g * g * a + (3 * f * f * f - 6 * f * f + 4) * b + (-3 * f * f * f + 3 * f * f + 3 * f + 1) * c + f * f * f * d) / 6 - t, q = 0.5 * (-g * g * a + (3 * f * f - 4 * f) * b + (-3 * f * f + 2 * f + 1) * c + f * f * d); if (q < 1e-9) break; f = Math.max(0, Math.min(1, f - p / q)); if (Math.abs(p) < 1e-9) break; }
    const g = 1 - f; out[off + j] = (g * g * g * Y[k] + (3 * f * f * f - 6 * f * f + 4) * Y[k + 1] + (-3 * f * f * f + 3 * f * f + 3 * f + 1) * Y[k + 2] + f * f * f * Y[k + 3]) / 6;
  }
}
const D = new Float64Array(1); // derivative from the latest Tab lookup
// Uniform cubic B-spline table: smooth, cheap to evaluate, with derivative.
export class Tab {
  constructor(keys, t0 = 0, t1 = 1, n = 64) {
    if (typeof keys === 'function') { const h = (t1 - t0) / (n - 1), v = new Float64Array(n + 2); for (let i = 0; i < n + 2; i++) v[i] = keys(t0 + (i - 1) * h); Object.assign(this, { t0, ih: 1 / h, n, v, c: null }); return; }
    if (typeof keys === 'number') { this.t0 = 0; this.ih = 1; this.n = 2; this.v = new Float64Array(4).fill(keys); this.c = keys; return; }
    const h = (t1 - t0) / (n - 1); this.t0 = t0; this.ih = 1 / h; this.n = n; this.v = new Float64Array(n + 2); this.c = null; sampleB(keys.map(k => k[0]), keys.map(k => k[1]), t0 - h, h, n + 2, this.v, 0);
  }
  at(t) {
    if (this.c !== null) { D[0] = 0; return this.c; }
    const v = this.v; let u = (t - this.t0) * this.ih; if (u < 0) u = 0; else if (u > this.n - 1) u = this.n - 1; let i = u | 0; if (i > this.n - 2) i = this.n - 2;
    const f = u - i, g = 1 - f, a = v[i], b = v[i + 1], c = v[i + 2], d = v[i + 3], f2 = f * f, g2 = g * g;
    D[0] = this.ih * 0.5 * (-g2 * a + (3 * f2 - 4 * f) * b + (-3 * f2 + 2 * f + 1) * c + f2 * d); return (g2 * g * a + (3 * f2 * f - 6 * f2 + 4) * b + (-3 * f2 * f + 3 * f2 + 3 * f + 1) * c + f2 * f * d) / 6;
  }
}

// A character line: the surface tucks in by up to A just to one side of the line and eases back out. sg +1 tucks below/inside the line, -1 above/outside.
const FO = new Float64Array(3);
class Fold {
  constructor(o, t0, t1) { const a = o.amp, n = a.length - 1; this.c = new Tab(o.at, t0, t1, 72); this.A = new Tab([[a[0][0] - 0.1, a[0][1]], ...a, [a[n][0] + 0.1, a[n][1]]], t0, t1, 72); // held level beyond both ends
    this.w = o.w ?? 0.03; this.e = o.e ?? 0.004; this.sg = o.sg ?? 1; this.lo = o.lo ?? -1e9; this.hi = o.hi ?? 1e9; }
  ev(u, v) {
    if (u < this.lo || u > this.hi) { FO[0] = 0; FO[1] = 0; FO[2] = 0; return; }
    const A = this.A.at(u), dA = D[0]; if (Math.abs(A) < 1e-6 && Math.abs(dA) < 1e-5) { FO[0] = 0; FO[1] = 0; FO[2] = 0; return; } const c = this.c.at(u), dc = D[0], t = v - c, r = Math.sqrt(t * t + this.e * this.e), tau = 0.5 * (r - this.sg * t) / this.w;
    if (tau > 14) { FO[0] = 0; FO[1] = 0; FO[2] = 0; return; } const ex = Math.exp(1 - tau), q = tau * ex, dq = (1 - tau) * ex * 0.5 * (t / r - this.sg) / this.w; FO[0] = A * q; FO[2] = A * dq; FO[1] = dA * q - A * dq * dc;
  }
}

// ---------------------------------------------------------------- explicit fields. Each writes [signed distance, d/dx, d/dy, d/ds].
// Side wall: x = X(s, y), from a section control polygon that varies along the car.
class Side {
  constructor(o, L, half) {
    const ns = this.ns = 112, s0 = this.s0 = -0.35, hs = this.hs = (L + 0.7) / (ns - 1), y0 = this.y0 = 0.04, ny = this.ny = Math.ceil((o.top - y0) / 0.026) + 1, hy = this.hy = (o.top - y0) / (ny - 1), W = new Tab(o.w, s0 - hs, L + 0.35 + hs, 96);
    const ln = o.lines.map(l => [new Tab(l[0], s0 - hs, L + 0.35 + hs, 96), new Tab(l[1], s0 - hs, L + 0.35 + hs, 96)]), T = [], V = [], m = this.m = ny + 2; this.V = new Float64Array((ns + 2) * m); let mx = 0;
    for (let i = 0; i < ns + 2; i++) { const s = s0 + (i - 1) * hs, w = W.at(s); ln.forEach((l, k) => { T[k] = l[0].at(s); V[k] = w - l[1].at(s); if (k && T[k] < T[k - 1] + 0.004) T[k] = T[k - 1] + 0.004; }); sampleB(T, V, y0 - hy, hy, m, this.V, i * m); for (let j = 0; j < m; j++) if (this.V[i * m + j] > mx) mx = this.V[i * m + j]; }
    if (half) { const d = half - mx; for (let i = 0; i < this.V.length; i++) this.V[i] += d; } // land exactly on the overall width
    this.folds = (o.folds || []).map(f => new Fold(f, -0.3, L + 0.3)); this.arches = o.arches || [];
  }
  ev(x, y, s, o) {
    const V = this.V, m = this.m; let u = (s - this.s0) / this.hs, v = (y - this.y0) / this.hy; u = u < 0 ? 0 : u > this.ns - 1 ? this.ns - 1 : u; v = v < 0 ? 0 : v > this.ny - 1 ? this.ny - 1 : v; let i = u | 0, j = v | 0; if (i > this.ns - 2) i = this.ns - 2; if (j > this.ny - 2) j = this.ny - 2;
    const f = u - i, g = 1 - f, f2 = f * f, g2 = g * g, a0 = g2 * g / 6, a1 = (3 * f2 * f - 6 * f2 + 4) / 6, a2 = (-3 * f2 * f + 3 * f2 + 3 * f + 1) / 6, a3 = f2 * f / 6, d0 = -g2 / 2, d1 = (3 * f2 - 4 * f) / 2, d2 = (-3 * f2 + 2 * f + 1) / 2, d3 = f2 / 2;
    const p = v - j, q = 1 - p, p2 = p * p, q2 = q * q, b0 = q2 * q / 6, b1 = (3 * p2 * p - 6 * p2 + 4) / 6, b2 = (-3 * p2 * p + 3 * p2 + 3 * p + 1) / 6, b3 = p2 * p / 6, e0 = -q2 / 2, e1 = (3 * p2 - 4 * p) / 2, e2 = (-3 * p2 + 2 * p + 1) / 2, e3 = p2 / 2;
    let k = i * m + j; const r0 = V[k] * b0 + V[k + 1] * b1 + V[k + 2] * b2 + V[k + 3] * b3, t0 = V[k] * e0 + V[k + 1] * e1 + V[k + 2] * e2 + V[k + 3] * e3; k += m; const r1 = V[k] * b0 + V[k + 1] * b1 + V[k + 2] * b2 + V[k + 3] * b3, t1 = V[k] * e0 + V[k + 1] * e1 + V[k + 2] * e2 + V[k + 3] * e3;
    k += m; const r2 = V[k] * b0 + V[k + 1] * b1 + V[k + 2] * b2 + V[k + 3] * b3, t2 = V[k] * e0 + V[k + 1] * e1 + V[k + 2] * e2 + V[k + 3] * e3; k += m; const r3 = V[k] * b0 + V[k + 1] * b1 + V[k + 2] * b2 + V[k + 3] * b3, t3 = V[k] * e0 + V[k + 1] * e1 + V[k + 2] * e2 + V[k + 3] * e3;
    let X = a0 * r0 + a1 * r1 + a2 * r2 + a3 * r3, Xs = (d0 * r0 + d1 * r1 + d2 * r2 + d3 * r3) / this.hs, Xy = (a0 * t0 + a1 * t1 + a2 * t2 + a3 * t3) / this.hy;
    for (const F of this.folds) { F.ev(s, y); X -= FO[0]; Xs -= FO[1]; Xy -= FO[2]; }
    for (const A of this.arches) { const ds = s - A.s, dy = y - A.y, rr = ds * ds + dy * dy, far = A.R + Math.max(A.wb, A.wl); if (rr > far * far || rr < 1e-6) continue; const r = Math.sqrt(rr), e = Math.max(0, r - A.R); let w = 0, dw = 0;
      if (e < A.wb) { const t = 1 - e / A.wb; w += A.b * t * t * t; dw -= 3 * A.b * t * t / A.wb; } if (e < A.wl) { const t = e / A.wl; w += A.l * (1 - t * t * t * (10 - 15 * t + 6 * t * t)); dw -= A.l * 30 * t * t * (1 - t) * (1 - t) / A.wl; } X += w; if (r > A.R) { Xs += dw * ds / r; Xy += dw * dy / r; } }
    const n = 1 / Math.sqrt(1 + Xs * Xs + Xy * Xy); o[0] = (x - X) * n; o[1] = n; o[2] = -Xy * n; o[3] = -Xs * n; this.X = X;
  }
}
// Top surface y = c0(s) - c2(s) x^2 - c4(s) x^4 (bonnet and boot, or roof).
class Top {
  constructor(o, L) { const a = -0.4, b = L + 0.4; this.c0 = new Tab(o.y, a, b, 110); this.c2 = new Tab(o.c2 ?? 0, a, b, 72); this.c4 = new Tab(o.c4 ?? 0, a, b, 72); this.folds = (o.folds || []).map(f => new Fold(f, a, b)); }
  ev(x, y, s, o) {
    const q = x * x, a = this.c0.at(s), da = D[0], b = this.c2.at(s), db = D[0], c = this.c4.at(s), dc = D[0]; let Y = a - (b + c * q) * q, Yx = -(2 * b + 4 * c * q) * x, Ys = da - (db + dc * q) * q; for (const F of this.folds) { F.ev(s, x); Y -= FO[0]; Ys -= FO[1]; Yx -= FO[2]; }
    const n = 1 / Math.sqrt(1 + Yx * Yx + Ys * Ys); o[0] = (y - Y) * n; o[1] = -Yx * n; o[2] = n; o[3] = -Ys * n;
  }
}
// End surface s = c0(y) + dir (c2(y) x^2 + c4(y) x^4). dir 1 faces forwards (nose, windscreen), -1 rearwards (rear screen, tail).
class End {
  constructor(o, dir, y1) { this.dir = dir; this.c0 = new Tab(o.s, 0.02, y1, 110); this.c2 = new Tab(o.c2 ?? 0, 0.02, y1, 72); this.c4 = new Tab(o.c4 ?? 0, 0.02, y1, 72); this.folds = (o.folds || []).map(f => new Fold(f, -0.02, 1.2)); }
  ev(x, y, s, o) {
    const q = x * x, g = this.dir, a = this.c0.at(y), da = D[0], b = this.c2.at(y), db = D[0], c = this.c4.at(y), dc = D[0]; let S = a + g * (b + c * q) * q, Sx = g * (2 * b + 4 * c * q) * x, Sy = da + g * (db + dc * q) * q; for (const F of this.folds) { F.ev(Math.abs(x), y); S += g * FO[0]; Sx += g * FO[1]; Sy += g * FO[2]; }
    const n = 1 / Math.sqrt(1 + Sx * Sx + Sy * Sy); o[0] = g * (S - s) * n; o[1] = g * Sx * n; o[2] = g * Sy * n; o[3] = -g * n;
  }
}

// ---------------------------------------------------------------- smooth union and intersection (cubic, so curvature is continuous)
// The fillet size K = [k, dk/dx, dk/dy, dk/ds] may vary over the body; its slope is part of the surface normal.
function smax(a, b, K) {
  const k = K[0], d = a[0] - b[0]; if (d >= k) return; if (d <= -k) { a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; a[3] = b[3]; return; } const m = Math.abs(d) / k, h = 1 - m, w = d >= 0 ? h * h * 0.5 : 1 - h * h * 0.5, q = h * h * (h / 6 + m / 2);
  a[0] = Math.max(a[0], b[0]) + h * h * h * k / 6; a[1] += (b[1] - a[1]) * w + q * K[1]; a[2] += (b[2] - a[2]) * w + q * K[2]; a[3] += (b[3] - a[3]) * w + q * K[3];
}
function smin(a, b, K) {
  const k = K[0], d = b[0] - a[0]; if (d >= k) return; if (d <= -k) { a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; a[3] = b[3]; return; } const m = Math.abs(d) / k, h = 1 - m, w = d >= 0 ? h * h * 0.5 : 1 - h * h * 0.5, q = h * h * (h / 6 + m / 2);
  a[0] = Math.min(a[0], b[0]) - h * h * h * k / 6; a[1] += (b[1] - a[1]) * w - q * K[1]; a[2] += (b[2] - a[2]) * w - q * K[2]; a[3] += (b[3] - a[3]) * w - q * K[3];
}
const set = (K, tab, s) => { K[0] = tab.at(s); K[1] = 0; K[2] = 0; K[3] = D[0]; }, fix = v => new Float64Array([v, 0, 0, 0]);
// Ease the size K towards K2 as the distance difference d = p - q passes from -r to r.
function ease(K, K2, p, q, r) { const d = p[0] - q[0]; if (d <= -r) return; let w = 1, dw = 0; if (d < r) { const t = 0.5 + d / (2 * r); w = t * t * t * (10 - 15 * t + 6 * t * t); dw = 30 * t * t * (1 - t) * (1 - t) / (2 * r); } const e = K2[0] - K[0]; for (let i = 1; i < 4; i++) K[i] += (K2[i] - K[i]) * w + e * dw * (p[i] - q[i]); K[0] += e * w; }

export class Skin {
  constructor(o) {
    const L = o.L; this.L = L; this.side = new Side(o.side, L, o.W / 2); this.top = new Top(o.top, L); this.nose = new End(o.nose, 1, 1.4); this.roof = new Top(o.roof, L); this.wind = new End(o.wind, 1, 2.8); this.back = o.back ? new End(o.back, -1, 2.8) : null; this.tail = new End(o.tail, -1, 2.8);
    const k = o.k || {}, T = (v, d) => new Tab(v ?? d, -0.4, L + 0.4, 72); this.kNose = T(k.nose, 0.05); this.kCorner = fix(k.corner ?? 0.09); this.kFender = T(k.fender, 0.1); this.kPillar = fix(k.pillar ?? 0.035); this.kRail = T(k.rail, 0.05); this.kHead = fix(k.head ?? 0.05); this.kBack = fix(k.back ?? 0.04); this.kTail = T(k.tail, 0.05); this.kTailCorner = T(k.tailCorner, 0.08); this.kCowl = T(k.cowl, 0.012); this.base = o.base; this.kBase = fix(0.02); this.in0 = o.W * 0.30; this.in1 = o.W * 0.14;
    for (const n of ['A', 'B', 'C', 'E', 'K', 'J', 'Q']) this[n] = new Float64Array(4); this.H = new Float64Array(6);
  }
  // Signed distance (approximate off the surface, exact zero set). Gradient in A[1..3]; E holds side minus top, zero along the fender, pillar and roof edges.
  eval(x, y, s) {
    const { A, B, C, E, K, J, Q } = this; set(K, this.kFender, s);
    this.top.ev(x, y, s, A); this.nose.ev(x, y, s, B); ease(K, this.kCorner, B, A, 0.08); set(Q, this.kNose, s); smax(A, B, Q);
    // The cabin stands on a floor of its own below the hood. Towards the flanks that floor sinks out of the round of the shoulder and the joint widens, or the feet of the pillars would leave a crease there with the marks of single cells in it.
    if (y > this.base - 0.27) { const g = Math.max(0, Math.min(1, (Math.abs(x) - this.in0) / this.in1)), low = g * g * (3 - 2 * g), dl = 6 * g * (1 - g) / this.in1 * Math.sign(x); set(J, this.kRail, s); this.roof.ev(x, y, s, C); this.wind.ev(x, y, s, B); ease(J, this.kPillar, B, C, 0.09); smax(C, B, this.kHead); if (this.back) { this.back.ev(x, y, s, B); smax(C, B, this.kBack); } B[0] = this.base - 0.15 * low - y; B[1] = -0.15 * dl; B[2] = -1; B[3] = 0; smax(C, B, this.kBase); ease(K, J, A, C, 0.09); set(Q, this.kCowl, s); Q[0] += 0.06 * low; Q[1] = 0.06 * dl; smin(A, C, Q); }
    this.tail.ev(x, y, s, B); set(J, this.kTailCorner, s); ease(K, J, B, A, 0.08); set(Q, this.kTail, s); smax(A, B, Q); this.side.ev(x, y, s, B); E[0] = B[0] - A[0]; E[1] = B[1] - A[1]; E[2] = B[2] - A[2]; E[3] = B[3] - A[3]; smax(A, B, K); return A[0];
  }
  // March a ray (origin o, unit direction d pointing inwards, first guess l) to the surface. Result in H: x, y, s and the unit normal.
  shoot(ox, oy, os, dx, dy, ds, l) {
    const A = this.A, H = this.H; let x = ox + dx * l, y = oy + dy * l, s = os + ds * l; this.ok = false;
    for (let i = 0; i < 24; i++) { const f = this.eval(x, y, s); let g = A[1] * dx + A[2] * dy + A[3] * ds; if (g > -0.06) g = -0.06; let t = -f / g; t = t > 0.14 ? 0.14 : t < -0.14 ? -0.14 : t; l += t; x += dx * t; y += dy * t; s += ds * t; if (t < 2e-5 && t > -2e-5) { this.ok = true; break; } }
    const n = 1 / Math.sqrt(A[1] * A[1] + A[2] * A[2] + A[3] * A[3]); H[0] = x; H[1] = y; H[2] = s; H[3] = A[1] * n; H[4] = A[2] * n; H[5] = A[3] * n; this.l = l; return H;
  }
  fromSide(s, y) { return this.shoot(1.6, y, s, -1, 0, 0, 0.75); }
  fromFront(x, y) { return this.shoot(x, y, -0.4, 0, 0, 1, 0.45); }
  fromRear(x, y) { return this.shoot(x, y, this.L + 0.4, 0, 0, -1, 0.45); }
  fromTop(x, s) { return this.shoot(x, 2.9, s, 0, -1, 0, 1.6); }
  // Follow the edge where the side wall meets whatever is above or beyond it, starting near p and heading along dir.
  trace(p, dir, stop, step = 0.03, max = 400) {
    const A = this.A, E = this.E, out = []; let [x, y, s] = p, [tx, ty, ts] = dir;
    for (let i = 0; i < max; i++) {
      for (let it = 0; it < 6; it++) { const f = this.eval(x, y, s), a = A[1] * A[1] + A[2] * A[2] + A[3] * A[3], b = A[1] * E[1] + A[2] * E[2] + A[3] * E[3], c = E[1] * E[1] + E[2] * E[2] + E[3] * E[3], det = a * c - b * b || 1e-9, al = (-f * c + E[0] * b) / det, be = (-E[0] * a + f * b) / det; const lim = Math.min(1, 0.06 / (Math.hypot(al * A[1] + be * E[1], al * A[2] + be * E[2], al * A[3] + be * E[3]) || 1e-9)); x += lim * (al * A[1] + be * E[1]); y += lim * (al * A[2] + be * E[2]); s += lim * (al * A[3] + be * E[3]); if (Math.abs(f) + Math.abs(E[0]) < 1e-5) break; }
      out.push([x, y, s]); if (stop(x, y, s)) break; let cx = A[2] * E[3] - A[3] * E[2], cy = A[3] * E[1] - A[1] * E[3], cs = A[1] * E[2] - A[2] * E[1]; const n = 1 / (Math.hypot(cx, cy, cs) || 1e-9); if (cx * tx + cy * ty + cs * ts < 0) { cx = -cx; cy = -cy; cs = -cs; } tx = cx * n * (cx * tx + cy * ty + cs * ts < 0 ? -1 : 1); ty = cy * n; ts = cs * n; x += tx * step; y += ty * step; s += ts * step;
    }
    return out;
  }
}

// ---------------------------------------------------------------- charts: two flat coordinates (a, b) for a patch of the body, each naming a ray to shoot
// Wrap chart: a runs round the car (equal to s along the flanks, bending round the corners to the centre line at both ends), b runs up the section and leans over above `tb`.
export class Wrap {
  constructor(skin, o) {
    const L = skin.L; this.skin = skin; const xg = this.xg = o.xg, rf = this.rf = o.rf ?? 0.55, rr = this.rr = o.rr ?? 0.5, sf = this.sf = o.sf ?? 0, sr = this.sr = o.sr ?? L; this.af = xg - rf; this.ar = xg - rr; this.s1 = sf + rf; this.s2 = sr - rr; this.a1 = this.s1 - Math.PI / 2 * rf; this.a2 = this.s2 + Math.PI / 2 * rr; this.a0 = this.a1 - this.af; this.a3 = this.a2 + this.ar;
    this.tb = new Tab(o.tb, this.a0 - 0.1, this.a3 + 0.1, 96); this.rho = new Tab(o.rho ?? 0.4, this.a0 - 0.1, this.a3 + 0.1, 96); this.P = new Float64Array(4); this.l = 0; this.o = new Float64Array(2); this.off = 0;
  }
  plan(a) { const P = this.P; if (a < this.a1) { P[0] = this.af - (this.a1 - a); P[1] = this.sf; P[2] = 0; P[3] = -1; } else if (a < this.s1) { const f = (this.s1 - a) / this.rf, c = Math.cos(f), n = Math.sin(f); P[0] = this.af + this.rf * c; P[1] = this.s1 - this.rf * n; P[2] = c; P[3] = -n; } else if (a <= this.s2) { P[0] = this.xg; P[1] = a; P[2] = 1; P[3] = 0; } else if (a < this.a2) { const f = (a - this.s2) / this.rr, c = Math.cos(f), n = Math.sin(f); P[0] = this.ar + this.rr * c; P[1] = this.s2 + this.rr * n; P[2] = c; P[3] = n; } else { P[0] = this.ar - (a - this.a2); P[1] = this.sr; P[2] = 0; P[3] = 1; } return P; }
  at(a, b) {
    const P = this.plan(a), tb = this.tb.at(a), nx = P[2], ns = P[3]; let H;
    if (b <= tb) H = this.skin.shoot(P[0], b, P[1], -nx, 0, -ns, 0.03); else { const r = this.rho.at(a), f = (b - tb) / r, c = Math.cos(f), n = Math.sin(f); H = this.skin.shoot(P[0] - r * nx + r * nx * c, tb + r * n, P[1] - r * ns + r * ns * c, -nx * c, -n, -ns * c, 0.03); }
    if (this.off) { H[0] -= this.off * H[3]; H[1] -= this.off * H[4]; H[2] -= this.off * H[5]; } return H;
  }
  inv(x, y, s) {
    let a, d; if (s < this.s1) { if (x > this.af) { const u = x - this.af, w = this.s1 - s; a = this.s1 - Math.atan2(w, u) * this.rf; d = this.rf - Math.hypot(u, w); } else { a = this.a1 - (this.af - x); d = s - this.sf; } } else if (s > this.s2) { if (x > this.ar) { const u = x - this.ar, w = s - this.s2; a = this.s2 + Math.atan2(w, u) * this.rr; d = this.rr - Math.hypot(u, w); } else { a = this.a2 + (this.ar - x); d = this.sr - s; } } else { a = s; d = this.xg - x; }
    const tb = this.tb.at(a), o = this.o; o[0] = a; if (y <= tb) o[1] = y; else { const r = this.rho.at(a); o[1] = tb + r * Math.atan2(y - tb, r - d); } return o;
  }
}
// Profile chart: a = x, b = distance along a guide line in side view made of straights and rounded corners, rays square to it.
export class Profile {
  constructor(skin, pts) {
    this.skin = skin; this.off = 0; const S = this.S = []; let b = 0, prev = pts[0];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i], q = pts[i + 1], dx = p[0] - prev[0], dy = p[1] - prev[1]; let l = Math.hypot(dx, dy); const ux = dx / l, uy = dy / l; let next = p;
      if (q && p[2]) { const ex = q[0] - p[0], ey = q[1] - p[1], m = Math.hypot(ex, ey), vx = ex / m, vy = ey / m, cr = ux * vy - uy * vx, th = Math.atan2(cr, ux * vx + uy * vy), t = p[2] * Math.tan(Math.abs(th) / 2); S.push({ k: 0, b, l: l - t, x: prev[0], y: prev[1], ux, uy }); b += l - t; const sg = Math.sign(cr), cx = p[0] - ux * t - sg * uy * p[2], cy = p[1] - uy * t + sg * ux * p[2]; S.push({ k: 1, b, l: p[2] * Math.abs(th), cx, cy, r: p[2], sg, a0: Math.atan2(uy, ux) }); b += p[2] * Math.abs(th); next = [p[0] + vx * t, p[1] + vy * t]; } else { S.push({ k: 0, b, l, x: prev[0], y: prev[1], ux, uy }); b += l; }
      prev = next;
    }
    this.len = b; this.o = new Float64Array(2); this.l = 0;
  }
  at(a, b) {
    const S = this.S; let k = 0; while (k < S.length - 1 && b > S[k].b + S[k].l) k++; const g = S[k], t = b - g.b; let px, py, ux, uy; if (g.k === 0) { ux = g.ux; uy = g.uy; px = g.x + ux * t; py = g.y + uy * t; } else { const an = g.a0 + g.sg * t / g.r; ux = Math.cos(an); uy = Math.sin(an); px = g.cx + g.sg * uy * g.r; py = g.cy - g.sg * ux * g.r; }
    const H = this.skin.shoot(a, py + ux * 0.1, px - uy * 0.1, 0, -ux, uy, 0.1); if (this.off) { H[0] -= this.off * H[3]; H[1] -= this.off * H[4]; H[2] -= this.off * H[5]; } return H;
  }
  inv(x, y, s) {
    const S = this.S, o = this.o; let best = 1e9; o[0] = x; for (let k = 0; k < S.length; k++) { const g = S[k]; let b, d; if (g.k === 0) { b = (s - g.x) * g.ux + (y - g.y) * g.uy; d = Math.abs((y - g.y) * g.ux - (s - g.x) * g.uy); const lo = k === 0 ? -9 : 0, hi = k === S.length - 1 ? 99 : g.l; if (b < lo) { d += lo - b; b = lo; } if (b > hi) { d += b - hi; b = hi; } } else { let an = Math.atan2(g.sg * (s - g.cx), -g.sg * (y - g.cy)) - g.a0; an = Math.atan2(Math.sin(an), Math.cos(an)) * g.sg; const mx = g.l / g.r, cl = Math.max(0, Math.min(mx, an)); d = Math.abs(Math.hypot(s - g.cx, y - g.cy) - g.r) + Math.abs(an - cl) * g.r; b = cl * g.r; } if (d < best) { best = d; o[1] = g.b + b; } } return o;
  }
}
