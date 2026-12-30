// What each room is for, and the doors between them. Input is a plan from plan.js; it gets names on its zones and a list of doors.
// The choice is made over all combinations at once: the front room with the bay is the parlor, the kitchen lies at the rear or beside the dining room, baths stand over baths.
import { homeProgram } from './facts.js';
import { roomForBaths, serviceRooms } from './household.js';
import { rng } from '../buildings/geo.js';
import { contacts, spans, touching, privateSteps, bayOf } from './plan.js';
import { fitOf } from './trades.js';
import { floorAt, stepIn } from './stoop.js';
import { area, box, holds, minus, parts, within, cutoff, join, overlap } from './shape.js';

const size = q => (q[2] - q[0]) * (q[3] - q[1]) / 1e6, LEAF = 780; // width of a room door
const WET = /bath|wc|kitchen|laundry/;

// A raised street door facing the closed back of a shared switchback.
// Keep the existing entry steps and give them a passage round the side
// to the first landing. Leave the garage drive and its other exits clear.
function stairLobby(P) {
  const e = P.ent;
  if (!P.raise || P.kind !== 'homes' || P.homes.length < 2 || !e?.drawn || e.side) return;
  const g = P.zones.find(z => z.k === e.k && z.public && z.use === 'garage' && z.step);
  if (!g || g.step.side || g.step.up >= 0) return;
  const s = P.stairs.find(f => f.from === e.k && f.owner < 0 && f.dog && !f.round && !f.second);
  if (!s?.path?.length || s.path[0][2] !== s.rect[3] || Math.abs(s.y0 - g.y) > .01) return;
  const [x, z, X, Z] = s.rect, l = P.at.get(e.k), step = g.step;
  if (step.rect[0] < x || step.rect[2] > X || e.x0 < x || e.x1 > X || z - step.rect[3] < 900) return;
  const lift = P.lift?.levels.includes(e.k) && P.lift.rect;
  const end = lift && lift[1] >= Z + 1300 && lift[1] <= Z + 1800 ? lift[1] : Z + 1500;
  const bay = l.doors.filter(d => d.kind === 'garage').map(d => bayOf(d, 5200));
  if (!bay.length) return;
  for (const [a, b] of [[x - 1600, x], [X, X + 1600]]) {
    // A pocket beyond the turn keeps hall furniture off the lift threshold.
    const landing = a < x ? [x, Z, X + 650, end] : [x - 650, Z, X, end];
    const hall = [[x, e.z, X, z], landing, [a, step.rect[3], b, end]];
    if (!hall.every(r => overlap(g.loops, r) > size(r) - .004)) continue;
    const loops = join(hall.map(r => within(g.loops, r)));
    if (bay.some(r => overlap(loops, r) > .001)) continue;
    if (g.wins.some(w => holds(loops, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180))) continue;
    const garage = hall.reduce((p, r) => minus(p, r), g.loops);
    if (parts(garage).length !== 1 || parts(loops).length !== 1) continue;
    const lobby = { id: P.zones.length, k: l.k, home: -1, use: 'hall', name: 'hall', public: true,
      wins: [], lit: 0, front: 0, rear: 0, y: g.y, h: g.h, step, loops, area: area(loops) };
    g.loops = garage; g.area = area(garage); delete g.step;
    relink(P, g); P.zones.push(lobby); relink(P, lobby);
    return [g, lobby];
  }
}

export function nameRooms(P) {
  P.doors = []; P.lack = []; const by = k => P.zones.filter(z => z.k === k); P.wets = new Map();
  for (const z of P.zones) { const l = P.at.get(z.k), W = [...l.wins, ...l.doors].filter(w => holds(z.loops, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180)); z.wins = W.filter(w => w.kind !== 'door' && w.kind !== 'garage' && !w.over); z.lit = z.wins.reduce((s, w) => s + w.w, 0); z.front = z.wins.reduce((s, w) => s + (w.n[1] < -0.35 ? w.w : 0), 0); z.rear = z.wins.reduce((s, w) => s + (w.n[1] > 0.6 ? w.w : 0), 0); z.b = box(z.loops); }
  P.near = new Map(); for (const k of new Set(P.zones.map(z => z.k))) { const zs = by(k); for (let i = 0; i < zs.length; i++) for (let j = i + 1; j < zs.length; j++) link(P, zs[i], zs[j]); }
  parallelHalls(P);
  landingFlats(P);
  for (const w of P.zones) if (w.use === 'well') for (const z of P.zones) if (z.k === w.k && z !== w && !/well|stair|lift/.test(z.use) && long(P, w, z) > 640) { z.lit += 0.9; (z.shafts ??= []).push(w.id); }
  for (const h of P.homes) { const zs = P.zones.filter(z => z.home === h.id && !/stair|well|lift/.test(z.use)); if (h.kind === 'home') dwell(P, h, zs); else if (h.kind === 'guest') guest(P, h, zs); else if (h.sells) sale(P, h, zs); else trade(P, h, zs); }
  for (const z of P.zones) if (z.home < 0 || !z.name) z.name ??= common(P, z);
  const parking = stairLobby(P);
  streetDoor(P);
  if (P.r.o2?.podium) arcade(P);
  for (const z of P.zones.slice()) if (z.home < 0 && z.unit !== undefined) shopDoors(P, z.unit, [z, ...P.zones.filter(q => q !== z && q.k === z.k && q.home < 0 && q.public && /lobby|corridor/.test(q.use))]); for (const h of P.homes) frontDoor(P, h); commonDoors(P); stores(P); attic(P); reach(P);
  for (const d of P.doors) if (d.extra && d.kind === 'front') rearPassage(P, d);
  for (const d of P.doors) if (d.extra && d.kind === 'front') {
    if (P.zones[d.a]?.name === 'bed') privateBedroom(P, d);
    else privateLanding(P, d);
  }
  // In a short entrance hall keep a clear turn between the
  // front door and the kitchen. Retain privacy doors to bath and bed.
  for (const h of P.homes) if (h.shortEntry) {
    for (const d of P.doors) {
      const a = P.zones[d.a], b = P.zones[d.b];
      if (a?.home !== h.id) continue;
      if (d.kind === 'front') d.aisle = true;
      if (d.kind === 'door' && b?.home === h.id && b.use === 'hall' &&
          /^(kitchen|studio|dining)$/.test(a.name)) d.kind = 'wide';
    }
    delete h.shortEntry;
  }
  kitchenReturn(P);
  for (const d of P.doors) guestTurn(P, d);
  circulation(P);
  readingNooks(P);
  if (parking && !joined(P, ...parking)) door(P, ...parking, 'door', 860);
  privateSteps(P, relink);
  stairFoot(P);
  stairBay(P);
  topLandings(P);
  studyBath(P);
  middleRooms(P);
  for (const h of P.homes) if (h.stairInside && h.kind === 'home' && h.floors.length === 2) rearWindows(P, h);
  compactHomes(P);
  serviceRooms(P);
  roomForBaths(P, reshape, fitsFrame);
  return P;
}
const near = (P, a, b) => P.near.get(a.id < b.id ? a.id * 65536 + b.id : b.id * 65536 + a.id) ?? [], long = (P, a, b) => near(P, a, b)[0]?.len ?? 0;
// What is left of a stretch of wall for doors. Nobody steps through a door into a strip that is hardly deeper than the wall, as it stays beside a stair along a slanted wall; and beside the steps behind the street door (stoop.js) the floor lies lower. s: on which side of the wall the room is.
const DEEP = 360;
function usable(c, z, s) {
  const n = Math.max(2, Math.round(c.len / 50)), at = i => [0, 1].map(k => c.a[k] + (c.b[k] - c.a[k]) * i / n), X = c.n[0] * s, Z = c.n[1] * s, ok = i => { const p = at(i < 1 ? 0.6 : i > n - 1 ? n - 0.6 : i); return holds(z.loops, p[0] + X * DEEP, p[1] + Z * DEEP) && holds(z.loops, p[0] + X * 150, p[1] + Z * 150) && (!z.step || Math.abs(floorAt(z, p[0] + X * 200, p[1] + Z * 200) - z.y) < 0.06); };
  if (!z.step && [0, 0.2, 0.4, 0.6, 0.8, 1].every(k => ok(k * n))) return [c]; const out = []; let from = -1; for (let i = 0; i <= n + 1; i++) { const on = i <= n && ok(i); if (on && from < 0) from = i; if (!on && from >= 0) { if (i - 1 > from) out.push([from <= 2 ? 0 : from, i - 1 >= n - 2 ? n : i - 1]); from = -1; } } return out.length === 1 && !out[0][0] && out[0][1] === n ? [c] : out.map(([i, j]) => ({ ...c, a: at(i), b: at(j), len: c.len * (j - i) / n }));
}
function link(P, a, b) { if (a.b[0] > b.b[2] + 5 || b.b[0] > a.b[2] + 5 || a.b[1] > b.b[3] + 5 || b.b[1] > a.b[3] + 5) return; const no = z => /stair|well|lift/.test(z.use), c = contacts(a.loops, b.loops).filter(s => s.len > 480).flatMap(s => (no(a) ? [s] : usable(s, a, -1))).flatMap(s => (no(b) ? [s] : usable(s, b, 1))).filter(s => s.len > 480).sort((s, t) => t.len - s.len); const key = a.id < b.id ? a.id * 65536 + b.id : b.id * 65536 + a.id; if (c.length) P.near.set(key, c); else P.near.delete(key); }
function relink(P, z) { z.b = box(z.loops); for (const o of P.zones) if (o.k === z.k && o !== z) o.id < z.id ? link(P, o, z) : link(P, z, o); }
// Does this place lie over a bath or kitchen of the floor below? 1 right over it, less the farther away; the lowest floor may put its pipes anywhere.
function over(P, z) { const w = P.wets.get(z.k - 1); if (!w) return 0.5; let best = 0; for (const o of w) { const dx = Math.max(0, o.b[0] - z.b[2], z.b[0] - o.b[2]), dz = Math.max(0, o.b[1] - z.b[3], z.b[1] - o.b[3]); best = Math.max(best, 1 - Math.hypot(dx, dz) / 2500); } return best; }
const wet = (P, z) => { if (!P.wets.has(z.k)) P.wets.set(z.k, []); P.wets.get(z.k).push(z); };

// ---- a home
// Below a hillside, a thin strip between retaining walls can join
// spaces on the outline even when it cannot take a door. Size a
// daylight studio from its accessible floor, not buried foundations.
function lowerFlat(P, h, zs) {
  if (!h.extra || h.floors.length !== 1 || h.floors[0] >= P.ent.k || h.door?.street ||
      zs.some(z => z.step || z.cellar || z.stairway || !/^(hall|small|big)$/.test(z.use))) return;
  const hall = zs.find(z => z.use === 'hall');
  const entry = hall && P.zones.find(z => z.k === hall.k && landing(z) && long(P, z, hall) >= 950);
  if (!entry) return;
  const core = new Set([hall]);
  for (const z of core) for (const q of zs) if (z !== q && long(P, z, q) >= 600) core.add(q);
  const wet = [...core].find(z => z.use === 'small' && z.area < 3 && long(P, z, hall) >= 2300);
  const room = [...core].find(z => z.use === 'big' && z.lit > 1 && z.area >= 17 && long(P, z, hall) >= 1800);
  if (!wet || !room || core.size !== 3) return;
  const removed = zs.filter(z => !core.has(z));
  const covered = removed.filter(z => !z.wins.length && !z.lit && z.loops.flat().every(([x,y]) => P.S.ground(x,y) - z.y > .55));
  if (!covered.length || removed.some(z => [...core].some(q => touching(z.loops, q.loops) > 430))) return;
  const shed = removed.filter(z => !covered.includes(z));
  if (shed.length > 1 || shed.some(z => z.area > 16 || !z.wins.length || !z.loops.flat().some(([x,y]) => Math.abs(P.S.ground(x,y) - z.y) < .3))) return;
  const full = join([hall.loops, wet.loops]);
  const b = box(full), w = wet.b;
  // The toilet occupies a thin bay at the end of the hall. Borrow
  // the end window and the part of the hall beyond the front door.
  for (let face = 0; face < 4; face++) {
    if (Math.abs(w[face] - b[face]) > 1) continue;
    const cut = b.slice(), sign = face < 2 ? 1 : -1;
    cut[(face + 2) % 4] = b[face] + 2350 * sign;
    const bath = within(full, cut), lobby = minus(full, cut), q = box(bath);
    if (area(bath) < 4.1 || area(bath) > 6.2 || Math.min(q[2]-q[0], q[3]-q[1]) < 1800 || area(bath) < size(q) * .93) continue;
    const before = [wet.wins, hall.wins], all = before.flat();
    const windows = loops => all.filter(w => holds(loops, w.at[0] - w.n[0]*180, w.at[1] - w.n[1]*180));
    wet.wins = windows(bath);
    hall.wins = windows(lobby);
    if (wet.wins.length + hall.wins.length !== all.length ||
        !reshape(P, [[wet, bath], [hall, lobby]], () => long(P, wet, hall) >= 1250 && long(P, hall, room) >= 1800 && long(P, entry, hall) >= 950)) {
      [wet.wins, hall.wins] = before;
      continue;
    }
    for (const z of [wet, hall]) {
      z.lit = z.wins.reduce((s, w) => s + w.w, 0);
      z.front = z.wins.reduce((s, w) => s + (w.n[1] < -.35 ? w.w : 0), 0);
      z.rear = z.wins.reduce((s, w) => s + (w.n[1] > .6 ? w.w : 0), 0);
    }
    for (const z of covered) Object.assign(z, { home: -1, use: 'void', name: 'void' });
    for (const z of shed) Object.assign(z, { home: -1, use: 'store', name: 'workshop', public: true });
    zs.splice(0, zs.length, ...core);
    h.area = zs.reduce((s, z) => s + z.area, 0);
    h.prog = homeProgram(h.area, P.F.era, null, rng(P.r.seed * 13 + h.id));
    return [room, hall];
  }
}

function dwell(P, h, zs) {
  const lower = lowerFlat(P, h, zs);
  const era = P.F.era, old = era === 'edwardian' || era === 'marina', halls = zs.filter(z => z.use === 'hall'), hallOf = z => halls.reduce((s, q) => Math.max(s, q.k === z.k ? long(P, z, q) : 0), 0); for (const z of halls) z.name = z.stairway ? 'stairs' : 'hall';
  let big = zs.filter(z => z.use === 'big' && !z.cellar), small = zs.filter(z => z.use === 'small' && !z.cellar), prog = h.prog; const cellar = zs.filter(z => z.cellar); if (!big.length && small.length) { small.sort((a, b) => b.area - a.area); big = [small.shift()]; }
  if (!big.length) { for (const z of zs) z.name ??= z.use === 'garage' ? 'garage' : 'store'; return; }
  // more small rooms that could be rooms, and big ones that are none
  for (const z of big.slice()) if (big.length > 1 && (z.area < 6.2 || Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) < 1750 && z.area < 9)) { big.splice(big.indexOf(z), 1); small.push(z); } for (const z of small.slice()) if (z.area > 8.5 && z.lit > 0.6 && big.length < prog.big) { small.splice(small.indexOf(z), 1); big.push(z); }
  // a home needs a bath: if there is no room for one, it is cut out of another room
  const fit = z => z.area > 2.7 && z.area < 13 && Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) > 1250, wants = Math.min(prog.baths, Math.max(1, Math.floor(h.area / 42))); for (let i = small.filter(fit).length; i < wants && i < 3; i++) { const from = [...big, ...small].filter(z => z.area > (big.includes(z) ? 9.5 : 5.5)).sort((a, b) => (a.lit > 0.5 ? a.area : a.area + 9) < (b.lit > 0.5 ? b.area : b.area + 9) ? 1 : -1); let q = null; for (const z of from.slice(0, 5)) if (q = carve(P, z, halls, i > 0)) break; if (!q) break; small.push(q); zs.push(q); }
  const roof = big.reduce((m, z) => Math.max(m, z.k), -99), base = halls.length ? Math.min(...halls.filter(z => !z.stairway).map(z => z.k), roof) : roof, single = big.length === 1, sum = big.reduce((s, z) => s + z.area, 0); void sum;
  // living room, kitchen and dining room together
  const view = P.R() < 0.14 ? 0.8 : old ? 5 : 3.6, score = { living: z => (z.front > 0 ? view : 0) + Math.min(4, z.front) * 0.5 + Math.min(4, z.lit) * 0.35 + Math.min(26, z.area) * 0.11 - (z.through ? 1.5 : 0) - Math.abs(z.k - (h.floors.length > 1 ? h.living ?? base : z.k)) * 1.6 - (z.lit < 0.4 ? 5 : 0), kitchen: z => (old && z.rear > 0 ? 1.5 : 0) + (z.lit > 0.4 ? 1.2 : -1) - Math.abs(z.area - (h.area > 110 ? 13 : 10)) * 0.13 + over(P, z) * 2.4 - (z.front > 0 ? 1.4 : 0) + (hallOf(z) > 850 ? 0.4 : 0), dining: z => -Math.abs(z.area - 13) * 0.08 + (z.lit > 0.4 ? 0.3 : 0.1) }, join = (a, b, g) => (a.k !== b.k ? -5 : long(P, a, b) > 1500 ? g : long(P, a, b) > 850 ? g * 0.6 : 0);
  const spare = big.length - 1 - prog.beds, open = !single && (spare < 1 || !old && (h.area < 105 || P.R() < 0.4)); let best = null; // open: the kitchen is part of the living room
  const alone = small.filter(z => z.area > 4.4 && Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) > 1500 && small.filter(fit).length > wants); const dine = prog.dining && spare >= (open ? 1 : 2);
  for (const a of big) { const ka = open || single ? [null, ...alone] : [...big.filter(z => z !== a), ...alone.map(z => z)]; for (const b of ka) { if (b === a) continue; const da = dine && !single ? [null, ...big.filter(z => z !== a && z !== b)] : [null]; for (const c of da) { const s = score.living(a) + (b ? score.kitchen(b) + (alone.includes(b) ? -0.4 : 0) + join(a, b, 0.5) : over(P, a) * 0.8 - (alone.length ? 0.9 : 0)) + (c ? score.dining(c) + join(a, c, 1.7) + (b ? join(b, c, 1.4) : 0) : dine ? -0.8 : 0); if (!best || s > best.s) best = { s, a, b, c }; } } }
  const { a, b, c } = best; a.name = single ? 'studio' : 'living'; if (b) { b.name = 'kitchen'; wet(P, b); } else { a.cook = true; wet(P, a); } if (c) c.name = 'dining'; if (b && small.includes(b)) small.splice(small.indexOf(b), 1);
  // the other large rooms: bedrooms first, the rest by taste
  const left = big.filter(z => !z.name).sort((p, q) => (q.lit > 0.4 ? 1 : 0) - (p.lit > 0.4 ? 1 : 0) || (p.through ? 1 : 0) - (q.through ? 1 : 0) || q.area - p.area), R = P.R; let beds = 0; for (const z of left) { if (z.lit < 0.35 && z.area < 24) { z.name = R() < 0.5 && beds ? 'study' : 'store'; if (z.area > 8 && z.name === 'store' && long(P, z, a) > 1500) z.name = 'dining'; continue; } if (beds < prog.beds || beds === 0) { z.name = 'bed'; beds++; } else z.name = !c && z.k === a.k && long(P, z, a) > 1500 && !left.some(q => q.name === 'dining') ? 'dining' : ['study', 'guest', 'family', 'guest', 'study'][Math.floor(R() * 5)]; }
  if (beds < Math.min(1, prog.beds)) { const z = big.filter(q => /store|study|dining|family|guest/.test(q.name) && q.area > 7.5).sort((p, q) => (q.lit > 0.4 ? 20 : 0) + q.area - (p.lit > 0.4 ? 20 : 0) - p.area)[0]; if (z) { z.name = 'bed'; beds++; } }
  if (!beds) a.name = 'studio'; h.beds = beds; // no bedroom: the bed is in the living room, often folded into the wall. Baths where the pipes are, the water closet apart in old houses, a pantry at the kitchen, the rest closets
  let baths = 0; const beds1 = big.filter(z => /bed|guest/.test(z.name)), order = small.filter(fit).sort((p, q) => rank(q) - rank(p)); function rank(z) { return over(P, z) * 2 + (hallOf(z) > 820 ? 2 : 0) - Math.abs(z.area - 4.6) * 0.3 - (z.front > 0 ? 1.2 : 0) + (z.lit > 0 && z.lit < 1.6 ? 0.5 : 0) + beds1.reduce((s, q) => s + (q.k === z.k ? 0.25 : 0), 0); }
  for (const z of order) { if (baths < wants && (hallOf(z) > 760 || beds1.some(q => long(P, z, q) > 760) || !halls.length)) { z.name = 'bath'; baths++; wet(P, z); } } h.baths = baths; if (!baths && small.length) { const z = small.slice().sort((p, q) => q.area - p.area)[0]; if (z.area > 1.7) { z.name = 'bath'; h.baths = 1; wet(P, z); } }
  let wc = 0, wash = 0, pantry = 0; for (const z of small) { if (z.name) continue; const n = Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]); if (old && !wc && h.area > 70 && z.area > 1.05 && z.area < 3 && n > 800 && over(P, z) > 0.4 && hallOf(z) > 700) { z.name = 'wc'; wc++; wet(P, z); } else if (b && !pantry && old && z.area < 6 && long(P, z, b) > 760) { z.name = 'pantry'; pantry++; } else if (!wash && h.area > 80 && z.area > 1.6 && z.area < 7 && over(P, z) > 0.3 && P.R() < 0.7) { z.name = 'laundry'; wash++; wet(P, z); } else if (z.lit > 0.4 && z.area > 5.4 && n > 1750) z.name = z.area > 6.6 && beds < prog.beds ? (beds++, h.beds = beds, 'bed') : 'study'; else z.name = z.lit > 0.4 && z.area > 2.2 ? 'nook' : 'closet'; }
  // garage level and cellar
  const down = ['family', 'guest', 'study', 'workshop']; for (let i = 3; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [down[i], down[j]] = [down[j], down[i]]; } if (cellar.some(z => z.use === 'garage')) down.length = 2; for (const z of cellar) { if (z.use === 'hall') { z.name = 'hall'; continue; } z.name = z.use === 'garage' ? 'garage' : z.use === 'big' && z.lit > 0.5 && z.area > 8 ? down.shift() ?? 'store' : z.area > 2.6 && z.area < 7 && !wash++ ? 'laundry' : 'store'; if (z.name === 'laundry') wet(P, z); } for (const z of zs) z.name ??= z.use === 'garage' ? 'garage' : 'store';
  // A former inner store between the hall and rear window becomes
  // the kitchen or a dining room, with a wide opening for daylight.
  for (const q of zs) if (q.throughStudio !== undefined) {
    const rear = P.zones[q.throughStudio];
    if (q.name !== 'closet' || rear.name !== 'studio') continue;
    if (rear.cook) {
      q.name = 'kitchen';
      if (old) door(P, rear, q, 'wide', Math.min(1800, long(P, rear, q) - 200));
      delete rear.cook;
      P.wets.set(q.k, P.wets.get(q.k).map(t => t === rear ? q : t));
    } else q.name = 'dining';
  }
  wetSpare(P, zs);
  studioPass(P, zs);
  galley(P, zs);
  welcome(P, h, zs);
  wingRooms(P, h, zs);
  vestibule(P, h, zs);
  landingBath(P, h, zs);
  // Keep a clear path into a single room shared by cooking and sleeping.
  if (lower && lower[0].name === 'studio') door(P, ...lower, 'wide', 1400);
  homeDoors(P, h, zs);
  landingDoors(P, h, zs);
}
const privateDoor = /^(bed|guest|bath|wc|laundry|pantry|store|closet)$/;
const landing = z => z.public && !/stair|well|lift|garage|store/.test(z.use);
// Two private halls can run side by side until an outside return
// pinches one of them off. Keep the two lanes separate. Take the
// missing width out of the rooms along the other hall only where
// both passages, their turning pads and the room doors still fit.
function parallelHalls(P) {
  if (P.homes.length < 2) return;
  const flat = h => h?.kind === 'home' && h.floors.length === 1;
  const on = P.zones.filter(z => z.loops.length && z.home >= 0);
  const divided = new Set();
  const halls = on.filter(z => z.use === 'hall' && !z.stairway && !z.step && flat(P.homes[z.home]));
  for (const a of halls) {
    if (a.home < 0 || a.use !== 'hall') continue;
    const same = on.filter(z => z.home === a.home && z.k === a.k);
    if (divided.has(a.home) || same.length < 2 || !P.zones.some(z => z.k === a.k && landing(z) && long(P, z, a) >= 800)) continue;
    const reached = new Set([a]);
    for (const q of reached) for (const z of same) if (long(P, q, z) >= 650) reached.add(z);
    if (reached.size === same.length) {
      if (landingWings(P, P.homes[a.home], same, a)) divided.add(a.home);
      continue;
    }
    let fixed = false;
    for (const h of halls) {
      if (h.home < 0 || h.use !== 'hall' || h.k !== a.k || h.home === a.home || long(P, a, h) < 1000) continue;
      const target = same.find(z => !reached.has(z) && z.use === 'big' && long(P, z, h) >= 900);
      if (target && reconnect(P, a, h, target)) { fixed = true; break; }
    }
    if (!fixed && (acrossStair(P, a, same, reached, halls) || separateFlat(P, same, reached))) divided.add(a.home);
  }
}

// A stair may cut the rear room off from its own hall. Where two
// flats can instead run across the building, keep both front doors
// and swap the unreachable room for the one beside the front hall.
function acrossStair(P, a, rooms, reached, halls) {
  const h = P.homes[a.home], back = rooms.filter(q => !reached.has(q));
  const plain = q => !q.step && !q.cellar && !q.stairway && /^(hall|small|big)$/.test(q.use);
  const litRoom = q => q.use === 'big' && q.lit > .5 && q.area >= 10;
  if (h.door?.street || h.shortEntry || back.length !== 1 || !rooms.every(plain) || !litRoom(back[0])) return;
  const room = back[0];
  const stair = P.zones.find(z => z.k === a.k && z.use === 'stair' && long(P, z, room) >= 1000);
  if (!stair || !rooms.some(q => q.use === 'small' && long(P, q, a) >= 800)) return;
  const entry = P.zones.find(z => z.k === a.k && landing(z) && long(P, z, a) >= 900);
  if (!entry) return;
  for (const b of halls) {
    const g = P.homes[b.home];
    if (b.k !== a.k || b.home < 0 || b.home === a.home || b.use !== 'hall' || g.shortEntry || g.door?.street || long(P, b, entry) < 900) continue;
    const side = P.zones.filter(z => z.home === b.home);
    if (!side.every(q => plain(q) && (q === b || long(P, q, b) >= 800)) || side.filter(q => q.use === 'big').length !== 1) continue;
    const front = side.find(litRoom);
    if (!front || long(P, front, a) < 850 || long(P, front, b) < 850) continue;
    const inner = side.find(q => q.use === 'small' && q.area >= 9 && !q.lit &&
      long(P, q, b) >= 1100 && long(P, q, room) >= 1250);
    if (!inner || !side.some(q => q !== inner && q.use === 'small' && long(P, q, b) >= 800)) continue;
    h.shortEntry = g.shortEntry = true;
    front.home = a.home;
    inner.throughStudio = room.id;
    room.home = b.home;
    h.area += front.area - room.area;
    g.area += room.area - front.area;
    return true;
  }
}

function reconnect(P, a, h, b) {
  const w = 1020; // Wall centers in millimeters
  const floor = P.zones.filter(z => z.k === a.k && z.loops.length);
  const update = changed => {
    for (const z of changed) {
      z.b = box(z.loops);
      // A pair can lose its shared edge altogether.
      for (const q of floor) if (q !== z) P.near.delete(Math.min(z.id, q.id) * 65536 + Math.max(z.id, q.id));
    }
    for (const z of changed) relink(P, z);
  };
  // Try both axes, with the adjoining hall on either side.
  for (const axis of [0, 1]) for (const sign of [1, -1]) for (const side of [1, -1]) {
    const nearEdge = (z, i, s) => s * z.b[i + (s < 0 ? 2 : 0)];
    const farEdge = (z, i, s) => -nearEdge(z, i, -s);
    const end = farEdge(a, axis, sign), start = nearEdge(b, axis, sign);
    if (start - end < 120 || start - end > 3600) continue;
    const t = 1 - axis, x = nearEdge(h, t, side);
    const edge = farEdge(a, t, side);
    if (Math.abs(edge - farEdge(b, t, side)) > 1 || edge - x < 100 || edge - x >= w) continue;
    const rect = (l, top, r, bottom) => {
      const s = [], e = [];
      s[t] = side * l; e[t] = side * r; s[axis] = sign * top; e[axis] = sign * bottom;
      return [Math.min(s[0], e[0]), Math.min(s[1], e[1]), Math.max(s[0], e[0]), Math.max(s[1], e[1])];
    };
    const bridge = rect(x, end - w, x + w, start + w);
    const pad = rect(edge - 1400, start, edge, start + w);
    const lane = rect(x + w, end - 2 * w, x + 2 * w, start + 2 * w);
    const hit = (z, q) => z.b[0] < q[2] && z.b[1] < q[3] && z.b[2] > q[0] && z.b[3] > q[1] && overlap(z.loops, q) > .0001;
    const cuts = floor.filter(z => hit(z, lane));
    if (cuts.some(z => z.home !== h.home || z !== h && (!/^(big|small)$/.test(z.use) || z.step))) continue;
    if (floor.some(z => z !== a && z !== h && z !== b && hit(z, bridge))) continue;
    const shapes = new Map();
    const take = (to, from, q) => {
      const pieces = [];
      for (const z of from) if (z !== to) {
        const rings = shapes.get(z) ?? z.loops;
        pieces.push(within(rings, q));
        shapes.set(z, minus(rings, q));
      }
      shapes.set(to, join([shapes.get(to) ?? to.loops, ...pieces]));
    };
    take(a, [b, h], bridge);
    take(a, [b], pad);
    take(h, cuts, lane);
    if (overlap(shapes.get(a), bridge) < size(bridge) - .003 || overlap(shapes.get(h), lane) < size(lane) - .003) continue;
    const old = [...shapes.keys()];
    const amount = z => area(shapes.get(z)) - area(z.loops);
    if (Math.abs(old.reduce((n, z) => n + amount(z), 0)) > .005) continue;
    if (old.some(z => parts(shapes.get(z)).length !== 1 || area(shapes.get(z)) < Math.min(6, z.area * .75))) continue;
    const links = [];
    for (const z of old) for (const q of floor) if (z !== q &&
        (z.home === q.home || landing(q)) && long(P, z, q) >= 800) links.push([z, q]);
    const saved = old.map(z => z.loops);
    const change = (z, loops) => { z.loops = loops; z.area = area(loops); };
    for (const [z, loops] of shapes) change(z, loops);
    update(old);
    if (long(P, a, b) >= 900 && links.every(([z, q]) => long(P, z, q) >= 800) &&
        cuts.every(z => z === h || long(P, z, h) >= 800)) {
      old.forEach((z, i) => { P.homes[z.home].area += z.area - area(saved[i]); });
      return true;
    }
    old.forEach((z, i) => change(z, saved[i]));
    update(old);
  }
  return false;
}

// In a long walk-up, communal storage may still count towards the
// original unit size. Where two complete daylight wings already face
// the landing, keep their dividing wall and give each its own entry.
function landingWings(P, h, rooms, start) {
  if (h.door?.street || rooms.length < 8 || rooms.length > 24 || rooms.some(q => q.step || q.cellar)) return;
  const metres = list => list.reduce((s, z) => s + z.area, 0);
  const actual = metres(rooms);
  if (actual < 90 || h.area - actual < 45 || h.area < actual * 1.35) return;
  const common = P.zones.filter(q => q.k === start.k && q.public && q.home < 0 && q.unit === undefined && q.use === 'small');
  if (metres(common) < 30) return;
  let best;
  for (const a of rooms) for (const b of rooms) {
    if (a.id >= b.id || a.use !== 'big' || b.use !== 'big' || long(P, a, b) < 800) continue;
    const wing = new Set([start]);
    for (const z of wing) for (const q of rooms) {
      if (wing.has(q) || z === a && q === b || z === b && q === a) continue;
      if (long(P, z, q) >= 650) wing.add(q);
    }
    if (wing.size < 4 || rooms.length - wing.size < 4) continue;
    const front = [...wing], back = rooms.filter(q => !wing.has(q));
    if ([front, back].some(list => metres(list) < 44 || list.filter(z => z.lit > .6 && z.area > 8).length < 3)) continue;
    if (!back.some(z => P.zones.some(q => q.k === z.k && landing(q) && long(P, z, q) >= 950))) continue;
    const score = Math.abs(actual / 2 - metres(front));
    if (!best || score < best.score) best = { wing, score };
  }
  return best && separateFlat(P, rooms, best.wing, true);
}

// A common landing can divide a single floor into two complete wings.
// Keep the original flat at its front hall. Require a separate entrance,
// daylight and enough room for a kitchen, bath and sleeping space.
function separateFlat(P, rooms, front, wall = false) {
  const first = rooms[0], h = P.homes[first.home];
  if (h.door?.street || rooms.some(z => z.cellar || z.stairway || z.step || /well|stair|lift/.test(z.use))) return;
  const back = rooms.filter(z => !front.has(z));
  const entry = z => P.zones.some(q => q.k === z.k && landing(q) && long(P, q, z) >= 900);
  if (!back.length || !back.some(entry)) return;
  const rear = new Set([back[0]]);
  for (const a of rear) for (const b of back) if (long(P, a, b) >= 800) rear.add(b);
  if (back.length !== rear.size) return;
  const main = [...front];
  if (!wall && back.some(a => main.some(b => touching(a.loops, b.loops) > 0))) return;
  if (back.length === 1 && back[0].area < 4) {
    // A locker reached only off the public landing.
    h.area -= back[0].area;
    Object.assign(back[0], { home: -1, public: true, use: 'store' });
    return true;
  }
  const metres = list => list.reduce((s, z) => s + z.area, 0);
  const fits = list => list.length >= 2 && metres(list) >= 38 && list.some(z => z.use === 'big' && z.lit > .6 && z.area >= 14);
  if (!fits(main) || !fits(back)) return;
  const flat = { id: P.homes.length, nth: -1, extra: true, unassigned: true, kind: 'home', floors: [first.k], door: { k: first.k } };
  for (const z of back) {
    z.home = flat.id;
    const width = Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]);
    if (!z.lit && width >= 950 && width < 1600 && entry(z) && back.filter(t => long(P, z, t) >= 800).length > 1) z.use = 'hall';
  }
  for (const [unit, list] of [[h, main], [flat, back]]) {
    unit.area = metres(list);
    unit.prog = homeProgram(unit.area, P.F.era, null, rng(P.r.seed * 13 + unit.id));
  }
  P.homes.push(flat);
  return true;
}

// A wide bounding box can hide a pinched L-shaped bathroom. Use a
// rectangular closet off the same hall when it has space for a bath.
function wetSpare(P, rooms) {
  const baths = rooms.filter(z => z.name === 'bath');
  if (baths.length !== 1 || baths[0].area > 5 || baths[0].area > .75 * size(baths[0].b)) return;
  const old = baths[0], width = z => Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]);
  const hall = rooms.find(z => z.use === 'hall' && long(P, z, old) >= 800);
  if (!hall) return;
  const candidates = rooms.filter(z => z.name === 'closet' && z.area >= 4 && z.area < 8 &&
    z.area >= .98 * size(z.b) && width(z) >= 1700 && long(P, z, hall) >= 850);
  const next = candidates.sort((a, b) => width(b) - width(a))[0];
  if (!next) return;
  old.name = 'closet';
  next.name = 'bath';
  P.wets.set(old.k, P.wets.get(old.k).map(z => z === old ? next : z));
}

// In a shallow studio, the strip between the bed and the kitchen
// can be the only place for a bathroom. Keep a passage beside it.
// The kitchen lends depth for the plumbing. No exterior wall moves.
function studioPass(P, zs) {
  if (zs.length !== 3) return;
  const live = zs.find(z => z.name === 'studio'), bath = zs.find(z => z.name === 'bath'), kitchen = zs.find(z => z.name === 'kitchen');
  if (!live || !bath || !kitchen || live.k !== bath.k || kitchen.k !== bath.k) return;
  if (long(P, live, kitchen) >= 800 || bath.lit > 0 || long(P, bath, live) < 850) return;
  const seam = contacts(bath.loops, kitchen.loops)[0];
  if (!seam || seam.len < 2450) return;
  const axis = Math.abs(seam.n[0]) > .999 ? 0 : Math.abs(seam.n[1]) > .999 ? 1 : -1;
  if (axis < 0) return;
  const dir = seam.n[axis] > 0 ? 1 : -1, face = axis + (dir > 0 ? 2 : 0), back = (face + 2) % 4;
  const dim = 1 - axis, wall = bath.b[face], far = bath.b[back];
  const together = join([live.loops, bath.loops, kitchen.loops]);
  const keep = (z, q) => z.wins.every(w => holds(q, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180));
  for (const side of [dim + 2, dim]) {
    const bathRect = bath.b.slice(), strip = bath.b.slice();
    // Let the studio keep a strip for the bed beside this wall.
    bathRect[back] = far + dir * 210;
    const next = bathRect[back] + dir * 2170;
    if ((next - wall) * dir < 0) continue;
    strip[back] = wall;
    strip[face] = bathRect[face] = next;
    bathRect[side] = bath.b[(side + 2) % 4] + (side < 2 ? -1 : 1) * 1520;
    if (Math.abs(strip[side] - bathRect[side]) < 980) continue;
    if (overlap(kitchen.loops, strip) < size(strip) - .001 || overlap(bath.loops, bathRect) + overlap(kitchen.loops, bathRect) < size(bathRect) - .001) continue;
    const a = join([live.loops, ...parts(minus(bath.loops, bathRect)), ...parts(minus(within(kitchen.loops, strip), bathRect))]);
    const b = within(together, bathRect), c = minus(kitchen.loops, strip);
    if (parts(a).length !== 1 || parts(c).length !== 1 || area(c) < 4.35 || !keep(kitchen, c)) continue;
    if (touching(a, b) < 900 || touching(a, c) < 900 || Math.abs(area(a) + area(b) + area(c) - area(together)) > .002) continue;
    const apply = shapes => {
      for (const [z, loops] of shapes) { z.loops = loops; z.area = area(loops); }
      for (const z of zs) relink(P, z);
    };
    const old = zs.map(z => [z, z.loops]);
    apply([[live, a], [bath, b], [kitchen, c]]);
    if (long(P, live, kitchen) >= 800 && long(P, live, bath) >= 800) return;
    apply(old);
  }
}

// Fit a galley beside a studio before giving it a third walk-in closet.
function galley(P, zs) {
  const flat = zs.find(z => z.name === 'studio' && z.cook);
  if (!flat || zs.some(z => z.name === 'kitchen')) return;
  const stores = zs.filter(z => z.name === 'closet' && z.k === flat.k && z.area >= 5 && Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1450);
  if (stores.length < 3) return;
  const kitchen = stores.find(z => long(P, flat, z) > 1600 && zs.some(t => t.use === 'hall' && long(P, t, z) >= 900));
  if (!kitchen) return;
  kitchen.name = 'kitchen';
  delete flat.cook;
  P.wets.set(flat.k, P.wets.get(flat.k).map(z => z === flat ? kitchen : z));
  const wash = stores.find(z => z !== kitchen && zs.some(t => t.name === 'bath' && long(P, t, z) >= 900));
  if (wash && !zs.some(z => z.name === 'laundry')) { wash.name = 'laundry'; wet(P, wash); }
}

// Preserve a route from a common landing to the living area. A small
// room left between the two is a vestibule. A bedroom at the only
// entrance trades places with the living room, where the latter can
// actually take a bed. Keep the kitchen with the living room if open.
// At a new division, a row of guest rooms in series would make the
// first two bedrooms into corridors. Keep the sleeping room at the end.
function wingRooms(P, h, zs) {
  const live = zs.find(z => z.name === 'living' && z.cook);
  if (!live || h.floors.length !== 1 || h.area > 65 || P.homes.length < 2) return;
  const bed = z => /^(bed|guest)$/.test(z.name);
  const bedrooms = zs.filter(bed);
  if (h.unassigned && bedrooms.length >= 3) {
    const links = new Map([[live, null]]);
    for (const z of links.keys()) for (const q of bedrooms) if (!links.has(q) && long(P, z, q) >= 800) links.set(q, z);
    if (links.size !== bedrooms.length + 1) return;
    const inner = new Set([...links.values()].filter(q => q && bed(q)));
    if (inner.size < 2) return;
    for (const z of bedrooms) z.name = inner.has(z) ? (links.get(z) === live ? 'dining' : 'study') : 'bed';
    h.beds = bedrooms.length - inner.size;
    return;
  }
  // A short wall at the very end of the hall can leave one bedroom
  // reachable only through the other. Extend that return to the jamb.
  const hall = zs.find(z => z.use === 'hall' && !z.stairway && !z.step);
  if (!hall || bedrooms.length !== 2 || bedrooms.some(z => z.step)) return;
  const a = bedrooms.find(z => long(P, z, hall) >= 700 && long(P, z, hall) < 800);
  const b = bedrooms.find(z => long(P, z, hall) > 2200);
  if (!a || !b || long(P, a, b) < 2500 || b.area < 13) return;
  for (let edge = 0; edge < 4; edge++) {
    const q = b.b.slice();
    q[(edge + 2) % 4] = q[edge] + (edge < 2 ? 1 : -1) * Math.ceil(980 - long(P, a, hall));
    const panel = within(b.loops, q);
    if (area(panel) < .3 || touching(panel, a.loops) < 2400 || touching(panel, hall.loops) < 150) continue;
    if (reshape(P, [[a, join([a.loops, panel])], [b, minus(b.loops, q)]],
        () => long(P, a, hall) >= 950 && long(P, b, hall) >= 1700 && b.area >= 11)) return;
  }
}


// Floors on a common stair are suited to separate flats when there is
// no indoor route between them. Keep the original entrance and resident.
function landingFlats(P) {
  for (const h of P.homes.slice()) {
    if (h.kind !== 'home' || h.floors.length < 3 || h.front || h.door?.street ||
        P.stairs.some(s => s.owner === h.id)) continue;
    const zones = P.zones.filter(z => z.home === h.id);
    if (zones.some(z => z.cellar || z.stairway || z.step || /^(garage|stair)$/.test(z.use))) continue;
    const levels = h.floors.map(k => {
      const rooms = zones.filter(z => z.k === k && !/well|void|loft|lift/.test(z.use));
      const hall = rooms.find(z => z.use === 'hall' && P.zones.some(q => q.k === k && landing(q) && long(P, z, q) >= 900));
      if (!hall || !P.stairs.some(s => s.owner < 0 && (s.from === k || s.to === k))) return;
      const seen = new Set([hall]);
      for (const z of seen) for (const q of rooms) if (q !== z && long(P, z, q) >= 800) seen.add(q);
      const area = rooms.reduce((n, z) => n + z.area, 0);
      if (seen.size !== rooms.length || area < 58 || rooms.filter(z => z.use === 'big' && z.lit >= .8 && z.area >= 10).length < 3) return;
      const bath = rooms.some(z => z.use === 'small' && z.area >= 3.7 && z.area > .97 * size(z.b) &&
        Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1500 && long(P, z, hall) >= 900);
      if (bath) return { k, area };
    });
    if (levels.some(l => !l)) continue;
    const order = [...h.floors].sort((a, b) => a - b);
    if (order.some((k, i) => i > 0 && !P.stairs.some(s => s.owner < 0 && s.from === order[i - 1] && s.to === k))) continue;
    const first = h.door?.k ?? h.floors[0];
    if (!h.floors.includes(first)) continue;
    for (const { k, area } of levels) {
      const flat = k === first ? h : { id: P.homes.length, nth: -1, extra: true, unassigned: true, kind: 'home', door: { k } };
      flat.area = area;
      flat.landingFlat = true;
      flat.floors = [k];
      delete flat.stairInside;
      flat.prog = homeProgram(area, P.F.era, null, rng(P.r.seed * 13 + flat.id));
      if (flat !== h) {
        for (const z of zones) if (z.k === k) z.home = flat.id;
        P.homes.push(flat);
      }
    }
  }
}

// A narrow remnant around a roof return is not a useful bathroom.
// Move its fittings to a spare room on the level where the family lives.
function landingBath(P, h, rooms) {
  if (h.landingFlat) {
    const baths = rooms.filter(z => z.name === 'bath');
    const kitchen = rooms.find(z => z.name === 'kitchen' && z.area >= 12);
    deepenBath(P, baths[0], kitchen, 1680, 11);
    if (baths.length === 1) deepenBath(P, baths[0], rooms.find(z => z.name === 'laundry'), 1780, 4.6);
  }
  // Leave a standing strip beside a long tub. The adjacent wardrobe
  // lends no more than a shelf depth, keeping its existing door.
  const bath = rooms.find(z => z.name === 'bath' && z.area > 5 &&
    Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) < (h.baths > 1 ? 1400 : 1550));
  if (bath && (h.baths > 1 || h.floors.length === 1)) {
    const wide = h.baths > 1;
    const store = rooms.find(z => z.name === 'closet' && !z.lit && z.area > (wide ? 6 : 5.4) &&
      z.area >= size(z.b) * .999 && long(P, bath, z) > 3700);
    deepenBath(P, bath, store, wide ? 1510 : 1620, wide ? 5.5 : 4.9);
  }
  if (h.floors.length < 2) return;
  const live = rooms.find(z => /^(living|studio)$/.test(z.name));
  const baths = rooms.filter(z => z.name === 'bath'), old = baths[0];
  if (!live || baths.length !== 1 || old.k <= live.k || old.k !== Math.max(...h.floors) ||
      old.area > 4 || old.area > .42 * size(old.b) || old.step || old.stairway ||
      rooms.some(z => z.k === old.k && z !== old) || P.stairs.some(s => s.owner === h.id) ||
      P.zones.some(z => z !== old && z.k === old.k && !/^(well|stair|lift|void)$/.test(z.use) && long(P, old, z) > 480) ||
      P.at.get(old.k).doors.some(w => holds(old.loops, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180))) return;
  const hall = rooms.find(z => z.k === live.k && z.use === 'hall' && long(P, z, live) >= 800);
  if (!hall) return;
  const next = rooms.find(z => z.k === live.k && z.name === 'store' && !z.step && !z.through && z.area >= 4 &&
    z.area >= .98 * size(z.b) && Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1600 && long(P, z, hall) >= 900);
  if (!next) return;
  old.name = old.use = 'loft';
  next.name = 'bath';
  P.wets.set(old.k, (P.wets.get(old.k) ?? []).filter(z => z !== old));
  wet(P, next);
}

// A 1.50 m bath can put the toilet across the entry. Take a shallow
// strip from a larger room only along a complete blank wall.
function deepenBath(P, bath, donor, depth, keep) {
  if (!bath || !donor || bath.k !== donor.k || bath.wins.length || bath.step || donor.step ||
      bath.area < .999 * size(bath.b) || donor.area < keep || donor.through) return;
  const edge = contacts(bath.loops, donor.loops)[0];
  if (!edge || edge.len < 2200 || edge.n[0] * edge.n[1]) return;
  const i = edge.n[0] ? 0 : 1, j = 1 - i, q = bath.b.slice(), d = depth - (q[i + 2] - q[i]);
  if (d < 1 || d > 200 || q[j + 2] - q[j] !== edge.len) return;
  q[i + (edge.n[i] > 0 ? 2 : 0)] += d * edge.n[i];
  const take = within(donor.loops, q), rest = minus(donor.loops, q), larger = join([bath.loops, take]);
  if (area(larger) < size(q) - .001 || area(rest) < keep || parts(rest).length !== 1) return;
  const level = P.at.get(bath.k);
  if ([...level.wins, ...level.doors].some(w => holds(take, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180))) return;
  if (P.zones.some(z => z.k === bath.k && z !== bath && z !== donor &&
      long(P, z, donor) >= 800 && touching(rest, z.loops) < 800)) return;
  reshape(P, [[bath, larger], [donor, rest]], () => long(P, bath, donor) >= 2200);
}

// On the newly divided floors, keep a bed door one leaf away from
// the corner. Spread out two adjacent doors into the same kitchen.
function landingDoors(P, h, rooms) {
  // Keep the bathroom jamb away from the front door's swing.
  for (const z of rooms) if (z.returnAt) {
    const { side, low } = z.returnAt;
    delete z.returnAt;
    const d = P.doors.find(d => d.a === z.id && P.zones[d.b]?.use === 'hall');
    if (!d || Math.abs(d.p[side] - d.q[side]) !== d.w) continue;
    const a = low ? z.b[side] + 160 : z.b[side + 2] - 160 - d.w;
    if (!fitsFrame(P, z, P.zones[d.b], 1 - side, d.p[1 - side], a, d.w)) continue;
    const q = d.p[side] < d.q[side] ? [d.p, d.q] : [d.q, d.p];
    q[0][side] = a; q[1][side] = a + d.w;
    d.aisle = true;
  }
  // At the end of a hall, leave a shallow basin and its return wall
  // beside the jamb if the opposite wall is taken up by the tub.
  if (h.baths > 1 && h.floors.length === 1) for (const bath of rooms) {
    if (bath.name !== 'bath' || bath.step || bath.area < 3.45 || bath.area > 3.65 ||
        bath.area < size(bath.b) * .999) continue;
    const [x, y, right, end] = bath.b;
    const hall = rooms.find(r => r.name === 'hall' && !r.step && r.b[2] === right && r.b[3] === y);
    if (!hall || right - x < 1900 || right - x > 2000 || end - y < 1750 ||
        !rooms.some(z => z.name === 'store' && z.area >= 18 && long(P, bath, z) >= 1750)) continue;
    const d = P.doors.find(t => t.a === bath.id && t.b === hall.id && t.p[1] === y && t.q[1] === y);
    if (!d || d.p[0] !== right - 110 || d.w !== 680 || long(P, bath, hall) < right - x) continue;
    d.p[0] = right - 410;
    d.q[0] = d.p[0] - d.w;
  }
  if (!h.landingFlat) return;
  delete h.landingFlat;
  const doors = z => P.doors.filter(d => d.a === z.id || d.b === z.id);
  const past = (z, d) => P.zones[d.a === z.id ? d.b : d.a];
  const clearance = (z, d, m) => Math.min(...doors(z).filter(e => e !== d).map(e =>
    Math.hypot(m[0] - (e.p[0] + e.q[0]) / 2, m[1] - (e.p[1] + e.q[1]) / 2)));
  for (const z of rooms.filter(q => q.name === 'bed' || q.name === 'kitchen')) {
    const bed = z.name === 'bed', list = doors(z);
    const d = bed ? list.length === 1 && list[0] : list.find(e => past(z, e)?.name === 'dining');
    if (!d || d.kind !== 'door' || z.step) continue;
    const other = past(z, d);
    if (other.home !== h.id || other.step || other.stairway) continue;
    const lines = near(P, z, other), c = lines[0];
    if (lines.length !== 1 || c.len < 2200) continue;
    const u = [(c.b[0] - c.a[0]) / c.len, (c.b[1] - c.a[1]) / c.len];
    const point = s => c.a.map((x, i) => Math.round(x + u[i] * s));
    const first = (d.p[0] - c.a[0]) * u[0] + (d.p[1] - c.a[1]) * u[1];
    let start = (c.len - d.w) / 2;
    if (bed) {
      // A leaf parked across a long narrow hall cuts off every room
      // beyond it. Leave space for a desk beside the door inside.
      const b = other.b, span = [b[2] - b[0], b[3] - b[1]];
      const aisle = h.unassigned && other.name === 'hall' && Math.min(...span) < 1800 && Math.max(...span) > 20000;
      if (aisle) d.aisle = true;
      const inset = Math.min(aisle ? 1850 : d.w + 60, start), end = c.len - d.w - inset;
      start = Math.max(inset, Math.min(first, end));
      if (/^(kitchen|dining)$/.test(other.name)) {
        const far = c.len - d.w - start;
        if (clearance(other, d, point(far + d.w / 2)) > clearance(other, d, point(start + d.w / 2))) start = far;
      }
    } else if (clearance(z, d, point(first + d.w / 2)) >= 1000) continue;
    const m = point(start + d.w / 2);
    if (tight(z, m, ...u, d.w) || tight(other, m, ...u, d.w) ||
        Math.min(clearance(z, d, m), clearance(other, d, m)) < d.w + 100) continue;
    d.p = point(start); d.q = point(start + d.w);
  }
}

// A front door belongs on a dry route. First try a vestibule or the
// short return between two halls. A reach-in cupboard stays a cupboard.
function vestibule(P, h, zs) {
  if (h.floors.length !== 1 || h.door?.street || P.homes.length < 2) return;
  if (!zs.some(z => z.name === 'closet') && !zs.some(z => z.name === 'bath') && zs.length !== 4) return;
  const halls = zs.filter(z => z.use === 'hall' && !z.stairway && !z.step);
  if (!halls.length) return;
  const publicSide = P.zones.filter(z => z.k === h.floors[0] && landing(z));
  const entry = z => publicSide.some(q => long(P, q, z) >= 800);
  const connected = z => halls.filter(q => z !== q && long(P, z, q) >= 720);
  const room = zs.find(z => z.name === 'living');
  for (const z of zs) if (z.name === 'closet' && !z.step && !z.lit) {
    const near = connected(z);
    if (near.length === 1 && entry(z) && z.area >= .6 && !zs.some(q => q !== z && entry(q))) {
      if (long(P, z, near[0]) <= 800 && !door(P, z, near[0], 'wide', null, 650)) continue;
      z.name = z.use = 'hall';
    } else if (near.length === 2 && near.some(entry) && near.every(q => long(P, q, z) >= 900) &&
        near.some(q => !entry(q) && room && long(P, room, q) >= 700) && long(P, ...near) < 720) {
      z.name = z.use = 'hall';
    }
  }
  const bath = zs.find(z => z.name === 'bath' && entry(z) && !z.lit && !z.step);
  if (bath && !zs.some(q => q !== bath && entry(q))) {
    const hall = connected(bath)[0];
    const bed = hall && zs.find(z => z.name === 'bed' && !z.step && z.area > 11 && long(P, z, bath) >= 1900 && long(P, z, hall) >= 800);
    if (bed) moveBath(P, bath, bed, hall, entry);
    if (hall && entry(bath) && !entry(hall)) bathEntry(P, bath, hall, entry);
  } else if (bath && room && !room.step && connected(room).length && !connected(bath).length) {
    // A bathroom touching the landing must not be the only way into
    // a rear bedroom. Leave a passage between the living room and bed.
    const bed = zs.find(z => z.name === 'bed' && !z.step && long(P, z, bath) > 2350 &&
      zs.every(q => q === bath || q === z || long(P, z, q) < 650));
    if (bed && long(P, room, bath) > 2350) besideBath(P, zs, room, bath, bed, entry);
  }
  // A bend at the end of a short hall can stop inches from the
  // living room. Take the corner of the bedroom for the turn.
  if (!room || !room.cook || zs.length !== 4 || halls.length !== 1 || !entry(halls[0])) return;
  const hall = halls[0], bed = zs.find(z => z.name === 'bed' && !z.step);
  if (!bed || bed.area < 10 || long(P, room, hall) >= 800 || long(P, bed, room) < 2000 || long(P, bed, hall) < 2000) return;
  for (const x of [bed.b[0], bed.b[2] - 1020]) for (const y of [bed.b[1], bed.b[3] - 1020]) {
    const pad = [x, y, x + 1020, y + 1020];
    const step = within(bed.loops, pad);
    if (area(step) < 1.03 || touching(step, hall.loops) < 950 || touching(step, room.loops) < 950) continue;
    if (reshape(P, [[bed, minus(bed.loops, pad)], [hall, join([hall.loops, step])]],
        () => long(P, room, hall) >= 920 && long(P, bed, hall) >= 920 && entry(hall))) return;
  }
}

// On a short return the only entrance can face the broad side of a
// rectangular bathroom. Continue the hall along one wall of the bath.
function bathEntry(P, bath, hall, entry) {
  if (Math.abs(bath.area - size(bath.b)) > .001) return;
  for (const axis of [0, 1]) {
    const width = bath.b[axis + 2] - bath.b[axis], depth = bath.b[3 - axis] - bath.b[1 - axis];
    if (width < 2610 || depth < 2050) continue;
    for (const edge of [axis, axis + 2]) {
      const strip = bath.b.slice();
      strip[edge] = strip[(edge + 2) % 4] + (edge < 2 ? -1 : 1) * 1020;
      const pad = within(bath.loops, strip);
      if (touching(hall.loops, pad) < 960) continue;
      if (reshape(P, [[bath, minus(bath.loops, strip)], [hall, join([hall.loops, pad])]],
          () => entry(hall) && long(P, bath, hall) >= 1500 && !entry(bath))) {
        P.homes[bath.home].shortEntry = true;
        const side = 1 - axis;
        bath.returnAt = { side, low: hall.b[side] < bath.b[side] };
        return;
      }
    }
  }
}

// Move only an interior partition. Reject a split room, a covered
// window, or a change of floor area. Check actual doorway depths.
function reshape(P, next, fits) {
  const old = next.map(([z]) => [z, z.loops]);
  if (next.some(([z, loops]) => !loops.length || parts(loops).length !== 1 ||
      z.wins.some(w => !holds(loops, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180)))) return;
  if (Math.abs(next.reduce((n, [z, loops]) => n + area(loops) - area(z.loops), 0)) > .002) return;
  const put = shapes => {
    for (const [z, loops] of shapes) {
      z.loops = loops;
      z.area = area(loops);
      z.b = box(loops);
      for (const q of P.zones) if (q.k === z.k) P.near.delete(Math.min(z.id, q.id) * 65536 + Math.max(z.id, q.id));
    }
    for (const [z] of shapes) relink(P, z);
  };
  put(next);
  if (fits()) return true;
  put(old);
}

function moveBath(P, bath, bed, hall, entry) {
  // In a deep bedroom the new bathroom fits completely behind the
  // old one. Otherwise borrow just the corner for its plumbing.
  const seam = near(P, bath, bed)[0], axis = Math.abs(seam.n[0]) > .999 ? 0 : Math.abs(seam.n[1]) > .999 ? 1 : -1;
  if (axis < 0) return;
  const dim = 1 - axis, wall = seam.a[axis], into = Math.abs(wall - bed.b[axis]) < 1 ? 1 : -1;
  const shared = join([bath.loops, bed.loops]);
  const far = bath.b[axis + (into > 0 ? 0 : 2)];
  const rectangle = (x, y, w, d) => {
    const a = [];
    a[axis] = Math.min(x, x + into * w);
    a[axis + 2] = a[axis] + w;
    a[dim] = y;
    a[dim + 2] = y + d;
    return a;
  };
  const lo = Math.min(seam.a[dim], seam.b[dim]), hi = Math.max(seam.a[dim], seam.b[dim]);
  const choices = [];
  if (bed.area > 16 && Math.abs(bed.area - size(bed.b)) < .001 && hi - lo > 1850) {
    choices.push(rectangle(wall, bed.b[dim], 2000, bed.b[dim + 2] - bed.b[dim]));
  }
  if (Math.abs(bath.area - size(bath.b)) < .001 && bath.area > 5 && Math.abs(wall - far) >= 1650) {
    for (const y of [lo, hi - 2020]) choices.push(rectangle(far + into * 980, y, 1970, 2020));
  }
  for (const q of choices) {
    if (size(q) < 3.9 || size(q) > 6.5 || overlap(shared, q) < size(q) - .001) continue;
    const smaller = minus(bed.loops, q), foyer = join([hall.loops, minus(bath.loops, q)]);
    if (area(smaller) < 9.7 || touching(foyer, smaller) < 850) continue;
    if (reshape(P, [[bed, smaller], [bath, within(shared, q)], [hall, foyer]],
        () => long(P, hall, bed) >= 850 && long(P, hall, bath) >= 850 && entry(hall) && !entry(bath))) return;
  }
}

function besideBath(P, zs, live, bath, bed, entry) {
  if (Math.abs(bath.area - size(bath.b)) > .001 || bath.area < 7) return;
  for (let edge = 0; edge < 4; edge++) {
    const q = bath.b.slice();
    q[(edge + 2) % 4] = q[edge] + (edge < 2 ? 1 : -1) * 960;
    const pass = within(bath.loops, q), wet = minus(bath.loops, q);
    if (area(wet) < 4 || touching(pass, bed.loops) < 940 || touching(pass, live.loops) < 940) continue;
    const hall = { ...bath, id: P.zones.length, name: 'hall', use: 'hall', area: 0, loops: [] };
    P.zones.push(hall);
    if (reshape(P, [[bath, wet], [hall, pass]], () =>
      !entry(hall) && long(P, hall, bath) >= 920 && long(P, hall, bed) >= 900 &&
      long(P, hall, live) >= 900 && door(P, live, hall, 'wide'))) {
      zs.push(hall);
      return;
    }
    P.zones.pop();
  }
}

function welcome(P, h, zs) {
  if (P.homes.length < 2 || h.door?.street) return;
  const ls = P.zones.filter(z => landing(z) && h.floors.includes(z.k));
  if (!ls.length) return;
  const options = [];
  for (const z of zs) for (const p of ls) if (z.k === p.k) {
    const len = long(P, z, p);
    if (len < 800) continue;
    if (z.use === 'hall' || !privateDoor.test(z.name)) return;
    if (!/^(bath|wc)$/.test(z.name)) options.push({ z, len });
  }
  if (!options.length) return;
  const halls = zs.filter(q => q.use === 'hall');
  const connects = z => halls.some(q => q.k === z.k && long(P, q, z) >= 800);
  const score = q => (connects(q.z) ? 4 : 0) + (/^(bed|guest)$/.test(q.z.name) ? 0 : 2) + Math.min(1, q.len / 3000);
  const { z } = options.sort((a, b) => score(b) - score(a))[0];
  let first = z;
  if (!/^(bed|guest)$/.test(z.name)) {
    const next = zs.filter(q => q !== z && q.k === z.k && long(P, z, q) >= 800);
    if (!next.length) return;
    if (z.name === 'laundry') P.wets.set(z.k, (P.wets.get(z.k) ?? []).filter(q => q !== z));
    z.name = z.use = 'hall';
    if (next.some(q => !privateDoor.test(q.name))) return;
    first = next.find(q => /^(bed|guest)$/.test(q.name) && connects(q));
  }
  if (!first || first.area < 7) return;
  const living = zs.find(q => q.k === first.k && q.name === 'living' && q.lit > .35 && q.area >= 7);
  if (!living) return;
  living.name = first.name;
  first.name = 'living';
  if (living.cook) {
    delete living.cook;
    first.cook = true;
    P.wets.set(first.k, P.wets.get(first.k).map(q => q === living ? first : q));
  }
}

// No strip of the old room is left between a new one and the wall beside it: the new one grows up to the wall.
function flush(loops, q) { for (let i = 0; i < 4; i++) { const s = q.slice(), g = 320; if (i < 2) { s[i + 2] = q[i]; s[i] = q[i] - g; } else { s[i - 2] = q[i]; s[i] = q[i] + g; } const on = within(loops, s), A = on.length ? area(on) : 0; if (A < 0.004 || A > size(s) - 0.004) continue; const b = box(on), r = i < 2 ? [Math.max(s[0], b[0]), Math.max(s[1], b[1]), s[2], s[3]] : [s[0], s[1], Math.min(s[2], b[2]), Math.min(s[3], b[3])]; if (Math.abs(size(r) - A) < 0.004) q[i] = r[i]; } return q; }
// A bath of about three square metres cut from the corner of a room, so that both keep a door to the hall and the room keeps its windows.
function carve(P, z, halls, suite, sizes) {
  const entries = P.homes.length < 2 ? [] : P.zones.filter(q => q.k === z.k && landing(q) && long(P, z, q) >= 800);
  const pub = halls.filter(q => q.k === z.k), H = pub.length ? pub : P.zones.filter(q => q.k === z.k && q.public), segs = H.flatMap(q => near(P, z, q)), opts = [], l = P.at.get(z.k); const pts = [...segs.flatMap(s => [s.a, s.b]), [z.b[0], z.b[1]], [z.b[2], z.b[1]], [z.b[0], z.b[3]], [z.b[2], z.b[3]]];
  for (const [w, d] of sizes ?? [[1500, 2300], [2300, 1500], [1450, 1850], [1850, 1450], [1650, 2600], [2600, 1650], [1000, 2000], [2000, 1000]]) for (const [x, y] of pts) for (const [sx, sz] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const q = flush(z.loops, [x + sx * w, y + sz * d, x + sx * w + w, y + sz * d + d].map(Math.round)), got = within(z.loops, q); if (area(got) < size(q) - 0.02) continue; const o = parts(minus(z.loops, q)); if (o.length !== 1 || area(o[0]) < 6) continue; const inHall = H.reduce((s, k) => Math.max(s, touching(got, k.loops)), 0), keep = H.reduce((s, k) => Math.max(s, touching(o[0], k.loops)), 0), had = segs[0]?.len ?? 0, lit = l.wins.filter(v => holds(got, v.at[0] - v.n[0] * 180, v.at[1] - v.n[1] * 180)).length, lost = z.wins.length && !l.wins.some(v => holds(o[0], v.at[0] - v.n[0] * 180, v.at[1] - v.n[1] * 180)); if (lost || had > 850 && keep < 850 || entries.length && !entries.some(k => touching(o[0], k.loops) >= 800)) continue; const n = box(o[0]); opts.push([(inHall > 780 ? 0 : suite ? 1 : 4) + lit * 1.6 + Math.abs(size(q) - 3.4) * 0.7 - over(P, { k: z.k, b: q }) * 1.5 + (o[0][0].length - 4) * 0.12 + Math.max(0, 2400 - Math.min(n[2] - n[0], n[3] - n[1])) / 500, got, o[0]]); }
  if (!opts.length) return null; opts.sort((a, b) => a[0] - b[0]); const was = cutoff(z.loops), [, got, o] = opts.slice(0, 20).find(q => cutoff(q[2]) < was + 0.15) ?? opts[0], q = { ...z, id: P.zones.length, use: 'small', loops: got, area: area(got), carved: true, through: false, name: undefined }; P.zones.push(q); z.loops = o; z.area = area(o); for (const k of [z, q]) { k.wins = l.wins.filter(w => holds(k.loops, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180)); k.lit = k.wins.reduce((s, w) => s + w.w, 0); k.front = k.wins.reduce((s, w) => s + (w.n[1] < -0.35 ? w.w : 0), 0); k.rear = k.wins.reduce((s, w) => s + (w.n[1] > 0.6 ? w.w : 0), 0); } q.b = box(q.loops); relink(P, z); relink(P, q); return q;
}

// ---- doors
// A door in the wall between two zones, on the longest free stretch, near its end so that the walls stay useful. kind: door, wide, double, front, slide
// Is there floor to stand on behind a door? 0 if a square of 70 cm is free there; a lot if nobody gets past what is in front of it.
function tight(z, m, ux, uz, w) { let v = 0, run = 0, best = 0; const on = holds(z.loops, m[0] - uz * 60, m[1] + ux * 60) ? 1 : -1; for (const e of [-0.5, -0.25, 0, 0.25, 0.5]) { const o = e * (Math.min(w, 900) - 160); let d = 0; for (const q of [250, 480, 760]) { if (!holds(z.loops, m[0] + ux * o - uz * on * q, m[1] + uz * o + ux * on * q)) break; d = q; } v += d > 700 ? 0 : d > 400 ? 0.4 : 0.8; run = d > 700 ? run + 1 : 0; best = Math.max(best, run); } return v + (best > 2 ? 0 : best > 1 ? 1.5 : 5); }
export function door(P, a, b, kind = 'door', want = null, least = 740) {
  const cs = near(P, a, b); let best = null; const w0 = want ?? (kind === 'wide' ? 1800 : kind === 'double' ? 1500 : kind === 'front' ? 900 : LEAF); for (const c of cs) { if (c.len < least + 60) continue; const w = Math.min(w0, c.len - 60), ux = (c.b[0] - c.a[0]) / c.len, uz = (c.b[1] - c.a[1]) / c.len, slack = c.len - w, spots = kind === 'wide' || kind === 'double' ? [slack / 2] : slack < 260 ? [slack / 2] : [110, slack - 110, slack / 2, ...(slack > 1500 ? [slack / 4, slack * 0.75] : [])]; for (const s of spots) { const p = [c.a[0] + ux * s, c.a[1] + uz * s], q = [p[0] + ux * w, p[1] + uz * w], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let bad = tight(a, m, ux, uz, w) + tight(b, m, ux, uz, w) + (w0 - w) / 200 + (s === slack / 2 && slack >= 260 && kind !== 'wide' && kind !== 'double' ? 0.8 : 0); for (const d of P.doors) if (d.k === a.k) { const e = Math.hypot(m[0] - (d.p[0] + d.q[0]) / 2, m[1] - (d.p[1] + d.q[1]) / 2); if (e < 950) bad += (950 - e) / 300; } for (const t of P.stairs) { const foot = t.from === a.k ? t.foot : t.to === a.k ? t.head : null; if (foot && m[0] > foot[0] - 60 && m[0] < foot[2] + 60 && m[1] > foot[1] - 60 && m[1] < foot[3] + 60) bad += 0.7; } for (const v of [...a.wins ?? [], ...b.wins ?? []]) { const e = Math.hypot(v.at[0] - m[0], v.at[1] - m[1]); if (e < 900) bad += 0.6; } if (!best || bad < best.bad) best = { bad, p, q, w }; } }
  if (!best) return null; const d = { id: P.doors.length, k: a.k, a: a.id, b: b.id, kind, w: best.w, p: best.p.map(Math.round), q: best.q.map(Math.round) }; P.doors.push(d); return d;
}
const joined = (P, a, b) => P.doors.some(d => d.a === a.id && d.b === b.id || d.a === b.id && d.b === a.id);
function homeDoors(P, h, zs) {
  const halls = zs.filter(z => z.use === 'hall'), first = (z, list) => { let best = null; for (const [q, g] of list) { if (q === z || q.k !== z.k || joined(P, z, q)) continue; const c = long(P, z, q); if (c < 800) continue; const s = g + Math.min(1.5, c / 2000); if (!best || s > best.s) best = { s, q }; } return best?.q; }, era = P.F.era, old = era === 'edwardian' || era === 'marina', named = n => zs.filter(z => z.name === n);
  for (const [i, x] of halls.entries()) for (const y of halls.slice(i + 1)) if (x.k === y.k && long(P, x, y) > 800) door(P, x, y, x.stairway || y.stairway || x.entry || y.entry ? 'door' : 'wide', null);
  const live = zs.filter(z => /living|studio/.test(z.name)), rest = zs.filter(z => z.use !== 'hall'); for (const z of live) for (const d of [...named('dining'), ...named('kitchen').filter(() => !old)]) if (d.k === z.k && long(P, z, d) > 1250) door(P, z, d, 'wide', Math.min(old ? 2000 : 2600, long(P, z, d) - 300)); for (const z of named('kitchen')) for (const d of named('dining')) if (d.k === z.k && long(P, z, d) > 820 && !joined(P, z, d)) door(P, z, d, old ? 'door' : 'wide', old ? null : Math.min(1800, long(P, z, d) - 200));
  for (const z of rest) { const small = /bath|wc|closet|laundry|store|pantry|nook/.test(z.name), h1 = first(z, halls.filter(q => !q.stairway || halls.length === 1).map(q => [q, 1])); if (h1 && !(z.name === 'pantry' && first(z, named('kitchen').map(q => [q, 1])))) { door(P, z, h1, z.name === 'living' && long(P, z, h1) > 1900 ? 'double' : 'door', small ? 680 : null, small ? 600 : 740); continue; } const priv = z.name === 'bath' || z.name === 'closet' || z.name === 'wc' || z.name === 'nook', pref = q => (z.name === 'pantry' ? { kitchen: 4 }[q.name] : priv ? { bed: z.name === 'closet' ? 3 : 2.4, guest: 2.4, living: z.name === 'nook' ? 3 : 1.2, studio: 3, laundry: 1.4, dining: 1.1, kitchen: 1, study: 1.6 }[q.name] : { living: 3, studio: 3, dining: 3, family: 2.6, kitchen: 2.2, study: 1.5, laundry: 1.2, garage: 1.4, store: 1, bed: 0.8, guest: 0.8 }[q.name]) ?? 0.1; if (P.doors.some(d => d.a === z.id || d.b === z.id)) continue; const o = first(z, rest.filter(q => q !== z).map(q => [q, pref(q)])); if (o) door(P, z, o, z.name === 'nook' ? 'wide' : 'door', small && z.name !== 'nook' ? 680 : z.name === 'nook' ? Math.min(1500, long(P, z, o) - 200) : null, small ? 600 : 740); }
  // A stair can pinch the last few centimetres of the hall. Keep
  // the studio connected through its own kitchen in an older house.
  if (old && halls.length === 1) for (const z of live) if (z.name === 'studio' && long(P, z, halls[0]) < 700) {
    const q = named('kitchen').find(r => joined(P, r, halls[0]) && long(P, r, z) > 1250);
    if (q && !joined(P, q, z) && door(P, z, q, 'wide', Math.min(1800, long(P, q, z) - 240))) h.shortEntry = true;
  }
  // Beside a shifted stair keep its short kitchen landing open.
  // Approach a long, narrow laundry end-on from the cross passage.
  if (h.stairReturn) for (const d of P.doors) {
    const a = P.zones[d.a], b = P.zones[d.b];
    if (d.kind !== 'door' || a?.home !== h.id || b?.use !== 'hall' || b.home !== h.id) continue;
    const kitchen = a.name === 'kitchen' && a.k === h.floors[0];
    const span = a.b[2] - a.b[0], depth = a.b[3] - a.b[1];
    if (!kitchen && !(a.name === 'laundry' && span < 1220 && depth > 3 * span)) continue;
    const c = contacts(a.loops, b.loops).find(q => kitchen ?
      q.len >= 1200 && q.len < 1600 : q.len >= 1040 && q.a[1] === q.b[1]);
    if (!c) continue;
    d.w = kitchen ? c.len - 220 : 860;
    const point = sign => c.a.map((v, j) => Math.round((v + c.b[j] + sign * d.w * (c.b[j] - v) / c.len) / 2));
    d.p = point(-1); d.q = point(1);
    if (kitchen) d.kind = 'wide'; else d.aisle = true;
  }
}
// The rooms of a shop, by its trade (trades.js): the sales room first, behind it a kitchen, a store or rooms for the people who are treated or advised.
function sale(P, h, zs) {
  const as = fitOf(h.trade = h.sells).as, main = zs.find(z => z.sales) ?? zs[0], food = /^(restaurant|cafe|bakery|deli)$/.test(as), rest = zs.filter(z => z !== main); main.name = { class: 'class', assembly: 'assembly', club: 'club', auto: 'workshop' }[as] ?? 'shop'; let pipes = 0;
  for (const z of rest) { z.as = as; if (z.use === 'hall') z.name = 'hall'; else if (z.wc || !pipes && z.use === 'small' && z.area > 1.3 && z.area < 4.4) { z.name = 'wc'; pipes++; wet(P, z); } } main.as = as;
  let n = 0; for (const z of rest.filter(q => !q.name).sort((a, b) => b.area - a.area)) { if (z.cell) z.name = as === 'health' ? 'treatment' : 'office'; else if (food && !n && z.area > 4.5) { z.name = 'galley'; wet(P, z); } else z.name = 'store'; n++; } h.cooks = rest.some(z => z.name === 'galley');
  const on = [main], off = rest.slice(); while (off.length) { let best = null; for (const z of off) for (const q of on) { if (q.k !== z.k) continue; const c = long(P, z, q); if (c < 800) continue; const v = (q.use === 'hall' ? 3 : q === main ? 2 : /galley|store/.test(q.name) ? 1 : -2) + (z.use === 'hall' ? 4 : 0) + Math.min(1, c / 4000); if (!best || v > best.v) best = { v, z, q }; } if (!best) break; door(P, best.z, best.q); on.push(best.z); off.splice(off.indexOf(best.z), 1); }
}
function guest(P, h, zs) { const big = zs.filter(z => z.use === 'big').sort((a, b) => b.area - a.area); big.forEach((z, i) => { z.name = i ? 'store' : 'guestroom'; }); for (const z of zs) if (!z.name) { z.name = z.area > 1.4 ? 'bath' : 'closet'; if (z.name === 'bath') wet(P, z); } for (const z of zs) if (z !== big[0] && big[0] && long(P, z, big[0]) > 700) door(P, z, big[0], 'door', 680, 600); }
function trade(P, h, zs) {
  const big = zs.filter(z => z.use === 'big' && !z.service).sort((a, b) => b.area - a.area); let main = { office: 'office', works: P.F.kind === 'parking' ? 'garage' : 'workshop' }[h.kind] ?? { church: 'assembly', library: 'library', museum: 'museum', school: 'class', club: 'club' }[P.F.hall] ?? (h.kind === 'class' ? 'class' : 'club'); let pipes = 0; if (h.kind === 'class' && P.homes.some(q => q !== h && q.kind === 'class' && (q.area > h.area || q.area === h.area && q.id < h.id))) main = P.F.hall === 'library' ? 'class' : /museum|church/.test(P.F.hall ?? '') ? (h.area > 60 ? main : 'office') : main === 'club' && h.area < 90 ? 'office' : main; big.forEach((z, i) => { z.name = i && z.lit < 0.3 ? 'store' : main; }); for (const z of zs) { if (z.name) continue; if (z.use === 'hall') z.name = 'hall'; else if ((z.wc || z.use === 'small' && z.area > 1.3 && z.area < 9) && pipes < 2) { z.name = 'wc'; pipes++; wet(P, z); } else z.name = z.use === 'garage' ? 'garage' : 'store'; }
  const halls = zs.filter(z => z.use === 'hall'), sort = [...halls, ...big, ...zs.filter(z => z.service)]; for (const z of zs) { if (z === sort[0]) continue; const to = sort.find(q => q !== z && q.k === z.k && long(P, z, q) > 800 && !(q.id > z.id && sort.includes(z) && !joined(P, q, z) && sort.indexOf(q) > sort.indexOf(z))); if (to && !joined(P, z, to)) door(P, z, to, 'door'); }
}
const common = (P, z) => (z.use === 'corridor' || z.use === 'lobby' || z.use === 'hall' ? z.use : /stair|well|lift|loft|garage/.test(z.use) ? z.use : z.use === 'big' ? (z.lit > 0.5 && z.area > 8 && P.F.kind === 'homes' ? shared(P, z) : z.lit > 1 && z.area > 14 ? 'common' : 'store') : z.area > 5 && z.area < 16 && z.cellar ? (wet(P, z), 'laundry') : 'store');
// The rooms with windows on the lower floor of a house with several homes: a room for all, a workshop, a place to wash.
function shared(P, z) { const n = P.shared ??= new Map(), k = n.get(z.k) ?? 0; n.set(z.k, k + 1); if (k % 4 === 0 && z.area > 14) return 'common'; if (k % 4 === 2 && z.area < 30) { wet(P, z); return 'laundry'; } return k % 4 === 1 && z.area < 40 ? 'workshop' : z.area > 14 && k < 4 ? 'common' : 'store'; }
// The door from the street, and the stoop or vestibule behind it.
function streetDoor(P) {
  if (P.ent.sells) return; const e = P.ent, side = e.side, at = e.in ?? (side ? [e.x - side * 260, (e.z0 + e.z1) / 2] : [(e.x0 + e.x1) / 2, e.z + 260]), zs = P.zones.filter(z => z.k === e.k && !/stair|well|lift/.test(z.use)), find = (x, z) => zs.find(q => holds(q.loops, x, z)); const put = (x0, x1, leaf, top) => { const z = (e.in ? find(...e.in) : null) ?? find((x0 + x1) / 2, at[1]) ?? find((x0 + x1) / 2, at[1] + 500); const g = e.drawn && P.S.gate?.askew && P.S.gate.doors[leaf], line = g ? [g.a, g.b].sort((u, v) => u[0] - v[0]).map(u => [Math.round(u[0] - g.n[0] * 110), Math.round(u[1] - g.n[1] * 110)]) : [[x0, e.z], [x1, e.z]]; if (z) P.doors.push({ id: P.doors.length, k: e.k, a: z.id, b: -1, kind: 'street', w: g ? Math.round(Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1])) : x1 - x0, p: line[0], q: line[1], leaf, assumed: !e.drawn, ...swing(e.drawn && P.S.gate?.doors[leaf]), ...sill(z), ...(top ? { top } : {}) }); return z; }, swing = w => (w?.hinge ? { ...(w.pin ? { head: Math.round((w.y1 - w.y0) * 1000) } : {}), swing: { ...(w.pin ? { pin: w.pin } : {}), i: w.i, n: w.leaves ?? 1, hinge: w.hinge, line: w.line, side: w.side, glass: w.glass } } : {}), sill = z => (z.step || Math.abs(z.y - e.sill) < 0.02 ? { y: e.sill } : {});
  if (side) { const z = find(...at); if (z) P.doors.push({ id: P.doors.length, k: e.k, a: z.id, b: -1, kind: 'street', w: Math.min(e.z1 - e.z0, 2400), p: [e.x, e.z0], q: [e.x, e.z1], assumed: !e.drawn, ...(P.S.sideGate?.doors.length === 1 ? swing(e.drawn && P.S.sideGate.doors[0]) : {}), ...sill(z) }); else P.lack.push('street door'); return; } const D = e.doors.length ? e.doors : [[e.x0, e.x1]], got = D.map((d, i) => put(d[0], d[1], i, d[2])); if (!got.some(Boolean)) { const z = zs.slice().sort((a, b) => Math.hypot(a.b[0] - at[0], a.b[1] - at[1]) - Math.hypot(b.b[0] - at[0], b.b[1] - at[1]))[0]; if (z) P.doors.push({ id: P.doors.length, k: e.k, a: z.id, b: -1, kind: 'street', w: 900, p: [e.x0, e.z], q: [e.x1, e.z], assumed: true, off: true }); else P.lack.push('street door'); }
}
// Additional public entrances where a low residential podium crosses
// the block. The doorline must actually land on a public lobby.
function arcade(P) {
  for (const l of P.levels) for (const d of l.doors) {
    if (d.kind !== 'door' || !d.hinge || P.doors.some(o => o.swing?.i === d.i)) continue;
    const e = l.edges[d.edge], [x, z] = d.at, [nx, nz] = d.n;
    const hall = P.zones.find(q => q.k === l.k && q.public && q.use === 'lobby' && holds(q.loops, x - nx * 200, z - nz * 200));
    if (!hall || Math.abs(hall.y - d.y0) > 0.05) continue;
    const end = s => [Math.round(x + s * e.t[0]), Math.round(z + s * e.t[1])];
    P.doors.push({ id: P.doors.length, k: l.k, a: hall.id, b: -1, kind: 'street', w: Math.round(d.w * 1000),
      p: end(-d.w * 500), q: end(d.w * 500), y: d.y0, head: Math.round((d.y1 - d.y0) * 1000),
      swing: { ...(d.pin ? { pin: d.pin } : {}), i: d.i, n: d.leaves ?? 1, hinge: d.hinge, line: d.line, side: d.side, glass: d.glass } });
  }
}

// The front door of each home on the landing, the corridor or the lobby.
function frontDoor(P, h) {
  const zs = P.zones.filter(z => z.home === h.id && !/stair|well|lift/.test(z.use)); if (h.front && shopDoors(P, h.front.unit, zs)) return; if (!zs.length || zs.some(z => P.doors.some(d => d.kind === 'street' && d.a === z.id)) && h.door?.leaf === undefined && P.homes.length === 1) return; let best = null; for (const z of zs) for (const p of P.zones) if (p.k === z.k && landing(p)) { const c = long(P, z, p); if (c < 800) continue; const s = (z.use === 'hall' ? 4 : /living|studio|shop|office|class|guestroom|assembly/.test(z.name) ? 3 : z.name === 'kitchen' ? 1.5 : /bath|wc|closet/.test(z.name) ? -6 : 0.5) + (z.k === h.door?.k ? 2 : 0) + Math.min(1, c / 3000); if (!best || s > best.s) best = { s, z, p }; } if (best) door(P, best.z, best.p, 'front'); else if (h.door?.street && zs.length) shopDoor(P, h, zs);
  if (h.door?.street && best) shopDoor(P, h, zs);
}
// The doors of a shop to the street as its front shows them. Says how many there are.
function shopDoors(P, unit, zs) {
  let n = 0; for (const k of new Set(zs.map(z => z.k))) { const l = P.at.get(k); for (const d of l.doors) { if (d.unit !== unit) continue; const e = l.edges[d.edge], c = d.at, o = Math.min(d.w * 500, e.L / 2 - 5), z = [180, 400, 800].map(g => zs.find(q => q.k === k && holds(q.loops, c[0] - d.n[0] * g, c[1] - d.n[1] * g))).find(Boolean); if (!z) continue; n++; const X = [c[0] - e.t[0] * o, c[0] + e.t[0] * o].sort((a, b) => a - b), Z = [c[1] - e.t[1] * o, c[1] + e.t[1] * o].sort((a, b) => a - b); if (Math.abs(d.n[1]) > 0.98 && d.n[1] < 0) stepIn(P, z, { at: Z[1] + 20, x0: X[0], x1: X[1] }, d.y0); else if (Math.abs(d.n[0]) > 0.98) stepIn(P, z, { side: Math.sign(d.n[0]), at: d.n[0] > 0 ? X[0] - 20 : X[1] + 20, z0: Z[0], z1: Z[1] }, d.y0); // a shop or a lobby that lies higher or lower than its own door
      P.doors.push({ id: P.doors.length, k, a: z.id, b: -1, kind: 'street', shop: true, leaves: d.leaves ?? 1, w: Math.round(o * 2), p: [c[0] - e.t[0] * o, c[1] - e.t[1] * o].map(Math.round), q: [c[0] + e.t[0] * o, c[1] + e.t[1] * o].map(Math.round), ...(z.step ? { y: d.y0 } : {}), head: Math.round((d.y1 - (z.step ? d.y0 : z.y)) * 1000), from: d.y0, ...(d.glass ? { glass: d } : {}), ...(d.hinge ? { swing: { i: d.i, n: d.leaves ?? 1, hinge: d.hinge, line: d.line } } : {}) }); } } return n;
}
// A shop whose door nobody has drawn gets one in place of its widest window.
function shopDoor(P, h, zs) { const z = zs.find(q => q.sales) ?? zs[0]; if (P.doors.some(d => d.kind === 'street' && d.a === z.id)) return; const w = z.wins.filter(v => v.w > 1).sort((a, b) => b.w - a.w)[0]; if (!w) return; const c = w.at, t = [-w.n[1], w.n[0]]; P.doors.push({ id: P.doors.length, k: z.k, a: z.id, b: -1, kind: 'street', w: 950, p: [c[0] - t[0] * 475, c[1] - t[1] * 475].map(Math.round), q: [c[0] + t[0] * 475, c[1] + t[1] * 475].map(Math.round), assumed: true }); }
function commonDoors(P) { const pub = P.zones.filter(z => z.public && !/stair|well|lift/.test(z.use)), main = P.zones.filter(z => z.loops.length && /lobby|corridor|hall/.test(z.use) && (z.public || z.home < 0 && z.unit === undefined)); for (const z of pub) if (!main.includes(z) && !P.doors.some(d => d.a === z.id || d.b === z.id)) { let to = null, best = 800; for (const q of [...main, ...pub]) if (q !== z && q.k === z.k && long(P, z, q) > best * (main.includes(q) ? 1 : 1.5)) { best = long(P, z, q); to = q; } if (to) door(P, z, to, 'door', z.use === 'garage' ? 860 : null); } for (const x of main) for (const y of main) if (x.id < y.id && x.k === y.k && long(P, x, y) > 850 && !joined(P, x, y)) door(P, x, y, 'wide', Math.min(1500, long(P, x, y) - 100)); }

// ---- can everything be reached from the street, on foot? The lift does not count.
const zoneAt = (P, k, x, z) => P.zones.find(q => q.k === k && !/stair|well|lift/.test(q.use) && holds(q.loops, x, z));
// A small store with no access anywhere but a flat is part of that
// flat. Do this before adding any doors for otherwise isolated rooms.
function stores(P) {
  for (const z of P.zones) {
    if (z.home >= 0 || !z.public || z.unit !== undefined || z.name !== 'store' || z.area > 4 || P.doors.some(d => d.a === z.id || d.b === z.id)) continue;
    const options = P.zones.filter(q => q.k === z.k && q !== z && !/stair|well|lift/.test(q.use) && long(P, q, z) >= 650);
    const h = P.homes[options[0]?.home];
    if (h?.kind === 'home' && options.every(q => !q.public && q.home === h.id) && options.some(q => long(P, q, z) >= 800)) {
      z.home = h.id;
      z.public = false;
      h.area += z.area;
    }
  }
}

// Secondary landings which only look like front doors. Keep each
// original entrance and never change the destination of another home.
function privateLanding(P, d) {
  const a = P.zones[d.a], b = P.zones[d.b];
  const from = z => P.doors.filter(t => t !== d && (t.a === z.id || t.b === z.id));
  if (!a || !b || a.k !== b.k) return;
  // A small laundry or locker with no possible door to the flat is a
  // building amenity. Keep its fittings and doorway off the public stair.
  const owner = P.homes[a.home];
  const service = /^(laundry|closet)$/.test(a.name) && a.area < 6;
  const attic = a.name === 'guest' && a.area < 12 && a.wins.length && owner?.floors.length === 2 &&
    a.k === owner.floors[1] && !P.zones.some(z => z !== a && z.k === a.k && z.home === a.home);
  if (owner?.kind === 'home' && P.homes.length > 1 && !a.public && !a.step && !a.stairway &&
      (service || attic) && b.home < 0 && landing(b) &&
      !from(a).length && !P.stairs.some(s => s.a === a.id || s.b === a.id) &&
      !P.zones.some(z => z !== a && z.home === a.home && z.k === a.k && long(P, z, a) > 0) &&
      P.doors.some(t => !t.extra && /^(front|street)$/.test(t.kind) && P.zones[t.a]?.home === owner.id)) {
    // An isolated room beside the top landing makes a shared reading
    // room. Move the guest bed downstairs, behind a private door.
    if (attic) {
      const study = P.zones.find(z => z.home === owner.id && z.name === 'study' && z.area >= 10 &&
        z.wins.length && !z.step && !z.stairway && from(z).length === 1 &&
        P.zones.some(q => q.home === owner.id && q.use === 'hall' && joined(P, z, q)));
      if (!study) return;
      study.name = 'guest';
      a.name = 'study';
    }
    a.home = -1;
    a.public = true;
    owner.area -= a.area;
    if (!P.zones.some(z => z.home === owner.id && z.k === a.k)) {
      owner.floors = owner.floors.filter(k => k !== a.k);
      if (owner.floors.length === 1) delete owner.stairInside;
    }
    d.kind = 'door';
    return;
  }
  // A blind storage strip with its sole door inside a bedroom belongs to
  // that flat. Never make public access, a trade or a stair private.
  if (a.home < 0 && a.public && a.unit === undefined && a.use === 'store' && a.name === 'store' &&
      !a.lit && a.area <= 12 && Math.min(a.b[2] - a.b[0], a.b[3] - a.b[1]) <= 1400 &&
      P.homes[b.home]?.kind === 'home' && b.name === 'bed' && !from(a).length &&
      !P.stairs.some(s => s.a === a.id || s.b === a.id) &&
      from(b).some(t => P.zones[t.a === b.id ? t.b : t.a]?.home === b.home)) {
    a.home = b.home;
    a.public = false;
    P.homes[b.home].area += a.area;
    d.kind = 'door';
    return;
  }
  // A long cupboard can win the shared-wall score despite the hall
  // immediately beside it. Put the entrance on the hall's end wall.
  if (a.name !== 'closet' || !b.public || b.home >= 0 || b.use !== 'lobby' || P.homes[a.home]?.kind !== 'home') return;
  const links = from(a);
  if (links.length !== 1) return;
  const h = P.zones[links[0].a === a.id ? links[0].b : links[0].a];
  if (h?.home === a.home && owner.floors.length === 1 && !a.step && !h.step) {
    // End-to-end cupboards belong to the same dressing room. Open
    // through the last partition instead of out to the public stair.
    if (h.name === 'closet' && from(h).length === 1) {
      const last = P.zones.find(z => z.home === a.home && z.k === a.k && z !== a && z.name === 'closet' &&
        long(P, z, h) >= 1000 && P.zones.some(q => q.home === a.home && q.name === 'bed' && joined(P, z, q)));
      const link = last && door(P, h, last, 'wide', 1000);
      if (link) {
        P.doors.pop();
        link.id = d.id;
        P.doors[d.id] = link;
        return;
      }
    }
    if (h.name === 'bed' && !a.lit && a.area > 16 && from(h).length === 1)
      return dressingPassage(P, d, a, h, links[0]);
  }
  if (h?.home !== a.home || h.use !== 'hall' || h.step || h.stairway || joined(P, h, b) || long(P, h, b) < 960) return;
  const open = door(P, h, b, 'front', 900, 900);
  if (!open) return;
  P.doors.pop();
  open.id = d.id;
  open.extra = true;
  P.doors[d.id] = open;
}

// A large cupboard can take an entire bedroom wing with it when the
// public stair has a longer wall than the narrow return past the stair.
// Continue the private hall across the study and along the outside wall.
function dressingPassage(P, front, closet, bed, oldBed) {
  const own = P.zones.filter(z => z.home === bed.home && z.k === bed.k && !z.step && !z.stairway);
  const hall = own.find(z => z.use === 'hall' && P.doors.some(d => d.a === z.id && d.kind === 'front' && !d.extra));
  const study = hall && own.find(z => z.name === 'study' && !z.lit && joined(P, z, hall) && long(P, z, closet) >= 800);
  if (!study) return;
  const links = P.doors.filter(d => d.a === study.id || d.b === study.id);
  const [x, z, , end] = closet.b, width = 1060;
  if (links.length !== 1 || x !== study.b[0] || bed.b[3] !== z || end - z < 2 * width) return;
  const lane = [x, z, x + width, end], turn = [x, study.b[1], study.b[2], end + width];
  const passage = join([hall.loops, within(closet.loops, lane), within(study.loops, turn)]);
  const smaller = minus(closet.loops, lane), desk = minus(study.loops, turn);
  const full = q => overlap(passage, q) >= size(q) - .001;
  if (area(smaller) < 4 || area(desk) < 9 || !full([x, z, x + 800, end]) ||
      !full([x, end, study.b[2] + 800, end + width])) return;
  const old = [front, oldBed, links[0]];
  reshape(P, [[hall, passage], [closet, smaller], [study, desk]], () => {
    const made = [closet, bed, study].map(q => {
      const open = door(P, q, hall);
      if (open) P.doors.pop();
      return open;
    });
    if (made.some(d => !d)) return false;
    made.forEach((d, i) => { d.id = old[i].id; P.doors[d.id] = d; });
    return true;
  });
}

// A detached bedroom facing its own front door across the shared
// stair needs a complete home on each side. Keep both entrances and
// the first household. The second studio starts without a resident.
function oppositeStudios(P, h, own, hall, room, d) {
  if (h.beds !== 1 || room.area < 23 || room.area > 32 || room.lit < 1 || room.cellar ||
      h.area - room.area < 38 || P.stairs.some(s => s.a === room.id || s.b === room.id) ||
      own.some(z => z !== room && touching(z.loops, room.loops) > 430)) return;
  const live = own.find(z => z.name === 'living' && z.lit > 1 && z.area >= 20 && joined(P, z, hall));
  if (!live || !own.some(z => z.name === 'kitchen') || !own.some(z => z.name === 'bath')) return;
  const old = { ...room }, bath = carve(P, room, [], true, [[2400, 1850]]);
  if (!bath) return;
  // The new partition must not span the front door or a window.
  const through = near(P, room, P.zones[d.b]).some(c =>
    [d.p, d.q].every(([x, y]) => Math.hypot(x - c.a[0], y - c.a[1]) + Math.hypot(x - c.b[0], y - c.b[1]) <= c.len + 1));
  if (!through || room.area < 18 || !room.wins.length || bath.wins.length || bath.area < 4 ||
      !door(P, bath, room, 'door', 680, 600)) {
    P.zones.pop();
    for (const z of P.zones) P.near.delete(z.id * 65536 + bath.id);
    Object.assign(room, old);
    relink(P, room);
    return;
  }
  const flat = { id: P.homes.length, nth: -1, extra: true, unassigned: true, kind: 'home',
    floors: [room.k], door: { k: room.k }, area: old.area, beds: 0, baths: 1 };
  flat.prog = homeProgram(flat.area, P.F.era, null, rng(P.r.seed * 13 + flat.id));
  P.homes.push(flat);
  h.area -= flat.area;
  h.beds = 0;
  live.name = 'studio';
  room.home = bath.home = flat.id;
  room.name = 'studio';
  room.cook = true;
  bath.name = 'bath';
  wet(P, bath);
  wet(P, room);
  // Leave the galley and pantry open in the original narrow passage.
  for (const e of P.doors) if (e.kind === 'door' && own.includes(P.zones[e.a])) {
    e.aisle = true;
    if (/^(kitchen|pantry)$/.test(P.zones[e.a].name)) e.kind = 'wide';
  }
  d.aisle = true;
  P.doors.at(-1).aisle = true;
  delete d.extra;
}

// When a rear bedroom can only be reached through the guest room,
// extend the hall past the foot of the stair. Reuse the closet next
// to it and the existing bedroom door.
function guestTurn(P, d) {
  const bed = P.zones[d.a], guest = P.zones[d.b];
  if (d.kind !== 'door' || bed.name !== 'bed' || guest?.name !== 'guest' || guest.home < 0 || guest.home !== bed.home ||
      guest.step || guest.stairway || guest.area < 13 || d.p[0] !== d.q[0] || d.p[0] !== guest.b[2]) return;
  const doors = z => P.doors.filter(q => q.a === z.id || q.b === z.id);
  if (doors(guest).length !== 2 || doors(bed).length !== 1) return;
  const entry = doors(guest).find(q => q !== d && q.a === guest.id);
  const hall = P.zones[entry?.b];
  if (hall?.name !== 'hall' || hall.home !== bed.home) return;
  const c = P.zones.find(z => z.k === bed.k && z.home === hall.home && z.name === 'closet' &&
    !z.wins.length && !z.step && !z.stairway && z.b[3] === guest.b[1] && long(P, z, guest) >= 1250 &&
    joined(P, z, hall) && doors(z).length === 1);
  if (!c || c.b[2] - c.b[0] < 1250 || size(c.b) - c.area > .002) return;
  const start = doors(c)[0];
  if (start.a !== c.id || start.p[1] !== c.b[1] || start.q[1] !== c.b[1]) return;
  const stair = P.zones.find(z => z.k === bed.k && z.use === 'stair' && z.b[0] === c.b[2] &&
    long(P, z, c) >= 1000 && long(P, z, guest) >= 1000);
  if (!stair) return;
  const west = c.b[2] - 1120, y = stair.b[3], x = guest.b[2], south = y + 1100;
  const width = 940, a0 = west + (1120 - width) / 2;
  if (entry.p[1] !== c.b[3] || entry.q[1] !== c.b[3] || c.b[3] > y ||
      !fitsFrame(P, c, hall, 1, c.b[1], a0, width)) return;
  if (Math.max(entry.p[0], entry.q[0]) > west - 120 || Math.abs(y - guest.b[1]) > 1300) return;
  const arm = [west, c.b[3], x, south], a = within(guest.loops, arm), left = minus(guest.loops, arm);
  if (area(left) < 10 || overlap(a, [west, y, x, south]) < (x - west) * .0011 - .001) return;
  if (!reshape(P, [[c, join([c.loops, a])], [guest, left]], () =>
      fitsFrame(P, bed, c, 0, x, Math.min(d.p[1], d.q[1]), d.w) && long(P, guest, hall) >= entry.w + 60)) return;
  c.use = c.name = 'hall';
  start.kind = 'wide'; start.w = width;
  start.p = [a0 + width, c.b[1]]; start.q = [a0, c.b[1]];
  d.b = c.id; d.aisle = true;
  // A leaf on the short return opposite this hall can sweep across
  // the route from the living room to the front door.
  for (const t of doors(hall)) if (t.kind === 'door' && t.b === hall.id && P.zones[t.a].name === 'living' &&
      long(P, hall, P.zones[t.a]) < 1140) t.kind = 'wide';
}

// A loft over a stair can have a spare entrance directly into the
// bedroom. Use the closet and part of a large second bedroom to turn
// the private hall around the stair instead. Keep both bedrooms.
function stairHall(P, rooms, hall, bed, d) {
  const doors = z => P.doors.filter(t => t !== d && (t.a === z.id || t.b === z.id));
  const other = (q, t) => P.zones[q.id === t.a ? t.b : t.a];
  const only = doors(bed);
  if (only.length !== 1 || bed.area < 12) return;
  const c = other(bed, only[0]);
  if (!rooms.includes(c) || c.name !== 'closet' || c.wins.length || c.step || doors(c).length !== 1) return;
  const stair = P.zones.find(q => q.k === c.k && q.use === 'stair' && q.b[2] === c.b[0] && long(P, c, q) >= 1000);
  const back = stair && rooms.find(z => z !== bed && z.name === 'bed' && !z.step && !z.stairway && z.area > 22 &&
    long(P, z, c) >= 1100 && long(P, z, stair) >= 1100 && joined(P, z, hall) && doors(z).length === 1);
  if (!back) return;
  const [x, y, X, Y] = stair.b;
  const from = doors(back)[0], west = Math.min(from.p[0], from.q[0]);
  if (from.q[0] !== west || from.p[0] !== west || x - west < 1000 || x - west > 2050 ||
      west < back.b[0] || c.b[3] > Y || Y - c.b[3] > 1400 || Y + 3450 > back.b[3]) return;
  const arm = [west, back.b[1], X + 1100, Y + 1080], a = within(back.loops, arm);
  const left = minus(back.loops, arm);
  if (area(left) < 16 || overlap(a, [west, Y, X + 1100, Y + 1080]) < (X + 1100 - west) * .00108 - .001) return;
  let pass;
  if (!reshape(P, [[c, join([c.loops, a])], [back, left]], () => {
    if (long(P, c, hall) < 950 || long(P, bed, c) < 950 || long(P, c, back) < 1200) return;
    pass = door(P, back, c);
    if (!pass) return;
    P.doors.pop();
    return true;
  })) return;
  c.name = c.use = 'hall';
  for (const entry of P.doors) if (entry.a === hall.id && entry.kind === 'front') entry.aisle = true;
  if (from.a === back.id) from.a = c.id; else from.b = c.id;
  from.kind = 'wide';
  const centre = Math.round((west + X + 1100) / 2), start = centre - pass.w / 2;
  if (pass.p[1] === arm[3] && pass.q[1] === arm[3] && fitsFrame(P, back, c, 1, arm[3], start, pass.w)) {
    const reverse = pass.p[0] > pass.q[0];
    pass.p[0] = reverse ? start + pass.w : start;
    pass.q[0] = reverse ? start : start + pass.w;
  }
  pass.id = d.id; pass.aisle = true;
  P.doors[d.id] = pass;
  return true;
}

// A second lobby door into a sleeping wing can bypass the household's
// own entrance when reach() prefers a long lobby wall. If there is
// precisely one usable join to a bedroom off the main hall, take it.
function privateBedroom(P, d) {
  const a = P.zones[d.a], publicSide = P.zones[d.b];
  const h = P.homes[a?.home];
  if (a?.name !== 'bed' || h?.kind !== 'home' || h.floors.length !== 1 || publicSide?.home >= 0 ||
      !publicSide?.public || publicSide.use !== 'lobby' || a.step || a.stairway) return;
  const own = P.zones.filter(z => z.k === a.k && z.home === a.home);
  const entry = P.doors.find(t => t.kind === 'front' && !t.extra && t.b === d.b && own.includes(P.zones[t.a]));
  const hall = P.zones[entry?.a];
  if (hall?.use !== 'hall') return;
  if (stairHall(P, own, hall, a, d)) return;
  const wing = new Set([a]);
  for (const z of wing) for (const t of P.doors) {
    if (t === d || t.a !== z.id && t.b !== z.id) continue;
    const q = P.zones[t.a === z.id ? t.b : t.a];
    if (!own.includes(q) || q.name !== 'bed') return;
    wing.add(q);
  }
  const joins = [];
  for (const z of wing) for (const q of own) {
    if (!wing.has(q) && !q.step && !q.stairway && long(P, z, q) >= 750) joins.push([z, q]);
  }
  if (!joins.length && wing.size === 1) return oppositeStudios(P, h, own, hall, a, d);
  if (joins.length !== 1 || joins[0][1].name !== 'bed' || !joined(P, joins[0][1], hall)) return;
  const [bed, first] = joins[0];
  let open;
  const choose = () => {
    if (long(P, bed, first) < 960) return false;
    open = door(P, bed, first);
    if (!open) return false;
    P.doors.pop();
    return true;
  };
  if (!choose()) {
    // Where a short neck opens into a wider bedroom, put the jambs a
    // full door swing beyond the turn. Move only that partition.
    const [x0, z0, x1, z1] = bed.b, c = near(P, bed, first)[0];
    if (wing.size !== 1 || x1 - x0 < 1060 || x1 - x0 > 1600 || c.a[1] !== z1 || c.b[1] !== z1) return;
    const bend = Math.min(z1, ...bed.loops[0].filter(p => p[1] > (z0 + z1) / 2).map(p => p[1]));
    if (bend === z1 || z1 - bend > 800) return;
    const move = [x0, bend - 950, x1, z1], part = within(bed.loops, move), rest = minus(bed.loops, move);
    if (area(rest) < 7 || overlap(part, [x0, bend - 950, x1, bend]) < (x1 - x0) * .00095 - .001 ||
        !reshape(P, [[bed, rest], [first, join([first.loops, part])]], choose)) return;
  }
  open.id = d.id;
  P.doors[d.id] = open;
}

// A kitchen can adjoin the narrow end of the hall leading to a bedroom.
// If the fridge occupies the corner, the leaf can only park across the
// hall. Set the frame one cabinet depth further down the straight run.
function kitchenReturn(P) {
  for (const d of P.doors) {
    if (d.kind === 'door' && d.p[1] === d.q[1] && P.zones[d.a]?.name === 'kitchen')
      kitchenElbow(P, d);
    if (d.kind !== 'door' || d.w !== 780 || d.p[0] !== d.q[0] || d.p[1] >= d.q[1]) continue;
    const kitchen = P.zones[d.a], hall = P.zones[d.b];
    if (kitchen?.name !== 'kitchen' || kitchen.use !== 'small' || hall?.use !== 'hall' ||
        kitchen.home < 0 || kitchen.home !== hall.home || kitchen.step || hall.step) continue;
    const [x, z] = d.p, back = kitchen.b[1];
    // Short return with a perpendicular bedroom opening. The closed
    // doors are at the ends of the same metre-wide passage.
    if (z - back !== 110 || kitchen.b[0] !== x || kitchen.b[3] - back !== 2500 ||
        !P.doors.some(t => t.b === hall.id && t.kind === 'door' && t.w === d.w &&
          P.zones[t.a].name === 'bed' && t.q[0] === x - 110 && t.q[1] === back &&
          t.p[0] === x - 890 && t.p[1] === back)) continue;
    const run = near(P, kitchen, hall).find(c => c.a[0] === x && c.b[0] === x && Math.min(c.a[1], c.b[1]) === back);
    if (run?.len !== 1690 ||
        !holds(hall.loops, x - 970, z) || holds(hall.loops, x - 1030, z) ||
        P.doors.some(t => t !== d && (t.a === kitchen.id || t.b === kitchen.id))) continue;
    // Leave a 240 mm return at the far end for the casing and pull.
    d.q[1] = back + run.len - 240;
    d.p[1] = d.q[1] - d.w;
  }
}

// A hall turning in front of a galley can leave its two halves
// connected only diagonally, with less than a shoulder width between
// the corners. Straighten the kitchen wall and carry the hall at its
// original width around the end of a large bedroom.
function kitchenElbow(P, d) {
  const kitchen = P.zones[d.a], hall = P.zones[d.b], z = d.p[1];
  if (kitchen.use !== 'big' || hall?.use !== 'hall' || kitchen.home < 0 ||
      kitchen.home !== hall.home || kitchen.step || hall.step || hall.stairway) return;
  const walls = near(P, kitchen, hall), span = s => [Math.min(s.a[0], s.b[0]), Math.max(s.a[0], s.b[0])];
  const run = walls.find(s => s.a[1] === z && s.b[1] === z &&
    span(s)[0] <= Math.min(d.p[0], d.q[0]) && span(s)[1] >= Math.max(d.p[0], d.q[0]));
  if (!run) return;
  const [x, X] = span(run);
  const turn = walls.find(s => s.a[0] === x && s.b[0] === x && Math.max(s.a[1], s.b[1]) === z);
  if (!turn || turn.len > 950) return;
  const y = Math.min(turn.a[1], turn.b[1]);
  if (!kitchen.loops.some(r => r.some(([u, v]) => u < x && v > z && v - y >= 1000 &&
      Math.hypot(x - u, v - z) < 650 && holds(kitchen.loops, u + 80, v + 80) &&
      !holds(kitchen.loops, u - 80, v + 80)))) return;
  for (const bed of P.zones) {
    if (bed.home !== hall.home || bed.k !== d.k || bed.step || bed.area < 16 ||
        !/^(bed|guest)$/.test(bed.name)) continue;
    for (const s of near(P, hall, bed)) {
      const [a, b] = span(s), back = s.a[1];
      if (back !== s.b[1] || a < x + 850 || a >= X || b < X || z - back < 880 || z - back > 1400) continue;
      // Keep a full-width turn at either end. The kitchen doorway
      // stays on its old wall with room for the frame on both sides.
      const end = Math.min(X - (z - back), Math.min(d.p[0], d.q[0]) - 110);
      const gain = [x, y, end, z], give = [a, back - (z - y), X, back];
      if (end < a + 450 || overlap(hall.loops, gain) < size(gain) - .001) continue;
      if (bed.area - size(give) < 14 || overlap(bed.loops, give) < size(give) - .001) continue;
      if (P.doors.some(t => t !== d && t.k === d.k && [give, gain].some(r =>
          Math.max(t.p[0], t.q[0]) >= r[0] - 100 && Math.min(t.p[0], t.q[0]) <= r[2] + 100 &&
          Math.max(t.p[1], t.q[1]) >= r[1] - 100 && Math.min(t.p[1], t.q[1]) <= r[3] + 100))) continue;
      const corridor = join([minus(hall.loops, gain), within(bed.loops, give)]);
      if (!reshape(P, [[bed, minus(bed.loops, give)], [hall, corridor],
          [kitchen, join([kitchen.loops, within(hall.loops, gain)])]], () =>
        near(P, kitchen, hall).some(c => c.a[1] === z && c.b[1] === z && span(c)[0] <= end && span(c)[1] >= X))) continue;
      // An open serving doorway leaves the cook's route to the sink
      // clear when passing the dining room.
      for (const t of P.doors) {
        if (t.kind !== 'door' || t.a !== kitchen.id && t.b !== kitchen.id) continue;
        const room = P.zones[t.a === kitchen.id ? t.b : t.a];
        if (room?.home === kitchen.home && room.name === 'dining' && joined(P, hall, room)) t.kind = 'wide';
      }
      return;
    }
  }
}

// Connect adjoining wings inside a home before trying another way out
// to a common landing. The room beside the kitchen can be a den.
function connectWings(P, first, rooms, links, edges) {
  const kitchen = rooms.find(z => z.name === 'kitchen');
  if (!kitchen || links.has(kitchen)) return;
  const lobby = P.doors.find(d => d.kind === 'front' && d.a === first.id)?.b;
  const via = P.doors.find(d => d.extra && d.kind === 'front' && d.a === kitchen.id && d.b === lobby);
  if (!via) return;
  const options = [...links.keys()].filter(z => (!privateDoor.test(z.name) || z.name === 'guest') && long(P, z, kitchen) >= 900);
  const z = options.sort((a, b) => Number(a.name === 'guest') - Number(b.name === 'guest') || long(P, b, kitchen) - long(P, a, kitchen))[0];
  if (!z || !door(P, kitchen, z)) return;
  const next = P.doors.pop();
  next.id = via.id;
  P.doors[next.id] = next;
  const entry = P.zones[lobby];
  edges[lobby] = edges[lobby].filter(q => q !== kitchen);
  edges[kitchen.id] = edges[kitchen.id].filter(q => q !== entry);
  edges[kitchen.id].push(z);
  edges[z.id].push(kitchen);
  if (z.name === 'guest') z.name = 'family';
  return true;
}

// A bay can leave a bedroom wing with no usable doorway back to the
// rest of its flat. Where two parallel halls fit, continue the short one
// around the bay, borrowing just the missing width from the other hall.
function rearPassage(P, cut) {
  const b = P.zones[cut.a], next = P.zones[cut.b];
  const flat = z => z?.home >= 0 && P.homes[z.home].kind === 'home' && P.homes[z.home].floors.length === 1;
  const hall = z => z.use === 'hall' && !z.stairway && !z.step;
  if (!flat(b) || !flat(next) || b.home === next.home || !hall(next) || b.name !== 'bed') return;
  const here = P.zones.filter(z => z.k === b.k && z.home === b.home);
  const x = b.b[2], y = b.b[1], h = here.find(hall);
  const a = here.find(z => z.name === 'bed' && z.b[3] === y && z.b[2] === x);
  const c = here.find(z => /^(guest|bed)$/.test(z.name) && z.b[1] === b.b[3] && z.b[2] === x);
  if (!h || !a || !c || a.step || b.step || c.step || h.b[2] < a.b[0] || next.b[0] !== x) return;
  const between = (p, q) => P.doors.find(d => d.a === p.id && d.b === q.id || d.a === q.id && d.b === p.id);
  const old = [between(a, h), cut, between(b, c)];
  if (old.some(d => !d) || P.doors.some(d => !old.includes(d) && [a, b, c].some(z => d.a === z.id || d.b === z.id))) return;

  const gap = contacts(a.loops, b.loops)[0];
  if (!gap || gap.len >= 650 || Math.max(gap.a[0], gap.b[0]) !== x) return;
  const width = 910, bend = Math.ceil((860 - gap.len) / 10) * 10;
  const turn = Math.min(y, ...a.loops.flat().filter(([u]) => u > x - width && u < x).map(p => p[1]));
  const lane = [x - width, a.b[1], x, b.b[3]], entry = [h.b[2], a.b[1], x - width, a.b[1] + width];
  const jog = [x, turn - width - 50, x + bend, y + width];
  if (h.b[3] < entry[3] || entry[0] >= entry[2] || jog[1] < entry[3] || next.b[2] - jog[2] < 880 ||
      next.b[3] < jog[3] + width || next.b[1] > jog[1] || overlap(next.loops, jog) < size(jog) - .001) return;
  const passage = join([h.loops, within(a.loops, entry), within(a.loops, lane), within(b.loops, lane), within(next.loops, jog)]);
  const rings = [passage, minus(minus(a.loops, entry), lane), minus(b.loops, lane), minus(next.loops, jog)];
  const changed = [h, a, b, next];
  if (rings.some((r, i) => parts(r).length !== 1 || area(r) < 6.6 ||
      changed[i].wins.some(w => !holds(r, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180)))) return;
  if (Math.abs(changed.reduce((n, z, i) => n + area(z.loops) - area(rings[i]), 0)) > .005) return;
  // Require continuous walking strips and keep all existing windows and
  // unrelated doors. Test each new opening before replacing any.
  const full = (r, q) => overlap(r, q) >= size(q) - .002;
  if (!full(passage, entry) || !full(passage, [lane[0], lane[1], x, turn]) ||
      !full(passage, [x - gap.len, jog[1], jog[2], jog[3]]) || !full(passage, [lane[0], y, x, lane[3]]) ||
      !full(rings[3], [jog[2], jog[1], jog[2] + 880, jog[3]])) return;
  for (const [i, z] of changed.entries()) for (const d of P.doors) {
    if (old.includes(d) || d.a !== z.id && d.b !== z.id) continue;
    // Nothing in either hall can move across an existing threshold.
    for (const t of [.05, .5, .95]) {
      const u = (d.q[0] - d.p[0]) / d.w, v = (d.q[1] - d.p[1]) / d.w;
      const x = d.p[0] + t * d.w * u, y = d.p[1] + t * d.w * v;
      for (const off of [-200, -40, 40, 200])
        if (holds(z.loops, x - v * off, y + u * off) !== holds(rings[i], x - v * off, y + u * off)) return;
    }
  }
  const trial = { ...P, doors: P.doors.slice(), near: new Map() };
  const [H, A, B] = changed.map((z, i) => ({ ...z, loops: rings[i], b: box(rings[i]) }));
  const made = [A, B, c].map(z => { link(trial, H, z); const d = door(trial, z, H); if (d) trial.doors.pop(); return d; });
  if (made.some(d => !d || d.w < 760)) return;
  for (const [i, z] of changed.entries()) {
    P.homes[z.home].area += area(rings[i]) - area(z.loops);
    z.loops = rings[i]; z.area = area(z.loops);
    for (const q of P.zones) if (q.k === z.k) P.near.delete(Math.min(z.id, q.id) * 65536 + Math.max(z.id, q.id));
  }
  for (const z of changed) relink(P, z);
  made.forEach((d, i) => { d.id = old[i].id; P.doors[d.id] = d; });
  // The new hall is the route to the entire rear of the apartment.
  // Leave its connection to the living room open. Reserve standing
  // space for a person turning into the apartment from the landing.
  const live = here.find(z => z.name === 'living');
  const entryDoor = live && P.doors.find(d => d.a === live.id && d.kind === 'front');
  const joinDoor = live && between(live, h);
  if (entryDoor && joinDoor?.kind === 'door') {
    joinDoor.kind = 'wide';
    entryDoor.aisle = true;
  }
}

// Two wings may have been joined through a utility room. If that is
// the only link to the bedroom hall, carry the passage straight across
// and put the washer in a closet on the adjoining bathroom wall.
function hallLink(P, link, edges, reached) {
  const halls = edges[link.id];
  if (halls.length !== 2 || link.step || link.stairway || link.wins.length ||
      halls.some(z => z.name !== 'hall' || z.public || z.home !== link.home || z.step || z.stairway)) return;
  const far = halls.find(z => !reached.has(z));
  if (!far || !edges[far.id].some(z => /^(bed|guest)$/.test(z.name))) return;
  const close = halls.find(z => reached.has(z));
  if (!close) return;
  const rooms = P.zones.filter(z => z.home === link.home && z.k === link.k);
  const closets = rooms.filter(z => z !== link && z.name === 'closet');
  if (!closets.length) return;
  let laundry;
  if (link.name === 'laundry') {
    laundry = closets.find(z => edges[z.id].length === 1 && edges[z.id][0] === close &&
      z.area >= 4 && z.area <= 8 && size(z.b) - z.area < .005 && Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1600 &&
      long(P, z, link) >= 900 && rooms.some(b => b.name === 'bath' && long(P, z, b) >= 900));
    if (!laundry) return;
  }
  const doors = P.doors.filter(d => d.a === link.id || d.b === link.id);
  if (doors.length !== 2 || doors.some(d => d.kind !== 'door')) return;
  const changes = doors.slice();
  // Widen the bathroom doorway beside the new laundry so the
  // person leaving the tub has room to turn past the open leaves.
  if (laundry) for (const d of P.doors) {
    if (d.kind === 'door' && d.b === close.id && d.w < 820 &&
        P.zones[d.a].name === 'bath' && long(P, P.zones[d.a], laundry) >= 900) changes.push(d);
  }
  const trial = { ...P, doors: P.doors.filter(d => !changes.includes(d)) };
  const cuts = changes.map(d => {
    const through = doors.includes(d);
    return door(trial, P.zones[d.a], P.zones[d.b], through ? 'wide' : 'door', through ? 2200 : 860, 820);
  });
  if (cuts.some(d => !d)) return;
  changes.forEach((d, i) => Object.assign(d, cuts[i], { id: d.id }));
  // Leave a standing pad around the turn to the kitchen or bath.
  for (const d of P.doors) {
    if (d.kind === 'door' && (d.b === far.id || changes.includes(d)) && /^(kitchen|bath)$/.test(P.zones[d.a].name)) d.aisle = true;
  }
  link.name = link.use = 'hall';
  if (laundry) {
    laundry.name = 'laundry';
    P.wets.set(link.k, (P.wets.get(link.k) ?? []).filter(z => z !== link));
    wet(P, laundry);
  }
  return true;
}

// Check the actual doors, including those cut to reach the last rooms.
// A sleeping room in the only passage to the parlor trades places with
// a room off the passage where the door can close.
function circulation(P) {
  if (P.homes.length < 2) return;
  const edges = P.zones.map(() => []);
  for (const { a, b } of P.doors) if (b >= 0) {
    edges[a].push(P.zones[b]);
    edges[b].push(P.zones[a]);
  }
  const bed = z => /^(guest|bed)$/.test(z.name);
  for (const d of P.doors) if (d.kind === 'front' && !d.extra) {
    const first = P.zones[d.a], h = P.homes[first.home];
    if (h?.kind !== 'home' || h.floors.length !== 1 || privateDoor.test(first.name)) continue;
    const links = new Map([[first, null]]);
    const visit = bedrooms => {
      for (const z of links.keys()) {
        if (privateDoor.test(z.name) && !(bedrooms && bed(z))) continue;
        for (const q of edges[z.id]) if (q.home === first.home && q.k === first.k && !links.has(q)) links.set(q, z);
      }
    };
    visit(false);
    for (const z of links.keys()) if (/^(closet|laundry)$/.test(z.name) && hallLink(P, z, edges, links)) visit(false);
    if (![...links.keys()].some(z => z.cook || z.name === 'kitchen') &&
        connectWings(P, first, P.zones.filter(z => z.home === h.id), links, edges)) {
      links.clear();
      links.set(first, null);
      visit(false);
    }
    if ([...links.keys()].some(z => /^(living|studio)$/.test(z.name))) continue;
    visit(true);
    const living = [...links.keys()].find(z => z.name === 'living');
    if (!living) continue;
    const path = [];
    for (let z = living; z; z = links.get(z)) path.push(z);
    const options = [...links.keys()].filter(z => !path.includes(z) && /^(study|family|guest)$/.test(z.name) &&
      z.area >= 8 && z.lit > .4 && edges[z.id].length === 1);
    for (const z of path.filter(bed).reverse()) {
      const spare = options.find(q => q.name !== 'guest') ?? (z.name === 'bed' && options.find(q => q.name === 'guest'));
      if (spare) {
        options.splice(options.indexOf(spare), 1);
        if (spare.name === 'guest') { spare.name = 'bed'; z.name = 'family'; }
        else [z.name, spare.name] = [spare.name, z.name];
      } else if (z.name === 'guest') z.name = 'family';
      else if (living.name === 'living' && !living.cook && living.area > 8 && living.lit > .4 && z.area > 10 && edges[living.id].length === 1) {
        living.name = 'bed';
        z.name = 'living';
      } else if (h.beds > 1) { z.name = 'study'; h.beds--; }
    }
  }
}

// A long window bay beyond another bedroom can be just wide enough
// for a single mattress, with no space to stand alongside it. Give
// that bedroom a window seat instead of a second sleeping room.
function readingNooks(P) {
  for (const z of P.zones) {
    if (z.name !== 'bed' || !z.wins.length || z.step || z.stairway || z.cellar ||
        Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1450) continue;
    const h = P.homes[z.home];
    if (h?.kind !== 'home' || h.floors.length !== 1 || h.beds < 3 || h.householdBeds) continue;
    const own = P.zones.filter(q => q.home === z.home && !q.public && q !== z);
    const beds = own.filter(q => q.name === 'bed' && q.lit && q.area >= 11 &&
      Math.min(q.b[2] - q.b[0], q.b[3] - q.b[1]) >= 2550);
    const links = q => P.doors.filter(d => d.a === q.id || d.b === q.id);
    const bed = beds.find(q => joined(P, q, z));
    if (!bed || beds.length < 2 || links(z).length !== 1 || bed.step) continue;
    const open = (a, b, width) => {
      const [old] = links(a);
      if (old.kind !== 'door' || long(P, a, b) < width + 60) return;
      const arch = door(P, a, b, 'wide', width);
      if (!arch) return;
      P.doors.pop();
      arch.id = old.id;
      P.doors[old.id] = arch;
      return true;
    };
    if (!open(z, bed, 950)) continue;
    h.householdBeds = h.beds;
    h.beds--;
    z.name = 'nook';
    // A large windowless storeroom can borrow light from the hall
    // for a family den. Do not put a bedroom in it.
    const den = own.find(q => q.name === 'store' && !q.lit && !q.cellar && !q.step &&
      q.area >= 14 && q.use === 'big' && links(q).length === 1);
    const hall = den && own.find(q => q.use === 'hall' && !q.step && !q.stairway && joined(P, den, q));
    if (hall && open(den, hall, 1700)) den.name = 'family';
  }
}

// Where a straight stair starts right beside the flat, the short
// end of the private hall can stick out in front of the first tread.
// Line up that return with the stair. Leave a full-width hall on the
// private side and do not move a street opening or a stair.
function stairFoot(P) {
  for (const s of P.stairs) {
    if (s.owner >= 0 || s.dog || s.round || s.path.length !== 2) continue;
    const lobby = P.zones[s.a], [x, y, X] = s.rect;
    const [cx, , z] = s.path[0];
    if (!lobby?.public || lobby.use !== 'lobby' || z !== y || Math.abs(2 * cx - x - X) > 8 ||
        lobby.b[2] >= X - 100 || lobby.b[2] <= cx || y - lobby.b[1] < 950) continue;
    const left = lobby.b[2], top = lobby.b[1];
    const front = P.doors.find(d => d.b === lobby.id && d.kind === 'front' && d.p[0] === left && d.q[0] === left &&
      Math.min(d.p[1], d.q[1]) >= top + 30 && Math.max(d.p[1], d.q[1]) <= y - 30);
    const hall = P.zones[front?.a];
    if (!hall || hall.use !== 'hall' || hall.b[0] !== left || hall.step || hall.stairway || hall.wins.length ||
        P.homes[hall.home]?.kind !== 'home' || P.doors.some(d => d !== front && (d.a === hall.id || d.b === hall.id) &&
          Math.min(d.p[0], d.q[0]) < X + 850 && Math.min(d.p[1], d.q[1]) < y + 750)) continue;
    const cut = [left, top, X, y];
    if (overlap(hall.loops, cut) < size(cut) - .002 ||
        overlap(hall.loops, [X, top + 160, X + 930, y + 500]) < (y - top + 340) * .00093 - .003) continue;
    const heading = Math.min(front.p[1], front.q[1]), foot = [x, y - 950, X, y];
    if (!reshape(P, [[lobby, join([lobby.loops, within(hall.loops, cut)])], [hall, minus(hall.loops, cut)]],
        () => fitsFrame(P, hall, lobby, 0, X, heading, front.w) && overlap(lobby.loops, foot) >= size(foot) - .003)) continue;
    front.p[0] = front.q[0] = X;
    front.aisle = true;
    P.homes[hall.home].area -= size(cut);
  }
}

// A detached dormer above a separate store has no floor connecting
// it to the flat across the light well. Keep it as an attic over
// the store. It cannot serve as one of the household's rooms.
function attic(P) {
  const top = P.S.levels.at(-1).k;
  for (const z of P.zones) {
    const h = P.homes[z.home];
    if (z.k !== top || z.name !== 'nook' || !h?.stairInside || z.area > 5 || z.step || z.stairway ||
        P.doors.some(d => d.a === z.id || d.b === z.id) ||
        P.zones.some(q => q.k === z.k && q !== z && (long(P, z, q) || touching(q.loops, z.loops) > 20))) continue;
    const room = P.zones.find(q => q.k === z.k - 1 && q.home < 0 && q.name === 'store' &&
      overlap(q.loops, z.b) > size(z.b) - .01);
    if (!room) continue;
    z.home = -1; z.name = z.use = 'loft';
    h.area -= z.area;
  }
}

// At a straight stair the public flight arrives at the far end
// of the hall. Keep its landing and close the rest of the hall
// into the flat, with an entrance to the last flight from inside.
// A large room can lie behind the long side of the upper flight,
// with only a sliver of passage beside the rail. Once the final
// flight is private, fit its two runs and the return together.
function stairAisle(P, h, up, hi, to) {
  const bed = P.zones[to.a];
  if (to.kind !== 'door' || bed.name !== 'bed' || bed.home !== h.id || bed.step || bed.stairway ||
      to.w >= 720 || to.p[1] !== to.q[1] || up.path.length !== 6 || up.w !== 1000) return;
  const [x, y, X, Y] = up.rect, split = to.p[1];
  if (X - x !== 2160 || Math.min(to.p[0], to.q[0]) !== X + 30 ||
      split - y < 650 || Y - split < 950 || up.path[0][2] !== y ||
      !up.path.every((q, i) => q[0] === (i < 3 ? x + 540 : X - 540))) return;
  const stair = P.zones.find(z => z.k === hi.k && z.use === 'stair' && z.stair === up.id &&
    Math.abs(z.area - size(up.rect)) < .002 && z.b.every((v, j) => v === up.rect[j]));
  if (!stair) return;
  const edge = X - 360;
  const turn = [edge, y, X, split], strip = [edge, split, X, Y], cut = [edge, y, X, Y];
  const inside = within(stair.loops, turn), more = within(stair.loops, strip);
  const step = minus(stair.loops, cut);
  if (!reshape(P, [[hi, join([hi.loops, inside])], [bed, join([bed.loops, more])], [stair, step]],
        () => fitsFrame(P, bed, hi, 1, split, edge + 70, 790))) return;
  up.w = 820; up.rect = [x, y, edge, Y];
  up.foot = [x, up.foot[1], edge, up.foot[3]]; up.head = [x, up.head[1], edge, up.head[3]];
  up.path.forEach((p, i) => { p[0] = i < 3 ? x + 450 : edge - 450; });
  stair.rect = up.rect;
  const sign = to.p[0] < to.q[0];
  to.p[0] = edge + (sign ? 70 : 860); to.q[0] = edge + (sign ? 860 : 70);
  to.w = 790; to.aisle = true;
  h.area += size(cut);
}

// A strip of floor wrapping three sides of a stair may have enough
// area for a kitchen but no room to pass a counter. Cook in the
// adjoining dining room. Keep the strip for a walk-in pantry.
function stairKitchen(P, h, up, room) {
  if (room.name !== 'dining' || room.area < 14 || !room.lit || room.step || room.stairway) return;
  const meal = P.zones.find(z => z.home === h.id && z.k === up.from && z.name === 'kitchen' &&
    z.area < 11 && !z.step && !z.stairway && z.area < size(z.b) * .55);
  if (!meal || !P.zones.some(z => z.home === h.id && z.k === up.from && z.name === 'living' && joined(P, room, z))) return;
  const [, , X, Y] = up.rect;
  if (meal.b[2] - X < 940 || meal.b[2] - X > 1280 || meal.b[3] - Y < 720 || meal.b[3] - Y > 1100 ||
      P.doors.filter(d => d.a === meal.id || d.b === meal.id).length !== 1) return;
  meal.name = 'pantry';
  room.name = 'kitchen';
  P.wets.set(up.from, P.wets.get(up.from).map(t => t === meal ? room : t));
}

function straightReturn(P, h, up, down) {
  const lo = P.zones[up.a], hi = P.zones[up.b];
  const [x, y, X, Y] = up.rect;
  if (up.dog || up.round || down.dog || down.round || !lo?.public || !hi?.public ||
      lo.use !== 'lobby' || hi.use !== 'lobby' || lo.step || hi.step ||
      up.path[0][2] !== y || down.path.at(-1)[2] !== Y || lo.b[0] !== x ||
      lo.b[2] - X < 920 || lo.b[3] - Y < 950 || y - lo.b[1] < 950) return;
  const all = P.zones.filter(z => z.home === h.id && z.k === up.from && !z.step && !z.stairway);
  const below = P.doors.filter(d => d.a === lo.id || d.b === lo.id);
  const above = P.doors.filter(d => d.a === hi.id || d.b === hi.id);
  const front = below[0], extra = above[0], bed = P.zones[extra?.a];
  if (below.length !== 1 || above.length !== 1 || front.kind !== 'front' || front.extra ||
      front.b !== lo.id || !all.includes(P.zones[front.a]) || extra.kind !== 'front' || !extra.extra ||
      extra.b !== hi.id || bed?.home !== h.id || bed?.name !== 'bed' || bed.wins.length ||
      bed.area < 8 || bed.area > 16 || h.beds !== 1 || P.zones.some(q => q.k === up.to &&
        q !== bed && q !== hi && !/^(loft|stair|void)$/.test(q.use))) return;
  const living = all.find(q => q.name === 'living' && q.area > 10 && q.lit > 1);
  const kitchen = all.find(q => q.name === 'kitchen' && q.lit > 1 && q.area > 24 && long(P, lo, q) >= 920);
  if (!living || !kitchen || !joined(P, living, P.zones[front.a]) || !joined(P, kitchen, P.zones[front.a])) return;
  const strip = [x, Y, X, lo.b[3]], at = within(lo.loops, strip), walk = minus(lo.loops, strip);
  if (Math.abs(area(at) - size(strip)) > .002 || parts(walk).length !== 1 ||
      lo.wins.some(w => !holds(walk, w.at[0] - w.n[0] * 180, w.at[1] - w.n[1] * 180))) return;
  const hall = { ...lo, id: P.zones.length, loops: walk, area: area(walk), b: box(walk),
    home: h.id, name: 'hall', use: 'hall', public: false };
  const trial = { ...P, near: new Map(), doors: P.doors.slice() };
  link(trial, kitchen, hall);
  const pass = door(trial, hall, kitchen, 'wide', 840, 780);
  if (!pass || pass.p[1] !== lo.b[3] || pass.q[1] !== lo.b[3]) return;
  lo.loops = at; lo.area = area(at); lo.wins = []; lo.lit = lo.front = lo.rear = 0;
  P.zones.push(hall);
  for (const z of P.zones) if (z.k === lo.k) P.near.delete(Math.min(lo.id, z.id) * 65536 + Math.max(lo.id, z.id));
  relink(P, lo); relink(P, hall);
  hi.name = hi.use = 'hall'; hi.home = h.id; hi.public = false;
  up.owner = h.id; up.a = hall.id;
  for (const z of P.zones) if (z.k === up.to && z.use === 'stair' && z.stair === up.id) z.home = h.id;
  extra.kind = 'wide'; delete extra.extra;
  h.area += hall.area + hi.area;
  P.doors.push(pass);
  front.aisle = true;
  bed.name = 'study'; living.name = 'bed'; kitchen.name = 'living'; kitchen.cook = true;
  for (const d of P.doors) if (d.a === living.id && d.b === front.a) d.aisle = true;
  const entry = P.doors.find(d => d.a === kitchen.id && d.b === front.a);
  if (entry) entry.kind = 'wide';
}

// In a shallow bay framing the stair, only the side facing the
// return has room for the front door. Use it as the new hall and
// put the bathroom in the square part beside the old entrance.
function stairBay(P) {
  if (P.lack.length || P.lift) return;
  for (const h of P.homes) {
    if (!h.stairInside || h.kind !== 'home' || h.floors.length !== 2) continue;
    const k = h.floors[0], rooms = P.zones.filter(z => z.home === h.id && z.k === k && !z.step && !z.stairway);
    const front = P.doors.find(d => d.kind === 'front' && !d.extra && rooms.includes(P.zones[d.a]));
    const hall = P.zones[front?.a], post = P.zones[front?.b];
    if (!post?.public || post.use !== 'lobby' || hall?.use !== 'hall' || front.p[0] !== post.b[0] || front.q[0] !== post.b[0]) continue;
    const bay = rooms.find(z => z.name === 'bath' && z.wins.length >= 3 && z.area < 5 &&
      z.area < size(z.b) * .72 && long(P, z, post) > 950);
    const store = bay && rooms.find(z => z.name === 'store' && !z.wins.length && z.area > 14 &&
      joined(P, z, bay) && joined(P, z, hall) && long(P, z, hall) >= 1950);
    const food = store && rooms.find(z => z.name === 'kitchen' && long(P, z, store) > 2400 && joined(P, z, hall));
    if (!food) continue;
    const doors = z => P.doors.filter(d => d.a === z.id || d.b === z.id);
    const pass = doors(bay)[0];
    if (doors(bay).length !== 1 || doors(store).length !== 2) continue;
    const [x, , X] = store.b, y = bay.b[3], cut = [x, y, post.b[0], y + 2300];
    if (post.b[0] - x < 1950 || post.b[0] - x > 3300 || X < post.b[2] + 940 ||
        overlap(store.loops, cut) < size(cut) - .001) continue;
    const total = join([bay.loops, store.loops]);
    let open;
    if (!reshape(P, [[bay, minus(total, cut)], [store, within(total, cut)]], () => {
      if (long(P, hall, store) < 1770 || long(P, post, bay) < 960 || long(P, bay, food) < 1550) return;
      open = door(P, bay, food, 'wide', 1650);
      if (!open) return;
      P.doors.pop();
      return true;
    })) continue;
    open.id = pass.id; P.doors[pass.id] = open;
    store.name = 'bath'; store.use = 'small';
    const bath = doors(store)[0];
    bath.aisle = true;
    const u = Math.round((cut[0] + cut[2] - bath.w) / 2);
    if (bath.p[1] === cut[1] && bath.q[1] === cut[1] && fitsFrame(P, store, hall, 1, cut[1], u, bath.w)) {
      const left = bath.p[0] < bath.q[0];
      bath.p[0] = left ? u : u + bath.w; bath.q[0] = left ? u + bath.w : u;
    }
    bay.name = bay.use = 'hall';
    P.wets.set(k, P.wets.get(k).map(t => t === bay ? store : t));
  }
}

// Back up a shallow bathroom wall into an adjoining study when
// both doors stay where they were and the study keeps its desk wall.
function studyBath(P) {
  for (const b of P.zones) {
    const h = P.homes[b.home];
    if (b.name !== 'bath' || b.step || b.stairway || b.wins.length || h?.kind !== 'home' ||
        h.floors.length !== 2 || b.k !== h.floors[1] || Math.abs(b.area - size(b.b)) > .002) continue;
    const [x, y, X, Y] = b.b;
    if (X - x < 2150 || X - x > 3000 || Y - y < 1180 || Y - y > 1580) continue;
    const study = P.zones.find(z => z.k === b.k && z.home === b.home && z.name === 'study' && !z.step && !z.stairway &&
      z.area > 14 && z.b[1] === Y && z.b[2] >= X + 1100);
    const q = [x, Y, X, y + 2190];
    if (!study || overlap(study.loops, q) < size(q) - .001) continue;
    const doors = P.doors.filter(d => [b.id, study.id].some(i => d.a === i || d.b === i));
    if (doors.length !== 2 || doors.some(d => d.kind !== 'door' || d.a === study.id &&
        (d.b === b.id || Math.min(d.p[0], d.q[0]) < X + 140))) continue;
    reshape(P, [[b, join([b.loops, within(study.loops, q)])], [study, minus(study.loops, q)]],
      () => doors.every(d => {
        const axis = d.p[0] === d.q[0] ? 0 : 1;
        return fitsFrame(P, P.zones[d.a], P.zones[d.b], axis, d.p[axis], Math.min(d.p[1 - axis], d.q[1 - axis]), d.w);
      }));
  }
}

// A deep upper flat can have a blind sleeping loft and a bay with
// windows on both sides at the back. Split the bay along the return
// so the bedroom and the living room each keep daylight.
function rearWindows(P, h) {
  const rooms = P.zones.filter(z => z.home === h.id && !z.step && !z.stairway);
  const back = rooms.find(z => z.name === 'living' && !z.cook && z.k === h.floors[0] &&
    z.area >= 18 && z.wins.length >= 3 && z.rear > 1.6);
  const loft = rooms.find(z => z.name === 'bed' && !z.wins.length && z.area >= 12 && z.k > h.floors[0]);
  if (!back || !loft || rooms.filter(z => z.name === 'bed').length !== 1) return;
  const doors = z => P.doors.filter(d => d.a === z.id || d.b === z.id);
  const entry = doors(back)[0], front = P.zones[entry?.b];
  if (doors(back).length !== 1 || entry.a !== back.id || entry.kind !== 'wide' || entry.p[1] !== entry.q[1] ||
      front?.name !== 'dining' || front.wins.length || front.home !== h.id || doors(front).length !== 2) return;
  const meal = rooms.find(z => z.name === 'family' && z.k === back.k && joined(P, z, front));
  if (!meal || !rooms.some(z => z.name === 'kitchen' && joined(P, meal, z))) return;
  const [x, y, X, Y] = back.b;
  const seam = back.loops.flat().find(([u, v]) => v >= Y - 950 && v < Y - 160 && u - x > 2800 && X - u > 2400 &&
    back.wins.every(w => Math.abs(w.at[0] - u) > w.w * 500 + 130));
  if (!seam || entry.p[1] - y > 2200 || entry.p[1] - y < 1000) return;
  const wall = seam[0], cut = [x, y, wall, Y], combined = join([back.loops, front.loops]);
  const sleep = within(combined, cut), live = minus(combined, cut), old = back.wins;
  if (area(sleep) < 12 || area(live) < 16) return;
  back.wins = old.filter(w => w.at[0] < wall);
  front.wins = old.filter(w => w.at[0] > wall);
  let pass;
  if (!back.wins.length || !front.wins.length || !reshape(P, [[back, sleep], [front, live]], () => {
    if (long(P, front, meal) < 2400 || long(P, front, back) < 2600) return;
    pass = door(P, back, front, 'door', 860, 790);
    if (!pass) return;
    P.doors.pop();
    return true;
  })) {
    back.wins = old; front.wins = [];
    return;
  }
  pass.id = entry.id; pass.aisle = true;
  P.doors[pass.id] = pass;
  back.name = 'bed'; front.name = 'living'; meal.name = 'dining'; loft.name = 'family';
  for (const z of [back, front]) {
    z.lit = z.wins.reduce((s, w) => s + w.w, 0);
    z.front = z.wins.reduce((s, w) => s + (w.n[1] < -.35 ? w.w : 0), 0);
    z.rear = z.wins.reduce((s, w) => s + (w.n[1] > .6 ? w.w : 0), 0);
  }
}

// Deep, narrow homes sometimes put the only way from the kitchen
// to the rest of the rooms through one or two walk-through stores.
// Use them for family meals or sitting and borrow light through
// full openings. Do not open up a bedroom or a bathroom.
function middleRooms(P) {
  for (const z of P.zones) {
    if (z.name !== 'store' || z.use !== 'big' || z.area < 12 || z.cellar || z.stairway || z.step ||
        z.k < P.ent.k || P.homes[z.home]?.kind !== 'home') continue;
    const doors = P.doors.filter(d => d.a === z.id || d.b === z.id);
    const next = d => P.zones[d.a === z.id ? d.b : d.a];
    if (doors.length !== 2 || !doors.every(d => d.kind === 'door' && next(d)?.home === z.home &&
        !next(d).cellar && !next(d).step && !next(d).stairway && long(P, z, next(d)) >= 1400)) continue;
    const rooms = doors.map(next);
    if (!rooms.some(q => /^(kitchen|dining)$/.test(q.name)) ||
        !rooms.every(q => /^(kitchen|dining|living|bed|family)$/.test(q.name) || q.name === 'store' && q.use === 'big' && q.area > 12)) continue;
    z.name = P.zones.some(q => q.home === z.home && q.k === z.k && q.name === 'dining') ? 'family' : 'dining';
    for (const d of doors) {
      const q = next(d);
      if (!/^(kitchen|dining|living|family)$/.test(q.name)) continue;
      const pass = door(P, z, q, 'wide', Math.min(2200, long(P, z, q) - 280));
      if (!pass) continue;
      P.doors.pop();
      pass.id = d.id; P.doors[d.id] = pass;
    }
  }
}

// The two flights on a switchback meet opposite halves of its landing.
// Where only one household uses the last flight, separate its foot from
// the landing below. Keep the public approach and both floors intact.
function topLandings(P) {
  if (P.lack.length || P.lift) return;
  for (const h of P.homes) {
    if (!h.stairInside || h.floors.length !== 2 || h.kind !== 'home' || P.stairs.some(s => s.owner === h.id)) continue;
    const [base, top] = h.floors;
    if (top !== P.S.levels.at(-1).k || h.door?.k !== base) continue;
    const up = P.stairs.find(s => s.from === base && s.to === top && s.owner < 0 && !s.round);
    const down = up && P.stairs.find(s => s.b === up.a && s.to === base && s.owner < 0 && !s.round);
    if (!down || P.stairs.some(s => s !== up && s !== down && (s.from >= base || s.to >= base))) continue;
    if (!up.dog || !down.dog) { straightReturn(P, h, up, down); continue; }
    const lo = P.zones[up.a], hi = P.zones[up.b];
    if (![lo, hi].every(q => q?.public && q.use === 'lobby' && !q.step)) continue;
    if (P.zones.some(q => q.k === top && q.home !== h.id && q !== hi && !/^(stair|well|void)$/.test(q.use))) continue;
    const single = q => {
      const ds = P.doors.filter(d => d.a === q.id || d.b === q.id);
      return ds.length === 1 && ds[0].b === q.id && ds[0];
    };
    const front = single(lo);
    const above = P.doors.filter(d => d.a === hi.id || d.b === hi.id);
    const extra = above.find(d => P.zones[d.a].use === 'hall');
    if (above.some(d => d.b !== hi.id || !d.extra || d.kind !== 'front' ||
        P.zones[d.a].home !== h.id || !/^(bed|hall)$/.test(P.zones[d.a].name))) continue;
    const mine = i => P.zones[i]?.home === h.id;
    if (lo.wins.length || !front || !extra || !extra.extra || front.extra ||
        P.doors.some(d => d !== front && !above.includes(d) && mine(d.a) !== mine(d.b)) || ![front, extra].every(d =>
        d.kind === 'front' && P.zones[d.a].home === h.id && P.zones[d.a].use === 'hall')) continue;
    const [a, , edge] = up.path[0], [b, , end] = down.path.at(-1), cut = (a + b) / 2;
    const across = Math.max(front.p[0], front.q[0]) < cut - 30;
    if (edge !== end || a - lo.b[0] < 465 || lo.b[2] - b < 465 || b - a < 960 || edge - lo.b[1] < 950 ||
        !across && Math.min(front.p[0], front.q[0]) < cut + 30) continue;
    const left = [lo.b[0], lo.b[1], cut, lo.b[3]], turn = within(lo.loops, left), lobby = minus(lo.loops, left);
    if (overlap(turn, [lo.b[0], edge - 950, cut, edge]) < (cut - lo.b[0]) * .00095 - .008 ||
        parts(turn).length !== 1 || parts(lobby).length !== 1) continue;
    const landing = { ...lo, id: P.zones.length, loops: turn, area: area(turn), b: box(turn),
      home: h.id, use: 'hall', name: 'hall', public: false };
    const gate = P.zones[front.a], r = P.zones.find(z => z.home === h.id && z.k === base && !z.step && !z.stairway &&
      (z === gate || /^(living|nook|dining|kitchen)$/.test(z.name) && joined(P, gate, z)) && touching(z.loops, turn) > 930);
    if (!r) continue;
    const trial = { ...P, near: new Map(), doors: P.doors.slice() };
    link(trial, r, landing);
    if (across) {
      // The old door is on the ascending side. Come in from the
      // public half, then walk through the flat to the private flight.
      if (r !== gate || long(trial, gate, landing) < 920) continue;
      const entry = { ...lo, loops: lobby, b: box(lobby) };
      const target = P.zones.find(q => q.k === base && q.home === h.id && !q.step && !q.stairway &&
        /^(living|hall|kitchen|dining)$/.test(q.name) && q !== gate && touching(q.loops, lobby) >= 930);
      if (!target) continue;
      link(trial, target, entry);
      // Face the long wall, away from a cooker or a refrigerator
      // on the front wall above the stair.
      const post = near(trial, target, entry).filter(q => q.a[0] === q.b[0] && q.a[0] === entry.b[2] && q.len > 940);
      if (post.length) trial.near.set(Math.min(target.id, entry.id) * 65536 + Math.max(target.id, entry.id), post);
      const next = door(trial, target, entry, 'front', 900, 860);
      if (!next) continue;
      next.aisle = true;
      P.doors.push(next);
      front.kind = 'wide'; front.b = landing.id;
    } else {
      const pass = door(trial, landing, r, 'wide', 960, 860);
      if (!pass) continue;
      P.doors.push(pass);
    }
    for (const z of P.zones) if (z.k === base) P.near.delete(Math.min(z.id, lo.id) * 65536 + Math.max(z.id, lo.id));
    lo.loops = lobby; lo.area = area(lobby);
    P.zones.push(landing); relink(P, lo); relink(P, landing);
    hi.name = hi.use = 'hall'; hi.home = h.id; hi.public = false;
    up.owner = h.id; up.a = landing.id;
    for (const z of P.zones) if (z.k === top && z.use === 'stair' && z.stair === up.id) z.home = h.id;
    // The landing is now one flight wide. Reserve standing room
    // outside the swing before selecting a front door leaf.
    front.aisle = true;
    for (const d of above) {
      d.kind = d === extra ? 'wide' : 'door';
      delete d.extra;
    }
    h.area += landing.area + hi.area;
    if (above.length > 1) {
      stairKitchen(P, h, up, r);
      for (const d of above) stairAisle(P, h, up, hi, d);
    }
    bedroomPassage(P, h, top);
  }
}

// A narrow guest room leading to the only bed on a floor may be a
// metre-wide strip without room for a mattress or a return. The part
// beside the bedroom belongs inside it. The short approach stays open.
function bedroomPassage(P, h, top) {
  for (const z of P.zones) {
    if (z.home !== h.id || z.k !== top || z.name !== 'guest' || z.wins.length ||
        Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1450 || z.step || z.stairway) continue;
    const ds = P.doors.filter(d => d.a === z.id || d.b === z.id), next = d => P.zones[d.a === z.id ? d.b : d.a];
    if (ds.length !== 2 || !ds.every(d => d.kind === 'door' && next(d)?.home === h.id)) continue;
    const into = ds.find(d => next(d).name === 'bed'), from = ds.find(d => next(d).use === 'hall');
    if (!into || !from) continue;
    const bed = next(into), hall = next(from), axis = z.b[2] - z.b[0] > z.b[3] - z.b[1] ? 0 : 1;
    const start = from.p[axis] === z.b[axis] ? axis : axis + 2, end = start === axis ? axis + 2 : axis;
    if (from.p[axis] !== z.b[start] || from.q[axis] !== z.b[start] || bed.step) continue;
    const neck = z.b.slice(), depth = Math.abs(z.b[start] - bed.b[start]);
    neck[end] = bed.b[start];
    if (depth < 1000 || depth > 2500 || z.b[axis + 2] - z.b[axis] < depth + 1800 ||
        neck[axis] > neck[axis + 2]) continue;
    const sleeve = minus(z.loops, neck);
    if (touching(sleeve, bed.loops) < 1800) continue;
    if (!reshape(P, [[z, within(z.loops, neck)], [bed, join([bed.loops, sleeve])]], () =>
        long(P, z, bed) >= 900 && long(P, z, hall) >= 950)) continue;
    z.name = z.use = 'hall';
    for (const [old, q, kind, w] of [[from, hall, 'wide', 960], [into, bed, 'door', 780]]) {
      const d = old.a === z.id ? door(P, z, q, kind, w) : door(P, q, z, kind, w);
      P.doors.pop(); d.id = old.id; P.doors[old.id] = d;
    }
  }
}

// A shared wall may have several short runs. Check the actual jambs
// and their approach on both sides after moving a partition.
function fitsFrame(P, a, b, axis, wall, start, width) {
  const along = 1 - axis;
  return near(P, a, b).some(s => s.a[axis] === wall && s.b[axis] === wall &&
    Math.min(s.a[along], s.b[along]) <= start - 30 && Math.max(s.a[along], s.b[along]) >= start + width + 30);
}

// A bathroom wrapping around a shared switchback can have plenty
// of floor area and nowhere deep enough for a tub. Take a strip
// from the adjoining bedroom, retaining its own door off the hall.
function bathAtStair(P, bath) {
  const [x, y, X, Y] = bath.b;
  if (P.homes[bath.home].baths !== 1 || bath.wins.length || bath.area < 4 || bath.area > size(bath.b) * .55) return;
  const stair = P.zones.find(z => z.k === bath.k && z.use === 'stair' && z.b[0] >= x && z.b[0] < x + 140 &&
    Math.abs(z.b[1] - y) < 40 && X - z.b[2] >= 850 && X - z.b[2] <= 1350 && Y - z.b[3] >= 600 && Y - z.b[3] <= 920);
  if (!stair) return;
  const bed = P.zones.find(z => z.home === bath.home && z.name === 'bed' && !z.step && !z.stairway &&
    z.b[1] === Y && long(P, z, bath) >= 2800);
  const d = P.doors.find(t => t.a === bath.id && t.kind === 'door' && t.p[0] === X && t.q[0] === X);
  const hall = P.zones[d?.b], gate = bed && P.doors.find(t => t.a === bed.id && t.b === hall?.id &&
    t.p[1] === Y && t.q[1] === Y);
  if (!bed || !hall || hall.home !== bed.home || hall.use !== 'hall' || hall.step || hall.stairway || !gate) return;
  if (P.doors.some(t => t !== d && t !== gate &&
      [t.a, t.b].some(id => id === bed.id || id === bath.id))) return;
  const end = stair.b[3] + 1500, strip = [x, Y, X, end];
  if (overlap(bed.loops, strip) < size(strip) - .002 || bed.b[3] - end < 2700 ||
      bed.wins.some(w => w.at[1] - Math.abs(w.n[0]) * w.w * 500 < end + 110)) return;
  const left = minus(bed.loops, strip), wet = join([bath.loops, within(bed.loops, strip)]);
  const edge = Y - 110, width = 860, start = Math.round((X + hall.b[2] - width) / 2);
  if (area(left) < 12 || !reshape(P, [[bed, left], [bath, wet]], () =>
    fitsFrame(P, bath, hall, 0, X, edge - width, width) && fitsFrame(P, bed, hall, 1, Y, start, width))) return;
  d.w = width; d.p = [X, edge]; d.q = [X, edge - width]; d.aisle = true;
  gate.w = width; gate.p = [start + width, Y]; gate.q = [start, Y]; gate.aisle = true;
}

// Where only the end of an L beside a light well is wide enough,
// keep that end as a pantry opposite the kitchen. Give the tail back
// to the hall and use a closet over the downstairs bath for plumbing.
function bathOverBath(P, bath) {
  const [x, y, X, Y] = bath.b;
  if (P.homes[bath.home].baths !== 1 || bath.wins.length || Y - y < 4900 || X - x < 1200 || X - x > 1400 ||
      bath.loops.length !== 1 || bath.loops[0].length !== 6) return;
  const corner = bath.loops[0].find(([u, v]) => u > x && u < X && v > y && v < Y);
  if (!corner || X - corner[0] > 960 || corner[1] - y < 1400 || corner[1] - y > 2000) return;
  const ds = P.doors.filter(t => t.a === bath.id || t.b === bath.id), [d] = ds;
  if (ds.length !== 1 || d.kind !== 'door' || d.a !== bath.id) return;
  const hall = P.zones[d.b];
  if (hall?.use !== 'hall' || hall.home !== bath.home || hall.stairway || hall.step) return;
  const own = P.zones.filter(z => z.home === bath.home && !z.step && !z.stairway);
  const kitchen = own.find(z => z.name === 'kitchen' && joined(P, z, hall) &&
    z.b[2] < x && x - z.b[2] < 1600 && z.b[3] > y && z.b[1] < Y);
  if (!kitchen || own.some(z => z.name === 'pantry')) return;
  const below = P.wets.get(bath.k - 1) ?? [];
  const next = own.find(z => z.name === 'closet' && !z.wins.length && z.area >= 4.5 && z.area <= 8 &&
    z.area > size(z.b) * .98 && Math.min(z.b[2] - z.b[0], z.b[3] - z.b[1]) >= 1900 &&
    joined(P, z, hall) && below.some(q => q.name === 'bath' && overlap(q.loops, z.b) > z.area / 2));
  if (!next) return;
  const doors = P.doors.filter(t => t.a === next.id || t.b === next.id), [entry] = doors;
  if (doors.length !== 1 || entry.kind !== 'door' || entry.a !== next.id || entry.b !== hall.id ||
      entry.p[0] !== entry.q[0] || entry.p[1] <= entry.q[1]) return;
  const end = Math.min(corner[1], y + 1500), strip = [x, end, X, Y], width = 860, start = Math.round((x + X - width) / 2);
  const pantry = minus(bath.loops, strip), passage = join([hall.loops, within(bath.loops, strip)]);
  const edge = entry.p[1], wall = entry.p[0], leaf = 880;
  if (area(pantry) < (X - x) * (end - y) / 1e6 - .001) return;
  if (!reshape(P, [[bath, pantry], [hall, passage]], () =>
    fitsFrame(P, bath, hall, 1, end, start, width) && fitsFrame(P, next, hall, 0, wall, edge - leaf, leaf))) return;
  entry.w = leaf; entry.q = [wall, edge - leaf]; entry.aisle = true;
  d.w = width; d.p = [start + width, end]; d.q = [start, end]; d.aisle = true;
  next.name = 'bath'; bath.name = 'pantry';
  P.wets.set(bath.k, (P.wets.get(bath.k) ?? []).filter(z => z !== bath));
  wet(P, next);
}

// A bedroom can wrap behind a shared stair. If only a window ledge
// joins its halves, put a short turn in the private hall to serve the
// daylight end. Use the unlit side beside the bath as a laundry.
function stairBedroom(P, bed, h) {
  if (bed.area < 20 || bed.loops.length !== 1 || bed.loops[0].length < 8 || !bed.wins.length ||
      bed.step || bed.stairway || bed.cellar || bed.public) return;
  const doors = z => P.doors.filter(d => d.a === z.id || d.b === z.id);
  const list = doors(bed), entry = list[0], hall = P.zones[entry?.b];
  if (list.length !== 1 || entry.a !== bed.id || entry.kind !== 'door' || hall?.name !== 'hall' ||
      hall.home !== h.id || hall.step || hall.stairway || entry.p[0] !== entry.q[0]) return;
  const own = P.zones.filter(z => z.home === h.id && z.k === bed.k);
  if (own.some(z => z.name === 'laundry')) return;
  for (const stair of P.zones) {
    if (stair.k !== bed.k || stair.home >= 0 || stair.use !== 'stair') continue;
    const [x, z, X, Z] = stair.b, end = bed.b[1], seam = Math.round((x + X) / 2);
    if (x - bed.b[0] < 1500 || bed.b[2] - X < 1500 || end < z || end > z + 500 ||
        bed.b[3] <= Z || bed.b[3] > Z + 1200) continue;
    const side = entry.p[0] > X ? -1 : entry.p[0] < x ? 1 : 0;
    if (!side || bed.wins.some(w => (w.at[0] - seam) * side < w.w * 500 + 90)) continue;
    const cut = bed.b.slice();
    cut[side < 0 ? 0 : 2] = seam;
    const utility = within(bed.loops, cut), day = minus(bed.loops, cut);
    if (area(day) < 13 || area(utility) < 5 || area(utility) > 11 || touching(day, utility) > 480) continue;
    const bath = own.find(q => q.name === 'bath' && touching(q.loops, utility) > 1200);
    const inner = bath && doors(bath).find(d => d.b === hall.id && d.kind === 'door');
    const width = 860, jamb = 110;
    if (!inner || inner.p[1] !== inner.q[1] || inner.w > width || entry.w > width) continue;
    // Keep the laundry and bathroom leaves at opposite ends of the
    // return. Both openings need clear turning space on the inside.
    const start = side < 0 ? bath.b[2] - jamb - width : bath.b[0] + jamb;
    if (!fitsFrame(P, bath, hall, 1, inner.p[1], start, width)) continue;
    const wall = side < 0 ? x : X, turn = wall + side * 1020;
    const rect = (a, b, lo, hi) => [Math.min(a, b), lo, Math.max(a, b), hi];
    for (const other of own) {
      if (other === bed || other.name !== 'bed' || other.step || other.stairway || !other.wins.length) continue;
      const links = doors(other), gate = links[0];
      if (links.length !== 1 || gate.a !== other.id || gate.b !== hall.id || gate.kind !== 'door' ||
          gate.p[0] !== gate.q[0] || side * (wall - gate.p[0]) < 500) continue;
      const c = near(P, hall, other).find(s => s.a[0] === gate.p[0] && s.b[0] === gate.p[0] && s.len >= 930 && s.len <= 1350);
      if (!c) continue;
      const lo = Math.min(c.a[1], c.b[1]), hi = Math.max(c.a[1], c.b[1]);
      if (end - hi < 700 || end - hi > 2000) continue;
      const arm = rect(turn, gate.p[0], lo, hi), leg = rect(turn, wall, hi, end);
      if ([arm, leg].some(r => overlap(other.loops, r) < size(r) - .001)) continue;
      const left = minus(minus(other.loops, arm), leg);
      if (area(left) < 13) continue;
      const passage = join([hall.loops, within(other.loops, arm), within(other.loops, leg)]);
      const laundry = { id: P.zones.length, k: bed.k, y: bed.y, h: bed.h, home: h.id, name: 'laundry',
        use: 'small', area: 0, loops: [], wins: [], lit: 0, front: 0, rear: 0 };
      P.zones.push(laundry);
      const trial = { ...P, doors: P.doors.filter(d => d !== gate) };
      let first, second;
      if (!reshape(P, [[other, left], [bed, day], [hall, passage], [laundry, utility]], () => {
        if (!fitsFrame(P, laundry, hall, 0, entry.p[0], end + jamb, width)) return false;
        first = door(trial, other, hall, 'door', width, 820);
        second = door(trial, bed, hall, 'door', width, 820);
        return first && second;
      })) { P.zones.pop(); continue; }
      const wash = { ...entry, id: P.doors.length, a: laundry.id, p: entry.p.slice(), q: entry.q.slice() };
      const frame = (d, axis, from) => {
        const low = d.p[axis] < d.q[axis] ? d.p : d.q;
        const high = low === d.p ? d.q : d.p;
        low[axis] = from; high[axis] = from + width; d.w = width;
      };
      frame(wash, 1, end + jamb);
      frame(inner, 0, start);
      P.doors.push(wash);
      Object.assign(gate, first, { id: gate.id, aisle: true });
      Object.assign(entry, second, { id: entry.id, aisle: true });
      for (const d of P.doors) if (d.b === hall.id && d.kind === 'door' &&
          /^(bath|kitchen|laundry)$/.test(P.zones[d.a].name)) d.aisle = true;
      wet(P, laundry);
      return;
    }
  }
}

// In a small flat the path round an en suite can leave no room
// for a bed. Use part of the living room beyond the bay, with the
// two approaches on the hall wall and a clear path on to the bath.
function bayBedroom(P, bed, home) {
  if (home.beds !== 1 || home.baths !== 1 || bed.area > 7.5 || bed.step || bed.stairway ||
      bed.loops.length !== 1 || bed.loops[0].length !== 6 || !bed.wins.length) return;
  const [x, y, X, Y] = bed.b;
  if (X - x < 2500 || X - x > 3100) return;
  const entry = P.doors.find(d => d.a === bed.id && d.kind === 'door' && d.p[0] === x && d.q[0] === x);
  const hall = P.zones[entry?.b], bath = P.zones[P.doors.find(d => d.b === bed.id && d.kind === 'door')?.a];
  if (!hall || hall.name !== 'hall' || hall.home !== bed.home || hall.public || hall.stairway || hall.step && hall.step.rect[2] > x - 1150 ||
      bath?.name !== 'bath' || bath.home !== bed.home || bath.b[0] !== x || bath.b[3] !== Y ||
      X - bath.b[2] < 1050 || bath.b[1] - y < 1350 || bath.b[1] - y > 1750) return;
  const living = P.zones.find(z => z.home === bed.home && z.name === 'living' && !z.cook && !z.step &&
    !z.stairway && z.b[3] === y && z.wins.length >= 3 && long(P, z, bed) >= X - x - 1);
  if (!living) return;
  const lobby = P.doors.find(d => d.a === living.id && d.b === hall.id && d.kind === 'double' && d.p[0] === x && d.q[0] === x);
  if (!lobby || P.doors.some(d => d !== lobby && (d.a === living.id || d.b === living.id))) return;
  const wall = bath.b[1] - 2480, strip = [x, wall, X, y], left = minus(living.loops, strip);
  if (area(left) < 6 || overlap(living.loops, strip) < size(strip) - .001) return;
  const full = join([bed.loops, within(living.loops, strip)]);
  const open = wall - 1350, doorAt = bath.b[1] - 970;
  if (!reshape(P, [[living, left], [bed, full]], () =>
    fitsFrame(P, living, hall, 0, x, open, 1240) && fitsFrame(P, bed, hall, 0, x, doorAt, 860))) return;
  Object.assign(lobby, { p: [x, open], q: [x, open + 1240], w: 1240, kind: 'wide' });
  Object.assign(entry, { p: [x, doorAt], q: [x, doorAt + 860], w: 860, aisle: true });
  for (const d of P.doors) if (d.b === hall.id && d.kind === 'door' &&
      P.zones[d.a]?.name === 'kitchen' && P.zones[d.a].home === bed.home) d.kind = 'wide';
}

// Express the bounds in the direction of travel, with the hall
// to the left. The same cuts then fit mirrored and rotated plans.
function localAxes(a, side, sign) {
  const b = 1 - a, l = side > 0 ? b : b + 2, r = l === b ? b + 2 : b;
  const start = sign > 0 ? a : a + 2, end = start === a ? a + 2 : a;
  const point = p => [p[b] * side, p[a] * sign];
  const bounds = q => [side * q[l], sign * q[start], side * q[r], sign * q[end]];
  const rect = (u, v, U, V) => {
    const q = [];
    q[l] = u * side; q[r] = U * side; q[start] = v * sign; q[end] = V * sign;
    return q;
  };
  return { bounds, rect, point };
}

// A bedroom can wrap a lift with its only door in the shallow return
// behind the shaft. The two parts then separate when the walls go in.
// Use a compact shaft flush against the shared stair at every stop.
// Keep the full shaft depth and the landing outside its doors.
function liftLanding(P) {
  const lift = P.lift;
  if (!lift || P.kind !== 'homes') return;
  const a = lift.axis === 'x' ? 0 : 1, b = 1 - a, side = lift.side ? 1 : -1;
  const l = side > 0 ? b : b + 2, r = l === b ? b + 2 : b;
  const x = side * lift.rect[l], X = side * lift.rect[r];
  if (X - x < 1950 || lift.rect[a + 2] - lift.rect[a] < 1700) return;
  const stair = P.stairs.find(s => s.owner < 0 && s.rect[l] === lift.rect[l] && side * s.rect[r] >= X &&
    [lift.rect[a] - s.rect[a + 2], s.rect[a] - lift.rect[a + 2]].some(g => g > 0 && g < 480));
  if (!stair) return;
  // Work from the corridor toward the rooms and from the stair toward
  // the lift. Only the bounds change axes. The original loops stay put.
  const sign = stair.rect[a] > lift.rect[a] ? -1 : 1;
  const { bounds, rect, point } = localAxes(a, side, sign);
  const [, z,, Z] = bounds(lift.rect), [, face, back, lo] = bounds(stair.rect);
  // Reserve 1450 mm for the lift front and at least 680 mm for the
  // return. The shaft wall takes another 95 mm from the passage.
  const hi = lo + 1450, take = rect(x, lo, X, z), give = rect(x, hi, X, Z);
  if (Z - hi < 680) return;
  const clear = rect(x, hi, X + 760, hi + 680);
  const passage = rect(x, hi - 760, X + 760, hi + 680);
  const frame = { bounds, rect, point, x, X, Z, face, back, lo };
  const edits = [], rooms = [], fixes = [];
  let pinched = false;
  for (const k of lift.levels) {
    const shaft = P.zones.find(q => q.k === k && q.use === 'lift');
    const room = P.zones.find(q => q.k === k && q.home >= 0 && overlap(q.loops, take) >= size(take) - .001);
    if (!shaft || shaft.h < 2.16 || shaft.rect !== lift.rect || Math.abs(shaft.area - size(lift.rect)) > .001 ||
        !room || room.step || room.stairway || room.public || P.homes[room.home]?.kind !== 'home') return;
    if (!P.zones.some(s => s.k === k && s.use === 'stair' && s.home < 0 &&
        s.rect?.every((v, i) => v === stair.rect[i]))) return;
    const left = join([minus(room.loops, take), within(shaft.loops, give)]);
    const core = join([minus(shaft.loops, give), within(room.loops, take)]);
    const landing = P.zones.some(q => q.k === k && q.public && q.home < 0 && q.h >= 2.16 &&
      /^(hall|corridor|lobby)$/.test(q.use) && contacts(q.loops, core).some(c =>
        c.a[b] === lift.rect[l] && c.b[b] === lift.rect[l] && c.len >= 1290));
    if (!landing || overlap(left, clear) < size(clear) - .001) return;
    if (room.name === 'bed') {
      const list = P.doors.filter(d => d.a === room.id || d.b === room.id), gate = list[0];
      if (list.length !== 1 || gate.a !== room.id || gate.kind !== 'door' || gate.p[a] !== gate.q[a] ||
          P.zones[gate.b]?.name !== 'hall' || P.zones[gate.b].home !== room.home) return;
      const reach = gate.p[a] * sign;
      if (reach <= Z || reach > Z + 1100 || [gate.p, gate.q].some(p => p[b] * side < x || p[b] * side > X)) return;
      const cut = rect(x, Z, X, reach), day = minus(room.loops, cut);
      if (area(day) > 12 && touching(within(room.loops, cut), day) < 480) pinched = true;
      edits.push([room, left]);
    } else {
      if (room.name !== 'kitchen') return;
      const fix = kitchenPassage(P, room, left, frame, P.zones.length + fixes.length);
      if (!fix) return;
      edits.push(...fix.edits);
      fixes.push(fix);
    }
    edits.push([shaft, core]); rooms.push(room);
  }
  if (!pinched) return;
  for (const fix of fixes) P.zones.push(fix.utility);
  if (!reshape(P, edits, () => fixes.every(fix => fix.hang()))) {
    P.zones.length -= fixes.length;
    return;
  }
  // Each of the shaft zones shares the same bounds array.
  Object.assign(lift.rect, rect(x, lo, X, hi));
  for (const room of rooms) {
    P.homes[room.home].area += size(give) - size(take);
    if (room.name === 'bed') room.liftLane = passage;
  }
  for (const fix of fixes) fix.apply();
  // Leave room for the turn at both ends of each long hall, even
  // when the landing is only just wider than the entrance leaf.
  const halls = new Set(P.zones.filter(q => q.name === 'hall' &&
    rooms.some(z => z.home === q.home && z.k === q.k)).map(q => q.id));
  for (const d of P.doors) if (halls.has(d.a) || halls.has(d.b)) d.aisle = true;
}

// A larger flat on the lowest stop can have a hall in two pieces,
// kitchen through a bedroom and the other bed and bath cut off. Join
// both parts around the core, with a laundry at the old blind end.
function kitchenPassage(P, kitchen, left, frame, id) {
  const { bounds, rect, x, X, Z, face, back, lo, point } = frame;
  const { home, k, y, h } = kitchen, own = P.zones.filter(q => q.home === home && q.k === k);
  const hall = own.find(q => q.name === 'hall' && parts(q.loops).length === 2);
  if (!hall || hall.step || hall.stairway || own.some(z => z.name === 'laundry')) return;
  const edges = z => P.doors.filter(d => d.a === z.id || d.b === z.id);
  const list = edges(kitchen), cook = list[0], near = P.zones[cook?.b];
  if (list.length !== 1 || cook.a !== kitchen.id || cook.kind !== 'door' || near?.name !== 'bed' ||
      near.home !== home || near.step || near.stairway || edges(near).length !== 2) return;
  const bed = edges(near).find(d => d.a === near.id && d.b === hall.id && d.kind === 'door');
  const far = own.find(q => q.name === 'bed' && bounds(q.b)[1] === Z);
  if (!bed || !far || far.stairway || far.step || edges(far).length !== 1) return;
  const rear = edges(far)[0];
  if (rear.a !== far.id || rear.b !== hall.id || rear.kind !== 'door') return;
  const arms = parts(hall.loops).map(p => bounds(box(p)));
  const [side, upper,, end] = arms.find(b => b[1] > Z) ?? [];
  const [,, entryEnd] = arms.find(b => b[3] <= lo) ?? [];
  const [, begin,, finish] = bounds(near.b), [,, wall, bottom] = bounds(far.b);
  if (side === undefined || side - x < 1000 || side - x > 1700 || bottom - end < 2150 || bottom - end > 3200 ||
      Math.abs(lo - finish) > 100 || back < X + 400) return;
  // Stop the last leg where the far bedroom opens out to the windows.
  const line = Math.min(...far.loops.flat().map(point).filter(q => q[0] === wall).map(q => q[1]));
  if (line - Z < 900 || upper - line < 2050) return;
  const turn = back + 1040;
  const first = rect(x, begin, turn, finish), middle = rect(x, lo, turn, bounds(kitchen.b)[3]);
  const last = rect(x, Z, X, line), leg = rect(x, line, side, end), tail = rect(x, end, side, bottom);
  const one = minus(near.loops, first), two = minus(minus(minus(far.loops, last), leg), tail);
  const galley = minus(left, middle), wash = within(far.loops, tail);
  if (area(one) < 13 || area(two) < 13 || area(galley) < 9 || area(wash) < size(tail) - .001) return;
  const passage = join([hall.loops, within(near.loops, first), within(left, middle),
    within(far.loops, last), within(far.loops, leg)]);
  const utility = { id, k, y, h, home, name: 'laundry', use: 'small', area: 0, loops: [], wins: [], lit: 0, front: 0, rear: 0 };
  const stillFits = d => {
    const other = P.zones[d.a === hall.id ? d.b : d.a], axis = d.p[0] === d.q[0] ? 0 : 1;
    return other && d.p[axis] === d.q[axis] &&
      fitsFrame(P, hall, other, axis, d.p[axis], Math.min(d.p[1 - axis], d.q[1 - axis]), d.w);
  };
  // A door from the long side keeps the bedroom leaf out of the
  // cross passage opposite the bathroom and next to the laundry.
  const w = Math.max(820, rear.w), edge = rect(side, upper - 120 - w, side, upper - 120);
  const backDoor = { ...rear, p: edge.slice(0, 2), q: edge.slice(2), w };
  let bedroomDoor, arch, washDoor;
  return {
    utility, edits: [[near, one], [far, two], [kitchen, galley], [hall, passage], [utility, wash]],
    hang() {
      const trial = { ...P, doors: P.doors.filter(d => d !== bed && d !== cook && d !== rear) };
      trial.doors.push(backDoor);
      bedroomDoor = door(trial, near, hall, 'door', 860, 820);
      arch = door(trial, kitchen, hall, 'wide', 1280, 940);
      washDoor = door(trial, utility, hall, 'door', 820, 780);
      return bedroomDoor && arch && washDoor && stillFits(backDoor) &&
        edges(hall).every(d => d === bed || d === rear || stillFits(d));
    },
    apply() {
      Object.assign(bed, bedroomDoor, { id: bed.id });
      Object.assign(cook, arch, { id: cook.id });
      P.doors.push({ ...washDoor, id: P.doors.length });
      Object.assign(rear, backDoor);
      wet(P, utility);
      // The broad inside corner of the entrance can hold coats.
      // Keep both arms of the bend and the doors off them clear.
      const stop = Math.min(back, entryEnd - 1000);
      if (entryEnd === undefined || face - begin < 1620 || face - begin > 2400 ||
          stop - x < 1800 || stop - x > 3450 || own.some(z => z.name === 'closet')) return;
      const nook = rect(x, begin + 100, stop, face);
      if (overlap(hall.loops, nook) < size(nook) - .001) return;
      const closet = { id: P.zones.length, k, y, h, home, name: 'closet', use: 'small', area: 0, loops: [], wins: [], lit: 0, front: 0, rear: 0 };
      P.zones.push(closet);
      if (!reshape(P, [[hall, minus(hall.loops, nook)], [closet, within(hall.loops, nook)]],
        () => edges(hall).every(stillFits) && door(P, closet, hall, 'door', 820, 760))) P.zones.pop();
    }
  };
}

// Leave room for cooking, sleeping and washing before fitting furniture.
function compactHomes(P) {
  liftLanding(P);
  for (const flat of P.zones) {
    if (flat.name === 'bed') {
      const h = P.homes[flat.home];
      if (h?.kind === 'home' && h.floors.length === 1) { stairBedroom(P, flat, h); bayBedroom(P, flat, h); }
      continue;
    }
    if (flat.name !== 'bath' && flat.name !== 'wc' && flat.name !== 'kitchen' &&
        (flat.name !== 'studio' || !flat.cook || flat.area > 15)) continue;
    if (flat.step || flat.cellar || flat.stairway) continue;
    if (flat.name === 'wc') turnBasin(P, flat);
    const h = P.homes[flat.home];
    if (h?.kind !== 'home' || h.floors.length !== 1 || h.front) continue;
    if (flat.name === 'bath') {
      bathCorner(P, flat); bedroomPass(P, flat);
      bathAtStair(P, flat); bathOverBath(P, flat);
      continue;
    }
    if (flat.name === 'wc') { powderRoom(P, flat); continue; }
    if (flat.name === 'kitchen') { servingArch(P, flat); continue; }
    const own = P.zones.filter(z => z.home === flat.home);
    if (flat.area >= 8) {
      if (own.length === 3) bayKitchen(P, flat, own);
      continue;
    }
    if (own.length === 3) squareStudio(P, flat, own);
    if (own.length !== 2) continue;
    // Turn the bathroom across the end of a shallow studio and use
    // only the lobby depth in excess of a clear route to the stairs.
    const bath = own.find(z => z.name === 'bath' && !z.step && !z.wins.length);
    if (!bath || bath.b[3] !== flat.b[3] || bath.b[2] - bath.b[0] < 1450 || Math.abs(bath.area - size(bath.b)) > .002) continue;
    const doors = P.doors.filter(d => own.some(q => d.a === q.id || d.b === q.id));
    const entry = doors.find(d => d.kind === 'front' && d.a === flat.id), room = doors.find(d => d.kind === 'door');
    const lobby = P.zones[entry?.b];
    if (doors.length !== 2 || !room || !joined(P, flat, bath) || !lobby?.public || lobby.use !== 'lobby' || lobby.step) continue;
    const [x, , , z] = flat.b, X = bath.b[2], y = lobby.b[3] - 1040;
    if (entry.p[1] !== z || entry.q[1] !== z || y - z < 250 || y - z > 500 || X - x < 4100 ||
        !P.stairs.some(s => s.a === lobby.id && s.foot?.[0] === X && s.foot[1] === z)) continue;
    const strip = [x, z, X, y], wetRoom = [X - 2200, y - 1500, X, y];
    if (overlap(lobby.loops, strip) < size(strip) - .001 || P.doors.some(d => d !== entry &&
        (d.a === lobby.id || d.b === lobby.id) && Math.max(d.p[1], d.q[1]) >= z - 100 &&
        Math.min(d.p[1], d.q[1]) <= y + 100 && Math.max(d.p[0], d.q[0]) > x - 100 &&
        Math.min(d.p[0], d.q[0]) < X + 100)) continue;
    const inside = join([flat.loops, bath.loops, within(lobby.loops, strip)]);
    const begin = Math.round((x + wetRoom[0] - entry.w) / 2);
    if (overlap(inside, wetRoom) < size(wetRoom) - .001 ||
        !reshape(P, [[flat, minus(inside, wetRoom)], [bath, within(inside, wetRoom)],
          [lobby, minus(lobby.loops, strip)]], () => fitsFrame(P, flat, lobby, 1, y, begin, entry.w) &&
            fitsFrame(P, flat, bath, 1, wetRoom[1], X - 110 - LEAF, LEAF))) continue;
    entry.p = [begin, y]; entry.q = [begin + entry.w, y]; entry.aisle = true;
    room.p = [X - 110, wetRoom[1]]; room.q = [X - 110 - LEAF, wetRoom[1]]; room.w = LEAF; room.aisle = true;
    h.area += size(strip);
  }
}

// A tiny studio with its front door inside a common store can have
// more floor in the corridor than beside its window. Open the spare
// end of the hall and square off a blind return in the shared laundry.
function squareStudio(P, flat, own) {
  const hall = own.find(z => z.use === 'hall' && !z.step && !z.stairway);
  const bath = own.find(z => z.name === 'bath' && !z.step);
  if (!hall || !bath || flat.b[0] !== hall.b[2] || flat.b[3] !== hall.b[3] ||
      flat.b[1] !== bath.b[3] || hall.wins.length || flat.area < size(flat.b) - .003) return;
  const front = P.doors.find(d => d.kind === 'front' && d.a === hall.id && P.zones[d.b]?.name === 'store');
  const arch = P.doors.find(d => d.a === flat.id && d.b === hall.id && d.kind === 'door');
  const corridor = P.zones.find(z => z.k === hall.k && z.public && z.use === 'corridor' && !z.step &&
    near(P, z, hall).some(s => s.a[1] === hall.b[1] && s.b[1] === hall.b[1] && s.len >= 1150));
  const wash = P.zones.find(z => z.k === hall.k && z.public && z.name === 'laundry' && !z.step &&
    z.b[0] === flat.b[2] && z.b[3] === flat.b[3] && long(P, z, flat) >= 1900);
  const inner = P.doors.find(d => d.kind === 'door' && d.a === bath.id && d.b === hall.id);
  if (!front || !arch || !inner || !corridor || !wash || !P.zones[front.b].public ||
      !joined(P, corridor, wash) || !joined(P, corridor, P.zones[front.b])) return;
  const [, y, X, Y] = flat.b, end = Math.max(...wash.loops.flat().filter(p => p[1] === Y).map(p => p[0]));
  const gain = [hall.b[0], y, end, Y], back = [X, y, end, Y];
  if (inner.p[0] !== inner.q[0] || inner.q[1] <= inner.p[1] || inner.p[1] !== hall.b[1] + 110) return;
  if (P.doors.some(d => d !== front && d !== arch && d !== inner && d.k === hall.k &&
      (d.a === flat.id || d.b === flat.id || d.a === hall.id || d.b === hall.id ||
       (d.a === wash.id || d.b === wash.id) &&
       Math.min(d.p[0], d.q[0]) <= end + 100 && Math.max(d.p[1], d.q[1]) >= y - 100))) return;
  if (end - X < 500 || end - X > 1200 || wash.area - size(back) < 12 ||
      overlap(wash.loops, back) < size(back) - .001 || y - hall.b[1] < 2000) return;
  const room = join([flat.loops, within(hall.loops, gain), within(wash.loops, back)]);
  const left = minus(hall.loops, gain), start = box(left)[0] + 110;
  if (area(room) < 11 || !reshape(P, [[flat, room], [hall, left], [wash, minus(wash.loops, back)]],
    () => fitsFrame(P, flat, hall, 1, y, start, 940) && fitsFrame(P, hall, corridor, 1, hall.b[1], start, front.w) &&
      fitsFrame(P, bath, hall, 0, inner.p[0], hall.b[1] + 160, LEAF))) return;
  // Keep a casing and space to turn between the two adjacent doors.
  inner.w = LEAF;
  inner.p = [inner.p[0], hall.b[1] + 160]; inner.q = [inner.p[0], inner.p[1] + LEAF]; inner.aisle = true;
  front.b = corridor.id;
  front.p = [start, hall.b[1]]; front.q = [start + front.w, hall.b[1]]; front.aisle = true;
  arch.kind = 'wide'; arch.w = 940; arch.p = [start, y]; arch.q = [start + arch.w, y];
  P.homes[flat.home].area = own.reduce((a, z) => a + z.area, 0);
}

// A studio beside a long blind corridor can have a bed and fridge
// but no space for a stove. Widen the elbow for a galley and give
// the dead end to the desk. The bathroom stays off the entrance hall.
function bayKitchen(P, flat, own) {
  const hall = own.find(z => z.use === 'hall' && !z.step && !z.stairway && !z.wins.length);
  const bath = own.find(z => z.name === 'bath' && !z.step);
  if (!hall || !bath || hall.b[2] - flat.b[2] < 1900 || hall.b[3] - hall.b[1] > 1400) return;
  const doors = P.doors.filter(d => d.a === hall.id || d.b === hall.id);
  const arch = doors.find(d => d.a === flat.id && d.kind === 'door');
  if (!arch || doors.length !== 3 || !joined(P, hall, bath) || !doors.some(d => d.kind === 'front') ||
      P.doors.some(d => d !== arch && (d.a === flat.id || d.b === flat.id))) return;
  const z = arch.p[1], Z = hall.b[3];
  const wall = near(P, hall, flat).find(s => s.a[1] === z && s.b[1] === z && s.len >= 1850);
  if (!wall || Z - z < 980 || Z - z > 1250) return;
  // Fit the fridge beside the opening, with a clear turn past the
  // end of the counter at the study door.
  const x = bath.b[2], end = flat.b[2] + 550, y = z - 750;
  const inner = doors.find(d => d.a === bath.id && d.kind === 'door');
  if (x !== Math.min(wall.a[0], wall.b[0]) || !inner || inner.p[1] !== z || inner.q[1] !== z ||
      end - x < 2550 || end - x > 2850 || hall.b[2] - end < 1900 || Z - hall.b[1] < 1160 ||
      doors.some(d => d !== arch && Math.max(d.p[0], d.q[0]) > x - 300)) return;
  const tail = [x, hall.b[1], hall.b[2], Z], back = [end, hall.b[1], hall.b[2], Z];
  const elbow = [x, y, flat.b[2], z], room = minus(flat.loops, elbow);
  const run = join([within(flat.loops, elbow), minus(within(hall.loops, tail), back)]);
  const office = within(hall.loops, back);
  if (area(room) < 10 || area(run) < 4 || area(office) < 2.4 || Math.abs(area(office) - size(back)) > .01) return;
  const add = name => {
    const q = { id: P.zones.length, home: flat.home, k: flat.k, y: flat.y, h: flat.h,
      name, use: 'small', wins: [], lit: 0, front: 0, rear: 0, loops: [], area: 0 };
    P.zones.push(q);
    return q;
  };
  const kitchen = add('kitchen'), study = add('study'), jamb = bath.b[0] + LEAF / 2;
  const opening = Math.round((z + Z - 900) / 2), desk = Math.round((hall.b[1] + Z - 680) / 2);
  if (!reshape(P, [[flat, room], [hall, minus(hall.loops, tail)], [kitchen, run], [study, office]],
    () => fitsFrame(P, flat, kitchen, 1, y, x + 850, 940) && fitsFrame(P, bath, hall, 1, z, jamb, LEAF) &&
      fitsFrame(P, kitchen, hall, 0, x, opening, 900) && fitsFrame(P, study, kitchen, 0, end, desk, 680))) {
    P.zones.length -= 2;
    return;
  }
  delete flat.cook;
  const wetRooms = P.wets.get(flat.k);
  if (wetRooms?.includes(flat)) wetRooms[wetRooms.indexOf(flat)] = kitchen;
  else wet(P, kitchen);
  arch.b = kitchen.id; arch.kind = 'wide'; arch.w = 940; arch.p = [x + 850, y]; arch.q = [x + 1790, y];
  inner.w = LEAF; inner.p = [jamb, z]; inner.q = [jamb + LEAF, z]; inner.aisle = true;
  P.doors.push({ id: P.doors.length, a: study.id, b: kitchen.id, k: flat.k,
    kind: 'door', p: [end, desk], q: [end, desk + 680], w: 680, aisle: true });
  P.doors.push({ id: P.doors.length, a: kitchen.id, b: hall.id, k: flat.k,
    kind: 'wide', p: [x, opening], q: [x, opening + 900], w: 900 });
}

// In a tiny rectangular galley three openings can leave no wall
// long enough for a sink or stove. Align both through routes on the
// dining side, keeping a clear counter return beside the hall.
function servingArch(P, kitchen) {
  if (kitchen.area > 6 || kitchen.use !== 'small' || kitchen.wins.length || kitchen.step ||
      Math.abs(kitchen.area - size(kitchen.b)) > .002) return;
  const links = P.doors.filter(d => d.a === kitchen.id || d.b === kitchen.id);
  const to = d => P.zones[d.a === kitchen.id ? d.b : d.a];
  const arch = links.find(d => d.kind === 'wide' && to(d)?.name === 'living');
  const pass = links.find(d => d.kind === 'wide' && to(d)?.name === 'dining');
  const entry = links.find(d => d.kind === 'door' && to(d)?.use === 'hall');
  if (!arch || !pass || !entry || links.length !== 3 || arch.w < 1900 || pass.w < 1600 ||
      !joined(P, to(arch), to(pass))) return;
  const [x, y, X, Y] = kitchen.b, hall = to(entry);
  if (pass.p[0] !== x || pass.q[0] !== x || arch.p[1] !== Y || arch.q[1] !== Y ||
      arch.p[0] <= arch.q[0] || entry.p[1] !== y || entry.q[1] !== y ||
      entry.p[0] <= entry.q[0] || X - x < 2450) return;
  const start = x + 110, stop = start + 900, jamb = X - 1000;
  if (!fitsFrame(P, kitchen, hall, 1, y, jamb - entry.w, entry.w) ||
      !fitsFrame(P, kitchen, to(arch), 1, Y, start, 900)) return;
  arch.w = 900; arch.p = [stop, Y]; arch.q = [start, Y];
  entry.p = [jamb, y]; entry.q = [jamb - entry.w, y]; entry.aisle = true;
  // A bedroom directly opposite the front door can swing across the
  // entire inside corner on the way to the kitchen. Leave the turn free.
  const width = hall.b[2] - X;
  if (width < 900 || width > 1200 || !P.doors.some(d => d.kind === 'front' &&
      d.a === hall.id && d.p[0] === hall.b[0] && d.q[0] === hall.b[0] && d.q[1] < hall.b[1] + width)) return;
  const guest = P.doors.find(d => d.b === hall.id && d.kind === 'door' &&
    d.p[0] === hall.b[2] && d.q[0] === hall.b[2] && d.p[1] < d.q[1] &&
    d.q[1] <= hall.b[1] + width && P.zones[d.a].name === 'guest');
  if (guest && P.doors.every(d => d === guest || d.a !== guest.a && d.b !== guest.a) &&
      fitsFrame(P, P.zones[guest.a], hall, 0, hall.b[2], guest.p[1] + width * 2, guest.w)) {
    guest.p[1] += width * 2; guest.q[1] += width * 2; guest.aisle = true;
  }
}

// Two thin arms of an L can add up to a large room without any
// place for a toilet and shower together. Recover a rectangular bay
// beside the hall. Keep the outer walls and the stair opening fixed.
function bathCorner(P, bath) {
  if (bath.loops.length !== 1 || bath.loops[0].length !== 6 || bath.area > .6 * size(bath.b) ||
      P.homes[bath.home].baths !== 1) return;
  const [x, y, X, Y] = bath.b;
  const corners = bath.loops[0].filter(([u, v]) => u > x && u < X && v > y && v < Y);
  if (corners.length !== 1) return;
  const [[u, v]] = corners;
  if (u - x < 720 || u - x > 1300 || X - u < 1650) return;
  const doors = P.doors.filter(d => d.a === bath.id || d.b === bath.id), [d] = doors;
  if (doors.length !== 1 || d.a !== bath.id || d.kind !== 'door') return;
  const hall = P.zones[d.b];
  if (hall?.use !== 'hall' || hall.home !== bath.home || hall.step || hall.stairway) return;
  const own = P.zones.filter(q => q.home === bath.home);
  if (v - y < 1100 && Y - v > 2500 && d.p[0] === x && d.q[0] === x)
    studioBath(P, own, bath, hall, d, u, v);
  if (Y - v < 850 && v - y > 1500 && d.p[1] === y && d.q[1] === y)
    stairBath(P, own, bath, hall, d, u, v);
}

// A studio has room to square off the short end of its bathroom.
// The old narrow leg opens into the entrance hall.
function studioBath(P, own, bath, hall, d, u, v) {
  const [x, y, X, Y] = bath.b;
  const flat = own.find(z => z.name === 'studio' && z.cook && !z.step && !z.cellar);
  if (own.length !== 3 || !flat || bath.wins.length || hall.wins.length ||
      flat.area < 18 || flat.b[3] !== y || X !== flat.b[2] || hall.b[2] !== u || hall.b[1] !== y) return;
  const door = P.doors.find(t => t.a === flat.id && t.b === hall.id && t.p[1] === y && t.q[1] === y);
  if (!door) return;
  const strip = [x, v - 2000, X, y], wing = [x, v, u, Y];
  if (overlap(bath.loops, wing) < size(wing) - .002 || overlap(flat.loops, strip) < size(strip) - .002 ||
      P.doors.some(t => t !== d && (t.a === flat.id || t.b === flat.id) &&
        Math.max(t.p[0], t.q[0]) > x - 60 && Math.max(t.p[1], t.q[1]) > strip[1] - 60)) return;
  const lobby = join([hall.loops, within(bath.loops, wing)]);
  const wet = join([minus(bath.loops, wing), within(flat.loops, strip)]);
  const start = Math.round((x + u - LEAF) / 2);
  if (!reshape(P, [[flat, minus(flat.loops, strip)], [hall, lobby], [bath, wet]],
    () => fitsFrame(P, hall, bath, 1, v, start, LEAF) &&
      fitsFrame(P, hall, flat, 1, y, Math.min(door.p[0], door.q[0]), door.w))) return;
  d.p = [start, v]; d.q = [start + LEAF, v]; d.w = LEAF; d.aisle = true;
}

// A stair eats into a bathroom at the end of a row of bedrooms.
// Share the lost width between the two bedrooms.
function stairBath(P, own, bath, hall, d, u, v) {
  const [x, y, X, Y] = bath.b;
  const beside = edge => own.find(q => q.name === 'bed' && !q.step && !q.cellar &&
    q.b[1] === y && q.b[2] === edge && q.b[3] === Y);
  const next = beside(x), first = next && beside(next.b[0]);
  if (!first || Math.abs(next.area - size(next.b)) > .002 ||
      !P.zones.some(q => q.k === bath.k && q.use === 'stair' && q.b[0] === u && q.b[3] === v && q.b[2] === X)) return;
  const entry = room => P.doors.find(t => t.a === room.id && t.b === hall.id && t.kind === 'door' &&
    t.p[1] === y && t.q[1] === y && t.p[0] > t.q[0]);
  const a = entry(first), b = entry(next);
  const end = u - 1700, middle = Math.round((hall.b[0] + end) / 2);
  if (!a || !b || middle >= next.b[0] || middle - hall.b[0] < 3200 || x - end < 280 || x - end > 1000) return;
  if (P.doors.some(t => t !== a && t !== b &&
      (t.a === first.id || t.b === first.id || t.a === next.id || t.b === next.id))) return;
  // The centre of a window can be inside its old room while the
  // partition crosses an edge of the opening.
  const clear = (z, edge) => z.wins.every(w => w.at[0] + Math.abs(w.n[1]) * w.w * 500 <= edge - 110);
  if (!clear(first, middle) || !clear(next, end)) return;
  const section = [middle, y, next.b[0], Y], strip = [end, y, x, Y];
  const left = minus(first.loops, section);
  const right = join([minus(next.loops, strip), within(first.loops, section)]);
  const wet = join([bath.loops, within(next.loops, strip)]);
  const slots = [[first, a, middle - 110], [next, b, end - 110], [bath, d, u - 120]];
  if (Math.min(area(left), area(right)) < 8 || !reshape(P, [[first, left], [next, right], [bath, wet]],
    () => slots.every(([room, , end]) => fitsFrame(P, room, hall, 1, y, end - LEAF, LEAF)))) return;
  for (const [, door, end] of slots) {
    door.p = [end, y]; door.q = [end - LEAF, y]; door.w = LEAF; door.aisle = true;
  }
}

// A bedroom reached through the only bathroom needs a dry route.
// Keep the bathroom off the hall and give the sleeping room a door
// from the hall itself, or from the common living area.
function bedroomPass(P, bath) {
  if (P.homes[bath.home].baths !== 1) return;
  const exits = P.doors.filter(d => d.a === bath.id || d.b === bath.id);
  if (exits.length === 1) return stackedBath(P, bath, exits[0]);
  if (exits.length !== 2 || exits.some(d => d.kind !== 'door')) return;
  const d = exits.find(d => d.b === bath.id && P.zones[d.a]?.name === 'bed');
  const inner = exits.find(d => d.a === bath.id && P.zones[d.b]?.use === 'hall');
  if (!d || !inner) return;
  const hall = P.zones[inner.b], bed = P.zones[d.a];
  if (bed.home !== bath.home || hall.home !== bath.home || bed.step || bed.cellar || bed.stairway ||
      hall.step || hall.stairway || P.doors.some(t => t !== d && (t.a === bed.id || t.b === bed.id))) return;
  const [x, y, X, Y] = bath.b;
  if (d.p[1] !== Y || d.q[1] !== Y) return;
  const seam = near(P, hall, bed).find(s => s.a[0] === x && s.b[0] === x &&
    Math.min(s.a[1], s.b[1]) === Y && s.len >= 680 && s.len < 950);
  if (seam && !bath.wins.length && inner.p[1] === y && inner.q[1] === y &&
      Math.abs(size(bath.b) - bath.area) < .002) {
    // Shorten the back wall by the depth missing for a full frame.
    const end = Math.max(seam.a[1], seam.b[1]) - LEAF - 220;
    const gain = [x, end, X, Y], left = minus(bath.loops, gain);
    const room = join([bed.loops, within(bath.loops, gain)]);
    // With the second swing gone there is room for a full-width
    // bathroom door, keeping the turn to the basin clear.
    const width = Math.max(inner.w, LEAF), edge = Math.max(inner.p[0], inner.q[0]);
    if (end - y < 1750 || area(left) < 3.8 || !reshape(P, [[bath, left], [bed, room]],
      () => fitsFrame(P, bed, hall, 0, x, end + 110, LEAF) &&
        fitsFrame(P, bath, hall, 1, y, edge - width, width))) return;
    inner.w = width; inner.p = [edge, y]; inner.q = [edge - width, y]; inner.aisle = true;
    d.b = hall.id; d.w = LEAF; d.p = [x, end + 110]; d.q = [x, end + 110 + LEAF]; d.aisle = true;
    return;
  }
  bedroomReturn(P, hall, bath, bed, inner, d);
}

// A common lobby can leave only a narrow return along a window.
// Give this passage to the bedroom. A short return along the kitchen
// wall leaves space for a shower and two full-width doors.
function bedroomReturn(P, hall, bath, bed, inner, d) {
  const [x, y, X, Y] = bath.b;
  const entry = P.doors.find(t => t.a === hall.id && t.kind === 'front');
  const landing = P.zones[entry?.b];
  if (!landing?.public || landing.use !== 'lobby' || X - landing.b[2] < 690 || X - landing.b[2] > 850 ||
      hall.b[2] !== landing.b[0] || inner.p[0] !== x || inner.q[0] !== x || !bath.wins.length) return;
  const living = P.zones.find(z => z.name === 'living' && z.home === bath.home && z.cook &&
    z.b[2] === X && z.b[3] === y && !z.step && !z.cellar);
  if (!living || living.area < 16 || hall.b[1] !== y || x - hall.b[0] < 960) return;
  const arch = P.doors.find(t => t.a === living.id && t.b === hall.id && t.p[1] === y && t.q[1] === y);
  if (!arch || arch.kind !== 'door' || arch.w < 760 || arch.q[0] > x - 80 ||
      P.doors.some(t => t !== arch && (t.a === living.id || t.b === living.id))) return;
  const wall = X - 1000, top = landing.b[1] - 1600, start = wall + 110;
  if (wall - x < 1900 || y - top < 100 || y - top > 620 ||
      living.wins.some(w => w.n[0] < -.999 && w.at[1] + w.w * 500 > top - 80)) return;
  const strip = [wall, y, X, Y], give = [x, top, wall, y];
  const opening = Math.max(inner.p[1], inner.q[1]) - LEAF;
  if (overlap(living.loops, give) < size(give) - .002 || opening < top + 100) return;
  const room = join([bed.loops, within(bath.loops, strip)]);
  const wet = join([minus(bath.loops, strip), within(living.loops, give)]);
  const extend = [hall.b[0], top, x, y];
  const live = minus(living.loops, [hall.b[0], top, wall, y]), wins = bath.wins;
  const passage = join([hall.loops, within(living.loops, extend)]);
  if (area(wet) < 3.2 || area(live) < 15 || wins.some(w => w.n[0] < .999 ||
      w.at[1] - w.w * 500 < y + 80 || w.at[1] + w.w * 500 > Y - 80 ||
      !holds(room, w.at[0] - 180, w.at[1]))) return;
  bath.wins = [];
  if (!reshape(P, [[bath, wet], [bed, room], [living, live], [hall, passage]],
    () => fitsFrame(P, bed, living, 1, y, start, LEAF) &&
      fitsFrame(P, living, hall, 1, top, x - 930, 880) &&
      fitsFrame(P, bath, hall, 0, x, opening, LEAF))) {
    bath.wins = wins;
    return;
  }
  for (const w of wins) { bed.wins.push(w); bed.lit += w.w; bath.lit -= w.w; }
  d.b = living.id; d.w = LEAF; d.p = [start + LEAF, y]; d.q = [start, y]; d.aisle = true;
  inner.w = LEAF; inner.p = [x, opening]; inner.q = [x, opening + LEAF]; inner.aisle = true;
  arch.kind = 'wide'; arch.w = 880; arch.p = [x - 930, top]; arch.q = [x - 50, top];
}

// A basin directly opposite the entrance can leave too little
// space to turn. Give it a return on the end wall and keep the
// full width of the room on the way to the toilet.
function turnBasin(P, wet) {
  const b = wet.b, w = b[2] - b[0], h = b[3] - b[1], axis = w < h ? 0 : 1, along = 1 - axis;
  if (wet.wins.length || Math.min(w, h) >= 875 || Math.max(w, h) < 1950 ||
      Math.abs(wet.area - size(b)) > .002) return;
  const entries = P.doors.filter(d => d.a === wet.id || d.b === wet.id), [d] = entries;
  if (entries.length !== 1 || d.a !== wet.id || d.kind !== 'door' || d.p[axis] !== d.q[axis]) return;
  const hall = P.zones[d.b], wall = d.p[axis], low = b[along], high = b[along + 2];
  if (hall?.name !== 'hall' || hall.public || hall.step || hall.stairway || hall.home !== wet.home) return;
  const start = Math.min(d.p[along], d.q[along]), end = start + d.w;
  if (start - low > 340 && high - end > 340) return;
  const left = start - low < high - end, at = left ? low + 495 : high - 495 - d.w;
  if ((left ? high - at - d.w : at - low) < 760 || !fitsFrame(P, wet, hall, axis, wall, at, d.w)) return;
  if (P.doors.some(t => t !== d && (t.a === hall.id || t.b === hall.id) &&
      Math.max(t.p[axis], t.q[axis]) >= wall - 80 && Math.min(t.p[axis], t.q[axis]) <= wall + 80 &&
      Math.max(t.p[along], t.q[along]) >= at - 80 && Math.min(t.p[along], t.q[along]) <= at + d.w + 80)) return;
  const shift = v => v.map((q, i) => i === along ? q + at - start : q);
  d.p = shift(d.p); d.q = shift(d.q);
  wet.basinNormal = [0, 0];
  wet.basinNormal[along] = left ? 1 : -1;
}

// In a shallow bay the room needs depth behind the windows for both
// the toilet and basin. Use the blank corner of a wide entrance hall,
// keeping all the windows intact and a clear turn around the corner.
function powderRoom(P, bay) {
  const [x, y, X, Y] = bay.b;
  if (bay.wins.length < 3 || Y - y > 1060 || Y - y < 840 || X - x < 2500 || bay.area > 3) return;
  const links = P.doors.filter(q => q.a === bay.id || q.b === bay.id), [d] = links;
  if (links.length !== 1 || d.kind !== 'door' || d.a !== bay.id || d.p[1] !== Y || d.q[1] !== Y) return;
  const hall = P.zones[d.b];
  if (hall?.use !== 'hall' || hall.home !== bay.home || hall.step || hall.stairway) return;
  const side = hall.wins.filter(w => w.n[1] < -.999 && w.at[0] < x && w.at[1] < Y)
    .sort((a, b) => b.at[0] - a.at[0])[0];
  if (!side || Y - side.at[1] < 100 || Y - side.at[1] > 300) return;
  const left = Math.round(side.at[0] + side.w * 500 + 110), end = left + 1500, top = y + 1480;
  if (x - left < 100 || x - left > 500 || left - hall.b[0] < 900 || top - Y < 450) return;
  // Keep a 1.05 m landing and at least 82 cm diagonally round the turn.
  const clear = [[left, side.at[1], x, Y], [left, Y, end + 700, top + 1050], [end + 700, Y, end + 1500, top + 440]];
  if (clear.some(r => overlap(hall.loops, r) < size(r) - .002)) return;
  if (P.doors.some(t => t !== d && (t.a === hall.id || t.b === hall.id) &&
      Math.max(t.p[0], t.q[0]) >= left - 80 && Math.min(t.p[0], t.q[0]) <= end + 80 &&
      Math.max(t.p[1], t.q[1]) >= side.at[1] - 80 && Math.min(t.p[1], t.q[1]) <= top + 80)) return;
  const gain = [left, side.at[1], end, top], wet = join([bay.loops, within(hall.loops, gain)]);
  const start = Math.round((left + end - LEAF) / 2), lobby = minus(hall.loops, gain);
  if (!reshape(P, [[hall, lobby], [bay, wet]], () => fitsFrame(P, bay, hall, 1, top, start, LEAF))) return;
  d.w = LEAF; d.p = [start, top]; d.q = [start + LEAF, top]; d.aisle = true;
}

// A solitary bathroom sometimes opens only into a bedroom. If the
// same stack on the next floor has a hall door, use that footprint
// and give the old bathroom corner back to the living room.
function stackedBath(P, bath, d) {
  const h = P.homes[bath.home];
  if (h.beds < 2 || bath.wins.length || bath.area < 3 || bath.area > 5) return;
  if (d.a !== bath.id || d.kind !== 'door') return;
  const bed = P.zones[d.b];
  if (bed?.name !== 'bed' || bed.home !== bath.home || bed.step || bed.stairway ||
      bed.area < 18 || bed.wins.length) return;
  const links = P.doors.filter(t => t.a === bed.id || t.b === bed.id);
  if (links.length !== 2) return;
  const gate = links.find(t => t.a === bed.id && P.zones[t.b]?.use === 'hall');
  const hall = P.zones[gate?.b];
  if (!hall || hall.home !== bath.home || hall.step || hall.stairway || gate.p[1] !== gate.q[1]) return;
  const living = P.zones.find(z => z.home === bath.home && z.name === 'living' && !z.cook &&
    !z.step && z.area > 16 && joined(P, z, hall) && long(P, bath, z) > 1200);
  if (!living) return;
  const frame = P.doors.find(t => {
    if (t.kind !== 'door' || Math.abs(t.k - bath.k) !== 1 || t.w < 680) return false;
    const z = P.zones[t.a], next = P.zones[t.b];
    return z?.name === 'bath' && next?.use === 'hall' && z.home === next.home &&
      t.p[1] === z.b[1] && t.q[1] === z.b[1] && Math.abs(bath.area - z.area) < .002 &&
      Math.abs(size(z.b) - z.area) < .002 && overlap(bed.loops, z.b) > z.area - .002;
  });
  if (!frame) return;
  const strip = P.zones[frame.a].b, wet = within(bed.loops, strip);
  const left = minus(bed.loops, strip), live = join([living.loops, bath.loops]);
  const clear = (z, t) => fitsFrame(P, z, hall, 1, t.p[1], Math.min(t.p[0], t.q[0]), t.w);
  if (area(left) < 14 || !reshape(P, [[bed, left], [bath, wet], [living, live]],
    () => clear(bath, frame) && clear(bed, gate))) return;
  d.b = hall.id; d.p = frame.p.slice(); d.q = frame.q.slice(); d.w = frame.w; d.aisle = true;
}

function reach(P) {
  const to = new Map(P.zones.map(z => [z.id, []])), add = (a, b) => { to.get(a)?.push(b); to.get(b)?.push(a); };
  for (const s of P.stairs) { const p = s.path, a = p[0], a2 = p[1], b = p.at(-1), b2 = p.at(-2), f = (u, v) => { const l = Math.hypot(u[0] - v[0], u[2] - v[2]) || 1; for (const g of [260, 120, 500]) { const z = zoneAt(P, u === a ? s.from : s.to, u[0] + (u[0] - v[0]) / l * g, u[2] + (u[2] - v[2]) / l * g); if (z) return z; } return null; }; s.a = f(a, a2)?.id ?? -1; s.b = f(b, b2)?.id ?? -1; if (s.a >= 0 && s.b >= 0) add(s.a, s.b); else P.lack.push('stair ' + s.id + ' ends in a wall'); }
  for (const d of P.doors) if (d.b >= 0) add(d.a, d.b);
  const seen = new Set(), go = list => { const s = list.slice(); for (const i of list) seen.add(i); while (s.length) for (const j of to.get(s.pop())) if (!seen.has(j)) { seen.add(j); s.push(j); } }; go(P.doors.filter(d => d.b < 0).map(d => d.a)); const live = P.zones.filter(z => !/well|stair|lift|loft|void/.test(z.use));
  const grow = low => { for (let round = 0; round < 400; round++) { const lost = live.filter(z => !seen.has(z.id)); if (!lost.length) break; let best = null; for (const z of lost) for (const q of live) if (q.k === z.k && seen.has(q.id)) { const c = long(P, z, q); if (c < low) continue; const s = c / 3000 + (q.home === z.home ? 2 : z.home < 0 || q.home < 0 ? 0.8 : -3) + (q.use === 'hall' || q.public ? 1.5 : /bath|wc|closet/.test(q.name) ? -2 : 0) + (z.use === 'hall' ? 0.6 : 0); if (!best || s > best.s) best = { s, z, q }; } if (!best) break; const d = door(P, best.z, best.q, best.z.home !== best.q.home ? 'front' : 'door', null, low < 700 ? 430 : 600); if (!d) { P.near.delete(Math.min(best.z.id, best.q.id) * 65536 + Math.max(best.z.id, best.q.id)); continue; } d.extra = true; add(d.a, d.b); go([best.z.id]); } }; grow(700); grow(500);
  // What still cannot be reached gets a door of its own: to the garden or the lane if the ground is near, else onto a rear stair with a landing on every floor, as they stand behind so many houses of the city (porch).
  const party = (x, z) => P.S.kinds.some(e => { if (e.k !== 'p') return false; const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) || 1, u = ((x - e.a[0]) * (e.b[0] - e.a[0]) + (z - e.a[1]) * (e.b[1] - e.a[1])) / L, d = Math.abs((x - e.a[0]) * (e.b[1] - e.a[1]) - (z - e.a[1]) * (e.b[0] - e.a[0])) / L; return u > 0 && u < L && d < 420; }), isle = z => { const s = [z.id], got = new Set(s); while (s.length) for (const j of to.get(s.pop())) if (!got.has(j)) { got.add(j); s.push(j); } return [...got].reduce((a, i) => a + P.zones[i].area, 0); };
  const back = far => { for (const k of [...new Set(live.map(z => z.k))]) for (let turn = 0; turn < 12; turn++) {
    const lost = live.filter(z => z.k === k && !seen.has(z.id) && (!far || isle(z) > 7)); if (!lost.length) break; const l = P.at.get(k); let best = null;
    for (const z of lost) l.edges.forEach((e, i) => { if (e.L < 1100) return; for (const q of [0.5, 0.25, 0.75, 0.1, 0.9]) { const u = Math.max(540, Math.min(e.L - 540, e.L * q)), mid = [e.a[0] + e.t[0] * u, e.a[1] + e.t[1] * u]; if (!holds(z.loops, mid[0] - e.t[1] * 200, mid[1] + e.t[0] * 200)) continue; const dy = Math.abs(P.S.ground(mid[0], mid[1]) - l.y); if (dy >= 1.6 && (!far || party(mid[0], mid[1]))) continue; const s = Math.min(dy, 1.6) + (/hall/.test(z.use) ? 0 : /bath|wc|closet/.test(z.name) ? 3 : z.name === 'kitchen' ? 0.4 : z.name === 'bed' ? 1.1 : 0.6) + (z.public ? 0 : 0.2) + (l.wins.some(w => w.edge === i && w.s0 < u + 470 && w.s1 > u - 470) ? 0.5 : 0) + (-e.t[0] > 0.7 || !far ? 0 : e.t[0] > 0.7 ? 2 : 0.3); if (!best || s < best.s - 1e-6) best = { s, z, e, mid, dy }; } });
    if (!best) break; const { z, e, mid, dy } = best; P.doors.push({ id: P.doors.length, k, a: z.id, b: -1, kind: 'street', garden: true, assumed: true, ...(dy >= 1.6 ? { porch: true } : {}), w: 850, p: [mid[0] - e.t[0] * 425, mid[1] - e.t[1] * 425].map(Math.round), q: [mid[0] + e.t[0] * 425, mid[1] + e.t[1] * 425].map(Math.round) }); go([z.id]);
    for (let i = 0; i < 20; i++) { const rest = live.filter(q => q.k === k && !seen.has(q.id)); let b2 = null; for (const q of rest) for (const o of live) if (o.k === k && seen.has(o.id) && long(P, q, o) > 700 && (!b2 || long(P, q, o) > b2.c)) b2 = { c: long(P, q, o), q, o }; if (!b2) break; const d = door(P, b2.q, b2.o, 'door', null, 600); if (!d) break; add(d.a, d.b); go([b2.q.id]); } grow(700); grow(500); } }, garden = () => { back(false); if (live.some(z => !seen.has(z.id))) back(true); }; if (live.some(z => !seen.has(z.id))) garden();
  if (P.lift && live.some(z => !seen.has(z.id) && z.home >= 0 && z.k >= P.ent.k)) { P.notes.push('no room for the lift'); P.lift = null; for (const z of P.zones) if (z.use === 'lift') { z.use = z.name = 'lobby'; z.public = z.exLift = true; live.push(z); } grow(700); grow(500); if (live.some(z => !seen.has(z.id))) garden(); } // a lift that shuts in a landing is left out
  for (const z of live) if (!seen.has(z.id) && (z.exLift || z.area < 2.2 && z.home < 0 || z.area < 4.5 && !z.lit && /closet|store|nook|laundry|pantry|wc/.test(z.name) || z.k < P.ent.k && !z.lit)) z.name = z.use = 'void'; // a shaft, a blind corner or the space under a house on the slope: nobody enters
  for (const z of live) if (!seen.has(z.id) && z.use !== 'void') { z.cutOff = true; P.lack.push('no way to ' + z.name + ' ' + z.id); } void spans;
}
