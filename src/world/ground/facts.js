// The facts about the streets of one sheet (public/world/sheets/<name>/ground.bin, written by tools/bake/sheet-ground.mjs, grown into streets by grow.js).
// All places are metres in the city's frame. Lines are lists of points: `…p` holds the points of all lines in a row, `…n` how many each line has, `…k` or `…a` what it is.
//   h   terrain every 2 m, beginning MARGIN metres outside the sheet       what  what every square metre is, see PLACE
//        l…  outlines, see LINE          w…  streets: lanes, direction, class, half widths left and right, tone
//   c…  crossings: middle, directions, reach to both curbs, paint           m…  lines painted along lanes   s…  limit lines: place, direction, from and to beside the centre line, stop or signal
//   wy  for every point of the lines of kind WALL, one after the other: heights of the wall's foot, of the ground above it and of its own top
//   lh  how far the ground steps up behind each point of a lot line       q…  painted curbs: middle, half length, colour       g…  metered stalls: middle, half length, how many
//   dp, dw, dq driveways: middle at the curb, half width, the garage door they lead to   tp tree pits   jp, jr junctions   p… paths and stairs   r… rails
export const MARGIN = 10, STEP = 2;
// The last row of sheets includes 540 m beyond the city. The bay mesh
// and its heights take over at this boundary (see shores.js).
export const CITY_SOUTH = 11760;
export const streetBox = box => box[3] > CITY_SOUTH ? [box[0], box[1], box[2], CITY_SOUTH] : box;
export const LINE = { CURB: 0, ISLAND: 1, GREEN: 2, VERGE: 3, LOT: 4, MOUTH: 5, PARK: 6, WALL: 7 }, isCurb = k => k <= LINE.GREEN || k === LINE.PARK; // travelling along a line the block, the island, the grass or the lot lies on the right. ISLAND is paved, GREEN planted; VERGE is a street's edge without a curb; behind a MOUTH an alley begins; PARK is a curb with planted ground right behind it, no sidewalk; WALL is a retaining wall between two levels of a street, the upper one on its right
export const CROSS = { NONE: 0, BARS: 1, LADDER: 2, LINES: 3 }; // + 16: yellow, near schools
export const MARK = { CENTRE: 0, LANE: 1, BIKE: 2, TURN_R: 3, TURN_L: 4, EDGE: 5, RED: 6 }; // RED: middle of a lane painted red for buses, drawn in the direction they drive
export const PATH = { CONCRETE: 0, ASPHALT: 1, EARTH: 2, BRICK: 3, WOOD: 4, STEPS: 5 };
export const RAIL = { CABLE: 0, TRAM: 1 };
// The points of line after line. f(points, i) gets [[x, z], …].
export function lines(P, N, f) { let o = 0; for (let i = 0; i < N.length; i++) { const p = new Array(N[i]); for (let k = 0; k < N[i]; k++, o += 2) p[k] = [P[o], P[o + 1]]; f(p, i); } }
export const turnOf = a => a / 4096 * 2 * Math.PI; // angles are stored in 4096ths of a turn, 0 = east, a quarter = south
export const WALLS = { CONCRETE: 0, STUCCO: 1, BRICK: 2, STONE: 3, BLOCK: 4, BOARDS: 5 }; // what a lot's wall behind the sidewalk is made of. For lines of kind WALL `lh` says this for the stretch after each point: kind + 8 x which of its colours, 0 where nobody knows
export const PAINTED = { red: 1, yellow: 2, white: 3, blue: 4, green: 5 };
export const FLAG = { CONCRETE: 1, BARE: 2, SLIM: 4 /* a busway beside lanes for cars, without a curb between them: only as wide as its lanes */ }, TRACK = { NONE: 0, TWO: 1, ONE: 2 }; // of a street: poured of concrete; without any paint. Cable car tracks in it
export const WAY = 9; // numbers per street in wa: lanes, one-way (1 along, 2 against), how busy (0 to 2), half widths right and left in decimetres, tone (128 = average asphalt), flags, tracks, their middle right of the centre line in 5 cm steps + 128
export const PLACE = { ROAD: 0, WALK: 1, LOT: 2, ISLE: 3, GREEN: 4, APRON: 5, MADE: 6, TOP: 7 }; // roadway, sidewalk, lots and parks, paved islands, planted islands; only while growing: APRON, the slab of a driveway or ramp, MADE, laid out by hand at a height of its own (made.js), and TOP, the top of a retaining wall
