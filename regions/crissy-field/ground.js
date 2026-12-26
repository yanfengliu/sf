import { BANK, BRIDGE, EDGE, FIELD, MARSH, MAT, MUD, PIER, PROMENADE } from './plan.js';

// The promenade of packed fine gravel (drawn with the grain of asphalt, pale), the banks of the marsh, the airfield and the decks of three timber bridges. Outlines in plan.js; what stands on and under the decks is decks.js.
const area = (name, rings, pave, more = {}) => rings.map(([ring, ...holes]) => ({ name, ring, clip: true, holes, pave, only: 'lot', ...more }));
// The strip of a deck around its middle line, and its heights at both edges.
export const strip = ({ line, wide }, more = 0) => { const n = line.length, side = t => line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * t, p[1] + (b[0] - a[0]) / l * t]; }); return [side(wide / 2 + more), side(-wide / 2 - more)]; };
const deck = (name, d, colour, turn) => { const [r, l] = strip(d), n = d.line.length, at = f => { const k = f * (n - 1), i = Math.min(n - 2, Math.floor(k)), t = k - i; return [r, l].map(s => [s[i][0] + (s[i + 1][0] - s[i][0]) * t, s[i][1] + (s[i + 1][1] - s[i][1]) * t]); };
  return { name, ring: [...l, ...r.slice().reverse()], clip: true, y: d.y.flatMap((y, i) => at(i / (d.y.length - 1)).map(p => [...p, y])), pave: { stone: 'wood', colour, size: [0.19, 60], joint: 0.008, vary: 0.35, bond: 'stack', turn: turn + 90 }, edge: { stone: 'wood', colour: '#5d5346', size: 0, vary: 0.2 }, hang: 0.19 }; };
const bearing = ({ line }) => { const a = line[0], b = line.at(-1); return Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI; };

// The old Coast Guard station of 1915, traced from the aerial picture (which lies 0.57 m too far west): dry lawns, the lot behind the sea wall, the apron before the boathouse.
const at = list => list.map(([x, z]) => [x + 0.57, z]);
const YARD = at([[-4231.5, -459.5], [-4240, -457.5], [-4248.5, -446.5], [-4252, -441.5], [-4243, -431], [-4226, -415], [-4213, -404], [-4200, -393.5], [-4180, -379.5], [-4168, -392], [-4161, -400], [-4157.5, -407], [-4167, -417.5], [-4182.5, -431], [-4199.5, -435.5], [-4213, -446], [-4221, -452]]);
const LOT = at([[-4224, -471], [-4170.5, -431.6], [-4174, -428.5], [-4183.5, -430], [-4186, -426.5], [-4191, -431], [-4194, -430.4], [-4197.5, -430], [-4212, -410.8], [-4216, -413.8], [-4202, -432.5], [-4199.6, -435.6], [-4204, -440], [-4213, -446.4], [-4221, -452.2], [-4231, -459.8], [-4231.8, -461.6], [-4229.4, -465.1]]);
const APRON = at([[-4170.5, -431.6], [-4160.6, -424.4], [-4167, -417.5], [-4174, -421], [-4183.5, -430], [-4174, -428.5]]), BACK = at([[-4170, -414.2], [-4157.6, -407], [-4161.4, -400.4], [-4173.6, -400.4]]);

export default {
  areas: [
    { name: 'Lawns of the Coast Guard station', ring: YARD, clip: true, only: 'lot', pave: { stone: 'lawn', colour: '#746a4a' } },
    ...[LOT, BACK].map(ring => ({ name: 'Parking lot of the Coast Guard station', ring, clip: true, only: 'lot', pave: { stone: 'asphalt', colour: '#6d6e6c' } })),
    { name: 'Apron before the boathouse', ring: APRON, clip: true, only: 'lot', pave: { stone: 'concrete', colour: '#a7a296' } },
    ...area('Airfield', FIELD, { stone: 'lawn', colour: '#5f6142' }),
    ...area('Mud of the marsh', MUD, { stone: 'sand', colour: '#776b56' }),
    ...area('Salt grass and pickleweed', MAT, { stone: 'wild', colour: '#57503a' }),
    ...area('Bank of the marsh', BANK, { stone: 'wild', colour: '#625c43' }, { brush: 0.8 }),
    ...area('Edge of the dunes', EDGE, { stone: 'dune', colour: '#a3957a' }),
    ...PROMENADE.map(ring => ({ name: 'Golden Gate Promenade', ring, clip: true, pave: { stone: 'asphalt', colour: '#9c927f' } })),
    // Both ends of the bridge: the survey left the bridge out and the bank begins too early
    { name: 'West end of the bridge', ring: [[-3079.4, -429.6], [-3066.2, -431.6], [-3065.1, -423.3], [-3078.2, -421.3]], clip: true, y: [[-3079.4, -429.6, 3.53], [-3078.2, -421.3, 3.51], [-3066.2, -431.6, 3.70], [-3065.1, -423.3, 3.70]], pave: { stone: 'asphalt', colour: '#9c927f' }, edge: { stone: 'wood', colour: '#6b6152' } },
    { name: 'East end of the bridge', ring: [[-3041.2, -435.8], [-3029.4, -437.8], [-3028.2, -430.4], [-3039.9, -427.9]], clip: true, y: [[-3041.2, -435.8, 3.64], [-3029.4, -437.8, 3.53], [-3028.2, -430.4, 3.52], [-3039.9, -427.9, 3.64]], pave: { stone: 'asphalt', colour: '#9c927f' }, edge: { stone: 'wood', colour: '#6b6152' } },
    { name: 'Sand at the inlet', ring: [[-3092, -431], [-3080, -431.5], [-3066.5, -433], [-3064, -446], [-3063, -478], [-3065, -496], [-3078, -494], [-3082, -470], [-3094, -446]], clip: true, only: 'lot', pave: { stone: 'sand', colour: '#a4957a' } },
    deck('Bridge of the promenade', BRIDGE, '#8a8171', bearing(BRIDGE)), deck('Boardwalk over the marsh', MARSH, '#8b8272', bearing(MARSH)), deck('Gangway of the Coast Guard pier', PIER, '#857c6d', bearing(PIER)),
  ],
  walls: [{ line: at([[-4229.4, -465.1], [-4224, -471.2], [-4160.6, -424.6]]), top: { over: 0.5 }, thick: 0.3, pave: { stone: 'concrete', colour: '#b9b4a8' } }],
  drop: PROMENADE.map(ring => ({ ring, what: ['paths'] })),
};
