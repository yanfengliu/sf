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
  // The varnish is gone where people have stood for forty years: before the sink, the range and the worktop, and on the way in from the hall. Along the walls and under the cupboards it has gone dark
  (L.worn ??= {})[KITCHEN] = (x, z, c) => { const spot = (u, v, a, b) => Math.exp(-(((x - u) / a) ** 2) - ((z - v) / b) ** 2), way = Math.exp(-(((x - (4060 + (z - 7600) * 0.34)) / 330) ** 2)) * (z < 11400 ? 1 : 0.3), q = 0.5 + 0.28 * Math.sin(x * 0.0061 + 1.7 * Math.sin(z * 0.0037)) + 0.22 * Math.sin(z * 0.0113 + 1.3 * Math.sin(x * 0.0079)), worn = Math.min(1, (0.95 * spot(6930, 11800, 420, 260) + 0.85 * spot(4700, 10010, 260, 430) + 0.60 * spot(6980, 11100, 240, 620) + 0.60 * spot(5330, 12230, 210, 330) + 0.45 * way) * (0.55 + 0.9 * q)), edge = Math.exp(-Math.max(0, Math.min(7245 - x, 12690 - z, x - 3790)) / 55), k = 1 - 0.30 * edge, g = (c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2); return c.map((v, i) => Math.min(255, (v + (g * [1.22, 1.13, 0.98][i] - v) * 0.62 * worn) * (1 + 0.14 * worn) * k)); };
  // A lamp over the table that somebody has switched on, as on every afternoon; the one on the ceiling is off.
  Object.assign(P.zones[KITCHEN], { lit: true, lux: 150, tint: [1.44, 0.93, 0.50] }); near(K, 'lamp', 5502, 10160).off = true; add(KITCHEN, 'lamp', [4480, 11110], [0, 1], 460, 460, 700, { style: 'cap', hang: 1640, wide: 400, low: 0, col: '#e4d9bf' });
  // Steam leaves the wok at its rim and the steamer through its lid (close/vapour.js); from: in the frame of the range
  L.close.push({ kind: 'vapour', room: KITCHEN, at: [4020, 10010], n: [1, 0], from: [[0.29, 1.030, 0.05, 0.036, 0.8], [-0.21, 1.180, 0.142, 0.075, 0.12]] });
  // An old gas range against the long wall, where it is seen from the window and from the door; a cupboard stands where it was. The cupboard in the recess is an old hutch with plates in it.
  { const S = near(K, 'range', 7625, 11120), u = F.uses.find(u => u.room === KITCHEN && u.kind === 'cook' && u.piece === 'range'); S.at = [4020, 10010]; S.n = [1, 0]; Object.assign(S, { w: 840, d: 640, h: 920, style: 'old', pots: [['soup', 0, 0.5], ['steamer', 2, 0.3], ['woklid', 3, 0.2]], shelf: false, hour: 16.7 }); if (u) { u.at = [4660, 10010]; u.n = [-1, 0]; }
    add(KITCHEN, 'counter', [7625, 11120], [-1, 0], 760, 620, 910, { style: near(K, 'counter', 7625, 11830).style, v: 0.52 }); for (const p of in_(KITCHEN)) if (p.kind === 'counter' || p.kind === 'sink') p.bare = true; Object.assign(near(K, 'uppers', 7770, 11120), { hood: false, y: 1400, h: 720 }); Object.assign(near(K, 'cabinet', 3278, 9100), { style: 'hutch', col: '#8fa79b' }); rm(near(K, 'clock', 3722, 9985)); }
  // The long wall behind stove and table: whatever a family hangs up where it cooks and eats (lived.js). From the window: a calendar, drawings, a clock, an open shelf with its radio plugged in below, pans over the stove. The corner beside the window stays bare, there the steam has to show.
  { const at = (x, n) => (kind, z, y, w, h, d, spread, more) => add(KITCHEN, kind, [x + d / 2, z], n, w, d, h, { y, flat: true, spread, ...more }), on = at(3700, [1, 0]), back = at(3063, [1, 0]), TURN = Math.PI / 180, near8 = [0.08, 0.08, 0.08];
    on('openshelf', 11010, 1400, 1240, 430, 170, [0.22, 0.42, 0.50], { plug: [-0.700, -0.277] }); on('hookrail', 10010, 1490, 640, 60, 60, [0.10, 0.50, 0.12], { hang: [null, 'whisk', 'ladle', null, 'wok spatula'] }); on('plate', 9622, 1285, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'switch', gang: 1 }); on('plate', 11710, 1045, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'socket' });
    on('drawing', 12165, 1275, 297, 210, 6, near8, { what: 'house', a: -2.5 * TURN, loose: [1, -1], v: 0.61 }); on('drawing', 11885, 1300, 210, 297, 6, near8, { what: 'sea', a: 3 * TURN, loose: [-1, -1], v: 0.23 }); on('drawing', 11475, 900, 297, 210, 6, near8, { what: 'car', a: 1.5 * TURN, loose: [1, 1], v: 0.84 });
    on('spicerack', 12545, 1345, 285, 270, 85, [0.10, 0.12, 0.06]); back('hookrail', 8492, 1620, 240, 60, 60, [0.16, 0.90, 0.10], { hang: ['apron', null] }); }
  // Over the range a hood with its lamp; what is used every day stands on the shelf of the range.
  add(KITCHEN, 'hood', [3952, 10010], [1, 0], 780, 500, 300, { y: 1560, lamp: true, power: 0.16 });
  const stock = (at, n, w, d, y, list, more) => add(KITCHEN, 'pantry', at, n, w, d, 300, { y, list, ...more });
  stock([3756, 10010], [1, 0], 800, 108, 1135, [['bottle', -330, 0, 0.3, 'oil'], ['bottle', -240, 6, 1.1, 'wine'], ['salt', -140, 4, 0.4], ['bottle', 60, 0, 0.45, 'sesame'], ['bottle', 140, 4, 1.25, 'vinegar'], ['bottle', 225, -2, 0.80, 'soy'], ['bottle', 310, 4, 1.05, 'dark']]);
  // The worktop from the refrigerator to the window: what is dry first, then what is being cut, then what drips
  stock([7625, 10890], [-1, 0], 700, 620, 910, [['waterpot', -215, -120, 0.10], ['cooker', 100, -60, -0.12], ['jar', 330, -215, 0, 0.050, 0.190, 'mushrooms', '#a33a2c', 0.9], ['jar', 335, -100, 0.4, 0.040, 0.128, 'dates', '#3f5f4a', 0.7]], { cables: [[[-215, 30, -222], [-260, 6, -262], [-180, 8, -285], [-60, 60, -296], [-40, 190, -300]], [[100, 24, -215], [60, 6, -250], [10, 10, -282], [-10, 90, -298], [-16, 190, -300]]] });
  stock([7625, 11600], [-1, 0], 700, 620, 910, [['jar', -290, -205, 0.3, 0.046, 0.160, 'sugar', '#b9b9b4', 0.8], ['jar', -190, -218, 0, 0.052, 0.215, 'rice', '#a33a2c', 0.85], ['caddy', -80, -210, 0.15, 0.048, 0.125], ['bottle', 20, -225, 0, 'oyster'], ['block', 60, 40, 0.35], ['garlic', 200, -165, 0.5], ['chopsticks', 290, -235, 0], ['greens', 360, 60, 0.4]]);
  stock([7630, 12420], [0, -1], 620, 600, 910, [['drying', -10, -50, 0], ['washing', 220, 185, 0.2]]);
  // On the butcher's table, beyond the pot that is being filled: the tray with the cups, the tin the tea came out of, a plate
  stock([6005, 12365], [-1, 0], 800, 800, 910, [['tray', -195, -212, 0.10], ['teatin', 150, -190, 0.9], ['bite', 262, -66, 0.6], ['shade', -85, 145], ['shade', -285, 235, 0, 0.050, 0.016]]);
  // Below it, on its shelf: the rice, half used, a pot for big soups, onions and potatoes in a basin
  stock([6005, 12365], [0, -1], 700, 700, 226, [['sack', -175, 90, 0.10], ['pot', 165, -60, 0.5, 'stock'], ['onions', 60, 190, 0.3]]);
  // The refrigerator: on its door what has to be seen every day, on top of it and on the cupboards what has no place elsewhere
  { const I = near(K, 'fridge', 7575, 10160); I.notes = []; add(KITCHEN, 'pins', [7209, 10160], [-1, 0], 760, 12, 1760, { y: 0, flat: true, spread: [0.05, 0.05, 0.05], list: [['almanac', -205, 1690, 0, '', 0.86], ['timetable', 62, 1684, -0.015, '#2f6fb0', 0.92], ['coupon', 226, 1606, 0.07, '#d9a520'], ['menu', 222, 1508, 0.025, '#3f8a4a'], ['notes1', 58, 1402, -0.05, '#b8382c'], ['photo08', -214, 1282, -0.03, '#e8e4da'], ['photo05', -52, 1236, 0.045, '#2b2b2b']] }); }
  stock([7600, 10160], [-1, 0], 700, 600, 1760, [['biscuits', -150, 90, 0.10], ['pot', 165, 20, 0.4, 'casserole']]); stock([7770, 11120], [-1, 0], 760, 330, 2120, [['pot', -210, 10, 0.3, 'stock']]);
  // The pictures of the kitchen lie on sheets of their own (prints.js); on the side of the range, towards the door, cloths for hot handles
  L.close.push({ kind: 'prints', room: KITCHEN, at: [4480, 11110], n: [0, 1] }); stock([4060, 9575], [0, -1], 300, 30, 760, [['holders', 0, -15]]);
  // The clock over the windows; its hands go with the time of the city (close/hands.js)
  add(KITCHEN, 'clock', [5458, 12757.5], [0, -1], 290, 45, 290, { y: 2410, flat: true, spread: [0.10, 0.12, 0.10], style: 'kitchen', hands: false }); L.close.push({ kind: 'hands', room: KITCHEN, at: [5458, 12750.3], y: 2555, n: [0, -1], r: 0.1276 });
  // The built-in cupboards are those of the house, painted over and over (cupboards.js). One door of the wall cupboards never stays shut. On the front of the sink a rail for the towel
  for (const p of in_(KITCHEN)) { const s = { counter: 'base', sink: 'sink', uppers: 'wall' }[p.kind]; if (!s) continue; Object.assign(p, { kind: 'cupboard', sort: s, was: p.kind }); if (s === 'sink') Object.assign(p, { rail: [-0.20, 0.22, 0.790, 0.318], post: -1 }); }
  Object.assign(near(K, 'cupboard', 7770, 11120), { ajar: [0, 0.25, 1], which: [0, 1] }); Object.assign(near(K, 'cupboard', 7625, 11120), { pulled: 1 }); near(K, 'cupboard', 7625, 11830).which = [1, 0];
  // Beside the way into the hall what one takes along when one goes out.
  add(KITCHEN, 'coats', [3270, 7570], [0, 1], 400, 60, 90, { y: 1690, flat: true, spread: [0.12, 1.20, 0.10], list: [['coat', -5, { len: 1.06, wide: 0.72, col: '#3a463c', seed: 2.1 }], ['coat', 165, { len: 0.62, wide: 0.52, col: '#d8a21c', rain: true, hood: true, seed: 4.4, lining: '#7a6a3a' }], ['hat', -5, { out: 0.095 }]], under: [[85, 140, 0.58, '#b3261e', 0.1]] });
}
