// node tools/life/footplants.mjs
// Measure the contact on the actor's sole from the actual half-float
// matrices. The route arrives before or after the row with its measured
// stride. Test changes of speed, a cut across two pieces, stopping, a
// hill, turning, giving way and a walk far from the coordinate origin.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DataUtils, PerspectiveCamera, Vector3 } from 'three';
import { unpack } from '../bake/pack.mjs';
import { Crowd } from '../../src/world/assets/folk/crowd.js';
import { Clips } from '../../src/world/assets/folk/motion.js';
import { Acts, sizes } from '../../src/world/assets/folk/act/index.js';
import { Build, I, ROW } from '../../src/world/assets/folk/pose.js';
import { M, MOVES } from '../../src/world/life/styles.js';
import { Distant } from '../../src/world/life/distant.js';
import { pose, FRAMES, FIRST, PER } from '../../src/world/life/poses.js';

const file = n => unpack(fs.readFileSync('public/world/folk/' + n + '.bin'));
const items = await file('cast'), moves = new Clips((await file('moves'))[0]), [later] = await file('moves2');
moves.join(new Clips(later));
for (const it of items) it.shape ??= Object.fromEntries(it.shapes.map((s, i) => [s.name, i]));
const people = items.map((it, k) => ({ it, k, id: it.id }));
const C = Reflect.construct(Object.getPrototypeOf(Crowd), [], Crowd);
const noop = () => {};
Object.assign(C, { A: { people, by: Object.fromEntries(people.map(p => [p.id, p])), things: {} }, M: moves, engine: { camera: { position: { x: 0, y: 1.6, z: 3 } } }, stands: [], walkers: [], riders: [], n: 0, free: [], draw: { list: [], room: noop } });
C.acts = new Acts(C, sizes(later), true);
function atlas(v,m) {
  const g = pose(C, v, m);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
function sole(b, s, part, matrix, off) {
  const g = b.foot[s], j = part ? I.toe[s] : I.foot[s], k = part === 2 ? g.tip : part === 1 ? 0 : -g.heel;
  const x = b.b[j * 3] + g.f[0] * k / b.k, y = b.b[j * 3 + 1] - (part ? g.th : g.h) / b.k, z = b.b[j * 3 + 2] + g.f[2] * k / b.k;
  const at = q => matrix[q] * x + matrix[q+1] * y + matrix[q+2] * z + matrix[q+3];
  off += j*12;
  return [at(off),at(off+4),at(off+8)];
}

// The same pose rows and piece queue as the city. Leave out the renderer.
const camera = new PerspectiveCamera(56, 1.8, .04, 1000);
camera.position.set(0, 6, 9);
camera.updateMatrixWorld();
const F = Object.assign(Object.create(Distant.prototype), {
  engine: { camera }, room: 0, frame: 1, clock: 0, top: 0, sits: false, asked: new Map(), sample: noop, ask: noop, bus: [],
  crowd: { more: noop }, clothes: { pick: () => 0, hair: () => 0 }, eye: new Vector3(), way: { x: 0, z: 0, turn: 0 },
  ready: new Uint8Array(people.length * MOVES.length), gait: new Float32Array(people.length * 2),
  hands: { n: 0 }, men: new Float32Array(16384), tMen: { clearUpdateRanges: noop, addUpdateRange: noop },
  thing: [], club: [], high: items.map(it => it.H)
});
const contacts = {};
const stat = [[], []], feet = [[], []];
function cycle(v, m) {
  const b = new Build(v.it, 1), { rows, gait } = atlas(v, m), N = FRAMES[m], mats = Float32Array.from(rows, DataUtils.fromHalfFloat);
  assert(gait > .3 && gait < 4 && mats.every(Number.isFinite));
  const index = m === M.walk ? 0 : 1;
  for (let s = 0; s < 2; s++) {
    let prev;
    for (let i = 0; i <= N; i++) {
      const p = [0, 1, 2].map(j => sole(b, s, j, mats, (i % N) * ROW));
      for (const q of p) q[2] += gait * i / N;
      if (prev) for (let j = 0; j < 3; j++) {
        const a = prev[j], c = p[j];
        if (Math.abs(a[1]) < .0005 && Math.abs(c[1]) < .0005) feet[index].push(Math.hypot(c[0] - a[0], c[2] - a[2]));
      }
      prev = p;
    }
  }
  return { gait, b, mats };
}
function simulate(v, m, { gait, b, mats }, hz, k, early, side = false, grade = 0, far = 0, pivot = false) {
  const index = m === M.walk ? 0 : 1, N = FRAMES[m], stride = gait * k;
  const key = v.k * 2 + index, s = 0, z = far, top = index ? 5.1 : 1.85;
  F.gait[key] = early ? 1.3 : gait;
  F.come(s, v.k, k, -1);
  F.piece(s, m, 0, 0, z, 0, 0, grade * top, z + top, 1, 0);
  F.piece(s, m, 0, grade * top, z + top, 1, pivot ? .4 * top : 0, grade * top * 1.4, z + top * (pivot ? 1 : 1.4), 2, pivot ? Math.PI / 2 : 0);
  // Change the last part halfway along a queued piece, then wait.
  const X = pivot ? .2 * top : 0, Z = z + top * (pivot ? 1 : 1.2);
  F.piece(s, m, X, grade * top * 1.2, Z, 1.5, X, grade * top * 1.2, Z, 1.8, pivot ? Math.PI / 2 : 0);
  F.gait[key] = gait;
  F.ready[v.k * MOVES.length + m] = 1;
  let old;
  camera.position.set(.08, side ? 1.6 : 5, z + (side ? 1.8 : 10));
  camera.updateMatrixWorld();
  F.eye.copy(camera.position);
  for (let i = 0; i <= Math.floor(1.79 * hz); i++) {
    F.clock = i / hz; F.dt = 1 / hz; F.flush();
    assert.equal(F.n, 1);
    const a = F.men, base = v.k * PER + FIRST[m];
    const c = ((a[8] & 16383) - (base & 16383) + a[10]) / N;
    const x = F.x[s], y = F.y[s], z = F.z[s];
    if (old) {
      const travel = Math.hypot(x - old.x, y - old.y, z - old.z);
      const error = ((c - old.c + 1.5) % 1 - .5) * stride - travel;
      stat[index].push(Math.abs(error));
    }
    const O = Math.floor(c * N), h = c * N - O, o = (O + 1) % N;
    const soles = [];
    for (let u = 0; u < 2; u++) for (let q = 0; q < 3; q++) {
      const p0 = sole(b, u, q, mats, O * ROW), p1 = sole(b, u, q, mats, o * ROW);
      const xyz = p0.map((x, j) => k * (x + (p1[j] - x) * h));
      // Exclude a shoe in the air, including its approach to the floor.
      if (Math.abs(p0[1]) > .0005 || Math.abs(p1[1]) > .0005) { soles.push(null); continue; }
      // Read the two optional corrections as the vertex shader does.
      if (a[12] < 0) {
        const j = (u - 1 - a[12]) * 4, [px,,pz] = xyz;
        xyz[0] = px * a[j] + pz * a[j+1] + a[j+2];
        xyz[2] = pz * a[j] - px * a[j+1] + a[j+3];
      }
      const cs = Math.cos(a[3]), sn = Math.sin(a[3]), W = new Vector3(cs * xyz[0] + sn * xyz[2], xyz[1], -sn * xyz[0] + cs * xyz[2]);
      if (a[14] || a[15]) {
        const rot = new Vector3(a[15], 0, -a[14]), cross = rot.clone().cross(W);
        W.add(cross).addScaledVector(rot.clone().cross(cross), 1 / (1 + Math.sqrt(1 - rot.lengthSq())));
      }
      W.add(new Vector3(a[0],a[1],a[2]));
      soles.push(W);
      const prev = old?.soles[soles.length-1];
      if (prev) {
        const d = W.distanceTo(prev), key = (side ? 'pass' : grade ? 'grade' : pivot ? 'turn' : far ? 'far' : 'level') + index;
        (contacts[key] ??= []).push(d);
      }
    }
    old = { x, y, z, c, soles };
  }
}
for (const v of people) for (const m of [M.walk, M.run]) {
  const gait = cycle(v, m);
  simulate(v, m, gait, 60, 1, true);
  simulate(v, m, gait, 60, 1, true, false, 0, 0, true);
  if (v.k % 8) continue;
  simulate(v, m, gait, 24, .78, false);
  simulate(v, m, gait, 120, 1.1, true, false, .15);
  simulate(v, m, gait, 240, .92, true, true);
  simulate(v, m, gait, 240, 1, false, false, 0, 8750);
}
function report(key, a) {
  a.sort((a,b) => a - b);
  console.log(key, a.length, 'samples, 95% and worst in mm', ...[a[Math.floor(.95*a.length)], a.at(-1)].map(x => +(x * 1000).toFixed(4)));
}
report('walk pivot', feet[0]); report('run pivot', feet[1]);
report('walk phase', stat[0]); report('run phase', stat[1]);

for (const scenario of ['level', 'turn', 'pass', 'grade', 'far']) for (const k of [0, 1]) {
  const a = contacts[scenario + k];
  report(scenario + (k ? ' run' : ' walk'), a);
  assert(a.length > 100 && a.every(d => d < (k ? .003 : .001)), 'shoe slip during ' + scenario);
}
for (const s of stat) assert(s.length > 10000 && s.every(d => d < .00025), 'stride distance');
for (const s of feet) assert(s.length > 100 && s.every(d => d < .0025), 'planted heel or toe');
