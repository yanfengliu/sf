// Shot 1 of the minute, eight bars: in at the open front window of a Chinese family's flat, through the living room, the hall and the kitchen, and out of its window exactly where the beat of the song comes in; then slowly up out of the yard until the city lies behind the roofs.
// Everybody in there is busy long before the lens comes and goes on after it has left, and nobody looks at it (../family.mjs).
import { family } from '../family.mjs'; import { add, camera, dial, leg, line, mul, pace } from './way.mjs';
const { min, max } = Math;
export const WINDOW = 11.25, LENS = 23, DAY = 268, HOUR = 16.7; // first beat of bar 7; millimetres; Friday, 25 September 2026, the day of the Mid-Autumn Festival. At 16:42 the sun stands 26 degrees high in the southwest by west: straight into the front window and deep into the room behind it
const W0 = [-281.41, 47.20, -70.45], U = [-0.8433, 0.0065, 0.5425], LEFT = [.5446, 0, .8387], flat = (u, l = 0, y = 0) => add(W0, mul(U, u), mul(LEFT, l), [0, y, 0]); // the kitchen window of house 77; the line from there to its living room window, which stands 13.9 m along it; and across that line, to our right
// Metres along the line between the two windows, to the right of it, above the sill, and how much room there is
const ROOMS = [[-.6, -.02, .2], [-.25, -.05, .12], [-.08, -.08, .08], [.07, -.12, .06], [.27, -.17, .05], [.58, -.22, .05], [1.05, -.24, .05], [1.65, -.17, .05], [2.5, -.06, .06], [3.6, 0, .08], [4.75, 0, .09], [5.85, 0, .09], [6.9, 0, .09], [7.85, .04, .1], [8.6, .09, .11], [9.35, .13, .12], [10.15, .14, .13], [11.1, .1, .12], [12.25, .0, .1], [13.3, -.1, .06], [13.9, -.13, .03], [14.5, -.14, .04], [15.3, -.1, .08], [16, -.04, .11]];
export function home({ long = 15, more = .6 } = {}) {
  const END = long + more, rooms = line(ROOMS, false), START = 15.75, along = pace([[0, 1.05], [1.4, 1.2], [2.6, 1.45], [4.6, 1.55], [6.1, 1.65], [8.1, 1.62], [9.6, 1.36], [10.6, 1.3], [WINDOW, 1.36]]), k = START / along.long, inside = t => START - along(t) * k; // it starts as far before the house as the neighbours' wall allows
  const yard = leg([[-281.83, 0, -70.18], [-281.41, 0, -70.45], [-280.4, 0, -71.07], [-279.45, 0, -71.75], [-278.72, 0, -72.68], [-278.26, 0, -73.8], [-277.92, 0, -75.02], [-277.5, 0, -76.3], [-277, 0, -77.6], [-276.35, 0, -78.9], [-275.6, 0, -80.1]]), on = pace([[WINDOW, 1.36 * k], [WINDOW + 1, 1.55], [WINDOW + 2, 1.8], [WINDOW + 3, 2.1], [END, 2.5]]), up = pace([[WINDOW, .02], [WINDOW + .3, .16], [WINDOW + .8, .8], [WINDOW + 1.8, 2.25], [WINDOW + 2.8, 3.6], [WINDOW + 3.75, 4.75], [END, 5.5]]), way = []; // like a crane: metres over the yard, and metres up, between the neighbours' wall on the left and the boughs of the tree on the right
  for (let t = 0; t < WINDOW - .02; t += .1) { const u = inside(t); way.push([t, ...flat(u, ...rooms(u)), min(max(.012, .012 + .02 * min(max(0, u - .6), max(0, 13 - u))), .05), u > 13 ? 1.2 + .4 * (u - 13) : u < 1.6 ? .9 + max(0, -u) : min(2.6, .9 + .5 * (u - 1.6), 1.2 + .6 * (13 - u))]); }
  for (let t = WINDOW + .05; t <= END + 1e-6; t += .1) { const m = on(t), h = up(t), [x, , z] = yard(.5 + m); way.push([t, x, 47.235 + h, z, .015 + .05 * min(m + h, 6), min(m + h + 1, 9)]); }
  const looks = [[0, 57, -3.5, .5], [1.2, 57, -6, .8], [2.3, 58.5, -12, 1], [3.3, 59, -13.5, 1], [4.3, 57.5, -10, 1], [5.3, 57, -5, 1], [6.5, 57, -3.5, 1], [7.7, 57.5, -4.5, 1], [9, 58.5, -6, 1], [10, 58, -4, 1], [10.8, 57.2, -.5, 1], [11.6, 57.4, 2.6, 1.2], [12.5, 58.6, 4.6, 1.5], [13.4, 61.5, 4, 1.5], [14.3, 65.5, 2.2, 1.5], [END, 70, .2, 1.5]];
  const C = camera({ way, looks, from: 0, to: END, lens: LENS }), P = C.points;
  dial(P, 'hold', [[0, .6], [1.3, .6], [2.4, .5], [WINDOW - 1, .5], [WINDOW, .4], [WINDOW + 1.2, .12]]); dial(P, 'lift', [[0, .5], [1.2, .5], [2.2, .28], [2.6, .25], [6.6, .3], [WINDOW - 1, .25], [WINDOW, .15], [WINDOW + 1.2, .08]]); dial(P, 'ev', [[0, 0], [5.6, .1], [8.6, .2], [WINDOW - .6, .1], [WINDOW + .4, -.2], [WINDOW + 1.9, -.35]]); dial(P, 'crisp', [[0, 1], [WINDOW + 1.6, 1], [WINDOW + 2.6, 0]]);
  const cast = {
    ...family({ KITCHEN: WINDOW }),
    terrace: { kind: 'person', who: 'Business_Male_07', does: 'coffee', at: [-265.842, 55.22, -84.92], faces: 178.9, drop: .51, on: { table: .74, reach: .5, back: .17 }, from: WINDOW - 2, to: END + 2, seed: 92 },
    stairs: { kind: 'person', who: 'Sports_Male_04', at: [-278.67, 49.74, -79.83], faces: 80.6, does: 'drink', from: WINDOW - 2, to: END + 1, seed: 91 },
  };
  return { ...C, cast, inside, film: { name: 'A home', day: DAY, hour: HOUR, length: END, camera: P, cast } };
}
