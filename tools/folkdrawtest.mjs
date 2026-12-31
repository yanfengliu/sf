// node tools/folkdrawtest.mjs — the playable person uses one row until a cast joins in, and everybody brings the light of the room they are in.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FolkDraw, DRAW } from '../src/world/assets/folk/draw.js';
import { Crowd } from '../src/world/assets/folk/crowd.js';
import { Kit } from '../src/world/assets/folk/act/kit.js';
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
console.log('Everybody and what they hold in the light of their own room, nobody outdoors in any.');

// Hands for a lens that comes near (hands.js) and leather gloves (glove.js), made for everybody as the helper does it.
{
  const { default: fs } = await import('node:fs'), { unpack } = await import('./bake/pack.mjs'), { assemble } = await import('../src/world/assets/folk/assemble.js'), { glove } = await import('../src/world/assets/folk/glove.js'), { PART, leather, SIZE } = await import('../src/world/assets/folk/leather.js'), { B } = await import('../src/world/assets/folk/rig.js');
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
  const t = leather(); assert.equal(t.length, SIZE * SIZE * 12); for (let k = 0; k < 3; k++) { let a = 0, b = 0; for (let i = 0; i < SIZE * SIZE; i++) { a += t[(k * SIZE * SIZE + i) * 4] - 127.5; b += t[(k * SIZE * SIZE + i) * 4 + 1] - 127.5; } assert(Math.abs(a / SIZE / SIZE) < 1.5 && Math.abs(b / SIZE / SIZE) < 1.5, 'leather leans'); }

  // Whoever wears gloves and is near leaves the hands of the body out; everybody else is drawn exactly as before.
  globalThis.Worker ??= class { postMessage() {} }; // a helper that never answers
  draw.list.length = 0; draw.begin(); draw.force = null; for (let i = 0; i < 4; i++) join(i); const P = draw.list, less = { hand: 1, glove: 2 }, w = { k: 7, hands: {}, lods: v.lods.map((l, i) => ({ ...l, less: i < 2 ? less : null })) }; for (const p of P) { p.v = w; p.thing = null; p.far = 2; p.slot = p.row; }
  const count = (kind, row) => { const o = draw.mesh[kind], out = []; for (let i = 0; i < o._multiDrawCount; i++) if (o.draws[i * DRAW] === row) out.push(o._multiDrawCounts[i]); return out; }, seen = kind => draw.fine.pool.map((q, i) => q?.[kind].visible ? i : -1).filter(i => i >= 0); draw.visitor.w = -1;
  Object.assign(P[1], { gloves: true }); Object.assign(P[2], { gloves: true, far: 13.2 }); Object.assign(P[3], { gloves: true, far: 5.2 });
  draw.main(camera); assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[6], [6], [6], [6, 6]]); assert.deepEqual(seen('main'), []); assert(draw.mesh.main.draws[DRAW + 3] >= 4 && draw.mesh.main.draws[3] < 2); // not made yet: the hand of the body, painted
  draw.fine.state = 2; draw.fine.sets.set(7, { k: 7, geo: new THREE.BufferGeometry(), leaves: 'glove', turn: new Float32Array(240), hands: new Float32Array(18), sums: null });
  draw.main(camera); assert.deepEqual([0, 1, 2, 3].map(r => count('main', r)), [[6], [4], [6], [4, 4]]); assert.deepEqual(seen('main'), [1, 3]); assert.equal(draw.fine.pool[3].own.uMan.value.z, 1); // fading between the two near levels both leave them out, and the gloves are there once
  P[2].far = 12; draw.main(camera); assert.deepEqual(count('main', 2), [4, 6]); assert(draw.fine.pool[2].own.uMan.value.z < 1); // on the way to the third level both dissolve together
  draw.shadow(light, camera.position); assert.deepEqual([0, 1].map(r => count('shadow', r)), [[6], [4]]); assert.deepEqual(seen('shadow'), [1, 2, 3]);
  P.forEach(p => { p.gloves = null; }); draw.main(camera); draw.shadow(light, camera.position); assert.deepEqual([...seen('main'), ...seen('shadow')], []); assert.deepEqual(count('main', 1), [6]);
  console.log(`Gloves on ${pick.length} of ${D.people.length} bodies: every point hangs on the body with a share of one, fingers are left out only under them.`);
}
