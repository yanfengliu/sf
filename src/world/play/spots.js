// Places made for one thing that are no courts: skateparks, fitness corners, ball fields, volleyball courts, greens for bowls. For the helper of the page, asked in the same way as the courts (courts.js, playing.js):
// whoever comes to such a place gets a programme of what is done there, made up as it goes.
//   spots(list, balls)      list: [kind, x, z, turn, length, width, y, name, kit] … from play.json; kit: [[part, x, y, z, dir, size]] what stands there (kits.js, fittings)
import { roll } from '../../life/rand.js'; import { M } from '../life/styles.js'; import { Programme } from './programme.js'; import { BALL, Game, HIT, LONG, Man, SIZE } from './courts.js'; import { BAR } from './kits.js'; import { HELD, HITS, SECONDS } from '../assets/folk/act/meet.js';
const { sin, cos, atan2, min, max, abs, PI, floor, ceil, sqrt, hypot: hyp } = Math, TAU = 2 * PI, G = 9.81, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };
// How long a movement takes, when and where the ball is met in it, [share, left, up, ahead] of somebody 1.75 m tall, and its way while it is in the hand: ../assets/folk/act/meet.js.
export const TAKES = { ...SECONDS, ollie: 1.35, boardpush: 2.4 }, MEET = HITS, HIP = [0.30, 0.97, 0.03]; // HIP: a volleyball carried under the left arm

// ---- a base for places without a ball: who is there, and a free way between two points
class Place {
  constructor([kind, x, z, turn, L, W, y, name, kit], id) { Object.assign(this, { sport: kind, x, z, turn, L, W, y, name, kit: kit ?? [], id, men: [], racket: false, c: cos(turn), s: sin(turn), room: 8, plans: new Map() }); }
  w(u, v) { return [this.x + u * this.c - v * this.s, this.z + u * this.s + v * this.c]; }
  uv(x, z) { const a = x - this.x, b = z - this.z; return [a * this.c + b * this.s, b * this.c - a * this.s]; }
  here(t) { let n = 0; for (const m of this.men) if (m.until > t) n++; return n; }
  clear() { this.men.length = 0; this.plans.clear(); this.held?.clear(); }
  way(x, z, X, Z) { return [[X, Z]]; }
}

// ---- skateparks: a push or two, a long roll in curves over the concrete, a jump where there is room, a rest at the edge. Nobody rolls where somebody else is going to be, or through a ledge
export class Skatepark extends Place {
  constructor(s, id) { super(s, id); this.closed = 0.2; this.room = 12; this.most = clamp(floor(s[4] * s[5] / 120), 2, 6); this.boards = clamp(floor(s[4] * s[5] / 50), 3, 10); /* so many skate, whoever else comes looks on */ this.rims = new Map(); this.blocks = this.kit.flatMap(([part, x, , z, dir]) => [-1, 0, 1].map(i => [x + cos(dir) * i * 1.3, z - sin(dir) * i * 1.3, part === 'rail' ? 0.75 : 0.95])); }
  man(id, t, q) { this.men = this.men.filter(m => m.until > t - 60); const m = this.men.filter(o => o instanceof Skater && o.until > t).length < this.boards ? new Skater(this, id, t, q) : new Onlooker(this, id, t, q); this.men.push(m); return m; }
  clear() { super.clear(); this.rims.clear(); }
  // A free spot outside the edge, in one of the small groups that stand round the park: [x, z, until, middle of the group]. keen: how much nearness counts
  rim(id, x, z, t, keen = 0.05) {
    for (const [i, q] of this.rims) if (i === id || q[2] < t) this.rims.delete(i);
    if (!this.knots) { this.knots = []; const L = this.L / 2, W = this.W / 2, P = 4 * (L + W), n = max(4, floor(P / 3.6)); for (let i = 0; i < n; i++) { const d = w => roll(13, 'knot', this.id, i * 7 + w); let s = (i + 0.35 * d(0)) / n * P, u, v; const out = 1.5 + 1.7 * d(1) * d(1); if (s < 2 * L) [u, v] = [s - L, -W - out]; else if ((s -= 2 * L) < 2 * W) [u, v] = [L + out, s - W]; else if ((s -= 2 * W) < 2 * L) [u, v] = [L - s, W + out]; else [u, v] = [-L - out, W - (s - 2 * L)]; const [X, Z] = this.w(u, v), many = 1 + floor(3.4 * d(2)), a = TAU * d(3); this.knots.push(Array.from({ length: many }, (_, k) => { const r = many < 2 ? 0 : 0.42 + 0.13 * many + 0.12 * roll(13, 'seat', this.id * 97 + i, k), b = a + (k + 0.25 * roll(13, 'bend', this.id * 97 + i, k)) / max(2, many) * TAU; return [X + sin(b) * r, Z + cos(b) * r, X, Z]; })); } }
    let best = null, low = Infinity; for (const [i, k] of this.knots.entries()) { const on = k.map(s => [...this.rims.values()].some(q => q[0] === s[0] && q[1] === s[1])), n = on.filter(Boolean).length; if (n === k.length) continue; const c = hyp(k[0][2] - x, k[0][3] - z) * keen + 1.2 * roll(13, 'with', id, i) - (n ? 0.5 : 0); if (c < low) { low = c; best = k[on.indexOf(false)]; } }
    const [X, Z, a, b] = best ?? [x, z, x, z], q = [X, Z, t + 90, a, b]; this.rims.set(id, q); return q;
  }
  pair(q) { for (const o of this.rims.values()) if (o !== q && o[3] === q[3] && o[4] === q[4]) return true; return false; } // is there anybody to talk to?
  // Where the others are at a moment, as far as they have planned.
  note(id, t, x, z) { const k = floor(t * 4); let l = this.plans.get(k); if (!l) { this.plans.set(k, l = []); if (this.plans.size > 400) for (const q of this.plans.keys()) if (q < k - 160) this.plans.delete(q); } l.push([id, x, z]); }
  busy(id, t, x, z) { let b = 0; for (const [i, X, Z] of this.plans.get(floor(t * 4)) ?? []) if (i !== id) { const d = hyp(X - x, Z - z); if (d < 1.9) b += 1.9 - d; } return b; }
  rolling(t) { return this.men.filter(m => m.rolls > t).length; }
}
// Whoever comes when all boards are taken: stands at the edge, looks on, talks.
class Onlooker extends Programme {
  constructor(g, id, t, q) { super(g, id, t, q.at[0], q.at[1], q.dir ?? 0, q.fresh ? 12 : 0); this.until = q.until; this.n = floor(roll(13, 'at', id) * 50); const p = this.spot = g.rim(id, q.at[0], q.at[1], t); if (q.fresh) [this.x, this.z] = p; else this.way = p; }
  next() {
    const g = this.g, D = w => this.dice(w), left = this.until - this.t; if (this.way) { const [x, z] = this.way; this.way = null; this.goes(x, z, 1.2, M.walk); return; } if (left < 5) return this.add(M.look, max(0.6, left + 0.4));
    const s = this.spot; s[2] = max(s[2], this.t + 90); g.rims.set(this.id, s); const u = D('does'), talks = u > 0.5 && g.pair(s), [u0, v0] = g.uv(this.x, this.z), [X, Z] = talks ? [s[3], s[4]] : g.w(clamp(u0, 3 - g.L / 2, g.L / 2 - 3), clamp(v0, 3 - g.W / 2, g.W / 2 - 3) * 0.3);
    this.add(talks ? (u < 0.74 ? M.chat : M.listen) : u < 0.62 ? M.look : u < 0.88 ? M.idle : M.phone, min(left, 8 + 22 * D('for')), this.x, this.z, this.toward(X, Z) + (D('turned') - 0.5) * (talks ? 0.3 : 0.9));
  }
}
const RIM = 0.9, PUSHED = 8 /* metres of one boardpush (street.js, ROLL) */;
class Skater extends Programme {
  constructor(g, id, t, q) { super(g, id, t, q.at[0], q.at[1], q.dir ?? 0, q.fresh ? 12 : 0); this.until = q.until; this.k = q.k ?? 1; this.v = 0; this.nerve = roll(13, 'nerve', id); this.rolls = 0; this.n = floor(roll(13, 'at', id) * 50); if (q.fresh) { const [u, v] = [roll(13, 'u', id) - 0.5, roll(13, 'v', id) - 0.5]; [this.x, this.z] = g.w(u * (g.L - 3), v * (g.W - 3)); this.dir = roll(13, 'dir', id) * TAU; } }
  // How good a place is to be at in t: inside the park, off the ledges, away from the others.
  bad(x, z, t) { const g = this.g, [u, v] = g.uv(x, z), out = max(0, abs(u) - g.L / 2 + RIM) + max(0, abs(v) - g.W / 2 + RIM); let b = out * 3; for (const [X, Z, r] of g.blocks) { const d = hyp(X - x, Z - z); if (d < r) b += (r - d) * 5 + 0.5; } return b + g.busy(this.id, t, x, z) * 2.5; }
  clear(far) { let b = 0; for (let s = 0.8; s <= far; s += 0.8) b = max(b, this.bad(this.x + sin(this.dir) * s, this.z + cos(this.dir) * s, this.t + s / max(1, this.v || 2.6))); return b; }
  ride(move, sec, far) { const n = max(1, Math.round(sec / 0.25)), x = this.x, z = this.z, X = x + sin(this.dir) * far, Z = z + cos(this.dir) * far; for (let i = 0; i < n; i++) this.g.note(this.id, this.t + sec * i / n, x + (X - x) * i / n, z + (Z - z) * i / n); this.add(move, sec, X, Z, this.dir); }
  next() {
    const g = this.g, D = w => this.dice(w), left = this.until - this.t; if (left < 5) return this.add(this.on ? M.board : M.look, max(0.6, left + 0.4));
    if (this.v < 0.7) { // standing: aside with the board in the hand, looking on, until there is room
      const [u, v] = g.uv(this.x, this.z), out = abs(u) > g.L / 2 - 0.3 || abs(v) > g.W / 2 - 0.3, walks = (x, z) => { const t0 = this.t, a = this.x, b = this.z; this.goes(x, z, 1.3, M.walk); for (let s = t0; s < this.t; s += 0.25) { const f = (s - t0) / (this.t - t0); g.note(this.id, s, a + (x - a) * f, b + (z - b) * f); } };
      if (g.rolling(this.t) >= g.most || !this.fled && D('rest') < 0.75) { this.fled = true; const long = 3 + 11 * D('long'); if (!out && long > 5) walks(...g.rim(this.id, this.x, this.z, this.t, 0.3).slice(0, 2)); const to = this.toward(g.x, g.z); g.note(this.id, this.t, this.x, this.z); for (let s = 0; s < long; s += 0.25) g.note(this.id, this.t + s, this.x, this.z); this.on = false; return this.add(D('talks') < 0.3 ? M.chat : M.look, long, this.x, this.z, to + (D('turned') - 0.5) * 1.2); }
      if (out) walks(...g.w(clamp(u, 1.2 - g.L / 2, g.L / 2 - 1.2), clamp(v, 1.2 - g.W / 2, g.W / 2 - 1.2)));
      let best = null, low = Infinity; for (let i = 0; i < 16; i++) { this.dir = i / 16 * TAU; const b = this.clear(PUSHED * this.k + 2) + 0.3 * roll(13, 'to', this.id * 31 + this.n, i) + 0.02 * abs(wrap(this.dir - this.toward(g.x, g.z))); if (b < low) { low = b; best = this.dir; } } this.dir = best; if (low > 1.2) { this.fled = false; return this.add(M.board, 1.5); } this.fled = false; this.rolls = this.t + 3; const go = 2.7 + 1.1 * this.nerve; this.ride(M.boardpush, PUSHED * this.k / go, PUSHED * this.k); this.v = go; return;
    }
    this.rolls = this.t + 2; const ahead = this.v * TAKES.ollie + 1.6; if (this.v > 2.2 && D('jumps') < 0.05 + 0.22 * this.nerve && this.jumped !== this.n - 1 && this.clear(ahead) < 0.05) { this.jumped = this.n; this.ride(M.ollie, TAKES.ollie, this.v * TAKES.ollie); this.v *= 0.94; return; }
    if (this.v < 2.1 && D('again') < 0.75 && this.clear(PUSHED * this.k + 1.5) < 0.1) { const v = 2.9 + 1.2 * this.nerve; this.ride(M.boardpush, PUSHED * this.k / v, PUSHED * this.k); this.v = v; return; }
    // a stretch of the roll, a quarter of a second: the curve that keeps the way ahead free and is nearest to the one they are in
    const h = 0.28, tight = min(1.9, 5.2 / max(1.2, this.v)) , was = this.bend ?? 0, wish = (roll(13, 'curve', this.id, floor(this.t / 2.6)) - 0.5) * 1.3; let best = 0, low = Infinity; for (let i = -4; i <= 4; i++) { const w = i / 4 * tight; let x = this.x, z = this.z, a = this.dir, b = abs(w - was) * 0.10 + abs(w - wish) * 0.16; for (let s = 1; s <= 9; s++) { a += w * h * (s < 7 ? 1 : 0); x += sin(a) * this.v * h; z += cos(a) * this.v * h; b += this.bad(x, z, this.t + s * h) * (1.3 - s * 0.09); } if (b < low) { low = b; best = w; } }
    this.bend = was + clamp(best - was, -0.9, 0.9); this.dir = wrap(this.dir + this.bend * h); this.ride(M.board, h, this.v * h); this.v -= (0.42 + 0.25 * abs(this.bend) + (low > 4 ? 2.5 : 0)) * h;
  }
}

// ---- fitness corners: a set of one thing, a breath, a set of another. The bars are for two at a time
// ---- where people roller-skate: round and round in lanes, the outer ones faster, everybody the same way, with a rest at the side now and then
const LANE = 1.15, LANES = 6, GAP = 3.2, STRIDE = 0.5;
export class Rink extends Place {
  constructor(...a) { super(...a); this.closed = 0.6; const R = min(this.W, this.L) / 2 - 1.2; this.half = max(0, this.L / 2 - 1.2 - R); this.lanes = Array.from({ length: max(1, min(LANES, floor((R - 1.6) / LANE) + 1)) }, (_, i) => ({ r: R - i * LANE, v: 3.5 - 0.28 * i, on: [] })); for (const l of this.lanes) l.round = 4 * this.half + TAU * l.r; }
  man(id, t, q) { this.men = this.men.filter(m => m.until > t - 60); const m = new Roller(this, id, t, q); this.men.push(m); return m; }
  clear() { super.clear(); for (const l of this.lanes) l.on.length = 0; }
  // Where one is on lane l after s metres, and which way it goes: two straights and two half circles
  on(l, s) { const h = 2 * this.half, a = PI * l.r; s = ((s % l.round) + l.round) % l.round; let u, v, U, V; if (s < h) [u, v, U, V] = [s - this.half, -l.r, 1, 0]; else if (s < h + a) { const f = (s - h) / l.r; [u, v, U, V] = [this.half + l.r * sin(f), -l.r * cos(f), cos(f), sin(f)]; } else if (s < 2 * h + a) [u, v, U, V] = [this.half - (s - h - a), l.r, -1, 0]; else { const f = (s - 2 * h - a) / l.r; [u, v, U, V] = [-this.half - l.r * sin(f), l.r * cos(f), -cos(f), -sin(f)]; } const [x, z] = this.w(u, v); return [x, z, atan2(U * this.c - V * this.s, U * this.s + V * this.c)]; }
  // How far round the lane the point nearest to x, z is
  near(l, x, z) { let best = 0, low = Infinity; for (let i = 0; i < 48; i++) { const s = i / 48 * l.round, [X, Z] = this.on(l, s), d = hyp(X - x, Z - z); if (d < low) { low = d; best = s; } } return best; }
  // Is there room at s metres at the time t? All of one lane go at the same speed, so it stays that way.
  room4(l, s, t) { l.on = l.on.filter(q => q.t1 > t); return l.on.every(q => { const d = abs(((q.s + (t - q.t0) * l.v - s) % l.round + l.round) % l.round); return min(d, l.round - d) > GAP; }); }
}
class Roller extends Programme {
  constructor(g, id, t, q) { super(g, id, t, q.at[0], q.at[1], q.dir ?? 0, 0); this.until = q.until; this.lane = null; this.n = floor(roll(13, 'at', id) * 50); this.late = !!q.fresh; this.good = roll(13, 'nerve', id); }
  off(l) { const [x, z] = this.g.on(l, this.s); const [u, v] = this.g.uv(x, z), r = this.g.W / 2 + 0.7 + 0.8 * this.dice('back'), k = clamp(u, -this.g.half, this.g.half), d = hyp(u - k, v) || 1; return this.g.w(k + (u - k) / d * r, v / d * r); } // to the side, outside the outermost lane
  next() {
    const g = this.g, D = w => this.dice(w), left = this.until - this.t; if (this.lane) {
      const l = this.lane, T = min(STRIDE, this.end - this.t); if (T > 0.1 && left > 6) { this.s += l.v * T; const [x, z] = g.on(l, this.s); return this.add(M.rollskate, T, x, z, atan2(x - this.x, z - this.z)); }
      const [x, z] = this.off(l), d = hyp(x - this.x, z - this.z); this.lane = null; this.rest = this.t + 5 + 30 * D('rest'); return this.add(M.rollskate, max(0.6, d / 2), x, z, atan2(x - this.x, z - this.z)); }
    if (left > 25 && (this.late || this.t > (this.rest ?? 0))) { const k = g.lanes.length, l = g.lanes[clamp(floor((1 - this.good) * k + D('lane') - 0.5), 0, k - 1)], s0 = this.late ? D('where') * l.round : g.near(l, this.x, this.z) + 1.5, first = this.late; const [x, z] = g.on(l, s0), d = hyp(x - this.x, z - this.z), T = first ? 0 : max(0.7, d / 2.4); if (g.lanes.reduce((a, q) => a + q.on.length, 0) < g.lanes.length * 9 && g.room4(l, s0, this.t + T)) { this.late = false; this.s = s0; this.lane = l; this.end = this.t + T + min(left - 8, 30 + 90 * D('long')); l.on.push({ s: s0, t0: this.t + T, t1: this.end + 0.6 }); if (first) { this.x = x; this.z = z; [, , this.dir] = g.on(l, s0); return this.add(M.rollskate, 0.1, x, z, this.dir); } return this.add(M.rollskate, T, x, z, atan2(x - this.x, z - this.z)); } this.late = false; }
    const [u, v] = g.uv(this.x, this.z), k = clamp(u, -g.half, g.half), d = hyp(u - k, v), r = g.W / 2 + 0.6; if (d < r) { const a = d < 0.1 ? [0, 1] : [(u - k) / d, v / d], w = r + 0.9 * D('out'); this.goes(...g.w(k + a[0] * w, a[1] * w), 1.2, M.walk); } const q = D('does'); this.add(q < 0.5 ? M.look : q < 0.7 ? M.idle : q < 0.8 ? M.clap : q < 0.9 ? M.drink : M.phone, 3 + 6 * D('stands'), this.x, this.z, this.toward(g.x, g.z) + (D('turned') - 0.5) * 0.9);
  }
}

export class Corner extends Place {
  constructor(s, id) { super(s, id); this.room = 6; this.held = new Map(); this.stands = []; this.bars = this.kit.filter(q => q[0] === 'bars').flatMap(([, x, y, z, dir]) => [-0.78, 0.78].map(i => ({ x: x + cos(dir) * i, z: z - sin(dir) * i, y, dir }))); this.lows = this.kit.filter(q => q[0] === 'lowbar').flatMap(([, x, y, z, dir]) => [-0.6, 0.6].map((i, k) => { const a = dir + (k ? 0 : PI); return { x: x + cos(dir) * i - sin(a) * BAR.ahead, z: z - sin(dir) * i - cos(a) * BAR.ahead, y, dir: a }; })); /* one on either side of the low bar, their backs away from it */ }
  man(id, t, q) { this.men = this.men.filter(m => m.until > t - 60); const m = new Athlete(this, id, t, q); this.men.push(m); return m; }
  free(k, a, b) { return !(this.held.get(k) ?? []).some(q => q[0] < b && q[1] > a); } hold(k, a, b) { const l = (this.held.get(k) ?? []).filter(q => q[1] > a - 60); l.push([a, b]); this.held.set(k, l); }
  spot(id, a, b, dice) { this.stands = this.stands.filter(q => q[3] > a - 5); let best = null, low = Infinity; const L = max(3, this.L - 1.4), W = max(2.4, this.W - 1.2); for (let i = 0; i < 14; i++) { const [x, z] = this.w((dice(i) - 0.5) * L, (dice(i + 20) - 0.5) * W); let v = dice(i + 40) * 0.5; for (const q of this.stands) if (q[4] !== id && q[2] < b && q[3] > a) v += max(0, 1.9 - hyp(q[0] - x, q[1] - z)) * 4; for (const q of this.bars) v += max(0, 1.5 - hyp(q.x - x, q.z - z)) * 4; for (const q of this.lows) v += max(0, 1.6 - hyp(q.x + sin(q.dir) * BAR.ahead * 0.5 - x, q.z + cos(q.dir) * BAR.ahead * 0.5 - z)) * 4; if (v < low) { low = v; best = [x, z]; } } this.stands.push([...best, a, b, id]); return best; }
}
const SETS = { pullup: [2.4, 4, 9], pushup: [1.7, 8, 20], squats: [2.0, 10, 20], lunge: [2.8, 6, 12], situp: [2.6, 8, 18], stretchleg: [0, 14, 24] }; // seconds of one, from and to how many (stretching: seconds)
class Athlete extends Programme {
  constructor(g, id, t, q) { super(g, id, t, q.at[0], q.at[1], q.dir ?? 0, q.fresh ? 20 : 0); this.until = q.until; this.k = q.k ?? 1; this.first = !!q.fresh; this.fit = roll(13, 'fit', id); this.last = ''; }
  next() {
    const g = this.g, D = w => this.dice(w), left = this.until - this.t; if (left < 14) return this.add(M.look, max(0.6, left + 0.4)); const W = [['pullup', g.bars.length && this.fit > 0.25 ? 2.6 : 0], ['pushup', 1.6], ['squats', 1.3], ['lunge', 0.9], ['situp', 1.1], ['stretchleg', g.lows.length ? 1.4 : 0]].filter(q => q[0] !== this.last); let v = D('what') * W.reduce((a, q) => a + q[1], 0), what = 'squats'; for (const q of W) if ((v -= q[1]) <= 0) { what = q[0]; break; }
    const [one, a, b] = SETS[what], n = Math.round(a + (b - a) * (0.35 * D('many') + 0.65 * this.fit)), long = min(left - 9, one ? one * n : n); if (this.stood) this.add(D('breath') < 0.5 ? M.idle : D('breath') < 0.72 ? M.drink : D('breath') < 0.9 ? M.look : M.phone, 6 + 14 * D('rest')); this.stood = true; this.last = what;
    const high = what === 'pullup'; if (high || what === 'stretchleg') { const l = high ? g.bars : g.lows, s = l.map((q, i) => [q, (high ? 'b' : 'l') + i]).find(([, i]) => g.free(i, this.t, this.t + long + 14)); if (s) { const [q, i] = s, from = this.t; if (this.first) { this.x = q.x; this.z = q.z; } else this.goes(q.x, q.z, 1.2, M.walk); this.add(M.idle, 0.7, q.x, q.z, q.dir); this.add(M[what], long, q.x, q.z, q.dir, { y0: q.y, y1: q.y }); this.add(M.idle, 0.8); g.hold(i, from, this.t + 1); this.first = false; return; } }
    const [x, z] = g.spot(this.id, this.t, this.t + long + 30, i => roll(13, 'spot', this.id * 7 + this.n, i)); if (this.first) { this.x = x; this.z = z; this.first = false; } else this.goes(x, z, 1.2, M.walk); const dir = this.toward(g.x, g.z) + (D('turned') - 0.5) * 1.6; this.add(M.idle, 0.8, this.x, this.z, dir); this.add(M[high ? 'pushup' : what === 'stretchleg' ? 'lunge' : what], what === 'stretchleg' ? 2.8 * 5 : long); this.add(M.idle, 0.9);
  }
}

// ---- games with a ball that are played on their own kind of ground
class Field extends Game {
  constructor([kind, x, z, turn, L, W, y, name, kit], id, balls, ball) { super([-1, x, z, turn, L, W, 0], 1e5 + id, balls); Object.assign(this, { sport: kind, name, y, kit: kit ?? [], kind: ball, racket: false, ...(ball === BALL.softball && { stance: M.fielding }) }); }
  // From p at t so that it comes down at q after T seconds.
  arc(p, t, q, T) { this.fly(p, t, q, t + T); return t + T; }
  // m does something from t on, or as soon as they can: → where the ball is met, and when
  does(m, how, t, dir) { if (dir !== undefined) m.dir = dir; const [at] = MEET[how], long = TAKES[how]; m.stay(t - at * long, M.idle, m.dir); m.till(M[how], max(m.t + 0.35, t + (1 - at) * long), m.x, m.z, m.dir); return m.has(MEET[how]); }
  // Where somebody has to stand to meet the ball at p while looking to dir.
  stand(m, how, p, dir) { const [, l, , a] = MEET[how], c = cos(dir), s = sin(dir); return [p[0] - (l * c + a * s) * m.k, p[2] - (a * c - l * s) * m.k]; }
  play(T) {
    this.men = this.men.filter(m => m.until > T); const can = this.men.filter(m => m.until > T + 13 && m.t < T + 0.7), who = can.slice(0, this.room); for (const m of this.men) { m.on = who.includes(m); m.asked = m.t; } if (!who.length) return; for (const m of who) m.stay(T, M.look); this.point++; let end = this.go(T, who); for (const m of who) end = max(end, m.t); for (const m of who) m.stay(end, M.idle); this.T = end;
  }
  // The ball in the hand of m until it is let go at t (at a serve: until it is thrown up) → where and when that is. Before that a softball is in the glove, where nobody sees it.
  handed(m, how, t) { const L = HELD[how][m.f ? 'f' : 'm'], long = TAKES[how], t0 = t - MEET[how][0] * long; let a = m.has(L[0]); for (let i = 1; i < L.length; i++) { const b = m.has(L[i]); this.fly(a, t0 + L[i - 1][0] * long, b, t0 + L[i][0] * long, 0); a = b; } return [a, t0 + L[L.length - 1][0] * long]; }
  // Under the arm of m until t: they may have turned a moment ago.
  arm(m, t) { const h = m.has(HIP), w = this.now; if (!w) return this.fly(h, t - 0.05, h, t, 0); const t1 = min(t, w.t + 0.35); this.fly(w.p, w.t, h, t1, 0); if (t > t1 + 0.01) this.fly(h, t1, h, t, 0); }
  // The same on the way from [x, z], which m left at t0
  carry(m, t0, [x, z]) { if (m.t < t0 + 0.05) return; const h = m.has(HIP), a = [h[0] + x - m.x, h[1], h[2] + z - m.z]; if (this.now && m.t > t0 + 0.8) { const b = [a[0] + (h[0] - a[0]) * 0.35 / (m.t - t0), h[1], a[2] + (h[2] - a[2]) * 0.35 / (m.t - t0)]; this.fly(this.now.p, t0, b, t0 + 0.35, 0); this.fly(b, t0 + 0.35, h, m.t, 0); } else this.fly(a, t0, h, m.t, 0); }
  // m goes to a ball that lies still, picks it up and puts it under the arm.
  lift(m, b) { const d = hyp(b.x - m.x, b.z - m.z), u = max(0, d - 0.35) / (d || 1); m.to(m.x + (b.x - m.x) * u, m.z + (b.z - m.z) * u); const to = d > 0.05 ? m.toward(b.x, b.z) : m.dir, p = [b.x, SIZE[this.kind], b.z]; m.stay(max(m.t, b.t) + 1.5, M.squat, to); m.stay(m.t + 0.4, M.idle, to); this.now = { n: b.n, t: m.t - 0.95, p }; this.fly(p, m.t - 0.95, m.has(HIP), m.t - 0.3, 0); this.arm(m, m.t); this.holder = m; }
  // Two or more in a ring who play it to each other: over and over, or thrown and caught.
  ring(T, men, R, how, get, T1, times) {
    const D = (w, i) => this.dice(w, i), n = men.length, c = this.spotOf?.() ?? this.w(0, 0), soft = get === 'catch'; let h = this.holder; if (!men.includes(h)) { h = men[this.point % n]; this.gone(T); } const t0 = h.t, from = h.fresh ? null : [h.x, h.z];
    men.forEach((m, i) => { const a = i / n * TAU + roll(12, 'ring', this.id), r = R * (n === 2 ? 1 : 0.9 + 0.2 * D('r', i)); m.to(c[0] + sin(a) * r, c[1] + cos(a) * r, { v: 1.4 }); }); if (!soft) { if (from && this.now) this.carry(h, t0, from); this.arm(h, h.t + 0.01); } let t = T + 0.4; for (const m of men) t = max(t, m.t); t += 0.9; const o = men[(men.indexOf(h) + 1) % n], at = MEET[how][0] * TAKES[how]; let p = this.does(h, how, t + at, h.toward(o.x, o.z)); t += at;
    if (soft) this.handed(h, how, t); else { this.arm(h, t - 0.62); this.fly(h.has(HIP), t - 0.62, p, t); }
    for (let j = 0; j < times; j++) {
      const l = men.filter(m => m !== h && m.t < t + T1 - MEET[get][0] * TAKES[get]); if (!l.length) break; const r = l[floor(D('to', j) * l.length)], dir = r.toward(h.x, h.z); r.stay(t, soft ? M.idle : M.ready, dir); const t1 = t + T1 * (0.94 + 0.16 * D('high', j)), q = this.does(r, get, t1, dir); this.arc(p, t, q, t1 - t); for (const m of men) if (m !== h && m !== r) m.stay(max(m.t, t1 - 0.2), soft ? M.idle : M.ready, m.toward(r.x, r.z)); h = r; p = q; t = t1; if (!soft) continue;
      this.gone(t1); this.holder = r; if (j === times - 1) break; const g = men.filter(m => m !== r)[floor(D('next', j) * (n - 1))], face = r.toward(g.x, g.z), f = max(r.t, t1 + 0.5) + 0.4 + 0.9 * D('waits', j) + at; r.stay(f - at, M.idle, face); p = this.does(r, how, f, face); this.handed(r, how, f); t = f;
    }
    if (soft) { let end = t; for (const m of men) end = max(end, m.t); return end; }
    const s = this.spend([p[0] + sin(h.dir) * 1.6, SIZE[this.kind], p[2] + cos(h.dir) * 1.6], this.arc(p, t, [p[0] + sin(h.dir) * 1.6, SIZE[this.kind], p[2] + cos(h.dir) * 1.6], 0.75), [sin(h.dir), cos(h.dir)], 0.9, 0.3), f = [...men].sort((x, y) => hyp(s.x - x.x, s.z - x.z) - hyp(s.x - y.x, s.z - y.z))[0]; f.stay(max(f.t, s.t - 1), M.idle); this.lift(f, s); return f.t;
  }
}

// Volleyball: serve, dig, set, and over the net with it; with two or three they only play it to each other.
export class Volley extends Field {
  constructor(s, id, balls) { super(s, id, balls, BALL.volley); this.edge = [this.L / 2 + 3, this.W / 2 + 3]; this.closed = 1.5; this.room = 12; }
  go(T, men) {
    if (men.length < 4) return men.length === 1 ? this.alone(T, men[0]) : this.ring(T, men, 1.9 + 0.35 * men.length, 'bump', 'bump', 1.35, 9 + floor(6 * this.dice('long')));
    const held = men.includes(this.holder) ? this.holder : null, D = (w, i) => this.dice(w, i), H = this.L / 2, K = this.W / 2; if (!held) this.gone(T); const n = i => men.filter(m => m.end === i).length; for (const m of men) if (!m.end || n(m.end) > Math.ceil(men.length / 2)) m.end = n(-1) - (m.end === -1) <= n(1) - (m.end === 1) ? -1 : 1; const side = e => men.filter(m => m.end === e), look = e => this.way(-e, 0), e0 = held ? held.end : this.point % 6 < 3 ? -1 : 1, S = side(e0), a = held ?? S[floor(this.point / 6) % S.length];
    for (const e of [-1, 1]) { const l = side(e).filter(m => m !== a), k = l.length; l.forEach((m, i) => { const front = k > 3 ? i % 2 : k > 2 && i === 1, row = k > 3 ? [floor(i / 2), Math.ceil(k / 2)] : [i, k]; m.base = [e * (front ? H * 0.36 : H * 0.72), k > 2 && !front && k <= 3 ? (i ? 1 : -1) * K * 0.5 : ((row[0] + 0.5) / row[1] - 0.5) * 2 * K * 0.86]; }); } a.base = [e0 * H * 0.7, 0];
    let t = T + 0.4; const t0 = a.t, was = a.fresh ? null : [a.x, a.z]; for (const m of men) { const [u, v] = m === a ? [e0 * (H + 0.8), K * 0.35 * (D('from') - 0.5)] : m.base; m.to(...this.w(u, v), { v: 1.4, look: look(m.end) }); t = max(t, m.t); } if (was && this.now) this.carry(a, t0, was); t += 0.9 + 1.4 * D('pause'); for (const m of men) m.stay(t, m === a ? M.idle : M.ready, look(m.end)); this.arm(a, t - 0.25); let f = t + MEET.serveup[0] * TAKES.serveup, p = this.does(a, 'serveup', f, look(e0)); const [up, tu] = this.handed(a, 'serveup', f); this.fly(up, tu, p, f); let by = a, before = 'serveup', e = -e0, left = 3, end = f; const r = SIZE[this.kind];
    const back = (m, t1) => { if (m.base && m.t < t1) { m.part(...this.w(...m.base), t1, { v: 1.9, look: look(m.end) }); m.stay(t1, M.ready, look(m.end)); } }, kill = i => D('hits', i) < 0.55; let long = 1.55;
    for (let i = 0; i < 22; i++) {
      const over = left === 3, how = over ? 'bump' : left === 2 ? 'set' : kill(i) ? 'spike' : 'bump', to = over ? [e * H * (0.3 + 0.55 * D('deep', i)), K * (2 * D('wide', i) - 1) * 0.85] : left === 2 ? [e * H * (0.22 + 0.12 * D('deep', i)), K * (D('wide', i) - 0.5)] : [e * (how === 'spike' ? 1.15 : 2.0), K * (2 * D('wide', i) - 1) * 0.7], q = this.w(...to), t1 = f + long, l = look(e), men1 = side(e).filter(m => m !== by); let best = null; for (const m of men1) { const goal = [q[0], MEET[how][2] * m.k, q[1]], [X, Z] = this.stand(m, how, goal, l), start = t1 - MEET[how][0] * TAKES[how], from = max(m.t, how === 'spike' ? f - 0.5 : before === 'spike' ? f - 0.25 : f + 0.12) /* who hits it hard runs up in good time, who has to dig that sees it coming */, need = hyp(X - m.x, Z - m.z) / max(0.1, start - from); if (start > from && (!best || need < best.need)) best = { m, X, Z, start, from, need, goal }; }
      const lost = !best || best.need > 4.2 || i > 18 || i > 0 && D('lost', i) < (over ? 0.16 : 0.05); if (lost) { const g = this.w(to[0], to[1]), h = [g[0], r, g[1]]; this.arc(p, f, h, long + 0.12); if (best) best.m.part(best.X, best.Z, f + long, { v: 3, look: l }); const s = this.spend(h, f + long + 0.12, [(h[0] - p[0]) / 9, (h[2] - p[2]) / 9], 2.4, 0.5); end = f + long + 0.6; for (const m of men) back(m, m === best?.m ? m.t : min(end, f + long)); for (const m of men) if (m.end === -e && D('glad', m.id % 97) < 0.4) m.till(M[D('how', m.id % 89) < 0.5 ? 'cheer' : 'clap'], m.t + TAKES.cheer); const F = side(e).sort((x, y) => hyp(s.x - x.x, s.z - x.z) - hyp(s.x - y.x, s.z - y.z))[0]; F.stay(max(F.t, s.t - 1.2), M.idle); this.lift(F, s); end = max(end, F.t); break; }
      const m = best.m; for (const o of men) if (o !== m && o !== by) back(o, best.start); m.to(best.X, best.Z, { by: best.start, v: 1.6, look: l }); m.stay(best.start, M.ready, l); m.till(M[how], t1 + (1 - MEET[how][0]) * TAKES[how], m.x, m.z, l); const g = m.has(MEET[how]); this.arc(p, f, g, long); by = m; before = how; p = g; f = t1; left--; long = how === 'spike' ? 0.62 : left === 0 ? 1.5 : left === 1 ? (kill(i + 1) ? 1.5 : 1.25) : 1.35; if (left === 0) { left = 3; e = -e; }
    } return end;
  }
  alone(T, m) { const e = this.uv(m.x, m.z)[0] > 0 ? 1 : -1, t0 = m.t, was = m.fresh ? null : [m.x, m.z], l = this.way(-e, 0); if (this.holder !== m) this.gone(T); m.to(...this.w(e * (this.L / 2 + 0.6), 0)); if (was && this.now) this.carry(m, t0, was); const t = max(T, m.t) + 1.2 + 2 * this.dice('pause'), f = t + MEET.serveup[0] * TAKES.serveup; m.stay(t, M.idle, l); this.arm(m, t - 0.25); const p = this.does(m, 'serveup', f, l), b = this.w(-e * this.L * (0.2 + 0.25 * this.dice('deep')), (this.dice('wide') - 0.5) * this.W * 0.8), [up, tu] = this.handed(m, 'serveup', f); this.fly(up, tu, p, f); const s = this.spend([b[0], SIZE[this.kind], b[1]], this.arc(p, f, [b[0], SIZE[this.kind], b[1]], 1.45), [-e * this.c, -e * this.s], 2.4, 0.6); m.stay(s.t - 1.5, M.look, l); this.lift(m, s); return m.t; }
}

// Softball on a field that is free: with a few a game of catch, with more somebody bats, somebody pitches and the others chase what is hit.
export class Diamond extends Field {
  constructor(s, id, balls) { super(s, id, balls, BALL.softball); this.edge = [s[4] * 4, s[4] * 3]; this.room = 14; this.far = s[4] * 0.62; /* home to the pitcher */ this.deep = max(18, (s[5] > 9 ? s[5] : s[4] * 2.6) - 3); /* the ball stays in the field */ }
  spotOf() { return this.w(this.L * 1.5, 0); } // where one throws a ball to each other: behind the bases
  go(T, men) {
    if (men.length < 4) return men.length === 1 ? this.still(T, men[0]) : this.ring(T, men, 7.5, 'throw', 'catch', 1.0, 6);
    const D = (w, i) => this.dice(w, i), n = men.length, q = floor(this.point / 7) % n, at = i => men[(q + i) % n], b = at(0), a = at(1), c = n > 5 ? at(2) : null, F = men.filter(m => m !== b && m !== a && m !== c), W = n > 9 ? F.splice(-2) : [], L = this.L, l = this.way(1, 0), h = this.way(-1, 0), places = [[L * 0.78, 0.62 * L], [L * 0.78, -0.62 * L], [L * 1.75, 0], [L * 1.55, L * 0.95], [L * 1.55, -L * 0.95], [L * 1.18, L * 0.26], [L * 0.62, -L * 0.5], [L * 0.62, L * 0.5]];
    const side = this.way(0, -1) /* the batter looks over the plate */, z0 = this.w(0.15, 0), plate = [z0[0], MEET.bat[2] * b.k, z0[1]]; b.to(...this.stand(b, 'bat', plate, side)); if (this.holder !== a) { this.gone(T); this.holder = a; } a.to(...this.w(this.far, 0)); c?.to(...this.w(-1.7, 0)); W.forEach((m, i) => m.to(...this.w(-1.5 - i * 0.8, -6 - i * 1.1))); F.forEach((m, i) => { m.base = places[i % places.length]; m.to(...this.w(...m.base), { v: 1.5 }); }); let t = T + 0.4; for (const m of [b, a, c]) if (m) t = max(t, m.t); t += 0.8 + 1.6 * D('pause'); b.stay(t, M.batwait, side); c?.stay(t, M.crouch, l); for (const m of W) m.stay(t, M.look, this.way(0.6, 0.8)); for (const m of F) m.stay(max(m.t, t), M.fielding, h);
    let f = t + MEET.pitch[0] * TAKES.pitch, p = this.does(a, 'pitch', f, h); this.handed(a, 'pitch', f); const fly = this.far / 11.5, tb = f + fly, r = SIZE[this.kind], swing = D('swings') < 0.86, hits = swing && D('hits') < 0.8; if (swing) { b.stay(tb - MEET.bat[0] * TAKES.bat, M.batwait, side); b.till(M.bat, tb + (1 - MEET.bat[0]) * TAKES.bat, b.x, b.z, side); }
    this.arc(p, f, plate, fly); let end = tb + 0.8;
    if (!hits) { const g = this.w(-1.35, 0), C = c ?? b; if (c) { c.stay(tb + 1.0, M.crouch, l); const u0 = c.has(MEET.crouch); this.fly(plate, tb, u0, tb + 0.12); this.gone(tb + 0.12); const t2 = c.t + MEET.throw[0] * TAKES.throw, o = this.does(c, 'throw', t2, l); this.handed(c, 'throw', t2); const u = this.does(a, 'catch', t2 + 0.95, h); this.arc(o, t2, u, 0.95); this.gone(t2 + 0.95); end = a.t; } else { this.fly(plate, tb, [g[0], r, g[1]], tb + 0.16); const s = this.spend([g[0], r, g[1]], tb + 0.16, [-this.c, -this.s], 2.4, 0.3); C.stay(s.t, M.idle); this.take(C, s); this.holder = null; end = C.t; } for (const m of F) m.stay(max(m.t, end - 0.5), M.fielding, h); return end; }
    const dir = (D('where') - 0.5) * 1.35, far = min(this.deep, L * (0.55 + 1.5 * D('far') ** 1.3)), high = D('high'), land = this.w(cos(dir) * far, sin(dir) * far), air = clamp(0.5 + far / 26 + high * 1.7, 0.6, 3.6), goal = [land[0], r, land[1]]; let best = null; for (const m of [...F, a]) { const d = hyp(land[0] - m.x, land[1] - m.z), tm = max(m.t, tb + 0.25) + d / 5.2; if (!best || tm < best.tm) best = { m, tm, d }; } const m = best.m, caught = best.tm + 0.5 < tb + air && D('drops') < 0.8; for (const o of [...F, a, c, ...W]) if (o && o !== m) o.stay(max(o.t, tb + 0.4), o === c ? M.crouch : M.look, o.toward(land[0], land[1]));
    if (caught) { const t2 = tb + air - 0.02, face = m.toward(plate[0], plate[2]), [X, Z] = this.stand(m, 'catch', [land[0], 1.35, land[1]], face); m.stay(max(m.t, tb + 0.25), M.idle); m.to(X, Z, { by: t2 - MEET.catch[0] * TAKES.catch, v: 2.2, most: 6 }); const g = this.does(m, 'catch', t2, face); this.arc(plate, tb, g, t2 - tb); this.gone(t2); for (const o of W) o.till(M[D('glad', o.id % 97) < 0.5 ? 'clap' : 'cheer'], o.t + TAKES.cheer); }
    else { const dx = (land[0] - plate[0]) / far, dz = (land[1] - plate[2]) / far; this.arc(plate, tb, goal, air); const s = this.spend(goal, tb + air, [dx, dz], 4.5, 0.5 + high); const reach = s.t - 0.6; m.stay(max(m.t, tb + 0.25), M.idle); const f0 = this.stand(m, 'field', [s.x, r, s.z], m.toward(s.x, s.z)); m.to(f0[0], f0[1], { by: reach, v: 2.4, most: 5.6 }); const t2 = max(m.t, s.t) + MEET.field[0] * TAKES.field, g = this.does(m, 'field', t2, m.toward(s.x, s.z)); this.fly([s.x, r, s.z], s.t, g, t2, 0); this.gone(t2); for (const o of W) o.till(M.cheer, o.t + TAKES.cheer); }
    if (m !== a) { const d = hyp(a.x - m.x, a.z - m.z); if (d > 34) { const u = (d - 30) / d; m.to(m.x + (a.x - m.x) * u, m.z + (a.z - m.z) * u, { v: 3 }); } const face = m.toward(a.x, a.z); m.stay(m.t + 0.4, M.idle, face); a.stay(m.t, M.fielding, a.toward(m.x, m.z)); const t2 = m.t + MEET.throw[0] * TAKES.throw, o = this.does(m, 'throw', t2, face), T3 = max(0.7, hyp(a.x - m.x, a.z - m.z) / 19); this.handed(m, 'throw', t2); const u = this.does(a, 'catch', t2 + T3, a.toward(m.x, m.z)); this.arc(o, t2, u, T3); this.gone(t2 + T3); }
    end = max(end, a.t, m.t); return end;
  }
  still(T, m) { const [x, z] = this.w(-3, 3); m.to(x, z); m.stay(max(m.t, T) + 6 + 6 * this.dice('long'), this.dice('does') < 0.4 ? M.stretchleg : M.look, m.toward(this.x, this.z)); return m.t; }
}

// Bowls, bocce, pétanque: one ball after the other towards the small one, then everybody walks over to see whose lies best.
export class Green extends Field {
  constructor(s, id, balls) { super(s, id, balls, s[0] === 'bowls' ? BALL.bowl : BALL.bocce); this.closed = 0.3; this.room = s[0] === 'bowls' ? 8 : 4; this.end = -1; }
  clear() { super.clear(); this.balled = null; }
  go(T, men) {
    const D = (w, i) => this.dice(w, i), H = this.L / 2 - 1, n = men.length, e = this.end, far = min(this.L - 3, this.sport === 'bowls' ? 27 : 13), lane = this.sport === 'bowls' ? (roll(12, 'lane', this.id, floor(this.point / 2)) - 0.5) * (this.W - 6) : 0, l = this.way(-e, 0), from = this.w(e * H, lane), jack = [e * H - e * far, lane + (D('jack') - 0.5) * 0.6]; let t = T + 0.4; men.forEach((m, i) => { m.to(...this.w(e * (H + 0.2) + e * 0.5 * (i % 2), lane + (i + 0.8) * 0.85 * (i % 2 ? -1 : 1)), { v: 1.2 }); m.stay(m.t + 0.2, M.look, l); }); const each = n < 3 ? 2 : 1, all = min(7, n * each), lies = []; this.ball = 0;
    for (let i = 0; i < all; i++) { const m = men[i % n], was = [m.x, m.z]; m.to(...from, { v: 1.2, look: l }); t = max(m.t, t) + 0.6 + 0.8 * D('aims', i); this.ball = i; this.now = null; const f = t + MEET.bowl[0] * TAKES.bowl, p = this.does(m, 'bowl', f, l), u = jack[0] + (D('long', i) - 0.55) * 1.9, v = clamp(jack[1] + (D('wide', i) - 0.5) * 1.6, 0.3 - this.W / 2, this.W / 2 - 0.3), [X, Z] = this.w(u, v), r = SIZE[this.kind]; /* until then the movement shows it in the hand */ let a = [p[0], r, p[2]], t0 = f + 0.05; this.fly(p, f, a, t0); const d = hyp(X - a[0], Z - a[2]), v0 = 4.6, T1 = 2 * d / v0; for (let j = 0; j < 7; j++) { const w = (j + 1) / 7, s = 2 * w - w * w, bend = sin(w * PI) * (this.sport === 'bowls' ? 0.5 : 0.05), q = [p[0] + (X - p[0]) * s + this.s * bend, r, p[2] + (Z - p[2]) * s - this.c * bend]; this.fly(a, t0, q, t0 + T1 / 7, 0); a = q; t0 += T1 / 7; } this.fly(a, t0, a, t0 + 200, 2); lies.push({ x: a[0], z: a[2], n: i, t: t0 }); m.stay(m.t + 0.8, M.look, l); m.to(...was, { v: 1.2, look: l }); m.stay(m.t + 0.2, M.look, l); t = max(t + TAKES.bowl, t0 - T1 * 0.35); for (const o of men) if (o !== m) o.stay(max(o.t, t), o.id % 3 ? M.look : M.idle, l); }
    this.now = null; for (const q of lies) t = max(t, q.t); men.forEach((m, i) => { m.stay(max(m.t, t - 2 + 0.4 * i), M.look, l); m.to(...this.w(jack[0] + 0.9 * (i % 2 ? 1 : -1), clamp(jack[1] + (i - (n - 1) / 2) * 0.8, -this.W / 2 - 0.4, this.W / 2 + 0.4)), { v: 1.25 }); m.stay(m.t + 2 + 3 * D('talks', i), i % 2 ? M.chat : D('claps', i) < 0.3 ? M.clap : M.look, m.toward(...this.w(...jack))); }); lies.forEach((q, i) => this.take(men[i % n], q)); this.end = -e; let end = 0; for (const m of men) end = max(end, m.t); return end;
  }
}

const KIND = { skate: Skatepark, bike: null, roll: Rink, fit: Corner, volley: Volley, ball: Diamond, bowls: Green, bocce: Green, petanque: Green };
export function spots(list, balls) { const o = []; (list ?? []).forEach((s, i) => { const K = s[0] === 'roll' && M.rollskate === undefined ? null : KIND[s[0]]; if (K) o.push(new K(s, i, balls)); }); void HIT; void LONG; void Man; void sqrt; void G; return o; }
