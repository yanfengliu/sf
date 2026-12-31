// The moving city: everybody at the wheel, whatever runs by the timetable and everybody on foot, stepped from one clock.
import { cableCarModel } from '../assets/cablecar.js';
import { prepareCars } from '../assets/cars.js';
import { folk } from './folk.js';
import { athome } from './athome/gate.js';
import { Cycles } from './cycles.js';
import { Fleet } from './fleet.js';
import { Rolling } from './rolling.js';
import { MODELS } from './lines.js';
import { NUMBERS } from './models.js';
import { prepareVehicles } from '../assets/vehicles.js';

export const prepareCableCars = () => Promise.all(Object.values(NUMBERS).map(cableCarModel));
// All of it gets its motion from the helper of the people (residents.js), which begins once these are there. T: the cars, for their headlights; fleet: buses, streetcars, light rail and cable cars; cycles: bicycles, picked by their riders.
export async function traffic(sf, engine) {
  await prepareCars(); const ground = (x, z) => sf.groundAt(x, z), roll = new Rolling(engine, { ground }), fleet = new Fleet(engine, { ground }), cycles = new Cycles(engine, { ground }); sf.pick(fleet.find); sf.pick(roll.find);
  if (sf.made) await Promise.all([prepareVehicles(MODELS), prepareCableCars()]).catch(e => console.error('[sf] lettering of the buses', e)); // tools/prepare.mjs takes the finished lettering from this page: every vehicle draws its own now
  return { T: roll, roll, fleet, cycles, update(dt, clock) { roll.update(dt, clock); fleet.update(dt, clock); cycles.update(dt, clock); } };
}
export async function people(sf, engine) { const C = await folk(sf, engine, { steps: sf.steps }); sf.pick(C.find); return athome(sf, engine, C); /* and those at home behind their windows, once there are rooms */ }
