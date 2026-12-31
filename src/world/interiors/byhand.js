// Homes arranged by hand on top of the rules: where a film looks from ten centimetres away. A home is found by its lot, or by where it stands (houses outside the first area have no lot), and by its seed, so nobody else gets its things when the numbers of the houses change. Places are millimetres of the plan, as furnish.js writes them.
// L.way: where a film's lens goes, [x, height above the floor, z]; what stands beside that way gets as many sides as it takes (cell.js, close).
// known: facts that count instead of what the city's files say. furnish(L), doors(P): changes to the finished plan. L.close: things that are drawn by themselves because a lens comes within a hand's breadth (close/index.js).
// cat on an armchair: it is kept free, and the top of its back gives way where a cat lies. lay on a table: what lies on it (laid.js). pots on a range: a pot at the back on the left, a pan in front on the right. telly on a zone: its first lamp is a television, whatever the seed of its window says.
import { M } from './looks.js';

const near = (list, kind, x, z) => list.filter(p => p.kind === kind).reduce((a, p) => { const d = Math.hypot(p.at[0] - x, p.at[1] - z); return !a || d < a[0] ? [d, p] : a; }, null)?.[1];

// Three floors up over Lombard Street, west of Hyde. In the morning the sun stands low before the kitchen window, whoever lives here makes coffee, and a straight line leads from that window through hall and living room out over the street.
const KITCHEN = 12, HALL = 8, LIVING = 9, DINING = 10;
const WAY = [[6298, 1263, 12895], [6186, 1283, 12532], [6233, 1263, 12185], [6083, 1233, 11927], [5722, 1275, 11560], [5463, 1277, 10962], [5105, 1283, 10133], [4628, 1290, 9028], [4072, 1299, 7740], [3078, 1200, 5438], [2885, 1000, 5042], [2012, 1000, 2971], [1700, 1250, 2200], [774, 1353, 101]];
const LOMBARD = {
  furnish(L) {
    const { P, W, F } = L; L.way = WAY;
    const all = F.pieces, rm = p => { const i = all.indexOf(p); if (i >= 0) all.splice(i, 1); return p; }, in_ = id => all.filter(p => p.room === id), add = (room, kind, at, n, w, d, h, more = {}) => { const p = { kind, room, k: P.zones[room].k, at, n, w, d, h, y: 0, v: 0.37, ...more }; all.push(p); return p; };
    const seat = (p, at, n = p.n) => { const u = F.uses.find(u => u.on && u.room === p.room && Math.hypot(u.at[0] - p.at[0], u.at[1] - p.at[1]) < 5); p.at = at; p.n = n; if (u) { u.at = at.slice(); u.n = n; } return p; }, use = (room, kind, at, n, more) => F.uses.push({ id: F.uses.length, kind, room, unit: P.zones[room].home, at, n, places: 1, piece: null, ...more });
    // The double door between hall and living room stands a hand's breadth further from the fireplace, clear of that line.
    { const d = P.doors.find(d => d.id === 9), by = 85; for (const q of [d.p, d.q]) q[0] += by; for (const id of [HALL, LIVING]) for (const s of W.get(id).segs) for (const o of s.doors) if (o.door === d) { o.s0 += by * s.t[0]; o.s1 += by * s.t[0]; } near(in_(HALL), 'picture', 4266, 6654).at[0] = 4320; near(in_(LIVING), 'plate', 4017, 6515).at[0] = 4080; }
    // Kitchen: an old butcher's table before the window in place of two cupboards; on it the coffee is made. The eating table moves out of the way.
    const K = in_(KITCHEN); for (const x of [5970, 5230]) rm(near(K, 'counter', x, 12465));
    add(KITCHEN, 'block', [6005, 12365], [-1, 0], 810, 810, 910);
    use(KITCHEN, 'cook', [5440, 12280], [1, 0], { piece: 'block', what: 'coffee' });
    L.close = [{ kind: 'brew', room: KITCHEN, at: [5440, 12280], n: [1, 0], top: [-0.32, 0.49, -0.97, -0.16] }]; // coffee by hand. at: where whoever pours stands, n: where they look, top: the edges of the table in their frame (left, right, far, near), metres
    const T = near(K, 'table', 5211, 11458); T.at = [4480, 11110]; T.lay = 'breakfast'; for (const [x, z, X, Z] of [[5716, 11733, 4985, 11385], [5716, 11183, 4985, 10835], [4706, 11733, 3975, 11385], [4706, 11183, 3975, 10835]]) seat(near(K, 'chair', x, z), [X, Z]);
    // The room is painted a warm white, with white tiles as high as the worktops need them and a row of blue ones on top (looks.js, finish).
    L.paint = { [KITCHEN]: { wall: { id: M.PAINT, col: '#f4eedf', s: [31, 90] }, low: { h: 1.242, col: '#f2efe6', tile: [54, 0], row: { from: 1.188, col: '#34608f', tile: [27, 0] }, cap: null } } };
    // An old gas range against the long wall, where it is seen from the window and from the door; a cupboard stands where it was. The cupboard in the recess is an old hutch with plates in it.
    { const S = near(K, 'range', 7625, 11120), u = F.uses.find(u => u.room === KITCHEN && u.kind === 'cook' && u.piece === 'range'); S.at = [4020, 10010]; S.n = [1, 0]; Object.assign(S, { w: 840, d: 640, h: 920, style: 'old', pots: [['saucepan', 0, 2.4], ['skillet', 1, 0.3]], shelf: true, hour: 8.45 }); if (u) { u.at = [4660, 10010]; u.n = [-1, 0]; }
      add(KITCHEN, 'counter', [7625, 11120], [-1, 0], 760, 620, 910, { style: near(K, 'counter', 7625, 11830).style, v: 0.52 }); Object.assign(near(K, 'uppers', 7770, 11120), { hood: false, y: 1400, h: 720 }); Object.assign(near(K, 'cabinet', 3278, 9100), { style: 'hutch', col: '#8fa79b' }); rm(near(K, 'clock', 3722, 9985)); }
    // The long wall behind stove and table: whatever a family hangs up where it cooks and eats (lived.js). From the window: a calendar, drawings, a clock, an open shelf with its radio plugged in below, pans over the stove. The corner beside the window stays bare, there the steam has to show.
    { const at = (x, n) => (kind, z, y, w, h, d, spread, more) => add(KITCHEN, kind, [x + d / 2, z], n, w, d, h, { y, flat: true, spread, ...more }), on = at(3700, [1, 0]), back = at(3063, [1, 0]), TURN = Math.PI / 180, near8 = [0.08, 0.08, 0.08];
      on('openshelf', 11010, 1400, 1240, 430, 170, [0.22, 0.42, 0.50], { plug: [-0.700, -0.277] }); on('hookrail', 10010, 1660, 740, 60, 60, [0.10, 0.50, 0.12], { hang: ['copper pan', 'ladle', 'copper', 'whisk', 'colander'] }); on('plate', 9622, 1285, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'switch', gang: 1 }); on('plate', 11710, 1045, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'socket' }); on('calendar', 12215, 1500, 230, 330, 10, near8);
      on('clock', 11915, 1650, 250, 250, 45, [0.10, 0.12, 0.10], { style: 'kitchen', hour: 8.45 }); on('drawing', 12165, 1275, 297, 210, 6, near8, { what: 'house', a: -2.5 * TURN, loose: [1, -1], v: 0.61 }); on('drawing', 11885, 1300, 210, 297, 6, near8, { what: 'sea', a: 3 * TURN, loose: [-1, -1], v: 0.23 }); on('drawing', 11475, 900, 297, 210, 6, near8, { what: 'car', a: 1.5 * TURN, loose: [1, 1], v: 0.84 });
      on('spicerack', 12545, 1345, 285, 270, 85, [0.10, 0.12, 0.06]); back('hookrail', 8492, 1620, 240, 60, 60, [0.16, 0.90, 0.10], { hang: ['apron', null] }); }
    near(in_(LIVING), 'armchair', 2327, 2493).cat = true; // the blue armchair belongs to the cat (../assets/cats): nobody sits down there, nothing lies on it
    void DINING;
  },
  // A branch for the parrots, screwed to the wall between two kitchen windows (close/perch.js). at: on the face of the wall, from the origin and the ground of the record; way: out of the wall.
  outside: [{ kind: 'perch', at: [6.571, 6.13, -2.616], way: [0.9866, 0, -0.1634] }],
  // The way from the kitchen into the hall has lost its door, as in many an old kitchen.
  doors(P) { P.doors.find(d => d.id === 12).fit = { leaf: false, open: 1 }; },
};
// A brick house on the west side of Grant Avenue between Clay and Sacramento: three shops, and flats above them behind the windows of the street, as in most houses of Chinatown. The files know only the shops and leave the storeys above to offices.
// Three of the rooms towards the street are arranged for a film that looks in from outside: a small kitchen at the top left, where a child does its schoolwork; four people at cards in the middle on the right; below, somebody asleep before the television and somebody who folds linen at the right window.
const GRANT = {
  known: { units: 3, kind: 'homes' },
  furnish(L) {
    const { P, F } = L, all = F.pieces, KEEP = /^(plate|detector|curtain|radiator|heater|vent)$/, old = { style: 'old' }, IN = [0, 1], OUT = [0, -1], LEFT = [-1, 0], RIGHT = [1, 0];
    const clear = id => { for (const l of [all, F.uses]) for (let i = l.length - 1; i >= 0; i--) if (l[i].room === id && !(l === all && KEEP.test(l[i].kind))) l.splice(i, 1); };
    const add = (room, kind, at, n, w, d, h, more = {}) => all.push({ kind, room, k: P.zones[room].k, at, n, w, d, h, y: 0, v: ((at[0] * 0.00731 + at[1] * 0.00317) % 1 + 1) % 1, ...more }), use = (room, kind, at, n, more) => F.uses.push({ id: F.uses.length, kind, room, unit: P.zones[room].home, at, n, places: 1, piece: null, ...more }), chair = (room, at, n) => { add(room, 'chair', at, n, 440, 470, 880, { style: 'dining' }); use(room, 'sit', at, n, { piece: 'chair', on: true, what: 'eat', table: 9000 + room }); };
    // Kitchen: everything to cook with along the right wall, a table for two on the left; the chair at its far side looks out over the street.
    clear(61); P.zones[61].name = 'kitchen'; P.zones[61].cook = true;
    add(61, 'sink', [6565, 3345], LEFT, 900, 620, 910, old); use(61, 'wash', [5925, 3340], RIGHT, { piece: 'sink' }); add(61, 'range', [6570, 1915], LEFT, 760, 620, 920, { ...old, pots: true }); use(61, 'cook', [5930, 1910], RIGHT, { piece: 'range' }); add(61, 'uppers', [6715, 1915], LEFT, 760, 330, 380, { ...old, hood: true, y: 1750 });
    for (const z of [2595, 1235]) { add(61, 'counter', [6565, z], LEFT, 600, 620, 910, old); add(61, 'uppers', [6712, z], LEFT, 600, 330, 720, { ...old, hood: false, y: 1400 }); }
    add(61, 'table', [4895, 2090], RIGHT, 1100, 700, 750, { round: false, style: 'classic', lay: 'school' }); chair(61, [4895, 2890], OUT); chair(61, [4900, 1285], IN); add(61, 'lamp', [5375, 2190], IN, 280, 280, 200, { style: 'dome', low: 0, on: 0.2, y: 3490 }); add(61, 'clock', [5670, 4090], OUT, 310, 40, 310, { y: 2060 });
    // Four around a table, the side towards the street left open.
    clear(31); add(31, 'table', [7700, 2000], IN, 1100, 800, 750, { round: false, style: 'classic', lay: 'cards' }); chair(31, [7415, 2650], OUT); chair(31, [7975, 2650], OUT); chair(31, [6900, 1995], RIGHT); chair(31, [8500, 2000], LEFT);
    add(31, 'sideboard', [4340, 1735], RIGHT, 1500, 480, 880); add(31, 'cabinet', [7125, 3445], OUT, 900, 400, 1900); add(31, 'lamp', [7700, 2000], IN, 280, 280, 700, { style: 'chandelier', low: 0, on: 0.2, y: 3490 }); add(31, 'plant', [4480, 765], IN, 420, 420, 1246);
    // The sofa stands further to the left, clear of the way in; before the right window a narrow table for the linen. Who is asleep before the television sits in the armchair: the lens looks in at the left window, and a pier hides the sofa from it.
    for (const p of all) if (p.room === 5 && /^(sofa|coffeetable|rug|floorlamp)$/.test(p.kind)) p.at = [p.at[0] - 800, p.at[1]]; for (const u of F.uses) if (u.room === 5 && u.piece === 'sofa') u.at = [u.at[0] - 800, u.at[1]];
    { const at = [6530, 3040], l = Math.hypot(8912 - at[0], 1882 - at[1]), n = [(8912 - at[0]) / l, (1882 - at[1]) / l]; for (const q of [...all, ...F.uses]) if (q.room === 5 && (q.kind === 'armchair' || q.kind === 'sit' && q.piece === 'armchair')) { q.at = at.slice(); q.n = n; if (q.kind === 'sit') q.what = 'tv'; } }
    P.zones[5].telly = true; add(5, 'table', [7505, 705], IN, 1000, 420, 750, { round: false, style: 'classic', lay: 'linen' }); add(5, 'laundry', [8335, 905], IN, 420, 320, 300);
  },
};
const HOMES = { '0500020A:52476': LOMBARD, '1157,855:39986': GRANT };
export const byHand = r => HOMES[(r.lot ?? Math.round(r.o[0]) + ',' + Math.round(r.o[1])) + ':' + r.seed] ?? null;
