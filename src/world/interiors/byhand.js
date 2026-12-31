// Homes arranged by hand on top of the rules: where a film looks from ten centimetres away. A home is found by its lot, or by where it stands (houses outside the first area have no lot), and by its seed, so nobody else gets its things when the numbers of the houses change. Places are millimetres of the plan, as furnish.js writes them.
// known: facts that count instead of what the city's files say. furnish(L), doors(P): changes to the finished plan.
const near = (list, kind, x, z) => list.filter(p => p.kind === kind).reduce((a, p) => { const d = Math.hypot(p.at[0] - x, p.at[1] - z); return !a || d < a[0] ? [d, p] : a; }, null)?.[1];

// Three floors up over Lombard Street, west of Hyde. In the morning the sun stands low before the kitchen window, whoever lives here makes coffee, and a straight line leads from that window through hall and living room out over the street.
const KITCHEN = 12, HALL = 8, LIVING = 9, DINING = 10;
const LOMBARD = {
  furnish({ P, W, F }) {
    const all = F.pieces, rm = p => { const i = all.indexOf(p); if (i >= 0) all.splice(i, 1); return p; }, in_ = id => all.filter(p => p.room === id), add = (room, kind, at, n, w, d, h, more = {}) => { const p = { kind, room, k: P.zones[room].k, at, n, w, d, h, y: 0, v: 0.37, ...more }; all.push(p); return p; };
    const seat = (p, at, n = p.n) => { const u = F.uses.find(u => u.on && u.room === p.room && Math.hypot(u.at[0] - p.at[0], u.at[1] - p.at[1]) < 5); p.at = at; p.n = n; if (u) { u.at = at.slice(); u.n = n; } return p; }, use = (room, kind, at, n, more) => F.uses.push({ id: F.uses.length, kind, room, unit: P.zones[room].home, at, n, places: 1, piece: null, ...more });
    // The double door between hall and living room stands a hand's breadth further from the fireplace, clear of that line.
    { const d = P.doors.find(d => d.id === 9), by = 85; for (const q of [d.p, d.q]) q[0] += by; for (const id of [HALL, LIVING]) for (const s of W.get(id).segs) for (const o of s.doors) if (o.door === d) { o.s0 += by * s.t[0]; o.s1 += by * s.t[0]; } near(in_(HALL), 'picture', 4266, 6654).at[0] = 4320; near(in_(LIVING), 'plate', 4017, 6515).at[0] = 4080; }
    // Kitchen: an old butcher's table before the window in place of two cupboards; on it the coffee is made. The eating table moves out of the way.
    const K = in_(KITCHEN); for (const x of [5970, 5230]) rm(near(K, 'counter', x, 12465));
    add(KITCHEN, 'block', [6005, 12365], [-1, 0], 810, 810, 910);
    use(KITCHEN, 'cook', [5440, 12280], [1, 0], { piece: 'block', what: 'coffee' });
    const T = near(K, 'table', 5211, 11458); T.at = [4480, 11050]; for (const [x, z, X, Z] of [[5716, 11733, 4985, 11325], [5716, 11183, 4985, 10775], [4706, 11733, 3975, 11325], [4706, 11183, 3975, 10775]]) seat(near(K, 'chair', x, z), [X, Z]);
    void DINING;
  },
  // The way from the kitchen into the hall has lost its door, as in many an old kitchen.
  doors(P) { P.doors.find(d => d.id === 12).fit = { leaf: false, open: 1 }; },
};
// A brick house on the west side of Grant Avenue between Clay and Sacramento: three shops, and flats above them behind the windows of the street, as in most houses of Chinatown. The files know only the shops and leave the storeys above to offices.
const GRANT = { known: { units: 3, kind: 'homes' } };
const HOMES = { '0500020A:52476': LOMBARD, '1157,855:39986': GRANT };
export const byHand = r => HOMES[(r.lot ?? Math.round(r.o[0]) + ',' + Math.round(r.o[1])) + ':' + r.seed] ?? null;
