// Run through the bake queue. Read the same numbered pieces as the renderer,
// including people already partway through a walk on the first frame.
// This screens for close passes between ticks. The circles are conservative,
// and include both people stopping to talk and people waiting at signals.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Stream, PIECE } from '../../src/world/life/stream.js';
import { M } from '../../src/world/life/styles.js';
import { unpack } from '../bake/pack.mjs';
import { lights } from './lights.mjs';

const read = name => unpack(fs.readFileSync('public/world/life/' + name + '.bin'));
const light = await lights();
const { bodies } = JSON.parse(fs.readFileSync('public/world/life/about.json', 'utf8'));
const kids = new Set(bodies.flatMap((name, i) => /Child/.test(name) ? [i] : []));
const seconds = 95, radius = .42;

function height(p, t) {
  // A blend between a sill and sampled terrain encodes the weight here.
  if (p.y < -1000 || p.y1 < -1000) return NaN;
  return p.y + (p.y1 - p.y) * ((t - p.t) / (p.end - p.t));
}

function meet(p, q, stats) {
  const t = Math.max(p.t, q.t, 0), dt = Math.min(p.end, q.end, seconds) - t;
  if (dt <= 0) return;
  const x = p.x + p.u * (t - p.t) - q.x - q.u * (t - q.t);
  const z = p.z + p.v * (t - p.t) - q.z - q.v * (t - q.t);
  const u = p.u - q.u, v = p.v - q.v, speed2 = u * u + v * v;
  const mid = speed2 > 1e-10 ? -(x * u + z * v) / speed2 : 0;
  const a = Math.max(0, Math.min(dt, mid)), d = Math.hypot(x + a * u, z + a * v);
  if (d >= radius || Math.abs(height(p, t + a) - height(q, t + a)) > 1.5) return;
  if (d < .2) stats.close++;
  const span = speed2 > 1e-10 ?
    Math.sqrt(Math.max(0, (radius ** 2 - (x + mid * u) ** 2 - (z + mid * v) ** 2) / speed2)) : Infinity;
  stats.seconds += Math.min(dt, mid + span) - Math.max(0, mid - span);
}

async function replay(sheet, x, z, day, hour, late = false) {
  const s = new Stream({ reach: 144, most: 1650 });
  s.addNet(sheet, await read(sheet + '/net'));
  s.addFolk(await read('folk/' + day));
  s.setLights(light, 0);
  s.kids = kids;
  const visits = await read(sheet + '/' + day + '/' + hour);
  if (!late) s.addHour(sheet, hour, visits);
  const people = new Set(), slots = [], last = new Map(), grid = new Map();
  const stats = { close: 0, seconds: 0, turns: 0, jumps: 0, fast: 0 };
  const T = s.zero = (hour + .5) * 3600;
  s.jump(T, x, z);
  // Jumping before the hourly file arrives misses the warm-up.
  // Use the five dispatches per second of the street replay here.
  if (late) { s.step(T, x, z); s.addHour(sheet, hour, visits); }
  const hz = late ? 5 : 4;
  for (let tick = 0; tick < seconds * hz; tick++) {
    const { come, n, pieces } = s.step(T + tick / hz, x, z);
    for (const [slot, id] of come) slots[slot] = id;
    for (let i = 0; i < n * PIECE; i += PIECE) {
      const [slot, move, ax, az, y, t, bx, bz, y1, end] = pieces.subarray(i, i + PIECE);
      if (end <= 0 || t >= seconds || end - t < .019 || Math.abs(x - ax) > 93 || Math.abs(z - az) > 93) continue;
      const id = slots[slot], dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
      assert.ok(Number.isInteger(id) && Number.isFinite(d));
      const moving = d > .08 && move === M.walk, u = dx / (end - t), v = dz / (end - t);
      const p = { id, t, end, x: ax, z: az, bx, bz, y, y1, u, v, moving };
      const prev = last.get(id);
      last.set(id, p);
      if (moving) {
        people.add(id);
        if (d / (end - t) > 4.65) stats.fast++;
        if (prev?.moving && Math.abs(t - prev.end) < .025) {
          if (Math.hypot(prev.bx - ax, prev.bz - az) > .12) stats.jumps++;
          if (prev.u * dx + prev.v * dz < -.8 * Math.hypot(prev.u, prev.v) * d) stats.turns++;
        }
      }
      // Each piece enters every cell touched by its padded bounds.
      // Count each pair of pieces exactly once even on long diagonals.
      const cell = v => Math.floor(v / 3);
      for (let j = cell(Math.min(ax, bx) - .25); j <= cell(Math.max(ax, bx) + .25); j++) {
        for (let k = cell(Math.min(az, bz) - .25); k <= cell(Math.max(az, bz) + .25); k++) {
          const key = j * 65536 + k;
          if (!grid.has(key)) grid.set(key, []);
          const list = grid.get(key);
          for (const q of list) {
            if (q.seen === p || q.id === id || (!moving && !q.moving)) continue;
            q.seen = p;
            meet(p, q, stats);
          }
          list.push(p);
        }
      }
    }
  }
  return { people: people.size, ...stats, seconds: +stats.seconds.toFixed(2) };
}

const routes = {
  hill: ['J3', 40, -60, 190, 14],
  hyde: ['J3', -7, -52, 179, 12],
  square: ['K4', 1000, 1510, 179, 12],
  squareLate: ['K4', 1000, 1510, 179, 12, true],
  plaza: ['J5', 41, 2380, 190, 14],
  pier: ['K3', 1040, -648, 190, 12],
  market: ['K4', 970, 1670, 179, 17],
};
// Bound the tail at each location. Enforce minimum coverage so a blank
// sheet or a missing crowd cannot pass by removing difficult encounters.
// This is a regression limit. A close pass can still need a better path.
const limits = {
  //       walkers, under 20 cm, pair seconds under 42 cm, turns over 143 degrees
  hill:    [95, 8, 20, 5],
  hyde:    [66, 6, 12, 3],
  square:  [500, 108, 302, 22],
  squareLate: [510, 120, 304, 17],
  plaza:   [40, 3, 4, 3],
  pier:    [220, 34, 115, 12],
  market:  [63, 3, 6, 2],
};
const selected = process.argv.slice(2);
for (const tag of selected.length ? selected : Object.keys(routes)) {
  const r = await replay(...routes[tag]);
  console.log(tag, JSON.stringify(r));
  const [minimum, close, seconds, turns] = limits[tag];
  assert.ok(r.people >= minimum, tag + ' lost walkers');
  assert.ok(r.close <= close && r.seconds <= seconds, tag + ' lost clearance');
  assert.ok(r.turns <= turns, tag + ' turns back too often');
  assert.equal(r.fast, 0, tag + ' exceeds a run');
  assert.equal(r.jumps, 0, tag + ' discontinuity');
}
