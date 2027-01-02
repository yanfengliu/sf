import * as THREE from 'three';
import { numbers } from './fine.numbers.js';

// Surface styles. A plain style is a material: joints, weathering and grain. A window style repeats a cell: an opening set back into the wall,
// with glass, mullions and an optional spandrel on the back plane. Sizes in metres, rectangles in fractions of the cell (x0, y0, x1, y1 from the bottom left).
const lin = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255].map(c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); };
export const KINDS = { concrete: 1, roof: 2, metal: 3, stone: 4, brick: 5, glass: 6, ribbed: 7, road: 8, rock: 9, cast: 10 };
export const PASSAGE = 1000; // from here on the light number of a window style means a passage behind the glass; no window gets there by itself
const LONG = 48, NOT = Array(12).fill(0); // numbers of a style: 36 that every shader of the landmarks knows, and 12 for the near versions (fine.js)
const rows = [new Float32Array(LONG)], ids = {}; export const STY = ids; const cells = {}; export const CELL = cells; export const OPEN = {}; // cell sizes and openings of the window styles
// Plain surfaces can keep a lamp on around the clock. Window styles use this slot for recess depth. more: up to 24 numbers of a kind that needs them (cast: landmarks/coit/look.js). fine: what the near version of a building adds to it, blocks, mortar, pores, crystals, patina, dirt (fine.js says which numbers there are).
const plain = (name, kind, { always = false, joint = [0, 0, 0, 0], weather = [0.1, 0.12, 0.08, 0], more = [], fine = null } = {}) => { ids[name] = rows.length; rows.push(Float32Array.from([0, 0, always ? 1 : 0, KINDS[kind], ...more, ...Array(24 - more.length).fill(0), ...joint, ...weather, ...(fine ? numbers(fine) : NOT)])); };
const win = (name, { cell, open, depth = 0.25, panes = [1, 1], bar = [0.05, 0.05], glass = '#1c2226', shine = 0, frame = '#c9c6bd', arch = 0, row = [0, 1], infill = 1, infillShine = 0, blinds = 0.25, lit = 0.35, passage = 0, painted = true, tilt = 0.012, rough = 0.07, kind = 'concrete', weather = [0.08, 0.1, 0.05, 0], joint = [0, 0, 0, 0] }) => {
  ids[name] = rows.length; cells[name] = cell; OPEN[name] = open; rows.push(Float32Array.from([cell[0], cell[1], depth, KINDS[kind], ...open, panes[0], panes[1], bar[0], bar[1], ...lin(glass), shine, ...lin(frame), arch, row[0], row[1], infill, infillShine, blinds, passage ? PASSAGE + passage + (painted ? 0 : 10) : lit, tilt, rough, ...joint, ...weather, ...NOT])); };

// lit: share of the windows that are lit at night, floor by floor as in offices; below 0: room by room, as in flats and hotels; 2: the moving picture round the crown of Salesforce Tower; 3 and more: one hall behind the whole wall, all of its panes alike, 3.5 = 15 candela per square metre.
// passage: instead of lit, a passage with painted walls behind the glass whose lamps burn day and night, 0.5 = 15 candela (Coit Tower). painted: false: its walls are plain and light, as in a lobby (the hall of the Palace of Fine Arts).
// Materials
plain('concrete', 'concrete', { weather: [0.14, 0.24, 0.12, 0] });
plain('roof', 'roof', { weather: [0.26, 0, 0.16, 0] });
plain('metal', 'metal', { weather: [0.07, 0.1, 0.04, 0] });
plain('stone', 'stone', { joint: [1.4, 0.7, 0.018, 0.22], weather: [0.1, 0.16, 0.08, 0] });
plain('brick', 'brick', { joint: [0.215, 0.076, 0.011, 0.3], weather: [0.16, 0.14, 0.2, 0] });
plain('glass', 'glass', { weather: [0, 0, 0, 0] });
plain('formwork', 'concrete', { joint: [0, 1.22, 0.05, 0.13], weather: [0.13, 0.26, 0.1, 0] });
plain('steel', 'metal', { joint: [3.05, 6.1, 0.05, 0.16], weather: [0.09, 0.13, 0.05, 0] });
plain('panel', 'concrete', { joint: [3.0, 3.6, 0.03, 0.2], weather: [0.06, 0.08, 0.04, 0] });
plain('seamed', 'ribbed', { joint: [0.45, 0, 0.045, 0.22], weather: [0.14, 0.1, 0.05, 0] });
plain('louvre', 'metal', { joint: [0, 0.42, 0.2, 0.42], weather: [0.03, 0.05, 0.02, 0] });
plain('tile', 'ribbed', { joint: [0.3, 0.42, 0.07, 0.3], weather: [0.2, 0.05, 0.16, 0] });
plain('dark', 'concrete', { weather: [0.1, 0, 0, 0] });
plain('smooth', 'metal', { weather: [0.03, 0.03, 0.01, 0] });
plain('timber', 'concrete', { joint: [0.34, 0, 0.06, 0.4], weather: [0.25, 0.3, 0.2, 0] });
plain('asphalt', 'concrete', { weather: [0.12, 0, 0.1, 0] });
// Roads: joint = [dash period, lane width, line width, dash share], last weather value = phase of the first line in lanes.
plain('lanes5', 'road', { joint: [14.6, 3.5, 0.14, 0.3], weather: [0.14, 0, 0.1, 0.5] });
plain('lanes6', 'road', { joint: [14.6, 3.15, 0.14, 0.3], weather: [0.14, 0, 0.1, 0] });
plain('plate', 'metal', { joint: [2.4, 4.6, 0.045, 0.14], weather: [0.1, 0.16, 0.05, 0] });
plain('flute', 'concrete', { weather: [0.09, 0.2, 0.07, 0] });
export { plain, win };
// A helper has a table of its own: it sends its rows along, and the page looks up which numbers they have here (context.js, play()).
export const table = rows; let known = null;
export function styleId(row) { known ??= new Map(); while (known.n !== rows.length) { const i = known.n ?? 0; const k = rows[i].join(); if (!known.has(k)) known.set(k, i); known.n = i + 1; } const k = row.join(); if (!known.has(k)) rows.push(Float32Array.from(row)); else return known.get(k); return styleId(row); }
// The table as a float texture, one style per row.
const MOST = 1024; let tex = null, filled = 0; // rows; landmarks that arrive later bring more of them
export function styleTexture() { if (!tex) { tex = new THREE.DataTexture(new Float32Array(MOST * LONG), LONG / 4, MOST, THREE.RGBAFormat, THREE.FloatType); tex.minFilter = tex.magFilter = THREE.NearestFilter; } if (rows.length > MOST) throw new Error('too many styles for landmarks'); if (filled < rows.length) { for (; filled < rows.length; filled++) tex.image.data.set(rows[filled], filled * LONG); tex.needsUpdate = true; } return tex; }
