// What hangs where: the lines of the city with their washing. A line goes from a (where somebody stands and hangs up) to b: places on a wall, or the middle of a rail, in metres of the city. The wheels sit HOLD in front of them.
import { CUTS } from './cuts.js';
import { FABRIC } from './cloth.js';
import { HELD, HOLD } from './gear.js';
import { lot } from './wind.js';

// How a piece looks. tone: the colour, more: that of stripes or print, print: 0 none, 1 stripes along the drop, 2 checks, 3 stripes across, 4 small flowers, 5 dots; pitch in metres. sheer: how much light one layer lets through. weave: see draw.js
export const WEAVE = { sheet: 0, poplin: 0, viscose: 0, jersey: 1, terry: 2, waffle: 3, denim: 4, knit: 5, net: 6, twill: 7 };
const hex = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
export const look = (tone, o = {}) => ({ tone: hex(tone), more: hex(o.more ?? tone), print: 0, pitch: 0.05, sheer: 0.24, ...o, ...(o.more ? { more: hex(o.more) } : {}) });

// PASS: what the city's clock shows when the film flies through the gap in line A (film/showcase.json: 1000 and the seconds that have passed in the city since it began). At that moment a gust has just lifted the striped cloth beside the gap, second LIFTED of the loop.
export const PASS = 1042.0, LIFTED = 12.8;
// The two lines behind the house at (-281, -70): from the wall of the tall house in the east, beside its windows, to the fire escape in the west. The film dives past them.
export const FIRST = [
  { a: [-267.73, 51.16, -78.50], b: [-278.934, 51.20, -77.80], held: [HELD.WALL, HELD.RAIL], start: LIFTED - PASS, gain: 1.0, pull: 230, always: true, seed: 1, load: [
    ['socks', 0.40, look('#D8D4C8', { more: '#8E3B34', print: 3, pitch: 0.018 })], ['socks', 0.64, look('#343842')], ['socks', 0.88, look('#B9B3A4')],
    ['tee', 1.46, look('#B5483C', { sheer: 0.10 })], ['shirt', 2.28, look('#DCE6F0', { more: '#7F9CC2', print: 1, pitch: 0.011, sheer: 0.22 })], ['bee', 2.95, look('#E9B52A', { more: '#1C1916', print: 3, pitch: 0.092, sheer: 0.08 })],
    ['pillow', 3.52, look('#EFECE4')], ['pillow', 4.06, look('#E6E9EC', { more: '#9FB4C9', print: 1, pitch: 0.030 })],
    ['laid', 5.40, look('#EDE9DF', { more: '#7D97B3', print: 1, pitch: 0.075 })], ['sheet', 8.44, look('#F2F0EA')], ['towel', 9.98, look('#6F9A98', { sheer: 0.03 })],
  ] },
  { a: [-267.73, 48.24, -78.66], b: [-279.105, 48.18, -78.84], held: [HELD.WALL, HELD.RAIL], start: 14.6, gain: 0.85, pull: 230, always: true, seed: 2, load: [
    ['towel', 0.75, look('#D9CDB8', { sheer: 0.03 })], ['small', 1.32, look('#EDEBE4', { more: '#5C7FA3', print: 3, pitch: 0.12 })], ['tee', 1.99, look('#E9E7E1')], ['tee', 8.80, look('#4C6A58', { sheer: 0.10 })],
    ['trousers', 2.71, look('#555E6B', { sheer: 0.0 })], ['trousers', 3.25, look('#8C8068', { sheer: 0.02, weave: 7 })], ['apron', 3.87, look('#C9563F', { more: '#F0E8DA', print: 2, pitch: 0.022, sheer: 0.08 })],
    ['cloth', 5.05, look('#F0ECE2', { more: '#C4685C', print: 2, pitch: 0.10 })], ['dress', 6.02, look('#E4C766', { more: '#F6F1E2', print: 4, pitch: 0.055, sheer: 0.2 })], ['pillow', 6.58, look('#F0EDE6')], ['cloth', 7.55, look('#C8D6DE')], ['socks', 9.38, look('#3A3A3E')], ['socks', 9.62, look('#A9462F', { more: '#E8DCC8', print: 3, pitch: 0.03 })], ['towel', 10.08, look('#C98F7A', { sheer: 0.03 })],
  ] },
];

// How much of the rope a piece needs to itself, sleeves and skirts included; for the others it is as wide as it hangs
const SPREAD = { socks: 0.20, trousers: 0.52, tee: 0.88, shirt: 0.72, bee: 0.58, apron: 0.68, dress: 0.52 };
const known = {}; export const cutOf = name => known[name] ??= (() => { const c = CUTS[name](); let kilos = 0; for (const g of c.nets) { const m = FABRIC[g.fabric ?? c.fabric].mass; for (let j = 0; j + 1 < g.nv; j++) for (let i = 0; i + 1 < g.nu; i++) { const a = g.p(i, j), b = g.p(i + 1, j), d = g.p(i, j + 1); kilos += Math.abs((b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])) * m; } } c.kilos = kilos; c.name = name; c.long = SPREAD[name] ?? c.w * (1 - (c.slack ?? 0)); return c; })();

// ---- the other lines of the city, by rule. All of it follows from the number of the line and the day.
const L = (...a) => a.map(q => look(...q)), WHITES = L(['#F1EEE6'], ['#EDEBE4'], ['#E9ECEE']), ROOM = {
  sheet: [...WHITES, ...L(['#D5DEE6'], ['#E9DCCB'], ['#DCD3DF'], ['#E8E4DA', { more: '#A7B59B', print: 1, pitch: 0.06 }], ['#EDE9DF', { more: '#C4A08C', print: 4, pitch: 0.09 }])], laid: [...WHITES, ...L(['#EDE9DF', { more: '#7D97B3', print: 1, pitch: 0.075 }], ['#E7D8D4', { more: '#B77F7A', print: 1, pitch: 0.05 }], ['#D7DFD2'])],
  cloth: L(['#F0ECE2', { more: '#C4685C', print: 2, pitch: 0.10 }], ['#EEEBE2', { more: '#6B8CAE', print: 2, pitch: 0.05 }], ['#E7DFC8'], ['#D9C48F', { more: '#F2EAD2', print: 4, pitch: 0.08 }]), pillow: [...WHITES, ...L(['#D5DEE6'], ['#E6E9EC', { more: '#9FB4C9', print: 1, pitch: 0.030 }], ['#E7D3CF'])],
  towel: L(['#6F9A98', { sheer: 0.03 }], ['#D9CDB8', { sheer: 0.03 }], ['#C98F7A', { sheer: 0.03 }], ['#ECE8DE', { sheer: 0.04 }], ['#7C8AA6', { sheer: 0.03 }], ['#D8B45C', { sheer: 0.03 }], ['#B45A5A', { sheer: 0.02 }], ['#EDE9E0', { more: '#5C7FA3', print: 3, pitch: 0.16, sheer: 0.03 }]),
  small: L(['#E8DFC9', { more: '#B4574A', print: 2, pitch: 0.055 }], ['#EDEBE4', { more: '#5C7FA3', print: 3, pitch: 0.12 }], ['#EFECE3'], ['#DDE3D2', { more: '#7C9268', print: 2, pitch: 0.04 }]), tee: L(['#E9E7E1'], ['#EDEBE6'], ['#4C6A58', { sheer: 0.1 }], ['#B5483C', { sheer: 0.1 }], ['#2F3440', { sheer: 0.04 }], ['#8E97A0', { sheer: 0.12 }], ['#3F5C86', { sheer: 0.08 }], ['#D8A23C', { sheer: 0.12 }], ['#E8E6DF', { more: '#35486B', print: 3, pitch: 0.035 }]),
  shirt: L(['#EDEEEE'], ['#DCE6F0'], ['#DCE6F0', { more: '#7F9CC2', print: 1, pitch: 0.011 }], ['#EFE4DC', { more: '#B26A5A', print: 2, pitch: 0.024 }], ['#C9D3C4'], ['#3E5270', { sheer: 0.08 }], ['#D9CBB0', { more: '#6B5B45', print: 2, pitch: 0.045 }]), trousers: L(['#555E6B', { sheer: 0 }], ['#6A7480', { sheer: 0 }], ['#8C8068', { sheer: 0.02, weave: 7 }], ['#2E3036', { sheer: 0, weave: 7 }], ['#B9AD94', { sheer: 0.03, weave: 7 }]),
  dress: L(['#E4C766', { more: '#F6F1E2', print: 4, pitch: 0.055, sheer: 0.2 }], ['#3F6C8C', { more: '#E8E4DA', print: 5, pitch: 0.024, sheer: 0.14 }], ['#C96A6A', { sheer: 0.18 }], ['#EDEAE2', { more: '#7A9A7E', print: 4, pitch: 0.06, sheer: 0.24 }]), socks: L(['#D8D4C8'], ['#343842'], ['#3A3A3E'], ['#B9B3A4'], ['#A9462F', { more: '#E8DCC8', print: 3, pitch: 0.03 }], ['#6C7F6A']), apron: L(['#C9563F', { more: '#F0E8DA', print: 2, pitch: 0.022, sheer: 0.08 }], ['#3E5270', { sheer: 0.05 }], ['#E9E4D8']), bee: L(['#E9B52A', { more: '#1C1916', print: 3, pitch: 0.092, sheer: 0.08 }]),
}, BASKETS = [['sheet', 'pillow', 'pillow', 'laid', 'towel', 'towel', 'shirt', 'shirt', 'tee', 'tee', 'trousers', 'small', 'socks', 'socks', 'socks', 'cloth', 'dress'], ['sheet', 'laid', 'pillow', 'pillow', 'pillow', 'pillow', 'sheet', 'cloth'], ['shirt', 'shirt', 'tee', 'tee', 'shirt', 'tee', 'trousers', 'trousers', 'socks', 'socks', 'socks', 'socks'], ['towel', 'towel', 'towel', 'small', 'small', 'towel', 'cloth', 'apron'], ['tee', 'dress', 'bee', 'socks', 'socks', 'small', 'tee', 'pillow', 'socks', 'cloth']], OFTEN = [0, 0, 0, 1, 1, 2, 2, 3, 3, 4], WARDROBE = ['tee', 'shirt', 'trousers', 'dress', 'bee', 'socks'];
// One basket of washing on a rope with this much room
export function basket(seed, room) {
  const R = lot(seed * 7919 + 101), list = [...BASKETS[OFTEN[Math.floor(R() * OFTEN.length)]]], full = room * (R() < 0.25 ? 0.3 + 0.3 * R() : 0.75 + 0.25 * R()), out = []; let s = 0.42 + 0.35 * R(), kilos = 0; const rest = []; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } list.sort((a, b) => (WARDROBE.includes(a) ? 0 : 1) - (WARDROBE.includes(b) ? 0 : 1) || 0); if (R() < 0.5) list.reverse();
  for (let i = 0; i < list.length * 2; i++) { const name = list[i % list.length], c = cutOf(name); if (i >= list.length && R() < 0.5) continue; if (s + c.long > full || kilos + c.kilos * 1.4 > 9) { rest.push(name); continue; } const choice = ROOM[name], pitch = c.long / 2; out.push([name, s + pitch, choice[Math.floor(R() * choice.length)]]); s += c.long + 0.05 + 0.13 * R() ** 2 + (name === 'socks' ? 0.03 : 0); kilos += c.kilos * 1.4; } return out;
}
// Is there washing out? Put up in the morning, taken in before the evening, not every day; a few ropes are never bare. day 178 is a Monday
export function out(line, day, hour) { if (line.always) return hour > 6.6 && hour < 19.2; const q = lot(line.seed * 613 + day * 7 + 5), free = ((day - 178) % 7 + 7) % 7 > 4, often = 0.42 + 0.34 * lot(line.seed * 31 + 3)() + (free ? 0.12 : 0); if (q() > often) return false; const up = 6.9 + 2.6 * q(), down = 15.2 + 4.0 * q(); return q() < 0.04 || hour > up && hour < down; }

// Works out one line: directions, pieces, pegs, what holds the strands apart. wind: [x, z], which way it blows
export function make(spec, wind, n = 0) {
  const { a: from, b: to, held = [HELD.WALL, HELD.WALL] } = spec, D = Math.hypot(to[0] - from[0], to[2] - from[2]), e = [(to[0] - from[0]) / D, (to[2] - from[2]) / D], L = D - 2 * HOLD, a = [from[0] + e[0] * HOLD, from[1], from[2] + e[1] * HOLD], b = [to[0] - e[0] * HOLD, to[1], to[2] - e[1] * HOLD], R = lot((spec.seed ?? n) * 131 + 7); let side = [-e[1], e[0]]; if (side[0] * wind[0] + side[1] * wind[1] < 0) side = [e[1], -e[0]]; const along = Math.sign(e[0] * wind[0] + e[1] * wind[1]) || 1, load = spec.load ?? [];
  const pieces = load.map(([name, s, look], i) => { const cut = cutOf(name); return { name, cut, s, look, turn: along, kilos: cut.kilos * 1.4, late: along * s / 2.6 + (R() - 0.5) * 0.5, seed: R(), i }; }), pegs = [];
  pieces.forEach((p, i) => p.cut.pegs.forEach((q, k) => pegs.push({ s: p.s + q.x * p.turn, piece: i, share: 1 / p.cut.pegs.length, peg: q, kind: R(), tone: R(), k }))); pegs.sort((p, q) => p.s - q.s);
  // The free stretches: a spreader goes into the widest near a third and two thirds of the way, and some pegs have stayed on the rope
  const free = []; { let s = 0.16; for (const p of [...pieces].sort((p, q) => p.s - q.s)) { const w = p.cut.long / 2 + 0.03; if (p.s - w > s) free.push([s, p.s - w]); s = Math.max(s, p.s + w); } if (L - 0.2 > s) free.push([s, L - 0.2]); }
  const spacers = L < 5 ? [] : (L < 8 ? [0.5] : [0.36, 0.68]).map(t => { let best = null, far = 9; for (const [p, q] of free) if (q - p > 0.05) { const s = Math.min(q - 0.025, Math.max(p + 0.025, t * L)), d = Math.abs(s - t * L) - Math.min(0.15, q - p); if (d < far) { far = d; best = s; } } return best ?? t * L; }).filter((s, i, l) => !i || s - l[i - 1] > 1), loose = []; for (const [p, q] of free) for (let k = Math.floor((q - p) * 2.6 * R() + 0.35 * R() + 0.3); k > 0; k--) { const s = p + 0.02 + (q - p - 0.04) * R(); if (q - p > 0.05 && spacers.every(t => Math.abs(t - s) > 0.03) && loose.every(t => Math.abs(t.s - s) > 0.014)) loose.push({ s, kind: R(), tone: R() }); }
  return { ...spec, L, a, b, dy: b[1] - a[1], e, side, along, pieces, pegs, spacers, loose, held, n, pull: spec.pull ?? 230 };
}
