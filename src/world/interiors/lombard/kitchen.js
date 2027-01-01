// The kitchen of the flat: what stands, lies and hangs in it. node tools/film/flight.mjs flies in through the hall door and out at the window over the butcher's table.
import { M } from '../looks.js';
import { KITCHEN } from './plan.js';

export function kitchen({ L, P, F, add, in_, near, rm, seat, use }) {
  // Kitchen: an old butcher's table before the window in place of two cupboards; on it the tea is made. The eating table moves out of the way.
  const K = in_(KITCHEN); for (const x of [5970, 5230]) rm(near(K, 'counter', x, 12465));
  add(KITCHEN, 'block', [6005, 12365], [-1, 0], 810, 810, 910);
  use(KITCHEN, 'cook', [5440, 12280], [1, 0], { piece: 'block', what: 'tea' });
  L.close.push({ kind: 'brew', room: KITCHEN, at: [5440, 12280], n: [1, 0], top: [-0.32, 0.49, -0.97, -0.16] }); // kettle and pot, close/brew.js. at: where whoever pours stands, n: where they look, top: the edges of the table in their frame (left, right, far, near), metres
  const T = near(K, 'table', 5211, 11458); T.at = [4480, 11110]; T.lay = 'feast'; for (const [x, z, X, Z] of [[5716, 11733, 4985, 11385], [5716, 11183, 4985, 10835], [4706, 11733, 3975, 11385], [4706, 11183, 3975, 10835]]) seat(near(K, 'chair', x, z), [X, Z]);
  // Three chairs of one set, dark and rubbed, each with the cushion that was left; the fourth is a find from the street and was painted white once
  [[4985, 11385, 0.03, 0.02], [4985, 10835, 0.05, 0.62], [3975, 11385, 0.34, 0.30, 'plain'], [3975, 10835, 0.02, 0.44]].forEach(([x, z, wood, hue, style = 'classic']) => { near(K, 'chair', x, z).taste = { wood, hue, style }; });
  // The room is painted a warm white, with white tiles as high as the worktops need them and a row of blue ones on top (looks.js, finish).
  Object.assign(L.paint, { [KITCHEN]: { wall: { id: M.PAINT, col: '#f4eedf', s: [31, 90] }, low: { h: 1.242, col: '#f2efe6', tile: [54, 0], row: { from: 1.188, col: '#34608f', tile: [27, 0] }, cap: null }, floor: { id: M.STRIP, col: '#a87a4b', s: [137, 83, 92, 0] } } });
  // A lamp over the table that somebody has switched on, as on every afternoon; the one on the ceiling is off.
  Object.assign(P.zones[KITCHEN], { lit: true, lux: 150, tint: [1.44, 0.93, 0.50] }); near(K, 'lamp', 5502, 10160).off = true; add(KITCHEN, 'lamp', [4480, 11110], [0, 1], 460, 460, 700, { style: 'cap', hang: 1640, wide: 400, low: 0, col: '#e4d9bf' });
  // An old gas range against the long wall, where it is seen from the window and from the door; a cupboard stands where it was. The cupboard in the recess is an old hutch with plates in it.
  { const S = near(K, 'range', 7625, 11120), u = F.uses.find(u => u.room === KITCHEN && u.kind === 'cook' && u.piece === 'range'); S.at = [4020, 10010]; S.n = [1, 0]; Object.assign(S, { w: 840, d: 640, h: 920, style: 'old', pots: [['soup', 0, 0.5], ['steamer', 2, 0.3], ['woklid', 3, 0.2]], shelf: false, hour: 16.7 }); if (u) { u.at = [4660, 10010]; u.n = [-1, 0]; }
    add(KITCHEN, 'counter', [7625, 11120], [-1, 0], 760, 620, 910, { style: near(K, 'counter', 7625, 11830).style, v: 0.52 }); for (const p of in_(KITCHEN)) if (p.kind === 'counter' || p.kind === 'sink') p.bare = true; Object.assign(near(K, 'uppers', 7770, 11120), { hood: false, y: 1400, h: 720 }); Object.assign(near(K, 'cabinet', 3278, 9100), { style: 'hutch', col: '#8fa79b' }); rm(near(K, 'clock', 3722, 9985)); }
  // The long wall behind stove and table: whatever a family hangs up where it cooks and eats (lived.js). From the window: a calendar, drawings, a clock, an open shelf with its radio plugged in below, pans over the stove. The corner beside the window stays bare, there the steam has to show.
  { const at = (x, n) => (kind, z, y, w, h, d, spread, more) => add(KITCHEN, kind, [x + d / 2, z], n, w, d, h, { y, flat: true, spread, ...more }), on = at(3700, [1, 0]), back = at(3063, [1, 0]), TURN = Math.PI / 180, near8 = [0.08, 0.08, 0.08];
    on('openshelf', 11010, 1400, 1240, 430, 170, [0.22, 0.42, 0.50], { plug: [-0.700, -0.277] }); on('hookrail', 10010, 1490, 640, 60, 60, [0.10, 0.50, 0.12], { hang: ['ladle', null, 'whisk', null, 'ladle'] }); on('plate', 9622, 1285, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'switch', gang: 1 }); on('plate', 11710, 1045, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'socket' }); on('calendar', 12215, 1500, 230, 330, 10, near8);
    on('clock', 11915, 1650, 250, 250, 45, [0.10, 0.12, 0.10], { style: 'kitchen', hour: 16.7 }); on('drawing', 12165, 1275, 297, 210, 6, near8, { what: 'house', a: -2.5 * TURN, loose: [1, -1], v: 0.61 }); on('drawing', 11885, 1300, 210, 297, 6, near8, { what: 'sea', a: 3 * TURN, loose: [-1, -1], v: 0.23 }); on('drawing', 11475, 900, 297, 210, 6, near8, { what: 'car', a: 1.5 * TURN, loose: [1, 1], v: 0.84 });
    on('spicerack', 12545, 1345, 285, 270, 85, [0.10, 0.12, 0.06]); back('hookrail', 8492, 1620, 240, 60, 60, [0.16, 0.90, 0.10], { hang: ['apron', null] }); }
  // Over the range a hood with its lamp; what is used every day stands on the shelf of the range.
  add(KITCHEN, 'hood', [3952, 10010], [1, 0], 780, 500, 300, { y: 1560, lamp: true, power: 0.16 });
  const stock = (at, n, w, d, y, list, more) => add(KITCHEN, 'pantry', at, n, w, d, 300, { y, list, ...more });
  stock([3756, 10010], [1, 0], 800, 108, 1135, [['bottle', -330, 0, 0.3, 'oil'], ['bottle', -240, 6, 1.1, 'wine'], ['salt', -140, 4, 0.4], ['bottle', 60, 0, 0.2, 'sesame'], ['bottle', 140, 4, 0.9, 'vinegar'], ['bottle', 225, -2, 0.1, 'soy'], ['bottle', 310, 4, 2.0, 'dark']]);
  // The worktop from the refrigerator to the window: what is dry first, then what is being cut, then what drips
  stock([7625, 10890], [-1, 0], 700, 620, 910, [['waterpot', -215, -120, 0.10], ['cooker', 100, -60, -0.12], ['jar', 330, -215, 0, 0.050, 0.190, 'mushrooms', '#a33a2c', 0.9], ['jar', 335, -100, 0.4, 0.040, 0.128, 'dates', '#3f5f4a', 0.7]], { cables: [[[-215, 30, -222], [-260, 6, -262], [-180, 8, -285], [-60, 60, -296], [-40, 190, -300]], [[100, 24, -215], [60, 6, -250], [10, 10, -282], [-10, 90, -298], [-16, 190, -300]]] });
  stock([7625, 11600], [-1, 0], 700, 620, 910, [['jar', -290, -205, 0.3, 0.046, 0.160, 'sugar', '#b9b9b4', 0.8], ['jar', -190, -218, 0, 0.052, 0.215, 'rice', '#a33a2c', 0.85], ['caddy', -80, -210, 0.15, 0.048, 0.125], ['bottle', 20, -225, 0, 'oyster'], ['block', 60, 40, 0.35], ['garlic', 200, -165, 0.5], ['chopsticks', 290, -235, 0], ['greens', 360, 60, 0.4]]);
  stock([7630, 12420], [0, -1], 620, 600, 910, [['drying', -10, -50, 0], ['washing', 220, 185, 0.2]]);
  // On the butcher's table, beyond the pot that is being filled: the tray with the cups, the tin the tea came out of, a plate
  stock([6005, 12365], [-1, 0], 800, 800, 910, [['tray', -195, -212, 0.10], ['caddy', 150, -190, 0.35, 0.043, 0.128, '#7d2f26', '#c8a04a'], ['bite', 262, -66, 0.6], ['shade', -85, 145], ['shade', -285, 235, 0, 0.050, 0.016]]);
  // The built-in cupboards are those of the house, painted over and over (cupboards.js). One door of the wall cupboards never stays shut. On the front of the sink a rail for the towel
  for (const p of in_(KITCHEN)) { const s = { counter: 'base', sink: 'sink', uppers: 'wall' }[p.kind]; if (!s) continue; Object.assign(p, { kind: 'cupboard', sort: s, was: p.kind }); if (s === 'sink') Object.assign(p, { rail: [-0.20, 0.22, 0.790, 0.318], post: -1 }); }
  Object.assign(near(K, 'cupboard', 7770, 11120), { ajar: [0, 0.25, 1], which: [0, 1] }); Object.assign(near(K, 'cupboard', 7625, 11120), { pulled: 1 }); near(K, 'cupboard', 7625, 11830).which = [1, 0];
  // Beside the way into the hall what one takes along when one goes out.
  add(KITCHEN, 'coats', [3270, 7570], [0, 1], 400, 60, 90, { y: 1690, flat: true, spread: [0.12, 1.20, 0.10], list: [['coat', -5, { len: 1.06, wide: 0.72, col: '#3a463c', seed: 2.1 }], ['coat', 165, { len: 0.62, wide: 0.52, col: '#d8a21c', rain: true, hood: true, seed: 4.4, lining: '#7a6a3a' }], ['hat', -5, { out: 0.095 }]], under: [[85, 140, 0.58, '#b3261e', 0.1]] });
}
