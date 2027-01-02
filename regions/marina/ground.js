import { HEDGE, ISLAND, KERB, LAKESIDE, LAWNSIDE, PAVED, STEPS, W, ribbon } from './palace-plan.js';
import { FLOOR, MAPPED, TOPS } from './tunnel-tops.js';

// The grounds of the Palace of Fine Arts (plan and sources: palace-plan.js). The ground keeps the heights of the survey and only gets its paths, beds and courts; the island in the lagoon is not in the survey's shore and has a height of its own.
const lay = P => P.map(p => W(...p)), LOOK = {
  light: { stone: 'concrete', colour: '#8f8677', size: [3.05, 3.05], joint: 0.012, vary: 0.12, turn: -99.45 }, asphalt: { stone: 'concrete', colour: '#4d4b47', size: 0 }, bark: { stone: 'mulch', colour: '#574839' }, sand: { stone: 'gravel', colour: '#8c7d66' }, lawn: 'lawn',
};
const kerb = { stone: 'concrete', colour: '#8f8674', size: 0 }, bank = { stone: 'soil', colour: '#544532' };

// asphalt: the paths were sealed anew and are smooth, unlike the crushed stone of the streets, so they are drawn as dark concrete.
const LAWN = [ribbon(LAWNSIDE, 6), ribbon(LAKESIDE.slice(0, 9), 5), ribbon(LAKESIDE.slice(-9), 5), ribbon([[40.7, 116], [40.7, 125]], 6), ribbon([[73, 111.5], [77.3, 116], [82, 119], [91, 120.6], [102, 122], [108, 123]], 6.4), ribbon([[118.5, 39.9], [129.8, 40], [137, 42.6]], 6), [[-44, -25], [-31, -26], [-28, -13], [-40, -9]], [[31, -26], [44, -25], [40, -9], [28, -13]], [[-131, 0], [-114, 8], [-111, 19], [-126, 19]]];
export default {
  areas: [
    ...FLOOR,
    ...LAWN.map(ring => ({ name: 'Palace of Fine Arts, lawn beside the paths', pave: 'lawn', ring: lay(ring) })), // the pictures the ground was read from show a pale fringe there
    ...PAVED.map(([kind, ring]) => ({ name: `Palace of Fine Arts, ${kind}`, pave: LOOK[kind], ring: lay(ring) })), { name: 'Palace of Fine Arts, under the hedge', pave: 'soil', ring: lay(HEDGE) },
    { name: 'Island in the lagoon', pave: { stone: 'soil', colour: '#5a4934' }, edge: bank, ring: lay(ISLAND), y: [W(61.4, 82, 1.74), W(77, 75.2, 1.78), W(99, 75.2, 1.78), W(114.4, 85.8, 1.76), W(101, 96.2, 1.78), W(78, 94, 1.76), W(76, 85, 2.25), W(90, 85.4, 2.6), W(104, 85.4, 2.3)] },
  ],
  yards: TOPS,
  walls: [{ line: lay(KERB), top: { over: 0.04 }, thick: 0.34, pave: kerb }],
  steps: STEPS.map(([x0, z0, x1, z1, wide, foot, head, n]) => ({ line: [W(x0, z0), W(x1, z1)], wide, foot, head, n, stone: 'concrete', cheeks: true })),
  drop: [MAPPED, { ring: lay([[-141, -20], [-141, 127], [143, 127], [143, 36], [124, 36], [116, 6], [96, -2], [0, -54], [-96, -2], [-112, 6], [-124, -14]]), what: ['paths', 'steps'] }, { ring: lay([[36, 113], [44, 113], [44, 131], [36, 131]]), what: 'paths' }],
};
