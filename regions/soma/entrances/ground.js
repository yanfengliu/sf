// The ways down into the stations: holes in the sidewalk (plan.js). The ground falls with the flight, a little below the steps that kit.js draws; at the closed end a strip of sidewalk hangs free, and the flight goes on below it.
import { ALL, SLOPE, WALL, box, lay, outline, place, round, street } from './plan.js';
import * as WIDE from './plazas.plan.js'; // 16th and 24th Street Mission

const brick = { stone: 'brick', bond: 'herringbone', colour: '#8a6b60', other: '#73564d', share: 0.4, vary: 0.34, grout: '#6b625a' }, plain = { stone: 'concrete' }; // the brick is that of Market Street (src/world/ground/ways.js)
const dark = { stone: 'concrete', colour: '#5f5d58', size: 0 }, plate = { stone: 'concrete', colour: '#64676a', size: [1.22, 2.4], joint: 0.012, vary: 0.08 }, flag = { stone: 'granite', colour: '#55534f', size: [0.92, 0.92], joint: 0.006, vary: 0.25 };
const CONCRETE = new Set(['montgomery A4', 'montgomery A2', 'church N', 'church S']), DARK = new Set(['civic', 'vanness']);

// Beside these the strip of sidewalk between parapet and roadway is too narrow for the metre raster on which the curbs of the city are drawn (kerbs.js), so it is laid here: side of the street (v), measured curb, how far it reaches in under the old sidewalk.
const NARROW = { 'embarcadero B2': [-1, 2.8, 1.9], 'montgomery A4': [-1, 2.28, 1.3], 'powell B1': [-1, 2.68, 0.5], 'powell B3': [1, 2.68, 0.4], 'civic A2': [1, 2.65, 0.9], 'vanness NW': [1, 3.02, 0.6], 'vanness SW': [-1, 2.68, 1.1], 'vanness SE': [1, 2.93, 1.1], 'church S': [1, 2.45, 1.4], 'church N': [-1, 2.45, 1.3] }, CURB = { stone: 'concrete', colour: '#7d7b76', size: [0.18, 2.4], joint: 0.008, vary: 0.12 };
const strip = (e, key, y, pave) => {
  if (!NARROW[key]) return []; const [s, out, into] = NARROW[key], a = -e.front - 2.4, b = e.end + 3.4, V = place(e), at = l => l.map(([u, v]) => V(u, s * v)), slope = [y(a, -3), y(a, 3), y(b, 3), y(b, -3)], t = (out - into) * 0.9, k = t * (1 - 0.16 / (out - into));
  return [{ name: key + ', curb', clip: true, ring: at([[a, into], [a + t, out], [b - t, out], [b, into]]), y: slope, pave: CURB, edge: CURB }, { name: key + ', strip before the curb', clip: true, ring: at([[a - 0.03, into - 0.02], [a + k, out - 0.16], [b - k, out - 0.16], [b + 0.03, into - 0.02]]), y: slope, pave, edge: CURB }];
};

export const areas = [...WIDE.areas, ...ALL.flatMap(e => {
  const V = place(e), y = (u, v) => [...V(u, v), +street(e, u, v).toFixed(3)], fall = (u, v) => [...V(u, v), +(street(e, 0, v) - 0.24 - Math.min(SLOPE, 5.35 / (e.end - WALL)) * u).toFixed(3)]; // long flights have a landing, so the ground may fall less
  const key = `${e.station} ${e.name}`, w = e.half - WALL, L = e.end - WALL, a = e.end - (round(e) ? e.half : WALL) - 0.06, b = e.end + 2.6, o = e.half + 0.04;
  return [
    ...(CONCRETE.has(key) ? [] : [{ name: key + ', brick round about', only: 'raised', ring: lay(e, box(-6.5, -o - 3.5, b + 2.5, o + 3.5)), pave: brick }]),
    ...strip(e, key, y, CONCRETE.has(key) ? plain : brick),
    { name: key + ', landing', ring: lay(e, box(-e.front - 0.05, -w, 0.03, w)), pave: { ...(DARK.has(e.station) ? flag : plate), turn: (90 + e.turn) % 180 } },
    { name: key + ', sidewalk over the passage', ring: lay(e, box(a, -o, b, o)), y: [y(a, -o), y(a, o), y(b, o), y(b, -o)], hang: 0.3, melt: { line: lay(e, [[a, -o], [b, -o], [b, o], [a, o]]), wide: 1 }, pave: CONCRETE.has(key) ? plain : brick, edge: dark },
    { name: key + ', flight', clip: true, ring: lay(e, outline(e, WALL, 0)), y: [fall(0, -w), fall(0, w), fall(L, w), fall(L, -w)], pave: dark, edge: dark },
  ];
})];
export const drop = [...WIDE.drop, ...ALL.map(e => ({ ring: lay(e, outline(e, 0, -e.front)), what: ['steps', 'paths', 'lots', 'pits', 'drives'] }))];
