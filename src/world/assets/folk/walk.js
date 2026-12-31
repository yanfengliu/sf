// Walking. Footprints are chosen first, on real ground or stair treads, two steps ahead; the pelvis then follows a smooth curve steered by those footprints and
// the feet are solved onto them. Everything is a function of distance walked, so a planted foot cannot slide and leg speed always matches travel speed.
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, D = Math.PI / 180, TAU = Math.PI * 2;
export const wrap = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
export const rnd = (seed, k = 0) => { let t = (Math.imul(seed + 1, 0x9E3779B1) + Math.imul(k + 1, 0x85EBCA6B)) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// --- a route along the ground ---------------------------------------------------------------------------------------------------------------------------------
// points: [x, y, z] in walking order. Two points above one another make a riser. A fourth entry { steps: n } turns the stretch ending there into n equal steps.
// ground(x, z), if given, is where the feet really land, and its jumps are found and treated as steps too.
export class Route {
  constructor(points, { ground = null, loop = false, round = .32 } = {}) {
    const S = .04, raw = []; let d = 0; const add = (x, y, z) => { const q = raw[raw.length - 1]; if (q) d += Math.hypot(x - q.x, z - q.z); raw.push({ x, y, z, d }); };
    points.forEach((p, i) => { const o = p[3], q = points[i - 1]; if (o?.steps && q) { const n = o.steps, up = p[1] > q[1]; for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, X = t => lerp(q[0], p[0], t), Z = t => lerp(q[2], p[2], t), ya = lerp(q[1], p[1], a), yb = lerp(q[1], p[1], b); if (up) { add(X(a), ya, Z(a)); add(X(a), yb, Z(a)); add(X(b), yb, Z(b)); } else { add(X(a), ya, Z(a)); add(X(b), ya, Z(b)); add(X(b), yb, Z(b)); } } } else add(p[0], p[1], p[2]); });
    const L = this.L = Math.max(d, .5), n = this.n = Math.ceil(L / S) + 1; this.S = L / (n - 1); this.loop = loop || Math.hypot(raw[0].x - raw.at(-1).x, raw[0].z - raw.at(-1).z) < .5 && L > 4; this.ground = ground; const X = new Float64Array(n), Y = this.Y = new Float64Array(n), Z = new Float64Array(n); let k = 0;
    for (let i = 0; i < n; i++) { const e = i * this.S; while (k < raw.length - 2 && raw[k + 1].d <= e + 1e-9) k++; const a = raw[k], b = raw[k + 1], t = b.d > a.d ? clamp((e - a.d) / (b.d - a.d)) : 1; X[i] = lerp(a.x, b.x, t); Z[i] = lerp(a.z, b.z, t); Y[i] = b.d > a.d ? lerp(a.y, b.y, t) : b.y; }
    // Round the corners in plan; heights stay where they are.
    const r = Math.round(round / this.S), at = (A, i) => this.loop ? A[(i + (n - 1) * 4) % (n - 1)] : i < 0 ? 2 * A[0] - A[Math.min(n - 1, -i)] : i >= n ? 2 * A[n - 1] - A[Math.max(0, 2 * (n - 1) - i)] : A[i]; let A = X, C = Z; for (let it = 0; it < 2; it++) { const a = new Float64Array(n), c = new Float64Array(n); for (let i = 0; i < n; i++) { a[i] = at(A, i - r) * .25 + at(A, i) * .5 + at(A, i + r) * .25; c[i] = at(C, i - r) * .25 + at(C, i) * .5 + at(C, i + r) * .25; } A = a; C = c; } this.X = A; this.Z = C;
    this.W = new Float64Array(n); let last = 0; for (let i = 0; i < n; i++) { const p = Math.min(n - 1, i + 3), q = Math.max(0, i - 3), w = Math.atan2(A[p] - A[q], C[p] - C[q]); this.W[i] = i ? last + wrap(w - last) : w; last = this.W[i]; }
    if (ground) for (let i = 0; i < n; i++) Y[i] = ground(A[i], C[i]);
    this.risers = []; for (let i = 1; i < n; i++) { const h = Y[i] - Y[i - 1]; if (Math.abs(h) > .055) { const q = this.risers.at(-1); if (q && q.i === i - 1 && Math.sign(q.h) === Math.sign(h)) { q.h += h; q.i = i; q.d = (i - .5) * this.S; } else this.risers.push({ d: (i - .5) * this.S, h, i }); } }
    this.G = new Float64Array(n); const jump = new Uint8Array(n); for (const q of this.risers) for (let i = q.i - 1; i <= q.i; i++) if (i >= 0) jump[i] = 1; for (let i = 0; i < n; i++) { let a = i, b = i; while (a > 0 && i - a < 5 && !jump[a]) a--; while (b < n - 1 && b - i < 5 && !jump[b + 1]) b++; this.G[i] = b > a ? (Y[b] - Y[a]) / ((b - a) * this.S) : 0; } // slope between risers
  }
  wrapD(d) { return this.loop ? ((d % this.L) + this.L) % this.L : d; }
  at(d, o) { const e = this.wrapD(d), f = clamp(e, 0, this.L) / this.S, i = Math.min(this.n - 2, Math.floor(f)), t = f - i, X = this.X, Z = this.Z; o.x = lerp(X[i], X[i + 1], t); o.z = lerp(Z[i], Z[i + 1], t); o.w = lerp(this.W[i], this.W[i + 1], t); const j = Math.min(this.n - 1, Math.round(f)); o.g = this.G[j]; o.y = Math.abs(this.Y[i + 1] - this.Y[i]) > .055 ? this.Y[t < .5 ? i : i + 1] : lerp(this.Y[i], this.Y[i + 1], t); const over = this.loop ? 0 : e < 0 ? e : e > this.L ? e - this.L : 0; if (over) { o.x += Math.sin(o.w) * over; o.z += Math.cos(o.w) * over; o.y += o.g * over; } return o; }
  // Flat stretch between risers that holds d: index, start, end and the rises at both ends.
  tread(d) { const R = this.risers; let k = 0; const e = this.wrapD(d); while (k < R.length && R[k].d <= e) k++; const a = R[k - 1], b = R[k], off = d - e; return { k, a: a ? a.d + off : -1e9, b: b ? b.d + off : 1e9, ha: a ? a.h : 0, hb: b ? b.h : 0 }; }
}

// Swing-phase shape: how far the foot has turned from toe-off to landing. Sampled from gait-laboratory foot angles.
const TURN = (() => { const k = [[0, 0], [.10, -.035], [.22, .10], [.36, .36], [.50, .63], [.64, .85], [.78, .985], [.90, 1.035], [1, 1]], n = 64, o = new Float64Array(n + 1); const m = k.map((p, i) => i === 0 ? -.35 : i === k.length - 1 ? -.32 : (k[i + 1][1] - k[i - 1][1]) / (k[i + 1][0] - k[i - 1][0])); let j = 0; for (let i = 0; i <= n; i++) { const x = i / n; while (j < k.length - 2 && k[j + 1][0] < x) j++; const h = k[j + 1][0] - k[j][0], t = (x - k[j][0]) / h, t2 = t * t, t3 = t2 * t; o[i] = (2 * t3 - 3 * t2 + 1) * k[j][1] + (t3 - 2 * t2 + t) * h * m[j] + (-2 * t3 + 3 * t2) * k[j + 1][1] + (t3 - t2) * h * m[j + 1]; } return u => { const f = clamp(u) * n, i = Math.min(n - 1, f | 0); return o[i] + (o[i + 1] - o[i]) * (f - i); }; })();
export const STANCE = .62; const FLAT = .095, RISE = .355, ROLL = 46 * D; // stride fractions: sole down, heel leaves; beyond ROLL the toe itself lifts

// Ankle position and foot pitch for a planted foot at stride fraction c. f: footprint, g: foot measurements. o gets x, y, z, pitch, toe.
export function planted(f, g, c, o) {
  let p = 0, toe = 0; const strike = f.strike, off = f.off, ST = f.stance ?? STANCE;
  if (c < FLAT) { const t = c / FLAT; p = strike * (1 - t) * (1 - t) * (1 + .6 * t); } else if (c > f.rise) { const t = clamp((c - f.rise) / (ST - f.rise)); p = -off * t * t * (1.05 * t * t - 1.35 * t + 1.30) ; }
  // Pivot: heel while the toes are up, ball while the heel is up, and the tip of the toe at the very end.
  const sy = Math.sin(f.yaw), cy = Math.cos(f.yaw), q = sy * f.nx + cy * f.nz; let gx = sy - f.nx * q, gy = -f.ny * q, gz = cy - f.nz * q; const l = 1 / Math.hypot(gx, gy, gz); gx *= l; gy *= l; gz *= l; let a, h; const cp = Math.cos(p), sp = Math.sin(p);
  if (p >= 0) { a = -g.heel + g.heel * cp - g.h * sp; h = g.heel * sp + g.h * cp; }
  else { const e = -p, t = Math.max(0, e - ROLL) * .75, u = g.h - g.th; toe = p > 0 ? 0 : -t; const bx = g.ball + g.tip - g.tip * Math.cos(t) + g.th * Math.sin(t), by = g.th * Math.cos(t) + g.tip * Math.sin(t); a = bx - g.ball * Math.cos(e) + u * Math.sin(e); h = by + g.ball * Math.sin(e) + u * Math.cos(e); }
  if (p > 0) toe = p * .9; o.x = f.x + gx * a + f.nx * h; o.y = f.y + gy * a + f.ny * h; o.z = f.z + gz * a + f.nz * h; o.pitch = p; o.toe = toe; o.yaw = f.yaw; o.nx = f.nx; o.ny = f.ny; o.nz = f.nz; return o;
}
const A0 = {}, A1 = {}, T0 = [0, 0, 0], T1 = [0, 0, 0], AX = [0, 0, 0];
const axis = (yaw, nx, ny, nz, o) => { const sy = Math.sin(yaw), cy = Math.cos(yaw), q = sy * nx + cy * nz, gx = sy - nx * q, gy = -ny * q, gz = cy - nz * q, l = 1 / Math.hypot(gx, gy, gz); o[0] = gx * l; o[1] = gy * l; o[2] = gz * l; return o; };
// Vector from the ankle to the tip of the sole, for a foot at pitch p with its toes at pitch t: along the foot, and up.
const reachA = (g, p, t) => g.ball * Math.cos(p) + (g.h - g.th) * Math.sin(p) + g.tip * Math.cos(t) + g.th * Math.sin(t), reachU = (g, p, t) => g.ball * Math.sin(p) - (g.h - g.th) * Math.cos(p) + g.tip * Math.sin(t) - g.th * Math.cos(t);
const tipOf = (a, g, o) => { axis(a.yaw, a.nx, a.ny, a.nz, AX); const u = reachA(g, a.pitch, a.toe), v = reachU(g, a.pitch, a.toe); o[0] = a.x + AX[0] * u + a.nx * v; o[1] = a.y + AX[1] * u + a.ny * v; o[2] = a.z + AX[2] * u + a.nz * v; return o; };
const bump = (u, a, b, c) => u <= a || u >= c ? 0 : u < b ? ease(a, b, u) : 1 - ease(b, c, u);
// Foot in the air between two footprints, u from 0 to 1. The path is drawn by the tip of the shoe, as in life: it leaves the ground last, skims it at
// mid-swing and rises as the heel reaches forward.
export function swinging(f0, f1, g, u, o) {
  planted(f0, g, f0.stance ?? STANCE, A0); planted(f1, g, 0, A1); tipOf(A0, g, T0); tipOf(A1, g, T1); const dir = f1.y - f0.y, up = f1.stair > 0 || (f0.stair > 0 && dir > .06), dn = f1.stair < 0 || (f0.stair < 0 && dir < -.06), u3 = u * u * u, s = .55 * u3 * (u * (u * 6 - 15) + 10) + .45 * (u * u * (3 - 2 * u) + (u3 - u * u) * .5), dx = T1[0] - T0[0], dz = T1[2] - T0[2], far = clamp(Math.hypot(dx, dz) / 1.1);
  const n = ease(.1, .9, u); let nx = lerp(f0.nx, f1.nx, n), ny = lerp(f0.ny, f1.ny, n), nz = lerp(f0.nz, f1.nz, n); const l = 1 / Math.hypot(nx, ny, nz); o.nx = nx *= l; o.ny = ny *= l; o.nz = nz *= l; o.yaw = f0.yaw + wrap(f1.yaw - f0.yaw) * ease(.05, .95, u);
  const t = dn ? ease(.22, .98, u) : TURN(u), p0 = A0.pitch, p1 = A1.pitch, r = 1 - ease(0, .30, u); o.pitch = p0 + (p1 - p0) * t; o.toe = o.pitch + (A0.toe - p0) * r + 6 * D * Math.sin(Math.PI * u) * far; if (u > .8) o.toe = lerp(o.toe, A1.toe, ease(.8, 1, u));
  // Height of the tip: ground level under it, a kick up as the knee folds, a skim, then the toes come up for landing.
  const base = up ? T0[1] + dir * ease(-.02, .40, u) : dn ? T0[1] + dir * ease(.08, 1, u) : T0[1] + dir * s, kick = .048 * far; let y = base + kick * bump(u, -.10, .20, .50) * ease(-.02, .13, u) + (g.heel + g.ball + g.tip) * Math.sin(Math.max(0, o.pitch)) * ny + f1.lift * (up ? bump(u, 0, .42, .98) : dn ? bump(u, 0, .45, .9) : bump(u, .05, .5, 1.02));
  if (f1.hump) y += f1.hump * Math.min(1, 5 * u * (1 - u));
  const sx = up ? ease(.14, 1, u) : dn ? ease(-.02, .78, u) : s, x = T0[0] + dx * sx, z = T0[2] + dz * sx; axis(o.yaw, nx, ny, nz, AX); const a = reachA(g, o.pitch, o.toe), v = reachU(g, o.pitch, o.toe); o.x = x - AX[0] * a - nx * v; o.y = y - AX[1] * a - ny * v; o.z = z - AX[2] * a - nz * v; return o;
}

// --- one walker ------------------------------------------------------------------------------------------------------------------------------------------------
const Q = {}, Q2 = {}, soft = (a, b, e) => { const d = b - a; return d > e ? a : d < -e ? b : Math.min(a, b) - (e - Math.abs(d)) * (e - Math.abs(d)) / (4 * e); };
export class Walker {
  // style: { speed m/s on the flat, width of step, toe-out, side bias, steep: speed and step stay as they are along the way however steep it is (on a cable, act/ropes.js) }
  constructor(b, routes, style, seed) {
    this.b = b; this.routes = routes; this.st = style; this.seed = seed; this.F = []; this.r = 0; this.d = 0; this.lat = style.lane; this.v = style.speed; this.p = 0; this.k = 0; this.hold = 0; this.want = null; this.turn = 0; this.count = 0; this.dist = 0; this.g = b.foot[0]; this.s0 = { F: [], p: 0, len: 1, v: 0 }; this.s1 = {}; this.L0 = Math.sqrt(.348 * style.speed) * Math.pow(b.H / 1.75, .75) * (style.stride ?? 1);
  }
  // Stand on the route at d with a stride already under way. whole: all footprints from the beginning of the way are laid first, so the feet are where they would be had somebody walked there, wherever they are put down: pieces of a film that are recorded apart fit together.
  start(d, r = 0, whole = false) {
    this.r = r; this.F.length = 0; this.endD = this.aim = this.spot = undefined; this.count = Math.floor(rnd(this.seed, 5) * 2); if (!this.routes[r].loop && d > this.routes[r].L) { d -= this.routes[r].L; this.r = r = 1 - r; } this.ease = 0; const R = this.routes[r]; d = R.loop ? d : clamp(d, this.L0 * 2.2, R.L - this.L0 * 1.2); this.d = !whole ? d - this.L0 * 2 : R.loop ? -3 * this.L0 : 0; this.lat = this.st.lane; this.v = this.st.speed; this.turn = 0; this.hold = 0; this.p = 0; for (let i = 0; i < 5; i++) this.plan(null); const F = this.F, z = this.s0;
    if (whole) { const to = d + this.L0 / 2; let most = 60 + 12 * (to - this.d) / this.L0; /* steps: whoever does not get there after that begins just before it, as everybody else does */ while ((F[2].d + F[3].d) / 2 <= to && !F[3].stopped) { if (--most < 0) return this.start(d, r); F.shift(); this.plan(null); } const l = F[2].d - F[1].d, m = F[3].d - F[2].d, e = to - (F[1].d + F[2].d) / 2; this.p = clamp(2 * e / (l + Math.sqrt(Math.max(0, l * l + 2 * (m - l) * e)) || 1)); } // where() solved for the place
    this.seg(); for (let i = 0; i < 5; i++) z.F[i] = F[i]; z.p = this.p; z.len = this.len; z.v = 0; z.hold = false; // until the first tick has run they are seen here
  }
  print(R, d, lat, side, w = null) { // footprint on the ground
    const o = side ? -1 : 1, st = this.st; R.at(d, Q); const y = (w ?? Q.w), lx = Math.cos(y), lz = -Math.sin(y), e = lat + o * st.width / 2, f = { x: Q.x + lx * e, z: Q.z + lz * e, y: Q.y, cx: Q.x + lx * lat, cz: Q.z + lz * lat, side, w: y, yaw: y + o * st.toe, d, lat, nx: 0, ny: 1, nz: 0, strike: 19 * D, off: 58 * D, rise: RISE, lift: .012, stair: 0, g: Q.g, way: R };
    let gx = Q.g * Math.sin(Q.w), gz = Q.g * Math.cos(Q.w); if (R.ground) { f.y = R.ground(f.x, f.z); const s = .07, a = R.ground(f.x + s, f.z), b = R.ground(f.x - s, f.z), c = R.ground(f.x, f.z + s), q = R.ground(f.x, f.z - s); gx = Math.abs(a - b) < .06 ? (a - b) / (2 * s) : gx; gz = Math.abs(c - q) < .06 ? (c - q) / (2 * s) : gz; } const l = 1 / Math.hypot(gx, 1, gz); f.nx = -gx * l; f.ny = l; f.nz = -gz * l; return f;
  }
  // Add one footprint. crowd: things to keep clear of, or null.
  plan(crowd) {
    const F = this.F, n = F.length, prev = F[n - 1], side = prev ? 1 - prev.side : this.count & 1, st = this.st; let R = this.routes[this.r], f; const pre = { d: this.d, lat: this.lat, count: this.count, off: prev?.off }; this.count++;
    if (this.turn) { // on the spot, in a small arc
      const T = this.turn; T.k++; const a = prev.w + T.a / T.n, c = T.c, e0 = prev.w + T.a / T.n / 2, tx = c.x + Math.sin(e0) * T.adv, tz = c.z + Math.cos(e0) * T.adv; if (!this.open || this.open(this, tx, tz)) { c.x = tx; c.z = tz; } // if the way round is taken, turn on the spot
      f = this.print(R, T.d, 0, side, a); const o = side ? -1 : 1, e = st.width * .62; f.cx = c.x; f.cz = c.z; f.x = c.x + Math.cos(a) * o * e; f.z = c.z - Math.sin(a) * o * e; if (R.ground) f.y = R.ground(f.x, f.z); else { R.at(T.d, Q); f.y = Q.y + (f.x - Q.x) * Q.g * Math.sin(Q.w) + (f.z - Q.z) * Q.g * Math.cos(Q.w); } f.strike = 6 * D; f.off = 30 * D; f.lift = .02; f.slow = T.adv * 1.9; f.turning = 1;
      if (T.k >= T.n) { this.r = 1 - this.r; R = this.routes[this.r]; const D0 = R.L - T.d; R.at(D0, Q); const s = (c.x - Q.x) * Math.sin(Q.w) + (c.z - Q.z) * Math.cos(Q.w); this.d = Math.max(0, D0 + s); this.lat = (c.x - Q.x) * Math.cos(Q.w) - (c.z - Q.z) * Math.sin(Q.w); f.d = this.d; f.lat = this.lat; f.way = R; this.turn = 0; } F.push(f); return;
    }
    const slope = prev ? prev.g : 0, stairs = prev ? prev.stair : 0; let L = this.L0 * (st.steep ? 1 / Math.hypot(1, slope) : slope > 0 ? 1 - .75 * slope : 1 + 1.5 * slope) * (.985 + .03 * rnd(this.seed, this.count)); if (this.ease) L *= .70 + .1 * (3 - this.ease); L = Math.max(L, .3 * this.L0); let d = this.d + L, stop = false;
    if (this.want === 'stop') { stop = true; } if (!R.loop && d > (this.endD ?? R.L) - .02) { stop = true; if (!this.want) this.want = 'end'; }
    if (stop && prev) d = this.d; // bring the feet together
    let step = 0; if (!stop && R.risers.length) { // one riser at a time, whole foot on the tread
      const len = this.b.foot[0].heel / .27, toe = .735 * len, heel = .275 * len, here = R.tread(this.d), fit = t => { const lo = t.a > -1e8 ? t.a + heel + (t.ha > 0 ? -.035 : .012) : -1e9, hi = t.b < 1e8 ? t.b - toe + (t.hb > 0 ? -.022 : .045) : 1e9; return lo > hi ? [(lo + hi) / 2, (lo + hi) / 2] : [lo, hi]; }, a = fit(here), c0 = clamp(d, a[0], a[1]); let best = c0, cost = Math.abs(c0 - d) + (c0 - this.d < L * .42 ? 9 : 0);
      // The next tread; past one too short for a foot (a ledge, a drain) also the one behind it: they step over what they cannot stand on, and only where nothing else is within reach onto the middle of it.
      if (here.b < 1e8 && here.b - this.d < L * 1.7) for (let t = here, rise = 0, k = 0; k < 12 && t.b < 1e8; k++) { rise += t.hb; t = R.tread(t.b + .02); const room = t.b - t.a > .5 * len, c = fit(t), x = room ? clamp(d, Math.min(c[0] + (k ? .06 : 0), c[1]), c[1]) : (t.a + t.b) / 2, q = Math.abs(x - d) + (x - this.d > L * 1.5 ? 4 : 0) + (room ? 0 : 2); if (q <= cost) { best = x; cost = q; step = rise; } if (room || x > d) break; }
      d = best - this.d < .1 * L ? d : best; // every step gets on, or they would tread on the spot for ever
    }
    // Sideways: keep to the lane, and make room for people early.
    let lat = this.lat; if (!stop) { let to = st.lane; if (crowd) to = crowd(this, R, d, L); const m = (this.ease ? .34 : .20) * (step ? .7 : 1), l0 = lat; lat += clamp(to - lat, -m, m);
      if (crowd && n === 3 && this.clear) { // this step is about to be taken: only onto free ground, however short or sideways, or not at all
        let best = null, bc = 1e9; const d0 = this.d; for (const q of R.risers.length ? [1] : [1, .72, .45, .2]) for (const e of [lat, l0, l0 + m, l0 - m, l0 + m / 2, l0 - m / 2]) { const l1 = clamp(e, -Math.max(st.half, Math.abs(l0)), Math.max(st.half, Math.abs(l0))), c = (1 - q) * 1.2 + Math.abs(l1 - to) * .9; if (c < bc && this.clear(this, R, d0 + (d - d0) * q, l1)) { bc = c; best = [d0 + (d - d0) * q, l1]; } }
        if (best) [d, lat] = best; else { stop = true; d = d0; lat = l0; this.rest = .5 + 1.2 * rnd(this.seed, this.count); if (!this.want) this.want = 'stop'; }
      } }
    f = this.print(R, d, lat, side); const gap = d - this.d, h = prev ? f.y - prev.y - (f.g + prev.g) / 2 * gap : 0, up = step > 0 || h > .06, down = step < 0 || h < -.06, wide = clamp(gap / (this.L0 * .95), .0, 1.15);
    if (up || (stairs > 0 && gap < .45)) { f.stair = up ? 1 : 0; f.strike = 2 * D; f.off = 44 * D; f.rise = .43; f.lift = up ? .055 + .25 * Math.max(0, h) : .03; } else if (down || (stairs < 0 && gap < .45)) { f.stair = down ? -1 : 0; f.strike = down ? -17 * D : 4 * D; f.off = 40 * D; f.rise = .40; f.lift = .03; }
    else { const s = f.g; f.strike = (s > 0 ? Math.max(5, 19 - 85 * s) : 19 + 30 * s) * D * wide; f.off = (s < 0 ? 58 + 90 * s : 58 + 30 * s) * D * Math.max(.25, wide); f.rise = RISE - Math.max(0, s) * .3; f.lift = .020 + .05 * Math.abs(s); if (prev) prev.off *= clamp(.35 + .65 * wide); }
    if (stop) { f.strike = 0; f.off = 0; f.lift = .022; f.stopped = 1; if (prev) prev.off = 0; }
    const q = F[n - 2]; f.hump = q && !f.stair && !prev.stair ? Math.max(0, prev.y - (q.y + f.y) / 2, R.risers.length ? this.ledge(R, q, f) : 0) : 0; f.pre = pre; f.gap = gap; this.lat = lat; this.d = d; F.push(f); if (this.ease > 0) this.ease--;
  }
  // How much higher a foot is lifted that is carried from a to b over something standing between them: a third more than that is high and 2 cm, since the heel comes down close behind it.
  ledge(R, a, b) { let h = 0, t = R.tread(a.d); if (a.way !== R) return 0; for (let k = 0; k < 12; k++) { t = R.tread(t.b + 1e-3); if (!(t.b < b.d)) break; const m = (t.a + t.b) / 2; h = Math.max(h, R.at(m, Q).y - lerp(a.y, b.y, (m - a.d) / (b.d - a.d))); } return h > 0 ? Math.min(h * 1.3 + .02, .35) : 0; }
  // Length and shape of the current stretch of pelvis path: quadratic curve from the middle of (B, A) to the middle of (A, C), pulled towards A.
  seg() { const [, B, A, C] = this.F; const ax = (B.x + A.x) / 2, az = (B.z + A.z) / 2, bx = (A.x + C.x) / 2, bz = (A.z + C.z) / 2; let l = 0, px = ax, pz = az; for (let i = 1; i <= 4; i++) { const t = i / 4, u = 1 - t, x = u * u * ax + 2 * u * t * A.x + t * t * bx, z = u * u * az + 2 * u * t * A.z + t * t * bz; l += Math.hypot(x - px, z - pz); px = x; pz = z; } this.len = Math.max(l, .09); }
  // Advance by dt at speed v. crowd: see plan(). since: how many seconds of the tick were over when they came to where they are now (view() counts from its beginning).
  move(dt, crowd, since = 0) {
    const F = this.F, z = this.s0; this.crowd = crowd; for (let i = 0; i < 5; i++) z.F[i] = F[i]; z.p = this.p; z.len = this.len; z.v = 0; z.hold = this.hold > 0; if (this.hold > 0) { this.hold -= dt; if (this.hold > 0) return; this.hold = 0; this.resume(); }
    const A = F[2], C = F[3], cad = this.st.speed / this.L0, s = A.g; let v = this.st.speed * (this.brake ?? 1) * (this.st.steep ? 1 / Math.hypot(1, s) : s > 0 ? 1 - 1.5 * s : 1 + .9 * s); const stair = A.stair || C.stair, cap = this.len * cad * (stair ? 1 : C.turning || A.turning ? .92 : 1.12); v = Math.min(v, cap); if (C.stopped) v = Math.min(Math.max(v, this.st.speed * .4), Math.sqrt(Math.max(.02, 1.5 * this.len * (1.12 - this.p)))); if (F[4].stopped && !C.stopped) v = Math.min(v, this.st.speed * .72); if (A.stopped) v = Math.min(v, .22 + 1.1 * this.p); if (this.want && !C.stopped) v = Math.max(v, Math.min(cap, this.st.speed * .5));
    this.v += clamp(v - this.v, -1.6 * dt, 1.1 * dt); this.v = clamp(this.v, .16 * this.len, cap * 1.1); this.dist += this.v * dt; z.v = this.v; if (since) z.p -= z.v * since / z.len; this.p += this.v * dt / this.len; let guard = 0;
    while (this.p >= 1 && guard++ < 6) { const l = this.len; if (F[3].stopped) { this.p = 1; this.v = .1; this.arrive(); return; } this.p = (this.p - 1) * l; F.shift(); const N = F[3], z = N?.pre; if (crowd && z && !N.stopped && !N.turning && !this.turn && !A.stair) { F.pop(); F[2].off = z.off; this.d = z.d; this.lat = z.lat; this.count = z.count; this.plan(crowd); } while (F.length < 5) this.plan(crowd); this.seg(); this.p /= this.len; }
  }
  arrive() { // both feet down, side by side
    const w = this.want; this.want = null; if (w === 'end') { this.next = 'turn'; this.hold = this.st.pause * (.35 + rnd(this.seed, this.count) * 1.3); } else { this.next = 'go'; this.hold = this.rest ?? 4; } this.hold = Math.max(1e-6, this.hold); // also without a pause they come to a stand: resume() goes on from there
  }
  resume() { // set off again from standing, turning round first at the end of the route
    const F = this.F, A = F[2], C = F[3]; F.length = 4; this.ease = 3; Object.assign(A, { off: 42 * D, rise: .5 }); Object.assign(C, { off: 50 * D, rise: .37 }); if (this.next === 'turn') { const R = this.routes[this.r], n = 4, D1 = -this.st.lane - this.lat; this.turn = { k: 0, n, a: Math.PI * (D1 >= 0 ? 1 : -1), adv: this.tight ? .02 : clamp(Math.abs(D1) * Math.PI / 2 / n, .08, .30), d: this.d, c: { x: (A.x + C.x) / 2, z: (A.z + C.z) / 2 } }; this.tight = 0; } F.shift(); while (F.length < 5) this.plan(this.crowd ?? null); this.seg(); this.p = 0; this.next = null; this.fromRest = 1; this.aim = this.endD = undefined;
  }
  get standing() { return this.hold > 0; }
  // The segment and phase `a` seconds into the tick that `move` last made.
  view(a) { const z = this.s0, o = this.s1, p = z.p + z.v * a / z.len; if (p < 1 || z.hold || this.len === z.len && this.F[2] === z.F[2]) { o.F = z.F; o.p = Math.min(p, 1); o.len = z.len; } else { o.F = this.F; o.p = clamp((p - 1) * z.len / this.len); o.len = this.len; } if (o.p < 0) o.p = 0; o.v = z.v || this.v; return o; }
  // Where the pelvis is over the ground now.
  where(o, s = this) { const [, B, A, C] = s.F, t = s.p, u = 1 - t, a = u * u * .5, b = u * u * .5 + 2 * u * t + t * t * .5, c = t * t * .5; o.x = B.x * a + A.x * b + C.x * c; o.z = B.z * a + A.z * b + C.z * c; o.y = B.y * a + A.y * b + C.y * c; o.w = A.w + wrap(B.w - A.w) * a + wrap(C.w - A.w) * c; return o; }
  // Fill pelvis, trunk and feet controls. Arms are set by the caller from o.swing.
  pose(c, s = this) {
    const { b, st } = this, F = s.F, p = s.p, [Z, Bf, A, C, N] = F, sA = A.side, sB = 1 - sA, o = sA ? -1 : 1, g = b.foot, W = this.where(Q2, s), t = p * p * (3 - 2 * p), gap = lerp(Math.hypot(A.x - Bf.x, A.z - Bf.z), Math.hypot(C.x - A.x, C.z - A.z), t), k = clamp(gap / this.L0, .12, 1.15), vk = clamp(s.v / 1.25, .3, 1.25);
    planted(A, g[sA], p / 2, c.foot[sA]); const cb = .5 + p / 2, ST = Bf.stance ?? STANCE; if (cb <= ST) planted(Bf, g[sB], cb, c.foot[sB]); else swinging(Bf, C, g[sB], (cb - ST) / (1 - ST), c.foot[sB]);
    // Height: lowest just after the front foot lands, highest over the straight standing leg, less what stairs take out of the leg.
    const rise0 = Math.abs(A.y - Bf.y) * (A.stair ? .5 : .24), rise1 = Math.abs(C.y - A.y) * (C.stair ? .5 : .24), up = lerp(Math.max(0, A.stair), Math.max(0, C.stair), t), dn = lerp(Math.max(0, -A.stair), Math.max(0, -C.stair), t), half = gap / 2, drop = (half * half / (2 * b.L)) * .50, wave = .5 + .5 * Math.cos(TAU * (p - .14)), flex = .004 + (st.bent ?? 0) * .012 + Math.max(0, -lerp(A.g, C.g, t)) * .06;
    let y = W.y + b.ankle + b.L * (1 - flex) - drop * wave - lerp(rise0, rise1, t) * (1 - .5 * (up + dn) * Math.sin(Math.PI * p) ** 2) - .012 * up + .010 * dn * Math.sin(Math.PI * p);
    // Attitude
    const cs = Math.cos(Math.PI * p), sn = Math.sin(Math.PI * p), yaw = W.w, twist = (4.6 * D + st.sway * 1.8 * D) * k, slope = Bf.g * (1 - p) * (1 - p) * .5 + A.g * (.5 + p - p * p) + C.g * p * p * .5, lean = 2.4 * D + 1.6 * D * vk + (slope > 0 ? slope * 42 * D : slope * 14 * D) + 6.5 * D * up - .5 * D * dn + st.lean;
    c.yaw = yaw - o * twist * cs; c.pitch = lean * .30 + 1.0 * D * Math.sin(TAU * p + .6) * k; c.roll = o * (3.4 * D + st.sway * 2.2 * D) * k * Math.sin(Math.PI * Math.pow(p, .72)); c.sp = lean * .75 - .9 * D * Math.sin(TAU * p + .4) * k; c.sy = o * twist * cs * 2.05; c.sr = -c.roll * 1.05 - o * 1.1 * D * sn * k; c.bend = st.slump ?? 0; c.x = W.x; c.z = W.z; c.y = y;
    // Never ask a planted leg to be longer than it is.
    const hy = Math.cos(c.yaw), hs = -Math.sin(c.yaw), M = b.L * .9985, room = (f, side, slack, px = c.x, pz = c.z) => { const q = side ? -1 : 1, ex = px + hy * q * b.hipX - f.x, ez = pz + hs * q * b.hipX - f.z; return f.y + Math.sqrt(Math.max(.01, M * M - ex * ex - ez * ez)) - q * Math.sin(c.roll) * b.hipX + slack; };
    let lim = room(c.foot[sA], sA, 0); if (cb < .74) lim = Math.min(lim, room(c.foot[sB], sB, .16 * ease(.57, .74, cb))); planted(C, g[sB], 0, A1); lim = soft(lim, room(A1, sB, .30 * (1 - ease(.08, 1, p)), (A.x + C.x) / 2, (A.z + C.z) / 2), .02); this.short = Math.min(0, lim - c.y); c.y = soft(c.y, lim, .018);
    c.foot[0].knee = c.foot[1].knee = (st.knee ?? 0); return c;
  }
}
