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
