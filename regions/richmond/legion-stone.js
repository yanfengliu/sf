import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win } from '../../src/world/assets/landmarks/kit.js';

// Legion of Honor: axes, surfaces, colours and profiles that its parts share.
// Everything is drawn at rest: x to the right as seen from the drive, z towards the drive, y metres above the sea; x = 0 is the axis through gateway, Thinker, pyramid, portico and rotunda. Fitted to the laser scan of 2023.
export const PLACE = frame(-7143.422, 1926.519, 131.28 * Math.PI / 180);

// ---- surfaces ----
// What rain finds to run down from: under the main cornice, under the string course over the columns, under the parapet, under the base of the long sides: [height, how far down].
const RUNS = [126.56, 2.1, 122.42, 0.9, 128.02, 0.85, 116.1, 1.6], STONE = { of: 'stone', bed: 0.6, pit: 0.28, sand: 0.5, mortar: 0.8, chip: 0.4, soot: 0.6, grow: 0.5 };
plain('lhStone', 'stone', { joint: [1.24, 0.305, 0.009, -0.13], weather: [0.07, 0.13, 0.05, 0], more: [1, 0.11, 0, 0.55, ...RUNS], fine: { ...STONE, foot: [116.6, 0.55] } }); // smooth ashlar, joints filled with light mortar
plain('lhChannel', 'stone', { joint: [0, 0.305, 0.02, 0.4], weather: [0.07, 0.13, 0.05, 0], more: [0, 0.11, 0, 0.45, ...RUNS], fine: { ...STONE, long: 1.24, groove: 0.014 } }); // courses with a channel between them
plain('lhBlock', 'stone', { joint: [1.24, 0.61, 0.026, 0.36], weather: [0.12, 0.2, 0.07, 0], more: [1, 0.13, 0, 0.6, ...RUNS], fine: { ...STONE, groove: 0.02, soot: 0.8, grow: 0.8, lichen: 0.3, foot: [112.4, 1.2] } }); // basement of the long sides
plain('lhStain', 'stone', { joint: [1.24, 0, 0.012, -0.16], weather: [0.24, 0.42, 0.1, 0], more: [0, 0.08, 0, 0.6, ...RUNS], fine: { ...STONE, bed: 0.4, soot: 0.7, grow: 0.9, lichen: 0.3, foot: [116.6, 0.3] } }); // what the rain hits: parapets, tops of cornices, the wall under the columns
plain('lhCarved', 'stone', { weather: [0.05, 0.1, 0.04, 0], more: [0, 0, 0, 0.4, ...RUNS], fine: { of: 'stone', bed: 0.3, pit: 0.15, sand: 0.6, soot: 0.5, grow: 0.7, foot: [116.6, 0.4] } }); // mouldings, capitals, reliefs
plain('lhShaft', 'stone', { weather: [0.1, 0.24, 0.07, 0], more: [0, 0, 0, 0.75, 121.5, 1.8, 121.5, 4.4], fine: { of: 'stone', bed: 0.28, pit: 0.1, sand: 0.6, soot: 0.5, grow: 0.5, foot: [117.05, 0.7] } }); // shafts of the columns
plain('lhPave', 'stone', { joint: [0.8, 0.8, 0.008, -0.3], weather: [0.04, 0, 0.03, 0], more: [0, 0.17, 0, 0], fine: { of: 'granite', size: 5, show: 0.6, rub: 0.15, mortar: 0.35, chip: 0.5, grow: 0.16, soot: 0.55 } }); // slabs of the court
win('lhBal', { cell: [0.17, 0.46], open: [0.22, 0.02, 0.78, 0.98], depth: 0.02, glass: '#6f6d66', frame: '#aca799', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'stone', weather: [0.08, 0.1, 0.05, 0] }); // balusters from far away
win('lhWin', { cell: [1.31, 3.16], open: [0.045, 0.02, 0.955, 0.985], depth: 0.03, panes: [2, 1], bar: [0.09, 0.02], glass: '#aab4b6', shine: 0.12, frame: '#c9c3ae', row: [0, 1], blinds: 0, lit: 0.08, tilt: 0.01, rough: 0.3, kind: 'stone', weather: [0.03, 0.04, 0, 0] }); // windows with drawn blinds
win('lhSky', { cell: [0.62, 2.2], open: [0.05, 0, 0.95, 1], depth: 0.01, glass: '#9aa19d', shine: 0.2, frame: '#b9b8ae', blinds: 0, lit: 0.05, tilt: 0.01, rough: 0.35, kind: 'metal', weather: [0.12, 0.1, 0.05, 0] }); // painted roof lights
plain('lhGranite', 'stone', { weather: [0.05, 0.05, 0.05, 0], more: [0, 0, 0, 0.6, 118.5, 1.25, 118.33, 0.9], fine: { of: 'granite', size: 7, show: 0.65, rub: 0.3, soot: 0.6, grow: 0.25, green: 0.7, foot: [116.9, 0.3] } }); // the Thinker's pedestal: coarse, pinkish
plain('lhBronze', 'metal', { weather: [0.3, 0.4, 0.12, 0], fine: { of: 'bronze', lump: 0.7, green: 0.6, wax: 0.55, soot: 0.2 } });
plain('lhCrag', 'rock', { weather: [0.24, 0.2, 0.2, 0] }); // the bronze rock under the Thinker: relief down to a centimetre
plain('lhCopper', 'metal', { joint: [0, 0.62, 0.012, 0.16], weather: [0.18, 0.3, 0.08, 0] });

// ---- colours (in even light) ----
export const C = { stone: 0xb9b4a6, carved: 0xb6b1a2, column: 0xb4b0a4, light: 0xc3beb0, plinth: 0xada89b, stain: 0x8b8779, top: 0x79766b, shade: 0x8f8a7c, granite: 0x938b7a, pave: 0x7b736a, foot: 0xb6b3a9, loggia: 0xc0b39b, bronze: 0x3b3a31, iron: 0x2b2c2a, sheet: 0xb1afa5, felt: 0x55544f, cream: 0xc9c3ae, dark: 0x23211d, white: 0xd6d4cc, verdigris: 0x9aa078 };
export { STY };

// ---- heights ----
export const Y = { foot: 110.8, floor: 116.77, court: 116.6, soffit: 121.78, string: 123, cornice: 127.14, parapet: 128.02 };
// ---- profiles: [out, height] from below ----
export const ARCHITRAVE = [[0, 121.78], [0, 121.915], [0.018, 121.92], [0.018, 122.075], [0.045, 122.1], [0.075, 122.155], [0.078, 122.2], [0, 122.205]];
export const FRIEZE = [[0, 122.2], [0, 122.45]];
export const STRING = [[0, 122.45], [0.03, 122.47], [0.075, 122.555], [0.11, 122.56], [0.11, 122.72], [0.46, 122.72], [0.46, 122.705], [0.47, 122.705], [0.47, 122.845], [0.485, 122.85], [0.5, 122.875], [0.545, 122.93]]; // dentil cubes hang under it
export const STRINGTOP = [[0.545, 122.93], [0.565, 122.96], [0.565, 123.0], [0.02, 123.03]];
export const PAVILION = [[0, 121.9], [0.02, 121.905], [0.02, 122], [0.04, 122.01], [0.04, 122.1], [0.085, 122.16], [0.085, 122.2], [0, 122.205]];
export const CORNICE = [[0, 126.56], [0.025, 126.575], [0.025, 126.6], [0.06, 126.65], [0.085, 126.66], [0.085, 126.71], [0.15, 126.77], [0.17, 126.78], [0.17, 126.815], [0.5, 126.83], [0.5, 126.815], [0.515, 126.815], [0.515, 126.965], [0.53, 126.97], [0.6, 127.04]];
export const CORNICETOP = [[0.6, 127.04], [0.645, 127.09], [0.667, 127.1], [0.667, 127.14], [0.07, 127.2]];
export const PARAPET = [[0.07, 127.19], [0.07, 128.02]];
export const SIDE = [[0, 125.68], [0.02, 125.685], [0.02, 125.79], [0.04, 125.795], [0.04, 125.94], [0.05, 125.95], [0.075, 126.02], [0.09, 126.06], [0.09, 126.11], [0, 126.13]];
export const BASE = [[0.277, 116.12], [0.317, 116.15], [0.317, 116.22], [0.3, 116.26], [0.24, 116.33], [0.05, 116.385], [0.02, 116.4]];

// ---- main lines of the right half ----
export const WALL = [[5.72, 3.45], [17.85, 3.45], [17.85, 50.72], [18.13, 50.72], [18.13, 51.545], [18.95, 51.545], [18.95, 51.82], [28.25, 51.82], [28.25, 51.545], [29.05, 51.545], [29.05, 50.72], [29.333, 50.72], [29.333, -34.26], [19.6, -34.26], [19.6, -34.34], [6.2, -34.34]]; // the rear front ends inside the rotunda
export const ORDER = [[5.7, 6.065], [15.205, 6.065], [15.205, 46.945], [4.88, 46.945], [4.88, 46.58], [2.36, 46.58], [2.36, 50.6], [4.88, 50.6], [4.88, 50.215], [17.92, 50.215]]; // face of the Ionic entablature: back, side and screen of the court, round the pier of the gateway, front screen
export const FRONT = [[17.92, 50.215], [17.92, 50.72], [18.13, 50.72], [18.13, 51.545], [18.95, 51.545], [18.95, 51.82], [28.25, 51.82], [28.25, 51.5]]; // the same height running on over the pavilion
export const SIDEROW = Array.from({ length: 24 }, (_, k) => 5.78 + 1.8025 * k), FRONTROW = Array.from({ length: 8 }, (_, k) => 5.35 + 1.7 * k), BACKROW = [13.7, 11.93, 10.15, 8.38, 6.6]; // axes of the columns
export const BACK = -32.75; // middle of the rotunda
// ---- the same lines and profiles with fewer corners, for the version that is seen from half a kilometre on ----
export const FARWALL = [[5.72, 3.45], [17.85, 3.45], [17.85, 50.72], [18.6, 50.72], [18.6, 51.82], [28.6, 51.82], [28.6, 50.72], [29.333, 50.72], [29.333, -34.3], [6.92, -34.34]], FARFRONT = [[17.92, 50.215], [17.92, 50.72], [18.6, 50.72], [18.6, 51.82], [28.6, 51.82], [28.6, 50.72]];
export const FARCORNICE = [[0, 126.56], [0.17, 126.8], [0.515, 126.82], [0.6, 127.04]], FARTOP = [[0.6, 127.04], [0.667, 127.14], [0.07, 127.2]], FARSIDE = [[0, 125.68], [0.09, 126.09], [0, 126.13]], FARSTRING = [[0, 122.2], [0, 122.45], [0.11, 122.62], [0.47, 122.715], [0.545, 122.93], [0.02, 123.03]];
