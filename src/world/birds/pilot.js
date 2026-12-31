// Flies a bird along a way. Everything here is a function of the time asked for: the same moment always gives the same state, in whatever order moments are asked for. Plain arithmetic, no three.js.
//   const way = track([{ t: 0, at: [x, y, z] }, …])      a smooth way through points in space and time; [t, x, y, z] will do as well
//   const way = ring({ at: [x, y, z], radius, seconds, rise })   round and round a place
//   const fly = pilot(way, { seed, kind, leave, land });  a.set(fly(t))
//     leave: { time, at, ahead, along, perch }   it sits there until then; at `time` the feet let go. at: top of the bark (or a function of the time, if the twig sways), along: which way the twig runs, perch: half its thickness
//     land:  { time, at, ahead, along, perch, acts, lead }   the feet close at `time`, afterwards it sits. acts: [[58.7, 'shake'], …]: what it does then and when. lead: 0.17: the right wing shuts so many seconds before the left one (below 0: after it), for a lens near its left side
//     beats: [[time, how many], …]   for birds that sail and beat their wings only now and then (`glides` in kinds.js): when they do; or a function of the time that gives those near it. Without it they choose for themselves
// t is the bird's own time. A film that runs its city five times as fast lets the bird's clock run slower, and the bird then covers hundreds of metres in one of its seconds. So nothing but its place follows from the speed: whatever is faster than TOP counts as TOP, and it leans by how fast the way turns, not by the forces such a turn would have.
import { KINDS, kindOf } from './kinds.js';
import { clamp, mix, rigOf, rot, facing, slerp, smooth } from './rig.js';
import { GRIP, LAST, LIFT, chance, flaps, offset } from './moves.js';

const { sin, cos, tanh, atan, atan2, hypot, floor, max, min, abs, PI } = Math, D = PI / 180, G = 9.81;
export const TOP = 18, LEAN = 55, SLOPE = 35; // metres a second; degrees

// ---- ways. A curve through all points whose bend has no jumps, so that nothing the bird does has any.
export function track(points) {
  const n = points.length, T = new Float64Array(n), Y = [0, 1, 2].map(() => new Float64Array(n)), M = [0, 1, 2].map(() => new Float64Array(n)); points.forEach((p, i) => { const list = Array.isArray(p) /* a list has an `at` of its own */, a = list ? [p[1], p[2], p[3]] : p.at; T[i] = list ? p[0] : p.t; for (let c = 0; c < 3; c++) Y[c][i] = a[c]; });
  for (let i = 1; i < n; i++) if (!(T[i] > T[i - 1])) throw new Error(`birds: the times of a track must grow, point ${i} has ${T[i]} after ${T[i - 1]}`);
  if (n > 2) { const u = new Float64Array(n); for (let c = 0; c < 3; c++) { const m = M[c], y = Y[c]; u[0] = m[0] = 0; for (let i = 1; i < n - 1; i++) { const h = T[i] - T[i - 1], k = T[i + 1] - T[i], s = h / (h + k), p = s * m[i - 1] + 2; m[i] = (s - 1) / p; u[i] = (6 * ((y[i + 1] - y[i]) / k - (y[i] - y[i - 1]) / h) / (h + k) - s * u[i - 1]) / p; } m[n - 1] = 0; for (let i = n - 2; i >= 0; i--) m[i] = m[i] * m[i + 1] + u[i]; } }
  const way = t => { if (n === 1) return [Y[0][0], Y[1][0], Y[2][0]]; if (t <= T[0] || t >= T[n - 1]) { const e = t <= T[0] ? 0 : n - 1, i = e ? n - 2 : 0, h = T[i + 1] - T[i]; return [0, 1, 2].map(c => Y[c][e] + (t - T[e]) * ((Y[c][i + 1] - Y[c][i]) / h + (e ? 1 : -1) * h * (M[c][e] / 3 + M[c][e ? i : i + 1] / 6))); } /* before and after its points the way goes straight on */ let a = 0, b = n - 1; while (b - a > 1) { const m = a + b >> 1; if (T[m] <= t) a = m; else b = m; } const h = T[b] - T[a], p = (T[b] - t) / h, q = 1 - p; return [0, 1, 2].map(c => p * Y[c][a] + q * Y[c][b] + ((p * p * p - p) * M[c][a] + (q * q * q - q) * M[c][b]) * h * h / 6); };
  way.from = T[0]; way.to = T[n - 1]; return way;
}
export const ring = ({ at, radius = 40, seconds = 24, rise = 0, start = 0 }) => t => { const a = (t / seconds + start) * 2 * PI; return [at[0] + cos(a) * radius, at[1] + rise * sin(a * 0.5 + 1), at[2] + sin(a) * radius]; };

// ---- how it lies in the air at a moment of a way: → { p, ahead, up, speed, turn, slope, push }
const STEP = 0.09, SOFT = [1, 3, 5, 6, 5, 3, 1], SUM = 24, near = Array.from({ length: 11 }, () => [0, 0, 0]);
export function course(way, t, o = {}) {
  for (let i = 0; i < 11; i++) near[i] = way(t + (i - 5) * STEP); // the way a little before and after
  let vx = 0, vy = 0, vz = 0, turn = 0, w0 = 0, w1 = 0; const v = [], leg = (i, j) => [near[j][0] - near[i][0], near[j][1] - near[i][1], near[j][2] - near[i][2]];
  for (let i = 0; i < 9; i++) v.push(leg(i, i + 2)); for (let i = 0; i < 7; i++) { const a = v[i], b = v[i + 2], s = SOFT[i] / SUM; vx += v[i + 1][0] * s; vy += v[i + 1][1] * s; vz += v[i + 1][2] * s; const l = hypot(a[0], a[2]) * hypot(b[0], b[2]); if (l > 1e-9) turn += s * atan2(a[2] * b[0] - a[0] * b[2], a[0] * b[0] + a[2] * b[2]); w0 += s * hypot(...a); w1 += s * hypot(...b); }
  vx /= 2 * STEP; vy /= 2 * STEP; vz /= 2 * STEP; turn /= 2 * STEP; const flat = hypot(vx, vz), raw = hypot(flat, vy), speed = min(raw, TOP), slope = atan2(vy, flat || 1e-6), s = SLOPE * D * tanh(slope / (SLOPE * D)), hx = flat > 1e-6 ? vx / flat : 0, hz = flat > 1e-6 ? vz / flat : 1;
  o.p = near[5]; o.speed = speed; o.raw = raw; o.turn = turn; o.slope = slope; o.push = clamp((w1 - w0) / (w1 + w0 + 1e-6) * 2 / (2 * STEP) * speed, -12, 12); // how it speeds up, as seen by a bird of ordinary speed
  const lean = LEAN * D * tanh(atan(speed * turn / G) / (LEAN * D)), c = cos(s), y = sin(s), ahead = o.ahead = [hx * c, y, hz * c], left = [hz, 0, -hx], up = [ahead[1] * left[2] - ahead[2] * left[1], ahead[2] * left[0] - ahead[0] * left[2], ahead[0] * left[1] - ahead[1] * left[0]]; o.up = [0, 1, 2].map(k => up[k] * cos(lean) + left[k] * sin(lean)); o.lean = lean; return o;
}

const UP = [0, 1, 0], unit = v => { const n = 1 / (hypot(v[0], v[1], v[2]) || 1); return [v[0] * n, v[1] * n, v[2] * n]; }, there = (s, t) => typeof s.at === 'function' ? s.at(t) : s.at, level = v => unit([v[0], 0, v[2]]);
// A turn from one attitude to another
const qa = [0, 0, 0, 1], qb = [0, 0, 0, 1], between = (a, ua, b, ub, k) => { if (k <= 0) return [a, ua]; if (k >= 1) return [b, ub]; facing(qa, a, ua); facing(qb, b, ub); slerp(qa, qa, qb, k); const x = rot([], qa, 0, 0, 1), y = rot([], qa, 0, 1, 0); return [[x[0], x[1], x[2]], [y[0], y[1], y[2]]]; };
const place = (p, ahead, up, v, k = 1) => { facing(qa, ahead, up); const r = rot([], qa, v[0], v[1], v[2]); return [p[0] + r[0] * k, p[1] + r[1] * k, p[2] + r[2] * k]; };

const less = (a, b, k) => [a[0] - b[0] * k, a[1] - b[1] * k, a[2] - b[2] * k], frac = x => x - floor(x + 0.5), LEAD = 1.6, FREE = 1.2; // a landing begins so many seconds before, a leap bends into the way within so many

export function pilot(way, { seed = 1, kind = 'parrot', leave, land, beats, calm = 0 } = {}) {
  const k = kindOf(kind), K = KINDS[k], R = rigOf(k), c = i => chance(seed, 91, i), f = K.beat * (0.95 + 0.10 * c(1)), f0 = c(2) * 40, C = {}, HOP = LAST.launch, SET = LAST.land;
  if (leave) leave = { ...leave, start: leave.time - LIFT * HOP, end: leave.time + (1 - LIFT) * HOP, h: level(leave.ahead ?? [0, 0, 1]) }; if (land) land = { ...land, start: land.time - GRIP * SET, end: land.time + (1 - GRIP) * SET, h: level(land.ahead ?? [0, 0, 1]) };
  // Beats: a steady count with a little wandering. After a leap and before a landing it is drawn to where those moves begin or end.
  const wild = t => f * t + f0 + 0.22 * sin(t * 0.9 + c(3) * 9) + 0.10 * sin(t * 2.3 + c(4) * 9), late = leave ? frac(flaps(1) - wild(leave.end)) : 0, soon = land ? frac(-wild(land.start)) : 0, phase = t => wild(t) + (leave ? late * (1 - smooth(leave.end, leave.end + 1.3, t)) : 0) + (land ? soon * smooth(land.start - 1.4, land.start - 0.05, t) : 0);
  // Small birds with fast wings beat all the time and rest for a moment now and then, most of all on the way down.
  const rest = t => { const L = 1.7, i = floor(t / L); let r = 0; for (let j = i - 1; j <= i; j++) if (chance(j, seed, 92) < (K.rests ?? 0.34)) { const at = (j + 0.3 + 0.7 * chance(j, seed, 93)) * L, d = 0.35 + 0.5 * chance(j, seed, 94); r = max(r, smooth(at - 0.16, at, t) * smooth(at + d + 0.16, at + d, t)); } return r; };
  // Large birds sail and beat their wings a few times now and then. They begin with the wings on their way up, from where they are held in a glide (BEGIN), and end there. -> [how much of the glide is left, phase]
  const BEGIN = 0.77, L = K.glides, when = w => { let t = (w - f0) / f; for (let i = 0; i < 4; i++) t -= (wild(t) - w) / f; return t; }, run = (t, start, n) => smooth(start - 0.09, start + 0.10, t) * smooth(start + n / f + 0.16, start + n / f - 0.06, t);
  const sails = t => { if (beats) { let on = 0, s = 0; for (const [start, n] of typeof beats === 'function' ? beats(t) : beats) { const k = run(t, start, n); if (k > on) { on = k; s = start; } } return [1 - on, BEGIN + f * (t - s)]; } const i = floor(t / L.every); let on = 0; for (let j = i - 1; j <= i + 1; j++) { const n = L.beats[0] + floor(chance(j, seed, 96) * 0.999 * (L.beats[1] - L.beats[0] + 1)), start = when(Math.round(wild((j + 0.15 + 0.7 * chance(j, seed, 95)) * L.every) - BEGIN) + BEGIN); on = max(on, run(t, start, n)); } return [1 - on, wild(t)]; };
  const air = t => {
    const o = course(way, t, C), climb = sin(o.slope) * o.speed, need = clamp(climb * 0.16 + o.push * 0.13, -1, 1.2), down = smooth(-0.8, -3.0, climb) * smooth(0.6, 0.1, need), busy = min(leave ? smooth(leave.end + 0.2, leave.end + 0.8, t) : 1, land ? smooth(land.start - 0.9, land.start - 1.5, t) : 1), slow = smooth(8, 4, o.speed), [held, turns] = L ? sails(t) : [0, 0], still = L ? busy * held * (beats ? 1 : smooth(0.60, 0.25, need)) * (1 - slow) : busy * max(rest(t) * smooth(0.22, 0.02, need), down * (0.55 + 0.45 * rest(t * 0.7 + 3))) * (1 - slow);
    const hang = L ? 0 : smooth(4.4, 1.6, o.raw) * (leave ? smooth(leave.end - 0.12, leave.end + 0.35, t) : 1);
    return { at: o.p, ahead: o.ahead, up: o.up, hang, move: 'fly', beat: beats ? turns : phase(t), power: clamp(0.42 + 0.55 * max(0, need) + 0.10 * abs(o.lean) + 0.3 * slow, 0, 1), from: 'glide', was: t / LAST.glide + f0, blend: still, spread: clamp(0.03 + 0.5 * slow + 0.25 * smooth(0, -6, o.push) * smooth(TOP, 0.7 * TOP, o.raw) /* who is still faster than any bird does not brake, only the film's clock does */, 0, 1), turn: clamp(o.turn * 0.12, -0.35, 0.35), t, seed, calm };
  };
  const beatOf = t => (t + c(5) * 50) / LAST.sit, sits = (s, t, extra) => ({ at: there(s, t), ahead: s.h, up: UP, move: 'sit', beat: beatOf(t), perch: s.perch, along: s.along, t, seed, calm, ...extra });
  // Where the middle of the body is and how it moves when the feet let go and when they close; the way is bent to meet both
  const meet = (s, move, u, T, dir) => { const e = 1e-3, a = offset(R, move, u, seed), b = offset(R, move, u + dir * e, seed), p = place(there(s, T), s.h, UP, a), v = place([0, 0, 0], s.h, UP, a.map((x, i) => (b[i] - x) / (dir * e * LAST[move]))), w = way(T), w1 = way(T + 0.01), w0 = way(T - 0.01); return { p: p.map((x, i) => x - w[i]), v: v.map((x, i) => x - clamp((w1[i] - w0[i]) / 0.02, -TOP, TOP)) }; }, off = leave && meet(leave, 'launch', LIFT, leave.time, -1), on = land && meet(land, 'land', GRIP, land.time, 1);
  const bent = (m, dt, w) => m.p.map((x, i) => (x + m.v[i] * dt) * w);
  return t => {
    if (leave && t < leave.start) return sits(leave, t);
    if (land && t >= land.end) {
      let act = null; for (const a of land.acts ?? []) if (t >= a[0]) act = a; const s = sits(land, t), soft = 0.4; if (act && act[1] !== 'sit' && t >= land.end + soft /* first it has to have come to rest */) { const [at, move, times = 1] = act, t0 = max(at, land.end + soft), L = LAST[move] ?? 1, x = (t - t0) / L; if (x < times) return { ...s, move, beat: x, from: 'sit', was: s.beat, blend: clamp(1 - (t - t0) / 0.22, 0, 1) }; const y = (t - t0 - times * L) / 0.22; if (y < 1) return { ...s, from: move, was: times - 1e-6, blend: 1 - y }; }
      return t < land.end + soft ? { ...s, from: 'land', was: 1, blend: 1 - (t - land.end) / soft } : s;
    }
    const s = air(t); let shift = null;
    if (leave && t < leave.time + FREE) { // away from the twig: until the feet let go the body moves over them, then by and by on its way
      const u = (t - leave.start) / HOP, w = 1 - smooth(leave.time, leave.time + FREE, t); shift = u >= LIFT || t > leave.time ? bent(off, max(0, t - leave.time), w) : null; // the very moment itself belongs to the air
      if (u < 1) { const [ahead, up] = between(leave.h, UP, s.ahead, s.up, smooth(LIFT, 1, u)), at = u < LIFT ? there(leave, t) : place(s.at.map((v, i) => v + shift[i]), ahead, up, less(offset(R, 'launch', u, seed), offset(R, 'fly', flaps(u), seed), smooth(LIFT, 1, u)), -1); return { at, ahead: u < LIFT ? leave.h : ahead, up: u < LIFT ? UP : up, move: 'launch', beat: u, from: 'sit', was: beatOf(t), blend: clamp(1 - u / 0.30, 0, 1), spread: s.spread * smooth(0.45, 1, u), turn: s.turn * smooth(0.5, 1, u), perch: leave.perch, along: leave.along, t, seed, calm }; }
      s.power = mix(1, s.power, smooth(leave.end, leave.time + FREE, t));
    }
    if (land && t > land.time - LEAD) { // on to the twig: it bends its way to the place, brakes, reaches out, closes its feet and swings forward over them
      const w = smooth(land.time - LEAD, land.time, t), u = (t - land.start) / SET, [ahead, up] = between(s.ahead, s.up, land.h, UP, smooth(land.time - 0.9, land.time - 0.04, t)), more = bent(on, t - land.time, w), mid = s.at.map((v, i) => v + more[i]);
      if (u > 0) return { at: u >= GRIP ? there(land, t) : place(mid, ahead, up, less(offset(R, 'land', u, seed), offset(R, 'brake', u * SET / LAST.brake, seed, 0.8), 1 - smooth(0, GRIP, u)), -1), ahead: u >= GRIP ? land.h : ahead, up: u >= GRIP ? UP : up, move: 'land', beat: u, perch: land.perch, along: land.along, t, seed, calm, lead: land.lead };
      const b = smooth(land.start - 0.62, land.start - 0.02, t); s.at = mid; s.ahead = ahead; s.up = up; s.turn *= 1 - b; if (b > 0) { s.hang *= 1 - b; s.move = 'brake'; s.from = 'fly'; s.was = s.beat; s.blend = 1 - b; s.power = mix(s.power, 0.8, b); }
    }
    if (shift) s.at = s.at.map((v, i) => v + shift[i]); return s;
  };
}
