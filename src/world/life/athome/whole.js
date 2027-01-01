// Is everybody whom the crowd draws whole, and what they hold as well? For tests (tools/life/athome.mjs) and for looking at a page that runs.
// Somebody whose row of the pose table is empty for one picture is not only missing in that one: lengths of nothing are divided by nothing in the numbers of their muscles, and those never mend by themselves. What is left of them is a head, hands and boots, without neck, trunk and legs.
//   unwhole(crowd) → [{ id, clip, why }]      everybody who is drawn and not whole, right after a picture
import { MOVED, B } from '../../assets/folk/rig.js'; import { ROW } from '../../assets/folk/pose.js'; import { MUSCLES, NUMBERS, SOFT } from '../../assets/folk/body.js';
const LIMBS = [['pelvis', 'spine', 'belly'], ['spine', 'spine1', 'trunk'], ['spine1', 'spine2', 'chest'], ['spine2', 'neck', 'shoulders'], ['neck', 'head', 'neck'], ['thighL', 'shinL', 'left thigh'], ['thighR', 'shinR', 'right thigh'], ['shinL', 'footL', 'left shin'], ['shinR', 'footR', 'right shin'], ['armL', 'foreL', 'left arm'], ['armR', 'foreR', 'right arm']].map(([a, b, n]) => [B[a], B[b], n]);
const BENT = new Set(['cloth', 'half']); // held things whose bend and width travel with them (../../assets/folk/act/linen.js)
const { hypot } = Math, spot = (M, o, bind, on, n) => { const k = o + on * 12, x = bind[n * 3], y = bind[n * 3 + 1], z = bind[n * 3 + 2]; return [0, 4, 8].map(r => M[k + r] * x + M[k + r + 1] * y + M[k + r + 2] * z + M[k + r + 3]); };

export function unwhole(crowd) {
  const dr = crowd.draw, M = dr.out, F = dr.deformer?.faces, out = []; for (const p of dr.list) {
    if (p.asleep || !(p.far < dr.reach.at(-1)) || !dr.seen(p)) continue; const o = p.row * ROW, bad = why => out.push({ id: p.v.id, clip: p.clip, far: +p.far.toFixed(1), slot: p.slot, why }), bind = p.v.it.bind, size = p.b.k; let hole = false; for (let i = 0; i < MOVED * 12 && !hole; i++) hole = M[o + i] - M[o + i] !== 0; if (hole) { bad('a hole in the pose'); continue; }
    if (hypot(M[o], M[o + 1], M[o + 2]) < size * .5) { bad('no pose at all'); continue; } const at = spot(M, o, bind, B.pelvis, B.pelvis); if (hypot(at[0] - p.x, at[2] - p.z) > 1.4 || at[1] < p.y - .7 || at[1] > p.y + 1.7) { bad('somewhere else'); continue; }
    for (const [a, b, name] of LIMBS) { const u = spot(M, o, bind, a, a), v = spot(M, o, bind, b, b), L = hypot(...[0, 1, 2].map(c => bind[a * 3 + c] - bind[b * 3 + c])) * size, l = hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); if (L > .05 && (l < L * .8 || l > L * 1.25)) { bad(`${name} ${Math.round(l * 1000)} instead of ${Math.round(L * 1000)} mm`); break; } }
    for (let j = 0; p.items && j < p.count; j++) { const t = p.items[j], m = t.m, long = [0, 1, 2].map(c => hypot(m[c], m[4 + c], m[8 + c])), q = p.place, far = t.bone >= 0 ? 0 : hypot(q[3] * m[3] + q[4] * m[11] + q[0] - p.x, q[3] * m[11] - q[4] * m[3] + q[2] - p.z); if (m.some(v => v - v !== 0) || long.some(l => !(l > .02 && l < 6)) /* the bend of a cloth lies in them */ || far > 1.8) { bad(`${t.id} has no size or lies somewhere else`); break; } if (BENT.has(t.id) && !(t.narrow > .2 && t.narrow <= 1)) { bad(`the ${t.id} is as thin as a thread`); break; } }
    if (p.slot >= 0 && F) { const q = p.slot * NUMBERS; for (let i = 0; i < NUMBERS; i++) { const x = F[q + i]; if (x - x !== 0 || i >= MUSCLES && i < SOFT && Math.abs(x) > .08 || i >= SOFT && i < SOFT + 36 && Math.abs(x) > .4) { bad(i >= MUSCLES && i < SOFT + 36 ? 'muscles without a number: no neck, trunk and legs' : 'a hole in the numbers of the body'); break; } } }
  } return out;
}

// How near a way comes to the people who are drawn: for a camera that is to pass between them. way: [[x, y, z], …] in the world → [{ id, clip, part, near, at }], the nearest first; near: metres from the middle of a joint to the way (a head is about .11 thick from there, a knee or a hand .06), at: which point of the way
export function beside(crowd, way, within = 3) {
  const dr = crowd.draw, M = dr.out, names = Object.keys(B).filter(n => B[n] < MOVED), out = []; for (const p of dr.list) {
    if (p.asleep || !way.some(q => hypot(q[0] - p.x, q[2] - p.z) < within)) continue; let best = null; for (const n of names) { const s = spot(M, p.row * ROW, p.v.it.bind, B[n], B[n]); if (n === 'head') s[1] += .09; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], d = [0, 1, 2].map(c => b[c] - a[c]), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = l ? Math.max(0, Math.min(1, [0, 1, 2].reduce((m, c) => m + (s[c] - a[c]) * d[c], 0) / l)) : 0, r = hypot(...[0, 1, 2].map(c => a[c] + d[c] * t - s[c])); if (!best || r < best.near) best = { id: p.v.id, clip: p.clip, part: n, near: +r.toFixed(3), at: i }; } }
    if (best) out.push(best);
  } return out.sort((a, b) => a.near - b.near);
}
