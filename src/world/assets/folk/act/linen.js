// Folding the washing, on one's feet at a table: a cloth is drawn from the heap on the left, spread and laid down, stroked smooth, folded away from oneself and once across, and put on the pile on the right; then the next one.
//   on.table, on.reach   as for everybody who works at a table; heap and pile come with the act, so 50 cm to both sides of the middle have to be free
//   on.deep              heap and pile lie behind the cloth and not beside it: for the top of a washing machine, 60 cm wide and 60 cm deep
//   on.at                the second at which a cloth closes over itself
// How the cloth is bent is known for every moment by four numbers (cloth.js), and the hands are where it says. So nothing slips in them, however slowly one looks. The trunk is worked out for the dozen moments at which the hands have got somewhere.
import * as K from '../pose.js'; import { SHEETS, LAYER, fall } from './cloth.js'; import { Hand, Gaze, spot, finish } from './hand.js'; import { Stance, height } from './work.js'; import { PARTS } from './turns.js'; import { together } from './flesh.js'; import { joint } from './posture.js'; import { Track, smooth, dice, drift } from './track.js'; import { turnOf } from './table.js'; import { grip, touching } from './grips.js'; import { ready, outside } from './solve.js'; import { unit } from './limbs.js';
const { I } = K, { sin, cos, max, min, abs, floor, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => max(a, min(b, x)), UP = [0, 1, 0], O3 = new Float64Array(3), F3 = [0, 0, 0], [, ONE, TWO] = SHEETS, L = ONE.long, HALF = L / 2, WIDE = ONE.wide / 2, EDGE = .010, TIP = .055, LEAN = 1.15, HANG = 1.50, NARROW = .42;
// What happens when, in seconds from the beginning of one cloth: the hands have the corner that sticks out of the heap; it is out; its lower edge touches the table; it lies; the strokes to the sides; the near corners taken up again; folded; along the new edge; its left edge taken; across; pressed; taken up; on the pile; patted.
const V = { heap: .95, out: 1.95, hang: 2.85, laid: 3.95, iron0: 4.35, iron1: 5.20, near: 5.72, key: 6.62, far: 7.05, crease0: 7.42, crease1: 7.95, edge: 8.20, over: 9.20, press: 9.86, take: 10.34, pile: 11.12, pat: 11.46, end: 11.90 }, ONCE = V.crease1 + .04, TWICE = V.press + .06;
// The cloth in hand at v: how often it is folded, its frame, and its numbers [flat, roll, rise, narrow].
const made = () => ({ n: 0, at: [0, 0, 0], Y: [0, 0, -1], g: [0, 0, 0, 1] });
function state(st, v, o) {
  const s = (a, b) => smooth((v - a) / (b - a)), { at, g, Y } = o, { heap, y, zf } = st;
  if (v < ONCE) { const out = s(V.heap + .02, V.out), go = s(V.out - .12, V.hang), lay = s(V.hang - .03, V.laid), off = s(V.near + .05, V.near + .74), over = s(V.near + .05, V.far), b = 16 * go * go * (1 - go) * (1 - go); o.n = 0; Y[0] = 0; Y[2] = -1; at[0] = heap[0] * (1 - go); at[1] = lerp(heap[1], y, go) + .06 * b; at[2] = lerp(heap[2], zf, go);
    g[0] = (TIP - L) * (1 - out) + L * lay - HALF * off; g[1] = .020 + .014 * off - (.034 - .010) * s(V.far - .45, V.far) - (.010 - ONE.thick) * s(V.crease0 - .1, V.crease1); g[2] = LEAN + (st.out - LEAN) * out + (HANG - st.out) * go - HANG * lay + PI * over; g[3] = lerp(NARROW, 1, s(V.heap + .25, V.out + .4)); }
  else if (v < TWICE) { const off = s(V.edge + .05, V.edge + .60), over = s(V.edge + .05, V.over); o.n = 1; Y[0] = 1; Y[2] = 0; at[0] = -WIDE; at[1] = y; at[2] = zf - HALF / 2; g[0] = TWO.long - TWO.long / 2 * off; g[1] = .030 - .014 * s(V.over - .4, V.over) - (.016 - TWO.thick) * s(V.press - .30, V.press); g[2] = PI * over; g[3] = 1; }
  else { const go = s(V.take + .04, V.pile), b = 16 * go * go * (1 - go) * (1 - go), p = st.pile; o.n = 2; Y[0] = 1; Y[2] = 0; at[0] = lerp(-WIDE / 2, p[0], go); at[1] = lerp(y, y + 3 * LAYER, go) + .055 * b; at[2] = lerp(zf - HALF / 2, p[2], go); g[0] = g[1] = g[2] = 0; g[3] = 1; }
  return o;
}
// Where hand i touches at v, by the name of the place. held: the corner of the cloth (once it is folded, the corner of the one that comes next); edge: the left edge of the cloth folded once; pack: the sides of the one folded twice.
const C = made(), C2 = made(), NEXT = 8.6;
const spots = {
  held(st, i, v, o) { const c = state(st, v > NEXT ? 0 : min(v, ONCE - 1e-6), C), [a, h, d] = fall(L, c.g, L - EDGE, F3), t = ONE.thick / 2; o[0] = c.at[0] + (i ? -1 : 1) * ONE.held * c.g[3]; o[1] = c.at[1] + h + cos(d) * t; o[2] = c.at[2] - (a - sin(d) * t); return o; },
  edge(st, i, v, o) { const c = state(st, min(max(v, ONCE), TWICE - .01), C), [a, h, d] = fall(TWO.long, c.g, TWO.long - EDGE, F3), t = TWO.thick / 2; o[0] = c.at[0] + a - sin(d) * t; o[1] = c.at[1] + h + cos(d) * t; o[2] = c.at[2] - .012; return o; },
  pack(st, i, v, o) { const c = state(st, max(v, TWICE), C); o[0] = c.at[0] + (i ? -1 : 1) * (WIDE / 2 - EDGE); o[1] = c.at[1] + LAYER / 2; o[2] = c.at[2] - .022; return o; },
  iron(st, i, v, o) { const f = smooth((v - V.iron0) / (V.iron1 - V.iron0)); o[0] = (i ? -1 : 1) * lerp(.060, .165, f); o[1] = st.y + ONE.thick; o[2] = lerp(st.zf - HALF + .035, st.zf - HALF - .025, f); return o; },
  crease(st, i, v, o) { const f = smooth((v - V.crease0) / (V.crease1 - V.crease0)); o[0] = lerp(.080, -.155, f); o[1] = st.y + 2 * ONE.thick; o[2] = st.zf - HALF + .022; return o; },
  stay(st, i, v, o) { o[0] = -.060; o[1] = st.y + TWO.thick; o[2] = st.zf - HALF + .010; return o; },
  wait(st, i, v, o) { o[0] = -.17; o[1] = st.y + .024; o[2] = st.front + .050; return o; },
  press(st, i, v, o) { o[0] = -WIDE / 2; o[1] = st.y + 2 * TWO.thick + .012 * (1 - smooth((v - V.press + .30) / .30)); o[2] = st.zf - HALF / 2 - .010; return o; },
  pat(st, i, v, o) { o[0] = st.pile[0] + .004; o[1] = st.y + 4 * LAYER; o[2] = st.pile[2] - .012; return o; },
};
// The ways of the hands: [place, when they are there, fingers, palm]; thought out for the left hand, x to the outside for both. A new place begins with a stroke of `d` seconds and a bulge.
const HOLD = 'pinch', FLAT = 'press', LEFT = [
  ['held', V.heap, [-.30, -.78, .55], [-.45, -.30, -.84], .84, [0, .05, -.03]], ['held', V.out, [-.42, -.42, .80], [-.40, -.80, -.45]], ['held', V.hang, [-.42, -.36, .83], [-.35, -.84, -.42]], ['held', V.laid, [-.20, -.58, .79], [-.22, -.78, -.58]],
  ['iron', V.iron0, [-.34, 0, .94], [0, -1, 0], .38, [0, .030, 0]], ['iron', V.iron1, [-.10, 0, .99], [0, -1, 0]], ['held', V.near, [-.20, -.58, .79], [-.22, -.78, -.58], .48, [.01, .030, -.01]], ['held', V.far, [-.24, -.62, .74], [-.20, -.74, -.64]],
  ['edge', V.edge, [-.74, -.50, .45], [-.42, -.86, -.28], .85, [.03, .06, -.02]], ['edge', V.over, [-.62, -.66, .42], [-.52, -.74, -.42]], ['pack', V.press + .14, [-.58, -.48, .66], [-.48, -.82, -.32], .60, [.02, .055, -.05]], ['pack', V.pile, [-.58, -.48, .66], [-.48, -.82, -.32]]],
RIGHT = [
  ['held', V.heap + .04, [-.24, -.78, .58], [-.40, -.34, -.85], .92, [0, .06, -.04]], ['held', V.out, [-.36, -.42, .83], [-.40, -.80, -.45]], ['held', V.hang, [-.42, -.36, .83], [-.35, -.84, -.42]], ['held', V.laid, [-.20, -.58, .79], [-.22, -.78, -.58]],
  ['iron', V.iron0, [-.34, 0, .94], [0, -1, 0], .38, [0, .030, 0]], ['iron', V.iron1, [-.10, 0, .99], [0, -1, 0]], ['held', V.near, [-.20, -.58, .79], [-.22, -.78, -.58], .48, [.01, .030, -.01]], ['held', V.far, [-.24, -.62, .74], [-.20, -.74, -.64]],
  ['crease', V.crease0, [-.60, 0, .80], [0, -1, 0], .36, [0, .030, -.01]], ['crease', V.crease1, [-.34, 0, .94], [0, -1, 0]], ['stay', V.edge, [-.26, -.10, .96], [0, -1, -.1], .26, [0, .014, 0]], ['wait', V.over - .12, [-.45, -.10, .88], [0, -1, -.1], .48, [0, .040, -.02]],
  ['press', V.press - .30, [-.28, 0, .96], [0, -1, 0], .42, [0, .05, 0]], ['pack', V.take - .02, [-.52, -.48, .70], [-.48, -.82, -.32], .40, [.05, .035, -.02]], ['pack', V.pile, [-.52, -.48, .70], [-.48, -.82, -.32]], ['pat', V.pat, [-.20, 0, .98], [0, -1, 0], .30, [.02, .045, 0]]];
// How the trunk would like to stand at those moments: [when, turned to the left, bent, share of the weight on the left foot].
const STANDS = [[V.heap, .30, .20, .72], [V.out, .26, .06, .74], [V.hang, .04, .10, .74], [V.laid, 0, .16, .72], [V.iron0, 0, .20, .70], [V.iron1, 0, .20, .70], [V.near, 0, .20, .72], [V.far, 0, .22, .70], [V.edge, .10, .20, .68], [V.over, -.12, .22, .50], [V.press, -.10, .22, .42], [V.take, -.12, .20, .38], [V.pile, -.32, .18, .30], [V.pat, -.30, .16, .30]];
// They bow to a low table with their back and not with their knees, and stay down while there is something to do there.
const PRICE = { share: .010, pitch: .16, bend: .13, side: .08, turn: .14, roll: .05 };
const LEVEL = { iron: [V.iron0, V.iron1], crease: [V.crease0, V.crease1], press: [V.press, V.press + .05], pat: [V.pat, V.end] };
const TINTS = [[.60, .57, .50], [.36, .43, .50], [.62, .60, .55], [.50, .30, .20], [.42, .46, .38], [.58, .50, .40], [.24, .30, .42]];

const HEAPS = [[.47, .44, .38], [.36, .39, .43], [.50, .42, .35]]; // washing that waits is of all colours: from a few steps away a pale mixture, and the same all the time

const fold = {
  body: 'stand', chest: true, *make(me) {
    const R = dice(me.p.seed * 211 + 31), { on, b } = me, k = b.k, y = on.table + .0006, front = on.reach - .18, zf = front + .010 + L, st = { y, zf, front, heap: on.deep ? [.165, y + .085, front + .47] : [.375, y + .085, on.reach + .045], pile: on.deep ? [-.165, y, front + .47] : [-.385, y, on.reach + .050], out: clamp(1.30 - 2.4 * (y + .165 + L - me.lips + .22), .80, 1.30), /* how steeply it comes out of the heap: whoever is small draws it towards themselves */ key: 0 }, D = st.D = new Stance(me, R, [[.125 * k, R(-.03, 0) * k, R(.10, .22), 0], [-.125 * k, R(-.01, .03) * k, -R(.10, .22), 0]]), ROWS = [LEFT, RIGHT];
    // The attitudes: first as written, then turned to what the wrist likes with the shoulders where they are by then.
    const g = st.g = [0, 1].map(i => ({ held: grip(b, i, HOLD), edge: grip(b, i, HOLD), pack: grip(b, i, HOLD), iron: grip(b, i, FLAT), crease: grip(b, i, FLAT), stay: grip(b, i, FLAT), wait: grip(b, i, 'rest'), press: grip(b, i, FLAT), pat: grip(b, i, FLAT) })), at = [0, 0, 0];
    const att = (i, [name, v, F, N], sh = null) => { const s = i ? -1 : 1, x = w => unit([w[0] * s, w[1], w[2]]), level = N[1] === -1 && F[1] === 0; return spot(me, i, { g: g[i][name], at: [...spots[name](st, i, v, at)], F: x(F), N: x(N), own: .5, under: true, ...(sh ? { sh, loose: level ? [[UP, .55]] : [[UP, .55], [[1, 0, 0], .40], [[0, 0, 1], .35]] } : {}) }); };
    const q = st.q = ROWS.map((rows, i) => rows.map(r => att(i, r).q)), wrist = (i, v) => { const o = place(st, i, v, null); return [...o.p]; }, stands = STANDS.map(([v, turn, bend, w]) => ({ v, on: w, want: { x: 0, y: 0, z: 0, yaw: turn * (on.deep ? .12 : .30), roll: (w - .5) * .22, pitch: .05 + bend * .25, low: .03, bend: bend * .70, turn: turn * (on.deep ? .25 : .55), side: -turn * .10 - (w - .5) * .30, nod: .08, share: .984, aheadL: .02, aheadR: .02 } }));
    st.rows = ROWS; for (const s of stands) { yield; s.t = D.settle(s.want, s.on, [wrist(0, s.v), wrist(1, s.v)], [.95, .95], -.02 * k, PRICE); s.pr = D.sit(s.t); } yield;
    const near = v => stands.reduce((a, s) => abs(s.v - v) < abs(a.v - v) ? s : a), signs = i => { for (let j = 1; j < q[i].length; j++) { let d = 0; for (let c = 0; c < 4; c++) d += q[i][j][c] * q[i][j - 1][c]; if (d < 0) for (let c = 0; c < 4; c++) q[i][j][c] *= -1; } };
    for (const i of [0, 1]) { for (let j = 0; j < ROWS[i].length; j++) { q[i][j] = att(i, ROWS[i][j], joint(near(ROWS[i][j][1]).pr, I.arm[i])).q; } signs(i); yield; } const low = stands.map(s => [s.t.pitch, s.t.bend]); stands.forEach((s, m) => { if (s.v > V.hang && s.v < V.take + .1) ['pitch', 'bend'].forEach((p, c) => { s.want[p] = lerp(s.want[p], (low[m - 1][c] + low[m][c] * 2 + low[m + 1][c]) / 4, .8); }); }); for (const s of stands) { yield; s.t = D.settle(s.want, s.on, [wrist(0, s.v), wrist(1, s.v)], [.95, .95], -.02 * k, PRICE); s.pr = D.sit(s.t); s.cost = D.cost; }
    // The elbows, at the same moments.
    const E = []; for (const i of [0, 1]) { yield; E[i] = together(me, i, stands.map(s => ({ pr: s.pr, s: { ...place(st, i, s.v, null), p: wrist(i, s.v), own: .5, pole: [0, 0, 0], bone: -1 } })), { free: .8 }); } st.strain = E.map(e => e.cost); st.stands = stands; st.E = E;
    // ---- one cloth after the other
    const n = 3, tr = st.tr = new Track(PARTS.map(p => stands.at(-1).t[p] ?? 0)), el = st.el = [0, 1].map(i => new Track([E[i].at(-1)])), H = st.H = [], live = st.live = [0, 1].map(i => { const m = {}; for (const name of new Set(ROWS[i].map(r => r[0]))) m[name] = { name, g: g[i][name], q: new Float64Array([0, 0, 0, 1]), bone: -1, p: [0, 0, 0], pole: [0, 0, 0], own: .5, clip: false, open: false, under: 1, strain: 0, el: { bone: -1, at: [0, 0, 0], turn: 0 } }; return m; }), gz = st.gaze = new Gaze([st.heap[0], y + .10, st.heap[2]], .72, .7), pieces = st.pieces = [];
    H[0] = new Hand(me, 0, live[0].pack); H[1] = new Hand(me, 1, live[1].pat); /* where they were left */ let t = R(.05, .25);
    for (let j = 0; j < n; j++) {
      const f = R(.98, 1.06), rest = j === n - 1 || R.chance(.35) ? R(1.6, 3.2) : R(0, .3), T = v => t + v * f, c = { t, f, d: V.end * f + rest }; pieces.push(c);
      [LEFT, RIGHT].forEach((rows, i) => { let was = rows.at(-1)[0]; rows.forEach(([name, v, , , d, lift]) => { if (name !== was) H[i].to(T(v - d), d * f, live[i][name], { lift, shut: [.15, .95] }); was = name; }); });
      stands.forEach((s, m) => { const before = m ? stands[m - 1].v : V.pat - V.end, d = min(s.v - before, .95) * f; tr.to(T(s.v) - d - .06, d + .02, PARTS.map(p => s.t[p] ?? 0), { k: 1.05 }); for (const i of [0, 1]) el[i].to(T(s.v) - d, d, [E[i][m]], { k: 1 }); });
      const look = (v, p, share = .74, d = .5) => gz.to(T(v), p, share, .7, d); look(0, [st.heap[0], y + .10, st.heap[2]]); look(1.35, [.16, y + .16, zf - .10], .70); look(2.45, [0, y, zf - .03], .74); look(3.55, [0, y, zf - .16], .74); look(4.55, [R.pick(-1, 1) * .11, y, zf - .20], .74); look(5.35, [.03, y, front + .06], .76); look(6.25, [0, y, zf - .05], .74); look(7.35, [-.04, y, zf - HALF], .74); look(7.95, [.19, y, zf - .10], .74); look(8.75, [-.10, y, zf - .10], .74); look(10.25, [st.pile[0], y + .06, st.pile[2]], .74, .6); if (rest > 1) { look(11.65, [R(-1.2, 1.4), me.lips + R(-.1, .25), R(3, 5)], .80, .7); if (rest > 2.2 || R.chance(.5)) gz.to(t + c.d - .75, [st.heap[0], y + .12, st.heap[2]], .74, .7, .6); }
      t += c.d;
    }
    // Every last stroke is over 1.25 s before the round is; the hands wait on the pile.
    st.key = pieces[0].t + V.key * pieces[0].f; const smile = st.smile = new Track([.1]); smile.to(pieces[0].t + 5, 1.5, [R(.2, .5)]); smile.to(pieces[1].t + 3, 1.5, [.08]); smile.to(pieces[2].t + 8, 1.5, [R(.2, .6)]); finish(st, t);
    // A hand that lies flat on something: none of its fingers in the air or in the cloth.
    st.touches = pr => [0, 1].flatMap(i => { const e = H[i].L[H[i].k].s.name; if (!LEVEL[e]) return []; const [a, b] = LEVEL[e]; if (st.v < a || st.v > b) return []; const p = spots[e](st, i, st.v, [0, 0, 0]), top = outside([p[0], p[1] - 5, p[2]]); return touching(me.b, pr, i, [{ a: top, b: [top[0], top[1] + 1e-4, top[2]], r: 5 }]).slice(0, 4).map((d, j) => ['LR'[i] + ' ' + e + ' finger ' + j, d]); }); return st;
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), round = floor(t / st.T), P = st.pieces, n = me.p.seed; let j = P.length - 1; while (j > 0 && P[j].t > u) j--; let v = (u - P[j].t) / P[j].f, no = round * P.length + j; if (u < P[0].t) { v = 0; } st.v = v;
    const r = st.tr.at(u); let share = .98; PARTS.forEach((p, c) => { if (p === 'share') share = r[c]; else S[p] = r[c]; }); S.stay = .8; S.still = 0; S.help = 0; S.balance = 0; S.x += .004 * drift(n + 1, time * .31); S.z += .003 * drift(n + 2, time * .27); S.bend += .010 * drift(n + 3, time * .25); S.turn += .012 * drift(n + 4, time * .20); S.side += .008 * drift(n + 5, time * .18);
    st.D.F.forEach(([x, z, yaw, h = 0], i) => S.foot[i].set(x, z, yaw, h)); S.y = height(me, S, S.foot, max(.8, share)); st.gaze.play(S, u);
    for (const i of [0, 1]) { const a = st.el[i].at(u)[0]; for (const name in st.live[i]) { const s = st.live[i][name]; place(st, i, v, name, s); s.el.turn = a; } st.H[i].play(S, u); }
    // What lies about: the one in hand, the corner of the next in the heap, the heap, the pile that has sunk by one before the next comes on top.
    const c = state(st, v, C2), tint = m => TINTS[((m * 3 + n) % TINTS.length + TINTS.length) % TINTS.length], own = tint(no); if (c.n === 2) S.put('packet', c.at, c.Y, UP, own); else bent(S.put(c.n ? 'half' : 'cloth', c.at, c.Y, UP, own), c.g);
    const d = state(st, 0, C); d.g[0] = -L + TIP * smooth((v - 1.3) / 1.5); bent(S.put('cloth', d.at, d.Y, UP, tint(no + 1)), d.g); S.put('heap', [st.heap[0], st.y, st.heap[2]], [0, 0, 1], UP, HEAPS[n % HEAPS.length]); const sunk = smooth((v - 1.0) / 8.4); for (let m = 1; m <= 4; m++) S.put('packet', [st.pile[0] + .003 * sin(no * 2.1 - m * 2.1), st.y + (4 - m - sunk) * LAYER, st.pile[2] + .003 * cos(no * 1.7 - m * 1.7)], [1, 0, 0], UP, tint(no - m));
    const f = st.smile.at(u)[0]; S.mood = 'work'; S.effort = .03; S.add = Object.assign(st.face9 ??= {}, { smileL: .40 * f, smileR: .36 * f, cheeks: .18 * f });
  },
};
// The bend of a cloth travels in the lengths of its axes (kit.js).
const bent = (t, g) => { const m = t.m; for (let r = 0; r < 12; r += 4) for (let c = 0; c < 3; c++) m[r + c] *= 1 + g[c]; t.narrow = g[3]; return t; };
// Hand i at v: the place it is at by then, or the one with that name: its attitude between two of its moments, and its wrist where the fingers are on the point.
function place(st, i, v, name, o = { p: [0, 0, 0], q: new Float64Array(4) }) {
  const rows = st.rows[i], q = st.q[i]; let j = 0; if (name) { while (rows[j][0] !== name) j++; if (name === 'held' && v > NEXT) v = 0; else if ((name === 'pack' || name === 'pat') && v < 5) v = V.end; /* still on the pile, while the next cloth has begun */ for (let m = j + 1; m < rows.length; m++) if (rows[m][0] === name && rows[m][1] <= v + 1e-6) j = m; } else { while (j + 1 < rows.length && rows[j + 1][1] <= v + 1e-6) j++; name = rows[j][0]; }
  let n = j + 1; while (n < rows.length && rows[n][0] !== name) n++; const f = n < rows.length ? smooth((v - rows[j][1]) / (rows[n][1] - rows[j][1])) : 0, a = q[j], b = n < rows.length ? q[n] : a; let l = 0, s = 0; for (let c = 0; c < 4; c++) s += a[c] * b[c]; for (let c = 0; c < 4; c++) { o.q[c] = lerp(a[c], s < 0 ? -b[c] : b[c], f); l += o.q[c] ** 2; } l = 1 / Math.sqrt(l); for (let c = 0; c < 4; c++) o.q[c] *= l;
  o.g ??= st.g[i][name]; const w = ready(st.g[i][name]).at3; K.rot(o.q, 0, w[0], w[1], w[2], O3); const p = spots[name](st, i, v, o.p); for (let c = 0; c < 3; c++) p[c] -= O3[c]; return o;
}
export const ACTS = { fold };
