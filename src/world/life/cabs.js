// Who sits in the cars near the camera: whoever drives, and everybody who rides along, on the seats the models have (assets/cars). No car moves without somebody at the wheel.
// Works between the people on foot (stream.js), whose numbers on the page it shares, and the driving (driving.js) in the helper of the page and in Node; no three.js.
//   const K = new Cabs(S, D, Y)       S.cabs = K, D gives the cars, Y the bicycles (null: none): on each of them sits whoever rides it, as long as it is there
//   K.step(T, x, z, zoom)             called by S.step: shows those in the cars that have come near, lets go those whose car is gone or far away
//   K.slots()                         the numbers in use, before S.jump forgets everybody;   K.forget();   K.reset()   just before the driving begins anew (D.jump)
//   cabin(model) → { front: [place, …], back: [place, …], H }        places { x, y, z } in the frame of the car: x to the right of whoever drives, z backwards from its middle, y: see SEAT in styles.js
// The last number of a piece of motion says in which car somebody sits: (CARS + slot) * 4 + 1; numbers below that are the buses, and the trucks that are drawn like them, those above (2 * CARS + slot) the bicycles.
import { SPECS } from '../assets/cars/specs.js'; import { TRUCKS } from '../assets/vehicles/work.facts.js'; import { ACT } from '../../life/acts.js'; import { roll } from '../../life/rand.js'; import { M, SEAT } from './styles.js'; import { tallOf } from './bodies.js';
export const CARS = 4096, AS = { cargovan: 'van', flatbed: 'pickup' }; // vans and trucks without a model of their own wear one of the car models (vehicles.js)
const NEAR = 82 /* metres: farther away the glass of the models is dark (rolling.js) */, KEEP = 16, STRANGER = 7e9 /* numbers of those nobody knows: whoever drives a called taxi or gives a colleague a lift */, SINK = 0.02, SEATS = { front: [2.12, 0.52], rear: [2.93, 0.55] } /* as in assets/cars/model.js */, WHEEL = 0.53 /* metres from the hips to the middle of the steering wheel */, hyp = Math.hypot, R = (what, a, b = 0) => roll(13, what, a, b);

const cabins = new Map(), at = (l, y0) => { for (let i = 1; i < l.length; i++) if (l[i][0] >= y0) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * (y0 - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return l.at(-1)[1]; };
export function cabin(model) {
  const name = AS[model] ?? model; let q = cabins.get(name); if (q) return q; const F = TRUCKS[name], put = ([, x, y, z]) => ({ x, y: y - SEAT, z }); if (F) { cabins.set(name, q = { front: [F.driver, F.seats[0]].filter(Boolean).map(put), back: F.seats.slice(1).map(put), H: F.height }); return q; } const o = SPECS.find(o => o.name === name), c = o.cabin ?? {}, s = c.seats ?? SEATS, px = c.px ?? 0.37, dash = c.dash ?? at(o.wind.s, o.glass.base) + 0.42, place = (x, [z, y], more = 0) => ({ x, y: y - SINK - SEAT, z: z - o.L / 2 - more });
  const row = (r, xs) => r ? xs.map(x => place(x, r)) : []; cabins.set(name, q = { front: [place(-px, s.front, Math.max(0, s.front[0] - dash - 0.13 - WHEEL)), place(px, s.front)], back: [...row(s.rear, [0.38, -0.38, 0]), ...row(s.third, [0.32, -0.32])], H: o.H }); return q;
}

export class Cabs {
  constructor(S, D, Y = null) { Object.assign(this, { S, D, Y, near: new Map(), stats: { seen: 0, most: 0 } }); S.cabs = this; }
  slots() { return [...this.near.values()].flatMap(A => A.who); }
  forget() { this.near.clear(); }
  reset() { const { S } = this; for (const s of this.slots()) { (S.left ??= []).push(s); S.leaving.push([s, S.T]); } this.near.clear(); }
  // Everybody in this car and where they sit: whoever drives in front on the left, a grown-up beside them, children and the passengers of a taxi behind.
  aboard(c) {
    const { S, D } = this, t = D.trip(c), n = ACT[t.act], ids = D.aboard(c), Q = cabin(t.model), taxi = n === 'cab' || n === 'fare', known = !(n === 'cab' || n === 'lift'), grown = this.grown ??= Object.keys(S.folk.build.grown).map(Number), any = id => { const body = grown[Math.floor(R('somebody', id) * grown.length)]; return { id, body, tall: tallOf(S.folk.build, S.folk.seed, id, body, 4, 40) }; };
    const one = id => { const body = S.folk.body(id), tall = body < 0 ? 0 : S.folk.tall(id); return body < 0 ? any(id) : tall ? { id, body, tall } : null; }; /* null: too small for any body there is */ const child = q => S.kids?.has(q.body), out = [{ ...(known ? one(ids[0]) ?? any(ids[0]) : any(STRANGER + t.part * 65536 + t.no)), ...Q.front[0], move: M.drive }], rest = (known ? ids.slice(1) : c.own ? [] : ids).map(one).filter(Boolean), back = [...Q.back];
    let front = Q.front[1]; rest.forEach(q => { let p = null; if (front && (!taxi && !child(q) || !back.length)) { p = front; front = null; } else p = back.shift() ?? null; if (p) out.push({ ...q, ...p, move: !child(q) && R('looks at the phone', q.id, t.part) < 0.3 ? M.sitphone : M.aboard }); }); return out;
  }
  // Whoever rides this bicycle. They are as tall as the body was made: hands and feet have to find bar and pedals.
  rider(c) { if (c.film) return { id: STRANGER + 5e5 + c.key % 1e6, body: c.film.who ?? 0, tall: 180 }; /* of a film (driving.js, show) */ const { S, Y } = this, id = Y.aboard(c)[0], body = S.folk.body(id), grown = this.grown ??= Object.keys(S.folk.build.grown).map(Number); return { id, body: body < 0 ? grown[Math.floor(R('somebody', id) * grown.length)] : body, tall: 180 }; }
  step(T, x, z, zoom = 1) {
    const { S, D, Y, near } = this; if (!D.live || !S.folk) return; const t = Math.max(T + 0.05, D.t), reach = NEAR * Math.min(6, Math.max(1, zoom));
    for (const [c, A] of near) if (c.gone || c.slot !== A.slot || !c.wheel && hyp(c.x - x, c.z - z) > reach + KEEP) { for (const s of A.who) { S.out.go.push([s, t]); S.leaving.push([s, t]); } near.delete(c); }
    let n = 0; for (const c of D.cars) { if (c.bus || c.gone || !(c.slot >= 0) || near.has(c) || hyp(c.x - x, c.z - z) > reach) continue; const A = { slot: c.slot, who: [] }; near.set(c, A); for (const q of this.aboard(c)) { const s = S.free.pop() ?? S.top++; A.who.push(s); S.out.come.push([s, q.id, q.body, q.tall, t]); S.push(s, q.move, q.x, q.z, q.y, t, q.x, q.z, q.y, t + 36000, Math.PI, c.made ? c.slot * 4 + 1 : (CARS + c.slot) * 4 + 1); n++; } }
    if (Y?.live && Y.R) for (const c of Y.shown.length ? [...Y.cars, ...Y.shown] : Y.cars) { if (c.gone || !(c.slot >= 0) || near.has(c)) continue; const q = this.rider(c), s = S.free.pop() ?? S.top++; near.set(c, { slot: c.slot, who: [s] }); S.out.come.push([s, q.id, q.body, q.tall, t]); S.push(s, M.cycle, 0, 0, 0, t, 0, 0, 0, t + 36000, Math.PI, (2 * CARS + c.slot) * 4 + 1); n++; }
    this.stats.seen += n; this.stats.most = Math.max(this.stats.most, near.size);
  }
}
