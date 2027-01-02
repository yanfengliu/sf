// Floors of the playgrounds that stood empty (play/lay.mjs): poured rubber in two or three colours, sand or bark, in the exact outlines of the open map.
import { grounds } from './play/plan.js';
import { floors, unpack } from './play/expand.js';
export default {
  areas: grounds.flatMap((g, i) => floors(unpack(g, i))).map(([ring, stone, colour]) => ({ name: 'Playground floor', ring, pave: stone === 'rubber' ? { stone, colour, size: 0, vary: 0.18 } : { stone, colour } })),
};
