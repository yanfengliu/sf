import { roll } from '../../life/rand.js'; import { M } from '../life/styles.js'; import { PLAYS } from './swing.js';
const hyp = Math.hypot, STEP = 25 /* seconds: the longest piece of doing nothing */, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// What somebody is going to do, made up as it goes: a row of pieces of motion that whoever plays fills in next().
//   add(move, seconds, x, z, dir, { y0, y1, on })     goes(x, z, v, move) round what stands there     at(t, o) the piece at t
export class Programme {
  constructor(g, id, t, x, z, dir, back = 0) { this.g = g; this.id = id; this.L = []; this.t = t - back; this.back = back > 0; /* they began a while ago */ this.x = x; this.z = z; this.dir = dir; this.n = 0; }
  dice(w) { return roll(11, w, this.id, this.n); }
  add(move, sec, x = this.x, z = this.z, dir = this.dir, { y0 = NaN, y1 = NaN, on = 0 } = {}) { if (sec < 0.03) return; const q = [this.t, this.t += sec, move, this.x, this.z, x, z, dir, y0, y1, on]; this.L.push(q); this.x = x; this.z = z; this.dir = dir; }
  goes(X, Z, v, move) { for (const [a, b] of this.g.way(this.x, this.z, X, Z)) { const d = hyp(a - this.x, b - this.z); if (d > 0.08) this.add(move, d / v, a, b, Math.atan2(a - this.x, b - this.z)); } }
  toward(x, z) { return Math.atan2(x - this.x, z - this.z); }
  at(t, o) {
    while (this.L.length > 1 && this.L[0][1] <= t + 0.004) this.L.shift(); let guard = 0; while (!this.L.length || this.L[this.L.length - 1][1] <= t + 0.004) { if (this.L.length) this.L.shift(); if (this.t >= t) this.back = false; else if (!this.back && this.t < t - 0.5) this.t = t; this.n++; const was = this.t; this.next(); if (this.t < was + 0.05) this.add(M.look, 1.5); if (guard++ > 60) break; while (this.L.length > 1 && this.L[0][1] <= t + 0.004) this.L.shift(); }
    const [a, b, move, x, z, x1, z1, dir, y0, y1, on] = this.L[0], u = clamp((t - a) / (b - a), 0, 1), cut = on < PLAYS && move <= M.halt && b - t > STEP ? t + STEP : b, v = clamp((cut - a) / (b - a), 0, 1); o.x = x + (x1 - x) * u; o.z = z + (z1 - z) * u; o.x1 = x + (x1 - x) * v; o.z1 = z + (z1 - z) * v; o.y = y0 + (y1 - y0) * u; o.y1 = y0 + (y1 - y0) * v; o.from = a; o.until = cut; o.move = move; o.dir = dir; o.on = on; o.soon = o.hid = false; return o;
  }
}
