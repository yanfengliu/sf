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
function start(hz, speed, side, turn) {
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
  F.atlas = new Uint16Array(F.where(FIRST[M.look] + FRAMES[M.look] + 1));
  for (const m of [M.walk, M.look]) for (let j = 0; j < FRAMES[m]; j++) {
    const r = FIRST[m] + j;
    F.thing[r] = 1; F.mode[r] = 3;
    for (const b of [B.handL, B.handR]) F.atlas[F.where(r) + 12 * b + 7] = DataUtils.toHalfFloat(m === M.look ? 1 : .75);
  }
  F.come(0, 0, 1, -1);
  F.step[0] = .25 + side * .5;
  F.piece(0, M.look, 0, 0, 0, 0, 0, 0, 0, 1, 0);
  F.piece(0, M.walk, 0, 0, 0, 1, 0, 0, turn ? -speed : speed, 2, turn ? Math.PI : 0);
  const pull = [];
  let peak = 0, pins = 0;
  for (let i = -1; i <= .9 * hz; i++) {
    F.clock = 1 + i / hz; F.dt = 1 / hz; F.flush();
    if (i < 0) continue;
    const a = F.men, w = a[13] > .01 ? a[13] : 0;
    assert.ok(F.hands.n > 0);
    for (let k = 0; k < F.hands.n; k++) assert.ok(a[16 * (k + 1) + 12] >= 0);
    assert.ok(Math.abs(F.fist(0, side, [])[1] - (.75 + .25 * w)) < .00001);
    assert.equal(F.at({ x: a[0], y: 1, z: a[2] }), 0);
    if (turn) { if (w) assert.ok(a[12] >= 0); continue; }
    let link = a[12];
    if (w && link < 0) {
      const ptr = (-1 - link) * 4;
      assert.equal(a[ptr], F.old[0]);
      link = a[ptr + 1];
    }
    if (i % (hz / 60) === 0) for (const foot of [0, 1]) {
      pull.push(link < 0 ? a[(-1 - link + foot) * 4 + 3] : 0);
    }
    if (i > Math.min(.21, .28 / speed) * hz) continue;
    const phase = ((a[8] & 16383) - FIRST[M.walk] + a[10]) / FRAMES[M.walk];
    let z = (1 - w) * gait * (.25 + side * .5 - phase);
    if (link < 0) {
      const pin = (-1 - link + side) * 4;
      z = z * a[pin] - (side ? -.055 : .055) * a[pin + 1] + a[pin + 3];
      pins++;
    }
    const drift = Math.abs(a[2] + z);
    // With a flat planted foot, only the stationary pose moves it.
    // The visible correction may not exceed 5% of the person's height.
    assert.ok(Math.abs(drift - Math.max(0, a[2] * w - .05 * F.high[0])) < .0002);
    peak = Math.max(peak, drift);
  }
  if (!turn) assert.ok(pins && peak < .086, 'foot carried forward by the waiting pose');
  return { peak, pull };
}
let worst = 0;
for (const side of [0, 1]) for (const speed of [.6, 1.4, 1.9]) {
  const a = start(60, speed, side, false);
  for (const hz of [60, 120, 240]) {
    const b = start(hz, speed, side, false);
    assert.ok(Math.abs(a.peak - b.peak) < .003);
    assert.equal(a.pull.length, b.pull.length);
    for (let i = 0; i < a.pull.length; i++) assert.ok(Math.abs(a.pull[i] - b.pull[i]) < .0001);
    worst = Math.max(worst, b.peak);
    start(hz, speed, side, true);
  }
}
console.log('60/120/240 Hz, both feet, accessories and reversals checked. Maximum travel', +(worst * 1000).toFixed(2), 'mm');
