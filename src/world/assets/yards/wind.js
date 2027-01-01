// The wind between houses, as the washing feels it: gusts that come and go, and eddies that drift along with them. Everything repeats after LOOP seconds, so the movement of the cloth can be kept as a loop.
// Used by the bake (bake.mjs), which moves the cloth with it. The page uses gustAt() for whatever sways along: ropes, and how hard a line is pulled.
export const LOOP = 24;
const TAU = Math.PI * 2;
export const lot = n => { let s = Math.imul(n + 1, 2654435761) >>> 0; return () => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0; let t = s ^ s >>> 13; t = Math.imul(t, 3266489917); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; };

// Metres a second at these seconds of the loop. The loop closes in a lull: there the cloth hangs nearly the same way each time.
const GUSTS = [[0, 0.26], [1.9, 0.44], [3.7, 0.92], [5.0, 0.70], [6.6, 1.10], [8.3, 0.62], [10.1, 0.28], [11.6, 0.40], [13.4, 0.84], [14.7, 1.24], [16.2, 0.74], [17.7, 0.98], [19.4, 0.56], [21.0, 0.66], [22.6, 0.30]]; // the breeze of an ordinary afternoon between houses: it fills a sheet and lets it go again, it never holds one out
export function gustAt(t) {
  t = ((t % LOOP) + LOOP) % LOOP; const n = GUSTS.length; let i = n - 1; while (i > 0 && GUSTS[i][0] > t) i--;
  const at = k => { const q = GUSTS[((k % n) + n) % n], w = Math.floor(k / n); return [q[0] + w * LOOP, q[1]]; }, [ta, a] = at(i - 1), [t0, b] = at(i), [t1, c] = at(i + 1), [td, d] = at(i + 2), h = t1 - t0, u = (t - t0) / h, m0 = (c - a) / (t1 - ta) * h, m1 = (d - b) / (td - t0) * h, u2 = u * u, u3 = u2 * u;
  return Math.max(0.12, (2 * u3 - 3 * u2 + 1) * b + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c + (u3 - u2) * m1);
}

// Air over the area a piece of washing can reach: x along the rope, y up from it, z the way the wind goes. slant: how far the wind comes from the side, as an angle to straight across. rough: strength of the eddies as a share of the wind.
export class Air {
  constructor(seed, { slant = 0.75, rough = 0.52, wide = 3.6, high = 3.2, cell = 0.12, force = 1 } = {}) {
    const R = lot(seed * 7919 + 13), M = 40; Object.assign(this, { slant, rough, force, cell, nx: Math.ceil(wide / cell) + 1, ny: Math.ceil(high / cell) + 1, x0: -wide / 2, y0: 0.35 }); this.w = new Float64Array(this.nx * this.ny * 3); this.waves = []; let sum = 0;
    for (let i = 0; i < M; i++) {
      const k = TAU / (3.2 * (0.26 / 3.2) ** ((i + R()) / M)), c = 2 * R() - 1, s = Math.sqrt(1 - c * c), f = TAU * R(), K = [k * s * Math.cos(f), k * c, k * s * Math.sin(f)], q = [R() - 0.5, R() - 0.5, R() - 0.5];
      const A = [K[1] * q[2] - K[2] * q[1], K[2] * q[0] - K[0] * q[2], K[0] * q[1] - K[1] * q[0]], l = Math.hypot(...A) || 1, a = (k / 2) ** -0.36; sum += a * a / 2;
      // The eddies drift with about seven tenths of the wind; whole turns in one loop
      const go = 0.85 * (K[0] * Math.sin(slant) + K[2] * Math.cos(slant)) + (R() - 0.5) * 0.5 * k; this.waves.push({ K, A: A.map(v => v / l * a), o: Math.round(go * LOOP / TAU) * TAU / LOOP, p: TAU * R() });
    }
    const n = 1 / Math.sqrt(sum / 3); for (const w of this.waves) w.A = w.A.map(v => v * n);
    this.turn = [R() * TAU, R() * TAU];
  }
  // Works out the air for this second; at() then reads it.
  set(t) {
    const { nx, ny, cell, x0, y0, w, waves } = this, U = gustAt(t) * this.force, a = this.slant + 0.50 * Math.sin(TAU * t / LOOP * 2 + this.turn[0]) + 0.34 * Math.sin(TAU * t / LOOP * 5 + this.turn[1]), e = this.rough * (0.10 + 0.95 * U), ux = U * Math.sin(a), uz = U * Math.cos(a); this.U = U;
    for (let j = 0, o = 0; j < ny; j++) for (let i = 0; i < nx; i++, o += 3) { w[o] = ux; w[o + 1] = 0.06 * U; w[o + 2] = uz; }
    for (const { K, A, o: om, p } of waves) { const dc = Math.cos(K[0] * cell), ds = Math.sin(K[0] * cell); for (let j = 0, o = 0; j < ny; j++) { const f = K[0] * x0 + K[1] * (y0 - j * cell) - om * t + p; let c = Math.cos(f), s = Math.sin(f); for (let i = 0; i < nx; i++, o += 3) { w[o] += e * A[0] * c; w[o + 1] += e * A[1] * c; w[o + 2] += e * A[2] * c; const q = c * dc - s * ds; s = s * dc + c * ds; c = q; } } }
  }
  at(x, y, out) {
    const { nx, ny, cell, w } = this, u = Math.max(0, Math.min(nx - 1.001, (x - this.x0) / cell)), v = Math.max(0, Math.min(ny - 1.001, (this.y0 - y) / cell)), i = u | 0, j = v | 0, f = u - i, g = v - j, a = (j * nx + i) * 3, b = a + nx * 3, p = (1 - f) * (1 - g), q = f * (1 - g), r = (1 - f) * g, s = f * g;
    for (let k = 0; k < 3; k++) out[k] = w[a + k] * p + w[a + 3 + k] * q + w[b + k] * r + w[b + 3 + k] * s; return out;
  }
}
