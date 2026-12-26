// San Francisco Museum of Modern Art: axes, colours and surfaces shared by the brick building of 1995 (brick.js) and the white extension of 2016 (wing.js).
// Axes: x along Third Street to the south-east, z towards the street, y above the sea; the origin is the middle of the front at Third Street.
import { plain, win } from '../../../src/world/assets/landmarks/styles.js';

export const O = [1634.4, 1745.5], TURN = -0.782;
export const at = (x, z) => [O[0] + x * Math.cos(TURN) + z * Math.sin(TURN), O[1] - x * Math.sin(TURN) + z * Math.cos(TURN)];
export const BRICK = 0x744630, COURSE = 0x703b1f, PALE = 0xcbcac6, DARK = 0x2c2c2e, STONE = 0xbab9b3, NIGHT = 0x222324; // COURSE: the bricks alone; with their pale mortar they come out as BRICK
export const BACK = -49.1, EAST = 77.3; // the extension begins behind the brick building and ends at Howard Street
// a value read off a list of [place, value]
export const line = (T, q) => { let i = 0; while (i < T.length - 2 && q > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], k = Math.min(1, Math.max(0, (q - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; };

// Brick, with everything that is cut into it: grooves right across, rows of upright slots, single holes, toothed corners. Spacings counted in two photographs.
const bond = { kind: 'brick', joint: [0.215, 0.076, 0.011, 0.3], weather: [0.08, 0.1, 0.1, 0], glass: '#120d0b', frame: '#2b1c15', shine: 0, bar: [0, 0], blinds: 0, lit: 0, tilt: 0, rough: 0.9 };
export const GROOVE = 0.967, ROW = 0.437, HOLE = [1.5, 1.275], SLOT = 0.163, TOOTH = [0.55, 0.2], PANE = 0.68;
win('moSteps', { cell: [6, GROOVE], open: [-0.02, 0, 1.02, 0.065], depth: 0.05, ...bond });
win('moRows', { cell: [6, ROW], open: [-0.02, 0, 1.02, 0.13], depth: 0.05, ...bond });
win('moDots', { cell: HOLE, open: [0.44, 0.44, 0.56, 0.56], depth: 0.1, ...bond });
win('moSlots', { cell: [SLOT, 0.36], open: [0.24, 0, 0.76, 1], depth: 0.05, ...bond });
win('moTooth', { cell: TOOTH, open: [0, 0, 1, 0.45], depth: 0.05, ...bond });
// White panels of the extension: rippled ones with fine upright joints; the same seen from afar, where the ripples are only lines; smooth ones
const pale = [0.04, 0.08, 0.03, 0];
plain('moFrp', 'concrete', { joint: [1.65, 0, 0.012, 0.25], weather: pale });
plain('moFar', 'concrete', { joint: [6.6, 1.04, 0.05, 0.12], weather: pale });
plain('moPanel', 'concrete', { joint: [1.65, 4.6, 0.014, 0.25], weather: pale });
// Glass: window bands, the slit in the cylinder with its black frame, the halls on the ground floor (lit: 3 and more is one hall behind the whole wall)
win('moGlass', { cell: [1.65, 2.3], open: [0.012, 0.03, 0.988, 0.97], depth: 0.07, glass: '#4c706c', shine: 0.55, frame: '#a9aca6', bar: [0, 0], blinds: 0.1, lit: 0.55, tilt: 0.012, rough: 0.05, kind: 'metal' });
win('moSlit', { cell: [0.8, PANE], open: [0.14, 0.05, 0.86, 0.95], depth: 0.06, glass: '#41605f', shine: 0.5, frame: '#1b1d1e', bar: [0, 0], blinds: 0, lit: 0.6, tilt: 0.01, rough: 0.05, kind: 'metal' });
win('moBase', { cell: [2.35, 7.6], open: [0.012, 0.01, 0.988, 0.99], depth: 0.1, panes: [1, 2], bar: [0.03, 0.03], glass: '#40504d', shine: 0.45, frame: '#8d918c', blinds: 0, lit: 3.18, tilt: 0.01, rough: 0.05, kind: 'metal' });
