// node tools/life/handhold.mjs
// The near end of the lead follows the same hand as the pose shader.
// Exercise both atlas halves, across a blend, on a slope and through
// turns where the previous action fields also carry foot pivots.
import assert from 'node:assert/strict';
import { DataUtils, Vector3 } from 'three';
import { B } from '../../src/world/assets/folk/rig.js';
import { Distant } from '../../src/world/life/distant.js';

const F = Object.create(Distant.prototype), A = new Float32Array(32);
const column = 16384, fists = [[.11, .07, .03], [-.09, .04, -.07]];
const atlas = new Uint16Array(F.where(4));
Object.assign(F, { atlas, people: [{ fists }], body: [0], who: [0, 0], men: A });
for (const col of [0, column]) for (const bone of [B.handL, B.handR]) for (let i = 0; i < 3; i++) {
  const a = .4 * i, c = Math.cos(a), s = Math.sin(a), x = (bone === B.handL ? -1 : 1) * (col ? .3 : .35);
  const m = [c, 0, s, x, 0, 1, 0, 1 + i * .1, -s, 0, c, .25 - i * .2];
  atlas.set(m.map(v => DataUtils.toHalfFloat(v)), F.where(i + col) + bone * 12);
}
function hand(k, side) {
  const point = r => {
    const p = fists[side], o = F.where(r) + (side ? B.handR : B.handL) * 12;
    const xyz = [0, 1, 2].map(j => {
      const m = i => DataUtils.fromHalfFloat(atlas[o + 4 * j + i]);
      return m(0) * p[0] + m(1) * p[1] + m(2) * p[2] + m(3);
    });
    return new Vector3(...xyz);
  };
  const c = A[k + 11] >= 4 ? column : 0;
  const p = point(c).lerp(point(c + 1), A[k + 10]);
  if (A[k + 13] > .01) p.lerp(point(Math.floor(A[k + 12])), A[k + 13]);
  p.multiplyScalar(A[k + 11] % 4).applyAxisAngle(new Vector3(0, 1, 0), A[k + 3]);
  const axis = new Vector3(A[k + 15], 0, -A[k + 14]);
  const t = new Vector3().crossVectors(axis, p);
  p.add(t).addScaledVector(new Vector3().crossVectors(axis, t), 1 / (1 + Math.sqrt(1 - axis.lengthSq())));
  return p.add(new Vector3().fromArray(A, k));
}
let checks = 0, worst = 0;
for (const col of [0, column]) for (const angle of [0, -.7, 2.1])
  for (const [u, v] of [[0, 0], [.36, -.18], [-.21, -.23]])
    for (const f of [0, .001, .37, .999, 1]) for (const blend of [-.25, 0, .005, .01, .011, .53, 1]) {
      A.set([21, 13, -700, angle], 16);
      A.set([81920, 32769, f, (col ? 4 : 0) + 1.05, blend < 0 ? -1 : col + 2, blend, u, v], 24);
      for (let side = 0; side < 2; side++) {
        const held = F.fist(1, side, []);
        worst = Math.max(worst, hand(16, side).distanceTo(new Vector3(...held)));
        checks++;
      }
    }
assert.ok(worst < 1e-8);
console.log(checks, 'hand positions, maximum error', worst, 'm');
