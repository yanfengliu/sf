// Moves one piece of washing: gravity, wind, threads that hardly stretch, seams, and layers that do not pass through each other. Only the bake uses this (bake.mjs); the page plays back what came out.
// A piece is made of nets (cuts.js). Threads of a net are held at their length, its diagonals give way a little, bending costs what it costs in cotton, terry or denim. Many small steps with one round of corrections each: that stays calm and keeps cloth from stretching like rubber.
// The air pushes on every spot with the square of its speed across the cloth. A large sheet has to move the air behind it too, about as much again as its own weight: that is why it swings slowly while a sock flutters.
const { sqrt, max, min, abs, floor, hypot } = Math;
export const FABRIC = { // kilos per square metre as it hangs there, still a little damp; how hard it is to bend (newton metres), to pull (metres per newton), to shear (metres per newton)
  sheet: { mass: 0.185, bend: 9e-6, pull: 1.0e-3, shear: 0.022 }, poplin: { mass: 0.150, bend: 9e-6, pull: 1.0e-3, shear: 0.020 }, jersey: { mass: 0.200, bend: 5e-6, pull: 4e-3, shear: 0.090 }, terry: { mass: 0.52, bend: 5e-5, pull: 1.6e-3, shear: 0.016 }, waffle: { mass: 0.26, bend: 2e-5, pull: 1.4e-3, shear: 0.018 }, denim: { mass: 0.52, bend: 1.4e-4, pull: 6e-4, shear: 0.006 }, twill: { mass: 0.34, bend: 6e-5, pull: 7e-4, shear: 0.009 }, viscose: { mass: 0.150, bend: 4e-6, pull: 1.6e-3, shear: 0.040 }, knit: { mass: 0.30, bend: 2.4e-5, pull: 6e-3, shear: 0.040 }, net: { mass: 0.07, bend: 2e-5, pull: 2e-3, shear: 0.02 },
};

export class Cloth {
  // fine: how many cells of the solver lie in one cell of the net that is kept
  constructor(cut, { fine = 1, seed = 1 } = {}) {
    this.cut = cut; const f = this.fine = fine; let n = 0; let s = seed * 48271 % 2147483647; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
    this.nets = cut.nets.map((g, i) => { const nu = (g.nu - 1) * f + 1, nv = (g.nv - 1) * f + 1, o = n; n += nu * nv; return { ...g, i, nu, nv, o }; });
    // Spots that are sewn together are one
    const root = Int32Array.from({ length: n }, (_, i) => i), find = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
    const edge = (g, e, k) => { const { o, nu, nv } = this.nets[g]; return e === 'u0' ? o + k * nu : e === 'u1' ? o + k * nu + nu - 1 : e === 'v0' ? o + k : o + (nv - 1) * nu + k; };
    for (const [g, e, a, b, h, d, c, q] of cut.seams ?? []) { const m = abs(b - a) * f, x = Math.sign(b - a), y = Math.sign(q - c); for (let k = 0; k <= m; k++) { const i = find(edge(g, e, a * f + x * k)), j = find(edge(h, d, c * f + y * k)); if (i !== j) root[max(i, j)] = min(i, j); } }
    // An edge that is sewn on in the middle of another net: n spots of it, along column col from row on
    for (const { g, e, h, col, row, n: long } of cut.inner ?? []) for (let k = 0; k <= (long - 1) * f; k++) { const { o, nu } = this.nets[h], i = find(edge(g, e, k)), j = find(o + (row * f + k) * nu + col * f); if (i !== j) root[max(i, j)] = min(i, j); }
    const id = this.id = new Int32Array(n), of = []; { const num = new Map(); for (let i = 0; i < n; i++) { const r = find(i); if (!num.has(r)) { num.set(r, of.length); of.push(r); } id[i] = num.get(r); } } const N = this.N = of.length; this.all = n;
    this.x = new Float64Array(N * 3); this.v = new Float64Array(N * 3); this.p = new Float64Array(N * 3); this.w = new Float64Array(N); this.m = new Float64Array(N); this.area = new Float64Array(N); this.normal = new Float64Array(N * 3); this.air = new Float64Array(N * 3);
    // Where every spot lies on the table and where it hangs at first
    const flat = this.flat = new Float64Array(n * 2), many = new Uint8Array(N), added = cut.air ?? 0.12; for (const g of this.nets) for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const k = g.o + j * g.nu + i, q = id[k], c = g.p(i / f, j / f), a = g.at(i / f, j / f); flat[k * 2] = c[0]; flat[k * 2 + 1] = c[1]; const m = many[q]++; for (let d = 0; d < 3; d++) this.x[q * 3 + d] = (this.x[q * 3 + d] * m + a[d]) / (m + 1); }
    for (let i = 0; i < N; i++) this.x[i * 3 + 2] += (rnd() - 0.5) * 0.004;
    // Weight: by the area around each spot; hems are three layers thick
    for (const g of this.nets) { const F = FABRIC[g.fabric ?? cut.fabric], { nu, nv, o } = g; g.F = F; for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) { const a = o + j * nu + i, P = [a, a + 1, a + nu + 1, a + nu].map(k => [flat[k * 2], flat[k * 2 + 1]]); let A = 0; for (let k = 0; k < 4; k++) { const [x, y] = P[k], [X, Y] = P[(k + 1) % 4]; A += x * Y - X * y; } A = abs(A) / 2; const thick = (g.thick?.((i + 0.5) / f, (j + 0.5) / f) ?? 1); for (const k of [a, a + 1, a + nu + 1, a + nu]) { this.area[id[k]] += A / 4; this.m[id[k]] += A / 4 * F.mass * thick; } } }
    this.inert = new Float64Array(N); for (let i = 0; i < N; i++) { this.inert[i] = this.m[i] + added * this.area[i]; this.w[i] = 1 / this.inert[i]; }
    this.threads(); this.pegs();
  }
  threads() {
    const { id, flat, nets } = this, E = [], S = [], B = [], len = (a, b) => hypot(flat[a * 2] - flat[b * 2], flat[a * 2 + 1] - flat[b * 2 + 1]);
    for (const g of nets) { const { o, nu, nv, F } = g, at = (i, j) => o + j * nu + i; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = at(i, j); if (j + 1 < nv) { const l = len(a, at(i, j + 1)); if (l > 1e-5) E.push(id[a], id[at(i, j + 1)], l, F.pull * (g.pullV ?? 1)); } if (i + 1 < nu) { const l = len(a, at(i + 1, j)); if (l > 1e-5) E.push(id[a], id[at(i + 1, j)], l, F.pull * (g.pullU ?? 1)); }
      if (i + 1 < nu && j + 1 < nv) { S.push(id[a], id[at(i + 1, j + 1)], len(a, at(i + 1, j + 1)), F.shear); S.push(id[at(i + 1, j)], id[at(i, j + 1)], len(at(i + 1, j), at(i, j + 1)), F.shear); }
      for (const [d, ok, wide] of [[1, i + 2 < nu, nu], [nu, j + 2 < nv, nv]]) if (ok) { const b = a + d, c = b + d, l0 = len(a, b), l1 = len(b, c); if (l0 < 1e-4 || l1 < 1e-4) continue; const h = (l0 + l1) / 2, p = h / l0, q = h / l1, rx = p * flat[a * 2] - (p + q) * flat[b * 2] + q * flat[c * 2], ry = p * flat[a * 2 + 1] - (p + q) * flat[b * 2 + 1] + q * flat[c * 2 + 1]; const stiff = F.bend * (g.stiff?.((i + (d === 1 ? 1 : 0)) / this.fine, (j + (d === 1 ? 0 : 1)) / this.fine) ?? 1); void wide; B.push(id[a], id[b], id[c], p, q, hypot(rx, ry), h * h / stiff); } } }
    this.E = Float64Array.from(E); this.S = Float64Array.from(S); this.B = Float64Array.from(B);
  }
  // A peg holds one spot on the rope, on both layers where there are two; the cloth can turn there about the rope. rail: a rope that carries the cloth over its whole width (a sheet laid over it)
  pegs() {
    const { cut, nets, fine: f, id, w, x } = this; this.held = [];
    for (const q of cut.pegs) { const g = nets[q.g], n = id[g.o + (q.v ?? 0) * f * g.nu + q.u * f]; w[n] = 0; x[n * 3] = q.x; x[n * 3 + 1] = q.y ?? 0; x[n * 3 + 2] = q.z ?? 0; this.held.push(n); const h = cut.nets[q.g + 1]; if (cut.layers?.some(l => l[0] === q.g) && h) { const k = id[nets[q.g + 1].o + q.u * f]; if (k !== n) { w[k] = 0; x[k * 3] = q.x; x[k * 3 + 1] = 0; x[k * 3 + 2] = -0.002; this.held.push(k); } } }
    this.rail = []; if (cut.rail) { const g = nets[cut.rail.g], j = cut.rail.v * f; for (let i = 0; i < g.nu; i++) this.rail.push(id[g.o + j * g.nu + i]); for (const n of this.rail) { x[n * 3 + 1] = cut.rail.y ?? 0.004; x[n * 3 + 2] = 0; } }
  }
  // Directions the cloth faces, for every spot
  faces() {
    const { nets, id, x, normal: N } = this; N.fill(0);
    for (const { o, nu, nv } of nets) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * nu + i, a = id[i ? k - 1 : k] * 3, b = id[i + 1 < nu ? k + 1 : k] * 3, c = id[j ? k - nu : k] * 3, d = id[j + 1 < nv ? k + nu : k] * 3, q = id[k] * 3, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[d], vy = x[c + 1] - x[d + 1], vz = x[c + 2] - x[d + 2]; N[q] += uy * vz - uz * vy; N[q + 1] += uz * vx - ux * vz; N[q + 2] += ux * vy - uy * vx; }
    for (let i = 0; i < N.length; i += 3) { const l = 1 / sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2] + 1e-18); N[i] *= l; N[i + 1] *= l; N[i + 2] *= l; }
  }
  // Spots that have come close to each other without being neighbours on the cloth. They are kept r apart: at three quarters of a cell no spot fits between four others, so no layer ever gets through another.
  crowd(r, reach) {
    const { x, N } = this, R = r + reach, C = this.grid ??= { head: new Int32Array(1 << 15), next: new Int32Array(N) }, M = C.head.length - 1, { head, next } = C, out = []; head.fill(-1); const key = (i, j, k) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & M;
    if (!this.near) { const near = this.near = Array.from({ length: N }, () => new Set()), link = L => { for (let k = 0; k < L.length; k += 4) { near[L[k]].add(L[k + 1]); near[L[k + 1]].add(L[k]); } }; link(this.E); link(this.S); }
    const R2 = R * R, near = this.near; for (let i = 0; i < N; i++) { const a = floor(x[i * 3] / R), b = floor(x[i * 3 + 1] / R), c = floor(x[i * 3 + 2] / R), X = x[i * 3], Y = x[i * 3 + 1], Z = x[i * 3 + 2], seen = near[i];
      for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let s = -1; s <= 1; s++) for (let j = head[key(a + p, b + q, c + s)]; j >= 0; j = next[j]) { const dx = X - x[j * 3], dy = Y - x[j * 3 + 1], dz = Z - x[j * 3 + 2]; if (dx * dx + dy * dy + dz * dz < R2 && floor(x[j * 3] / R) === a + p && floor(x[j * 3 + 1] / R) === b + q && floor(x[j * 3 + 2] / R) === c + s && !seen.has(j)) out.push(i, j); }
      const k = key(a, b, c); next[i] = head[k]; head[k] = i; }
    this.close = out;
  }
  // One picture of h seconds in n small steps. air: the wind (wind.js), already set to this second. calm: 0 to 1, slows everything down while the cloth settles
  step(h, n, air, calm = 0) {
    const { N, x, v, p, w, m, inert, area, normal, E, S, B, cut } = this, dt = h / n, k2 = 1 / (dt * dt), W = this.air, o = [0, 0, 0], swell = (cut.swell ?? 0) * 0.6 * air.U * air.U; for (let i = 0; i < N; i++) { air.at(x[i * 3], x[i * 3 + 1], o); W[i * 3] = o[0]; W[i * 3 + 1] = o[1]; W[i * 3 + 2] = o[2]; }
    const side = this.sides ??= (() => { const s = new Float64Array(N), c = new Uint8Array(N); for (const g of this.nets) for (let k = 0; k < g.nu * g.nv; k++) { const q = this.id[g.o + k]; s[q] += g.front ?? 0; c[q]++; } for (let i = 0; i < N; i++) s[i] /= c[i]; return s; })(), open = this.opens ??= (() => { /* newtons a square metre: what has been worn keeps the shape of the wearer a little, the two layers stand apart */ const s = new Float64Array(N), f = this.fine; for (const g of this.nets) if (g.open) for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) s[this.id[g.o + j * g.nu + i]] = g.open(i / f, j / f) * Math.sign(g.front ?? 0); return s; })();
    for (let s = 0; s < n; s++) {
      if (!(s & 3)) { this.faces(); this.crowd(this.apart, 0.010); }
      for (let i = 0, a = 0; i < N; i++, a += 3) { if (!w[i]) { p[a] = x[a]; p[a + 1] = x[a + 1]; p[a + 2] = x[a + 2]; continue; }
        const rx = W[a] - v[a], ry = W[a + 1] - v[a + 1], rz = W[a + 2] - v[a + 2], nx = normal[a], ny = normal[a + 1], nz = normal[a + 2], vn = rx * nx + ry * ny + rz * nz, A = area[i], f = 0.60 * 1.15 * A * abs(vn) * vn + (swell * side[i] + open[i]) * A, g = 0.60 * 0.05 * A * sqrt(rx * rx + ry * ry + rz * rz) + 0.012 * A, q = dt * w[i], c = 1 - min(1, (0.10 + calm * 6) * dt);
        // the push of the air may stop a spot relative to the wind, never throw it past
        const most = abs(vn) * inert[i] / dt * 0.5, F = max(-most, min(most, f)); v[a] = (v[a] + q * (F * nx + g * (rx - vn * nx))) * c; v[a + 1] = (v[a + 1] + q * (F * ny + g * (ry - vn * ny) - 9.81 * m[i])) * c; v[a + 2] = (v[a + 2] + q * (F * nz + g * (rz - vn * nz))) * c;
        p[a] = x[a] + dt * v[a]; p[a + 1] = x[a + 1] + dt * v[a + 1]; p[a + 2] = x[a + 2] + dt * v[a + 2]; }
      pull(E, p, w, k2, s & 1); if (cut.tight !== 0) pull(E, p, w, k2, 0); pull(S, p, w, k2, s & 1);
      for (let k = 0; k < B.length; k += 7) { const a = B[k] * 3, b = B[k + 1] * 3, c = B[k + 2] * 3, r = B[k + 3], t = B[k + 4], u = r + t, wa = w[a / 3] * r * r, wb = w[b / 3] * u * u, wc = w[c / 3] * t * t, dx = r * p[a] - u * p[b] + t * p[c], dy = r * p[a + 1] - u * p[b + 1] + t * p[c + 1], dz = r * p[a + 2] - u * p[b + 2] + t * p[c + 2], l = sqrt(dx * dx + dy * dy + dz * dz), over = l - B[k + 5]; if (over <= 0) continue; const z = -over / (l * (wa + wb + wc + B[k + 6] * k2)), ka = z * w[a / 3] * r, kb = -z * w[b / 3] * u, kc = z * w[c / 3] * t; p[a] += ka * dx; p[a + 1] += ka * dy; p[a + 2] += ka * dz; p[b] += kb * dx; p[b + 1] += kb * dy; p[b + 2] += kb * dz; p[c] += kc * dx; p[c + 1] += kc * dy; p[c + 2] += kc * dz; }
      { const C = this.close ?? [], r = this.apart, r2 = r * r; for (let k = 0; k < C.length; k += 2) { const a = C[k], b = C[k + 1], i = a * 3, j = b * 3, dx = p[i] - p[j], dy = p[i + 1] - p[j + 1], dz = p[i + 2] - p[j + 2], d = dx * dx + dy * dy + dz * dz, s = w[a] + w[b]; if (d >= r2 || !s) continue; const l = sqrt(d) + 1e-9, t = (r - l) / (l * s) * 0.7, ka = t * w[a], kb = t * w[b]; p[i] += ka * dx; p[i + 1] += ka * dy; p[i + 2] += ka * dz; p[j] -= kb * dx; p[j + 1] -= kb * dy; p[j + 2] -= kb * dz; } }
      for (const i of this.rail) { p[i * 3 + 1] = cut.rail.y ?? 0.004; p[i * 3 + 2] = 0; }
      for (let i = 0; i < N * 3; i++) { v[i] = (p[i] - x[i]) / dt; x[i] = p[i]; }
    }
  }
  // Settles from a flat start and hands over every picture: each(k, spots of the nets that are kept)
  run({ air, fps = 30, sub = 16, settle = 6, seconds, each }) {
    this.apart = 0.75 * (this.cut.cell ?? 0.03) / this.fine; const go = fps * 2, F = 2, total = Math.round((settle + seconds) * go); for (let k = 0; k < total; k++) { const t = k / go - settle; air.set(t); this.step(1 / go, sub, air, t < -settle * 0.6 ? 1 : 0); if (k + 1 >= settle * go && (k + 1 - settle * go) % F === 0) each(Math.round((k + 1 - settle * go) / F), this.kept()); }
  }
  kept() { const out = new Float32Array(this.all * 3); for (let k = 0; k < this.all; k++) { const q = this.id[k] * 3; out[k * 3] = this.x[q]; out[k * 3 + 1] = this.x[q + 1]; out[k * 3 + 2] = this.x[q + 2]; } return out; }
  // How far the threads are longer than they were cut, as a share: mean and most
  stretch() { let a = 0, b = 0; const { E, x } = this; for (let k = 0; k < E.length; k += 4) { const i = E[k] * 3, j = E[k + 1] * 3, l = sqrt((x[i] - x[j]) ** 2 + (x[i + 1] - x[j + 1]) ** 2 + (x[i + 2] - x[j + 2]) ** 2) / E[k + 2] - 1; a += abs(l); b = max(b, l); } return [a / (E.length / 4), b]; }
}
function pull(L, p, w, k2, back) {
  for (let q = back ? L.length - 4 : 0; q >= 0 && q < L.length; q += back ? -4 : 4) { const a = L[q], b = L[q + 1], s = w[a] + w[b]; if (!s) continue; const i = a * 3, j = b * 3, dx = p[i] - p[j], dy = p[i + 1] - p[j + 1], dz = p[i + 2] - p[j + 2], l = sqrt(dx * dx + dy * dy + dz * dz) + 1e-12, z = (L[q + 2] - l) / (l * (s + L[q + 3] * k2)), ka = z * w[a], kb = z * w[b]; p[i] += ka * dx; p[i + 1] += ka * dy; p[i + 2] += ka * dz; p[j] -= kb * dx; p[j + 1] -= kb * dy; p[j + 2] -= kb * dz; }
}
