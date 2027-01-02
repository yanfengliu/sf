// Where each picture lies on the four sheets of the flat (prints.webp, walls.webp, kitchen.webp, photos.webp), and how it gets onto a surface. The list is written by tools/bake/interiors/prints.mjs (prints.list.js): name: [which sheet: 0 prints, 1 walls, 2 kitchen (prints.kitchen.mjs, kitchen.list.js), 3 photos, left, top, right, bottom in shares of the sheet, width, height in metres].
import { M, byte } from '../looks.js';
import { KITCHEN } from './kitchen.list.js';
import { LIST as OWN } from './prints.list.js';

const LIST = { ...OWN, ...KITCHEN };

export const sizeOf = name => { const q = LIST[name]; return q ? [q[5], q[6]] : [0.1, 0.1]; }, has = name => name in LIST;
// (s, t) -> place on the sheet. s from left to right as somebody reads it, t from below to above. b.flip: the plan of this house is a mirror image, and writing has to be mirrored once more to be read.
export const uvOf = (b, name) => { const q = LIST[name] ?? [0, 0, 0, 0.0001, 0.0001]; return (s, t) => { const u = b.flip ? 1 - s : s; return [(q[1] + (q[3] - q[1]) * u) * 32, (q[4] + (q[2] - q[4]) * t) * 32]; }; };
// From now on the pen draws with that sheet. gloss: 0 matt paper to 1 glass; tint: what the picture is multiplied with
export const inkOf = (b, name, { gloss = 0.12, tint = '#ffffff' } = {}) => b.pen.mat(M.ART, tint, byte(b.R()), 8 + (LIST[name]?.[0] ?? 0), byte(gloss));
// A flat picture. o: its lower left corner for somebody who looks at it, ex: to the right, ey: up (metres, in the frame of the pen), n: the way it faces; nx, ny: cells, for the light to lie on
export function print(b, name, o, ex, ey, n, { nx = 1, ny = 1, ...more } = {}) { inkOf(b, name, more); b.pen.mesh(o, ex, ey, n, nx, ny, uvOf(b, name)); }
// A bent one: f(s, t) -> [x, y, z]. side: 1 or -1, which of its two sides carries the picture; see sheet() in pen.js
export function printed(b, name, f, nu, nv, { side = 1, ...more } = {}) { inkOf(b, name, more); b.pen.sheet(f, nu, nv, { turn: side, uv: uvOf(b, name) }); }
