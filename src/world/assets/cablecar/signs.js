// Everything written in the open part of a Powell car, from the sheet of prints.js, with what it is written on: varnished oak, enamelled iron, paper behind glass, brass. body.js leaves its own lettering out of the bare car.
import { D } from './util.js';
import { FACE } from './wall.js';
import { lie } from './prints.js';
import { move, turnY, chain, oblong, steps } from '../cars/fine.js';
import { board, screw } from './pieces.js';

const { PI, sin, cos } = Math;
// A piece of the sheet, w wide and h high, at p: X the way one reads, Y up the letters
const lay = (f, X, Y, p, w, h, k) => { const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; f.at([0, 1, 2].flatMap(r => [X[r], Y[r], Z[r], p[r]]), () => f.card(w, h, lie(k))); };
export function signs(f, C) {
  // Painted on the posts, to be read from the street downwards, and on the beams under the eaves, to be read from the benches
  f.now = C.paint; for (const s of [-1, 1]) for (const z of D.posts) lay(f, [0, -1, 0], [0, 0, -s], [s * (D.postX - 0.036 + 0.0284), 2.285, z], 0.230, 0.0281, 'hold');
  for (const s of [-1, 1]) for (const z of [-1.25, -2.115, -2.965]) lay(f, [0, 0, s], [0, 1, 0], [s * 0.9996, 2.543, z], 0.250, 0.0601, 'danger');
  // On the wall of the cabin, for whoever stands before it. All of this looks forward: x runs to the left there
  const wall = -FACE + 0.0004, X = [-1, 0, 0], Y = [0, 1, 0], on = (x, y, w, h, k, out = 0) => lay(f, X, Y, [x, y, -(wall + out)], w, h, k), facing = (x, y, out = 0) => chain(move(x, y, -(wall + out)), turnY(PI));
  on(0, 2.7625, 0.110, 0.055, 'number', 0.0002);
  { const x = 0.745, y = 1.262, w = 0.340, h = 0.2116; f.now = C.black; f.at(facing(x, y), () => f.slab(oblong(w, h, 0.0100, 6), 0.0022, { r: 0.0008, back: 0 })); f.now = C.paint; on(x, y, w - 0.0014, h - 0.0014, 'talk', 0.0025); f.now = C.brass; for (const k of [-1, 1]) f.at(facing(x + k * 0.145, y, 0.0024), () => screw(f, 0.0056, { turn: 0.7 * k + 0.2 })); }
  { const x = -0.592, y = 1.250, w = 0.240, h = 0.360, b = 0.026, d = 0.017; for (const [a, c, l, up] of [[0, h / 2 + b / 2, w + 2 * b, 0], [0, -h / 2 - b / 2, w + 2 * b, 0], [w / 2 + b / 2, 0, h, 1], [-w / 2 - b / 2, 0, h, 1]]) { f.now = C.oak; f.at(chain(move(x + a, y + c, -(wall + d / 2)), up ? [0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0] : move(0, 0, 0)), () => board(f, l - 0.0006, b, d, { r: 0.0042, seg: 3, no: 171 + (a * 100 | 0) + (c > 0 ? 3 : 0) })); } f.now = C.glazed; on(x, y, w, h, 'route', 0.006); f.now = C.brass; for (const i of [-1, 1]) for (const j of [-1, 1]) f.at(facing(x + i * (w + b) / 2, y + j * (h + b) / 2, d), () => screw(f, 0.0042, { turn: i + j * 2, sides: 10 })); }
  f.now = C.paint; on(-0.895, 1.180, 0.250, 0.1167, 'chalk', 0.0002);
  { const x = 0.76, y = 2.4145, w = 0.080, h = 0.050, oval = steps(0, 1, 40).slice(0, 40).map(t => [cos(t * 2 * PI) * w / 2, sin(t * 2 * PI) * h / 2]); f.now = C.brass; f.at(facing(x, y), () => f.slab(oval, 0.0024, { r: 0.0009, back: 0 })); f.now = C.paint; on(x, y, w * 0.97, h * 0.97, 'plate', 0.0027); }
  return f;
}
