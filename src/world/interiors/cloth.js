// How cloth comes to rest. A net of points that keep their distances falls from where it is held, against the wall behind it and round whatever hangs in its way, until hardly anything moves; worked out when a room is built, always with the same result. Runs in a worker and in Node. Metres: x along the wall, y up, z into the room.
const { sqrt, sin, cos, min, max, hypot, atan2, round, floor, PI } = Math;

// One net of (n + 1) by (m + 1) points. cut(u, t): where a point lies in the flat cloth, u and t from 0 to 1 across and down. P: where the points are
export class Net {
  constructor(n, m, cut) { this.n = n; this.m = m; this.cut = cut; this.N = (n + 1) * (m + 1); this.P = new Float64Array(this.N * 3); this.flat = new Float64Array(this.N * 2); for (let v = 0; v < this.N; v++) this.flat.set(cut((v % (n + 1)) / n, floor(v / (n + 1)) / m), v * 2); }
  // Puts every point where f(x, y) says, (x, y) being its place in the flat cloth.
  lay(f) { for (let v = 0; v < this.N; v++) this.P.set(f(this.flat[v * 2], this.flat[v * 2 + 1]), v * 3); return this; }
  // Threads, the two ways across, and what keeps a fold round. stiff: how firmly; wide: how many threads apart two points stay that lie five threads from each other
  springs(stiff, wide = 3.6, shear = 0.25) {
    const { n, m, flat: Q } = this, k = [], add = (i, j, p, q, f, firm, only) => { const a = j * (n + 1) + i, b = q * (n + 1) + p; k.push([a * 3, b * 3, hypot(Q[a * 2] - Q[b * 2], Q[a * 2 + 1] - Q[b * 2 + 1]) * f, firm, only]); }; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      if (i < n) add(i, j, i + 1, j, 1, 1, 0); if (j < m) add(i, j, i, j + 1, 1, 1, 0); if (i < n && j < m) { add(i, j, i + 1, j + 1, 1, shear, 0); add(i + 1, j, i, j + 1, 1, shear, 0); } if (i + 2 <= n) add(i, j, i + 2, j, 0.95, stiff, 1); if (j + 2 <= m) add(i, j, i, j + 2, 0.95, stiff, 1); if (i + 5 <= n) add(i, j, i + 5, j, wide / 5, stiff * 0.7, 1);
    } this.C = k.length; this.A = Int32Array.from(k, q => q[0]); this.B = Int32Array.from(k, q => q[1]); this.R = Float64Array.from(k, q => q[2]); this.K = Float64Array.from(k, q => q[3]); this.F = Uint8Array.from(k, q => q[4]); return this;
  }
  // steps of a sixtieth of a second, each with so many turns through all springs. held: [[point, x, y, z], ...]; back(x, y), front(x, y): how far back and how far forward the cloth may lie; thick: how close two layers come; rub: how much it sticks to what it touches
  fall(steps, turns, { held, back, front, thick, rub = 0.7, damp = 0.965 }) {
    const { P, A, B, R, K, F, C, N, flat } = this, O = P.slice(), M = new Float64Array(N).fill(1), g = 9.81 / 3600; for (const h of held) M[h[0]] = 0; const Q = Float64Array.from({ length: N * 3 }, (_, i) => M[floor(i / 3)]), fix = () => { for (const h of held) { const i = h[0] * 3; P[i] = h[1]; P[i + 1] = h[2]; P[i + 2] = h[3]; } };
    const tie = held.map(h => ({ h, far: Float64Array.from({ length: N }, (_, v) => hypot(flat[v * 2] - flat[h[0] * 2], flat[v * 2 + 1] - flat[h[0] * 2 + 1]) + 1e-6) })); // no point gets further from where the cloth is held than in the flat cloth: that spares a long chain of springs many turns
    for (let s = 0; s < steps; s++) {
      const d = s > steps * 0.7 ? damp * 0.9 : damp; for (let v = 0, i = 0; v < N; v++, i += 3) { if (!M[v]) continue; for (let k = 0; k < 3; k++) { const p = P[i + k], q = (p - O[i + k]) * d; O[i + k] = p; P[i + k] = p + max(-0.02, min(0.02, q)); } P[i + 1] -= g; } fix(); if (thick && s % 2) this.apart(thick, M);
      for (let t = 0; t < turns; t++) {
        for (let q = 0; q < C; q++) { const c = t & 1 ? C - 1 - q : q, i = A[c], j = B[c], x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], e = sqrt(x * x + y * y + z * z) || 1e-9; if (F[c] && e >= R[c]) continue; const u = Q[i], v = Q[j], w = u + v; if (w === 0) continue; const f = (e - R[c]) / e * K[c] / w, a = f * u, b = f * v; P[i] += x * a; P[i + 1] += y * a; P[i + 2] += z * a; P[j] -= x * b; P[j + 1] -= y * b; P[j + 2] -= z * b; }
        for (const { h, far } of tie) for (let v = 0, i = 0; v < N; v++, i += 3) { const x = P[i] - h[1], y = P[i + 1] - h[2], z = P[i + 2] - h[3], e = sqrt(x * x + y * y + z * z); if (e > far[v] && M[v]) { const f = far[v] / e; P[i] = h[1] + x * f; P[i + 1] = h[2] + y * f; P[i + 2] = h[3] + z * f; } }
        for (let v = 0, i = 0; v < N; v++, i += 3) { if (!M[v]) continue; const lo = back(P[i], P[i + 1]), hi = front ? front(P[i], P[i + 1]) : 9; if (P[i + 2] < lo) { P[i + 2] = lo; O[i] += (P[i] - O[i]) * rub; O[i + 1] += (P[i + 1] - O[i + 1]) * rub; } if (P[i + 2] > hi) P[i + 2] = max(hi, lo); }
      }
    } fix(); return this;
  }
  // Layers that lie on each other keep the thickness of the cloth.
  apart(thick, M) {
    const { P, N, n } = this, k = 1 / thick, box = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & 4095, H = (this.first ??= new Int32Array(4096)).fill(-1), next = this.next ??= new Int32Array(N); for (let v = 0, i = 0; v < N; v++, i += 3) { const q = box(floor(P[i] * k), floor(P[i + 1] * k), floor(P[i + 2] * k)); next[v] = H[q]; H[q] = v; } // points in a box of the size of the thickness, one list each
    for (let v = 0, i = 0; v < N; v++, i += 3) { const X = floor(P[i] * k), Y = floor(P[i + 1] * k), Z = floor(P[i + 2] * k), a = v % (n + 1), b = floor(v / (n + 1)); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let o = H[box(X + dx, Y + dy, Z + dz)]; o > v; o = next[o]) { const j = o * 3, x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], r = sqrt(x * x + y * y + z * z) || 1e-9; if (r >= thick) continue; const c = o % (n + 1), e = floor(o / (n + 1)); if (Math.abs(a - c) < 3 && Math.abs(b - e) < 3) continue; const f = (thick - r) / r, w = M[v] + M[o]; if (!w) continue; const s = f * M[v] / w, q = f * M[o] / w; P[i] -= x * s; P[i + 1] -= y * s; P[i + 2] -= z * s; P[j] += x * q; P[j + 1] += y * q; P[j + 2] += z * q; } }
  }
  // Takes the zigzag of single threads out.
  smooth(k, times) { const { P, n, m } = this; for (let t = 0; t < times; t++) { const Q = P.slice(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = (j * (n + 1) + i) * 3, c = []; if (i && i < n) c.push(v - 3, v + 3); if (j && j < m) c.push(v - (n + 1) * 3, v + (n + 1) * 3); if (!c.length) continue; for (let a = 0; a < 3; a++) { let s = 0; for (const q of c) s += Q[q + a]; P[v + a] += (s / c.length - Q[v + a]) * k; } } } return this; }
  // A point of the cloth, evenly bent between those of the net. u, t: 0 to 1
  at(u, t, out = [0, 0, 0]) {
    const { P, n, m } = this, x = max(0, min(n, u * n)), y = max(0, min(m, t * m)), i = min(n - 1, floor(x)), j = min(m - 1, floor(y)); weights(x - i, wa); weights(y - j, wb); out[0] = out[1] = out[2] = 0;
    for (let q = 0; q < 4; q++) for (let p = 0; p < 4; p++) { const e = wa[p] * wb[q], I = i + p - 1, J = j + q - 1; if (I >= 0 && I <= n && J >= 0 && J <= m) { const v = (J * (n + 1) + I) * 3; out[0] += P[v] * e; out[1] += P[v + 1] * e; out[2] += P[v + 2] * e; } else { const I0 = max(0, min(n, I)), J0 = max(0, min(m, J)), v = (J0 * (n + 1) + I0) * 3, w = (max(0, min(m, 2 * J0 - J)) * (n + 1) + max(0, min(n, 2 * I0 - I))) * 3; for (let c = 0; c < 3; c++) out[c] += (2 * P[v + c] - P[w + c]) * e; } } // beyond an edge the cloth is thought to go on straight
    return out;
  }
  // The same cloth with twice as many threads.
  finer() { const F = new Net(this.n * 2, this.m * 2, this.cut), o = [0, 0, 0]; for (let j = 0; j <= F.m; j++) for (let i = 0; i <= F.n; i++) { this.at(i / F.n, j / F.m, o); F.P.set(o, (j * (F.n + 1) + i) * 3); } return F; }
  // How deep every point lies between the folds round it, 0 to 1: there it gets less light. wide: over which distance
  depth(wide = 0.03) {
    const { P, N } = this, c = wide / 3, H = new Map(), key = (x, y) => (x + 4096) * 8192 + y + 4096; for (let i = 0; i < N * 3; i += 3) { const k = key(floor(P[i] / c), floor(P[i + 1] / c)); H.set(k, max(H.get(k) ?? -9, P[i + 2])); }
    this.deep = Float32Array.from({ length: N }, (_, v) => { const i = v * 3, X = floor(P[i] / c), Y = floor(P[i + 1] / c); let s = 0, k = 0; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { if (x * x + y * y > 10) continue; k++; const z = H.get(key(X + x, Y + y)); if (z !== undefined) s += min(1, max(0, z - P[i + 2] - 0.002) / (hypot(x, y) * c + 0.006)); } return min(1, s / k * 1.5); }); return this;
  }
  deepAt(u, t) { const { n, m, deep: D } = this, x = max(0, min(n, u * n)), y = max(0, min(m, t * m)), i = min(n - 1, floor(x)), j = min(m - 1, floor(y)), a = x - i, b = y - j, v = j * (n + 1) + i; return (D[v] * (1 - a) + D[v + 1] * a) * (1 - b) + (D[v + n + 1] * (1 - a) + D[v + n + 2] * a) * b; }
  // How much longer than it should be its worst thread is.
  worst() { const { P, n, m, flat: Q } = this; let e = 0; for (let v = 0; v < this.N; v++) for (const w of [v % (n + 1) < n ? v + 1 : -1, v + n + 1 < this.N ? v + n + 1 : -1]) if (w >= 0) e = max(e, hypot(P[w * 3] - P[v * 3], P[w * 3 + 1] - P[v * 3 + 1], P[w * 3 + 2] - P[v * 3 + 2]) / hypot(Q[w * 2] - Q[v * 2], Q[w * 2 + 1] - Q[v * 2 + 1])); void m; return e; }
}
const wa = [0, 0, 0, 0], wb = [0, 0, 0, 0], weights = (t, w) => { const u = t * t, v = u * t; w[0] = 0.5 * (-t + 2 * u - v); w[1] = 0.5 * (2 - 5 * u + 3 * v); w[2] = 0.5 * (t + 4 * u - 3 * v); w[3] = 0.5 * (v - u); };

// The cloth falls as a coarse net first and then once more with twice as many threads. grip(T, k): which points are held, k: 1 or 2 for the net's fineness
function settle(T, grip, { stiff, wide, back, front, steps, fine }) {
  const s = hypot(T.flat[2] - T.flat[0], T.flat[3] - T.flat[1]), o = { back, front }; T.springs(stiff, wide).fall(steps, 7, { ...o, thick: s * 0.42, held: grip(T, 1) }); if (!fine) return T.smooth(0.3, 1).depth(); const F = T.finer().springs(stiff * 0.6, wide); F.fall(26, 6, { ...o, thick: s * 0.24, held: grip(F, 2), damp: 0.93 }); return F.smooth(0.35, 2).depth();
}
// A cloth that hangs by a loop at the origin. w, l: how wide, how long; off: where along its upper edge the loop is; folds: into how many it is laid when it is hung up, seed: which; open: how wide it is held, 1 would be flat; stiff, wide: see springs(); cell: threads of the coarse net; loop: half as wide as the loop
export function hung({ w, l, off = 0, folds = 4, seed = 1, stiff = 0.3, wide = 3.6, open = 0.5, cell = 0.026, loop = 0.017, fine = true, back, front, steps = 60 }) {
  const n = 2 * round(w / cell / 2), m = round(l / cell), h = round((off / w + 0.5) * n), X0 = (h / n - 0.5) * w, T = new Net(n, m, (u, t) => [(u - 0.5) * w, t * l]).lay((x, y) => { const X = x - X0, r = hypot(X, y), a = atan2(X, y + 1e-9), q = a * open + 0.05 * sin(a * 3 + seed), c = r * PI / folds, p = [r * sin(q), -r * cos(q)]; return [...p, max(back(...p), 0.004 + min(0.22 * c, 0.05) * sin(a * folds * 2 + seed) * (1 + 0.3 * sin(a * 5 + seed * 3)))]; });
  return settle(T, (_, k) => [[h * k, 0, 0, 0], [h * k - k, -loop, -loop * 0.7, 0], [h * k + k, loop, -loop * 0.7, 0]], { stiff, wide, back, front, steps, fine });
}
// An apron that hangs by the strap for the neck: a bib of half the width top, from bib metres down a skirt of half the width w / 2. strap: how far below the hook the corners of the bib hang; apart: half the distance between them there
export function apron({ w, l, top = 0.13, bib = 0.24, strap = 0.21, apart = 0.075, seed = 1, stiff = 0.25, wide = 3.6, cell = 0.028, fine = true, back, front, steps = 60 }) {
  const n = 2 * round(w / cell / 2), m = round(l / cell), half = y => { const k = max(0, min(1, y / bib)); return top + (w / 2 - top) * k ** 3; }, T = new Net(n, m, (u, t) => [(u - 0.5) * 2 * half(t * l), t * l]).lay((x, y) => { const e = apart / top, k = min(1, y / bib), q = [x * (e + (0.42 - e) * k), -strap - y]; return [...q, max(back(...q), 0.004 + 0.03 * sin(x / w * 21 + seed) * (0.3 + 0.7 * k))]; });
  return settle(T, N => [[0, -apart, -strap, 0.004], [N.n, apart, -strap, 0.004]], { stiff, wide, back, front, steps, fine });
}
