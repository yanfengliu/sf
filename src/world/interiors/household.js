import { area, holds, join, minus, overlap, within } from './shape.js';

// A run of hall baths on one floor can leave a downstairs bedroom
// with no bath at all. Exchange rooms on the same plumbing stack.
// Leave private suites and the household's total alone.
function bathFloors(P, h) {
  if (P.homes.length !== 1 || h.baths < 3) return;
  const floors = new Map(h.floors.map(k => [k, { k, beds: 0, count: 0, shared: [], spare: [] }]));
  for (const z of P.zones) {
    const f = floors.get(z.k);
    if (!f || z.home !== h.id || z.public) continue;
    if (z.name === 'bed' || z.name === 'guest') f.beds++;
    if (z.name === 'bath') f.count++;
    if (z.name !== 'bath' && z.name !== 'closet' || z.wins.length || z.cellar || z.step || z.stairway) continue;
    const doors = P.doors.filter(d => d.a === z.id || d.b === z.id);
    const d = doors[0], hall = P.zones[d?.b];
    if (doors.length !== 1 || d.kind !== 'door' || d.a !== z.id || hall?.use !== 'hall' || hall.home !== h.id) continue;
    if (z.name === 'bath') f.shared.push(z);
    else {
      const [x, y, X, Y] = z.b;
      if (z.area >= 4.5 && z.area <= 7.5 && Math.min(X - x, Y - y) >= 1380 &&
          z.area > (X - x) * (Y - y) * .00000089) f.spare.push(z);
    }
  }
  const all = [...floors.values()].sort((a, b) => a.count - b.count);
  for (const target of all) {
    if (!target.beds || target.count >= Math.ceil(target.beds / 2)) continue;
    let best;
    for (const f of all) if (f !== target && Math.abs(f.k - target.k) === 1 &&
        f.shared.length >= 3 && f.count > Math.ceil(f.beds / 2)) {
      for (const bath of f.shared) for (const spare of target.spare) {
        const covered = overlap(spare.loops, bath.b);
        if (covered < spare.area * .82) continue;
        const score = covered / spare.area + Math.min(spare.area, 6) / 12;
        if (!best || score > best.score) best = { f, bath, spare, score };
      }
    }
    if (!best) continue;
    const { f, bath, spare } = best;
    f.shared.splice(f.shared.indexOf(bath), 1);
    f.count--; target.count++;
    bath.name = 'closet'; spare.name = 'bath';
    P.wets.set(f.k, (P.wets.get(f.k) ?? []).filter(z => z !== bath));
    P.wets.set(target.k, [...(P.wets.get(target.k) ?? []), spare]);
  }
}

// Room counts in the source are estimates for a larger floor or a whole
// building. A flat may have fewer bedrooms after dividing the landing.
// Count the finished bedrooms and guest rooms before fitting the plumbing.
// Keep the hall bath and individual en suites. Use the extra plumbed room
// for laundry first, then a place to work or keep food near the kitchen.
export function serviceRooms(P) {
  for (const h of P.homes) {
    if (h.kind !== 'home') continue;
    if (h.floors.length !== 1) {
      bathFloors(P, h);
      continue;
    }
    if (h.baths < 2 || h.baths <= Math.ceil((h.beds + 1) / 2)) continue;
    const rooms = P.zones.filter(z => z.home === h.id && !z.public);
    const sleepers = rooms.filter(z => z.name === 'bed' || z.name === 'guest').length;
    const baths = rooms.filter(z => z.name === 'bath');
    let extra = baths.length - Math.ceil((sleepers + 1) / 2);
    if (extra < 1) continue;
    const shared = baths.filter(z => {
      const doors = P.doors.filter(d => d.a === z.id || d.b === z.id);
      const d = doors[0], next = d && P.zones[d.a === z.id ? d.b : d.a];
      return !z.step && !z.cellar && doors.length === 1 && d.kind === 'door' &&
        next?.home === h.id && /^(hall|living|studio)$/.test(next.name);
    });
    // Leave the most usable common bath. Keep its approach and avoid
    // taking a second bathroom if it is reached only from a bedroom.
    const width = z => Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]);
    const score = z => Math.min(width(z), 2000) + Math.min(z.area, 5) * 100 - (z.wins.length ? 60 : 0);
    shared.sort((a, b) => score(b) - score(a));
    const main = shared.shift();
    if (!main || width(main) < 1250 || main.area < 3.3) continue;
    const food = rooms.find(q => q.name === 'kitchen' || q.cook);
    const close = z => food && Math.hypot(
      Math.max(0, food.b[0] - z.b[2], z.b[0] - food.b[2]),
      Math.max(0, food.b[1] - z.b[3], z.b[1] - food.b[3])) < 3600;
    const has = name => rooms.some(q => q.name === name);
    for (const z of shared) {
      if (extra < 1) break;
      if (width(z) < 1250 || z.area < 2.6) continue;
      if (!has('laundry') && !z.wins.length) z.name = 'laundry';
      else if (z.wins.length && z.area >= 3 && !has('study')) z.name = 'study';
      else if (z.wins.length && !has('nook')) z.name = 'nook';
      else if (!has('pantry') && close(z)) z.name = 'pantry';
      else if (!has('study') && z.area >= 4 && width(z) >= (has('store') ? 1500 : 1600)) z.name = 'study';
      else z.name = has('store') && !has('closet') ? 'closet' : 'store';
      if (z.name !== 'laundry') P.wets.set(z.k, (P.wets.get(z.k) ?? []).filter(q => q !== z));
      h.baths--;
      extra--;
    }
  }
}

// A bath with enough nominal floor area may only have a narrow strip
// at the door. Keep the hall and any neighbouring home out of the fit.
export function roomForBaths(P, reshape, fitsFrame) {
  const easy = z => z && !z.step && !z.stairway && !z.cellar && !z.public;
  const single = z => {
    const doors = P.doors.filter(d => d.a === z.id || d.b === z.id);
    return doors.length === 1 && doors[0].kind === 'door' ? doors[0] : null;
  };
  for (const bath of P.zones) {
    if (bath.name !== 'bath' || !easy(bath) || bath.area > 4 || P.homes[bath.home]?.kind !== 'home') continue;
    const d = single(bath);
    if (!d) continue;
    const other = P.zones[d.a === bath.id ? d.b : d.a];
    if (!easy(other) || other.home !== bath.home || other.k !== bath.k) continue;
    const [x, y, X, Y] = bath.b, w = X - x, depth = Y - y;
    const room = name => P.zones.find(r => r.home === bath.home && r.k === bath.k && r.name === name && easy(r));
    const take = (q, strip, keep) => {
      const add = within(q.loops, strip), left = minus(q.loops, strip);
      if (area(left) < keep || area(add) < .08) return;
      // Keep both jambs of each window with its room.
      if (q.wins.some(t => [-1, 1].some(sign => {
        const a = sign * (t.w * 500 - 10), [u, v] = t.n;
        return !holds(left, t.at[0] - u * 180 + v * a, t.at[1] - v * 180 - u * a);
      }))) return;
      if (P.doors.some(t => t !== d && (t.a === q.id || t.b === q.id) &&
          Math.max(t.p[0], t.q[0]) >= strip[0] - 80 && Math.min(t.p[0], t.q[0]) <= strip[2] + 80 &&
          Math.max(t.p[1], t.q[1]) >= strip[1] - 80 && Math.min(t.p[1], t.q[1]) <= strip[3] + 80)) return;
      if (reshape(P, [[bath, join([bath.loops, add])], [q, left]], () => {
        const k = d.p[0] === d.q[0] ? 0 : 1;
        return d.p[k] === d.q[k] && fitsFrame(P, bath, other, k, d.p[k],
          Math.min(d.p[1 - k], d.q[1 - k]), d.w);
      })) return true;
    };

    // A studio kitchen runs down the long side of the room. Add depth
    // behind the shower without narrowing the aisle beside the bed.
    if (other.name === 'studio' && other.cook && !bath.wins.length && w >= 1400 && w < 1540 &&
        depth >= 1820 && depth < 2030 && other.b[3] === Y && d.p[0] === X && d.q[0] === X &&
        other.area >= 15 && other.area <= 19 && Math.abs(w * depth / 1e6 - bath.area) < .002) {
      const strip = [x, Y - 2050, X, y];
      if (overlap(other.loops, strip) >= w * (2050 - depth) / 1e6 - .002 && take(other, strip, 15))
        d.aisle = true;
      continue;
    }

    // A partition can cut a full-width window in two at the top of a
    // stair. Put the entire window on the wet side of the new wall.
    if (other.name === 'study' && d.a === other.id && !bath.wins.length && w <= 1120 && depth >= 1900 && depth <= 2200 &&
        x === other.b[0] && Y === other.b[3] && other.b[2] - x >= 2400 && other.b[2] - x < 2900) {
      const cut = Y - 1650, end = other.b[2], band = [x, cut, end, Y];
      const glass = other.wins.filter(t => t.n[1] > .999 && Math.abs(t.at[1] - Y) < 10);
      if (glass.length !== 1 || Math.abs(glass[0].at[0] - X) > glass[0].w * 500 ||
          other.wins.some(t => Math.abs(t.n[0]) > .99 && t.at[1] + t.w * 500 > cut - 100)) continue;
      const all = join([bath.loops, other.loops]), left = minus(all, band);
      if (area(left) < 7 || overlap(all, band) < (end - x) * .00165 - .002) continue;
      const start = x + 1100, wins = other.wins;
      other.wins = wins.filter(t => t !== glass[0]);
      bath.wins = glass;
      if (!reshape(P, [[bath, within(all, band)], [other, left]],
        () => fitsFrame(P, bath, other, 1, cut, start, d.w))) {
        other.wins = wins; bath.wins = [];
        continue;
      }
      const light = glass[0].w;
      other.lit -= light; other.rear -= light; bath.lit += light; bath.rear += light;
      d.p = [start, cut]; d.q = [start + d.w, cut]; d.aisle = true;
      continue;
    }

    if (other.name !== 'hall') continue;
    // The return along a light well is only as deep as the sill. Make
    // the lower leg wide enough to turn into the bath, preserving the
    // bedroom window and the door at the opposite end of the room.
    if (bath.wins.length && w > 4000 && depth > 2500 && bath.area < w * depth / 4e6 && d.p[0] === X && d.q[0] === X) {
      const bed = room('bed'), strip = [X - 1770, Y - 250, X, Y + 1500];
      if (bed && bed.b[2] === X && bed.b[1] >= Y - 250 && bed.b[1] <= Y && bed.area > 22 &&
          bed.wins.every(t => t.at[0] + t.w * 500 <= strip[0] - 100) &&
          overlap(bed.loops, strip) >= 2.64) take(bed, strip, 19);
      continue;
    }

    // At an angled street front the low end of the wedge is too thin
    // for a shower. Use the square corner at the deep end instead.
    if (depth < 1500 && w > 3200 && bath.wins.some(t => Math.abs(t.n[0] * t.n[1]) > .1) &&
        d.p[1] === Y && d.q[1] === Y) {
      const live = room('living'), strip = [X, y - 60, X + 1060, Y];
      if (live && live.b[0] === X && Math.abs(live.b[1] - y) < 50 &&
          overlap(live.loops, strip) >= 1.44 && live.wins.every(t => t.at[0] - t.w * 500 > strip[2] + 100))
        take(live, strip, 16);
      continue;
    }

    // Two L-shaped rooms on a private hall. The wider one can hold
    // a shower. Keep the former plumbing for a separate laundry.
    if (bath.area < 3.1 && bath.loops[0].length >= 8 && !bath.wins.length &&
        w >= 1600 && depth >= 2000 && d.p[0] === x && d.q[0] === x && !room('laundry')) {
      const nook = room('nook'), gate = nook && single(nook);
      if (!gate || nook.wins.length || nook.area < 5 || nook.area > 6.5 || nook.b[0] !== x || nook.b[3] !== y ||
          gate.a !== nook.id || gate.b !== other.id || gate.p[0] !== x) continue;
      // A half-metre tail will take a toilet on paper but leaves no
      // shoulder room. Open the return to the hall and keep the three
      // fittings together in the wide part, with both leaves inside.
      const corner = nook.loops[0].find(([u, v]) => u > x && u - x < 900 && y - v > 1200);
      if (!corner || corner[1] - nook.b[1] < 1740 || d.a !== bath.id) continue;
      const tail = [x, corner[1], corner[0], y];
      const hall = join([other.loops, within(nook.loops, tail)]);
      const wide = minus(nook.loops, tail);
      const wetDoor = nook.b[1] + 360, washDoor = y + 145;
      if (area(wide) < 3.7 || !reshape(P, [[nook, wide], [other, hall]], () =>
        fitsFrame(P, nook, other, 0, x, wetDoor, 860) &&
        fitsFrame(P, bath, other, 0, x, washDoor, 900))) continue;
      gate.w = 860; gate.p = [x, wetDoor]; gate.q = [x, wetDoor + gate.w]; gate.aisle = true;
      d.w = 900; d.p = [x, washDoor]; d.q = [x, washDoor + d.w]; d.aisle = true;
      nook.name = 'bath';
      bath.name = 'laundry';
      const wet = P.wets.get(bath.k) ?? [];
      if (!wet.includes(nook)) wet.push(nook);
      P.wets.set(bath.k, wet);
    }
  }
}
