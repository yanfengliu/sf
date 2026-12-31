// node tools/crowntest.mjs — leaves and crowns: every kind has its own light and shine, no crown carries more leaves than a tree can, and the same number always makes the same twig. No browser, a few seconds.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { FOLIAGE } from '../src/world/assets/trees/foliage-specs.js';
import { SPECIES } from '../src/world/assets/trees/species.js';
import { rng } from '../src/world/assets/trees/util.js';
import { SINGLE, WIDTH, singles } from '../src/world/assets/trees/single.js';
import * as SH from '../src/world/assets/trees/shaders.js';
import { beat } from '../src/engine/shutter.js';

const names = Object.keys(FOLIAGE), flat = new Set(['cord', 'needle']);
// Cards and shoots as bakeLeaves makes them.
const setsOf = name => { const s = FOLIAGE[name], R = rng(1000 + names.indexOf(name) * 17), sets = s.cards(R).map(c => ({ y0: 0.02, ...c })); return { sets, shoots: s.shoots(R, sets) }; };
const K = Object.fromEntries(names.map(n => [n, setsOf(n)]));

// 1. Light and shine. A leaf lets between one and twenty hundredths of the green light through. Leathery leaves are smooth, soft ones and needles are not.
for (const n of names) {
  const { thru, shine, thin = 1 } = FOLIAGE[n].leaf;
  assert(thru >= 0.01 && thru <= 0.2, `${n}: light through a leaf ${thru}`);
  assert(shine >= 0.2 && shine <= 0.7, `${n}: roughness ${shine}`);
  assert(thin > 0.2 && thin <= 1, `${n}: share of the leaves the shadow counts on ${thin}`);
}
const { leaf: magnolia } = FOLIAGE.magnolia, { leaf: plane } = FOLIAGE.plane;
assert(magnolia.shine < 0.32 && FOLIAGE.ficus.leaf.shine < 0.4 && plane.shine > 0.5, 'hard leaves shine, soft ones do not');
assert(plane.thru > 3 * magnolia.thru, 'light comes through a soft leaf, hardly through a leathery one');

// 2. The same number makes the same twig, and everything on a card lies on it.
const plain = o => JSON.stringify(o, (k, v) => typeof v === 'number' ? +v.toFixed(6) : v);
for (const n of names) {
  assert.equal(plain(setsOf(n)), plain(K[n]), `${n}: not the same twice`);
  for (const s of K[n].sets) { let out = 0; for (const l of s.leaves) { const w = s.S * (s.asp ?? 1), tip = [l.m[3] + l.m[1], l.m[7] + l.m[5]]; if (Math.abs(tip[0]) > w * 0.53 || tip[1] < -s.S * 0.06 || tip[1] > s.S * 1.03 - s.y0 * s.S) out++; } assert(out <= Math.max(1, s.leaves.length * 0.25), `${n}: ${out} of ${s.leaves.length} leaves reach over the edge of their photograph`); }
}

// 3. No heaps of moss: how much leaf hangs over a square metre of ground. Real trees have three to eight square metres; more is a wall without a hole.
const file = new URL('../public/world/grown.bin', import.meta.url), rows = [];
const areaOf = (leaf, m) => { const w = Math.hypot(m[0], m[4], m[8]), h = Math.hypot(m[1], m[5], m[9]); if (leaf.type === 'palm') return w * h * 0.9; const a = leaf.a ?? 0.7, b = leaf.b ?? 0.8, vm = a / (a + b), top = vm ** a * (1 - vm) ** b; let s = 0; for (let i = 0; i < 40; i++) { const v = (i + 0.5) / 40; s += v ** a * (1 - v) ** b / top / 40; } return 2 * (leaf.W ?? 0.3) * s * w * h; };
if (fs.existsSync(file)) {
  const { unpack } = await import('./bake/pack.mjs'), G = await unpack(fs.readFileSync(file));
  for (const g of G.trees ?? G) {
    const fol = SPECIES[g.id]?.fol, S = FOLIAGE[fol]; if (!S || flat.has(S.leaf.type)) continue; const { sets, shoots } = K[fol], cardArea = sets.map(s => s.leaves.reduce((a, l) => a + (l.t < 0 ? 0 : areaOf(S.leaf, l.m)), 0) / s.S ** 2), shootArea = shoots.map(s => s.cards.reduce((a, c) => a + (c.strip ? 0 : cardArea[c.v] * c.w ** 2), 0));
    const D = g.data.shoots?.array ?? g.data; let area = 0, i = 0; g.counts.forEach((n, v) => { for (let j = 0; j < n; j++, i++) { const ss = (D[i * 8 + 1] >>> 16) / 65535 * 8; area += shootArea[v] * ss * ss; } });
    rows.push({ id: g.id, k: g.k, fol, lai: area / (Math.PI * g.R ** 2), side: area / (g.H * g.R * 2) });
  }
  const by = {}; for (const r of rows) (by[r.id] ??= []).push(r);
  for (const [id, L] of Object.entries(by)) { const m = Math.min(...L.map(r => Math.min(r.lai, r.side * 2))); assert(m < 9 && m > (['fan', 'phoenix', 'cordyline'].includes(L[0].fol) ? 0.4 : 1.2) /* a palm is a head of few big leaves */, `${id}: ${m.toFixed(1)} m2 of leaves over a square metre`); }
}

// 4. The light of a leaf is told as the part of green light that gets through; the lighting pass turns it back. Both sides must use the same numbers.
const pass = fs.readFileSync(new URL('../src/engine/renderer.js', import.meta.url), 'utf8');
for (const s of ['0.028', '1.9, 2.2, 1.2']) assert(pass.includes(s), `the lighting pass no longer has ${s}: look at through() in trees/shaders.js`);
assert(/float through\(/.test(SH.LEAF_F) && /float through\(/.test(SH.IMP_F), 'cards and pictures of far trees share the same light');
assert(!/uTune/.test(SH.LEAF_F + SH.IMP_F + SH.LEAF_V), 'a dial for trying out was left in');

// 5. The leaves next to the lens stand where the photograph shows them: as many as on its cards, each whole, turned by a proper quaternion, and the same twice.
let alone = 0;
for (const n of SINGLE) {
  const id = names.indexOf(n), all = singles(n, id); assert.deepEqual(all.map(s => s.data), singles(n, id).map(s => s.data), `${n}: single leaves not the same twice`);
  all.forEach((s, v) => {
    const want = K[n].shoots[v].cards.reduce((a, c) => a + (c.strip ? 0 : K[n].sets[c.v].leaves.filter(l => l.t >= 0).length), 0); assert.equal(s.leaves, want, `${n}: ${s.leaves} single leaves, ${want} on the cards`); assert.equal(s.data.length, (s.leaves + s.twigs) * WIDTH);
    assert(s.data.every(Number.isFinite), `${n}: a number is missing`); alone += s.leaves;
    for (let i = 0; i < s.leaves; i++) { const q = s.data.subarray(i * WIDTH, (i + 1) * WIDTH); assert(q[3] > 0 && Math.abs(Math.hypot(...q.slice(4, 8)) - 1) < 1e-3, `${n}: leaf ${i} has no length or no turn`); assert(q[10] >= 0 && q[10] < 1 && q[11] >= 0 && q[11] <= 1.001, `${n}: chance or light of leaf ${i}`); }
  });
}

// The dots a leaf's edge is made of take even steps: the moments of one picture of a film show each share of a leaf as exactly as so many moments can.
{ const step = +/own \+ f \* ([\d.]+)\)/.exec(SH.DITHER)[1]; for (const n of [8, 12, 16, 24, 32]) for (let picture = 0; picture < 9; picture++) { const at = Array.from({ length: n }, (_, i) => (beat(i, n, picture) % 64 * step) % 1).sort((a, b) => a - b); at.push(at[0] + 1); for (let i = 0; i < n; i++) assert(Math.abs(at[i + 1] - at[i] - 1 / n) < 0.004, `${n} moments of picture ${picture}: a step of ${(at[i + 1] - at[i]).toFixed(3)}`); } }

console.log(`${names.length} kinds of leaves: light, shine and twigs hold.` + ` ${alone} single leaves next to the lens.` + (rows.length ? ` Leaves over a square metre of ground: ${Object.entries(rows.reduce((o, r) => { (o[r.id] ??= []).push(r.lai); return o; }, {})).map(([id, L]) => `${id} ${(L.reduce((a, b) => a + b, 0) / L.length).toFixed(1)}`).join(', ')}` : ' No grown trees here, crowns not counted.'));
