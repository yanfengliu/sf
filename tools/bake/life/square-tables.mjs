// Places for the exercises, cards and Chinese chess in the two squares.
// Each seat has an open side for getting into it. A spectator needs both
// standing room and a clear view of the game.
import assert from 'node:assert/strict';
import { local, metres, firstHit, free } from './square-paths.mjs';
import { at, turn, upper, lower, HALL, COLUMNS, LAMPS, BENCHES, PLANTERS, RAILS, areas, PLAYERS, TAICHI, TABLES } from '../../../regions/north-beach/portsmouth-plan.js';

const { sin, cos, hypot, abs, PI } = Math;
const radial = d => PI - d * PI / 180;
function across(p, a, b) {
  const x = b[0] - a[0], z = b[1] - a[1];
  const k = Math.min(1, Math.max(0, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1)));
  return hypot(p[0] - a[0] - k * x, p[1] - a[1] - k * z);
}
function garden([x, z], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [u, v] = ring[i], [a, b] = ring[j];
    if (across([x, z], ring[i], ring[j]) < .42) return true;
    if ((v > z) !== (b > z) && x < (a - u) * (z - v) / (b - v) + u) inside = !inside;
  }
  return inside;
}
const beds = areas.filter(a => a.pave === 'lawn' || a.pave === 'mulch' || a.pave?.only === 'lot');
function clear(p) {
  if (COLUMNS.some(q => metres(p, q) < .61) || LAMPS.some(q => metres(p, q) < .57)) return false;
  if (PLANTERS.some(q => metres(p, q) < 1.23) || BENCHES.some(q => metres(p, q) < 1.25)) return false;
  if (RAILS.some(([a, b]) => across(p, a, b) < .5)) return false;
  return !beds.some(b => garden(at(...p), b.ring));
}
function height(x, z) {
  if (z < -5.2 && x > -7.2) return lower(x, z);
  if (z < -5.2 && x > -15.7 && (z < -24.1 || z > -15.3)) return HALL;
  return upper(x);
}

export function squares() {
  const points = [], seats = [], localPoints = [];
  function keep(table, p, y, dir, up = 0, look = 0) {
    const [x, z] = at(...p);
    const q = { x, z, y, dir, up, table: table.n, kind: table.what === 'cards' ? 1 : 2, look, key: points.length };
    points.push(q);
    localPoints.push(p);
    return q;
  }
  for (const t of TABLES) {
    const first = points.length;
    for (const [i, s] of t.seats.entries()) {
      const p = [s.x, s.z], y = s.z < -5 && s.x > -7 ? lower(s.x, s.z) : t.y;
      const a = keep(t, p, y, radial(PLAYERS[t.n - 1].seats[i][2]), Math.round(s.h * 100));
      // Lower five bits identify the table. The higher bits distinguish
      // a folding table or block from a short reach across a board.
      a.surface = t.on === 'folding' ? 32 : t.on === 'block' ? 64 : 0;
      a.first = first;
      a.count = t.seats.length;
      seats.push({ a, p, t });
    }
  }
  for (const { a, p, t } of seats) {
    const d = Math.atan2(t.x - p[0], t.z - p[1]), own = firstHit(p, p);
    assert.equal(own?.k, 'chair');
    let best = -Infinity;
    for (const side of [-1, 1]) for (const s of [.45, .49, .53, .58, .63]) for (const back of [.06, .12, .19, .26, .33, .41]) {
      const q = [p[0] + s * side * cos(d) - back * sin(d), p[1] - s * side * sin(d) - back * cos(d)];
      const pos = at(...q), u = local(pos);
      if (!free(u) || !clear(u) || firstHit(u, p, .145, own)) continue;
      if (seats.some(({ a: b }) => b.sx && metres(pos, [b.sx, b.sz]) < .5)) continue;
      const gap = Math.min(.83, ...localPoints.map(v => v === p ? 1 : metres(q, v)));
      const score = gap * .9 - hypot(s, back) * .45 - back * .35 + (free(u, u, .24) ? .16 : 0);
      if (score <= best) continue;
      [a.sx, a.sz] = pos;
      best = score;
    }
    assert.ok(Number.isFinite(best), 'No approach to table ' + t.n);
  }
  function space(p) {
    const q = at(...p);
    if (!clear(p) || !free(local(q))) return false;
    return !localPoints.some((o, i) => metres(p, o) < .76 || points[i].up && metres(q, [points[i].sx, points[i].sz]) < .55);
  }
  for (const t of TABLES) for (const [i, s] of t.lookers.entries()) {
    const p = [s.x, s.z];
    if (space(p)) keep(t, p, height(...p), radial(PLAYERS[t.n - 1].lookers[i][2]), 0, 1);
  }
  for (const r of [1.39, 1.65, 1.97, 2.24, 2.63]) for (const t of TABLES) for (let j = 0; j < 24; j++) {
    const k = t.n + t.a * .01 + j * 11 * 2 * PI / 24, p = [t.x + r * sin(k), t.z + r * cos(k)], y = height(...p);
    if (abs(y - t.y) > .1 || !space(p)) continue;
    if (localPoints.some((q, i) => metres(p, q) < 1.03 || points[i].up && metres(at(...p), [points[i].sx, points[i].sz]) < .65)) continue;
    if (COLUMNS.some(q => across(q, p, [t.x, t.z]) < .4)) continue;
    if (TABLES.some(u => u !== t && across([u.x, u.z], p, [t.x, t.z]) < 1.2)) continue;
    if (points.filter(a => a.table === t.n && !a.up).length >= 8) continue;
    keep(t, p, y, radial(turn(t.x - p[0], t.z - p[1])), 0, 2);
  }
  for (const [i, g] of TAICHI.entries()) {
    const d = radial(g.look);
    for (let row = 0; row < g.rows + 2; row++) for (let k = 0; k < g.across; k++) {
      const side = (k - (g.across - 1) / 2) * g.gap, front = ((g.rows - 1) / 2 - row) * g.gap;
      const x = g.at[0] + front * sin(d) + side * cos(d), z = g.at[1] + front * cos(d) - side * sin(d);
      const p = local([x, z]), y = i ? NaN : upper(p[0]);
      if (!i && !free(p)) continue;
      const score = (row >= g.rows ? 7 : 0) + row * .78 + abs(side) * .29;
      points.push({ x, z, y, dir: d, up: 0, table: 0, kind: i ? 4 : 3, group: i, key: points.length, score });
    }
  }
  return points;
}

// Reserve a numbered chair or standing position for the whole visit.
// Fill open seats at a game already in progress before starting another
// one. A pair watches the same board, even when one of them can sit down.
export function reserve(visits, points) {
  const open = new Float64Array(points.length), byKind = Object.groupBy(points, p => p.kind);
  for (const r of visits.sort((a, b) => a.t - b.t || a.p - b.p)) {
    const all = byKind[r.kind];
    r.slot = [];
    for (let i = 0; i < r.count; i++) {
      let best = Infinity, pick = null;
      const group = r.slot.map(k => points[k]), occupied = all.filter(q => open[q.key] > r.t && q.up);
      for (const p of all) {
        if (open[p.key] > r.t) continue;
        if (group.length && group[0].table !== p.table) continue;
        if (!group.length && r.count > 1 && all.filter(q => q.table === p.table && open[q.key] <= r.t).length < r.count) continue;
        let cost;
        if (!p.table) cost = p.score + (group.length && p.group !== group[0].group ? 7 : 0);
        else {
          const same = occupied.filter(q => q.table === p.table), opposed = same.some(q => cos(p.dir - q.dir) < -.9);
          if (p.up) cost = same.length ? -40 - same.length * 5 - (opposed ? 3 : 0) : 0;
          else cost = 100 + 10 * p.look - Math.min(3, same.length) * 3;
          if (group.length) cost += hypot(group[0].x - p.x, group[0].z - p.z) * 2;
        }
        cost += ((r.p + 1) * 101 + (p.key + 9) * 18739) % 4291 / 4291;
        if (cost < best) {
          best = cost;
          pick = p;
        }
      }
      assert.ok(pick, 'No free position for party of ' + r.count + ' at activity ' + r.kind);
      r.slot.push(pick.key);
      open[pick.key] = r.t + r.d + 4;
    }
  }
  spacePlayers(visits, points);
}

// Choose the order around each card table once. Rotating complete chair
// schedules preserves every reservation, including parties spanning hours.
// On a busy table try to keep people in identical clothes apart. Prefer
// leaving opposite players opposite when several orders work equally well.
function spacePlayers(visits, points) {
  const tables = new Map();
  for (const v of visits) for (const [i, k] of v.slot.entries()) {
    const p = points[k];
    if (!(p.up && p.count > 2)) continue;
    if (!tables.has(p.first)) tables.set(p.first, []);
    tables.get(p.first).push({ visit: v, i, seat: k - p.first, body: v.bodies[i] });
  }
  for (const [first, bookings] of tables) {
    const n = points[first].count, pairs = [];
    for (const [i, a] of bookings.entries()) for (let j = 0; j < i; j++) {
      const b = bookings[j], x = a.visit, y = b.visit;
      const time = Math.min(x.t + x.d, y.t + y.d) - Math.max(x.t, y.t);
      if (time <= 0) continue;
      pairs.push([a.seat, b.seat, time, a.body === b.body]);
    }
    let best = Infinity, order = null;
    function test(row) {
      if (row.length < n) {
        for (let k = 1; k < n; k++) if (!row.includes(k)) test([...row, k]);
        return;
      }
      let loss = 0;
      for (const [a, b, time, same] of pairs) {
        const gap = Math.abs(row[a] - row[b]);
        if (same && (gap === 1 || gap === n - 1)) loss += time;
        if (Math.abs(a - b) === n / 2 && gap !== n / 2) loss += time * .01;
      }
      if (loss >= best) return;
      best = loss;
      order = row;
    }
    test([0]);
    for (const p of bookings) p.visit.slot[p.i] = first + order[p.seat];
  }
}
