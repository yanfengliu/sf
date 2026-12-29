// node tools/life/hems.mjs
// Apply equal and opposite foot offsets to every bind mesh. Compare the
// two ends of each short edge, including seams that cross the centre.
import assert from 'node:assert/strict';
import { B } from '../../src/world/assets/folk/rig.js';
import { SHOE, THIGH, DRAPE } from '../../src/world/life/distant.js';
import { items } from './testBodies.mjs';

const shoe = new Set([B.footL, B.footR, B.toeL, B.toeR]);
const leg = new Set([B.thighL, B.thighR, B.shinL, B.shinR, B.hipL, B.hipR, B.kneeL, B.kneeR]);
const levels = [0, 1, 2].map(() => ({ seams: 0, worst: 0, before: 0, other: 0 }));
let soles = 0, upper = 0;
for (const { H, n, skirt, lo, span, data, levels: lods } of items) {
  const { P, idx, wp, bone } = data, pos = Float32Array.from(P.array, (v, j) => lo[j%3] + span[j%3] * v / 65535);
  const pin = new Float32Array(n), old = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = pos[3*i], y = pos[3*i + 1], side = x < 0 ? -1 : 1;
    const rise = y - SHOE * H, width = skirt ? DRAPE * rise : 0;
    const w = 1 - Math.max(0, Math.min(1, rise / ((THIGH - SHOE) * H)));
    pin[i] = w * (width > Math.abs(x) ? x / width : side);
    const t = Math.max(0, Math.min(1, (y/H - .115) / (.55 - .115)));
    old[i] = side * (1 - t * t * (3 - 2*t));
    const joint = bone.array[i*4];
    if (shoe.has(joint)) {
      assert.equal(pin[i], side);
      soles++;
    } else if (!leg.has(joint)) {
      assert.equal(Math.abs(pin[i]), 0);
      upper++;
    }
  }
  const point = i => wp.array[idx.array[i]];
  for (let l = 0; l < levels.length; l++) {
    const { i, n } = lods[l], r = levels[l], seen = new Set();
    for (let t = i; t < i+n; t += 3) for (let e = 0; e < 3; e++) {
      const p = point(t+e), q = point(t+(e+1)%3);
      const id = Math.min(p, q) * pin.length + Math.max(p, q);
      if (seen.has(id)) continue;
      seen.add(id);
      const a = 3*p, b = 3*q;
      const d = .4 * Math.abs(pin[p] - pin[q]);
      const length = Math.hypot(pos[a]-pos[b], pos[a+1]-pos[b+1], pos[a+2]-pos[b+2]);
      if (length > .03) continue;
      if (pos[a] * pos[b] > 0) { r.other = Math.max(r.other, d); continue; }
      r.before = Math.max(r.before, .4 * Math.abs(old[p] - old[q]));
      r.worst = Math.max(r.worst, d);
      r.seams++;
    }
  }
}
console.log(items.length, 'bodies,', soles, 'shoe and', upper, 'upper vertices');
assert(soles && upper);
for (const [i, r] of levels.entries()) {
  const mm = n => (1000 * n).toFixed(2);
  console.log('level', i + 1, r.seams, 'short seams, opposite offsets in mm', mm(r.before), 'to', mm(r.worst), 'others', mm(r.other));
  assert(r.seams && r.before > .30, 'missing the previously stretched cross-seam triangles');
  assert(r.worst < .005 && r.other < .035, 'adjacent vertices diverged under opposite foot corrections');
}
