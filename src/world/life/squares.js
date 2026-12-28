// The two exercise grounds and the game tables in Portsmouth Square.
// An ordinary hour has no extra columns. Each hour of a long visit carries
// the same seat and each hour of a walk carries the same final turns.
import { M, TURN } from './styles.js';

const clamp = (v, low, high) => Math.max(low, Math.min(v, high));
const hypot = Math.hypot;

export function readSquares(data, f) {
  if (data.squares) {
    const a = data.squares.array ?? data.squares, places = f.S.squares = new Map();
    for (let j = 0; j < a.length; j += 12) {
      const i = a[j], key = a[j + 1], board = a[j + 2] & 31, x = a[j + 3] / 100, z = a[j + 4] / 100;
      const y = a[j + 5] ? a[j + 5] / 100 : NaN, dir = a[j + 6] / 10000, up = a[j + 7];
      if (!places.has(i)) places.set(i, []);
      const q = { x, z, y, dir, move: board ? M.look : M.taichi };
      if (up) {
        const start = a[j + 10], end = start + a[j + 11];
        const surface = a[j + 2] & ~31, move = up === 29 ? M.crate : surface === 32 ? M.deal : M.stone;
        q.seat = { x, z, up, move, short: !surface, key: 'K4:board:' + key, board, i: key, act: 'board', start, end };
        // Approach from the open side of the chair. The normal turn and
        // sit animation takes the last step to the seat, and back on rising.
        q.x += a[j + 8] / 100;
        q.z += a[j + 9] / 100;
        q.move = M.idle;
      }
      places.get(i).push(q);
    }
  }
  if (data.approach) {
    const a = data.approach.array ?? data.approach, ways = f.W.approach = new Map();
    for (let j = 0; j < a.length;) {
      const index = a[j++], enter = a[j++] === 1, count = a[j++];
      const x = a[j++] / 100, z = a[j++] / 100, n = a[j++], path = [];
      for (let i = 0; i < n; i++) {
        const step = [];
        for (let k = 0; k < count; k++) step.push([a[j++] / 100, a[j++] / 100]);
        path.push(step);
      }
      ways.set(index, { enter, count, x, z, path });
    }
  }
}

export function atBoard(seat, occupied, t) {
  let n = 0, k = 0;
  for (let i = seat.start; i < seat.end; i++) {
    if (i !== seat.i && !occupied.get('K4:board:' + i)?.some(v => v[0] <= t && t < v[1])) continue;
    if (i < seat.i) k++;
    n++;
  }
  if (n === 1) return 0;
  const turn = Math.floor(t / TURN + .001) + seat.board;
  return k === turn % n ? seat.short ? 200 : 100 : 0;
}

// Replace the short end of the route before computing speeds and light waits.
// Keep the last common point of the group on its original street. It can move
// from the painted line to the waiting area behind it when the light is red.
export function insertApproach(s, legs, trip) {
  const { enter, path, x, z } = trip, N = s.X.length;
  let anchor = -1;
  for (let j = 1; j < N; j++) {
    const i = enter ? N - 1 - j : j;
    const rim = s.wait[i] ? s.rim?.[i] : s.wait[i + 1] && s.rim?.[i + 1];
    if (hypot(s.X[i] - x, s.Z[i] - z) < .08 || rim && hypot(rim[0] - x, rim[1] - z) < .08) {
      anchor = i;
      break;
    }
  }
  if (anchor < 0) return;
  const a = enter ? anchor : 0, b = enter ? N - 1 : anchor;
  for (let i = a; i <= b; i++) if (s.wait[i] && i !== anchor) return;
  const room = b - a + 1, n = path.length, delta = n - room;
  const next = [];
  for (const l of legs) {
    if (enter ? l[0] >= anchor : l[1] <= anchor) continue;
    const m = l.slice();
    if (enter) m[1] = Math.min(m[1], anchor);
    else {
      m[0] = Math.max(m[0], anchor) + delta;
      m[1] += delta;
    }
    next.push(m);
  }
  const part = [a, a + n - 1, 1.16, 0, -1, -1];
  if (enter) next.push(part);
  else next.unshift(part);
  legs.splice(0, legs.length, ...next);
  const where = enter ? 0 : n - 1, curb = s.wait[anchor] || s.wait[anchor + 1];
  const change = (key, values, hold = false) => {
    if (hold) values[where] = s[key][anchor];
    s[key].splice(a, room, ...values);
  };
  change('X', path.map(p => p[0][0]), curb);
  change('Z', path.map(p => p[0][1]), curb);
  change('Y', path.map(() => NaN), true);
  change('H', path.map(() => .08), true);
  change('T', new Array(n).fill(0));
  change('wait', new Array(n).fill(0), true);
  for (const key of ['bare', 'rim']) if (s[key]) {
    const keep = {};
    for (const [i, v] of Object.entries(s[key])) {
      if (enter ? +i <= anchor : +i >= anchor) keep[+i + (enter ? 0 : delta)] = v;
    }
    s[key] = keep;
  }
  s.approach = new Array(s.X.length);
  for (const [i, step] of path.entries()) if (!curb || i !== where) s.approach[a + i] = step;
}

// Two companions often use the same narrow passage and then split at a table.
// Hold one briefly so the other can pass first. For departures use only the
// spare time before the next ordinary sidewalk segment or crossing.
export function passChairs(stream, s, visit) {
  if (!s.approach || s.who !== 2) return;
  const n = visit.path.length, at = visit.enter ? s.n - n : 0;
  function row(k) {
    const t = s.W[k].slice(at, at + n);
    const p = Array.from({ length: n }, (_, i) => stream.place(s, k, at + i, []));
    const room = new Float32Array(n);
    if (visit.enter) room[n - 1] = 2.4;
    for (let i = n - 2; i >= 0; i--) {
      const d = hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
      room[i] = clamp(room[i + 1] + t[i + 1] - t[i] - d / 1.85, 0, 2.4);
    }
    if (visit.enter) {
      room[0] = 0;
      p.push(p.at(-1));
    } else p.unshift(p[0]);
    return { t, p, room };
  }
  const a = row(0), b = row(1);
  // Minimum separation squared, including the moments when one person is
  // standing at the chair and the other is still moving.
  function gap(one, two) {
    const extend = t => visit.enter ? [...t, t[n - 1] + 5] : [t[0] - 5, ...t];
    const A = extend(one), B = extend(two);
    let i = 1, j = 1, best = 1;
    while (i <= n && j <= n) {
      const start = Math.max(A[i - 1], B[j - 1]), end = Math.min(A[i], B[j]);
      if (end > start + .0001) {
        const u = 1 / (A[i] - A[i - 1]), v = 1 / (B[j] - B[j - 1]);
        const p = a.p[i - 1], q = b.p[j - 1];
        const ax = (a.p[i][0] - p[0]) * u, az = (a.p[i][1] - p[1]) * u;
        const bx = (b.p[j][0] - q[0]) * v, bz = (b.p[j][1] - q[1]) * v;
        const x = p[0] - q[0] + ax * (start - A[i - 1]) - bx * (start - B[j - 1]);
        const z = p[1] - q[1] + az * (start - A[i - 1]) - bz * (start - B[j - 1]);
        const vx = ax - bx, vz = az - bz;
        const t = clamp(-(x * vx + z * vz) / (vx * vx + vz * vz || 1), 0, end - start);
        best = Math.min(best, (x + vx * t) ** 2 + (z + vz * t) ** 2);
      }
      if (A[i] < B[j]) i++;
      else j++;
    }
    return best;
  }
  let best = gap(a.t, b.t), chosen = null;
  if (best > .45 ** 2) return;
  for (let d = .25; d < 2.6; d += .25) {
    for (const [k, p] of [[0, a], [1, b]]) {
      const t = Array.from(p.t, (v, i) => v + Math.min(d, p.room[i]));
      const space = k ? gap(a.t, t) : gap(t, b.t);
      if (space > best + .0004) {
        best = space;
        chosen = { k, t };
      }
    }
    if (best > .48 ** 2) break;
  }
  if (chosen) {
    // The leader can still share the original time array with the route.
    const next = s.W[chosen.k].slice();
    for (let i = 0; i < n; i++) next[at + i] = chosen.t[i];
    s.W[chosen.k] = next;
  }
}
