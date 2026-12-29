// Run from the project root under the CPU queue.
// The two doors to the public stair must remain. The household must also
// be able to get upstairs and back with both of those doors shut.
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways, BODY, TALL } from '../../../src/world/interiors/ways.js';

const rows = records(), known = facts();
const extend = (p, q) => {
  const x = p[0] - q[0], z = p[2] - q[2], m = 440 / Math.hypot(x, z);
  return [(p[0] + m*x)/1000, (p[2] + m*z)/1000, p[1]];
};

// Staying on this level, walk from the private stair through the furnished
// rooms. Sills have room -1. Every accepted edge works in both directions.
function level(w, zones, id, [x, z, y], entry, seen) {
  const ok = f => f && Math.abs(f.y - y) < .05 && (f.room < 0 || zones[f.room].home === id);
  const edge = (a, b, u, v) => {
    const f = w.walk(a, b, y, u, v);
    return ok(f) && Math.hypot(f.x - u, f.z - v) < .004;
  };
  const todo = [[0,0]], tried = new Set([0]);
  let front = false;
  for (const [i,j] of todo) {
    const a = x + i*.16, b = z + j*.16, f = w.floor(a,b,y);
    if (!ok(f)) continue;
    seen.add(f.room);
    if (f.room === entry.a && Math.hypot(a-entry.at[0], b-entry.at[1]) < .65) front = true;
    for (const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const l = i+di, m = j+dj, key = l*1024+m, u = x+l*.16, v = z+m*.16;
      if (tried.has(key)) continue;
      if (!ok(w.free(u,v,y))) { tried.add(key); continue; }
      if (edge(a,b,u,v) && edge(u,v,a,b)) { tried.add(key); todo.push([l,m]); }
    }
  }
  assert(front, 'no walk between the apartment entrance and private stair');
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
  const path = [foot,...p.map(([x,y,z]) => [x/1000,z/1000,y]),head];
  for (const line of [path,[...path].reverse()]) {
    let [x,z,y] = line[0];
    for (const [a,b,h] of line.slice(1)) {
      const trail = [], q = w.walk(x,z,y,a,b,BODY,trail);
      assert(Math.hypot(q.x-a,q.z-b) < .04 && Math.abs(q.y-h) < .14, label+' blocked stair');
      for (const [,,floor,room,over] of trail) assert((room < 0 || zones[room].home === id) && over-floor >= TALL, label);
      x = q.x; z = q.z; y = q.y;
    }
  }
  console.log(label, 'private stair, both public entrances and furnished rooms pass');
}
