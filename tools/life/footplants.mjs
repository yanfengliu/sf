// node tools/life/footplants.mjs   (add --turns for seven representative bodies)
// Measure the contact on the actor's sole from the actual half-float
// matrices. The route arrives before or after the row with its measured
// stride. Test changes of speed, a cut across two pieces, stopping, a
// hill, turning, giving way and a walk far from the coordinate origin.
import assert from 'node:assert/strict';
import { DataUtils, PerspectiveCamera, Vector3 } from 'three';
import { Build, ROW } from '../../src/world/assets/folk/pose.js';
import { M, MOVES } from '../../src/world/life/styles.js';
import { Distant } from '../../src/world/life/distant.js';
import { pose, FRAMES, FIRST, PER } from '../../src/world/life/poses.js';
import { C, items, people, noop, sole } from './testBodies.mjs';

function atlas(v,m) {
  const g = pose(C, v, m);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}

// The same pose rows and piece queue as the city. Leave out the renderer.
const camera = new PerspectiveCamera(56, 1.8, .04, 1000);
camera.position.set(0, 6, 9);
camera.updateMatrixWorld();
const F = Object.assign(Object.create(Distant.prototype), {
  engine: { camera }, room: 0, frame: 1, clock: 0, top: 0, sits: false, asked: new Map(), sample: noop, ask: noop, bus: [],
  crowd: { more: noop }, clothes: { pick: () => 0, hair: () => 0 }, eye: new Vector3(), way: { x: 0, z: 0, turn: 0 },
  support: new Uint8Array(people.length * 4),
  ready: new Uint8Array(people.length * MOVES.length), gait: new Float32Array(people.length * 2),
  hands: { n: 0 }, men: new Float32Array(16384), tMen: { clearUpdateRanges: noop, addUpdateRange: noop },
  thing: [], club: [], high: items.map(it => it.H)
});
const contacts = {}, stance = {}, turns = {};
const stat = [[], []], feet = [[], []];
function cycle(v, m) {
  const b = new Build(v.it, 1), { rows, gait, support } = atlas(v, m), N = FRAMES[m], mats = Float32Array.from(rows, DataUtils.fromHalfFloat);
  assert(gait > .3 && gait < 4 && mats.every(Number.isFinite));
  const index = m === M.walk ? 0 : 1;
  if (index) F.support.set(support, 4 * v.k);
  for (let s = 0; s < 2; s++) {
    let prev, first = N, last = 0;
    for (let i = 0; i <= N; i++) {
      const p = [0, 1, 2].map(j => sole(b, s, j, mats, (i % N) * ROW));
      const local = i - s * N / 2;
      if (index && local >= 0 && local < N / 2 && p.some(q => Math.abs(q[1]) < .0005)) {
        first = Math.min(first, local); last = Math.max(last, local);
      }
      for (const q of p) q[2] += gait * i / N;
      if (prev) for (let j = 0; j < 3; j++) {
        const a = prev[j], c = p[j];
        if (Math.abs(a[1]) < .0005 && Math.abs(c[1]) < .0005) feet[index].push(Math.hypot(c[0] - a[0], c[2] - a[2]));
      }
      prev = p;
    }
    if (index) {
      assert(first < last);
      assert.equal(support[2 * s], first);
      assert.equal(support[2 * s + 1], last);
    }
  }
  // Check the closest passing of heel, ball and toe, including the
  // times between rows and from the last frame back to the first.
  if (index) {
    const shoe = (s, i) => [0, 1, 2].map(j => sole(b, s, j, mats, (i % N) * ROW));
    for (let i = 0; i < N; i++) {
      const left = shoe(0, i), right = shoe(1, i), L = shoe(0, i + 1), R = shoe(1, i + 1);
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
        const d = left[j].map((v, axis) => v - right[k][axis]), [x, y, z] = d;
        const [dx, dy, dz] = L[j].map((v, axis) => v - R[k][axis] - d[axis]);
        let lo = 0, hi = 1;
        if (dy) {
          const a = (-.035 - y) / dy, c = (.035 - y) / dy;
          lo = Math.max(0, Math.min(a, c));
          hi = Math.min(1, Math.max(a, c));
          if (lo > hi) continue;
        } else if (Math.abs(y) > .035) continue;
        const t = Math.max(lo, Math.min(hi, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
        assert(Math.hypot(x + t * dx, z + t * dz) >= .06, 'heel and toe too close');
      }
    }
  }
  return { gait, b, mats };
}
function simulate(v, m, data, hz, k, early, side = false, grade = 0, far = 0, pivot = 0, phase, range = 10, full = false) {
  const { gait } = data, index = m === M.walk ? 0 : 1, stride = gait * k;
  const key = v.k * 2 + index, s = 0, z = far, top = index ? 5.1 : 1.85;
  F.gait[key] = early ? 1.3 : gait;
  F.come(s, v.k, k, -1);
  // Set the full-speed trials by the phase at the bend on the graded path.
  if (phase !== undefined) F.step[s] = full ? ((phase - top * Math.hypot(1, grade) / stride) % 1 + 1) % 1 : phase;
  F.piece(s, m, 0, 0, z, 0, 0, grade * top, z + top, 1, 0);
  const heading = pivot * Math.PI / 2, speed = (full ? 1 : .4) * top;
  const dx = speed * Math.sin(heading), dz = speed * Math.cos(heading);
  F.piece(s, m, 0, grade * top, z + top, 1, dx, grade * (top + dz), z + top + dz, 2, heading);
  if (!full) {
    // Change the last part halfway along a queued piece, then wait.
    const X = dx * .5, Y = grade * (top + dz * .5), Z = z + top + dz * .5;
    F.piece(s, m, X, Y, Z, 1.5, X, Y, Z, 1.8, heading);
  }
  F.gait[key] = gait;
  camera.position.set(.08, side ? 1.6 : 5, z + (side ? 1.8 : range));
  measure(v, m, data, hz, k, { side, grade, far, pivot, phase, range, full });
}

// K3. In the first route a fraction of a degree left from a bend
// used to turn the hips the opposite way from the planted foot.
// In the second the same shoe spans opposite cross slopes.
const routes = [
  { id: 'Male_Adult_09', k: .98666668, phase: .2238761, from: 40, to: 44, limit: .002, places: [
    [1040.22998047, 3.51513167, -670.68054199, 37.32332611],
    [1037.67956543, 3.55326092, -665.83355713, 41.32785416],
    [1037.65368652, 3.55084713, -665.41186523, 41.88986206],
    [1038.07238770, 3.55039618, -665.00738525, 42.66425705],
    [1036.57043457, 3.55186078, -666.46514893, 44.31899643]
  ] },
  { id: 'Male_Adult_20', k: .97666669, phase: .85442555, from: 8.5, to: 12, limit: .020, places: [
    [1065.73754883, 3.61826138, -645.45684814, 7.98574448],
    [1064.53918457, 3.67511840, -647.50970459, 10.11147594],
    [1063.26696777, 3.63299374, -647.98065186, 11.29703426],
    [1061.22888184, 3.64286265, -647.37811279, 13.15450096]
  ] }
];
function replay(v, data, hz, route) {
  const { k, phase, places } = route;
  F.come(0, v.k, k, -1);
  F.gait[v.k * 2] = data.gait;
  F.step[0] = phase;
  for (let i = 1; i < places.length; i++) {
    const a = places[i - 1], b = places[i];
    F.piece(0, M.walk, ...a, ...b, Math.atan2(b[0] - a[0], b[2] - a[2]));
  }
  camera.position.set(places[1][0], 9, places[1][2] + 18);
  measure(v, M.walk, data, hz, k, { phase, route });
}

function measure(v, m, { gait, b, mats }, hz, k, { side, grade, far, pivot, phase, range, full, route }) {
  const index = m === M.walk ? 0 : 1, N = FRAMES[m], stride = gait * k, s = 0;
  F.ready[v.k * MOVES.length + m] = 1;
  const turn = full && [hz, index ? 'run' : 'walk', grade ? 'hill' : 'level'].join('/');
  const planted = [];
  let old, slip = 0;
  camera.updateMatrixWorld();
  F.eye.copy(camera.position);
  for (let i = (route?.from ?? 0) * hz; i <= Math.floor((route?.to ?? 1.79) * hz); i++) {
    F.clock = i / hz; F.dt = 1 / hz; F.flush();
    assert.equal(F.n, 1);
    const a = F.men, base = v.k * PER + FIRST[m];
    const c = ((a[8] & 16383) - (base & 16383) + a[10]) / N;
    const x = F.x[s], y = F.y[s], z = F.z[s];
    if (old) {
      // A route can bend between two frames. Count both sides of the turn.
      let travel = Math.hypot(x - old.x, y - old.y, z - old.z);
      if (route && F.Q[0] > F.clock - F.dt && F.Q[0] < F.clock) {
        const [,, px, py, pz] = F.Q;
        travel = Math.hypot(x - px, y - py, z - pz) + Math.hypot(old.x - px, old.y - py, old.z - pz);
      }
      const error = ((c - old.c + 1.5) % 1 - .5) * stride - travel;
      if (phase === undefined) stat[index].push(Math.abs(error));
      else assert(Math.abs(error) < .00025);
    }
    const O = Math.floor(c * N), h = c * N - O, o = (O + 1) % N;
    const soles = [];
    for (let u = 0; u < 2; u++) for (let q = 0; q < 3; q++) {
      const p0 = sole(b, u, q, mats, O * ROW), p1 = sole(b, u, q, mats, o * ROW);
      const xyz = p0.map((x, j) => k * (x + (p1[j] - x) * h));
      // Exclude a shoe in the air, including its approach to the floor.
      if (Math.abs(p0[1]) > .0005 || Math.abs(p1[1]) > .0005) { soles.push(null); continue; }
      // Read the two optional corrections as the vertex shader does.
      if (a[12] < 0) {
        const j = (u - 1 - a[12]) * 4, [px,,pz] = xyz;
        xyz[0] = px * a[j] + pz * a[j+1] + a[j+2];
        xyz[2] = pz * a[j] - px * a[j+1] + a[j+3];
      }
      const cs = Math.cos(a[3]), sn = Math.sin(a[3]), W = new Vector3(cs * xyz[0] + sn * xyz[2], xyz[1], -sn * xyz[0] + cs * xyz[2]);
      if (a[14] || a[15]) {
        const rot = new Vector3(a[15], 0, -a[14]), cross = rot.clone().cross(W);
        W.add(cross).addScaledVector(rot.clone().cross(cross), 1 / (1 + Math.sqrt(1 - rot.lengthSq())));
      }
      W.add(new Vector3(a[0],a[1],a[2]));
      soles.push(W);
      const j = soles.length - 1, prev = old?.soles[j];
      if (!prev) planted[j] = W;
      if (prev) {
        const d = W.distanceTo(prev), key = (side ? 'pass' : grade ? 'grade' : range === 32 ? 'outer' : pivot ? 'turn' : far ? 'far' : 'level') + index;
        // Slow drift can pass a frame-to-frame limit, especially at 240 Hz.
        // Keep the first point of each continuous contact as a second check.
        const total = W.distanceTo(planted[j]);
        if (route) slip = Math.max(slip, total);
        else if (full) turns[turn] = Math.max(turns[turn] ?? 0, total);
        else stance[key] = Math.max(stance[key] ?? 0, total);
        if (phase === undefined) (contacts[key] ??= []).push(d);
        else assert(d < (index ? .003 : route ? .002 : .001), 'shoe slip on ' + (route?.id || turn || key));
      }
    }
    if (full || route) for (let l = 0; l < 3; l++) for (let r = 3; r < 6; r++) {
      if (soles[l] && soles[r]) assert(soles[l].distanceTo(soles[r]) > .04 * k, 'planted shoes crossed');
    }
    old = { x, y, z, c, soles };
  }
  if (route) {
    console.log(hz, 'Hz K3', v.id, 'full contact, worst mm', (slip * 1000).toFixed(3));
    assert(slip > 0 && slip < route.limit, 'sliding on ' + route.id);
  }
}

// The same room must remain for nearby feet, even when the farthest
// walker is visited first. Slots deliberately differ from draw indices.
function priority() {
  const n = 160, who = Int32Array.from({ length: n }, (_, i) => n - i - 1);
  const pivot = Distant.prototype.pivot, body = new Uint8Array(n);
  const turn = d => {
    const F = { who, body, bends: 0, outerTurns: 0 };
    pivot.call(F, who[0], 0, M.walk, .15, .08, 0, .006, .005, .012, 1.3, 1, true, d);
    assert.equal(F.bends, 1);
    return F.pen.subarray(0, 8);
  };
  const full = turn(24.999), half = turn(38), end = turn(39.999);
  assert.deepEqual(turn(25), full);
  assert.deepEqual(turn(36), full);
  assert(Math.abs(full[1]) > .01);
  assert(Math.abs(2 * Math.atan2(half[1], half[0]) - Math.atan2(full[1], full[0])) < 1e-6);
  assert.equal(half[2], full[2] / 2);
  assert(Math.abs(end[1]) < .0001 && Math.abs(end[2]) < .0001);
  for (const order of ['far', 'near', 'mixed', 'change']) {
    const close = { who, body }, both = { who, body };
    for (let f = 0; f < 8; f++) {
      close.bends = both.bends = close.outerTurns = both.outerTurns = 0;
      for (let i = 0; i < n; i++) {
        const s = who[i], near = order === 'far' ? i >= 80 : order === 'near' ? i < 80 :
          order === 'mixed' ? i % 2 === 0 : (i + 30 * f) % n < f * 18;
        const yaw = f * .08 + s % 3 * .6;
        const args = [s, i, M.walk, (f * .051 + s * .321) % 1, yaw, yaw - .08, .006, .005, .012, 1.3, 1, true];
        if (near) pivot.call(close, ...args, 14);
        pivot.call(both, ...args, near ? 14 : 32);
        if (i === 80 && f === 1) {
          const m = both.bends, copy = both.pen.slice(0, m * 8);
          pivot.call(both, n, i + 1, M.walk, .5, 0, 0, 0, 0, 0, 1.3, 1, true, 14);
          assert.equal(both.bends, m); // a straight step cannot evict a turn
          assert.deepEqual(both.pen.subarray(0, m * 8), copy);
        }
      }
      assert.equal(both.bends, 64);
      assert.equal(both.bends - both.outerTurns, close.bends);
      const kept = new Set(both.bent.subarray(0, both.bends));
      assert.equal(kept.size, both.bends);
      for (let i = 0; i < n; i++) assert.equal(!!both.pivots[who[i]], kept.has(i));
      for (let k = 0; k < close.bends; k++) {
        const j = both.bent.indexOf(close.bent[k]);
        assert.ok(j >= 0);
        assert.deepEqual(both.pen.subarray(j * 8, j * 8 + 8), close.pen.subarray(k * 8, k * 8 + 8));
      }
    }
  }
}
priority();
for (const route of routes) assert(people.some(v => v.id === route.id));
const sample = process.argv.includes('--turns');
for (const v of people) for (const m of [M.walk, M.run]) {
  const gait = cycle(v, m);
  const route = m === M.walk && routes.find(r => r.id === v.id);
  if (route) for (const hz of [60, 120, 240]) replay(v, gait, hz, route);
  if (sample && v.k % 8) continue;
  for (const hz of [60, 120, 240]) {
    simulate(v, m, gait, hz, 1, true);
    simulate(v, m, gait, hz, 1, true, false, 0, 0, 1);
    simulate(v, m, gait, hz, 1, true, false, 0, 0, -1, undefined, 32);
    simulate(v, m, gait, hz, 1.1, true, false, .15);
    simulate(v, m, gait, hz, .92, true, true);
    simulate(v, m, gait, hz, 1, false, false, 0, 8750);
    // Keep full speed into the turn. Sample both feet at different
    // phases on the corner itself, including the overlap in a walk.
    if (v.k % 8 === 0) for (const degrees of [60, 90, 110, 135, 160, 180]) {
      for (const sign of [-1, 1]) for (let j = 0; j < 8; j++) {
        const phase = (j + .2) / 8, bend = sign * degrees / 90;
        simulate(v, m, gait, hz, 1, true, false, 0, 0, bend, phase, 23, true);
        if (j % 2 && degrees % 45 === 0) simulate(v, m, gait, hz, 1, true, false, .09, 0, bend, phase, 23, true);
      }
    }
    // Turn either way on different parts of the running stride.
    if (m === M.run) for (const sign of [-1, 1]) for (let j = 0; j < 6; j++) {
      simulate(v, m, gait, hz, 1, true, false, 0, 0, sign, (j + .1) / 6);
    }
  }
  if (v.k % 8 === 0) simulate(v, m, gait, 24, .78, false);
}
function report(key, a) {
  a.sort((a,b) => a - b);
  console.log(key, a.length, 'samples, 95% and worst in mm', ...[a[Math.floor(.95*a.length)], a.at(-1)].map(x => +(x * 1000).toFixed(4)));
}
report('walk pivot', feet[0]); report('run pivot', feet[1]);
report('walk phase', stat[0]); report('run phase', stat[1]);

for (const scenario of ['level', 'turn', 'outer', 'pass', 'grade', 'far']) for (const k of [0, 1]) {
  const a = contacts[scenario + k], slip = stance[scenario + k];
  console.log('  full contact, worst mm', +(slip * 1000).toFixed(4));
  assert(slip < (k ? .0035 : .0015), 'drift during ' + scenario);
  report(scenario + (k ? ' run' : ' walk'), a);
  assert(a.length > 100 && a.every(d => d < (k ? .003 : .001)), 'shoe slip during ' + scenario);
}
assert.equal(Object.keys(turns).length, 12);
for (const [name, slip] of Object.entries(turns)) {
  console.log(name, 'full speed, full contact, worst mm', +(1000 * slip).toFixed(4));
  assert(slip < (name.endsWith('/hill') ? .0015 : .0005), 'drift at full speed on ' + name);
}
for (const s of stat) assert(s.length > 10000 && s.every(d => d < .00025), 'stride distance');
for (const s of feet) assert(s.length > 100 && s.every(d => d < .0025), 'planted heel or toe');
