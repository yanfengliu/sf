// Run from the project root under the CPU queue.
// With a separate private flight, keep both doors onto the public stair.
// If the final flight serves just one home, check its divided landing.
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { spotOf } from '../../../src/world/interiors/sights.js';
import { place } from '../../../src/world/interiors/cell.js';
import { Ways, ways, BODY, TALL } from '../../../src/world/interiors/ways.js';
import { holds } from '../../../src/world/interiors/shape.js';

const rows = records(), known = facts();
const extend = (p, q) => {
  const x = p[0] - q[0], z = p[2] - q[2], m = 440 / Math.hypot(x, z);
  return [(p[0] + m*x)/1000, (p[2] + m*z)/1000, p[1]];
};

// Staying on this level, walk from the private stair through the furnished
// rooms. Sills have room -1. Every accepted edge works in both directions.
function level(w, zones, id, [x, z, y], entry, seen, radius = BODY, step = .16) {
  const ok = f => f && Math.abs(f.y - y) < .05 && (f.room < 0 || zones[f.room].home === id);
  const edge = (a, b, u, v) => {
    const f = w.walk(a, b, y, u, v, radius);
    return ok(f) && Math.hypot(f.x - u, f.z - v) < .004;
  };
  const todo = [[0,0]], tried = new Set([0]);
  let front = false;
  for (const [i,j] of todo) {
    const a = x + i*step, b = z + j*step, f = w.floor(a,b,y);
    if (!ok(f)) continue;
    seen.add(f.room);
    if (f.room === entry.a && Math.hypot(a-entry.at[0], b-entry.at[1]) < .65) front = true;
    for (const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const l = i+di, m = j+dj, key = l*1024+m, u = x+l*step, v = z+m*step;
      if (tried.has(key)) continue;
      if (!ok(w.free(u,v,y,radius))) { tried.add(key); continue; }
      if (edge(a,b,u,v) && edge(u,v,a,b)) { tried.add(key); todo.push([l,m]); }
    }
  }
  assert(front, 'no walk between the apartment entrance and private stair');
}

function stairWalk(w, zones, id, p, foot, head, label, radius) {
  const path = [foot,...p.map(([x,y,z]) => [x/1000,z/1000,y]),head];
  for (const line of [path,[...path].reverse()]) {
    let [x,z,y] = line[0];
    for (const [a,b,h] of line.slice(1)) {
      const trail = [], q = w.walk(x,z,y,a,b,radius,trail);
      assert(Math.hypot(q.x-a,q.z-b) < .04 && Math.abs(q.y-h) < .14, label+' blocked stair');
      for (const [,,floor,room,over] of trail) assert((room < 0 || zones[room].home === id) && over-floor >= TALL, label);
      x = q.x; z = q.z; y = q.y;
    }
  }
}

// A high street stoop used to split the two public landings. Walk
// from both street doors to each home without entering the other one.
{
  const i = 1013, L = layout(rows[i], openings(rows[i]), known[i]), w = new Ways(ways(L));
  const { zones, homes, lack, stairs } = L.P;
  assert.deepEqual(lack, []);
  assert.deepEqual(homes.map(h => h.floors), [[0], [1]]);
  assert.equal(w.gates.length, 2);
  assert.equal(stairs.filter(s => s.owner < 0).length, 2);
  const garage = zones.find(z => z.use === 'garage');
  const doors = homes.map(h => w.doors.find(d => d.kind === 'front' && zones[d.a].home === h.id));
  const car = w.doors.find(d => d.a === garage.id || d.b === garage.id);
  for (const g of w.gates) {
    const at = t => g.at.map((v, j) => v + g.n[j] * t);
    const start = w.walk(...at(-.3), g.y, ...at(.35));
    assert(Math.hypot(start.x - at(.35)[0], start.z - at(.35)[1]) < .11);
    for (const d of [...doors, car]) {
      const target = d === car ? garage : zones[d.a];
      const pass = [.42, .28, .54].some(t => {
        const end = d.at.map((v, j) => v + d.n[j] * (target.id === d.a ? t : -t - d.deep));
        if (w.free(...end, d.y)?.room !== target.id) return false;
        const path = w.route(start.x, start.z, start.y, ...end, d.y, BODY, { n: 24000 });
        if (!path) return false;
        let p = start;
        for (const [x, z] of path.slice(1)) {
          const trail = [];
          p = w.walk(p.x, p.z, p.y, x, z, BODY, trail);
          if (Math.hypot(p.x - x, p.z - z) > .05) return false;
          for (const [,,y,id,top] of trail) {
            const r = zones[id];
            if (top - y < TALL || r && r !== target && (r.home >= 0 || r.use === 'garage')) return false;
          }
        }
        return w.floor(p.x, p.z, p.y)?.room === target.id;
      });
      assert(pass, 'blocked public route to room ' + target.id);
    }
  }
  console.log('Both street entrances lead to both apartments and the garage.');
}

for (const [i,id,k,n] of [[0,2,2,3],[1896,1,2,2],[1133,3,3,4]]) {
  const L = layout(rows[i], openings(rows[i]), known[i]), w = new Ways(ways(L));
  const { homes, stairs, doors, zones, lack } = L.P, label = 'H'+i+'.'+id;
  assert.deepEqual(lack, [], label);
  assert.equal(homes.length, n, label);
  assert.deepEqual(homes[id].floors, [k,k+1], label);
  const flight = owner => stairs.find(s => s.from === k && s.to === k+1 && s.owner === owner);
  const shared = flight(-1), own = flight(id);
  assert(shared && own, label);
  const p = own.path, foot = extend(p[0],p[1]), head = extend(p.at(-1),p.at(-2)), seen = new Set();
  for (const [landing, start] of [[shared.a,foot],[shared.b,head]]) {
    assert(zones[landing].public && zones[landing].home < 0, label);
    const d = w.doors.find(d => d.kind === 'front' && d.b === landing && zones[d.a].home === id);
    assert(d && d.w > 2*BODY && doors[d.id].fit?.leaf, label+' missed a fitted entrance');
    level(w,zones,id,start,d,seen);
  }
  for (const z of zones) if (z.home === id && !z.public && !/^(void|well|stair|lift|loft)$/.test(z.use))
    assert(seen.has(z.id), label+' cannot reach '+z.name+' '+z.id+' privately');
  stairWalk(w, zones, id, p, foot, head, label, BODY);
  console.log(label, 'private stair, both public entrances and furnished rooms pass');
}

// Only the top apartment uses this last switchback. Stand on both
// halves of the divided landing and verify the new partition.
for (const [i, id, count, people, sleeping] of [
  [4, 1, 3, 5, [19, 20, 24, 26]], [1238, 1, 2, 3, [24, 42, 43, 44, 47]],
  [1347, 2, 4, 2, [43, 54]], [1582, 1, 3, 1, [14, 24]]
]) {
  const L = layout(rows[i], openings(rows[i]), known[i]), w = new Ways(ways(L));
  const { homes, stairs, zones, doors, lack, tastes } = L.P, label = 'H'+i+'.'+id;
  assert.deepEqual(lack, [], label);
  assert.equal(homes.length, count, label);
  assert.equal(tastes[id].people, people, label);
  const [base, top] = homes[id].floors;
  const shared = stairs.find(s => s.to === base && s.owner < 0);
  const own = stairs.find(s => s.from === base && s.to === top && s.owner === id);
  assert(shared && own && own.a !== shared.b, label);
  assert(zones[shared.b].public && zones[shared.b].home < 0, label);
  assert([own.a, own.b].every(n => !zones[n].public && zones[n].home === id), label);
  const entries = w.doors.filter(d => d.kind === 'front' && zones[d.a].home === id);
  assert.equal(entries.length, 1, label);
  const [front] = entries, upper = w.doors.find(d => d.kind === 'wide' && d.b === own.b);
  assert(front.b === shared.b && doors[front.id].fit?.leaf && upper, label);
  const p = own.path, foot = extend(p[0], p[1]), head = extend(p.at(-1), p.at(-2)), seen = new Set();
  const street = extend(shared.path.at(-1), shared.path.at(-2));
  for (const [a,b] of [[street,foot], [foot,street]]) {
    const stop = w.walk(...a, b[0], b[1], .24);
    assert(Math.hypot(stop.x - b[0], stop.z - b[1]) > .4 && w.floor(...a).room === stop.room, label + ' crossed partition');
  }
  const end = front.at.map((v,j) => v + front.n[j] * .45), enter = w.walk(...street, ...end, .24);
  assert(enter.room === front.a, label + ' blocked entrance');
  assert.equal(zones[spotOf(L, { home: homes[id].nth }, place, w).room].home, id, label + ' moved resident');
  assert.equal(w.walk(enter.x, enter.z, enter.y, street[0], street[1], .24).room, shared.b, label + ' blocked exit');
  // The shortest way from the public stair to the private flight
  // still has to pass through the apartment's own entrance hall.
  const path = w.route(...street, ...foot, .24, { n: 12000 }), trail = [];
  assert(path, label);
  let walker = { x: street[0], z: street[1], y: street[2] };
  for (const [x, z] of path.slice(1)) walker = w.walk(walker.x, walker.z, walker.y, x, z, .24, trail);
  assert(Math.hypot(walker.x - foot[0], walker.z - foot[1]) < .05 && trail.some(t => t[3] === front.a), label + ' bypass');
  level(w, zones, id, foot, front, seen, .24, .095);
  level(w, zones, id, head, upper, seen, .24, .095);
  for (const z of zones) if (z.home === id && !z.public && !/^(void|well|stair|lift|loft)$/.test(z.use))
    assert(seen.has(z.id), label+' cannot reach '+z.name+' '+z.id+' privately');
  const beds = L.F.uses.filter(u => u.unit === id && u.kind === 'sleep');
  assert.deepEqual(beds.map(u => u.room), sleeping, label);
  assert(beds.reduce((n,u) => n+u.places,0) >= people, label);
  assert(beds.some(u => zones[u.room].k === top), label);
  if (i === 1582) {
    assert.equal(zones[23].name, 'hall');
    assert(zones[23].area < 3 && beds.some(u => u.room === 24));
  }
  stairWalk(w, zones, id, p, foot, head, label, .24);
  console.log(label, 'private landing and stair, original front door and both floors pass');
}

// A stepped return once left a 475 mm neck between an open stair
// and the bedrooms. Follow the real doors, landings and use points.
{
  const i = 1812, L = layout(rows[i], openings(rows[i]), known[i]), w = new Ways(ways(L));
  const { homes, stairs, zones, doors, lack, tastes, levels } = L.P;
  assert.deepEqual(lack, []);
  assert.deepEqual(homes.map(h => h.floors), [[-1, 0, 1]]);
  assert.equal(tastes[0].people, 3);
  assert.deepEqual(stairs.map(s => [s.owner, s.from, s.to]), [[0, -1, 0], [0, 0, 1]]);
  assert.deepEqual(levels.map(l => l.wins.length), [6, 9, 3]);
  for (const l of levels) for (const window of l.wins) {
    const z = zones.find(q => q.k === l.k && q.wins.includes(window));
    assert(z && z.use !== 'stair', 'lost a window');
    const [x, y] = window.at, [u, v] = window.n;
    for (const t of [-1, 1]) {
      const r = t * (window.w * 500 - 10);
      assert(holds(z.loops, x - u * 180 + v * r, y - v * 180 - u * r), 'partition through a window');
    }
  }
  const gate = w.gates[0], origin = gate.at.map((v, j) => v + gate.n[j] * .5);
  assert.equal(w.gates.length, 1);
  const starts = new Map([[0, origin]]);
  function walk(start, end, y, id, label) {
    assert.equal(w.free(...end, y, .24)?.room, id, label);
    for (const [a, b] of [[start, end], [end, start]]) {
      const path = w.route(...a, y, ...b, y, .24, { n: 26000 }) ??
        w.trace(.05, ...a, y, ...b, y, .24, { n: 50000 });
      assert(path, label);
      const trail = [];
      let q = { x: a[0], z: a[1], y };
      for (const [x, z] of path.slice(1)) {
        q = w.walk(q.x, q.z, q.y, x, z, .24, trail);
        assert(Math.hypot(q.x - x, q.z - z) < .04, label + ' corner');
      }
      for (const [,, floor, room, over] of trail) {
        const z = zones[room];
        assert(over - floor >= TALL && (!z || z.home === 0 && (room === id || !/^(bed|bath|laundry)$/.test(z.name))), label);
      }
    }
  }
  for (const s of stairs) {
    const p = s.path, foot = extend(p[0], p[1]), head = extend(p.at(-1), p.at(-2));
    stairWalk(w, zones, 0, p, foot, head, 'stepped wing', .24);
    const up = s.from === 0;
    walk(origin, (up ? foot : head).slice(0, 2), gate.y, gate.room, 'street to stair');
    starts.set(up ? s.to : s.from, (up ? head : foot).slice(0, 2));
  }
  const beds = L.F.uses.filter(u => u.kind === 'sleep');
  assert.equal(beds.length, 3);
  assert.equal(beds.reduce((n, u) => n + u.places, 0), 6);
  assert(beds.some(u => zones[u.room].k === 1));
  assert(L.F.pieces.some(p => p.kind === 'washer' && p.h > 1400 && p.back));
  assert(doors.some(d => zones[d.a].name === 'laundry' && d.w >= 860 && d.fit?.into === d.a));
  assert(doors.some(d => d.kind === 'wide' && zones[d.a].name === 'kitchen' && zones[d.b]?.name === 'hall'));
  const points = beds.slice();
  for (const name of ['tub', 'toilet', 'vanity', 'washer', 'sink', 'range']) {
    const u = L.F.uses.find(q => !q.on && q.piece === name);
    assert(u, name);
    points.push(u);
  }
  const fridge = L.F.pieces.find(p => p.kind === 'fridge');
  points.push({ room: fridge.room, piece: 'fridge', at: fridge.at.map((v, j) => v + fridge.n[j] * (fridge.d / 2 + 320)) });
  for (const u of points) {
    const z = zones[u.room];
    walk(starts.get(z.k), u.at.map(v => v / 1000), z.y, z.id, 'H1812 ' + u.piece + ' ' + u.room);
  }
  console.log('Stepped wing, windows, both flights, three furnished bedrooms, bath, laundry and kitchen pass.');
}
