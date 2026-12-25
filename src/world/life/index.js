// The moving city: the cable cars, everybody at the wheel and everybody on foot, stepped from one clock.
import { cableCar, cableCarModel } from '../assets/cablecar.js';
import { prepareCars } from '../assets/cars.js';
import { placed } from '../objects.js';
import { CableCars } from './cable.js';
import { folk } from './folk.js';
import { Fleet } from './fleet.js';
import { Rolling } from './rolling.js';
import { MODELS } from './lines.js';
import { prepareVehicles } from '../assets/vehicles.js';

// The cable cars on the line: number, direction and how far along the track they start.
const CABLE = [{ number: 23, north: false, s: 545 }, { number: 19, north: true, s: 250 }, { number: 9, north: true, s: 700 }];
export const prepareCableCars = () => Promise.all(CABLE.map(c => cableCarModel(c.number)));
// The cars and buses get their motion from the helper of the people (residents.js), which begins once these are there. T: what drives now, for the headlights; fleet: the buses; cars: the cable cars.
export async function traffic(sf, engine) {
  const [D] = await Promise.all([placed(), prepareCars()]), ground = (x, z) => sf.groundAt(x, z), roll = new Rolling(engine, { ground }), fleet = new Fleet(engine, { ground }), first = (a, b) => a && (!b || a.gap <= b.gap) ? a : b, cable = new CableCars(sf, D, CABLE, { ahead: (...q) => first(roll.ahead(...q), fleet.ahead(...q)) }); sf.pick(cable.find); sf.pick(fleet.find); sf.pick(roll.find);
  if (sf.made) await prepareVehicles(MODELS).catch(e => console.error('[sf] lettering of the buses', e)); // tools/prepare.mjs takes the finished lettering from this page: every vehicle draws its own now
  const cars = await Promise.all(cable.cars.map(async c => ({ c, actor: await cableCar(engine, { number: c.number }), matrix: c.matrix }))); return { T: roll, roll, fleet, cable, cars, update(dt, clock) { roll.update(dt, clock); fleet.update(dt, clock); cable.update(dt, clock); for (const o of cars) o.actor.set(o.matrix, dt, engine.camera, o.c.run); } };
}
export async function people(sf, engine) { const D = await placed(), C = await folk(sf, engine, { D, steps: sf.steps, cable: sf.dress.traffic?.cars ?? [] }); sf.pick(C.find); return C; }
