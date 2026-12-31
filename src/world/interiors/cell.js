// One room of a house at one level of detail: the arrays for the graphics card and its line in the table of rooms (see light.js). No three.js: runs in a worker.
import { rng } from '../buildings/geo.js';
import { lampOf, shopLampOf } from '../buildings/lights.js';
import { Pen, rgb } from './pen.js';
import { chanceOf, finish, lin, sortOf } from './looks.js';
import { shell, stairs } from './solids.js';
import { BLIND, NET, drapeColour, netBehind, rollerColour } from './fittings.js';
import { ALL } from './wares.js';
import { rays } from './rays.js';
import { shade } from './shade.js';
import { box } from './shape.js';
import { M } from './looks.js';
import { sideOf } from './sides.js';

// The table of rooms: one line for each room, texels of four numbers. All places are in the plan of the house, metres, heights above the floor of the room.
//   0 plan's origin in the world, height of the room   1 the plan's x axis and z axis in the world (x, z)   2 box of the room: x, z, width, depth   3 floor colour, number of lights   4 wall colour, number of lamps   5 ceiling colour, number of walls
//   from LIGHT, five for each window or door: middle of its open part, kind (0 window, 1 door, 3 light shaft) | half its width (x, z), half its height, line of the room behind it (or -1) | way into the room (x, z), share of light passing straight, share the cloth scatters | colour of the cloth, seed | width and height of the whole opening over that of the open part, depth of the reveal, share of it that stands open
//   from LAMP, two for each lamp: middle, radius | colour times strength, on or off   from EDGE: the walls, x0 z0 x1 z1
//   STATE: how far the glass of the four sides of the house is there, 0 to 1   from SHUT, four a texel: how far each way out of the room is open, 0 as long as the next room is not there
//   STACK, of a stairwell and of a hall it goes up from: lines of the rooms above and below, how far each of them counts, 0 to 1   HOLE: the part of the plan where the ceiling is open to the room above, x0 z0 x1 z1
export const TABLE = { W: 103, LIGHT: 6, LIGHTS: 6, LAMP: 36, LAMPS: 6, EDGE: 48, EDGES: 48, STATE: 96, SHUT: 97, SHUTS: 16, STACK: 101, HOLE: 102 };
const NOBODY = { style: 'plain', wood: 0.4, hue: 0.2, hue2: 0.6, metal: 0.5, clutter: 0.15, tidy: 0.9, kids: 0, people: 0, money: 0.5, hobbies: [], pet: null, seed: 1 }; // rooms that belong to nobody
const FAR = 4.6, LITTLE = /^(plate|spicerack|detector|extinguisher|clock|vent|sign|picture|shoes|bag|books|toys|laundry|hooks|guitar|mat|nightstand|board|mailboxes|openshelf|calendar|drawing|snapshot|hookrail|slippers|goods|photowall|papercut|coats)$/;

// Colour and strength of the lamps in a room, about 1 in brightness: what the painted panes of the house show for the same window or shop. Now and then the only light is a screen.
// How light it is with the lamps on, in lux, averaged over walls, floor and ceiling. One candela per square metre is 0.00017 in the engine's unit (buildings/lights.js).
const LUX = { living: 110, studio: 130, family: 110, dining: 110, bed: 80, guest: 90, study: 160, nook: 90, kitchen: 260, bath: 260, wc: 200, hall: 80, stairs: 80, stair: 90, closet: 100, pantry: 120, laundry: 220, garage: 90, store: 130, common: 160, corridor: 110, lobby: 200, treatment: 500, office: 420, galley: 450, class: 420, club: 80, workshop: 380, library: 320, museum: 200, assembly: 130 };
const TRADE = { gift: 450, grocery: 750, deli: 500, bakery: 350, liquor: 480, cafe: 240, restaurant: 160, bar: 80, clothes: 480, shoes: 480, jewelry: 500, books: 430, tea: 330, gallery: 360, florist: 430, salon: 480, health: 460, laundry: 460, cleaner: 430, bank: 400, office: 420, hardware: 600, furniture: 330, antiques: 260, electronics: 620, bikes: 430, gym: 360, yoga: 200, post: 460, vacant: 110 };
// After dark the camera is set for the street, and the painted panes (buildings/lights.js) show shops and offices as dark as that needs: a shop at 26 lux, an office at 70. Seen from outside the true rooms do the same. -> share of its real light a room keeps then; whoever walks in finds all of it, as eyes get used to the light.
const dimOf = (P, z, late) => { const s = z.unit !== undefined || P.homes[z.home]?.front, l = z.lux ?? (z.name === 'shop' ? TRADE[z.as] ?? 400 : LUX[z.name] ?? 120); return s ? Math.min(1, 26 * Math.sqrt(l / 430) / l) : late !== undefined ? Math.min(1, 70 / l) : 1; };
const luxOf = (z, tint) => (tint[2] > tint[0] ? 9 : z.lux ? z.lux : z.name === 'shop' ? TRADE[z.as] ?? 400 : LUX[z.name] ?? (z.use === 'corridor' ? 110 : 120)) * bright(tint) / Math.PI * 0.000171;
// Whoever lives there, or looks after the house, buys one kind of bulb for all halls, stairs and closets; how strong it is may differ from lamp to lamp.
const PLAIN = /^(hall|stairs?|corridor|lobby|common|closet|pantry|laundry|store|garage)$/;
const TELLY = [0.33, 0.46, 0.82]; // the light of a television that somebody watches, whatever the seed of the window says (telly in byhand.js)
function lampsOf(P, z, room) { if (z.telly) return TELLY; if (z.tint) return z.tint; /* tint and lux of a zone: what a home arranged by hand says of its light */ const s = z.home >= 0 && P.homes[z.home].front || z.unit !== undefined && P.S.fronts?.find(q => q.unit === z.unit); if (s) return shopLampOf(s.seed ?? 0).map(v => v * 1.2); if (z.unit !== undefined) return [1.36, 0.94, 0.56]; const w = biggest(room), c = w ? lampOf(w.seed ?? 0) : lampOf(z.id * 37 + P.r.seed); if (PLAIN.test(z.name) || /stair|corridor/.test(z.use)) { const q = lampOf(P.r.seed * 7 + (z.home + 2) * 57), t = q[2] > q[0] ? WARM : q, k = Math.sqrt(bright(c)) / bright(t); return t.map(v => v * k); } return c[2] > c[0] && !(w && /living|studio|family|bed|guest/.test(z.name)) ? WARM : c; }
const WARM = [1.77, 0.845, 0.272];
const biggest = room => { let best = null, m = 0; for (const s of room.segs) for (const w of s.wins) if (w.win?.shaft === undefined && (w.s1 - w.s0) * (w.head - w.sill) > m) { m = (w.s1 - w.s0) * (w.head - w.sill); best = w.win; } return best; }, bright = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// What a window lets in, from what hangs in front of it. The shares are the same that curtain() in fittings.js draws.
function light(l) {
  const c = chanceOf(l.seed ?? 0, 1), W = Math.hypot(l.a[0], l.a[2]), H = l.b[1], o = { ...l, w: W, h: H, T: 0.72, D: 0, cloth: [1, 1, 1], fw: 1, fh: 1 }; if (l.type === 1) return { ...o, T: l.share, seed: 0 }; if (l.type === 3) return { ...o, T: 0, D: 0.5 };
  if (l.cover === 1) Object.assign(o, { T: 0.26, D: 0.38, cloth: lin(NET) });
  else if (l.cover === 2) { const s = 0.28 + 0.42 * c, net = netBehind(l.seed ?? 0); Object.assign(o, { a: l.a.map(v => v * (1 - s)), w: W * (1 - s), fw: 1 / (1 - s), ...(net ? { T: 0.26, D: 0.38 * (1 - s), cloth: lin(NET) } : { D: 0.05, cloth: lin(drapeColour(l.seed)) }) }); }
  else if (l.cover === 3) { const s = 0.18 + 0.72 * c, h = H * (1 - s); Object.assign(o, { c: [l.c[0], l.c[1] - H * s, l.c[2]], b: [0, h, 0], h, fh: 1 / (1 - s), D: 0.2, cloth: lin(rollerColour(l.seed ?? 0)) }); }
  else if (l.cover === 4) Object.assign(o, { T: 0.3, D: 0.16, cloth: lin(BLIND) });
  else if (l.cover === 5) Object.assign(o, { T: 0, D: 0 }); // the shutter is down
  else if (l.cover === 6) Object.assign(o, { T: 0, D: 0.2, cloth: lin('#cdb58c') }); // brown paper
  else if (l.win?.ribbed) Object.assign(o, { T: 0.2, D: 0.45, cloth: lin('#e6ebe4') });
  if (l.air) { const s = l.air.s * (o.D > 0.3 ? 0.25 + 0.75 * Math.min(1, l.air.lift) : 1); o.T1 = o.T + (0.92 - o.T) * s; o.D1 = o.D * (1 - s); } // through an open window comes all of the light, and a net only holds it back where it hangs. Kept aside, so that the lights of a room stay in the same order whether its windows are open or shut.
  return o;
}
const aired = l => (l.T1 === undefined ? l : { ...l, T: l.T1, D: l.D1 });
// At most `n` lights: neighbours on the same wall are taken together, then small doors are left out.
function few(list, n) {
  const area = l => l.w * l.h * (l.type === 1 ? l.T * 0.25 : l.T + l.D); list = list.slice();
  while (list.filter(l => l.type !== 1).length > n - 1) {
    let best = null; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const p = list[i], q = list[j]; if (p.type !== q.type || p.type === 1) continue; const d = [q.c[0] - p.c[0], q.c[1] - p.c[1], q.c[2] - p.c[2]], v = Math.hypot(...d) + Math.abs(d[0] * p.n[0] + d[2] * p.n[2]) * 6 + (1 - p.n[0] * q.n[0] - p.n[2] * q.n[2]) * 30; if (!best || v < best[0]) best = [v, i, j]; } if (!best) break;
    const p = list[best[1]], q = list[best[2]], t = [-p.n[2], p.n[0]], u = l => (l.c[0] - p.c[0]) * t[0] + (l.c[2] - p.c[2]) * t[1], a = Math.min(-p.w, u(q) - q.w), b = Math.max(p.w, u(q) + q.w), y0 = Math.min(p.c[1] - p.h, q.c[1] - q.h), y1 = Math.max(p.c[1] + p.h, q.c[1] + q.h), w = (b - a) / 2, h = (y1 - y0) / 2, k = Math.min(1, (p.w * p.h + q.w * q.h) / (w * h)), m = (a + b) / 2;
    list.splice(best[2], 1); list[best[1]] = { ...p, c: [p.c[0] + t[0] * m, (y0 + y1) / 2, p.c[2] + t[1] * m], a: [t[0] * w, 0, t[1] * w], b: [0, h, 0], w, h, T: (p.T + q.T) / 2 * k, D: (p.D + q.D) / 2 * k, ...(p.air || q.air ? { air: p.air ?? q.air, T1: ((p.T1 ?? p.T) + (q.T1 ?? q.T)) / 2 * k, D1: ((p.D1 ?? p.D) + (q.D1 ?? q.D)) / 2 * k } : {}), fw: 1, fh: 1 };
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

// In homes arranged for a film (show, inside.js) single things are far finer than this and wait for nobody but the film; everybody else gets the plain ones, and check-weights.mjs holds them to these numbers.
// Big rooms are made, sent and shown in parts, so that no part is much more than a megabyte and only what is close has all its detail. About how many corners a piece takes at level 0:
const WEIGHT = { sofa: 5100, bed: 4700, sideboard: 3800, armchair: 3200, kitchenette: 3000, bike: 2500, radiator: 2100, laundry: 2000, shelf: 1800, toybox: 1800, vanity: 1600, sink: 1500, rail: 1500, rack: 1400, car: 1400, windowseat: 1400, bookcase: 1300, basin: 1300, range: 1300, fireplace: 1300, piano: 1300, toilet: 1100, dresser: 1100, cattree: 1100, tub: 1000, table: 800, desk: 800, plant: 800, chair: 550, console: 600, counter: 600, toys: 600, mirrorstation: 600, washpoint: 1500, booth: 2600, pool: 1500, mirrorisle: 900, cart: 700, showcase: 500, deck: 900, showtable: 700, flowerstand: 3000, mannequin: 1500, fitting: 500, bins: 700, backbar: 900, frontdesk: 700, examtable: 900, copier: 400, treadmill: 700, weights: 1800, gymbench: 800, menu: 60, ledge: 300, shopshelf: 200, gondola: 250, cooler: 250, cabinet: 1700, plate: 70, detector: 130, exit: 250, clock: 260, extinguisher: 500, vent: 110, duct: 900, sign: 300, telly: 60, wallheater: 260, block: 520 }, PART = 21000, SHELL = 7000;
export const weigh = p => WEIGHT[p.kind] ?? 300;
// -> [[pieces], ...]: one list for a room that stays whole; else an empty list first (walls, floor, ceiling), then groups of pieces that stand together.
export function divide(list) {
  const sum = l => l.reduce((a, p) => a + weigh(p), 0); if (sum(list) + SHELL < PART * 1.35) return [list];
  const half = l => { const W = sum(l); if (W < PART || l.length < 2) return [l]; const b = [1e9, 1e9, -1e9, -1e9]; for (const p of l) for (const i of [0, 1]) { b[i] = Math.min(b[i], p.at[i]); b[2 + i] = Math.max(b[2 + i], p.at[i]); } const x = b[2] - b[0] > b[3] - b[1] ? 0 : 1, s = l.slice().sort((p, q) => p.at[x] - q.at[x] || p.at[1 - x] - q.at[1 - x]); let a = 0, k = 0; while (k < s.length - 1 && a + weigh(s[k]) / 2 < W / 2) a += weigh(s[k++]); k = Math.max(1, k); return [...half(s.slice(0, k)), ...half(s.slice(k))]; };
  return [[], ...half(list)];
}

// ---- walls and furniture. walls: [x0, z0, x1, z1, nx, nz], ...: all of a room in metres, n into it
const BEHIND = 0.012; // where hidden things end behind the face of a wall
const within = (walls, x, z) => { let on = false; for (const w of walls) if ((w[1] > z) !== (w[3] > z) && x < (w[2] - w[0]) * (z - w[1]) / (w[3] - w[1]) + w[0]) on = !on; return on; };
// How far it is from a place to the next wall, straight on.
const reach = (walls, x, z, dx, dz) => { let best = 99; for (const w of walls) { const ex = w[2] - w[0], ez = w[3] - w[1], k = dx * ez - dz * ex; if (Math.abs(k) < 1e-9) continue; const t = ((w[0] - x) * ez - (w[1] - z) * ex) / k, u = ((w[0] - x) * dz - (w[1] - z) * dx) / k; if (t > 0 && t < best && u >= 0 && u <= 1) best = t; } return best; };
// What a piece puts beyond a wall is folded back to just behind the face of it: unseen on this side, and it does not come out in the next room. at: its place. hang: the way a curtain looks into the room, which may fill the opening behind it but not reach sideways into the next wall. nooks: outlines of what else belongs to the room. top(x, z): the ceiling there, or null.
function fold(pen, n0, walls, nooks, at, hang, top) {
  const P = pen.pos, a = n0 * 3, e = pen.n * 3; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let q = a; q < e; q += 3) { const x = P[q], z = P[q + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; if (top && P[q + 1] > 1.8) { const h = top(x, z) + BEHIND; if (P[q + 1] > h) P[q + 1] = h; } }
  const near = walls.filter(w => Math.max(w[0], w[2]) > x0 - BEHIND && Math.min(w[0], w[2]) < x1 + BEHIND && Math.max(w[1], w[3]) > z0 - BEHIND && Math.min(w[1], w[3]) < z1 + BEHIND && !(hang && w[4] * hang[0] + w[5] * hang[1] > 0.9 && Math.abs((at[0] - w[0]) * w[4] + (at[2] - w[1]) * w[5]) < 0.3)); if (!near.length) return;
  for (let q = a; q < e; q += 3) {
    let x = P[q], z = P[q + 2]; if (hang) { const l = -0.04 - (x - at[0]) * hang[0] - (z - at[2]) * hang[1]; if (l > 0) { x += hang[0] * l; z += hang[1] * l; } } let over = false; for (const w of near) if ((x - w[0]) * w[4] + (z - w[1]) * w[5] < -BEHIND) { over = true; break; } if (!over || within(walls, x, z) || nooks.some(w => within(w, x, z))) continue;
    let best = 1e9, bx = 0, bz = 0; for (const w of near) { const ex = w[2] - w[0], ez = w[3] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * ex + (z - w[1]) * ez) / (ex * ex + ez * ez || 1))), px = w[0] + ex * t, pz = w[1] + ez * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; bx = px; bz = pz; } } if (best <= BEHIND) continue;
    P[q] += (bx - x) * (1 - BEHIND / best); P[q + 2] += (bz - z) * (1 - BEHIND / best);
  }
}
// How much room there is left and right of a piece, half a metre before the wall behind it: to a wall or to the next tall thing. -> [left, right] in metres
function beside(p, list, walls) {
  const X = [p.n[1], -p.n[0]], f = 0.5 - p.d / 2000, x = p.at[0] / 1000 + p.n[0] * f, z = p.at[1] / 1000 + p.n[1] * f; return [-1, 1].map(e => { let d = reach(walls, x, z, X[0] * e, X[1] * e); for (const o of list) { if (o === p || o.h < 600 || (o.y ?? 0) > 400 || o.kind === 'lamp' || o.kind === 'curtain') continue; const c = Math.abs(o.n[0] * p.n[0] + o.n[1] * p.n[1]) > 0.7, u = ((o.at[0] - p.at[0]) * X[0] + (o.at[1] - p.at[1]) * X[1]) / 1000 * e - (c ? o.w : o.d) / 2000, v = Math.abs((o.at[0] / 1000 - x) * p.n[0] + (o.at[1] / 1000 - z) * p.n[1]) - (c ? o.d : o.w) / 2000; if (v < 0.08 && u > 0) d = Math.min(d, u); } return d; });
}

// How far a round thing may miss its circle (pen.fine), from how near a film's lens passes it: a quarter of a dot of a picture 3840 wide. way: [x, height, z] in the plan, millimetres
function close(way, p) { const s = Math.abs(p.n[1]) > 0.7, w = (s ? p.w : p.d) / 2, d = (s ? p.d : p.w) / 2, y0 = p.y ?? 0, y1 = p.kind === 'lamp' ? 1e4 : y0 + p.h; let best = 1e9; for (let i = 0; i + 1 < way.length; i++) for (let k = 0; k <= 8; k++) { const q = way[i].map((v, j) => v + (way[i + 1][j] - v) * k / 8); best = Math.min(best, Math.hypot(Math.max(Math.abs(q[0] - p.at[0]) - w, 0), p.kind === 'lamp' ? 1200 : Math.max(y0 - q[1], q[1] - y1, 0), Math.max(Math.abs(q[2] - p.at[1]) - d, 0))); } return best < 3000 ? 2e-5 + 1e-7 * Math.max(0, best - 100) : 0; }

// Up to eight solid wall rectangles in metres from the finished shell.
// x0,z0, x1,z1, bottom, top, nx,nz. Edge crossed with up faces the room,
// including on mirrored plans. Keep a margin on every edge of the grid.
function wallPlanes(rows, pos, normals) {
  if (!rows?.length) return;
  rows.sort((a, b) => b[2] - a[2]);
  const out = new Float32Array(8 * Math.min(rows.length, 8)), margin = .03;
  for (let i = 0; i < out.length; i += 8) {
    const [a, b] = rows[i / 8], u = a * 3, v = b * 3;
    const dx = pos[v] - pos[u], dz = pos[v + 2] - pos[u + 2];
    const reverse = dx * normals[4 * a + 2] < dz * normals[4 * a];
    const f = (reverse ? -1 : 1) / Math.hypot(dx, dz), x = dx * f, z = dz * f;
    const j = reverse ? v : u, k = reverse ? u : v;
    out[i] = pos[j] + x * margin;
    out[i + 1] = pos[j + 2] + z * margin;
    out[i + 2] = pos[k] - x * margin;
    out[i + 3] = pos[k + 2] - z * margin;
    out[i + 4] = pos[u + 1] + margin;
    out[i + 5] = pos[v + 1] - margin;
    out[i + 6] = -z;
    out[i + 7] = x;
  }
  return out;
}

// What a home arranged by hand (byhand.js) has painted its own way
const painted = (o, by) => (by ? { ...o, ...by } : o);
// L: layout of the house (inside.js), id: the room. part: which of its parts (divide). -> null, or { id, lod, n, m, the arrays of LAYOUT but aRoom, lampSeen, index, ball, table, doors: [{ light, to }], shuts: [room behind each way out], lamps, glass, spots }
export function cell(L, id, lod = 0, part = 0) {
  const { P, W, F } = L, r = P.r, z = P.zones[id], room = W.get(id); if (!room?.segs.length || /well|lift|void/.test(z.use)) return null;
  const t = z.home >= 0 ? P.tastes?.[z.home] ?? null : null, o = painted(finish(P, z, t), L.paint?.[id]), H = z.h, pen = new Pen(lod), list = F.pieces.filter(p => p.room === id), lamps = [], nets = [], groups0 = divide(list), mine = groups0.length > 1 ? new Set(groups0[part]) : null; // the pieces of other parts are gone through as well: they stand in the light, and some are lamps
  // extra cells of the floor around the feet of furniture, so that the shade under it has something to lie on
  const cuts = { x: [], z: [] }; if (lod < 2) for (const p of list) { if (p.h < 200 || p.y > 300 || /lamp|curtain|picture|uppers/.test(p.kind)) continue; const s = Math.abs(p.n[1]), c = Math.abs(p.n[0]), ex = (p.w * s + p.d * c) / 2000, ez = (p.w * c + p.d * s) / 2000; for (const [k, m, e] of [['x', p.at[0] / 1000, ex], ['z', p.at[1] / 1000, ez]]) cuts[k].push(m - e, m + e, ...(lod ? [] : [m - e - 0.1, m + e + 0.1])); }
  for (const k of ['x', 'z']) { const out = []; for (const v of cuts[k].sort((p, q) => p - q)) if (!out.length || v - out.at(-1) > (lod ? 0.12 : 0.05)) out.push(v); while (out.length > 60) out.splice(Math.floor(out.length / 2), 1); cuts[k] = out; }
  if (!lod && L.way) { cuts.hung = list.filter(p => p.spread).map(p => { const [x, a, b] = p.spread; return [p.at[0], p.at[1], p.n[0], p.n[1], p.w / 2000 + x, (p.y ?? 0) / 1000 - a, (p.y ?? 0) / 1000 + b]; }); if (o.wall.id === M.PAINT) o.wall = { ...o.wall, s: [o.wall.s[0], o.wall.s[1], 150] }; } // spread: how far beside, below and above its foot a piece throws small shadows
  const bands = (pen.fine = !lod && L.way ? 8e-5 : 0, !part && !lod && !room.lid) && !z.step && !z.ramp && z.use !== 'stair' ? [] : null;
  const kin = stairs(P, z), up = z.use === 'stair' ? kin.up : kin.holes[0]?.to, S = shell(pen, L, z, o, H, cuts, bands), wins = S.lights.filter(l => l.type !== 1 && !l.shut), bright1 = few(S.lights.filter(l => !l.cap && !l.shut).map(light), TABLE.LIGHTS - (z.use !== 'big' && S.lights.some(l => l.street) ? 1 : 0)).map(aired), lit = [...bright1, ...S.lights.filter(l => l.shut).map(l => ({ ...light(l), T: 0, D: 0 })).sort((p, q) => (q.street ? 1 : 0) - (p.street ? 1 : 0) || q.w * q.h - p.w * p.h).slice(0, TABLE.LIGHTS - bright1.length)], hung = pen.hung ?? []; /* closed doors come last in the table and count only once they open; the street door of a hall always has its place there, or its leaf would stand in daylight that the wall beside it does not get. Shops have their windows. */ for (const q of S.shuts) { const i = lit.findIndex(l => l.to === q.to); for (let v = q.v; v < q.e; v++) pen.sd[v * 4 + 1] = i < 0 ? 255 : i; } if (part) pen.n = pen.m = 0; else for (const l of S.lights) if (l.leaf) { const i = lit.findIndex(q => q.to === l.to && q.type === 1); for (let v = l.leaf[0]; v < l.leaf[1]; v++) if (pen.sd[v * 4 + 3] === 255) pen.sd[v * 4 + 3] = i + 1; } // the side of a door ajar that looks into the next room is lit from there: number of that opening + 1
  // Furniture, each piece with its own chances. A lamp says where it is and gets the number of its light; a room with many lamps shares them.
  const heads = list.filter(p => p.kind === 'lamp'), along = box(room.loops), X = along[2] - along[0] > along[3] - along[1] ? 0 : 1, groups = heads.length >= TABLE.LAMPS ? new Map([...heads].sort((p, q) => p.at[X] - q.at[X]).map((p, i) => [p, Math.floor(i * (TABLE.LAMPS - 1) / heads.length)])) : null, tint = lampsOf(P, z, room), screen = tint[2] > tint[0]; let head = null; if (screen) { const q = list.find(p => p.kind === 'tvstand' || p.tv || p.screen), c = [(along[0] + along[2]) / 2, (along[1] + along[3]) / 2]; lamps.push({ p: q ? [(q.at[0] + q.n[0] * 300) / 1000, 1.0, (q.at[1] + q.n[1] * 300) / 1000] : [c[0] / 1000, 0.9, c[1] / 1000], r: 0.24, c: tint.map(v => v * 0.8) }); }
  const lamp = (A, at, radius, colour, power, shade = 0) => { const q = head?.off ? 0 : bright(lin(colour)) * power * (head?.power ?? 1), tone = (head?.tint ?? (screen ? WARM : tint)).map(v => v * q), w = [0, 1, 2].map(i => A[i] * at[0] + A[3 + i] * at[1] + A[6 + i] * at[2] + A[9 + i]); if (groups?.has(head)) { const g = groups.get(head) + (screen ? 1 : 0), l = lamps[g] ??= { p: [0, 0, 0], r: radius, c: [0, 0, 0], n: 0, s: shade }, k = 1 / ++l.n; l.p = l.p.map((v, i) => v + (w[i] - v) * k); l.c = l.c.map((v, i) => v + (tone[i] - v) * k); l.r = radius * Math.sqrt(l.n); return g + 1; } if (lamps.length < TABLE.LAMPS) { lamps.push({ p: w, r: radius, c: tone, s: shade }); return lamps.length; } let near = 0, d = 1e9; lamps.forEach((l, i) => { const e = Math.hypot(l.p[0] - w[0], l.p[1] - w[1], l.p[2] - w[2]); if (e < d) { d = e; near = i; } }); return near + 1; };
  const w0 = place(P, 0, 0), ex = place(P, 1000, 0).map((v, i) => v - w0[i]), ez = place(P, 0, 1000).map((v, i) => v - w0[i]), flip = ex[0] * ez[1] - ex[1] * ez[0] < 0; // flip: this plan is a mirror image, so writing has to be mirrored too
  const walls = room.segs.map(s => [s.a[0] / 1000, s.a[1] / 1000, s.b[0] / 1000, s.b[1] / 1000, s.n[0], s.n[1]]), sky = z.use === 'stair' || kin.holes.length ? null : room.lid ? (x, v) => room.lid.at(x * 1000, v * 1000) / 1000 : () => H, nooks = (room.caps ?? []).map(c => c.loop.map((p, i) => { const q = c.loop[(i + 1) % c.loop.length]; return [p[0] / 1000, p[1] / 1000, q[0] / 1000, q[1] / 1000, 0, 0]; }));
  const order = p => (p.kind === 'lamp' ? 0 : p.lamp ? 1 : 2); list.sort((p, q) => order(p) - order(q));
  for (const p of list) {
    const f = ALL[p.kind]; if (!f) continue; head = p; const at = [p.at[0] / 1000, p.kind === 'lamp' ? H - (p.low ?? 0) / 1000 : (p.y ?? 0) / 1000, p.at[1] / 1000]; if (lod > 1 && p.kind !== 'lamp' && p.kind !== 'curtain' && !p.lamp && (LITTLE.test(p.kind) || !wins.some(w => Math.hypot(w.c[0] - at[0], w.c[2] - at[2]) < FAR))) continue;
    const own = !mine || mine.has(p), n0 = pen.n, m0 = pen.m; pen.lod = own ? lod : 2; pen.fine = !lod && own && L.way ? p.near ?? close(L.way, p) : 0; const b = { pen, p: { ...p, room3: H - (p.low ?? 0) / 1000 }, w: p.w / 1000, d: p.d / 1000, h: p.h / 1000, t: t ?? NOBODY, o, z, flip, R: rng(Math.round(p.v * 1e6) + r.seed * 3 + p.at[0]), lod: pen.lod, lamp: (...q) => lamp(pen.M, ...q), light: p.kind === 'curtain' ? windowOf(bright1, at) : 255, air: p.kind === 'curtain' ? P.air?.get(p.no) : undefined, net: own && !lod && p.kind === 'curtain' ? q => nets.push({ ...q, at, way: p.n }) : null, screen }; if (p.kind === 'toilet') b.side = beside(p, list, walls); let way = p.n; if (p.kind === 'lamp' && (p.style === 'spot' || p.style === 'tube')) { const free = v => Math.min(reach(walls, at[0], at[2], v[0], v[1]), reach(walls, at[0], at[2], -v[0], -v[1])), x = [way[1], -way[0]]; if (free(x) < 0.64 && free(way) > free(x)) way = x; } // a long lamp in a narrow hall runs along it
    pen.frame([way[1], -way[0]], way, at, () => { b.M = pen.M; f(b); }); pen.lod = lod; pen.fine = 0; if (!own) { pen.n = n0; pen.m = m0; } else fold(pen, n0, walls, nooks, at, p.kind === 'curtain' ? p.n : null, p.kind === 'lamp' ? null : sky);
  }
  // what each corner sees, then from the plan into the world
  const boxy = room.loops.length === 1 && room.loops[0].length === 4, segs = room.segs.map(s => [s.a[0] / 1000, s.a[1] / 1000, s.b[0] / 1000, s.b[1] / 1000]), seen = shade(pen, bright1, lamps, rays(pen, bright1, lamps, boxy ? null : segs, !lod && !!z.pool)), n = pen.n, m = pen.m, y0 = r.y + z.y, { pos, aN, ball } = carry(pen, n, seen.ao, w0, ex, ez, y0), index = turned(pen.idx, m, flip);
  const c = [0, 1, 2].map(i => (ball[i] + ball[3 + i]) / 2), rad = Math.hypot(ball[3] - ball[0], ball[4] - ball[1], ball[5] - ball[2]) / 2, frame = { o: [w0[0], y0, w0[1]], ex, ez };
  return sorted({ opaque: wallPlanes(bands, pos, aN), id, lod, part, n, m, position: pos, aN, aCol: pen.col.slice(0, n * 4), aUv: pen.uv.slice(0, n * 4), aSd: pen.sd.slice(0, n * 4), aVis: seen.vis, lampSeen: seen.lamp, index, ball: [...c, rad], table: table(room, o, H, lit, lamps, list, frame, screen ? [luxOf(z, tint), luxOf(z, WARM)] : luxOf(z, tint), bright1.length, z.use === 'stair' ? null : kin.holes[0], z.pool), up, down: z.use === 'stair' ? kin.down : undefined, screen, count: bright1.length, hung: leaves(hung, part ? null : aN, w0, ex, ez, y0), ways: lit.map((l, i) => ({ light: i, door: l.door, rest: l.T, street: !!l.street })).filter((q, i) => q.door !== undefined && (q.street || lit[i].type === 1)), full: lit.length, doors: lit.map((l, i) => ({ light: i, to: l.to })).filter(d => d.to !== undefined), shuts: S.shuts.slice(0, TABLE.SHUTS).map(q => q.to), lamps: lamps.length, glass: panes(S.lights, frame), air: airOf(P, room), spots: seen.spots, small: seen.small, nets: nets.map(({ at, way, ...q }) => { const to = (x, z) => [ex[0] * x + ez[0] * z, 0, ex[1] * x + ez[1] * z]; return { ...q, at: [w0[0] + ex[0] * at[0] + ez[0] * at[2], y0 + at[1], w0[1] + ex[1] * at[0] + ez[1] * at[2]], x: to(way[1], -way[0]), n: to(way[0], way[1]) }; }) });
}
// Which windows of a room stand open and how far, as a word: a room made when others did needs new light and new glass (index.js).
const airOf = (P, room) => (P.air ? [...room.segs, ...(room.caps ?? []).map(c => c.seg)].flatMap(s => s.wins).filter(w => P.air.has(w.win?.i)).map(w => { const a = P.air.get(w.win.i); return [w.win.i, a.k, a.lift, a.u].join(':'); }).join(' ') : '');
// The corners in the order of the shaders that draw them (SORTS in looks.js), and the triangles likewise. Adds sets: [{ s: which shader, v: its first corner, n: how many, i: its first number in the index, m: how many }].
function shift1(a, b, at, n) { for (let v = 0; v < n; v++) b[at[v]] = a[v]; }
function shift2(a, b, at, n) { for (let v = 0, p = 0; v < n; v++, p += 2) { const q = at[v] * 2; b[q] = a[p]; b[q + 1] = a[p + 1]; } }
function shift3(a, b, at, n) { for (let v = 0, p = 0; v < n; v++, p += 3) { const q = at[v] * 3; b[q] = a[p]; b[q + 1] = a[p + 1]; b[q + 2] = a[p + 2]; } }
function shift(a, at) { const b = new a.constructor(a.length), n = at.length, w = a.byteLength / n / 4; if (w < 1) { for (let v = 0; v < n; v++) b[at[v]] = a[v]; return b; } (w === 1 ? shift1 : w === 2 ? shift2 : shift3)(new Uint32Array(a.buffer, a.byteOffset, n * w), new Uint32Array(b.buffer), at, n); return b; } // moved in words of four bytes, whatever they hold: loops that meet one type of array only are ten times as fast
function sorted(c) {
  const { n, m, index, aCol } = c, of = new Uint8Array(n), N = [0, 0, 0, 0], I = [0, 0, 0, 0]; for (let v = 0; v < n; v++) N[of[v] = sortOf[aCol[v * 4 + 3]]]++; for (let t = 0; t < m; t += 3) I[of[index[t]]] += 3;
  const from = l => l.map((_, k) => l.slice(0, k).reduce((a, b) => a + b, 0)), V = from(N), J = from(I); c.sets = N.map((q, s) => ({ s, v: V[s], n: q, i: J[s], m: I[s] })).filter(q => q.m); if (N.includes(n)) return c;
  const at = new Uint32Array(n), v0 = V.slice(), i0 = J.slice(), out = new Uint32Array(m); for (let v = 0; v < n; v++) at[v] = v0[of[v]]++; for (let t = 0; t < m; t += 3) { const k = of[index[t]], q = i0[k]; out[q] = at[index[t]]; out[q + 1] = at[index[t + 1]]; out[q + 2] = at[index[t + 2]]; i0[k] += 3; }
  c.index = out; for (const k of ['position', 'aN', 'aCol', 'aUv', 'aSd', 'aVis', 'lampSeen']) c[k] = shift(c[k], at); return c;
}
// Which leaf of which door a corner belongs to, 1 to 126: the shade byte of a corner that can turn carries it with a minus sign (hinges.js).
export const markOf = (door, leaf) => 1 + (door * 2 + leaf) % 126;
// Marks the corners of the leaves that can turn. -> the inner ones of them in the world: [{ door, mark, x, z: the hinge, vx, vz: from there to the free edge, y0, y1, sense: which way round it opens (1 or -1), rest: the angle it is drawn at }]
function leaves(list, aN, w0, ex, ez, y0) {
  const out = [], to = v => [ex[0] * v[0] + ez[0] * v[1], ex[1] * v[0] + ez[1] * v[1]]; for (const q of list) { const mark = markOf(q.d, q.k); if (aN) for (let v = q.v0; v < q.v1; v++) aN[v * 4 + 3] = -mark; if (!q.h) continue; const h = to(q.h), w = to(q.w), c = to(q.c), o = to(q.o); out.push({ door: q.d, mark, x: w0[0] + h[0], z: w0[1] + h[1], vx: w[0], vz: w[1], y0: y0 + q.y0, y1: y0 + q.y1, sense: c[0] * o[1] - c[1] * o[0] > 0 ? 1 : -1, rest: q.rest, profile: q.profile, ...(q.fold && { fold: true }) }); } return out;
}
// The shop front a room lies behind: a sales room, or the lobby of a hotel or of offices.
const frontOf = (P, z) => { const u = z.sales ? P.homes[z.home]?.front : z.unit !== undefined ? P.S.fronts?.find(q => q.unit === z.unit) : null; return u ? { trade: u.trade, seed: u.seed, cover: u.cover } : undefined; };
// The windows of a room that are painted with a light of their own: [[seed, area], ...].
const votesOf = room => { const m = new Map(); for (const s of room.segs) for (const w of s.wins) if (w.win?.seed !== undefined && w.win.shaft === undefined) m.set(w.win.seed, (m.get(w.win.seed) ?? 0) + (w.s1 - w.s0) * (w.head - w.sill) / 1e6); return [...m]; };
// What the page has to know of a house to choose rooms and levels: [{ id, k, home, use, name, shared, trade, seed and late (of its biggest window), votes, front, ball: [x, y, z, radius], parts: [ball, ...], wins: [[x, y, z, way out x, z, side of the house, its number in openings(), height, seed, cover], ...], y, h, loops: [[[x, z], ...], ...] }], all in the world.
// close: what is to be drawn by itself from a hand's breadth (close/index.js), with its place and the way it faces.
export function rooms({ P, W, F, close = [] }) {
  const out = []; for (const z of P.zones) {
    const room = W.get(z.id); if (!room?.segs.length || /well|lift|void/.test(z.use)) continue; const b = box(room.loops), H = z.h, y = P.r.y + z.y, m = place(P, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), wins = [];
    for (const s of [...room.segs, ...(room.caps ?? []).map(c => c.seg)]) for (const w of [...s.wins, ...s.doors.filter(d => d.door?.glass || d.door?.swing?.glass).map(d => ({ ...d, sill: d.sill ?? 0, head: (d.sill ?? 0) + 2200, win: d.door.glass ?? { side: d.door.swing.side } }))]) { if (w.win?.shaft !== undefined) continue; const q = (w.s0 + w.s1) / 2, x = s.a[0] + s.t[0] * q, v = s.a[1] + s.t[1] * q, c = place(P, x, v), e = place(P, x - s.n[0] * 1000, v - s.n[1] * 1000); wins.push([c[0], y + (w.sill + w.head) / 2000, c[1], e[0] - c[0], e[1] - c[1], w.win?.side ?? 0, w.win?.i, (w.head - w.sill) / 1000, w.win?.seed, w.win?.cover]); }
    const whole = [m[0], y + H / 2, m[1], Math.hypot(b[2] - b[0], b[3] - b[1], H * 1000) / 2000], parts = divide(F.pieces.filter(p => p.room === z.id)).map((l, i, all) => { if (all.length < 2 || !i) return whole; const e = [1e9, 1e9, -1e9, -1e9]; for (const p of l) { const q = Math.hypot(p.w, p.d) / 2; for (const j of [0, 1]) { e[j] = Math.min(e[j], p.at[j] - q); e[2 + j] = Math.max(e[2 + j], p.at[j] + q); } } const c = place(P, (e[0] + e[2]) / 2, (e[1] + e[3]) / 2); return [c[0], y + H / 2, c[1], Math.hypot(e[2] - e[0], e[3] - e[1], H * 1000) / 2000]; });
    const fine = close.filter(q => q.room === z.id).map(q => { const a = place(P, ...q.at), b = place(P, q.at[0] + q.n[0] * 1000, q.at[1] + q.n[1] * 1000); return { ...q, at: [a[0], y + (q.y ?? 0) / 1000, a[1]], n: [b[0] - a[0], b[1] - a[1]] }; });
    const perch = F.pieces.filter(p => p.room === z.id && /^(bayseat|windowseat|cattree)$/.test(p.kind)).map(p => { const a = place(P, ...p.at), b = place(P, p.at[0] + p.n[0] * 1000, p.at[1] + p.n[1] * 1000); return { kind: p.kind, soft: !!p.soft, at: [a[0], y + p.h / 1000, a[1]], n: [b[0] - a[0], b[1] - a[1]], w: p.w / 1000, d: p.d / 1000 }; }); // where a cat likes to be (assets/cats/town.js)
    out.push({ ...(fine.length ? { close: fine } : {}), ...(perch.length ? { perch } : {}), id: z.id, k: z.k, home: z.home, residential: P.homes[z.home]?.kind === 'home', use: z.use, name: z.name, shared: z.home < 0, trade: P.homes[z.home]?.trade, seed: biggest(room)?.seed, votes: votesOf(room), late: biggest(room)?.late, dim: dimOf(P, z, biggest(room)?.late), front: frontOf(P, z), ball: whole, parts, wins, y, h: H, loops: room.loops.map(p => p.map(q => place(P, q[0], q[1]))), ...(z.step?.up > 0 ? { sunk: { deep: z.step.up, loop: [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => place(P, z.step.rect[i], z.step.rect[j])) } } : {}) }); }
  return out;
}
// Windows no room lies behind get a frame and a blind that is down, so that nobody looks into an empty shell. -> for each of the four sides of the house null or { n, arrays of LAYOUT, index, ball }
// The panes of the house, and those of them with no room behind: { panes, bare: [number in openings(), ...], glass, lost (m²) }
export function unseen({ P, W }, ops) { const mine = new Set(), onDoor = new Map(P.doors.filter(d => d.swing).map(d => [d.swing.i, d])), bare = []; let panes = 0, glass = 0, lost = 0; for (const room of W.values()) for (const g of [...room.segs, ...(room.caps ?? []).map(c => c.seg)]) { for (const w of g.wins) if (w.win?.i !== undefined) mine.add(w.win.i); for (const d of g.doors) if (d.door?.glass) mine.add(d.door.glass.i); } ops.forEach((w, i) => { const shop = w.unit !== undefined; if (onDoor.has(i) && !shop || !(/window|shop/.test(w.kind) || w.glass) || w.open || shop && w.cover === 5) return; const m2 = w.w * (w.y1 - w.y0); panes++; glass += m2; if (!mine.has(i)) { bare.push(i); lost += m2; } }); return { panes, bare, glass, lost }; }
// A plan that leaves so much of the glass without a room does not fit its house, as happens with a few built by hand: such a house keeps its painted windows.
export const misfit = ({ bare, glass, lost }) => bare.length > 3 && lost > 0.2 * glass;
export function blinds({ P }, ops, bare) {
  const r = P.r, c = Math.cos(r.a), s = Math.sin(r.a), pens = [null, null, null, null];
  bare.forEach(i => {
    const w = ops[i], shop = w.unit !== undefined, k = sideOf(w.n), pen = pens[k] ??= new Pen(2), n = [w.n[0] * c + w.n[1] * s, -w.n[0] * s + w.n[1] * c], u = (w.a[0] + w.b[0]) / 2, v = (w.a[1] + w.b[1]) / 2, hw = w.w / 2, h = w.y1 - w.y0;
    pen.frame([-n[1], n[0]], n, [r.o[0] + u * c + v * s, r.y + w.y0, r.o[1] - u * s + v * c], () => { const q = (x0, y0, x1, y1, z) => pen.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1]); pen.mat(M.OUTER, ['#d9d3c4', '#cfc9bb', '#e2ded2', '#c9c0ae'][w.seed & 3]); q(-hw, 0, hw, h, -0.05); if (shop) return; pen.mat(M.OUTER, w.col ?? '#e6e2d8'); q(-hw, 0, -hw + 0.05, h, -0.004); q(hw - 0.05, 0, hw, h, -0.004); q(-hw + 0.05, 0, hw - 0.05, 0.06, -0.004); q(-hw + 0.05, h - 0.05, hw - 0.05, h, -0.004); if (((w.frame ?? 1) & 7) === 1) q(-hw + 0.05, h / 2 - 0.025, hw - 0.05, h / 2 + 0.025, -0.004); });
  });
  return pens.map(pen => { if (!pen) return null; const n = pen.n, { pos, aN, ball: b } = carry(pen, n, new Uint8Array(n).fill(255), [0, 0], [1, 0], [0, 1], 0); return { n, position: pos, aN, aCol: pen.col.slice(0, n * 4), aUv: pen.uv.slice(0, n * 4), aSd: pen.sd.slice(0, n * 4), aVis: new Uint8Array(n * 4).fill(255), aRoom: new Uint16Array(n * 2), index: pen.idx.slice(0, pen.m), ball: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2, Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2] }; });
}
export const place = (P, x, z) => { const r = P.r, [u, v] = P.S.house(x, z), c = Math.cos(r.a), s = Math.sin(r.a); return [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]; };
// The light a curtain hangs in front of. Several show windows side by side count as one light, so what matters is how far away its rectangle is, not its middle.
const windowOf = (lit, at) => { let k = 255, d = 1.1; lit.forEach((l, i) => { if (l.type !== 0) return; const x = at[0] - l.c[0], z = at[2] - l.c[2], e = Math.abs(x * l.n[0] + z * l.n[2]) + Math.max(0, Math.abs(z * l.n[0] - x * l.n[2]) - l.w); if (e < d) { d = e; k = i; } }); return k; };
// Panes of the windows of this room in the world: middle, half width, half height, way out. For the layer of real glass. Those of a window that stands open come one by one, each with its middle in the closed window (at) and the half size of the whole (whole).
const split = l => (l.door === undefined ? [l] : Array.from({ length: l.leaves }, (_, i) => { const n = l.leaves, k = (2 * i + 1) / n - 1; return { ...l, mark: markOf(l.door, i), c: l.c.map((v, e) => v + l.a[e] * k), a: l.a.map(v => v / n) }; })), panes = (lights, { o, ex, ez }) => lights.filter(l => l.type === 0 && !l.shut && !l.win?.open && l.cover !== 5).flatMap(split).flatMap(l => (l.bits ? l.bits.map(b => ({ ...l, mark: 0, c: b.c, a: b.a, b: [0, b.h, 0], n: b.n, at: b.p, whole: [Math.hypot(l.a[0], l.a[2]), l.b[1]] })) : [l])).map(l => ({ mark: l.mark, at: l.at, whole: l.whole, c: [o[0] + ex[0] * l.c[0] + ez[0] * l.c[2], o[1] + l.c[1], o[2] + ex[1] * l.c[0] + ez[1] * l.c[2]], a: [ex[0] * l.a[0] + ez[0] * l.a[2], 0, ex[1] * l.a[0] + ez[1] * l.a[2]], h: l.b[1], n: [-(ex[0] * l.n[0] + ez[0] * l.n[2]), 0, -(ex[1] * l.n[0] + ez[1] * l.n[2])], cover: l.cover, seed: l.seed, frame: l.win?.frame, side: l.win?.side }));
function table(room, o, H, lit, lamps, list, { o: w0, ex, ez }, level, count, hole, pool = 1) {
  const T = TABLE, a = new Float32Array(T.W * 4), set = (i, ...v) => a.set(v, i * 4), b = box(room.loops).map(v => v / 1000), col = c => lin(rgb(c)).map(v => v * pool), /* pool: how much of what falls on its walls such a room gives back, as if they were darker */ mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  // furniture swallows light: the more of the floor it covers, the more the big surfaces are taken to be of its colour
  let cover = 0; for (const q of list) if ((q.y ?? 0) < 300 && q.h > 40) cover += q.w * q.d / 1e6; cover = Math.min(0.75, cover / Math.max(1, room.area)); const wall = mix(o.low ? mix(col(o.wall.col), col(o.low.col), o.low.h / H) : col(o.wall.col), [0.17, 0.15, 0.13], Math.min(0.45, 0.08 + cover * 0.35)); let E = room.segs.map(s => [...s.a, ...s.b].map(v => v / 1000)); if (E.length > T.EDGES) E = [[b[0], b[1], b[0], b[3]], [b[0], b[3], b[2], b[3]], [b[2], b[3], b[2], b[1]], [b[2], b[1], b[0], b[1]]];
  // the lamps of a room are weighed against each other by their builders; together they give the light such a room has
  { const A = room.area, S = 2 * A + H * E.reduce((s, e) => s + Math.hypot(e[2] - e[0], e[3] - e[1]), 0), white = (bright(mix(col(o.floor.col), [0.2, 0.17, 0.14], cover)) * A + bright(col(o.ceil.col)) * A + bright(wall) * (S - 2 * A)) / S, fit = (list, lux) => { const all = list.reduce((s, l) => s + bright(l.c) * 4 * Math.PI * l.r * l.r, 0), k = all > 0 ? lux * S * (1 - white) / all : 0; for (const l of list) l.c = l.c.map(v => v * k); }; if (level.length) { fit(lamps.slice(0, 1), level[0]); fit(lamps.slice(1), level[1]); } else fit(lamps, level); } // a room with a television: its light alone, and that of the lamps, which are off
  set(0, ...w0, H); set(1, ...ex, ...ez); set(2, b[0], b[1], b[2] - b[0], b[3] - b[1]); set(3, ...mix(col(o.floor.col), [0.2, 0.17, 0.14], cover), count); set(4, ...wall, lamps.length); set(5, ...col(o.ceil.col), E.length); set(T.STACK, -1, -1, 0, 0); set(T.HOLE, ...(hole ?? [-1e4, -1e4, 1e4, 1e4]));
  lit.forEach((l, i) => { const q = T.LIGHT + i * 5; set(q, ...l.c, l.type); set(q + 1, l.a[0], l.a[2], l.h, -1); set(q + 2, l.n[0], l.n[2], l.T, l.D); set(q + 3, ...l.cloth, l.seed ?? 0); set(q + 4, l.fw, l.fh, l.deep ?? 0.1, l.air?.s ?? 0); });
  lamps.forEach((l, i) => { set(T.LAMP + i * 2, ...l.p, Math.round(l.r * 1000) / 1000 + (l.s ?? 0) * 1e-4) /* the tenths of a millimetre: its shade, see shadeOf() in light.js */; set(T.LAMP + i * 2 + 1, ...l.c, 0); }); E.forEach((e, i) => set(T.EDGE + i, ...e)); return a;
}
