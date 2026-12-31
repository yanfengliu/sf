// Homes arranged by hand on top of the rules: where a film looks from ten centimetres away. A home is found by its lot, or by where it stands (houses outside the first area have no lot), and by its seed, so nobody else gets its things when the numbers of the houses change. Places are millimetres of the plan, as furnish.js writes them.
// L.way: where a film's lens goes, [x, height above the floor, z]; what stands beside that way gets as many sides as it takes (cell.js, close).
// known: facts that count instead of what the city's files say. furnish(L), doors(P): changes to the finished plan. L.close: things that are drawn by themselves because a lens comes within a hand's breadth (close/index.js).
// cat on an armchair: it is kept free, and the top of its back gives way where a cat lies. lay on a table: what lies on it (laid.js). pots on a range: a pot at the back on the left, a pan in front on the right. telly on a zone: its first lamp is a television, whatever the seed of its window says.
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
    const T = near(K, 'table', 5211, 11458); T.at = [4480, 11050]; for (const [x, z, X, Z] of [[5716, 11733, 4985, 11325], [5716, 11183, 4985, 10775], [4706, 11733, 3975, 11325], [4706, 11183, 3975, 10775]]) seat(near(K, 'chair', x, z), [X, Z]);
    // The long wall behind the table: whatever a family hangs up where it eats (lived.js). From the window: a calendar, drawings and a snapshot, an open shelf with its radio plugged in below, hooks with towels. The corner beside the window stays bare, there the steam has to show.
    { const on = (kind, z, y, w, h, d, spread, more) => add(KITCHEN, kind, [3700 + d / 2, z], [1, 0], w, d, h, { y, flat: true, spread, ...more }), TURN = Math.PI / 180;
      on('openshelf', 11010, 1400, 1240, 430, 170, [0.22, 0.42, 0.50]); on('hookrail', 9985, 1600, 680, 60, 60, [0.10, 0.92, 0.12]); on('plate', 9622, 1120, 72, 117, 8, [0.05, 0.05, 0.05], { style: 'switch', gang: 1 }); on('calendar', 12215, 1500, 230, 330, 10, [0.08, 0.08, 0.08]); on('snapshot', 11925, 1735, 200, 150, 20, [0.08, 0.08, 0.08], { a: 3 * TURN });
      on('drawing', 12165, 1228, 297, 210, 6, [0.08, 0.08, 0.08], { what: 'house', a: -2.5 * TURN, loose: [1, -1], v: 0.61 }); on('drawing', 11885, 1300, 210, 297, 6, [0.08, 0.08, 0.08], { what: 'sea', a: 3 * TURN, loose: [-1, -1], v: 0.23 }); on('drawing', 11475, 1050, 297, 210, 6, [0.08, 0.08, 0.08], { what: 'car', a: 1.5 * TURN, loose: [1, 1], v: 0.84 }); }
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
