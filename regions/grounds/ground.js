// The ground of the open places that stood empty. Playgrounds (play/lay.mjs): poured rubber in two or three colours, sand or bark, in the outlines of the open map.
// Golf courses (golf/lay.mjs): fairways and rough repainted with grass of their own; greens with their collar, tee boxes raised a little and bunkers cut into the ground.
import { grounds } from './play/plan.js';
import { floors, unpack } from './play/expand.js';
import { golfGround } from './golf/expand.js';
const golf = golfGround();
export default {
  areas: [...grounds.flatMap((g, i) => floors(unpack(g, i))).map(([ring, stone, colour]) => ({ name: 'Playground floor', ring, pave: stone === 'rubber' ? { stone, colour, size: 0, vary: 0.18 } : { stone, colour } })), ...golf.areas],
  yards: golf.yards,
};
