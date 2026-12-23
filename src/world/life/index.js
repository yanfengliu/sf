// The moving city: traffic, the cable cars and the people, stepped from one clock.
import * as THREE from 'three';
import { cableCar, cableCarModel } from '../assets/cablecar.js';
import { prepareCars } from '../assets/cars.js';
import { placed } from '../objects.js';
import { Traffic } from './traffic.js';
import { folk } from './folk.js';

// The cable cars on the line: number, direction and how far along the track they start.
const CABLE = [{ number: 23, north: false, s: 545 }, { number: 19, north: true, s: 250 }, { number: 9, north: true, s: 700 }];
export const prepareCableCars = () => Promise.all(CABLE.map(c => cableCarModel(c.number)));
export async function traffic(sf, engine) {
  const [D] = await Promise.all([placed(), prepareCars()]), T = new Traffic(sf, engine, D, { cable: CABLE }); sf.pick(T.find);
  // the car rests on its two trucks, 2.585 m ahead of and 1.16 m behind its middle
  const A = {}, B = {}, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), cars = await Promise.all(T.cable.map(async c => ({ c, actor: await cableCar(engine, { number: c.cable }), matrix: new THREE.Matrix4() })));
  const place = o => { const { c } = o, s = c.was.on && c.on ? THREE.MathUtils.lerp(c.was.run, c.now.run, T.a) - c.run + c.s : c.s, f = c.lane.at(s + 2.585, A), r = c.lane.at(s - 1.16, B); Z.set(r.x - f.x, r.y - f.y, r.z - f.z).normalize(); X.set(0, 1, 0).cross(Z).normalize(); Y.crossVectors(Z, X); const t = 2.585 / 3.745; o.matrix.makeBasis(X, Y, Z).setPosition(f.x + (r.x - f.x) * t, f.y + (r.y - f.y) * t + 0.012, f.z + (r.z - f.z) * t); if (!c.on) o.matrix.elements[13] -= 500; };
  T.update(0, sf.clock); cars.forEach(place); return { T, cars, update(dt, clock) { T.update(dt, clock); for (const o of cars) { place(o); o.actor.set(o.matrix, dt, engine.camera, o.c.run); } } };
}
export async function people(sf, engine) { const D = await placed(), C = await folk(sf, engine, { D, steps: sf.steps, cable: sf.dress.traffic?.cars ?? [] }); sf.pick(C.find); return C; }
