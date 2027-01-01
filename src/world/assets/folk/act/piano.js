// At the piano: a slow song of eight bars, played twice, the second time with the tune an octave higher. The left hand breaks up the chords (little finger, thumb, middle finger, thumb), the right one sings above it.
//   on.table   height of the white keys; on.reach: how far ahead of the hips their far ends are. The near ends are .15 nearer, and the black keys begin .09 before the far ends
//   on.wide    how wide the 52 white keys are together (1.24), their middle straight ahead
// Each hand has five keys side by side under it and goes on to others as a whole, between two notes. A finger lies on its key while that sounds, hovers over it otherwise and lifts before it strikes. The keys that a room draws do not move (../../../interiors/pieces.js), so no finger goes below them.
import { Track, dice } from './track.js'; import { Hand, Gaze, spot, finish, easiest } from './hand.js'; import { legs, sitLegs } from './seat.js'; import { IVORY, grip, tip } from './grips.js'; import { ease } from './limbs.js'; import { turnOf } from './table.js'; import { busy } from './desk.js'; import { inside } from './solve.js';
const { sin, cos, max, abs, PI } = Math, OVER = .075, LIFT = .25; // turns of a finger's root: over a key that is silent, and at the top of a stroke
// Every bar: the key under the little finger of the left hand in its first and in its second half, the key under the right thumb, and what the right hand plays: [finger, 0 the thumb … 4 the little one; for so many eighths]. Keys are counted from the left, 28 is the c in the middle.
const SONG = [[14, 14, 28, [[2, 3], [3, 1], [4, 2], [2, 2]]], [12, 12, 28, [[0, 3], [1, 1], [2, 2], [0, 2]]], [10, 10, 26, [[2, 3], [1, 1], [0, 2], [2, 2]]], [11, 11, 25, [[2, 4], [4, 4]]], [14, 14, 30, [[2, 2], [3, 2], [2, 2], [0, 2]]], [12, 12, 30, [[3, 3], [2, 1], [0, 2], [3, 2]]], [10, 11, 29, [[2, 2], [4, 2], [3, 2], [0, 2]]], [14, 14, 28, [[0, 6], [2, 2]]]], BROKEN = [0, 4, 2, 4];
// The hand over five keys, the middle of the four fingers at x, z (body space), on keys whose top is y: as far turned as is easiest for the wrist and lets every finger reach.
const over = (me, i, x, y, z) => { const sd = i ? -1 : 1, { up } = IVORY; return easiest(t => spot(me, i, { g: 'ivory', r: t, at: [x, y, z], F: [-sd * sin(t) * cos(up), sin(up), cos(t) * cos(up)], N: [-sd * sin(t) * sin(up), -cos(up), cos(t) * sin(up)], own: .7, loose: [] }), [-.4, -.3, -.2, -.1, 0, .1, .2, .3, .4], t => .5 * (t - .05) ** 2 + (grip(me.b, i, 'ivory', t).miss / .006) ** 2); };
// The notes of one hand: from t on for d seconds with finger f (0 … 3, 4 the thumb) on this key, v: how strongly.
class Notes {
  constructor() { this.L = []; }
  add(t, d, f, v, key) { this.L.push({ t, d, f, v, key }); }
  // How far finger f is above its key at time u, as a turn of its root.
  above(f, u, T) { let down = 0, up = 0; for (const q of this.L) { if (q.f !== f) continue; let x = u - q.t; if (x > T / 2) x -= T; else if (x < -T / 2) x += T; if (x < -.32 || x > q.d + .2) continue; down = max(down, ease(-.055, 0, x) * (1 - ease(q.d, q.d + .13, x))); up = max(up, q.v * ease(-.30, -.12, x) * (1 - ease(-.075, 0, x))); } return OVER * (1 - down) + LIFT * up * (1 - down); }
  sounds(f, u, T) { return this.L.find(q => { let x = u - q.t; if (x < -T / 2) x += T; return q.f === f && x > .01 && x < q.d - .01; }); }
}
const piano = {
  body: 'sit', *make(me) {
    const { table: y, reach, wide = 1.24 } = me.on, R = dice(me.p.seed * 37 + 3), key = i => wide / 2 - wide * (i + .5) / 52, e = me.it.child ? R(.50, .60) : R(.40, .47), bar = 8 * e, T = 16 * bar, z = reach - .102, st = { T, bar, legs: legs(me, R, T, ['flat', 'step', 'ankles', 'back']), lean: new Track([.25, 0]), head: new Track([0, 0]), side: new Track([0]), joy: new Track([.2]), lids: new Track([0]), notes: [new Notes(), new Notes()], H: [] }, known = new Map();
    const at = (i, base) => { const k = i + ':' + base; if (!known.has(k)) known.set(k, over(me, i, key(base + (i ? 2.5 : 1.5)), y, z)); return known.get(k); }, H = st.H = [new Hand(me, 0, at(0, SONG[0][0])), new Hand(me, 1, at(1, SONG[0][2]))], gz = st.gaze = new Gaze([key(28), y, z], .42, 1), N = st.notes, last = [null, null], base = [SONG[0][0], SONG[0][2]], far = [R(-.25, .25), y + .50, reach + 1.2];
    // One note; if it lies under another place of the hand, that goes there between the note before and this one.
    const play = (i, b, t, d, f, v) => { if (b !== base[i]) { const q = last[i], go = t - Math.min(.30, .8 * (t - q.t)); q.d = Math.min(q.d, go - q.t + .02); for (const o of N[i].L) if (o.t + o.d > go + .02 && o !== q) o.d = go - o.t + .02; H[i].to(go, t - go - .02, at(i, b), { lift: [0, .012 + .10 * abs(b - base[i]) * .024, 0], k: 1 }); base[i] = b; } N[i].add(t, d, f, v, b + (i ? (f === 4 ? 0 : f + 1) : f === 4 ? 4 : 3 - f)); last[i] = N[i].L.at(-1); };
    for (let r = 0; r < 2; r++) for (let n = 0; n < 8; n++) {
      const [l1, l2, b, tune] = SONG[n], t0 = (r * 8 + n) * bar, end = n === 7; for (let k = 0; k < (end ? 4 : 8); k++) { const m = BROKEN[k % 4]; play(0, k < 4 ? l1 : l2, t0 + k * e, (k === 7 ? .62 : 1.02) * e, m === 4 ? 4 : 3 - m, k % 4 ? .55 : 1); } if (end) for (const m of [0, 2, 4]) play(0, l1, t0 + 4 * e, 3.3 * e, m === 4 ? 4 : 3 - m, .8);
      let t = t0; for (const [f, d] of tune) { play(1, b + (r ? 7 : 0), t, d * e * .97, f ? f - 1 : 4, .7 + .3 * (t === t0)); t += d * e; } if (n % 2) yield;
    }
    // The end of the last note leaves both hands time to go back to where they began.
    for (const i of [0, 1]) { const q = last[i], go = T - .55; q.d = Math.min(q.d, go - q.t); for (const o of N[i].L) if (o.t + o.d > go) o.d = go - o.t; H[i].to(go, .5, at(i, SONG[0][i * 2]), { lift: [0, .03, 0], k: 1 }); H[i].round(T); }
    // Eyes: on the hand that goes somewhere else, on the keys, or into the distance; closed for a while where the tune is highest.
    for (let t = 1.2, n = 0; t < T - 3; n++) { const what = n % 3, d = R(2.2, 4.5); if (what === 0) gz.to(t, far, .75, .5); else gz.to(t, [key(what === 1 ? (t > T / 2 ? 38 : 31) : 14), y, z], .40, 1); t += d; } gz.round(T);
    st.lean.to(bar * 3, 3, [.5, 0]).to(bar * 6, 4, [.1, 0]).to(bar * 9, 3, [.65, 0]).to(bar * 13, 4, [.2, 0]); st.side.to(bar * 7.6, 1.6, [1]).to(bar * 15.2, 2.0, [0]); st.joy.to(bar * 4, 2, [.55]).to(bar * 7, 2, [.25]).to(bar * 11, 2.5, [.8]).to(bar * 14, 3, [.2]); st.lids.to(bar * 11.4, .35, [1]).to(bar * 11.4 + R(2.2, 3.2), .4, [0]);
    finish(st, T); // a breath longer than sixteen bars. And for the test: what lies on a key, and whether it is the one of the note
    st.touches = (pr, S) => { const u = turnOf(S.arm[0].t, st.T), all = []; for (const i of [0, 1]) for (let f = 0; f < 5; f++) { const q = N[i].sounds(f, u, st.T); if (!q) continue; const { p, r } = tip(me.b, pr, i, f), v = inside(...p); all.push([`${'LR'[i]} finger ${f} above its key`, v[1] - r - y], [`${'LR'[i]} finger ${f} beside its key`, max(0, abs(v[0] - key(q.key)) - .008)]); } return all; };
    return st;
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), w = 8 * PI * u / st.T, x = st.side.at(u)[0], n = u > 15.5 * st.bar ? (u - st.T) / st.bar : u / st.bar - Math.round(u / st.bar); /* sways once in four bars; n: how many bars it is to the nearest first beat */ sitLegs(me, S, st.legs, t, time); busy(me, S, st, u, time, .04, .07, .05); st.gaze.play(S, u);
    S.roll += .018 * sin(w) + .035 * x; S.side += .022 * sin(w + .6) + .02 * x; S.turn += .016 * sin(w * .5 + 1) - .05 * x; S.pitch += .012 * sin(2 * w + .4); S.nod += .028 * (n < 0 ? ease(-.10, 0, n) : 1 - ease(0, .35, n)); S.tilt += .035 * sin(w + 1.1);
    for (const i of [0, 1]) { const a = st.H[i].play(S, u), q = a.fing; a.keys = true; for (let f = 0; f < 4; f++) { q[f] = -st.notes[i].above(f, u, st.T); q[f + 4] = 0; } q[8] = -.8 * st.notes[i].above(4, u, st.T); }
    S.mood = 'work'; S.voice = false; S.smile = max(S.smile || 0, .5 * st.joy.at(u)[0]); const shut = st.lids.at(u)[0]; if (shut > .001) S.shut = max(S.shut || 0, shut);
  },
};
export const ACTS = { piano };
