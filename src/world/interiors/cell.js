// One room of a house at one level of detail: the arrays for the graphics card and its line in the table of rooms (see light.js). No three.js: runs in a worker.
import { rng } from '../buildings/geo.js';
import { Pen, rgb } from './pen.js';
import { chanceOf, finish, lin } from './looks.js';
import { shell } from './solids.js';
import { ALL, drapeColour } from './fittings.js';
import { rays } from './rays.js';
import { box } from './shape.js';

// The table of rooms: one line for each room, texels of four numbers. All places are in the plan of the house, metres, heights above the floor of the room.
//   0 plan's origin in the world, height of the room   1 the plan's x axis and z axis in the world (x, z)   2 box of the room: x, z, width, depth   3 floor colour, number of lights   4 wall colour, number of lamps   5 ceiling colour, number of walls
//   from LIGHT, five for each window or door: middle of its open part, kind (0 window, 1 door, 3 light shaft) | half its width (x, z), half its height, line of the room behind it (or -1) | way into the room (x, z), share of light passing straight, share the cloth scatters | colour of the cloth, seed | width and height of the whole opening over that of the open part, depth of the reveal, 0
//   from LAMP, two for each lamp: middle, radius | colour times strength, on or off   from EDGE: the walls, x0 z0 x1 z1
export const TABLE = { W: 96, LIGHT: 6, LIGHTS: 6, LAMP: 36, LAMPS: 6, EDGE: 48, EDGES: 48 };
const NOBODY = { style: 'plain', wood: 0.4, hue: 0.2, hue2: 0.6, metal: 0.5, clutter: 0.15, tidy: 0.9, kids: 0, people: 0, money: 0.5, hobbies: [], pet: null, seed: 1 }; // rooms that belong to nobody
const FAR = 4.6, LITTLE = /^(picture|shoes|bag|books|toys|laundry|hooks|guitar|mat|nightstand|board|mailboxes)$/;

// What a window lets in, from what hangs in front of it. The shares are the same that curtain() in fittings.js draws.
function light(l) {
  const c = chanceOf(l.seed ?? 0, 1), W = Math.hypot(l.a[0], l.a[2]), H = l.b[1], o = { ...l, w: W, h: H, T: 0.72, D: 0, cloth: [1, 1, 1], fw: 1, fh: 1 }; if (l.type === 1) return { ...o, T: l.share, seed: 0 }; if (l.type === 3) return { ...o, T: 0, D: 0.5 };
  if (l.cover === 1) Object.assign(o, { T: 0.26, D: 0.38, cloth: lin('#f1efe8') });
  else if (l.cover === 2) { const s = 0.28 + 0.42 * c; Object.assign(o, { a: l.a.map(v => v * (1 - s)), w: W * (1 - s), fw: 1 / (1 - s), D: 0.05, cloth: lin(drapeColour(l.seed)) }); }
  else if (l.cover === 3) { const s = 0.18 + 0.72 * c, h = H * (1 - s); Object.assign(o, { c: [l.c[0], l.c[1] - H * s, l.c[2]], b: [0, h, 0], h, fh: 1 / (1 - s), D: 0.2, cloth: lin('#ebe4d2') }); }
  else if (l.cover === 4) Object.assign(o, { T: 0.3, D: 0.16, cloth: lin('#ece9e0') });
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

// L: layout of the house (inside.js), id: the room. -> null, or { id, lod, n, m, the arrays of LAYOUT but aRoom, lampSeen, index, ball, table, doors: [{ light, to }], lamps, glass, spots }
export function cell(L, id, lod = 0) {
  const { P, W, F } = L, r = P.r, z = P.zones[id], room = W.get(id); if (!room?.segs.length || /well|lift|void/.test(z.use)) return null;
  const t = z.home >= 0 ? P.tastes?.[z.home] ?? null : null, o = finish(P, z, t), H = P.at.get(z.k).h, pen = new Pen(lod), list = F.pieces.filter(p => p.room === id), lamps = [];
  // extra cells of the floor around the feet of furniture, so that the shade under it has something to lie on
  const cuts = { x: [], z: [] }; if (lod < 2) for (const p of list) { if (p.h < 200 || p.y > 300 || /lamp|curtain|picture|uppers/.test(p.kind)) continue; const s = Math.abs(p.n[1]), c = Math.abs(p.n[0]), ex = (p.w * s + p.d * c) / 2000, ez = (p.w * c + p.d * s) / 2000; for (const [k, m, e] of [['x', p.at[0] / 1000, ex], ['z', p.at[1] / 1000, ez]]) cuts[k].push(m - e, m + e, ...(lod ? [] : [m - e - 0.1, m + e + 0.1])); }
  for (const k of ['x', 'z']) { const out = []; for (const v of cuts[k].sort((p, q) => p - q)) if (!out.length || v - out.at(-1) > (lod ? 0.12 : 0.05)) out.push(v); while (out.length > 60) out.splice(Math.floor(out.length / 2), 1); cuts[k] = out; }
  const S = shell(pen, L, z, o, H, cuts), wins = S.lights.filter(l => l.type !== 1), lit = few(S.lights.map(light), TABLE.LIGHTS);
  // Furniture, each piece with its own chances. A lamp says where it is and gets the number of its light; a room with many lamps shares them.
  const heads = list.filter(p => p.kind === 'lamp'), along = box(room.loops), X = along[2] - along[0] > along[3] - along[1] ? 0 : 1, groups = heads.length >= TABLE.LAMPS ? new Map([...heads].sort((p, q) => p.at[X] - q.at[X]).map((p, i) => [p, Math.floor(i * (TABLE.LAMPS - 1) / heads.length)])) : null; let head = null;
  const lamp = (A, at, radius, colour, power) => { const w = [0, 1, 2].map(i => A[i] * at[0] + A[3 + i] * at[1] + A[6 + i] * at[2] + A[9 + i]); if (groups?.has(head)) { const g = groups.get(head), l = lamps[g] ??= { p: [0, 0, 0], r: radius, c: [0, 0, 0], n: 0 }, k = 1 / ++l.n; l.p = l.p.map((v, i) => v + (w[i] - v) * k); l.c = l.c.map((v, i) => v + lin(colour)[i] * power * (z.home < 0 ? 2.5 : 1)); l.r = radius * Math.sqrt(l.n); return g + 1; } if (lamps.length < TABLE.LAMPS) { lamps.push({ p: w, r: radius, c: lin(colour).map(v => v * power * (z.home < 0 ? 2.5 : 1)) }); return lamps.length; } let near = 0, d = 1e9; lamps.forEach((l, i) => { const e = Math.hypot(l.p[0] - w[0], l.p[1] - w[1], l.p[2] - w[2]); if (e < d) { d = e; near = i; } }); return near + 1; };
  const order = p => (p.kind === 'lamp' ? 0 : p.lamp ? 1 : 2); list.sort((p, q) => order(p) - order(q));
  for (const p of list) {
    const f = ALL[p.kind]; if (!f) continue; head = p; const at = [p.at[0] / 1000, p.kind === 'lamp' ? H : (p.y ?? 0) / 1000, p.at[1] / 1000]; if (lod > 1 && p.kind !== 'lamp' && p.kind !== 'curtain' && !p.lamp && (LITTLE.test(p.kind) || !wins.some(w => Math.hypot(w.c[0] - at[0], w.c[2] - at[2]) < FAR))) continue;
    const b = { pen, p: { ...p, room3: H }, w: p.w / 1000, d: p.d / 1000, h: p.h / 1000, t: t ?? NOBODY, o, z, R: rng(Math.round(p.v * 1e6) + r.seed * 3 + p.at[0]), lod, lamp: (...q) => lamp(pen.M, ...q), light: p.kind === 'curtain' ? windowOf(lit, at) : 255 }; pen.frame([p.n[1], -p.n[0]], p.n, at, () => f(b));
  }
  // what each corner sees, then from the plan into the world
  const boxy = room.loops.length === 1 && room.loops[0].length === 4, segs = room.segs.map(s => [s.a[0] / 1000, s.a[1] / 1000, s.b[0] / 1000, s.b[1] / 1000]), seen = rays(pen, lit, lamps, boxy ? null : segs), n = pen.n, m = pen.m, w0 = place(P, 0, 0), ex = place(P, 1000, 0).map((v, i) => v - w0[i]), ez = place(P, 0, 1000).map((v, i) => v - w0[i]), y0 = r.y + z.y, { pos, aN, ball } = carry(pen, n, seen.ao, w0, ex, ez, y0), index = turned(pen.idx, m, ex[0] * ez[1] - ex[1] * ez[0] < 0);
  const c = [0, 1, 2].map(i => (ball[i] + ball[3 + i]) / 2), rad = Math.hypot(ball[3] - ball[0], ball[4] - ball[1], ball[5] - ball[2]) / 2, frame = { o: [w0[0], y0, w0[1]], ex, ez };
  return { id, lod, n, m, position: pos, aN, aCol: pen.col.slice(0, n * 4), aUv: pen.uv.slice(0, n * 4), aSd: pen.sd.slice(0, n * 4), aVis: seen.vis, lampSeen: seen.lamp, index, ball: [...c, rad], table: table(room, o, H, lit, lamps, list, frame), doors: lit.map((l, i) => ({ light: i, to: l.to })).filter(d => d.to !== undefined), lamps: lamps.length, glass: panes(S.lights, frame), spots: seen.spots };
}
// What the page has to know of a house to choose rooms and levels: [{ id, k, home, use, name, shared, trade, ball: [x, y, z, radius], wins: [[x, y, z, way out x, z], ...] }], all in the world.
export function rooms({ P, W }) {
  const out = []; for (const z of P.zones) {
    const room = W.get(z.id); if (!room?.segs.length || /well|lift|void/.test(z.use)) continue; const b = box(room.loops), H = P.at.get(z.k).h, y = P.r.y + z.y, m = place(P, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2), wins = [];
    for (const s of room.segs) for (const w of s.wins) { if (w.win?.shaft !== undefined) continue; const q = (w.s0 + w.s1) / 2, x = s.a[0] + s.t[0] * q, v = s.a[1] + s.t[1] * q, c = place(P, x, v), e = place(P, x - s.n[0] * 1000, v - s.n[1] * 1000); wins.push([c[0], y + (w.sill + w.head) / 2000, c[1], e[0] - c[0], e[1] - c[1]]); }
    out.push({ id: z.id, k: z.k, home: z.home, use: z.use, name: z.name, shared: z.home < 0, trade: P.homes[z.home]?.trade, ball: [m[0], y + H / 2, m[1], Math.hypot(b[2] - b[0], b[3] - b[1], H * 1000) / 2000], wins }); }
  return out;
}
const place = (P, x, z) => { const r = P.r, [u, v] = P.S.house(x, z), c = Math.cos(r.a), s = Math.sin(r.a); return [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]; };
const windowOf = (lit, at) => { let k = 255, d = 0.9; lit.forEach((l, i) => { const e = Math.hypot(l.c[0] - at[0], l.c[2] - at[2]); if (l.type === 0 && e < d) { d = e; k = i; } }); return k; };
// Panes of the windows of this room in the world: middle, half width, half height, way out. For the layer of real glass.
const panes = (lights, { o, ex, ez }) => lights.filter(l => l.type === 0).map(l => ({ c: [o[0] + ex[0] * l.c[0] + ez[0] * l.c[2], o[1] + l.c[1], o[2] + ex[1] * l.c[0] + ez[1] * l.c[2]], a: [ex[0] * l.a[0] + ez[0] * l.a[2], 0, ex[1] * l.a[0] + ez[1] * l.a[2]], h: l.b[1], n: [-(ex[0] * l.n[0] + ez[0] * l.n[2]), 0, -(ex[1] * l.n[0] + ez[1] * l.n[2])], cover: l.cover, seed: l.seed }));
function table(room, o, H, lit, lamps, list, { o: w0, ex, ez }) {
  const T = TABLE, a = new Float32Array(T.W * 4), set = (i, ...v) => a.set(v, i * 4), b = box(room.loops).map(v => v / 1000), col = c => lin(rgb(c)), mix = (p, q, k) => p.map((v, i) => v + (q[i] - v) * k);
  // furniture swallows light: the more of the floor it covers, the more the big surfaces are taken to be of its colour
  let cover = 0; for (const q of list) if ((q.y ?? 0) < 300 && q.h > 40) cover += q.w * q.d / 1e6; cover = Math.min(0.75, cover / Math.max(1, room.area)); const wall = mix(o.low ? mix(col(o.wall.col), col(o.low.col), o.low.h / H) : col(o.wall.col), [0.17, 0.15, 0.13], Math.min(0.45, 0.08 + cover * 0.35)); let E = room.segs.map(s => [...s.a, ...s.b].map(v => v / 1000)); if (E.length > T.EDGES) E = [[b[0], b[1], b[0], b[3]], [b[0], b[3], b[2], b[3]], [b[2], b[3], b[2], b[1]], [b[2], b[1], b[0], b[1]]];
  set(0, ...w0, H); set(1, ...ex, ...ez); set(2, b[0], b[1], b[2] - b[0], b[3] - b[1]); set(3, ...mix(col(o.floor.col), [0.2, 0.17, 0.14], cover), lit.length); set(4, ...wall, lamps.length); set(5, ...col(o.ceil.col), E.length);
  lit.forEach((l, i) => { const q = T.LIGHT + i * 5; set(q, ...l.c, l.type); set(q + 1, l.a[0], l.a[2], l.h, -1); set(q + 2, l.n[0], l.n[2], l.T, l.D); set(q + 3, ...l.cloth, l.seed ?? 0); set(q + 4, l.fw, l.fh, l.deep ?? 0.1, 0); });
  lamps.forEach((l, i) => { set(T.LAMP + i * 2, ...l.p, l.r); set(T.LAMP + i * 2 + 1, ...l.c, 0); }); E.forEach((e, i) => set(T.EDGE + i, ...e)); return a;
}
