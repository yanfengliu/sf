// Steam on its way: where the air that left a pipe so many seconds ago is now, how wide it has become and how much of it can still be seen. Sums alone, no three.js; steam.js draws it, tools/yardtest.mjs holds it to its rules.
// A plume is a row of puffs that left the mouth one after the other. Each is pushed out by its own speed, lifted by its warmth and carried off by the very wind that moves leaves, flags and washing (garden/small/air.js), as it blew since the puff left. So a gust bends the plume where it is and runs along it, and a second of the clock always gives the same plume.
import { gust, vnoise } from '../garden/small/air.js';

// NODES places along a plume, closer together near the mouth; SPAN: how unevenly
export const NODES = 14, SPAN = 1.7, BEAT = 0.25, THIN = 1.85; // THIN: how it thins out as it widens
// r: radius of the mouth in metres. out: metres a second there. lift: how fast warm air still climbs later on. life: seconds until the last wisp is gone, in the cool of the morning. thick: how many times over light is halted on its way across the mouth. wide: how it opens on its way. calm: how much of the wind gets there. sky: how much of the sky is seen from there.
// puff: how unevenly it comes, beat: seconds from one breath to the next. clear: metres above the mouth before hot vapour turns into droplets. cool: how much it needs cool air to be seen at all (kitchens and laundries steam all day). hours: from, to
export const KINDS = {
  flue: { r: 0.075, out: 1.5, lift: 0.42, life: 2.9, thick: 1.5, wide: 0.15, calm: 0.75, sky: 1, puff: 0.35, beat: 1.6, clear: 0.07, cool: 0.9, hours: [0, 24] },
  hood: { r: 0.24, out: 2.4, lift: 0.60, life: 3.4, thick: 0.95, wide: 0.17, calm: 0.70, sky: 1, puff: 0.45, beat: 1.1, clear: 0.02, cool: 0.35, hours: [10.6, 22.6] },
  vent: { r: 0.075, out: 1.0, lift: 0.45, life: 2.2, thick: 1.1, wide: 0.17, calm: 0.30, sky: 0.6, puff: 0.6, beat: 1.3, clear: 0.01, cool: 0.35, hours: [11, 22.3] },
  fan: { r: 0.13, out: 1.4, lift: 0.45, life: 2.8, thick: 2.4, wide: 0.17, calm: 0.36, sky: 0.6, puff: 0.6, beat: 1.3, clear: 0.01, cool: 0.35, hours: [11, 22.3] },
  laundry: { r: 0.085, out: 3.0, lift: 0.55, life: 3.2, thick: 3.2, wide: 0.17, calm: 0.35, sky: 0.6, puff: 0.7, beat: 2.3, clear: 0.02, cool: 0.2, hours: [7.2, 21.2] },
  bakery: { r: 0.16, out: 1.8, lift: 0.60, life: 3.0, thick: 1.6, wide: 0.17, calm: 0.55, sky: 0.9, puff: 0.4, beat: 1.7, clear: 0.02, cool: 0.4, hours: [3.5, 21.2] },
  manhole: { r: 0.34, out: 0.75, lift: 0.62, life: 5.6, thick: 3.2, wide: 0.20, calm: 0.42, sky: 0.5, puff: 0.75, beat: 2.1, clear: 0, cool: 0.45, hours: [0, 24] },
};
const { abs, sqrt, min, max, hypot, sin, cos, floor } = Math, smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, rnd = n => { const s = Math.imul(n * 7919 + 17 | 0, 2654435761) >>> 0, t = Math.imul(s ^ s >>> 15, 2246822519) >>> 0; return ((t ^ t >>> 13) >>> 0) / 4294967296; };

// How well breath can be seen in the air of the city: 1 on a cool damp morning, little on a warm afternoon
export const chill = hour => { const h = ((hour % 24) + 24) % 24; return 0.22 + 0.78 * max(1 - smooth(8.6, 11.2, h), smooth(18.6, 22.5, h)); };
// Is it at work at this hour? Kitchens and laundries begin and stop on their own minute; the flue of a house burns for a while in the morning and in the evening. Few of them can be seen: nearly every house has two, and most let their steam out so warm and thin that nobody notices (SHOWS: the share of those one does)
export const SHOWS = 0.26;
export function working(s, hour) {
  const [a, b] = s.hours ?? KINDS[s.kind].hours, k = rnd(s.seed + 5), h = ((hour % 24) + 24) % 24; if (s.kind === 'flue') { if (!s.always && rnd(s.seed + 9) > SHOWS) return 0; const u = h * 60 / (26 + 16 * k) + 7 * k, on = 0.12 + 0.36 * max(smooth(5.4, 6.6, h) * (1 - smooth(9.2, 11, h)), smooth(17.5, 19, h) * (1 - smooth(22, 23.5, h))) - 0.08 * smooth(23, 24, h), f = u - floor(u); return s.always ? 1 : smooth(0, 0.03, f) * (1 - smooth(on, on + 0.05, f)); }
  if (b - a >= 24) return 1; const o = (k - 0.5) * 0.7; return smooth(a + o - 0.02, a + o + 0.05, h) * (1 - smooth(b + o - 0.05, b + o + 0.02, h));
}

export class Plume {
  // source: { at: [x, y, z] middle of the mouth, kind, r?, dir?: [x, y, z] where it blows if not upwards, much?: 0..1, hours?: [from, to], … } — anything of KINDS may be given
  constructor(source, seed = 1) {
    const K = KINDS[source.kind] ?? KINDS.vent; Object.assign(this, K, source); this.seed = source.seed ?? seed; const k = rnd(this.seed), q = rnd(this.seed + 1); this.k = k; this.life *= 0.85 + 0.3 * q; this.much ??= 1; this.gusts = new Map(); /* idle: a flue whose steam nobody ever sees */ this.idle = this.kind === 'flue' && !this.always && rnd(this.seed + 9) > SHOWS;
    const d = this.dir ?? [0, 1, 0], l = hypot(...d) || 1, h = hypot(d[0], d[2]); this.dir = d.map(v => v / l); /* what blows sideways comes out of a wall, and no wind blows into a wall: there it runs along it (face: which way the wall looks) */ this.face = h > 0.5 * l ? [d[0] / h, d[2] / h] : null; this.slow = 3.2 * this.r / this.out; /* b squared: the jet loses its speed over a few widths of its mouth */ this.b = sqrt(this.slow); this.age = new Float64Array(NODES); this.set(1);
  }
  // The weather of the hour: warm dry air swallows steam sooner. cold: chill() of the hour
  set(cold) { const c = 1 - this.cool * (1 - cold); if (c === this.c) return; this.c = c; this.wet = this.cool > 0.8 ? 1 : 0.42 + 0.58 * cold; /* what leaves a kitchen is as moist at noon, but less of it turns white */ this.T = this.life * (0.35 + 0.65 * c); for (let i = 0; i < NODES; i++) this.age[i] = this.T * (i / (NODES - 1)) ** SPAN; const [, , , R] = this.free(this.T); this.R0 = 1.25 * this.r; this.gone = (this.R0 / R) ** THIN; }
  // Without any wind: how far out of the mouth after so many seconds, and how wide
  free(t) { const j = 2 * this.b * this.out * (sqrt(t + this.slow) - this.b), up = this.lift * t * t / (t + 0.6), [a, b, c] = this.dir; return [a * j, b * j + up, c * j, 1.25 * this.r + this.wide * (j + up) + 0.05 * t]; }
  // The wind at its mouth at a second of the clock, from a table of moments BEAT apart, so that each is worked out once
  wind(t, W) { const u = t / BEAT, i = floor(u), f = u - i, a = this.beatAt(i, W), b = this.beatAt(i + 1, W); return a + (b - a) * f; }
  beatAt(i, W) { let g = this.gusts.get(i); if (g === undefined) { if (this.gusts.size > 400) this.gusts.clear(); g = gust(this.at[0], this.at[2], i * BEAT, W) * W.z; this.gusts.set(i, g); } return g; }
  // How much leaves the mouth at a second: breaths that come and go, never quite even
  breath(t) { const u = t / this.beat + this.k * 40, n = vnoise(u, this.seed * 1.37) * 0.65 + vnoise(u * 2.6 + 7.1, this.seed * 2.11) * 0.35; return max(0, 1 + this.puff * 2 * (n - 0.5)); }
  // Where the wind blows to at a second: it swings to and fro between the houses
  veer(t) { return (vnoise(t * 0.21 + this.k * 13, this.seed * 0.37) - 0.5) * 1.3; }
  // The row of puffs at second t. Writes for each: place relative to the mouth, radius; and how thick it is there. out: Float32Array, o: where it begins (NODES * 4 numbers), p: where the second four begin
  // Every puff was carried by all the wind that blew since it left, so we walk back in time from puff to puff and add up. F: the way of the air itself, E: what a puff stays behind because the wind has to take hold of it first (LAG seconds)
  nodes(t, W, out, o, p) {
    const S = 2.6 * this.calm, LAG = 0.55, wall = this.face; let a = 0, Fx = 0, Fz = 0, Ex = 0, Ez = 0, px = 0, py = 0, pz = 0;
    for (let i = 0; i < NODES; i++) {
      const to = this.age[i], gap = to - a, m = Math.ceil(gap / 0.2), d = gap / max(m, 1), k = Math.exp(-d / LAG); for (let j = 0; j < m; j++) { const at = t - a - d / 2, w = this.wind(at, W), v = this.veer(at), c = cos(v), n = sin(v); let x = w * (W.x * c - W.y * n), z = w * (W.x * n + W.y * c); if (wall) { const q = min(0, x * wall[0] + z * wall[1]); x -= q * wall[0]; z -= q * wall[1]; } Fx += x * d; Fz += z * d; Ex = Ex * k + x * LAG * (1 - k); Ez = Ez * k + z * LAG * (1 - k); a += d; } a = to;
      const [x, y, z, r0] = this.free(a), low = S * (0.75 + 0.25 * smooth(0, 3, y)), dx = (Fx - Ex) * low, dz = (Fz - Ez) * low, r = r0 + 0.03 * hypot(dx, dz), left = t - a, X = x + dx, Z = z + dz, step = hypot(X - px, y - py, Z - pz); px = X; py = y; pz = Z;
      // and each leaves a little to one side, and turns with the eddies of the yard; never so much that the row folds, and what is finer than it can show is left out
      const h = left * 0.55 + this.k * 90, q = 0.6 * Math.exp(-(gap * gap) * 9), e = min(r, 1.5 * step) * a * a / (a * a + 0.25), n1 = vnoise(h, this.seed * 0.73 + 3) - 0.5 + q * (vnoise(h * 2.9, this.seed + 11.3) - 0.5), n2 = vnoise(h + 31.7, this.seed * 0.91 + 8) - 0.5 + q * (vnoise(h * 2.9 + 5, this.seed + 17.9) - 0.5), n3 = vnoise(h * 1.3 + 57, this.seed * 1.7) - 0.5;
      out[o + i * 4] = X + n1 * e; out[o + i * 4 + 1] = y + n3 * e * 0.7; out[o + i * 4 + 2] = Z + n2 * e; out[o + i * 4 + 3] = r; out[p + i * 4] = (this.R0 / r) ** THIN * this.breath(left); out[p + i * 4 + 1] = a; out[p + i * 4 + 2] = 0; out[p + i * 4 + 3] = 0; }
  }
}
// A ball round all places of a plume with their width, in metres of the city: middle and radius
export function ball(a, o, to, at) { let x = 0, y = 0, z = 0, r = 0; for (let i = 0; i < NODES; i++) { x += a[o + i * 4] / NODES; y += a[o + 1 + i * 4] / NODES; z += a[o + 2 + i * 4] / NODES; } for (let i = 0; i < NODES; i++) r = max(r, hypot(a[o + i * 4] - x, a[o + 1 + i * 4] - y, a[o + 2 + i * 4] - z) + 1.1 * a[o + 3 + i * 4]); a[to] = at[0] + x; a[to + 1] = at[1] + y; a[to + 2] = at[2] + z; a[to + 3] = r * 1.01 + 0.02; }
// A box with slanting sides round all places of a plume, its long way from the mouth to the end. a: where nodes() has written its row, from o on; the eight corners, in metres of the city, go to `to`
export function hull(a, o, to, at) {
  const n = NODES, x = i => a[o + i * 4], y = i => a[o + 1 + i * 4], z = i => a[o + 2 + i * 4], R = i => a[o + 3 + i * 4] * 1.12; let X = x(n - 1) - x(0), Y = y(n - 1) - y(0), Z = z(n - 1) - z(0); const L = hypot(X, Y, Z) || 1; X /= L; Y /= L; Z /= L; let sx = -Z, sy = 0, sz = X, l = hypot(sx, sz); if (l < 1e-3) { sx = 1; sz = 0; l = 1; } sx /= l; sz /= l; const tx = Y * sz - Z * sy, ty = Z * sx - X * sz, tz = X * sy - Y * sx; // s x t = way
  let lo = 1e9, hi = -1e9; const K = []; for (let i = 0; i < n; i++) { const px = x(i) - x(0), py = y(i) - y(0), pz = z(i) - z(0), u = px * X + py * Y + pz * Z, s = abs(px * sx + py * sy + pz * sz) + R(i), t = abs(px * tx + py * ty + pz * tz) + R(i); lo = min(lo, u - R(i)); hi = max(hi, u + R(i)); K.push([u, s, t, R(i)]); }
  // half widths as straight lines over the length, wide enough for every place and its neighbourhood
  const fit = c => { const slope = max(0, (K[n - 1][c] - K[0][c]) / max(K[n - 1][0] - K[0][0], 1e-3)); let w = 0; for (const k of K) w = max(w, k[c] * sqrt(1 + slope * slope) - slope * k[0]); return u => w + slope * u; }, S = fit(1), T = fit(2);
  for (let e = 0; e < 2; e++) { const u = e ? hi : lo, s = max(0.01, S(u)), t = max(0.01, T(u)); for (let k = 0; k < 4; k++) { const p = (k === 1 || k === 2 ? 1 : -1) * s, q = (k > 1 ? 1 : -1) * t, c = to + (e * 4 + k) * 4; a[c] = at[0] + x(0) + X * u + sx * p + tx * q; a[c + 1] = at[1] + y(0) + Y * u + sy * p + ty * q; a[c + 2] = at[2] + z(0) + Z * u + sz * p + tz * q; a[c + 3] = 0; } }
}
