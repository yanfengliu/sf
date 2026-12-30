// node tools/bake/interiors/check-doorways.mjs
// --districts checks both sides of a private front door at a shared stair.
// CITY=521:318 also exercises the studio that wraps around its bathroom.
// Walk from a shared corridor through an apartment into the adjacent
// bathroom and back, with the doors initially at rest or fully open.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { Shoulder } from '../../../src/app/shoulder.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { TALL, Ways, ways } from '../../../src/world/interiors/ways.js';
import { Walker } from '../../../src/world/interiors/enter.js';
import { Hinges, hinges } from '../../../src/world/interiors/hinges.js';
import { cell } from '../../../src/world/interiors/cell.js';

const body = .24, report = { pairs: 0, seams: 0, walks: 0, samples: 0, min: Infinity, lens: Infinity, tilt: 0, edge: 0, crown: 0 };
// Door marks repeat. Match only vertices in the leaf's own space, just
// like hung() in the shader. Keep separate bounds in the as-drawn axes
// for panels, folding returns and hardware at either end.
function bounds(rooms) {
  const parts = new Map();
  for (const { position: p, aN, aCol, hung } of rooms.values()) for (const q of hung) {
    const w = Math.hypot(q.vx, q.vz), u = q.vx / w, v = q.vz / w;
    for (let j = 0; j < p.length / 3; j++) {
      if (-aN[j * 4 + 3] !== q.mark) continue;
      const x = p[j * 3] - q.x, y = p[j * 3 + 1] - q.y0, z = p[j * 3 + 2] - q.z;
      const a = x * u + z * v, b = z * u - x * v;
      if (y < .009 || y > 1.81 || a <= -.2 || a >= w + .2 || Math.abs(b) >= .4) continue;
      // Keep a solid slab continuous across its centre. Only the
      // return on a folding door rotates about a second hinge.
      const key = [q.door, q.mark, q.fold && a > w / 2, aCol[j * 4 + 3]].join('/');
      if (!parts.has(key)) parts.set(key, { q, u, v, tail: q.fold && a > w / 2, l: 10, r: -10, b: 10, t: -10 });
      const k = parts.get(key);
      k.l = Math.min(k.l, a); k.r = Math.max(k.r, a);
      k.b = Math.min(k.b, b); k.t = Math.max(k.t, b);
    }
  }
  return [...parts.values()];
}
function clearance(p, parts, tag, feet) {
  const U = hinges.uHung.value;
  for (const { q, u, v, tail, l, r, b, t } of parts) {
    // A landing can be directly above a door on the storey below.
    if (q.y1 <= feet || q.y0 >= feet + TALL) continue;
    let a = 0;
    for (let i = 0; i < hinges.uHungs.value * 12; i += 12) {
      if (U[i + 8] === q.mark && Math.hypot(U[i] - q.x, U[i + 1] - q.z) < .012 && Math.abs(U[i + 6] - q.y0) < .03) { a = U[i + 2]; break; }
    }
    let x = p.x - q.x, z = p.z - q.z;
    if (tail) { x += q.vz * Math.sin(a); z -= q.vx * Math.sin(a); a = -a; }
    const c = u * Math.cos(a) - v * Math.sin(a), s = u * Math.sin(a) + v * Math.cos(a);
    const A = x * c + z * s, B = z * c - x * s;
    const gap = Math.hypot(Math.max(l - A, A - r, 0), Math.max(b - B, B - t, 0));
    report.min = Math.min(report.min, gap);
    if (gap < body) assert.fail(tag + ' hit ' + q.door + ' at ' + gap);
  }
  report.samples++;
}

// The dark line closing a pair of doors must leave with the panels.
// Test the rendered triangles. A strip with corners only at the sill
// and lintel falls outside the height range used for handle clearance.
function seams({ position: p, aN, index, hung }, tag) {
  for (const q of hung) {
    const r = hung.find(o => o.door === q.door && o.mark > q.mark);
    if (!r || q.fold || q.rest || r.rest) continue;
    const x = (q.x + r.x) / 2, z = (q.z + r.z) / 2;
    report.seams++;
    for (let j = 0; j < index.length; j += 3) {
      const i = index[j];
      if (aN[i * 4 + 3] < 0 || Math.abs(p[i * 3] - x) > .06 || Math.abs(p[i * 3 + 2] - z) > .06) continue;
      const a = p[i * 3 + 1], b = p[index[j + 1] * 3 + 1], c = p[index[j + 2] * 3 + 1];
      if (Math.min(a, b, c) < q.y0 + .03 && Math.max(a, b, c) > q.y1 - .03) {
        assert.fail(tag + ' fixed centre strip on door ' + q.door);
      }
    }
  }
}

// Turn to face the next point in the walk. Test the actual lens
// position against both halves of folding doors as well as hinges.
function shoulderView(it, h, dt, tag, flights) {
  const arm = new Shoulder(), camera = new PerspectiveCamera(58);
  const sf = { inside: it, engine: { camera }, dress: { people: { draw: { visitor: {} } } } };
  const c = { sf, pitch: -.28, yaw: 0 };
  arm.start(c);
  arm.driver = { move() {} };
  let previous, oldX, oldY, oldZ;
  const p = camera.position, chest = new Vector3();
  function check(q, x, z, ex, ez) {
    const u = ex - x, v = ez - z;
    const t = Math.max(0, Math.min(1, ((p.x - x) * u + (p.z - z) * v) / (u * u + v * v)));
    const gap = Math.hypot(p.x - x - t * u, p.z - z - t * v, Math.max(0, q.y0 - p.y, p.y - q.y1));
    if (!(gap >= .14 - 1e-6)) assert.fail(tag + ' camera touched ' + q.door + ' at ' + gap);
    report.lens = Math.min(report.lens, gap);
  }
  return (eye, X, Z) => {
    const [x, z] = h.ways.toWorld(X, Z);
    // The walker can land exactly on a waypoint. Keep looking ahead
    // instead of snapping towards world north for that single frame.
    const yaw = Math.hypot(eye.x - x, eye.z - z) < 1e-6 ? c.yaw : Math.atan2(eye.x - x, eye.z - z);
    const turn = yaw - c.yaw;
    c.yaw = previous === undefined ? yaw : c.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-7 * dt));
    c.cam.position.copy(eye);
    arm.place(c, dt);
    // A camera can clear the panels but look above the player's shoulders.
    // Project the same point used in the keyboard and mouse test.
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    chest.set(eye.x, h.y + it.walker.feet + 1.36, eye.z).project(camera);
    const edge = Math.max(Math.abs(chest.x), Math.abs(chest.y));
    assert(edge < .94 && Math.abs(chest.z) < 1, tag + ' player left the frame at ' + edge);
    report.edge = Math.max(report.edge, edge);
    chest.set(eye.x, h.y + it.walker.feet + 1.79, eye.z).project(camera);
    assert(Math.abs(chest.y) < .94, tag + ' camera cropped the head');
    report.crown = Math.max(report.crown, Math.abs(chest.y));
    const angle = camera.rotation.x;
    assert(Number.isFinite(angle + camera.fov));
    if (previous !== undefined && dt <= 1 / 60) report.tilt = Math.max(report.tilt, Math.abs(angle - previous));
    if (flights && previous !== undefined && dt <= 1 / 60) {
      assert(Math.abs(p.y - oldY) < .09, tag + ' abrupt rise under the stair');
      assert(Math.hypot(p.x - oldX, p.z - oldZ) < .23, tag + ' sudden arm retraction');
    }
    oldX = p.x; oldY = p.y; oldZ = p.z;
    previous = angle;
    for (const room of h.rooms.values()) if (room.slot >= 0) for (const q of room.hung) {
      const d = it.hinges.moved.get(h.i + ':' + q.door);
      const a = d?.turned[d.list.findIndex(o => o.mark === q.mark)] ?? 0, co = Math.cos(a), si = Math.sin(a);
      const t = q.fold ? .5 : 1, endX = q.x + t * (co * q.vx - si * q.vz), endZ = q.z + t * (si * q.vx + co * q.vz);
      check(q, q.x, q.z, endX, endZ);
      if (q.fold) check(q, endX, endZ, q.x + co * q.vx, q.z + co * q.vz);
    }
  };
}

function test(i, L, front, bath, target = /^(bath|wc)$/, passage, fixture) {
  const W = new Ways(ways(L)), get = id => W.doors.find(d => d.id === id);
  const f = get(front), d = get(bath), entry = f.a;
  const link = passage === undefined ? null : get(passage);
  if (passage !== undefined) assert(['wide', 'double', 'door'].includes(link?.kind) && [link.a, link.b].includes(entry));
  const hall = link ? (link.a === entry ? link.b : link.a) : entry;
  const end = d.a === hall ? d.b : d.a;
  const tag = [i, front, bath].join('/') + (fixture ? ' ' + fixture : '');
  assert(f.kind === 'front' && [d.a, d.b].includes(hall) && target.test(L.P.zones[end].name), tag);
  const rooms = new Map([f.b, ...(link ? [entry] : []), hall, end].map((z, slot) => [z, { ...cell(L, z, 0), live: true, slot }]));
  for (const room of rooms.values()) seams(room, tag);
  const parts = bounds(rooms);
  for (const id of [front, bath]) assert(parts.some(o => o.q.door === id), tag + ' missing panel ' + id);
  // Nearby leaves must also move if the approach accidentally triggers them.
  for (const door of W.doors) for (const z of [door.a, door.b]) if (z >= 0 && !rooms.has(z)) rooms.set(z, { live: true, slot: -1 });
  const at = (door, x) => door.at.map((p, j) => p + door.n[j] * (x < 0 ? x - door.deep : x));
  const F = x => at(f, x), B = x => at(d, d.a === hall ? x : -x);
  function landing(goal, room, depths) {
    for (const a of depths) {
      const p = goal(-a), q = goal(-.28);
      const r = W.walk(...q, f.y, ...p, body);
      if (W.free(...p, f.y, body)?.room === room && Math.hypot(r.x - p[0], r.z - p[1]) < .01) return p;
    }
    assert.fail(tag + ' missing landing');
  }
  const start = landing(F, f.b, [1.14, .91, .74, .6, .47, .35]);
  // Follow the use point supplied to residents. A walk that stops
  // inside the door can miss a sink across the last part of the aisle.
  let tail;
  if (fixture) {
    const use = L.F.uses.find(r => r.room === end && r.piece === fixture && !r.on);
    assert(use, tag + ' missing ' + fixture);
    const goal = use.at.map(v => v / 1000);
    assert.equal(W.free(...goal, f.y, body)?.room, end, tag + ' no place to stand at ' + fixture);
    if (fixture === 'bed') {
      const bed = L.F.pieces.find(r => r.room === end && r.kind === fixture);
      const u = use.at[0] - bed.at[0], v = use.at[1] - bed.at[1];
      assert(Math.abs(u * bed.n[0] + v * bed.n[1]) < bed.d / 2 - 200, tag + ' only the foot is clear');
    }
    const path = W.route(...B(-.28), f.y, ...goal, f.y, body, { n: 50000 }) ??
      W.trace(.05, ...B(-.28), f.y, ...goal, f.y, body, { n: 50000 });
    assert(path, tag + ' blocked path to ' + fixture);
    tail = path.slice(1);
    assert(tail.length && Math.hypot(tail.at(-1)[0] - goal[0], tail.at(-1)[1] - goal[1]) < .01, tag + ' missed ' + fixture);
  } else tail = [landing(B, end, [.87, .71, .58, .46, .38, .28])];
  const a = F(.345), b = B(.345);
  const cross = (x, y) => {
    const turn = W.route(...x, f.y, ...y, d.y, body, { n: 50000 }) ??
      W.trace(.1, ...x, f.y, ...y, d.y, body, { n: 50000 });
    assert(turn?.length, tag + ' missing turn');
    return turn.slice(1, -1);
  };
  const route = [start, F(-.27), a], active = [front, bath];
  if (link && link.kind !== 'wide') {
    const s = link.a === entry ? .345 : -.345;
    const inDoor = at(link, s), outDoor = at(link, -s);
    route.push(...cross(a, inDoor), inDoor, outDoor, ...cross(outDoor, b));
    assert(parts.some(o => o.q.door === passage), tag + ' missing passage door');
    active.push(passage);
  } else route.push(...cross(a, b));
  route.push(b, B(-.28), ...tail);
  // Beside a short return a visitor may already be at the door
  // when it starts to open. Test that approach as well as the long one.
  const starts = i === 1896 && front === 24 ? [start, landing(F, f.b, [.38]), landing(F, f.b, [.6])] : [start];
  for (const point of starts) {
    route[0] = point;
    walk(i, L, W, rooms, parts, active, route, f.b, end, f.y, f.y, tag, fixture ? 32 : 14);
  }
}

function walk(i, L, W, rooms, parts, doors, route, from, end, y0, y1, tag, seconds, gate = null) {
  const h = { i, ways: W, y: L.P.r.y, rooms };
  report.pairs++;
  for (const hz of [20, 60, 120, 240]) for (const back of [false, true]) for (const open of [false, true]) {
    const path = route.slice();
    if (back) path.reverse();
    const it = { open: true, houses: new Map([[i, h]]), light: { share() {} } };
    const H = it.hinges = new Hinges(it), w = new Walker({ inside: it, groundAt: () => h.y + y0 }, it), dt = 1 / hz;
    // Exterior doors are drawn by the street scene. Hold that one
    // open while walking both directions through the interior doors.
    if (gate) H.front = (house, door) => house === i && door === gate.door ? { open: 1 } : undefined;
    const [x, z] = path.shift(), p = new Vector3();
    w.enter(h, x, z, back ? y1 : y0); w.room = back ? end : from;
    it.walker = w;
    const view = shoulderView(it, h, dt, tag, gate && L.P.stairs.length > 1);
    if (open) for (const k of doors) assert(H.turn(i, k, 1, true));
    for (let j = 0; path.length && j < hz * seconds; j++) {
      H.update(dt);
      const last = w.feet;
      const [X, Z] = path[0], u = X - w.x, v = Z - w.z;
      const take = Math.min(1 / .78, dt * 1.6 / Math.hypot(u, v));
      [p.x, p.z] = W.toWorld(w.x + u * take, w.z + v * take);
      p.y = h.y + w.feet + 1.68;
      w.on = true; w.dt = dt; w.push(p, body, dt); w.after({ cam: { position: p } }, dt);
      if (districts && w.room >= 0 && w.room !== from) {
        const here = L.P.zones[w.room], target = L.P.zones[end];
        assert.equal(here.home, target.home, tag + ' crossed into a neighbour');
        if (w.room !== end && /^(bed|guest)$/.test(target.name))
          assert(!/^(bed|guest)$/.test(here.name), tag + ' through another bedroom');
      }
      if (gate) assert(Math.abs(last - w.feet) < .2, tag + ' jumped across the stair');
      clearance(p, parts, tag, h.y + w.feet);
      view(p, X, Z);
      if (Math.hypot(X - w.x, Z - w.z) < .018) path.shift();
    }
    assert(!path.length && w.room === (back ? from : end), tag + ' stopped short at ' + hz);
    report.walks++;
  }
}

// A studio and a garage share a single storey on a slope. Start
// on the inside step at street height and climb to the raised floor.
function studio(i, L) {
  const { P, F } = L, W = new Ways(ways(L)), gate = W.gates[0];
  const rooms = new Map(P.zones.map((z, slot) => [z.id, { ...cell(L, z.id, 0), live: true, slot }]));
  const parts = bounds(rooms), doors = W.doors.filter(d => d.b >= 0).map(d => d.id);
  assert.equal(doors.length, 2);
  for (const id of doors) assert(parts.some(p => p.q.door === id), 'missing door ' + id);
  const start = gate.at.map((x, j) => x + gate.n[j] * .28);
  for (const name of ['toilet', 'washer']) {
    const u = F.uses.find(q => q.piece === name);
    assert(u);
    const y = P.zones[u.room].y, goal = u.at.map(v => v / 1000);
    assert(y > gate.y + .25);
    const path = W.route(...start, gate.y, ...goal, y, body, { n: 25000 });
    assert(path);
    walk(i, L, W, rooms, parts, doors, path, gate.room, u.room, gate.y, y, i + ' ' + name, 18, gate);
  }
}
// A held-open leaf is solid even at the longest running step. Isolate
// its two faces from walls, door activation and the apartment layout.
function faces() {
  const frame = [25, -13, .8, .6, -.6, .8];
  const ways = { frame, walk: (a, b, h, x, z) => ({ x, z, y: h }) };
  const moved = new Map(), w = new Walker({}, { hinges: { moved } });
  const q = { x: frame[0], z: frame[1], y0: 0, y1: 2, vx: .64, vz: .48, door: 2, mark: 4 };
  const rooms = new Map([[1, { hung: [q], slot: 0 }]]);
  w.h = { i: 8, y: 0, ways, rooms };
  w.feet = 0;
  for (const sense of [-1, 1]) for (const profile of [1, 2, 3]) {
    Object.assign(q, { sense, profile });
    moved.set('8:2', { turned: [sense * Math.PI / 2], list: [q] });
    for (const side of [-1, 1]) {
      const t = profile === 1 ? .015 : .04;
      w.x = side * .245 + (side > 0 ? t : 0); w.z = sense * .38;
      const stop = w.panels({ x: w.x - side * .4368, z: w.z, y: 0 });
      assert(stop.x * side >= body + (side > 0 ? t : 0), 'ran through a door');
      assert(Math.abs(stop.z - w.z) < 1e-7);
    }
  }
}
faces();

// Follow the actual treads in both directions. A clear centre line
// alone misses the corner of a hall that projects into a landing.
function flights(P, W) {
  const extend = (p, q) => {
    const x = p[0] - q[0], z = p[2] - q[2], m = 440 / Math.hypot(x, z);
    return [(p[0] + m * x) / 1000, (p[2] + m * z) / 1000, p[1]];
  };
  for (const s of P.stairs) {
    const a = s.path, foot = extend(a[0], a[1]), head = extend(a.at(-1), a.at(-2));
    const path = [foot, ...a.map(([x, y, z]) => [x / 1000, z / 1000, y]), head];
    for (const pad of [0, -.09, .09]) {
      const lane = path.map(([x, z, y], j) => {
        const p = path[j - 1] ?? path[j], q = path[j + 1] ?? path[j];
        const dx = q[0] - p[0], dz = q[1] - p[1], k = pad / Math.hypot(dx, dz);
        return [x + dz * k, z - dx * k, y];
      });
      for (const line of [lane, lane.slice().reverse()]) {
        let [x, z, y] = line[0];
        for (const [tx, tz, ty] of line.slice(1)) {
          const trail = [], q = W.walk(x, z, y, tx, tz, body, trail);
          for (const [, , height, , over] of trail) {
            assert(over - height >= 1.92 && Math.abs(height - y) < .2, 'stair clearance');
            y = height;
          }
          assert(Math.hypot(q.x - tx, q.z - tz) < .04 && Math.abs(q.y - ty) < .14, 'blocked stair ' + s.id);
          x = q.x; z = q.z; y = q.y;
        }
      }
    }
  }
}

// Hold open all panels when the apartment fits in the animation table.
// In larger homes leave only the distant leaves at rest. The same solid
// geometry is tested at every frame and the walker can still turn them.
function alongRoute(W, doors, path, parts) {
  const leaves = new Set(parts.filter(({ q }) => doors.includes(q.door)).map(({ q }) => q.door + ':' + q.mark));
  if (leaves.size <= 24) return doors;
  return doors.filter(id => {
    const d = W.doors.find(q => q.id === id), [x, z] = d.at;
    for (let j = 1; j < path.length; j++) {
      const [a, b, c] = path[j - 1], [u, v, w] = path[j];
      if (Math.max(c, w) + TALL < d.y || Math.min(c, w) > d.y + 2.35) continue;
      const dx = u - a, dz = v - b;
      const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - a - t * dx, z - b - t * dz) <= 1.9 + d.w) return true;
    }
    return false;
  });
}

// Keep both directions of the complete walk, from the common landing to
// the actual fixture. Door and zone indices vary with the winning plan.
function apartment(i, L, unit, kitchenFrom = null) {
  const { P, F } = L, W = new Ways(ways(L));
  const own = z => z?.home === unit && !z.public;
  assert.equal(P.lack.length, 0, i + ' missing access');
  assert.equal(P.homes.filter(h => h.kind === 'home').length, i === 692 ? 15 : i === 15571 ? 19 : 2, i + ' home count');
  const entrances = W.doors.filter(d => d.kind === 'front' && own(P.zones[d.a]));
  const tag = 'c' + i + '/' + unit;
  assert.equal(entrances.length, 1, tag);
  const f = entrances[0];
  assert(P.zones[f.b].public, tag);
  if (i === 101093 && unit === 1) assert.equal(P.zones[f.a].name, 'living', tag);
  else assert.equal(P.zones[f.a].use, 'hall', tag);
  const rooms = new Map(), doors = [];
  for (const z of P.zones) if (own(z) || z.id === f.b)
    rooms.set(z.id, { ...cell(L, z.id, 0), live: true, slot: rooms.size });
  const parts = bounds(rooms);
  assert(parts.some(o => o.q.door === f.id), tag + ' missing front door');
  for (const d of W.doors) {
    const a = P.zones[d.a], b = P.zones[d.b];
    if (own(a) !== own(b)) assert.equal(d.id, f.id, tag + ' extra door');
    if (d.b >= 0 && parts.some(o => o.q.door === d.id)) doors.push(d.id);
    for (const id of [d.a, d.b]) if (id >= 0 && !rooms.has(id)) rooms.set(id, { live: true, slot: -1 });
  }
  // Start further back where a turn onto the landing precedes the door.
  const far = i === 26086 || i === 101093 || unit === 1 && [13468, 42910, 40807].includes(i);
  // In a shallow vestibule the street door opens directly onto the
  // apartment door. Walk from the street threshold with that door open.
  const gate = W.gates.find(g => g.room === f.b && Math.hypot(g.at[0] - f.at[0], g.at[1] - f.at[1]) < 1.5);
  let start = gate ? gate.at.map((x, j) => x + gate.n[j] * .5) :
    (far ? [1.25, 1.02, .83, .55, .38] : [.38])
      .map(d => f.at.map((x, j) => x - (f.deep + d) * f.n[j]))
      .find(point => W.free(...point, f.y, body)?.room === f.b);
  if (kitchenFrom === 'above' || kitchenFrom === 'below') {
    const up = kitchenFrom === 'below';
    const { path } = P.stairs.find(s => (up ? s.b : s.a) === f.b);
    const [x, , z] = up ? path.at(-1) : path[0], [u, , v] = up ? path.at(-2) : path[1];
    const out = .45 / Math.hypot(x - u, z - v);
    start = [x / 1000 + out * (x - u), z / 1000 + out * (z - v)];
  }
  assert(start, tag + ' no room on the landing');
  assert.equal(W.free(...start, f.y, body)?.room, f.b, tag + ' start');
  const visits = F.uses.filter(u => u.unit === unit && !u.on && /^(wash|sleep|cook)$/.test(u.kind));
  assert(visits.some(u => u.kind === 'cook') && visits.some(u => u.piece === 'sink'), tag);
  if (i === 692 && unit === 14) {
    // Both diagonal shortcuts past this double door crossed the
    // parked leaf. Walk to the stove and back from the fridge.
    const range = visits.find(u => u.piece === 'range');
    const fridge = F.pieces.find(p => p.room === range?.room && p.kind === 'fridge');
    assert(fridge && W.doors.some(d => d.kind === 'double' && d.a === fridge.room));
    visits.push({ room: fridge.room, piece: 'fridge', at: fridge.at.map((v, j) => v + fridge.n[j] * (fridge.d / 2 + 320)) });
  }
  assert(visits.some(u => u.piece === 'toilet') && visits.some(u => /^(basin|vanity)$/.test(u.piece)) &&
    visits.some(u => /^(tub|shower)$/.test(u.piece)), tag);
  assert(visits.filter(u => u.kind === 'sleep').reduce((n, u) => n + u.places, 0) >= P.tastes[unit].people, tag);
  const targets = kitchenFrom ? visits.filter(u => u.piece === 'range') : visits;
  assert(targets.length, tag + ' missing range');
  for (const u of targets) {
    const at = u.at.map(v => v / 1000), label = tag + ' ' + u.piece + u.room;
    const y = P.zones[u.room].y;
    assert(own(P.zones[u.room]), label);
    assert.equal(W.free(...at, y, body)?.room, u.room, label + ' target');
    // Use the same room-to-room search as a guided walk. Do not hand
    // the guide a list of safe places on either side of every door.
    const path = W.route(...start, f.y, ...at, y, body, { n: 36000 }) ??
      W.trace(.05, ...start, f.y, ...at, y, body, { n: 50000 });
    assert(path, label + ' route');
    walk(i, L, W, rooms, parts, alongRoute(W, doors, path, parts), path, f.b, u.room, f.y, y, label, 42, gate);
  }
}

const districts = process.argv.includes('--districts');
const sites = new Map([[15571, [5, 11, 17]], [37302, [0, 1]], [114412, [0, 1]], [26086, [0, 1]], [89176, [0, 1]],
  [13468, [0, 1]], [42910, [0, 1]], [40807, [0, 1]], [101093, [0, 1]]]);
if (districts) process.env.CITY = [...sites.keys()].map(i => 'c' + i).join(',');
const { records, facts } = await import('./pool.mjs');
const all = records(), known = facts();
if (districts) {
  assert.equal(all.length, sites.size);
  for (const [i, r] of all.entries()) {
    const L = layout(r, openings(r), known[i]);
    if ([89176, 26086, 13468, 42910, 40807, 101093].includes(r.town)) {
      assert.equal(L.P.stairs.length, r.town === 42910 || r.town === 40807 ? 3 : 2);
      assert.equal(L.P.stairs.filter(s => s.owner >= 0).length, Number(r.town !== 26086));
      flights(L.P, new Ways(ways(L)));
    }
    for (const unit of sites.get(r.town)) apartment(r.town, L, unit);
  }
  assert.equal(report.pairs, 140);
}
// A tight corner, two folding leaves, an indirect turn, a partly open
// neighbouring door, an opposite entrance and a long sideways approach.
const cases = districts ? [] : process.env.CITY ? [[253, 682, 0]] : [
  // An entrance opposite a new bath and a right turn to the sitting room.
  [650, 304, 270], [612, 256, 49], [574, 11, 0], [574, 11, 2, /^living$/],
  // Two apartments on one landing. Each has two bathrooms off a long hall.
  [781, 91, 4], [781, 91, 6], [781, 92, 14], [781, 92, 15],
  [89, 9, 6], [749, 81, 46], [1133, 75, 45], [1358, 34, 3], [638, 693, 428],
  // The former bathroom is now a closet. Retain that turn as well
  // as the route to the wider bathroom along the same hall.
  [692, 176, 103, /^closet$/], [692, 176, 101],
  // Leave the sleeping rooms as well as entering them. A desk can
  // leave too little standing space for a full-width leaf to open.
  [1407, 63, 43, /^bed$/], [1407, 63, 44, /^bed$/], [1407, 64, 47],
  [1407, 63, 34], [1407, 63, 35], [1407, 62, 17], [1407, 62, 18],
  // Walk through the open hall from the living room to the bath.
  [612, 271, 135, /^bath$/, 134], [1885, 32, 6],
  // Go from the corridor to the fixture or bedside and back.
  [1034, 5, 0, /^bath$/, undefined, 'toilet'], [612, 263, 87, /^bath$/, undefined, 'tub'],
  [1885, 32, 0, /^bath$/, undefined, 'toilet'], [1885, 32, 6, /^bath$/, undefined, 'basin'],
  [612, 271, 321, /^bed$/, 134, 'bed'], [781, 92, 15, /^bath$/, undefined, 'tub'],
  // Around the serving opening and the return past the pantry.
  [1582, 27, 10, /^kitchen$/, undefined, 'sink'], [1582, 27, 10, /^kitchen$/, undefined, 'range'],
  [1582, 27, 9, /^guest$/, undefined, 'bed'], [1582, 27, 11],
  // The low lintel above a guest room and the turn around a galley.
  [1170, 77, 67, /^guest$/, undefined, 'bed'], [1170, 77, 64, /^kitchen$/, undefined, 'sink'],
  [1170, 77, 64, /^kitchen$/, undefined, 'range'], [1358, 33, 61, /^study$/, 62],
  [1358, 33, 1, /^bath$/, undefined, 'toilet'], [1358, 33, 1, /^bath$/, undefined, 'shower'],
  [1358, 33, 1, /^bath$/, undefined, 'basin'], [1358, 33, 1],
  // Turn towards the fixtures, including a pair of doors between the living room and the hall.
  [1191, 32, 13, /^bath$/, undefined, 'tub'],
  [1191, 32, 13, /^bath$/, undefined, 'basin'],
  [1191, 32, 13, /^bath$/, undefined, 'toilet'],
  [1191, 32, 14, /^bed$/, undefined, 'bed'],
  [1191, 34, 21, /^bath$/, undefined, 'tub'],
  [1191, 34, 21, /^bath$/, undefined, 'basin'],
  [1191, 34, 21, /^bath$/, undefined, 'toilet'],
  [1191, 34, 22, /^bed$/, undefined, 'bed'],
  [1305, 49, 43, /^bath$/, undefined, 'toilet'],
  [1305, 49, 43, /^bath$/, undefined, 'shower'],
  [1305, 49, 43, /^bath$/, undefined, 'basin'],
  [1305, 49, 70, /^bed$/, 42, 'bed'],
  [1196, 36, 7, /^wc$/, 9, 'basin'],
  [1196, 36, 7, /^wc$/, 9, 'toilet'],
  // Short bedside returns and the corner of a studio.
  [4, 32, 17, /^bed$/, undefined, 'bed'],
  [1347, 57, 35, /^bed$/, undefined, 'bed'],
  [1238, 46, 20, /^bed$/, undefined, 'bed'],
  [1238, 46, 29, /^bath$/, undefined, 'toilet'],
  [1364, 78, 30, /^bath$/, undefined, 'toilet'],
  [1210, 60, 40, /^bath$/, undefined, 'toilet'],
  // Two bathrooms on a return and the kitchen of the same studio.
  [849, 22, 7, /^bath$/, undefined, 'tub'],
  [849, 22, 7, /^bath$/, undefined, 'toilet'],
  [849, 22, 7, /^bath$/, undefined, 'vanity'],
  [849, 22, 6, /^studio$/, undefined, 'wallbed'],
  [849, 22, 6, /^studio$/, undefined, 'sink'],
  [849, 22, 6, /^studio$/, undefined, 'range'],
  [1916, 42, 14, /^bath$/, undefined, 'tub'],
  [1916, 42, 14, /^bath$/, undefined, 'toilet'],
  [1916, 42, 14, /^bath$/, undefined, 'basin'],
  // A glazed bay and a shared plumbing stack, repeated over three flats.
  [1435, 29, 2, /^wc$/, undefined, 'basin'],
  [1435, 29, 2, /^wc$/, undefined, 'toilet'],
  [1435, 29, 9, /^bath$/, undefined, 'tub'],
  [1435, 29, 9, /^bath$/, undefined, 'toilet'],
  [1435, 29, 9, /^bath$/, undefined, 'basin'],
  [1435, 30, 11, /^wc$/, undefined, 'basin'],
  [1435, 30, 11, /^wc$/, undefined, 'toilet'],
  [1435, 30, 17, /^bath$/, undefined, 'tub'],
  [1435, 30, 17, /^bath$/, undefined, 'toilet'],
  [1435, 30, 17, /^bath$/, undefined, 'basin'],
  [1435, 31, 19, /^wc$/, undefined, 'basin'],
  [1435, 31, 19, /^wc$/, undefined, 'toilet'],
  [1435, 31, 26, /^bath$/, undefined, 'tub'],
  [1435, 31, 26, /^bath$/, undefined, 'toilet'],
  [1435, 31, 26, /^bath$/, undefined, 'basin'],
  // Baths beside stairs, a pantry, the washstand around a light well,
  // a pair of deep studios and a laundry on a private hall.
  [246, 17, 1, /^bath$/, undefined, 'tub'],
  [246, 17, 1, /^bath$/, undefined, 'toilet'],
  [246, 17, 1, /^bath$/, undefined, 'vanity'],
  [246, 17, 2, /^bed$/, undefined, 'bed'],
  [692, 179, 136, /^bath$/, undefined, 'tub'],
  [692, 179, 136, /^bath$/, undefined, 'toilet'],
  [692, 179, 136, /^bath$/, undefined, 'vanity'],
  [692, 179, 150, /^pantry$/],
  [1484, 33, 15, /^bath$/, undefined, 'tub'],
  [1484, 33, 15, /^bath$/, undefined, 'basin'],
  [1484, 33, 15, /^bath$/, undefined, 'toilet'],
  [690, 120, 37, /^bath$/, undefined, 'shower'],
  [690, 120, 37, /^bath$/, undefined, 'basin'],
  [690, 120, 37, /^bath$/, undefined, 'toilet'],
  [690, 127, 76, /^bath$/, undefined, 'shower'],
  [690, 127, 76, /^bath$/, undefined, 'basin'],
  [690, 127, 76, /^bath$/, undefined, 'toilet'],
  [740, 99, 79, /^bath$/, 76, 'shower'],
  [740, 99, 79, /^bath$/, 76, 'toilet'],
  [740, 99, 79, /^bath$/, 76, 'basin'],
  [740, 99, 80, /^laundry$/, 76, 'washer'],
  [92, 18, 7, /^bath$/, undefined, 'shower'],
  [92, 18, 7, /^bath$/, undefined, 'basin'],
  [92, 18, 7, /^bath$/, undefined, 'toilet'],
  // Four studios on either side of the shared stairs.
  [1925, 32, 13], [1925, 34, 26], [1925, 43, 45], [1925, 44, 46],
  // Around wall returns. Keep a privacy door in the first two. All
  // six must clear the turn with the door open or still in motion.
  [1345, 52, 43], [1194, 50, 6], [1194, 54, 48], [1358, 35, 5], [670, 214, 13], [1896, 24, 1], [692, 168, 10]
];
// Consecutive walks in one home share the furnished plan. Start with
// a fresh collision map, door state and camera on every route.
let previous, house;
for (const [i, f, b, target, passage, fixture] of cases) {
  if (i !== previous) {
    previous = i;
    house = layout(all[i], openings(all[i]), known[i]);
  }
  test(i, house, f, b, target, passage, fixture);
}
// Start at the street landing. The hillside house uses two flights.
// In the small house both street doors lead to one hall. The bedroom
// has to leave the turn into the private bathroom clear.
function steppedHome(i, L, doorsIn, destinations) {
  const { P, F } = L, W = new Ways(ways(L));
  const rooms = new Map(P.zones.map((z, slot) => [z.id, { ...cell(L, z.id, 0), live: true, slot }]));
  const parts = bounds(rooms);
  const doors = W.doors.filter(d => d.b >= 0 && parts.some(o => o.q.door === d.id)).map(d => d.id);
  const visits = F.uses.filter(u => !u.on && /^(wash|sleep|cook)$/.test(u.kind));
  assert(W.gates.length >= doorsIn);
  assert.equal(visits.length, destinations);
  if (i === 1017) {
    assert.equal(W.gates.length, 2);
    assert.equal(P.tastes[0].people, 2);
    assert.equal(P.homes[0].beds, 1);
    assert.deepEqual(visits.filter(u => u.kind === 'sleep').map(u => [u.piece, u.places]), [['bed', 2]]);
    assert.deepEqual(visits.filter(u => u.kind === 'wash').map(u => u.piece).sort(), ['basin', 'sink', 'toilet', 'tub']);
    assert(F.pieces.some(p => p.kind === 'sofa' && P.zones[p.room].name === 'living'));
    assert(F.pieces.some(p => p.kind === 'fridge'));
  }
  for (const gate of W.gates.slice(0, doorsIn)) {
    const start = gate.at.map((x, j) => x + gate.n[j] * .5);
    for (const u of visits) {
      const y = P.zones[u.room].y, at = u.at.map(v => v / 1000), label = i + '/' + gate.door + ' ' + u.piece + u.room;
      const path = W.route(...start, gate.y, ...at, y, body, { n: 36000 }) ??
        W.trace(.05, ...start, gate.y, ...at, y, body, { n: 50000 });
      assert(path, label);
      walk(i, L, W, rooms, parts, doors, path, gate.room, u.room, gate.y, y, label, 42, gate);
    }
  }
}
if (!process.env.CITY) {
  const landing = layout(all[692], openings(all[692]), known[692]);
  apartment(692, landing, 14);
  // In this corridor a door can open across a neighbour's route.
  // Approach each kitchen from both flights and from just outside
  // its own entrance, with all nearby panels active.
  for (const unit of [3, 4, 5]) for (const from of ['above', 'below', 'landing'])
    apartment(692, landing, unit, from);
  steppedHome(1812, layout(all[1812], openings(all[1812]), known[1812]), 1, 9);
  steppedHome(1017, layout(all[1017], openings(all[1017]), known[1017]), 2, 6);
}
if (!process.env.CITY) studio(960, layout(all[960], openings(all[960]), known[960]));
if (!process.env.CITY) assert(report.seams, 'missing double door test');
assert(Number.isFinite(report.lens) && report.tilt < .1, 'abrupt camera tilt during a turn');
console.log(report);
