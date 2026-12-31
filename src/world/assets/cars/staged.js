// Puts one vehicle on a way of its own, for a film: a car, or a Powell cable car, with whoever sits in it. At the same second it is at the same place, to a hair, however often and in whatever steps one asks.
//   const v = await staged(sf, { kind, seed, tint, windows, crew, path, road, number })
//     kind     'powell', 'taxi' or a car model (../cars.js): ev, sedan, suv, van …
//     tint     a paint by its name ('silver'), [r, g, b], or by the seed
//     crew     who rides: { riders, empty, clear, who, pose, look }, false: nobody. riders: how many besides those who work there. empty: places nobody takes, by their names (v.places). clear: ways of a camera, each a list of points in the vehicle's metres: whoever would sit closer than 0.42 m to one stays at home. who: { driver: 'Male_Adult_05' }, the person for a place
//              pose: { backL: 'sitphone' }, what they do there (names of ../folk/poses.js and reel.js). look: { backL: [x, y, z] or t => [x, y, z] }, where eyes and head go, in the vehicle's metres; see v.look
//     path     path(t) -> { at: [x, y, z], ahead: [x, y, z], up: [x, y, z], run, steer }, t in seconds of the city. ways.js has two of them; without one it stands still at `at`, turned by `faces`, degrees from north to the right
//     road     true: it stands on the ground with all four wheels, whatever the path says about its height. So it does where the path leaves the height out
//   v.set(t, dt)      puts all of it where it is at second t. dt: seconds since the last call, 0: it was put there
//   v.frame(t)        { matrix } of the body with its slope and its lean, { road } of the wheels, and steer, run, speed, turn (angle of the steering wheel, to the left if positive). Draws and moves nothing
//   v.look(id, at)    eyes and head of whoever has that place follow a place in the city ([x, y, z], told anew for every picture: a bee), null: they look where they like. Who sits or stands and holds on can do that; who drives or has the lever watches the road, as their pose says
//   v.places          [{ id, p, heading, ... }] everywhere somebody can be;   v.people: Map from the id of a place to the person;   v.remove()
//   THROUGH           ways for a camera straight through the vehicles, measured (tools/cabintest.mjs): name -> points, to be read as a curve (bow). Whoever would be in the way of `through` stays at home: through: 'east' (the usual one of a cable car), 'west', null
// The cameras and people of a vehicle live in its frame: x to the right of whoever drives, y up from the road (the rail tops), z backwards from the middle.
// Hands and lever go by the clock of the city (sf.clock) and not by t, because the people do.
import * as THREE from 'three';
import { prepareCars, carParts, carNames, carModels, pickPaint, paints, wheelMatrix } from '../cars.js';
import { cableCarModel } from '../cablecar.js';
import { createCrowd } from '../folk/crowd.js';
import { POSES } from '../folk/poses.js';
import { cabin } from '../../life/cabs.js';
import { Part, Levels } from './part.js';
export { crooked, hyde } from './ways.js';

const { hypot, atan, tan, sin, cos, min, max, floor, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, roll = (n, k) => { const x = sin(n * 12.9898 + k * 78.233 + 4.1) * 43758.5453; return x - floor(x); };
// A cable car is crossed slantwise: posts and grab poles stand at z -2.54 on both sides, right where the lever is. east: in on the right ahead of the middle post, over the lever, out on the left behind it, with the face of the gripman before the lens. west: the other way about, with the street ahead at the end.
// ev: in through the right window, in a bow round the face of whoever drives, between chin and steering wheel, and out through the left one.
export const THROUGH = { ev: [[1.6, 1.215, -0.011], [-0.136, 1.190, -0.352], [-1.6, 1.139, -0.048]], east: [[2.2, 1.97, -3.09], [0, 1.93, -2.54], [-2.2, 2.02, -1.99]], west: [[2.2, 2.02, -1.99], [0, 1.93, -2.54], [-2.2, 1.97, -3.09]] };
// The curve through three points, u from 0 to 1.
export const bow = ([a, b, c], u) => a.map((v, k) => { const m = 2 * b[k] - (v + c[k]) / 2; return (1 - u) ** 2 * v + 2 * u * (1 - u) * m + u * u * c[k]; });
const RATIO = 13, G = 9.81; // turns of the steering wheel for one of the front wheels
const V = () => new THREE.Vector3(), M4 = () => new THREE.Matrix4();

// ---- where it stands
// front, rear: axles or trucks, metres behind the middle. half: from the middle to a wheel.
function stander(sf, o, { front, rear, half, soft = 0.07, dip = 0.03, pivot = 0.4 }) {
  const X = V(), Y = V(), Z = V(), S = M4(), R = M4(), still = { at: o.at ?? [0, 0, 0], ahead: [sin((o.faces ?? 0) * PI / 180), 0, -cos((o.faces ?? 0) * PI / 180)], run: 0, steer: o.steer ?? 0, speed: 0, bend: 0 }, path = o.path ?? (() => still), smooth = [[-0.3, 1], [-0.15, 2], [0, 3], [0.15, 2], [0.3, 1]]; // metres along the road over which a tyre evens out what it rolls over
  const under = (x, z, u, v, d, s) => { let y = 0; for (const [e, w] of smooth) y += w * sf.groundAt(x - u * (d + e) - v * s, z - v * (d + e) + u * s); return y / 9; }; // height of the road under a wheel d behind and s to the right of the middle
  return t => {
    const q = path(t), l = hypot(q.ahead[0], q.ahead[2]) || 1, u = q.ahead[0] / l, v = q.ahead[2] / l, x = q.at[0], z = q.at.at(-1), given = q.at.length > 2 && Number.isFinite(q.at[1]) && !o.road, road = M4(), matrix = M4(); let y = q.at[1];
    if (given) { Z.set(...q.ahead).normalize().negate(); Y.set(...(q.up ?? [0, 1, 0])); X.crossVectors(Y, Z).normalize(); Y.crossVectors(Z, X); }
    else { const a = under(x, z, u, v, front, half), b = under(x, z, u, v, front, -half), c = under(x, z, u, v, rear, half), d = under(x, z, u, v, rear, -half), rise = (a + b - c - d) / 2 / (rear - front), side = (a + c - b - d) / 4 / half; y = (a + b) / 2 + rise * front; Z.set(-u, -rise, -v).normalize(); X.set(-v, side, u); X.addScaledVector(Z, -X.dot(Z)).normalize(); Y.crossVectors(Z, X); }
    road.makeBasis(X, Y, Z).setPosition(x, y, z);
    // On its springs the body leans out of a bend and dips when it brakes.
    const e = 0.08, p = o.path ? path(t - e) : q, n = o.path ? path(t + e) : q, speed = q.speed ?? ((n.run ?? 0) - (p.run ?? 0)) / 2 / e, more = ((n.speed ?? speed) - (p.speed ?? speed)) / 2 / e, bend = q.bend ?? tan(q.steer ?? 0) / (rear - front), a = clamp(speed * speed * bend / G, -0.6, 0.6) * soft, b = clamp(more / G, -0.6, 0.6) * dip;
    S.makeRotationX(b).multiply(R.makeRotationZ(-a)); S.setPosition(pivot * -S.elements[4], pivot * (1 - S.elements[5]), pivot * -S.elements[6]); matrix.multiplyMatrices(road, S); return { matrix, road, run: q.run ?? 0, steer: q.steer ?? 0, speed, bend, turn: (q.steer ?? 0) * RATIO };
  };
}

// ---- who rides
// The crowd of the city, or on the page of a single model one of its own.
const crowds = new WeakMap(), crowdOf = async sf => sf.dress?.people ?? sf.crowd ?? (crowds.get(sf) ?? (crowds.set(sf, createCrowd(sf.engine).then(c => { const tick = sf.tick; sf.crowd = c; sf.tick = (dt, clock) => { tick?.(dt, clock); c.update(dt, clock); }; return c; })), crowds.get(sf)));
const GROWN = ['Male_Adult_03', 'Female_Adult_05', 'Male_Adult_12', 'Female_Adult_12', 'Female_Adult_02', 'Male_Adult_08', 'Female_Adult_14', 'Male_Adult_16', 'Female_Adult_09', 'Male_Adult_06', 'Business_Female_01', 'Male_Adult_20', 'Female_Adult_07', 'Male_Adult_01', 'Female_Adult_17', 'Male_Adult_10', 'Sports_Female_02', 'Male_Adult_14', 'Female_Adult_11', 'Business_Male_04', 'Female_Adult_04', 'Male_Adult_18', 'Female_Adult_15', 'Male_Adult_05', 'Female_Adult_01', 'Male_Adult_09', 'Female_Adult_06', 'Male_Adult_13'], SMALL = ['Female_Child_01', 'Male_Child_01', 'Female_Child_02', 'Male_Child_02'];
const near = (P, [x, y, z]) => { let d = 9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[min(i + 1, P.length - 1)], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], t = clamp(((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / (ux * ux + uy * uy + uz * uz || 1), 0, 1); d = min(d, hypot(a[0] + ux * t - x, a[1] + uy * t - y, a[2] + uz * t - z)); } return d; };
// Where the parts of somebody are who sits or stands at a place: points down the middle of the body from the head to the hips and, sitting, to the knees.
const bodyAt = ({ p, pose, heading }) => { const sit = pose === 'sit' || pose === 'drive', h = sit ? 0.05 : 0.95, f = [-sin(heading), -cos(heading)]; return [0, 0.18, 0.36, 0.54, 0.72, 0.84].map(d => [p[0], p[1] + h + d, p[2]]).concat(sit ? [0.2, 0.42].map(d => [p[0] + f[0] * d, p[1] + 0.12, p[2] + f[1] * d]) : [0.3, 0.6].map(d => [p[0], p[1] + d, p[2]])); };
export const clearance = (place, line) => min(...bodyAt(place).map(q => near(line, q))) - 0.14; // metres of air between a way and somebody at this place, with a body as thick as most

async function board(sf, places, crew, seed, matrix) {
  const people = new Map(), aims = new Map(), none = { people, aim() {}, look() {}, leave() {} }; if (crew === false) return none; const { riders = 99, empty = [], clear = [], who = {}, pose: doing = {}, look = {} } = crew ?? {}, crowd = await crowdOf(sf), used = new Set([...Object.values(who), ...places.map(q => q.job)]), pick = (L, k) => { for (let i = 0; i < L.length; i++) { const id = L[(floor(roll(seed, k) * L.length) + i) % L.length]; if (!used.has(id)) { used.add(id); return id; } } return L[floor(roll(seed, k) * L.length)]; };
  const free = places.filter(q => who[q.id] || !empty.includes(q.id) && clear.every(l => clearance(q, l) > 0.42 - 0.14)), must = free.filter(q => q.must || who[q.id]), rest = free.filter(q => !must.includes(q)).map((q, i) => [q.want ?? roll(seed, 40 + i), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]).slice(0, max(0, riders));
  [...must, ...rest].forEach((q, i) => { const { id, p: [x, y, z], heading, pose: own, small, on, lean, job, must: always, want, ...more } = q, pose = doing[id] ?? own, clip = POSES[pose] ? pose : pose === 'grip' ? 'hold' : 'idle', person = seed * 31 + i * 7 + 5; let frame = matrix, L = null; if (lean) { L = M4().makeTranslation(x, y, z).multiply(M4().makeRotationX(lean)).multiply(M4().makeTranslation(-x, -y, -z)); const F = M4(); frame = () => F.multiplyMatrices(matrix, L); } aims.set(id, { way: look[id] ?? null, city: null, back: L ? M4().copy(L).invert() : null, eyes: { v: 1, head: [0, 0, 0] } }); people.set(id, crowd.addPassenger({ variant: who[id] ?? job ?? pick(small ? SMALL : GROWN, 90 + i), clip, matrix: frame, x, y, z, heading, seed: person, phase: roll(seed, 60 + i) * 40, on, ...more })); });
  // Where they look is told in the frame they are posed in: that of the vehicle, for some of them tipped back with their seat.
  const spot = V(), back = M4(), aim = t => { back.copy(matrix).invert(); for (const [id, a] of aims) { const at = a.city ?? (typeof a.way === 'function' ? a.way(t) : a.way), p = people.get(id); if (!at) { if (p.look === a.eyes) p.look = null; continue; } spot.set(...at); if (a.city) spot.applyMatrix4(back); if (a.back) spot.applyMatrix4(a.back); spot.toArray(a.eyes.head); p.look = a.eyes; } };
  return { people, aim, look(id, at) { const a = aims.get(id); if (a) a.city = at ? [...at] : null; }, leave() { for (const p of people.values()) crowd.remove(p); people.clear(); aims.clear(); } };
}

// ---- a car
const CABS = [0.78, 0.50, 0.03];
async function car(sf, o) {
  const taxi = o.kind === 'taxi', name = taxi ? 'liftback' : o.kind, { engine } = sf, seed = o.seed ?? 1; if (!carNames.includes(name)) throw new Error(`no vehicle called ${o.kind}: powell, taxi, ${carNames.join(', ')}`); await prepareCars();
  const tint = Array.isArray(o.tint) ? o.tint : o.tint ? (paints.find(p => p.name === o.tint) ?? (() => { throw new Error(`no paint called ${o.tint}: ${paints.map(p => p.name).join(', ')}`); })()).tint : taxi ? CABS : pickPaint(roll(seed, 3)), P = [0, 1].map(lod => carParts(name, { lod })), [W] = carModels({ only: [name] }), { wheels, radius, wheelbase } = P[0], front = wheels.find(w => w.front).z, rear = wheels.find(w => !w.front).z, track = wheels[0].x;
  const stand = stander(sf, o, { front, rear, half: track }), body = P.map(p => new Part(engine, p.body, { glass: p.glass, tint })), turning = P.map(p => wheels.map(() => new Part(engine, p.wheel, { tint }))), whole = [2, 3].map(k => new Part(engine, W.lods[k].geo, { glass: W.lods[k].glass, tint })), levels = new Levels([{ far: 40, parts: [body[0], ...turning[0]] }, { far: 90, parts: [body[1], ...turning[1]] }, { far: 280, parts: [whole[0]] }, { far: 1300, parts: [whole[1]] }]);
  const Q = cabin(name), seat = (id, { x, y, z }, more) => ({ id, p: [x, y + 0.45, z], heading: 0, drop: 0.30, ...more }), wheel = [-0.36, 0.97, -0.56], hips = Q.front[0];
  const places = [seat('driver', hips, { pose: 'drive', must: true, on: { wheel: [wheel[1] - hips.y - 0.45, hips.z - wheel[2], 0.364], tilt: 0.42, lean: 0 } }), seat('front', Q.front[1], { pose: 'sit', want: 2, lean: 0.2 }), ...['backR', 'backL', 'backM'].slice(0, Q.back.length).map((id, i) => seat(id, Q.back[i], { pose: 'sit', small: true, want: [1.5, 1, 1.7][i], lean: 0.2, drop: 0.34 }))], now = M4(), crew = await board(sf, places, o.crew === undefined ? { riders: 1, empty: ['front'] } : o.crew, seed, now), R = M4();
  return { kind: name, name, places, people: crew.people, crew, stand, body: now, wheels, length: P[0].length, width: P[0].width, height: P[0].height,
    set(q, dt, far) { now.copy(q.matrix); levels.show(far); for (const p of [...body, ...whole]) p.set(q.matrix, dt); wheels.forEach((w, i) => { const t = tan(q.steer), a = w.front && t ? atan(wheelbase * t / (wheelbase + w.side * track * t)) : 0; /* the inner one turns further */ for (const L of turning) L[i].set(wheelMatrix(q.road, w, radius, q.run, a, R), dt); }); },
    leave() { crew.leave(); for (const l of levels.list) for (const p of l.parts) p.remove(); } };
}

// ---- a cable car
// Two people who look like the job: a black vest over a dark shirt, and a brown tweed jacket.
const JOBS = { gripman: 'Business_Male_04', conductor: 'Male_Adult_03' };
async function cable(sf, o) {
  const seed = o.seed ?? 1, number = o.number ?? [23, 19, 9][floor(roll(seed, 5) * 3)], { light, ...C } = await cableCarModel(number), { engine } = sf, R0 = C.wheels.radius, stand = stander(sf, o, { front: -2.585, rear: 1.16, half: 0.53, soft: 0, dip: 0 }), solid = new Part(engine, C.solid, { glass: C.glass }), afar = new Part(engine, light.solid, { glass: light.glass }), rolling = C.wheels.at.map(() => new Part(engine, C.wheels.geo)), levels = new Levels([{ far: 60, parts: [solid, ...rolling] }, { far: 5000, parts: [afar] }]), T = M4(), now = M4();
  const count = {}, places = [...C.seats, ...C.standing].map(q => { const side = q.p[0] > 0 ? 'R' : 'L', kind = q.place, single = kind === 'gripman' || kind === 'conductor', at = side + kind, n = count[at] = (count[at] ?? 0) + 1; return { id: single ? kind : kind + side + n, p: q.p, heading: q.heading, pose: q.pose === 'stand' ? 'idle' : q.pose, must: single, job: JOBS[kind], drop: q.floor === undefined ? undefined : q.p[1] - q.floor, pole: q.hold?.[0] ?? null, ...(kind === 'gripman' ? { pole2: q.hold[1], on: { lever: seed } } : null) }; });
  const crew = await board(sf, places, o.crew === false ? false : { riders: 20, ...o.crew, clear: [...o.crew?.clear ?? [], ...o.through === null ? [] : [THROUGH[o.through ?? 'east']].map(L => Array.from({ length: 21 }, (_, i) => bow(L, i / 20)))] }, seed, now);
  return { kind: 'powell', number, places, people: crew.people, crew, stand, body: now, length: C.length, width: C.width, height: C.height,
    set(q, dt, far) { now.copy(q.matrix); levels.show(far); solid.set(q.matrix, dt); afar.set(q.matrix, dt); const a = -(q.run / R0) % (PI * 2); rolling.forEach((w, i) => w.set(T.makeRotationX(a).setPosition(...C.wheels.at[i]).premultiply(q.road), dt)); },
    leave() { crew.leave(); for (const l of levels.list) for (const p of l.parts) p.remove(); } };
}

export async function staged(sf, o = {}) {
  const it = await ((o.kind ?? 'ev') === 'powell' ? cable : car)(sf, { kind: 'ev', ...o }), c = V(), cam = sf.engine.camera; let last = 0;
  return { ...it, frame: t => it.stand(t), set(t, dt = 0) { const q = it.stand(t), zoom = tan(cam.fov * PI / 360) / tan(25 * PI / 180); it.set(q, dt, c.setFromMatrixPosition(q.matrix).distanceTo(cam.position) * zoom); it.crew.aim(last = t); return q; }, look(id, at) { it.crew.look(id, at); it.crew.aim(last); }, remove() { it.leave(); } };
}

// ---- review stage: /stage.html?asset=cars/staged&kind=ev. The camera's places are in metres of the vehicle: sf.from([x, y, z], [x, y, z]) looks from one to another.
export async function stage(sf, engine) {
  const q = new URLSearchParams(location.search), kind = q.get('kind') ?? 'ev', turn = +(q.get('faces') ?? 0), a = turn * PI / 180, speed = +(q.get('speed') ?? 0), steer = +(q.get('steer') ?? 0), path = t => { const s = speed * (t - 100); return { at: [sin(a) * s, 0.016, -cos(a) * s], ahead: [sin(a), 0, -cos(a)], up: [0, 1, 0], run: s, speed, steer, bend: 0 }; };
  const v = sf.staged = await staged(sf, { kind, seed: +(q.get('seed') ?? 1), tint: q.get('tint') ?? (kind === 'ev' ? 'silver' : undefined), number: q.has('number') ? +q.get('number') : undefined, windows: q.get('windows') ?? 'all', through: q.get('through') ?? undefined, crew: q.has('empty') ? false : q.has('gaze') ? { riders: 1, empty: ['front'], look: { backL: q.get('gaze').split(',').map(Number) } } : undefined, path }), tick = sf.tick; sf.tick = (dt, clock) => { v.set(clock, dt); tick?.(dt, clock); }; v.set(100, 0); engine.camera.near = 0.02;
  const p = V(), to = ([x, y, z]) => { p.set(x, y, z).applyMatrix4(v.frame(100).matrix); return [p.x, p.y, p.z]; }, view = (at, look, fov = 46) => { const A = to(at), B = to(look); return { at: [A[0], A[2]], y: A[1], look: B, fov }; }; sf.from = view;
  sf.views = kind === 'powell' ? { side: view([7.5, 1.7, -1.5], [0, 1.5, -1.2], 40), ...Object.fromEntries(['east', 'west'].flatMap(k => [0.06, 0.2, 0.32, 0.42, 0.5, 0.58, 0.7, 0.85].map((u, i) => { const L = THROUGH[k], a = bow(L, u), b = bow(L, u + 0.25), w = clamp((u - 0.45) / 0.2, 0, 1); return [k + (i + 1), view(a, [0, 1.72, -2.225].map((c, j) => c * (1 - w) + (b[j] - (j === 1 ? 0.12 : 0)) * w))]; }))), front34: view([4.6, 1.65, -8.6], [0.1, 1.5, -1.2], 38) }
    : { side: view([5.4, 1.4, -0.6], [0, 0.85, 0], 40), ...Object.fromEntries([0.0, 0.14, 0.26, 0.38, 0.5, 0.62, 0.76, 0.92].map((u, i) => { const a = bow(THROUGH.ev, u), b = bow(THROUGH.ev, u + 0.12); return ['in' + (i + 1), view(a, [b[0], b[1] - 0.02, b[2]])]; })), dash: view([0.3, 1.2, -0.25], [-0.2, 0.95, -0.8]), back: view([0.3, 1.27, -0.25], [-0.2, 0.95, 0.9]), front34: view([2.6, 1.5, -4.6], [0, 0.7, -0.3], 36) };
}
