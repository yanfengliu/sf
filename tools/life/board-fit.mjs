// Run through tools/life/squares.mjs --fit. Exercise the same turn tags,
// half-float pose rows and weighted player meshes in close and distant views.
// The short furniture dimensions follow north-beach/portsmouth-square.js.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DataUtils, Vector3 } from 'three';
import { unpack } from '../bake/pack.mjs';
import { Crowd } from '../../src/world/assets/folk/crowd.js';
import { Clips } from '../../src/world/assets/folk/motion.js';
import { Acts, sizes } from '../../src/world/assets/folk/act/index.js';
import { THINGS } from '../../src/world/assets/folk/things.js';
import { ROW } from '../../src/world/assets/folk/pose.js';
import { B } from '../../src/world/assets/folk/rig.js';
import { Distant } from '../../src/world/life/distant.js';
import { FRAMES, PER, SECOND, pose } from '../../src/world/life/poses.js';
import { M, SEAT, TURN, boardReach } from '../../src/world/life/styles.js';
import { TABLES, SQUARE, at } from '../../regions/north-beach/portsmouth-plan.js';

const names = Object.fromEntries(Object.entries(B).map(([k, v]) => [v, k]));
const abs = Math.abs, max = Math.max, min = Math.min;
const seats = TABLES.flatMap(t => t.seats);

async function actors() {
  const read = file => unpack(fs.readFileSync(new URL('../../public/world/folk/' + file + '.bin', import.meta.url)));
  const cast = await read('cast'), [basic] = await read('moves'), [more] = await read('moves2');
  const people = cast.map(({ data, ...it }, k) => {
    it.shape = Object.fromEntries(it.shapes.map((q, i) => [q.name, i]));
    return { id: it.id, k, it };
  });
  assert.ok(people.length * PER <= SECOND);
  const A = { people, things: Object.fromEntries(Object.keys(THINGS).map(id => [id, { id }])) };
  const engine = { camera: { position: new Vector3() } };
  const C = Object.assign(Object.create(Crowd.prototype), { engine, A, M: new Clips(basic) });
  C.M.join(new Clips(more));
  C.acts = new Acts(C, sizes(more));
  return { C, cast };
}

function vertices(C, v, data, move) {
  const action = pose(C, v, move);
  let q = action.next();
  while (!q.done) q = action.next();
  const rows = Float32Array.from(q.value.rows, t => DataUtils.fromHalfFloat(t));
  assert.equal(FRAMES[move], 2);
  const { lo, span, n } = v.it, { P, bone, wgt } = data;
  const out = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = lo.map((a, j) => a + span[j] * P.array[3 * i + j] / 65535);
    function apply(frame) {
      let a = 0, b = 0, c = 0;
      for (let j = 4 * i; j < 4 * i + 4; j++) {
        const weight = wgt.array[j] / 255;
        if (!weight) continue;
        const o = frame * ROW + bone.array[j] * 12;
        a += weight * (rows[o] * x + rows[o + 1] * y + rows[o + 2] * z + rows[o + 3]);
        b += weight * (rows[o + 4] * x + rows[o + 5] * y + rows[o + 6] * z + rows[o + 7]);
        c += weight * (rows[o + 8] * x + rows[o + 9] * y + rows[o + 10] * z + rows[o + 11]);
      }
      return [a, b, c];
    }
    const start = apply(0), end = apply(1);
    if (min(start[1], end[1]) > .95) continue;
    const part = names[bone.array[4 * i]];
    out.push({ start, delta: end.map((a, j) => a - start[j]), finger: /mid|index|thumb/.test(part), leg: /foot|thigh|shin|toe|hip|knee/.test(part) });
  }
  return out;
}

// Signed penetration of the tabletop, solid support, or folding legs.
// A positive value means a vertex is inside that part of the furniture.
function depth(t, x, z, h) {
  const a = abs(x), b = abs(z), edge = max(a, b);
  if (t.on === 'block') return max(min(.49 - edge, .448 - h), min(.36 - a, .34 - b, t.top - h));
  if (t.on === 'board') {
    const r = h > .277 ? .12 : 0, c = Math.cos(r), s = Math.sin(r);
    const crate = .165 - max(abs(x * c - z * s), abs(z * c + x * s));
    return max(min(crate, .532 - h), min(.38 - edge, h - .534, t.top - h));
  }
  const leg = .38 - .01 * h / .67;
  return max(min(.43 - edge, h - .665, t.top - h), min(.67 - h, .014 - max(abs(a - leg), abs(b - leg))));
}

function front(kind, x, h, z) {
  if (kind === 'crate') return max(z - .17, abs(x) - .17);
  if (kind === 'stool') return max(z - .187, abs(x) - .175);
  return min(max(z - .21 + .46 * h / .84, abs(abs(x) - .20) - .016),
    max(z - .1 + .34 * (.43 - h) / .43, abs(abs(x) - .185) - .016));
}

function fit(p, points) {
  const { seat, dir, height, tall } = p;
  const t = TABLES[seat.board - 1], s = seats[seat.i], scale = tall / 300 + .4;
  assert.ok(t.seats.includes(s));
  assert.equal(seat.move, s.kind === 'crate' ? M.crate : t.on === 'folding' ? M.deal : M.stone);
  assert.equal(seat.short, t.on === 'board');
  const theta = SQUARE[2] + t.a * Math.PI / 180, [tx, tz] = at(t.x, t.z);
  const x0 = (seat.x - tx) * Math.cos(theta) - (seat.z - tz) * Math.sin(theta);
  const z0 = (seat.x - tx) * Math.sin(theta) + (seat.z - tz) * Math.cos(theta);
  const c = Math.cos(dir - theta), r = Math.sin(dir - theta);
  const peak = boardReach(TURN / 8, seat.i, 0, TURN, seat.short ? 2 : 1);
  let reach = Infinity, penetration = -Infinity, clearance = Infinity, ground = Infinity;
  for (let i = 0; i <= 32; i++) {
    const f = peak * i / 32;
    for (const { start: a, delta: b, finger, leg } of points) {
      const u = (a[0] + b[0] * f) * scale;
      const y = (a[1] + b[1] * f - SEAT) * scale + s.h;
      const w = (a[2] + b[2] * f) * scale;
      if (leg) {
        ground = min(ground, y);
        if (y < s.h - .06) clearance = min(clearance, front(s.kind, u, y, w));
      }
      const h = y + height - t.y;
      if (h > t.top + .12) continue;
      const x = x0 + u * c + w * r, z = z0 + w * c - u * r;
      if (finger && i === 32 && max(abs(x), abs(z)) < .35) reach = min(reach, h - t.top);
      penetration = max(penetration, depth(t, x, z, h));
    }
  }
  return { reach, penetration, clearance, ground };
}

function turns() {
  for (const move of [M.stone, M.deal, M.crate]) for (const turn of [0, 1, 2]) {
    const up = move === M.crate ? 29 : 42;
    const page = { on: [1], ask() {}, many: [0], head: [0], step: [0], Q: new Float32Array(13),
      sits: true, body: [0], in: [], end: [], ex: [], ez: [] };
    Distant.prototype.piece.call(page, 0, move, 0, 0, 0, 0, 0, 0, 0, TURN, 0, -up - 100 * turn);
    assert.equal(page.Q[12], -up);
    assert.equal(page.Q[10], turn);
    assert.equal(page.Q[11], turn);
    for (const from of [0, 5.7, 29]) {
      let prev = boardReach(from, 1, from, TURN, 0);
      for (let t = from; t <= TURN; t += .01) {
        const f = boardReach(t, 1, from, TURN, turn);
        assert.ok(f >= 0 && f <= 1 && abs(f - prev) < .012);
        if (!turn) assert.ok(f < .29);
        prev = f;
      }
      assert.equal(boardReach(TURN, 1, from, TURN, turn), boardReach(TURN, 1, TURN, 2 * TURN, 0));
    }
  }
}

export async function boardFit(players) {
  turns();
  const { C, cast } = await actors();
  const rows = [];
  for (const v of C.A.people) for (const m of [M.stone, M.deal, M.crate]) {
    const matches = players.filter(p => p.body === v.k && p.seat.move === m);
    if (!matches.length) continue;
    const points = vertices(C, v, cast[v.k].data, m);
    for (const p of matches) rows.push(fit(p, points));
  }
  assert.ok(rows.length > 0);
  assert.equal(rows.length, players.length);
  const range = k => {
    const numbers = rows.map(q => q[k]);
    return [min(...numbers), max(...numbers)].map(a => Math.round(a * 1000));
  };
  console.log(rows.length, 'players, 33 reach samples each. Millimetres above table', range('reach'),
    'depth inside table', range('penetration'), 'clearance at seat', range('clearance'), 'sole to floor', range('ground'));
  assert.ok(rows.every(r => r.penetration <= 0 && r.clearance >= 0 && r.reach >= 0 && r.reach < .09));
}
