// What lies between bones and skin of an animal of the zoo: bones that show, muscles, fat and folds as rounded bodies that run into each other. No three.js: runs in a worker and in Node.
// Everything is in metres and in the place it has in the standing animal: x to its left, y up, z ahead, the ground at y = 0. The skin is drawn once over the standing animal (net.js); its bones carry it from there (rig.js).
const { min, max, abs, sqrt, hypot, exp, floor, ceil, sin, cos, sign, pow, PI } = Math;

// ---- turning and vectors. A turn is [x, y, z, w]
export const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const inv = a => [-a[0], -a[1], -a[2], a[3]];
export const about = (x, y, z, a) => { const l = hypot(x, y, z) || 1, s = sin(a / 2) / l; return [x * s, y * s, z * s, cos(a / 2)]; };
export const turn = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
export const unit = v => { const l = hypot(...v) || 1; return v.map(c => c / l); };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, DEG = PI / 180;
// The turn that brings z on to `ahead` and y as near as it can to `up`
export const frame = (ahead, up) => { const z = unit(ahead), x = unit(cross(up, z)), y = cross(z, x); return fromAxes(x, y, z); };
export const fromAxes = (x, y, z) => { const t = x[0] + y[1] + z[2]; if (t > 0) { const s = sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; } if (x[0] > y[1] && x[0] > z[2]) { const s = sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; } if (y[1] > z[2]) { const s = sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; } const s = sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; };
// A smooth way through numbers or points given at places: values v[i] at t[i], asked at t. No overshoot (each slope is held back where the values turn)
export const through = (t, v) => { const n = t.length, many = Array.isArray(v[0]), at = (i, k) => many ? v[i][k] : v[i], K = many ? v[0].length : 1, m = []; for (let k = 0; k < K; k++) { const d = []; for (let i = 0; i + 1 < n; i++) d.push((at(i + 1, k) - at(i, k)) / (t[i + 1] - t[i])); const s = new Float64Array(n); s[0] = d[0] ?? 0; s[n - 1] = d[n - 2] ?? 0; for (let i = 1; i + 1 < n; i++) { const a = d[i - 1], b = d[i]; if (a * b <= 0) { s[i] = 0; continue; } const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; s[i] = (w1 + w2) / (w1 / a + w2 / b); } m.push(s); }
  return x => { let i = 0; while (i + 2 < n && x > t[i + 1]) i++; const h = t[i + 1] - t[i], u = clamp((x - t[i]) / h), u2 = u * u, u3 = u2 * u, a = 2 * u3 - 3 * u2 + 1, b = u3 - 2 * u2 + u, c = 3 * u2 - 2 * u3, e = u3 - u2, one = k => a * at(i, k) + b * h * m[k][i] + c * at(i + 1, k) + e * h * m[k][i + 1]; return many ? Array.from({ length: K }, (_, k) => one(k)) : one(0); }; };
// A curve through points, round at every one of them; points on it at even steps of its own count (0 .. n - 1)
export const curve = P => { const n = P.length, q = i => P[clamp(i, 0, n - 1)]; return s => { const i = min(n - 2, max(0, floor(s))), u = s - i, a = i ? q(i - 1) : add(q(0), sub(q(1), q(0)), -1), b = q(i), c = q(i + 1), d = i + 2 < n ? q(i + 2) : add(q(n - 1), sub(q(n - 1), q(n - 2))); return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); }; };

// ---- an animal in the making: its joints, and the bodies round them
export const EGG = 0, ROD = 1, LOFT = 2, BUMP = 3, RIDGE = 4;
export class Form {
  constructor() { this.names = []; this.index = {}; this.up = []; this.rest = []; this.parts = []; this.floor = -1e9; /* nothing of it reaches below: the soles are flat */ this.g = 0; this.G = 0; this.limb = 0; this.base = {}; }
  // A bone and the joint about which it turns
  bone(name, parent, at) { this.index[name] = this.names.length; this.names.push(name); this.up.push(parent === null ? -1 : this.index[parent]); this.rest.push(at); return this; }
  at(name) { return this.rest[this.index[name]]; }
  // What follows is joined among itself and then, as a whole and this softly (m), to all before it
  group(G) { this.g++; this.G = G; return this; }
  // What follows is a limb of its own: it grows out of the trunk, and never together with another limb
  limbs(n) { this.limb = n; this.g++; return this; }
  // What every following part has unless it says otherwise: hair (m), comb (the way the coat lies there), zone
  wears(o) { this.base = { ...this.base, ...o }; return this; }
  put(p) { this.parts.push({ g: this.g, G: this.G, limb: this.limb, k: 0, hair: 0.012, comb: [0, -0.3, -1], ...this.base, ...p }); return this; }
  // bone: a name, or [[name, share], …]
  hang(bone) { return typeof bone === 'string' ? [[this.index[bone], 1]] : bone.map(([n, w]) => [this.index[n], w]); }
  // c: middle, r: half lengths along its own x, y, z, q: how it is turned
  egg(bone, k, c, r, o = {}) { return this.put({ type: EGG, bones: this.hang(bone), k, c, r: Array.isArray(r) ? r : [r, r, r], q: o.q ?? [0, 0, 0, 1], ...o }); }
  // From a to b, as thick as r0 there and r1 here
  rod(bone, k, a, b, r0, r1 = r0, o = {}) { const two = Array.isArray(bone) && typeof bone[0] === 'string'; return this.put({ type: ROD, bones: this.hang(two ? bone[0] : bone), bones2: two ? this.hang(bone[1]) : null, k, a, b, r0, r1, ...o }); }
  // A long body with changing section, one piece however it bends. P: points of its middle line, best where the section is widest. side: half widths to the animal's left and right, front: half widths towards `up` and away from it; one entry a point, a number or [one, other].
  // axis: all slices square to this way (a body that is thick for its bends), else each square to the line there. full: how much the corners between side and front swell ([towards up, away]): 1 is an ellipse, above it is squarer, below it is a roof. bones: [[name, from which point on], …], soft: over how many points one bone gives way to the next. cut: slices between two points. ends: how far the round ends stand out, as a share of the half width there. comb 1: the coat lies along the way, -1 against it
  loft(k, P, side, front, { up = [0, 1, 0], axis = null, full = 1, bones, soft = 0.5, cut = 5, ends = [1, 1], comb = 1, hairs = null, ...o }) {
    const n = P.length, way = curve(P), T = P.map((_, i) => i), two = v => v.map(w => Array.isArray(w) ? w : [w, w]), A = through(T, two(side)), B = through(T, two(front)), ups = Array.isArray(up[0]) ? through(T, up) : () => up, fulls = Array.isArray(full) ? through(T, two(full)) : () => [full, full], holds = this.chain(bones, soft), hair = Array.isArray(hairs) ? through(T, hairs) : null, S = [], N = (n - 1) * cut;
    for (let i = 0; i <= N; i++) { const s = i / cut, c = way(s), t = axis ? unit(axis) : unit(sub(way(min(n - 1, s + 0.05)), way(max(0, s - 0.05)))), u = ups(s), y = unit(add(u, t, -dot(u, t))); let x = cross(y, t); if (x[0] < -1e-3 || abs(x[0]) <= 1e-3 && x[2] < 0) x = x.map(v => -v); S.push({ c, t, x, y, a: A(s), b: B(s), f: fulls(s), w: holds(s), hair: hair?.(s) }); }
    return this.put({ type: LOFT, k, S, ends, ...(typeof comb === 'number' ? { along: comb } : { along: 0, comb }), ...o });
  }
  // Which bones hold a place along a row of them: [[name, from], …] -> s -> [[bone, share], …]
  chain(bones, soft) { const L = bones.map(([n, s]) => [this.index[n], s]), wide = Array.isArray(soft) ? soft : L.map(() => soft); return s => { const w = new Map(); let left = 1; for (let i = L.length - 1; i > 0; i--) { const t = smooth(L[i][1] - wide[i], L[i][1] + wide[i], s) * left; if (t > 0) w.set(L[i][0], (w.get(L[i][0]) ?? 0) + t); left -= t; } if (left > 0) w.set(L[0][0], (w.get(L[0][0]) ?? 0) + left); return [...w]; }; }
  // Takes away: same bodies as above, with take: true
  // A swelling (or, less than nought, a hollow) of the skin: high at its middle, gone at r
  bump(c, r, high, o = {}) { return this.put({ type: BUMP, c, r: Array.isArray(r) ? r : [r, r, r], q: o.q ?? [0, 0, 0, 1], high, ...o }); }
  // The same along a line: veins, tendons, folds, ribs. wide: half its width
  ridge(P, wide, high, o = {}) { const way = curve(P), N = max(1, ceil((P.length - 1) * (o.cut ?? 4))), q = Array.from({ length: N + 1 }, (_, i) => way(i / N * (P.length - 1))), f = o.fade ?? 0.25, h = t => high * smooth(0, f, t) * smooth(1, 1 - f, t), w = Array.isArray(wide) ? through(wide.map((_, i) => i / (wide.length - 1)), wide) : () => wide; this.lines = (this.lines ?? 0) + 1; for (let i = 0; i < N; i++) this.put({ type: RIDGE, line: this.lines, a: q[i], b: q[i + 1], w0: w(i / N), w1: w((i + 1) / N), h0: h(i / N), h1: h((i + 1) / N), ...o }); return this; }
}
// Both sides: f(1, 'L'), f(-1, 'R')
export const two = f => { f(1, 'L'); f(-1, 'R'); };

const W = 18; // numbers a part
export class Field {
  constructor(form) {
    const P = this.parts = form.parts.slice().sort((a, b) => order(a) - order(b) || (order(a) === 2 ? (a.line ?? 0) - (b.line ?? 0) : a.limb - b.limb || a.g - b.g)), n = this.n = P.length; this.form = form; this.floor = form.floor; this.bones = form.names.length; 
    this.type = Uint8Array.from(P, p => p.type); this.kind = Uint8Array.from(P, p => p.type >= BUMP ? 2 : p.take ? 1 : 0); this.g = Int32Array.from(P, p => p.g); this.G = Float64Array.from(P, p => p.G); this.limb = Uint8Array.from(P, p => p.limb); this.line = Int32Array.from(P, p => p.line ?? 0); this.A = new Float64Array(n * W); this.o = new Float64Array(n * 4); this.D = new Float64Array(n); this.soft = new Float64Array(n);
    const zones = this.zones = [...new Set(P.flatMap(p => Object.keys(p.zone ?? {})))]; this.sums = new Float64Array(zones.length); this.J = new Float64Array(n); this.say = P.map(p => { const flat = l => [Int32Array.from(l, q => q[0]), Float64Array.from(l, q => q[1])]; return { soft: p.soft, hold: p.hold ?? 1, loft: p.type === LOFT, rod: p.type === ROD, along: p.along, hair: p.hair, comb: p.comb, bones: flat(p.bones ?? []), bones2: p.bones2 ? flat(p.bones2) : null, d: p.type === ROD ? sub(p.b, p.a) : null, S: p.S ? p.S.map(q => ({ w: flat(q.w), t: q.t, hair: q.hair })) : null, zone: Object.entries(p.zone ?? {}).map(([k, v]) => [zones.indexOf(k), v]) }; });
    const lofts = []; this.S0 = new Int32Array(n); this.SN = new Int32Array(n); let total = 0;
    P.forEach((p, i) => { const A = this.A, o = i * W; A[o] = p.k; let c, R, soft = max(p.k, p.G);
      if (p.type === EGG || p.type === BUMP) { c = p.c; R = max(...p.r); [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, j) => { const v = turn(p.q, a); for (let k = 0; k < 3; k++) A[o + 4 + j * 3 + k] = v[k] / p.r[j]; A[o + 13 + j] = 1 / p.r[j]; }); A[o + 16] = -min(...p.r); A[o + 17] = p.high ?? 0; if (p.type === BUMP) soft = 0; A.set(c, o + 1); }
      else if (p.type === LOFT) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const q of p.S) { const r = 1.3 * max(...q.a, ...q.b); for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], q.c[k] - r); hi[k] = max(hi[k], q.c[k] + r); } } c = mix3(lo, hi, 0.5); R = 0; for (const q of p.S) R = max(R, hypot(...sub(q.c, c)) + 1.3 * max(...q.a, ...q.b)); A.set([p.ends[0], p.ends[1]], o + 4); this.S0[i] = total; this.SN[i] = p.S.length - 1; total += p.S.length; lofts.push(p); }
      else { const d = sub(p.b, p.a), l = hypot(...d); c = add(p.a, d, 0.5); A.set(p.a, o + 1); if (p.type === ROD) { R = l / 2 + max(p.r0, p.r1); A.set([...d, p.r0, p.r1 - p.r0, 1 / max(l * l, 1e-12)], o + 4); } else { R = l / 2 + max(p.w0, p.w1); A.set([...d, 1 / p.w0, 1 / p.w1 - 1 / p.w0, 1 / max(l * l, 1e-12), p.h0, p.h1 - p.h0], o + 4); soft = 0; } }
      this.o.set([...c, R], i * 4); this.soft[i] = p.type >= BUMP ? 0 : soft; });
    for (let i = 0; i < n; i++) { const a = P[i], o = this.o; if (this.kind[i]) continue; for (let q = 0; q < n; q++) { const b = P[q]; if (q === i || this.kind[q] || a.limb && b.limb && a.limb !== b.limb) continue; const k = a.g === b.g ? max(a.k, b.k) : max(a.G, b.G); if (k > this.soft[i] && hypot(o[i * 4] - o[q * 4], o[i * 4 + 1] - o[q * 4 + 1], o[i * 4 + 2] - o[q * 4 + 2]) < o[i * 4 + 3] + o[q * 4 + 3] + k) this.soft[i] = k; } }
    if (n > 1024 || this.SN.some(v => v > 63)) throw new Error('too many parts or slices for the numbers in the lists'); this.all = Int32Array.from(P, (_, i) => i | this.SN[i] << 16); this.G0 = new Float64Array(64); this.G1 = new Float64Array(64);
    this.S = new Float64Array(total * 18); lofts.flatMap(p => p.S).forEach((q, i) => this.S.set([...q.c, ...q.t, ...q.x, ...q.y, ...q.a, ...q.b, ...q.f.map(v => v - 1)], i * 18)); this.slice = 0; this.E = new Float64Array(18); this.S1 = new Float64Array(total * 18);
    for (let i = 0; i < n; i++) { const N = this.SN[i], b = this.S0[i]; for (let j = 0; N && j <= N; j++) for (let k = 0; k < 18; k++) { const lo = max(0, j - 1), hi = min(N, j + 1); this.S1[(b + j) * 18 + k] = (this.S[(b + hi) * 18 + k] - this.S[(b + lo) * 18 + k]) / (hi - lo); } }
  }
  // How far the skin of one part is, less than nought inside. c: its number in a list
  one(c, x, y, z) {
    const i = c & 1023, A = this.A, o = i * W, X = x - A[o + 1], Y = y - A[o + 2], Z = z - A[o + 3], t = this.type[i];
    if (t === EGG) { const a = X * A[o + 4] + Y * A[o + 5] + Z * A[o + 6], b = X * A[o + 7] + Y * A[o + 8] + Z * A[o + 9], c = X * A[o + 10] + Y * A[o + 11] + Z * A[o + 12], e = a * A[o + 13], f = b * A[o + 14], g = c * A[o + 15], k0 = sqrt(a * a + b * b + c * c), k1 = sqrt(e * e + f * f + g * g); return k1 < 1e-6 ? A[o + 16] : k0 * (k0 - 1) / k1; }
    if (t === ROD) { const a = A[o + 4], b = A[o + 5], e = A[o + 6]; let h = (X * a + Y * b + Z * e) * A[o + 9]; h = h < 0 ? 0 : h > 1 ? 1 : h; const u = X - a * h, v = Y - b * h, w = Z - e * h; return sqrt(u * u + v * v + w * w) - (A[o + 7] + A[o + 8] * h); }
    // Between which two slices of the long body does it lie? Where its bend lets several claim the place, the nearest has it
    const S = this.S, base = this.S0[i], N = this.SN[i]; let lo = c >> 10 & 63, hi = c >> 16 & 63, best = 1e9, at = -1, h = 0, last = 0, w = 0;
    for (;;) { for (let j = lo, q = (base + lo) * 18; j <= hi; j++, q += 18) { const g = (x - S[q]) * S[q + 3] + (y - S[q + 1]) * S[q + 4] + (z - S[q + 2]) * S[q + 5]; if (j > lo && last >= 0 && g < 0) { const u = last / (last - g), r = q - 18, a = x - S[r] - (S[q] - S[r]) * u, b = y - S[r + 1] - (S[q + 1] - S[r + 1]) * u, c = z - S[r + 2] - (S[q + 2] - S[r + 2]) * u, d = a * a + b * b + c * c; if (d < best) { best = d; at = j - 1; h = u; } } last = g; }
      if (lo === 0) { const q = base * 18, g = (x - S[q]) * S[q + 3] + (y - S[q + 1]) * S[q + 4] + (z - S[q + 2]) * S[q + 5]; if (g < 0) { const a = x - S[q], b = y - S[q + 1], c = z - S[q + 2], d = a * a + b * b + c * c; if (d < best) { best = d; at = 0; h = 0; w = g / A[o + 4]; } } } if (hi === N && last >= 0) { const r = (base + N) * 18, a = x - S[r], b = y - S[r + 1], c = z - S[r + 2], d = a * a + b * b + c * c; if (d < best) { at = N - 1; h = 1; w = last / A[o + 5]; } } if (at >= 0) break; if (lo === 0 && hi === N) return 1; lo = 0; hi = N; }
    this.slice = at + h;
    // What the section is there: a smooth way from slice to slice, so that no ring shows on the skin
    const q = (base + at) * 18, r = q + 18, D = this.S1, E = this.E, h2 = h * h, h3 = h2 * h, A0 = 2 * h3 - 3 * h2 + 1, A1 = h3 - 2 * h2 + h, B0 = 3 * h2 - 2 * h3, B1 = h3 - h2; for (let k = 0; k < 3; k++) E[k] = A0 * S[q + k] + A1 * D[q + k] + B0 * S[r + k] + B1 * D[r + k]; for (let k = 6; k < 12; k++) E[k] = A0 * S[q + k] + A1 * D[q + k] + B0 * S[r + k] + B1 * D[r + k];
    const cx = x - E[0], cy = y - E[1], cz = z - E[2], U = cx * E[6] + cy * E[7] + cz * E[8], V = cx * E[9] + cy * E[10] + cz * E[11], ka = U > 0 ? 12 : 13, kb = V > 0 ? 14 : 15, kf = V > 0 ? 16 : 17, a = A0 * S[q + ka] + A1 * D[q + ka] + B0 * S[r + ka] + B1 * D[r + ka], b = A0 * S[q + kb] + A1 * D[q + kb] + B0 * S[r + kb] + B1 * D[r + kb], f = A0 * S[q + kf] + A1 * D[q + kf] + B0 * S[r + kf] + B1 * D[r + kf], p = U / a, v = V / b;
    let m = p * p + v * v, G = 1; if (f !== 0 && m > 1e-9) { const s2 = 2 * p * v / m; G = 1 + f * s2 * s2; } let R = 0; if (w !== 0) { const z = h > 0.5 ? r : q, c = 0.25 * (S[z + 12] + S[z + 13] + S[z + 14] + S[z + 15]), e = w / c; m += e * e; R = e / c; } const k0 = sqrt(m) / G, P = p / a, Q = v / b, k1 = sqrt(P * P + Q * Q + R * R) / G; return k1 < 1e-6 ? -min(a, b) : k0 * (k0 - 1) / k1;
  }
  // The place of the skin: below nought inside. list: the parts that count here
  at(x, y, z, list = this.all) {
    let F = 1e9, f = 1e9, g = -1, J = 0, T = 1e9, M = 1e9, own = 0, lift = 0, cut = false, row = 0, most = 0; const { A, kind, g: group, limb, line } = this, n = list.length;
    for (let q = 0; q < n; q++) {
      const c_ = list[q], i = c_ & 1023, what = kind[i], o = i * W;
      if (what === 2) { const X = x - A[o + 1], Y = y - A[o + 2], Z = z - A[o + 3]; if (this.type[i] === BUMP) { const a = X * A[o + 4] + Y * A[o + 5] + Z * A[o + 6], b = X * A[o + 7] + Y * A[o + 8] + Z * A[o + 9], c = X * A[o + 10] + Y * A[o + 11] + Z * A[o + 12], r = a * a + b * b + c * c; if (r < 1) { const s = 1 - r; lift += A[o + 17] * s * s; } } else { const a = A[o + 4], b = A[o + 5], e = A[o + 6], q0 = (X * a + Y * b + Z * e) * A[o + 9], h0 = q0 < 0 ? 0 : q0 > 1 ? 1 : q0, u = X - a * h0, v = Y - b * h0, w = Z - e * h0, k = A[o + 7] + A[o + 8] * h0, r = (u * u + v * v + w * w) * k * k; if (line[i] !== row) { lift += most; most = 0; row = line[i]; } if (r < 1) { const s = 1 - r, t = (A[o + 10] + A[o + 11] * h0) * s * s; if (abs(t) > abs(most)) most = t; } /* of the stretches of one line the strongest counts, so that they run into each other */ } continue; }
      if (what === 1) { if (!cut) { { const e = abs(F - f); F = F < f ? F : f; if (J > e) { const h = (J - e) / J; F -= h * h * J * 0.25; } } F = F < M ? F : M; M = 1e9; f = 1e9; J = 0; cut = true; } const c = -this.one(c_, x, y, z), k = A[o], e = abs(F - c); F = F > c ? F : c; if (k > e) { const h = (k - e) / k; F += h * h * k * 0.25; } continue; }
      const gi = group[i]; if (gi !== g) { const e = abs(F - f); F = F < f ? F : f; if (J > e) { const h = (J - e) / J; F -= h * h * J * 0.25; } g = gi; J = this.G[i]; f = 1e9; const now = limb[i]; if (now !== own) { if (own === 0) T = F; else { M = F < M ? F : M; F = T; } own = now; } }
      const d = this.one(c_, x, y, z), k = A[o], e = abs(f - d); f = f < d ? f : d; if (k > e) { const h = (k - e) / k; f -= h * h * k * 0.25; }
    }
    if (!cut) { const e = abs(F - f); F = F < f ? F : f; if (J > e) { const h = (J - e) / J; F -= h * h * J * 0.25; } F = F < M ? F : M; } F -= lift + most; const low = this.floor - y; return F > low ? F : low;
  }
  // The parts that can count within r of a place: what lies farther from it than the nearest by more than any soft joint reaches does not. from: a list that is known to hold them all
  near(x, y, z, r, from = this.all) { const l = [], { o, D, soft, kind } = this, n = from.length, R = 3 * r + 0.002; let lo = 1e9; for (let q = 0; q < n; q++) { const c = from[q], i = c & 1023; if (kind[i]) continue; const d = D[i] = this.one(c, x, y, z); if (d < lo) lo = d; } for (let q = 0; q < n; q++) { const c_ = from[q], i = c_ & 1023; if (kind[i]) { const k = i * 4, a = x - o[k], b = y - o[k + 1], c = z - o[k + 2], s = o[k + 3] + r + soft[i]; if (a * a + b * b + c * c < s * s) l.push(this.slim(c_, x, y, z, R)); } else if (D[i] < lo + soft[i] + 2.6 * r + 0.001) l.push(this.slim(c_, x, y, z, R)); } return l; }
  // The same part with only those slices of a long body between which something within R of a place can lie
  slim(c, x, y, z, R) {
    const i = c & 1023, a = c >> 10 & 63, b = c >> 16 & 63; if (this.type[i] !== LOFT || b - a < 2) return c; const { S, G0: G, G1: D } = this, base = this.S0[i], N = this.SN[i]; let best = 1e9; for (let j = a, q = (base + a) * 18; j <= b; j++, q += 18) G[j] = (x - S[q]) * S[q + 3] + (y - S[q + 1]) * S[q + 4] + (z - S[q + 2]) * S[q + 5];
    const off = (j, u) => { const q = (base + j) * 18, r = u ? q + 18 : q, X = x - S[q] - (S[r] - S[q]) * u, Y = y - S[q + 1] - (S[r + 1] - S[q + 1]) * u, Z = z - S[q + 2] - (S[r + 2] - S[q + 2]) * u; return sqrt(X * X + Y * Y + Z * Z); };
    for (let j = a; j < b; j++) { D[j] = 1e9; if (G[j] < -R || G[j + 1] >= R) continue; const u = G[j] / (G[j] - G[j + 1]); D[j] = off(j, u > 0 ? u < 1 ? u : 1 : 0); if (D[j] < best) best = D[j]; }
    const d0 = a === 0 && G[0] < R ? off(0, 0) : 1e9, d1 = b === N && G[N] >= -R ? off(N, 0) : 1e9; best = min(best, d0, d1); if (best > 1e8) return c; const reach = best + 3 * R; let lo = 64, hi = -1; for (let j = a; j < b; j++) if (D[j] <= reach) { if (j < lo) lo = j; hi = j + 1; } if (d0 <= reach) { lo = 0; hi = max(hi, 1); } if (d1 <= reach) { hi = N; lo = min(lo, N - 1); } return i | lo << 10 | hi << 16;
  }
  // Every part, or what is taken away, whose ball comes within r of a place. R: how far from it the list is asked
  round(x, y, z, r, kind = 0, R = r) { const l = [], o = this.o; for (let i = 0; i < this.n; i++) { if (this.kind[i] !== kind) continue; const k = i * 4, a = x - o[k], b = y - o[k + 1], c = z - o[k + 2], s = o[k + 3] + r; if (a * a + b * b + c * c < s * s) l.push(this.slim(this.all[i], x, y, z, R)); } return l; }
  // How near anything of a list is: for what stands in the light's way
  clear(x, y, z, list) { let m = 1e9; for (let q = 0; q < list.length; q++) { const d = this.one(list[q], x, y, z); if (d < m) m = d; } return m; }
  slope(x, y, z, list, e = 0.001) { const a = this.at(x + e, y - e, z - e, list), b = this.at(x - e, y - e, z + e, list), c = this.at(x - e, y + e, z - e, list), d = this.at(x + e, y + e, z + e, list), g = [a - b - c + d, -a - b + c + d, -a + b - c + d], l = hypot(...g) || 1; return [g[0] / l, g[1] / l, g[2] / l, l / (4 * e)]; }
  // What a place of the skin belongs to. w: share of every bone. o: { comb, hair, …: what the parts there say }. soft (m): over what distance one part gives way to the next
  feel(x, y, z, list, w, o, soft = 0.02) {
    const { D, J, say, kind, A, sums } = this, n = list.length; let lo = 1e9, sum = 0, C0 = 0, C1 = 0, C2 = 0, H = 0; w.fill(0); sums.fill(0); for (let q = 0; q < n; q++) { const c = list[q], i = c & 1023; if (kind[i]) continue; const d = D[i] = this.one(c, x, y, z); J[i] = this.slice; if (d < lo) lo = d; }
    const give = (l, k) => { const b = l[0], v = l[1]; for (let j = 0; j < b.length; j++) w[b[j]] += k * v[j]; };
    for (let q = 0; q < n; q++) { const i = list[q] & 1023; if (kind[i]) continue; const e = D[i] - lo, p = say[i], s = p.soft ?? soft; if (e > s * 4) continue; const k = exp(-e / s) * p.hold; sum += k; let hair = p.hair, c = p.comb, c0 = 0, c1 = 0, c2 = 0, done = false;
      if (p.loft) { const s = J[i], j = min(p.S.length - 2, floor(s)), a = p.S[j], b = p.S[j + 1], t = s - j; give(a.w, k * (1 - t)); give(b.w, k * t); if (a.hair !== undefined) hair = a.hair + (b.hair - a.hair) * t; if (p.along) { c0 = (a.t[0] + (b.t[0] - a.t[0]) * t) * p.along; c1 = (a.t[1] + (b.t[1] - a.t[1]) * t) * p.along; c2 = (a.t[2] + (b.t[2] - a.t[2]) * t) * p.along; done = true; } else if (typeof c === 'function') c = c(x, y, z, c); }
      else { let h = 0; if (p.rod) { const b = i * W; h = clamp(((x - A[b + 1]) * A[b + 4] + (y - A[b + 2]) * A[b + 5] + (z - A[b + 3]) * A[b + 6]) * A[b + 9]); } if (p.bones2) { give(p.bones, k * (1 - h)); give(p.bones2, k * h); } else give(p.bones, k); if (p.rod && p.along) { c0 = p.d[0] * p.along; c1 = p.d[1] * p.along; c2 = p.d[2] * p.along; done = true; } }
      if (!done) { if (typeof c === 'function') c = c(x, y, z, [0, -0.3, -1]); c0 = c[0]; c1 = c[1]; c2 = c[2]; } const l = k / (sqrt(c0 * c0 + c1 * c1 + c2 * c2) || 1); C0 += c0 * l; C1 += c1 * l; C2 += c2 * l; H += k * hair; for (let j = 0; j < p.zone.length; j++) sums[p.zone[j][0]] += k * p.zone[j][1]; }
    for (let b = 0; b < w.length; b++) w[b] /= sum; const Z = {}; for (let j = 0; j < sums.length; j++) Z[this.zones[j]] = sums[j] / sum; o.comb = [C0, C1, C2]; o.hair = H / sum; o.zone = Z; return o; }
  // Of a list those that can have a say in feel() within r of a place
  few(x, y, z, r, from) { const l = [], { D, kind, say } = this; let lo = 1e9; for (let q = 0; q < from.length; q++) { const c = from[q], i = c & 1023; if (kind[i]) continue; const d = D[i] = this.one(c, x, y, z); if (d < lo) lo = d; } for (let q = 0; q < from.length; q++) { const c = from[q], i = c & 1023; if (!kind[i] && D[i] < lo + 4 * (say[i].soft ?? 0.02) + 2.6 * r + 0.001) l.push(this.slim(c, x, y, z, 1.5 * r)); } return l; }
}
const order = p => p.type >= BUMP ? 2 : p.take ? 1 : 0;
void sign;
