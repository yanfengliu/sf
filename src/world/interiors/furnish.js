// Furniture for the rooms of a plan: every piece stands where it can be used, no door is blocked, and each place to sleep, sit, cook, wash or work can be walked to from the door.
// Homes, halls, stores and garages are here, shops and public rooms in sales.js, the search for places in placing.js. Pieces are placed one after the other, the most important first.
import { rng } from '../buildings/geo.js';
import { holds } from './shape.js';
import { stairs } from './solids.js';
import { Room, armchair, bookcase, chance, corner, desk, dot, offDoor, pick, shelves, side } from './placing.js';
import { fixtures, heat } from './fixings.js';
import { SALES, reception } from './sales.js';

// The people of a home as far as their things tell: made up from its size, age and number, never from anything known about real people.
export function tasteOf(P, h) {
  // An unusable bedroom can become a reading nook without changing
  // the seed for household size. The floor plan reports actual beds.
  const R = rng(P.r.seed * 101 + h.id * 7919 + 5), beds = h.householdBeds ?? h.beds ?? 1, people = Math.max(1, Math.min(7, Math.round(beds * (0.75 + R() * 0.95) + (beds ? 0.2 : R() * 0.7)))), old = P.F.era === 'edwardian' || P.F.era === 'marina', kids = beds > 1 && people > 2 && chance(R, 0.45) ? Math.min(people - 1, 1 + Math.floor(R() * 2)) : 0;
  const style = pick(R, old ? ['classic', 'classic', 'midcentury', 'plain', 'plain', 'collector', 'modern', 'student'] : ['plain', 'plain', 'midcentury', 'modern', 'modern', 'collector', 'student', 'classic']), hobbies = []; for (const q of ['books', 'music', 'bikes', 'plants', 'art', 'sewing', 'surf', 'cooking', 'games', 'records', 'photos', 'travel']) if (chance(R, 0.28)) hobbies.push(q);
  return { people, kids, style, hobbies, clutter: Math.min(1, 0.15 + R() * 0.65 + (style === 'collector' || style === 'student' ? 0.2 : 0) + kids * 0.1), money: R(), wood: style === 'classic' ? 0.55 + R() * 0.45 : style === 'modern' ? R() * 0.5 : R(), hue: R(), hue2: R(), metal: R(), pet: R() < 0.2 ? 'dog' : R() < 0.3 ? 'cat' : null, tidy: R(), seed: Math.floor(R() * 1e6) };
}

export function furnish(P, W) {
  const out = [], uses = [], tastes = P.homes.map(h => tasteOf(P, h)); P.tastes = tastes;
  const fill = (z, must = false) => { const room = W.get(z.id); if (!room?.segs.length || /well|lift|stair|void|loft/.test(z.use)) return null; const R = rng(P.r.seed * 17 + z.id * 131 + 9), t = z.home >= 0 ? tastes[z.home] : null, c = new Room(P, z, room, R, t, out, uses), f = ROOMS[z.name] ?? ROOMS.store; if (must) { c.must = bed(c, false); if (!c.must) return null; } bays(c); f(c); heat(c); if (z.name === 'bath' || z.name === 'wc') checkMirrors(c); c.dress(); fixtures(c); tuck(c); adjustSpace(c); if (t && /living|studio|family|bed/.test(z.name)) { const m = `${z.home}`, D = P.free ??= {}; if (!D[m] && c.patch('move', 1900, 1)) D[m] = 1; if (t.kids && /living|family|bed/.test(z.name)) c.patch('play', 1300, 2); } return c; };
  for (const z of P.zones) if (z.use === 'stair') stairLamp(P, W, z, out); else fill(z);
  // everybody has a bed: if there was no room for one, the sofa folds out, or a room is furnished again with the bed first
  for (const h of P.homes) { if (h.kind !== 'home' || uses.some(u => u.unit === h.id && u.kind === 'sleep')) continue; const zs = P.zones.filter(z => z.home === h.id && /studio|living|family|bed|guest|study|dining/.test(z.name)).sort((a, b) => b.area - a.area), sofa = out.find(p => p.kind === 'sofa' && p.w > 1390 && zs.some(z => z.id === p.room)), seat = sofa && uses.find(u => u.room === sofa.room && u.piece === 'sofa');
    if (sofa) { sofa.folds = true; uses.push({ id: 0, kind: 'sleep', room: sofa.room, unit: h.id, at: (seat?.at ?? sofa.at).slice(), n: sofa.n, places: 1, piece: 'sofa', lie: sofa.at.slice() }); continue; }
    for (const z of zs.slice(0, 4)) { const was = [out.slice(), uses.slice()], T = tastes[h.id]; for (const p of out) if (p.room === z.id) { if (p.kind === 'wallheater') T.heat[z.k] = 0; if (p.style === 'warmth') T.warm = 0; } const cut = (list, room) => { for (let i = list.length - 1; i >= 0; i--) if (list[i].room === room) list.splice(i, 1); }; cut(out, z.id); cut(uses, z.id); if (fill(z, true)) break; out.length = 0; out.push(...was[0]); uses.length = 0; uses.push(...was[1]); } }
  uses.forEach((u, i) => { u.id = i; }); return { pieces: out, uses };
}

// A bay whose foot hangs higher than the floor is filled up to it: as high as a chair it is a seat with a cushion, higher up a deep sill for plants and books.
function bays(c) { for (const q of c.room.seats ?? []) { const soft = q.h < 640 && /^(living|bed|studio|dining|family|guest|study|nook|library|common|lounge)$/.test(c.z.name), p = c.add('bayseat', q.at, q.n, q.w, q.d, q.h, { loop: q.loop, soft, built: true }), n = Math.max(1, Math.min(3, Math.floor(q.front / 800))); if (soft && q.h > 340) c.seats(p, Array.from({ length: n }, (_, i) => [((i + 0.5) / n - 0.5) * (q.front - 300), q.d / 2 - 260, 0, 1]), { what: 'rest' }); } }

// Under the roof what hangs from the ceiling comes down with it, and what would stand through it goes.
function tuck(c) {
  const l = c.room.lid; if (!l) return; for (let i = c.out.length - 1; i >= c.from; i--) { const p = c.out[i]; if (p.kind === 'curtain' || p.loop) continue; const s = [p.n[1], -p.n[0]], low = Math.min(...[[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => l.at(p.at[0] + s[0] * a * p.w / 2 + p.n[0] * b * p.d / 2, p.at[1] + s[1] * a * p.w / 2 + p.n[1] * b * p.d / 2))), y = p.y ?? 0, over = y + p.h - low;
    if (p.kind === 'lamp') { if (low < c.H) p.low = (p.low ?? 0) + Math.round(c.H - low); } else if (p.kind === 'detector') p.y -= Math.max(0, Math.round(over)); else if (/^(exit|sign)$/.test(p.kind) && over > -30 && y - over > 2090) { p.y -= Math.round(over) + 40; if (p.drop) p.drop = 40; } else if (over > 5 && (y > 600 || p.h > 1700)) c.out.splice(i, 1); }
}

// Light on the stairs: a glass dome where the well ends under a ceiling, on every storey below that a lamp on the wall, over the lower part of the flight and clear of heads.
function stairLamp(P, W, z, out) {
  const room = W.get(z.id); if (!room?.segs.length) return; const kin = stairs(P, z), v = rng(P.r.seed * 17 + z.id * 131 + 9)(), put = (at, n, y, more) => out.push({ kind: 'lamp', room: z.id, k: z.k, at: at.map(Math.round), n, w: 160, d: 140, h: 240, y: 0, v, low: Math.round((z.h - y) * 1000), ...more }), top = kin.top ?? z.h, b = [1e9, 1e9, -1e9, -1e9]; for (const p of room.loops) for (const q of p) for (const i of [0, 1]) { b[i] = Math.min(b[i], q[i]); b[2 + i] = Math.max(b[2 + i], q[i]); }
  const climb = (x, y) => { let h = 0; for (const f of kin.flights) for (let i = 0; i + 1 < f.path.length; i++) { const p = f.path[i], q = f.path[i + 1], dx = q[0] - p[0], dy = q[2] - p[2], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[2]) * dy) / l)); if (Math.hypot(x - p[0] - dx * t, y - p[2] - dy * t) < f.w / 2 + 150) h = Math.max(h, p[1] + (q[1] - p[1]) * t - z.y); } return h; }, mid = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; // climb: height of the steps at a place
  if (kin.ceil && holds(room.loops, ...mid)) { put(mid, [0, 1], z.h, { style: 'dome', w: 380, d: 380, h: 140 }); return; }
  let best = null; for (const [head, most] of [[1.95, top - 0.22], [1.78, top - 0.12], [1.78, top + 1.1]]) { if (best) break; for (const s of room.segs) { const shut = [...s.doors, ...s.wins].map(d => [d.s0, d.s1]).concat(kin.mouths(s).map(m => [m[0], m[1]])); for (let u = 260; u <= s.L - 260; u += 120) { if (shut.some(([a, c]) => u > a - 240 && u < c + 240)) continue; const at = [s.a[0] + s.t[0] * u + s.n[0] * 70, s.a[1] + s.t[1] * u + s.n[1] * 70], h = Math.max(2.05, climb(at[0] + s.n[0] * 250, at[1] + s.n[1] * 250) + head); if (h > most) continue; const v = (h - 2.05) + Math.hypot(at[0] - mid[0], at[1] - mid[1]) / 4000; if (!best || v < best.v) best = { v, at, n: s.n, h }; } } } // in a narrow well a little lower, or up where the next storey begins
  if (best) put(best.at, best.n, best.h, { style: 'sconce' });
}

// ---- one function for each kind of room
// Test the actual standing point as well as its route to the door.
// A half-metre square leaves room to turn with a shoulder by the wall.
function canStand(c, at, n) {
  return c.F.clear(at, n, 500, 500) && c.F.fits(at, n, 500, 500, true) &&
    c.under(at, n, 480, 480, 1720) && c.F.open([...c.F.pts, at]);
}

// Try the middle of each side first. A narrow gap may only be
// accessible near the foot, beyond a projecting bay or a wardrobe.
function bedSide(c, bed, w, d) {
  const [x, z] = bed.at, [u, v] = bed.n;
  for (const along of [0, d / 2 - 370, -380, d / 2 - 260, 300, 560, -620]) for (const gap of [330, 255]) for (const sign of [1, -1]) {
    const offset = sign * (w / 2 + gap);
    const at = [x + v * offset + u * along, z - u * offset + v * along];
    if (canStand(c, at, bed.n)) return at;
  }
}

function bed(c, grown = true) {
  if (c.must) return c.must; // it stands already
  const { t, A, R } = c, n = c.sleepers ?? (grown ? 2 : 1), kinds = A > 14.5 && n > 1 && (t?.money ?? 0.5) > 0.6 ? [['king', 1950], ['queen', 1580], ['double', 1400], ['single', 1000]] : A > 9.5 && n > 1 ? [['queen', 1580], ['double', 1400], ['single', 1000]] : [['double', 1400], ['single', 1000]]; let got = null;
  let beside, tight;
  const prefer = (o, w, d) => {
    beside = bedSide(c, o, w, d);
    if (!beside) tight = true;
    return beside;
  };
  const storage = () => c.wall('wardrobe', A > 11 ? 1800 : 1200, 620, c.old ? 2300 : 2400, { front: 620, score: o => corner(o) + o.win * 4 + (c.near(o.at) < 1300 ? 0.8 : 0) + offDoor(o) * 0.3, more: { built: true } });
  const bedroom = c.z.name === 'bed' || c.z.name === 'guest';
  const first = bedroom && (A < 8 && c.z.wins.length > 2 || A < 9.5 && t?.people >= 2 && c.P.homes[c.z.home].beds === 1);
  const before = bedroom && !first ? c.F.mark() : null;
  const points = c.F.pts.length, w0 = first ? null : storage();
  // Across from a studio kitchen, use a shallow built-in with shelves
  // when a full-depth wardrobe would crowd the sink or the stove.
  // Keep the original reservation so nothing else fills that strip.
  if (w0 && c.z.name === 'studio' && c.z.cook) {
    for (const u of c.uses) if (u.room === c.z.id && (u.piece === 'sink' || u.kind === 'cook')) {
      const a = u.at[0] - w0.at[0], b = u.at[1] - w0.at[1], [x, y] = w0.n;
      const gap = a * x + b * y - w0.d / 2;
      if (gap < 120 || gap > 250 || Math.abs(a * y - b * x) > w0.w / 2 + 175) continue;
      w0.d -= 140;
      w0.at = w0.at.map((v, j) => Math.round(v - 70 * w0.n[j]));
      break;
    }
  }
  // On the second pass through a one-person studio the kitchen
  // has yet to be fitted. Leave space for its counter and sink.
  if (c.z.name === 'studio' && c.z.cook && !grown && A < 9.5 && t?.people === 1) kinds.shift();
  const head = (k, w, d, front, optional = true) => c.wall('bed', w, d, 1050, {
    prefer, optional, front, gap: 25, sill: 420,
    score: o => o.win * .9 + (w > 1100 ? o.mid * 1.6 : corner(o) * .8) +
      offDoor(o) * 1.2 + (o.end < 560 && w > 1100 ? .9 : 0),
    more: { size: k, places: w > 1300 ? 2 : 1 }
  });
  // With the long edge against the wall, turn the test point with
  // the bed. The foot points towards the longer stretch of wall.
  const facing = o => {
    const e = o.s0 > o.s.L - o.s1 ? -1 : 1;
    return [o.s.t[0] * e, o.s.t[1] * e];
  };
  const along = (w, d) => {
    const p = c.wall('bed', d, w, 1050, {
      front: 420, gap: 25, sill: 420, score: o => corner(o) * 1.4 + o.win * .3,
      more: { size: w > 1300 ? 'double' : 'single', places: w > 1300 ? 2 : 1 },
      prefer: o => prefer({ at: o.at, n: facing(o) }, w, d), optional: true
    });
    if (!p) return null;
    p.n = facing(p);
    [p.w, p.d] = [p.d, p.w];
    p.s = null;
    return p;
  };
  // Keep room for furniture at the foot. Only try the shallower
  // aisle once the standard sizes have failed in this orientation.
  function choose() {
    tight = first;
    for (const [k, w] of kinds) {
      got = head(k, w, 2080, 380);
      if (got) return;
      // If a double fitted but lacked a usable side, try a narrower
      // double before giving up the second place. Otherwise preserve
      // the normal clearance at the foot for a single bed.
      if (tight && w === 1400) {
        got = head(k, w, 2080, 120) ?? head(k, 1320, 2080, 380) ??
          head(k, 1320, 1970, 380) ?? head(k, 1320, 1970, 120) ??
          along(w, 2020) ?? along(1320, 2020) ?? along(1320, 1970);
        if (got) return;
      }
    }
    for (const [k, w] of kinds.slice(-2)) {
      if (w === 1400 && tight) continue;
      got = head(k, w, 2080, 120);
      if (got) return;
    }
    for (const [, w] of kinds.slice(-2)) {
      got = along(w, 2020);
      if (got) return;
    }
    // A long studio may have just one deep bay suitable for a
    // double. Try that bay before the kitchen on the second pass
    // instead of closing it off with an extra-narrow single.
    if (grown && c.z.name === 'studio' && c.z.cook && !tight && A >= 9.5 &&
        Math.max(c.W, c.D) > 2 * Math.min(c.W, c.D)) {
      got = along(920, 2020) ?? along(860, 2020);
      return;
    }
    // A shorter mattress can free an aisle beside a projecting bay.
    for (const w of [920, 860, 800]) {
      const k = 'single';
      got = head(k, w, 2080, 380) ?? head(k, w, 1970, 380) ??
        head(k, w, 1970, 120) ?? along(w, 2020) ?? along(w, 1970);
      if (got) return;
    }
  }
  choose();
  // The wardrobe may have taken the only long stretch of clear wall.
  // In that case put the bed in first, then fit storage round it.
  const retry = !got && w0 && before;
  if (retry) {
    c.out.pop();
    c.F.pts.length = points;
    c.F.back(before);
    choose();
  }
  if (!got) for (const [k, w] of kinds) {
    got = head(k, w, 2080, 380, false) ?? head(k, w, 2080, 120, false);
    if (got) break;
  }
  if (got) {
    const s = side(got.n), wide = got.w > 1300;
    const at = beside ?? bedSide(c, got, got.w, got.d) ??
      [got.at[0] + got.n[0] * (got.d / 2 + 300), got.at[1] + got.n[1] * (got.d / 2 + 300)];
    c.use('sleep', at, got.n, wide ? 2 : 1, got).lie = got.at.slice();
    for (const q of wide ? [1, -1] : [1]) { const w = 440, p = [got.at[0] + s[0] * q * (got.w / 2 + w / 2 + 30) - got.n[0] * (got.d / 2 - 230), got.at[1] + s[1] * q * (got.w / 2 + w / 2 + 30) - got.n[1] * (got.d / 2 - 230)]; if (c.F.fits(p, got.n, w, 400)) { const u = c.F.mark(); c.F.take(p, got.n, w, 400); if (!c.F.open(c.F.pts)) { c.F.back(u); continue; } c.add('nightstand', p, got.n, w, 400, 560, { lamp: chance(R, 0.75) }); } } }
  if (first || retry) storage();
  if (A > 8.5) c.wall('dresser', 950 + Math.round(R() * 4) * 100, 480, 800 + Math.round(R() * 4) * 100, { front: 520, score: o => o.end / 4000 + o.win * 2 + offDoor(o) * 0.4, more: { mirror: chance(R, 0.4) } });
  if (A > 11 && chance(R, 0.55)) desk(c); else if (A > 12.5 && chance(R, 0.5)) armchair(c); if (A > 9 && chance(R, 0.7) && got) c.rug([got.at[0] + got.n[0] * 420, got.at[1] + got.n[1] * 420], got.n, got.w + 900, 1500); return got;
}
function living(c) {
  if (c.z.cook) kitchen(c, true); const { A, R, t } = c, hearth = c.old && A > 12 && chance(R, 0.75) ? c.wall('fireplace', 1480, 340, 1250, { front: 700, gap: 0, score: o => o.mid * 2 + o.win * 5 + (o.s.to < 0 ? -0.6 : 0) + offDoor(o) * 0.8 }) : null; let tv = null; if (hearth && chance(R, 0.35)) hearth.tv = true; else if (chance(R, 0.86)) tv = c.wall('tvstand', 1300 + Math.round(R() * 3) * 150, 400, 520, { front: 900, score: o => o.win * 1.5 + o.mid + offDoor(o) * 0.6 + (hearth ? Math.abs(1 - dot(o.n, hearth.n)) * 0.5 : 0) });
  const focus = tv ?? hearth, big = A > 13 ? [2150, 2000, 1750, 1500] : [1750, 1500]; let sofa = null; for (const w of big) { sofa = focus ? c.loose('sofa', w, 900, 800, { step: 150, more: { places: w > 1900 ? 3 : 2 }, score: (p, n) => { const v = [focus.at[0] - p[0], focus.at[1] - p[1]], ahead = dot(v, n), off = Math.abs(dot(v, side(n))), back = [p[0] - n[0] * 520, p[1] - n[1] * 520], facing = dot(n, focus.n) < -0.9; return facing ? Math.abs(ahead - 2900) / 900 + off / 700 + (holds(c.room.loops, back[0], back[1]) ? 0.35 : 0) : Math.abs(dot(n, focus.n)) < 0.2 ? 1.1 + Math.abs(Math.hypot(v[0], v[1]) - 2300) / 900 + (holds(c.room.loops, back[0], back[1]) ? 0.8 : 0) : 60; }, limit: 20 }) : null; if (!sofa) sofa = c.wall('sofa', w, 900, 800, { front: 700, gap: 40, sill: 260, score: o => o.mid + offDoor(o) - o.win * 0.2, more: { places: w > 1900 ? 3 : 2 } }); if (sofa) break; }
  const telly = tv ?? (hearth?.tv ? hearth : null), sees = p => telly && (telly.at[0] - p.at[0]) * p.n[0] + (telly.at[1] - p.at[1]) * p.n[1] > 700 && dot(p.n, telly.n) < -0.5; if (sofa) { c.seat(sofa, sofa.places, 'sit', { what: sees(sofa) ? 'tv' : 'rest' }); const f = [sofa.at[0] + sofa.n[0] * 1130, sofa.at[1] + sofa.n[1] * 1130]; if (c.F.fits(f, sofa.n, 1000, 500)) { const u = c.F.mark(); c.F.take(f, sofa.n, 1000, 500); if (c.F.open(c.F.pts)) c.add('coffeetable', f, sofa.n, 1050, 540, 420, { round: chance(R, 0.3) }); else c.F.back(u); } c.rug([sofa.at[0] + sofa.n[0] * 900, sofa.at[1] + sofa.n[1] * 900], sofa.n, Math.min(3000, sofa.w + 700), 2000); for (let i = 0, k = A > 19 ? 2 : A > 13 ? 1 : 0; i < k; i++) armchair(c, f); const s = side(sofa.n), q = [1, -1].map(e => [sofa.at[0] + s[0] * e * (sofa.w / 2 + 260), sofa.at[1] + s[1] * e * (sofa.w / 2 + 260)]).find(p => c.F.fits(p, sofa.n, 420, 420)); if (q) { const u = c.F.mark(); c.F.take(q, sofa.n, 400, 400); if (c.F.open(c.F.pts)) c.add(chance(R, 0.5) ? 'sidetable' : 'floorlamp', q, sofa.n, 420, 420, 560, { lamp: true }); else c.F.back(u); } }
  bookcase(c, t?.hobbies.includes('books') ? 3 : A > 14 ? 1 : 0); if (t?.hobbies.includes('music') && A > 15) c.wall(chance(R, 0.5) ? 'piano' : 'guitar', chance(R, 0.5) ? 1480 : 1480, 620, 1200, { front: 700, score: o => o.win * 3 + o.mid }); if (t?.hobbies.includes('records')) c.wall('cabinet', 1100, 420, 800, { front: 480, score: o => corner(o) + o.win }); if (A > 18 && !c.z.dine && c.z.cook) dining(c, true); else if (A > 17 && chance(R, 0.4)) desk(c); if (t?.pet === 'cat' && A > 12) c.wall('cattree', 500, 450, 1400, { front: 200, score: o => -o.win + corner(o) }); if (t?.kids && chance(R, 0.7)) c.wall('toybox', 700, 420, 450, { front: 400, score: o => corner(o) + o.win * 0.3 });
}
const OFF = 250; // from the edge of a table to the middle of a chair somebody eats on
function dining(c, small = false) {
  const { A, R, t } = c, n0 = Math.max(2, Math.min(8, (t?.people ?? 3) + (R() < 0.5 ? 1 : 2))), sizes = small ? [[1100, 750, 4], [800, 700, 2]] : A > 13 ? [[2000, 950, 6], [1600, 900, 6], [1300, 850, 4], [900, 750, 2]] : [[1500, 850, 4], [1200, 800, 4], [900, 750, 2]]; for (const [w, d, seats] of sizes) { const T = c.loose('table', w, d + 970, 750, { step: 150, score: (p, n) => (small ? c.near(p) / 2000 + Math.hypot(p[0] - c.mid[0], p[1] - c.mid[1]) / 4000 : Math.hypot(p[0] - c.mid[0], p[1] - c.mid[1]) / 700 + (Math.abs(dot(n, c.W > c.D ? [0, 1] : [1, 0])) > 0.7 ? 0 : 0.4)), more: { round: !small && w < 1400 && chance(R, 0.5), style: t?.style } }); if (!T) continue; T.d = d; const s = side(T.n), per = seats >= 6 ? 3 : seats >= 4 ? 2 : 1, id = c.table(); let k = 0; for (const e of [1, -1]) for (let i = 0; i < per; i++) { if (k++ >= Math.max(n0, 2)) break; const f = (i - (per - 1) / 2) * (w / per), at = [T.at[0] + s[0] * f + T.n[0] * e * (d / 2 + OFF), T.at[1] + s[1] * f + T.n[1] * e * (d / 2 + OFF)]; if (!holds(c.room.loops, at[0], at[1])) continue; const ch = c.add('chair', at, [-T.n[0] * e, -T.n[1] * e], 440, 470, 880, { style: 'dining' }); c.seat(ch, 1, 'sit', { what: 'eat', table: id }); } break; }
  if (small) return; c.wall('sideboard', c.old ? 1700 : 1500, 480, c.old && chance(R, 0.6) ? 2100 : 880, { front: 560, score: o => o.mid + o.win * 4 + offDoor(o) * 0.5, more: { built: c.old } }); if (A > 14) c.wall('cabinet', 900, 400, 1900, { front: 500, score: o => corner(o) + o.win * 4 }); bookcase(c, t?.hobbies.includes('books') ? 1 : 0);
}
// Cupboards along one wall or round a corner, the sink under the window if there is one, the stove a step away, the refrigerator at an end. Small rooms get narrower things, the smallest a kitchenette.
function kitchen(c, open = false) {
  const { A } = c; let done = false; for (const [D, least] of [[620, 1900], [600, 1350], [540, 1150]]) if (counters(c, open, D, least)) { done = true; break; } if (!done) { const p = c.wall('kitchenette', 1150, 600, 910, { front: 450, sill: 0, score: o => corner(o), use: ['cook', 0, 1] }) ?? c.wall('kitchenette', 920, 540, 910, { front: 300, sill: 200, score: o => corner(o), use: ['cook', 0, 1] }); if (p) c.use('wash', c.uses.at(-1).at.slice(), c.uses.at(-1).n, 1, p); }
  if (!c.mine().some(p => p.kind === 'fridge')) c.wall('fridge', 760, 720, 1750, { front: 560, score: o => corner(o) + o.win * 5 }) ?? c.wall('fridge', 600, 620, 1450, { front: 380, score: o => corner(o) + o.win * 5 });
  if (!open) {
    const separate = Math.min(c.W, c.D) < 2350 && c.P.zones.some(z => z.home === c.z.home &&
      z.k === c.z.k && z.name === 'dining' && z.throughStudio !== undefined);
    if (A > 9.5 && !separate) dining(c, true);
    if (A > 12) c.wall('cabinet', 900, 400, 1900, { front: 500, score: o => corner(o) + o.win * 4, more: { pantry: true } });
  }
}
function counters(c, open, D, least) {
  const { R, room, A } = c, runs = []; for (const s of room.segs) { const busy = [...s.doors.map(q => [q.s0 - 80, q.s1 + 80]), ...s.wins.filter(q => q.sill < 760).map(q => [q.s0 - 40, q.s1 + 40]), ...s.open, [s.L, s.L]].sort((a, b) => a[0] - b[0]); let u = 0; for (const q of busy) { const a = u, b = Math.min(s.L, q[0]); u = Math.max(u, q[1]); if (b - a < 600) continue; const ok = (x, y) => { const m = (x + y) / 2; return c.F.fits([s.a[0] + s.t[0] * m + s.n[0] * (D / 2 + 5), s.a[1] + s.t[1] * m + s.n[1] * (D / 2 + 5)], s.n, y - x, D); }; let lo = null, x = a; for (; x + 150 <= b + 1; x += 150) { const y = x + 300 > b ? b : x + 150; if (ok(x, y)) { if (lo === null) lo = x; if (y === b) { runs.push({ s, a: lo, b }); lo = null; break; } } else { if (lo !== null && x - lo >= 600) runs.push({ s, a: lo, b: x }); lo = null; } } if (lo !== null && x - lo >= 600) runs.push({ s, a: lo, b: x }); } }
  const want = Math.min(5600, open ? 3600 : 2600 + A * 190), cand = []; for (const r of runs) { const L = Math.min(r.b - r.a, 4300, want); if (L >= least) for (const a of new Set([r.a, r.b - L, (r.a + r.b - L) / 2])) cand.push({ legs: [{ s: r.s, a, b: a + L }], len: L }); for (const q of runs) { if (q === r || Math.abs(dot(r.s.t, q.s.t)) > 0.2 || q.a > 40 || r.b < r.s.L - 40) continue; const c0 = [r.s.a[0] + r.s.t[0] * r.b, r.s.a[1] + r.s.t[1] * r.b], c1 = [q.s.a[0] + q.s.t[0] * q.a, q.s.a[1] + q.s.t[1] * q.a]; if (Math.hypot(c0[0] - c1[0], c0[1] - c1[1]) > 60) continue; const l1 = Math.min(r.b - r.a, 3000), l2 = Math.min(q.b - q.a, Math.max(D + 800, Math.min(3000, want - l1 + D))); if (l1 >= D + 600 && l2 >= D + 600) cand.push({ legs: [{ s: r.s, a: r.b - l1, b: r.b }, { s: q.s, a: q.a, b: q.a + l2, corner: true }], len: l1 + l2 - D }); } }
  for (const k of cand) { const lit = k.legs.some(g => g.s.wins.some(w => w.sill >= 760 && w.s0 < g.b - 300 && w.s1 > g.a + 300)); k.score = Math.abs(want - k.len) / 900 + (lit ? 0 : 0.9) + (open ? k.legs.length * 0.3 + (c.lights.length ? Math.max(0, 1 - c.near([k.legs[0].s.a[0], k.legs[0].s.a[1]]) / 6000) : 0) : 0) + R() * 0.2; } cand.sort((a, b) => a.score - b.score); let tries = 0;
  for (const k of cand) { if (++tries > 12) break; const items = arrange(c, k, D); if (!items) continue; const keep = c.F.mark(), mid = (g, u, d = D) => [g.s.a[0] + g.s.t[0] * u + g.s.n[0] * (d / 2 + 5), g.s.a[1] + g.s.t[1] * u + g.s.n[1] * (d / 2 + 5)]; for (const g of k.legs) c.F.take(mid(g, (g.a + g.b) / 2), g.s.n, g.b - g.a, D); const front = i => { const p = mid(i.g, (i.a + i.b) / 2); return [p[0] + i.g.s.n[0] * (D / 2 + 330), p[1] + i.g.s.n[1] * (D / 2 + 330)]; }; if (!c.F.open([...c.F.pts, ...items.filter(i => i.use).map(front)])) { c.F.back(keep); continue; }
    for (const i of items) { const s = i.g.s, w = i.b - i.a, d = Math.min(i.d ?? D, i.kind === 'fridge' ? 720 : D + 40); if (d > D) c.F.take(mid(i.g, (i.a + i.b) / 2, d), s.n, w, d); if (i.kind) { const p = c.add(i.kind, mid(i.g, (i.a + i.b) / 2, d), s.n, Math.round(w), d, i.h ?? 910, { style: c.old ? 'old' : 'new', ...(i.blind ? { blind: true } : {}) }); p.s = s; p.s0 = i.a; p.s1 = i.b; if (i.use) c.use(i.use, front(i), [-s.n[0], -s.n[1]], 1, p); } if (i.upper && !s.wins.some(q => q.s0 < i.b && q.s1 > i.a)) { const u = c.add('uppers', [s.a[0] + s.t[0] * (i.a + i.b) / 2 + s.n[0] * 170, s.a[1] + s.t[1] * (i.a + i.b) / 2 + s.n[1] * 170], s.n, Math.round(w), 330, i.kind === 'range' ? 380 : 720, { y: i.kind === 'range' ? 1750 : 1400, hood: i.kind === 'range', style: c.old ? 'old' : 'new' }); u.s = s; u.s0 = i.a; u.s1 = i.b; } } return true; }
  return false;
}
// What stands where along the counter: every sensible place for refrigerator, sink and stove is tried, the best one taken. -> items, or null if they do not fit
function arrange(c, k, D) {
  const spans = k.legs.map((g, i) => ({ g, a: g.corner ? g.a + D : g.a, b: k.legs.length > 1 && !g.corner ? g.b - D : g.b, i })), tall = (g, x, y) => !g.s.wins.some(q => q.s0 < y && q.s1 > x), ends = k.legs.length === 1 ? [[0, 1], [0, 0]] : [[1, 1], [0, 0]], ST = 100; let best = null;
  for (const [F, S, V, dear] of [[760, 900, 760, 0], [760, 750, 760, 0.3], [760, 750, 600, 0.7], [600, 600, 600, 1.2], [0, 900, 760, 1.5], [0, 750, 600, 2], [0, 600, 600, 2.4], [0, 600, 510, 2.8], [0, 560, 480, 3.2]]) { if (best && best.v < dear) break; for (const e of F ? ends : [null]) { const q = spans.map(s => ({ ...s })); let fr = null; if (e) { const s = q[e[0]], x = e[1] ? s.b - F : s.a; if (s.b - s.a < F || !tall(s.g, x, x + F)) continue; fr = { g: s.g, kind: 'fridge', a: x, b: x + F, h: F > 700 ? 1760 : 1500, d: 720 }; if (e[1]) s.b -= F; else s.a += F; }
      for (const s of q) for (let x = s.a; x + S <= s.b + 1; x += ST) { const w = s.g.s.wins.find(o => o.sill >= 760 && o.s1 > s.a && o.s0 < s.b), vs = (w ? Math.min(1.2, Math.abs(x + S / 2 - (w.s0 + w.s1) / 2) / 800) : 0.8) + dear; if (best && vs >= best.v) continue; for (const r of q) for (let y = r.a; ; y += ST) { if (y + V > r.b + 1) { if (y - ST + V >= r.b - 1 || r.b - V < r.a) break; y = r.b - V; } const same = r.i === s.i, gap = same ? Math.max(y - x - S, x - y - V) : 600; if (gap < -1) { if (y === r.b - V) break; continue; } const v = vs + Math.abs(gap - 600) / 900 + (tall(r.g, y, y + V) ? 0 : 2.5) + (fr && fr.g === r.g && Math.min(Math.abs(fr.a - y - V), Math.abs(y - fr.b)) < 150 ? 0.4 : 0); if (!best || v < best.v) best = { v, fr, sink: { g: s.g, kind: 'sink', a: x, b: x + S, use: 'wash' }, range: { g: r.g, kind: 'range', a: y, b: y + V, h: 920, use: 'cook', upper: true } }; if (y === r.b - V) break; } } } }
  if (!best) return null; const items = [best.sink, best.range]; if (best.fr) items.push(best.fr); let dish = c.old || c.R() < 0.35; for (const { g, b: end } of spans) { if (g.corner) { const o = k.legs[0]; items.push({ g, kind: 'counter', a: g.a, b: g.a + D, blind: true }, { g: o, a: o.b - D, b: o.b, upper: true, blind: true }, { g, a: g.a + 340, b: g.a + D, upper: true, blind: true }); } const on = [...items.filter(i => i.g === g && !i.blind), { a: end, b: end }].sort((p, q) => p.a - q.a); let u = g.corner ? g.a + D : g.a; for (const s of on) { let L = s.a - u; while (L > 40) { if (!dish && L >= 600) { dish = true; items.push({ g, kind: 'dishwasher', a: u, b: u + 600, upper: true }); u += 600; L -= 600; continue; } const w = L > 1250 ? 900 : L > 950 ? L / 2 : L; items.push({ g, kind: 'counter', a: u, b: u + w, upper: true }); u += w; L -= w; } u = Math.max(u, s.b); } } return items;
}
// Check the complete group. A basin across the end of the room
// may fit the wall and still leave nowhere to stand at the toilet.
function bodyClear(c, at, n) {
  if (!c.F.fits(at, n, 500, 500, true)) return false;
  return aroundFurniture(c, at);
}
function aroundFurniture(c, at) {
  // Ways insets furniture by 40 mm. Leave 5 mm to spare around
  // a player of radius 240 mm, including at the corners.
  for (const [x, z, u, v, w, d] of c.F.r) {
    const a = at[0] - x, b = at[1] - z;
    const dx = Math.max(0, Math.abs(a * v - b * u) - w);
    const dz = Math.max(0, Math.abs(a * u + b * v) - d);
    if (dx * dx + dz * dz < 205 * 205) return false;
  }
  return true;
}

function frontSpot(c, p, w, d) {
  const [x, z] = p.at, [u, v] = p.n;
  for (const a of [0, -80, 80, -150, 150, -240, 240, -350, 350]) {
    if (Math.abs(a) > w * .4 || p.kind === 'toilet' && Math.abs(a) > 100) continue;
    for (const gap of [270, 250, 320, 380]) {
      const b = gap + d / 2;
      const at = [Math.round(x + u * b + v * a), Math.round(z + v * b - u * a)];
      if (canStand(c, at, p.n)) return at;
    }
  }
}

// The corner of a square can meet a diagonal wall while both
// shoulders still fit. Check the actual radius to each wall and
// the sides of the furniture before accepting an offset.
function besideCorner(c, p) {
  const [x, z] = p.at, [u, v] = p.n;
  for (const a of [0, -40, 40, -80, 80, -140, 140, -180, 180, -200, 200]) {
    if (Math.abs(a) > p.w * .46 || p.kind === 'toilet' && Math.abs(a) > 100) continue;
    for (const gap of [270, 250, 260, 300, 330]) {
      const b = gap + p.d / 2;
      const at = [Math.round(x + u * b + v * a), Math.round(z + v * b - u * a)];
      if (!holds(c.room.loops, ...at) || !aroundFurniture(c, at)) continue;
      if (c.room.segs.some(s => {
        const A = at[0] - s.a[0], B = at[1] - s.a[1], t = Math.max(0, Math.min(s.L, A * s.t[0] + B * s.t[1]));
        return Math.hypot(A - t * s.t[0], B - t * s.t[1]) < 245;
      })) continue;
      if (c.under(at, p.n, 480, 480, 1720) && c.F.open([...c.F.pts, at])) return at;
    }
  }
}

function adjustSpace(c) {
  for (let j = c.uses.length - 1; j >= 0; j--) {
    const q = c.uses[j];
    if (q.room !== c.z.id) break;
    const sleep = q.kind === 'sleep' && q.piece === 'bed';
    if ((!sleep && q.kind !== 'wash') || q.on || bodyClear(c, q.at, q.n)) continue;
    const p = c.mine().find(t => t.kind === q.piece);
    if (!p) continue;
    const beside = sleep ? bedSide(c, p, p.w, p.d) : null;
    const at = beside ?? frontSpot(c, p, p.w, p.d) ?? (p.kind === 'toilet' || p.kind === 'basin' ? besideCorner(c, p) : null);
    if (at) q.at = at.map(Math.round);
  }
}

// A washstand can fit below a sloping roof without room for its
// overhead light. Leave the sink and its approach in place.
function checkMirrors(c) {
  if (!c.room.lid && c.H >= 2050) return;
  for (const p of c.mine()) if (p.mirror) {
    const top = p.kind === 'basin' ? 2030 : 1930;
    if (c.H < top + 15 || !c.under(p.at, p.n, p.w, p.d, top)) p.mirror = false;
  }
}

// In a narrow bathroom the shower can face the long aisle instead
// of opening onto the only wall that will take a hand basin. Retry
// just that corner without moving the toilet or the shower tray.
function handBasin(c, tray) {
  if (c.H < 2050 || !tray || tray.kind !== 'shower') return;
  const [first, wc, rest] = c.mine();
  if (first !== tray || wc?.kind !== 'toilet' || rest) return;
  const out = [], uses = [], q = new Room(c.P, c.z, c.room, rng(c.P.r.seed * 13 + c.z.id), c.t, out, uses);
  const wash = ['wash', 0, 1], close = p => o => {
    const d = Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]);
    return d < 4 ? 1 + dot(o.n, wc.n) : 100;
  };
  const wall = c.room.segs.filter(s => !s.wins.length && !s.open.length && !s.top && s.L >= 520);
  if (!wall.length) return;
  const point = q.F.pts.length;
  const stall = q.wall('shower', tray.w, tray.d, tray.h, { gap: 2, front: 400, use: wash, score: close(tray) });
  if (!stall || !q.wall('toilet', wc.w, wc.d, wc.h, { segs: [wc.s], front: 430, sill: 250, use: wash, score: close(wc) })) return;
  const score = o => {
    const at = o.at.map((x, i) => x + o.n[i] * 410);
    if (!q.F.fits(at, o.n, 500, 500, true) || !q.F.clear(at, o.n, 500, 500)) return 100;
    return (o.s === stall.s ? 0 : 1) + o.mid;
  };
  const tap = q.wall('basin', 520, 300, 820, { segs: wall, front: 420, score, use: wash, more: { mirror: true, small: true } });
  if (!tap || !q.under(tap.at, tap.n, tap.w, tap.d, 2030)) return;
  const stand = (p, n) => q.F.fits(p, n, 490, 490, true) && q.F.clear(p, n, 490, 490);
  if (!stand(uses[1].at, uses[1].n)) return;
  // Where the shower opens across a narrow alcove, one can stand
  // a little off centre. Keep the standing point clear of the basin.
  const u = uses[0], t = side(u.n);
  if (!stand(u.at, u.n)) {
    const at = [130, -130].map(j => u.at.map((x, i) => x + t[i] * j)).find(p =>
      stand(p, u.n) && q.F.open([...q.F.pts, p]));
    if (!at) return;
    q.F.pts[point] = u.at = at;
    q.F.take(at, u.n, 500, 440, 2);
  }
  stall.v = tray.v;
  out[1].v = wc.v;
  c.out.splice(c.from, 2, ...out);
  c.uses.splice(c.uses.length - 2, 2, ...uses);
  c.F = q.F;
  return stall;
}
// A tub can take the only wall that fits a toilet. In a tight or
// incomplete bath try a second arrangement, keeping the normal suite
// until all three fittings have a clear approach from the doorway.
function compactBath(c, tub) {
  const wc = c.z.name === 'wc';
  if (c.H < 2075 || c.A < (wc ? 1.2 : 2.25) || c.room.seats?.length) return;
  const out = [], uses = [], q = new Room(c.P, c.z, c.room, rng(c.P.r.seed * 13 + c.z.id), c.t, out, uses);
  // A low wall under a roof can take a short fixture. Keep the
  // normal full-height walls first for a complete bath with a
  // tub so a low wall does not force a swap to a shower.
  const keep = tub?.kind === 'tub' && c.out.length - c.from >= 3;
  const walls = q.room.segs.filter(s => (!s.top || !keep) && !s.open.length && s.L >= 420);
  const mirror = walls.filter(s => !s.wins.length);
  if (!mirror.length) return;
  const clear = (o, w, d, at) => canStand(q, at, o.n) && uses.every(u => bodyClear(q, u.at, u.n));
  const fit = { front: 430, use: ['wash', 0, 1], segs: walls, prefer: clear, optional: true };
  const depth = wc ? 250 : 320;
  const basin = () => !!q.wall('basin', 420, depth, 820, { ...fit, segs: mirror, more: { mirror: true, small: true },
    score: o => q.under(o.at, o.n, 420, depth, 2030) ? o.mid : 100 });
  // Backtrack to another end of the wall before giving up on a size.
  function place(kind, w, d, h, options, count, next) {
    const tried = [];
    const score = o => tried.some(p => p.s === o.s && Math.abs(o.s0 - p.s0) < 160) ? 100 :
      corner(o) - Math.min(3, o.door / 1000);
    for (let i = 0; i < count; i++) {
      if (q.attempt(() => {
        const item = q.wall(kind, w, d, h, { ...fit, ...options, score });
        if (!item) return false;
        tried.push(item);
        return next();
      })) return true;
      if (tried.length <= i) break;
    }
    return false;
  }
  const toilet = () => place('toilet', 420, 660, 780, { sill: 250 }, 3, basin) ||
    place('toilet', 390, 520, 1000, { gap: 0, more: { hung: true } }, 3, basin);
  const keepTub = () => tub?.kind === 'tub' && place('tub', 1530, 700, 520,
    { gap: 2, sill: 300, more: { claw: false, shower: tub.shower, curtain: tub.curtain } }, 3, toilet);
  const complete = wc ? toilet() : keepTub() || place('shower', 760, 760, 2050, { gap: 2 }, 6, toilet);
  if (!complete) return;
  const previous = c.out.length - c.from;
  c.out.splice(c.from, previous, ...out);
  c.uses.splice(c.uses.length - previous, previous, ...uses);
  c.F = q.F;
  return out[0];
}
function bath(c) {
  const { A, R, old, t } = c, n = Math.min(c.W, c.D), far = o => -Math.min(3, o.door / 1000);
  let tub = null;
  if (A > 3) {
    // In a narrow bathroom run the aisle down the side of the doorway.
    // Keep at least 500 mm beyond the rim of a compact built-in tub.
    const claw = old && chance(R, .55), compact = !claw && n >= 700 + 2 + 500 && n < 760 + 2 + 500;
    const across = o => compact && c.doors.some(([x, z]) => (x - o.at[0]) * o.n[0] + (z - o.at[1]) * o.n[1] < 350);
    tub = c.wall('tub', claw ? 1520 : 1530, claw ? 740 : compact ? 700 : 760, claw ? 600 : 520, {
      front: 420, gap: claw ? 50 : 2, sill: 300,
      score: o => far(o) + (claw ? 0 : corner(o)) - o.win * .2 + (across(o) ? 1 : 0),
      more: { claw, shower: chance(R, .8), curtain: chance(R, .75) }, use: ['wash', 0, 1]
    });
  }
  const tray = n < 1500 ? 760 : 900;
  const shallow = n >= 710 + 2 + 500 && n < 760 + 2 + 500;
  if (!tub) tub = c.wall('shower', tray, shallow ? 710 : tray, 2050, {
    front: 400, gap: 2, score: o => far(o) + corner(o) + o.win * 3, use: ['wash', 0, 1]
  });
  c.wall('toilet', 480, 700, 780, { front: 430, sill: 250, score: o => corner(o) * 0.4 + far(o) * 0.3, use: ['wash', 0, 1] }) ??
    c.wall('toilet', 420, 660, 780, { front: 260, sill: 400, score: o => far(o) * 0.3, use: ['wash', 0, 1] });
  const wide = A > 5 && chance(R, 0.6);
  const prior = c.uses.slice(-2).filter(q => q.room === c.z.id && q.kind === 'wash' && !q.on);
  const clear = () => prior.every(q => bodyClear(c, q.at, q.n));
  const prefer = (o, w, d) => clear() && frontSpot(c, o, w, d);
  // Beside a shower, try the wall basin before keeping a
  // pedestal that crowds the approach to another fixture.
  const wash = (wide ? c.wall('vanity', 1050, 520, 850, { prefer, front: 450, sill: 100,
    score: o => o.win * 1.5, use: ['wash', 0, 1], more: { mirror: true } }) : null)
    ?? c.wall('basin', old ? 560 : 620, 460, 820, { prefer, optional: tub?.kind === 'shower', front: 420, sill: 60,
      score: o => o.win * 1.5 + offDoor(o) * 0.2, use: ['wash', 0, 1], more: { pedestal: old, mirror: true } })
    ?? c.wall('basin', 420, 320, 820, { prefer, front: 250, sill: 300,
      score: () => 0, use: ['wash', 0, 1], more: { mirror: true, small: true } });
  if (!wash) tub = handBasin(c, tub) ?? tub;
  const rest = c.out.length - c.from;
  if (rest < 3 || c.uses.slice(-rest).some(u => u.room === c.z.id && !bodyClear(c, u.at, u.n)))
    tub = compactBath(c, tub) ?? tub;
  if (A > 4.4) c.wall('shelf', 600, 260, 1500, { prefer: () =>
    c.uses.slice(-3).every(u => u.room !== c.z.id || bodyClear(c, u.at, u.n)), optional: true, front: 300, score: o => o.win * 3 + corner(o), more: { towels: true } }); if (tub) c.rug([tub.at[0] + tub.n[0] * (tub.d / 2 + 300), tub.at[1] + tub.n[1] * (tub.d / 2 + 300)], tub.n, 750, 480, 'mat'); void t;
}
function wc(c) { c.wall('toilet', 460, 690, c.old ? 780 : 780, { front: 380, sill: 250, score: o => -Math.min(3, o.door / 700) + o.mid, use: ['wash', 0, 1] }) ?? c.wall('toilet', 420, 660, 780, { front: 200, sill: 500, score: () => 0, use: ['wash', 0, 1] });
  // A small hand basin facing the entrance needs a place to turn.
  const end = c.z.basinNormal, depth = end ? 270 : Math.max(210, Math.min(330, Math.min(c.W, c.D) - 550));
  const tap = c.wall('basin', 440, depth, 820, { front: end ? 420 : 300, sill: 200, score: o => end ? 1 - dot(o.n, end) + o.mid : 0,
    use: ['wash', 0, 1], more: { mirror: true, small: true } });
  if (tap) sideBasin(c, tap);
  if (c.out.length - c.from < 2 || !tap || c.uses.slice(-2).some(u => u.room === c.z.id && !bodyClear(c, u.at, u.n)))
    compactBath(c);
}
// A short blank return behind a cramped WC can take a hand basin.
function sideBasin(c, tap) {
  const [wc, basin, extra] = c.mine();
  if (basin !== tap || extra || wc?.kind !== 'toilet' || wc.w !== 460 || c.H < 2050 || Math.abs(dot(tap.n, wc.n)) > .02) return;
  const wall = c.room.segs.find(s => s.L >= 370 && s.L < tap.w && !s.doors.length && !s.wins.length && !s.open.length && !s.top && dot(wc.n, s.n) > .99);
  if (!wall) return;
  const clear = (f, o, a, b) => {
    const p = o.at.map((x, i) => x + o.n[i] * (o.d / 2 + b) + side(o.n)[i] * a);
    return f.fits(p, o.n, 520, 520, true) && f.clear(p, o.n, 520, 520) && f.open([...f.pts, p]);
  };
  if ([-100, 0, 100].some(a => [270, 325, 380].some(b => clear(c.F, tap, a, b)))) return;
  const out = [], uses = [], q = new Room(c.P, c.z, c.room, rng(c.P.r.seed * 13 + c.z.id), c.t, out, uses);
  const use = ['wash', 0, 1], score = o => Math.hypot(o.at[0] - wc.at[0], o.at[1] - wc.at[1]) < 3 ? 0 : 100;
  const bowl = q.wall('toilet', wc.w, wc.d, wc.h, { segs: [wc.s], front: 380, use, score });
  if (!bowl || score(bowl)) return;
  const margin = (wall.L - 340) / 2;
  const end = { ...wall, a: wall.a.map((x, i) => x + wall.t[i] * margin), L: 340 };
  const sink = q.wall('basin', 340, 400, tap.h, { segs: [end], front: 420, use, more: { mirror: true, small: true } });
  if (!sink || !q.under(sink.at, sink.n, sink.w, sink.d, 2030)) return;
  // Keep a usable approach beside the return. A single grid point
  // may still be in the corner or on the wrong side of a jamb.
  if (![-1, 1].some(k => [100, 130].every(a => [310, 360].every(b => clear(q.F, sink, k * a, b))))) return;
  sink.s = wall; sink.s0 += margin; sink.s1 += margin;
  bowl.v = wc.v; sink.v = tap.v;
  c.out.splice(c.from, 2, ...out);
  c.uses.splice(c.uses.length - 2, 2, ...uses);
  c.F = q.F;
}
function laundry(c) {
  const p = c.wall('washer', 690, 720, 960, { front: 500, sill: 200, score: o => corner(o), use: ['wash', 0, 1] });
  // In a long utility room the path to the washer must pass
  // the dryer. Stack them at the far end if there is headroom.
  const long = Math.min(c.W, c.D) < 1450 && Math.max(c.W, c.D) > 3600 &&
    c.room.segs.every(s => !s.wins.length && !s.open.length);
  if (p && long && c.H >= 2000 && c.under(p.at, p.n, 690, 720, 2000)) p.h = 1840;
  else if (p) c.wall('dryer', 690, 720, 960, { front: 450, sill: 200, score: o => Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) / 700 });
  // A shallow wall return at the end of a narrow laundry may leave
  // neither straight segment wide enough. The tall machine draws a
  // front-loading pair. Reserve its backplate and a full standing spot.
  else if (c.H >= 2025 && Math.min(c.W, c.D) < 1220 && Math.max(c.W, c.D) >= 2000 &&
      c.room.segs.every(s => !s.wins.length && !s.open.length)) {
    const axis = c.W > c.D ? 0 : 1, run = Math.max(c.W, c.D);
    for (const sign of [1, -1]) {
      const n = [0, 0]; n[axis] = sign;
      const at = d => c.mid.map((v, j) => v + n[j] * (d - run / 2));
      const centre = at(480), stand = at(1190);
      if (!c.F.fits(centre, n, 690, 780) || !c.under(centre, n, 690, 780, 2000)) continue;
      const mark = c.F.mark();
      c.F.take(centre, n, 690, 780);
      if (!canStand(c, stand, n)) { c.F.back(mark); continue; }
      const pair = c.add('washer', centre, n, 690, 720, 1840, { back: true });
      c.use('wash', stand, [-n[0], -n[1]], 1, pair);
      break;
    }
  }
  // In a long laundry the only way to the washer runs past this shelf.
  // Leave at least 600 mm of aisle beside its 300 mm depth.
  const shelf = Math.min(c.W, c.D) >= 900 && c.wall('shelf', 800, 300, 1900, { front: 350, score: o => o.win * 3 });
  // Keep the utility sink. Put it beside the shelves so a person
  // can still pass both on the way to the washer.
  if (c.A > 4) c.wall('sink', 700, 560, 900, {
    front: long ? 560 : 450, sill: 100, use: ['wash', 0, 1],
    score: o => long && shelf ? -5 * (shelf.n[0] * o.n[0] + shelf.n[1] * o.n[1]) : -o.win,
  });
}
function garage(c) {
  const { R, z, room } = c, all = z.public || c.P.F.kind === 'parking', g = room.segs.flatMap(s => s.doors.filter(d => d.garage).map(d => ({ s, d }))); let left = z.cars ?? (all ? Math.max(1, Math.floor(c.A / 22)) : 1), n = 0; const dirs = g.length ? [g[0].s.n] : c.axes().slice(0, 2);
  for (const { s, d } of g) {
    const m = (d.s0 + d.s1) / 2, two = d.s1 - d.s0 > 3600 && left > 1;
    // In a short enclosed bay, leave space to walk to the driver's door.
    // The car stays within the width of the garage opening as it enters.
    const across = two ? [-1150, 1150] : z.bayDepth ? [0, 180, -180] : [0];
    const centres = z.bayDepth ? [z.bayDepth / 2 + 70, z.bayDepth / 2] : [3000, 7900, 4200];
    for (const e of across) for (const deep of centres) {
      if (left <= 0) break;
      const at = [s.a[0] + s.t[0] * (m + e) + s.n[0] * deep, s.a[1] + s.t[1] * (m + e) + s.n[1] * deep];
      if (!c.F.fits(at, s.n, 1850, 4500)) continue;
      const keep = c.F.mark(); c.F.take(at, s.n, 1850, 4500);
      if (!c.F.open(c.F.pts)) { c.F.back(keep); continue; }
      if (chance(R, 0.72)) c.add('car', at, [-s.n[0], -s.n[1]], 1800, 4450, 1480);
      else c.F.back(keep);
      left--; n++;
      if (deep !== 7900 && !all) break;
    }
  }
  if (all && left > 0 && c.A > 60) { const cars = c.rows('car', 1850, 4500, 1480, { n: dirs[0], across: 2550, along: [4900, 10400], first: 400, edge: 200, flip: true, most: Math.min(400, left) }), gone = Math.max(0.3, 1 - 70 / Math.max(1, cars.length)); for (const p of cars) if (chance(R, gone)) c.out.splice(c.out.indexOf(p), 1); } void n; c.wall('heater', 560, 560, 1650, { front: 300, score: o => corner(o) + o.win * 4 }); if (chance(R, 0.55)) { const p = c.wall('washer', 690, 720, 960, { front: 500, sill: 100, score: o => corner(o), use: ['wash', 0, 1] }); if (p) c.wall('dryer', 690, 720, 960, { front: 450, sill: 100, score: o => Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) / 700 }); } shelves(c, 3); if (chance(R, 0.5)) c.wall('bench', 1500, 600, 900, { front: 600, score: o => o.win * -0.3 + corner(o), use: ['work', 0, 1] }); for (let i = 0, k = Math.floor(R() * 3); i < k; i++) c.wall('bike', 1700, 560, 1050, { front: 200, score: o => o.mid }); for (let i = 0; i < 4; i++) c.loose('boxes', 450, 400, 400, { score: p => R() * 2 + Math.min(Math.abs(p[0] - c.F.b[0]), Math.abs(c.F.b[2] - p[0])) / 700, step: 300 });
}
function hall(c) { const { t, R, A } = c, n = Math.min(c.W, c.D); if (A > 3 && Math.max(c.W, c.D) > 2600) { const s = c.room.segs.reduce((a, q) => (q.L > a.L ? q : a), c.room.segs[0]); if (chance(R, 0.6)) c.rug(c.inner(c.mid) ?? c.mid, s.n, Math.min(s.L - 500, 3600), Math.min(700, n - 250), 'runner'); } if (n > 1500 || A > 9) c.wall('console', 900, 300, 800, { front: 600, score: o => corner(o) + o.win }); if (t && c.P.doors.some(d => d.kind === 'front' || d.kind === 'street' ? d.a === c.z.id || d.b === c.z.id : false)) { c.wall('hooks', 700, 140, 1700, { front: 300, score: o => o.door / 1500 + o.win * 3, more: { coats: true } }); c.wall('shoes', 700, 280, 260, { front: 250, score: o => o.door / 1500 }); } }
const ROOMS = {
  bed: c => { const all = c.P.zones.filter(z => z.home === c.z.home && z.name === 'bed'), i = all.indexOf(c.z), kids = c.t?.kids ?? 0, child = kids > 0 && i >= all.length - Math.min(kids, all.length - 1); bed(c, !child); if (child) { c.wall('toybox', 700, 420, 450, { front: 400, score: o => corner(o) }); bookcase(c, 1); } }, guest: c => bed(c), guestroom: c => { c.sleepers = 2; bed(c); if (c.A > 11) c.wall('tvstand', 1000, 400, 600, { front: 600, score: o => o.win + o.mid }); c.wall('basin', 520, 420, 820, { front: 420, score: o => o.win * 2 + corner(o), more: { mirror: true } }); },
  living, family: c => { living(c); c.wall('toybox', 700, 420, 450, { front: 400, score: o => corner(o) }); }, dining, kitchen, bath, wc, laundry, garage, hall, stairs: () => {}, ...SALES,
  studio: c => { if (c.z.cook) kitchen(c, true); const fold = () => { const p = c.wall('wallbed', 1500, 430, 2250, { front: 2000, score: o => corner(o) * 0.5 + o.win * 5 + offDoor(o), more: { places: 2 } }) ?? c.wall('wallbed', 1100, 430, 2250, { front: 1700, score: o => corner(o) * 0.5 + o.win * 5, more: { places: 1 } }); if (p) c.use('sleep', [p.at[0] + p.n[0] * (p.d / 2 + 700), p.at[1] + p.n[1] * (p.d / 2 + 700)], p.n, p.places, p).lie = [p.at[0] + p.n[0] * 1250, p.at[1] + p.n[1] * 1250]; return p; }; if (!(c.old && c.A < 30 && chance(c.R, 0.45) && fold())) bed(c) ?? fold();
    if (c.z.garageSide && c.z.step?.up > .22) {
      // Keep loose seating and potted plants out of the turn at the
      // top of a recessed entry stair.
      const [a, , b, d] = c.z.step.rect, side = c.z.garageSide;
      const x = side > 0 ? b : a;
      c.F.take([x, d + 320], [0, 1], 1440, 640, 2);
      c.F.take([x + side * 350, d - 380], [0, 1], 700, 760, 2);
    }
    if (c.z.garageSide) dining(c, true);
    const s = c.wall('sofa', 1500, 850, 800, { front: 600, gap: 40, sill: 260, score: o => offDoor(o) + o.mid, more: { places: 2 } }); if (s) c.seat(s, 2); else armchair(c);
    if (!c.z.garageSide) dining(c, true);
    bookcase(c, 1); c.wall('tvstand', 1100, 380, 500, { front: 500, score: o => o.win + o.mid }); },
  study: c => { desk(c); bookcase(c, c.t?.hobbies.includes('books') ? 4 : 2); if (c.A > 8) armchair(c); if (c.t?.hobbies.includes('sewing')) c.wall('desk', 1100, 550, 740, { front: 700, sill: 200, score: o => -o.win, more: { sewing: true } }); }, nook: c => { const p = c.wall('windowseat', Math.min(1400, Math.max(700, Math.min(c.W, c.D) - 100)), 480, 460, { front: 200, sill: 200, score: o => -o.win * 2 }); if (p) c.seat(p, 1); c.loose('plant', 350, 350, 900, { score: q => c.near(q) / 1000, dirs: [[0, 1]], step: 200 }); },
  closet: c => {
    // A walk-in needs a path to the far end. Where a rail and an
    // opposite shelf leave less than an aisle, reserve standing space
    // at each piece so later shelving cannot close that path.
    const long = Math.max(c.W, c.D), narrow = long >= 2400 && Math.min(c.W, c.D) < 520 + 320 + 600 + 30;
    shelves(c, 2, 'rail', Math.max(600, Math.min(1400, long - 200)), 520, 1750, narrow ? 560 : 250);
    shelves(c, 2, 'shelf', 700, 320, 1900, narrow ? 560 : 300);
  },
  pantry: c => { shelves(c, 5, 'shelf', 900, 320, 2000, 400); }, store: c => { shelves(c, Math.min(10, 1 + c.A / 5), 'shelf', 1000, 420, 1900, 500); for (let i = 0; i < Math.min(9, c.A / 3); i++) c.loose('boxes', 450, 400, 450, { score: () => c.R() * 3, step: 300 }); if (chance(c.R, 0.3)) c.wall('bike', 1700, 560, 1050, { front: 200, score: o => o.mid }); },
  common: c => { const s = c.wall('sofa', 2000, 900, 800, { front: 700, gap: 40, sill: 260, score: o => o.mid, more: { places: 3 } }); if (s) c.seat(s, 3); armchair(c); c.loose('table', 1400, 1700, 750, { score: q => Math.hypot(q[0] - c.mid[0], q[1] - c.mid[1]) / 900, use: p => { p.d = 800; } }); },
  lobby: c => { if (c.z.desk) return reception(c); if (c.z.k === c.P.ent.k) { c.wall('mailboxes', Math.min(1500, 400 + c.P.homes.length * 60), 160, 1500, { front: 500, score: o => o.door / 3000 + o.win * 3 }); if (c.A > 9) { const b = c.wall('bench', 1200, 420, 460, { front: 500, score: o => o.mid }); if (b) c.seat(b, 2, 'wait'); } } }, corridor: c => { const s = c.room.segs.reduce((a, q) => (q.L > a.L ? q : a), c.room.segs[0]); c.rug(c.inner(c.mid) ?? c.mid, s.n, Math.max(600, s.L - 700), 900, 'runner'); if (c.z.k === c.P.ent.k) c.wall('mailboxes', Math.min(1500, 400 + c.P.homes.length * 60), 160, 1500, { front: 400, score: o => o.door / 3000 + o.win * 3 }); },
};
