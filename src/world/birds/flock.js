// A crowd of birds on its way: loose bunches that fly along a path, change places, come off their twigs and land on others. Everything follows from the time asked for and the seed.
//   const F = B.flock({ kind: 'parrot', n: 90, seed: 7, path, room: [14, 9, 220], groups: 9, land: [...], leave: [...] });
//     path(t) → [x, y, z]: the middle of the crowd in the city's seconds (track() and ring() in pilot.js make such paths)
//     room: half its width, height and length in metres, or a function of the time that gives them. A wish: birds keep about GAP metres from each other, and if the room is too small for that the crowd stays larger.
//     groups: into how many bunches it falls along its length
//     land: [{ at, along, radius, face, time, acts, from }, …]: twigs and the moments when feet close round them. at: top of the bark, or a function of the time; along: which way the twig runs; radius: half its thickness; face: where the bird then looks; from: the side it comes from, in degrees to the left (below 0 to the right) of straight behind; acts: [[58.7, 'scratch'], …]
//     leave: [{ at, along, radius, face, time }, …]: birds that sit there until then and join the crowd
//     line: { gap: 2.2, side: 0.25, lag: 0.12, beats: 3, where: [x, y, z] }: no crowd but one behind the other, as pelicans fly along a shore: so many metres apart, swaying so far to the sides. They sail; the first beats its wings a few times when it comes past `where` (or by itself every seven seconds or so), and each of the others `lag` seconds after the one before it
//     pace: how fast the path is on the whole, in metres a second. By it the bunches further back are later; without it by the speed of the moment, which must not change suddenly then
//     span: [from, to]: between these seconds of its path a bird is there; it comes to light in the first half second and goes in the last, each bunch when it is its turn. For paths that begin and end inside the crown of a tree
//   F.set(t); F.bird(i) → its state (pilot.js); F.actors[i]; F.fade = 0 … 1; F.remove();
// A bunch further back is where the path was a moment ago, so a long crowd bends like a stream. Inside a bunch every bird keeps its place against the sky, not against the way: in a turn all fly circles of the same size, as pigeons and parrots do, and none on the outside has to race. Who comes too near to another is pushed aside.
import { chance } from './moves.js';
import { pilot } from './pilot.js';
import { clamp, mix } from './rig.js';

const { sin, cos, hypot, floor, max, min, exp, sqrt, abs, PI } = Math, KEPT = 48; export const GAP = 0.85;
const soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * v * (v * (v * 6 - 15) + 10); }, put = (s, t) => typeof s.at === 'function' ? s.at(t) : s.at, level = v => { const l = hypot(v[0], v[2]) || 1; return [v[0] / l, v[2] / l]; };

// Places in a ball for the birds of one bunch, as far from each other as chance allows
function places(m, seed, g) { const got = []; for (let i = 0; i < m; i++) { let best = null, far = -1; for (let k = 0; k < 24; k++) { const c = j => chance(seed, 100 + k * 3 + j, g * 977 + i), a = c(0) * 2 * PI, h = c(1) * 2 - 1, r = c(2) ** (1 / 3), q = sqrt(1 - h * h) * r, p = [cos(a) * q, h * r, sin(a) * q]; let d = 9; for (const o of got) d = min(d, hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2])); d *= 1 - 0.3 * r; if (d > far) { far = d; best = p; } } got.push(best); } return got; }

export class Flock {
  constructor(B, { kind = 'parrot', n = 30, seed = 1, path, room = [6, 3, 10], groups, land = [], leave = [], sizes, red, line, span, pace } = {}) {
    if (line) { line = { gap: 2.2, side: 0.25, lag: 0.12, beats: 3, ...line }; let z = 0; line.z = Array.from({ length: n }, (_, i) => { const at = z; z += line.gap * (0.94 + 0.12 * chance(seed, 71, i)); return at; }); this.line = line; }
    groups = clamp(Math.round(groups ?? n / 10), 1, n); Object.assign(this, { B, n, seed, path, groups, span, pace, fade: 1, grid: new Map(), kept: new Map(), t: NaN }); this.room = typeof room === 'function' ? room : () => room; const c = (g, k) => chance(seed, k, g);
    this.bunch = Array.from({ length: groups }, (_, g) => ({ z: groups > 1 ? (g + 0.5 + 0.5 * (c(g, 41) - 0.5)) / groups * 2 - 1 : 0, x: groups > 1 ? c(g, 42) * 2 - 1 : 0, y: groups > 1 ? c(g, 43) * 2 - 1 : 0, spin: (c(g, 44) < 0.5 ? -1 : 1) * (0.07 + 0.12 * c(g, 45)), from: c(g, 46) * 2 * PI, size: 0.75 + 0.5 * c(g, 47), birds: [] })); this.P = new Array(n); for (let i = 0; i < n; i++) this.bunch[floor(c(i, 48) * 0.999 * groups * 0.35 + i) % groups].birds.push(i); this.of = new Array(n); this.bunch.forEach((b, g) => { const p = places(b.birds.length, seed, g); b.birds.forEach((i, k) => { this.P[i] = p[k]; this.of[i] = b; }); });
    this.luck = Array.from({ length: n * 6 }, (_, i) => chance(seed, 60, i)); const spot = s => ({ time: s.time, at: s.at, along: s.along, perch: s.radius ?? s.perch, ahead: s.face ?? s.ahead, acts: s.acts, from: s.from }), taken = new Set(), choose = (t, p) => { const q = this.free(t); let b = -1, d = 1e9; for (let i = 0; i < n; i++) { const l = hypot(q[i * 3] - p[0], q[i * 3 + 1] - p[1], q[i * 3 + 2] - p[2]); if (!taken.has(i) && l < d) { d = l; b = i; } } if (b >= 0) taken.add(b); return b; }, order = l => l.map(spot).sort((a, b) => a.time - b.time);
    this.lands = new Array(n); this.leaves = new Array(n); for (const s of order(land)) { const i = choose(s.time - 2.4, this.final(s, s.time - 2.4)); if (i >= 0) this.lands[i] = s; } taken.clear(); for (const s of order(leave)) { const i = choose(s.time + 2.4, put(s, s.time)); if (i >= 0) this.leaves[i] = s; }
    const id = i => seed * 131 + i; this.fly = this.P.map((_, i) => pilot(t => { const q = this.all(t); return [q[i * 3], q[i * 3 + 1], q[i * 3 + 2]]; }, { seed: id(i), kind, land: this.lands[i], leave: this.leaves[i], beats: line && this.wave(i) })); this.actors = this.P.map((_, i) => B.actor({ kind, seed: id(i), size: typeof sizes === 'function' ? sizes(i) : sizes, red: typeof red === 'function' ? red(i) : red })); this.states = new Array(n);
  }
  // The path as places every sixteenth of a second, with the way ahead, the speed and how fast it turns; between them a curve without jumps
  knot(i) { let k = this.grid.get(i); if (k) return k; if (this.grid.size > 4096) this.grid.clear(); const t = i / 16, p = this.path(t), a = this.path(t - 0.25), b = this.path(t + 0.25), x = b[0] - a[0], z = b[2] - a[2], l = hypot(x, z) || 1, ux = p[0] - a[0], uz = p[2] - a[2], wx = b[0] - p[0], wz = b[2] - p[2]; k = [p[0], p[1], p[2], x / l, z / l, hypot(x, b[1] - a[1], z) * 2, Math.atan2(ux * wz - uz * wx, ux * wx + uz * wz) * 4]; this.grid.set(i, k); return k; }
  along(t) { const u = t * 16, i = floor(u), f = u - i, g = 1 - f, w = [g * g * g / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * g * g * g - 6 * g * g + 4) / 6, f * f * f / 6], o = [0, 0, 0, 0, 0, 0, 0]; for (let j = 0; j < 4; j++) { const k = this.knot(i - 1 + j); for (let c = 0; c < 7; c++) o[c] += k[c] * w[j]; } return o; }
  // When a bird of a line beats its wings: [[time, how many], …], or a function of the time that gives those near it
  wave(i) {
    const L = this.line, one = (start, k) => [start + i * L.lag + 0.02 * (chance(this.seed, 72 + i, k) - 0.5), L.beats + (chance(this.seed, 73 + i, k) < 0.25 ? 1 : 0)]; if (L.where) { const far = t => { const p = this.path(t); return hypot(p[0] - L.where[0], p[1] - L.where[1], p[2] - L.where[2]); }; let best = 0, d = 1e9; for (let t = 0; t < 400; t += 0.2) { const q = far(t); if (q < d) { d = q; best = t; } } for (let h = 0.1; h > 1e-4; h /= 2) for (const t of [best - h, best + h]) { const q = far(t); if (q < d) { d = q; best = t; } } return [one(best, 0)]; }
    const every = 7.2, at = j => one((j + 0.2 + 0.5 * chance(this.seed, 74, j)) * every, j); return t => { const k = floor((t - i * L.lag) / every); return [at(k - 1), at(k), at(k + 1)]; };
  }
  // Where everybody flies at a moment, if nobody lands or leaves
  free(t) {
    if (this.line) { const L = this.line, o = new Float64Array(this.n * 3), v = max(4, this.along(t)[5]); for (let i = 0; i < this.n; i++) { const q = this.along(t - L.z[i] / v), n = hypot(q[3], q[4]) || 1, c = k => chance(this.seed, 75 + k, i) * 2 * PI, x = L.side * (0.6 * sin(t * 0.55 + c(0)) + 0.4 * sin(t * 0.93 + c(1))), y = 0.4 * L.side * (0.6 * sin(t * 0.7 + c(2)) + 0.4 * sin(t * 1.2 + c(3))); o[i * 3] = q[0] - q[4] / n * x; o[i * 3 + 1] = q[1] + y; o[i * 3 + 2] = q[2] + q[3] / n * x; } return o; }
    const o = new Float64Array(this.n * 3), [w, h, l] = this.room(t), G = this.groups, v = this.pace ?? max(4, this.along(t)[5]), L = this.luck; for (const b of this.bunch) {
      const m = b.birds.length, need = 0.78 * GAP * Math.cbrt(m), wide = max(need * 1.15, min(w * 0.85, 1.05 * l / G + 1) * b.size), high = max(need * 0.75, min(h * 0.75, wide * 0.7)), q = this.along(t - b.z * l * (1 - 0.5 / G) / v), n = hypot(q[3], q[4]) || 1, rx = -q[4] / n, rz = q[3] / n, x0 = b.x * max(0, w - wide), y0 = b.y * max(0, h - high), x = x0 / (1 + abs(q[6] * x0) / (0.4 * max(4, q[5]))) /* in a tight bend the bunches fly one behind the other */, a = b.from + b.spin * t, ca = cos(a), sa = sin(a), still = min(1.1, 0.16 * wide);
      for (const i of b.birds) { const p = this.P[i], k = i * 6, s = (f, c) => sin(t * f + c * 2 * PI); o[i * 3] = q[0] + rx * x + (p[0] * ca - p[2] * sa) * wide + still * s(0.55 + 0.5 * L[k], L[k + 1]); o[i * 3 + 1] = q[1] + y0 + p[1] * high + still * 0.6 * s(0.7 + 0.6 * L[k + 2], L[k + 3]); o[i * 3 + 2] = q[2] + rz * x + (p[2] * ca + p[0] * sa) * wide + still * s(0.4 + 0.5 * L[k + 4], L[k + 5]); }
    } return o;
  }
  // Where everybody is: with those who land or leave, and nobody too near to another
  all(t) {
    let o = this.kept.get(t); if (o) return o; const n = this.n, hold = this.hold ??= new Float64Array(n); o = this.free(t); for (let i = 0; i < n; i++) {
      hold[i] = 1; const s = this.lands[i], f = this.leaves[i], j = i * 3; if (s && t > s.time - 3.6) { const w = soft(s.time - 3.6, s.time - 1.2, t), q = this.final(s, t); for (let c = 0; c < 3; c++) o[j + c] = mix(o[j + c], q[c], w); hold[i] = 1 - w; }
      if (f && t < f.time + 3.2) { const w = 1 - soft(f.time + 0.5, f.time + 3.2, t), u = t - f.time, [x, z] = level(f.ahead ?? [0, 0, 1]), a = put(f, f.time), d = u < 0 ? 1.6 * u : 1.6 * u + 9 * (u - 0.8 * (1 - exp(-u / 0.8))), q = [a[0] + x * d, a[1] + 0.1 + d * 0.16, a[2] + z * d]; for (let c = 0; c < 3; c++) o[j + c] = mix(o[j + c], q[c], w); hold[i] = min(hold[i], 1 - w); }
    }
    const R = GAP * 1.75; if (!this.line) for (let r = 0; r < 2; r++) { const d = this.push ??= new Float64Array(n * 3); d.fill(0); for (let i = 0; i < n; i++) for (let j = i + 1, a = i * 3, x0 = o[a], y0 = o[a + 1], z0 = o[a + 2]; j < n; j++) { const b = j * 3, x = o[b] - x0; if (x > R || x < -R) continue; const y = o[b + 1] - y0, z = o[b + 2] - z0, q = x * x + y * y + z * z; if (q > R * R) continue; const l = sqrt(q) + 1e-6, u = 1 - l / R, k = 0.62 * R * u * u * (1 + u) / l, hi = hold[i], hj = hold[j], e = hi + hj + 1e-9, ki = k * hi * min(1, 1 / e) * (hj < 0.5 ? 1.5 : 1), kj = k * hj * min(1, 1 / e) * (hi < 0.5 ? 1.5 : 1); d[a] -= x * ki; d[a + 1] -= (y - 0.05) * ki; d[a + 2] -= z * ki; d[b] += x * kj; d[b + 1] += (y - 0.05) * kj; d[b + 2] += z * kj; } for (let i = 0; i < n * 3; i++) o[i] += d[i]; }
    if (this.kept.size >= KEPT) this.kept.delete(this.kept.keys().next().value); this.kept.set(t, o); return o;
  }
  // The last seconds before a twig: from behind and from one side, a little below it, slower and slower
  final(s, t) { const u = max(0, s.time - t), v0 = 12, v1 = 2.2, c = 0.55, d = v0 * u - (v0 - v1) * c * (1 - exp(-u / c)), [fx, fz] = level(s.ahead ?? [0, 0, 1]), g = (s.from ?? (chance(this.seed, 320, floor(s.time * 100)) - 0.5) * 130) * PI / 180 * soft(0.2, 2.6, u), a = put(s, s.time); return [a[0] - (fx * cos(g) + fz * sin(g)) * d, a[1] + 0.07 - 0.62 * u / 0.75 * exp(1 - u / 0.75), a[2] - (fz * cos(g) - fx * sin(g)) * d]; }
  // How much of a bird is there at a moment, for a crowd whose path begins and ends in a tree
  there(i, t) { if (!this.span) return 1; const [a, b] = this.span, l = this.room(t)[2], u = t - this.of[i].z * l * (1 - 0.5 / this.groups) / (this.pace ?? max(4, this.along(t)[5])) - 0.12 * this.luck[i * 6]; return soft(a, a + 0.5, u) * soft(b, b - 0.5, u); }
  bird(i, t = this.t) { return t === this.t && this.states[i] ? this.states[i] : this.fly[i](t); }
  set(t) { this.t = t; for (let i = 0; i < this.n; i++) { const s = this.states[i] = this.fly[i](t); s.fade = this.fade; this.actors[i].set(s); } return this; }
  // The same for a crowd nobody directs: whoever is further from the eye than 60 m has its attitude worked out in every second picture only, and beyond 200 m in every fourth
  easy(t, eye, turn) {
    this.t = t; const o = this.all(t); for (let i = 0; i < this.n; i++) { const j = i * 3, a = this.actors[i], s = this.states[i], k = this.fade * this.there(i, t), at = [o[j], o[j + 1], o[j + 2]]; if (k < 0.004) { if (s) { a.set({ at, fade: 0 }); this.states[i] = null; } continue; }
      const d = hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z); if (s && s.move === 'fly' && d > 60 && (turn + i) % (d > 200 ? 4 : 2)) { s.fade = k; a.drift(at); } else { const q = this.states[i] = this.fly[i](t); q.fade = k; a.set(q); } } return this;
  }
  remove() { for (const a of this.actors) a.remove(); const i = this.B.flocks.indexOf(this); if (i >= 0) this.B.flocks.splice(i, 1); }
}
