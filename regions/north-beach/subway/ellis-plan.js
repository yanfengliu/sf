import { run } from './flight.js';

// Origin at the upper landing shown on the pedestrian map. The building
// survey uses reversed axes with a slightly different angle.
export const AT = [1168.22, 1734.38], TURN = 9.42 * Math.PI / 180;
export const shop = [1156.75, 1728.75];
const c = Math.cos(TURN), s = Math.sin(TURN);
export const world = (u, v) => [AT[0] + c * u + s * v, AT[1] - s * u + c * v];
export const local = (x, z) => [c * (x - AT[0]) - s * (z - AT[1]), s * (x - AT[0]) + c * (z - AT[1])];
export const ring = P => P.map(p => world(...p));
export const rect = (a, b, x, z) => [[a, b], [x, b], [x, z], [a, z]];

// Keep the four active entrances on Ellis and at the corner. Set the
// public passage just north of the corner shop, beneath the upper floor.
export const back = -11.29, north = -6.16, south = -0.93, split = -4.04;
export const clear = 16.82, base = 12.99, low = 9.25;
// The street slopes south. Leave a level landing for both flights, then
// fan the last two metres of paving down to the existing pavement.
export const landing = 1.296, threshold = 3.174;
export const sill = v => 12.798 - 0.036 * v;
export const n = 22, start = -0.43, pitch = 0.319, end = start - (n - 1) * pitch;
export const yAt = i => base - (base - low) * i / n;
export const axis = -5.11, motor = -0.28, stop = motor - run(base - low);
export const width = 1.16;
export const edge = v => 3.081 + 0.00359 * (2.508 - v);
const A = [-23.44, 2.528], B = [-23.665, -17.378], C = [3.152, -17.226], D = [3.081, 2.508];
export const whole = [A, B, C, D];
export const recess = [[edge(north), north], [back, north], [back, south], [edge(south), south]];
export const lower = [A, B, C, ...recess, D];
export function deck(x, z) {
  const [u, v] = local(x, z);
  return u >= stop && u <= motor && v >= north && v < split
    ? base - (base - low) * (u - motor) / (stop - motor) : null;
}
