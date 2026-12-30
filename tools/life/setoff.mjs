// node tools/life/setoff.mjs
// One synthetic planted shoe. Compare the actual draw records from
// waiting and resuming with an ideal backwards motion under the body.
import assert from 'node:assert/strict';
import { DataUtils, PerspectiveCamera } from 'three';
import { B, COUNT } from '../../src/world/assets/folk/rig.js';
import { Distant } from '../../src/world/life/distant.js';
import { M, MOVES } from '../../src/world/life/styles.js';
import { FIRST, FRAMES } from '../../src/world/life/poses.js';

const camera = new PerspectiveCamera(50, 1.7, .05, 1200), noop = () => {};
const gait = 1.3, bind = new Float32Array(COUNT * 3);
function actor() {
  camera.position.set(0, .9, 8);
  camera.lookAt(0, .9, 0); camera.updateMatrixWorld();
  const F = Object.assign(Object.create(Distant.prototype), {
    engine: { camera }, room: 0, frame: 1, clock: 0, top: 0, asked: new Map(), sample: noop, ask: noop,
    crowd: { more: noop }, clothes: { pick: () => 0, hair: () => 0 }, eye: camera.position.clone(), way: {}, bus: [],
    support: new Uint8Array(4), ready: new Uint8Array(MOVES.length).fill(1), gait: Float32Array.of(gait, 2.6),
    hands: { n: 0, of: [], row: [], part: [], keep: [], mode: [], fade: [] }, mode: [], thing: [], club: [],
    high: [1.75], people: [{ it: { bind }, fists: [[0, 0, 0], [0, 0, 0]] }],
    men: new Float32Array(16384), tMen: { clearUpdateRanges: noop, addUpdateRange: noop }
  });
  F.atlas = new Uint16Array(F.where(FIRST[M.run] + FRAMES[M.run] + 1));
  for (const m of [M.walk, M.run, M.look, M.idle, M.phone]) for (let j = 0; j < FRAMES[m]; j++) {
    const r = FIRST[m] + j;
    F.thing[r] = 1; F.mode[r] = 3; F.club[r] = 3;
    for (const b of [B.handL, B.handR]) {
      const k = F.where(r) + 12 * b;
      F.atlas[k + 3] = DataUtils.toHalfFloat(b === B.handL ? .25 : -.25);
      F.atlas[k + 7] = DataUtils.toHalfFloat(m === M.walk || m === M.run ? .75 : 1);
      F.atlas[k + 11] = DataUtils.toHalfFloat(.125);
    }
  }
  F.come(0, 0, 1, -1, 7);
  return F;
}
let props = 0, kept = 0;
const close = (a, b) => assert.ok(Math.abs(a - b) < .00001, a + ' vs ' + b);
function start(hz, speed, side, angle, gap = 0, times) {
  const F = actor(), prior = angle ? [M.look, M.idle, M.phone][side + (speed > 1.4 ? 1 : 0)] : M.look;
  F.gear[0] = side + 1; F.since[0] = -1;
  F.step[0] = .25 + side * .5;
  F.piece(0, prior, 0, 0, 0, 0, 0, 0, 0, 1, 0);
  F.piece(0, M.walk, gap, 0, 0, 1, gap + speed * Math.sin(angle), 0, speed * Math.cos(angle), 2, angle);
  const pull = [];
  let peak = 0, pins = 0;
  for (let i = -1; i <= (times ? times.length - 2 : .9 * hz); i++) {
    const t = times ? times[i + 1] : i / hz;
    F.dt = i < 0 ? 1 / hz : 1 + t - F.clock;
    F.clock = 1 + t;
    F.flush();
    if (i < 0) continue;
    const a = F.men, w = a[13] > .01 ? a[13] : 0;
    assert.ok(F.hands.n > 0);
    for (let j = 0; j < F.hands.n; j++) {
      const k = 16 * (1 + j);
      assert.ok(a[k + 12] >= 0);
      assert.equal(a[k + 3], a[3]);
      assert.equal(a[k + 7], a[7]);
      props++; kept += F.hands.keep[j];
    }
    for (const h of [0, 1]) {
      const [x, y, z] = F.fist(0, h, []), reach = h ? -.25 : .25;
      close(x - a[0], reach * Math.cos(a[3]) + .125 * Math.sin(a[3]));
      close(y - a[1], .75 + .25 * w);
      close(z - a[2], .125 * Math.cos(a[3]) - reach * Math.sin(a[3]));
    }
    assert.equal(F.at({ x: a[0], y: 1, z: a[2] }), 0);
    if (gap) {
      if (w) assert.ok(a[12] >= 0);
      close(a[3], angle * (1 - Math.exp(-8 * (t + 1 / hz))));
      continue;
    }
    const u = Math.max(0, 1 - t / .35);
    close(a[3], angle * (1 - u * u * u * (1 + (1 - u) * (u - 1 / 3))));
    let link = a[12];
    if (w && link < 0) {
      const ptr = (-1 - link) * 4;
      assert.equal(a[ptr], F.old[0]);
      link = a[ptr + 1];
      pins++;
    }
    if (i % (hz / 60) === 0) for (const foot of [0, 1]) {
      const at = (-1 - link + foot) * 4;
      const x = link < 0 ? a[at + 2] : 0, z = link < 0 ? a[at + 3] : 0;
      if (angle) assert.ok((foot ? -x : x) >= -.00001, 'foot crossed into the other lane');
      pull.push(x, z);
    }
    if (angle || i > Math.min(.21, .28 / speed) * hz) continue;
    const phase = ((a[8] & 16383) - FIRST[M.walk] + a[10]) / FRAMES[M.walk];
    let z = (1 - w) * gait * (.25 + side * .5 - phase);
    if (link < 0) {
      const pin = (-1 - link + side) * 4;
      z = z * a[pin] - (side ? -.055 : .055) * a[pin + 1] + a[pin + 3];
    }
    const drift = Math.abs(a[2] + z);
    // With a flat planted foot, only the stationary pose moves it.
    // The visible correction may not exceed 5% of the person's height.
    assert.ok(Math.abs(drift - Math.max(0, a[2] * w - .05 * F.high[0])) < .0002);
    peak = Math.max(peak, drift);
  }
  if (!gap) assert.ok(pins && peak < .086, 'foot carried forward by the waiting pose');
  return { peak, pull };
}
let worst = 0;
for (const side of [0, 1]) for (const speed of [.6, 1.4, 1.9]) for (const angle of [0, Math.PI, -Math.PI, 1.2, -1.2]) {
  const a = start(60, speed, side, angle);
  for (const hz of [60, 120, 240]) {
    const b = start(hz, speed, side, angle);
    assert.ok(Math.abs(a.peak - b.peak) < .003);
    assert.equal(a.pull.length, b.pull.length);
    for (let i = 0; i < a.pull.length; i++) assert.ok(Math.abs(a.pull[i] - b.pull[i]) < .0001);
    worst = Math.max(worst, b.peak);
    if (angle) start(hz, speed, side, angle, 3);
  }
  if (angle) start(60, speed, side, angle, 0, [-.013, .007, .02, .067, .081, .139, .241, .26, .313, .4, .49]);
}
assert.ok(props && kept);
console.log('60/120/240 Hz, both feet,', props, 'accessory poses,', kept, 'handholds, turns and cuts. Maximum straight travel', +(worst * 1000).toFixed(2), 'mm');

// At a turn between samples, keep the full distance around the corner.
// A late piece can only affect the heading from the last picture on.
let clipped = 0, shortening = 0;
function bend(mode, sign, ticks, which) {
  const F = actor(), t = 1.007, speed = mode === M.run ? 4.6 : 1.4, angle = sign * (which === 'shallow' ? .95 : Math.PI / 2);
  const arrival = which === 'late' ? t - .031 : which === 'past' ? t + .036 : 0;
  const guard = ['skip', 'cutback', 'grade', 'short'].includes(which);
  const dir = which === 'reverse' || which === 'cutback' ? sign * Math.PI : angle;
  const stride = F.gait[mode === M.walk ? 0 : 1], height = 3.2;
  // Arrange for the left heel to land at the corner, between samples.
  const initial = 1 - speed * t / stride % 1;
  F.support[1] = Math.ceil(FRAMES[M.run] / 4);
  F.step[0] = initial; F.gear[0] = 1; F.since[0] = -1;
  F.piece(0, mode, 0, height, -t * speed, 0, 0, height, 0, t, 0);
  // Include the preceding heel strike. At these speeds the walking
  // torso leads by .36 m and the running torso by .14 s.
  // A .95 radian bend is halfway through the anticipation range.
  const preview = (mode === M.run ? .14 : .36 / speed) * (which === 'shallow' ? .5 : 1);
  let seen = false, begin = t - preview;
  for (let i = 96, j = 0; i < 282; i += ticks[j++ % ticks.length]) {
    const now = i / 240;
    if (guard && now >= t) break;
    if (!seen && now > arrival) {
      const gap = which === 'skip' || which === 'cutback' ? 1 : 0, rise = which === 'grade' ? .20 * speed : 0;
      const end = t + (which === 'short' ? .15 : 1);
      F.piece(0, mode, gap, height, 0, t, gap + speed * Math.sin(dir), height + rise, speed * Math.cos(dir), end, dir);
      begin = Math.max(begin, F.clock);
      seen = true;
    }
    F.dt = j ? now - F.clock : .01; F.clock = now; F.flush();
    const m = F.men, heading = guard || !seen ? 0 : dir * (1 - Math.exp(-8 * Math.max(0, now - begin)));
    close(m[3], heading);
    const age = seen ? now : Math.min(t, now);
    const cycle = F.beat[0] - initial - speed * age / stride;
    close(cycle, Math.round(cycle));
    close(F.x[0], age < t ? 0 : Math.sin(dir) * speed * (age - t));
    close(F.z[0], age < t ? speed * (age - t) : Math.cos(dir) * speed * (age - t));
    for (const h of [0, 1]) {
      const [x, y, z] = F.fist(0, h, []), reach = h ? -.25 : .25;
      close(x - m[0], reach * Math.cos(heading) + .125 * Math.sin(heading));
      close(y - m[1], .75);
      close(z - m[2], .125 * Math.cos(heading) - reach * Math.sin(heading));
    }
    if (seen && now >= t && now - t < F.dt) {
      const pin = (-1 - m[12]) * 4, fore = (.25 - F.beat[0]) * stride;
      const x = .055 * m[pin] + fore * m[pin + 1] + m[pin + 2];
      const z = fore * m[pin] - .055 * m[pin + 1] + m[pin + 3];
      const h = dir * (1 - Math.exp(-8 * (t - begin)));
      const dx = .055 * Math.cos(h) + .25 * stride * Math.sin(h) - m[0];
      const dz = .25 * stride * Math.cos(h) - .055 * Math.sin(h) - m[2];
      // A delayed frame can be so far past a running heel strike
      // that reaching back to it would stretch the leg. Check the
      // same direction and the maximum safe length in those cases.
      const distance = Math.hypot(dx, dz), radius = Math.max(.31 * F.high[0], Math.abs(fore) + .05);
      const k = Math.min(1, radius / distance);
      if (k < 1) {
        assert(mode === M.run && F.dt > 1 / 60 && distance - radius < .034);
        clipped++; shortening = Math.max(shortening, distance - radius);
      }
      close(x * Math.cos(heading) + z * Math.sin(heading), dx * k);
      close(z * Math.cos(heading) - x * Math.sin(heading), dz * k);
    }
    assert(F.hands.n && F.at({ x: m[0], y: height + 1, z: m[2] }) === 0);
  }
}
for (const mode of [M.walk, M.run]) for (const sign of [-1, 1]) {
  for (const ticks of [[4], [2], [1], [1, 7, 2, 3, 1, 5, 4, 1]]) {
    for (const which of ['queued', 'shallow', 'late', 'past', 'skip', 'grade', 'short', 'reverse', 'cutback']) bend(mode, sign, ticks, which);
  }
}
for (const mode of [M.walk, M.run]) for (const angle of [-.19, .19]) {
  const F = actor();
  F.piece(0, M.look, 0, 0, 0, 0, 0, 0, 0, 1, 0);
  F.piece(0, mode, 0, 0, 0, 1, Math.sin(angle), 0, Math.cos(angle), 2, angle);
  for (const now of [.985, 1.002, 1.01, 1.032, 1.1]) {
    F.dt = F.clock ? now - F.clock : .01; F.clock = now; F.flush();
    close(F.men[3], angle * (1 - Math.exp(-8 * Math.max(0, now - 1))));
  }
}
// A change of plan can arrive after the supporting shoe is already
// on the ground. Keep it there until toe-off, then finish the turn.
function surprise(hz, sign) {
  const F = actor(), t = 1.007, speed = 1.4, heading = [], stride = F.gait[0];
  F.step[0] = (1.30 - speed * t / stride) % 1;
  F.piece(0, M.walk, 0, 3.2, -speed * t, 0, 0, 3.2, 0, t, 0);
  let x0, z0, yaw = 0;
  for (let i = hz / 2; i <= 2 * hz; i++) {
    const now = i / hz;
    if (i === .95 * hz + 1) F.piece(0, M.walk, 0, 3.2, 0, t, 0, 3.2, -speed, t + 1, sign * Math.PI);
    F.clock = now; F.dt = 1 / hz; F.flush();
    const a = F.men, direction = sign * a[3], phase = F.beat[0];
    assert(direction >= yaw - .00001 && direction <= Math.PI + .00001, 'turned against the route');
    yaw = direction;
    if (now <= .95) close(yaw, 0);
    if (now >= .9 && now < 1.30) {
      const fore = (.25 - phase) * stride;
      let x = .055, z = fore;
      if (a[12] < 0) {
        const pin = (-1 - a[12]) * 4;
        x = .055 * a[pin] + fore * a[pin + 1] + a[pin + 2];
        z = fore * a[pin] - .055 * a[pin + 1] + a[pin + 3];
      }
      const X = a[0] + x * Math.cos(a[3]) + z * Math.sin(a[3]);
      const Z = a[2] + z * Math.cos(a[3]) - x * Math.sin(a[3]);
      x0 ??= X; z0 ??= Z;
      assert(Math.hypot(X - x0, Z - z0) < .001, 'support foot moved on a late reversal');
    }
    if (i % (hz / 60) === 0) heading.push(yaw);
  }
  assert(Math.PI - yaw < .01, 'did not finish reversing');
  return heading;
}
for (const sign of [-1, 1]) {
  const path = surprise(60, sign);
  for (const hz of [120, 240]) {
    const other = surprise(hz, sign);
    assert.equal(other.length, path.length);
    for (let i = 0; i < path.length; i++) assert(Math.abs(other[i] - path[i]) < .001, 'reversal timing at ' + hz + ' Hz');
  }
}
console.log('Both directions, queued and late, cuts, slopes, short pieces and reversals');
console.log('Long frame reach limits', clipped, 'maximum shortening in mm', (shortening * 1000).toFixed(3));
