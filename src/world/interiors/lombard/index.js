// A home arranged by hand for a film (../byhand.js says how): three floors up over Lombard Street, west of Hyde. A lens comes in at the living room window over the street, flies through living room, hall and kitchen and leaves by the kitchen window over the yard.
import { hangings } from './hangings.js';
import { joinery } from './joinery.js';
import { kitchen } from './kitchen.js';
import { living } from './living.js';
import { DINING, HALL, KITCHEN, LIVING, near, tools } from './plan.js';

// The way of the lens: [x, height above the floor, z]
const WAY = [[6298, 1263, 12895], [6186, 1283, 12532], [6233, 1263, 12185], [6083, 1233, 11927], [5722, 1275, 11560], [5463, 1277, 10962], [5105, 1283, 10133], [4628, 1290, 9028], [4072, 1299, 7740], [3078, 1200, 5438], [2885, 1000, 5042], [2012, 1000, 2971], [1700, 1250, 2200], [774, 1353, 101]];
export const LOMBARD = {
  cloths: true, // cloth laid and hung beforehand (../draped.js) is fetched before this home is planned
  furnish(L) {
    L.way = WAY; L.own = true; L.paint = {}; L.close = []; const h = tools(L), { P, W, in_ } = h;
    // The double door between hall and living room stands a hand's breadth further from the fireplace, clear of that line.
    { const d = P.doors.find(d => d.id === 9), by = 85; for (const q of [d.p, d.q]) q[0] += by; for (const id of [HALL, LIVING]) for (const s of W.get(id).segs) for (const o of s.doors) if (o.door === d) { o.s0 += by * s.t[0]; o.s1 += by * s.t[0]; } near(in_(HALL), 'picture', 4266, 6654).at[0] = 4320; near(in_(LIVING), 'plate', 4017, 6515).at[0] = 4080; }
    kitchen(h); living(h); hangings(h);
    // Doors, frames and panels are old joiner's work under many coats of one and the same white; the kitchen has tiles instead of panels.
    const WHITE = '#eae3d3', trim = { col: WHITE, wood: false, old: joinery.old }, door = { col: WHITE, wood: false, kind: 5 }; for (const id of [HALL, LIVING]) L.paint[id].low = { ...L.paint[id].low, col: WHITE }; for (const id of [HALL, LIVING, DINING]) Object.assign(L.paint[id], { trim, door, made: { ...joinery, sash: WHITE } }); Object.assign(L.paint[KITCHEN], { trim, door, made: { frame: joinery.frame, window: joinery.window, sash: WHITE } });
  },
  // A branch for the parrots, screwed to the wall between two kitchen windows (close/perch.js). at: on the face of the wall, from the origin and the ground of the record; way: out of the wall.
  outside: [{ kind: 'perch', at: [6.571, 6.13, -2.616], way: [0.9866, 0, -0.1634] }],
  // The way from the kitchen into the hall has lost its door, as in many an old kitchen.
  doors(P) { P.doors.find(d => d.id === 12).fit = { leaf: false, open: 1 }; },
};
