// One room of a house at one level of detail: the arrays for the graphics card and its line in the table of rooms (see light.js). No three.js: runs in a worker.
import { rng } from '../buildings/geo.js';
import { lampOf, shopLampOf } from '../buildings/lights.js';
import { Pen, rgb } from './pen.js';
import { chanceOf, finish, lin } from './looks.js';
import { shell } from './solids.js';
import { drapeColour } from './fittings.js';
import { ALL } from './wares.js';
import { rays } from './rays.js';
import { box } from './shape.js';
import { M } from './looks.js';
import { sideOf } from './sides.js';

// The table of rooms: one line for each room, texels of four numbers. All places are in the plan of the house, metres, heights above the floor of the room.
//   0 plan's origin in the world, height of the room   1 the plan's x axis and z axis in the world (x, z)   2 box of the room: x, z, width, depth   3 floor colour, number of lights   4 wall colour, number of lamps   5 ceiling colour, number of walls
//   from LIGHT, five for each window or door: middle of its open part, kind (0 window, 1 door, 3 light shaft) | half its width (x, z), half its height, line of the room behind it (or -1) | way into the room (x, z), share of light passing straight, share the cloth scatters | colour of the cloth, seed | width and height of the whole opening over that of the open part, depth of the reveal, 0
//   from LAMP, two for each lamp: middle, radius | colour times strength, on or off   from EDGE: the walls, x0 z0 x1 z1
//   STATE: how far the glass of the four sides of the house is there, 0 to 1   from SHUT, four a texel: how far each way out of the room is open, 0 as long as the next room is not there
export const TABLE = { W: 101, LIGHT: 6, LIGHTS: 6, LAMP: 36, LAMPS: 6, EDGE: 48, EDGES: 48, STATE: 96, SHUT: 97, SHUTS: 16 };
const NOBODY = { style: 'plain', wood: 0.4, hue: 0.2, hue2: 0.6, metal: 0.5, clutter: 0.15, tidy: 0.9, kids: 0, people: 0, money: 0.5, hobbies: [], pet: null, seed: 1 }; // rooms that belong to nobody
const FAR = 4.6, LITTLE = /^(plate|detector|extinguisher|clock|vent|sign|picture|shoes|bag|books|toys|laundry|hooks|guitar|mat|nightstand|board|mailboxes)$/;

// Colour and strength of the lamps in a room, about 1 in brightness: what the painted panes of the house show for the same window or shop. Now and then the only light is a screen.
// How light it is with the lamps on, in lux, averaged over walls, floor and ceiling. One candela per square metre is 0.00017 in the engine's unit (buildings/lights.js).
const LUX = { living: 110, studio: 130, family: 110, dining: 110, bed: 80, guest: 90, study: 160, nook: 90, kitchen: 260, bath: 260, wc: 200, hall: 80, stairs: 80, closet: 100, pantry: 120, laundry: 220, garage: 90, store: 130, common: 160, corridor: 110, lobby: 200, treatment: 500, office: 420, galley: 450, class: 420, club: 80, workshop: 380, library: 320, museum: 200, assembly: 130 };
const TRADE = { gift: 450, grocery: 750, deli: 500, bakery: 350, liquor: 480, cafe: 240, restaurant: 160, bar: 80, clothes: 480, shoes: 480, jewelry: 500, books: 430, tea: 330, gallery: 360, florist: 430, salon: 480, health: 460, laundry: 460, cleaner: 430, bank: 400, office: 420, hardware: 600, furniture: 330, antiques: 260, electronics: 620, bikes: 430, gym: 360, yoga: 200, post: 460, vacant: 110 };
// After dark the camera is set for the street, and the painted panes (buildings/lights.js) show shops and offices as dark as that needs: a shop at 26 lux, an office at 70. Seen from outside the true rooms do the same. -> share of its real light a room keeps then; whoever walks in finds all of it, as eyes get used to the light.
const dimOf = (P, z, late) => { const s = z.unit !== undefined || P.homes[z.home]?.front, l = z.name === 'shop' ? TRADE[z.as] ?? 400 : LUX[z.name] ?? 120; return s ? Math.min(1, 26 * Math.sqrt(l / 430) / l) : late !== undefined ? Math.min(1, 70 / l) : 1; };
const luxOf = (z, tint) => (tint[2] > tint[0] ? 9 : z.name === 'shop' ? TRADE[z.as] ?? 400 : LUX[z.name] ?? (z.use === 'corridor' ? 110 : 120)) * bright(tint) / Math.PI * 0.000171;
function lampsOf(P, z, room) { const s = z.home >= 0 && P.homes[z.home].front || z.unit !== undefined && P.S.fronts?.find(q => q.unit === z.unit); if (s) return shopLampOf(s.seed ?? 0).map(v => v * 1.2); if (z.unit !== undefined) return [1.36, 0.94, 0.56]; const w = biggest(room); if (w) return lampOf(w.seed ?? 0); const c = lampOf(z.id * 37 + P.r.seed); return c[2] > c[0] ? [1.77, 0.845, 0.272] : c; }
const biggest = room => { let best = null, m = 0; for (const s of room.segs) for (const w of s.wins) if (w.win?.shaft === undefined && (w.s1 - w.s0) * (w.head - w.sill) > m) { m = (w.s1 - w.s0) * (w.head - w.sill); best = w.win; } return best; }, bright = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// What a window lets in, from what hangs in front of it. The shares are the same that curtain() in fittings.js draws.
function light(l) {
  const c = chanceOf(l.seed ?? 0, 1), W = Math.hypot(l.a[0], l.a[2]), H = l.b[1], o = { ...l, w: W, h: H, T: 0.72, D: 0, cloth: [1, 1, 1], fw: 1, fh: 1 }; if (l.type === 1) return { ...o, T: l.share, seed: 0 }; if (l.type === 3) return { ...o, T: 0, D: 0.5 };
  if (l.cover === 1) Object.assign(o, { T: 0.26, D: 0.38, cloth: lin('#f1efe8') });
  else if (l.cover === 2) { const s = 0.28 + 0.42 * c; Object.assign(o, { a: l.a.map(v => v * (1 - s)), w: W * (1 - s), fw: 1 / (1 - s), D: 0.05, cloth: lin(drapeColour(l.seed)) }); }
  else if (l.cover === 3) { const s = 0.18 + 0.72 * c, h = H * (1 - s); Object.assign(o, { c: [l.c[0], l.c[1] - H * s, l.c[2]], b: [0, h, 0], h, fh: 1 / (1 - s), D: 0.2, cloth: lin('#ebe4d2') }); }
  else if (l.cover === 4) Object.assign(o, { T: 0.3, D: 0.16, cloth: lin('#ece9e0') });
  else if (l.cover === 5) Object.assign(o, { T: 0, D: 0 }); // the shutter is down
  else if (l.cover === 6) Object.assign(o, { T: 0, D: 0.2, cloth: lin('#cdb58c') }); // brown paper
  else if (l.win?.ribbed) Object.assign(o, { T: 0.2, D: 0.45, cloth: lin('#e6ebe4') });
  return o;
}
// At most `n` lights: neighbours on the same wall are taken together, then small doors are left out.
function few(list, n) {
  const area = l => l.w * l.h * (l.type === 1 ? l.T * 0.25 : l.T + l.D); list = list.slice();
  while (list.filter(l => l.type !== 1).length > n - 1) {
    let best = null; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const p = list[i], q = list[j]; if (p.type !== q.type || p.type === 1) continue; const d = [q.c[0] - p.c[0], q.c[1] - p.c[1], q.c[2] - p.c[2]], v = Math.hypot(...d) + Math.abs(d[0] * p.n[0] + d[2] * p.n[2]) * 6 + (1 - p.n[0] * q.n[0] - p.n[2] * q.n[2]) * 30; if (!best || v < best[0]) best = [v, i, j]; } if (!best) break;
    const p = list[best[1]], q = list[best[2]], t = [-p.n[2], p.n[0]], u = l => (l.c[0] - p.c[0]) * t[0] + (l.c[2] - p.c[2]) * t[1], a = Math.min(-p.w, u(q) - q.w), b = Math.max(p.w, u(q) + q.w), y0 = Math.min(p.c[1] - p.h, q.c[1] - q.h), y1 = Math.max(p.c[1] + p.h, q.c[1] + q.h), w = (b - a) / 2, h = (y1 - y0) / 2, k = Math.min(1, (p.w * p.h + q.w * q.h) / (w * h)), m = (a + b) / 2;
    list.splice(best[2], 1); list[best[1]] = { ...p, c: [p.c[0] + t[0] * m, (y0 + y1) / 2, p.c[2] + t[1] * m], a: [t[0] * w, 0, t[1] * w], b: [0, h, 0], w, h, T: (p.T + q.T) / 2 * k, D: (p.D + q.D) / 2 * k, fw: 1, fh: 1 };
  }
  return list.sort((p, q) => (p.type === 1) - (q.type === 1) || area(q) - area(p)).slice(0, n);
}

// Every corner from the plan of the house into the world, and the box around them all. Small functions of their own: the browser makes these loops fast, inside the long function below it does not.
function carry(pen, n, ao, w0, ex, ez, y0) {
  const P = pen.pos, N = pen.nor, pos = new Float32Array(n * 3), aN = new Int8Array(n * 4), ball = new Float64Array([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]), xx = ex[0], xz = ex[1], zx = ez[0], zz = ez[1], x0 = w0[0], z0 = w0[1];
  for (let i = 0, q = 0, f = 0; i < n; i++, q += 3, f += 4) { const x = P[q], v = P[q + 2], a = N[q], c = N[q + 2], X = x0 + xx * x + zx * v, Y = y0 + P[q + 1], Z = z0 + xz * x + zz * v; pos[q] = X; pos[q + 1] = Y; pos[q + 2] = Z; aN[f] = Math.round((xx * a + zx * c) * 127); aN[f + 1] = Math.round(N[q + 1] * 127); aN[f + 2] = Math.round((xz * a + zz * c) * 127); aN[f + 3] = ao[i] >> 1; if (X < ball[0]) ball[0] = X; if (Y < ball[1]) ball[1] = Y; if (Z < ball[2]) ball[2] = Z; if (X > ball[3]) ball[3] = X; if (Y > ball[4]) ball[4] = Y; if (Z > ball[5]) ball[5] = Z; }
  return { pos, aN, ball };
}
function turned(idx, m, flip) { const out = new Uint32Array(m), a = flip ? 2 : 1, b = flip ? 1 : 2; for (let i = 0; i < m; i += 3) { out[i] = idx[i]; out[i + 1] = idx[i + a]; out[i + 2] = idx[i + b]; } return out; }

// Big rooms are made, sent and shown in parts, so that no part is much more than a megabyte and only what is close has all its detail. About how many corners a piece takes at level 0:
const WEIGHT = { sofa: 5100, bed: 4700, sideboard: 3800, armchair: 3200, kitchenette: 3000, bike: 2500, radiator: 2100, laundry: 2000, shelf: 1800, toybox: 1800, vanity: 1600, sink: 1500, rail: 1500, rack: 1400, car: 1400, windowseat: 1400, bookcase: 1300, basin: 1300, range: 1300, fireplace: 1300, piano: 1300, toilet: 1100, dresser: 1100, cattree: 1100, tub: 1000, table: 800, desk: 800, plant: 800, chair: 550, console: 600, counter: 600, toys: 600, mirrorstation: 600, washpoint: 1500, booth: 2600, pool: 1500, mirrorisle: 900, cart: 700, showcase: 500, deck: 900, showtable: 700, flowerstand: 3000, mannequin: 1500, fitting: 500, bins: 700, backbar: 900, frontdesk: 700, examtable: 900, copier: 400, treadmill: 700, weights: 1800, gymbench: 800, menu: 60, ledge: 300, shopshelf: 200, gondola: 250, cooler: 250, plate: 70, detector: 130, exit: 250, clock: 260, extinguisher: 500, vent: 110, duct: 900, sign: 300, telly: 60, wallheater: 260 }, PART = 21000, SHELL = 7000;
const weigh = p => WEIGHT[p.kind] ?? 300;
// -> [[pieces], ...]: one list for a room that stays whole; else an empty list first (walls, floor, ceiling), then groups of pieces that stand together.
export function divide(list) {
  const sum = l => l.reduce((a, p) => a + weigh(p), 0); if (sum(list) + SHELL < PART * 1.35) return [list];
  const half = l => { const W = sum(l); if (W < PART || l.length < 2) return [l]; const b = [1e9, 1e9, -1e9, -1e9]; for (const p of l) for (const i of [0, 1]) { b[i] = Math.min(b[i], p.at[i]); b[2 + i] = Math.max(b[2 + i], p.at[i]); } const x = b[2] - b[0] > b[3] - b[1] ? 0 : 1, s = l.slice().sort((p, q) => p.at[x] - q.at[x] || p.at[1 - x] - q.at[1 - x]); let a = 0, k = 0; while (k < s.length - 1 && a + weigh(s[k]) / 2 < W / 2) a += weigh(s[k++]); k = Math.max(1, k); return [...half(s.slice(0, k)), ...half(s.slice(k))]; };
  return [[], ...half(list)];
}

// L: layout of the house (inside.js), id: the room. part: which of its parts (divide). -> null, or { id, lod, n, m, the arrays of LAYOUT but aRoom, lampSeen, index, ball, table, doors: [{ light, to }], shuts: [room behind each way out], lamps, glass, spots }
export function cell(L, id, lod = 0, part = 0) {
  const { P, W, F } = L, r = P.r, z = P.zones[id], room = W.get(id); if (!room?.segs.length || /well|lift|void/.test(z.use)) return null;
  const t = z.home >= 0 ? P.tastes?.[z.home] ?? null : null, o = finish(P, z, t), H = z.h, pen = new Pen(lod), list = F.pieces.filter(p => p.room === id), lamps = [], groups0 = divide(list), mine = groups0.length > 1 ? new Set(groups0[part]) : null; // the pieces of other parts are gone through as well: they stand in the light, and some are lamps
  // extra cells of the floor around the feet of furniture, so that the shade under it has something to lie on
  const cuts = { x: [], z: [] }; if (lod < 2) for (const p of list) { if (p.h < 200 || p.y > 300 || /lamp|curtain|picture|uppers/.test(p.kind)) continue; const s = Math.abs(p.n[1]), c = Math.abs(p.n[0]), ex = (p.w * s + p.d * c) / 2000, ez = (p.w * c + p.d * s) / 2000; for (const [k, m, e] of [['x', p.at[0] / 1000, ex], ['z', p.at[1] / 1000, ez]]) cuts[k].push(m - e, m + e, ...(lod ? [] : [m - e - 0.1, m + e + 0.1])); }
  for (const k of ['x', 'z']) { const out = []; for (const v of cuts[k].sort((p, q) => p - q)) if (!out.length || v - out.at(-1) > (lod ? 0.12 : 0.05)) out.push(v); while (out.length > 60) out.splice(Math.floor(out.length / 2), 1); cuts[k] = out; }
  const S = shell(pen, L, z, o, H, cuts), wins = S.lights.filter(l => l.type !== 1), lit = few(S.lights.filter(l => !l.cap).map(light), TABLE.LIGHTS); for (const q of S.shuts) { const i = lit.findIndex(l => l.to === q.to); for (let v = q.v; v < q.e; v++) pen.sd[v * 4 + 1] = i < 0 ? 255 : i; } if (part) pen.n = pen.m = 0; else for (const l of S.lights) if (l.leaf) { const i = lit.findIndex(q => q.to === l.to && q.type === 1); for (let v = l.leaf[0]; v < l.leaf[1]; v++) if (pen.sd[v * 4 + 3] === 255) pen.sd[v * 4 + 3] = i + 1; } // the side of a door ajar that looks into the next room is lit from there: number of that opening + 1
  // Furniture, each piece with its own chances. A lamp says where it is and gets the number of its light; a room with many lamps shares them.
  const heads = list.filter(p => p.kind === 'lamp'), along = box(room.loops), X = along[2] - along[0] > along[3] - along[1] ? 0 : 1, groups = heads.length >= TABLE.LAMPS ? new Map([...heads].sort((p, q) => p.at[X] - q.at[X]).map((p, i) => [p, Math.floor(i * (TABLE.LAMPS - 1) / heads.length)])) : null, tint = lampsOf(P, z, room), screen = tint[2] > tint[0]; let head = null; if (screen) { const q = list.find(p => p.kind === 'tvstand' || p.tv || p.screen), c = [(along[0] + along[2]) / 2, (along[1] + along[3]) / 2]; lamps.push({ p: q ? [(q.at[0] + q.n[0] * 300) / 1000, 1.0, (q.at[1] + q.n[1] * 300) / 1000] : [c[0] / 1000, 0.9, c[1] / 1000], r: 0.24, c: tint.map(v => v * 0.8) }); }
  const lamp = (A, at, radius, colour, power) => { const q = screen ? 0 : bright(lin(colour)) * power, tone = tint.map(v => v * q), w = [0, 1, 2].map(i => A[i] * at[0] + A[3 + i] * at[1] + A[6 + i] * at[2] + A[9 + i]); if (groups?.has(head)) { const g = groups.get(head) + (screen ? 1 : 0), l = lamps[g] ??= { p: [0, 0, 0], r: radius, c: [0, 0, 0], n: 0 }, k = 1 / ++l.n; l.p = l.p.map((v, i) => v + (w[i] - v) * k); l.c = l.c.map((v, i) => v + (tone[i] - v) * k); l.r = radius * Math.sqrt(l.n); return g + 1; } if (lamps.length < TABLE.LAMPS) { lamps.push({ p: w, r: radius, c: tone }); return lamps.length; } let near = 0, d = 1e9; lamps.forEach((l, i) => { const e = Math.hypot(l.p[0] - w[0], l.p[1] - w[1], l.p[2] - w[2]); if (e < d) { d = e; near = i; } }); return near + 1; };
  const w0 = place(P, 0, 0), ex = place(P, 1000, 0).map((v, i) => v - w0[i]), ez = place(P, 0, 1000).map((v, i) => v - w0[i]), flip = ex[0] * ez[1] - ex[1] * ez[0] < 0; // flip: this plan is a mirror image, so writing has to be mirrored too
  const order = p => (p.kind === 'lamp' ? 0 : p.lamp ? 1 : 2); list.sort((p, q) => order(p) - order(q));
  for (const p of list) {
    const f = ALL[p.kind]; if (!f) continue; head = p; const at = [p.at[0] / 1000, p.kind === 'lamp' ? H - (p.low ?? 0) / 1000 : (p.y ?? 0) / 1000, p.at[1] / 1000]; if (lod > 1 && p.kind !== 'lamp' && p.kind !== 'curtain' && !p.lamp && (LITTLE.test(p.kind) || !wins.some(w => Math.hypot(w.c[0] - at[0], w.c[2] - at[2]) < FAR))) continue;
    const own = !mine || mine.has(p), n0 = pen.n, m0 = pen.m; pen.lod = own ? lod : 2; const b = { pen, p: { ...p, room3: H - (p.low ?? 0) / 1000 }, w: p.w / 1000, d: p.d / 1000, h: p.h / 1000, t: t ?? NOBODY, o, z, flip, R: rng(Math.round(p.v * 1e6) + r.seed * 3 + p.at[0]), lod: pen.lod, lamp: (...q) => lamp(pen.M, ...q), light: p.kind === 'curtain' ? windowOf(lit, at) : 255 }; pen.frame([p.n[1], -p.n[0]], p.n, at, () => f(b)); pen.lod = lod; if (!own) { pen.n = n0; pen.m = m0; }
  }
  // what each corner sees, then from the plan into the world
  const boxy = room.loops.length === 1 && room.loops[0].length === 4, segs = room.segs.map(s => [s.a[0] / 1000, s.a[1] / 1000, s.b[0] / 1000, s.b[1] / 1000]), seen = rays(pen, lit, lamps, boxy ? null : segs), n = pen.n, m = pen.m, y0 = r.y + z.y, { pos, aN, ball } = carry(pen, n, seen.ao, w0, ex, ez, y0), index = turned(pen.idx, m, flip);
  const c = [0, 1, 2].map(i => (ball[i] + ball[3 + i]) / 2), rad = Math.hypot(ball[3] - ball[0], ball[4] - ball[1], ball[5] - ball[2]) / 2, frame = { o: [w0[0], y0, w0[1]], ex, ez };
  return { id, lod, part, n, m, position: pos, aN, aCol: pen.col.slice(0, n * 4), aUv: pen.uv.slice(0, n * 4), aSd: pen.sd.slice(0, n * 4), aVis: seen.vis, lampSeen: seen.lamp, index, ball: [...c, rad], table: table(room, o, H, lit, lamps, list, frame, luxOf(z, tint)), doors: lit.map((l, i) => ({ light: i, to: l.to })).filter(d => d.to !== undefined), shuts: S.shuts.slice(0, TABLE.SHUTS).map(q => q.to), lamps: lamps.length, glass: panes(S.lights, frame), spots: seen.spots };
}
// The shop front a room lies behind: a sales room, or the lobby of a hotel or of offices.
const frontOf = (P, z) => { const u = z.sales ? P.homes[z.home]?.front : z.unit !== undefined ? P.S.fronts?.find(q => q.unit === z.unit) : null; return u ? { trade: u.trade, seed: u.seed, cover: u.cover } : undefined; };
// The windows of a room that are painted with a light of their own: [[seed, area], ...].
const votesOf = room => { const m = new Map(); for (const s of room.segs) for (const w of s.wins) if (w.win?.seed !== undefined && w.win.shaft === undefined) m.set(w.win.seed, (m.get(w.win.seed) ?? 0) + (w.s1 - w.s0) * (w.head - w.sill) / 1e6); return [...m]; };
// What the page has to know of a house to choose rooms and levels: [{ id, k, home, use, name, shared, trade, seed and late (of its biggest window), votes, front, ball: [x, y, z, radius], parts: [ball, ...], wins: [[x, y, z, way out x, z, side of the house], ...], y, h, loops: [[[x, z], ...], ...] }], all in the world.
export function rooms({ P, W, F }) {
  const out = []; for (const z of P.zones) {
    const room = W.get(z.id); if (!room?.segs.length || /well|lift|void/.test(z.use)) continue; const b = box(room.loops), H = z.h, y = P.r.y + z.y, m = place(P, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), wins = [];
    for (const s of [...room.segs, ...(room.caps ?? []).map(c => c.seg)]) for (const w of [...s.wins, ...s.doors.filter(d => d.door?.glass).map(d => ({ ...d, sill: d.sill ?? 0, head: (d.sill ?? 0) + 2200, win: d.door.glass }))]) { if (w.win?.shaft !== undefined) continue; const q = (w.s0 + w.s1) / 2, x = s.a[0] + s.t[0] * q, v = s.a[1] + s.t[1] * q, c = place(P, x, v), e = place(P, x - s.n[0] * 1000, v - s.n[1] * 1000); wins.push([c[0], y + (w.sill + w.head) / 2000, c[1], e[0] - c[0], e[1] - c[1], w.win?.side ?? 0]); }
    const whole = [m[0], y + H / 2, m[1], Math.hypot(b[2] - b[0], b[3] - b[1], H * 1000) / 2000], parts = divide(F.pieces.filter(p => p.room === z.id)).map((l, i, all) => { if (all.length < 2 || !i) return whole; const e = [1e9, 1e9, -1e9, -1e9]; for (const p of l) { const q = Math.hypot(p.w, p.d) / 2; for (const j of [0, 1]) { e[j] = Math.min(e[j], p.at[j] - q); e[2 + j] = Math.max(e[2 + j], p.at[j] + q); } } const c = place(P, (e[0] + e[2]) / 2, (e[1] + e[3]) / 2); return [c[0], y + H / 2, c[1], Math.hypot(e[2] - e[0], e[3] - e[1], H * 1000) / 2000]; });
    out.push({ id: z.id, k: z.k, home: z.home, use: z.use, name: z.name, shared: z.home < 0, trade: P.homes[z.home]?.trade, seed: biggest(room)?.seed, votes: votesOf(room), late: biggest(room)?.late, dim: dimOf(P, z, biggest(room)?.late), front: frontOf(P, z), ball: whole, parts, wins, y, h: H, loops: room.loops.map(p => p.map(q => place(P, q[0], q[1]))), ...(z.step?.up > 0 ? { sunk: { deep: z.step.up, loop: [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => place(P, z.step.rect[i], z.step.rect[j])) } } : {}) }); }
  return out;
}
// Windows no room lies behind get a frame and a blind that is down, so that nobody looks into an empty shell. -> for each of the four sides of the house null or { n, arrays of LAYOUT, index, ball }
export function blinds({ P, W }, ops) {
  const r = P.r, c = Math.cos(r.a), s = Math.sin(r.a), mine = new Set(), pens = [null, null, null, null]; for (const room of W.values()) for (const g of [...room.segs, ...(room.caps ?? []).map(c => c.seg)]) { for (const w of g.wins) if (w.win?.i !== undefined) mine.add(w.win.i); for (const d of g.doors) if (d.door?.glass) mine.add(d.door.glass.i); }
  ops.forEach((w, i) => {
    const shop = w.unit !== undefined; if (!(/window|shop/.test(w.kind) || w.glass) || w.open || shop && w.cover === 5 || mine.has(i)) return; const k = sideOf(w.n), pen = pens[k] ??= new Pen(2), n = [w.n[0] * c + w.n[1] * s, -w.n[0] * s + w.n[1] * c], u = (w.a[0] + w.b[0]) / 2, v = (w.a[1] + w.b[1]) / 2, hw = w.w / 2, h = w.y1 - w.y0;
    pen.frame([-n[1], n[0]], n, [r.o[0] + u * c + v * s, r.y + w.y0, r.o[1] - u * s + v * c], () => { const q = (x0, y0, x1, y1, z) => pen.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1]); pen.mat(M.OUTER, ['#d9d3c4', '#cfc9bb', '#e2ded2', '#c9c0ae'][w.seed & 3]); q(-hw, 0, hw, h, -0.05); if (shop) return; pen.mat(M.OUTER, w.col ?? '#e6e2d8'); q(-hw, 0, -hw + 0.05, h, -0.004); q(hw - 0.05, 0, hw, h, -0.004); q(-hw + 0.05, 0, hw - 0.05, 0.06, -0.004); q(-hw + 0.05, h - 0.05, hw - 0.05, h, -0.004); if (((w.frame ?? 1) & 7) === 1) q(-hw + 0.05, h / 2 - 0.025, hw - 0.05, h / 2 + 0.025, -0.004); });
  });
  return pens.map(pen => { if (!pen) return null; const n = pen.n, { pos, aN, ball: b } = carry(pen, n, new Uint8Array(n).fill(255), [0, 0], [1, 0], [0, 1], 0); return { n, position: pos, aN, aCol: pen.col.slice(0, n * 4), aUv: pen.uv.slice(0, n * 4), aSd: pen.sd.slice(0, n * 4), aVis: new Uint8Array(n * 4).fill(255), aRoom: new Uint16Array(n * 2), index: pen.idx.slice(0, pen.m), ball: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2] }; });
}
export const place = (P, x, z) => { const r = P.r, [u, v] = P.S.house(x, z), c = Math.cos(r.a), s = Math.sin(r.a); return [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]; };
// The light a curtain hangs in front of. Several show windows side by side count as one light, so what matters is how far away its rectangle is, not its middle.
const windowOf = (lit, at) => { let k = 255, d = 1.1; lit.forEach((l, i) => { if (l.type !== 0) return; const x = at[0] - l.c[0], z = at[2] - l.c[2], e = Math.abs(x * l.n[0] + z * l.n[2]) + Math.max(0, Math.abs(z * l.n[0] - x * l.n[2]) - l.w); if (e < d) { d = e; k = i; } }); return k; };
// Panes of the windows of this room in the world: middle, half width, half height, way out. For the layer of real glass.
const panes = (lights, { o, ex, ez }) => lights.filter(l => l.type === 0 && !l.win?.open && l.cover !== 5).map(l => ({ c: [o[0] + ex[0] * l.c[0] + ez[0] * l.c[2], o[1] + l.c[1], o[2] + ex[1] * l.c[0] + ez[1] * l.c[2]], a: [ex[0] * l.a[0] + ez[0] * l.a[2], 0, ex[1] * l.a[0] + ez[1] * l.a[2]], h: l.b[1], n: [-(ex[0] * l.n[0] + ez[0] * l.n[2]), 0, -(ex[1] * l.n[0] + ez[1] * l.n[2])], cover: l.cover, seed: l.seed, frame: l.win?.frame, side: l.win?.side }));
function table(room, o, H, lit, lamps, list, { o: w0, ex, ez }, level) {
  const T = TABLE, a = new Float32Array(T.W * 4), set = (i, ...v) => a.set(v, i * 4), b = box(room.loops).map(v => v / 1000), col = c => lin(rgb(c)), mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  // furniture swallows light: the more of the floor it covers, the more the big surfaces are taken to be of its colour
  let cover = 0; for (const q of list) if ((q.y ?? 0) < 300 && q.h > 40) cover += q.w * q.d / 1e6; cover = Math.min(0.75, cover / Math.max(1, room.area)); const wall = mix(o.low ? mix(col(o.wall.col), col(o.low.col), o.low.h / H) : col(o.wall.col), [0.17, 0.15, 0.13], Math.min(0.45, 0.08 + cover * 0.35)); let E = room.segs.map(s => [...s.a, ...s.b].map(v => v / 1000)); if (E.length > T.EDGES) E = [[b[0], b[1], b[0], b[3]], [b[0], b[3], b[2], b[3]], [b[2], b[3], b[2], b[1]], [b[2], b[1], b[0], b[1]]];
  // the lamps of a room are weighed against each other by their builders; together they give the light such a room has
  { const A = room.area, S = 2 * A + H * E.reduce((s, e) => s + Math.hypot(e[2] - e[0], e[3] - e[1]), 0), white = (bright(mix(col(o.floor.col), [0.2, 0.17, 0.14], cover)) * A + bright(col(o.ceil.col)) * A + bright(wall) * (S - 2 * A)) / S, all = lamps.reduce((s, l) => s + bright(l.c) * 4 * Math.PI * l.r * l.r, 0), k = all > 0 ? level * S * (1 - white) / all : 0; for (const l of lamps) l.c = l.c.map(v => v * k); }
  set(0, ...w0, H); set(1, ...ex, ...ez); set(2, b[0], b[1], b[2] - b[0], b[3] - b[1]); set(3, ...mix(col(o.floor.col), [0.2, 0.17, 0.14], cover), lit.length); set(4, ...wall, lamps.length); set(5, ...col(o.ceil.col), E.length);
  lit.forEach((l, i) => { const q = T.LIGHT + i * 5; set(q, ...l.c, l.type); set(q + 1, l.a[0], l.a[2], l.h, -1); set(q + 2, l.n[0], l.n[2], l.T, l.D); set(q + 3, ...l.cloth, l.seed ?? 0); set(q + 4, l.fw, l.fh, l.deep ?? 0.1, 0); });
  lamps.forEach((l, i) => { set(T.LAMP + i * 2, ...l.p, l.r); set(T.LAMP + i * 2 + 1, ...l.c, 0); }); E.forEach((e, i) => set(T.EDGE + i, ...e)); return a;
}
