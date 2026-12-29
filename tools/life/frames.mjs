// CPU replay of a whole delivery from the walking helper, including jumps.
//   node tools/life/frames.mjs --place pier --day 190 --seconds 3
//   --checks runs just the small distance, delivery, queue, hourly lookup, playground, gesture, shadow, leash and grille tests.
// The ground outside recorded elevations is flat. Pose rows are ready,
// there are no vehicles or GPU uploads, and the camera is above the crowd.
// Timings cover message intake and the CPU work to prepare each picture.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';
import { boxOf, sheetsNear } from '../../src/world/sheets.js';
import { WHY, act } from '../../src/life/acts.js';
import { Stream, PIECE, laid } from '../../src/world/life/stream.js';
import { WAY } from '../../src/life/way.js';
import { END } from '../../src/world/life/net.js';
import { Guests, settleSlots } from '../../src/world/life/residents.js';
import { Doors } from '../../src/world/buildings/swing.js';
import { Distant, eyeDistance } from '../../src/world/life/distant.js';
import { MOVES, M } from '../../src/world/life/styles.js';
import { Playing } from '../../src/world/play/playing.js';
import { Pack } from '../../src/world/play/dogs.js';
import { Walkies } from '../../src/world/play/walkies.js';
import { unpack } from '../bake/pack.mjs';
import { lights } from './lights.mjs';
import { args, ROOT } from './open.mjs';

const place = args.place ?? 'pier', day = +(args.day ?? 190), seconds = +(args.seconds ?? 3);
const site = { pier: [865, -733, 12.5, 22, -24, -170], square: [1093, 1495, 13.5, 35, -25, -60],
  hyde: [2, -70, 14.5, 45, 80, -180], fort: [-5125, -1352, 13.5, 78, -30, -195] };
assert.ok(Object.hasOwn(site, place) && Number.isInteger(seconds) && seconds >= 1 && seconds <= 60);
const [X, Z, hour, height, dx, dz] = site[place], T = (hour - 4) * 3600, reach = 1100;
const dir = args.dir ?? path.join(ROOT, 'public/world/life');
const read = name => unpack(fs.readFileSync(path.join(dir, name + '.bin')));
const about = JSON.parse(fs.readFileSync(path.join(dir, 'about.json')));
const known = new Set(about.days[day].sheets), tall = about.bodies.map(n => /Child/.test(n) ? 1.43 : /Female/.test(n) ? 1.74 : 1.81);

function distances() {
  function check(x, y, z) {
    const a = eyeDistance(x, y, z), b = Math.hypot(x, y, z);
    assert.equal(Math.fround(a), Math.fround(b));
    if (Number.isFinite(b)) assert.ok(Math.abs(a - b) <= b * Number.EPSILON + Number.MIN_VALUE);
    for (const r of [4.5, 13, 25, 36, 48, 95, 105, 175, 1100]) {
      assert.equal(a < r, b < r);
      assert.equal(a > r, b > r);
    }
  }
  for (const x of [0, -0, Number.MIN_VALUE, 1e-290, 1e-160, 1e250, Number.MAX_VALUE, Infinity, NaN]) {
    check(x, 0, -x);
    check(-x, x, x);
    check(x, 1, Infinity);
  }
  for (const r of [4.5, 13, 25, 36, 48, 95, 105, 175, 1100]) {
    for (const w of [1, 1 + Number.EPSILON, 1 - Number.EPSILON]) {
      const v = r * w;
      check(v, 0, 0);
      check(-.6 * v, .8 * v, 0);
      check(2 * v / 3, -v / 3, -2 * v / 3);
    }
  }
  for (let i = 1; i <= 10000; i++) {
    const r = 10 ** (i % 611 - 305);
    check(Math.sin(i) * r, Math.cos(13 * i) * r, Math.sin(71 * i) * r);
  }
}

// The close-contact queries must keep their order, including the same
// walker encountered in two cells. Check both signs at the 2 m edges.
function nearby() {
  const S = new Stream(), own = {}, other = {};
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
    S.take(x * 2, z * 2, 1, 3, own);
    S.take(x * 2 + .35, z * 2 - .2, 2, 4, other);
  }
  S.goes(-4, 0, 1, 4, 0, 3, other, other);
  S.goes(4, 0, 1, -4, 0, 3, own, own);
  const q = [-4, -2, -2 + Number.EPSILON, -0, Number.MIN_VALUE, 2 - Number.EPSILON, 2, 4];
  for (const x of q) for (const z of q) {
    for (const [a, b] of [[x, z], [-x, z], [z, -x], [0, 0]]) {
      const span = Math.max(1, Math.ceil(Math.hypot(a - x, b - z) / 2));
      const cells = new Set();
      for (let i = 0; i <= span; i++) {
        const u = Math.floor((x + (a - x) * i / span) / 2);
        const v = Math.floor((z + (b - z) * i / span) / 2);
        for (let j = u - 1; j <= u + 1; j++) for (let k = v - 1; k <= v + 1; k++) cells.add(j * 65536 + k);
      }
      const want = [];
      for (const key of cells) {
        for (const m of S.moving.get(key) ?? []) if (m[7] !== own) want.push(m);
        for (const r of S.busyAt.get(key) ?? []) if (r[4] !== own) want.push([r[0], r[1], r[2], r[0], r[1], r[3]]);
      }
      const got = S.around(x, z, a, b, 2, 3, own, own);
      assert.deepEqual(got, want);
      for (let i = 0; i < want.length; i++) if (want[i].length === 8) assert.equal(got[i], want[i]);
      assert.deepEqual(S.around(x, z, a, b, 4, 5, own, own), []);
    }
    for (const t of [1, 2, 3, 4]) {
      let low = 9;
      for (const rows of S.busyAt.values()) for (const [u, v, from, to] of rows) {
        if (from < t + 1 && to > t) low = Math.min(low, Math.hypot(u - x, v - z));
      }
      assert.equal(S.gap(x, z, t, t + 1), low);
    }
  }
  S.play = { over: () => true };
  assert.equal(S.gap(0, 0, 4, 5), 0);
  // An exact touch costs nothing. When both sides give the same
  // clearance, the earlier candidate wins. Someone who has left is clear.
  function pass(z, end, companion = false) {
    const p = { x: 0, z: 0, sent: 5, k: 0 }, g = { it: {}, sheet: { name: 'K3' }, who: [p] };
    const q = { x: 0, z: 0, x1: 3, z1: 0, until: 7 };
    const s = { n: 4, C: [1], H: [.5, .97], L: [0, 0], wait: [], W: [[5, 7, 8, 9]] };
    S.around = () => [[3, z, 5, 3, z, end, companion ? g : other]];
    S.dodge(g, p, q, s);
    assert.equal(q.until, 7);
    return q.z1;
  }
  assert.equal(pass(0, 6.5), 0);
  assert.equal(pass(0, 7.5), .6);
  assert.equal(pass(.62, 7.5), 0);
  assert.equal(pass(.46, 7.5), -.3);
  assert.equal(pass(.46, 7.5, true), 0);
}

// Two parties can leave a narrow doorway at the same scheduled time.
// The first one has a second row, whose first step trails its leader.
function departures() {
  const S = new Stream();
  function walk(count, width, t = 60, door = 0) {
    const net = {
      len: [40], kind: [WAY.WALK], dxz: [0, 0, 0, 0], dy: [0, 0],
      at: (e, u) => [40 * u, 0, width, 1, 0, 0], time: () => 36,
      each(e, a, b, visit) { for (const u of [a, .3, b]) visit(u * 40, 0, width, 0, 0); }
    };
    const W = { wk: [END.door << 1 | END.border << 3], wt: [t], wa: [door], wb: [1] };
    const it = { i: 0, f: { W }, walk: true, way: [[0, 0, 1]] };
    const who = Array.from({ length: count }, (_, i) => ({ id: i + 1, x: NaN }));
    const g = { it, who, sheet: { name: 'test', x: 0, z: 0, net }, segs: [], end: t + 38 };
    assert.ok(S.walk(g, t, null));
    return g.segs[0];
  }
  for (const n of [1, 2, 3, 4]) {
    S.clear();
    const first = walk(n, .22), second = walk(2, .22);
    const last = Math.max(...first.W.map(w => w[0]));
    assert.equal(first.T[0], 60);
    assert.equal(second.T[0], last + .85);
    assert.equal(walk(1, .22, 60, 1).T[0], 60);
    assert.equal(walk(1, .22, 90).T[0], 90);
  }
  S.clear();
  const a = walk(3, .7), b = walk(3, .7), c = walk(3, .7);
  assert.deepEqual([a.T[0], b.T[0], c.T[0]], [60, 60, 60]);
  assert.deepEqual([a.side, b.side, c.side], [undefined, 1, -1]);
  assert.equal(walk(1, .7).T[0], a.W[2][0] + .85);
  S.clear();
  assert.equal(walk(1, .22).T[0], 60);
}

// A wait at a crossing shifts the start of the next step. Its timing
// must follow the actual corner, even when the rest of the way is straight.
function crossing() {
  const S = new Stream(), net = {
    len: [6, 8, 6], kind: [WAY.WALK, WAY.SIGNAL, WAY.WALK],
    at: e => [[0, 6, 14][e], 0, 1, 0, 0, 0], time: e => [5, 18, 5][e],
    rim: () => [5.4, 0, 1, 0, 1, 1, 1, 1, 2],
    each(e, a, b, visit) { visit([6, 14, 20][e], 0, 1, 0, 0); }
  };
  const W = { wk: [END.border << 1 | END.border << 3], wt: [10], wa: [0], wb: [1] };
  const it = { i: 0, f: { W }, walk: true, way: [[0, 0, 1], [1, 0, 1], [2, 0, 1]] };
  const g = { it, sheet: { name: 'K3', x: 0, z: 0, lights: new Map([[1, {}]]), net }, who: [{ id: 19, x: NaN }], segs: [], end: 38 };
  S.red = () => 2;
  S.beyond = () => 0;
  assert.ok(S.walk(g, 10, null));
  const s = g.segs[0], i = s.wait.indexOf(1);
  assert.ok(i > 0 && s.hold?.[i] === i && s.X[i] === 5.4);
  for (let k = i + 1; k < s.n; k++) {
    const a = S.place(s, 0, k - 1, []), b = S.place(s, 0, k, []);
    assert.equal(s.T[k], s.T[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]) / s.V[k]);
  }
}

function draw() {
  const camera = new PerspectiveCamera(50, 1.78, .05, 15000), noop = () => {};
  const by = Object.fromEntries(about.bodies.map((v, k) => [v, { k }]));
  const F = Object.assign(Object.create(Distant.prototype), {
    engine: { camera }, room: 0, frame: 1, top: 0, clock: 0, eye: new Vector3(), way: {}, bus: [],
    asked: new Map(), sample: noop, ask: noop, crowd: { A: { by }, more: noop },
    clothes: { pick: () => 0, hair: () => 0 }, high: tall, thing: [], club: [], hands: { n: 0 },
    ready: new Uint8Array(tall.length * MOVES.length).fill(1), gait: new Float32Array(tall.length * 2).fill(1.3),
    men: new Float32Array(32768 * 16), tMen: { clearUpdateRanges: noop, addUpdateRange: noop }
  });
  F.need(512);
  return F;
}

function settling() {
  const F = draw();
  function alpha(s) {
    const i = F.who.subarray(0, F.n).indexOf(s);
    return i < 0 ? 0 : F.alpha[i];
  }
  for (const hz of [60, 120, 240]) {
    // A jump, then a second visit with the same backing storage.
    for (const t of [100, 10]) {
      for (const [s, a] of [t, t + 2, t - .175, t - 2, t + .5].entries()) {
        F.come(s, 0, 1, a);
        for (let i = 0; i < 3; i++) F.piece(s, M.walk, s, 1, -20 + i, a + i, s, 1, -19 + i, a + i + 1, 0);
      }
      F.go(2, t + 1);
      F.go(3, t);
      F.go(4, t + 2);
      const frame = clock => { F.dt = 1 / hz; F.clock = clock; F.flush(); };
      settleSlots(F, t);
      assert.equal(F.on[3], 0);
      assert.ok(F.reuse);
      const free = F.reuse;
      settleSlots(F, t);
      assert.equal(F.reuse, free);
      frame(t);
      assert.deepEqual([alpha(0), alpha(1), alpha(2), alpha(3), alpha(4)], [1, 0, .5, 0, 0]);
      frame(t + .675);
      assert.equal(alpha(4), .5);
      settleSlots(F, t + .675);
      frame(t + .675);
      assert.equal(alpha(4), .5);
      assert.equal(alpha(1), 0);
      frame(t + 2.175);
      assert.deepEqual([alpha(1), alpha(2), alpha(4)], [.5, 0, .5]);
    }
  }
}

function growth() {
  const F = draw(), who = new Map(), body = about.bodies.slice().reverse();
  F.arrivals([13, 7, 129, 180, 91], 90, 4, body, who);
  F.piece(13, M.walk, 1, 2, 3, 5, 4, 5, 6, 8, 0);
  const saved = F.Q.slice(), rows = [];
  for (let k = 16622; k >= 512; k--) rows.push(k, 2 * k, 1, 180, 92);
  let copies = 0;
  const need = F.need;
  F.need = function (n) { if (n > this.room) copies++; need.call(this, n); };
  F.arrivals(rows, 90, 4, body, who);
  assert.equal(copies, 1);
  assert.ok(F.room >= F.top && F.room <= 19000);
  assert.equal(F.top, 16623);
  assert.equal(who.get(13), 7);
  assert.equal(F.body[13], body.length - 2);
  assert.equal(F.a0[13], 5);
  assert.equal(F.a1[16622], Infinity);
  assert.equal(F.on[511], 0);
  assert.deepEqual(F.Q.subarray(0, saved.length), saved);
  F.dt = 1 / 60;
  F.go(13, 6);
  F.clock = 6.2;
  F.flush();
  assert.equal(F.on[13], 1);
  F.clock = 6.5;
  F.flush();
  assert.equal(F.on[13], 0);
  assert.equal(F.n, 0);
  F.arrivals([13, 11, 2, 185, 93], 90, 4, null, who);
  assert.equal(F.many[13], 0);
  assert.equal(who.get(13), 11);
  assert.equal(F.a0[13], 7);
  assert.equal(F.a1[13], Infinity);
  F.piece(13, M.idle, 2, 1, -15, 7, 2, 1, -15, 8, 0);
  F.clock = 7.5;
  F.flush();
  assert.equal(F.n, 1);
  assert.equal(F.who[0], 13);
  assert.deepEqual([F.x[13], F.y[13], F.z[13]], [2, 1, -15]);
}

// Fill all 16 positions per person, including rollover. Check that
// discarded continuations return to the pool only once.
function queues() {
  const F = draw(), width = 13, ring = 16, n = F.room;
  function partition() {
    const seen = new Set();
    const count = i => {
      assert.ok(i > 0 && i < F.nextRow && i % width === 0 && !seen.has(i));
      seen.add(i);
    };
    for (let s = 0; s < F.top; s++) if (F.on[s]) {
      for (let j = 1; j < F.many[s]; j++) count(F.queue[s * ring + (F.head[s] + j) % ring]);
    }
    for (let i = F.reuse; i; i = F.pool[i]) count(i);
    assert.equal(seen.size + 1, F.nextRow / width);
  }
  function fill(s) {
    F.come(s, 0, 1, 0);
    for (let i = 0; i < 20; i++) F.piece(s, M.walk, i, 1, -30, i, i + 1, 1, -30, i + 1, Math.PI / 2);
    assert.equal(F.many[s], ring);
    assert.equal(F.head[s], 4);
  }
  function frame(clock) {
    F.dt = 1 / 120;
    F.clock = clock;
    F.flush();
    partition();
  }
  for (let s = 0; s < n; s++) fill(s);
  frame(4.5);
  assert.equal(F.x[0], 4.5);
  const full = F.pool;
  assert.equal(full.length, (1 + n * (ring - 1)) * width);
  fill(n);
  assert.ok(F.pool.length > full.length);
  const grown = F.pool;
  F.relay([-1, -35, 21, -25], () => 1, () => 1.125);
  // Turn half way through a future piece, replacing the rest.
  F.piece(0, M.walk, 7.5, 1.125, -30, 7.5, 6, 1.125, -30, 9, -Math.PI / 2);
  F.go(1, 4.5);
  F.come(2, 0, 1, 4.5);
  F.piece(2, M.idle, 2, 1, -20, 4.5, 2, 1, -20, 9, 0);
  frame(7.25);
  assert.deepEqual([F.x[0], F.y[0], F.y[n], F.x[2]], [7.25, 1.125, 1.125, 2]);
  assert.equal(F.on[1], 0);
  frame(8.25);
  assert.equal(F.x[0], 6.75);
  for (let s = 0; s <= n; s++) F.go(s, 8.25);
  frame(9);
  assert.equal(F.count, 0);
  // Rewind after departures and again after a hard cut. Neither
  // delivery should retain old pieces or allocate more backing space.
  for (const cut of [false, true]) {
    if (cut) F.clear();
    for (let s = n; s >= 0; s--) fill(s);
    frame(4.5);
    assert.ok(F.pool === grown);
    assert.deepEqual([F.x[0], F.y[0], F.x[n]], [4.5, 1, 4.5]);
  }
}

// Future hours may still be open after the clock goes back. Use actual
// starts, even for a trip carried over from the preceding hour.
function hours() {
  const s = new Stream(), dogs = new Walkies(), home = WHY.indexOf('home');
  const ids = new Uint32Array([0, 1, 24, 26, 4294967295]), empty = [];
  const page = (h, id, wt, ww, wm, wq, st = [], sw = [], sm = [], sq = []) => {
    const f = laid('E2', h, { id }, {
      wt, ww, wm, wq, wn: wt.map(() => 255), wx: wt.map(() => 0), wy: wt.map(() => home)
    }, { st, sw, sm, sq, sx: st.map(() => act.dog) });
    s.files.set(h, f);
    return f;
  };
  page(3, empty, [], [], [], []);
  const next = page(1, ids, [3596, 3640], [0, 4], [2, 1], [1, 2, 1]);
  const current = page(0, ids, [3596], [0], [2], [1, 2], [3550, 3596], [2, 2], [1, 1], [1, 1]);
  assert.deepEqual([...current.by.get(1)], [0, -1, -2]);
  assert.equal(next.by.get(ids[4]), 1);
  for (const id of [-1, 2, 25, 26, 4294967296]) assert.equal(next.by.get(id), undefined);
  assert.equal(s.after(1, 3595, 3596), null);
  const first = s.after(1, 3596, 3597);
  assert.ok(first.walk && first.f === next && first.i === 0);
  s.begun.set(s.key(first), 3650);
  const stay = s.after(1, 3596, 3597);
  assert.ok(!stay.walk && stay.f === current && stay.i === 1);
  assert.ok(dogs.along(s, first, 1));
  assert.equal(s.after(1, 3597, 3640), null);
  assert.equal(s.after(1, 3597, 3641).i, 1);
  // Crossing 65,535 rows must leave the last row addressable.
  const big = Uint32Array.from({ length: 65536 }, (_, i) => i);
  const many = page(2, big, [7200], [65535], [0], []);
  assert.equal(many.by.get(65535), 0);
  // Separate limits for signed event codes, absolute row numbers and
  // offsets into concatenated turns. Exercise both sides of each.
  for (const [n, turns] of [[32767, 65534], [32768, 65535], [32769, 65536]]) {
    const id = Uint32Array.from({ length: n }, (_, i) => i);
    const alone = new Uint8Array(n), wn = new Uint8Array(n).fill(2);
    wn[0] = turns - (n - 1) * 2;
    const f = laid('E2', 0, { id },
      { wt: id, ww: id, wm: alone, wq: [], wn, wc: new Uint8Array(turns) },
      { st: id, sw: id, sm: alone, sq: [] });
    assert.equal(f.cf[n], turns);
    assert.deepEqual([...f.by.get(n - 1)], [n - 1, -n]);
  }
}

// Without court data the only obstacles are the three landmark playgrounds.
// Compare with the full list, including points right at the limits.
function playgrounds() {
  const p = new Playing({ grounds: [{ x: -120, z: 40, kit: [] }, { x: -100, z: 40, kit: [] }] });
  function check(x, z) {
    let best = null, low = 24, over = false;
    for (const g of p.list) {
      const d = Math.hypot(x - g.x, z - g.z);
      if (d < low) { low = d; best = g; }
      if (Math.abs(g.x - x) < 30 && Math.abs(g.z - z) < 30)
        for (const [u, v, r] of g.rounds) if (Math.hypot(u - x, v - z) < r) over = true;
    }
    assert.equal(p.ground(x, z), best);
    assert.equal(p.over(x, z), over);
  }
  for (const g of p.list) {
    for (const d of [0, 24, 30, -24, -30]) { check(g.x + d, g.z); check(g.x, g.z + d); }
    for (const [x, z, r] of g.rounds) { check(x, z); check(x + r, z); check(x, z - r); }
  }
  check(-110, 40); // equally near both, in input order
  p.clear();
  check(-110, 40);
  p.set();
  assert.equal(p.ground(-110, 40), null);
}

// A standing gesture can still move, for example during a short approach.
// Its previous position must follow the same timing as the current one.
function gestures() {
  const F = draw(), cam = F.engine.camera;
  cam.position.set(0, 2, 8);
  cam.lookAt(0, 1, 0);
  cam.updateMatrixWorld();
  for (let m = 0; m < M.sit; m++) {
    F.come(m, 0, 1, -1);
    F.piece(m, m, -1, 0, 0, 0, 1, .5, 0, 2, 0);
  }
  F.clock = 1;
  F.dt = 1 / 60;
  F.flush();
  assert.equal(F.n, M.sit);
  for (let i = 0; i < F.n; i++) {
    assert.equal(F.men[i * 16], 0);
    assert.equal(F.men[i * 16 + 1], .25);
    assert.equal(F.men[i * 16 + 4], Math.fround(-F.dt));
    assert.equal(F.men[i * 16 + 5], Math.fround(.25 - .25 * F.dt));
  }
}

// Compare the exact distance at each side of the two shadow limits,
// using the rounded positions that the renderer actually sends.
function shadows() {
  const F = draw(), cam = new OrthographicCamera(-11, 11, 11, -11, .1, 1200);
  const eye = new Vector3(0, .9, 0), rows = [];
  F.engine.shadows = { cams: [cam] };
  F.casts = [{ begin() {}, put(part, i) { rows.push([part, i]); }, end() {} }];
  for (const [x, z] of [[1, 0], [.6, .8]]) {
    cam.position.set(400 * x, .9, 400 * z);
    cam.lookAt(eye);
    cam.updateMatrixWorld();
    for (const width of [22, 30, 84, 100, 300, 700]) {
      cam.left = -width / 2;
      cam.right = width / 2;
      cam.updateProjectionMatrix();
      const expected = [];
      rows.length = F.n = 0;
      for (const limit of [14, 170, 171]) for (const sign of [-1, 1]) for (const delta of [-.0001, 0, .0001]) {
        const i = F.n++, q = i * 16, v = sign * (limit + delta);
        F.who[i] = i;
        F.alpha[i] = .5;
        F.held[i] = .5;
        F.men[q] = v * x;
        F.men[q + 2] = v * z;
        const d = Math.hypot(F.men[q], 0, F.men[q + 2]);
        if (width < 700 && d <= 170) expected.push([width < 30 && d < 14 ? 0 : width < 100 ? 1 : 2, i]);
      }
      F.shadow(cam, eye);
      assert.deepEqual(rows, expected);
    }
  }
}

// The visible slot list stays ordered even if a worker reply arrives
// out of order, replaces a slot, or causes a buffer to grow between draws.
function owners() {
  const F = draw(), pack = Object.assign(Object.create(Pack.prototype), { folk: F });
  const cam = F.engine.camera;
  cam.position.set(0, 2, 8);
  cam.lookAt(0, 1, 0);
  cam.updateMatrixWorld();
  const join = s => {
    F.come(s, 0, 1, -1);
    F.piece(s, M.walk, 0, 0, 0, 0, 1, 0, 0, 2, 0);
  };
  const rows = ids => {
    assert.deepEqual([...F.who.subarray(0, F.n)], ids);
    for (const s of [0, 1, 2, 3, 5, 63, 897, 898]) assert.equal(pack.ownerRow(s), ids.indexOf(s));
  };
  for (const s of [63, 0, 5, 2]) join(s);
  F.dt = 1 / 60;
  F.flush();
  rows([0, 2, 5, 63]);
  F.go(2, 0);
  F.held[5] = 1;
  join(897);
  rows([0, 2, 5, 63]);
  F.clock = 1;
  F.flush();
  rows([0, 63, 897]);
  join(2);
  F.flush();
  rows([0, 2, 63, 897]);
  F.clear();
  F.flush();
  rows([]);
}

// Worker times are absolute seconds of the day. The view clock can pause,
// seek or reverse. Simultaneous visitors must never shut each other out.
function grilles() {
  const S = new Stream(), sheet = { x: 0, z: 0, net: { dxz: [0, .35], dy: [500] } };
  const s = { threshold: { from: 0, to: 0 }, i: [0], n: 4, T: [104, 106, 106.5, 108], W: [] };
  for (let i = 0; i < 3; i++) {
    s.i[0] = i;
    S.guest(sheet, s, 0, s.T[i + 1]);
  }
  assert.deepEqual(S.guests, [[0, 10, .35, 104, 106], [0, 10, .35, 106.5, 108]]);
  const contacts = [...S.guests, [0, 10, .35, 105.8, 107]];
  S.step(112, 0, 0);
  assert.equal(S.guests, null);
  const leaf = { kind: 'home', a: [.5, 0], b: [-.5, 0], n: [0, 1], y0: 10, y1: 12,
    out: 1, w: 1, hinge: 0, leaves: 1, gate: { a: [.6, 1.2], b: [-.6, 1.2], y0: 10, y1: 12, leaves: 1 } };
  const eye = { x: 1, y: 12, z: 5 };
  const run = (rate, irregular = false) => {
    const doors = new Doors(), v = new Guests(), sf = { homes: { doors } };
    doors.come('test', {}, [leaf]);
    const d = doors.all[0], shown = [], step = (t, dt) => {
      doors.update(dt);
      v.update(sf, eye, t + 20);
      return d.open;
    };
    assert.equal(step(5, 0), 0);
    v.take({ epoch: 3, guests: contacts, zero: 100 }, 20, 3);
    v.take({ epoch: 2, guests: null, zero: 100 }, 20, 3);
    let last = 2;
    for (let j = 2 * rate; j <= 10 * rate; j++) {
      if (irregular && j % 4 && (j * 17 + 37) % 11 < 6) continue;
      const t = j / rate, a = step(t, t - last);
      last = t;
      if (j % (rate / 60) === 0) shown.push(a);
      if (t >= 4 && t <= 8.35) assert.equal(a, 1);
      if (t <= 3 || t >= 9.61) assert.equal(a, 0);
    }
    assert.equal(step(5, 0), 1);
    assert.equal(step(3.5, 0), shown[90]);
    assert.equal(step(5, 0), 1);
    doors.waitForGate(d, .25, true);
    v.rows = null;
    assert.equal(step(5, 1 / rate), 1);
    doors.pass(50, 10, 0);
    assert.equal(step(11, 2), 0);
    return shown;
  };
  const fixed = run(60);
  assert.ok(fixed[90] > 0 && fixed[90] < 1);
  assert.deepEqual(run(120), fixed);
  assert.deepEqual(run(240), fixed);
  assert.deepEqual(run(240, true), fixed);
  // Only an explicitly marked residence can use the inward leaf.
  // Ordinary movement or a station flight alone leaves it closed.
  const doors = new Doors(), v = new Guests(), sf = { homes: { doors } };
  doors.come('home', {}, [{ ...leaf, out: 0, gate: undefined }]);
  const door = doors.all[0];
  function check(rows, t, expected) {
    doors.update(0);
    v.take({ epoch: 1, zero: 100, guests: rows }, 0, 1);
    v.update(sf, eye, t);
    assert.equal(door.open, expected);
  }
  check(contacts, 5, 0);
  sheet.net.flights = new Map([[0, []]]);
  s.i[0] = 0;
  S.guest(sheet, s, 0, 106);
  check(S.guests, 5, 0);
  sheet.net.dclear = [118];
  s.i[0] = 2;
  S.guest(sheet, s, 0, 108);
  assert.deepEqual(S.guests.at(-1), [0, 10, .35, 106.5, 108, true]);
  check(S.guests, 7.8, 1);
  check(S.guests, 6.5, 1);
  check(S.guests, 10, 0);
}

async function capture() {
  const S = new Stream({ reach, most: 9000 }), plan = await lights();
  if (plan) S.setLights(plan, 0);
  const played = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/play.json')));
  S.play = new Playing(played);
  S.walkies = new Walkies();
  S.walkies.set(played.spots);
  S.play.high = tall;
  S.play.slim = about.bodies.map(n => /Female/.test(n));
  S.kids = new Set(about.bodies.flatMap((n, i) => /Child/.test(n) ? [i] : []));
  S.zero = T;
  S.addFolk(await read('folk/' + day));
  S.jump(T, X, Z);
  S.step(T, X, Z);
  const gap = name => {
    const [x, z, u, v] = boxOf(name);
    return Math.hypot(Math.max(x - X, 0, X - u), Math.max(z - Z, 0, Z - v));
  };
  const h = Math.floor(T / 3600);
  const sheets = sheetsNear(X, Z, reach).filter(n => known.has(n)).sort((a, b) => gap(a) - gap(b));
  for (const name of sheets) {
    S.addNet(name, await read(name + '/net'));
    S.addHour(name, h, await read([name, day, h].join('/')));
  }
  const messages = [];
  for (let i = 0; i < 5 * (1 + seconds); i++) {
    const { n, pieces, come, go } = S.step(T + i / 5, X, Z);
    messages.push({ pieces: pieces.slice(0, n * PIECE), come: Float64Array.from(come.flat()), go: go.map(v => v.slice()) });
  }
  return messages;
}

function replay(messages, hz) {
  const F = draw(), camera = F.engine.camera, who = new Map(), hash = createHash('sha256');
  const times = [];
  let active = new Float64Array(0);
  let ms = 0, shown = 0, count = 0;
  function take({ come, pieces, go }) {
    const t = performance.now();
    F.arrivals(come, T, 0, about.bodies, who);
    ms += performance.now() - t;
    for (let i = 0; i < pieces.length; i += PIECE) {
      const y = j => pieces[j] > -9000 ? pieces[j] : 0;
      F.piece(pieces[i], pieces[i + 1], pieces[i + 2], y(i + 4), pieces[i + 3], pieces[i + 5],
        pieces[i + 6], y(i + 8), pieces[i + 7], pieces[i + 9], pieces[i + 10], pieces[i + 11]);
    }
    for (const [s, t] of go) F.go(s, t - T);
  }
  for (let i = 0; i < hz * (1 + seconds); i++) {
    const t = i / hz;
    if (i % (hz / 5) === 0) take(messages[5 * i / hz]);
    camera.position.set(X + Math.sin(.35 * t) * 3, height, Z);
    camera.lookAt(X + dx + Math.sin(t * 1.1) * 28, height - 18, Z + dz);
    camera.updateMatrixWorld();
    F.clock = t;
    F.dt = 1 / hz;
    const start = performance.now();
    F.flush();
    if (i < hz) continue;
    times.push(performance.now() - start);
    shown += F.n;
    count += F.count;
    if (i % (hz / 4) === 0) {
      // Expired slots keep their final subframe until reuse. Compare
      // membership first, then every live position and ring cursor.
      hash.update(F.on.subarray(0, F.top));
      if (active.length < 5 * F.top) active = new Float64Array(5 * F.top);
      let k = 0;
      for (let s = 0; s < F.top; s++) if (F.on[s]) {
        active[k++] = F.x[s];
        active[k++] = F.y[s];
        active[k++] = F.z[s];
        active[k++] = F.head[s];
        active[k++] = F.many[s];
      }
      hash.update(active.subarray(0, k));
      hash.update(F.who.subarray(0, F.n));
      hash.update(F.see.subarray(0, F.n));
    }
  }
  assert.ok(shown && count >= shown && F.top <= F.room);
  const resident = Object.values(F).reduce((a, v) => a + (v?.byteLength ?? 0), 0) - F.men.byteLength;
  times.sort((a, b) => a - b);
  const quantile = p => times[Math.floor(times.length * p)].toFixed(3);
  console.log(place, day, hz, 'Hz, active', Math.round(count / times.length), 'drawn', Math.round(shown / times.length),
    'slots', F.top, 'reserved', F.room, 'direct arrays without texture', resident,
    'bytes, arrival ms', ms.toFixed(2), 'flush ms median', quantile(.5), 'p95', quantile(.95));
  return hash.digest('hex');
}

distances();
nearby();
departures();
crossing();
growth();
queues();
settling();
hours();
playgrounds();
gestures();
shadows();
owners();
grilles();
if (args.checks) {
  console.log('Distances, neighbours, crossings, arrivals, motion queues, settling, hour lookups, playgrounds, gestures, shadows, leash owners, grilles and time jumps passed');
} else {
  const messages = await capture();
  const reference = replay(messages, 60);
  for (const hz of [120, 240]) assert.equal(replay(messages, hz), reference, 'same positions at ' + hz + ' Hz');
  console.log('Positions, visibility and active pieces match every quarter second');
}
