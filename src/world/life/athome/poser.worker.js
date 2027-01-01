// Works out the movements of people at home who are too far away for the crowd to pose them anew all the time (../athome.js): a few pictures of what they do, where they do it, which the page then blends into each other. The same code as the crowd's own runs here.
//   { open: { people: [{ k, it, id }], things } } once, then { id, look, tall, age, seed, clip, on, x, y, z, heading, drop, n, step, at } → { id, n, step, rows: Float32Array of n poses in the world (../../assets/folk/pose.js, ROW), things: [[what they hold, how], …], items: [[{ id, bone, tint, m, narrow }, …], …], place }
//   { more: [{ k, it, id }] }: people who came later (../../assets/folk/guests.js)
//   n pictures, step seconds apart, the first one at second `at` of the clock
import { Vector3 } from 'three';
import { Crowd } from '../../assets/folk/crowd.js'; import { Clips } from '../../assets/folk/motion.js'; import { Build, ROW } from '../../assets/folk/pose.js'; import { DOING, Reel, SITS } from '../../assets/folk/reel.js'; import { Acts, sizes } from '../../assets/folk/act/index.js'; import { unpack } from '../../pack.js';

const file = async name => (await unpack(await (await fetch(`/world/folk/${name}.bin`)).arrayBuffer()))[0]; let crowd = null;
async function open({ people, things }) {
  const [one, two] = await Promise.all([file('moves'), file('moves2')]), C = Object.assign(Object.create(Crowd.prototype), { engine: { camera: { position: new Vector3(0, -1e4, 0) } }, A: { people, things, by: Object.fromEntries(people.map(v => [v.id, v])) }, M: new Clips(one), acts: null }); // nobody looks at the camera: it is far away
  C.M.join(new Clips(two)); C.acts = new Acts(C, sizes(two)); return C;
}
// Whatever is known about a held thing goes along, what somebody adds to it later as well, but for the two numbers with which the kit remembers its last picture.
const copy = ({ m, was, seen, ...more }) => ({ ...more, m: Float32Array.from(m) });
function solve(C, d) {
  const v = C.A.by[d.look], it = v.it, b = new Build(it, d.tall), p = { v, b, H: b.H, age: d.age, seed: d.seed, row: 0, x: d.x, y: d.y, z: d.z, yaw: d.heading + Math.PI, far: 30, slot: -1, face: null, carry: null, look: null, out: Math.min(.16, Math.max(0, (it.girth - .175) * 2.4)), clip: d.clip, phase: 0, on: d.on, sits: SITS.has(d.clip), drop: d.drop, ground: null, pole: null, reel: null };
  p.reel = DOING[d.clip] ? new Reel(C.M, d.clip, it.sex, d.seed) : null; if (!DOING[d.clip]) C.acts.ready(p); const rows = new Float32Array(d.n * ROW), things = [], items = [];
  for (let i = 0; i < d.n; i++) { p.thing = p.items = null; p.count = 0; C.still(p, d.at + i * d.step, rows, i * ROW); things.push(p.thing ? [p.thing.id, p.thingMode ?? 0] : null); items.push(p.items ? p.items.slice(0, p.count).map(copy) : []); }
  return { id: d.id, n: d.n, step: d.step, rows, things, items, place: p.place ? Float64Array.from(p.place) : null };
}
onmessage = async ({ data: d }) => {
  if (d.open) { crowd = open(d.open); return; } if (d.more) { const { A } = await crowd; for (const v of d.more) if (!A.by[v.id]) { A.people.push(v); A.by[v.id] = v; } return; } let out; try { out = solve(await crowd, d); } catch (e) { out = { id: d.id, error: String(e?.stack || e) }; } postMessage(out, out.rows ? [out.rows.buffer] : []);
};
