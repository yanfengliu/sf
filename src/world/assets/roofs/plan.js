// What stands on the roof of a house and where: a pure function of its record, the same on every visit. No three.js: the worker, Node and the page ask here.
// The kind of house says what there is: old wooden flats have a flue for the stove of every floor, one beside the other at the light well, a chimney at the wall to the neighbour, skylights over stairs and baths; new flats have machines in a row and terraces; shops have the fans of their kitchens; and so on. The seed says which of it, how much and where.
// Studied from photographs of the roofs of North Beach taken from Coit Tower and from the aerial pictures of Russian Hill.
import { clamp, rng } from '../../buildings/geo.js';
import { Floor, WALL, rect } from './floor.js';
import { KINDS, NUMBER } from './kinds.js';
import { SORT, chinatown, fallOf, kindOf, sortOf } from './coat.js';

export { SORT, chinatown, sortOf };
const SUTRO = [-2973, 5194]; // old aerials look at the mast on the hill in the west
// Every part of the plan draws its chances from a row of its own, so that a new rule for one does not move everything else. The numbers choose among cities that are all alike in kind.
export const SALT = { step: 397, seen: 11, sun: 12, way: 1, deck: 735, light: 3, flue: 15, pipe: 5, slope: 6, dish: 7, machine: 8, odds: 9, lay: 10, china: 13, plant: 17, bare: 2402, loose: 226 };
const LIT = { ROOM: 1, STAIR: 2, STRINGS: 3 }; // a skylight over the stairs of a house of flats is lit all night, one over a room when its people are at home; strings of lamps shine on what stands below them

export function planOf(r) {
  const out = { things: [], lines: [], strings: [], decks: [], spots: [], fall: [0, 1], drain: null, sinks: [], pools: [], mend: null }; if (r.gone || r.o2?.traced || !r.ring?.length) return out;
  const F = new Floor(r), row = k => rng(r.seed * 71 + 29 + k * 1013); let R = row(SALT.way); const one = l => l[Math.floor(R() * l.length)], span = (a, b) => a + (b - a) * R(), { edges, area, pitched } = F, old = (r.year ?? 1915) < 1942, homes = clamp(r.un ?? 1, 1, 400), floors = clamp(r.fl ?? 2, 1, 40), china = chinatown(r), sort = kindOf(r), flats = sort === SORT.FLATS || china && floors > 2; Object.assign(out, { sort, area, pitched, floor: F, china });
  const tiny = area + pitched < 9; if (tiny && !F.seen.length) return out;

  // ---- four ways to find a place
  const thing = (k, u, v, y, a, s, q, o = {}) => { const t = { k, name: KINDS[k].name, u, v, y, a, s, q, seed: R(), ...o }; out.things.push(t); return t; };
  // Puts a thing down where it fits. s: how much broader, higher and deeper than its model.
  const put = (name, u, v, a, { s = [1, 1, 1], gap, m = WALL + 0.06, dye } = {}) => { const k = NUMBER[name], K = KINDS[k], q = rect(u, v, K.w * s[0], K.d * s[2], a), y = F.fits(q, m, gap ?? K.gap); if (y === null) return null; q.gap = K.gap; F.take(q, y, K.h * s[1]); return thing(k, u, v, y, a, s, q, { dye }); };
  // Tries places on edges of the given kinds. off: how far from the edge its back stands. Fronts come last: nobody puts a pipe where the street sees it.
  const LIKE = { well: 3.2, p: 1.3, a: 1.1, o: 1.2, drop: 0.5, wall: 0.5, f: 0.05 }, hold = edges.filter(e => e.L > 0.9), edge = like => { let sum = 0; const w = hold.map(e => { const v = (like[e.k] ?? 0) * Math.min(9, e.L) * (e.over > 3 && e.k === 'p' ? 0.7 : 1); sum += v; return v; }); if (!sum) return null; let x = R() * sum; for (let i = 0; i < hold.length; i++) if ((x -= w[i]) <= 0) return hold[i]; return hold.at(-1); };
  const atEdge = (name, { like = LIKE, off = 0.06, tries = 9, turn = 0, back = 0.12, stray = 0.9, ...o } = {}) => { const K = KINDS[NUMBER[name]]; for (let i = 0; i < tries; i++) { const e = edge(like); if (!e) return null; const half = K.w * (o.s?.[0] ?? 1) / 2 + 0.15, d = WALL + off + K.d * (o.s?.[2] ?? 1) / 2 + R() * R() * stray; if (e.L < half * 2) continue; const s = span(half, e.L - half), p = F.by(e, s, d); if (F.front.of(...p) < F.front.depth * back && F.front.depth > 7) continue; const t = put(name, ...p, F.turnTo(e) + turn, o); if (t) { t.e = e; t.at = s; return t; } } return null; };
  // Anywhere on the open roof, seldom near the street. where: share of the depth of the house, from and to.
  const open = (name, { where = [0.2, 1], turn = null, tries = 12, ...o } = {}) => { const P = F.points; for (let i = 0; i < tries && P.length; i++) { const p = P[Math.floor(R() * P.length)]; if (p[3] < where[0] || p[3] > where[1]) continue; const t = put(name, p[0] + span(-0.4, 0.4), p[1] + span(-0.4, 0.4), turn ?? one([0, Math.PI / 2]), o); if (t) return t; } return null; };
  // Beside something that stands already.
  const beside = (t, name, { far = [0.1, 0.7], turn = null, tries = 8, ...o } = {}) => { if (!t) return null; const K = KINDS[NUMBER[name]]; for (let i = 0; i < tries; i++) { const side = one([[1, 0], [-1, 0], [1, 0], [-1, 0], [0, -1], [0, 1]]), x = side[0] * (t.q.hw + K.w / 2 + span(...far)) + (side[0] ? 0 : span(-0.4, 0.4)), z = side[1] * (t.q.hd + K.d / 2 + span(...far)) + (side[1] ? 0 : span(-0.15, 0.15)), n = put(name, t.u + x * t.q.c + z * t.q.s, t.v + z * t.q.c - x * t.q.s, turn ?? t.a, o); if (n) { n.e = t.e; return n; } } return null; };
  // On a slope. flush: it lies on the slope, its +z down the hill; else it stands upright. sun: only on slopes that look south.
  const lean = (name, { where = [0.25, 1], s = [1, 1, 1], flush = false, tries = 14, gap, m = 0.25, high = 0, sun = false } = {}) => {
    const P = F.leaning, k = NUMBER[name], K = KINDS[k]; let best = null; for (let i = 0; i < tries && P.length; i++) {
      const p = P[Math.floor(R() * P.length)], sl = p[2], g = Math.hypot(sl.p[0], sl.p[1]); if (p[3] < where[0] || p[3] > where[1] || flush && (g < 0.05 || g > 1.6)) continue; if (sun && !(sunny(sl.p) > 0.35)) continue;
      const a = flush ? Math.atan2(-sl.p[0], -sl.p[1]) : one([0, Math.PI / 2]), q = rect(p[0] + span(-0.3, 0.3), p[1] + span(-0.3, 0.3), K.w * s[0], K.d * s[2] / (flush ? Math.hypot(1, g) : 1), a), f = F.leans(q, m, gap ?? K.gap); if (!f) continue; if (!best || f.y > best.f.y) best = { f, q, a, g }; if (!high || i > high) break; }
    if (!best) return null; const { f, q, a, g } = best; q.gap = K.gap; F.take(q, f.y, K.h * s[1]); return thing(k, q.u, q.v, f.y, a, s, q, { tilt: flush ? Math.atan(g) : 0, lean: 1 }); };
  const sunny = p => (p[0] * Math.sin(r.a) - p[1] * Math.cos(r.a)) / (Math.hypot(p[0], p[1]) || 1); // how far a slope looks south, where z grows
  const south = az => -az * Math.PI / 180 - r.a, tall = (a, b) => [1, span(a, b), 1], few = (n, p) => { let c = 0; for (let i = 0; i < n; i++) if (R() < p) c++; return c; };

  // ---- the fall of the roof: mostly away from the street, and at its low end a drain with a strainer of cast iron
  const D = rng(r.seed * 37 + 5); D(); D(); out.fall = fallOf(r, F.front.n); out.drain = null; // its first two chances have said which way
  if (area > 34 && D() < 0.78) { const P = F.points.map(p => [p[0] * out.fall[0] + p[1] * out.fall[1], p]), most = Math.max(...P.map(p => p[0])), low = P.filter(p => p[0] > most - 1.3); for (let i = 0; i < 9 && !out.drain; i++) { const p = low[Math.floor(D() * low.length)][1], t = put('roof_drain', p[0] + (D() - 0.5) * 0.4, p[1] + (D() - 0.5) * 0.4, D() * 6, { m: WALL + 0.2 }); if (t) out.drain = [t.u, t.v]; } }
  if (out.drain) out.sinks.push(out.drain); if (area > 420) for (let i = 1, n = Math.min(12, Math.round(area / 380)); i < n; i++) for (let k = 0; k < 8; k++) { const p = F.points[Math.floor(D() * F.points.length)]; if (!p || out.sinks.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 11)) continue; const t = put('roof_drain', p[0], p[1], D() * 6, { m: WALL + 0.8 }); if (t) { out.sinks.push([t.u, t.v]); break; } } // a large roof has several

  // ---- what the laser scan has seen on this roof stands where it was seen, as the thing that it probably is: pipes and chimneys, skylights, heads of stairs, machines, panels
  R = row(SALT.seen); for (const q of [...F.seen].sort((a, b) => b.hw * b.hd - a.hw * a.hd)) seen(q); if (tiny) { dye(); return out; }
  // ---- ways up: a hatch where no shed of the stairs stands
  if (area > 24 && !F.sheds.length && !out.hatch && R() < (floors > 1 ? 0.86 : sort > 3 ? 0.8 : 0.4)) { const guard = (r.year ?? 0) > 1975 || R() < (sort > 3 ? 0.4 : 0.14); out.hatch = open(guard ? 'hatch_rail' : 'roof_hatch', { where: [0.3, 0.8], tries: 20 }) ?? open('roof_hatch', { tries: 20 }); }
  // ---- the plant of large houses. It comes before all smaller things, because it needs the most room
  R = row(SALT.plant); if (area > 150 && sort !== SORT.WOOD && sort !== SORT.ROW) plant();
  // ---- terraces of their own, where the house has made none; the more one sees from up there, the more of them
  R = row(SALT.deck); if (!F.tops.decks.length && !r.rm?.some(m => m[3] === 3)) terrace(out, F, R, r, sort, china, put, thing);
  // ---- tall houses of flats whose upper floors stand back: whoever lives there walks out onto the step
  R = row(SALT.step); if (sort === SORT.FLATS) steps(out, F, R, r, put, thing);
  const lived = !!(out.decks.length || F.tops.decks.length), homely = sort < 4, dwell = sort === SORT.WOOD || sort === SORT.ROW;

  // ---- light from above. Over the stairs and the baths: one, or two and three in a row
  R = row(SALT.light);
  const lightAt = (name, s, o = {}) => { const t = o.lean ? lean(name, { s, flush: true, gap: 0.2, m: 0.35 }) : open(name, { s, tries: 14, ...o }); if (t) t.lit = flats || floors > 2 && R() < 0.5 ? LIT.STAIR : LIT.ROOM; return t; };
  if (area > 22) {
    const lights = sort === SORT.ROW ? (R() < 0.8) + (R() < 0.35) : sort === SORT.CONDO ? (R() < 0.6) + (R() < 0.4) : sort === SORT.OFFICE ? few(3, 0.3) : (R() < 0.78) + (R() < 0.4) + (R() < 0.2) + Math.floor(area / 320);
    const there = out.things.filter(t => KINDS[t.k].group === 'light').length; for (let i = there; i < Math.min(5, lights); i++) {
      const dome = R() < ((r.year ?? 0) > 1960 || sort > 3 ? 0.6 : 0.34), name = dome ? 'skylight_dome' : R() < 0.36 && area > 60 ? 'skylight_pitched' : 'skylight_flat', s = dome ? [span(0.75, 1.25), 1, span(0.75, 1.25)] : name === 'skylight_flat' ? [span(0.9, 1.6), 1, span(0.75, 1.35)] : [span(0.7, 1.05), span(0.8, 1), span(0.65, 1.15)]; const t = lightAt(name, s); if (!t) continue;
      if (R() < 0.27) { const K = KINDS[t.k], step = K.w * s[0] + span(0.35, 0.9), n = R() < 0.4 ? 3 : 2; for (let j = 1; j < n; j++) { const b = put(name, t.u + step * j * t.q.c, t.v - step * j * t.q.s, t.a, { s }); if (!b) break; b.lit = t.lit; } }
    }
    // Workshops and halls: a whole field of them
    if (sort === SORT.WORKS && area > 260) { const t = lightAt(one(['skylight_dome', 'skylight_pitched', 'skylight_flat']), [1.25, 1, 1.3], { where: [0.05, 0.6], tries: 24 }); if (t) { const K = KINDS[t.k], sx = K.w * 1.25 + span(2.2, 4.5), sz = K.d * 1.3 + span(2.2, 4.5); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (i || j) { const x = i * sx, z = j * sz, b = put(t.name, t.u + x * t.q.c + z * t.q.s, t.v + z * t.q.c - x * t.q.s, t.a, { s: t.s }); if (b) b.lit = t.lit; } } }
    if (sort !== SORT.WOOD && R() < 0.12) open('skylight_tube');
  }
  R = row(SALT.flue); if (homely && area > 9) {
    // ---- chimneys at the walls to the neighbours, on old houses
    const chim = old ? sort === SORT.ROW ? +(R() < 0.75) : (R() < 0.62) + (R() < 0.3) : +(R() < 0.12); for (let i = out.things.filter(t => KINDS[t.k].group === 'chimney').length; i < chim; i++) atEdge(sort === SORT.ROW ? one(['chimney_stucco', 'chimney_stucco', 'chimney_brick', 'chimney_metal']) : one(['chimney_brick', 'chimney_brick', 'chimney_brick', 'chimney_stucco', 'chimney_metal']), { like: { p: 2, a: 1.4, o: 0.6, well: 0.3 }, off: -0.02, s: [span(0.85, 1.1), span(0.75, 1.12), span(0.9, 1.1)] });
    // ---- the flues of kitchens and boilers. In a house of flats one lies over the other, so their flues come out side by side
    const stacks = sort === SORT.FLATS ? clamp(Math.round(homes / floors * 0.8), 2, 9) : sort === SORT.WOOD ? clamp(Math.round(area / 75 + span(-0.4, 0.6)), 1, 4) : 1 + (R() < 0.3);
    for (let i = 0; i < stacks; i++) {
      const c = R(), f = floors >= 3 ? 'flue_trio' : floors === 2 ? 'flue_twin' : 'flue_furnace', name = sort === SORT.ROW ? c < 0.45 ? 'flue_furnace' : c < 0.8 ? 'flue_heater' : 'flue_clay' : sort === SORT.CONDO ? c < 0.5 ? 'flue_heater' : c < 0.7 ? 'flue_twin' : 'vent_mushroom' : c < 0.42 ? f : c < 0.56 ? 'flue_clay' : c < 0.68 ? 'flue_tees' : c < 0.8 ? 'flue_furnace' : c < 0.92 ? 'flue_group' : 'flue_heater';
      const t = atEdge(name, { s: [1, name.startsWith('flue_t') || name === 'flue_clay' ? span(0.7, 1.12) : span(0.8, 1.1), 1] }) ?? open('flue_heater', { s: tall(0.85, 1.15) }); if (!t) continue; t.warm = 1; if (name === 'flue_clay' && R() < 0.6) beside(t, 'flue_clay', { far: [0.12, 0.3], s: tall(0.7, 1.05) });
      for (let j = 0, n = 1 + (R() < 0.7) + (R() < 0.35); j < n; j++) beside(t, one(['vent_pipe', 'vent_pipe', 'vent_pipe_white', 'vent_pipe_tall', 'vent_mushroom', 'vent_gooseneck']), { far: [0.12, 1.1], s: tall(0.6, 1.5) });
    }
  }
  // ---- the pipes that air the drains stand about by themselves
  R = row(SALT.pipe);
  const drains = sort > 3 ? 3 + few(4, 0.5) + Math.floor(area / 220) : Math.round(clamp(1 + homes * 0.5, 1, sort === SORT.FLATS ? 16 : 5) * span(0.7, 1.3));
  if (area > 9) for (let i = 0; i < Math.min(24, drains); i++) { const t = R() < 0.55 ? atEdge(one(['vent_pipe', 'vent_pipe_white', 'vent_pipe_tall', 'vent_pipe']), { off: 0.1, s: tall(0.6, 1.6) }) : open(one(['vent_pipe', 'vent_pipe', 'vent_pipe_white', 'vent_pipe_tall', 'vent_box', 'vent_mushroom']), { s: tall(0.6, 1.5) }); if (t && R() < 0.35) beside(t, one(['vent_pipe', 'vent_pipe_white']), { far: [0.15, 0.6], s: tall(0.6, 1.3) }); }
  if (area > 30 && R() < 0.3) open(one(['vent_box', 'vent_mushroom', 'vent_turbine', 'vent_gooseneck']));
  // A turbine for every bay of a workshop, in line
  if (sort === SORT.WORKS && R() < 0.6) { const t = open('vent_turbine', { s: [1.3, 1.3, 1.3] }); if (t) for (let j = 1, d = span(3.5, 6); j < 5; j++) if (!put('vent_turbine', t.u + d * j * t.q.c, t.v - d * j * t.q.s, t.a, { s: t.s })) break; }

  // ---- slopes: a chimney through the roof, pipes near the ridge, windows and panels lying on it
  R = row(SALT.slope); if (pitched > 14) {
    if (homely && old && R() < 0.72) lean(one(['chimney_brick', 'chimney_brick', 'chimney_stucco', 'chimney_metal']), { s: [span(0.8, 1), span(0.75, 1.05), span(0.85, 1)], high: 5, gap: 0.2 });
    for (let i = 0, n = 1 + few(3, 0.55) + Math.floor(pitched / 130); i < n; i++) { const t = lean(one(['vent_pipe', 'vent_pipe', 'vent_pipe_tall', 'vent_pipe_white', 'flue_heater', 'vent_gooseneck']), { s: tall(0.7, 1.2), high: 3 }); if (t && t.name === 'flue_heater') t.warm = 1; }
    if (R() < 0.45) for (let i = 0, n = 1 + few(3, 0.5); i < n; i++) lean('vent_box', { flush: true, s: [0.85, 0.6, 0.85], high: 6, where: [0.1, 1] });
    if (R() < 0.34) for (let i = 0, n = 1 + few(2, 0.45); i < n; i++) lightAt('skylight_flat', [span(0.8, 1.35), 1, span(0.7, 1)], { lean: 1 });
    if (homely && R() < 0.2) { const t = lean('satellite_dish', { tries: 10 }); if (t) { t.a = south(one([139, 151, 165])); t.air = 1; } }
    if (!F.tops.suns.length && R() < 0.07) { const t = lean('solar_flush', { flush: true, sun: true, tries: 24, m: 0.4, where: [0, 1] }); if (t) field(t, 'solar_flush', 1.045, 1.725 / Math.hypot(1, Math.tan(t.tilt)), 3 + few(3, 0.5), 2 + few(1, 0.4)); }
  }
  // Parts in one line that touch one another, along the depth (or the width) of the first: all of them find room, or none. list: [[name, scale]]
  function train(list, u, v, a, { gap = 0.4, m = WALL + 0.3, dye, across = false } = {}) {
    const K = list.map(([n]) => KINDS[NUMBER[n]]), long = i => across ? K[i].w * list[i][1][0] : K[i].d * list[i][1][2], broad = i => across ? K[i].d * list[i][1][2] : K[i].w * list[i][1][0], L = list.reduce((n, _, i) => n + long(i), 0), B = Math.max(...list.map((_, i) => broad(i))), all = across ? rect(u, v, L, B, a) : rect(u, v, B, L, a), y = F.fits(all, m, gap); if (y === null) return null;
    let at = -L / 2; const things = list.map(([n, s], i) => { const d = at + long(i) / 2, q = rect(u + d * (across ? all.c : all.s), v + d * (across ? -all.s : all.c), K[i].w * s[0], K[i].d * s[2], a); at += long(i); q.gap = K[i].gap; F.take(q, y, K[i].h * s[1]); return thing(NUMBER[n], q.u, q.v, y, a, s, q, { dye }); }); return { things, all, y };
  }
  // Towers that cool the water of tall houses, in a row; the long machines that make the air, each with a piece of duct; around some of them a screen; at the edge now and then the aerials of a telephone company.
  function plant() {
    const large = sort === SORT.OFFICE || sort === SORT.PUBLIC, dye = one(KINDS[NUMBER.air_handler].dyes), axis = one([0, Math.PI / 2]), anywhere = (tries, fn) => { const P = F.points; for (let i = 0; i < tries && P.length; i++) { const p = P[Math.floor(R() * P.length)], t = p[3] > 0.1 && fn(p[0] + span(-0.4, 0.4), p[1] + span(-0.4, 0.4)); if (t) return t; } return null; }, groups = [];
    if ((large && (floors > 4 || area > 1000) || floors > 8) && R() < 0.86) { const n = 1 + (R() < 0.7) + (area > 600 && R() < 0.5) + (area > 1500 && R() < 0.5), f = span(0.82, area > 700 ? 1.35 : 1.05), list = Array.from({ length: n }, () => ['cooling_tower', [f, f, f]]), g = anywhere(36, (u, v) => train(list, u, v, axis, { dye, across: true, gap: 0.8 })) ?? anywhere(24, (u, v) => train(list.slice(0, 1), u, v, axis, { dye, across: true, gap: 0.6 })); if (g) groups.push(g); }
    for (let i = 0, n = large ? clamp(Math.floor(area / 800 + R() * 0.9), 0, 5) : area > 420 && R() < 0.5 ? 1 : 0; i < n; i++) { const pieces = Math.floor(R() * 3.4), s = [span(0.88, 1.15), span(0.84, 1.1), span(0.6, 1.3)], list = [['air_handler', s], ...Array.from({ length: pieces }, () => ['duct_trunk', [span(0.9, 1.1), 1, 1]]), ...(pieces || R() < 0.5 ? [['duct_drop', [1, 1, 1]]] : [])], g = anywhere(30, (u, v) => train(list, u, v, axis + (R() < 0.75 ? 0 : Math.PI / 2) + (R() < 0.5 ? Math.PI : 0), { dye })) ?? anywhere(20, (u, v) => train([['air_handler', [0.9, 0.9, 0.55]]], u, v, axis, { dye })); if (!g) break; groups.push(g); }
    for (const g of groups) for (const t of g.things) if (!t.name.startsWith('duct')) t.hum = 1;
    for (const g of groups) if (R() < (large ? 0.34 : 0.6)) screen(g.all, g.y, one(KINDS[NUMBER.screen_panel].dyes));
    if ((floors > 3 || r.h > 13) && R() < 0.17) for (let i = 0, n = 1 + (R() < 0.6) + (R() < 0.3), s = span(0.85, 1.05); i < n; i++) atEdge('cell_panels', { like: { p: 0.6, a: 1, o: 1.2, f: 0.7, drop: 0.4 }, off: 0.12, back: 0, stray: 0, s: [s, s, s], tries: 14 });
  }
  // A screen all round, a step away from the machines, its ribs outwards, with one panel left out for the door: whole or not at all.
  function screen(all, y, dye) {
    const K = KINDS[NUMBER.screen_panel], m = span(0.75, 1.3), X = all.hw + m, Z = all.hd + m, door = Math.floor(R() * 4), first = R() < 0.5, found = [], h = span(0.8, 1.15);
    for (const [side, x, z] of [[0, 0, -Z], [1, X, 0], [2, 0, Z], [3, -X, 0]]) { const L = 2 * (side % 2 ? Z : X), n = Math.max(2, Math.round((L - 0.2) / K.w)), l = (L - 0.2) / n; for (let j = 0; j < n; j++) { if (side === door && j === (first ? 0 : n - 1)) continue; const d = (j + 0.5) * l + 0.1 - L / 2, px = x + (side % 2 ? 0 : d), pz = z + (side % 2 ? d : 0), q = rect(all.u + px * all.c + pz * all.s, all.v + pz * all.c - px * all.s, l, K.d, all.a - side * Math.PI / 2), level = F.fits(q, WALL + 0.1, 0.05); if (level === null || Math.abs(level - y) > 0.02) return; found.push([q, l]); } }
    for (const [q, l] of found) { q.gap = 0; F.take(q, y, K.h * h); thing(NUMBER.screen_panel, q.u, q.v, y, q.a, [l / K.w, h, 1], q, { dye }); }
  }
  // More of the same panels over and on, row by row, as long as they lie wholly on the same slope.
  function field(t, name, sx, sz, nx, nz) { let n = 1; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (!i && !j) continue; const x = i * sx, z = -j * sz, K = KINDS[t.k], q = rect(t.u + x * t.q.c + z * t.q.s, t.v + z * t.q.c - x * t.q.s, K.w - 0.03, K.d / Math.hypot(1, Math.tan(t.tilt)) - 0.03, t.a), f = F.leans(q, 0.2, 0); if (!f) continue; F.take(q, f.y, K.h); thing(t.k, q.u, q.v, f.y, t.a, t.s, q, { tilt: t.tilt, lean: 1 }); n++; } return n; }

  // ---- dishes look at the satellites over the south-east, old aerials at the mast on the hill
  R = row(SALT.dish); if (area > 16) {
    if (sort !== SORT.OFFICE) for (let i = 0, n = sort === SORT.FLATS ? Math.floor(R() * R() * clamp(homes / 3, 1, 8)) : sort > 3 ? few(1, 0.25) : (R() < 0.3) + (R() < 0.12) + (china ? (R() < 0.4) : 0); i < n; i++) { const block = R() < 0.4, name = block ? 'dish_blocks' : 'satellite_dish', turn = south(one([139, 139, 151, 165]) + span(-2, 2)), last = out.things.findLast(t => t.name === 'satellite_dish' || t.name === 'dish_blocks'); const t = i && R() < 0.65 ? beside(last, name, { far: [0.05, 0.5], turn }) : placeTurned(name, turn); if (t) t.air = 1; }
    if (homely && R() < (old ? 0.2 : 0.06)) { const az = Math.atan2(SUTRO[0] - r.o[0], -(SUTRO[1] - r.o[1])), t = placeTurned('aerial', -az - r.a + Math.PI / 2 + span(-0.2, 0.2)); if (t) t.air = 1; }
  }
  // ---- panels on one roof in twelve that has none yet, over the back half where nobody walks
  R = row(SALT.sun); if (homely && area > 45 && !out.decks.length && !F.tops.suns.length && !out.things.some(t => t.name === 'solar_tilt') && R() < 0.1) { let best = null; for (let i = 0; i < 40; i++) { const p = F.points[Math.floor(R() * F.points.length)], w = one([3.6, 5.3, 7.1]), d = one([1.2, 2.5, 3.8, 5.1]), turned = Math.abs(Math.sin(Math.round((-Math.PI - r.a) / (Math.PI / 2)) * Math.PI / 2)) > 0.5, q = rect(p[0], p[1], turned ? d : w, turned ? w : d, 0); if (w * d > area * 0.42 || best && w * d <= best.hw * best.hd * 4) continue; if (F.fits(q, 0.4, 0.25) !== null) best = q; } if (best) panels(best); }
  // ---- machines
  R = row(SALT.machine);
  if (homely && area > 20 && (sort === SORT.CONDO || R() < (sort === SORT.FLATS ? 0.3 : china ? 0.3 : 0.1))) for (let i = 0, n = sort === SORT.CONDO ? 1 + Math.floor(R() * Math.min(5, homes)) : 1 + (R() < 0.3), t = null; i < n; i++) { const name = sort === SORT.CONDO && R() < 0.6 ? 'hvac_unit' : 'ac_split', dye = t?.dye ?? one(KINDS[NUMBER.ac_split].dyes); t = t ? beside(t, KINDS[t.k].name, { far: [0.3, 0.5], dye }) : atEdge(name, { off: 0.25, dye }) ?? open(name, { dye }); if (!t) break; }
  if (!homely && area > 24) {
    const hot = sort === SORT.SHOP && (r.shops?.some?.(s => /food|cafe|rest|bar|pizza|bakery|noodle|tea/i.test(s?.trade ?? s?.kind ?? '')) || R() < (china ? 0.75 : 0.5)), big = Math.min(6, Math.round(area / 260));
    for (let i = 0, n = sort === SORT.SHOP ? +(R() < 0.45) + (area > 200) : sort === SORT.WORKS ? few(2, 0.4) : 1 + big, t = null; i < n; i++) { const dye = t?.dye ?? one(KINDS[NUMBER.rtu].dyes); t = (t && beside(t, 'rtu', { far: [0.8, 1.6], dye })) || open('rtu', { dye, tries: 16, where: [0.25, 1] }); if (t) t.hum = 1; }
    if (hot) for (let i = 0, n = 1 + few(2, 0.4); i < n; i++) { const t = open('fan_upblast', { where: [0.4, 1] }); if (!t) break; t.greasy = 1; if (R() < 0.35) beside(t, 'duct_elbow', { far: [0.3, 0.8] }); }
    if (hot || R() < 0.3) for (let i = 0, n = 1 + few(2, 0.5), t = null; i < n; i++) t = (t && beside(t, 'cooler_unit', { far: [0.25, 0.5], dye: t.dye })) || atEdge('cooler_unit', { off: 0.2, dye: one(KINDS[NUMBER.cooler_unit].dyes) });
    for (let i = 0, n = few(4, 0.45); i < n; i++) atEdge(one(['ac_split', 'ac_split', 'hvac_unit']), { off: 0.25, dye: one(KINDS[NUMBER.ac_split].dyes) }); for (let i = 0, n = few(3, 0.45); i < n; i++) open(one(['vent_mushroom', 'vent_box', 'vent_turbine', 'vent_gooseneck'])); if (R() < 0.5) { const t = atEdge(one(['flue_furnace', 'flue_heater', 'flue_twin'])); if (t) t.warm = 1; }
  }
  // Slabs to walk on, from the door or the hatch to the machines, straight along the walls: gravel and foil are not made for shoes
  { const W = rng(r.seed * 59 + 11); if (area > (homely ? 200 : 140) && W() < (homely ? 0.16 : 0.5)) { const shed = F.sheds[0], from = shed ? [shed.u - shed.hw - 0.6, shed.v] : out.hatch ? [out.hatch.u + out.hatch.q.hw + 0.5, out.hatch.v] : null, k = NUMBER.walk_pad, K = KINDS[k]; let left = 70; const pad = (u, v, a) => { const q = rect(u, v, K.w, K.d, a), y = left > 0 ? F.fits(q, WALL, 0.03) : null; if (y === null) return; left--; q.gap = 0; F.take(q, y, K.h); out.things.push({ k, name: K.name, u, v, y, a, s: [1, 1, 1], q, seed: W(), piece: 1 }); };
    if (from) for (const t of out.things.filter(t => !t.lean && !t.piece && /plant|machine/.test(KINDS[t.k].group) && !/duct|screen/.test(t.name)).sort((a, b) => b.q.r - a.q.r).slice(0, 3)) { const du = t.u - from[0], dv = t.v - from[1], turn = W() < 0.5; if (Math.abs(du) + Math.abs(dv) > 60) continue; for (let i = 0, n = Math.floor(Math.abs(du) / 0.98); i <= n; i++) pad(from[0] + Math.sign(du) * i * 0.98, turn ? from[1] : t.v, Math.PI / 2); for (let i = 0, n = Math.floor(Math.abs(dv) / 0.98); i <= n; i++) pad(turn ? t.u : from[0], from[1] + Math.sign(dv) * i * 0.98, 0); } } }
  // ---- what people carry up and leave there
  R = row(SALT.odds);
  if (area > 20 && (lived || china) && sort < (china ? 6 : 5)) for (let i = 0, n = china ? Math.floor(R() * 4.4) : Math.floor(R() * 3); i < n; i++) { const t = atEdge(one(china ? ['pots_herbs', 'pots_herbs', 'pots_herbs', 'pot_shrub', 'buckets', 'folding_chair', 'planter_long', 'stool'] : ['pot_shrub', 'planter_long', 'pots_herbs']), { off: 0.08, like: { p: 1, a: 1, o: 1, f: 0.5, wall: 1 }, back: 0, stray: 0.5 }); if (t && china && R() < 0.5) beside(t, one(['pots_herbs', 'pot_shrub', 'buckets', 'stool']), { far: [0.03, 0.3] }); }
  if (area > 20 && R() < 0.13) (R() < 0.5 ? atEdge : open)(one(['ladder_flat', 'boards', 'boards', 'roof_rolls', 'buckets', 'ball', 'ball', 'folding_chair', 'folding_chair']), R() < 0.5 ? { off: 0.1, turn: Math.PI / 2 * +(R() < 0.7) } : {});
  // ---- Chinatown: the pole of a family association behind the middle of the front, washing between two posts, stools one in the other
  R = row(SALT.china); if (china && area > 30 && sort < 6) {
    if (floors > 2 && R() < (sort > 3 ? 0.4 : 0.14)) { const { a, n } = F.front; for (const d of [0.5, 0.9, 1.5]) if (a && put('flag_pole', a[0] + n[0] * d, a[1] + n[1] * d, 0, { m: 0.12 })) break; }
    if (R() < 0.36) washing(); if (R() < 0.26) atEdge('stool_stack', { off: 0.05, like: { p: 1, a: 1, o: 1, wall: 1 }, back: 0, stray: 0.4 });
  }
  // ---- the widest bare places. No roof stays empty for ten metres: rain stands in the middle of them, a leak was mended and whoever did it has walked off with tar under the soles, a bath below is aired there, a chair was carried up and forgotten
  R = row(SALT.bare); if (area > 60) bare();
  R = row(SALT.lay); lay(out, F, R, r);
  // Colours that nobody has asked for yet
  dye(); return out;

  function dye() { for (const t of out.things) { const d = KINDS[t.k].dyes; if (d && d !== 'own' && !t.dye) t.dye = d === 'wall' ? F.st.sideCol : d[Math.floor(t.seed * 977 % 1 * d.length)]; } }

  // The point of the roof that is farthest from everything, and how far that is. had: places that have had their turn
  function widest(had) {
    let best = null; for (const [u, v] of F.points) {
      let d = 9; const least = best?.d ?? 0; for (const g of had) d = Math.min(d, Math.hypot(u - g.u, v - g.v) - g.d * 0.7); if (d <= least) continue;
      for (const q of F.taken) { if (q.keep || q.line) continue; const x = u - q.u, y = v - q.v, a = Math.max(0, Math.abs(x * q.c - y * q.s) - q.hw), b = Math.max(0, Math.abs(x * q.s + y * q.c) - q.hd), e = Math.hypot(a, b); if (e < d && (d = e) <= least) break; } if (d <= least) continue;
      for (const e of F.edges) { const x = u - e.a[0], y = v - e.a[1], t = clamp(x * e.t[0] + y * e.t[1], 0, e.L), g = Math.hypot(x - e.t[0] * t, y - e.t[1] * t); if (g < d && (d = g) <= least) break; } if (d > least) best = { u, v, d };
    } return best;
  }
  function bare() {
    const had = [], most = Math.min(6, 1 + Math.floor(area / (homely ? 60 : 180))), leak = R() < 0.72 ? Math.floor(R() * Math.min(3, most)) : -1; for (let i = 0; i < most; i++) {
      const g = widest(had); if (!g || g.d < 1.8) break; had.push(g); const near = (a, b) => { const w = R() * 6.283, d = g.d * span(a, b); return [g.u + Math.cos(w) * d, g.v + Math.sin(w) * d]; };
      if (R() < (i ? 0.35 : 0.85)) { const u = g.u + span(-0.3, 0.3), v = g.v + span(-0.3, 0.3), size = Math.min(2.7, g.d * span(0.55, 0.8)), here = F.level(u, v) !== null; /* not beyond the foot of a slope */ out.pools.push([here ? u : g.u, here ? v : g.v, size]); }
      if (i >= leak && leak >= 0 && !out.mend) for (let k = 0; k < 6; k++) { const [u, v] = near(0.15, 0.7), across = R() < 0.3 ? -1 : 1, L = span(0.5, 1.25), side = Math.abs(out.fall[0]) > Math.abs(out.fall[1]) === across < 0; /* the sheets run across the fall, the repair along a sheet or square to it */ if (F.fits(side ? rect(u, v, L * 2 + 0.3, 1.3) : rect(u, v, 1.3, L * 2 + 0.3), WALL + 0.05, 0.02) === null) continue; out.mend = [u, v, L * across]; break; }
      const x = R(), at = (name, p, a, o) => put(name, p[0], p[1], a, o), quarter = () => one([0, Math.PI / 2, Math.PI, -Math.PI / 2]) + span(-0.05, 0.05);
      for (let k = 0, done = out.things.filter(t => !t.piece).length > 34; k < 7 && !done; k++) { // where much stands already the surface is enough
        const p = near(0.1, 0.6);
        if (!homely) { const t = at(x < 0.3 ? 'vent_mushroom' : x < 0.5 ? 'vent_box' : x < 0.68 ? 'vent_turbine' : x < 0.84 ? 'vent_gooseneck' : 'hvac_unit', p, quarter(), { s: x < 0.84 ? [1.15, 1.15, 1.15] : [1, 1, 1] }); if (t && R() < 0.5) beside(t, one(['vent_pipe', 'vent_pipe_tall']), { far: [0.3, 1.2], s: tall(0.6, 1.3) }); done = !!t; }
        else if (x < 0.5) { const t = at(one(['vent_pipe', 'vent_pipe_white', 'vent_pipe_tall']), p, quarter(), { s: tall(0.7, 1.3) }); if (t) { beside(t, one(['vent_mushroom', 'vent_gooseneck', 'vent_pipe']), { far: [0.25, 0.8], s: tall(0.7, 1.2) }); if (R() < 0.5) beside(t, 'vent_pipe', { far: [0.3, 1.1], s: tall(0.6, 1.2) }); } done = !!t; } // the bath and the kitchen of the flat below
        else if (x < 0.57) { const t = at('folding_chair', p, south(one([120, 180, 230, 280])) + span(-0.3, 0.3)); if (t && R() < 0.5) beside(t, one(['folding_chair', 'buckets', 'stool']), { far: [0.25, 0.8], turn: t.a + span(-0.7, 0.7) }); done = !!t; }
        else if (x < 0.75) { const m = out.mend, q = m ? [m[0] + span(-1.4, 1.4), m[1] + span(-1.6, 1.6)] : p, t = at(one(['roof_rolls', 'buckets', 'buckets', 'boards']), q, quarter()); done = !!t; } // left over from the repair
        else done = !!at(x < 0.9 ? 'vent_turbine' : 'vent_box', p, quarter());
      }
    }
  }

  // Two posts with three lines between them, and what was washed today.
  function washing() {
    const L = span(3.2, 5.4), P = F.points, H = 1.79; for (let i = 0; i < 18; i++) {
      const p = P[Math.floor(R() * P.length)], a = R() < 0.5 ? 0 : Math.PI / 2; if (p[3] < 0.25) continue; const q = rect(p[0], p[1], L + 0.3, 1.3, a), y = F.fits(q, 0.32, 0.2); if (y === null) continue; F.take(q, y, 1.9); q.wash = 1;
      const at = (x, z) => [q.u + x * q.c + z * q.s, q.v + z * q.c - x * q.s]; for (const s of [-1, 1]) { const e = at(s * L / 2, 0); thing(NUMBER.wash_pole, ...e, y, a, [1, 1, 1], rect(...e, 0.16, 1.1, a), { piece: 1 }); }
      for (const z of [-0.42, 0, 0.42]) {
        const dip = 0.012 * L + 0.02; out.lines.push({ a: [...at(-L / 2, z), y + H], b: [...at(L / 2, z), y + H], r: 0.0028, c: 5, dip }); if (z && R() < 0.3) continue;
        for (let x = -L / 2 + span(0.12, 0.8); ;) { const name = one(['wash_shirt', 'wash_shirt', 'wash_shirt', 'wash_towel', 'wash_towel', 'wash_trousers', 'wash_trousers', 'wash_sheet']), K = KINDS[NUMBER[name]], s = span(0.78, 1.08), w = K.w * s; if (x + w > L / 2 - 0.12) break; const e = at(x + w / 2, z), t = (x + w / 2) / L + 0.5; thing(NUMBER[name], ...e, y + H - dip * 4 * t * (1 - t), a + (R() < 0.5 ? Math.PI : 0), [s, span(0.85, 1.12), 1], rect(...e, w, 0.1, a), { piece: 1 }); x += w + (R() < 0.8 ? span(0.02, 0.1) : span(0.25, 0.7)); }
      } return true;
    } return false;
  }

  function seen(q) {
    const w = q.hw * 2, d = q.hd * 2, h = q.h, A = w * d, L = Math.max(w, d), S = Math.min(w, d), x = R(), home = sort < 4, along = w >= d ? Math.PI / 2 : 0, wall = { dye: F.st.sideCol };
    // A model as large as the box, its z along the longer side; a little smaller each time it does not fit. The boxes of the scan reach over edges and steps, which real things do not: then it stands smaller and a little aside. high: false when its own height is right
    const as = (name, { o = {}, high = true, to = [L, S], u = q.u, v = q.v, turn = along } = {}) => {
      const K = KINDS[NUMBER[name]], at = (f, du, dv) => put(name, u + du, v + dv, turn, { s: [clamp(to[1] * f / K.w, 0.6, 2.15), high ? clamp(h / K.h, 0.62, 1.7) : 1, clamp(to[0] * f / K.d, 0.6, 2.15)], m: 0.2, gap: 0.03, ...o });
      for (let f = 1; f > 0.55; f *= 0.88) { const t = at(f, 0, 0); if (t) return t; } for (const far of [0.25, 0.5, 0.85, 1.3]) for (const f of [0.86, 0.6]) for (let k = 0; k < 8; k++) { const t = at(f, far * Math.cos(k * Math.PI / 4), far * Math.sin(k * Math.PI / 4)); if (t) return t; } return null;
    };
    // Long and narrow: a low wall between two roofs or a kerb, on works and offices also a duct of sheet metal
    const wallish = () => { const K = KINDS[NUMBER.low_wall]; for (let f = 1; f > 0.3; f *= 0.9) for (const e of [0, 0.15, -0.15, 0.3, -0.3, 0.5, -0.5]) { const t = put('low_wall', q.u + (w >= d ? 0 : e), q.v + (w >= d ? e : 0), w >= d ? 0 : Math.PI / 2, { s: [L * f / K.w, clamp(h / K.h, 0.3, 2), 1], m: 0.2, gap: 0.02, ...wall }); if (t) return t; } return null; };
    // Several in a line along the longer side, each about so long.
    const line = (name, each, o = {}) => { const n = clamp(Math.round(L / each), 1, 9), long = L / n, out = []; for (let i = 0; i < n; i++) { const e = (i + 0.5) * long - L / 2, t = as(name, { ...o, to: o.across ? [S, long - 0.16] : [long - 0.16, S], u: q.u + (w >= d ? e : 0), v: q.v + (w >= d ? 0 : e), turn: along + (o.across ? Math.PI / 2 : 0) }); if (t) out.push(t); } return out; };
    const light = t => { for (const b of Array.isArray(t) ? t : [t]) if (b) b.lit = flats || floors > 2 && x < 0.5 ? LIT.STAIR : LIT.ROOM; return t; };
    if (L / S > 3.4 && S < 1 && L > 2.1) { if (!home && h < 0.9 && x < 0.6) { const t = line('duct_run', 1.2, { across: 1, high: false }); if (t.length) return t; } return wallish(); }
    if (A < 0.75 && h > 0.75) return home && old ? as(x < 0.42 ? 'chimney_brick' : x < 0.7 ? 'chimney_stucco' : x < 0.84 ? 'chimney_metal' : 'flue_twin') : as(x < 0.4 ? 'flue_twin' : x < 0.7 ? 'flue_heater' : home ? 'chimney_metal' : 'duct_elbow', { high: x < 0.7 });
    if (A < 0.6) return as(h > 0.55 ? x < 0.4 ? 'vent_turbine' : x < 0.7 ? 'flue_heater' : 'vent_gooseneck' : x < 0.5 ? 'vent_box' : x < 0.8 ? 'vent_mushroom' : 'vent_gooseneck', { high: h > 0.3 });
    if (h < 0.75 && A < 4) { if (!home && x < 0.45) { const t = as(x < 0.2 ? 'cooler_unit' : x < 0.33 ? 'hvac_unit' : 'fan_upblast', { high: false, o: { dye: x < 0.2 ? '#a9a79c' : undefined } }); if (t && t.name === 'fan_upblast') t.greasy = sort === SORT.SHOP ? 1 : 0; return t; } return light(h > 0.5 && L > 1.3 && x < 0.55 ? as('skylight_pitched', { high: false }) : L / S > 1.5 || x > 0.72 ? L > 2.2 ? line('skylight_flat', 1.5, { high: false }) : as('skylight_flat', { high: false }) : as('skylight_dome', { high: false })); }
    if (h < 0.75) { if (A > 5 && x < (home ? 0.5 : 0.35)) return panels(q, L, S); return light(S > 1.9 && x < 0.75 ? line('skylight_pitched', 3.0, { high: false }) : line(x < 0.88 ? 'skylight_dome' : 'skylight_flat', 1.6, { high: false, across: x >= 0.88 })); }
    if (!home) { if (A > 2) return line('rtu', 3.1, { o: { dye: one(KINDS[NUMBER.rtu].dyes) }, across: 1, high: A < 9 }).forEach(t => { t.hum = 1; }); return as(x < 0.4 ? 'hvac_unit' : x < 0.65 ? 'cooler_unit' : x < 0.85 ? 'duct_elbow' : 'chimney_metal', { high: x > 0.65, o: x >= 0.4 && x < 0.65 ? { dye: '#a9a79c' } : {} }); }
    if (A < 1.6 && old && x < 0.45) return as(x < 0.25 ? 'chimney_brick' : 'chimney_stucco'); if (A < 2.2 && x < 0.62) return as('hvac_unit', { high: false });
    if (S > 1.25 && A > 2 && (A > 9 || x < 0.4)) return light(A > 10 && L > 5.4 ? line('skylight_lantern', 4.2, { o: wall }) : as('skylight_lantern', { o: wall })); if (S > 1 && out.hatch?.name === 'stair_head') { const t = as('skylight_lantern', { o: wall }); if (t) return light(t); } /* one way up is enough, the second box gives light */ const t = as('stair_head', { o: wall, turn: along + (x < 0.7 ? 0 : Math.PI) }); if (t && !out.hatch && !F.sheds.length) out.hatch = t; return t;
  }
  // Solar panels in rows, tipped towards the south, their long sides across.
  function panels(q, L, S) {
    const K = KINDS[NUMBER.solar_tilt], a = Math.round((-Math.PI - r.a) / (Math.PI / 2)) * Math.PI / 2, turned = Math.abs(Math.sin(a)) > 0.5, W = turned ? q.hd * 2 : q.hw * 2, D = turned ? q.hw * 2 : q.hd * 2, nx = Math.max(1, Math.floor((W + 0.1) / (K.w + 0.02))), nz = Math.max(1, Math.floor((D + 0.3) / (K.d + 0.26))); void L; void S; let n = 0;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i - (nx - 1) / 2) * (K.w + 0.02), z = (j - (nz - 1) / 2) * (K.d + 0.26); if (put('solar_tilt', q.u + x * Math.cos(a) + z * Math.sin(a), q.v + z * Math.cos(a) - x * Math.sin(a), a, { m: 0.2, gap: 0 })) n++; } return n;
  }
  function placeTurned(name, turn) { const K = KINDS[NUMBER[name]]; for (let i = 0; i < 10; i++) { const e = edge({ p: 1.2, a: 1.2, o: 1.6, drop: 0.6, well: 0.4, f: 0.12 }); if (!e) break; const p = F.by(e, span(0.4, e.L - 0.4), WALL + 0.12 + K.d * 0.62 + R() * R() * 1.2), t = put(name, ...p, turn); if (t) { t.e = e; return t; } } return open(name, { turn }); }
}

// ---- terraces: boards on a frame, a railing on the open sides, and what one needs to sit there
const LOOKS = [{ boards: '#8f887c', rail: 'wood', c: '#8f8576' }, { boards: '#7c5b43', rail: 'wood', c: '#7a5a42' }, { boards: '#77403a', rail: 'wood', c: '#d2cfc5' }, { boards: '#a08463', rail: 'steel', c: '#2b2d2e' }, { boards: '#756c61', rail: 'steel', c: '#3b3d3c' }, { boards: '#8b8a86', rail: 'cable', c: '#3a3c3d' }, { boards: '#a98f6d', rail: 'cable', c: '#4a4c4d' }, { boards: '#8a8073', rail: 'wood', c: '#cfcabd' }];
const CHAIRS = ['deck_adirondack_red', 'deck_adirondack_teal', 'deck_adirondack_yellow', 'deck_adirondack_white'];
function terrace(out, F, R, r, sort, china, put, thing) {
  const luck = R(), high = clamp((r.y + (F.points[0]?.[2] ?? 0) - 32) / 45, 0, 1), chance = [0.09, 0.07, 0.12, 0.42, 0.04, 0.06, 0, 0.02][sort] * (china ? 0.5 : 1) * (1 + 1.5 * high); if (luck > chance || F.area < 26) return; const span = (a, b) => a + (b - a) * R(), one = l => l[Math.floor(R() * l.length)], way = F.sheds[0] ?? out.hatch;
  let best = null; for (const [w, d] of [[7.2, 5.0], [6.4, 4.8], [5.2, 4.2], [4.4, 3.6], [3.6, 3.0], [3.0, 2.6]]) { if (w * d > F.area * 0.5) continue; for (let i = 0; i < 18; i++) { const p = F.points[Math.floor(R() * F.points.length)], turned = R() < 0.5, q = rect(p[0], p[1], turned ? d : w, turned ? w : d, 0), y = F.fits(q, 0.32, 0.3); if (y === null) continue; const near = way ? Math.hypot(way.u - q.u, way.v - q.v) : 0, sc = -near * 0.12 + (p[3] > 0.6 ? 0.4 : p[3] < 0.35 ? 0.3 : 0) + R() * 0.5; if (!best || sc > best.sc) best = { sc, q, y }; } if (best) break; } if (!best) return;
  const { q, y } = best, W = q.hw * 2, D = q.hd * 2, look = LOOKS[Math.floor(R() * LOOKS.length)], top = y + 0.16, deck = { u: q.u, v: q.v, w: W, d: D, y: top, look, lamps: R() < 0.5, seed: R(), q }; F.take(q, y, 1.2); q.deck = 1; out.decks.push(deck); const first = out.things.length;
  thing(NUMBER.deck_floor, q.u, q.v, y, 0, [W, 1, D], q, { dye: look.boards, piece: 1 });
  // The railing goes round it; it leaves a gap towards the way up, and is not needed at a wall.
  const go = way ? [way.u - q.u, way.v - q.v] : [0, -1], sides = [[1, 0, q.hd, W], [0, -1, q.hw, D], [-1, 0, q.hd, W], [0, 1, q.hw, D]].map(([tu, tv, off, L]) => ({ tu, tv, nu: tv, nv: -tu, off: off - 0.07, L: L - 0.14 })); for (const s of sides) { s.nu = -s.tv; s.nv = s.tu; const e = [q.u + s.nu * (s.off + 0.55), q.v + s.nv * (s.off + 0.55)]; s.wall = [-0.3, 0.3].every(f => { const p = [e[0] + s.tu * s.L * f, e[1] + s.tv * s.L * f], h = F.level(...p); return h === null ? false : h > y + 1; }) || F.sheds.some(b => Math.abs(b.u - e[0]) < b.hw + 0.2 && Math.abs(b.v - e[1]) < b.hd + 0.2); s.gate = 0; } const gate = sides.filter(s => !s.wall).sort((a, b) => (b.nu * go[0] + b.nv * go[1]) - (a.nu * go[0] + a.nv * go[1]))[0]; if (gate) gate.gate = 1;
  const rail = NUMBER['rail_' + look.rail]; for (const s of sides) { if (s.wall) continue; const n = Math.max(2, Math.round(s.L / 1.3)), m = s.L / n, g = s.gate ? Math.floor(R() * n) : -1, a = Math.atan2(-s.tv, s.tu); for (let i = 0; i < n; i++) { const x = -s.L / 2 + (i + 0.5) * m, at = e => [q.u + s.nu * s.off + s.tu * (x + e), q.v + s.nv * s.off + s.tv * (x + e)]; if (i === g) { const p = at(-m / 2); thing(NUMBER.rail_post, ...p, top, a, [1, 1, 1], rect(...p, 0.1, 0.1), { dye: look.c, piece: 1 }); continue; } const p = at(0); thing(rail, ...p, top, a, [m / 1.2, 1, 1], rect(...p, m, 0.1, a), { dye: look.c, piece: 1 }); } if (n - 1 === g || s === sides.at(-1) || sides[(sides.indexOf(s) + 1) % 4].wall) { const p = [q.u + s.nu * s.off + s.tu * s.L / 2, q.v + s.nv * s.off + s.tv * s.L / 2]; thing(NUMBER.rail_post, ...p, top, a, [1, 1, 1], rect(...p, 0.1, 0.1), { dye: look.c, piece: 1 }); } }
  // ---- furniture, in a small world of its own: x along u, z along v from the middle of the boards
  const had = [], on = (name, x, z, a, { s = [1, 1, 1], gap = 0.04, tight = false } = {}) => { const k = NUMBER[name], K = KINDS[k], b = rect(x, z, K.w * s[0], K.d * s[2], a), ex = Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hd, ez = Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hd; if (Math.abs(x) + ex > q.hw - 0.16 || Math.abs(z) + ez > q.hd - 0.16) return null; if (!tight && had.some(o => !clearOf(b, o, gap))) return null; had.push(b); const t = thing(k, q.u + x, q.v + z, top, a, s, rect(q.u + x, q.v + z, K.w * s[0], K.d * s[2], a), { piece: 1 }); return t; }, clearOf = (A, B, g) => { const x = Math.abs(A.u - B.u), y = Math.abs(A.v - B.v); return x > Math.abs(A.c) * A.hw + Math.abs(A.s) * A.hd + Math.abs(B.c) * B.hw + Math.abs(B.s) * B.hd + g || y > Math.abs(A.s) * A.hw + Math.abs(A.c) * A.hd + Math.abs(B.s) * B.hw + Math.abs(B.c) * B.hd + g; };
  const spot = (kind, x, z, a, o = {}) => out.spots.push({ kind, u: q.u + x, v: q.v + z, y: top, a, ...o }), mood = R(), small = Math.min(W, D) < 3.1;
  if (mood < 0.45 && !small) { // a table with chairs, now and then under an umbrella
    const along = W > D ? 0 : Math.PI / 2, x0 = span(-0.4, 0.4) * (q.hw - 1.4), z0 = span(-0.4, 0.4) * (q.hd - 1.4), c = Math.cos(along), s = Math.sin(along); const seats = [], laid = on('deck_table', x0, z0, along, { gap: 0.8 }); if (laid) for (const [i, j] of [[-0.38, -1], [0.38, -1], [-0.38, 1], [0.38, 1]]) { if (R() < 0.18) continue; const x = i + span(-0.04, 0.04), z = j * span(0.7, 0.86), X = x0 + x * c + z * s, Z = z0 + z * c - x * s, a = along + (j > 0 ? 0 : Math.PI) + span(-0.16, 0.16), t = on('deck_chair', X, Z, a, { tight: true }); if (t) { seats.push(t); spot('sit', X, Z, a, { seat: 0.51, at: 'table' }); } }
    // Somebody has been here a moment ago: a bowl and a book in the middle of the table, where nobody's arms are; and one of several chairs is taken: plate and cup stand before it, often a jacket hangs over its back, and nobody else sits down there.
    const G = rng(r.seed * 31 + 4026), left = (name, u, v, y, a) => { const k = NUMBER[name], K = KINDS[k]; out.things.push({ k, name, u, v, y, a, s: [1, 1, 1], q: rect(u, v, K.w, K.d, a), seed: G(), dye: K.dyes[Math.floor(G() * K.dyes.length)], piece: 1, upon: 1 }); }, set = laid && G() < 0.8; if (set) left('table_set', laid.u, laid.v, laid.y + 0.741, laid.a);
    if (seats.length > 1) { const coat = G() < 0.5, n = Math.floor(G() * seats.length), t = seats[n]; if (coat) left('jacket', t.u, t.v, t.y, t.a); if (set) { const c = Math.cos(laid.a), s = Math.sin(laid.a), du = t.u - laid.u, dv = t.v - laid.v, x = du * c - dv * s, z = Math.sign(du * s + dv * c) * 0.235; left('place_set', laid.u + x * c + z * s, laid.v + z * c - x * s, laid.y + 0.741, laid.a + (z > 0 ? 0 : Math.PI)); } if (coat || set) out.spots.splice(out.spots.length - seats.length + n, 1); }
    if (R() < 0.42) { const t = on(one(['deck_umbrella', 'deck_umbrella_green', 'deck_umbrella_closed']), x0, z0, 0, { tight: true }); if (t) t.shade = 1; }
  } else if (mood < 0.78) { // two chairs that look at the view
    const side = one(sides.filter(s => !s.gate && !s.wall).length ? sides.filter(s => !s.gate && !s.wall) : sides), a = Math.atan2(-side.nu, -side.nv), kind = R() < 0.7 ? one(CHAIRS) : 'deck_lounger', back = side.off - (kind === 'deck_lounger' ? 1.35 : 0.95); for (const e of [-0.55, 0.55]) { const x = side.nu * back + side.tu * e, z = side.nv * back + side.tv * e, t = on(kind, x, z, a + (kind === 'deck_lounger' ? 0 : e * 0.25)); if (t) spot(kind === 'deck_lounger' ? 'lie' : 'sit', x, z, t.a, { seat: kind === 'deck_lounger' ? 0.38 : 0.36, at: 'view' }); }
  } else for (let i = 0, n = 1 + Math.floor(R() * 3); i < n; i++) { const x = span(-0.7, 0.7) * q.hw, z = span(-0.7, 0.7) * q.hd, a = span(-3.1, 3.1), t = on(R() < 0.6 ? 'folding_chair' : 'deck_chair', x, z, a); if (t) spot('sit', x, z, a, { seat: 0.45, at: 'open' }); }
  // plants and the grill along the railing, their backs to it
  const alongside = name => { const K = KINDS[NUMBER[name]]; for (let i = 0; i < 6; i++) { const s = one(sides), e = span(-0.5, 0.5) * (s.L - K.w - 0.1), b = s.off - 0.12 - K.d / 2, x = s.nu * b + s.tu * e, z = s.nv * b + s.tv * e, a = Math.atan2(s.nu, s.nv); if (s.gate && Math.abs(e) < 0.9) continue; const t = on(name, x, z, a); if (t) return [t, s, x, z, a]; } return null; };
  if (R() < 0.45) { const g = alongside('deck_grill'); if (g) spot('cook', g[2] - g[1].nu * 0.75, g[3] - g[1].nv * 0.75, g[4] + Math.PI); } for (let i = 0, n = 1 + Math.floor(R() * 4); i < n; i++) alongside(one(['planter_long', 'planter_long', 'pot_shrub', 'pot_shrub', 'pots_herbs'])); for (const s of sides) if (!s.wall && R() < 0.6) { const e = span(-0.3, 0.3) * s.L, b = s.off - 0.38, x = s.nu * b + s.tu * e, z = s.nv * b + s.tv * e; if (had.every(o => clearOf(rect(x, z, 0.5, 0.5), o, 0))) spot('stand', x, z, Math.atan2(-s.nu, -s.nv), { at: 'rail' }); }
  // Strings of small lamps from post to post: round the sides, on some across. Whatever stands below them is lit by them (lit 3, one chance for the whole terrace).
  if (deck.lamps && Math.min(W, D) > 2.5 && !out.things.some(t => t.shade)) {
    const G = rng(r.seed * 31 + 977), x = q.hw - 0.16, z = q.hd - 0.16, C = [[-x, -z], [x, -z], [x, z], [-x, z]], hang = (i, j) => { const [a, b] = [C[i], C[j]].map(c => [q.u + c[0], q.v + c[1], top + 2.34]), dip = 0.06 + 0.05 * Math.hypot(b[0] - a[0], b[1] - a[1]); out.lines.push({ a, b, r: 0.0035, c: 0, dip }); out.strings.push({ a, b, dip, glow: deck.seed }); };
    for (const c of C) thing(NUMBER.string_post, q.u + c[0], q.v + c[1], top, 0, [1, 1, 1], rect(q.u + c[0], q.v + c[1], 0.1, 0.1), { dye: look.c, piece: 1 }); hang(0, 1); hang(1, 2); hang(2, 3); if (G() < 0.55) hang(3, 0); if (G() < 0.6) hang(0, 2); if (G() < 0.3) hang(1, 3);
    for (let i = first; i < out.things.length; i++) { out.things[i].lit = LIT.STRINGS; out.things[i].glow = deck.seed; }
  } else deck.lamps = false;
}

// ---- the steps of tall houses. Where a wall higher than a door rises from a level part more than twenty metres up, somebody has a terrace: a railing of pipes on every open side of it, tubs with shrubs at the railing and at the wall, a table or two loungers, now and then lamps from the wall to posts at the railing
const PIPES = ['#8f918d', '#8f918d', '#b9b7ae', '#3a3d3e', '#4d5a53'];
function steps(out, F, R, r, put, thing) {
  const span = (a, b) => a + (b - a) * R(), one = l => l[Math.floor(R() * l.length)], cell = F.area / Math.max(1, F.points.length), had = [], K = KINDS[NUMBER.rail_pipe], dye = one(PIPES), along = e => Math.atan2(-e.t[1], e.t[0]);
  // Edges that go on in one line are one edge for a railing.
  const walls = F.edges.filter(e => e.k === 'wall' && e.over > 2.3 && e.L > 2.4 && e.y > 20); if (!walls.length) return; const rims = F.edges.filter(e => /^[foa]$|drop|well/.test(e.k) && e.over <= 0.9).map(e => ({ ...e }));
  for (let i = 0; i < rims.length; i++) for (let j = 0; j < rims.length; j++) { const p = rims[i], q = rims[j], x = q.a[0] - p.a[0], z = q.a[1] - p.a[1], s = x * p.t[0] + z * p.t[1]; if (i === j || p.t[0] * q.t[0] + p.t[1] * q.t[1] < 0.999 || Math.abs(x * p.n[0] + z * p.n[1]) > 0.05 || s < p.L - 0.05 || s > p.L + 0.7 || (p.k.length > 1) !== (q.k.length > 1)) continue; p.L = s + q.L; rims.splice(j, 1); if (j < i) i--; j = -1; }
  for (const w of walls.sort((a, b) => b.L - a.L)) {
    const y = w.y; if (had.some(h => Math.abs(h - y) < 0.1)) continue; had.push(y); const free = F.points.filter(p => Math.abs(p[2] - y) < 0.06); if (free.length * cell < 5 || R() > 0.9) continue; const rails = [];
    for (const e of rims) { if (e.L < 0.8) continue; const at = q => F.level(...F.by(e, q, WALL + 0.18)), falls = q => { const p = F.by(e, q, -0.4); return !F.inside(...p) || y - F.roof.at(...p) > 0.9; }, here = q => Math.abs((at(q) ?? -99) - y) < 0.06 && falls(q); // a low step or a slit needs none
      // How far from its end a railing stops: at a corner where the next one meets it the feet need room, a wall it nearly touches, straight on it goes on, and round an inner corner it runs past the end of its edge.
      const stop = (q, way) => { const h = at(q + way * 0.3); return h === null || h < y - 0.06 ? 0.52 : h > y + 0.06 ? 0.16 : falls(q + way * 0.3) ? 0.02 : -0.2; };
      let a = -1, stood = 0; for (let i = 0, N = Math.floor(e.L / 0.1); i <= N; i++) { const on = i < N && here((i + 0.5) * 0.1); if (on && a < 0) a = i * 0.1; if (on || a < 0) continue; const b = i === N ? e.L : i * 0.1, from = a + stop(a, -1), L = b - stop(b, 1) - from, n = Math.max(1, Math.round(L / 1.9)), m = L / n; a = -1; if (L > 0.7) for (let k = 0; k < n; k++) if (put('rail_pipe', ...F.by(e, from + (k + 0.5) * m, WALL + 0.18), along(e), { s: [(m - 0.03) / K.w, 1, 1], m: 0.12, gap: 0.01, dye })) stood += m; } if (stood > 1.5) rails.push(e); }
    // a table with its chairs, or two loungers, where there is room for them
    const mood = R(); let set = null; for (let i = 0; i < 26 && !set && free.length; i++) { const p = one(free), a = along(w) + (R() < 0.5 ? 0 : Math.PI / 2), q = rect(p[0], p[1], mood < 0.62 ? 2.3 : 2.0, 2.3, a); if (F.fits(q, 0.1, 0.12) === null) continue; set = { q, a, from: out.things.length, u: p[0], v: p[1] }; F.take(q, y, 1); }
    if (set) { const at = (x, z) => [set.u + x * Math.cos(set.a) + z * Math.sin(set.a), set.v + z * Math.cos(set.a) - x * Math.sin(set.a)], stand = (name, x, z, a) => { const k = NUMBER[name], [u, v] = at(x, z); return thing(k, u, v, y, set.a + a, [1, 1, 1], rect(u, v, KINDS[k].w, KINDS[k].d, set.a + a), { piece: 1, step: 1 }); };
      if (mood < 0.62) { stand('deck_table', 0, 0, 0); for (const [i, j] of [[-0.38, -1], [0.38, -1], [-0.38, 1], [0.38, 1]]) if (R() < 0.8) stand('deck_chair', i + span(-0.03, 0.03), j * span(0.72, 0.84), (j > 0 ? 0 : Math.PI) + span(-0.15, 0.15)); if (R() < 0.7) stand(one(['deck_umbrella', 'deck_umbrella_green', 'deck_umbrella_closed', 'deck_umbrella_closed']), 0, 0, 0); }
      else for (const i of [-0.5, 0.5]) stand('deck_lounger', i, span(-0.08, 0.08), 0); set.to = out.things.length; }
    // tubs, two or three side by side, their backs to the railing or the wall
    const sides = [...rails, ...rails, w]; for (let i = 0, n = Math.min(7, 2 + Math.round(free.length * cell / 14)); i < n; i++) { const e = one(sides), name = one(['planter_long', 'planter_long', 'pot_shrub', 'pot_shrub', 'pots_herbs']), T = KINDS[NUMBER[name]], many = 1 + Math.floor(R() * 3); let s = span(0.5, Math.max(0.6, e.L - 0.6)); for (let k = 0; k < many && s < e.L - 0.4; k++, s += T.w + 0.12) { const p = F.by(e, s, (e === w ? 0.16 : WALL + 0.4) + T.d / 2); if (Math.abs((F.level(...p) ?? -99) - y) < 0.06) put(name, ...p, F.turnTo(e), { m: 0.1, gap: 0.03 }); } }
    // lamps on a wire from the wall to posts at the other side of the table
    if (set && w.over > 2.7 && R() < 0.5) { const P = []; for (const [d, far] of [[-1.7, 0], [-1.7, 1], [1.7, 0], [1.7, 1]]) { const s = (set.u - w.a[0]) * w.t[0] + (set.v - w.a[1]) * w.t[1] + d, deep = (set.u - w.a[0]) * w.n[0] + (set.v - w.a[1]) * w.n[1] + 1.55; if (s < 0.2 || s > w.L - 0.2 || deep > 7) break; P.push(far ? { p: F.by(w, s, deep), post: 1 } : { p: F.by(w, s, 0.03) }); }
      const open = (a, b) => { for (let i = 1; i < 12; i++) { const u = a[0] + (b[0] - a[0]) * i / 12, v = a[1] + (b[1] - a[1]) * i / 12, h = F.level(u, v); if (h === null || Math.abs(h - y) > 0.06 || F.sheds.some(q => Math.abs(q.u - u) < q.hw + 0.1 && Math.abs(q.v - v) < q.hd + 0.1)) return false; } return true; };
      const round = out.things.slice(set.from, set.to).some(t => /umbrella/.test(t.name)), ways = round ? [[0, 1], [1, 3], [3, 2]] : [[0, 1], [1, 2], [2, 3]]; /* round an umbrella, else to and fro */ if (P.length === 4 && ways.every(([i, j]) => open(P[i].p, P[j].p)) && P.every(o => !o.post || F.fits(rect(...o.p, 0.1, 0.1), 0.1, 0.02) !== null)) { const glow = R(), posts = P.filter(o => o.post).map(o => put('string_post', ...o.p, 0, { m: 0.1, gap: 0.02, dye: '#3b3d3c' })), top = o => [...o.p, y + (o.post ? 2.36 : 2.55)]; for (const [i, j] of ways) { const a = top(P[i]), b = top(P[j]), dip = 0.06 + 0.05 * Math.hypot(b[0] - a[0], b[1] - a[1]); out.lines.push({ a, b, r: 0.0035, c: 0, dip }); out.strings.push({ a, b, dip, glow }); } for (let i = set.from; i < set.to; i++) { out.things[i].lit = LIT.STRINGS; out.things[i].glow = glow; } for (const t of posts) { t.lit = LIT.STRINGS; t.glow = glow; } } }
  }
}

// ---- what runs over the roof: cables from the dishes and aerials to the nearest edge and down the wall, conduits and gas pipes on blocks of wood
function lay(out, F, R, r) {
  const span = (a, b) => a + (b - a) * R(), clear = (a, b, m) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.12), T = F.taken.filter(q => q !== m && !q.line && (q.h ?? 1) > 0.05 && !q.keep); let y = null; for (let i = 0; i <= n; i++) { const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], h = F.level(...p); if (h === null || (y !== null && Math.abs(h - y) > 0.06)) return false; y = h; if (m && T.some(q => Math.abs((p[0] - q.u) * q.c - (p[1] - q.v) * q.s) < q.hw + 0.05 && Math.abs((p[0] - q.u) * q.s + (p[1] - q.v) * q.c) < q.hd + 0.05)) return false; } return true; };
  for (const t of out.things) {
    if (!t.air || t.lean || R() < 0.25) continue; const from = [t.u, t.v], ways = []; for (const e of F.edges) { if (e.k === 'wall' || e.k === 'f' && R() < 0.8) continue; const s = clamp((from[0] - e.a[0]) * e.t[0] + (from[1] - e.a[1]) * e.t[1] + span(-1.5, 1.5), 0.2, e.L - 0.2), p = F.by(e, s, WALL + 0.02), d = Math.hypot(p[0] - from[0], p[1] - from[1]) * (e.k === 'well' ? 0.7 : 1); if (d > 0.5) ways.push({ d, e, s, p }); } const best = ways.sort((a, b) => a.d - b.d).find(w => clear(from, w.p, t.q)); if (!best) continue; // the shortest way with nothing on it
    const { e, s, p } = best, y = t.y, mid = [(from[0] + p[0]) / 2 + span(-0.25, 0.25), (from[1] + p[1]) / 2 + span(-0.25, 0.25)], black = R() < 0.6, c = black ? 0 : 1, top = y + (e.k === 'well' || e.k === 'drop' ? 0.2 : Math.min(1.2, Math.max(0.12, e.over < 2.5 ? e.over : 0.3))) + 0.02, over = F.by(e, s, -0.03), low = F.by(e, s, -0.04); const pts = [[...from, y + 0.03], [...mid, y + 0.012], [...p, y + 0.015], [...p, top], [...over, top], [...low, top - span(0.8, 3)]]; if (e.k === 'p' && e.over > 0.5) pts.length = 3;
    for (let i = 0; i + 1 < pts.length; i++) out.lines.push({ a: pts[i], b: pts[i + 1], r: 0.0045, c, dip: 0 });
  }
  // A cable that somebody has only laid over the roof: from one side to the other in slack bows, round whatever stands in its way or not at all
  if (F.area > 70 && r.seed % 100 < (out.sort < 4 ? 62 : 34)) { const C = rng(r.seed * 67 + SALT.loose), E = F.edges.filter(e => e.L > 2 && /^[poa]|well/.test(e.k)), pick = () => { const e = E[Math.floor(C() * E.length)]; return { e, p: F.by(e, 0.4 + C() * (e.L - 0.8), WALL + 0.03) }; };
    for (let k = 0; k < 12 && E.length > 1; k++) { const a = pick(), b = pick(), L = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]); if (a.e === b.e || L < 5 || L > 24) continue; const n = Math.max(4, Math.round(L / 1.3)), nu = -(b.p[1] - a.p[1]) / L, nv = (b.p[0] - a.p[0]) / L, w1 = (C() - 0.5) * 0.16 * L, w2 = (C() - 0.5) * 0.09 * L, w3 = (C() - 0.5) * 0.03 * L, P = Array.from({ length: n + 1 }, (_, i) => { const f = i / n, d = w1 * Math.sin(f * Math.PI) + w2 * Math.sin(f * 2 * Math.PI) + w3 * Math.sin(f * 5 * Math.PI); return [a.p[0] + (b.p[0] - a.p[0]) * f + nu * d, a.p[1] + (b.p[1] - a.p[1]) * f + nv * d]; });
      if (!P.every((p, i) => !i || clear(P[i - 1], p, P))) continue; const y = F.level(...P[1]); if (y === null) continue; const c = C() < 0.7 ? 0 : 1; for (let i = 0; i < n; i++) out.lines.push({ a: [...P[i], y + 0.012], b: [...P[i + 1], y + 0.012], r: 0.005, c, dip: 0, loose: 1 }); for (const { e, p } of [a, b]) if (e.over < 1.3 && e.k !== 'p') { const top = y + Math.max(0.12, e.k === 'well' ? 0.2 : e.over) + 0.02, over = F.by(e, 0, -0.03), s = (p[0] - e.a[0]) * e.t[0] + (p[1] - e.a[1]) * e.t[1], o = [over[0] + e.t[0] * s, over[1] + e.t[1] * s]; out.lines.push({ a: [...p, y + 0.012], b: [...p, top], r: 0.005, c, dip: 0 }, { a: [...p, top], b: [...o, top], r: 0.005, c, dip: 0 }, { a: [...o, top], b: [...o, top - 1.5], r: 0.005, c, dip: 0 }); } break; } }
  // On towers the rails lie along the edges on which the machine of the window cleaners rolls.
  const high = r.fl ?? 2, W = rng(r.seed * 43 + 7); if (high > 9 && F.area > 180 && W() < 0.7) for (const e of F.edges) { if (e.L < 8 || !/^[fao]$/.test(e.k)) continue; for (const d of [1.0, 1.75]) { const a = F.by(e, 1.9, d), b = F.by(e, e.L - 1.9, d), n = Math.round((e.L - 3.8) / 2.6), turn = F.turnTo(e), y = n < 1 ? null : F.fits(rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, e.L - 3.4, 0.4, turn), WALL, 0.04); if (y === null) break; out.lines.push({ a: [...a, y + 0.14], b: [...b, y + 0.14], r: 0.04, c: 3, dip: 0 }); for (let k = 0; k <= n; k++) { const f = (k + 0.1) / (n + 0.2), u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f; out.things.push({ k: NUMBER.post_block, name: 'post_block', u, v, y, a: turn, s: [1, 1, 1], q: { ...rect(u, v, 0.14, 0.32, turn), line: 1 }, seed: W(), piece: 1 }); } F.taken.push({ ...rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]), 0.2, turn), y, h: 0.18, line: 1 }); } }
  // A pipe on blocks runs square to the walls, from one of the flues or machines towards an edge.
  const from = out.things.filter(t => !t.lean && !t.piece && (t.warm || /machine|plant/.test(KINDS[t.k].group))); if (from.length && R() < 0.5) for (let i = 0; i < 6; i++) {
    const t = from[Math.floor(R() * from.length)], ax = R() < 0.5, dir = R() < 0.5 ? -1 : 1, L = span(3, 9), side = 0.35 + (ax ? t.q.hd : t.q.hw) * 1.1, a = [t.u + (ax ? 0 : side), t.v + (ax ? side : 0)], b = [a[0] + (ax ? dir * L : 0), a[1] + (ax ? 0 : dir * L)]; if (F.fits(rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ax ? L + 0.4 : 0.4, ax ? 0.4 : L + 0.4), WALL, 0.04) === null) continue; const h = 0.12, gas = R() < 0.4, n = Math.max(2, Math.round(L / 1.6)), rr = gas ? 0.021 : 0.014, c = gas ? 2 : 3;
    out.lines.push({ a: [...a, t.y + h], b: [...b, t.y + h], r: rr, c, dip: 0 }); out.lines.push({ a: [...a, t.y + h], b: [...a, t.y + 0.01], r: rr, c, dip: 0 }); if (R() < 0.6) out.lines.push({ a: [...b, t.y + h], b: [...b, t.y + 0.01], r: rr, c, dip: 0 });
    for (let k = 0; k <= n; k++) { const f = (k + 0.15) / (n + 0.3), u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f; out.things.push({ k: NUMBER.post_block, name: 'post_block', u, v, y: t.y, a: ax ? 0 : Math.PI / 2, s: [1, 1, 1], q: { ...rect(u, v, 0.14, 0.32, ax ? 0 : Math.PI / 2), line: 1 }, seed: R(), piece: 1 }); } F.taken.push({ ...rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ax ? L : 0.2, ax ? 0.2 : L), y: t.y, h: 0.15, line: 1 }); break; }
}
