import { STY, plain, win, arc } from '../../../src/world/assets/landmarks/kit.js';

// City Hall as numbers. Everything is measured in the laser scan of 2023 (notes.md); heights are metres above the sea. The building's own axes: x east to Polk Street, z south to Grove Street, 0 under the lantern.
export const AT = [43.389, 2465.57, 0.16511]; // its place in the city and its turn
export const STONE = 0xbfbcb4, STONE2 = 0xb7b4ab, LEAD = 0x676663, GOLD = 0xdcae45, IRON = 0x2f434e, CREAM = 0xcfc9b6, ROOF = 0x726f66, SKIN = 0xc9c2ae, TIN = 0x74756f, BRONZE = 0x86693a, HALF = Math.PI / 2;

// Outlines of the south-eastern quarter from the middle of the south front round the corner to the eastern portico, left to right as seen from outside. The other quarters are its mirror images.
const bow = (cx, cz, r, a, b, n) => arc(cx, cz, r, r, a, b, n);
export const ground = n => [[0, 61.2], [22.4, 61.2], [22.4, 63.05], [39.42, 63.05], ...bow(41.9, 62, 2.58, 195.7, 259, n), [42.7, 59.47], [42.7, 57.85], [43.6, 57.85], [43.6, 48.2], [42.7, 48.2], [42.7, 14.4]]; // face of the rusticated storey
export const frieze = n => [[0, 60.9], [22.75, 60.9], [22.75, 62.7], [39.01, 62.7], ...bow(41.5, 61.9, 2.55, 192.5, 261, n), [42.35, 59.38], [42.35, 57.6], [43.2, 57.6], [43.2, 48.5], [42.35, 48.5], [42.35, 14.4]]; // face of architrave and frieze
export const attic = n => [[0, 60.85], [22, 60.85], [22, 61.3], [39.2, 61.3], ...bow(42.6, 63.1, 3.85, 207.5, 244.5, n), [40.92, 59.4], [40.92, 14.4]];
export const upper = [[0, 60.83], [22.6, 60.83], [22.6, 61.15], [39, 61.15], [39.93, 60.25], [40.9, 59.4], [40.9, 57.75], [42.65, 57.75], [42.65, 54.7], [41.65, 54.7], [41.65, 51.45], [42.65, 51.45], [42.65, 48.35], [40.9, 48.35], [40.9, 14.4]]; // walls behind the columns

// Bays: the window at x (as seen from outside, along the front) and its number, which decides blinds and lights; runs of them share a wall. South front: x east. East front: x = -z.
export const SOUTH = { mid: [{ x0: 2, x1: 18, x: [4, 8, 12, 16], i: 1 }, { x0: 18, x1: 22.4, x: [20.2], i: 5 }], wing: [{ x0: 24.85, x1: 36.85, x: [26.85, 30.85, 34.85], i: 7 }] };
export const EAST = { wing: [{ x0: -48.35, x1: -14.4, x: Array.from({ length: 8 }, (_, k) => -45.36 + 4 * k), i: 11 }], wing2: [{ x0: -54.7, x1: -51.45, x: [-53.1], i: 20 }] };
export const COLS = { east: Array.from({ length: 9 }, (_, k) => 15.36 + 4 * k), pav: [49.1, 50.85, 55.35, 57], south: [23.3, 24.85, 28.85, 32.85, 36.85, 38.4] };

// Kinds of windows: a wall style whose cell is one bay (4 m) by one storey (y0 to y1), and the opening w wide from sill to head, which the near version cuts out for good.
const kind = (name, y0, y1, w, sill, head, depth, opt) => { const h = y1 - y0; win(name, { cell: [4, h], open: [0.5 - w / 8, (sill - y0) / h, 0.5 + w / 8, (head - y0) / h], depth: 0.05, frame: '#cfcab9', glass: '#2a302f', shine: 0.13, blinds: 0.86, lit: 0.42, tilt: 0.01, rough: 0.09, kind: 'stone', weather: [0.07, 0.12, 0.05, 0], ...opt }); return { sty: STY[name], y0, y1, w, sill, head, depth }; };
export const W = {
  base: kind('chBase', 17.5, 21.62, 1.5, 18.7, 21, 0.5, { panes: [6, 3], bar: [0.045, 0.05], blinds: 0.15, lit: 0.5, frame: '#5d6060' }),
  low: kind('chLow', 22.9, 28, 2, 22.98, 26.95, 0.62, { panes: [2, 1], bar: [0.11, 0.12] }),
  main: kind('chMain', 28.4, 33.3, 1.8, 28.75, 32.4, 0.5, { panes: [2, 1], bar: [0.11, 0.12] }),
  high: kind('chHigh', 33.3, 37.5, 1.45, 34.1, 36.5, 0.45, { panes: [1, 2], bar: [0.11, 0.1] }),
  top: kind('chTop', 39.45, 42.25, 1.25, 40, 41.45, 0.3, { panes: [1, 2], bar: [0.09, 0.08] }),
};
win('chDrum', { cell: [5.99, 8.4], open: [0.308, 0.024, 0.692, 0.595], depth: 0.35, panes: [6, 7], bar: [0.07, 0.07], glass: '#2b2320', shine: 0.12, frame: '#4a3a30', blinds: 0, lit: 0, tilt: 0.02, rough: 0.2, kind: 'stone', weather: [0.07, 0.12, 0.05, 0] });
win('chPane', { cell: [1, 1], open: [0, 0, 1, 1], depth: 0.02, bar: [0.07, 0.07], glass: '#23292b', shine: 0.25, frame: '#b9b7ab', blinds: 0, lit: 0.95, tilt: 0.012, rough: 0.1, kind: 'metal', weather: [0.05, 0.05, 0, 0] }); // small panes of large arched windows, one a metre
win('chSky', { cell: [1.18, 2.4], open: [0.045, 0.02, 0.955, 0.98], depth: 0.02, glass: '#567b7a', shine: 0.25, frame: '#8fa29f', blinds: 0, lit: 0.22, tilt: 0.008, rough: 0.14, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
win('chBal', { cell: [4, 1.45], open: [0.125, 0.414, 0.875, 0.897], depth: 0.16, panes: [9, 1], bar: [0.17, 0], glass: '#4d4a44', shine: 0, frame: '#b3b0a7', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'stone', weather: [0.07, 0.12, 0.05, 0] }); // a balustrade as seen from afar: nine balusters between two posts
win('chIron', { cell: [2.46, 0.85], open: [0.03, 0.08, 0.97, 0.92], depth: 0.05, panes: [6, 2], bar: [0.09, 0.07], glass: '#33373a', shine: 0, frame: '#8a7a45', blinds: 0, lit: 0, tilt: 0, rough: 0.6, kind: 'metal', weather: [0.05, 0.05, 0, 0] }); // its gilded grilles
plain('chLead', 'stone', { joint: [0, 0.62, 0.02, 0.16], weather: [0.2, 0.42, 0.1, 0] }); // sheet lead gone dull, in level courses
