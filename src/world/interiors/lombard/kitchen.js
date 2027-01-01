// The kitchen of the flat: what stands, lies and hangs in it. node tools/film/flight.mjs flies in through the hall door and out at the window over the butcher's table.
import { M } from '../looks.js';
import { KITCHEN } from './plan.js';

export function kitchen({ L, P, F, add, in_, near, rm, seat, use }) {
  // Kitchen: an old butcher's table before the window in place of two cupboards; on it the coffee is made. The eating table moves out of the way.
  const K = in_(KITCHEN); for (const x of [5970, 5230]) rm(near(K, 'counter', x, 12465));
  add(KITCHEN, 'block', [6005, 12365], [-1, 0], 810, 810, 910);
  use(KITCHEN, 'cook', [5440, 12280], [1, 0], { piece: 'block', what: 'coffee' });
  L.close.push({ kind: 'brew', room: KITCHEN, at: [5440, 12280], n: [1, 0], top: [-0.32, 0.49, -0.97, -0.16] }); // coffee by hand. at: where whoever pours stands, n: where they look, top: the edges of the table in their frame (left, right, far, near), metres
  const T = near(K, 'table', 5211, 11458); T.at = [4480, 11110]; T.lay = 'breakfast'; for (const [x, z, X, Z] of [[5716, 11733, 4985, 11385], [5716, 11183, 4985, 10835], [4706, 11733, 3975, 11385], [4706, 11183, 3975, 10835]]) seat(near(K, 'chair', x, z), [X, Z]);
  // The room is painted a warm white, with white tiles as high as the worktops need them and a row of blue ones on top (looks.js, finish).
  Object.assign(L.paint, { [KITCHEN]: { wall: { id: M.PAINT, col: '#f4eedf', s: [31, 90] }, low: { h: 1.242, col: '#f2efe6', tile: [54, 0], row: { from: 1.188, col: '#34608f', tile: [27, 0] }, cap: null } } });
  // An old gas range against the long wall, where it is seen from the window and from the door; a cupboard stands where it was. The cupboard in the recess is an old hutch with plates in it.
  { const S = near(K, 'range', 7625, 11120), u = F.uses.find(u => u.room === KITCHEN && u.kind === 'cook' && u.piece === 'range'); S.at = [4020, 10010]; S.n = [1, 0]; Object.assign(S, { w: 840, d: 640, h: 920, style: 'old', pots: [['saucepan', 0, 2.4], ['skillet', 1, 0.3]], shelf: true, hour: 8.45 }); if (u) { u.at = [4660, 10010]; u.n = [-1, 0]; }
    add(KITCHEN, 'counter', [7625, 11120], [-1, 0], 760, 620, 910, { style: near(K, 'counter', 7625, 11830).style, v: 0.52 }); Object.assign(near(K, 'uppers', 7770, 11120), { hood: false, y: 1400, h: 720 }); Object.assign(near(K, 'cabinet', 3278, 9100), { style: 'hutch', col: '#8fa79b' }); rm(near(K, 'clock', 3722, 9985)); }
  // The long wall behind stove and table: whatever a family hangs up where it cooks and eats (lived.js). From the window: a calendar, drawings, a clock, an open shelf with its radio plugged in below, pans over the stove. The corner beside the window stays bare, there the steam has to show.
  { const at = (x, n) => (kind, z, y, w, h, d, spread, more) => add(KITCHEN, kind, [x + d / 2, z], n, w, d, h, { y, flat: true, spread, ...more }), on = at(3700, [1, 0]), back = at(3063, [1, 0]), TURN = Math.PI / 180, near8 = [0.08, 0.08, 0.08];
    on('openshelf', 11010, 1400, 1240, 430, 170, [0.22, 0.42, 0.50], { plug: [-0.700, -0.277] }); on('hookrail', 10010, 1660, 740, 60, 60, [0.10, 0.50, 0.12], { hang: ['copper pan', 'ladle', 'copper', 'whisk', 'colander'] }); on('plate', 9622, 1285, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'switch', gang: 1 }); on('plate', 11710, 1045, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'socket' }); on('calendar', 12215, 1500, 230, 330, 10, near8);
    on('clock', 11915, 1650, 250, 250, 45, [0.10, 0.12, 0.10], { style: 'kitchen', hour: 8.45 }); on('drawing', 12165, 1275, 297, 210, 6, near8, { what: 'house', a: -2.5 * TURN, loose: [1, -1], v: 0.61 }); on('drawing', 11885, 1300, 210, 297, 6, near8, { what: 'sea', a: 3 * TURN, loose: [-1, -1], v: 0.23 }); on('drawing', 11475, 900, 297, 210, 6, near8, { what: 'car', a: 1.5 * TURN, loose: [1, 1], v: 0.84 });
    on('spicerack', 12545, 1345, 285, 270, 85, [0.10, 0.12, 0.06]); back('hookrail', 8492, 1620, 240, 60, 60, [0.16, 0.90, 0.10], { hang: ['apron', null] }); }
  // Beside the way into the hall what one takes along when one goes out.
  add(KITCHEN, 'coats', [3270, 7570], [0, 1], 400, 60, 90, { y: 1690, flat: true, spread: [0.12, 1.20, 0.10], list: [['coat', -5, { len: 1.06, wide: 0.72, col: '#3a463c', seed: 2.1 }], ['coat', 165, { len: 0.62, wide: 0.52, col: '#d8a21c', rain: true, hood: true, seed: 4.4, lining: '#7a6a3a' }], ['hat', -5, { out: 0.095 }]], under: [[85, 140, 0.58, '#b3261e', 0.1]] });
}
