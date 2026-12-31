// The rows for one movement of one body. Shared by the helper and the page, which can also finish the table for a still.
// Only complete movements leave here. Each row has one half-float matrix per bone, plus the things carried in that frame.
import { DataUtils } from 'three';
import { B, COUNT } from '../assets/folk/rig.js';
import { Build, I, Q as TURN, ROW, T as JOINT, rot } from '../assets/folk/pose.js';
import { grip, lin } from '../assets/folk/act/grips.js';
import { Body, palm, ready as held } from '../assets/folk/act/solve.js';
import { Route, Walker, rnd } from '../assets/folk/walk.js';
import { DOING, Reel } from '../assets/folk/reel.js';
import { setOff } from '../assets/folk/act/gait.js';
import { POSES, halting, mount } from '../assets/folk/poses.js';
import { CYCLES } from '../assets/vehicles/cycle.facts.js'; import { HELD } from '../assets/cablecar/places.js'; // the pole is where a cable car has one: ahead of the right hand
import { MOVES, M, SEAT, down, seated } from './styles.js';
import { noted } from './dishes.js';

// For each movement: how many pictures of it, over how many seconds (0: one round of two steps), and the clip of the crowd that shows it.
const FRAMES = [16, 8, 12, 8, 6, 8, 8, 8, 6, 4, 5, 4, 5, 8, 5, 4, 5, 5, 5, 4, 7, 4, 5, 8, 5, 12, 12, 12, 5, 8, 2, 12, 8, 8, 9, 6, 2, 8, 11, 11, 13, 6, 10, 6, 8,
  8, 24, 14, 8, 8, 8, 12, 8, 6, 24, 8, 10, 5, 5, 19, 18, 15, 9, 13, 4, 10, 9, 13, 14, 13, 11, 12, 11, 6, 5, 2, 2, 2], LAST = [0, 11, 9, 9, 10, 7, 9, 8, 9, 9, 10, 9, 11, 9, 9, 10, 8, 9, 10, 9, 11, 8, 9, 9, 11, 9.5, 11, 0, 11, 0, 1.4, 0, 0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0, ...Array(MOVES.length - 48).fill(0), 2.6, 2.6, 2.6], CLIP = [null, 'look', 'talk', 'listen', 'phone', 'photo', 'call', 'drink', 'idle', 'sit', 'sitphone', 'rest', 'watch', 'sittalk', 'sitlisten', 'read', 'nod', 'hold', 'grass', 'legs', 'picnic', 'squat', 'kneel', POSES.drive.made ? 'drive' : 'type', 'watch', 'eat', 'coffee', 'cycle', 'halt', ...MOVES.slice(M.swing).map(n => n === 'fielding' ? 'ready' : n)];
// The table of poses: a row for each picture of each body. A texture can be no higher than 16384 rows, so there are two columns side by side: what is done at courts and in parks stands in the second. A row's number says which: from SECOND on.
// In a stroke or a throw the arm goes round in a fraction of the time: there the pictures stand closer together. [from, to, which part of them lies in between]; SHARE: when each picture is taken, 0 … 1.
const QUICK = { bat: [0.34, 0.57, 0.66], pitch: [0.38, 0.68, 0.62], throw: [0.42, 0.66, 0.52], serveup: [0.40, 0.66, 0.5], spike: [0.24, 0.52, 0.6] }, SHARE = MOVES.map((n, m) => { const q = QUICK[n]; if (!q) return null; const N = FRAMES[m] - 1, [a, b, s] = q, k = (1 - s) / (a + 1 - b), p0 = a * k; return Float32Array.from({ length: N + 1 }, (_, i) => { const p = i / N; return i === N ? 1 : p < p0 ? p / k : p < p0 + s ? a + (p - p0) / s * (b - a) : b + (p - p0 - s) / k; }); });
const SECOND = 16384, FILLED = [0, 0], FIRST = FRAMES.map((n, m) => { const c = m > M.kick && m !== M.stone ? 1 : 0, o = FILLED[c] + c * SECOND; FILLED[c] += n; return o; }), PER = Math.max(...FILLED);
// Which picture is shown at a moment. 0: by the clock, there and back. 1: by the way that is covered, round and round, so many metres a round for somebody 1.75 m tall (0: measured, this.gait). 2: once through over the whole piece. 3: with the swing. 4: round and round, so many times a second.
const HOW = new Uint8Array(MOVES.length), ROUND = new Float32Array(MOVES.length); for (const [n, h, r = 0] of [['walk', 1], ['run', 1], ['crawl', 1, 0.86], ['climb', 1, 0.72], ['shuffle', 1, 0.9], ['hop', 2], ['forehand', 2], ['backhand', 2], ['service', 2], ['shoot', 2], ['pass', 2], ['kick', 2], ['swing', 3], ['pushswing', 3], ['dribble', 2],
  ['board', 4, 0.25], ['boardpush', 2], ['ollie', 2], ['pullup', 4, 1 / 2.4], ['pushup', 4, 1 / 1.7], ['squats', 4, 0.5], ['lunge', 4, 1 / 2.8], ['situp', 4, 1 / 2.6], ['stretchleg', 4, 1 / 12], ['taichi', 4, 1 / 20], ['guitar', 4, 1 / 4], ['rollskate', 1, 5], ['ready', 4, 1 / 3.2], ['fielding', 4, 1 / 3.2], ['batwait', 4, 1 / 2.8], ['bat', 2], ['pitch', 2], ['throw', 2], ['catch', 2], ['field', 2], ['crouch', 4, 0.25], ['bump', 2], ['set', 2], ['spike', 2], ['serveup', 2], ['bowl', 2], ['toss', 2], ['frisbee', 2], ['cheer', 2], ['clap', 4, 1 / 0.36]]) { HOW[M[n]] = h; ROUND[M[n]] = r; }
// In a car: the floor is higher and everybody leans back. Until the crowd has a pose for the wheel both hands lie where its rim is, as on a keyboard.
const LEAN = 0.19, FOOT = 0.3, ON = { [M.drive]: POSES.drive.made ? { wheel: [0.38, 0.53, 0.365] } : { table: 0.58, reach: 0.53, laid: true, back: 0.24 }, [M.aboard]: { posture: 'lap', back: 0.24 }, [M.eat]: { table: 0.735, reach: 0.38, back: 0.24 }, [M.coffee]: { table: 0.735, reach: 0.38, back: 0.24 } };
const HOLDS = new Set([M.phone, M.photo, M.call, M.drink, M.sitphone]), KIT = ['phone', 'camera', 'cup', 'racket', 'glove', 'bat', 'skateboard', 'guitar', 'skates', 'gloveball', 'bowlball', 'frisbee'];
const BIT = { racket: 1, glove: 2, bat: 1, skateboard: 4, guitar: 1, skates: 4 }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export { FIRST, FRAMES, HOW, KIT, LAST, LEAN, PER, ROUND, SECOND, SHARE };

// How the prop is held relative to the hand. The page applies this to other movements too.
function fixed(S, hand, prop, W, bit) {
  const H = hand * 12, P = prop * 12, k = 1 / (S[H] ** 2 + S[H + 4] ** 2 + S[H + 8] ** 2), R = [0, 1, 2].map(j => [0, 1, 2, 3].map(c => k * [0, 1, 2].reduce((s, e) => s + S[H + e * 4 + j] * (W[e][c] - (c === 3 ? S[H + e * 4 + 3] : 0)), 0)));
  return { H, P, R, bit };
}
function racket(b, S) {
  const g = held(grip(b, 1, 'hammer', 0.0165)), h = I.hand[1], V = new Float64Array(3), at = r => { rot(TURN, h * 4, r[0], r[1], r[2], V); return [V[0], V[1], V[2]]; }, unit = r => { const l = Math.hypot(...r); return r.map(x => x / l); }, Y = unit(at(g.a3)), n0 = at(lin(g.hand, [0, 0, 1])), d = n0[0] * Y[0] + n0[1] * Y[1] + n0[2] * Y[2], Z = unit(n0.map((x, i) => x - d * Y[i])), X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]], o = at(g.at3).map((x, i) => x + JOINT[h * 3 + i]); return fixed(S, B.handR, B.propR, [0, 1, 2].map(i => [X[i], Y[i], Z[i], o[i]]), 1);
}

// Yield between frames so the page can also do this in short steps when a helper is unavailable.
function* plan(C, p) { const A = C.acts; if (A && !DOING[p.clip]) while (A.ready(p, performance.now() + 1) === undefined) yield; }
// A hand brushes the opposite shoulder and drops again in less than the
// interval between pictures of somebody at rest. Catch the reach and the
// return too. Blending straight from shoulder to hip cuts through the chest.
// These are the three marks on each recording, as fractions of its length.
const BRUSH = { f: [0.32, 0.60, 0.68], m: [0.28, 0.66, 0.72] };
const RIGHT = [B.clavR, B.armR, B.foreR, B.handR];
function idleArms(reel, sex) {
  if (!reel.L.some(s => s.c.name === 'idle_dust_01')) return reel;

  const step = LAST[M.idle] / (FRAMES[M.idle] - 1), arm = new Float64Array(COUNT * 4), hip = [0, 0, 0];
  return { at(t, L, P) {
    reel.at(t, L, P);
    this.now = reel.now; this.nowT = reel.nowT;
    if (this.now.name !== 'idle_dust_01') return;
    const d = this.now.dur, i = 1 + Math.round((this.nowT - 0.5) * d / step);
    if (i < 0 || i > 2) return;
    reel.at(t % reel.total + d * (BRUSH[sex][i] - this.nowT), arm, hip);
    // Replay just the right arm. The feet, balance and gaze keep their time.
    for (const j of RIGHT) L.set(arm.subarray(j * 4, j * 4 + 4), j * 4);
  } };
}

// Running includes a flight phase. Read the actual heel, ball and toe
// from the rows the shader will use. Some runners touch down a frame
// earlier on one side. Do this once per stride, off the render path.
function support(b, rows, n) {
  const frames = new Uint8Array(4), read = DataUtils.fromHalfFloat;
  for (let side = 0; side < 2; side++) {
    const g = b.foot[side], k = 2 * side;
    let first = n, last = 0;
    for (let part = 0; part < 3; part++) {
      const bone = part ? I.toe[side] : I.foot[side];
      const d = (part === 2 ? g.tip : part ? 0 : -g.heel) / b.k;
      const x = b.b[bone * 3] + d * g.f[0], y = b.b[bone * 3 + 1] - (part ? g.th : g.h) / b.k, z = b.b[bone * 3 + 2] + d * g.f[2];
      for (let i = 0; i < n / 2; i++) {
        const j = (i + side * n / 2) * ROW + bone * 12 + 4;
        const h = read(rows[j]) * x + read(rows[j + 1]) * y + read(rows[j + 2]) * z + read(rows[j + 3]);
        if (Math.abs(h) < .0005) { first = Math.min(first, i); last = Math.max(last, i); }
      }
    }
    frames[k] = first; frames[k + 1] = last;
  }
  return frames;
}

export function* pose(C, v, m) {
  const n = FRAMES[m], S = new Float32Array(ROW), rows = new Uint16Array(ROW * n);
  const out = { body: v.k, m, rows, thing: new Uint8Array(n), mode: new Uint8Array(n), club: new Uint8Array(n), goods: [] };
  const write = i => { const o = i * ROW; for (let j = 0; j < ROW; j++) rows[o + j] = DataUtils.toHalfFloat(S[j]); };
  const b = new Build(v.it, 1), it = v.it, seed = v.k * 7 + 3, p = { v, b, H: b.H, seed, row: 0, x: 0, y: 0, z: 0, yaw: 0, far: m >= M.eat /* and on a bicycle */ ? 30 : HOLDS.has(m) ? 80 : 1000, slot: -1, face: null, carry: null, look: null, out: clamp((it.girth - 0.175) * 2.4, 0, 0.16) }; let slid = 0; /* how far the pose was moved along z after the joints were worked out */
  // One repeatable pair of prints. Measuring a curving hip path includes
  // sideways sway in the speed. Unequal steps also leave a gap at the wrap.
  // Repeat the same two contacts, sampled at equal forward distances.
  const cycle = (steps, speed) => {
    const [a, b] = steps.slice(-2), N = FRAMES[m];
    const [one, two] = a.F[2].side ? [b, a] : [a, b]; // left contact first
    const A = one.F[2], B = two.F[2], length = (a.F[4].z - a.F[2].z) / 2;
    const F = Array.from({ length: 6 }, (_, i) => {
      const f = i % 2 ? B : A, z = (i - 1.5) * length;
      return { ...f, z, cz: z, d: z };
    });
    // Repeating a narrow pair of prints can bring a rising heel through
    // the other toe. Restore the planned width at the ankles while
    // keeping the hips, shoulders and everything carried in place.
    const spread = m === M.run ? Math.max(0, p.w.st.width - (A.x - B.x)) / 2 : 0;
    const halves = [F.slice(0, 5), F.slice(1)];
    for (let i = 0; i < N; i++) {
      const t = i * 2 / N, first = t < 1;
      C.walk(p, { F: halves[first ? 0 : 1], p: first ? t : t - 1, len: length, v: speed ?? (first ? one.v : two.v) }, 100, S, 0, spread);
      slid = -t * length;
      for (let k = 0; k < COUNT; k++) S[k * 12 + 11] += slid;
      write(i);
    }
    out.gait = length * 2;
    if (m === M.run) out.support = support(p.b, rows, N);
  };
  if (m === M.walk) { // one round of two steps on level ground, taken out of a walk that has found its rhythm
    const road = [[0, 0, 0], [0, 0, 16]], routes = [new Route(road), new Route([...road].reverse())], h = p.H / 1.75, fem = it.sex === 'f', names = C.M.names(it.age > 60 ? /^walk_(slow|stroll)_0\d$/ : it.child ? /^walk_neutral(_0\d)?$/ : /^walk_(neutral(_0\d)?|stroll_0\d|slow_0\d|cool_0\d|self-assured)$/, it.sex), a = C.M.get(names[Math.floor(rnd(seed, 11) * names.length)]), a2 = C.M.get(names[Math.floor(rnd(seed, 16) * names.length)]); p.gait = [a, a2, 0.35 * rnd(seed, 17)]; const D = Math.PI / 180, speed = clamp(a.gait.len / a.gait.dur * 0.92 * 1.02, 0.95, 1.36) * (it.child ? 0.92 : 1);
    const w = p.w = new Walker(b, routes, { speed, width: (fem ? 0.07 : 0.10) * h + 0.03 * rnd(seed, 12) * h, toe: (fem ? 4 : 7) * D + 5 * rnd(seed, 13) * D, sway: 0, lean: 0, arms: 1, slump: 0, stride: 1, bent: 0, knee: 0, lane: 0, half: 0.3, pause: 0, stops: 0 }, seed); p.idle = new Reel(C.M, 'look', it.sex, seed, 5); w.start(3); const steps = []; let was = w.F[2]; for (let i = 0; i < 400 && steps.length < 4; i++) { w.move(1 / 30, null); if (w.F[2] !== was) { was = w.F[2]; steps.push({ F: [...w.F] }); } }
    cycle(steps, speed);
  } else if (m === M.run) { // the same of somebody who runs
    const w = setOff(C, p, 'run', { path: [[0, 0, 0], [0, 0, 40]], stops: 0, lane: 0 }), steps = []; w.start(6); let was = w.F[2]; for (let i = 0; i < 600 && steps.length < 5; i++) { w.move(1 / 60, null); if (w.F[2] !== was) { was = w.F[2]; steps.push({ F: [...w.F], v: w.st.speed }); } } cycle(steps); yield;
  } else if (m >= M.stone && m <= M.crate) {
    const act = player(C, p, m);
    for (let i = 0; i < n; i++) {
      act.pose(i, S, 0);
      write(i);
      yield;
    }
  } else if (m > M.halt) { // at play: act/play.js. Those that go round end where they begin
    const N = FRAMES[m], how = HOW[m]; Object.assign(p, { clip: CLIP[m], phase: 0, y: 0, sits: false, drop: 0, on: {}, ground: null, pole: null, reel: null, far: 30 }); yield* plan(C, p); for (let i = 0; i < N; i++) { C.still(p, how === 2 ? SHARE[m]?.[i] ?? i / (N - 1) : how ? i / N : i / 2, S, 0); write(i); if (m === M.racket && !i) out.racket = racket(b, S); const bit = BIT[p.thing?.id]; if (bit) out.club[i] |= bit; else if (p.thing) { out.thing[i] = 1 + KIT.indexOf(p.thing.id); out.mode[i] = 0; } /* a glove with the ball in it, a bowl until it is let go */ if (m === M.catch && bit && !out.mitt) { const o = B.propL * 12; out.mitt = fixed(S, B.handL, B.propL, [0, 1, 2].map(r => [...S.subarray(o + r * 4, o + r * 4 + 4)]), 2); } yield; }
  } else if (m >= M.cycle) { // on a bicycle: one round of the cranks, and the wait at a light. They stand where the middle between the wheels is, not where the saddle is
    const q = mount(CYCLES.bicycle.rider, p.H, it.sex), crank = Object.assign(() => a, { *[Symbol.iterator]() { yield 0.04; yield 0.34; } }) /* riding.js reads the axis of the bar under the same name */; let a = halting(seed).crank; Object.assign(p, { clip: CLIP[m], phase: 0, sits: false, drop: 0, on: { ...q.on, turn: crank, ...(m === M.halt && { halt: 1 }) }, ground: null, pole: null, reel: null }); yield* plan(C, p); for (let i = 0; i < FRAMES[m]; i++) { if (m === M.cycle) a = i / FRAMES[m] * 2 * Math.PI; C.still(p, m === M.cycle ? 2 : 1 + i * LAST[m] / (FRAMES[m] - 1), S, 0); for (let k = 0; k < COUNT; k++) S[k * 12 + 11] += q.z; slid = q.z; write(i); yield; }
  } else { const sits = seated(m), rides = m === M.drive || m === M.aboard; Object.assign(p, { clip: CLIP[m], phase: 0, y: sits ? SEAT : 0, sits, drop: rides ? FOOT : SEAT, on: ON[m], ground: null, pole: m === M.hold ? HELD : null, reel: down(m) || sits && m !== M.sit && m !== M.sitphone ? null : new Reel(C.M, CLIP[m], it.sex, seed + m) }); if (m === M.idle) p.reel = idleArms(p.reel, it.sex); yield* plan(C, p); for (let i = 0; i < FRAMES[m]; i++) { C.still(p, 1 + i * LAST[m] / (FRAMES[m] - 1), S, 0); write(i); if (m >= M.eat) out.goods[i] = noted(p, S); if (HOLDS.has(m) && p.thing) { out.thing[i] = 1 + KIT.indexOf(p.thing.id); out.mode[i] = p.thingMode; } if (m >= M.sit) yield; } }
  out.fists = [0, 1].map(i => { const o = (i ? B.handR : B.handL) * 12, h = I.hand[i] * 3, d = [0, 1, 2].map(r => JOINT[h + r] + (r === 2 ? slid : 0) - S[o + r * 4 + 3]), k = 1 / (S[o] ** 2 + S[o + 4] ** 2 + S[o + 8] ** 2); return [0, 1, 2].map(c => k * (S[o + c] * d[0] + S[o + 4 + c] * d[1] + S[o + 8 + c] * d[2])); }); /* the joint of each hand before anything was posed */
  return out;
}
// At a game table each body needs one waiting position and one reach.
// The grip and the elbow solve against the tabletop, with feet tucked
// under the knees. A low crate raises the feet relative to the hips.
function player(C, p, m) {
  const stone = m === M.stone, crate = m === M.crate;
  const left = rnd(p.seed, 43) < .18, side = left ? 0 : 1;
  const top = stone ? .498 : crate ? .655 : .749;
  const waiting = stone ? .801 : crate ? .904 : .84;
  const rest = .676 + (crate ? .038 : 0) + .04 * rnd(p.seed, 71);
  const edge = stone || crate ? .54 : .32;
  const def = {
    body: 'sit',
    at(me, S, st, t, reach) {
      S.stay = S.quiet = 1;
      S.still = 0;
      S.pitch = .08 + reach * (stone || crate ? .17 : .1);
      S.bend = .16 + reach * (stone || crate ? .21 : .1);
      S.help = .76;
      S.see(0, top, stone || crate ? .98 : .72, .74);
      for (let i = 0; i < 2; i++) {
        const sign = i ? -1 : 1, play = i === side && reach;
        S.foot[i].set(sign * .15, (crate ? .279 : .298) + i * .018, sign * .19, crate ? .157 : .016).knee(sign * .12, 0, 1);
        const a = S.arm[i];
        a.g = grip(me.b, i, play ? 'open' : 'rest');
        a.w = 1;
        if (play) {
          a.to(sign * .086, top + .052, stone || crate ? .812 : .58);
          palm(a.g, [-.22 * sign, -.17, 1], [0, -1, 0], a.q);
        } else {
          // The free hand rests on a thigh while the other is ready.
          const lead = i === side;
          a.to(sign * (lead ? .162 : .17), lead ? waiting : rest, lead ? .283 : stone || crate ? .248 : .149);
          if (lead) palm(a.g, [-.22 * sign, -.32, 1], [0, -1, 0], a.q);
          else palm(a.g, [sign * -.75, -.09, 1], [sign * -.16, -1, 0], a.q);
        }
        a.table = top;
        a.edge = edge;
      }
    },
  };
  Object.assign(p, { clip: 'sitlisten', phase: 0, y: SEAT, sits: true, drop: SEAT, on: {}, ground: null, pole: null, reel: null, far: 30 });
  return new Body(C, p, def, p.clip, p.on);
}
