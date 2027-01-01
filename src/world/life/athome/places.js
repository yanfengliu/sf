// The places a house has for its people, made from its plan (../../interiors/inside.js, layout): every chair, every seat of a sofa, the halves of a bed, the floor before the stove, the sink, a window, a wardrobe, and free floor to stand or sit on.
//   const { homes, rooms, list } = placesOf(L)            L: what layout() answers
//   homes   [{ id, kind, floors, sleeps, area, front }]   the plan's homes, front: windows to the street; kind: 'home', or 'guest' for a room of a hotel
//   rooms   Map id → { id, home, name, k, y, h, tv, dim }         tv: there is a television
//   list    [{ id, home, room, kind, x, y, z, heading, up, take, on, … }]    x, z: the middle of the hips (lying: of the mattress), y: the floor; up: height of the seat or mattress above it, 0 for whoever stands or sits on the ground.
//           take: numbers of what the place needs for itself; two places that share one cannot be used at the same time (somebody lying on the sofa takes all its seats); also: more of them, taken by each of the two in a bed: the seats of the sofa it is made of. heading: as the crowd counts it (../../assets/folk/crowd.js).
//           top: height of the table or work top before them, edge: how far ahead of the hips it begins, back: how far behind them the chair's back is, look: what they look at [left, height, ahead] (sizes()). ends: how far the table goes on beside whoever leans over it, to the side away from who sits there, less than nothing if it ends before; p: the same place in millimetres of the plan, foot: free floor beside it,
//           where a way there ends. table: the same number for all who sit at one table. win: the window looked out of. spread: one can fold the washing on it. side: whoever leans over from here has the other one on their left (1) or right (-1), whoever lies on a sofa the room. screen: where they see the television, as in look; arm: how high the arms of the sofa stand above its seat. shy: places too close to be used at the same time.
//   roomAt(x, y, z)  → the room a place of the world lies in, or null; floorOf(room): height of its floor in the world
//   sizes(clip, place) → the sizes the pose needs, `on` of ../../assets/folk/poses.js
// Kinds: chair (at a table), beside (standing next to a chair at a table, for whoever leans over somebody who sits there), desk, sofa, arm, windowseat, tvsofa, tvarm (the same, facing the television), sofabed (lying on the sofa), bed, edge (sitting on the side of a bed), bedside, stove, brew (where coffee is made by hand), counter, sink, basin, tub, washer, bench, piano, closet, view (at a window), plant, play, open, floor, tvfloor, spot, pallet (a bed on the floor).
// Pure, no three.js. Sizes of the furniture are those of ../../interiors/pieces.js.
import { holds } from '../../interiors/shape.js';
import { toWorld } from '../../interiors/inside.js'; import { chanceOf, netBehind } from '../../interiors/looks.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1], side = n => [n[1], -n[0]], go = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
export const HARD = p => !p.flat && p.h > 60 && (p.y ?? 0) < 1500 && !/^(curtain|picture|plate|detector|uppers|clock|hooks|extinguisher|duct|vent|exit|sign)$/.test(p.kind) && !(p.kind === 'lamp' && (p.y ?? 0) > 1200); // what stands in the way of somebody on the floor
const SOFT = { modern: .12, midcentury: .07 }, ARMS = { modern: .13, midcentury: .15, classic: .23 }; // width of a sofa's arm by its style, and how high it stands above the seat, metres
const LIVED = /^(home|guest)$/; // people also live in the rooms of the old hotels
const LIVING = /living|family|studio|dining|kitchen|study|nook|sun/;

// How far a point is from the nearest wall or piece of furniture of its room, in millimetres; negative inside one. skip: pieces that do not count.
export function gap(room, p, skip = null) {
  if (!holds(room.loops, p[0], p[1])) return -1; let d = 1e9;
  for (const l of room.loops) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[j], b = l[i], x = b[0] - a[0], z = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1))); d = Math.min(d, Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - z * t)); }
  for (const q of room.hard) { if (skip?.includes(q)) continue; const e = away(q, p); if (e < d) d = e; } return d;
}
// How far a point is from the outline of a piece; negative inside it.
export function away(q, p) { const v = [p[0] - q.at[0], p[1] - q.at[1]], a = Math.abs(dot(v, q.n)) - q.d / 2, b = Math.abs(dot(v, side(q.n))) - q.w / 2; return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b); }

// Which size of the pose is the height of the work before somebody.
const TOP = { cook: 'stove', chop: 'counter', pour: 'counter', tea: 'counter', serve: 'counter', dishes: 'sink', sink: 'sink', teeth: 'sink' }, SEATED = new Set(['chair', 'desk', 'sofa', 'arm', 'windowseat', 'tvsofa', 'tvarm', 'edge', 'piano', 'stool']);
// What lies on a table or stands on a range that somebody has furnished by hand (lay, pots in ../../interiors/byhand.js): nobody brings that along once more. The exercise book a child writes in is its own, wherever others lie.
const READY = { cards: 'cards', fold: 'linen' };
export function sizes(clip, q) {
  const on = {}, by = q.by ?? q.piece; if (READY[clip] && by?.lay === READY[clip] || by?.pots && clip === 'cook') on.laid = true; if (q.top) { on[TOP[clip] ?? 'table'] = q.top; on.reach = Math.round((q.edge + (q.up || q.kind === 'beside' ? .18 : .17)) * 100) / 100; } if (SEATED.has(q.kind)) { on.back = q.back; if (q.kind === 'edge') on.wide = 1.2; if (q.look && /watch|nod|rest/.test(clip)) on.look = q.look; } if (clip === 'fold' && q.spread === 'deep') on.deep = true; if (clip === 'over' && q.side) Object.assign(on, { side: q.side, ends: q.ends }); if (clip === 'sofa' && q.arm) Object.assign(on, { side: q.side, arm: q.arm, tv: false }); if (q.long) { on.long = q.long; on.wide = q.wide; } return on;
}

// Is there room on top of a piece to fold the washing: a metre beside each other for heap, cloth and pile, or sixty centimetres square, where heap and pile lie behind the cloth (../../assets/folk/act/linen.js)? Not on a wardrobe, not on a bed.
// How well somebody who stands at a window can look out, and can be seen: 1 a bare pane or a blind that ends above their eyes, .3 through a net or slats, 0 not at all. The shares of the curtains are those of light() in ../../interiors/cell.js.
const clear = ({ win: { cover = 0, seed = 0 }, sill, head }) => { const c = chanceOf(seed, 1); return cover === 2 && !netBehind(seed) ? .72 - .42 * c : cover === 3 ? +(head - (head - sill) * (.18 + .72 * c) > 1720) : cover === 0 ? 1 : cover < 5 ? .3 : 0; };
const spread = p => (p.h < 650 || p.h > 1100 ? undefined : p.w >= 1000 && p.d >= 400 ? 'wide' : p.w >= 600 && p.d >= 600 ? 'deep' : undefined);

export function placesOf(L) {
  const { P, W, F } = L, r = P.r, S = P.S, list = [], rooms = new Map(); let taken = 0;
  const world = (p, y) => { const [u, v] = S.house(p[0], p[1]); return toWorld(r, [u, y, v]); }, turn = (p, n) => { const a = world(p, 0), b = world(go(p, n, 1000), 0); return Math.atan2(a[0] - b[0], a[2] - b[2]); };
  for (const z of P.zones) { const w = W.get(z.id), h = P.homes[z.home]; if (!LIVED.test(h?.kind) || !w?.segs.length || /stair|well|lift|void/.test(z.use)) continue; const all = F.pieces.filter(p => p.room === z.id); rooms.set(z.id, { id: z.id, home: z.home, name: z.name, k: z.k, y: z.y, h: z.h, w, loops: w.loops, all, hard: all.filter(HARD), tv: all.find(p => p.kind === 'tvstand') ?? all.find(p => p.kind === 'fireplace' && p.tv) ?? null, doors: w.segs.flatMap(s => s.doors.map(d => go(s.a, s.t, (d.s0 + d.s1) / 2))), uses: F.uses.filter(u => u.room === z.id) }); }

  for (const room of rooms.values()) {
    // up and everything in on: metres; at: millimetres of the plan; n: where they look
    const add = (kind, at, n, { up = 0, take = [taken++], foot = null, ...more } = {}) => { const [x, y, z] = world(at, room.y), q = { id: list.length, home: room.home, room: room.id, kind, x, y, z, heading: turn(at, n), up, take, p: at, n, foot: foot ?? at, ...more }; list.push(q); return q; };
    const left = (at, n, q) => { const a = world(at, 0), b = world(q, 0), h = turn(at, n); return (b[2] - a[2]) * Math.sin(h) - (b[0] - a[0]) * Math.cos(h); }; // how far to the left of somebody at `at` who looks along n a point of the plan lies, in metres
    const free = (p, skip) => gap(room, p, skip), tv = room.tv, see = (at, n) => { if (!tv) return null; const v = [tv.at[0] - at[0], tv.at[1] - at[1]], l = Math.hypot(...v), ahead = dot(v, n); if (l < 900 || l > 6500 || ahead < l * .55 || dot(n, tv.n) > .2) return null; return [left(at, n, tv.at), tv.kind === 'fireplace' ? 1.55 : .88, ahead / 1000]; };
    const near = (kind, at, reach = 1e9) => { let b = null, d = reach; for (const p of room.all) if (kind.test(p.kind)) { const e = away(p, at); if (e < d) { d = e; b = p; } } return b; };
    // free floor before a seat, for whoever comes and goes
    const step = (at, n, skip) => { for (const d of [650, 550, 750, 450]) for (const e of [0, 350, -350, 600, -600]) { const p = go(go(at, n, d), side(n), e); if (free(p, skip) > 150) return p; } return at; };

    const seats = new Map(), seatsOf = p => seats.get(p) ?? (seats.set(p, []), seats.get(p)); // of a sofa. The bed it turns into needs them as well
    for (const u of room.uses) {
      const piece = u.piece ? room.all.filter(p => p.kind === u.piece).sort((a, b) => Math.hypot(a.at[0] - u.at[0], a.at[1] - u.at[1]) - Math.hypot(b.at[0] - u.at[0], b.at[1] - u.at[1]))[0] : null, n = u.n;
      if (u.piece === 'chair') { // hips a little behind the middle of the chair, the back right behind them
        const desk = u.what === 'desk', T = near(desk ? /^desk$/ : /^table$/, u.at, 900), hip = go(u.at, n, -20); let edge = .15; if (T) { let d = 0; while (d < 600 && away(T, go(hip, n, d)) > 0) d += 10; edge = Math.max(.1, d / 1000); } const seat = desk ? .52 : .47;
        add(desk ? 'desk' : 'chair', hip, n, { up: seat, table: desk ? null : u.table ?? null, piece, by: T, foot: step(u.at, [-n[0], -n[1]], [piece]), look: see(hip, n), top: T ? T.h / 1000 : .75, edge, back: desk ? .19 : .17 });
        if (T) for (const e of [1, -1]) { const at = go(hip, side(n), e * 470), l = desk ? 1e9 : Math.min(...room.uses.filter(o => o !== u && o.piece === 'chair').map(o => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]))); if (free(at, [piece]) < 130 || l < 330 || away(T, go(at, n, 700)) > 170) continue; let ends = -470; while (ends < 700 && away(T, go(go(at, n, edge * 1000 + 50), side(n), e * ends)) <= 0) ends += 10; add('beside', at, n, { piece, by: T, table: desk ? null : u.table ?? null, foot: at, top: T.h / 1000, edge, side: Math.sign(left(at, n, hip)), ends: ends / 1000 }); }
      } else if (u.piece === 'sofa' && u.kind === 'sit') { // seats side by side between the arms
        const arm = SOFT[P.tastes[room.home]?.style] ?? .2, m = u.places, w = piece.w / 1000 - 2 * arm, old = P.tastes[room.home]?.style === 'midcentury', takes = seatsOf(piece); for (let i = 0; i < m; i++) takes.push(taken++); for (let i = 0; i < m; i++) { const at = go(go(piece.at, side(n), ((i + .5) / m - .5) * w * 1000), n, old ? 50 : 170), look = see(at, n); add(look ? 'tvsofa' : 'sofa', at, n, { up: .45, take: [takes[i]], piece, foot: step(at, n, [piece]), look, back: old ? .26 : .23 }); }
        if (piece.w > 1700) { // with the feet towards the television, if one sees it from there
          const v = tv ? [tv.at[0] - piece.at[0], tv.at[1] - piece.at[1]] : null, l = v ? Math.hypot(...v) : 0, sees = l > 900 && l < 6500 && dot(v, n) > l * .5 && dot(v, tv.n) < -l * .3, d = side(sees && dot(v, side(n)) < 0 ? [-n[0], -n[1]] : n);
          add('sofabed', piece.at, d, { up: .45, take: takes, piece, foot: step(piece.at, n, [piece]), long: w, wide: .6, side: Math.sign(left(piece.at, d, go(piece.at, n, 1000))), arm: ARMS[P.tastes[room.home]?.style] ?? .18, screen: sees ? [left(piece.at, d, tv.at), tv.kind === 'fireplace' ? 1.55 : .88, dot(v, d) / 1000] : null });
        }
      } else if (piece?.cat) continue; // the cat's own chair
      else if (u.piece === 'armchair') { const at = go(u.at, n, 140), look = see(at, n); add(look ? 'tvarm' : 'arm', at, n, { up: .45, piece, foot: step(at, n, [piece]), look, back: .24 }); }
      else if (u.piece === 'windowseat') { const m = (piece?.w ?? 800) > 1150 ? 2 : 1, w = piece?.w ?? 800; for (let i = 0; i < m; i++) { const at = go(go(u.at, side(n), ((i + .5) / m - .5) * w), n, 20); add('windowseat', at, n, { up: .48, piece, foot: step(at, n, [piece]), back: .24 }); } }
      else if (u.kind === 'sleep') { const two = u.places > 1, wide = (piece?.w ?? 900) / 1000, high = u.piece === 'sofa' ? .45 : /modern|student/.test(P.tastes[room.home]?.style) ? .47 : .55, a = taken++, b = taken++, lie = u.lie ?? u.at, long = u.piece === 'sofa' ? piece.w / 1000 - .3 : 2; const s = side(n), foot = [[1, 1], [-1, 1], [1, 0], [-1, 0], [0, 2]].map(([e, f]) => f === 2 ? go(lie, n, 1350) : go(go(lie, s, e * (wide * 500 + 300)), n, f * 300)).find(p => free(p, [piece]) > 120) ?? lie;
        add('bed', lie, u.piece === 'sofa' ? side(n) : n, { up: high, take: [a, b], also: u.piece === 'sofa' && piece ? seatsOf(piece) : undefined, piece, places: two ? 2 : 1, wide, foot, folds: u.piece === 'sofa' || undefined, shut: u.piece === 'wallbed' || undefined, long });
        if (u.piece === 'bed') for (const e of [1, -1]) { const at = go(go(lie, s, e * (wide * 500 - 220)), n, 150), out = go(go(lie, s, e * (wide * 500 + 330)), n, 150); if (free(out, [piece]) < 150) continue; add('edge', at, [s[0] * e, s[1] * e], { up: high, take: [two ? e > 0 ? a : b : a], piece, foot: out, bed: list.findLast(q => q.kind === 'bed').id, back: 0 }); add('bedside', out, [-s[0] * e, -s[1] * e], { piece, bed: list.findLast(q => q.kind === 'bed').id }); }
      } else if (u.kind === 'move' || u.kind === 'play') { const m = u.places > 1 ? 2 : 1, d = [[0, 1], [1, 0], [0, -1], [-1, 0]].sort((a, b) => free(go(u.at, b, 900), null) - free(go(u.at, a, 900), null))[0]; if (free(u.at) < 500) continue; if (m === 1) add('open', u.at, d, { size: u.size / 1000 }); else for (const e of [1, -1]) add('play', go(u.at, side(d), e * u.size * .27), [-side(d)[0] * e, -side(d)[1] * e], { size: u.size / 1000, with: u.at }); }
      else if (u.kind === 'cook' && (u.what === 'coffee' || u.what === 'tea')) add('brew', u.at, n, { piece, foot: go(u.at, n, -350), top: piece ? piece.h / 1000 : .91, edge: .25, tea: u.what === 'tea' || undefined }); // coffee by hand or a pot of tea: kettle, filter and jug or pot stand in the room, each where the hands expect it (../../interiors/coffee.js)
      else if (u.kind === 'cook' || u.kind === 'wash') { // a step before the piece: how far the hips are from its front edge is what the pose wants
        if (!piece) continue; const hidden = /^(tub|shower)$/.test(u.piece), kind = u.kind === 'cook' ? 'stove' : hidden ? 'tub' : u.piece === 'toilet' ? null : /basin|vanity/.test(u.piece) ? 'basin' : /washer|dryer/.test(u.piece) ? 'washer' : 'sink'; if (!kind) continue; const far = { stove: .25, sink: .21, basin: .23, washer: .21, tub: .35 }[kind], q = piece.n, across = Math.max(-piece.w / 2 + 150, Math.min(piece.w / 2 - 150, dot([u.at[0] - piece.at[0], u.at[1] - piece.at[1]], side(q)))), at = go(go(piece.at, side(q), u.piece === 'kitchenette' ? (kind === 'stove' ? .25 : -.25) * piece.w : across), q, piece.d / 2 + far * 1000), h = piece.h > 1200 ? .9 : piece.h / 1000;
        add(kind, at, [-q[0], -q[1]], { piece, foot: u.at, top: h, edge: far, spread: kind === 'washer' ? spread(piece) : undefined });
      } else if (u.piece === 'bench') { const q = piece?.n ?? [-n[0], -n[1]]; add('bench', piece ? go(piece.at, q, piece.d / 2 + 230) : u.at, [-q[0], -q[1]], { piece, foot: u.at, top: .9, edge: .23 }); }
    }
    // What the plan has no word for: work tops, wardrobes and shelves, a piano, plants, windows.
    const stand = (kind, p, far, more = {}) => { const at = go(p.at, p.n, p.d / 2 + far); if (free(at, [p]) < 170) return; add(kind, at, [-p.n[0], -p.n[1]], { piece: p, foot: go(at, p.n, 60), ...more }); };
    for (const p of room.all) {
      if (p.kind === 'counter' && p.w >= 420 && !p.blind) stand('counter', p, 190, { top: .91, edge: .19, spread: spread(p) }); else if (/^(wardrobe|dresser|bookcase|shelf|sideboard|cabinet)$/.test(p.kind)) stand('closet', p, 330, { top: Math.min(1.1, p.h / 1000), edge: .33, spread: spread(p) });
      else if (p.kind === 'piano') { const at = go(p.at, p.n, p.d / 2 + 300); if (free(at, [p]) > 60) add('piano', at, [-p.n[0], -p.n[1]], { up: .48, piece: p, foot: go(at, p.n, 450), top: .72, edge: .3, back: 0 }); }
      else if (p.kind === 'plant') { const d = [[0, 1], [1, 0], [0, -1], [-1, 0]].map(v => [free(go(p.at, v, 620), null), v]).sort((a, b) => b[0] - a[0])[0]; if (d[0] > 200) add('plant', go(p.at, d[1], 620), [-d[1][0], -d[1][1]], { piece: p }); }
    }
    for (const s of room.w.segs) for (const w of s.wins) { if (w.win.i === undefined || w.head < 1500 || w.sill > 1450 || w.s1 - w.s0 < 380) continue; const m = go(s.a, s.t, (w.s0 + w.s1) / 2); for (const d of [520, 620, 420, 760, 900]) { const at = go(m, s.n, d); if (free(at) < 200) continue; add('view', at, [-s.n[0], -s.n[1]], { win: w.win.i, clear: clear(w), front: s.n[1] > .5 }); break; } }
    // Free floor, the roomiest first, a good step apart and clear of the doors: to sit on (half a metre all round) or to stand.
    const b = room.loops.flat().reduce((q, v) => [Math.min(q[0], v[0]), Math.min(q[1], v[1]), Math.max(q[2], v[0]), Math.max(q[3], v[1])], [1e9, 1e9, -1e9, -1e9]), seen = [], mid = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (/closet|store|garage/.test(room.name)) continue;
    for (let x = b[0] + 150; x < b[2]; x += 220) for (let z = b[1] + 150; z < b[3]; z += 220) { const p = [x, z], c = free(p); if (c > 230) seen.push([Math.min(c, 700) - 200 * Math.max(0, 1 - Math.min(...room.doors.map(d => Math.hypot(d[0] - x, d[1] - z)), 1e9) / 800), p, c]); } seen.sort((p, q) => q[0] - p[0]);
    const kept = []; for (const [, p, c] of seen) { if (kept.length >= (LIVING.test(room.name) ? 8 : /bed|guest/.test(room.name) ? 5 : 2)) break; if (kept.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 800)) continue; kept.push(p); const one = [taken++], to = [mid[0] - p[0], mid[1] - p[1]], l = Math.hypot(...to), n = l > 300 ? [to[0] / l, to[1] / l] : [0, 1], v = tv ? [tv.at[0] - p[0], tv.at[1] - p[1]] : null, lv = v ? Math.hypot(...v) : 0; add('spot', p, n, { take: one, roomy: Math.round(c) }); if (c > 480 && LIVING.test(room.name) || c > 480 && /bed|guest/.test(room.name)) { add('floor', p, n, { take: one }); if (v && lv > 1100 && lv < 4500 && dot(tv.n, [-v[0] / lv, -v[1] / lv]) > .5) add('tvfloor', p, [v[0] / lv, v[1] / lv], { take: one, look: [0, .88, lv / 1000] }); } }
    // A bed on the floor, for more people than there are beds: two metres by eighty centimetres.
    if (!/kitchen|dining|bath|wc|hall|laundry/.test(room.name)) { const beds = []; for (let x = b[0] + 400; x < b[2] - 300 && beds.length < 3; x += 200) for (let z = b[1] + 400; z < b[3] - 300 && beds.length < 3; z += 200) for (const n of [[1, 0], [0, 1]]) { const p = [x, z]; if (beds.some(q => Math.hypot(q[0] - x, q[1] - z) < 1000) || [-620, -310, 0, 310, 620].some(e => free(go(p, n, e)) < 370)) continue; beds.push(p); add('pallet', p, n, { up: 0, long: 1.9, wide: .8, places: 1 }); break; } }
  }
  // Two places on the same bit of floor cannot be used at once: whoever stands, or sits on the ground, needs room of their own.
  const stands = list.filter(q => !q.up), R = q => ({ beside: 40, open: 600, play: 420, floor: 420, tvfloor: 420, pallet: 400 })[q.kind] ?? (q.up ? 230 : 210), from = (q, p) => { const v = [p[0] - q.p[0], p[1] - q.p[1]], t = q.kind === 'pallet' ? Math.max(-620, Math.min(620, dot(v, q.n))) : 0; return Math.hypot(v[0] - q.n[0] * t, v[1] - q.n[1] * t); };
  const apart = (a, b) => (b.kind !== 'pallet' ? from(a, b.p) : a.kind !== 'pallet' ? from(b, a.p) : Math.min(...[-620, -310, 0, 310, 620].map(e => from(b, go(a.p, a.n, e))))); // of two beds on the floor the whole length counts
  for (const a of stands) for (const b of list) { if (a === b || a.room !== b.room || b.kind === 'bed' || b.kind === 'sofabed') continue; if (apart(a, b) < R(a) + R(b) && !a.take.some(t => b.take.includes(t))) (a.shy ??= new Set()).add(b.id), (b.shy ??= new Set()).add(a.id); }
  const homes = P.homes.filter(h => LIVED.test(h.kind)).map(h => ({ id: h.id, kind: h.kind, floors: h.floors, area: h.area, sleeps: list.filter(q => q.home === h.id && q.kind === 'bed').reduce((s, q) => s + q.places, 0), front: P.zones.some(z => z.home === h.id && z.front > .3) })).filter(h => list.some(q => q.home === h.id));
  // The room a place of the world lies in, y: anywhere between its floor and its ceiling. null: none, or one nobody lives in.
  const o = world([0, 0], 0), ex = world([1000, 0], 0), ez = world([0, 1000], 0), a = ex[0] - o[0], b = ez[0] - o[0], c = ex[2] - o[2], d = ez[2] - o[2], D = a * d - b * c, plan = (x, z) => [((x - o[0]) * d - (z - o[2]) * b) / D * 1000, ((z - o[2]) * a - (x - o[0]) * c) / D * 1000];
  const roomAt = (x, y, z) => { const p = plan(x, z); for (const m of rooms.values()) { const f = o[1] + m.y; if (y > f - .3 && y < f + m.h && holds(m.loops, p[0], p[1])) return m; } return null; }, floorOf = m => o[1] + m.y;
  return { homes, rooms, list, roomAt, floorOf };
}
