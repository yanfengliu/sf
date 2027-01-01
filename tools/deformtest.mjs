// node tools/deformtest.mjs — one walker, an arriving cast and the motion kept between frames.
import assert from 'node:assert/strict';
import { Deform, SLOTS, WIDE, TALL, ROUNDS, SHORT, LONG, REST } from '../src/world/assets/folk/deform.js';
import { NUMBERS, SCALE, JOINTS, FRESH, CALM, flesh } from '../src/world/assets/folk/body.js';
import { ROW } from '../src/world/assets/folk/pose.js';
import { B } from '../src/world/assets/folk/rig.js';

const it = { muscles: [], soft: Array(11).fill([0, 0, 0, 0, 0, 0, 0]), bind: new Float32Array(240) };
const people = Array.from({ length: SLOTS }, (_, i) => ({
  v: { it, base: i * 37, n: i + 3 }, seed: i, row: i, slot: i,
}));
const cast = new Float32Array(SLOTS * ROW), solo = cast.subarray(0, ROW);
for (const p of people) cast[p.row * ROW] = 1;
const targets = d => [...d.aim, ...d.state, ...d.work, d.nrm];
function check(d, capacity) {
  for (const t of targets(d)) {
    assert.equal(t.width, WIDE);
    assert.equal(t.height, capacity * TALL);
    assert.equal(t.viewport.w, SLOTS * TALL);
  }
  assert.equal(d.faces.length, capacity * NUMBERS);
  assert.equal(d.faceT.image.data, d.faces);
  assert.equal(d.faceT.image.height, capacity);
}

for (const hz of [60, 120, 240]) for (const group of [false, true]) {
  const init = new Set(), copies = new Map(), draws = [];
  let lost = false, owed = 0;
  const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {}, isContextLost: () => lost };
  const r = {
    domElement: new EventTarget(), compile: () => [], getContext: () => gl,
    initRenderTarget(t) { for (const tex of t.textures) init.add(tex); },
    copyTextureToTexture(from, to) { assert(init.has(to)); copies.set(from, to); },
    setRenderTarget() {}, render(scene) { draws.push(scene.children[0].material.name); },
  };
  const d = new Deform({ r, frameNo: 1 }, {});
  const frame = (n, fresh, pose = cast) => {
    draws.length = 0;
    d.frame(people.slice(0, n), people.slice(n - fresh, n), pose, null, null, 1 / hz, 3);
    // However fast the pictures come, a step of the clothes lasts at least SHORT; in between they go along with the body, without rounds of corrections.
    const runs = n && !lost; if (runs) owed += 1 / hz; const steps = owed > SHORT; if (steps) owed = 0;
    assert.equal(draws.length, runs ? 4 + (steps ? ROUNDS : 0) + (fresh ? 2 : 0) : 0);
  };
  const normals = [...d.nrm.textures];
  let disposed = 0;
  for (const t of [...targets(d), d.faceT]) t.addEventListener('dispose', () => disposed++);
  check(d, 1);
  frame(0, 0);
  check(d, 1);
  frame(1, 1, group ? cast : solo);
  frame(1, 0, group ? cast : solo);
  check(d, group ? SLOTS : 1);
  assert.equal(disposed, group ? 8 : 0);
  assert.equal(copies.size, 0);

  // A second actor arrives. Preserve the old targets, positions and
  // velocities if the first actor was already using the smaller images.
  const old = [d.aim[d.k], d.state[d.k]];
  frame(2, 1);
  const prev = d.k ^ 1;
  if (!group) {
    assert.equal(copies.get(old[0].texture), d.aim[prev].texture);
    assert.equal(copies.get(old[1].texture), d.state[prev].texture);
    assert.equal(copies.get(old[1].textures[1]), d.state[prev].textures[1]);
  }
  assert.equal(d.all.tTgt0.value, d.aim[prev].textures[0]);
  assert.equal(d.all.tOld.value, d.state[prev].textures[0]);
  assert.equal(d.all.tVel.value, d.state[prev].textures[1]);
  for (let i = 0; i < 2; i++) assert.equal(normals[i], d.nrm.textures[i]);
  check(d, SLOTS);
  for (let i = 0; i < 4; i++) {
    frame(SLOTS, SLOTS - 2); frame(1, 0); frame(0, 0); frame(2, 2);
    assert.equal(copies.size, group ? 0 : 3);
    assert.equal(disposed, 8);
  }

  lost = true;
  r.domElement.dispatchEvent(new Event('webglcontextlost'));
  frame(2, 0);
  lost = false;
  draws.length = 0;
  d.frame(people.slice(0, 2), [], cast, null, null, 1 / hz, 3); owed += 1 / hz; if (owed > SHORT) owed = 0;
  assert.equal(draws[1], 'folk-start');
  frame(2, 0);
  assert.equal(copies.size, group ? 0 : 3);
}
// The clock of the clothes. A picture of a film is exposed at 32 moments that lie a quarter of a millisecond apart; a step at each of them and a long one over the time while the shutter is closed threw hems and sleeves to and fro within every picture (found on 1 January 2027, on the boy in the film's flat).
{
  const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {}, isContextLost: () => false }, draws = [], r = { domElement: new EventTarget(), compile: () => [], getContext: () => gl, initRenderTarget() {}, copyTextureToTexture() {}, setRenderTarget() {}, render(scene) { draws.push([scene.children[0].material.name.slice(5), ...d.uStep.value.toArray()]); } }, engine = { r, frameNo: 1 }, d = new Deform(engine, {}), rest = Array(REST).fill(['guess', ...Array(ROUNDS).fill('solve'), 'keep']).flat(), ride = ['move', 'guess', 'keep', 'turn'], step = ['move', 'guess', ...Array(ROUNDS).fill('solve'), 'keep', 'turn'];
  const all = people.slice(0, 4).map((p, i) => ({ ...p, far: 9, light: i < 2 ? [.1, .1, .1] : null })), at = (time, since, young = []) => { draws.length = 0; d.frame(all, young, cast, null, null, since, time); return { names: draws.map(q => q[0]), last: draws.at(-1), fresh: all.map(p => d.faces[p.slot * NUMBERS + FRESH]), calm: all.map(p => d.faces[p.slot * NUMBERS + CALM]) }; };
  // A film begins: everybody in it hangs before the first picture, in steps as long as its own will be.
  const fps = 60, film = engine.shutter = { i: 0, n: 1, dt: 1 / fps }; let t = 1000, got = at(t, 0, all); assert.deepEqual(got.names, ['move', 'start', ...rest, ...ride]); assert(draws.slice(2, 2 + rest.length).every(q => Math.abs(q[1] - 1 / fps) < 1e-9 && q[3] === q[1] && q[4] === 1)); assert.deepEqual(got.last.slice(1), [0, t, 0, 0]); assert.deepEqual(got.calm, [1, 1, 0, 0], 'the wind of the street blows in a room');
  for (let i = 0; i < 12; i++) { got = at(t, 0); assert.deepEqual(got.names, ride); } assert.deepEqual(got.fresh, [2, 2, 2, 2], 'who hangs already has to take up the way of the body with the first step');
  // One step for each picture, at its first moment, as long as all that has passed since the one before.
  let was = t; for (let k = 0; k < 4; k++) for (film.i = 0; film.i < 32; film.i++) { const now = 1000 + k / fps + film.i / 32 / 2 / fps; got = at(now, now - was); was = now; const begins = k > 0 && !film.i; assert.deepEqual(got.names, begins ? step : ride, `picture ${k}, moment ${film.i}`); assert(Math.abs(got.last[1] - (begins ? 1 / fps : 0)) < 1e-9); assert.deepEqual(got.fresh, k > 1 || k === 1 && film.i ? [0, 0, 0, 0] : [2, 2, 2, 2]); }
  // The film is moved on, or back: everybody hangs anew, nobody is flung there. A draft with ten pictures a second has no such break, only longer steps.
  film.i = 0; for (const to of [1005, 1001]) { assert.deepEqual(at(to, 1 / fps).names, ['move', 'start', ...rest, ...step]); t = to; } got = at(t += .1, .1); assert.deepEqual(got.names, step); assert.equal(got.last[1], LONG);
  // Without a film: whoever comes round a corner far away begins as the tailor made them, whoever turns up close by hangs already.
  engine.shutter = null; assert.deepEqual(at(t += 1 / 60, 1 / 60, [all[1]]).names, ['move', 'start', ...step]); all[1].far = 3; got = at(t += 1 / 60, 1 / 60, [all[1]]); assert.deepEqual(got.names, ['move', 'start', ...rest, ...step]); assert.deepEqual(got.fresh, [0, 2, 0, 0]); assert.deepEqual(at(t += .5, .5).names, step); assert.equal(draws.at(-1)[1], LONG);
}
// Somebody whose attitude is still missing for a picture (a row of zeros) must not keep broken numbers: neck, trunk and legs would be gone for good.
{
  const body = { muscles: Array.from({ length: 30 }, (_, i) => [i % 5, 0, i * .01, 0, i % 5 + 1, 0, .2 + i * .01, 0, .01, 1, .2]), soft: Array.from({ length: 11 }, (_, i) => [i % 5, 0, .1, .05, 14, .3, .02]), bind: new Float32Array(240), tail: [0, 0, 0, 0, -.2, -.05, 1] };
  const p = { v: { it: body }, seed: 4 }, stands = new Float32Array(ROW), none = new Float32Array(ROW), row = new Float32Array(NUMBERS); for (let b = 0; b < ROW; b += 12) { stands[b] = stands[b + 5] = stands[b + 10] = 1; stands[b + 7] = 1; }
  const whole = () => row.every(x => x - x === 0); for (const [M, n] of [[stands, 3], [none, 1], [stands, 40], [none, 3], [stands, 3]]) for (let i = 0; i < n; i++) { flesh(p, M, 0, 1 / 60, i / 60, row, 0); assert(whole(), 'broken numbers'); assert(row[SCALE] > .9); }
}
// Far from the middle of the city everybody near is counted from an anchor, a place of whole metres close to them. A pose has to come out right to a thousandth of a millimetre from there, and what was counted from the anchor of the picture before has to mean the same spot when that has moved on.
{
  const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {}, isContextLost: () => false }, r = { domElement: new EventTarget(), compile: () => [], getContext: () => gl, initRenderTarget() {}, copyTextureToTexture() {}, setRenderTarget() {}, render() {} };
  const d = new Deform({ r, frameNo: 1 }, {}), out = new Float32Array(SLOTS * ROW), slot = 5, p = { v: { it, base: 0, n: 3 }, seed: 1, row: 2, slot, exact: new Float64Array(ROW) }, E = p.exact, A = d.anchor, now = c => A[slot * 4 + c], was = c => A[(SLOTS + slot) * 4 + c], worst = { now: 0, was: 0, joint: 0 }; let last = null, moved = 0, held = null;
  const pose = (x, z) => { for (let i = 0; i < ROW; i += 12) { const a = i * .003 + x; E.set([Math.cos(a), 0, Math.sin(a), x + .3 * Math.sin(i), 0, 1, 0, 97.123 + i * .001, -Math.sin(a), 0, Math.cos(a), z + .2 * Math.cos(i)], i); } out.set(E, p.row * ROW); };
  const off = (R, at, M) => { let e = 0; for (let i = 3; i < ROW; i += 4) e = Math.max(e, Math.abs(R[slot * ROW + i] + at((i >> 2) % 3) - M[i])); return e; };
  for (let f = 0; f < 1000; f++) {
    pose(2190.123456789 + f * .028 + (f > 700 ? 300 : 0) /* and once far away at a stroke */, -3456.7654321 + f * .003); d.frame([p], f ? [] : [p], out, null, null, 1 / 60, f / 60); const k = d.k; for (let c = 0; c < 3; c++) assert(Number.isInteger(now(c)) && Math.abs(E[c * 4 + 3] - now(c)) < 8.5);
    worst.now = Math.max(worst.now, off(d.rows[k], now, E)); if (last) { worst.was = Math.max(worst.was, off(d.rows[k ^ 1], was, last)); if (now(0) !== was(0)) moved++; if (held) for (let c = 0; c < 3; c++) assert.equal(was(c), held[c]); } last = E.slice(); held = [0, 1, 2].map(now);
    worst.joint = Math.max(worst.joint, Math.abs(d.faces[slot * NUMBERS + JOINTS] + now(0) - E[B.thighL * 12 + 3]));
  }
  for (const k in worst) assert(worst[k] < 1e-6, `${k}: ${worst[k]}`); assert(moved >= 3 && moved <= 6, `the anchor moved ${moved} times`);
  // Whoever writes another pose into the table is believed.
  out[p.row * ROW + 3] += 1; d.frame([p], [], out, null, null, 1 / 60, 20); assert(Math.abs(d.rows[d.k][slot * ROW + 3] + now(0) - out[p.row * ROW + 3]) < 1e-6);
  // Somebody else in the same slot starts with an anchor of their own, for both pictures.
  const q = { v: { it, base: 0, n: 3 }, seed: 2, row: 9, slot }; out.fill(3, 9 * ROW, 10 * ROW); d.frame([q], [q], out, null, null, 1 / 60, 21); for (let c = 0; c < 3; c++) { assert.equal(now(c), 3); assert.equal(was(c), 3); }
}
console.log('One step of the clothes for each picture of a film, newcomers hang before they are seen. Single walker, cast growth, retained motion, an empty attitude and context restart at 60/120/240 Hz passed; at x = 2200 poses are known to a thousandth of a millimetre.');
