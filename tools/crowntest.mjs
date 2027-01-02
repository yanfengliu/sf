// node tools/crowntest.mjs — leaves and crowns: every kind has its own light and shine, no crown carries more leaves than a tree can, and the same number always makes the same twig. No browser, a few seconds.
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { FOLIAGE } from '../src/world/assets/trees/foliage-specs.js';
import { SPECIES } from '../src/world/assets/trees/species.js';
import { rng } from '../src/world/assets/trees/util.js';
import { SINGLE, WIDTH, singles } from '../src/world/assets/trees/single.js';
import { broken } from '../src/world/assets/trees/pits.js';
import { LIES, MOST, ROAD, ROOTS, SHED, STOPS, WALL, creep, fall } from '../src/world/assets/trees/fall.js';
import * as SH from '../src/world/assets/trees/shaders.js';
import { beat } from '../src/engine/shutter.js';
import { ONE_V } from '../src/world/assets/trees/near.glsl.js';
import { layout } from '../src/world/assets/trees/layout.js';
import { LEVELS, level } from '../src/world/assets/trees/levels.js';
import { LONG, LOW, TOP, bent, shaped, swept, windy } from '../src/world/assets/trees/unlike.js';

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

// 6. Fallen leaves on a made-up street that runs aslant: they lie on the ground, none in a house, few where cars drive, many along the kerb, and tomorrow they lie where they lie today.
const across = (x, z) => (z + 0.12 * x) / Math.hypot(1, 0.12), street = { what: (x, z) => { const a = across(x, z); return a > 0 && a < 7 ? ROAD : a < -3.2 ? WALL : LIES; }, height: (x, z) => 0.08 * x - 0.02 * z + (street.what(x, z) === ROAD ? 0 : 0.15) }; let fallen = 0, kerb = 0, driven = 0;
for (const kind of Object.keys(SHED)) for (const seed of [0.1, 0.5, 0.9]) {
  const lay = () => { const out = []; for (const _ of fall({ x: 5.3, z: -1.9, R: 3, seed, kind }, street, (...q) => out.push(q))); return out; }, L = lay(); assert(FOLIAGE[kind], `${kind}: no such leaf`); assert.deepEqual(L, lay(), `${kind}: fallen leaves not the same twice`); assert(L.length > 8 && L.length <= MOST, `${kind}: ${L.length} fallen leaves`);
  for (const [x, y, z, gx, gz] of L) { const a = across(x, z); assert.notEqual(street.what(x, z), WALL, 'a leaf in a house'); assert(Math.abs(y - street.height(x, z)) < 0.01, `a leaf ${(y - street.height(x, z)).toFixed(3)} m above the ground`); assert(Math.abs(gx - 0.08) < 0.01 && Math.abs(gz + 0.02) < 0.01, 'a leaf lies aslant'); fallen++; if (a > 0 && a < 0.42) kerb++; else if (a > 0 && a < 7) driven++; }
}
assert(kerb > fallen * 0.25 && driven < fallen * 0.16, `along the kerb ${kerb}, on the roadway ${driven} of ${fallen} fallen leaves`);

// 7. Roots show where something grows and nowhere else: they start in the trunk, lie half in the ground, end below it and stay on this side of the path. Thin trees and palms have none.
let backs = 0; const lawn = { height: (x, z) => 0.05 * x - 0.03 * z, soft: (x, z) => z < 1.6 };
for (let i = 0; i < 60; i++) {
  const tree = { x: i * 7.3, z: 0, r: 0.12 + (i % 7) * 0.05, seed: (i * 0.618) % 1, kind: 'ficus' }, dig = (t, ask = lawn) => { const out = []; for (const _ of creep(t, ask, P => out.push(P))); return out; }, L = dig(tree); assert.deepEqual(L, dig(tree), 'roots not the same twice'); assert(L.length <= ROOTS, `${L.length} roots`); backs += L.length;
  for (const P of L) { assert.equal(P.length, STOPS * 4); const over = k => P[k * 4 + 1] - lawn.height(P[k * 4], P[k * 4 + 2]), last = STOPS - 1; assert(Math.hypot(P[0] - tree.x, P[2]) < tree.r, 'a root starts beside its trunk'); assert(over(last) + P[last * 4 + 3] < 0.005, 'the end of a root sticks out'); for (let k = 1; k < STOPS; k++) assert(over(k) < 0.09 && P[k * 4 + 3] < 0.14, 'a root lies on the ground like a snake'); for (let k = 0; k <= last; k++) assert(P[k * 4 + 2] < 1.75, 'a root runs under the path'); }
  assert.equal(dig({ ...tree, r: 0.08 }).length + dig({ ...tree, kind: 'fan' }).length + dig(tree, { ...lawn, soft: () => false }).length, 0, 'roots where there should be none');
}
assert(backs > 120, `only ${backs} roots on 60 trees`);

// 8. Roots break the pavement round some old trees in their squares: only there, flat on the sidewalk, never over its kerb and never on steps.
{ const n = 400, item = { n, hero: [-50, -50, 5000, 50], data: { at: { array: Float32Array.from({ length: n * 2 }, (_, i) => i & 1 ? 0 : i * 5) }, kind: { array: Uint8Array.from({ length: n * 4 }, (_, i) => [0, 0, i % 3 ? 55 : 0, 128][i & 3]) }, seed: { array: Uint16Array.from({ length: n }, (_, i) => i * 40503 & 65535) } } };
  for (let i = 0; i < n; i++) item.data.kind.array[i * 4 + 2] = i % 5 ? 55 : 0; const walk = (x, z) => z > 1.3 ? null : 2 + 0.04 * x + 0.02 * z, all = f => { const w = broken(item, f); let s = w.next(); while (!s.done) s = w.next(); return s.value; }, B = all(walk); assert(B.count > 40 && B.count < 160, `${B.count} broken sidewalks beside ${n} trees`);
  for (const i of B.idx) { const h = walk(B.pos[i * 3], B.pos[i * 3 + 2]); assert(h != null && Math.abs(B.pos[i * 3 + 1] - h) < 0.006, 'broken pavement in the air or in the roadway'); } assert.equal(all(() => null).count, 0); assert.equal(all((x, z) => Math.sin(x * 9) * 0.4).count, 0, 'broken pavement on steps'); }

// 9. The wind is a matter of the city's clock alone. Whatever swings now is asked in the same words for the moment before, or the motion of a leaf would be told wrong, and nobody asks for the number of the picture.
for (const [n, prog] of Object.entries({ LEAF_V: SH.LEAF_V, BARK_V: SH.BARK_V, ONE_V })) {
  for (const f of ['twigSwing', 'tremble', 'limbSway']) { const asked = t => new Set([...prog.matchAll(new RegExp(`${f}\\(([^()]*), ${t}\\)`, 'g'))].map(m => m[1].replace('g0', 'g'))), now = asked('uTime'), before = asked('uPrevTime'); assert.deepEqual([...before].sort(), [...now].sort(), `${n}: ${f}() now and a moment before`); if (n !== 'BARK_V' || f === 'limbSway') assert(now.size, `${n}: ${f}() is not asked at all`); }
  assert(!/uFrame/.test(prog), `${n}: what moves hangs on the number of the picture`);
}

// The dots a leaf's edge is made of take even steps: the moments of one picture of a film show each share of a leaf as exactly as so many moments can.
{ const step = +/own \+ f \* ([\d.]+)\)/.exec(SH.DITHER)[1]; for (const n of [8, 12, 16, 24, 32]) for (let picture = 0; picture < 9; picture++) { const at = Array.from({ length: n }, (_, i) => (beat(i, n, picture) % 64 * step) % 1).sort((a, b) => a - b); at.push(at[0] + 1); for (let i = 0; i < n; i++) assert(Math.abs(at[i + 1] - at[i] - 1 / n) < 0.004, `${n} moments of picture ${picture}: a step of ${(at[i + 1] - at[i]).toFixed(3)}`); } }

// Near the open sea the west wind has bent the trees: strongly at the cliff, hardly behind houses, not at all in the town. The table on the card gives the same number back, and the sphere round a tree holds the bent crown.
{ for (const [x, z] of [[-1157, 2789], [-2447, -47], [-4150, 3400], [1900, 400]]) assert.equal(windy(x, z), 0, `wind from the sea at ${x}, ${z}`); assert(windy(-8215, 2326) > 0.6 && windy(-7458, 7755) < windy(-7750, 7755)); const w0 = windy(-8215, 2326); assert.equal(swept('phoenix', w0, 9, 0.5, false), 0); assert(swept('cypress', w0, 6, 0.5, false) > 2.5 * swept('cypress', w0, 6, 0.5, true) && swept('cypress', w0, 20, 0.5, false) < 0.6 * swept('cypress', w0, 6, 0.5, false)); assert.equal(shaped('cypress', 0, 0), -1);
  const H = 9, R = 4.1, at = [[-8215, 2326], [-7600, 5000], [-1157, 2789]], L = layout(at.map(([x, z], i) => ({ x, y: 20, z, id: 'cypress', H, R, seed: 0.2 + 0.3 * i })), [{ id: 'cypress', k: 0, H: 12, R: 4, i: 0 }]); assert.equal(L.n, 3);
  for (let i = 0; i < 3; i++) { const x = L.C[i * 4], s = (L.G[i * 8 + 5] >>> 24 & 31) / 31, wide = 4 * L.D[i * L.columns.step + L.columns.sx], r = L.C[i * 4 + 3], w = bent(r / 1.05, H, wide); assert(Math.abs(w - s) < 0.03, `a tree at ${x} is bent by ${s}, its sphere says ${w}`); assert(x < -8000 ? s > 0.5 : x > -2000 ? s === 0 : s > 0.03);
    for (let y = 0; y <= 1; y += 0.1) for (let al = -1; al <= 1; al += 0.25) { const u = Math.min(1, y * H / wide / 1.4), t = u * u * (3 - 2 * u), out = Math.abs(al * wide + s * t * (TOP * y * H + LONG * wide * Math.abs(al))), up = y * H * (1 - LOW * s * t * (1 - al)) - H / 2; assert(Math.hypot(out, up) < r, `the crown at ${x} leaves its sphere`); } } }

// Where a crown is drawn from fewer pieces it is given back what that costs. Every kind of leaf has been measured for it (tools/bake/trees/levels.mjs); a new kind without numbers would change its colour while one comes nearer.
{ const far = new Set(Object.values(SPECIES).filter(S => !S.lods).map(S => S.fol)); for (const k of far) { assert(LEVELS[k]?.length === 3, `${k}: run tools/bake/trees/levels.mjs`); for (const r of LEVELS[k]) { assert.equal(r.length, 7); const [past, through, red, green, blue, spread, sky] = r; assert(past >= 0.25 && past <= 2 && through >= 0.1 && through <= 4 && Math.min(red, green, blue) >= 0.3 && Math.max(red, green, blue) <= 4 && spread > 0 && spread < 1 && sky >= 0.2 && sky <= 5, `${k}: ${r}`); } }
  for (const k in LEVELS) assert(far.has(k), `${k} is no kind of leaf that is drawn from fewer pieces`); assert.deepEqual(level('pine', 1).slice(0, 5), [1, 1, 1, 1, 1]); assert.equal(level('pine', 3), LEVELS.pine[1]); }

console.log(`${names.length} kinds of leaves: light, shine and twigs hold.` + ` ${alone} single leaves next to the lens, ${fallen} fallen ones on a street, ${kerb} of them along the kerb, ${backs} roots in a lawn.` + (rows.length ? ` Leaves over a square metre of ground: ${Object.entries(rows.reduce((o, r) => { (o[r.id] ??= []).push(r.lai); return o; }, {})).map(([id, L]) => `${id} ${(L.reduce((a, b) => a + b, 0) / L.length).toFixed(1)}`).join(', ')}` : ' No grown trees here, crowns not counted.'));
