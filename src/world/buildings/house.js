// Turns one building record into geometry. build(record, lod) returns plain arrays; lod 0 is the close-up version, lod 1 the light one.
import { pours } from './pours.js';
import earcut from 'earcut';
import { Face, Geo, MAT, bar, clamp, glue, inPoly, opens, rng, sweep } from './geo.js';
import { households } from './household.js';
import { balcony, blocks, coverFor, entry, entryFrame, fireEscape, garageDoor, pitchOf, shade, windowUnit, wings } from './parts.js';
import { sideLights, styleOf } from './style.js';
import { baysOf, cutBays, groundOf, levelsOf, lineOf, livingAt, roofLine, roofOf as topOfHouse, stepsOf } from './levels.js';
import { approach } from './steep.js';
import { traced } from './block.js';
import { towersOf } from './towers.js';
import { LOBBY, corners, dress, inOrder, quarter, share, trading } from './shops.js';
import { T as KNOWN } from './types.js';
import { gable as gableRoof, roofsOf, slopeOf, strip as roofStrip } from './rooflines.js';
import { measure, shopFront } from './front.js';
import { age, fitFront, fitSide } from './fixtures.js';
import { brickwork } from './brickwork.js';
import { risers } from './risers.js';
import { blind } from './blind.js';
import { band, coffer, coffers, cradle, hang as hungFront, panes } from './curtain.js';
import { dressFlank, edgeOf, extraOf, flank, flankOf } from './flanks.js';
import { CROWN, lee, sills } from './ledges.js';
import { isFront, mark } from './walls/laid.js';
import { lateFloor } from './lights.js';
import { BACK, buildRear, buildTops, leaf, openRear, rearOf, topsOf } from './rears.js';
import { dropAt, gallery, lampion, lampions, pagoda } from './china.js';
import { RISER, TREAD, archway, bands, beams, canopy, chimney, crest, decked, frieze, hood, hotel, landing, pent, braces, piers, portal, portico, quoins, shutters, spandrels, stairs, sunburst } from './fronts.js';

const clip = (p, a, b, c) => { const o = []; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length], d = a * q[0] + b * q[1] + c, e = a * r[0] + b * r[1] + c; if (d <= 1e-7) o.push(q); if ((d < -1e-7 && e > 1e-7) || (d > 1e-7 && e < -1e-7)) { const t = d / (d - e); o.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } } return o; };
const mix3 = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k)), area = p => { let a = 0; for (let i = 1; i + 1 < p.length; i++) a += (p[i][0] - p[0][0]) * (p[i + 1][1] - p[0][1]) - (p[i + 1][0] - p[0][0]) * (p[i][1] - p[0][1]); return Math.abs(a) / 2; };

const TALL = 6; // from this many floors on, all sides have the front's windows in regular rows
// open: a list that takes down every opening of the house (openings.js)
// own: where the towers on the house begin in its index.
export function build(r, lod = 0, open = null, room = null) { let g; opens.list = open; try { g = make(r, lod, room); } finally { opens.list = null; } const T = towersOf(r); if (!T.length) return g; const own = g.idx.length; g = glue([g, ...T.map(t => make(t, lod, room))]); g.own = own; return g; }
function make(r, lod, room) {
  if (r.gone) return new Geo().finish(r.o, r.a, r.y); // a landmark stands here instead
  if (r.o2?.traced) { const o = traced(r.o2.traced, r, lod); if (o) return o; } // modelled by hand from photographs
  const g = room?.begin() ?? new Geo(), st = styleOf(r); st.win.lay = [r.seed & 255, st.board > 5 ? st.board : 1]; st.win.putty = (r.o2?.year || r.year || 1925) < 1948 && !['modern', 'slab', 'mid'].includes(st.kind); const R = rng(r.seed + 101 + (r.nth ?? 0) * 7919), Q = rng(r.seed + 977 + (r.nth ?? 0) * 7919), /* Q: details that only the closest version has, so that all versions agree on the rest */ n = r.ring.length, ring = r.ring;
  // ---- roof heights
  const roof = topOfHouse(r), { eu, ev, nu, at: roofAt, flat: flatAt } = roof;
  const P = i => ring[(i + n) % n], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  // Take the recovered height only from the parapet in front of the
  // raised cell. Another street wall at the high end keeps its full cap.
  if (r.o2?.tops?.clearance) r = { ...r, e: r.e.map((e, i) => {
    if (e.k !== 'f' || !e.r) return e;
    const a = P(i), b = P(i + 1), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    const lift = roofAt(x, z) - roof.eaves(x, z);
    return lift ? { ...e, r: Math.max(0.15, e.r - lift) } : e;
  }) };
  // Height profile of the roof just inside a wall line: list of [s, y] with sudden steps kept.
  const profile = (a, b, lift = 0) => roofLine(r, roof, a, b).map(p => [p[0], p[1] + (p[2] ? lift : 0), p[2]]);
  // Large buildings: windows more than 14 m up are never seen from nearer than that by somebody on the street and take the form of the next level, or a single tower would cost more than a whole block.
  const bulk = r.h * ring.reduce((a, p, i) => a + len(p, P(i + 1)), 0) > 2600, fine = st.hung ? 0 : st.coffer ? 1 : 2, det = y => bulk && y > 14 ? Math.max(lod, Math.min(fine, lod + 1)) : lod, unit = (F, h, W) => h.cell && lod < 2 ? coffer(F, h, W, { wall: st.wallCol, det: det(h.y0) }) : windowUnit(F, st.late || st.hang !== undefined ? h : home(F, h), h.arch ? { ...W, wall: h.wall ?? { mat: st.wallMat, col: st.wallCol, sd: r.seed & 255, board: st.board } } : W, det(h.y0));
  const gnd = i => r.g[(i + n) % n], feet = [], along = i => feet[(i + n) % n] ??= groundOf(r, i), groundOn = (i, s) => along(i)(s), bent = r.e.some(e => e.g), dips = bent ? (lo, L) => Array.from({ length: Math.ceil(L / 0.4) + 1 }, (_, i) => lo(Math.min(L, i * 0.4))) : () => []; // dips: the ground at many places of a wall that has a line of its own

  // ---- street sides and floors: one set of levels for the whole house, measured up from the street door
  const lv = levelsOf(r, st, roof), { faces, main, back, gf, gh, G, nf, fh, topFront, shopTop } = lv, T = st.type !== undefined, K = { g, st, lod, sd: r.seed & 255, turn: r.a }, trades = trading(r), meets = trades ? corners(r, faces) : [], cuts = new Map(); let units = 0; const inFace = new Set(); for (const f of faces) for (let q = 0; q < f.m; q++) inFace.add((f.i + q) % n);
  const floors = []; for (let k = -8, m = Math.max(nf + 6, Math.ceil(((r.top ?? r.h) - G) / fh) + 1); k < m; k++) floors.push(G + k * fh);
  const par = i => { const v = r.e[(i + n) % n].r; return r.e[(i + n) % n].k === 'f' ? clamp(v ?? st.parapet, 0.12, 2.4) : clamp(v ?? 0.18, 0.1, 1.2); };
  let nth = 0; const own = s => r.lives?.[nth++] ?? s; // where it is known who lives here, a window has a number that was made for them (lives.js); chance has drawn one all the same, so nothing else about the house changes
  const seed = () => Math.floor(R() * 256), hang = by => st.hang ?? by, win = (s0, s1, y0, y1, k = st.op, res = true) => ({ s0, s1, y0, y1, k, seed: own(seed()), cover: hang(coverFor(R, res)), room: Math.floor(R() * 6), ...(st.coat ? { coat: st.coat } : {}) });

  const way = main ? [P(main.i), P(main.i + main.m)] : [P(0), P(1)], long = len(...way) || 1, t = [(way[1][0] - way[0][0]) / long, (way[1][1] - way[0][1]) / long], reach = ring.map(p => p[0] * t[0] + p[1] * t[1]), home = households(r.seed, { t, from: Math.min(...reach), to: Math.max(...reach), first: G, fh }); // one household, one kind of curtain

  const behind = rearOf(r, lv, roof), above = topsOf(r, lv, roof);

  // Rows of windows for a wall plane. count or spacing comes from its width.
  function rows(F, s0, s1, top, low, { w = st.winW, h = st.winH, gap = st.gap, margin = 0.34, max = 99, kind = st.op, group = 1, from = -9, to = 99, skip = [], prob = 1, sill = st.sillH, eaves = m => { const p = F.p(m, 0, -0.2); return roof.eaves(p[0], p[2]); } } = {}) { // eaves(m): the roof behind the wall; what the wall rises above it is a parapet and has no windows
    const W = s1 - s0, use = W - 2 * margin, out = [], gw = group * w + (group - 1) * 0.13; if (use < Math.min(w, 0.55)) return out; const strip = T && st.gap < 0.2 && gap === st.gap, c = strip ? Math.max(1, Math.ceil(use / 6.2)) : clamp(Math.floor((use + gap) / (gw + gap)), 1, max), ww = strip ? use / c - gap : c === 1 ? Math.min(gw, use) : gw, pitch = (W - 0) / c, twins = new Map(), close = T && c > 1 && !st.late && pitch - ww <= 0.9, by = c < 4 ? c : 2 /* windows of one room share their lamp and curtains */; // strip: panes from pier to pier
    floors.forEach((f, q) => { const k = q - 8; if (k < from || k > to) return; const y0 = f + sill, y1 = Math.min(y0 + h, f + fh - 0.28); if (y1 - y0 < 0.7) return; for (let i = 0; i < c; i++) { const m = s0 + pitch * (i + 0.5), a = m - ww / 2, b = m + ww / 2; if (y0 < low(m) + 0.45 || y1 > top(m) - 0.28 - lv.blind || y1 > eaves(m) - 0.08 || R() > prob) continue; const add = (p, q) => { const o = win(p, q, y0, y1, kind, !st.late); if (st.late) o.room = lateFloor(r.seed, k) ? 7 : 6; o.f = k; if (T && st.arch && (st.arch.on === 'all' || st.arch.on === 'top' && k === nf - 1 || st.arch.on === 'first' && !k)) o.arch = st.arch.k; if (group > 1 || close) { const at = k * 99 + (close ? Math.floor(i / by) : i), t = twins.get(at); if (t) { o.seed = t.seed; o.cover = t.cover; o.room = t.room; } else twins.set(at, o); } out.push(o); }; if (skip.some(z => a < z.s1 + 0.2 && b > z.s0 - 0.2 && y0 < z.y1 + 0.25 && y1 > z.y0 - 0.1)) continue; if (group === 1) add(a, b); else { const e = (ww - (group - 1) * 0.13) / group; for (let j = 0; j < group; j++) add(a + j * (e + 0.13), a + j * (e + 0.13) + e); } } }); return out;
  }
  const topFn = pts => s => { let i = 0; while (i < pts.length - 2 && s > pts[i + 1][0]) i++; const [a, p] = pts[i], [b, q] = pts[i + 1]; return b - a < 1e-6 ? Math.min(p, q) : p + (q - p) * clamp((s - a) / (b - a), 0, 1); };
  // A wall as those need it who paint on it: soot, patches, what gathers under ledges.
  const boardOf = (F, mat) => F.side && mat === MAT.SIDING && st.sideBoard || st.board || 1;
  const skins = [], skinOf = (F, holes, mat, col, low, hi) => ({ gnd: low, hi, col, holes, fine: !lod, pen: () => g.pen(mat, col, r.seed & 255, mat === MAT.BRICK && !(st.board > 5) ? isFront(st, col, 0, MAT.BRICK) ? 2 : 3 : boardOf(F, mat), 0, 0) });
  const drawWall = (F, s0, s1, yb, pts, holes, mat, col, low) => { if (st.coffer && lod < 2) holes = holes.map(h => h.cell ?? h); const lo = Math.min(...(Array.isArray(pts) ? pts.map(p => p[1]) : [pts])), brick = mat === MAT.BRICK; if (brick && lod < 2) for (const h of holes) h.wing = [...wings(h, holes, s0, s1), col]; const skin = st.glazed && mat === MAT.METAL && holes.length, k = skin && st.edge ? clamp(Math.round((fh - 2) * 21845), 1, 65535) : 0; /* the shader draws the light line at every storey: height of a storey in two bytes, heights counted from the first floor */ g.pen(mat, col, r.seed & 255, k ? k & 255 : boardOf(F, mat), skin ? 200 : 0, k >> 8); F.wall(s0, s1, yb, pts, lod > 1 ? [] : bulk ? holes.filter(h => h.t || h.d || det(h.y0) < 2) : holes, { gnd: k ? G : low, cap: lo, beat: k ? 2 + k / 21845 : 0 }); if (lod > 1 || skin || nf >= TALL || st.glazed) return; (F.cut ??= []).push(...holes); const w = skinOf(F, holes, mat, col, low, lo); (F.skin ??= []).push({ y0: yb, y1: lo, gnd: low, hi: lo, mat, col, pen: w.pen }); skins.push([F, s0, s1, w, mat]); if (!lod) age(F, s0, s1, yb, lo, holes, { ...w, seed: r.seed, side: F.side, brick, raw: mat === MAT.STONE || mat === MAT.STUCCO || mat === MAT.CONCRETE, trim: brick ? undefined : st.win.trim ?? 0 }); if (!brick || lod) sills(F, s0, s1, w, st.win.trim ?? 0, r.seed); };
  const bricks = [], fronts = []; // walls of bricks and fronts on the street, kept until everything that stands before them is there (brickwork.js, risers.js)

  // ---- what the known kinds do differently (types.js)
  // Windows between piers: each bay of the grid has its own. Narrow piers are mullions and stand before a strip of glass.
  const made = (s0, s1, y0, y1, k) => { const o = win(s0, s1, y0, y1, 'fx', !st.late); o.f = k; if (st.late) o.room = lateFloor(r.seed, k) ? 7 : 6; if (st.coffer) delete o.coat; else if (st.hung?.coat) o.coat = st.hung.coat; return o; }, tall = (tf, lo) => ({ floors, sill: st.sillH, h: st.winH, fh, top: tf, low: lo, blind: lv.blind, make: made }); // fronts of towers, curtain.js
  const G0 = T && st.grid && st.grid.w >= 0.25 && !st.grid.over ? st.grid : null, bayRows = (F, a, b, tf, lo, o = {}) => { if (st.hung) return panes(F, a, b, st.hung.P, tall(tf, lo)); if (st.coffer) return a > 0.1 || b < F.L - 0.1 ? [] : coffers(F, F.L, st.coffer, tall(tf, lo)); if (!G0 || b - a < G0.P * 0.8) return rows(F, a, b, tf, lo, { ...(T && st.gap < 0.2 ? { margin: 0.12 } : {}), ...o }); const k = Math.max(1, Math.round((b - a) / G0.P)), p = (b - a) / k, out = []; for (let i = 0; i < k; i++) out.push(...rows(F, a + p * i + G0.w / 2, a + p * (i + 1) - G0.w / 2, tf, lo, { ...o, margin: 0.05 })); return out; };
  // What stands before a front from y0 to its top: piers, uprights of metal, crossed braces.
  const uprights = (F, L, y0, tf) => {
    if (st.grid && L > st.grid.P * 0.8) { const k = Math.max(1, Math.round(L / st.grid.P)); piers(K, F, Array.from({ length: k + 1 }, (_, i) => L * i / k), y0, tf, st.grid, st.pierCol ?? shade(st.wallCol, 1.02), st.wallMat); }
    if (st.brace && L > 6) braces(K, F, y0, Math.min(tf(0.1), tf(L - 0.1)) - 0.3, G, st.brace.n * fh, st.brace);
    if (st.belts || st.decks) decked(K, F, y0, tf, floors, nf, det);
    if (st.coffer && lod < 2) band(F, L, st.coffer, { ...tall(tf), wall: st.wallCol, seed: r.seed });
    if (st.hung?.rig && lod < 2 && L > 50) cradle(F, tf, st.hung.rig, r.seed);
    if (st.hung) hungFront(F, L, y0, tf, { P: st.hung.P, col: st.fins, wall: st.wallCol, floors, sill: st.sillH, h: st.winH, fh, lod, seed: r.seed }); else if (st.fins) { const k = Math.max(1, Math.round(L / 2)); piers(K, F, Array.from({ length: k + 1 }, (_, i) => L * i / k), y0, tf, { w: 0.1, d: 0.24 }, st.fins, MAT.METAL); }
  };
  // One wide window for the living room in the middle of a..b, in place of the first storey's.
  const feature = (a, b, hs, tf, skip = []) => { if (!T || !st.big || shopTop > G) return hs; const L = b - a, w = clamp(L - 0.7, 1.7, st.kind === 'mid' ? 3.1 : 2.45), c = (a + b) / 2, y0 = G + st.sillH - 0.1, y1 = Math.min(y0 + st.winH * 1.12, G + fh - 0.34); if (L < 2.35 || L > 6.4 || y1 - y0 < 0.9 || y1 > tf(c - w / 2) - 0.25 || y1 > tf(c + w / 2) - 0.25 || skip.some(z => c - w / 2 < z.s1 + 0.2 && c + w / 2 > z.s0 - 0.2 && y0 < z.y1 && y1 > z.y0)) return hs; const h = { ...win(c - w / 2, c + w / 2, y0, y1, st.kind === 'marina' ? 'tri' : st.op === 'fx' ? 'fx' : 'sl'), f: 0, big: 1, ...(st.arch?.on === 'big' ? { arch: st.arch.k } : {}) }; return [...hs.filter(q => q.f !== 0 || q.s1 < h.s0 - 0.25 || q.s0 > h.s1 + 0.25), h]; };
  // The way in: beside the bay and away from the garage, up a stair where the yard has room for one.
  function entrance(w, F, L, lo, belt, holes, tMin, split) {
    const kind = st.porch, few = r.un > 1 && r.un < 5, many = kind === 'tunnel' ? 1 : few && st.doors ? Math.min(st.doors, r.un) : r.un > 1 && kind !== 'portico' ? 2 : 1, wide = kind === 'tunnel' ? 1.22 : kind === 'portal' ? 2.0 : many > 2 ? 2.85 : many > 1 ? 1.95 : 1.32, mains = w.x.filter(x => x.k === 'main').map(x => [x.s0 - w.s0, x.s1 - w.s0]), gars = holes.map(h => (h.s0 + h.s1) / 2), free = (a, b) => !holes.some(h => a < h.s1 + 0.2 && b > h.s0 - 0.2), far = c => gars.length ? Math.min(...gars.map(q => Math.abs(q - c))) : 0, yard = Math.max(0, st.yard - 0.25), top = split ? belt : G;
    const put = h => { holes.push({ t: 'entry', doors: many, seed: seed(), gate: false, porch: kind, p: 0, ...h }); return entered = true; };
    if (!access?.along && st.stoop > 1.1) { let best = null; for (const [a, b] of mains) { const ew = Math.min(wide, 1.95, b - a - 0.55); if (ew < 0.95) continue; const m = (a + b) / 2, e = ew / 2 + 0.34; for (const c of b - a < 4.4 ? [m] : [a + e + 0.1, b - e - 0.1]) { if (!free(c - ew / 2 - 0.15, c + ew / 2 + 0.15)) continue; const score = Math.min(far(c), 5) + (w.x.length > 1 ? 0 : -Math.abs(c - L / 2) * 0.2); if (!best || score > best.score) best = { c, ew, score }; } }
      if (best) { const { c, ew } = best, from = lo(c) + (r.fall ?? 0), rise = top - from, need = Math.ceil(rise / RISER - 0.01) * TREAD, y1 = Math.min(top + 2.62, tMin - 0.3, top + fh - 0.3); if (rise > 0.5 && need <= yard + 0.05 && y1 - top > 2.05) { const p = yard - need < 0.55 ? 0 : Math.min(1.15, yard - need); return put({ s0: c - ew / 2, s1: c + ew / 2, y0: top - 0.02, y1, gnd: top, floor: top, r: p ? 0.4 : 0.95, up: split, p, stair: { d0: 0 }, steps: { d0: p, d1: p + need, y0: from, y1: top }, foot: lo(c) - 0.6 }); } } }
    for (const ew of [wide, 1.32, 1.05]) { if (ew > wide + 0.01) continue; const e = ew / 2, spots = access?.along ? [access.along] : st.mid ? [0, 0.12, -0.12, 0.22, -0.22, 0.34, -0.34].map(q => L * (0.5 + q)) : kind === 'tunnel' ? [e + 0.28, L - e - 0.28, L / 2] : [e + 0.42, L - e - 0.42, L * 0.5, L * 0.3, L * 0.7]; let best = null; for (const c of spots) { if (c - e < 0.2 || c + e > L - 0.2 || !free(c - e, c + e) || !split && !mains.some(([a, b]) => c - e > a - 0.01 && c + e < b + 0.01)) continue; const score = Math.min(far(c), 5) * (st.mid ? 0.1 : 1) - (st.mid ? Math.abs(c - L / 2) : 0) - (kind === 'tunnel' && c === L / 2 ? 9 : 0); if (!best || score > best.score) best = { c, score }; } if (!best) continue;
      const c = best.c, y = lo(c), rd = { recess: 1.25, tunnel: 1.5, arch: 1.0, portal: 0.95, portico: 0.75, hood: 0.3, flush: 0.35 }[kind] ?? 0.9, ki = Math.max(0, Math.floor((rd - 0.85) / 0.28)), ko = clamp(Math.floor(yard / 0.28), 0, 3), most = Math.min(split ? belt - 0.16 : G + 2.45, tMin - 0.3) - 2.1 - y; if (most < 0.02) continue; const want = split ? st.stoop : G - y; let up = Math.min(want, (ki + ko) * 0.18, most); if (!split && G - y - up < 0.36 && G - y <= most) up = G - y; if (up < 0.1) up = Math.min(0.17, most, split ? 9 : Math.max(0.03, G - y)); const inside = Math.min(up, ki * 0.19), yo = up > 0.2 && ko ? y + up - inside : y, floor = y + up, y1 = Math.min(split ? belt - 0.16 : floor + 2.6, floor + 2.62, tMin - 0.3);
      return put({ s0: c - e, s1: c + e, y0: Math.min(y, yo) - 0.35, y1, gnd: yo, floor, r: rd, gate: R() < (st.gate ?? (kind === 'tunnel' ? 0.6 : kind === 'recess' ? 0.25 : 0)), ...(yo > y + 0.05 ? { steps: { d0: 0, d1: Math.ceil((yo - y) / RISER - 0.01) * 0.28, y0: y, y1: yo } } : {}) }); }
    return false;
  }
  function porch(F, h) {
    // Keep the porch and leaf that fit between the garage and the end
    // wall. A long flight on a bank may reach beyond the sampled grade.
    const fittedFlight = access?.flight && h.steps && (h.up || h.stair);
    if (fittedFlight) {
      if (access.landing !== undefined) h.steps.d0 = h.p = access.landing;
      h.steps.y0 = h.steps.y1 - access.flight;
      h.steps.d1 = h.steps.d0 + (access.tread ?? TREAD) * Math.ceil(access.flight / RISER - 0.01);
    }
    if (access?.turn || access?.twin) approach(K, F, h, access);
    else if (h.steps) { const q = h.steps, e = q.y1 - q.y0 > 0.7 ? 0.12 : 0; stairs(K, F, h.s0 - e, h.s1 + e, q.d0, q.d1, q.y0, q.y1, { solid: st.kind !== 'edwardian', free: e ? 'LR' : '' }); }
    if (!access?.turn && h.p > 0.3 && h.porch !== 'portico') landing(K, F, h, h.p, h.foot);
    // The tread is narrower than the landing. Bed their two edges
    // together even where quantisation puts them a millimetre apart.
    if (fittedFlight) F.box(h.s0, h.s1, h.floor - 0.08, h.floor - 0.005, h.p - 0.03, h.p + 0.03, 'T');
    if (h.paneAt !== undefined) {
      // A full pilaster would cover part of the neighbouring sash. Use
      // narrow boards and a short drip cap between the two bay returns.
      const { s0, s1, gnd, y1 } = h, sides = lod ? 'F' : 'FLR';
      g.pen(MAT.TRIM, st.trimCol, h.seed);
      F.box(s0 - .065, s0, gnd, y1, 0, .045, sides);
      F.box(s1, s1 + .065, gnd, y1, 0, .045, sides);
      F.box(s0 - .065, s1 + .065, y1, y1 + .11, 0, .055, 'FLRTB');
      F.box(s0 - .08, s1 + .08, y1 + .11, y1 + .145, 0, .082, 'FLRTB');
      return;
    }
    const kind = h.porch; if (kind === 'portico' && (h.p || st.entryTrim)) portico(K, F, h, h.p, { pediment: st.type === KNOWN.QUEEN_ANNE || r.seed % 3 === 0, foot: h.p ? h.foot : null }); else if (kind === 'arch' || kind === 'tunnel') archway(K, F, h, h.s1 - h.s0 > 1.7 ? 'seg' : 'round', st.win.trim > 0 || r.seed % 2 === 0); else if (kind === 'hood') hood(K, F, h, st.kind !== 'edwardian'); else if (kind === 'portal') portal(K, F, h); else if (kind === 'flush' && (st.awnhood || r.un > 3)) canopy(K, F, h); else entryFrame(F, { ...h, y0: h.gnd }, st, lod);
  }
  // Gables over the street: { s0, s1, y0, top, s, pts } from the height where both slopes have begun; s: where the peak is.
  const cross = (p, q, y) => p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]), over = (l, y) => { const o = []; l.forEach((p, i) => { const q = l[i + 1]; if (p[1] >= y - 1e-6) o.push([p[0], p[1]]); if (q && (p[1] - y) * (q[1] - y) < -1e-9) o.push([cross(p, q, y), y]); }); return o; }, under = (l, y) => { const o = []; l.forEach((p, i) => { const q = l[i + 1]; o.push([p[0], Math.min(p[1], y)]); if (q && (p[1] - y) * (q[1] - y) < -1e-9) o.push([cross(p, q, y), y]); }); return o; };
  function gablesOf(w, at, lift) { if (!T || !st.gable) return []; const pr = profile(at(w.s0 + 0.02), at(w.s1 - 0.02), lift), out = []; for (let i = 0; i < pr.length;) { if (pr[i][2]) { i++; continue; } let j = i; while (j + 1 < pr.length && !pr[j + 1][2] && Math.abs(pr[j + 1][1] - pr[j][1]) <= Math.abs(pr[j + 1][0] - pr[j][0]) * 3 + 0.05) j++; const run = pr.slice(i, j + 1); let k = 0; run.forEach((p, q) => { if (p[1] > run[k][1]) k = q; }); const y0 = Math.max(Math.min(...run.slice(0, k + 1).map(p => p[1])), Math.min(...run.slice(k).map(p => p[1]))); if (run.length > 2 && run[k][1] - y0 > 0.9) { const pts = over(run, y0); if (pts.length > 2 && pts.at(-1)[0] - pts[0][0] > 1.6) out.push({ s0: pts[0][0], s1: pts.at(-1)[0], y0, top: run[k][1], s: run[k][0], pts }); } i = j + 1; } return out; }
  function gableWall(F, q, mid) {
    const V = st.gable, W = q.s1 - q.s0, rise = q.top - q.y0, hs = [], topAt = topFn(q.pts), put = (c, w, h, y0, k = st.op) => { h = Math.min(h, topAt(c - w / 2) - 0.3 - y0, topAt(c + w / 2) - 0.3 - y0); if (h > 0.5) hs.push({ ...win(c - w / 2, c + w / 2, y0, y0 + h, k), f: nf }); }, y = q.y0 + (rise > 2.2 ? 0.62 : 0.4), c = clamp(q.s, q.s0 + 0.8, q.s1 - 0.8), k = V.win;
    if (rise > 1.35) { if (k === 'three' && rise > 1.9) { put(c, 0.78, rise * 0.5, y); put(c - 0.98, 0.66, rise * 0.4, y); put(c + 0.98, 0.66, rise * 0.4, y); } else if (k === 'pair' && rise > 1.7) { put(c - 0.46, 0.74, rise * 0.48, y); put(c + 0.46, 0.74, rise * 0.48, y); } else put(c, k === 'vent' ? 0.5 : 0.8, k === 'vent' ? 0.7 : rise * 0.5, y, k === 'vent' ? 'vent' : st.op); if (k === 'arch' || k === 'round') hs.forEach(h => { h.arch = 'round'; }); }
    const col = V.col ?? st.wallCol, wall = { mat: V.fill, col, sd: K.sd, board: V.fill === MAT.SHINGLE && st.fish ? 5 : st.board }, E = new Face(g, F.a, [F.a[0] + F.t[0] * F.L, F.a[1] + F.t[1] * F.L], 0.012); E.s0 = F.s0; for (const h of hs) h.wall = wall;
    g.pen(wall.mat, col, K.sd, wall.board || 1); E.wall(q.s0, q.s1, q.y0 - 0.04, q.pts, lod > 1 ? [] : hs, { gnd: mid, cap: q.y0 + rise * 0.5 });
    for (const h of hs) if (h.k === 'vent') { const u = (h.s0 + h.s1) / 2, v = (h.y0 + h.y1) / 2; g.pen(MAT.GARAGE, st.trimCol, K.sd, 1); E.front(h.s0, h.s1, h.y0, h.y1, lod < 2 ? -0.02 : 0.01, (s, e) => [s - u, e - v, h.s1 - u, h.y1 - v]); if (lod < 2) { g.pen(MAT.TRIM, st.trimCol, K.sd); for (const [a, b, e, z] of [[h.s0 - 0.09, h.s0, h.y0, h.y1], [h.s1, h.s1 + 0.09, h.y0, h.y1], [h.s0 - 0.09, h.s1 + 0.09, h.y1, h.y1 + 0.1], [h.s0 - 0.12, h.s1 + 0.12, h.y0 - 0.07, h.y0]]) E.box(a, b, e, z, 0, 0.035, lod ? 'F' : 'FLRTB'); } } else unit(E, h, st.win);
    g.pen(MAT.TRIM, st.trimCol, K.sd, 0); if (V.band || V.fill !== st.wallMat) E.box(q.s0, q.s1, q.y0 - 0.1, q.y0 + 0.1, 0, 0.06, lod ? 'FT' : 'FLRTB'); if (lod < 2 && V.timber) beams(K, E, q.pts, q.y0 + 0.02, 0); if (!lod && V.sun && !hs.length) sunburst(K, E, c, q.y0 + 0.14, Math.min(rise * 0.5, W * 0.22)); if (!lod && V.knee) { g.pen(MAT.TRIM, st.trimCol, K.sd, 0); for (const s of [q.s0 + 0.25, q.s1 - 0.25]) bar(g, E.p(s, q.y0 - 0.45, 0.03), E.p(s, topAt(s) - 0.2, 0.32), 0.035); }
  }
  // Open stairs of a Romeo flat: a balcony between the bays on every storey.
  function loggia(F, a, b, y0, y1) {
    const c = (a + b) / 2, hw = Math.min(0.85, (b - a) / 2 - 0.16), s0 = c - hw, s1 = c + hw, d = 1.05; g.ao = 0.6; g.pen(MAT.STUCCO, shade(st.wallCol, 0.98), K.sd, 1); if (lod > 1) { F.front(s0, s1, y0, y1, 0.012, (s, y) => [s, y, 2, 2]); g.ao = 1; } else { F.reveal(s0, s1, y0, y1, -d); F.front(s0, s1, y0, y1, -d, (s, y) => [s, y, 2, 2]); g.ao = 0.8; } g.pen(MAT.DOOR, st.doorCol, K.sd, st.doorKind); F.front(c - 0.42, c + 0.42, y0, y0 + 2.05, lod > 1 ? 0.02 : -d + 0.02, (s, y) => [s - c, y - y0 - 1.025, 0.42, 1.025]); g.ao = 1; g.pen(MAT.TRIM, st.trimCol, K.sd, 0); F.box(s0 - 0.1, s1 + 0.1, y0 - 0.16, y0, -0.02, 0.16, lod ? 'FT' : 'FLRTB'); F.box(s0 - 0.06, s1 + 0.06, y0 + 0.86, y0 + 0.94, 0.02, 0.13, lod ? 'FT' : 'FLRTB');
    if (lod) { g.pen(MAT.BARS, st.trimCol, K.sd, 2); F.front(s0, s1, y0, y0 + 0.86, 0.07, (s, y) => [s, y - y0, 0.86, 0]); } else for (let s = s0 + 0.08; s < s1 - 0.03; s += 0.15) { bar(g, F.p(s, y0, 0.075), F.p(s, y0 + 0.36, 0.075), 0.045, 6); bar(g, F.p(s, y0 + 0.36, 0.075), F.p(s, y0 + 0.86, 0.075), 0.026, 6); }
    g.pen(MAT.TRIM, st.trimCol, K.sd, 0); for (const s of [s0 - 0.07, s1 + 0.07]) F.box(s - 0.07, s + 0.07, y0, y1, 0, 0.05, lod ? 'F' : 'FLR'); F.box(s0 - 0.14, s1 + 0.14, y1, y1 + 0.16, 0, 0.09, lod ? 'F' : 'FLRTB');
  }
  // Shutters, panels, corner boards, piers and signs on the wall from a to b.
  function adorn(F, a, b, hs, y0, tf, w) {
    const L = b - a, top = Math.min(tf(a + 0.02), tf(b - 0.02)); if (st.spandrel) spandrels(K, F, hs, floors, st.winH); if (st.shut) shutters(K, F, hs.filter(h => !h.big)); if (st.corner) { g.pen(MAT.TRIM, st.trimCol, K.sd, 0); if (a < 0.03) F.box(a, a + 0.12, y0, tf(a + 0.02) - 0.02, 0, 0.026, lod ? 'F' : 'FR'); if (b > F.L - 0.03) F.box(b - 0.12, b, y0, tf(b - 0.02) - 0.02, 0, 0.026, lod ? 'F' : 'FL'); }
    if (st.strip && lod < 2) { g.pen(MAT.TRIM, st.trimCol, K.sd, 0); const v = new Set(); for (const h of hs) for (const s of [h.s0 - st.win.trim - 0.06, h.s1 + st.win.trim + 0.06]) if (s > a + 0.2 && s < b - 0.2) v.add(Math.round(s * 20) / 20); for (const s of v) F.box(s - 0.045, s + 0.045, y0, top - 0.1, 0, 0.022, lod ? 'F' : 'FLR'); }
    if (st.sign === 'HOTEL' && !w.sign && nf > 2 && L > 1.6) { w.sign = true; hotel(K, F, r.seed % 2 ? a + 0.4 : b - 0.4, G + 0.7, Math.min(top - 1.2, G + 6), r.seed); }
    if (st.chim && !w.chim) {
      const busy = [...hs, ...(w.ups ?? [])];
      const s = [0.6, L - 0.6, L * 0.5].map(q => a + q).find(q => q > a + 0.5 && q < b - 0.5 && busy.every(h => q < h.s0 - 0.62 || q > h.s1 + 0.62));
      if (s !== undefined) {
        // Check the lower entrance as well as the upper windows.
        // Omit this optional stack when it conflicts. Moving it to
        // another slot could cover a meter or a downpipe.
        w.chim = true;
        if (F === doorFace && doorway.y1 > y0 && s >= doorway.s0 - 0.62 && s <= doorway.s1 + 0.62) return;
        chimney(K, F, s, y0, tf(s) + (st.roofs?.strip ? Math.min(0.7, st.roofs.strip.up) : 0));
      }
    }
  }

  // ---- a street face: ground floor on the building line, bays hung above it, cornice around the lot
  const crowns = [], hung = new Set(), chords = []; // walls of bays, and the building line behind them: that is where a pitched roof ends
  const access = r.o2?.approach;
  // Keep the original street, storeys, seed and window positions. Only
  // the door moves to the clear side of a parcel behind a high bank.
  const side = access?.side, shift = side && r.e[side.edge]?.k === (side.wing ? 'f' : 'o') && len(P(side.edge), P(side.edge + 1)) > 4;
  let moved;
  // A high entrance uses the ordinary rear fallback's draw in place.
  let gableEntry = false;
  let entered = !!r.base; // the first street side that has room for it gets the entrance, else a free wall; nobody enters a tower from the roof
  const BELT = st.kind === 'marina' ? [[0, -0.07], [0.035, -0.05], [0.035, 0.03], [0, 0.05]] : [[0, -0.2], [0.03, -0.18], [0.035, -0.06], [0.09, -0.02], [0.10, 0.04], [0, 0.07]];
  function street(f) {
    const first = f === main, dressed = first || f.sells, { o, t, m, S, D, base, at, segs } = lineOf(r, f);
    for (const x of segs) if (x.k === 'bay') { chords.push([at(x.s0), at(x.s1), (f.i + x.q) % n]); let z = x.q; while (z < f.m && Math.min(S[z], S[z + 1]) < x.s1 - 0.01) hung.add((f.i + z++) % n); }
    if (T) cutBays(segs, baysOf(r, lv, f, { o, t, m, S, D, base, at, segs }));
    // fronts of older houses without a mapped bay often have one the survey missed
    const mains = segs.filter(x => x.k === 'main'), wantBay = st.bays ?? (first && !segs.some(x => x.k === 'bay') && (st.kind === 'edwardian' ? 0.55 : st.kind === 'marina' ? 0.45 : 0)); if (wantBay && R() < wantBay) { const w = mains.sort((a, b) => b.s1 - b.s0 - a.s1 + a.s0)[0]; if (w && w.s1 - w.s0 > 5.2) { const L = w.s1 - w.s0, bw = clamp(L * 0.44, 2.5, 3.6), c = first && f.gar.length ? w.s0 + L * (R() < 0.5 ? 0.33 : 0.67) : w.s0 + L / 2, a = clamp(c - bw / 2, w.s0 + 0.35, w.s1 - bw - 0.35), dd = 0.8, k = st.kind === 'edwardian' ? 0.62 : 0.18, b = { k: 'bay', made: 1, s0: a, s1: a + bw, q: w.q, d: dd, p: [at(a), at(a + k, base + dd), at(a + bw - k, base + dd), at(a + bw)] }; segs.splice(segs.indexOf(w), 1, { k: 'main', s0: w.s0, s1: a, q: w.q }, b, { k: 'main', s0: a + bw, s1: w.s1, q: w.q }); } }
    const lift = par(f.i + (segs.find(x => x.k === 'main')?.q ?? 0)), topOf = x => { const a = at(x.s0 + 0.02), b = at(x.s1 - 0.02); return profile(a, b, lift); }, low = s => { let k = 0; while (k < f.m - 1 && s > Math.max(S[k], S[k + 1])) k++; const w = Math.abs(S[k + 1] - S[k]) || 1; if (r.e[(f.i + k) % n].g) return groundOn(f.i + k, clamp((s - S[k]) / w, 0, 1) * len(P(f.i + k), P(f.i + k + 1))); return gnd(f.i + k) + (gnd(f.i + k + 1) - gnd(f.i + k)) * clamp((s - S[k]) / w, 0, 1); };
    // spans of building line, each with its ground floor
    const spans = [], line0 = at; for (const x of segs) {
      if (x.k === 'side') { const a = S[x.q], l = len(x.a, x.b), e = [(x.b[0] - x.a[0]) / l, (x.b[1] - x.a[1]) / l]; if (trades && f.sells && l > 3.6 && S[x.q + 1] - a > 0.55 * l && !meets.some(c => c.cut === (f.i + x.q) % n)) { x.done = 1; spans.push({ s0: a, s1: a + l, i: (f.i + x.q) % n, line: (s, d = base) => [x.a[0] + e[0] * (s - a) + e[1] * (d - base), x.a[1] + e[1] * (s - a) - e[0] * (d - base)], x: [{ k: 'main', s0: a, s1: a + l, q: x.q }] }); } continue; } // a part of a shopping front that lies further back or bends away has shops as well
      const w = spans.at(-1); if (w && !w.line && Math.abs(w.s1 - x.s0) < 0.05) { w.s1 = x.s1; w.x.push(x); } else spans.push({ s0: x.s0, s1: x.s1, x: [x] }); }
    for (const w of spans) {
      const at = w.line ?? line0, topOf = x => profile(at(x.s0 + 0.02), at(x.s1 - 0.02), lift);
      const F = new Face(g, at(w.s0), at(w.s1)); F.s0 = w.s0; w.dressed = dressed; const L = w.s1 - w.s0, lo = w.line ? s => groundOn(w.i, s) : s => low(s + w.s0), spots = dips(lo, L), yb = Math.min(lo(0), lo(L), lo(L / 2), ...spots) - (shift ? 1.25 : 0.7), belt = Math.max(G, shopTop), holes = [], tMin = Math.min(...profile(at(w.s0 + 0.05), at(w.s1 - 0.05), lift).map(p => p[1])); F.soil = lo; const gTop = Math.min(belt, tMin - 0.05), split = !r.base && L > 1.2 && gTop - Math.max(lo(0), lo(L), ...spots) > 1.2; // one wall if the base is too low to be a storey
      // garages
      const gars = first || f.gar.length ? f.gar.map(v => { const a = P(v.e), b = P(v.e + 1), l = len(a, b) || 1, p = [a[0] + (b[0] - a[0]) * v.s / l, a[1] + (b[1] - a[1]) * v.s / l]; return { c: (p[0] - o[0]) * t[0] + (p[1] - o[1]) * t[1] - w.s0, w: v.w, slot: r.bank || r.survey ? r.gar.indexOf(v) : undefined }; }).filter(v => v.c > -1 && v.c < L + 1).sort((a, b) => a.c - b.c) : [];
      for (const v of gars) { const ww = Math.min(v.w > 4.1 ? 4.7 : 2.5, L - 0.5), c = clamp(v.c, ww / 2 + 0.25, L - ww / 2 - 0.25), y = lo(c), y1 = Math.min(y + 2.2, (T && !split ? Math.max(gTop, tMin - 0.3) : gTop) - 0.18); if (ww < 1.9 || y1 - y < 1.75 || holes.some(h => c - ww / 2 < h.s1 + 0.3 && c + ww / 2 > h.s0 - 0.3)) continue; holes.push({ s0: c - ww / 2, s1: c + ww / 2, y0: Math.min(lo(c - ww / 2), lo(c + ww / 2)) - 0.25, y1, floor: y, t: 'garage', slot: r.survey ? v.slot : undefined, bank: r.bank & (1 << v.slot), seed: seed(), r: st.kind === 'modern' ? 0.12 : 0.2 + R() * 0.25 }); }
      // shops: the door to the floors above stands at one end, on a corner in the side street; the rest is theirs
      if (trades && split && L > 2.6) shops(f, w, F, L, lo, belt, holes, p => (p[0] - o[0]) * t[0] + (p[1] - o[1]) * t[1] - w.s0, spans);
      // entrance: as far from the garage as the front allows
      if (!entered && L > 1.15 && !trades && !(T && entrance(w, F, L, lo, belt, holes, tMin, split))) { const opts = [], free = c => !holes.some(h => c - ew / 2 < h.s1 + 0.25 && c + ew / 2 > h.s0 - 0.25); let ew = L > 1.7 ? Math.min(r.un > 1 && L > 5.5 ? 2.0 : 1.3, L * 0.45) : L - 0.26, room0 = null; const fits = c => w.x.some(x => x.k === 'main' && c - ew / 2 >= x.s0 - w.s0 - 0.01 && c + ew / 2 <= x.s1 - w.s0 + 0.01); for (const c of [ew / 2 + 0.35, L - ew / 2 - 0.35, L / 2]) if (free(c) && (split && belt - lo(c) > 2.5 || fits(c))) opts.push(c); if (split && !opts.length) for (const c of [ew / 2 + 0.35, L - ew / 2 - 0.35, L / 2]) if (free(c)) opts.push(c); if (!split) for (const q of [ew, 1.05]) { if (opts.length) break; ew = Math.min(ew, q); for (const x of w.x) { const a = x.s0 - w.s0, b = x.s1 - w.s0; if (x.k === 'main' && b - a > ew + 0.24) for (const c of [a + ew / 2 + 0.12, b - ew / 2 - 0.12, (a + b) / 2]) if (free(c)) opts.push(c); } } if (!opts.length && holes.length) { let c = 0, best = 1.14; for (const h of [...holes, { s0: L, s1: L }].sort((a, b) => a.s0 - b.s0)) { const m = (c + h.s0) / 2; if (h.s0 - c > best && (split || w.x.some(x => x.k === 'main' && c >= x.s0 - w.s0 - 0.01 && h.s0 <= x.s1 - w.s0 + 0.01))) { best = h.s0 - c; ew = Math.min(1.3, best - 0.24); opts[0] = m; } c = h.s1; } } if (!split && !opts.length) { let best = 1.25; for (const x of w.x) if (x.k === 'bay') for (let i = 0; i + 1 < x.p.length; i++) { const l = len(x.p[i], x.p[i + 1]); if (l > best && !within(x.p[i], x.p[i + 1])) { best = l; room0 = { x, i, l }; } } if (room0) opts.push((room0.x.s0 + room0.x.s1) / 2 - w.s0); } if (opts.length) { const c = st.kind === 'apartment' || st.kind === 'slab' ? opts.at(-1) : opts.sort((a, b) => Math.min(...holes.map(h => Math.abs(h.s0 - b)), 99) - Math.min(...holes.map(h => Math.abs(h.s0 - a)), 99))[0], y = lo(c), deep = L > 3 && r.area > 40, tall = belt - y > 2.62 ? belt - 0.16 : y + 2.75, room = Math.min(tall, Math.max(y + 2.35, Math.min(y + 2.75, tall))), up = belt - y < 2 ? Math.max(0.17, Math.min(belt - y, 1.4)) : 0.17 * (1 + Math.floor(R() * 3)), y1 = Math.min(belt - y < 2.3 ? y + up + 2.55 : room, tMin - 0.3); if (y1 - y > 2.1) { const h = { s0: c - ew / 2, s1: c + ew / 2, y0: y - 0.35, y1, t: 'entry', gnd: y, floor: y + Math.min(room0 || !deep ? Math.min(up, 0.51) : up, y1 - y - 2.12), r: deep && !room0 ? 1.15 : 0.5, doors: r.un > 1 ? 2 : 1, seed: seed(), gate: R() < 0.3 }; if (room0) { ew = Math.min(1.3, room0.l - 0.2); room0.x.door = { ...h, i: room0.i, s0: room0.l / 2 - ew / 2, s1: room0.l / 2 + ew / 2, doors: 1 }; } else holes.push(h); entered = true; } } }
      const pass = split ? holes.filter(h => h.t === 'entry' && !h.up && h.y1 > belt - 0.05) : [], thru = pass.every(h => w.x.some(x => x.k === 'main' && h.s0 > x.s0 - w.s0 + 0.04 && h.s1 < x.s1 - w.s0 - 0.04)) ? pass : []; // a door higher than the ground floor cuts through the walls of both storeys
      const ups = w.ups = holes.filter(h => h.up), clear = T || thru.length ? holes.filter(h => split ? h.up || thru.includes(h) : 1).map(h => h.t === 'entry' && h.stair ? { ...h, s0: h.s0 - 0.25, s1: h.s1 + 0.25, y1: h.y1 + 0.5 } : h) : []; if (ups.length) holes.splice(0, 99, ...holes.filter(h => !h.up)); // doors on the main floor belong to the wall above the belt
      if (shift && (!split || side.wing)) {
        const old = holes.find(h => h.t === 'entry');
        // Draw the leaf in its original turn so every pane and doorway
        // keeps its number and every later window keeps its random draw.
        if (old) {
          const face = new Face(g, P(side.edge), P(side.edge + 1)), c = face.L * side.at;
          face.side = true;
          const half = side.wing ? 0.56 : 0.66;
          moved = { old, face, door: { ...old, ...(side.wing && { gnd: old.floor, r: 0.4 }), s0: c - half, s1: c + half, y0: old.floor - 0.35, steps: null, stair: { d0: 0 } } };
        }
      }
      const lowTop = Math.max(...holes.filter(h => !thru.includes(h)).map(h => h.y1), gTop);
      const top0 = split ? Math.max(belt, lowTop + 0.05) : null; const inBay = s => w.x.find(x => x.k === 'bay' && s > x.s0 - w.s0 - 0.12 && s < x.s1 - w.s0 + 0.12);
      // windows of the lowest storey
      if (split && !f.sells) { const free = []; let c = 0.4; for (const h of [...holes, ...ups].sort((a, b) => a.s0 - b.s0)) { if (h.s0 - c > 1.2) free.push([c, h.s0 - 0.3]); c = h.s1 + 0.3; } if (L - 0.4 - c > 0.9) free.push([c, L - 0.4]); for (const [a, b] of free) { const m = (a + b) / 2, y = lo(m); if (belt - y < 2.3 || (R() < 0.3 && b - a < 2.4)) continue; const cnt = clamp(Math.floor((b - a + 0.8) / (st.winW + 0.9)), 1, 9), wp = (b - a) / cnt; for (let i = 0; i < cnt; i++) { const mm = a + wp * (i + 0.5), ww = Math.min(st.winW, b - a - 0.1) / 2, y0 = Math.max(lo(mm) + 1.0, belt - 1.95), y1 = Math.min(belt - 0.42, y0 + 1.4); if (y1 - y0 > 0.6) holes.push(win(mm - ww, mm + ww, y0, y1)); } } }
      // Keep a long split-level stair out of a perpendicular garage.
      // Slide the low lights back into the vacated space after choosing
      // them, so neither the second garage nor other bays are redrawn.
      if (split && !access?.flight && access?.slide > 0 && thru.length === 1 && w.x.length === 1) {
        const h = thru[0], s0 = h.s0 + access.slide, s1 = h.s1 + access.slide;
        const row = holes.filter(o => !o.t && o.s0 > h.s1 && o.s0 < s1 + 0.25);
        const pitch = (s0 - 0.7) / Math.max(row.length, 1), drop = lo((s0 + s1) / 2) - lo((h.s0 + h.s1) / 2);
        if (!h.up && !h.steps && !h.stair && h.s0 < 0.6 && s1 < L - 0.25 && h.y1 + drop > belt + 0.05 && h.y1 + drop < tMin - 0.25 &&
            row.length && row.every((o, i) => o.s1 - o.s0 + 0.4 < pitch && lo(0.4 + pitch * (i + 0.5)) + 1.6 < o.y1) &&
            !holes.some(o => o !== h && !row.includes(o) && o.s0 < s1 + 0.25)) {
          for (const [i, o] of row.entries()) {
            const c = 0.4 + pitch * (i + 0.5), e = (o.s1 - o.s0) / 2;
            o.s0 = c - e; o.s1 = c + e;
            o.y0 = Math.max(lo(c) + 1, belt - 1.95);
          }
          h.s0 = s0; h.s1 = s1;
          h.floor += drop; h.gnd += drop; h.y0 += drop; h.y1 += drop;
          h.keepStoop = true;
        }
      }
      const env = { lo, over: s => dressed && (st.gallery?.on === 'all' || !!st.brow) || st.escape && nf >= 3 && w.x.length === 1 && Math.abs(s - L / 2) < 1.75 || w.x.some(x => x.k === 'bay' && s > x.s0 - w.s0 - 0.3 && s < x.s1 - w.s0 + 0.3), free: Math.min(tMin - 0.15, belt + 3.3) };
      const place = hs => { for (const h of hs) { if (h.t === 'shop') shopFront(F, h.u, st, lod, env); else if (h.t === 'garage') garageDoor(F, h, st, lod); else if (h.t === 'loggia') loggia(F, h.a, h.b, h.y0, h.y1); else if (h.t === 'entry') {
          if (moved && h === moved.old) {
            const { face, door } = moved;
            entry(face, door, st, lod, R);
            approach(K, face, door, access);
            if (!lod && r.no) number(face, door);
            continue;
          }
          // Mixed-use walls have their own shop and lobby reveals.
          if (!trades) { doorFace = F; doorway = h; }
          if (access?.entryDepth) h.r = access.entryDepth;
          if (access?.rightHinge) h.rightHinge = true;
          // At a tight turn the moving leaf needs the space on the
          // porch. Keep it behind any gate across the steps.
          if (access?.outward && h.r >= 1.12) h.outward = true;
          // A flight that starts at the wall face has no porch outside it.
          // Keep the recess level and model the treads at every distance.
          if (T && access?.flight && access.landing === 0 && !h.steps && !h.stair) {
            h.stair = { d0: 0 };
            h.steps = { y1: h.floor };
          }
          entry(F, h, st, lod, R); if (T) porch(F, h); else entryFrame(F, { ...h, y0: h.gnd }, st, lod); if (!lod && r.no) number(F, h);
        } else unit(F, h, h.narrowCase ? { ...st.win, trim: .04, head: 1 } : st.win);
      } };
      const mid = lo(L / 2), mouths = w.x.filter(x => x.k === 'bay').map(x => [x.s0 - w.s0, x.s1 - w.s0]); if (split) { drawWall(F, 0, L, yb, mouths.length && top0 > belt + 0.004 ? [[0, top0], ...mouths.flatMap(([a, b]) => [[a, top0], [a, belt], [b, belt], [b, top0]]), [L, top0]] : top0, moved ? holes.filter(h => h !== moved.old) : holes, st.baseMat, st.baseCol, mid); place(holes); }
      const gabs = gablesOf(w, at, lift), nB = w.x.filter(x => x.k === 'bay').length; let seenB = 0; // gables cut the walls beneath them off at their foot
      // storeys above, between bays
      const halfway = w.x.find(x => x.half), room = first && T && (st.chim || st.juliet) ? w.x.filter(x => x.k === 'main' && x.s1 - x.s0 > 2.5).sort((p, q) => q.s1 - q.s0 - p.s1 + p.s0)[0] : null, flue = st.chim && room && (() => { const a = room.s0 - w.s0, b = room.s1 - w.s0, is = (p, q) => !clear.some(h => h.s0 < q && h.s1 > p), ends = [[a, a + 1.24, -1], [b - 1.24, b, 1]], l = halfway ? (halfway.s0 < room.s0 ? [ends[1], ends[0]] : ends) : r.seed & 4 ? ends : [ends[1], ends[0]]; return l.find(([p, q]) => is(p, q))?.[2] ?? 0; })();
      const pairOff = T && st.split && first, living = pairOff && !halfway && livingAt(r, f, { o, t }, { s0: w.s0, s1: w.s1 }); // builders' houses: one wide window for the living room and one narrow opening beside it
      for (const x of w.x) { if (x.k === 'bay') seenB++; if (x.k !== 'main' || x.s1 - x.s0 < 0.02) continue; const a = x.s0 - w.s0, b = x.s1 - w.s0, a1 = x === room && flue < 0 ? a + 1.24 : a, b1 = x === room && flue > 0 ? b - 1.24 : b; let pr = topOf(x).map(p => [p[0] + a, p[1]]); pr[0][0] = a; pr[pr.length - 1][0] = b; for (const q of gabs) if (q.s0 < b && q.s1 > a) pr = under(pr, q.y0); const tf = topFn(pr), from = shopTop > G ? 1 : split ? 0 : -8, open = T && st.loggia && seenB > 0 && seenB < nB && b - a > 1.3 && b - a < 3.2; const cut = !pairOff || halfway || b1 - a1 < 4.6 || b1 - a1 > 11 ? 0 : (b1 - a1) * 0.57, few = pairOff && (halfway || cut) && b1 - a1 < 11, parts = cut ? living ? [[a1, a1 + cut, 1], [a1 + cut, b1]] : [[a1, b1 - cut], [b1 - cut, b1, 1]] : [[a1, b1, !(pairOff && halfway)]]; let hs = open ? [] : parts.flatMap(([a1, b1, wide]) => { const l = bayRows(F, a1, b1, tf, lo, { from, ...(st.gallery?.on === 'all' && !dressed ? { sill: 0.78, h: 1.55 } : {}), group: st.group && b - a > 6 ? st.group : st.pair && b - a > 3.4 ? 2 : 1, skip: T || split ? clear : holes, ...(few || b - a < 2.4 && !G0 ? { max: 1 } : {}), ...(few && wide && cut ? { w: Math.max(st.winW, 1.4) } : {}) }); return T && wide ? feature(a1, b1, l, tf, clear) : l; }); if (st.juliet && x === room && G - Math.max(lo(a), lo(b)) > 2.3) { const l = hs.filter(h => h.f === 0 && !h.big).sort((p, q) => p.s0 - q.s0), h = halfway || flue > 0 ? l[0] : l.at(-1); if (h && l.length < 3) { const c = (h.s0 + h.s1) / 2, e = clamp((h.s1 - h.s0) / 2, 0.42, 0.62); Object.assign(h, { s0: c - e, s1: c + e, y0: G + 0.05, k: 'cas', jul: 1 }); } } if (split && top0 > belt + 0.02) hs = hs.filter(h => h.y0 > top0 + 0.03); if (open) for (let k = split ? 0 : 1; k < nf; k++) { const y = floors[8 + k]; if (y + 2.5 > tf((a + b) / 2)) continue; const c = (a + b) / 2, e = Math.min(0.85, (b - a) / 2 - 0.16); hs.push({ t: 'loggia', a, b, s0: c - e, s1: c + e, y0: y, y1: y + Math.min(2.32, fh - 0.45) }); } if (!T && st.kind === 'marina' && b - a > 3) for (const h of hs) if (h.s1 - h.s0 > 0.7 && R() < 0.2) h.k = 'cas'; const all = [...hs, ...(split ? [...ups, ...thru] : holes).filter(h => h.s0 >= a - 0.01 && h.s1 <= b + 0.01)];
        // A low gable corner may hide enough height at the ridge.
        // Fit a shared doorway and the existing window side by side.
        if (!entered && first && !split && T && !access && !trades && r.un === 2 && r.use === 'MRES' &&
            nB === 2 && seenB === 1 && !flue && tMin - G < 2.1 && hs.length === 1 &&
            all.length === 1 && !hs[0].t && !hs[0].big && hs[0].f === 0) {
          const pane = hs[0], s0 = a + 0.26, s1 = s0 + 1.1;
          const right = b - 0.18, left = right - (pane.s1 - pane.s0);
          const grade = lo(s0 + 0.55), floor = Math.max(G, lo(s0) + 0.03, lo(s1) + 0.03, grade + 0.03);
          if (left > s1 + 0.18 && floor - G <= 0.2 && floor - grade < 0.18 && floor - Math.min(lo(s0), lo(s1)) < 0.215 &&
              Math.min(tf(s0), tf(s1)) > floor + 2.46 && Math.min(tf(left), tf(right)) > pane.y1 + 0.28 &&
              pr.every(([x, h]) => x <= s0 || x >= right || h > Math.max(floor + 2.46, pane.y1 + 0.28))) {
            pane.s0 = left; pane.s1 = right; pane.narrowCase = true;
            all.push({ t: 'entry', paneAt: left, s0, s1, y0: grade - 0.35, y1: floor + 2.2, gnd: grade,
              floor, r: 0.11, doors: 1, gate: false, seed: r.seed & 255,
              // Carry the threshold over the sloping strip of lot between
              // the house front and the walked paving, with one stone tread.
              stair: { d0: 0 }, steps: { d0: 0, d1: TREAD, y0: grade, y1: floor } });
            gableEntry = entered = true;
          }
        }
        // Keep a shifted recess inside the same straight wall. Reuse
        // its leaf and transom after choosing the windows, so the draw
        // order and every opening on the other faces stay unchanged.
        if (access?.slide && T && !split) {
          const door = all.find(h => h.t === 'entry');
          if (door) {
            const s0 = door.s0 + access.slide, s1 = door.s1 + access.slide;
            const overlaps = h => h !== door && s0 < h.s1 + 0.2 && s1 > h.s0 - 0.2 && h.y0 < door.y1 + 0.2 && h.y1 > door.y0;
            // On the long side of a bay the ordinary ground-floor panes
            // may have room to shift together without dropping a window.
            const shiftPanes = () => {
              if (!access.entryDepth || access.slide <= 0) return false;
              let end = s1;
              const moved = [];
              for (const h of all.filter(o => o !== door && o.y0 < door.y1 + 0.2 && o.y1 > door.y0 && o.s1 > s0 - 0.2).sort((p, q) => p.s0 - q.s0)) {
                // End the closer group at the next full bay. A shorter
                // sliver beside a window can fall onto a room partition.
                if (h.s0 >= end + (moved.length ? h.s1 - h.s0 : 0.2)) break;
                if (h.t || h.f !== 0 || h.big || h.arch || h.jul || h.s1 < s0) return false;
                // Keep a jamb clear on the left and do not draw the last
                // pane back by more than one wall lining.
                const left = Math.max(end + 0.22, h.s0 - 0.18);
                end = left + h.s1 - h.s0;
                if (end > b1 - 0.25 || h.y1 > Math.min(tf(left), tf(end)) - 0.28 || h.y0 < Math.max(lo(left), lo(end)) + 0.45) return false;
                moved.push([h, left, end]);
              }
              for (const [h, s0, s1] of moved) { h.s0 = s0; h.s1 = s1; }
              return moved.length > 0;
            };
            if (s0 > a + 0.2 && s1 < b - 0.2 && door.y1 < Math.min(tf(s0), tf(s1)) - 0.15 && (!all.some(overlaps) || shiftPanes())) {
              door.s0 = s0;
              door.s1 = s1;
              // A short relocated sill can sit at the existing room floor.
              // A high lip would put its moving panel through the lintel.
              if (access.entryDepth && !door.stair && !door.steps && door.floor > G) {
                const grade = lo((s0 + s1) / 2);
                if (access.flight && access.landing === 0 && Math.abs(G - grade - access.flight) < 0.1) {
                  // The new treads run from the outside edge of the recess.
                  // Set both faces of the threshold on the room floor.
                  door.y1 += G - door.floor;
                  door.floor = door.gnd = G;
                  door.y0 = Math.min(door.y0, grade - 0.35);
                } else if (G > grade && G - grade < 0.18) {
                  door.floor = G;
                  door.gnd = grade;
                }
              }
            }
          }
        }
        const panel = moved ? all.filter(h => h !== moved.old) : all;
        drawWall(F, a, b, split ? top0 : yb, pr, panel, st.wallMat, st.wallCol, mid); if (st.timber && lod < 2) timbers(F, a, b, split ? top0 : yb + 0.7, Math.min(tf(a), tf(b)) - 0.4, panel); place(all.filter(h => !split || !thru.includes(h))); if (T) adorn(F, a, b, hs.filter(h => !h.t), split ? top0 : yb, tf, w); extras(F, a, b, hs.filter(h => !h.t), tf, w, lo); }
      for (const x of w.x) if (x.k === 'bay') { const g0 = lo(x.s0 - w.s0), g1 = lo(x.s1 - w.s0), foot = !split && (x.s1 - x.s0 > 3.4 || Math.abs(g0 - g1) > 0.35 || !!x.door || T && !!st.bay?.low || G - Math.max(g0, g1) < 0.4), y0 = split ? top0 : foot ? Math.min(g0, g1) - 0.7 : Math.min(Math.max(g0, g1) + 0.5, G - 0.06); if (!split && !foot) drawWall(F, x.s0 - w.s0, x.s1 - w.s0, yb, y0 + 0.05, [], st.wallMat, st.wallCol, mid); const y1 = bay(x, w, F, y0, lift, lo, at), a = x.s0 - w.s0, b = x.s1 - w.s0, pr = topOf(x).map(p => [p[0] + a, Math.max(p[1], y1)]); if (Math.max(...pr.map(p => p[1])) < y1 + 0.25) continue;
        pr[0][0] = a; pr[pr.length - 1][0] = b; for (const q of gabs) if (q.s0 < b && q.s1 > a) pr.splice(0, 99, ...under(pr, Math.max(q.y0, y1))); if (T && Math.max(...pr.map(p => p[1])) < y1 + 0.05) continue; const hs = rows(F, a, b, topFn(pr), () => y1 - 0.4, { from: 0, group: st.pair && b - a > 3.4 ? 2 : 1 }).filter(h => h.y0 > y1 + 0.3); drawWall(F, a, b, y1, pr, hs, st.wallMat, st.wallCol, mid); place(hs); } // the wall above a bay that ends below the roof
      if (st.brow && dressed && split && f.sells && L > 1.5 && browAt() > 0.3) pagoda(K, [at(w.s0 + 0.03), at(w.s1 - 0.03)], top0 + browAt(), brow());
      if (lod < 2 && !st.glazed && nf < TALL) { const o = { lod, L, lo, top: s => Math.min(...profile(at(w.s0 + Math.max(0.01, s - 0.06)), at(w.s0 + Math.min(L - 0.01, s + 0.06)), lift).map(p => p[1])), belt: top0 ?? G, holes: F.cut ?? [], bays: w.x.filter(x => x.k === 'bay').map(x => [x.s0 - w.s0, x.s1 - w.s0]), wall: st.wallCol, trim: st.trimCol, seed: r.seed, turn: r.a, year: r.o2?.year || r.year || 1925, kind: st.kind, floors: nf, sells: f.sells, china: quarter(r.o[0], r.o[1]) === 'china', depth: st.win?.depth, cased: st.win?.trim ?? 0, piers: st.grid && L > st.grid.P * 0.8 ? Array.from({ length: Math.max(1, Math.round(L / st.grid.P)) + 1 }, (_, i, k = Math.max(1, Math.round(L / st.grid.P))) => [L * i / k - st.grid.w / 2, L * i / k + st.grid.w / 2, st.grid.d]) : [] }; fitFront(F, o); if (!lod) fronts.push([F, o]); }
      if (lod < 2 && !st.glazed && nf < TALL && st.wallMat === MAT.BRICK) bricks.push([F, { front: true, L, lo, from: top0 ?? G, top: s => Math.min(...profile(at(w.s0 + Math.max(0.01, s - 0.06)), at(w.s0 + Math.min(L - 0.01, s + 0.06)), lift).map(p => p[1])) }]);
      for (const q of gabs) gableWall(F, q, mid); if (T) trims(w, F, L, at, topOf, split ? top0 : yb + 0.7, lift);
      if (split && st.belt && L > 2 && lod < 2) {
        // Raised doors belong to the upper wall. Their thresholds also
        // intersect the moulding along the head of the lower wall.
        const all = ups.length ? thru.concat(ups) : thru;
        const breaks = moved ? all.filter(h => h !== moved.old) : all;
        const prof = BELT, foot = skinOf(F, F.cut ?? [], st.baseMat, st.baseCol, mid, top0), shy = (a, b) => lee(F, a, b, top0 + BELT[0][1] + 0.005, 0.22, 0.40, foot); g.pen(MAT.TRIM, st.trimCol, 1); let s = 0; const flat = st.kind !== 'edwardian' && st.kind !== 'apartment', under = st.kind === 'marina' ? [[0, -0.07], [0.035, -0.052], [0, -0.052]] : [[0, -0.2], [0.03, -0.18], [0.035, -0.06], [0, -0.055]]; for (const [a, b, m] of [...breaks.map(h => [h.s0 - 0.1, h.s1 + 0.1]), ...mouths.map(([a, b]) => [a, b, 1])].sort((p, q) => p[0] - q[0])) { if (a - s > 0.1) { sweep(g, [at(w.s0 + s), at(w.s0 + a)], prof, { y: top0 }); shy(s, a); g.pen(MAT.TRIM, st.trimCol, 1); } if (m && flat) sweep(g, [at(w.s0 + a), at(w.s0 + b)], under, { y: top0, ends: false }); s = Math.max(s, b); } if (L - s > 0.1) { sweep(g, [at(w.s0 + s), at(w.s1)], prof, { y: top0 }); shy(s, L); }
      }
    }
    for (const x of segs) if (x.k === 'side' && !x.done) { const i = (f.i + x.q) % n; if (!nook(x, i)) plain(x.a, x.b, i, true); }
    // cornice follows the upper outline, bays included
    const line = []; const add = p => { if (!line.length || len(line.at(-1), p) > 0.05) line.push(p); }; for (const x of segs) if (x.k === 'main') { add(at(x.s0)); add(at(x.s1)); } else if (x.k === 'bay' && x.full) x.p.forEach(add); else if (x.k === 'side') { add(x.a); add(x.b); } else if (x.k === 'bay') { add(at(x.s0)); add(at(x.s1)); }
    if (line.length > 1) crown(line, lift); if (T && first) tops(segs, at, lift, f, base);
  }
  // The cut-off corner of a corner shop: its door, and the wall of the floors above.
  function nook(x, i) {
    const u = meets.find(q => q.nook && q.cut === i)?.nook; if (!u) return false; const F = new Face(g, x.a, x.b), L = F.L, lo = s => groundOn(i, s), belt = Math.max(G, shopTop); F.soil = lo; drawWall(F, 0, L, Math.min(lo(0), lo(L)) - 0.7, belt, [{ s0: u.m.a, s1: u.m.b, y0: u.m.y0, y1: u.m.y1, t: 'shop', u }], st.baseMat, st.baseCol, lo(L / 2)); shopFront(F, u, st, lod, { lo, over: () => false, free: belt }); plain(x.a, x.b, i, true, belt);
    if (st.belt && lod < 2) { g.pen(MAT.TRIM, st.trimCol, 1); sweep(g, [x.a, x.b], BELT, { y: belt }); } return true;
  }
  // Piers, belts of tall houses and corner blocks go over the whole front.
  function trims(w, F, L, at, topOf, y0, lift) {
    const pr = profile(at(w.s0 + 0.02), at(w.s1 - 0.02), lift), tf = topFn(pr), bays = w.x.some(x => x.k === 'bay'); if (!bays) uprights(F, L, y0, tf);
    if (st.quoin && L > 4) quoins(K, F, 0, L, y0, Math.min(tf(0.1), tf(L - 0.1)) - 0.5); if (st.tiers && nf > st.tiers.base + st.tiers.cap) { const high = y => { const out = []; let line = null; const put = p => { if (!line) out.push(line = []); if (!line.length || len(line.at(-1), p) > 0.05) line.push(p); }; for (const x of w.x) { const cut = x.k === 'bay' ? [x.s0, x.s1] : [x.s0, ...pr.map(q => q[0] + w.s0).filter(s => s > x.s0 + 0.05 && s < x.s1 - 0.05), x.s1]; for (let i = 0; i + 1 < cut.length; i++) if (tf((cut[i] + cut[i + 1]) / 2 - w.s0) < y + 0.6) line = null; else for (const p of x.k === 'bay' ? x.p : [at(cut[i]), at(cut[i + 1])]) put(p); } return out.filter(l => l.length > 1); }; /* only where the wall rises above them */ g.pen(MAT.TRIM, st.trimCol, K.sd, 1); for (const k of [st.tiers.base, nf - st.tiers.cap]) if (k > 0) for (const line of high(floors[8 + k] + 0.08)) sweep(g, line, lod > 1 ? [[0.02, -0.18], [0.16, 0], [0, 0.03]] : [[0, -0.2], [0.05, -0.18], [0.06, -0.08], [0.15, -0.04], [0.17, 0.02], [0, 0.06]], { y: floors[8 + k] + 0.08 }); }
  }
  // What stands on the parapet or hangs from it: false gables, stepped and curved crests, strips of tile.
  function tops(segs, at, lift, f, base) {
    const bays = segs.filter(x => x.k === 'bay' && x.full), level = (a, b) => { const pr = profile(a, b, lift); return pr.every(p => p[2]) && Math.max(...pr.map(p => p[1])) - Math.min(...pr.map(p => p[1])) < 0.12 ? pr[0][1] : null; }, wall = { mat: st.wallMat, col: st.wallCol, board: st.board }, half = bays.find(x => x.half);
    if (st.roofs) { const wide = half?.w ?? segs.filter(x => x.k !== 'side').sort((p, q) => q.s1 - q.s0 - p.s1 + p.s0)[0], q = wide && roofsOf(st, segs, at, base, level, livingAt(r, f, lineOf(r, f), wide)), P = st.roofs.strip; if (!q) return; if (P) { const s = slopeOf(P, q.y - (floors[7 + nf] + st.sillH + st.winH * (st.big && nf < 2 ? 1.1 : 1)) - 0.16, lift); for (const l of q.lines) roofStrip(K, l, q.y, P, s); } if (q.gable) gableRoof(K, at(q.gable.s0, q.gable.d), at(q.gable.s1, q.gable.d), q.y, st.roofs.gable, q.gable.h); return; }
    if (st.pent?.part) { const x = half ?? bays[0] ?? segs.filter(q => q.k === 'main').sort((p, q) => q.s1 - q.s0 - p.s1 + p.s0)[0]; if (x) { const e = x.k === 'bay' ? null : (x.s1 - x.s0) * (x.s1 - x.s0 > 5 ? 0.55 : 1), a = at(x.s0 + 0.02), b = x.k === 'bay' ? at(x.s1 - 0.02) : at(x.s0 + e), y = level(a, b); if (y !== null) hangs(x.k === 'bay' ? x.p : [a, b], y); } }
    const C = st.crest; if (!C) return; const on = C.over === 'bay' || half || bays.length === 1 ? bays : []; if (on.length) { for (const x of on) { let a = null, b = null, l = 0, best = 0; const [q0, q1] = [at(x.s0), at(x.s1)], ql = len(q0, q1) || 1; for (let i = 0; i + 1 < x.p.length; i++) { const e = len(x.p[i], x.p[i + 1]), k = Math.abs((x.p[i + 1][0] - x.p[i][0]) * (q1[0] - q0[0]) + (x.p[i + 1][1] - x.p[i][1]) * (q1[1] - q0[1])) / ql; if (k > best) { best = k; l = e; a = x.p[i]; b = x.p[i + 1]; } } const y = level(at(x.s0 + 0.02), at(x.s1 - 0.02)); if (y === null || l < 1) continue; const e = C.k === 'gablet' ? 0.18 : x.half ? -l * 0.12 : 0, t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; crest(K, [a[0] - t[0] * e, a[1] - t[1] * e], [b[0] + t[0] * e, b[1] + t[1] * e], y, C, { ...wall, col: x.half ? st.half.col ?? st.wallCol : st.bay?.col ?? st.wallCol }); } return; }
    const main = segs.filter(x => x.k !== 'side'); if (!main.length) return; const s0 = Math.min(...main.map(x => x.s0)), s1 = Math.max(...main.map(x => x.s1)), w = Math.min(s1 - s0, Math.max(C.k === 'baluster' ? s1 - s0 : 1.6, (s1 - s0) * C.w)), c = (s0 + s1) / 2, a = at(c - w / 2 + 0.01), b = at(c + w / 2 - 0.01), y = level(a, b); if (y !== null) crest(K, a, b, y, C, wall);
  }
  // A strip of roof as low as the windows below it allow.
  function hangs(line, y) { const room = y - (floors[7 + nf] + st.sillH + st.winH * (st.big && nf < 2 ? 1.1 : 1)) - 0.16, h = Math.min(st.pent.h, room); if (h > 0.3) pent(K, line, y, { ...st.pent, h, d: st.pent.d * Math.min(1, h / st.pent.h + 0.2) }); }

  // The ground floor of a house with shops: adds the openings of the fronts and of the door to the floors above. along(p): metres along this stretch of a point of the plan.
  function shops(f, w, F, L, lo, belt, holes, along, spans) {
    const own = f.sells, k = spans.indexOf(w), last = k === spans.length - 1, prev = k ? undefined : meets.find(q => q.b === f && q.a.sells)?.a, next = last ? meets.find(q => q.a === f && q.b.sells)?.b : undefined, round = [], other = faces.some(q => q !== f && !q.sells && q.L > 4.5), top = belt - 0.2, widest = spans.reduce((p, q) => q.s1 - q.s0 > p.s1 - p.s0 ? q : p);
    const known = f.shops.map(q => { if (q.e === undefined) return w === widest ? q : null; const a = P(q.e), b = P(q.e + 1), l = len(a, b) || 1, c = along([a[0] + (b[0] - a[0]) * q.s / l, a[1] + (b[1] - a[1]) * q.s / l]), off = x => Math.max(0, x.s0 - c - w.s0, c + w.s0 - x.s1); return spans.every((x, i) => x === w || off(w) < off(x) || off(w) === off(x) && k < i) ? { ...q, c: clamp(c, 0.3, L - 0.3) } : null; }).filter(Boolean);
    const flat = !entered && gh > 1 && trades !== LOBBY && (!own || !other || L > 16), turn = room => { for (const [q, at] of [[prev, 0], [next, 1]]) { const u0 = q && cuts.get(q)?.at(at ? 0 : -1); if (!u0?.m || u0.d.lobby || !u0.ends[1 - at] || known.some(q => q.c === undefined)) continue; const ww = own && !known.length && L < 7.6 ? L - 0.1 : Math.min(L > 9 ? 4.4 : 3.2, room), a = at ? L - ww : 0.1, b = at ? L - 0.1 : ww; if (ww < 2 || holes.some(h => a < h.s1 + 0.15 && b > h.s0 - 0.15) || round.some(h => a < h.s1 + 0.15 && b > h.s0 - 0.15)) continue; const u = { ...u0, s0: a, s1: b, floor: u0.m.floor, d: { ...u0.d, blind: 1, rec: 0, two: 0, blade: '', no: 0 } }; u.m = measure(u, u.d, lo, top); if (u.m) round.push(u); room -= own ? ww : 0; } }; // the corner shop looks into this street too
    if (own) turn(L - 0.5 - 2.8 * Math.max(1, known.length) - (flat ? 1.6 : 0));
    const plan = share({ r, st, L, busy: [...holes, ...round], known, own, flat, bias: (prev ? -1 : 0) + (next ? 1 : 0) || (own ? 0 : prev ? -1 : 0), seed: r.seed * 5 + f.i * 97 + k * 13 + 3, lobby: trades === LOBBY && !known.length, fits: c => top - lo(c) > 2.45 }), rnd = plan.R;
    if (plan.door) { const { s0, s1, hand } = plan.door, y = lo((s0 + s1) / 2), y1 = Math.min(y + 2.5 + 0.17 * Math.floor(rnd() * 2), top); if (y1 - y > 2.3) { holes.push({ s0, s1, y0: y - 0.35, y1, t: 'entry', gnd: y, floor: y + Math.min(0.17 * (1 + Math.floor(rnd() * 2)), y1 - y - 2.12), r: 0.7 + 0.5 * rnd(), doors: 1, seed: Math.floor(rnd() * 256), gate: hand?.gate ?? rnd() < 0.55 }); entered = true; } }
    let list = plan.units; if (own) { list.forEach((u, i) => { u.i = i; u.unit = units++; u.d = dress(u, { r, st, i, side: faces.indexOf(f) + k * 5 }); u.m = measure(u, u.d, lo, top); u.ends = [!k && u.s0 < 0.9, last && L - u.s1 < 0.9];
      for (const c of meets) if (c.own === f && c.cut !== undefined && !u.d.lobby && !u.d.shut && u.ends[c.a === f ? 1 : 0] && u.m) { const w = len(P(c.cut), P(c.cut + 1)), v = { ...u, nook: 1, floor: undefined, s0: 0.05, s1: w - 0.05, d: { ...u.d, blind: 0, rec: 0, splay: 0, step: Math.min(u.d.step, 0.12), two: w > 2.35 ? 1 : 0, door: 0.5, sign: 'none', awning: '', blade: '', neon: 0, goods: 0, papers: 0 } }; v.m = measure(v, v.d, s => groundOn(c.cut, s), top); if (!v.m) continue; const q = { ...u, floor: v.m.floor, d: { ...u.d, blind: 1, rec: 0, two: 0 } }; q.m = measure(q, q.d, lo, top); if (q.m) { c.nook = v; Object.assign(u, q); } } }); cuts.set(f, [...(cuts.get(f) ?? []), ...list]); if (list.some(u => u.m)) entered ||= gh < 1 || trades === LOBBY; }
    else turn(L - 1.8); list = [...list, ...round];
    for (const u of list) if (u.m) holes.push({ s0: u.m.a, s1: u.m.b, y0: u.m.y0, y1: u.m.y1, t: 'shop', u });
  }

  // Cornice pieces are split where the roof height changes.
  function crown(line, lift) {
    let run = [], y = null; const flush = () => { if (run.length > 1) crowns.push({ l: run, y }); run = []; }; for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], L = len(a, b); if (L < 0.04) continue; const pr = profile(a, b, lift); if (!pr.every(p => p[2])) { flush(); y = null; continue; } let s0 = 0; for (let k = 1; k <= pr.length; k++) { if (k < pr.length && Math.abs(pr[k][1] - pr[s0][1]) < 0.05) continue; const h = pr[s0][1], p0 = [a[0] + (b[0] - a[0]) * pr[s0][0] / L, a[1] + (b[1] - a[1]) * pr[s0][0] / L], e = pr[Math.min(k, pr.length) - 1][0], p1 = [a[0] + (b[0] - a[0]) * e / L, a[1] + (b[1] - a[1]) * e / L]; if (y === null || Math.abs(h - y) > 0.05) { flush(); y = h; run = [p0]; } run.push(p1); s0 = k; } } flush();
  }
  // Where two street sides meet at the same height, their cornices turn the corner as one.
  function crownAll() {
    for (let i = 0; i < crowns.length; i++) for (let j = 0; j < crowns.length; j++) { const A = crowns[i], B = crowns[j]; if (i === j || Math.abs(A.y - B.y) > 0.06 || len(A.l.at(-1), B.l[0]) > 0.4) continue; const [p, q, s, t] = [A.l.at(-2), A.l.at(-1), B.l[0], B.l[1]], u = [q[0] - p[0], q[1] - p[1]], v = [t[0] - s[0], t[1] - s[1]], c = u[0] * v[1] - u[1] * v[0], k = c / (Math.hypot(...u) * Math.hypot(...v)); let m = [q]; if (Math.abs(k) > 0.15) { const e = ((s[0] - p[0]) * v[1] - (s[1] - p[1]) * v[0]) / c, x = [p[0] + u[0] * e, p[1] + u[1] * e]; if (len(x, q) < 0.7 && len(x, s) < 0.7) m = [x]; } else if (len(q, s) > 0.05) m = [q, s]; A.l = [...A.l.slice(0, -1), ...m, ...B.l.slice(1)]; crowns.splice(j, 1); i = -1; break; }
    for (const { l, y } of crowns) { if (st.cornice === 'pagoda' && l.reduce((a, p, i) => (i ? a + len(l[i - 1], p) : 0), 0) < 4.4) continue; const closed = l.length > 3 && len(l[0], l.at(-1)) < 0.4, line = closed ? l.slice(0, -1) : l, run = closed ? [...line, line[0]] : l; cornice(line, y, closed, run); if (T) { const room = y - (floors[7 + nf] + st.sillH + st.winH); if (st.pent && !st.pent.part) hangs(run, y); if (st.lines && room > 0.85) bands(K, run, y); if (st.frieze && room > 1.05) frieze(K, run, y - (st.cornice === 'mold' ? 0.4 : 0.8), st.frieze); } }
  }
  function cornice(line, y, closed, run) {
    const T = st.trimCol, k = st.cornice, lees = lod < 2 && CROWN[k]; if (lees) for (const [F, a, b, w] of skins) if (Math.abs(w.hi - y) < 0.4 && b - a > 0.3) { const p = F.p((a + b) / 2, 0); if (run.some((q, i) => { if (!i) return false; const o = run[i - 1], l = len(o, q) || 1, u = ((p[0] - o[0]) * (q[0] - o[0]) + (p[2] - o[1]) * (q[1] - o[1])) / l; return u > -0.05 && u < l + 0.05 && Math.abs((p[0] - o[0]) * (q[1] - o[1]) - (p[2] - o[1]) * (q[0] - o[0])) / l < 0.06; })) lee(F, a, b, y - lees[0], lees[1], lees[2], w); }
    g.pen(MAT.TRIM, T, 2); const L = line.slice(1).reduce((s, p, i) => s + len(line[i], p), 0); if (L < 0.4) return;
    if (k === 'pagoda') { const E = st.eaves, room = y - (floors[7 + nf] + st.sillH + st.winH) - 0.34; pagoda(K, line, y, { ...E, closed, high: y - gf > 7, brackets: E.hold && room > 0.42 && !st.gallery?.post ? { kind: E.kind, every: E.every, h: Math.min(room, 1.05), col: E.hold, block: E.beam } : null }); return; }
    if (lod > 1 && k !== 'coping' && k !== 'step') { if (k === 'corbel') { g.pen(st.wallMat, shade(st.wallCol, 0.92), 2); sweep(g, line, [[0.05, -0.6], [0.16, -0.3], [0.16, 0.02], [-0.2, 0.03]], { y, closed }); return; } if (k === 'grand') { sweep(g, line, [[0.05, -1.4], [0.12, -0.8], [0.95, -0.5], [1.1, 0], [0, 0.06]], { y, closed }); return; } const d = k === 'tile' ? 0.44 : k === 'eave' || k === 'eaves' || k === 'italian' ? 0.62 : k === 'plain' || k === 'mold' ? 0.2 : 0.54; g.pen(k === 'tile' ? MAT.ROOF_TILE : MAT.TRIM, k === 'tile' ? st.tileCol : T, 2, k === 'tile' ? 2 : 0); sweep(g, line, k === 'tile' ? [[0.05, -0.6], [d, -0.5], [0.04, 0.12], [-0.2, 0.02]] : [[0.03, -0.42], [d - 0.08, -0.26], [d, 0.0], [0, 0.04]], { y, closed }); return; }
    if (k === 'bracket' || k === 'dentil') { sweep(g, line, lod ? [[0.03, -0.78], [0.04, -0.42], [0.14, -0.30], [0.44, -0.27], [0.45, -0.13], [0.54, -0.02], [0.54, 0.01], [0, 0.04]] : [[0.0, -0.80], [0.035, -0.79], [0.045, -0.74], [0.03, -0.70], [0.03, -0.44], [0.07, -0.41], [0.10, -0.35], [0.15, -0.31], [0.44, -0.285], [0.445, -0.15], [0.47, -0.14], [0.49, -0.08], [0.54, -0.03], [0.55, 0.012], [0.53, 0.02], [0, 0.05]], { y, closed }); if (!lod) { if (k === 'dentil') blocks(g, run, { every: 0.17, w: 0.09, h: 0.10, d: 0.09, y: y - 0.32, off: 0.03, col: T }); else blocks(g, run, { every: 0.62, w: 0.13, h: 0.13, d: 0.36, y: y - 0.285, off: 0.03, col: T, taper: 0.22 }); } else if (k === 'bracket') blocks(g, run, { every: 0.62, w: 0.13, h: 0.2, d: 0.3, y: y - 0.285, off: 0.03, col: T }); }
    else if (k === 'italian') { sweep(g, line, lod ? [[0.03, -1.0], [0.04, -0.48], [0.12, -0.4], [0.5, -0.35], [0.52, -0.2], [0.66, -0.03], [0, 0.08]] : [[0, -1.03], [0.045, -1.01], [0.055, -0.94], [0.035, -0.91], [0.035, -0.5], [0.08, -0.47], [0.12, -0.4], [0.5, -0.36], [0.51, -0.22], [0.56, -0.2], [0.6, -0.1], [0.66, -0.04], [0.67, 0.02], [0, 0.08]], { y, closed }); blocks(g, run, { every: 0.56, w: 0.12, h: 0.32, d: 0.44, y: y - 0.36, off: 0.03, col: T, taper: lod ? 0 : 0.24 }); }
    else if (k === 'stick') { sweep(g, line, [[0, -0.87], [0.03, -0.85], [0.03, -0.42], [0.09, -0.4], [0.09, -0.32], [0.42, -0.28], [0.43, -0.1], [0.47, -0.08], [0.48, 0], [0, 0.05]], { y, closed }); blocks(g, run, { every: lod ? 0.68 : 0.34, w: 0.075, h: 0.3, d: 0.3, y: y - 0.28, off: 0.03, col: T, taper: lod ? 0 : 0.14 }); }
    else if (k === 'eaves') { sweep(g, line, [[0, -0.02], [0.6, -0.02], [0.62, 0.15], [-0.2, 0.2]], { y: y - 0.14, closed }); if (!lod) blocks(g, run, { every: 0.58, w: 0.07, h: 0.13, d: 0.56, y: y - 0.16, off: 0, col: T }); }
    else if (k === 'grand') { sweep(g, line, [[0, -1.5], [0.06, -1.48], [0.08, -1.36], [0.05, -1.3], [0.05, -0.86], [0.12, -0.82], [0.2, -0.7], [0.26, -0.62], [0.9, -0.56], [0.92, -0.34], [0.98, -0.32], [1.02, -0.14], [1.12, -0.04], [1.12, 0.02], [0, 0.1]], { y, closed }); blocks(g, run, { every: 0.82, w: 0.24, h: 0.24, d: 0.62, y: y - 0.57, off: 0.24, col: T }); if (!lod) blocks(g, run, { every: 0.26, w: 0.14, h: 0.14, d: 0.1, y: y - 0.72, off: 0.12, col: T }); }
    else if (k === 'corbel') { g.pen(st.wallMat, shade(st.wallCol, 0.95), 2); sweep(g, line, [[0, -0.62], [0.05, -0.6], [0.05, -0.42], [0.1, -0.4], [0.1, -0.2], [0.16, -0.18], [0.16, 0.02], [-0.22, 0.04]], { y, closed }); if (!lod) blocks(g, run, { every: 0.4, w: 0.2, h: 0.2, d: 0.055, y: y - 0.61, off: 0, col: shade(st.wallCol, 0.95), mat: st.wallMat }); }
    else if (k === 'plain' || k === 'mold') sweep(g, line, [[0, -0.36], [0.03, -0.35], [0.03, -0.2], [0.08, -0.15], [0.10, -0.08], [0.2, -0.05], [0.21, 0.01], [0, 0.03]], { y, closed });
    else if (k === 'mansard') { g.pen(MAT.ROOF_SHINGLE, st.roofCol || [150, 150, 146], r.seed & 255, 2); sweep(g, line, [[0.1, -1.75], [-0.42, 0.02]], { y, closed, ends: false }); g.pen(MAT.TRIM, st.trimCol, 2); sweep(g, line, [[0, -1.95], [0.16, -1.93], [0.18, -1.78], [0.08, -1.74]], { y, closed }); sweep(g, line, [[-0.40, -0.06], [-0.32, -0.05], [-0.32, 0.05], [-0.5, 0.06]], { y, closed }); }
    else if (k === 'step') { sweep(g, line, [[0, -0.1], [0.05, -0.09], [0.06, 0.0], [0.06, 0.05], [-0.22, 0.05], [-0.22, -0.05]], { y, closed }); }
    else if (k === 'tile') { sweep(g, line, [[0, -0.62], [0.05, -0.6], [0.06, -0.5], [0.12, -0.46]], { y, closed, ends: false }); g.pen(MAT.ROOF_TILE, st.tileCol, 4, lod ? 2 : 0); sweep(g, line, [[0.44, -0.50], [0.02, 0.07]], { y, closed, ends: false }); g.pen(MAT.TRIM, shade(st.trimCol, 0.8), 2); sweep(g, line, [[0.10, -0.47], [0.44, -0.53]], { y, closed, ends: false }); if (!lod) for (let i = 0; i + 1 < run.length; i++) { const f = new Face(g, run[i], run[i + 1]), c = Math.floor(f.L / 0.2), dn = 0.46 / 0.62, s2 = Math.hypot(0.42, 0.57); void dn; void s2; for (let q = 0; q < c; q++) { const s = (q + 0.5) * f.L / c; g.pen(MAT.ROOF_TILE, shade(st.tileCol, 0.86 + Q() * 0.26), 4, 1); bar(g, f.p(s, y - 0.485, 0.455), f.p(s, y + 0.085, 0.03), 0.062, 6); } } g.pen(MAT.ROOF_TILE, st.tileCol, 4, 1); sweep(g, line, [[0.08, 0.06], [0.04, 0.13], [-0.06, 0.15], [-0.16, 0.10], [-0.2, 0]], { y, closed }); }
    else if (k === 'eave') { sweep(g, line, [[0, -0.02], [0.62, -0.02], [0.64, 0.17], [-0.2, 0.2]], { y: y - 0.16, closed }); }
    else { g.pen(MAT.METAL, st.kind === 'modern' ? st.sash : shade(st.trimCol, 0.86), 2); sweep(g, line, [[0.0, -0.11], [0.03, -0.11], [0.03, 0.02], [-0.21, 0.03], [-0.21, -0.05]], { y, closed }); }
  }

  // Skip bay segments inside the house at an inner corner.
  // At a street corner lineOf can close a bay by drawing an extra
  // return along the next street's wall. Let that wall keep its
  // doorway. Only omit a return wholly backed by the same face.
  let doorFace, doorway;
  function overEntry(p, q) {
    const { a, t, L } = doorFace, x = p[0] - a[0], z = p[1] - a[1];
    if (Math.abs(x * t[1] - z * t[0]) > 0.01) return false;
    const u = q[0] - a[0], v = q[1] - a[1];
    if (Math.abs(u * t[1] - v * t[0]) > 0.01) return false;
    const start = x * t[0] + z * t[1], end = u * t[0] + v * t[1];
    if (start < -0.01 || end > L + 0.01 || end <= start || end <= doorway.s0 || start >= doorway.s1) return false;
    // A closing segment has one surveyed endpoint and one corner
    // projected back to the building line. Keep all measured edges.
    return ring.includes(p) !== ring.includes(q);
  }
  // Such a return may also lie flush in the wall of the next street, which runs on behind it unbroken: frames with boards in them instead of windows.
  const flush = (p, q) => ring.includes(p) !== ring.includes(q) && ring.some((a, j) => { const b = P(j + 1), L = len(a, b), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], off = v => Math.abs((v[0] - a[0]) * t[1] - (v[1] - a[1]) * t[0]), on = v => (v[0] - a[0]) * t[0] + (v[1] - a[1]) * t[1]; return r.e[j].k === 'f' && L > 1 && off(p) < 0.03 && off(q) < 0.03 && on(p) > -0.03 && on(q) > on(p) && on(q) < L + 0.03; });
  const returns = x => x.k === 'bay' && !x.made && (overEntry(x.p[0], x.p[1]) || overEntry(x.p.at(-2), x.p.at(-1)));
  const within = (p, q) => { const l = len(p, q) || 1; return inPoly(ring, (p[0] + q[0]) / 2 + (q[1] - p[1]) / l * 0.12, (p[1] + q[1]) / 2 - (q[0] - p[0]) / l * 0.12); };
  const seen = (c, blocked) => { const o = []; let run = null; for (let i = 0; i + 1 < c.length; i++) { if (blocked(i)) { run = null; continue; } if (!run) o.push(run = [c[i]]); run.push(c[i + 1]); } return o; };
  function bay(x, w, F, y0, lift, lo, at) {
    const a = at(x.s0 + 0.02), b = at(x.s1 - 0.02), pr = profile(a, b, lift), tMin = Math.min(...pr.map(p => p[1])), storeys = Math.round((tMin - y0) / fh), one = !!x.made && st.kind === 'marina' && !x.half && storeys > 1 && R() < 0.35, sloped = T && !!x.made && !pr.every(p => p[2]), full = !one && !sloped, roofed = Math.min(...pr.map(p => p[1] - (p[2] ? lift : 0))), eaves = () => roofed; x.full = full; const top = one ? Math.min(tMin, y0 + fh + 0.1) : tMin, c = x.p, B = T ? (x.half ? st.half : st.bay) : null, mat = B?.mat ?? st.wallMat, col = B?.col ?? st.wallCol, big = T && (st.big || !!B?.big), sunk = lod < 2 && (st.kind === 'edwardian' || st.kind === 'apartment') ? 0.02 : 0.055 /* down to the top of the wall below, or the sky shows between them */, one4all = new Map(); let run = 0;
    const low = !r.survey && doorFace && y0 - sunk < doorway.floor + 2 && top > doorway.floor;
    const closed = low && returns(x);
    if (closed && g.open) g.open.bayReturn = true;
    const blocked = i => within(c[i], c[i + 1]) || closed && overEntry(c[i], c[i + 1]) || flush(c[i], c[i + 1]);
    for (let i = 0; i + 1 < c.length; i++) { const f = new Face(g, c[i], c[i + 1]), L = f.L; if (L < 0.05) continue; f.s0 = run; f.bay = x; run += L; const wide = L > 1.55; let hs = L > (x.half ? 0.95 : 0.62) ? rows(f, 0, L, () => top, () => y0 - 0.4, T ? { eaves, from: 0, margin: x.half ? 0.42 : wide ? 0.2 : 0.13, w: x.half ? st.winW : !wide ? Math.min(st.winW, L - 0.28) : big && L > 1.9 ? Math.min(L - 0.4, 2.4) : Math.min(L - 0.4, (L - 0.24) / (st.winW + 0.16) < 2 ? Math.max(st.winW, Math.min(1.25, L - 0.6)) : st.winW), gap: x.half ? st.gap : wide ? 0.16 : 0.3, kind: big && L > 1.9 && !x.half && st.kind === 'marina' ? 'tri' : st.op, skip: x.door?.i === i ? [x.door] : [] } : { eaves, from: 0, margin: wide ? 0.2 : 0.13, w: wide ? (st.op === 'sl' || st.op === 'fx' ? Math.min(L - 0.4, st.winW) : st.kind === 'marina' && L > 1.9 && st.op !== 'cas' ? Math.min(L - 0.4, 1.9) : st.winW) : Math.min(st.winW, L - 0.28), gap: wide ? 0.16 : 0.3, kind: st.kind === 'marina' && L > 1.9 && st.op !== 'cas' ? 'tri' : st.op, skip: x.door?.i === i ? [x.door] : [] }) : []; const d = x.door?.i === i ? [x.door] : []; if (!d.length && blocked(i)) continue; if (x.half && L > 2) hs = feature(0, L, hs, () => top); for (const h of hs) { const q = one4all.get(h.f); if (q) { h.seed = q.seed; h.cover = q.cover; h.room = q.room; } else one4all.set(h.f, h); } /* one room, one lamp, one kind of curtain */ if (B?.col || B?.mat) for (const h of hs) if (h.arch) h.wall = { mat, col, sd: K.sd, board: st.board }; g.ao = 1; drawWall(f, 0, L, y0 - sunk, top, [...hs, ...d], mat, col, y0 - 3); if (st.spandrel && !x.half) spandrels(K, f, hs, floors, st.winH); if (st.shut && x.half) shutters(K, f, hs.filter(h => !h.big)); if (d.length) { entry(f, x.door, st, lod, R); entryFrame(f, { ...x.door, y0: x.door.gnd }, st, lod); if (!lod && r.no) number(f, x.door); } for (const h of hs) unit(f, h, { ...st.win, trim: st.win.trim ? Math.min(st.win.trim, wide ? 0.11 : 0.085) : 0 });
      if (T ? st.corner : st.corner || st.kind === 'edwardian') { g.pen(MAT.TRIM, st.trimCol, 3); if (L > 0.5) { f.box(0, 0.085, y0, top, 0, 0.022, lod ? 'F' : 'FR'); f.box(L - 0.085, L, y0, top, 0, 0.022, lod ? 'F' : 'FL'); } if (!lod && L > 0.7 && !st.bare) for (const h of hs) { const p0 = h.y0 - 0.12 - st.win.trim * 0.7, p1 = p0 - 0.42; if (p1 > y0 + 0.12) { f.box(h.s0 + 0.02, h.s1 - 0.02, p1, p1 + 0.035, 0, 0.02); f.box(h.s0 + 0.02, h.s1 - 0.02, p0 - 0.035, p0, 0, 0.02); f.box(h.s0 + 0.02, h.s0 + 0.055, p1, p0, 0, 0.02, 'FLR'); f.box(h.s1 - 0.055, h.s1 - 0.02, p1, p0, 0, 0.02, 'FLR'); } } } }
    // underside flares back to the wall; mouldings mark the floors
    g.pen(MAT.TRIM, st.kind === 'modern' || st.kind === 'mid' ? st.wallCol : st.trimCol, 3); const cx = (c[0][0] + c.at(-1)[0]) / 2, cz = (c[0][1] + c.at(-1)[1]) / 2, m = [-(c.at(-1)[1] - c[0][1]), c.at(-1)[0] - c[0][0]], ml = Math.hypot(...m) || 1; void cx; void cz; const back = (p, k) => { const d = ((p[0] - c[0][0]) * -m[0] + (p[1] - c[0][1]) * -m[1]) / ml; return [p[0] + m[0] / ml * d * k, p[1] + m[1] / ml * d * k]; };
    if (lod < 2 && (st.kind === 'edwardian' || st.kind === 'apartment')) { const steps = [[0, 0], [0.12, -0.02], [0.3, -0.12], [0.62, -0.26], [0.95, -0.42]]; for (let k = 0; k + 1 < steps.length; k++) for (let i = 0; i + 1 < c.length; i++) { if (blocked(i)) continue; const p = back(c[i], steps[k][0]), q = back(c[i + 1], steps[k][0]), p2 = back(c[i], steps[k + 1][0]), q2 = back(c[i + 1], steps[k + 1][0]), l = len(p, q) || 1, no = [(q[1] - p[1]) / l * 0.6, -0.8, -(q[0] - p[0]) / l * 0.6]; g.quad([p[0], y0 + steps[k][1], p[1]], [q[0], y0 + steps[k][1], q[1]], [q2[0], y0 + steps[k + 1][1], q2[1]], [p2[0], y0 + steps[k + 1][1], p2[1]], no); } }
    else if (closed && y0 - sunk > doorway.floor) {
      // A low soffit may run right through the doorway. Cut a notch
      // to the back of the reveal and keep the rest of its ceiling.
      const { a, t, n } = doorFace, s = a[0] * t[0] + a[1] * t[1], d = a[0] * n[0] + a[1] * n[1] - doorway.r;
      const under = p => { if (p.length > 2) g.poly(p.map(q => [q[0], y0 - sunk, q[1]]), [0, -1, 0]); };
      const front = clip(c, -n[0], -n[1], d);
      under(clip(c, n[0], n[1], -d));
      under(clip(front, t[0], t[1], -s - doorway.s0));
      under(clip(front, -t[0], -t[1], s + doorway.s1));
    } else g.poly(c.map(p => [p[0], y0 - sunk, p[1]]), [0, -1, 0]);
    if (st.belt) { const band = [[0, -0.09], [0.03, -0.075], [0.055, -0.02], [0.06, 0.02], [0, 0.045]]; g.pen(MAT.TRIM, st.trimCol, 3); const lines = [y0, ...(lod > 1 || st.kind === 'marina' ? [] : floors.filter(f => f > y0 + 0.9 && f < top - 0.65).map(f => f + 0.07))]; for (const y of lines) if (y < top - 0.6) for (const q of seen(c, blocked)) sweep(g, q, band, { y }); for (const y of lines) if (y > y0 + 0.5 && y < top - 0.6) for (const [F, a, b, w] of skins) if (F.bay === x) lee(F, a, b, y - 0.085, 0.18, 0.36, w); } // at its foot and at every floor
    if (T && x.made && full) { g.pen(MAT.MEMBRANE, shade(r.rc, 0.95), K.sd, 1); g.poly(c.map(p => [p[0], top - 0.015, p[1]]), [0, 1, 0]); }
    if (!full) { g.pen(MAT.TRIM, st.trimCol, 3); sweep(g, c, [[0, -0.16], [0.05, -0.13], [0.09, 0.0], [0.09, 0.05]], { y: top }); if (st.cornice === 'tile') g.pen(MAT.ROOF_TILE, st.tileCol, 4, 2); else g.pen(MAT.MEMBRANE, [150, 146, 138], 1); g.poly(c.map(p => [p[0], top + 0.04, p[1]]), [0, 1, 0]); }
    return top;
  }

  // Dark boards over stucco: sill and head lines, posts beside the windows and braces in the blank panels.
  function timbers(F, a, b, y0, top, hs) {
    const w = 0.075, d = 0.028, brace = 0.055; g.pen(MAT.TRIM, st.timber, 6); const S = lod ? 'F' : 'FLRTB', v = new Set([a, b]); for (const h of hs) { v.add(h.s0 - 0.12); v.add(h.s1 + 0.12); } let xs = [...v].filter(s => s >= a && s <= b).sort((p, q) => p - q); xs = xs.flatMap((s, i) => i && s - xs[i - 1] > 1.5 ? [...Array.from({ length: Math.floor((s - xs[i - 1]) / 1.0) }, (_, k, n = Math.floor((s - xs[i - 1]) / 1.0)) => xs[i - 1] + (s - xs[i - 1]) * (k + 1) / (n + 1)), s] : [s]);
    const lv = [y0, ...floors.filter(f => f > y0 + 0.8 && f < top - 0.8), top]; for (let k = 0; k + 1 < lv.length; k++) {
      const p = lv[k], q = lv[k + 1];
      // A roof below the first belt can leave no panel on a steep lot.
      if (q <= p) continue;
      // Stop the sill board at the jambs of a recessed entrance.
      const door = hs.find(h => h.t === 'entry' && h.floor < p + 0.14 && h.y1 > p - 0.02);
      if (!door || door.s0 > a + 0.001) F.box(a, door?.s0 ?? b, p - 0.02, p + 0.14, 0, d + 0.006, S);
      if (door && door.s1 < b - 0.001) F.box(door.s1, b, p - 0.02, p + 0.14, 0, d + 0.006, S);
      if (q <= p + 0.14) continue;
      // Leave room for the round ends of the diagonals on either side
      // of the floor line. The door can span two rows of boards.
      const inRow = hs.filter(h => h.t === 'entry'
        ? h.floor < q + brace && h.y1 > p + 0.14 - brace
        : h.y0 > p - 0.2 && h.y1 < q + 0.4);
      for (let i = 0; i < xs.length; i++) { const s = clamp(xs[i], a + w, b - w); if (!inRow.some(h => s > h.s0 - 0.06 && s < h.s1 + 0.06)) F.box(s - w, s + w, p + 0.14, q, 0, d, S); if (i + 1 < xs.length) { const e = xs[i + 1]; if (e - s > 0.55 && !inRow.some(h => h.s0 < e - 0.05 && h.s1 > s + 0.05)) { const up = (i + k) % 2, A = F.p(s + w, up ? p + 0.14 : q, 0.012), B = F.p(e - w, up ? q : p + 0.14, 0.012); bar(g, A, B, brace); } } }
      for (const h of inRow) if (!h.t) for (const y of [h.y0 - 0.17, h.y1 + 0.1]) F.box(h.s0 - 0.12, h.s1 + 0.12, y, y + 0.09, 0, d, S);
    }
  }
  // A low roof of glazed tiles over the shops: how high above the belt its upper edge lies, and what it is made of.
  function browAt() { return Math.min(0.6, st.sillH - 0.18); }
  function brow() { return { rise: 0.36, lift: 0.16, reach: 0.9, ridge: 0.13, curls: false, tile: st.tileCol, ...st.brow }; }
  // Balconies, escapes and window boxes on the wide parts of a front.
  function extras(F, a, b, hs, tf, w, lo) {
    for (const h of hs) if (h.jul) { const s0 = Math.max(a + 0.06, h.s0 - 0.34), s1 = Math.min(b - 0.06, h.s1 + 0.34); balcony(F, s0, s1, h.y0 - 0.02, 0.62, 'bars', st, lod, 5); if (lod < 2) { g.pen(MAT.TRIM, shade(st.trimCol, 0.9), K.sd, 0); for (const s of [s0 + 0.2, s1 - 0.2]) { F.box(s - 0.055, s + 0.055, h.y0 - 0.32, h.y0 - 0.18, 0, 0.5, lod ? 'FLR' : 'FLRB'); F.box(s - 0.055, s + 0.055, h.y0 - 0.5, h.y0 - 0.32, 0, 0.26, lod ? 'FLR' : 'FLRB'); } } }
    const L = b - a; if (st.escape && L > 3.2 && !w.esc && nf >= 3) { w.esc = true; const c = (a + b) / 2, half = Math.min(1.5, L / 2 - 0.2), fl = floors.filter((f, i) => i >= 8 && f + 1.6 < tf(c)); if (fl.length > 1) fireEscape(F, c - half, c + half, fl.map(f => f + 0.35), lod, 5, st.iron); }
    // Chinatown: balconies along the whole front, with columns from one to the next
    if (st.gallery && w.dressed && L > 2.4) { const Z = st.gallery, s0 = a + 0.1, s1 = b - 0.1, foot = Math.max(lo(s0), lo(s1), lo((s0 + s1) / 2)), wall = Math.min(tf(s0), tf(s1)); for (let k = Z.on === 'top' ? nf - 1 : 0; k < nf; k++) { const y = floors[8 + k], last = k === nf - 1; if (y - 0.3 - foot < 2.6 || y + 2 > wall) continue; const high = !Z.post ? 0 : !last ? fh - 0.2 : st.cornice === 'pagoda' ? wall - dropAt(st.eaves, Z.d - 0.14) - y : 0; gallery(K, F, s0, s1, y, { d: Z.d, kind: Z.kind, col: Z.col, hold: k === 0 && shopTop === G || Z.post && k && Z.on === 'all' ? null : Z.hold, posts: high, post: Z.post }); } }
    if (st.lamps && w.dressed && L > 2.4 && lod < 2) { const Z = st.gallery, E = st.eaves, [y, d] = Z?.on === 'all' ? [G - 0.21, Z.d - 0.3] : st.brow ? [Math.max(G, shopTop) + browAt() - dropAt(brow(), st.brow.out - 0.1), st.brow.out - 0.1] : E ? [Math.min(tf(a + 0.6), tf(b - 0.6)) - dropAt(E, E.out - 0.18), E.out - 0.18] : [0, 0]; if (y - Math.max(lo(a), lo(b)) > 2.9) for (let i = 0, c = L > 9 ? 3 : 2; i < c; i++) lampion(K, F.p(a + 0.55 + (L - 1.1) * i / (c - 1), y, d), { r: E && !Z && !st.brow ? 0.3 : 0.22, cord: 0.08, beat: K.sd, own: i * 53 + K.sd }); }
    if (st.balcony && L > 2.6) { const by = new Map(); for (const h of hs) { const k = Math.round(h.y0 * 10); if (!by.has(k)) by.set(k, []); by.get(k).push(h); } for (const [, l] of by) { const f = l[0].y0 - st.sillH; if (f < G + 0.5 && gh < 2) continue; const s0 = Math.max(a + 0.1, l[0].s0 - 0.35), s1 = Math.min(b - 0.1, (l.length > 2 ? l[l.length - 1] : l.at(-1)).s1 + 0.35); if (f - 0.25 - Math.max(lo(s0), lo(s1), lo((s0 + s1) / 2)) < 2.3) continue; /* nobody should walk into a balcony */ balcony(F, s0, s1, f, st.kind === 'modern' ? 1.1 : 1.0, st.balcony, st, det(f), 5); } }
    if (st.balconet && !lod) { const { p = 0.35, h: up = 0.62, d = 0.32, from = -99 } = st.balconet, col = p === 0.35 ? [30, 30, 32] : st.iron ?? [30, 30, 32]; for (const h of hs) if (Q() < p && h.y0 > G + from) { g.pen(MAT.METAL, col, 5); for (const y of [h.y0 - 0.04, h.y0 + up]) F.box(h.s0 - 0.12, h.s1 + 0.12, y, y + 0.025, 0.05, d); const m = Math.max(9, Math.round((h.s1 - h.s0) / 0.125)); for (let i = 0; i <= m; i++) { const s = h.s0 - 0.11 + (h.s1 - h.s0 + 0.22) * i / m; F.box(s - 0.007, s + 0.007, h.y0 - 0.02, h.y0 + up + 0.01, d - 0.02, d - 0.005, 'FLR'); } if (p !== 0.35) for (const s of [h.s0 - 0.112, h.s1 + 0.112]) for (let q = 1; q < 3; q++) F.box(s - 0.007, s + 0.007, h.y0 - 0.02, h.y0 + up + 0.01, 0.05 + (d - 0.05) * q / 3 - 0.007, 0.05 + (d - 0.05) * q / 3 + 0.007, 'FLR'); } }
  }
  function number(F, h) {
    // The number ends 45 cm past the jamb. Allow the paired window's
    // casing and sill another 8 cm, plus 2 cm of clear wall.
    if (h.paneAt !== undefined && h.paneAt - h.s1 < .55) return;
    g.pen(MAT.NUMBER, st.kind === 'modern' ? [40, 40, 42] : [56, 46, 34], Math.floor(r.no / 100) & 255, Math.floor(r.no % 100), 0, 0); const s = h.s1 + 0.28, y = h.gnd + 1.62; F.front(s - 0.17, s + 0.17, y - 0.06, y + 0.06, 0.012, (a, b) => [a - s, b - y, 0.17, 0.06]); }

  // ---- walls that do not face the street
  const allRound = st.round && (nf >= TALL || st.glazed); // dressed on every side as on its front, also above the steps in its outline
  const old = st.kind === 'edwardian' || st.kind === 'marina' || st.kind === 'apartment', plainRows = open => nf >= TALL ? { sill: st.sillH, gap: Math.max(1.6, st.gap * 1.3), prob: 0.94, margin: 0.7, group: st.pair ? 2 : 1 } : { w: old ? 0.78 : Math.min(1.5, st.winW), h: old ? 1.5 : Math.min(1.4, st.winH), sill: Math.max(0.8, st.sillH), gap: open ? 1.35 : 3.4, prob: open ? 0.86 : 0.5, margin: 0.5 };
  let lights;
  const paned = (s0, s1, y0, y1, k, f) => { const o = win(s0, s1, y0, y1, k, !st.late); if (st.late) o.room = lateFloor(r.seed, f) ? 7 : 6; return o; };
  function plain(a, b, i, near = false, foot = null) { // foot: the wall begins at this height, above a shop
    const e = r.e[i], F = new Face(g, a, b), L = F.L; if (L < 0.03) return; F.side = !near; const pr = profile(a, b, par(i)), tf = topFn(pr), hi = Math.max(...pr.map(p => p[1])), lo = s => groundOn(i, s); F.soil = lo; const yb = along(i).low - (access?.bridge && i === back ? 2.7 : 0.8); // also where a neighbour stands: there is nearly always a slot between two houses, or one stands a step further forward
    const aired = e.k === 'p' && e.nb !== undefined && sideLights(r, i, hi - e.nb, L), round = allRound, mode = near || round || foot !== null ? 0 : flankOf(st, nf), extra = mode && extraOf(st, nf), edge = mode ? edgeOf(roofLine(r, roof, a, b), 0.2) : null, under = Math.min(r.g[i], r.g[(i + 1) % n]) - (r.from === undefined ? 1 : 0), sunk = aired ? Math.max(under, e.nb - 0.6) : under; /* mode: columns of different windows, flanks.js */ let hs = [], doors = []; const rear = behind?.e === i && !near ? behind : null, uneven = rear && nf < TALL && !st.glazed; if (uneven) { const l = openRear(r, lv, rear, L, tf, lo, floors); doors = l.filter(q => q.door); hs = l.filter(q => !q.door).map(q => ({ ...win(q.s0, q.s1, q.y0, q.y1, q.k, !st.late), f: q.f, ...(st.late ? { room: lateFloor(r.seed, q.f) ? 7 : 6 } : {}) })); } else if ((e.k !== 'p' || aired) && L > 1.3) { hs = round ? bayRows(F, 0, L, tf, lo) : mode ? flank(F, { r, a, b, mode, extra, G, fh, low: sunk, lo, top: edge, win: paned }) : rows(F, 0, L, tf, lo, plainRows(e.k === 'o' || near)); if (round) uprights(F, L, e.k === 'p' ? e.nb : Math.min(lo(0.05), lo(L - 0.05)), tf); if (round && st.spandrel) spandrels(K, F, hs, floors, st.winH); if (aired) hs = hs.filter(q => q.y0 > e.nb + 0.5); if (foot !== null) hs = hs.filter(q => q.y0 > foot + 0.05); }
    let door = null;
    if (moved && side.edge === i) {
      door = moved.door;
      const margin = side.wing ? 0.06 : 0.2;
      hs = hs.filter(h => h.s1 < door.s0 - margin || h.s0 > door.s1 + margin || h.y0 > door.y1 + 0.25 || h.y1 < door.y0 - 0.1);
    }
    // Keep the side windows and their sequence even when the fallback
    // leaf has found room on the street. Its former wall stays whole.
    if ((!entered || gableEntry) && foot === null && e.k !== 'p' && (i === back || back < 0) && L > 1.9) { const c = clamp(L * 0.3, 0.85, L - 0.85), y = lo(c), top = Math.min(...[c - 0.55, c + 0.55].map(tf)), y1 = Math.min(y + 2.45, top - 0.2); if (y1 - y > 2.05) { door = { s0: c - 0.55, s1: c + 0.55, y0: y - 0.35, y1, t: 'entry', gnd: y, floor: y + Math.min(0.17, y1 - y - 2.05), r: 0.3, doors: 1, seed: seed(), gate: false }; hs = hs.filter(h => h.s1 < door.s0 - 0.2 || h.s0 > door.s1 + 0.2 || h.y0 > door.y1 + 0.25 || h.y1 < door.y0 - 0.1); entered = true; } }
    // Keep the rear window selection and random draw, but close the
    // gap where that door would open more than a storey below the hall.
    if (gableEntry && door && !moved) { door = null; gableEntry = false; }
    const high = r.o2?.clerestory;
    if (high?.edge === i && e.k === 'o' && foot === null && !near && !door && !hs.length && !doors.length) {
      // Admit light above rising ground. The visible side is obscured
      // glass. Keep its sill clear of the bank and below the roof.
      for (const c of high.at) {
        const s0 = c - 0.45, s1 = c + 0.45, y0 = G + 1.56, y1 = G + 2.26;
        if (s0 < 0.3 || s1 > L - 0.3 || Math.max(lo(s0), lo(s1)) > y0 - 0.35 || Math.min(tf(s0), tf(s1)) < y1 + 0.25) continue;
        hs.push({ s0, s1, y0, y1, k: 'fx', seed: (r.seed + Math.round(c * 100)) & 255, cover: 0, room: 1, ribbed: true });
      }
    }
    const mat = near ? st.wallMat : st.sideMat, col = near ? st.wallCol : st.sideCol; drawWall(F, 0, L, foot ?? yb, pr, door ? [...hs, door] : hs, mat, col, along(i).low); if (door && !moved) { if (access) door.stair = { d0: 0 }; entry(F, door, st, lod, R); if (access) approach(K, F, door, access); if (!lod && r.no) number(F, door); } const W = { ...st.win, trim: st.win.trim ? Math.min(0.09, st.win.trim) : 0, head: 1, ...(st.win.revealMat === MAT.BRICK ? { revealMat: mat, revealCol: col } : {}) };
    // Record these last to keep existing window indices and room seeds.
    if (hs[0]?.ribbed) lights = () => { for (const h of hs) unit(F, h, W); };
    else for (const h of hs) unit(F, h, W);
    const ends = [i - 1, i + 1].map(q => r.e[(q + r.e.length) % r.e.length].k === 'f'); // the street begins at its first end, at its last end
    if (lod < 2 && !near && foot === null && nf < TALL && !st.glazed && !rear?.k && (e.k !== 'p' || e.nb !== undefined)) fitSide(F, { lod, L, lo, top: tf, holes: [...hs, ...doors, ...(door ? [door] : [])], seed: r.seed, col, nb: e.k === 'p' ? e.nb : undefined, bare: st.yardEnd ? st.yardEnd * (ends[0] ? -1 : 1) : 0, flats: r.un });
    if (!near && foot === null && nf < TALL && !st.glazed && !rear?.k) blind(F, { lod, L, lo, top: tf, holes: [...hs, ...doors, ...(door ? [door] : [])], seed: r.seed, col, nb: e.k === 'p' ? e.nb ?? 99 : undefined, year: r.o2?.year || r.year, skin: F.skin?.[0] ?? skinOf(F, hs, mat, col, along(i).low, Math.min(...pr.map(p => p[1]))), ends, full: st.yardEnd, level: G + fh * Math.max(0, Math.round((nf - 1) / 2)), front: st.wallCol, trim: st.trimCol, board: mat === MAT.SIDING ? boardOf(F, mat) : 0 });
    if (lod < 2 && !near && foot === null && nf < TALL && !st.glazed && (mat === MAT.STUCCO || mat === MAT.CONCRETE) && (e.k !== 'p' || e.nb !== undefined)) pours(F, { ...(F.skin?.[0] ?? skinOf(F, hs, mat, col, along(i).low, Math.min(...pr.map(p => p[1])))), seed: r.seed, lod, mat, col, holes: [...hs, ...doors, ...(door ? [door] : [])], top: tf, foot: Math.max(along(i).low, e.k === 'p' ? e.nb : -99), G, fh, low: true, trim: st.win.trim ?? 0 });
    if (mode && (e.k !== 'p' || e.nb !== undefined)) dressFlank(F, { r, a, b, mode, extra, lod, det, lo, top: edge, holes: hs, mat, col, board: boardOf(F, mat), st, trim: st.trimCol, foot: sunk, from: e.k === 'p' ? e.nb : undefined, G, fh, nf, blank: e.k === 'p' && !aired, skin: skinOf(F, hs, mat, col, along(i).low, Math.min(...pr.map(p => p[1]))) });
    if (lod < 2 && !near && mat === MAT.BRICK && foot === null && nf < TALL && !st.glazed && !rear?.k && (e.k !== 'p' || e.nb !== undefined)) bricks.push([F, { front: false, L, lo: e.k === 'p' ? s => Math.max(e.nb, lo(s)) : lo, top: tf }]);
    if (!rear) return; const sd = r.seed & 255; for (const q of doors) leaf(F, q.s0, q.s1, q.y0, q.y1, 0, 1, st, sd, lod);
    // the way into the yard, where neither stair nor deck stands before it
    if (!door && uneven) for (let z = 0; z < 24; z++) { const c = 0.75 + ((z * 7 + (r.seed >> 4)) % 24) / 23 * (L - 1.5), g0 = lo(c), f = floors.find(v => Math.abs(v - g0) < 0.6), y0 = Math.max(f ?? -99, g0 + 0.04), y1 = y0 + 2.04; if (L < 2.2 || y1 > Math.min(tf(c - 0.5), tf(c + 0.5)) - 0.2 || floors.some(v => v > y0 + 0.5 && v < y1 + 0.1) || [...hs, ...doors].some(h => h.s0 < c + 0.62 && h.s1 > c - 0.62 && h.y0 < y1 + 0.2 && h.y1 > y0) || rear.k && c > rear.s0 - 0.6 && c < rear.s1 + 0.6 && (rear.k !== BACK.DECK || rear.fl[0] < y1 + 0.35)) continue; leaf(F, c - 0.42, c + 0.42, y0, y1, 0, r.seed & 1 ? 3 : 0, st, sd, lod); break; }
    if (rear.k) buildRear(F, rear, lod, sd, { st, floors, win, unit, wall: (E, prof, holes, low, yb) => drawWall(E, 0, E.L, yb, prof, holes, old ? MAT.SIDING : st.sideMat, st.sideCol, low), escape: (E, s0, s1, fl) => fireEscape(E, s0, s1, fl.map(v => v + 0.32), lod, 5) });
  }

  for (const f of inOrder(faces, meets)) street(f); crownAll();
  if (r.strings) { const c = Math.cos(r.a), s = Math.sin(r.a), P = ([x, y, z]) => [x * c - z * s, y, x * s + z * c]; for (const q of r.strings) lampions(K, P(q.a), P(q.b), { beat: q.beat }); } // lanterns over Grant Avenue
  for (let i = 0; i < n; i++) if (!inFace.has(i)) plain(P(i), P(i + 1), i);
  // A court inside the house: the rooms round it look into it on every floor, and its ground is paved. What is only a gap of two metres has no windows.
  for (const h of r.holes || []) { const size = Math.abs(h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, round = h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0), wide = 2 * size / (round / 2) /* of a long court its width */, foot = Math.max(...r.g) + 0.06, open = wide > 2.4;
    for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], F = new Face(g, a, b); if (F.L < 0.05) continue; const pr = profile(a, b, 0.2), hs = !open || F.L < 1.4 ? [] : rows(F, 0, F.L, topFn(pr), () => foot, nf >= TALL ? plainRows(false) : plainRows(true)); drawWall(F, 0, F.L, Math.min(...r.g) - 0.5, pr, hs, st.sideMat, st.sideCol, 0); for (const o of hs) unit(F, o, { ...st.win, trim: 0, sill: true }); }
    if (open) { const ix = earcut(h.flat()); g.pen(MAT.CONCRETE, shade([148, 143, 133], 0.92 + 0.16 * ((r.seed * 0.754877) % 1)), r.seed & 255, 1); for (let i = 0; i < ix.length; i += 3) g.poly([0, 1, 2].map(j => { const p = h[ix[i + j]]; return [p[0], foot, p[1]]; }), [0, 1, 0], q => [q[0], q[2], 0, 0]); } }

  // ---- roof
  const flat = [], tris = []; { const v = [], hol = []; for (const p of ring) v.push(p[0], p[1]); for (const h of r.holes || []) { hol.push(v.length / 2); for (const p of h) v.push(p[0], p[1]); } const ix = earcut(v, hol); for (let i = 0; i < ix.length; i += 3) tris.push([0, 1, 2].map(k => [v[ix[i + k] * 2], v[ix[i + k] * 2 + 1]])); }
  const rc = r.rc, light = c => 0.2126 * (c[0] / 255) ** 2.2 + 0.7152 * (c[1] / 255) ** 2.2 + 0.0722 * (c[2] / 255) ** 2.2, main0 = [...rc, light(rc) > (T ? 0.33 : 0.44) ? 2 : light(rc) < 0.085 || (r.seed * 0.618034) % 1 < (T ? 0.62 : 0.42) ? 1 : 0], roofOf = k => r.rm?.[k] ?? main0, { tiled, col: pitchCol } = pitchOf(rc, st, r);
  // what lies on a flat part: 0 gravel, 1 rolled sheets, 2 paint, 3 a timber deck
  const lay = m => (m[3] === 3 ? g.pen(MAT.WOOD, m.slice(0, 3), r.seed & 255, 1) : g.pen(m[3] === 0 ? MAT.GRAVEL : MAT.MEMBRANE, m.slice(0, 3), r.seed & 255, m[3], m === main0 ? r.rd ?? 0 : 0));
  for (const t of tris) for (let j = 0; j < ev.length - 1; j++) for (let i = 0; i < nu; i++) { let p = t; if (Math.max(t[0][0], t[1][0], t[2][0]) < eu[i] || Math.min(t[0][0], t[1][0], t[2][0]) > eu[i + 1] || Math.max(t[0][1], t[1][1], t[2][1]) < ev[j] || Math.min(t[0][1], t[1][1], t[2][1]) > ev[j + 1]) continue; p = clip(p, -1, 0, eu[i]); p = clip(p, 1, 0, -eu[i + 1]); p = clip(p, 0, -1, ev[j]); p = clip(p, 0, 1, -ev[j + 1]); if (p.length < 3 || area(p) < 1e-4) continue; const c = r.cell[j * nu + i], m = r.roof[c < 0 ? 0 : c]; if (m.h !== undefined) { if (m.well === 1) { g.pen(MAT.CONCRETE, [126, 122, 114], r.seed & 255, 1); g.ao = 0.22; } else lay(roofOf(c < 0 ? 0 : m.well ? r.roof.findIndex(w => !w.well) : c)); g.poly(p.map(q => [q[0], m.h, q[1]]), [0, 1, 0], q => [q[0], q[2], (q[0] - eu[0]) / (eu[nu] - eu[0]) * 100, (q[2] - ev[0]) / (ev[ev.length - 1] - ev[0]) * 100]); g.ao = 1; if (!m.well) flat.push(m.h); } else m.p.forEach((q, k) => { let s = p; m.p.forEach((w, z) => { if (z !== k && s.length > 2) s = clip(s, q[0] - w[0], q[1] - w[1], q[2] - w[2]); }); if (s.length < 3 || area(s) < 1e-4) return; const l = Math.hypot(q[0], q[1], 1), up = Math.hypot(q[0], q[1]) || 1; g.pen(tiled ? MAT.ROOF_TILE : MAT.ROOF_SHINGLE, pitchCol, r.seed & 255, 2); g.poly(s.map(w => [w[0], q[2] + q[0] * w[0] + q[1] * w[1], w[1]]), [-q[0] / l, 1 / l, -q[1] / l], w => [(w[0] * -q[1] + w[2] * q[0]) / up, (w[0] * q[0] + w[2] * q[1]) / up * l, 0, 0]); }); }
  // Light wells: walls painted light, the small windows of baths and kitchens, a kerb with a metal cap on the roof, the vents of all floors in a corner, and less and less sky further down. The side that stands on the neighbour's line has no windows.
  const pits = r.roof.some(m => m.well === 1), pitWall = old && st.sideMat === MAT.BRICK ? [MAT.BRICK, mix3(st.sideCol, [226, 222, 212], 0.72), 6] : [st.sideMat === MAT.SHINGLE ? MAT.SIDING : st.sideMat, mix3(st.sideCol, [230, 226, 214], 0.6), st.board || 1];
  function well(F, L, prof, tf, low, k) {
    const top = Math.max(...prof.map(p => p[1])), wide = Math.min(4.5, Math.max(1.2, Math.sqrt(L * depthOf(F, k)))), back = F.p(L / 2, 0, -0.62), blank = !inPoly(ring, back[0], back[2]); g.dim = y => 0.94 / (1 + 1.1 * (Math.max(0, top - y) / wide) ** 1.5) + 0.06;
    const up = prof.map(([s, y]) => [s, y + 0.2]), hs = blank || L < 1.15 ? [] : rows(F, 0, L, tf, () => low + 0.2, nf >= TALL ? plainRows(false) : { w: old ? 0.72 : Math.min(1.2, st.winW), h: old ? 1.3 : 1.15, sill: 1.0, gap: 1.0, margin: 0.24, max: 4, prob: 0.88 }); drawWall(F, 0, L, low - 0.05, up, hs, ...pitWall.slice(0, 2), low); for (const o of hs) unit(F, o, { ...st.win, trim: st.win.trim ? 0.06 : 0, sill: true, wall: { mat: pitWall[0], col: pitWall[1], sd: r.seed & 255, board: pitWall[2] } }); g.dim = null;
    if (lod < 2) for (let i = 0; i + 1 < up.length; i++) { const [s0, h0] = up[i], [s1, h1] = up[i + 1]; if (s1 - s0 < 0.02) continue; g.pen(MAT.METAL, shade(st.sideCol, 0.8), 7); g.quad(F.p(s0, h0, 0.02), F.p(s1, h1, 0.02), F.p(s1, h1, -0.17), F.p(s0, h0, -0.17), [0, 1, 0]); g.pen(MAT.STUCCO, shade(st.sideCol, 0.92), 7); g.quad(F.p(s0, h0 - 0.4, -0.15), F.p(s1, h1 - 0.4, -0.15), F.p(s1, h1, -0.15), F.p(s0, h0, -0.15), [-F.n[0], 0, -F.n[1]]); }
    if (!lod && blank && L > 1.4) { g.dim = y => 0.94 / (1 + 1.1 * (Math.max(0, top - y) / wide) ** 1.5) + 0.06; g.pen(MAT.METAL, shade(pitWall[1], 0.9), 7); for (const s of [0.22, 0.42]) bar(g, F.p(s, low, 0.09), F.p(s, tf(s) + 0.55, 0.09), 0.045, 6); g.dim = null; }
  }
  const depthOf = (F, k) => { let d = 0.4; for (; d < 6; d += 0.4) { const p = F.p(F.L / 2, 0, d); if (roof.at(p[0], p[2]) > r.roof[k].h + 0.5) break; } return d; };
  // steps between roof levels: a door or glazing onto the lower roof, rows of windows where a whole storey and more rises
  for (const { p, q, L, parts } of stepsOf(r, roof)) {
    const F = new Face(g, p, q), prof = parts.flatMap(([s0, s1, t0, t1, , , f], i) => [[i ? s0 + 0.004 : s0, t0 + (f ? 0.12 : 0)], [s1, t1 + (f ? 0.12 : 0)]]), low = Math.min(...parts.map(w => Math.min(w[4], w[5]))), tf = topFn(prof), rise = Math.max(...prof.map(w => w[1])) - low, foot = r.roof[parts[0][7]], slot = foot?.well === 2 && depthOf(F, parts[0][7]) < 2.6, kin = allRound || slot || rise <= 2.3 || L <= 2.4 ? 0 : flankOf(st, nf), more = { r, a: p, b: q, mode: kin, extra: kin && extraOf(st, nf), G, fh, low: low - 1, lo: s => { const e = parts.find(w => s <= w[1]) ?? parts.at(-1); return Math.min(e[4], e[5]) - 0.05; }, top: edgeOf(prof, 0), win: paned }; let hs = []; if (L < 0.1 || rise < 0.05) continue; if (foot?.well === 1) { well(F, L, prof, tf, low, parts[0][7]); continue; }
    const skin = allRound && !slot && rise > fh + 1; if (skin) { hs = bayRows(F, 0, L, tf, () => low + 0.1); uprights(F, L, low, tf); if (st.spandrel) spandrels(K, F, hs, floors, st.winH); } else if (slot) hs = rows(F, 0, L, tf, () => low + 0.2, plainRows(true)); /* a slot along the neighbour */ else if (kin) hs = flank(F, more); else if (rise > 2.3 && L > 2.4) { const c2 = Math.min(12, Math.max(1, Math.floor(L / 3.4))); for (let z = 0; z < c2; z++) if (R() < 0.7) { const mm = L * (z + 0.5) / c2, ww = Math.min(0.95, L / c2 * 0.36); if (Math.min(tf(mm - ww), tf(mm + ww)) > low + 2.25) hs.push(win(mm - ww, mm + ww, low + 0.12, low + 2.1, st.kind === 'modern' ? 'fx' : 'sl')); } } if (!skin && !slot && !kin && rise > 5.2 && L > 2.4) hs.push(...rows(F, 0, L, tf, () => low + 2, plainRows(true)));
    drawWall(F, 0, L, low - 0.05, prof, hs, st.sideMat, st.sideCol, low); for (const o of hs) unit(F, o, { ...st.win, trim: 0, sill: true });
    if (kin) dressFlank(F, { ...more, lod, det, holes: hs, mat: st.sideMat, col: st.sideCol, board: boardOf(F, st.sideMat), st, trim: st.trimCol, foot: low - 1, from: low, nf, skin: skinOf(F, hs, st.sideMat, st.sideCol, low, Math.min(...prof.map(p => p[1]))) });
  }
  // parapet backs, copings and eaves
  for (const [a, b, i, own, some] of [...[ring, ...(r.holes || [])].flatMap(R0 => R0.map((a, i) => [a, R0[(i + 1) % R0.length], i, R0 === ring, R0 === ring && hung.has(i) ? 1 : 0])), ...chords.map(c => [...c, true, 2])]) { const L = len(a, b); if (L < 0.06) continue; const F = new Face(g, a, b), up = own ? par(i) : 0.2, pr = profile(a, b, 0); for (let k = 0; k + 1 < pr.length; k++) { const [s0, h0, f0] = pr[k], [s1, h1, f1] = pr[k + 1]; if (s1 - s0 < 0.02 || Math.abs(h1 - h0) > 0.35 && s1 - s0 < 0.3) continue; if (some && (f0 && f1) !== (some === 1)) continue; if (f0 && f1) { const w = 0.16, cope = [0, 1, 2].map(q => Math.round(0.45 * st.sideCol[q] + 0.25 * st.trimCol[q] + 0.30 * rc[q])); g.pen(st.sideMat === MAT.SIDING ? MAT.STUCCO : st.sideMat, shade(st.sideCol, 0.95), 7); g.quad(F.p(s0, h0, -w), F.p(s1, h1, -w), F.p(s1, h1 + up, -w), F.p(s0, h0 + up, -w), [-F.n[0], 0, -F.n[1]], [[s0, 0, 0.5, 0.3], [s1, 0, 0.5, 0.3], [s1, up, 0.5, 0.3], [s0, up, 0.5, 0.3]]); g.pen(MAT.METAL, shade(cope, 0.9), 7); const y0 = h0 + up, y1 = h1 + up; g.quad(F.p(s0, y0, 0.02), F.p(s1, y1, 0.02), F.p(s1, y1, -w - 0.02), F.p(s0, y0, -w - 0.02), [0, 1, 0]); if (lod < 2 && (!own || r.e[i].k !== 'f')) { g.quad(F.p(s0, y0 - 0.07, 0.02), F.p(s1, y1 - 0.07, 0.02), F.p(s1, y1, 0.02), F.p(s0, y0, 0.02), F.out); g.quad(F.p(s0, y0 - 0.07, 0), F.p(s1, y1 - 0.07, 0), F.p(s1, y1 - 0.07, 0.02), F.p(s0, y0 - 0.07, 0.02), [0, -1, 0]); } }
        else if (own) { const q0 = F.p((s0 + s1) / 2, 0, -0.15), q1 = F.p((s0 + s1) / 2, 0, -0.45), slope = clamp((roofAt(q0[0], q0[2]) - roofAt(q1[0], q1[2])) / 0.3, -1.6, 1.6), rake = T && !!st.gable && r.e[i].k === 'f' && Math.abs(h1 - h0) > 0.2 * (s1 - s0), ov = r.e[i].k === 'p' ? 0.02 : rake || Math.abs(slope) > 0.12 ? 0.38 : 0.2, d = slope * ov, th = rake ? st.gable.barge : 0.15; const nn = Math.hypot(slope, 1); g.pen((T ? tiled : st.kind === 'marina') ? MAT.ROOF_TILE : MAT.ROOF_SHINGLE, pitchCol, r.seed & 255, 2); const in0 = 0.02 - slope * 0.12; g.quad(F.p(s0, h0 + in0, -0.12), F.p(s1, h1 + in0, -0.12), F.p(s1, h1 + d, ov), F.p(s0, h0 + d, ov), [-F.n[0] * slope / nn, 1 / nn, -F.n[1] * slope / nn], [[s0, 0, 0, 0], [s1, 0, 0, 0], [s1, ov, 0, 0], [s0, ov, 0, 0]]); g.pen(MAT.TRIM, st.trimCol, 7); g.quad(F.p(s0, h0 + d - th, ov), F.p(s1, h1 + d - th, ov), F.p(s1, h1 + d, ov), F.p(s0, h0 + d, ov), F.out); g.quad(F.p(s0, h0 - th * 0.8, 0), F.p(s1, h1 - th * 0.8, 0), F.p(s1, h1 + d - th, ov), F.p(s0, h0 + d - th, ov), [0, -1, 0]); } } }
  // ---- things standing on the roof
  lights?.();
  const told = g.open?.length ?? 0;
  for (let [u, v, w, d, h0, base] of r.up || []) {
    if (!inPoly(ring, u, v)) continue; if (T && !flatAt(u, v)) { for (let k = 0; k < 9 && w > 0.3 && d > 0.3; k++) { const out = [[-1, -1], [1, -1], [1, 1], [-1, 1]].filter(([i, j]) => !inPoly(ring, u + i * (w / 2 + 0.35), v + j * (d / 2 + 0.35))); if (!out.length) break; const a = out.reduce((s, q) => s + q[0], 0), b = out.reduce((s, q) => s + q[1], 0); if (Math.abs(a) >= Math.abs(b) && a) { u -= Math.sign(a) * w * 0.08; w *= 0.84; } else { v -= Math.sign(b || 1) * d * 0.08; d *= 0.84; } } if (Math.min(w, d) < 0.45 && Math.max(w, d) > 1.2) continue; } const y9 = roofAt(u, v); if (Math.abs(y9 - base) > 1.2) continue; for (let k = 0; k < 40; k++) { let most = 0, side = null; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { let m = 0; for (let q = -4; q <= 4; q++) if (roofAt(u + (i ? i * w / 2 : q / 4 * w / 2), v + (j ? j * d / 2 : q / 4 * d / 2)) > y9 + 0.5) m++; if (m > most) { most = m; side = [i, j]; } } if (!side) break; if (side[0]) { u -= side[0] * 0.05; w -= 0.1; } else { v -= side[1] * 0.05; d -= 0.1; } } if (w < 0.12 || d < 0.12) continue; const sloped = !flatAt(u, v), y = sloped ? Math.min(y9, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => roofAt(u + i * w / 2, v + j * d / 2)).filter(q => y9 - q < 2)) - 0.03 : y9, h = h0 + y9 - y; const bx = (x0, x1, y0, y1, z0, z1) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let k = 0; k < 4; k++) { const f = new Face(g, q[k], q[(k + 1) % 4]); f.box(0, f.L, y0, y1, 0, 0, 'F'); } g.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0]); }; const A = w * d, first = g.n;
    if (A < 0.75 && h0 > 0.75) { const brick = R() < 0.55; g.pen(brick ? MAT.BRICK : MAT.STUCCO, brick ? [140, 84, 66] : shade(st.sideCol, 0.95), 8, 1); const s = clamp(Math.min(w, d), 0.42, 0.8) / 2; bx(u - s, u + s, y, y + h, v - s, v + s); g.pen(MAT.CONCRETE, [150, 144, 134], 8); bx(u - s - 0.05, u + s + 0.05, y + h, y + h + 0.09, v - s - 0.05, v + s + 0.05); g.pen(MAT.METAL, [110, 70, 54], 8); bar(g, [u, y + h, v], [u, y + h + 0.32, v], 0.1, 8); }
    else if (A < 0.6) { g.pen(MAT.METAL, [150, 152, 152], 8); bar(g, [u, y, v], [u, y + Math.max(0.35, h), v], 0.055, 6); if (!lod) bar(g, [u, y + Math.max(0.35, h), v], [u, y + Math.max(0.35, h) + 0.1, v], 0.11, 8); }
    else if (h0 < 0.75 && A < (T ? 60 : 6) && !sloped) { g.pen(MAT.METAL, [186, 184, 178], 8); bx(u - w / 2, u + w / 2, y, y + 0.22, v - d / 2, v + d / 2); g.pen(MAT.PANE, [120, 138, 142], 8); const t = y + 0.22, k = y + 0.22 + Math.min(0.3, h * 0.6); g.quad([u - w / 2 + 0.05, t, v - d / 2 + 0.05], [u + w / 2 - 0.05, t, v - d / 2 + 0.05], [u + w / 2 - 0.05, k, v], [u - w / 2 + 0.05, k, v], [0, 0.93, -0.36]); g.quad([u - w / 2 + 0.05, k, v], [u + w / 2 - 0.05, k, v], [u + w / 2 - 0.05, t, v + d / 2 - 0.05], [u - w / 2 + 0.05, t, v + d / 2 - 0.05], [0, 0.93, 0.36]); }
    else { const box = h0 > 1.7, own = [0, 1, 2].map(q => Math.round(box || sloped && T ? st.sideCol[q] : 0.6 * st.sideCol[q] + 0.4 * rc[q])), top = roofOf(0); g.pen(box ? st.sideMat : st.sideMat === MAT.BRICK ? MAT.BRICK : MAT.STUCCO, own, 8, st.board || 1); bx(u - w / 2, u + w / 2, y, y + h, v - d / 2, v + d / 2); g.pen(MAT.METAL, shade(own, 0.86), 8); const z = y + h; for (const [a, b, c, e] of [[u - w / 2 - 0.03, u + w / 2 + 0.03, v - d / 2 - 0.03, v - d / 2 + 0.10], [u - w / 2 - 0.03, u + w / 2 + 0.03, v + d / 2 - 0.10, v + d / 2 + 0.03], [u - w / 2 - 0.03, u - w / 2 + 0.10, v - d / 2 + 0.10, v + d / 2 - 0.10], [u + w / 2 - 0.10, u + w / 2 + 0.03, v - d / 2 + 0.10, v + d / 2 - 0.10]]) bx(a, b, z - 0.05, z + 0.07, c, e); if (sloped && T) g.pen(MAT.ROOF_SHINGLE, tiled ? shade(st.sideCol, 0.7) : pitchCol, r.seed & 255, 2); else g.pen(top[3] === 0 ? MAT.GRAVEL : MAT.MEMBRANE, top.slice(0, 3), r.seed & 255, top[3] === 3 ? 1 : top[3]); g.poly([[u - w / 2, z + 0.03, v - d / 2], [u + w / 2, z + 0.03, v - d / 2], [u + w / 2, z + 0.03, v + d / 2], [u - w / 2, z + 0.03, v + d / 2]], [0, 1, 0], q => [q[0], q[2], 0, 0]);
      if (sloped) { const down = [roofAt(u - 0.3, v) - roofAt(u + 0.3, v), roofAt(u, v - 0.3) - roofAt(u, v + 0.3)], q = [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]]; let f = null, best = 0; for (let k = 0; k < 4; k++) { const e = new Face(g, q[k], q[(k + 1) % 4], 0.03), t = e.n[0] * down[0] + e.n[1] * down[1]; if (t > best) { best = t; f = e; } } if (f && f.L > 1 && h0 > 0.7) { const e = Math.min(f.L - 0.4, 1.5) / 2, b0 = Math.max(y9 + 0.1 - best, y + 0.35), b1 = z - 0.22; if (b1 - b0 > 0.45) { const o = win(f.L / 2 - e, f.L / 2 + e, Math.max(b0, b1 - 1.3), b1, e > 0.5 ? 'sl' : st.op); if (lod < 2) unit(f, o, { ...st.win, depth: 0.02, trim: 0.08, sill: true }); } } }
      else if (box) { if (!lod) { const f = new Face(g, [u - w / 2, v + d / 2], [u - w / 2, v - d / 2]); g.pen(MAT.DOOR, [120, 118, 110], 8, 3); f.front(d / 2 - 0.42, d / 2 + 0.42, y + 0.1, y + 2.05, 0.02, (s, e) => [s - d / 2, e - y - 1.07, 0.42, 0.98]); } }
      else if (A > 1.2 && lod < 2) { const along = w > d, n = Math.min(4, Math.floor(Math.max(w, d) / 0.85)); g.pen(MAT.METAL, [196, 196, 192], 8); for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n - 0.5) * (Math.max(w, d) - 0.3), a = along ? u + t : u, b = along ? v : v + t; bar(g, [a, z, b], [a, z + 0.34, b], 0.085, 8); bar(g, [a, z + 0.34, b], [a, z + 0.42, b], 0.14, 8); } } }
    // Below the height of a shed and on a level roof this is only a stand-in: ../assets/roofs.js puts a real chimney, skylight or machine there. Its corners carry 64 more in the number of their material, with which the shader lets it go as the real thing comes (left() in material.js).
    if (h0 <= 1.7 && !sloped && !r.o2?.traced) for (let i = first; i < g.n; i++) g.col[i * 4 + 3] += 64;
  }
  if (g.open) for (let i = told; i < g.open.length; i++) g.open[i].loft = 1;
  buildTops(g, above, lod, r.seed & 255);
  if (st.pergola && main) { // iron frame over the roof terrace along the front
    const a = P(main.i), b = P(main.i + main.m), L = len(a, b), F = new Face(g, a, b), y = Math.max(roofAt(...[F.p(L * 0.3, 0, -1), F.p(L * 0.7, 0, -1)].map(p => [p[0], p[2]])[0]), topFront); g.pen(MAT.METAL, st.pergola, 4); const D = 2.6, H = 2.35, n = 5; for (let i = 0; i <= n; i++) { const s = 0.2 + (L - 0.4) * i / n; bar(g, F.p(s, y, -0.15), F.p(s, y + H, -0.15), 0.035); bar(g, F.p(s, y, -D), F.p(s, y + H, -D), 0.035); bar(g, F.p(s, y + H, 0.1), F.p(s, y + H, -D - 0.2), 0.03); }
    for (const d of [-0.15, -D * 0.5, -D]) bar(g, F.p(0.05, y + H, d), F.p(L - 0.05, y + H, d), 0.035); for (const h of [0.55, 1.05]) bar(g, F.p(0.2, y + h, -0.15), F.p(L - 0.2, y + h, -0.15), 0.018); if (lod < 2) for (let i = 1; i < L / 0.14; i++) bar(g, F.p(0.2 + i * 0.14 * (L - 0.4) / L, y + 0.1, -0.15), F.p(0.2 + i * 0.14 * (L - 0.4) / L, y + 1.05, -0.15), 0.008);
  }
  const signs = {}; for (const [F, w] of bricks) brickwork(F, { ...w, lod, signs, painted: st.board > 5, seed: r.seed, year: r.o2?.year || r.year || 1925, floors, holes: F.cut ?? [] });
  for (const [F, w] of fronts) risers(F, { ...w, painted: st.board > 5 });
  mark(g, r, st, MAT.BRICK); return g.finish(r.o, r.a, r.y);
}
