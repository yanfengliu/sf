// The roofs of one block of houses as rows of numbers in the metres of the city: what plan.js puts there, ready for the graphics card. No three.js: made in the worker, checked in Node.
// A thing is three times four numbers: x, y, z and its turn; kind and how much broader, higher and deeper than its model; chance number, colour of its own (red, green and blue as one whole number), light, tilt (on slopes).
// Light: 0 none, 1 and a chance below 1: over a room, 2 and a chance: over the stairs, 3 and the chance of the terrace: below strings of lamps. A line is two times four: from and radius, to and what it is (colour as a whole number, behind the point how far it hangs through in the middle, in units of sixteen metres).
// The order: what is seen from far away (tier 0), then what only the blocks nearby show, each sorted by size, so that the far version draws whole runs of them.
import { KINDS } from './kinds.js';
import { planOf } from './plan.js';
import { skinsOf } from './skin.js';

export const THING = 12, LINE = 8, WIDE = 256; // WIDE: things in a row of the table; a block takes whole rows
const whole = c => typeof c === 'string' ? parseInt(c.slice(1), 16) : c.reduce((s, v) => s * 256 + Math.max(0, Math.min(255, Math.round(v))), 0);
// Place of a point of a house (its own axes) in the city.
export const placed = r => { const c = Math.cos(r.a), s = Math.sin(r.a); return (u, v, y) => [r.o[0] + u * c + v * s, r.y + y, r.o[1] - u * s + v * c]; };

// Where warm air comes out of a roof: the mouths of flues and of the fans over kitchens. seed: a whole number, the same for the same flue on every visit.
export const mouths = (r, P, at = placed(r)) => P.things.filter(t => t.warm || t.greasy).map(t => ({ at: at(t.u, t.v, t.y + KINDS[t.k].h * t.s[1]), kind: t.greasy ? 'hood' : 'flue', seed: Math.round(t.seed * 1e6) }));

// What lies on every roof of a block: [record, plan] for each. Things and surfaces of a block are made from the same plans.
export const plansOf = (list, trouble = null) => list.map(r => { try { return [r, planOf(r)]; } catch (e) { trouble?.(r, e); return null; } }).filter(Boolean);
// The surfaces of the same roofs, see skin.js.
export const skinOfBlock = (list, trouble = null, plans = plansOf(list, trouble)) => skinsOf(plans, trouble);

// list: house records. trouble(r, e): told of a house whose roof cannot be laid out; the others stand.
// The lamps of a string from a to b that hangs through by dip metres: four numbers each, where it is and the chance of its terrace.
export const EVERY = 0.46; export const bulbsOf = (a, b, dip, glow) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / EVERY)); return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - dip * 4 * t * (1 - t) - 0.055, a[2] + (b[2] - a[2]) * t, glow]; }).flat(); };
export function blockOf(list, trouble = null, plans = plansOf(list, trouble)) {
  const all = [], lines = [], steam = [], bulbs = [], b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], grow = (p, m) => { for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p[i] - m); b[i + 3] = Math.max(b[i + 3], p[i] + m); } };
  for (const [r, P] of plans) {
    if (!P.things.length) continue; const at = placed(r); steam.push(...mouths(r, P, at)); for (const s of P.strings) bulbs.push(...bulbsOf(at(...s.a), at(...s.b), s.dip, s.glow * 0.999));
    for (const t of P.things) { const p = at(t.u, t.v, t.y), K = KINDS[t.k]; grow(p, Math.max(K.w * t.s[0], K.d * t.s[2]) / 2); b[4] = Math.max(b[4], p[1] + K.h * t.s[1]); all.push({ k: t.k, key: K.tier * 8 + [2, 1, 0, 3][K.size], v: [...p, r.a + t.a, t.k, ...t.s, t.seed, t.dye ? whole(t.dye) : 0, t.lit ? t.lit + (t.glow ?? t.seed * 613 % 1) * 0.999 : 0, t.tilt ?? 0] }); }
    for (const l of P.lines) { const p = at(l.a[0], l.a[1], l.a[2]), q = at(l.b[0], l.b[1], l.b[2]); grow(p, 0); grow(q, 0); lines.push({ hung: +(l.dip > 0), v: [...p, l.r, ...q, l.c + Math.min(15.9, l.dip) / 16] }); }
  }
  all.sort((p, q) => p.key - q.key); lines.sort((p, q) => p.hung - q.hung); const n = all.length, A = new Float32Array(n * THING), L = new Float32Array(lines.length * LINE), runs = []; let run = null, n0 = 0;
  all.forEach((t, i) => { A.set(t.v, i * THING); const K = KINDS[t.k]; if (!run || run.key !== t.key) runs.push(run = { key: t.key, size: K.size, tier: K.tier, at: i, n: 0, far: 0 }); run.n++; run.far = Math.max(run.far, K.seen); if (!K.tier) n0 = i + 1; }); lines.forEach((l, i) => L.set(l.v, i * LINE));
  return { n, n0, A, runs: runs.map(({ size, tier, at, n, far }) => ({ size, tier, at, n, far })), L, nl: lines.length, straight: lines.filter(l => !l.hung).length, steam, bulbs: new Float32Array(bulbs), ball: n ? [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2] : [0, 0, 0, 0] };
}
