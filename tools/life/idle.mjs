// The page blends the matrices of two adjacent pictures. Check the wrists
// and elbows throughout those blends, on every body with both sets of clips.
//   node tools/life/idle.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { DataUtils } from 'three';
import { unpack } from '../bake/pack.mjs';
import { Crowd } from '../../src/world/assets/folk/crowd.js';
import { Clips } from '../../src/world/assets/folk/motion.js';
import { Reel } from '../../src/world/assets/folk/reel.js';
import { B, PARENT } from '../../src/world/assets/folk/rig.js';
import { ROW } from '../../src/world/assets/folk/pose.js';
import { FRAMES, LAST, pose } from '../../src/world/life/poses.js';
import { M } from '../../src/world/life/styles.js';

const read = f => fs.readFileSync(new URL('../../public/world/folk/' + f + '.bin', import.meta.url));
const file = read('cast'), { items } = JSON.parse(inflateRawSync(file.subarray(12, 12 + file.readUInt32LE(4))));
const [first] = await unpack(read('moves')), [second] = await unpack(read('moves2'));
const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const at = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
const arm = new Set([B.clavR, B.shoulderR, B.armTwistR, B.elbowR, B.foreTwistR, B.propR]);
PARENT.forEach((p, i) => { if (arm.has(p)) arm.add(i); });
function sample(C, v, m) {
  const g = pose(C, v, m);
  let q = g.next(); while (!q.done) q = g.next();
  return q.value.rows;
}
// The same build with the full-speed reel for comparison. Recover the
// actual clip at each key, including the time offset of this body.
function original(C, v, m, names) {
  const ref = Object.create(C);
  let reel;
  ref.still = function (p, t, S, o) {
    reel ??= new Reel(this.M, p.clip, p.v.it.sex, p.seed + m);
    const u = (t + p.phase + p.seed * 3.7) % reel.total;
    names.push(reel.L.findLast(q => q.t <= u).c.name);
    p.reel = reel; C.still.call(this, p, t, S, o);
  };
  return sample(ref, v, m);
}
for (const more of [false, true]) {
  const C = Object.assign(Object.create(Crowd.prototype), { M: new Clips(structuredClone(first)) });
  if (more) C.M.join(new Clips(structuredClone(second)));
  const clips = new Set(), high = new Set(), changed = new Set();
  let short = 1, room = 10, fast = 0, count = 0;
  for (const [k, { data, ...it }] of items.entries()) {
    it.shape = Object.fromEntries(it.shapes.map((q, i) => [q.name, i]));
    const v = { id: it.id, k, it }, names = [], base = original(C, v, M.idle, names), rows = sample(C, v, M.idle);
    // Looking round uses several of the same recordings.
    assert.deepEqual(sample(C, v, M.look), original(C, v, M.look, []));
    for (let i = 0; i < rows.length; i++) if (base[i] !== rows[i]) {
      assert.equal(names[Math.floor(i / ROW)], 'idle_dust_01');
      assert(arm.has(Math.floor((i % ROW) / 12)), 'another joint moved');
      changed.add(k);
    }
    const bind = j => it.bind.slice(3 * j, 3 * j + 3);
    const joint = (j, i) => {
      const o = i * ROW + j * 12, [x, y, z] = bind(j), a = t => DataUtils.fromHalfFloat(rows[o + t]);
      return [0, 4, 8].map(r => a(r) * x + a(r + 1) * y + a(r + 2) * z + a(r + 3));
    };
    names.forEach((name, i) => {
      clips.add(name);
      if (name === 'idle_dust_01' && joint(B.handR, i)[1] >= joint(B.spine2, i)[1] - 0.02) high.add(it.sex);
    });
    for (const side of ['L', 'R']) {
      const a = B['arm' + side], e = B['fore' + side], h = B['hand' + side];
      const upper = length(bind(a), bind(e)), lower = length(bind(e), bind(h));
      const n = FRAMES[M.idle], dt = LAST[M.idle] / (n - 1);
      for (let i = 1; i < n; i++) {
        const j = [a, e, h, B.pelvis, B.spine2], from = j.map(b => joint(b, i - 1)), to = j.map(b => joint(b, i));
        fast = Math.max(fast, length(from[2], to[2]) / dt); count++;
        for (let s = 0; s <= 20; s++) {
          const [A, E, H, p, q] = from.map((pt, i) => at(pt, to[i], s / 20));
          short = Math.min(short, length(A, E) / upper, length(E, H) / lower);
          // Conservative check against the core of the torso, at the height
          // of the hand, the elbow and the middle of the forearm.
          for (const pt of [H, E, at(E, H, 0.5)]) {
            const u = (pt[1] - p[1]) / (q[1] - p[1]);
            if (u >= -0.16 && u <= 1.18) room = Math.min(room, length(pt, at(p, q, u)) / it.girth);
          }
        }
      }
    }
  }
  assert(clips.has('idle_dust_01') && clips.has('idle_neutral_06') && changed.size && high.has('m') && high.has('f'));
  console.log(more ? 'extended' : 'basic', items.length, 'bodies,', changed.size, 'retimed,', count, 'arm blends, shortest bone ratio', short.toFixed(3), 'clearance / girth', room.toFixed(3), 'max hand speed', fast.toFixed(3), 'm/s');
  assert(short >= 0.8 && room >= 0.8 && fast < 0.35);
}
