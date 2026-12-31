// Is everybody whom the crowd draws whole? For tests (tools/life/athome.mjs) and for looking at a page that runs.
// Somebody whose row of the pose table is empty for one picture is not only missing in that one: lengths of nothing are divided by nothing in the numbers of their muscles, and those never mend by themselves. What is left of them is a head, hands and boots, without neck, trunk and legs.
//   unwhole(crowd) → [{ id, clip, why }]      everybody who is drawn and not whole, right after a picture
import { MOVED, B } from '../../assets/folk/rig.js'; import { ROW } from '../../assets/folk/pose.js'; import { MUSCLES, NUMBERS, SOFT } from '../../assets/folk/body.js';
const LIMBS = [['pelvis', 'spine', 'belly'], ['spine', 'spine1', 'trunk'], ['spine1', 'spine2', 'chest'], ['spine2', 'neck', 'shoulders'], ['neck', 'head', 'neck'], ['thighL', 'shinL', 'left thigh'], ['thighR', 'shinR', 'right thigh'], ['shinL', 'footL', 'left shin'], ['shinR', 'footR', 'right shin'], ['armL', 'foreL', 'left arm'], ['armR', 'foreR', 'right arm']].map(([a, b, n]) => [B[a], B[b], n]);
const { hypot } = Math, spot = (M, o, bind, on, n) => { const k = o + on * 12, x = bind[n * 3], y = bind[n * 3 + 1], z = bind[n * 3 + 2]; return [0, 4, 8].map(r => M[k + r] * x + M[k + r + 1] * y + M[k + r + 2] * z + M[k + r + 3]); };

export function unwhole(crowd) {
  const dr = crowd.draw, M = dr.out, F = dr.deformer?.faces, out = []; for (const p of dr.list) {
    if (p.asleep || !(p.far < dr.reach.at(-1)) || !dr.seen(p)) continue; const o = p.row * ROW, bad = why => out.push({ id: p.v.id, clip: p.clip, far: +p.far.toFixed(1), slot: p.slot, why }), bind = p.v.it.bind, size = p.b.k; let hole = false; for (let i = 0; i < MOVED * 12 && !hole; i++) hole = M[o + i] - M[o + i] !== 0; if (hole) { bad('a hole in the pose'); continue; }
    if (hypot(M[o], M[o + 1], M[o + 2]) < size * .5) { bad('no pose at all'); continue; } const at = spot(M, o, bind, B.pelvis, B.pelvis); if (hypot(at[0] - p.x, at[2] - p.z) > 1.4 || at[1] < p.y - .7 || at[1] > p.y + 1.7) { bad('somewhere else'); continue; }
    for (const [a, b, name] of LIMBS) { const u = spot(M, o, bind, a, a), v = spot(M, o, bind, b, b), L = hypot(...[0, 1, 2].map(c => bind[a * 3 + c] - bind[b * 3 + c])) * size, l = hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); if (L > .05 && (l < L * .8 || l > L * 1.25)) { bad(`${name} ${Math.round(l * 1000)} instead of ${Math.round(L * 1000)} mm`); break; } }
    if (p.slot >= 0 && F) { const q = p.slot * NUMBERS; for (let i = 0; i < NUMBERS; i++) { const x = F[q + i]; if (x - x !== 0 || i >= MUSCLES && i < SOFT && Math.abs(x) > .08 || i >= SOFT && i < SOFT + 36 && Math.abs(x) > .4) { bad(i >= MUSCLES && i < SOFT + 36 ? 'muscles without a number: no neck, trunk and legs' : 'a hole in the numbers of the body'); break; } } }
  } return out;
}
