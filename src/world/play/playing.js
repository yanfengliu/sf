// Children at play and the grown-ups who mind them, for the helper of the page (../life/stream.js). Everybody at a playground gets a programme that is made up as it goes: a child runs to a swing that is free, swings, slides, climbs, jumps off a dome, runs a round with others;
// a parent watches from the edge, near where the child is, talks to other parents, or pushes the swing of a small one. No two are ever given the same seat, and nobody runs through what stands there.
//   const P = new Playing(baked);   P.ground(x, z)   the playground there or null;   P.kid(ground, id, t, { small, at, until, mid }), P.minder(ground, id, t, { at, until, kids })
//   prog.at(t, o)                   the piece of motion at t: { x, z, y, x1, z1, y1, until, move, dir, on }
import { roll } from '../../life/rand.js'; import { M } from '../life/styles.js'; import { ALONE, PLAYS, PUSHED, PUSHER } from './swing.js'; import { Programme } from './programme.js'; import { games } from './courts.js'; import { spots } from './spots.js'; import { SEAT, grounds } from './places.js';
const hyp = Math.hypot, NEAR = 24, COURT = 34, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

class Ground {
  constructor(g) { Object.assign(this, g); this.held = new Map(); this.stands = []; this.runs = null; }
  // Is this thing free from a to b? hold: from now on it is not.
  free(k, a, b) { return !(this.held.get(k) ?? []).some(q => q[0] < b && q[1] > a); }
  hold(k, a, b) { const l = (this.held.get(k) ?? []).filter(q => q[1] > a - 60); l.push([a, b]); this.held.set(k, l); }
  last(k, t) { let e = t; for (const q of this.held.get(k) ?? []) if (q[1] > e) e = q[1]; return e; }
  // A place to stand that nobody else has. from, to: the nearest and farthest to a point.
  stand(id, x, z, a, b, dice, from = 1.8, to = 8) { this.stands = this.stands.filter(q => q[3] > a - 5); let best = null, low = Infinity; for (const [i, [X, Z]] of this.edge.entries()) for (const [ex, ez] of [[0, 0], [0.85, 0.3], [-0.5, 0.8]]) { const px = X + ex, pz = Z + ez, d = hyp(px - x, pz - z); if (this.stands.some(q => q[4] !== id && q[2] < b && q[3] > a && hyp(q[0] - px, q[1] - pz) < 0.7)) continue; const near = this.stands.some(q => q[4] !== id && q[2] < b && q[3] > a && hyp(q[0] - px, q[1] - pz) < 1.3), v = (d < from ? (from - d) * 6 : d > to ? (d - to) * 1.5 : 0) + dice(i) * 4 - (near ? 1.2 : 0); if (v < low) { low = v; best = [px, pz, near]; } } if (best) this.stands.push([best[0], best[1], a, b, id]); return best; }
  // The way between two points round everything that stands there and past the swings: points after the first.
  way(x, z, X, Z, depth = 0) {
    if (depth < 5) { const dx = X - x, dz = Z - z, l = hyp(dx, dz); if (l > 0.3) { let hit = null, first = 2; for (const [cx, cz, r] of this.rounds) { if (hyp(cx - X, cz - Z) < r || hyp(cx - x, cz - z) < r - 0.05) continue; const u = clamp(((cx - x) * dx + (cz - z) * dz) / (l * l), 0, 1), px = x + dx * u - cx, pz = z + dz * u - cz, d = hyp(px, pz); if (d < r - 0.05 && u < first) { first = u; hit = [cx, cz, r, px, pz, d]; } } if (hit) { const [cx, cz, r, px, pz, d] = hit, nx = d > 0.05 ? px / d : -dz / l, nz = d > 0.05 ? pz / d : dx / l, wx = cx + nx * (r + 0.35), wz = cz + nz * (r + 0.35); return [...this.way(x, z, wx, wz, depth + 1), ...this.way(wx, wz, X, Z, depth + 1)]; } } } return [[X, Z]];
  }
  get rounds() { if (!this.all) { this.all = [...this.blocks]; const s = this.swinging ?? []; for (let i = 0; i + 1 < s.length; i += 2) { const [a, b] = [s[i], s[i + 1]], l = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.2)); for (let k = 0; k <= n; k++) this.all.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, 1.9]); } for (const [x, , z, r] of this.domes) this.all.push([x, z, r + 0.25]); } return this.all; }
}

class Kid extends Programme {
  constructor(g, id, t, q) { super(g, id, t, q.at[0], q.at[1], q.dir ?? 0, q.back); this.small = q.small; this.until = q.until; this.fast = q.small ? 1.75 : 2.35 + 0.7 * roll(11, 'fast', id); this.last = ''; this.minder = null; }
  next() {
    const g = this.g, left = this.until - this.t, D = w => this.dice(w); if (left < 6) return this.add(M.look, Math.max(0.5, left + 0.5)); const W = [];
    if (g.swings.length && left > 40) W.push(['swing', this.last === 'swing' ? 0.3 : 2.6]); if (g.slides.length && !this.small && left > 75) W.push(['slide', this.last === 'slide' ? 1.1 : 2.4]); if (g.domes.length) W.push(['dome', this.last === 'dome' ? 0.9 : 1.5]); if (g.sand?.length) W.push(['dig', this.last === 'dig' ? 0 : this.small ? 2.4 : 0]); W.push(['run', this.last === 'run' ? 0.5 : 1.6], ['rest', this.last === 'rest' || this.n < 3 ? 0 : 0.35]);
    let s = 0; for (const q of W) s += q[1]; let v = D('what') * s, what = 'run'; for (const q of W) if ((v -= q[1]) <= 0) { what = q[0]; break; } this.last = what; if (this[what]() === false) { this.last = 'run'; this.run(); }
  }
  swing() {
    const g = this.g, long = Math.min(45 + 75 * this.dice('long'), this.until - this.t - 16); if (long < 18) return false; const l = g.swings.map(s => [hyp(s.x - this.x, s.z - this.z) + 5 * roll(11, 'which', this.id * 31 + this.n, s.n), s]).sort((a, b) => a[0] - b[0]);
    for (const [d, s] of l) { const a = this.t, b = a + d / this.fast + long + 14; if (!g.free('s' + s.n, a, b)) continue; const c = Math.cos(s.dir), n = Math.sin(s.dir), fx = s.x + n * 0.42, fz = s.z + c * 0.42; this.goes(fx + n * 0.9, fz + c * 0.9, this.fast, M.run); this.add(M.walk, 0.7, fx, fz, Math.atan2(-n, -c)); this.add(M.idle, 0.7, fx, fz, s.dir); const m = this.minder?.hand(this.t, long, s, this.small), t0 = this.t; this.x = s.x; this.z = s.z; this.add(M.swing, long, s.x, s.z, s.dir, { y0: s.y, y1: s.y, on: PLAYS + s.n * 4 + (m ? PUSHED : ALONE) }); this.x = fx; this.z = fz; this.add(M.idle, 0.8, fx, fz, s.dir); g.hold('s' + s.n, a, this.t + 1); void t0; return true; } return false;
  }
  slide() {
    const g = this.g, S = g.slides[Math.floor(this.dice('slide') * g.slides.length)], k = 'l' + g.slides.indexOf(S); let climb = 0; for (let i = 0; i + 1 < S.up.length; i++) { const [a, b] = [S.up[i], S.up[i + 1]]; climb += hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / PACE[a[3]]; } const come = this.t + hyp(S.foot[0] - this.x, S.foot[1] - this.z) * 1.25 / this.fast; if (come + climb + 24 > this.until || g.last(k + 'up', come) > come + 7) return false;
    this.goes(...S.foot, this.fast, M.run); const [f] = S.up; this.goes(f[0], f[2], 1.2, M.walk); const wait = g.last(k + 'up', this.t) - this.t; if (wait > 0.05) this.add(M.look, wait, this.x, this.z, this.toward(S.up[1][0], S.up[1][2])); g.hold(k + 'up', this.t, this.t + 3.2);
    for (let i = 0; i + 1 < S.up.length; i++) { const [a, b] = [S.up[i], S.up[i + 1]]; this.add(M[a[3]], hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / PACE[a[3]], b[0], b[2], Math.atan2(b[0] - a[0], b[2] - a[2]), { y0: a[1], y1: b[1] }); }
    const P = S.down, top = S.up[S.up.length - 1], d0 = Math.atan2(P[1][0] - P[0][0], P[1][2] - P[0][2]); this.add(M.idle, Math.max(0.9, g.last(k, this.t) - this.t), this.x, this.z, d0, { y0: top[1], y1: top[1] }); const t0 = this.t; let v = 0.5; this.x = P[0][0]; this.z = P[0][2]; this.add(M.slide, 1.1, P[0][0], P[0][2], d0, { y0: P[0][1], y1: P[0][1] });
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], l = hyp(b[0] - a[0], b[2] - a[2]), h = a[1] - b[1], s = hyp(l, h), e = Math.min(3.1, Math.max(0.45, Math.sqrt(Math.max(0.2, v * v + 2 * 9.81 * (h - 0.38 * l))))); this.add(M.slide, 2 * s / (v + e), b[0], b[2], Math.atan2(b[0] - a[0], b[2] - a[2]), { y0: a[1], y1: b[1] }); v = e; }
    const e = P[P.length - 1], dir = this.dir, n = Math.sin(dir), c = Math.cos(dir); this.add(M.slide, 0.5, e[0], e[2], dir, { y0: e[1], y1: e[1] }); g.hold(k, t0, this.t + 1.2); this.x = e[0] + n * 0.45; this.z = e[2] + c * 0.45; this.add(M.idle, 0.7, this.x, this.z, dir); return true;
  }
  dome() {
    const g = this.g, i = Math.floor(this.dice('dome') * g.domes.length), [x, y, z, r, h] = g.domes[i], k = 'd' + i; if (!g.free(k, this.t, this.t + 14)) return false; const a = Math.atan2(this.x - x, this.z - z), b = a + Math.PI + (this.dice('off') - 0.5) * 1.6, s0 = Math.sin(a), c0 = Math.cos(a), s1 = Math.sin(b), c1 = Math.cos(b), from = this.t; this.goes(x + s0 * (r + 0.35), z + c0 * (r + 0.35), this.fast, M.run);
    const top = q => y + h * (1 - q * q), on = (q, how, v, e = a) => { const X = x + Math.sin(e) * r * q, Z = z + Math.cos(e) * r * q, Y = top(q), l = hyp(X - this.x, Z - this.z, Y - this.h); this.add(how, l / v, X, Z, l > 0.05 ? Math.atan2(X - this.x, Z - this.z) : this.dir, { y0: this.h, y1: Y }); this.h = Y; }; this.h = y; on(0.93, M.climb, 0.8); on(0.62, M.climb, 0.6); on(0.3, M.walk, 0.7); on(0, M.walk, 0.7); this.add(this.dice('top') < 0.5 ? M.idle : M.look, 0.8 + 2.4 * this.dice('stay'), x, z, b, { y0: y + h, y1: y + h }); on(0.45, M.walk, 0.7, b); this.add(M.idle, 0.35, this.x, this.z, b, { y0: this.h, y1: this.h }); const X = x + s1 * (r + 0.55), Z = z + c1 * (r + 0.55); this.add(M.hop, 1.05, X, Z, b, { y0: this.h, y1: y }); g.hold(k, from, this.t); return true;
  }
  dig() { const g = this.g, i = Math.floor(this.dice('sand') * g.sand.length), [x, z] = g.sand[i], k = 'q' + i, long = Math.min(this.until - this.t - 8, 30 + 60 * this.dice('long')); if (long < 12 || !g.free(k, this.t, this.t + long + 10)) return false; const a = this.t; this.goes(x, z, 1.4, M.walk); this.add(M.squat, long, x, z, this.dice('way') * 6.28); this.add(M.idle, 0.8); g.hold(k, a, this.t); return true; }
  // A run from corner to corner. Whoever is ready while another one sets off runs after them.
  run() {
    const g = this.g, O = g.open; let P; if (g.runs && g.runs.id !== this.id && this.t - g.runs.t > 0 && this.t - g.runs.t < 5) P = g.runs.P; else { P = []; const n = 2 + Math.floor(3.5 * this.dice('corners')); let x = this.x, z = this.z; for (let i = 0; i < n; i++) { const l = O.map((q, j) => [roll(11, 'corner', this.id * 17 + this.n, i * 40 + j) - Math.min(9, hyp(q[0] - x, q[1] - z)) * 0.09, q]).filter(q => hyp(q[1][0] - x, q[1][1] - z) > 2.5).sort((a, b) => a[0] - b[0]); if (!l.length) break; P.push(l[0][1]); [x, z] = l[0][1]; } g.runs = { id: this.id, t: this.t, P }; }
    const w = (roll(11, 'line', this.id) - 0.5) * 1.1; for (const [i, [x, z]] of P.entries()) { if (this.t > this.until - 8) break; this.goes(x + w, z - w * 0.6, this.fast * (0.9 + 0.2 * roll(11, 'pace', this.id * 7 + this.n, i)), M.run); } this.add(this.dice('then') < 0.35 ? M.look : M.idle, 0.6 + 2.6 * this.dice('breath'), this.x, this.z, this.dir + (this.dice('turn') - 0.5) * 2); return true;
  }
  rest() { const m = this.minder; if (!m) return false; const t = this.t, [x, z] = m.place(t); if (hyp(x - this.x, z - this.z) > 18) return false; const a = Math.atan2(this.x - x, this.z - z); this.goes(x + Math.sin(a) * 0.75, z + Math.cos(a) * 0.75, 1.5, M.walk); this.add(this.dice('told') < 0.5 ? M.chat : M.listen, 6 + 12 * this.dice('long'), this.x, this.z, this.toward(x, z)); return true; }
}
const PACE = { walk: 1.1, crawl: 0.75, climb: 0.55 };

class Minder extends Programme {
  constructor(g, id, t, q) { super(g, id, t, q.at[0], q.at[1], q.dir ?? 0); this.until = q.until; this.kids = q.kids; this.first = !q.known; for (const k of q.kids) k.minder ??= this; }
  place(t) { for (const q of this.L) if (q[1] > t) return [q[5], q[6]]; return [this.x, this.z]; }
  // The child wants to swing: does this one push? long seconds from t on.
  hand(t, long, s, small) {
    if (this.busy > t || roll(11, 'push', this.id, Math.round(t)) > (small ? 0.95 : 0.35) || this.sits) return false; const from = Math.max(this.told ?? 0, t - 6); if (this.told === undefined || this.t < t - 40 || this.told > t + 1) return false; const back = 1.12, x = s.x - Math.sin(s.dir) * back, z = s.z - Math.cos(s.dir) * back, I = this.L.findLast(q => q[0] < from + 0.01); if (!I || I[10] || from + (hyp(I[5] - x, I[6] - z) + hyp(I[5] - I[3], I[6] - I[4])) * 1.2 / 1.4 > t + 9) return false;
    this.L = this.L.filter(q => q[0] < from + 0.01); const q = this.L[this.L.length - 1]; if (q) { if (q[1] > from) { const u = clamp((from - q[0]) / (q[1] - q[0]), 0, 1); q[5] = q[3] + (q[5] - q[3]) * u; q[6] = q[4] + (q[6] - q[4]) * u; q[1] = from; } this.x = q[5]; this.z = q[6]; this.t = q[1]; }
    this.goes(x, z, 1.4, M.walk); if (this.t < t + 1.5) this.add(M.idle, t + 1.5 - this.t, x, z, s.dir); const end = t + long - 6.5, w = end - this.t; if (w > 4) this.add(M.pushswing, w, x, z, s.dir, { on: PLAYS + s.n * 4 + PUSHER, y0: s.y - SEAT, y1: s.y - SEAT }); this.add(M.look, 7.5, x, z, s.dir); this.busy = this.t; return true;
  }
  at(t, o) { this.told = t; const q = super.at(t, o); this.told = q.until; return q; }
  next() {
    const g = this.g, left = this.until - this.t, D = w => this.dice(w); if (left < 5) return this.add(M.look, Math.max(0.5, left + 0.5)); const long = Math.min(left, 40 + 110 * D('long')), kid = this.kids[Math.floor(D('kid') * this.kids.length)], [kx, kz] = kid ? [kid.x, kid.z] : [g.x, g.z], here = this.n > 1 && D('stay') < 0.35 && hyp(kx - this.x, kz - this.z) < 11 ? [this.x, this.z, false] : g.stand(this.id, kx, kz, this.t, this.t + long + 8, i => roll(11, 'edge', this.id * 13 + this.n, i)); if (!here) return this.add(M.look, long);
    if (this.first) { this.first = false; this.x = here[0]; this.z = here[1]; } else this.goes(here[0], here[1], 1.1, M.walk); const end = this.t + long; const to = this.toward(kx, kz); let n = 0; while (this.t < end - 1 && n++ < 8) { const u = roll(11, 'does', this.id * 7 + this.n, n), s = Math.min(end - this.t, 9 + 22 * roll(11, 'for', this.id * 7 + this.n, n)); this.add(u < (here[2] ? 0.35 : 0.62) ? M.look : u < (here[2] ? 0.62 : 0.70) ? M.chat : u < (here[2] ? 0.86 : 0.76) ? M.listen : u < 0.88 ? M.idle : u < 0.95 ? M.phone : M.photo, s, this.x, this.z, to + (roll(11, 'turned', this.id * 7 + this.n, n) - 0.5) * 0.7); }
  }
}

// Keep the input order in each cell, including ties between two playgrounds.
const REACH = 30, cell = (x, z) => Math.floor(x / 40) * 65536 + Math.floor(z / 40);
function index(list, radius) {
  const grid = new Map();
  for (const g of list) {
    const r = radius(g);
    for (let i = Math.floor((g.x - r) / 40); i <= Math.floor((g.x + r) / 40); i++)
      for (let j = Math.floor((g.z - r) / 40); j <= Math.floor((g.z + r) / 40); j++) {
        const k = i * 65536 + j;
        const row = grid.get(k);
        if (row) row.push(g);
        else grid.set(k, [g]);
      }
  }
  return grid;
}

export class Playing {
  constructor(baked) { this.balls = []; this.set(baked); }
  // What stands where, once it has been fetched (play.json).
  set(baked) {
    this.list = grounds(baked?.grounds).map(g => new Ground(g));
    this.games = games(baked?.courts, this.balls);
    this.spots = spots(baked?.spots, this.balls);
    this.grid = index([...this.games, ...this.spots.filter(g => g.closed)], g => hyp(g.L, g.W) / 2 + 7);
    this.yards = index(this.list, () => Math.max(REACH, NEAR));
  }
  // Is this point on a court where people play, or where the equipment of a playground stands?
  over(x, z) {
    const k = cell(x, z), courts = this.grid.get(k);
    if (courts) for (const g of courts) {
      const [u, v] = g.uv(x, z);
      const far = g.closed ?? (!g.racket ? 1.4 : g.L > 20 ? 5.2 : 2);
      if (Math.abs(u) < g.L / 2 + far && Math.abs(v) < g.W / 2 + (g.racket ? far * 0.52 : far)) /* with the ground the players need behind the lines */ return true;
    }
    const yards = this.yards.get(k);
    if (yards) for (const g of yards) if (Math.abs(g.x - x) < REACH && Math.abs(g.z - z) < REACH)
      for (const [X, Z, r] of g.rounds) if (hyp(X - x, Z - z) < r) return true;
    return false;
  }
  clear() { for (const g of this.list) { g.held.clear(); g.stands.length = 0; g.runs = null; } for (const g of [...this.games, ...this.spots]) g.clear(); this.balls.length = 0; }
  // What the balls did since the last time, as one row of numbers.
  take() { const a = Float64Array.from(this.balls.flat()); this.balls.length = 0; return a; }
  // The courts round a point, or null. pick: the one where n more people make the best game.
  courts(x, z) { const l = [...this.games, ...this.spots].filter(g => hyp(g.x - x, g.z - z) < COURT + (g.L > 40 ? g.L / 2 : 0)); return l.length ? l : null; }
  // The court for n more people who came to x, z: near where they came to, with somebody to play against if there is one, not too full.
  pick(l, n, t, id, x, z) { let best = l[0], low = Infinity; for (const g of l) { const m = g.here(t), all = m + n, v = (all > g.room ? 100 + all : g.racket ? (all === 1 ? 0.4 : all % 2 ? 1.2 : 0) + (m ? 0 : 0.1) : m ? -Math.min(all, 6) * 0.05 : 0.4) + Math.max(0, hyp(g.x - x, g.z - z) - g.L / 2) / 9 + 0.3 * roll(11, 'court', id, g.id); if (v < low) { low = v; best = g; } } return best; }
  ground(x, z) {
    const yards = this.yards.get(cell(x, z));
    if (!yards) return null;
    let best = null, low = NEAR;
    for (const g of yards) {
      const d = hyp(g.x - x, g.z - z);
      if (d < low) { low = d; best = g; }
    }
    return best;
  }
  kid(g, id, t, q) { return new Kid(g, id, t, q); }
  minder(g, id, t, q) { return new Minder(g, id, t, q); }
}
