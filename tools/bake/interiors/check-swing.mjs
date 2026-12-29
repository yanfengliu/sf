// Exercise the finished plan, as drawn from both rooms and as walked.
// node tools/bake/interiors/check-swing.mjs
// --transoms exercises only the fittings above moving doors.
// --hyde uses the nearest 190 houses. With CITY=521:318 check the town sample instead.
import assert from 'node:assert/strict';
import { facts, records } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';
import { doorState } from '../../../src/world/interiors/solids.js';
import { cell } from '../../../src/world/interiors/cell.js';

import { Pen } from '../../../src/world/interiors/pen.js';
import { FITTINGS } from '../../../src/world/interiors/fittings.js';
import { rng } from '../../../src/world/buildings/geo.js';

// A covering over a street leaf must keep its hem, bottom bar, and pull cord
// above the opening. Check the actual vertices, including the distant mesh.
let transoms = 0;
for (const style of ['sheers', 'drapes', 'blind', 'roller', 'slats', 'shutter', 'paper']) {
  for (const lod of [0, 1, 2]) for (const seed of [0, 1, 2, 3, 8, 16, 32]) for (const h of [0.06, 0.12, 0.18, 0.41]) {
    const pen = new Pen(lod), p = { style, seed, y: 2080, room3: 2.75, transom: true };
    FITTINGS.curtain({ pen, p, w: 0.95, h, light: 0, o: { metal: '#969696' }, R: rng(seed) });
    const tag = [style, h, lod, seed].join('/');
    assert.equal(pen.n > 0, h >= 0.12, tag);
    for (let j = 1; j < 3 * pen.n; j += 3) {
      const y = pen.pos[j];
      assert(y >= 0.019 && y <= h + (style === 'blind' ? 0.001 : 0.09), tag + ' height ' + y);
    }
    transoms++;
  }
}
const coversOnly = process.argv.includes('--transoms');
// Include both sides of the studio bathroom by their survey positions.
// The earlier larger apartments have a different number of doors now.
const probes = new Map([[1673, [3]], [387, [0]], [89, [6]], [672, [304, 305]], [735, [117, 226]], [1080, [66]]]);
const all = coversOnly ? [] : records(), known = coversOnly ? [] : facts();
const ids = coversOnly ? [] : process.env.CITY ? all.map((_, i) => i).filter(i => !all[i].gone)
  : process.argv.includes('--hyde') ? all.flatMap((r, i) => r.gone ? [] : [{ i, d: Math.hypot(r.o[0] + 23, r.o[1] + 102) }]).sort((a, b) => a.d - b.d).slice(0, 190).map(q => q.i)
    : [...probes.keys()];
const tally = { transoms, buildings: 0, doors: 0, baths: 0, wash: 0, pairs: 0, folds: 0, routes: 0, meshes: 0 };

// Independent motion test. All dimensions are in mm. Intersect actual
// moving rectangles at different times instead of reusing the planner.
function rect(x, y, u, v, a, b, kind) {
  return { x, y, u, v, a, b, kind, r: Math.hypot(a, b) };
}
function hit(p, q) {
  const x = q.x - p.x, y = q.y - p.y;
  if (x * x + y * y > (q.r + p.r) ** 2) return false;
  const c = Math.abs(p.u * q.u + p.v * q.v), s = Math.abs(p.v * q.u - p.u * q.v);
  return Math.abs(x * p.u + y * p.v) < p.a + q.a * c + q.b * s && Math.abs(y * p.u - x * p.v) < p.b + q.a * s + q.b * c
    && Math.abs(x * q.u + y * q.v) < q.a + p.a * c + p.b * s && Math.abs(y * q.u - x * q.v) < q.b + p.a * s + p.b * c;
}

function check({ P, W, F }, i) {
  const fixtures = new Map(), uses = new Map();
  function add(map, z, box) {
    if (!map.has(z)) map.set(z, []);
    map.get(z).push(box);
  }
  for (const p of F.pieces) if (!p.flat && p.at && p.n && (p.y || 0) < 2120 && (p.y || 0) + p.h > 9 && p.w > 0 && p.d > 0) {
    add(fixtures, p.room, rect(...p.at, p.n[1], -p.n[0], p.w / 2, p.d / 2, p.kind));
  }
  for (const q of F.uses) if (q.kind === 'wash' && !q.on) {
    tally.wash++;
    add(uses, q.room, rect(...q.at, ...q.n, 208, 208, 'wash'));
  }
  for (const [z, room] of W) {
    const sweep = [], doors = [], clear = uses.get(z) ?? [];
    for (const s of room.segs) for (const { door: d, s0, s1 } of s.doors) if (d) {
      const a = Math.max(10, s0), b = Math.min(s.L - 10, s1), mid = (a + b) / 2;
      const x = s.a[0] + mid * s.t[0] + 180 * s.n[0], y = s.a[1] + mid * s.t[1] + 180 * s.n[1];
      clear.push(rect(x, y, ...s.n, 180, Math.min(236, Math.max(180, (b - a) / 2 - 70)), 'door ' + d.id));
      const f = doorState(P, d);
      if (f.leaf && !d.glass && !d.swing?.out && f.into === z) doors.push({ s, a, b, d, f });
    }
    for (const { s, a, b, d, f } of doors) {
      const tag = [i, d.id].join('/'), street = d.b < 0, panels = [];
      const rev = (d.q[0] - d.p[0]) * s.t[0] + (d.q[1] - d.p[1]) * s.t[1] < 0;
      const line = d.swing?.line;
      const depth = f.fold ? 30 - 2 * s.doors.find(o => o.door === d).jamb.half
        : street && line ? line.reduce((r, q) => r + ((q[0] - s.a[0]) * s.n[0] + (q[1] - s.a[1]) * s.n[1]) / 2, 0) : 0;
      const two = f.two || d.swing?.n > 1, edge = f.fold ? 44 : street ? 3 : f.slim ? 9 : 23;
      const span = b - a - 2 * edge, w = two ? span / 2 - (street || f.fold ? 2 : 5) : span;
      for (const side of two ? [0, 1] : [f.hinge]) {
        const sign = !!side !== rev ? -1 : 1, h = (sign < 0 ? b : a) + sign * edge;
        const x = s.a[0] + s.t[0] * h + s.n[0] * depth, y = s.a[1] + s.t[1] * h + s.n[1] * depth;
        for (let j = 0; j <= 10; j++) {
          const angle = (street ? 1.5 : 1.567) * j / 10, c = sign * Math.cos(angle), t = Math.sin(angle);
          const u = s.t[0] * c + s.n[0] * t, v = s.t[1] * c + s.n[1] * t, parts = [];
          if (f.fold) {
            const U = s.t[0] * c - s.n[0] * t, V = s.t[1] * c - s.n[1] * t;
            parts.push(rect(x + u * w / 4 - v * sign * 10, y + v * w / 4 + u * sign * 10, u, v, w / 4 - 1, 10, 'fold'));
            parts.push(rect(x + u * w / 2 + U * w / 4 - V * sign * 10, y + v * w / 2 + V * w / 4 + U * sign * 10, U, V, w / 4 - 1, 10, 'return'));
            assert(!hit(...parts), tag + ' folded through itself');
          } else {
            const offset = street ? 0 : sign * (f.slim ? 7.5 : 21);
            parts.push(rect(x + u * w / 2 + v * offset, y + v * w / 2 - u * offset, u, v, w / 2, f.slim ? 7 : 22, 'panel'));
            if (!f.flush) for (const face of [-1, 1]) {
              const q = face * 51 - offset;
              parts.push(rect(x + u * (w - 65) - v * q, y + v * (w - 65) + u * q, u, v, 28, 32, 'knob'));
            }
          }
          panels.push(...parts);
          if (!street && j === 10) for (const q of clear) assert(!parts.some(p => hit(q, p)), tag + ' blocks ' + q.kind);
        }
      }
      if (!street) for (const q of fixtures.get(z) ?? []) assert(!panels.some(p => hit(q, p)), tag + ' hits ' + q.kind);
      for (const e of sweep) if (!street || !e.street) assert(!panels.some(p => e.panels.some(q => hit(q, p))), tag + ' intersects ' + e.id);
      sweep.push({ id: d.id, street, panels });
    }
  }
}

// Both sides share the same moving pivot and the real walker fits in both directions.
function rendered(L, id, list) {
  const { P } = L, W = new Ways(ways(L)), rooms = new Map();
  const get = i => {
    if (!rooms.has(i)) rooms.set(i, cell(L, i, 0));
    return rooms.get(i);
  };
  for (const k of list) {
    const d = P.doors[k], q = W.doors.find(q => q.id === k), tag = [id, k].join('/');
    assert(q && d.fit?.leaf, tag);
    const f = d.fit, visible = z => get(z).hung.filter(v => v.door === k);
    const A = visible(f.into), B = visible(f.into === d.a ? d.b : d.a);
    assert.equal(A.length, f.two ? 2 : 1, tag);
    assert.equal(B.length, f.angle === 0 ? A.length : 0, tag);
    for (const h of B) {
      const t = A.find(v => v.mark === h.mark);
      assert(t && t.sense === h.sense, tag);
      for (const key of ['x', 'z', 'vx', 'vz', 'rest']) assert(Math.abs(t[key] - h[key]) < 0.001, tag + ' ' + key);
    }
    for (const h of A) {
      assert.equal(!!h.fold, !!f.fold, tag);
      const rf = f.into === d.a ? 1 : -1;
      const n = q.n, p = W.toPlan(h.x, h.z);
      const depth = (p[0] - q.at[0]) * n[0] + (p[1] - q.at[1]) * n[1] + (rf === 1 ? 0 : q.deep);
      assert(Math.abs(depth + (f.fold ? rf * (q.deep - 0.03) : 0)) < 0.001, tag + ' pivot');
      const angle = (1.567 - h.rest) * h.sense, c = Math.cos(angle), s = Math.sin(angle);
      const v = W.toPlan(h.x + c * h.vx - s * h.vz, h.z + c * h.vz + s * h.vx);
      const along = (v[0] - p[0]) * n[0] + (v[1] - p[1]) * n[1], off = (v[0] - p[0]) * n[1] - (v[1] - p[1]) * n[0];
      assert(along * rf > 0 && Math.abs(off) < 0.005 * Math.hypot(h.vx, h.vz), tag +' sense');
    }
    tally.meshes++;
    const point = s => q.at.map((x, j) => x + s * q.n[j]);
    for (const sign of [1, -1]) {
      const a = point(sign > 0 ? 0.28 : -0.28 - q.deep), b = point(sign > 0 ? -0.28 - q.deep : 0.28);
      const hit = W.walk(...a, q.y, ...b, 0.18);
      const miss = Math.hypot(hit.x - b[0], hit.z - b[1]);
      assert(W.free(...a, q.y) && W.free(...b, q.y) && miss < 0.005, tag + ' walk ' + sign);
      tally.routes++;
    }
  }
}
for (const i of ids) {
  const r = all[i], L = layout(r, openings(r), known[i]), { P } = L;
  tally.buildings++;
  for (const d of P.doors) if (d.b >= 0 && d.kind !== 'wide' && !d.glass && !d.garden) {
    const f = d.fit;
    assert(f?.leaf, i + '/' + d.id + ' unfitted');
    tally.doors++;
    if ([d.a, d.b].some(k => /bath|wc/.test(P.zones[k].name))) tally.baths++;
    if (f.two) tally.pairs++;
    if (f.fold) tally.folds++;
  }
  check(L, i);
  if (!process.env.CITY && probes.has(i)) {
    if (i === 672) {
      // The studio has separate kitchen and bathroom doors. Exercise
      // both panels from each side, including the new narrow turn.
      const room = z => P.zones[z].name;
      assert.deepEqual(probes.get(i).map(j => [room(P.doors[j].a), room(P.doors[j].b)]),
        [['studio', 'kitchen'], ['bath', 'studio']]);
    }
    rendered(L, i, probes.get(i));
  }
}
console.log(tally);
