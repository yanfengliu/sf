// node tools/folkdrawtest.mjs — the playable person uses one row until a cast joins in, and everybody brings the light of the room they are in.          --all: gloves and bare hands of all bodies instead of eight          --quick: without those, two seconds instead of twenty
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FolkDraw, DRAW } from '../src/world/assets/folk/draw.js';
import { Crowd } from '../src/world/assets/folk/crowd.js';
import { Kit } from '../src/world/assets/folk/act/kit.js';
import { Shelf } from '../src/world/assets/folk/act/shelf.js';
import { GOODS, PAINT } from '../src/world/assets/folk/act/goods.js';
import { ROW } from '../src/world/assets/folk/pose.js';

const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {} };
const camera = new THREE.PerspectiveCamera(58, 1.6, .1, 100);
const light = new THREE.OrthographicCamera(-11, 11, 11, -11, .1, 100);
const engine = {
  frameNo: 1, camera, opaque: new THREE.Scene(), casters: new THREE.Scene(),
  r: { domElement: new EventTarget(), compile: () => [], getContext: () => gl, extensions: { has: () => false } }
};
const draw = new FolkDraw(engine, { geo: new THREE.BufferGeometry(), small: {}, big: { groups: [] } });
const v = { k: 7, lods: [0, 1, 2, 3, 4].map(i => ({ start: i * 12, count: 6 })) };
const thing = { ...v, k: 8 };
const check = () => {
  draw.main(camera);
  draw.shadow(light, camera.position);
  for (const [pass, per] of [['main', 3], ['shadow', 2]]) {
    const o = draw.mesh[pass], u = o.material.uniforms;
    assert.equal(o._multiDrawCount, draw.list.length * per);
    assert.equal(o.visible, !!draw.list.length);
    assert.equal(u.tDraw.value.image.data, o.draws);
    assert.equal(u.tPose.value.image.data, draw.out);
    for (let i = 0; i < o._multiDrawCount; i++) {
      assert.equal(o.draws[i * DRAW], Math.floor(i / per));
      assert.equal(o.draws[i * DRAW + 2], i % per ? v.k : thing.k);
      assert.equal(o._multiDrawCounts[i], 6);
    }
  }
  assert.equal(draw.mat.main.uniforms.tPrev.value.image.data, draw.buf[draw.k ^ 1]);
};
const join = row => {
  draw.room(row + 1);
  draw.list.push({ row, v, thing, thingMode: 1, x: 0, y: 0, z: -5, H: 1.7, far: row ? 12.5 : 5.3, slot: row ? -1 : 0 });
  draw.out.fill(row + 1, row * ROW, (row + 1) * ROW);
  draw.fresh(row);
};

// A held object and both sides of a detail fade fit the single-person draw.
draw.begin();
join(0);
assert.equal(draw.out.length, ROW);
assert.equal(draw.tex[draw.k].image.height, 1);
assert.equal(draw.mesh.main.draws.length, 3 * DRAW);
check();
let lost = 0;
for (const t of [...draw.tex, draw.mesh.main.tex, draw.mesh.shadow.tex]) {
  t.addEventListener('dispose', () => lost++);
}
engine.r.domElement.dispatchEvent(new Event('webglcontextlost'));
assert.equal(lost, 4);
check();
draw.begin(); draw.out.fill(2);
check();
assert.equal(draw.mat.main.uniforms.tPrev.value.image.data[0], 1);

// A new actor joins between posing and drawing. Both pose buffers must
// follow the new textures. The player is already moving at this point.
for (const count of [2, 63, 64, 65, 129]) {
  const old = [...draw.tex, draw.mesh.main.tex, draw.mesh.shadow.tex];
  const capacity = draw.cap;
  let disposed = 0;
  for (const tex of old) tex.addEventListener('dispose', () => disposed++);
  while (draw.list.length < count) join(draw.list.length);
  assert.equal(disposed, count > capacity ? 4 : 0);
  check();
  assert.equal(draw.out[ROW - 1], 2);
  assert.equal(draw.buf[draw.k ^ 1][ROW - 1], 1);
  for (const a of draw.buf) assert.equal(a[count * ROW - 1], count);
}

// Walking out and coming back must never reuse the previous occupant's motion.
draw.list.length = 0;
draw.begin(); check();
join(0); check();
assert.equal(draw.buf[draw.k ^ 1][0], draw.out[0]);
// What somebody near holds hangs on their exact pose (-2 - slot), everybody else's on the table; bodies as ever.
draw.main(camera); { const d = draw.mesh.main.draws; assert.equal(d[4], -2); assert.equal(d[DRAW + 4], 0); draw.list[0].slot = 3; draw.main(camera); assert.equal(d[4], -5); assert.equal(d[DRAW + 4], 3); draw.list[0].slot = -1; draw.main(camera); assert.equal(d[4], -1); assert.equal(d[DRAW + 4], -1); draw.list[0].slot = 0; }
// In the maps for a picture from very near the shade comes from the level that the picture shows, in all others from the ones it always came from.
{ const p = draw.list[0], S = draw.mesh.shadow, level = far => { p.far = far; draw.shadow(light, camera.position); return S._multiDrawStarts[S._multiDrawCount - 1] / 12; }; engine.shadows = { fine: false, cams: [light] }; assert.deepEqual([2, 9, 30].map(level), [1, 1, 1]); engine.shadows.fine = true; assert.deepEqual([2, 9, 30, 90, 400].map(level), [0, 1, 2, 3, 4]); p.slot = -1; assert.equal(level(2), 1); p.slot = 0; p.far = 5.3; engine.shadows.fine = false; }
console.log('Player pose, hand object, fade and shadow rows preserved through cast growth and re-entry.');

// Thirty people in thirty lit rooms, two outdoors and one who walks through a house with the camera.
const lit = Crowd.prototype.lit, near = (a, b) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-6, `${a} is not ${b}`));
draw.list.length = 0; draw.begin();
for (let i = 0; i < 33; i++) join(i);
const room = i => [.01 * (i + 1), .02 * (i + 1), .5 / (i + 1)];
draw.list.slice(0, 30).forEach((p, i) => lit(p, i % 3 ? room(i) : new THREE.Vector3(...room(i))));
const told = () => { // light of every draw by the row it belongs to; null: outdoors
  draw.main(camera); const o = draw.mesh.main, by = new Map();
  for (let i = 0; i < o._multiDrawCount; i++) { const d = o.draws.subarray(i * DRAW, (i + 1) * DRAW), l = d[3] >= 2 ? [...d.subarray(8, 11)] : null; if (by.has(d[0])) assert.deepEqual(by.get(d[0]), l); else by.set(d[0], l); assert(Math.abs(d[3] % 2 - d[0] * .137 % 1) < 1e-5); }
  assert.equal(by.size, 33); return by;
};
let by = told(); for (let i = 0; i < 30; i++) near(by.get(i), room(i)); assert.equal(by.get(30), null); assert.equal(by.get(32), null);
draw.visitor.set(3, 2, 1, 32); by = told(); near(by.get(32), [3, 2, 1]); near(by.get(29), room(29));
lit(draw.list[4], null); lit(draw.list[5], [7, 8, 9]); draw.visitor.w = -1; by = told(); assert.equal(by.get(4), null); near(by.get(5), [7, 8, 9]); assert.equal(by.get(32), null);
for (const l of [[1, 2], [1, NaN, 1], [-1, 0, 0]]) assert.throws(() => lit(draw.list[0], l));
draw.shadow(light, camera.position); for (let i = 0; i < draw.mesh.shadow._multiDrawCount; i++) assert(draw.mesh.shadow.draws[i * DRAW + 3] < 2);

// What they hold stands in the same light.
const kit = new Kit(Object.assign(engine, { shadows: { cams: [light] } }), { draw }), thing2 = () => ({ id: 'cane', bone: -1, m: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), was: new Float32Array(12), tint: [.2, .3, .4] });
for (const p of draw.list) Object.assign(p, { items: [thing2(), thing2()], count: 2, place: [p.x, 1, p.z, 1, 0], seed: 1 });
kit.flush(); assert.equal(kit.n, 66); for (let i = 0; i < 66; i++) { const o = i * 32, a = kit.data.a, l = draw.light(draw.list[i >> 1]); near([a[o + 12] % 2, a[o + 13], a[o + 14]], [.2, .3, .4]); assert.equal(a[o + 12] >= 2, !!l); if (l) near([...a.subarray(o + 28, o + 31)], l); }
// What eyes mirror: the window told with the light, for whoever is indoors, has a close slot and is nearer than six metres; whoever rides says it in the axes of the vehicle.
{ const P = draw.panes, L = draw.list, was = [...draw.slots], pane = { to: [3, .5, 4], half: [.6, .9], shine: [2, 3, 4] }, at = (i, far) => { draw.slots.fill(null); draw.slots[6] = L[i]; L[i].slot = 6; L[i].far = far; draw.mirror(); const o = [...P.subarray(72, 84)]; assert(P.every((v, k) => v === 0 || k >= 72 && k < 84)); L[i].slot = -1; return o; }, none = a => assert(a.every(v => v === 0));
  lit(L[5], [1, 1, 1]); none(at(5, 2)); lit(L[5], [1, 1, 1], pane); near(at(5, 2), [3, .5, 4, .6, .8, -.6, .9, 0, 2, 3, 4, 0]); near(at(5, 5.25).slice(8, 11), [1, 1.5, 2]); none(at(5, 6.5)); lit(L[5], null, pane); none(at(5, 2)); lit(L[5], [1, 1, 1], { ...pane, across: [0, 1] }); near(at(5, 2).slice(4, 6), [0, 1]);
  const m = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(9, 9, 9); lit(L[5], [1, 1, 1], pane); L[5].matrix = m; near(at(5, 2).slice(0, 6), [4, .5, -3, .6, -.6, -.8]); L[5].matrix = () => m; near(at(5, 2).slice(0, 3), [4, .5, -3]); delete L[5].matrix; draw.slots.splice(0, was.length, ...was); lit(L[5], [7, 8, 9]); draw.mirror(); none([...P]); }
console.log('Everybody and what they hold in the light of their own room, nobody outdoors in any.');

// Hands for a lens that comes near (hands.js): leather gloves (glove.js) and bare skin with nails (bare.js), made for everybody as the helper does it.
if (!process.argv.includes('--quick')) {
  const { default: fs } = await import('node:fs'), { unpack } = await import('./bake/pack.mjs'), { assemble } = await import('../src/world/assets/folk/assemble.js'), { glove } = await import('../src/world/assets/folk/glove.js'), { PART, leather, SIZE } = await import('../src/world/assets/folk/leather.js'), { bare, LAYER } = await import('../src/world/assets/folk/bare.js'), { skin } = await import('../src/world/assets/folk/skin.js'), { side, smoothed } = await import('../src/world/assets/folk/hands.js'), { NEAR } = await import('../src/world/assets/folk/fine.js'), { B } = await import('../src/world/assets/folk/rig.js');
  const D = assemble(await unpack(fs.readFileSync('public/world/folk/cast.bin'))), whole = a => { for (const x of a) if (x - x !== 0) return false; return true; }, pick = process.argv.includes('--all') ? D.people : D.people.filter((_, i) => i % 7 === 0 || D.people[i].id === 'Business_Male_04');
  for (const p of D.people) for (const [l, L] of p.lods.entries()) {
    assert.equal(!!L.less, l < 2); if (!L.less) continue; const { hand, glove } = L.less; assert(hand > 0 && hand % 3 === 0 && glove % 3 === 0 && glove >= hand && glove < L.count * .4, p.id);
    // What is left out at the end are hands, what stays has no corner on a finger.
    const main = j => D.bw[(p.base + D.I[D.idx[L.start / 4 + j] * 4]) * 4] & 255, isHand = b => b >= B.thumb1L && b <= B.pinky3R || b === B.handL || b === B.handR; let kept = 0; for (let j = 0; j < L.count - glove; j++) if (isHand(main(j)) && main(j) >= B.thumb1L) kept++; assert.equal(kept, 0, p.id + ' keeps bits of fingers under a glove');
  }
  for (const p of pick) {
    const g = glove(p.hands, 3), n = g.n; assert(n < 65536 && g.sums.length % 4096 === 0 && g.sums.length >= n * 16, p.id); for (const k of ['aO', 'turn', 'hands']) assert(whole(g[k]), p.id + ' ' + k); for (const t of g.T) assert(t < n);
    for (let v = 0; v < n; v++) { let s = 0; for (let q = 0; q < 16; q++) { const x = g.sums[v * 16 + q]; s += x >>> 16; if (x) assert((x & 65535) < p.n); } assert.equal(s, 65535, p.id + ': shares of a point of the glove'); const part = g.aM[v * 4 + 3], far = Math.hypot(g.aO[v * 4], g.aO[v * 4 + 1], g.aO[v * 4 + 2]); if (part === PART.HAND) assert(far === 0 && g.aO[v * 4 + 3] > .0008 && g.aO[v * 4 + 3] < .010, p.id + ': ' + g.aO[v * 4 + 3]); else assert(far < .09, p.id + ': cuff ' + far); const joint = g.aS[v * 4 + 3]; assert(joint >= 0 && joint < 30); }
  }
  for (const [name, t] of [['leather', leather()], ['skin', skin()]]) { assert.equal(t.length, SIZE * SIZE * 12); for (let k = 0; k < 3; k++) { let a = 0, b = 0; for (let i = 0; i < SIZE * SIZE; i++) { a += t[(k * SIZE * SIZE + i) * 4] - 127.5; b += t[(k * SIZE * SIZE + i) * 4 + 1] - 127.5; } assert(Math.abs(a / SIZE / SIZE) < 1.5 && Math.abs(b / SIZE / SIZE) < 1.5, name + ' leans'); } }
  // Bare hands: as many triangles as the rule says, the edge towards the arm exactly where the body has it, nails of a sensible size that sit on their fingers.
  for (const p of pick) {
    const g = bare(p.hands, /Female_A/.test(p.id) ? { long: .0028, style: 1 } : {}), n = g.n, coarse = [0, 1].reduce((s, i) => s + side(p.hands, i).kind.filter(k => k === 3).length, 0); assert(n < 65536, p.id); const caps = [...Array(10).keys()].filter(f => g.pads[f * 4 + 3]).length, less = coarse * 16 + 10 * 16 * 18 * 2 + caps * 13 * 36 * 2 - g.T.length / 3; assert(caps ? /Female/.test(p.id) && less > 0 && less < coarse * 4 : less === 0, `${p.id}: ${caps} ends closed anew, ${less} sides fewer`); for (const k of ['aO', 'turn', 'hands', 'joint', 'nail', 'pads']) assert(whole(g[k]), p.id + ' ' + k); for (const t of g.T) assert(t < n); let edge = 0;
    for (let v = 0; v < n; v++) { const pt = g.aI[v * 2], f = g.aI[v * 2 + 1], layer = g.aM[v * 4 + 3], w = []; let s = 0; for (let q = 0; q < 16; q++) { const x = g.sums[pt * 16 + q]; s += x >>> 16; if (x) { assert((x & 65535) < p.n); w.push((x >>> 16) / 65535); } } assert.equal(s, 65535, p.id + ': shares of a point of the skin'); assert(f < 10 && layer <= LAYER.CAP); const far = Math.hypot(g.aO[v * 4], g.aO[v * 4 + 1], g.aO[v * 4 + 2]), out = g.aO[v * 4 + 3];
      if (layer === LAYER.SKIN) { assert(far < (/Female_A/.test(p.id) ? .0085 : .0045) && out > -.0005 && out < .0031, `${p.id}: ${far} ${out}`); if (g.aP[v * 4 + 3] === 0) { edge++; assert(out === 0 && far === 0 && w.length < 3 && w.every(x => Math.abs(x * 4 - Math.round(x * 4)) < 1e-3), p.id + ': the edge moved'); } } else assert(far < .012, p.id + ': nail ' + far); }
    // Where a finger ends anew the skin goes exactly up to the smooth end that closes it.
    if (caps) { const at = (v, c) => g.aQ[v * 4 + c] / 64, ring = Array.from({ length: 10 }, () => []); for (let v = 0; v < n; v++) if (g.aM[v * 4 + 3] === LAYER.CAP) { const f = g.aI[v * 2 + 1]; if (at(v, 2) < g.pads[f * 4 + 2] - .2) ring[f].push([at(v, 0), at(v, 1)]); } let seam = 0; for (let v = 0; v < n; v++) { const f = g.aI[v * 2 + 1]; if (g.aM[v * 4 + 3] !== LAYER.SKIN || !ring[f].length || at(v, 2) < g.pads[f * 4 + 2] - .02) continue; seam++; const d = Math.min(...ring[f].map(([x, y]) => Math.hypot(x - at(v, 0), y - at(v, 1)))); assert(at(v, 2) < g.pads[f * 4 + 2] + .2 && d < .8, `${p.id} finger ${f}: a gap of ${d.toFixed(2)} mm at its end`); } assert(seam > 60 && ring.every((r, f) => !g.pads[f * 4 + 3] || r.length === 36), p.id + ' seam ' + seam); }
    assert(smoothed(side(p.hands, 0), 1, true).rim.some(Boolean) ? edge > 60 : edge === 0, p.id + ' edge ' + edge); /* one woman's hands are closed pieces that end inside the sleeve */ for (let f = 0; f < 10; f++) { const [, root, long, half] = g.nail.subarray(f * 4, f * 4 + 4), [a, b, end, wide] = g.joint.subarray(f * 4, f * 4 + 4); assert(long > 6.5 && long < 17.5 && half > 2.5 && half < 8 && half < wide * .75 && root > b + 3 && root + long < end + 2.5 && a > 20 && b > a + 12, `${p.id} finger ${f}: ${[root, long, half, a, b, end, wide].map(x => x.toFixed(1))}`); }
  }

  // Whoever wears gloves and is near leaves the hands of the body out; everybody else is drawn exactly as before.
  globalThis.Worker ??= class { postMessage() {} terminate() {} }; // a helper that never answers
  draw.list.length = 0; draw.begin(); draw.force = null; for (let i = 0; i < 4; i++) join(i); const P = draw.list, less = { hand: 1, glove: 2 }, w = { k: 7, id: 'Male_Adult_01', hands: {}, lods: v.lods.map((l, i) => ({ ...l, less: i < 2 ? less : null })) }; for (const p of P) { p.v = w; p.thing = null; p.far = 2; p.slot = p.row; }
  const count = (kind, row) => { const o = draw.mesh[kind], out = []; for (let i = 0; i < o._multiDrawCount; i++) if (o.draws[i * DRAW] === row) out.push(o._multiDrawCounts[i]); return out; }, seen = (kind, which = 'glove') => draw.fine[which].pool.map((q, i) => q?.[kind].visible ? i : -1).filter(i => i >= 0); draw.visitor.w = -1;
  Object.assign(P[1], { gloves: true }); Object.assign(P[2], { gloves: true, far: 13.2 }); Object.assign(P[3], { gloves: true, far: 5.2 });
  draw.main(camera); assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[6], [6], [6], [6, 6]]); assert.deepEqual(seen('main'), []); assert(draw.mesh.main.draws[DRAW + 3] >= 4 && draw.mesh.main.draws[3] < 2); // not made yet: the hand of the body, painted
  draw.fine.glove.state = 2; draw.fine.glove.sets.set(7, { k: 7, geo: new THREE.BufferGeometry(), leaves: 'glove', turn: new Float32Array(240), hands: new Float32Array(18), sums: null });
  draw.main(camera); assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[6], [4], [6], [4, 4]]); assert.deepEqual(seen('main'), [1, 3]); assert.equal(draw.fine.glove.pool[3].own.uMan.value.z, 1); // fading between the two near levels both leave them out, and the gloves are there once
  P[2].far = 12; draw.main(camera); assert.deepEqual(count('main', 2), [4, 6]); assert(draw.fine.glove.pool[2].own.uMan.value.z < 1); // on the way to the third level both dissolve together
  draw.shadow(light, camera.position); assert.deepEqual([0, 1].map(r => count('shadow', r)), [[6], [4]]); assert.deepEqual(seen('shadow'), [1, 2, 3]);
  P.forEach(p => { p.gloves = null; }); draw.main(camera); draw.shadow(light, camera.position); assert.deepEqual([...seen('main'), ...seen('shadow')], []); assert.deepEqual(count('main', 1), [6]);
  // Bare hands are the fine ones within arm's length, those of the body further away, and in between both share the pixels exactly.
  const S = draw.fine.skin, all = () => { draw.main(camera); draw.shadow(light, camera.position); }, half = (NEAR[0] + NEAR[1]) / 2; [NEAR[0] - .1, half - .05, NEAR[1] + .1, 1].forEach((far, i) => { P[i].far = far; P[i].slot = i < 3 ? i : -1; }); all(); assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[6], [6], [6], [6]]); assert.deepEqual(seen('main', 'skin'), []); // not made yet
  S.state = 2; S.sets.set(7, { k: 7, geo: new THREE.BufferGeometry(), leaves: 'hand', turn: new Float32Array(240), hands: new Float32Array(18), joint: new Float32Array(40), nail: new Float32Array(40), pads: new Float32Array(40), sums: null, t0: -1e6 }); all();
  assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[5], [5, 1], [6], [6]]); assert.deepEqual(seen('main', 'skin'), [0, 1]); assert.deepEqual(seen('shadow', 'skin'), [0, 1]); assert.deepEqual([0, 1, 2].map(r => count('shadow', r)), [[5], [5], [6]]); assert.equal(S.pool[0].own.uMan.value.z, 1);
  { draw.main(camera); const o = draw.mesh.main; let at = -1; for (let i = 0; i < o._multiDrawCount; i++) if (o.draws[i * DRAW] === 1 && o._multiDrawCounts[i] === 1) at = i; const share = S.pool[1].own.uMan.value.z; assert(share > .5 && share < 1 && Math.abs(o.draws[at * DRAW + 1] + share) < 1e-6); assert.equal(o._multiDrawStarts[at], v.lods[0].start + 5 * 4); }
  P[1].far = half + .05; all(); assert.deepEqual(seen('main', 'skin'), [0, 1]); assert.deepEqual(seen('shadow', 'skin'), [0]); assert.deepEqual(count('shadow', 1), [6]); for (const p of P) { p.far = 9; } all(); assert.deepEqual([...seen('main', 'skin'), ...seen('shadow', 'skin')], []); assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[6], [6], [6], [6]]);
  { const it = P[0].v.it = {}, own = () => S.pool[0].own.uTone.value.toArray(); P[0].far = 1; P[0].fair = .5; it.tone = [.4, .3, .2]; all(); assert.deepEqual(own(), [.4, .3, .2, .5]); it.tone = undefined; all(); assert.deepEqual(own(), [0, 0, 0, 0], 'packed without a tone: hands in the colour of the picture'); P[0].v.it = undefined; P[0].fair = undefined; P[0].far = 9; all(); }
  console.log(`Gloves on ${pick.length} of ${D.people.length} bodies: every point hangs on the body with a share of one, fingers are left out only under them. Bare hands the same: their edge lies on the arm, nails on every finger, and beyond ${NEAR[1]} m nothing changes.`);
}
// The helper that makes fine hands: one whose script does not load is forgotten, and the next wish starts another; what failed is asked for again after ten seconds; without work it ends after a minute; one that never answers is ended and replaced once, and then there are no fine hands; and a still never waits for ever. A body packed without a tone gets its hands all the same.
{
  const threads = [], due = []; let ok = false, now = 1e6; const was = { Worker: globalThis.Worker, set: globalThis.setTimeout, clear: globalThis.clearTimeout, error: console.error, now: Object.getOwnPropertyDescriptor(performance, 'now') };
  globalThis.Worker = class { constructor() { this.loads = ok; this.sent = 0; this.gone = false; threads.push(this); if (!ok) queueMicrotask(() => this.onerror?.({})); } postMessage({ id }) { this.sent++; if (this.loads) queueMicrotask(() => { if (!this.gone) this.onmessage({ data: { id, error: 'only a test' } }); }); } terminate() { this.gone = true; } }; // one that does not load says so once, and never answers
  globalThis.setTimeout = (f, ms) => { const t = { f, ms, on: true }; due.push(t); return t; }; globalThis.clearTimeout = t => { if (t) t.on = false; }; console.error = () => {}; performance.now = () => now;
  try {
    const { Fine } = await import('../src/world/assets/folk/fine.js?afresh'), F = new Fine(draw), v = k => ({ k, id: 'Female_Adult_01', hands: {} }), within = p => new Promise((yes, no) => { was.set(() => no(new Error('nobody ever answers')), 500); p.then(yes, no); }), S = F.skin;
    const first = S.set(v(1)); await within(Promise.all([first.made, S.begun])); assert(first.failed && S.state === 3); const n = threads.length; assert(threads.every(t => t.gone));
    ok = true; await within(S.set(v(2)).made); assert.equal(threads.length, n + 1, 'the next wish starts another helper'); // it answered: with an error of its own, but it answered
    assert.equal(S.set(v(1)), first); now += 11000; const again = S.set(v(1)); assert.notEqual(again, first); await within(again.made); assert.equal(threads.length, n + 1, 'a job that fails does not end the helper');
    const rest = due.filter(t => t.on); assert.equal(rest.length, 1); assert.equal(rest[0].ms, 60000); assert(!threads.at(-1).gone); rest[0].f(); assert(threads.at(-1).gone, 'without work it ends');
    now += 11000; await within(S.set(v(1)).made); assert.equal(threads.length, n + 2); assert(!threads.at(-1).gone);
    const near = { ...v(5), hands: {} }; await within(F.settle([{ v: near, slot: 0, far: 1, gloves: null }])); assert(S.sets.get(5).failed); await within(F.settle([{ v: near, slot: 0, far: 1, gloves: null }])); // for a still what failed is tried afresh at once
    // Of 32 bodies that were near once fourteen stay, those that are needed among them, without anybody new; after a minute only these.
    S.sets.clear(); let dropped = 0; for (let k = 0; k < 32; k++) S.sets.set(k, { k, geo: { dispose() { dropped++; } }, sums: { dispose() {} }, used: now - 9000 + k }); const here = [{ v: v(3), slot: 0, far: 4, gloves: null }], frames = n => { for (let i = 0; i < n; i++) { now += 500; F.ahead(here); F.tidy?.(); } }; frames(10); assert.equal(S.sets.size, 14, 'hands that nobody needs are let go'); assert(S.sets.has(3) && S.sets.has(31) && !S.sets.has(0)); frames(130); assert.deepEqual([...S.sets.keys()], [3], 'after a minute only those who are near'); assert.equal(dropped, 31); S.sets.clear(); await new Promise(r => was.set(r, 5));
    globalThis.Worker = class { postMessage() {} terminate() {} }; for (const t of due) if (t.on && t.ms === 60000) t.f(); due.length = 0; const long = F.settle([{ v: v(6), slot: 0, far: 1, gloves: null }]); await new Promise(r => was.set(r, 20)); const limit = due.filter(t => t.on && t.ms >= 20000 && t.ms <= 40000); assert(limit.length, 'a still does not wait for ever'); for (let i = 0; i < 4; i++) { for (const t of due.splice(0)) if (t.on && t.ms <= 40000) t.f(); else due.push(t); await new Promise(r => was.set(r, 5)); } await within(long);
    // It is still silent after a minute: ended, and a second one is asked; that one gets two minutes; then nobody is asked any more, and nobody waits.
    const quiet = []; globalThis.Worker = class { constructor() { this.gone = false; quiet.push(this); } postMessage() {} terminate() { this.gone = true; } }; const fire = async ms => { const L = due.filter(t => t.on && t.ms === ms); assert.equal(L.length, 1, `one timer of ${ms} ms`); L[0].on = false; L[0].f(); await new Promise(r => was.set(r, 5)); };
    const at = { v: v(8), slot: 0, far: 1, gloves: null }; await fire(60000); now += 11000; S.set(v(8)); await new Promise(r => was.set(r, 5)); const asked = quiet.length; assert.equal(asked, 1); await fire(120000); assert(quiet.at(-1).gone, 'one that never answers is ended'); now += 11000; S.set(v(9)); await new Promise(r => was.set(r, 5)); assert.equal(quiet.length, asked, 'no third one'); assert(S.sets.get(9).failed && !S.wants(9)); await within(F.settle([at]));
  } finally { globalThis.Worker = was.Worker; globalThis.setTimeout = was.set; globalThis.clearTimeout = was.clear; console.error = was.error; if (was.now) Object.defineProperty(performance, 'now', was.now); else delete performance.now; }
  console.log('The helper for hands: forgotten when its script does not load, asked again, gone after a minute without work, and nobody waits for it longer than half a minute.');
}

// Faster loading for a still is switched off again when preparing fails, while the near heads never answer, and only with the last of several who wait.
{
  const L = { dressed: Promise.resolve(), sharpen: async () => {}, rush: false, pic: { crew: 2, rush: false, flush() {} }, slots: [{ busy: true }] }, make = more => Object.assign(Object.create(FolkDraw.prototype), { L, list: [], choose() {}, fine: { settle: async () => {} }, ...more }), calm = () => assert.deepEqual([L.pic.crew, L.pic.rush, L.rush], [2, false, false], 'loading goes on as before'), after = ms => new Promise(r => setTimeout(r, ms));
  const a = make().settle(camera), b = make().settle(camera); await after(20); assert.equal(L.pic.crew, 8); L.slots[0].busy = false; await Promise.all([a, b]); calm(); L.slots[0].busy = true; const c = make().settle(camera); await after(20); const d = make().settle(camera); await after(20); L.slots[0].busy = false; await Promise.all([c, d]); calm();
  await assert.rejects(make({ choose() { throw new Error('lost'); } }).settle(camera)); calm(); await assert.rejects(make({ fine: { settle: async () => { throw new Error('lost'); } } }).settle(camera)); calm(); void make({ heads: { settle: () => new Promise(() => {}) } }).settle(camera); await after(20); calm();
  console.log('Faster loading for a still ends with the last who waits for it, also when preparing fails or never ends.');
}

// A film waits for all that shows only from near by of everybody its lens comes close to, now or in the next seconds, and keeps it. When it goes on nothing is still coming in, nobody who is near already has lost their pictures to somebody who is only expected, and it does not wait for what has failed (near.js).
{
  const { missing, whom } = await import('../src/world/assets/folk/near.js'), { PLACES, WITHIN, reaches } = await import('../src/world/assets/folk/cast.js'), crew = globalThis.Worker, loud = console.error, clock = Object.getOwnPropertyDescriptor(performance, 'now'), jobs = [], hands = new Set(); let now = 1e6; performance.now = () => now;
  globalThis.Worker = class { constructor() { hands.add(this); } postMessage(m) { jobs.push([this, m]); } terminate() {} }; const picture = { array: new Uint8Array(4) }, rest = () => new Promise(r => setImmediate(r)), answer = async wrong => { for (const [w, m] of jobs.splice(0)) w.onmessage({ data: wrong ? { id: m.id, error: 'gone' } : { id: m.id, out: [{ data: { bodyC: picture, headC: picture, bodyN: picture, headN: picture } }] } }); await rest(); };
  const lens = { position: new THREE.Vector3(), projectionMatrix: { elements: { 5: 2.1445 } } }, who = (k, x, more) => ({ x, y: -.9, z: 0, H: 1.7, slot: -1, gloves: null, v: { k, it: { id: 'body ' + k }, hands: {} }, ...more }), made = () => ({ state: 2, all: new Map(), get sets() { return this.all; }, set(v) { let s = this.all.get(v.k); if (!s) this.all.set(v.k, s = { k: v.k, t0: now }); return s; } });
  const open = list => { const L = { items: Array.from({ length: 60 }, (_, k) => ({ id: 'body ' + k })), guests: [], big: { groups: [{ end: 14, first: 0 }], H: {} }, slots: Array.from({ length: PLACES }, () => ({ k: -1, used: 0 })), pic: { approach() {}, put: async () => {}, flush() {} } }, glove = made(), skin = made(), heads = { on: true, state: 2, heads: new Map(), who() {}, line: () => -1, head(v) { let h = this.heads.get(v.k); if (!h) this.heads.set(v.k, h = { t0: now }); return h; } }; return { L, list, fine: { glove, skin }, heads, face() {} }; };
  const till = async (d, ways, most = 99) => { let n = 0; while (missing(d, lens, ways)) { assert(++n < most, 'a film waits for ever'); await answer(); for (const K of [d.fine.glove.sets, d.fine.skin.sets, d.heads?.heads ?? new Map()]) for (const s of K.values()) s.geo ??= {}; now += 20; } return n; }, known = d => [...d.L.slots.filter(s => s.k >= 0), ...d.heads.heads.values(), ...d.fine.skin.sets.values()].every(s => s.t0 === -1e6);
  try {
    const row = Array.from({ length: 40 }, (_, k) => who(k, k + 1)), ways = [[15, 0, 0, 1], [30, 0, 0, 1]], order = whom(row, [0, 0, 0, 1], ways, WITHIN).map(q => q[1].v.k); assert.deepEqual(order.slice(0, 8), [0, 1, 2, 3, 4, 5, 6, 7], 'who is near now comes first'); assert.equal(order.length, 38); assert.deepEqual(order.slice(8, 10).sort((a, b) => a - b), [14, 29]);
    const d = open(row); assert(missing(d, lens, ways) > 0); assert.equal(jobs.length, 1, 'pictures come one body after the other'); await till(d, ways); const have = new Set(d.L.slots.map(s => s.k)); assert.equal(have.size, PLACES); for (let k = 0; k < 8; k++) assert(have.has(k), `body ${k} is near and has no pictures`); assert.equal(d.heads.heads.size, 27, 'heads of all within 6 m now or soon'); assert.equal(d.fine.skin.sets.size, 17, 'hands of all within 4 m'); assert(known(d), 'something is still coming in'); assert.equal(missing(d, lens, ways), 0); assert.equal(jobs.length, 0); assert.equal(d.filmed, now);
    lens.position.x = 15; await till(d, [[30, 0, 0, 1]]); const then = new Set(d.L.slots.map(s => s.k)); for (let k = 8; k < 21; k++) assert(then.has(k), `body ${k} is near and has no pictures`); lens.position.x = 0; // farther on others have them
    const far = open([who(1, 30), who(2, 12, { gloves: {} }), who(3, 14)]); assert.equal(await till(far, []), 1); assert.deepEqual([far.fine.glove.sets.size, far.fine.skin.sets.size, far.heads.heads.size], [1, 0, 0], 'nothing but gloves matters beyond nine metres'); assert.equal(missing(open([who(1, 30)]), lens, []), 0); assert(missing(open([who(1, 30)]), lens, [[24, 0, 0, 1]]) > 0); await answer(); assert(missing(open([who(1, 30)]), lens, [[3, 0, 0, 4]]) > 0, 'a long lens brings them near'); await answer();
    // More bodies near by than there are places: as the lens goes past them nobody's clothes change from one picture to the next, neither of whoever gets a place nor of whoever loses it
    const many = Array.from({ length: 30 }, (_, k) => who(k, k * .37, { v: { k: k % 27 } })), clear = (p, e) => { const t = Math.max(0, Math.min(1, e - p.far)); return t * t * (3 - 2 * t); }; let was = null, most = 0, full = 0; for (let x = -12; x < 22; x += .01) { for (const p of many) p.far = Math.hypot(p.x - x, 2); const e = reaches(many), near = new Map(); for (const p of many) near.set(p.v.k, Math.min(near.get(p.v.k) ?? 99, p.far)); const have = new Set([...near].sort((a, b) => a[1] - b[1]).slice(0, PLACES).map(q => q[0])), is = many.map(p => clear(p, e)); is.forEach((c, i) => { assert(!c || have.has(many[i].v.k), 'large pictures of somebody who has no place'); full = Math.max(full, c); if (was) most = Math.max(most, Math.abs(c - was[i])); }); was = is; } assert(most < .03, `clothes change by ${most.toFixed(2)} from one picture to the next`); assert.equal(full, 1); assert.equal(reaches(many.slice(0, 3)), WITHIN);
    console.error = () => {}; const lost = open([who(5, 3)]); missing(lost, lens); await answer(true); for (const K of [lost.fine.skin.sets, lost.heads.heads]) for (const s of K.values()) s.failed = now; assert.equal(missing(lost, lens), 0, 'a film waits for pictures that did not come'); assert.equal(jobs.length, 0); now += 11000; assert(missing(lost, lens) > 0); assert.equal(jobs.length, 1, 'they are asked for again'); await answer(); assert.equal(lost.L.slots.filter(s => s.k === 5).length, 1);
    const late = open([who(5, 3)]); late.heads = null; late.face = () => { late.heads ??= { come: true }; }; missing(late, lens); await answer(); for (const s of late.fine.skin.sets.values()) s.geo = {}; assert.equal(missing(late, lens), 1, 'a film waits until heads can be made'); late.heads.lost = true; assert.equal(missing(late, lens), 0, 'heads that cannot be made hold up a film');
  } finally { for (const w of hands) clearTimeout(w.rest); globalThis.Worker = crew; console.error = loud; if (clock) Object.defineProperty(performance, 'now', clock); else delete performance.now; }
  console.log(`Near by in a film: pictures of ${PLACES} bodies, within ${WITHIN} m, heads and hands of all who come near the lens now and in the next seconds are there before a picture is taken, and where there are more people than places nobody changes at once.`);
}

// Things in people's hands: a shape is built when somebody first holds the thing, the fine one when a lens comes near, each once, and it is the shape that goods.js describes, also after the buffer has grown. What shares the shapes (life/dishes.js) sees them all.
{
  const built = [], own = { ...GOODS }, ids = Object.keys(GOODS), crew = globalThis.Worker; globalThis.Worker = undefined; for (const id of ids) GOODS[id] = fine => { built.push(id + (fine ? ' fine' : '')); return own[id](fine); };
  try {
    const cam = new THREE.PerspectiveCamera(70, 1, .1, 80), sun = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 80); for (const c of [cam, sun]) c.updateMatrixWorld();
    const e = { camera: cam, shadows: { cams: [sun] }, opaque: new THREE.Scene(), casters: new THREE.Scene(), r: { extensions: { has: () => false }, getContext: () => ({}) } }, list = [], kit = new Kit(e, { draw: { out: new Float32Array(12), list } }), { geo } = kit, share = Object.assign(Object.create(Object.getPrototypeOf(kit)), { engine: e, num: kit.num, reach: kit.reach, geo, mat: kit.mat, start: kit.start, count: kit.count, room: 0, n: 0, crowd: { draw: { out: null, list } } }); share.need(8);
    const hold = (id, z) => ({ far: 6, seed: 3, place: [0, 0, -z, 1, 0], count: 1, items: [{ id, bone: -1, tint: 0, was: new Float32Array(12), seen: -9, m: Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0) }] });
    assert.equal(built.length, 0, 'nothing is built before somebody holds something'); assert.equal(kit.geo.shelf.lost, 2, 'here there is no helper: all is made at once'); assert(kit.view.geometry.index.count > 0);
    list.push(hold('mug', 20)); kit.flush(); assert.deepEqual(built, ['mug']); kit.flush(); share.flush(); assert.equal(built.length, 1, 'only once'); list[0].place[2] = -2; kit.flush(); assert.deepEqual(built, ['mug', 'mug fine']); kit.main(); assert.equal(kit.view._multiDrawCount, 1); assert.equal(kit.view._multiDrawCounts[0], kit.count[kit.num.mug * 2]); assert(kit.view._multiDrawCounts[0] > 0);
    let freed = 0; geo.addEventListener('dispose', () => freed++); list.length = 0; for (const id of ids) list.push(hold(id, 2)); share.flush(); kit.flush(); assert.equal(built.length, ids.length * 2); assert(freed > 0, 'what became too small is given back'); assert.equal(new Set(built).size, built.length);
    const a = geo.attributes, X = geo.index.array; for (const id of ids) for (const plain of [0, 1]) { const s = own[id](!plain), k = kit.num[id] * 2 + plain, o = kit.start[k]; assert.equal(kit.count[k], s.T.length, id); let far = 0; for (let i = 0; i < s.T.length; i++) { const v = s.T[i], w = X[o + i], m = PAINT[s.M[v]]; for (let c = 0; c < 3; c++) { assert(Math.abs(a.position.array[w * 3 + c] - s.P[v * 3 + c]) < 1e-6, id); assert.equal(a.normal.array[w * 4 + c], Math.round(s.N[v * 3 + c] * 127) || 0, id); } assert.equal(a.aKind.array[w * 4], m.k ?? 0, id); assert.equal(a.aCol.array[w * 4 + 3], Math.round(m.r * 255), id); far = Math.max(far, Math.hypot(s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2])); } assert(kit.reach[kit.num[id]] > far - 1e-6, id); }
    // A newspaper: its halves meet in the fold, the paper lies between the fingers where it is held, the loose corner falls over away from the reader, paper is not stretched, and every corner knows its place on the printed page
    for (const fine of [true, false]) { const [L, R] = [own.news(fine), own.news2(fine)]; assert.equal(L.own.length, L.P.length); assert.equal(R.own[2], 1); assert.deepEqual(new Set([...L.own.filter((_, i) => i % 3 === 2), ...R.own.filter((_, i) => i % 3 === 2)]), new Set(fine ? [0, .3, .7, 1] : [0, 1])); for (let v = 0; v < L.M.length; v++) { const [x, y, z] = L.P.slice(v * 3), [u, down] = L.own.slice(v * 3), [x2, y2, z2] = R.P.slice(v * 3); assert(u >= 0 && u <= 1 && down >= 0 && down <= 1); if (u === 0) assert(Math.hypot(x - x2, y - y2, z + z2) < .0015, `the halves are ${(Math.hypot(x - x2, y - y2, z + z2) * 1000).toFixed(1)} mm apart in the fold`); if (Math.hypot(x + .02, y + .045) < .02) assert(Math.abs(z) < .003, `the paper is ${(z * 1000).toFixed(1)} mm beside the fingers`); if (u === 1 && down === 0) assert(z > .04 && z < .11 && -z2 > .04 && -z2 < .11, 'the corner falls over'); }
      for (const S of [L, R]) for (let i = 0; i < S.T.length; i += 3) for (const [a, b] of [[0, 1], [1, 2]]) { const [p, q] = [S.T[i + a], S.T[i + b]], real = Math.hypot(...[0, 1, 2].map(c => S.P[p * 3 + c] - S.P[q * 3 + c])), flat = Math.hypot((S.own[p * 3] - S.own[q * 3]) * .29, (S.own[p * 3 + 1] - S.own[q * 3 + 1]) * .46); assert(Math.abs(real / flat - 1) < .08, `paper ${(real / flat * 100 - 100).toFixed(0)} % too long`); } }
    // What is printed on it is drawn by a helper that ends right after: only dots may cross over, for a picture that lies on the graphics card goes with the helper, and the paper was black. Whoever reads far away prints nothing.
    { const names = ['OffscreenCanvas', 'postMessage', 'close', 'Worker'], before = names.map(n => Object.getOwnPropertyDescriptor(globalThis, n)), { WIDE, HIGH } = await import('../src/world/assets/folk/act/news.js'); let sent = null, ended = false, asked = 0, w = null, old = 0;
      const pen = new Proxy({ measureText: s => ({ width: s.length * 4 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(200) }) }, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })), set: () => true });
      try {
        globalThis.OffscreenCanvas = class { constructor(w, h) { Object.assign(this, { w, h }); } getContext() { return pen; } transferToImageBitmap() { return { onCard: true }; } }; globalThis.postMessage = (data, moved = []) => { assert.equal(ended, false); sent = structuredClone(data, { transfer: moved.filter(q => q instanceof ArrayBuffer) }); }; globalThis.close = () => { ended = true; }; await import('../src/world/assets/folk/act/news.worker.js');
        assert(ended && Array.isArray(sent) && sent.every(q => q instanceof ArrayBuffer || typeof q === 'number'), 'the sheet crosses over as dots'); assert.deepEqual([sent[0].byteLength, ...sent.slice(1)], [WIDE * 3 * HIGH * 4, WIDE * 3, HIGH]);
        globalThis.Worker = class { constructor(url) { assert(/news\.worker\.js$/.test(url)); asked++; w = this; } terminate() {} }; kit.printed = false; list.length = 0; list.push({ ...hold('news', 20), far: 20 }); kit.flush(); assert.equal(asked, 0); list[0].far = 6; kit.news.value.addEventListener('dispose', () => old++); kit.flush(); kit.flush(); assert.equal(asked, 1, 'printed once'); w.onmessage({ data: sent });
        const t = kit.news.value; assert.equal(kit.mat.main.uniforms.tNews.value, t); assert.equal(old, 1); assert.deepEqual([t.image.width, t.image.height, t.image.data.length, t.flipY, t.generateMipmaps], [WIDE * 3, HIGH, WIDE * 3 * HIGH * 4, false, true]); assert(t.image.data.every(q => q === 200), 'every dot arrives'); assert.deepEqual([t.colorSpace, t.minFilter, t.magFilter], [THREE.SRGBColorSpace, THREE.LinearMipmapLinearFilter, THREE.LinearFilter]); list.length = 0;
      } finally { names.forEach((n, i) => before[i] ? Object.defineProperty(globalThis, n, before[i]) : delete globalThis[n]); } }
    // In the page a helper makes them, and no picture waits for it: nothing is drawn until the plain shape is there, then that one also from near by until the fine one is; whoever takes pictures for a film gets all at once; and if the helper fails or says nothing, they are made here, one in a picture.
    { const { pack } = await import('../src/world/assets/folk/act/pack.js'), crews = [], all = Object.values(own), errors = [], loud = console.error, clock = Object.getOwnPropertyDescriptor(performance, 'now'); let now = 1e6; performance.now = () => now; console.error = (...a) => errors.push(a.join(' '));
      globalThis.Worker = class { constructor() { this.jobs = []; this.gone = false; crews.push(this); } postMessage(part) { this.jobs.push(part); } terminate() { this.gone = true; } answer(n = 1e9) { for (const part of this.jobs.splice(0, n)) this.onmessage({ data: [part, pack(all[part >> 1](!(part & 1)))] }); } };
      try {
        let K = null; const fresh = () => { clearTimeout(K?.geo.shelf.rest); list.length = 0; built.length = 0; return new Kit({ ...e, sets: [] }, { draw: { out: new Float32Array(12), list } }); }, drawn = K => { K.flush(); K.main(); K.shadow(sun, cam.position); return [K.view, ...K.casts].map(g => [...g._multiDrawCounts].slice(0, g._multiDrawCount)); }; K = fresh(); const k = K.num.fry * 2, S = () => K.geo.shelf, [plain, fine] = [false, true].map(f => own.fry(f).T.length);
        assert.equal(crews.length, 0); list.push(hold('fry', 1.2)); assert.deepEqual(drawn(K), [[], []]); assert.equal(crews.length, 1); assert.deepEqual(crews[0].jobs, [k + 1, k]); drawn(K); assert.equal(crews[0].jobs.length, 2, 'asked once'); crews[0].answer(1); assert.deepEqual(drawn(K), [[plain], [plain]]); crews[0].answer(); assert.deepEqual(drawn(K), [[fine], [fine]]); assert.equal(K.reach[k / 2], S().reach[k / 2]); assert.equal(built.length, 0, 'the page itself made none');
        list[0] = hold('mug', 10); K.flush(); assert.deepEqual(crews[0].jobs, [K.num.mug * 2 + 1, K.num.mug * 2].slice(0, crews[0].jobs.length)); K.engine.shutter = {}; assert.equal(drawn(K)[0].length, 1, 'a picture of a film has it at once'); const { nv } = S(); assert(built.length); crews[0].answer(); assert(S().nv - nv < 700, 'nothing twice'); drawn(K); K.engine.shutter = null;
        assert.equal(K.there('nothing like that'), true); assert.equal(K.there('pan'), false); K.ahead({ n: 1, things: [{ id: 'lid' }, { id: 'chef' }] }, 3); assert.deepEqual(crews[0].jobs.map(q => q >> 1).filter((q, i, l) => l.indexOf(q) === i), [K.num.pan, K.num.lid]); S().hurry = now + 5; assert.equal(K.there('chef'), true); S().hurry = 0; crews[0].answer(); assert.equal(K.there('pan'), true);
        K = fresh(); for (const id of ['mug', 'pan', 'lid', 'chef']) list.push(hold(id, 20)); K.flush(); now += 20000; for (let n = 0; n < 9; n++) { now += 17; K.flush(); } assert.equal(built.length, 0, 'a picture of twenty seconds is no silence of the helper'); crews.at(-1).answer(); assert.equal(drawn(K)[0].length, 4); assert.equal(built.length, 0);
        K = fresh(); for (const id of ['mug', 'pan', 'lid', 'chef']) list.push(hold(id, 20)); for (let n = 0; n < 51; n++) { K.flush(); now += 100; } assert.equal(built.length, 0); for (let n = 1; n < 5; n++) { K.flush(); assert.equal(built.length, n, 'one in a picture'); now += 17; } assert.equal(drawn(K)[0].length, 4); { const w = crews.at(-1), { nv } = S(); assert(!w.gone && S().lost === 0 && !errors.length, 'a late helper is not given up'); w.answer(); assert.equal(S().nv, nv, 'what comes late is not laid in twice'); list.push(hold('board', 20)); K.flush(); assert.deepEqual(w.jobs, [K.num.board * 2 + 1]); for (let n = 0; n < 40; n++) { now += 100; K.flush(); } w.answer(); assert.equal(drawn(K)[0].length, 5); assert.equal(built.length, 4, 'it has taken over again'); }
        // Both ways end in the same shapes: one buffer filled by the helper in another order and with its arrays sent over as a thread sends them, one by the page itself after the helper broke down, both growing on the way.
        { const sent = new Shelf(), alone = new Shelf(), parts = [...all.keys()].flatMap(i => [i * 2 + 1, i * 2]), mixed = [...all.keys()].sort((a, b) => a * 37 % 101 - b * 37 % 101).flatMap(i => [i * 2 + 1, i * 2]); for (const p of mixed) sent.get(p); const w = crews.at(-1); assert.deepEqual(w.jobs, mixed); const answer = w.onmessage; w.onmessage = ({ data }) => answer({ data: structuredClone(data) }); w.answer(); clearTimeout(sent.rest);
          alone.get(parts[0]); crews.at(-1).onerror({}); assert.equal(alone.lost, 1); for (const p of parts) { now += 17; alone.get(p); } assert.equal(errors.splice(1).length, 0);
          for (const p of parts) { assert.equal(sent.count[p], alone.count[p], `part ${p}`); assert(sent.count[p] > 0); assert.equal(sent.reach[p >> 1], alone.reach[p >> 1]); for (const [name, { itemSize: n }] of Object.entries(sent.geo.attributes)) { const [a, b] = [sent, alone].map(s => s.geo.attributes[name].array), [A, B] = [sent, alone].map(s => s.geo.index.array); for (let i = 0; i < sent.count[p]; i++) for (let c = 0; c < n; c++) if (a[A[sent.start[p] + i] * n + c] !== b[B[alone.start[p] + i] * n + c]) assert.fail(`${ids[p >> 1]} (part ${p}): ${name} of corner ${i} differs between helper and page`); } } errors.length = 0; }
        K = fresh(); list.push(hold('mug', 20)); K.flush(); crews.at(-1).onerror({}); assert(crews.at(-1).gone && S().lost === 1 && errors.length === 1); now += 17; K.flush(); assert.deepEqual(built, ['mug']); clearTimeout(S().rest);
      } finally { console.error = loud; if (clock) Object.defineProperty(performance, 'now', clock); else delete performance.now; } }
  } finally { Object.assign(GOODS, own); globalThis.Worker = crew; }
  console.log(`Things in hands: none of the ${ids.length} is built before somebody holds it, each at each level once, and all are what they are meant to be.`);
}
