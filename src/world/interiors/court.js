// A broad podium beneath a residential court. Apart from the measured
// envelope and total, everything here is generated. A hall follows the
// daylight round the court. Two stairs serve it from the entrance level.
// All distances in the plan are whole millimetres.
import { BODY } from './ways.js';
import { area, box, cut, holds, join, minus, parts, within } from './shape.js';

const far = 1e8;
const flatCuts = (l, loops, axis, marks) => {
  const windows = l.wins.filter(w => Math.abs(w.n[axis]) < 0.6 && holds(loops, w.at[0] - w.n[0] * 200, w.at[1] - w.n[1] * 200));
  const out = [];
  for (const mark of marks) {
    // The party wall ends on a pier, never in the middle of a pane.
    let best, least = Infinity;
    for (let s = -2200; s <= 2200; s += 40) {
      const v = Math.round(mark + s);
      const gap = Math.min(...windows.map(w => Math.abs(w.at[axis] - v) - w.w * 500));
      const cost = Math.abs(s) + Math.max(0, 180 - gap) * 12;
      if (cost < least) { least = cost; best = v; }
    }
    out.push(cut(loops, axis, best, -1));
    loops = cut(loops, axis, best, 1);
  }
  out.push(loops);
  return out;
};
const between = (lo, hi, n) => Array.from({ length: n - 1 }, (_, i) => lo + (hi - lo) * (i + 1) / n);

export function courtyard(P, api) {
  const { zone, home, doorsOff, landing, turning } = api, levels = P.levels, [base, ...above] = levels;
  const inner = above[0].loops.find(p => area([p]) < -10);
  if (!inner || P.F.units !== 148 || base.k !== P.ent.k || above.length !== 5) return false;
  const [a, b, c, d] = box([inner]);
  const x0 = a - 9080, x1 = c + 2360, z0 = b - 2360, z1 = d + 2360;
  const center = Math.round((P.ent.x0 + P.ent.x1) / 2);
  const { deep, wide } = landing(above[0].y - base.y);
  const one = [center - wide / 2, z0 - deep, center + wide / 2, z0];
  const two = [a + 4250, z1, a + 4250 + wide, z1 + deep];
  const lift = [one[2] + 300, z0 - 2060, one[2] + 2220, z0];
  const solids = [one, two, lift], lands = [one, two].map(([x, z, u, v], i) => [x, i ? z - 1550 : v, u, i ? z : v + 1550]);
  for (let k = 0; k + 1 < levels.length; k++) {
    const A = levels[k], B = levels[k + 1];
    P.stairs.push(turning(P, A, B, one, true, 0, z0, deep, false));
    P.stairs.push(turning(P, A, B, two, true, 1, z1, deep, true));
  }
  P.lift = { rect: lift, side: 0, axis: 'x', levels: levels.map(l => l.k) };
  podiumHall(P, base, { solids, lands }, zone);
  for (const [i, l] of above.entries()) {
    let free = l.loops;
    for (const q of solids) free = minus(free, q);
    const take = (q, axis, cuts) => {
      const flats = flatCuts(l, within(free, q), axis, cuts);
      free = minus(free, q);
      return flats;
    };
    const need = Math.floor(P.F.units / above.length) + (i < P.F.units % above.length ? 1 : 0);
    const head = x0 - 12500, tail = x1 + 7650;
    const apartments = [
      ...take([x0, -far, tail, z0], 0, between(x0, x1, 9)),
      ...take([-far, z1, tail, far], 0, between(head, x1, 10)),
      ...take([-far, -far, x0, d], 1, between(z0, d, 5)),
      ...take([x1, -far, far, far], 1, between(z0 - 400, z1 + 400, 4)),
      ...take([x0 + 2290, b + 20, a + 90, d - 20], 1, between(b, d, need - 28)),
    ];
    const pub = l.pub = zone(P, l, -1, 'corridor', free, { public: true });
    pub.turns = [x0 + 1145, x1 - 1180].flatMap(x => [b - 1180, d + 1180].map(z => [x / 1000, z / 1000]));
    for (const loops of apartments) {
      const touches = doorsOff(l, loops, pub.loops).map(d => d.t);
      P.lean = null;
      home(P, [{ l, loops, touches }], null, { door: { k: l.k } });
    }
  }
  return true;
}

// A covered cross passage between the three entrances. Give the rear
// door its own landing at the higher garden level. Keep the garage at
// its own opening and reserve the other wings for common rooms.
function podiumHall(P, l, t, zone) {
  let free = l.loops;
  for (const q of t.solids) free = minus(free, q);
  const doors = l.doors.filter(d => d.kind === 'door'), garage = l.doors.find(d => d.kind === 'garage');
  const spans = [], lanes = [];
  const reserve = (q, into) => {
    const p = within(free, q.map(Math.round));
    if (!p.length) return;
    into.push(p);
    free = minus(free, q.map(Math.round));
  };
  const along = doors.find(d => Math.abs(d.n[0]) > 0.75);
  const center = along?.at[1] ?? (box(free)[1] + box(free)[3]) / 2;
  for (const d of doors) {
    const [x, z] = d.at;
    if (Math.abs(d.y0 - l.y) > 0.05) {
      const ledge = [];
      reserve([x - 3160, z - 3500, x + 3160, z + 3500], ledge);
      for (const p of ledge) zone(P, l, -1, 'lobby', p, { public: true, y: d.y0 });
    } else reserve([x - 4200, z - 4800, x + 4200, z + 4800], spans);
    if (d !== along) {
      const span = d.n[1] < 0 ? 4640 : 1860;
      lanes.push([x - span, Math.min(z, center), x + span, Math.max(z, center)]);
    }
  }
  lanes.push([-1e8, center - 1780, 1e8, center + 1780]);
  for (const q of t.lands) {
    const x = (q[0] + q[2]) / 2, z = (q[1] + q[3]) / 2;
    lanes.push([x - 3350, Math.min(z - 1900, center), x + 3350, Math.max(z + 1900, center)]);
  }
  for (const q of lanes) reserve(q, spans);
  for (const p of parts(join(spans))) {
    const hall = zone(P, l, -1, 'lobby', p, { public: true });
    hall.turns = [...doors.map(d => d.at[0]), ...t.lands.map(q => (q[0] + q[2]) / 2)].map(x => [x / 1000, center / 1000]);
    l.pub ??= hall;
  }
  for (const p of parts(free)) {
    const park = garage && holds(p, garage.at[0] - garage.n[0] * 400, garage.at[1] - garage.n[1] * 400);
    zone(P, l, -1, park ? 'garage' : 'big', p, { public: true, through: true });
  }
}


// Walk the actual doors and stairs to the destination. Searching the
// entire six-storey block as a single grid can exhaust the path budget
// on the lower floors. Instead find the rooms in reverse order and use
// the normal walker for the short pieces, including every stair turn.
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const beyond = (a, b) => {
  const t = 0.48 / gap(a, b);
  return [a[0] + t * (a[0] - b[0]), a[1] + t * (a[1] - b[1]), a[2]];
};
const advance = (d, q, y) => [d.at[0] + q * d.n[0], d.at[1] + q * d.n[1], y];
function paths(P, W, s) {
  const zz = P.zones, dest = zz[s.room], end = [...W.toPlan(...s.at), dest.y];
  const adj = new Map(), enter = (a, b, path) => {
    if (a < 0 || b < 0 || !(zz[b].home < 0 || zz[b].home === dest.home)) return;
    const edges = adj.get(a) ?? [];
    edges.push({ b, path });
    adj.set(a, edges);
  };
  for (const d of W.doors) if (d.b >= 0) {
    const inside = advance(d, 0.32, zz[d.a].y), outside = advance(d, -d.deep - 0.32, zz[d.b].y);
    enter(d.a, d.b, [outside, inside]);
    enter(d.b, d.a, [inside, outside]);
  }
  for (const f of P.stairs) {
    const p = f.path.map(([x, y, z]) => [x / 1000, z / 1000, y]);
    enter(f.b, f.a, [beyond(p[0], p[1]), ...p, beyond(p.at(-1), p.at(-2))]);
  }
  const queue = [{ a: dest.id, segments: [[end]], d: 0 }], done = new Set(), choices = [];
  while (queue.length) {
    queue.sort((a, b) => b.d - a.d);
    const u = queue.pop(), here = u.segments[0][0];
    if (done.has(u.a)) continue;
    done.add(u.a);
    for (const gate of W.gates) if (gate.room === u.a) {
      const start = advance(gate, 0.36, gate.y);
      choices.push({ gate, start, ...u, cost: u.d + gap(start, here) });
    }
    for (const { b, path } of adj.get(u.a) ?? []) if (!done.has(b))
      queue.push({ a: b, d: u.d + gap(path.at(-1), here) + gap(path[0], path.at(-1)), segments: [path, ...u.segments] });
  }
  return choices.sort((a, b) => a.cost - b.cost);
}

export function courtWay(P, W, s) {
  const options = paths(P, W, s), home = P.zones[s.room].home;
  for (const { gate, start, segments } of options) {
    const way = [start], body = BODY;
    const step = p => {
      const a = way.at(-1), trail = [], w = W.walk(...a, p[0], p[1], body, trail);
      if (Math.hypot(w.x - p[0], w.z - p[1]) > 0.04 || Math.abs(w.y - p[2]) > 0.15) return false;
      for (const q of trail) {
        const owner = P.zones[q[3]]?.home;
        if (owner >= 0 && owner !== home) return false;
      }
      way.push([w.x, w.z, w.y]);
      return true;
    };
    const via = p => {
      if (step(p)) return true;
      const a = way.at(-1), n = way.length;
      // Most corners are clear right angles. Try them before using a
      // floor grid, especially when the court is between the two doors.
      if (Math.abs(p[2] - a[2]) < 0.05) {
        const room = P.zones[W.floor(...a)?.room], turns = room?.turns ?? [];
        for (const q of [[a[0], p[1]], [p[0], a[1]], ...turns]) {
          if (step([...q, a[2]]) && step(p)) return true;
          way.length = n;
        }
        if (turns.length) {
          const near = [...turns].sort((x, y) => gap(x, p) - gap(y, p));
          for (const q of turns) {
            if (!step([...q, a[2]])) continue;
            for (const t of near) {
              if (q !== t && step([...t, a[2]]) && step(p)) return true;
              way.length = n + 1;
            }
            way.length = n;
          }
        }
      }
      for (const D of [0.28, 0.13, 0.08]) {
        const w = W.trace(D, ...a, ...p, body, { n: 35000 });
        if (w && w.slice(1).every(step)) return true;
        way.length = n;
      }
      return false;
    };
    if (segments.every(line => line.every(via))) return { way, gate, body };
  }
}
