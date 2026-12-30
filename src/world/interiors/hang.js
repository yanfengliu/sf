import { rng } from '../buildings/geo.js';

// Original angle, hinge (0 at p, 1 at q), and room the leaf opens into.
// Keep the sequence of draws so the house keeps its familiar open doors.
export function doorState(P, d) {
  if (d.fit) return d.fit;
  if (d.kind === 'wide') return { leaf: false, open: 1 };
  const R = rng(P.r.seed * 7 + d.id * 379 + 11), A = P.zones[d.a], B = d.b >= 0 ? P.zones[d.b] : null;
  R();
  if (!B || d.kind === 'front' || d.kind === 'street' || d.garden) {
    const c = R(), h = d.swing?.hinge;
    const hinge = h ? (Math.hypot(h[0] - d.p[0], h[1] - d.p[1]) < Math.hypot(h[0] - d.q[0], h[1] - d.q[1]) ? 0 : 1) : c < 0.5 ? 0 : 1;
    return { leaf: true, open: 0, angle: 0, hinge, into: d.a, two: d.kind === 'double' };
  }
  const small = /closet|store|pantry|laundry|bath|wc|garage/;
  const z = small.test(B.name) && !small.test(A.name) ? B : A, k = R();
  const into = /closet|store|pantry|laundry/.test(z.name) ? (z === A ? d.b : d.a)
    : /bath|wc/.test(z.name) ? z.id : /hall|lobby|corridor|stairs/.test(A.name) ? d.b : d.a;
  const angle = d.kind === 'double' ? 1.45
    : /closet|store|pantry|laundry|garage/.test(z.name) ? (k < 0.86 ? 0 : 0.5)
    : /bath|wc/.test(z.name) ? (k < 0.3 ? 0 : k < 0.7 ? 0.55 : 1.35)
    : k < 0.2 ? 0 : k < 0.32 ? 0.7 : 1.3 + 0.25 * R();
  const up = Math.abs(A.y - B.y) > 0.05;
  return {
    leaf: true, open: angle > 1 ? 0.92 : angle > 0.1 ? 0.18 + angle * 0.4 : 0, angle,
    hinge: R() < 0.5 ? 0 : 1, into: up ? (A.y > B.y ? d.a : d.b) : into, two: d.kind === 'double',
  };
}

// Fit the leaves once, in the plan, after the room has its furniture.
// All distances here are millimetres. A leaf must clear both its
// neighbours' movements and the walk up to their frames.
function extent(points, owner) {
  let l = Infinity, r = -Infinity, b = Infinity, t = -Infinity;
  for (const [x, y] of points) {
    l = Math.min(l, x); r = Math.max(r, x);
    b = Math.min(b, y); t = Math.max(t, y);
  }
  return { l, r, b, t, points, owner };
}
function clear(a, b) {
  return a.r <= b.l || b.r <= a.l || a.t <= b.b || b.t <= a.b || apart(a.points, b.points) || apart(b.points, a.points);
}
function apart(a, b) {
  for (let p = a.at(-1), i = 0; i < a.length; p = a[i++]) {
    const q = a[i], x = q[1] - p[1], y = p[0] - q[0];
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const v of a) { const d = v[0] * x + v[1] * y; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
    for (const v of b) { const d = v[0] * x + v[1] * y; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
    if (a0 >= b1 || b0 >= a1) return true;
  }
  return false;
}
function rect(at, n, w, d, owner) {
  return extent([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [
    at[0] + w * u * n[1] + d * v * n[0], at[1] - w * u * n[0] + d * v * n[1],
  ]), owner);
}
const along = (s, u, v) => [s.a[0] + u * s.t[0] + v * s.n[0], s.a[1] + u * s.t[1] + v * s.n[1]];
// A quarter turn enclosed by the tangents at 0, 22.5, 45, 67.5 and
// 90 degrees. The handle extends 83 mm off either face at 65 mm from
// the latch edge. This includes every intermediate angle.
function sweep(side, hinge, two, flush = false) {
  const { s, a, b, reversed, door } = side, slim = door.b >= 0 && b - a < 516;
  const pad = door.b < 0 ? 3 : slim ? 9 : 23, width = b - a - pad * 2;
  const pin = !two && door.swing?.pin;
  const w = two ? width / 2 - 2 : width, e = door.b < 0 ? side.depth + (pin ? pin.back * 1000 : 0) : 0;
  // The pivot is 21 mm in front of the centre of a regular leaf.
  const r = pin ? Math.hypot(b - a - pin.along * 1000, 54) + 3 : Math.max(Math.hypot(w + 6, 46), Math.hypot(w - 36, 108));
  const u = r * 0.198913, v = r * 0.566455, p = slim ? 16 : flush ? 46 : 108;
  const left = door.b < 0 ? 86 : flush ? 4 : 65;
  const arc = [[-left, -p], [r, -p], [r, u], [r * 0.84776, v], [v, r * 0.84776], [u, r], [-left, r]];
  const one = right => {
    const axis = pin ? pin.along * 1000 : pad;
    const h = right ? b - axis : a + axis;
    const point = ([x, y]) => along(s, h + (right ? -x : x), y + e);
    const q = extent(arc.map(point), door);
    // enter.js waits for 99.9% of the turn to 1.567 rad in hinges.js.
    // A street panel only opens to 1.50 radians and its handle projects.
    const edge = p + (pin ? 0.08 : 0.006) * w;
    q.open = extent([[-left, -24], [edge, -24], [edge, w + 6], [-left, w + 6]].map(point), door);
    return q;
  };
  return two ? [one(false), one(true)] : [one(!!hinge !== reversed)];
}
function folding(c) {
  // Four panels on a straight top track in the middle of the jamb.
  // Each outer panel turns about its post. The return panel has a
  // roller in the track and folds back flush against the first.
  const { s, a, b, door } = c, half = (b - a - 88) / 2;
  const depth = Math.max(0, half / 2 + 23 - (2 * c.half - 30));
  const stack = 66 + half * 0.006;
  const band = (u, length) => rect(along(s, u, depth / 2), s.n, length / 2, depth / 2 + 1, door);
  return [a, b].map((end, i) => {
    const sign = i ? -1 : 1, q = band(end + sign * ((b - a) / 4 + 10), (b - a) / 2 - 20);
    q.open = band(end + sign * (stack + 20) / 2, stack - 20);
    return q;
  });
}
export function fitDoors({ P, W, F }) {
  const pending = [], sides = new Map(), rooms = new Map();
  const open = z => {
    if (!rooms.has(z)) rooms.set(z, { wall: [], gap: [], items: [], used: [] });
    return rooms.get(z);
  };
  for (const [z, room] of W) {
    const r = open(z);
    for (const s of room.segs) {
      r.wall.push(extent([s.a, s.b], s));
      // Protect the full walk from a lift door to its call button
      // throughout a neighbouring door's swing.
      if (P.lift && P.zones[z].public) for (const [, , kind, m, call] of s.open ?? []) if (kind === 'lift') {
        r.items.push(rect(along(s, (m + call) / 2, 360), s.n, Math.abs(m - call) / 2 + 310, 265, s));
      }
      for (const o of s.doors) {
        const d = o.door;
        if (!d || o.garage) continue;
        const a = Math.max(10, o.s0), b = Math.min(s.L - 10, o.s1), m = (a + b) / 2;
        const reversed = (d.q[0] - d.p[0]) * s.t[0] + (d.q[1] - d.p[1]) * s.t[1] < 0;
        const c = { z, r, s, a, b, reversed, door: d, depth: -36, half: 40, o };
        if (d.b < 0 && d.swing?.line) {
          const [p, q] = d.swing.line;
          c.depth = ((p[0] + q[0]) / 2 - s.a[0]) * s.n[0] + ((p[1] + q[1]) / 2 - s.a[1]) * s.n[1];
        }
        if (!sides.has(d)) sides.set(d, []);
        sides.get(d).push(c);
        r.gap.push(rect(along(s, m, 190), s.n, Math.min(236, (b - a) / 2), 195, d));
      }
    }
  }
  for (const p of F.pieces) if (!p.flat && (p.y || 0) < 2130 && (p.y || 0) + p.h > 7 && p.at && p.n && p.d > 0 && p.w > 0) {
    open(p.room).items.push(rect(p.at, p.n, p.w / 2 + 5, p.d / 2 + 5, p));
  }
  for (const u of F.uses ?? []) if (u.kind === 'wash' && !u.on) {
    open(u.room).gap.push(rect(u.at, u.n, 215, 210, u));
  }
  for (const d of P.doors) {
    if (d.kind === 'wide' || d.glass?.open) continue;
    const orig = doorState(P, d), seats = sides.get(d) ?? [];
    if (d.b < 0 || d.glass || d.garden) {
      // Keep the house's exterior hinges and reserve their arcs first.
      const c = seats.find(c => c.z === orig.into);
      if (c && !d.swing?.out) c.r.used.push(...sweep(c, orig.hinge, orig.two || d.swing?.n > 1));
      continue;
    }
    // Both views of a shut door need exactly the same pivots, including
    // at a return where one side of the reveal is shorter than the other.
    if (seats.length === 2) {
      const [x, y] = seats;
      if (x.s.n[0] * y.s.n[0] + x.s.n[1] * y.s.n[1] < -0.99999) {
        const dx = y.s.a[0] - x.s.a[0], dy = y.s.a[1] - x.s.a[1];
        const depth = -dx * x.s.n[0] - dy * x.s.n[1], dist = dx * x.s.t[0] + dy * x.s.t[1];
        let a = Math.max(x.a, dist - y.b), b = Math.min(x.b, dist - y.a);
        if (depth > 60 && depth < 360 && b - a >= 350) {
          if (b - a < 420 && seats.every(t => t.s.doors.length === 1 && !t.s.wins?.length)) {
            const lo = Math.max(10, dist - y.s.L + 10), hi = Math.min(x.s.L - 10, dist - 10);
            a = Math.max(lo, Math.min(a, hi - 420));
            b = Math.min(hi, Math.max(b, a + 420));
          }
          x.half = y.half = depth / 2;
          x.a = a; x.b = b; y.a = dist - b; y.b = dist - a;
          x.o.jamb = { a, b, half: x.half };
          y.o.jamb = { a: y.a, b: y.b, half: y.half };
        }
      }
    }
    pending.push({ d, orig, seats });
  }
  // A second door just around the corner needs a place to turn while
  // both leaves are open. Keep the approach to a bathroom, closet or laundry
  // clear from either side, even when the hall narrows at the sill.
  for (const { d, seats } of pending) {
    // A shallow reach-in cupboard only needs space at its face.
    // A walking turn on its inside would leave no room for the leaf.
    const passage = name => /^(bath|wc|laundry)$/.test(name) || name === 'closet' && d.w >= 520;
    if (!passage(P.zones[d.a].name) && !passage(P.zones[d.b].name)) continue;
    for (const c of seats) {
      for (const q of c.r.gap) {
        const entry = q.owner;
        // An en suite reached through a bedroom needs the same turn
        // past its entrance leaf as a bath beside the front door.
        const through = entry.aisle && entry.a === c.z && d.b === c.z &&
          P.zones[c.z].name === 'bed' && P.zones[d.a].name === 'bath';
        // At the top of a private stair a wide opening into the hall
        // needs the same turning space as a front door downstairs.
        const landing = entry.kind === 'wide' && entry.a === c.z && P.zones[c.z].name === 'hall' &&
          P.zones[entry.b]?.name === 'hall' && P.stairs.some(s => s.b === entry.b);
        if (entry.kind !== 'front' && !(entry.b < 0) && !through && !landing) continue;
        const f = sides.get(entry)?.find(s => s.z === c.z);
        if (!f) continue;
        const point = t => along(t.s, (t.a + t.b) / 2, 345), a = point(c), b = point(f);
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
        // A straight entrance hall can serve other rooms on the way
        // to a distant room. Their doors need to leave the aisle clear.
        if (len > (P.zones[c.z].name === 'hall' || entry.kind === 'front' && P.zones[c.z].name === 'studio' ? 6000 : 3350)) {
          // Long halls bend. Keep the landing clear, and park the
          // entrance leaf on the jamb away from the approaching person.
          if (entry.kind === 'front' && entry.a === c.z && P.zones[c.z].name === 'hall') {
            for (const side of sides.get(d)) side.narrow = true;
            c.stand ??= rect(point(c), c.s.n, 245, 245, d);
            const u = dx * f.s.t[0] + dy * f.s.t[1], half = (f.b - f.a) / 2;
            if (Math.abs(u) <= half) continue;
            const shift = Math.sign(u) * half / 2;
            f.turnFrom = Math.sign(u);
            const at = along(f.s, (f.a + f.b) / 2 - shift, 345);
            (f.turnIn ??= []).push(rect(at, f.s.n, 245 + Math.abs(shift), 245, entry));
          }
          continue;
        }
        const turn = rect([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], len ? [dx / len, dy / len] : [1, 0], 250, len / 2 + 250, d);
        if (!c.r.walk) c.r.walk = [];
        // A bend past another doorway needs the clear lane all the way
        // round the corner. At a return the diagonal can cross the wall.
        const corner = c.r.wall.some(s => !clear(s, turn));
        if (corner) {
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          for (const p of [a, b]) {
            c.r.walk.push(rect([mid[0], p[1]], [1, 0], 245, Math.abs(dx) / 2 + 245, d));
            c.r.walk.push(rect([p[0], mid[1]], [0, 1], 245, Math.abs(dy) / 2 + 245, d));
          }
        } else c.r.walk.push(turn);
        for (const t of [f, c]) {
          const other = point(t === c ? f : c);
          const hold = rect(other, t.s.n, 245, 245, t.door);
          const landing = rect(t === c ? a : b, t.s.n, 245, 245, t.door);
          const lateral = Math.abs(dx * t.s.n[1] - dy * t.s.n[0]);
          (t.turns ??= []).push({ turn, hold, landing, corner, across: lateral > len * 0.92 });
          for (const s of sides.get(t.door)) {
            s.narrow = true;
            if (s !== t && t === f) {
              // Leave room outside for someone exiting into a shared corridor.
              (s.r.walk ??= []).push(rect(along(s.s, (s.a + s.b) / 2, 570), s.s.n, 245, 575, t.door));
            }
          }
        }
      }
    }
  }
  // A person has to be able to turn from the doorway to the bed or
  // washstand. If they start within reach of a full-size leaf on the
  // way back out, prefer shorter leaves and keep the aisle clear.
  const passage = z => /^(hall|living|studio|family)$/.test(P.zones[z].name);
  const bedroom = z => /^(bed|guest)$/.test(P.zones[z].name);
  for (const u of F.uses ?? []) if (!u.on &&
    (u.kind === 'sleep' && bedroom(u.room) || u.kind === 'wash' && /^(wc|laundry)$/.test(P.zones[u.room].name))) {
    (open(u.room).goals ??= []).push(u.at);
  }
  for (const { d, orig, seats } of pending) {
    let best, fallback;
    for (const c of seats) if (c.r.goals) {
      const mid = (c.a + c.b) / 2, edge = along(c.s, mid, 0), from = along(c.s, mid, 280);
      const bed = bedroom(c.z);
      for (const at of c.r.goals) {
        if (Math.hypot(at[0] - edge[0], at[1] - edge[1]) < c.b - c.a + 250) c.short = true;
        if (!bed) continue;
        const dx = at[0] - from[0], dy = at[1] - from[1], length = Math.hypot(dx, dy);
        if (length < 1) continue;
        const path = rect([(from[0] + at[0]) / 2, (from[1] + at[1]) / 2],
          [dx / length, dy / length], 244, length / 2, d);
        (c.approach ??= []).push(path);
        // When the bed lies across the direct path from the entry,
        // keep enough space to turn on either side of the door.
        if (c.r.items.some(q => q.owner.kind === 'bed' && !clear(path, q))) c.detour = true;
      }
    }
    // A single leaf beside a short return can pin a visitor against
    // the landing wall. Check both sides before reversing its swing.
    const tight = d.kind === 'front' && seats.some(t => t.z === d.b &&
      P.zones[t.z].public && Math.min(t.a, t.s.L - t.b) < 240);
    const fits = (c, leaves, folded = false, around = false) => {
      // A pair can work at the end of a hall, but must leave room
      // to walk past the open tips along a through corridor.
      if (tight && c.z === d.b && !folded) {
        if (leaves.length === 1) return false;
        const lane = rect(along(c.s, (c.a + c.b) / 2, 345), c.s.n, (c.b - c.a) / 2 + 500, 240, d);
        if (c.r.wall.every(w => clear(w, lane)) && leaves.some(a => !clear(a.open, lane))) return false;
      }
      // At the end of a stepped landing the walker has nowhere to
      // step aside. Keep the stair and both narrow jambs clear.
      if (d.kind === 'front' && c.z === d.b && P.zones[c.z].step && !folded &&
          (d.aisle || c.s.L - (c.b - c.a) < 480)) return false;
      // A leaf can swing freely yet pin the walker against a counter,
      // the next door or a chair. Leave a clear step past its tip.
      const z = P.zones[c.z];
      if (!folded && (c.narrow || d.aisle || d.kind === 'front' || z.bayDepth ||
          c.approach || z.cook || z.name === 'kitchen' || z.name === 'family' ||
          z.name === 'hall' && /^(kitchen|laundry|store|closet|pantry|study|bath)$/.test(P.zones[d.a === c.z ? d.b : d.a].name))) {
        // Can someone stand in the room at the end of a straight approach
        // without occupying the swing? The radius includes the latch.
        const w = (c.b - c.a) / leaves.length - (leaves.length === 2 ? 23 : 43);
        // One open side lets a walker turn alongside a single
        // bedroom leaf. A pair needs a whole step beyond both tips.
        const clearance = w + (leaves.length === 1 && c.approach && !c.detour && !c.narrow &&
          !d.aisle && !z.bayDepth ? 15 : 255);
        const pad = rect(along(c.s, (c.a + c.b) / 2, clearance), c.s.n, 240, 245, d);
        for (const s of c.r.wall) if (s.owner !== c.s && !clear(pad, s)) return false;
        for (const f of c.r.items) if (!clear(pad, f)) return false;
      }
      for (const a of leaves) {
        if (c.stand && !clear(c.stand, a)) return false;
        if (leaves.length === 1 && c.turnIn?.some(q => !clear(q, a.open))) return false;
        if (!c.turns && c.r.walk) for (const q of c.r.walk) if (q.owner !== d && !clear(q, a)) return false;
        if (c.turns) for (const q of c.turns) {
          if (!clear(q.hold, a)) return false;
          if (clear(q.turn, q.across && !folded ? a : a.open)) continue;
          // Past a return, the straight line goes through the wall.
          // Require the open stack to clear both turning spaces,
          // centred 345 mm inside each doorway.
          if (!around || !q.corner || !clear(q.landing, a.open)) return false;
        }
        for (const q of c.r.wall) if (q.owner !== c.s && !clear(q, a)) return false;
        for (const q of c.r.items) if (!clear(q, a)) return false;
        for (const q of c.r.gap) {
          if (q.owner === c.door) continue;
          // Turning immediately from the entrance into a bedroom
          // needs shoulder room on the hall side of that door.
          if (d.kind === 'front' && c.z === d.a && z.name === 'hall' &&
              q.owner.b >= 0 && bedroom(q.owner.a === c.z ? q.owner.b : q.owner.a)) {
            const other = sides.get(q.owner)?.find(o => o.z === c.z);
            if (other) {
              q.stand ??= rect(along(other.s, (other.a + other.b) / 2, 345), other.s.n, 245, 245, d);
              if (!clear(q.stand, a.open)) return false;
            }
          }
          // A turn into an open kitchen can start inside the swing.
          // Leave room for someone coming round that corner.
          const turn = d.kind === 'front' && d.aisle && q.owner.kind === 'wide';
          if (!clear(q, turn ? a : a.open)) return false;
        }
        for (const b of c.r.used) if (!clear(a, b)) return false;
      }
      return true;
    };
    // A pair projecting into a hall can trap the turn into the next
    // bedroom just as a single leaf can. Try folding before accepting it.
    const across = c => passage(c.z) && bedroom(d.a === c.z ? d.b : d.a);
    // Keep a good original swing. Change the hinge, then the room.
    // Try a recessed pull and a pair of shorter leaves at tight posts.
    const order = seats[0]?.z === orig.into ? seats : seats.slice().reverse();
    search: for (const [two, flush] of orig.two ? [[true, false], [true, true]] : [[false, false], [false, true], [true, true]]) {
      for (const c of order) {
        if (P.zones[c.z].y < Math.max(P.zones[d.a].y, P.zones[d.b].y) - 0.05) continue;
        // Keep a 48 cm central lane past the knob on a normal frame.
        if (!flush && c.b - c.a < 745) continue;
        for (const hinge of two ? [0] : [orig.hinge, 1 - orig.hinge]) {
          const leaves = sweep(c, hinge, two, flush);
          if (!fits(c, leaves)) continue;
          const option = { c, leaves, hinge, into: c.z, two, flush };
          // Try the other hinge and then a recessed pull on this side
          // before occupying the hall with the full width of the door.
          if (fallback && fallback.c !== c && passage(c.z)) continue;
          // On the turn from a bathroom the recessed handle of a
          // full leaf saves space, but its sweep still spans the hall.
          if (across(c) || !two && (c.short ||
              tight && flush && c.turns?.some(q => q.corner) ||
              c.approach?.some(path => leaves.some(a => !clear(path, a.open))))) {
            fallback ??= option;
            continue;
          }
          best = option;
          break search;
        }
      }
    }
    if (!best && fallback && !across(fallback.c) && !(fallback.c.short && (bedroom(fallback.c.z) || P.zones[fallback.c.z].name === 'laundry'))) best = fallback;
    if (!best) {
      const pair = seats.slice().sort((a, b) => P.zones[b.z].y - P.zones[a.z].y);
      // Favour a clear diagonal even at a corner. Only if every fit
      // failed, check a folded stack against the usable bend instead.
      const bends = pair.some(s => s.turns?.some(q => q.corner));
      search: for (const around of bends ? [false, true] : [false]) for (let cut = 0; cut <= 240; cut += 10) for (const c of pair) {
        if (!c.o.jamb || c.b - c.a - cut < 520) continue;
        for (const [l, r] of cut ? [[cut, 0], [0, cut], [cut, cut]] : [[0, 0]]) {
          if (c.b - c.a - l - r < 520) continue;
          const leaves = folding({ ...c, a: c.a + l, b: c.b - r });
          if (!fits(c, leaves, true, around)) continue;
          best = { c, leaves, hinge: 0, into: c.z, two: true, flush: true, fold: true };
          for (const t of pair) {
            t.o.jamb.a += t === c ? l : r;
            t.o.jamb.b -= t === c ? r : l;
          }
          break search;
        }
      }
    }
    best ??= fallback;
    if (!best) {
      // A malformed opening without a usable frame stays a clear passage.
      d.fit = { leaf: false, open: 1 };
      continue;
    }
    const { into, hinge, two, flush } = best;
    d.fit = { ...orig, into, hinge, two, flush };
    if (best.c.turnFrom && !two) d.fit.turnFrom = best.c.turnFrom;
    if (best.c.b - best.c.a < 516) d.fit.slim = true;
    if (best.fold) Object.assign(d.fit, { fold: true, angle: 0, open: 0 });
    best.c.r.used.push(...best.leaves);
    for (const t of seats) if (t.o.jamb) {
      t.o.s0 = t.o.jamb.a;
      t.o.s1 = t.o.jamb.b;
    }
  }
}
