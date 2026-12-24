// On a seat without work: resting, watching, listening, talking, dozing off, praying, and feeding a small child in a high chair.
// Listeners nod two or three times in a row, about twice a second and by 5 to 10 degrees (Hadar, Steiner, Rose 1985). Who dozes sits still while the head sinks for half a minute, then it comes up with a start within a third
// of a second. A spoonful for a baby every 8 to 14 seconds; the grown-up opens the mouth as well when the spoon comes near.
import { Track, dice, drift } from './track.js'; import { Hand, Prop, Gaze, spot, finish, held, along2 } from './hand.js'; import { course, sitting, Postures, pin } from './posture.js'; import { legs, sitLegs } from './seat.js'; import { grip } from './grips.js'; import { ease, unit } from './limbs.js'; import { turnOf, toolIn, tipAt } from './table.js'; import { busy } from './desk.js'; import { TIP } from './goods.table.js'; import { speaker, turn } from '../face.js'; import { Reel } from '../reel.js'; import { settle } from '../motion.js'; import { MOVED, B } from '../rig.js'; import * as K from '../pose.js';
const { I, T: JT } = K, { sin, cos, PI, max, min, floor, abs } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, UP = [0, 1, 0], AHEAD = [0, 0, 1];
const STILL = [[/^sit_chair_breathe_01$/, 1]], who = me => ({ kid: !!me.it.child, skirt: !!me.it.skirt, man: me.it.sex === 'm' && !me.it.child }), close = (st, T) => { st.feet = st.legs.tr ? [...st.legs.tr, ...(st.legs.over?.w ? [st.legs.over.w] : [])] : []; return finish(st, T); };
// Who has the word: 1 while this person speaks, going over within .8 s; the same turns as the faces take (face.js).
const lone = { seed: 0, all: [1, 2] }, says = (p, time) => { const g = p.group ?? lone; if (!p.group) lone.seed = p.seed; const s = speaker(g, time), me = p.group ? g.all.indexOf(p) : 0, now = s.i === me ? 1 : 0, u = time - s.a; if (u >= .8) return now; const old = turn(g, s.k - 1) === me ? 1 : 0; return old + (now - old) * ease(0, .8, u); };
// Small nods while listening: [from, how many, how deep].
const nods = (R, T) => { const L = []; let t = R(2, 6); while (t < T - 3) { L.push([t, R.pick(1, 2, 2, 3, 3, 4), R(.07, .16), R(1.7, 2.4)]); t += R(4, 15); } return L; }, nodding = (L, u) => { for (const [a, n, w, f] of L) if (u > a && u < a + n / f) return w * (.5 - .5 * cos((u - a) * f * 2 * PI)) * (1 - .35 * (u - a) * f / n); return 0; };

const rest = {
  body: 'sit', calm: STILL, make(me) { const R = dice(me.p.seed * 61 + 3), T = R(150, 230), { kid, skirt, man } = who(me); return close(course(me, R, T, { lap: 3, thighs: 2, elbows: skirt ? 0 : kid ? .6 : man ? 3 : 1, over: kid ? 0 : 2.5, slouch: skirt ? 0 : kid ? .5 : 1.5, arms: kid ? 0 : 1, cheek: skirt ? 0 : .8, edge: kid ? 3 : man ? .3 : 1 }), T); },
  at(me, S, st, t, time) { sitting(me, S, st, turnOf(t, st.T), time); },
};
// Eyes on something in front that goes on by itself: a game, a stage, a screen. on.look: [metres to the left, height above the floor, metres ahead].
const watch = {
  body: 'sit', calm: STILL, make(me) { const R = dice(me.p.seed * 67 + 5), T = R(150, 230), { kid, skirt, man } = who(me), st = course(me, R, T, { lap: 2.5, thighs: 1.5, elbows: skirt ? 0 : man ? 2.5 : 1.2, over: kid ? 0 : 2, slouch: skirt ? 0 : 2, arms: kid ? 0 : 2, cheek: skirt ? 0 : 1.5, edge: kid ? 2.5 : .3 }, { calm: [22, 60] }); st.p = Array.isArray(me.on.look) ? me.on.look : [0, me.drop + .78, 4.5]; return close(st, T); },
  at(me, S, st, t, time) { const s = me.p.seed; sitting(me, S, st, turnOf(t, st.T), time, .7); if (me.p.look) return; const h = S.head, p = st.p, w = p[2] * .16, a = drift(s + 80, time * .55), b = drift(s + 81, time * .4); S.see(p[0] + w * a, p[1] + w * .35 * b, p[2], h, 1.6); S.eye[0] += w * .5 * drift(s + 82, floor(time * 1.7)); S.eye[1] += w * .25 * drift(s + 83, floor(time * 1.7)); },
};
const sitlisten = {
  body: 'sit', calm: STILL, make(me) { const R = dice(me.p.seed * 71 + 7), T = R(140, 210), { kid, skirt, man } = who(me), st = course(me, R, T, { lap: 3, thighs: 2, over: kid ? 0 : 3, elbows: skirt ? 0 : man ? 1 : .4, cheek: skirt ? 0 : 1.4, arms: kid ? 0 : 1.2, slouch: skirt ? 0 : .6, edge: kid ? 2 : .4 }, { calm: [20, 50] }); st.nods = nods(R, T); return close(st, T); },
  at(me, S, st, t, time) { const u = turnOf(t, st.T); sitting(me, S, st, u, time); if (S.head > .3) S.nod += nodding(st.nods, u); S.mood = 'chat'; S.voice = false; },
};
// Talking: the hands of captured talkers (who stood), over seated legs. Where a captured hand hangs down it lies on the thigh or on the table instead; it leaves from there and comes back.
const LT = new Float64Array(MOVED * 4), PT = [0, 0, 0];
const sittalk = {
  body: 'sit', calm: STILL, make(me) {
    const R = dice(me.p.seed * 73 + 9), T = R(140, 210), { kid, skirt } = who(me), st = course(me, R, T, { lap: 2, thighs: 3, over: kid ? 0 : 3, edge: kid ? 1 : 0 }, { calm: [20, 50] }); st.nods = nods(R, T); const speak = new Reel(me.C.M, 'talk', me.it.sex, me.p.seed + 2, 7); void skirt;
    const h = K.I.hand, bones = [0, 1].flatMap(i => { const g = grip(me.b, i, 'rest').hand; return [B['clav' + 'LR'[i]], B['arm' + 'LR'[i]], B['fore' + 'LR'[i]], h[i], ...g.finger.flatMap(f => f.bone), ...g.thumb.bone]; }); st.over = (L, t, time) => { (me.p.speak ?? speak).at(t, LT, PT); settle(LT); settle(L); const w = st.say; for (const b of bones) K.mix(L, b * 4, L, b * 4, LT, b * 4, 1); for (const [b, k] of [[B.spine1, .6], [B.spine2, .6], [B.neck, .7], [B.head, .7]]) { const q = QA; for (let c = 0; c < 4; c++) q[c] = c === 3 ? 1 : 0; K.mix(q, 0, q, 0, LT, b * 4, w * k); K.mul(QB, 0, q, 0, L, b * 4); for (let c = 0; c < 4; c++) L[b * 4 + c] = QB[c]; } void time; }; return close(st, T);
  },
  at(me, S, st, t, time) { const u = turnOf(t, st.T); sitting(me, S, st, u, time, 1.2); st.say = says(me.p, time); S.pitch += .06 * st.say * (.5 + .5 * drift(me.p.seed + 90, time * .2)); S.nod += nodding(st.nods, u) * (1 - st.say); S.over = st.over; S.mid = gestures; S.mood = 'chat'; S.voice = true; },
};
const QA = new Float64Array(4), QB = new Float64Array(4);
// How much of a hand belongs to its place of rest: all while the captured one is low or the others speak.
function gestures(me, S) { const st = me.st, top = me.on.table ?? me.drop + me.rise + .065 * me.b.k; for (const i of [0, 1]) { const y = JT[I.hand[i] * 3 + 1] - me.p.y + me.drop, up = ease(top + .03, top + .19, y) * st.say; S.arm[i].w = 1 - up; } }

// Dozing: the head sinks, comes up, sinks again.
const nod = {
  body: 'sit', calm: STILL, make(me) { const R = dice(me.p.seed * 79 + 2), T = R(120, 180), { kid, skirt } = who(me), st = course(me, R, T, { lap: 3, slouch: skirt ? 0 : 2, arms: kid ? 0 : 1, thighs: 1 }, { calm: [60, 100] }); st.sink = new Track([.3, 0, .8]); let t = R(2, 6), side = R(-.30, .30); while (t < T - 14) { const d = R(12, 26); st.sink.to(t, d * .45, [R(.35, .5), side * .5, 1], { k: 1 }); st.sink.to(t + d * .45, d * .5, [R(.62, .82), side, 1], { k: 1 }); t += d + R(1, 7); st.sink.to(t, R(.28, .4), [R(.02, .15), side * .1, R(.2, .5)], { k: 1.6 }); t += R(.8, 2.4); if (R.chance(.5)) side = R(-.30, .30); } return close(st, T); },
  at(me, S, st, t, time) { const u = turnOf(t, st.T), h = st.sink.at(u); sitting(me, S, st, u, time, .35); S.nod += h[0]; S.tilt += h[1] * .7; S.bend += h[0] * .10; S.shake = h[1] * .25; S.look = 1; S.head = 0; S.shut = h[2]; const c = cos(me.p.yaw); void c; S.see(0, me.drop + .3, 1.4, 0, .5); },
};
// Hands folded, head bowed, eyes shut; the lips move. With on.table the forearms rest on the desk or the pew in front.
const pray = {
  body: 'sit', calm: STILL, make(me) {
    const R = dice(me.p.seed * 83 + 4), T = R(110, 170), P = new Postures(me, R), f = P.feet(R.pick('flat', 'back', 'ankles')), k = me.b.k, desk = me.on.table, low = !desk && R.chance(.5), t = desk ? { pitch: .10, bend: .22 } : low ? { pitch: .06, bend: .22 } : { pitch: .16, bend: .30 }, pr = P.sit(t, f), sh = P.sh(pr), chest = (sh[0][2] + sh[1][2]) / 2, y = (sh[0][1] + sh[1][1]) / 2; const lap = [0, 1].map(i => K.rot(pr.Q, I.thigh[i] * 4, 0, 0, 0, V0)); void lap;
    const at = desk ? [0, desk + .085 * k, me.on.reach - .06] : low ? [0, me.drop + me.rise + .125 * k, max(me.fit.F[1] + .09, .20 * k)] : [0, y - .16 * k, chest + me.fit.F[4] + .135 * k], st = { T, trunk: t, H: P.clasp(pr, at, desk ? [.7, 1.05, 1.4, 1.75] : [.7, 1.05, 1.4, 1.75, 2.1], [0]).map((p, i) => new Hand(me, i, p)), bow: new Track([.42, 1]), legs: legs(me, R, T, ['flat', 'back', 'ankles'], 60) }; let u = R(8, 20); while (u < T - 14) { st.bow.to(u, R(1.6, 2.6), [R(-.12, .12), R.chance(.6) ? 0 : 1]); u += R(4, 11); st.bow.to(u, R(1.5, 2.5), [R(.34, .52), 1]); u += R(16, 34); } return finish(st, T);
  },
  at(me, S, st, t, time) { const u = turnOf(t, st.T), s = me.p.seed, b = st.bow.at(u), o = st.trunk; sitLegs(me, S, st.legs, t, time); S.work = 0; S.pitch = o.pitch + .010 * drift(s + 1, time * .12) + .05 * (b[0] - .3); S.bend = o.bend + .012 * drift(s + 2, time * .1) + .10 * (b[0] - .3); S.nod = b[0] + .02 * drift(s + 7, time * .2); S.tilt = .03 * drift(s + 6, time * .1); S.side = .02 * drift(s + 3, time * .08); S.see(0, me.drop + .55 - b[0], 1.6, 0, .4); S.shut = b[1]; for (const h of st.H) { const a = h.play(S, u); a.d[1] = .004 * drift(s + 40, time * .3); } const w = clamp(drift(s + 50, time * .23) * 2); S.face = { jaw: .05 * w * (.5 + .5 * sin(time * 17)), press: .1 * (1 - w), funnel: .06 * w * (.5 + .5 * sin(time * 11 + 1)) }; },
};
const V0 = new Float64Array(3);
// A child in a high chair in front: its tray is on.table high and on.reach ahead, its mouth on.mouth = [height, metres ahead] (a child of ten months: .16 above the tray, .22 behind its middle).
const feed = {
  body: 'sit', make(me) {
    const R = dice(me.p.seed * 89 + 6), T = R(90, 130), y = me.on.table, z = me.on.reach, M = Array.isArray(me.on.mouth) ? me.on.mouth : [y + .16, z + .22], st = { T, legs: legs(me, R, T, ['flat', 'step', 'back']), lean: new Track([.3, 0]), head: new Track([0, 0]), open: new Track([0]), H: [] }, m = R.chance(.12) ? 0 : 1, o = 1 - m, so = o ? -1 : 1, w = toolIn(me, m, 'fork'), L = TIP.spoon, H = st.H;
    // the bowl stands on the near side of the tray, the other hand holds it by its rim
    const b = [so * R(.085, .11), y + .002, z - .085], tip = (p, Y, more) => tipAt(me, w, L, p, Y, UP, { lean: .34, ...more }), dip = (x, d, h) => tip([b[0] * (o ? 1 : 1) * (m ? 1 : -1) * 1 + x, b[1] + h, b[2] + d], [-.42, .62, -.66]), into = tip([0, M[0], M[1] - .012], [-.34, .16, -.92]), near = tip([.004, M[0] - .012, M[1] - .085], [-.36, .16, -.90]), out = tip([.0, M[0] + .012, M[1] - .060], [-.36, .02, -.90]), chinup = tip([.012, M[0] - .030, M[1] - .014], [-.36, .26, -.88]), wait = tip([b[0] * (m ? 1 : -1) * .6, y + .11, b[2] + .02], [-.44, .40, -.80]);
    H[m] = new Hand(me, m, wait); st.spoon = new Prop('spoon').take(-1, m, w.g, w.roll); st.spoon.E.shift(); const hold = spot(me, o, { g: 'card', at: [b[0] + so * .062, b[1] + .044, b[2] - .010], F: unit([-so * .55, -.45, .70]), S: unit([-so * .1, .85, .5]), loose: [[UP, .8]], lean: .3 }), away = spot(me, o, { g: 'rest', at: [so * .22, y + .05, z - .20], F: [-so * .4, .1, .9], N: [-so * .5, -.85, 0], lean: .2 }); H[o] = new Hand(me, o, hold); st.bowl = b; const face = [0, M[0] + .05, M[1] + .03], bowl = [b[0], b[1] + .03, b[2]]; const gz = st.gaze = new Gaze(face, .8, 1.2); let t = R(.5, 2);
    while (t < T - 12) {
      gz.to(t - .2, bowl, .7, 1.1); H[m].to(t, .6, dip(-.012, -.022, .034)); H[m].to(t + .5, .5, dip(.012, .020, .020)); st.spoon.turn(t + .85, 'spoonful'); H[m].to(t + .98, .45, dip(.012, .012, .075)); let q = t + 1.35; if (R.chance(.3)) { H[m].to(q, .8, wait); q += R(.6, 1.6); st.open.to(q - .5, .5, [.25]); st.open.to(q + .2, .4, [0]); } gz.to(q - .25, face, .8, 1.2); H[m].to(q, R(.8, 1.1), near, { lift: [0, .02, 0] }); st.lean.to(q - .1, 1.2, [R(.7, 1), 0]); const pause = R(.25, 1.5); st.open.to(q + .6, .45, [R(.5, .9)]); q += 1.0 + pause; H[m].to(q, .42, into); st.spoon.turn(q + .62, 'spoon'); H[m].to(q + .60, .42, out); st.open.to(q + .62, .35, [0]); q += 1.1; if (R.chance(.65)) { H[m].to(q, .4, chinup); H[m].to(q + .36, .35, out); st.spoon.turn(q + .5, 'spoonful'); H[m].to(q + .72, .4, into); st.spoon.turn(q + 1.25, 'spoon'); H[m].to(q + 1.2, .4, out); q += 1.7; } H[m].to(q, .8, wait); st.lean.to(q, 1.4, [R(.1, .4), 0]); st.head.to(q + .3, .8, [0, R(-.14, .14)]); if (R.chance(.25)) { H[o].to(q + .2, .7, away); H[o].to(q + R(2.4, 4), .8, hold); } t = q + R(2.2, 6);
    } return finish(st, T);
  },
  at(me, S, st, t, time) { const u = turnOf(t, st.T); sitLegs(me, S, st.legs, t, time); busy(me, S, st, u, time, .10, .16, .02); st.gaze.play(S, u); for (const h of st.H) h.play(S, u); for (const a of S.arm) a.table = null; if (!me.on.laid) S.put('pap', st.bowl, UP, AHEAD, me.p.seed); st.spoon.draw(S, u); S.open = st.open.at(u)[0] * .7; S.mood = 'chat'; S.voice = false; },
};
export const ACTS = { rest, watch, sitlisten, sittalk, nod, pray, feed };
void held; void along2; void pin; void JT; void min; void abs; void lerp; void clamp;
