// Tables on the sidewalk and parklets. One entry says where a table (or a parklet) stands; what is set up there and where people sit follows from it, so the bake that sets the things up and the one that seats the guests always agree.
//   cafe(entry) → { parts: [{ what, x, z, turn }], seats: [{ x, z, yaw, h, top }] }        parts: kinds of kinds.js; seats: middle of a chair, the way the guest looks, height of the seat, height of the table top before the guest
// entry: { x, z, turn, as, n, style, shade }
//   turn   the way the front looks, towards the street; 0 = north (-z), as everywhere: a front that looks along (dx, dz) has turn = atan2(-dx, -dz)
//   as     'table' (default), 'parklet', 'planter', 'board'
//   n      table: 2 (chairs left and right of it, along the wall: 1.75 m along the street, 0.65 m deep) or 4 (two chairs before it, two behind: 1.35 m along the street, 1.95 m deep)
//   style  0 folding chairs of painted steel, 1 stacking chairs of sheet steel, 2 wicker: the same for the whole place
//   shade  1: a parasol over it (free height 2.05 m, 2.6 m wide)
// A parklet is 5.4 m long and 1.95 m deep and lies in the parking lane, its back at the curb: (x, z) is its middle, 1.0 m before the curb. Its deck is as high as the sidewalk behind it. Longer ones are several with 0.9 m between them. shade 1: with a roof.
export const TABLE = { two: [1.75, 0.65], four: [1.35, 1.95], seat: 0.455, top: 0.735 }, PARKLET = { long: 5.4, deep: 1.95, gap: 0.9, back: 1.0 };
export const CHAIRS = ['chair_bistro', 'chair_steel', 'chair_wicker'], BOARDS = 'menu_board', PLANTER = 'cafe_planter';

const mix = (x, z, k) => { let t = Math.imul(Math.round(x * 100) * 73856093 ^ Math.round(z * 100) * 19349663 ^ k * 83492791, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); return ((t ^ t >>> 13) >>> 0) / 4294967296; };

// Every place keeps to one colour for its chairs, one for its parasols and one for its planters: number of the colour in `tints` of kinds.js. Bare teak, grey steel and green weave are what most of them have.
const COATS = { chair_bistro: [0, 0, 0, 1, 1, 2, 3, 4, 5], chair_steel: [0, 0, 0, 1, 2, 3, 4, 5], chair_wicker: [0, 0, 1, 2, 3], cafe_parasol: [0, 0, 1, 1, 2, 3, 4, 5], cafe_planter: [0, 0, 1, 2, 3] };
export const coat = (shop, what) => { const l = COATS[what]; return l ? l[Math.floor(mix(shop, l.length, what.length) * l.length)] : 0; };
export function cafe({ x, z, turn, as = 'table', n = 2, style = 0, shade = 0 }) {
  const parts = [], seats = [], put = (what, u, v, a = 0) => { const c = Math.cos(turn), s = Math.sin(turn), q = { what, x: x + u * c + v * s, z: z - u * s + v * c, turn: turn + a }; parts.push(q); return q; };
  // A chair at (u, v) that looks the way a: nobody pushes a chair back exactly.
  let k = 0; const chair = (u, v, a) => { k++; const q = put(CHAIRS[style] ?? CHAIRS[0], u + (mix(x, z, k) - 0.5) * 0.09 - Math.sin(a) * -(mix(x, z, k + 20) * 0.07), v + (mix(x, z, k + 40) - 0.5) * 0.09 + Math.cos(a) * (mix(x, z, k + 20) * 0.07), a + (mix(x, z, k + 60) - 0.5) * 0.28); seats.push({ x: q.x, z: q.z, yaw: q.turn, h: TABLE.seat, top: TABLE.top }); };
  const two = u => { put(style === 1 ? 'cafe_square' : 'cafe_round', u, 0, (mix(x, z, 90 + u) - 0.5) * 0.1); chair(u - 0.60, 0, -Math.PI / 2); chair(u + 0.60, 0, Math.PI / 2); };
  if (as === 'board') put(BOARDS, 0, 0); else if (as === 'planter') put(PLANTER, 0, 0);
  else if (as === 'parklet') { // planters along the street, a bench before them that looks at the sidewalk, two tables for four with chairs on the other side
    put(shade ? 'parklet_roof' : 'parklet', 0, 0); for (const u of [-1.35, 1.35]) for (const e of [-0.31, 0.31]) { put('cafe_square', u + e * 0.98, 0.10); chair(u + e, 0.70, 0); const c = Math.cos(turn), s = Math.sin(turn), v = -0.44; seats.push({ x: x + (u + e) * c + v * s, z: z - (u + e) * s + v * c, yaw: turn + Math.PI, h: TABLE.seat, top: TABLE.top, bench: true }); }
  }
  else if (n > 2) { for (const u of [-0.305, 0.305]) put('cafe_square', u, 0); for (const u of [-0.31, 0.31]) { chair(u, 0.63, 0); chair(u, -0.63, Math.PI); } if (shade) put('cafe_parasol', 0, 0); }
  else { two(0); if (shade) put('cafe_parasol', 0, 0.46); }
  return { parts, seats };
}
