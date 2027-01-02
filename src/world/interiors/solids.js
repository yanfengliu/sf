// The solid parts of a room: floor, ceiling, walls with their openings, trim, windows as seen from inside, doors and stairs. Plan frame in metres: x along the street, y up from the floor of the storey, z away from the street.
import earcut from 'earcut';
import { potOf } from '../buildings/within.js';
import { rng } from '../buildings/geo.js';
import { driveSlope } from './drive.js';
import { under } from './walls.js';
import { sashKeep, sashLift, sashLock } from './brass.js';
import { doorState } from './hang.js';
export { doorState };
import { area, box, holds, less, rest, within } from './shape.js';
import { M, WOODS, byte, chanceOf } from './looks.js';
import { blend, tone } from './pen.js';
import { between, floorAt } from './stoop.js';

const uniq = (a, e = 0.004) => a.sort((p, q) => p - q).filter((v, i, l) => !i || v - l[i - 1] > e), steps = (a, b, d) => { const n = Math.max(1, Math.round((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
// What stands between a room and a stair next to it: 'open' where one walks onto the flight, 'rail' where a hall runs beside the hole, 'wall' otherwise. A flight is open to every hall at its end, and to the room it leads to if that is none.
// How far a room goes on from a place at its edge, straight away from there, in millimetres.
function deep(loops, x, y, dx, dy) { let best = 1e9; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], b = p[i], ex = b[0] - a[0], ey = b[1] - a[1], k = dx * ey - dy * ex; if (Math.abs(k) < 1e-6) continue; const t = ((a[0] - x) * ey - (a[1] - y) * ex) / k, u = ((a[0] - x) * dy - (a[1] - y) * dx) / k; if (t > 30 && t < best && u >= 0 && u <= 1) best = t; } return best; }
export function besideStair(P, z, s, part, u) {
  const o = P.zones[part.to], hall = /hall|lobby|corridor|common|stairs/.test(z.name + z.use); if (!o || o.use !== 'stair') return 'wall'; const x = s.a[0] + s.t[0] * u, y = s.a[1] + s.t[1] * u; for (const f of P.stairs) { const r = f.rect; if (x < r[0] - 260 || x > r[2] + 260 || y < r[1] - 260 || y > r[3] + 260) continue; for (const [k, p, q, to] of [[f.from, f.path[0], f.path[1], f.a], [f.to, f.path.at(-1), f.path.at(-2), f.b]]) { if (k !== z.k || !(hall || to === z.id)) continue; const dx = p[0] - q[0], dz = p[2] - q[2], l = Math.hypot(dx, dz) || 1, off = Math.abs((x - p[0]) * dx / l + (y - p[2]) * dz / l), side = Math.abs((x - p[0]) * dz / l - (y - p[2]) * dx / l); if (off < 260 && side < f.w / 2 + 60) return 'open'; } }
  return hall && (z.home === o.home || z.public) && deep(z.loops, x, y, -s.t[1], s.t[0]) > 540 ? 'rail' : 'wall'; // beside a strip nobody can stand in the stair keeps its wall
}

// A level piece cut into cells: floor or ceiling. loops in metres. xs, zs: where to cut besides the corners.
export const JOIST = 0.19;
export function plate(pen, loops, y, up, xs, zs, uv, N = [0, up, 0]) { const Y = typeof y === 'function' ? y : () => y;
  const X = uniq([...xs, ...loops.flat().map(p => p[0])]), Z = uniq([...zs, ...loops.flat().map(p => p[1])]), w = X.length, id = new Int32Array(w * Z.length).fill(-1), slant = []; for (const p of loops) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (Math.abs(a[0] - b[0]) > 0.004 && Math.abs(a[1] - b[1]) > 0.004) slant.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); });
  const at = (i, j) => { const k = j * w + i; return id[k] >= 0 ? id[k] : id[k] = pen.v(X[i], Y(X[i], Z[j]), Z[j], N[0], N[1], N[2], ...uv(X[i], Z[j])); }, L = loops.map(p => p.map(q => [Math.round(q[0] * 1000), Math.round(q[1] * 1000)]));
  for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < w; i++) { const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1]; if (slant.some(s => s[0] < x1 - 1e-3 && s[2] > x0 + 1e-3 && s[1] < z1 - 1e-3 && s[3] > z0 + 1e-3)) { for (const q of within(L, [x0, z0, x1, z1].map(v => Math.round(v * 1000)))) { const f = q.flat(), v = q.map(p => pen.v(p[0] / 1000, Y(p[0] / 1000, p[1] / 1000), p[1] / 1000, N[0], N[1], N[2], ...uv(p[0] / 1000, p[1] / 1000))), t = earcut(f); for (let k = 0; k < t.length; k += 3) pen.tri(v[t[k]], v[t[k + 1]], v[t[k + 2]]); } continue; } if (!holds(loops, (x0 + x1) / 2, (z0 + z1) / 2)) continue; pen.four(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
}
// A ceiling under the roof (lids.js): every part at its own height or slope, and upright strips where a low part meets a higher one.
function lid(pen, c, holes, D, b, o) {
  const m = l => l.map(p => p.map(q => [q[0] / 1000, q[1] / 1000])), paint = o.ceil.s[2] ? [o.ceil.s[0], 10, o.ceil.s[2]] : [0, 10]; for (const { loops, p: [ax, az, c0] } of c.parts) { const low = ax || az || c0 < c.H - 1, y = (x, z) => ax * x + az * z + c0 / 1000, l = Math.hypot(ax, 1, az), N = [ax / l, -1 / l, az / l]; if (low) pen.mat(M.PAINT, o.ceil.col, ...paint); else pen.mat(o.ceil.id, o.ceil.col, ...o.ceil.s); let q = m(loops); for (const h of holes) q = lessBox(q, h); plate(pen, q, y, -1, D ? steps(b[0], b[2], D) : [], D ? steps(b[1], b[3], D) : [], (x, z) => [x - b[0], z - b[1]], N); if (!low) continue; pen.mat(M.PAINT, o.ceil.col, ...paint);
    for (const p of loops) p.forEach((a, i) => { const e = p[(i + 1) % p.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]); if (L < 5 || c.above && a[1] === c.above.a[1] && e[1] === a[1] && e[0] >= c.above.a[0] && a[0] <= c.above.b[0]) return; const t = [(e[0] - a[0]) / L, (e[1] - a[1]) / L], n = [t[1], -t[0]], k = Math.max(1, Math.ceil(L / 700)), at = u => { const x = a[0] + t[0] * u, z = a[1] + t[1] * u; return [x, z, ax * x + az * z + c0, c.inside(x + n[0] * 8, z + n[1] * 8) ? c.at(x + n[0] * 8, z + n[1] * 8) : -1]; }; for (let j = 0; j < k; j++) { const mid = at(L * (j + 0.5) / k); if (mid[3] < mid[2] + 4) continue; const q0 = at(Math.max(3, L * j / k)), q1 = at(Math.min(L - 3, L * (j + 1) / k)), h0 = q0[3] < 0 ? mid[3] : Math.max(q0[2], q0[3]), h1 = q1[3] < 0 ? mid[3] : Math.max(q1[2], q1[3]); if (j === 0) q0.splice(0, 2, a[0], a[1]); if (j === k - 1) q1.splice(0, 2, e[0], e[1]); pen.quad([q0[0] / 1000, q0[2] / 1000, q0[1] / 1000], [q1[0] / 1000, q1[2] / 1000, q1[1] / 1000], [q1[0] / 1000, h1 / 1000, q1[1] / 1000], [q0[0] / 1000, h0 / 1000, q0[1] / 1000], [n[0], 0, n[1]]); } }); }
}
// A board with sunk panels, facing +z at depth z0. rects: [x0, y0, x1, y1]
export function panelled(pen, x0, y0, x1, y1, z, rects, deep = 0.009, bev = 0.012, back = false) {
  const f = back ? -1 : 1, X = uniq([x0, x1, ...rects.flatMap(r => [r[0], r[2]])]), Y = uniq([y0, y1, ...rects.flatMap(r => [r[1], r[3]])]); if (pen.lod) { pen.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, f], [[y0, x0], [y0, x1], [y1, x1], [y1, x0]]); if (pen.lod > 1) return; for (const r of rects) { const e = 0.012, c = pen.c; pen.c = tone(c, 0.72); pen.quad([r[0], r[3] - e, z + f * 0.0015], [r[2], r[3] - e, z + f * 0.0015], [r[2], r[3], z + f * 0.0015], [r[0], r[3], z + f * 0.0015], [0, 0, f]); pen.c = c; } return; }
  const I = Y.map(y => X.map(x => pen.v(x, y, z, 0, 0, f, y, x))); for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i + 1 < X.length; i++) { const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if (rects.some(r => cx > r[0] && cx < r[2] && cy > r[1] && cy < r[3])) continue; pen.four(I[j][i], I[j][i + 1], I[j + 1][i + 1], I[j + 1][i]); }
  for (const [a, b, c, d] of rects) { const e = Math.min(bev, (c - a) * 0.3, (d - b) * 0.3), w = z - f * deep, k = 0.7071, q = (p, n) => pen.quad(...p, n); q([[a, b, z], [c, b, z], [c - e, b + e, w], [a + e, b + e, w]], [0, k, f * k]); q([[a, d, z], [c, d, z], [c - e, d - e, w], [a + e, d - e, w]], [0, -k, f * k]); q([[a, b, z], [a, d, z], [a + e, d - e, w], [a + e, b + e, w]], [k, 0, f * k]); q([[c, b, z], [c, d, z], [c - e, d - e, w], [c - e, b + e, w]], [-k, 0, f * k]); pen.quad([a + e, b + e, w], [c - e, b + e, w], [c - e, d - e, w], [a + e, d - e, w], [0, 0, f], [[b, a], [b, c], [d, c], [d, a]]); }
}
// A home arranged by hand can bring its own joiner: made { frame, foot, panels, leaf } (lombard/joinery.js). He is asked only at level 0. trim.old: painted with a brush again and again (PAINT in material.js).
export const trimOf = (pen, o, v = 0) => (o.trim.wood ? pen.mat(M.WOOD, o.trim.col, byte(v), 150) : pen.mat(M.PAINT, o.trim.col, byte(v), 120, o.trim.old ?? 0));

// Leaf of a door in its own frame: hinge at x = 0, w wide, from y = 0; its two faces look to +z and -z.
export function leaf(pen, w, h, o, v, { glass = false, outside = false, face = 0, flush = false, slim = false, shaft = null, pin = 0, no = 0 } = {}) {
  if (glass && !face && !pen.lod && o.made?.leaf) { o.made.leaf(pen, w, h, o, v, { pin, no }); return; }
  const t = slim ? 0.012 : 0.036, k = slim ? 0 : outside ? 5 : o.door.kind, e = 0.11, T = z => { const R = k === 5 ? Array.from({ length: 5 }, (_, i) => { const a = 0.2 + (h - 0.32) * i / 5; return [e, a, w - e, a + (h - 0.32) / 5 - 0.085]; }) : k === 2 ? [[e, 0.22, w - e, h * 0.42], [e, h * 0.42 + 0.12, w - e, h - 0.12]] : k === 1 ? [[e, 0.22, w - e, h - 0.12]] : []; panelled(pen, 0, 0, w, h, z, R, 0.009, 0.012, z < 0); };
  if (o.door.wood) pen.mat(M.WOOD, o.door.col, byte(v), 150); else pen.mat(M.PAINT, o.door.col, byte(v), 120);
  if (face) { // a closed door seen from one room: its face over the whole opening, and the dark gap around it
    const z = face * t / 2; if (pen.lod > 1 || k === 0) panelled(pen, outside ? -0.005 : 0, 0, outside ? w + 0.005 : w, outside ? h + 0.012 : h, z, [], 0.009, 0.012, face < 0); else T(z); if (pen.lod < 2) pen.box(0, 0, 0, w, h, z - face * 0.001, { skip: 'FBD', g: 1 });
  } else if (glass && !pen.lod) { pen.box(0, 0, -t / 2, 0.1, h, t / 2, { g: 1 }).box(w - 0.1, 0, -t / 2, w, h, t / 2, { g: 1 }).box(0.1, 0, -t / 2, w - 0.1, 0.24, t / 2).box(0.1, h - 0.12, -t / 2, w - 0.1, h, t / 2); for (let i = 1; i < 5; i++) pen.box(0.1, 0.24 + (h - 0.36) * i / 5 - 0.012, -0.014, w - 0.1, 0.24 + (h - 0.36) * i / 5 + 0.012, 0.014); pen.box(w / 2 - 0.012, 0.24, -0.013, w / 2 + 0.012, h - 0.12, 0.013); }
  else { if (pen.lod > 1 || k === 0) pen.box(0, 0, -t / 2, w, h, t / 2, { g: 1 }); else { T(t / 2); T(-t / 2); pen.box(0, 0, -t / 2, w, h, t / 2, { skip: 'FB', g: 1 }); } }
  if (pen.lod > 1) return;
  if (flush) {
    for (const f of face ? [face] : [1, -1]) {
      pen.mat(M.METAL, o.metal, byte(v), 60);
      pen.box(w - 0.09, 0.905, f * t / 2, w - 0.04, 1.055, f * (slim ? 0.0065 : 0.022));
      pen.mat(M.METAL, tone(o.metal, 0.4), byte(v), 100);
      pen.box(w - 0.08, 0.92, f * (slim ? 0.0065 : 0.022), w - 0.05, 1.04, f * (slim ? 0.007 : 0.023));
    }
    return;
  }
  pen.mat(M.METAL, o.metal, byte(v), 60); for (const f of face ? [face] : [1, -1]) { if (pen.lod) { pen.ball(w - 0.065, 0.98, f * 0.055, 0.028, { n: 8 }); continue; } pen.box(w - 0.09, 0.88, f * t / 2, w - 0.04, 1.08, f * (t / 2 + 0.004), { r: 0.0015 }); pen.rod([w - 0.065, 0.98, f * t / 2], [w - 0.065, 0.98, f * 0.045], 0.009); pen.ball(w - 0.065, 0.98, f * 0.058, 0.027, { n: 12, rz: 0.021 }); } if (outside) pen.mat(M.METAL, o.metal).cyl(w - 0.065, 0.03, 1.2, 1.24, 0.02); if (outside && !pen.lod && !face) {
    const [x, z] = shaft ?? [-0.003, t / 2];
    for (const y of [0.2, h - 0.25]) pen.mat(M.METAL, o.metal).rod([x, y - 0.045, z], [x, y + 0.045, z], 0.006);
  }
}
// Two rigid panels hang from the same half of the track. The hinge
// between them is on the inside of the fold, so their thickness does
// not put one through the other as they come together.
function bifold(pen, w, h, o, v, direction, mine) {
  const mid = w / 2, d = direction * (mine ? 1 : -1), face = mine ? 0.018 : 0.001;
  const box = (x0, y0, z0, x1, y1, z1) => pen.box(x0, y0, Math.min(z0 * d, z1 * d), x1, y1, Math.max(z0 * d, z1 * d));
  pen.mat(o.door.wood ? M.WOOD : M.PAINT, o.door.col, byte(v), 150);
  for (const x of [0, mid]) box(x + 0.001, 0, 0.0095, x + mid - 0.001, h, face);
  if (pen.lod > 1) return;
  const edge = mine ? 0.020 : 0.0005;
  pen.mat(o.door.wood ? M.WOOD : M.PAINT, tone(o.door.col, 0.91), byte(v), 155);
  for (const x of [0, mid]) {
    for (const a of [x + 0.003, x + mid - 0.019]) box(a, 0.01, face, a + 0.016, h - 0.01, edge);
    for (const y of [0.01, 0.9, h - 0.07]) box(x + 0.019, y, face, x + mid - 0.019, y + 0.06, edge);
  }
  pen.mat(M.METAL, o.metal, byte(v), 55);
  box(w - 0.068, 0.99, face, w - 0.032, 1.09, edge);
  pen.mat(M.METAL, tone(o.metal, 0.43), byte(v), 100);
  box(w - 0.062, 1, edge, w - 0.038, 1.08, edge + (mine ? 0.001 : -0.0005));
}
// The dark gap around a closed door, on the side `face`. It belongs to the frame: it stays when the leaf turns.
function gap(pen, w, h, o, v, face) { const z = face * 0.0184; if (o.door.wood) pen.mat(M.WOOD, tone(o.door.col, 0.25), byte(v), 150); else pen.mat(M.PAINT, tone(o.door.col, 0.25), byte(v), 120); const g = (x0, y0, x1, y1) => pen.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, face]); g(-0.006, 0, 0.0005, h + 0.012); g(w - 0.0005, 0, w + 0.006, h + 0.012); g(-0.006, h - 0.001, w + 0.006, h + 0.012); g(0, 0, w, 0.004); }

// Height of a door opening: seven feet in high rooms, six feet eight in low ones, wide openings a little more.
const headOf = (d, H) => (d.kind === 'wide' ? Math.min(2.35, H - 0.3) : H > 2.75 ? 2.13 : 2.04);
// The way a corner of the room turns: how much a strip of depth d has to be cut back there, per metre of depth.
const cutAt = (p, q) => { const c = p[0] * q[1] - p[1] * q[0], d = p[0] * q[0] + p[1] * q[1]; return Math.max(-2.5, Math.min(2.5, Math.tan(Math.atan2(c, d) / 2))); };

// Only whole strips of the flat wall grid. Never bridge a window, an
// open passage, a recess or a moving door, even when the door is shut.
// The two indices belong to the mesh already drawn by pen.four below.
function wallRuns(rows, S, Y, holes, vertices) {
  const height = Y.at(-1) - Y[0];
  if (height < .95 || S.length >= 999) return;
  for (let i = 0, from = 0; i < S.length; i++) {
    if (i + 1 < S.length && !holes.some(h => S[i] < h[1] && S[i + 1] > h[0])) continue;
    const width = S[i] - S[from];
    if (width >= .72) {
      const a = vertices.get(from), b = vertices.get((Y.length - 1) * 999 + i);
      if (a !== undefined && b !== undefined) rows.push([a, b, width * height]);
    }
    from = i + 1;
  }
}

// o: the finish of the room (looks.js). dims: { H } height of the room in metres. cuts: { x: [], z: [] } places where the floor gets extra cells, where furniture stands. Returns { lights, shuts }: the openings that let light in, as seen by light.js, and the ways into other rooms with the corners v to e of what closes them.
// hung: what hangs on walls where a lens passes, [x, z (mm), nx, nz, half width, lowest, highest (m)]. -> cuts of wall s so close together that small shadows (shade.js) have something to lie on
function behind(hung, s, l) {
  const at = [], up = []; for (const [x, z, nx, nz, w, y0, y1] of hung ?? []) { if (nx * s.n[0] + nz * s.n[1] < 0.9 || Math.abs((x - s.a[0]) * s.n[0] + (z - s.a[1]) * s.n[1]) > 320) continue; const u = ((x - s.a[0]) * s.t[0] + (z - s.a[1]) * s.t[1]) / 1000; if (u < 0 || u > l) continue; at.push([Math.max(0, u - w), Math.min(l, u + w)]); up.push([y0, y1]); }
  const joined = list => { const out = []; for (const q of list.sort((a, b) => a[0] - b[0])) { const p = out.at(-1); if (p && q[0] < p[1] + 0.06) p[1] = Math.max(p[1], q[1]); else out.push(q.slice()); } return out.flatMap(([a, b]) => steps(a, b, 0.018)); }; return { S: joined(at), Y: joined(up) };
}
// stand: what stands on the floor, [x, z (mm), half its size along x, along z]. -> [from, to] along wall s of what stands close to it
const before = (stand = [], s) => stand.flatMap(([x, z, ex, ez]) => { const dx = x - s.a[0], dz = z - s.a[1], u = dx * s.t[0] + dz * s.t[1], v = dx * s.n[0] + dz * s.n[1], e = ex * Math.abs(s.t[0]) + ez * Math.abs(s.t[1]), d = ex * Math.abs(s.n[0]) + ez * Math.abs(s.n[1]); return v - d < 300 && v > 0 ? [[(u - e) / 1000, (u + e) / 1000]] : []; });
export function shell(pen, L, z, o, H, cuts, bands) {
  const { P, W } = L, room = W.get(z.id), lod = pen.lod, up = { x: [], z: [] }, D = lod ? (lod > 1 ? 9 : 0.8) : Math.max(0.32, Math.sqrt(room.area) / 22), loops = room.loops.map(p => p.map(q => [q[0] / 1000, q[1] / 1000])), b = box(loops), o0 = [b[0], b[1]], turn = (b[2] - b[0] > b[3] - b[1]) !== !!(o.floor.id === M.STRIP && z.home < 0), lights = [], shuts = [], shut = (to, f) => { const v = pen.n; pen.mat(M.SHUT, '#808080', shuts.length < 16 ? shuts.length : 255, 255); f(); shuts.push({ to, v, e: pen.n }); }, stair = z.use === 'stair', kin = stairs(P, z); void WOODS;
  // steps behind the street door: st says where they lie; pit: the floor lies higher than the door, so they go down into it
  const st = z.step ? between(z, room.loops) : null, pit = st && z.step.up > 0 ? (() => { const a = st.put(Math.min(st.lo, st.x0) - (st.shut[0] ? 60 : 0), st.end ? -60 : 0), b = st.put(Math.max(st.hi, st.x1) + (st.shut[1] ? 60 : 0), z.step.len); return { deep: z.step.up, cut: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])].map(v => v / 1000) }; })() : null;
  // ---- floor and ceiling
  const uvF = (x, y) => (turn ? [x - o0[0], y - o0[1]] : [y - o0[1], x - o0[0]]), F = !lod && L.way ? Math.max(0.024, Math.min(0.05, Math.sqrt(room.area) / 125)) : D, gx = lod > 1 ? [] : [...steps(b[0], b[2], F), ...cuts.x], gz = lod > 1 ? [] : [...steps(b[1], b[3], F), ...cuts.z]; /* F: where a lens comes close the floor holds the shadows of legs */ void up;
  if (kin.floor) { pen.mat(o.floor.id, o.floor.col, ...o.floor.s); const C = pen.c, own = lod ? null : L.worn?.[z.id]; /* a floor that is worn where people stand: worn(x, z in the plan, colour) -> colour (lombard/kitchen.js) */ plate(pen, without(z.ramp ? lessBox(loops, z.ramp.cut) : pit ? lessBox(loops, pit.cut) : loops, room.seats), 0, 1, gx, gz, own ? (x, y) => { pen.c = own(x * 1000, y * 1000, C); return uvF(x, y); } : uvF); pen.c = C; } const top = kin.top ?? H, low = kin.low ?? 0;
  if (kin.ceil) { pen.mat(o.ceil.id, o.ceil.col, ...o.ceil.s); let c = loops; for (const h of kin.holes) c = lessBox(c, h); if (!room.lid) plate(pen, c, H, -1, lod > 1 ? [] : steps(b[0], b[2], D * 1.4), lod > 1 ? [] : steps(b[1], b[3], D * 1.4), (x, y) => [x - o0[0], y - o0[1]]); else lid(pen, room.lid, kin.holes, lod > 1 ? 0 : D * 1.4, b, o); for (const h of kin.holes) { pen.mat(M.PAINT, o.white, 0, 40); const [x0, y0, x1, y1] = h, t = H + 0.002; let top = [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(q => q.map(v => Math.round(v * 1000)))]; for (const p of room.loops) if (area([p]) > 0) top = less(top, p); /* where the opening is wider than the room one looks down on its walls; the sides of the opening belong to the stairwell above */ top = top.filter(p => Math.abs(area([p])) > 0.004); if (top.length) plate(pen, top.map(p => p.map(q => [q[0] / 1000, q[1] / 1000])), H, 1, [], [], (x, y) => [x - o0[0], y - o0[1]]); shut(h.to, () => pen.quad([x0, t, y0], [x1, t, y0], [x1, t, y1], [x0, t, y1], [0, -1, 0])); } }
  // joists left bare: across the shorter way, half a step from the wall, cut along their length so that the light can fall off
  if (kin.ceil && o.joists && lod < 2 && !kin.holes.length && !room.lid) { const X = b[2] - b[0] < b[3] - b[1] ? 0 : 1, Y = 1 - X, w = 0.0225, y0 = H - JOIST, F = (u, v, y) => (X ? [v, y, u] : [u, y, v]), n = (u, v) => (X ? [v, 0, u] : [u, 0, v]); pen.mat(o.joists.id, o.joists.col, 40, 20); for (let v = b[Y] + 0.2, k = 0; v < b[Y + 2] - 0.05; v += 0.406, k++) { const at = []; for (const l of loops) for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; if ((p[Y] > v) !== (q[Y] > v)) at.push(p[X] + (v - p[Y]) / (q[Y] - p[Y]) * (q[X] - p[X])); } at.sort((p, q) => p - q); for (let i = 0; i + 1 < at.length; i += 2) { const a = at[i] + 0.002, L = at[i + 1] - 0.002 - a, c = Math.max(1, Math.ceil(L / (lod ? 3.2 : 1.6))), e = F(L, 0, 0); if (L < 0.3) continue; pen.mesh(F(a, v - w, y0), e, F(0, 2 * w, 0), [0, -1, 0], c, 1, (s, t) => [a + s * L, t * 2 * w + k * 0.31]); for (const d of [-1, 1]) pen.mesh(F(a, v + d * w, y0), e, [0, JOIST, 0], n(0, d), c, 1, (s, t) => [a + s * L, t * JOIST + k * 0.31]); } } }
  for (const c of room.caps ?? []) if (c.loop.length) { const q = [c.loop.map(p => [p[0] / 1000, p[1] / 1000])], uv = (x, y) => [x - o0[0], y - o0[1]]; pen.mat(o.ceil.id, o.ceil.col, ...o.ceil.s); plate(pen, q, H, -1, [], [], uv); pen.mat(M.PAINT, tone(o.white, 0.8), 0, 10); plate(pen, q, c.y / 1000, 1, [], [], uv); }
  if (kin.up !== undefined) shut(kin.up, () => plate(pen, loops, top, -1, [], [], uvF)); if (kin.down !== undefined) shut(kin.down, () => plate(pen, loops, low, 1, [], [], uvF));
  // ---- walls
  const segs = [...room.segs, ...(room.caps ?? []).map(c => c.seg)], next = new Map(room.segs.map(s => [Math.round(s.a[0]) + ',' + Math.round(s.a[1]), s])), prev = new Map(room.segs.map(s => [Math.round(s.b[0]) + ',' + Math.round(s.b[1]), s]));
  segs.forEach((s, si) => {
    const l = s.L / 1000, q = prev.get(Math.round(s.a[0]) + ',' + Math.round(s.a[1])), nx = next.get(Math.round(s.b[0]) + ',' + Math.round(s.b[1])), k0 = q ? cutAt(q.t, s.t) : 0, k1 = nx ? cutAt(s.t, nx.t) : 0, slope = s.top?.map(q => q.map(v => v / 1000)), headAt = x => { if (!slope) return top; const q = slope.find(q => q[1] > x) ?? slope.at(-1); return Math.min(top, q[2] + (q[3] - q[2]) * (x - q[0]) / (q[1] - q[0])); }, holesOf = []; // [s0, s1, y0, y1, kind, thing]
    for (const d of s.doors) {
      const h = [Math.max(0.01, d.s0 / 1000), Math.min(l - 0.01, d.s1 / 1000), (d.sill ?? 0) / 1000, Math.min((s.top ? Math.min(H, Math.max(1.75, under(s.top, d.s0, d.s1) / 1000)) : H) - 0.04, d.head ? d.head / 1000 : d.garage ? 2.1 : (d.sill ?? 0) / 1000 + headOf(d.door, H)), 'door', d];
      // Only the hole in the finished wall grows. Undo that allowance for
      // the moving leaf, lock, lighting and privacy panel in doorIn.
      const pin = d.door?.swing?.pin;
      if (pin && (h[1] - h[0]) * 1000 >= d.door.w - 1) {
        h[0] -= pin.gap; h[1] += pin.gap; h[3] += pin.head; h[6] = pin;
      }
      holesOf.push(h);
    }
    for (const w of s.wins) {
      const h = [Math.max(0.005, w.s0 / 1000), Math.min(l - 0.005, w.s1 / 1000), w.sill < 0 && pit ? w.sill / 1000 : Math.max(0.02, w.sill / 1000), Math.min(H - 0.03, w.head / 1000), 'win', w];
      // Above an entry, the bottom bar serves as the lintel. A normal
      // projecting sill board and apron would block the top of the leaf.
      if (w.win?.over) {
        const below = holesOf.find(p => p[4] === 'door' && p[6] && p[0] < h[1] && p[1] > h[0] && Math.abs(p[3] - h[2]) < 0.01);
        if (below) { h[2] = Math.max(h[2], below[3]); h[6] = true; }
      }
      holesOf.push(h);
    }
    // where the wall runs along the sunken steps: no board at its foot, and beside the landing it goes on down
    const run = ([a, b, wall]) => { if (!wall) return null; const u = [a, b].map(p => (p[0] - s.a[0] / 1000) * s.t[0] + (p[1] - s.a[1] / 1000) * s.t[1]), off = Math.max(...[a, b].map(p => Math.abs((p[0] - s.a[0] / 1000) * s.n[0] + (p[1] - s.a[1] / 1000) * s.n[1]))), u0 = Math.max(0, Math.min(...u)), u1 = Math.min(l, Math.max(...u)); return off < 0.13 && u1 - u0 > 0.05 ? [u0, u1] : null; }; if (pit) for (const r of st.sides.map(run)) if (r) holesOf.push([r[0], r[1], -9, 0.021, 'bare']);
    if (s.low !== undefined) holesOf.push([0, l, s.low / 1000, 99, 'gap']); if (s.cap !== undefined) holesOf.push([0, l, -9, s.cap / 1000, 'gap']); for (const f of s.foot ?? []) holesOf.push([f[0] / 1000, f[1] / 1000, -9, f[2] / 1000 - 0.12, 'foot']); // walls of a recess end under the lights above it; those of a bay go on a little behind the board of its seat
    const rails = []; for (const p of s.parts) { const kind = besideStair(P, z, s, p, (p.s0 + p.s1) / 2), cells = p.to >= 0 && P.zones[p.to].use === 'stair' ? splitStair(P, z, s, p) : [[p.s0, p.s1, kind]]; for (const [u0, u1, k] of cells) if (k !== 'wall') { holesOf.push([u0 / 1000, u1 / 1000, 0, k === 'open' || k === 'rail' ? lintel(P, W, z, s, p.to, u0, u1, H) : 0, k]); if (k === 'rail') rails.push([u0 / 1000, u1 / 1000]); } }
    if (stair) for (const m of kin.mouths(s)) { const [a, b] = clear(W, s, m); if (b - a > 50) holesOf.push([a / 1000, b / 1000, m[2], lintel(P, W, z, s, m[4], a, b, m[3]), 'open']); }
    pen.frame(s.t, s.n, [s.a[0] / 1000, 0, s.a[1] / 1000], () => {
      const zones = [[low, top, o.wall]]; if (o.low && !stair) { const h = Math.min(H - 0.3, o.low.h); zones.splice(0, 1, [low, h, o.low.tile ? { id: M.TILE, col: o.low.col, s: [byte(chanceOf(z.id, 3)), o.low.tile[0], o.low.tile[1], 0] } : o.low.wood ? { id: M.WOOD, col: o.low.col, s: [40, 150] } : { id: M.PAINT, col: o.low.col, s: [40, 110] }], [h, top, o.wall]); const row = o.low.row; if (row && row.from < h) { const m = zones[0][2]; zones.splice(0, 1, [low, row.from, m], [row.from, h, { id: M.TILE, col: row.col, s: [m.s[0], row.tile[0], row.tile[1], 0] }]); } }
      const grime = lod ? null : L.grime?.[z.id]; /* a wall that has taken on what the room is used for: grime(x, z in the plan (mm), height (m), colour) -> colour (lombard/marks.js) */ const deco = behind(cuts.hung, s, l), S = uniq([0, l, ...holesOf.flatMap(h => [h[0], h[1]]), ...(slope ? slope.flatMap(q => [q[0], q[1]]) : []), ...(lod > 1 ? [] : steps(0, l, D * (grime ? 0.45 : 1.15))), ...deco.S]); for (const [y0, y1, m] of zones) { const Y = uniq([y0, y1, ...holesOf.flatMap(h => [h[2], h[3]]).filter(y => y > y0 && y < y1), ...(lod > 1 ? [] : steps(y0, y1, D * (grime && m === o.wall ? 0.45 : 1.25))), ...deco.Y.filter(y => y > y0 && y < y1)]), I = new Map(), put = (x, y) => { if (C) pen.c = grime(s.a[0] + s.t[0] * x * 1000, s.a[1] + s.t[1] * x * 1000, y, C); return pen.v(x, y, 0, 0, 0, 1, m.id === M.WOOD ? y : x + si * 3.7 % 7, m.id === M.WOOD ? x : y); }, at = (i, j) => { const k = j * 999 + i; let v = I.get(k); if (v === undefined) I.set(k, v = put(S[i], Y[j])); return v; }; pen.mat(m.id, m.col, ...m.s); const C = grime && m === o.wall ? pen.c : null; for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i + 1 < S.length; i++) { const cs = (S[i] + S[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if (holesOf.some(h => cs > h[0] && cs < h[1] && cy > h[2] && cy < h[3])) continue; if (slope) { const q = slope.find(q => q[1] > cs) ?? slope.at(-1), up = x => q[2] + (q[3] - q[2]) * (x - q[0]) / (q[1] - q[0]) + 0.003, x0 = S[i], x1 = S[i + 1], u0 = up(x0), u1 = up(x1), y0 = Y[j], y1 = Y[j + 1]; if (Math.max(u0, u1) <= y0) continue; if (Math.min(u0, u1) < y1) { const p = []; [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach((a, e, all) => { const c = all[(e + 1) % 4], da = a[1] - (a[0] === x0 ? u0 : u1), dc = c[1] - (c[0] === x0 ? u0 : u1); if (da <= 0) p.push(a); if (da * dc < 0) p.push([a[0] + (c[0] - a[0]) * da / (da - dc), a[1] + (c[1] - a[1]) * da / (da - dc)]); }); const v = p.map(([x, y]) => put(x, y)); for (let e = 1; e + 1 < v.length; e++) pen.tri(v[0], v[e], v[e + 1]); continue; } } pen.four(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
        if (bands && !slope && si < room.segs.length && s.cap === undefined && s.low === undefined &&
            (m.id === M.PAINT || m.id === M.WOOD || m.id === M.TILE || m.id === M.PAPER))
          wallRuns(bands, S, Y, holesOf, I);
      }
      { // what closes the hair-thin cracks where the cells of two walls, or of a wall and the ceiling, do not share their corners: a narrow strip behind the joint
        const back = 0.003, end = (m, x, e) => { if (!m) return x; const a = m.n[0] * s.t[0] + m.n[1] * s.t[1], c = m.n[0] * s.n[0] + m.n[1] * s.n[1]; return x - back * a / Math.max(0.25, 1 + c); }, x0 = end(q, 0), x1 = end(nx, l), open = x => holesOf.some(h => !/bare|foot/.test(h[4]) && h[0] < x && h[1] > x && h[3] - h[2] > 0.1), from = x => Math.max(pit ? -pit.deep : low, ...holesOf.filter(h => h[4] === 'foot' && h[0] < x && h[1] > x).map(h => h[3])), till = headAt; pen.mat(o.wall.id, o.wall.col, ...o.wall.s);
        if (l > 0.06) { for (const [e, xa, xb] of [[0.015, x0, 0.03], [l - 0.015, l - 0.03, x1]]) if (!open(e)) { const y0 = from(e), y1 = till(e); pen.quad([xa, y0, -back], [xb, y0, -back], [xb, y1, -back], [xa, y1, -back], [0, 0, 1]); } }
        const seam = (y, e) => { const Y = y + e * back; pen.quad([x0, y - e * 0.02, -back], [x1, y - e * 0.02, -back], [x1, Y, -back], [x0, Y, -back], [0, 0, 1]); pen.quad([x0, Y, -back], [x1, Y, -back], [x1, Y, 0.03], [x0, Y, 0.03], [0, -e, 0]); }, whole = y => !holesOf.some(h => h[4] !== 'bare' && h[2] < y && h[3] > y);
        if (kin.ceil && !slope && !(o.crown && lod < 2) && whole(top - 0.01)) seam(top, 1); if (kin.floor && !pit && (o.low?.tile || !o.base) && whole(0.01)) seam(0, -1); }
      if (pit) for (const r of st.edges.map(run)) { if (!r) continue; const [u0, u1] = r, hs = holesOf.filter(h => (h[4] === 'door' || h[4] === 'win') && h[2] < 0.02 && h[0] < u1 && h[1] > u0), X = uniq([u0, u1, ...hs.flatMap(h => [h[0], h[1]]).filter(v => v > u0 && v < u1)]), Y = uniq([-pit.deep, 0.021, ...hs.flatMap(h => [h[2], h[3]]).filter(v => v > -pit.deep && v < 0.021)]), m = zones[0][2]; pen.mat(m.id, m.col, ...m.s); for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i + 1 < X.length; i++) { const cx = (X[i] + X[i + 1]) / 2, cy = (Y[j] + Y[j + 1]) / 2; if (!hs.some(h => cx > h[0] && cx < h[1] && cy > h[2] && cy < h[3])) { const W = m.id === M.WOOD; pen.quad([X[i], Y[j], 0], [X[i + 1], Y[j], 0], [X[i + 1], Y[j + 1], 0], [X[i], Y[j + 1], 0], [0, 0, 1], [[X[i], Y[j]], [X[i + 1], Y[j]], [X[i + 1], Y[j + 1]], [X[i], Y[j + 1]]].map(q => (W ? [q[1], q[0]] : [q[0] + si * 3.7 % 7, q[1]]))); } } }
      // Keep the wall behind the closed panels. End skirting and rails
      // at the jambs and keep the call button clear of the wainscot.
      if (P.lift && z.home < 0) for (const p of s.parts) {
        const opening = liftOpening(P, z, s, p);
        if (!opening) continue;
        const m = opening.m / 1000, w = opening.half / 1000, b = opening.button / 1000;
        const top = opening.top / 1000;
        liftDoor(pen, m, w, b, top, o);
        holesOf.push([m - w - 0.07, m + w + 0.07, 0, top, 'lift'], [b - 0.05, b + 0.05, 0.45, 1.25, 'button']);
      }
      // strips along the wall, cut to fit in the corners: board at the floor, cap of the wainscot, picture rail, cornice
      const free = y => { let c = [[0, l]]; for (const h of holesOf) if (h[2] < y + 0.02 && h[3] > y) { const w = h[4] === 'door' ? o.casing : 0, a = h[0] - w, e = h[1] + w; c = c.flatMap(([p, q]) => a >= q || e <= p ? [[p, q]] : [[p, Math.max(p, a)], [Math.min(q, e), q]].filter(v => v[1] - v[0] > 0.012)); } if (slope) for (const [u0, u1, h0, h1] of slope) { const lim = y + 0.09; if (Math.min(h0, h1) >= lim) continue; const x = Math.max(h0, h1) <= lim ? null : u0 + (u1 - u0) * (lim - h0) / (h1 - h0), a = x === null || h0 < lim ? u0 : x, e = x === null || h1 < lim ? u1 : x; c = c.flatMap(([p, q]) => a >= q || e <= p ? [[p, q]] : [[p, Math.max(p, a)], [Math.min(q, e), q]].filter(v => v[1] - v[0] > 0.012)); } return c; };
      const strip = (y0, prof) => { for (const [a, c] of free(y0 + 0.01)) { const A = a < 0.001 ? k0 : 0, C = c > l - 0.001 ? k1 : 0; for (let i = 0; i + 1 < prof.length; i++) { const [d0, h0] = prof[i], [d1, h1] = prof[i + 1], n = Math.hypot(d1 - d0, h1 - h0); if (n < 1e-5) continue; pen.quad([a + d0 * A, y0 + h0, d0], [c - d0 * C, y0 + h0, d0], [c - d1 * C, y0 + h1, d1], [a + d1 * A, y0 + h1, d1], [0, -(d1 - d0) / n, (h1 - h0) / n], [[a, h0], [c, h0], [c, h1], [a, h1]]); } if (!A && prof[0][0] > 0.004 && lod < 2) pen.box(a, y0, 0, a + 0.001, y0 + Math.max(...prof.map(p => p[1])), prof[0][0], { skip: 'RFBDU' }); if (!C && prof[0][0] > 0.004 && lod < 2) pen.box(c - 0.001, y0, 0, c, y0 + Math.max(...prof.map(p => p[1])), prof[0][0], { skip: 'LFBDU' }); } };
      if (!stair) { trimOf(pen, o, 0.3); const B = o.base, own = !lod && o.made, mark = chanceOf((z.id * 31 + si) & 255, 7); if (B && own?.foot && !(o.low?.tile)) own.foot(pen, { free, l, k0, k1, B, seed: mark }); else if (B && !(o.low?.tile)) strip(0, lod ? [[0.018, 0], [0.018, B], [0, B]] : B > 0.12 ? [[0.03, 0], [0.03, 0.02], [0.019, 0.028], [0.019, B - 0.03], [0.012, B - 0.02], [0.012, B - 0.005], [0.006, B], [0, B]] : [[0.026, 0], [0.026, 0.014], [0.015, 0.02], [0.015, B - 0.008], [0.009, B], [0, B]]);
        if (o.low?.tile && lod < 2) { pen.mat(M.TILE, o.low.cap ?? o.low.col, 90, 75, 1, 0); strip(o.low.h - 0.012, lod ? [[0.012, 0], [0.012, 0.026], [0, 0.026]] : [[0.002, 0], [0.012, 0.005], [0.014, 0.013], [0.012, 0.022], [0, 0.026]]); }
        if (own?.panels && o.low?.panel && !o.low.wood) { const v0 = pen.n; own.panels(pen, { free, l, k0, k1, B, h: Math.min(H - 0.3, o.low.h), low: (x0, x1) => holesOf.reduce((t, q) => (q[0] < x1 && q[1] > x0 && q[2] > 0.3 ? Math.min(t, q[2] - 0.028) : t), 99), seed: mark, near: before(cuts.stand, s) }); (pen.keen ??= []).push(v0, pen.n); }
        else if (o.low && !o.low.tile && (o.low.panel || o.low.wood)) { if (o.low.wood) pen.mat(M.WOOD, o.low.col, 60, 130); else trimOf(pen, o, 0.3); const h = Math.min(H - 0.3, o.low.h); strip(h - 0.05, lod ? [[0.02, 0], [0.03, 0.05], [0, 0.05]] : o.low.shelf ? [[0.012, 0], [0.012, 0.02], [0.07, 0.03], [0.075, 0.045], [0.07, 0.055], [0, 0.055]] : [[0.01, 0], [0.024, 0.012], [0.03, 0.03], [0.026, 0.045], [0, 0.05]]); if (!lod) for (const [a, c] of free(0.5)) { const n = Math.max(1, Math.round((c - a) / 0.55)), w = (c - a) / n; if (w > 0.2) for (let i = 0; i <= n; i++) { const x = Math.max(a + 0.035, Math.min(c - 0.035, a + w * i)), y = pit ? Math.min(0, floorAt(z, s.a[0] + s.t[0] * x * 1000 + s.n[0] * 90, s.a[1] + s.t[1] * x * 1000 + s.n[1] * 90) - z.y) : 0; const from = y < 0 ? y + 0.03 : o.base, x0 = Math.max(a, a + w * i - 0.035), x1 = Math.min(c, a + w * i + 0.035), top = holesOf.reduce((t, q) => (q[0] < x1 && q[1] > x0 && q[2] > 0.3 ? Math.min(t, q[2] - 0.028) : t), h - 0.05); if (top > from) pen.box(x0, from, 0, x1, top, 0.012, { skip: 'BDU', g: 1 }); } } } // under a low window they end at its board
        if (o.rail) { trimOf(pen, o, 0.3); strip(Math.min(o.rail, H - 0.35), lod ? [[0.02, 0], [0.02, 0.035], [0, 0.035]] : [[0.006, 0], [0.02, 0.012], [0.026, 0.028], [0.018, 0.038], [0, 0.04]]); }
        if (o.crown && lod < 2) { pen.mat(M.PAINT, o.ceil.col, 20, 60); const c = Math.min(o.crown, H * 0.06); strip(H - c, lod ? [[0.01, 0], [c, c - 0.001]] : [[0.012, 0], [0.014, c * 0.12], [c * 0.22, c * 0.2], [c * 0.32, c * 0.42], [c * 0.62, c * 0.78], [c * 0.84, c * 0.86], [c * 0.86, c * 0.96], [c, c * 0.999]]); } }
      // openings
      for (const h of holesOf) { if (h[4] === 'win') { const g = (h[5].win.unit === undefined ? windowIn : showWindow)(pen, P, z, s, h, o, H); if (s.cap !== undefined) g.cap = true; lights.push(g); } else if (h[4] === 'door' && h[5].door?.glass) lights.push(glassDoor(pen, s, h, o)); else if (h[4] === 'door') { const t = doorIn(pen, P, z, s, h, o, shut); if (t) lights.push(t); } else if (h[4] === 'open' || h[4] === 'rail') { const p = s.parts.find(p => p.s0 < (h[0] + h[1]) * 500 && p.s1 > (h[0] + h[1]) * 500); if (p) { lights.push(rect(s, h, 1, { to: p.to, share: 1 })); if (!stair) reveal(pen, h, through(W, s, p), x => holesOf.some(q => q !== h && /open|rail/.test(q[4]) && Math.min(Math.abs(q[0] - x), Math.abs(q[1] - x)) < 0.02), o); const e = stair ? -0.004 : -0.09; shut(p.to, () => pen.quad([h[0], h[2], e], [h[1], h[2], e], [h[1], h[3], e], [h[0], h[3], e], [0, 0, 1])); } } }
      for (const [a, c] of rails) railing(pen, a, c, o);
    });
  });
  if (z.ramp) driveSlope(pen, z.ramp, o);
  if (pit && z.step.threshold) landingJoint(pen, room, z.step, st, o);
  if (st) stoopIn(pen, P, z, st, o); for (const f of kin.flights) flight(pen, P, f, o, z.y, room.loops); return { lights, shuts, box: [...b, z.ramp ? z.ramp.rows[0][1] : pit ? -pit.deep : low, top] };
}
// What the thickness of the wall shows where it opens to the stairs: the floor goes on to the edge, the sides are finished like the wall. next(x): the opening goes on there.
function reveal(pen, [a, c, y0, y1], deep, next, o) { const D = -deep; pen.mat(o.floor.id, o.floor.col, ...o.floor.s); pen.quad([a, y0, D], [c, y0, D], [c, y0, 0.004], [a, y0, 0.004], [0, 1, 0]); pen.mat(o.ceil.id, o.ceil.col, ...o.ceil.s); pen.quad([a, y1, D], [c, y1, D], [c, y1, 0.004], [a, y1, 0.004], [0, -1, 0]); pen.mat(o.wall.id, o.wall.col, ...o.wall.s); if (!next(a)) pen.quad([a, y0, D], [a, y0, 0], [a, y1, 0], [a, y1, D], [1, 0, 0], [[0, y0], [deep, y0], [deep, y1], [0, y1]]); if (!next(c)) pen.quad([c, y0, D], [c, y0, 0], [c, y1, 0], [c, y1, D], [-1, 0, 0], [[0, y0], [deep, y0], [deep, y1], [0, y1]]); }
// How high an open side towards room `to` goes, in metres above the floor here: up to the lower of the two ceilings.
function lintel(P, W, z, s, to, u0, u1, H) { const o = P.zones[to]; if (!o) return H; let h = Math.min(H, o.y + o.h - z.y); for (const [c, d, y] of [[W.get(z.id)?.lid, 15, 0], [W.get(to)?.lid, -110, o.y - z.y]]) if (c) for (let i = 0; i <= 8; i++) { const u = u0 + (u1 - u0) * i / 8; h = Math.min(h, c.at(s.a[0] + s.t[0] * u + s.n[0] * d, s.a[1] + s.t[1] * u + s.n[1] * d) / 1000 + y); } return Math.max(0.5, h); }
// What the walls of a landing leave free of the opening m between it and the stairwell; the rest of the well's wall stays, or one would look past the end of the landing's wall.
function clear(W, s, [a, b, , , to]) { let lo = 1e9, hi = -1e9; for (const q of W.get(to)?.segs ?? []) { if (q.n[0] * s.n[0] + q.n[1] * s.n[1] > -0.98) continue; const g = -((q.a[0] - s.a[0]) * s.n[0] + (q.a[1] - s.a[1]) * s.n[1]), u = [q.a, q.b].map(v => (v[0] - s.a[0]) * s.t[0] + (v[1] - s.a[1]) * s.t[1]); if (g < 0 || g > 600 || Math.max(...u) < a + 50 || Math.min(...u) > b - 50) continue; lo = Math.min(lo, ...u); hi = Math.max(hi, ...u); } return hi > lo ? [Math.max(a, lo), Math.min(b, hi)] : [a, b]; }
// From the face of this wall to the face the next room shows on its other side, in metres.
function through(W, s, p) { let d = 1e9; for (const q of W.get(p.to)?.segs ?? []) { if (q.n[0] * s.n[0] + q.n[1] * s.n[1] > -0.98) continue; const g = -((q.a[0] - s.a[0]) * s.n[0] + (q.a[1] - s.a[1]) * s.n[1]), u = [q.a, q.b].map(v => (v[0] - s.a[0]) * s.t[0] + (v[1] - s.a[1]) * s.t[1]); if (g > 1 && g < Math.min(d, 600) && Math.max(...u) > p.s0 + 50 && Math.min(...u) < p.s1 - 50) d = g; } return d < 1e9 ? d / 1000 : 2 * (p.w ?? s.w ?? 60) / 1000; }
// A rectangle that sheds light into the room, in the frame of the plan (metres).
const rect = (s, h, type, more) => { const m = (h[0] + h[1]) / 2, w = (h[1] - h[0]) / 2; return { type, c: [s.a[0] / 1000 + s.t[0] * m, (h[2] + h[3]) / 2, s.a[1] / 1000 + s.t[1] * m], a: [s.t[0] * w, 0, s.t[1] * w], b: [0, (h[3] - h[2]) / 2, 0], n: [s.n[0], 0, s.n[1]], ...more }; };
const without = (loops, list) => (list?.length ? rest(loops.map(p => p.map(q => [Math.round(q[0] * 1000), Math.round(q[1] * 1000)])), list.map(q => [q.loop])).flat().map(p => p.map(q => [q[0] / 1000, q[1] / 1000])) : loops);
const lessBox = (loops, h) => { const mm = loops.map(p => p.map(q => [Math.round(q[0] * 1000), Math.round(q[1] * 1000)])), b = box(mm), [x0, y0, x1, y1] = h.map(v => Math.round(v * 1000)), out = []; for (const r of [[b[0], b[1], b[2], y0], [b[0], y1, b[2], b[3]], [b[0], Math.max(b[1], y0), x0, Math.min(b[3], y1)], [x1, Math.max(b[1], y0), b[2], Math.min(b[3], y1)]]) if (r[2] - r[0] > 4 && r[3] - r[1] > 4) out.push(...within(mm, r)); return out.map(p => p.map(q => [q[0] / 1000, q[1] / 1000])); };

// ---- a window from inside: jamb, casing, sill board, the two sashes with their bars; what hangs in front of it comes with the furniture
function windowIn(pen, P, z, s, h, o, H) {
  const [a, c, y0, y1, , w] = h, q = w.win, deep = Math.max(0.06, Math.min(0.5, (q.deep ?? 150) / 1000)), lod = pen.lod, W = c - a, Y = y1 - y0, cw = Math.min(o.casing, a - 0.004 > 0 ? 9 : 9), glass = rect(s, h, q.shaft ? 3 : 0, { share: q.court ? 0.4 : 0.78, cover: q.cover, seed: q.seed, deep, win: q }); glass.c[0] -= s.n[0] * deep; glass.c[2] -= s.n[1] * deep; const f = q.frame ?? 1, kind = f & 7, nx = Math.max(1, (f >> 3) & 7), ny = f & 64 ? 2 : 1, sc = q.col ?? o.white;
  trimOf(pen, o, 0.7); const D = -deep; pen.quad([a, y0, 0], [a, y1, 0], [a, y1, D], [a, y0, D], [1, 0, 0]); pen.quad([c, y0, 0], [c, y1, 0], [c, y1, D], [c, y0, D], [-1, 0, 0]); pen.quad([a, y1, 0], [c, y1, 0], [c, y1, D], [a, y1, D], [0, -1, 0]); pen.quad([a, y0, 0], [c, y0, 0], [c, y0, D], [a, y0, D], [0, 1, 0]);
  if (!lod && o.made?.window) o.made.window(pen, { a, c, y0, y1, D, cw, l: s.L / 1000, H, casing: o.casing, apron: !h[6], seed: q.seed ?? 0 }); /* a home whose trim is made by hand (lombard/joinery.js) */
  else if (lod < 2 && !/garage|store/.test(z.name)) { const t = 0.02, L = Math.max(0.002, a - cw), R = Math.min(s.L / 1000 - 0.002, c + cw), up = Math.min(H - 0.01, y1 + cw * 1.1), r = 0.003; pen.box(L, y0, 0, a, y1, t, { r, skip: 'B', g: 1 }).box(c, y0, 0, R, y1, t, { r, skip: 'B', g: 1 }).box(L, y1, 0, R, up, t + 0.003, { r, skip: 'B' }); if (o.casing > 0.1 && up + 0.03 < H) pen.box(L - 0.02, up, 0, R + 0.02, up + 0.028, 0.045, { r, skip: 'B' }); if (y0 > 0.12 && !h[6]) { pen.box(Math.max(0.002, L - 0.02), y0 - 0.028, D * 0.5, Math.min(s.L / 1000 - 0.002, R + 0.02), y0, 0.05, { r: 0.006, skip: 'B' }); pen.box(L, y0 - 0.028 - cw * 0.75, 0, R, y0 - 0.028, 0.016, { r, skip: 'BU' }); } }
  // Sashes just behind the pane, frames and bars where bars() draws them on the painted panes of the house: seen from the street nothing moves when the real room takes over. Their outer faces are lit by the street.
  // An open one (airing.js): a lower sash is up, a slider aside, casements stand out into the street. bits: its panes as they are now, each with its middle in the closed window (p); hole: what is free, in the wall's own frame; s: how much of the window that is.
  const K = q.shaft || q.ribbed ? 0 : P.air?.get(q.i)?.k ?? 0, up = K * (Y / 2 - 0.025), aside = K * (W / 2 - 0.025), bits = [], spot = (x, y, e) => [s.a[0] / 1000 + s.t[0] * x + s.n[0] * e, y, s.a[1] / 1000 + s.t[1] * x + s.n[1] * e], pane = (x0, x1, b0, b1, d = 0, dx = 0, dy = 0) => bits.push({ c: spot((x0 + x1) / 2 + dx, (b0 + b1) / 2 + dy, D + d), a: [s.t[0] * (x1 - x0) / 2, 0, s.t[1] * (x1 - x0) / 2], h: (b1 - b0) / 2, n: [s.n[0], 0, s.n[1]], p: [(x0 + x1 - a - c) / 2, (b0 + b1 - y0 - y1) / 2] }); let hole = null;
  const out = [], bar = (x0, b0, x1, b1, d, t, skip) => { if (x1 - x0 < 0.004 || b1 - b0 < 0.004) return; if (lod < 2) pen.box(x0, b0, D + d, x1, b1, D + d + t, { r: 0.004, skip: 'B' + skip }); out.push([x0, b0, x1, b1, D + d]); }, mid = y0 + Y / 2, E = 0.05, F = 0.06, ups = nx > 1 ? Array.from({ length: nx - 1 }, (_, i) => a + W * (i + 1) / nx) : [];
  const sash = (x0, x1, b0, b1, d, xs, ys, lo = E) => { bar(x0, b0, x0 + E, b1, d, 0.03, ''); bar(x1 - E, b0, x1, b1, d, 0.03, ''); bar(x0 + E, b0, x1 - E, b0 + lo, d, 0.03, 'LR'); bar(x0 + E, b1 - E, x1 - E, b1, d, 0.03, 'LR'); for (const x of xs) if (x > x0 + E && x < x1 - E) bar(x - 0.012, b0 + lo, x + 0.012, b1 - E, d, 0.02, 'UD'); for (const y of ys) if (y > b0 + lo && y < b1 - E) bar(x0 + E, y - 0.012, x1 - E, y + 0.012, d, 0.02, 'LR'); }, rows = ny > 1 ? [y0 + Y / 4, mid, y0 + Y * 0.75] : [];
  pen.mat(M.PAINT, o.made?.sash ?? sc, 60, 120, o.made?.sash ? 250 : 0);
  if (kind === 1) {
    sash(a, c, mid - 0.025, y1, 0.004, ups, ny > 1 ? [y0 + Y * 0.75] : []); sash(a, c, y0 + up, mid + 0.025 + up, 0.04, [], [], F); if (up) { pane(a, c, mid - 0.025, y1); pane(a, c, y0, mid + 0.025, 0.036, 0, up); hole = [a, c, y0, y0 + up]; if (!lod) tracks(pen, a, c, y0, y1, D, mid); }
    if (!lod) { pen.mat(M.METAL, o.metal, 20, 70); sashLock(pen, (a + c) / 2, mid + 0.025 + up, D + 0.055, up ? -2.2 : 0.1); sashKeep(pen, (a + c) / 2, mid + 0.025, D + 0.034); for (const x of [a + W * 0.28, c - W * 0.28]) sashLift(pen, x, y0 + 0.026 + up, D + 0.07); }
  }
  else if (kind === 2) { // the outermost leaves open, a single one on the side its seed says
    const n = Math.max(1, Math.floor(W / 0.62 + 0.5)), w1 = W / n, only = chanceOf(q.seed ?? 3, 7) < 0.5 ? -1 : 1, wide = K * 1.22; for (let i = 0; i < n; i++) {
      const x0 = a + w1 * i, x1 = x0 + w1, e = !K || i && i < n - 1 ? 0 : n > 1 ? (i ? 1 : -1) : only, xs = nx > 1 ? [x0 + w1 / 2] : []; if (!e) { sash(x0, x1, y0, y1, 0.006, xs, rows, F); if (K) pane(x0, x1, y0, y1); continue; }
      const x = e < 0 ? x0 : x1, co = Math.cos(wide), si = Math.sin(wide), m = [x - e * co * w1 / 2, -si * w1 / 2]; bits.push({ c: spot(m[0], y0 + Y / 2, D + 0.02 + m[1]), a: [(s.t[0] * co + s.n[0] * e * si) * w1 / 2, 0, (s.t[1] * co + s.n[1] * e * si) * w1 / 2], h: Y / 2, n: [s.n[0] * co - s.t[0] * e * si, 0, s.n[1] * co - s.t[1] * e * si], p: [(x0 + x1 - a - c) / 2, 0] }); casement(pen, x, e, w1, y0, y1, D + 0.02, wide, xs.length > 0, rows, sc); hole ??= [x0, x1, y0, y1]; if (i) hole[1] = x1;
    }
    pen.mat(M.PAINT, sc, 60, 120);
  } else if (kind === 3) { sash(a, a + W / 2 + 0.025, y0, y1, 0.004, ups, rows, F); sash(a + W / 2 - 0.025 - aside, c - aside, y0, y1, 0.036, ups.map(x => x - aside), rows, F); if (aside) { pane(a, a + W / 2 + 0.025, y0, y1); pane(a + W / 2 - 0.025, c, y0, y1, 0.032, -aside); hole = [c - aside, c, y0, y1]; } }
  else if (kind === 5) { const e = Math.min(0.75, W * 0.24); for (const [p, r] of [[a, a + e - 0.015], [c - e + 0.015, c]]) { sash(p, r, mid - 0.025, y1, 0.004, [], []); sash(p, r, y0 + up, mid + 0.025 + up, 0.04, [], [], F); if (up) { pane(p, r, mid - 0.025, y1); pane(p, r, y0, mid + 0.025, 0.036, 0, up); hole ??= [p, r, y0, y0 + up]; } } if (up) pane(a + e - 0.015, c - e + 0.015, y0, y1); bar(a + e - 0.015, y0, a + e + 0.015, y1, 0, 0.09, ''); bar(c - e - 0.015, y0, c - e + 0.015, y1, 0, 0.09, ''); sash(a + e + 0.015, c - e - 0.015, y0, y1, 0.004, ups, rows, F); }
  else { const n = Math.max(1, Math.floor(W / 1.4 + 0.5)); for (let i = 0; i < n; i++) sash(i ? a + W * i / n - 0.01 : a, i < n - 1 ? a + W * (i + 1) / n + 0.01 : c, y0, y1, 0.004, ups, rows, F); }
  if (q.w && W < q.w - 0.02) { // a wall ends at this window: its narrow face seen from the street, and a board over what no room has of it. The glass runs on before both; the whole window is one pattern of dust and waves and one jamb.
    const [left, right] = w.past ?? [a < 0.02 ? 0.1 : 0, c > s.L / 1000 - 0.02 ? 0.1 : 0], more = [[a - left, a], [c, c + right]].filter(e => e[1] - e[0] > 0.01); for (const [x0, x1] of more) out.push([x0, y0, x1, y1, D + 0.002]);
    if (w.past) { const m = ((q.at[0] - s.a[0]) * s.t[0] + (q.at[1] - s.a[1]) * s.t[1]) / 1000; Object.assign(glass, { at: [(a + c) / 2 - m, 0], whole: [q.w / 2, Y / 2], ends: more.map(([x0, x1]) => { const g = rect(s, [x0, x1, y0, y1], 0, { at: [(x0 + x1) / 2 - m, 0] }); g.c[0] -= s.n[0] * deep; g.c[2] -= s.n[1] * deep; return g; }) }); }
  }
  if (!q.shaft) { pen.mat(M.OUTER, sc); for (const [x0, b0, x1, b1, d] of out) pen.quad([x0, b0, d], [x1, b0, d], [x1, b1, d], [x0, b1, d], [0, 0, -1]); }
  if (q.shaft || q.ribbed) { pen.mat(M.VEIL, '#dfe4e2', byte(chanceOf(q.seed ?? 3, 1)), 5, 0, 0); pen.quad([a, y0, D], [c, y0, D], [c, y1, D], [a, y1, D], [0, 0, 1], [[-W / 2, -Y / 2], [W / 2, -Y / 2], [W / 2, Y / 2], [-W / 2, Y / 2]], W / 2, Y / 2); }
  const pot = lod < 2 && !K && !q.shaft && !q.ribbed && !o.made && q.cover < 5 ? potOf(q.seed ?? 0, q.late === undefined ? q.room ?? 1 : 6, [W / 2, Y / 2]) : null; if (pot) potted(pen, (a + c) / 2 + pot.x * Math.sign(s.t[1] * s.n[0] - s.t[0] * s.n[1]), y0, D + 0.07, pot, q.seed ?? 0);
  glass.mark = pen.n; if (hole) { const free = kind === 2 ? (bits.length > 1 ? 2 * W / Math.max(2, Math.floor(W / 0.62 + 0.5)) : W) * Y * Math.sin(K * 1.22) : (hole[1] - hole[0]) * (hole[3] - hole[2]) * (kind === 5 ? 2 : 1); Object.assign(glass, { bits, hole, air: { k: K, lift: P.air.get(q.i).lift ?? 0, s: Math.min(1, free / (W * Y)) } }); } return glass;
}
// A plant on the sill, close to the glass: z is where the sash ends. Flat enough for a net to hang behind it.
function potted(pen, x, y, z, { r, pot }, seed) {
  const R = rng(seed * 31 + 5), h = 0.105, e = 0.045, m = z + e + 0.006, n = pen.lod ? 14 : 30; pen.mat(M.CHINA, ['#9c5a3e', '#cfcdc6', '#5c7288'][pot], seed, 90); pen.lathe(x, m, [[e * 0.74, y], [e, y + h], [e * 1.06, y + h + 0.004], [e * 0.94, y + h + 0.002], [e * 0.9, y + h - 0.015]], { n: pen.lod ? 8 : 16 }); pen.mat(M.CARPET, '#3b2d22', 5, 0); pen.disc(x, y + h - 0.015, m, e * 0.9, 1, 8);
  pen.mat(M.LEAF, ['#4c6b34', '#3d5f38', '#5f7a3e', '#466a4a'][seed & 3], seed, 110); for (let i = 0; i < n; i++) { const t = i * 2.4 + R(), up = (0.15 + 1.75 * (i + 0.5) / n) * r, out = r * (0.30 + 0.62 * Math.sqrt(Math.max(0, 1 - (up / r - 0.9) ** 2)) * (0.6 + 0.4 * R())), cx = x + Math.cos(t) * out, cz = m + Math.sin(t) * Math.min(out, 0.05), cy = y + h + up, l = r * (0.24 + 0.16 * R()), w = l * 0.55, lean = 0.5 + 0.7 * R(), ax = Math.cos(t), az = Math.sin(t) * 0.6, k = Math.hypot(ax, az) || 1;
    pen.sheet((u, v) => { const q = (v - 0.5) * 2, b = (u - 0.5) * 2 * w * (1 - q * q * 0.85); return [cx + ax / k * q * l * lean - az / k * b, cy + q * l * (1.2 - lean) - q * q * l * 0.25, cz + az / k * q * l * lean + ax / k * b]; }, pen.lod ? 1 : 2, pen.lod ? 2 : 4, { two: true }); }
}
// What a raised sash leaves to see: the strips it runs between, on the jambs and at the foot of the opening.
function tracks(pen, a, c, y0, y1, D, mid) { for (const [x, e] of [[a, 1], [c, -1]]) { pen.box(x, y0, D + 0.0725, x + e * 0.012, y1, D + 0.094, { r: 0.003, skip: e > 0 ? 'LDU' : 'RDU', g: 1 }); pen.box(x, y0, D + 0.0345, x + e * 0.009, mid, D + 0.0395, { skip: e > 0 ? 'LD' : 'RD', g: 1 }); } pen.box(a + 0.012, y0, D + 0.0725, c - 0.012, y0 + 0.007, D + 0.094, { r: 0.002, skip: 'DLR' }); pen.box(a, y0, D + 0.0345, c, y0 + 0.005, D + 0.0395, { skip: 'DLR' }); }
// A casement that stands out into the street, lit by the street all round. x: where it hangs, e: on the left (-1) or the right (1) of its opening.
function casement(pen, x, e, w, y0, y1, z, a, parted, rows, col) { pen.mat(M.OUTER, col); pen.at({ p: [x, 0, z], yaw: -e * a }, () => { const s = e < 0 ? 0 : -w, box = (x0, b0, x1, b1, t, skip) => pen.box(s + x0, b0, -t, s + x1, b1, 0.012, { skip }); box(0, y0, 0.05, y1, 0.018, ''); box(w - 0.05, y0, w, y1, 0.018, ''); box(0.05, y0, w - 0.05, y0 + 0.06, 0.018, 'LR'); box(0.05, y1 - 0.05, w - 0.05, y1, 0.018, 'LR'); if (parted) box(w / 2 - 0.012, y0 + 0.06, w / 2 + 0.012, y1 - 0.05, 0.008, 'UD'); for (const y of rows) box(0.05, y - 0.012, w - 0.05, y + 0.012, 0.008, 'LR'); }); }
// The frame of a shop front as it looks from behind: the parts outside are drawn by ../buildings/front.js and stay when its painted glass goes, these stand right behind them.
const FRAMES = { wood: 0.055, steel: 0.028 }, metalOf = (pen, q) => (q.fam === 'wood' ? pen.mat(M.PAINT, q.bar ?? '#4a4038', 40, 90) : pen.mat(M.METAL, q.bar ?? '#8e9092', 40, 95));
// One stretch of show window, or a piece of it where a wall comes up behind: reveal, the board at its foot, frame and bars.
function showWindow(pen, P, z, s, h, o) {
  const [a, c, y0, y1, , w] = h, q = w.win, deep = Math.max(0.05, Math.min(0.8, (q.deep ?? 70) / 1000)), D = -deep, W = c - a, whole = (q.whole ?? q.w * 1000) / 1000, from = (q.from ?? 0) / 1000 + (a - (w.s0 / 1000)), t = FRAMES[q.fam] ?? 0.038, n = q.panes ?? Math.max(1, Math.round(whole / 1.7)), glass = rect(s, h, 0, { share: 0.85, cover: q.cover, seed: q.seed, deep, win: q }); glass.c[0] -= s.n[0] * deep; glass.c[2] -= s.n[1] * deep;
  trimOf(pen, o, 0.7); pen.quad([a, y0, 0], [a, y1, 0], [a, y1, D], [a, y0, D], [1, 0, 0]); pen.quad([c, y0, 0], [c, y1, 0], [c, y1, D], [c, y0, D], [-1, 0, 0]); pen.quad([a, y1, 0], [c, y1, 0], [c, y1, D], [a, y1, D], [0, -1, 0]); pen.quad([a, y0, 0], [c, y0, 0], [c, y0, D], [a, y0, D], [0, 1, 0]); if (y0 > 0.12 && pen.lod < 2 && W > 0.3) pen.box(a, y0 - 0.03, 0, c, y0, 0.03, { r: 0.004, skip: 'B' });
  if (q.open) return glass; metalOf(pen, q); const e = D + 0.045, bar = (x0, b0, x1, b1, skip) => { if (x1 - x0 > 0.003) pen.lod > 1 ? pen.quad([x0, b0, e], [x1, b0, e], [x1, b1, e], [x0, b1, e], [0, 0, 1]) : pen.box(x0, b0, D, x1, b1, e, { skip: 'B' + skip }); };
  bar(a, y0, c, y0 + 0.05, 'DLR'); bar(a, y1 - 0.05, c, y1, 'ULR'); for (let i = 0; i <= n; i++) { const x = whole * i / n - from + a, k = i && i < n ? t / 2 : t, x0 = Math.max(a, i < n ? x - (i ? k : 0) : x - k), x1 = Math.min(c, i < n ? x + k : x); bar(x0, y0 + 0.05, x1, y1 - 0.05, 'UD'); }
  if (W < whole - 0.03) { pen.mat(M.OUTER, q.bar ?? (q.fam === 'wood' ? '#4a4038' : '#8e9092')); for (const [x0, x1, on] of [[a - 0.12, a, from > 0.02], [c, c + 0.12, from + W < whole - 0.02]]) if (on) pen.quad([x0, y0, D + 0.05], [x1, y0, D + 0.05], [x1, y1, D + 0.05], [x0, y1, D + 0.05], [0, 0, -1]); } // the narrow end of a wall behind the glass
  if (q.ribbed) { pen.mat(M.VEIL, '#e6ebe4', q.seed ?? 3, 5, 0, 0); pen.quad([a, y0, D + 0.004], [c, y0, D + 0.004], [c, y1, D + 0.004], [a, y1, D + 0.004], [0, 0, 1], [[-W / 2, y0 - y1], [W / 2, y0 - y1], [W / 2, 0], [-W / 2, 0]], W / 2, (y1 - y0) / 2); } glass.mark = pen.n; return glass;
}
// A shop's door from inside: leaves of glass in the same frame, a bar to push. It lets in light like a window.
function glassDoor(pen, s, h, o) {
  if (h[2]) { let r; const e = h[2]; pen.at({ p: [0, e, 0] }, () => { r = glassDoor(pen, s, [h[0], h[1], 0, h[3] - e, h[4], h[5]], o); }); r.c[1] += e; return r; }
  const [a, c, , y1, , t] = h, d = t.door, q = d.glass, deep = Math.max(0.05, Math.min(0.8, (q.deep ?? 70) / 1000)), D = -deep, n = d.leaves ?? 1, w = (c - a) / n, f = q.fam === 'wood' ? 0.1 : 0.06, kick = q.fam === 'wood' ? 0.42 : 0.2, glass = rect(s, h, 0, { share: 0.8, cover: q.cover, seed: q.seed, deep, win: q }); glass.c[0] -= s.n[0] * deep; glass.c[2] -= s.n[1] * deep;
  trimOf(pen, o, 0.7); pen.quad([a, 0, 0], [a, y1, 0], [a, y1, D], [a, 0, D], [1, 0, 0]); pen.quad([c, 0, 0], [c, y1, 0], [c, y1, D], [c, 0, D], [-1, 0, 0]); pen.quad([a, y1, 0], [c, y1, 0], [c, y1, D], [a, y1, D], [0, -1, 0]); pen.mat(o.floor.id, o.floor.col, ...o.floor.s); pen.quad([a, -0.0008, 0.004], [c, -0.0008, 0.004], [c, -0.0008, D], [a, -0.0008, D], [0, 1, 0]); if (q.open) return glass;
  metalOf(pen, q); const e = D + 0.03, bar = (x0, b0, x1, b1, skip) => (pen.lod > 1 ? pen.quad([x0, b0, e], [x1, b0, e], [x1, b1, e], [x0, b1, e], [0, 0, 1]) : pen.box(x0, b0, D - 0.01, x1, b1, e, { skip: 'B' + skip })); const hung = d.swing ? pen.hung ??= [] : null; for (let i = 0; i < n; i++) { const v0 = pen.n, p = a + w * i + 0.006, r = p + w - 0.012, b = 0.015; bar(p, b, p + f, y1, 'UD'); bar(r - f, b, r, y1, 'UD'); bar(p + f, b, r - f, b + kick, 'DLR'); bar(p + f, y1 - f, r - f, y1, 'ULR'); if (hung) { const F = pen.M, at = x => [F[9] + F[0] * x + F[6] * D, F[11] + F[2] * x + F[8] * D], left = n > 1 ? i < n / 2 : Math.hypot(at(a)[0] - d.swing.hinge[0] / 1000, at(a)[1] - d.swing.hinge[1] / 1000) < Math.hypot(at(c)[0] - d.swing.hinge[0] / 1000, at(c)[1] - d.swing.hinge[1] / 1000), H = at(a + w * (left ? i : i + 1)), E = at(a + w * (left ? i + 1 : i)), v = [E[0] - H[0], E[1] - H[1]]; hung.push({ d: d.id, k: i, v0, v1: pen.n, h: H, w: v, c: v, o: [F[6], F[8]], y0: F[10], y1: F[10] + y1, rest: 0 }); } }
  if (pen.lod < 2) { pen.mat(M.METAL, q.fam === 'wood' ? '#a88a4e' : '#b0b2b2', 20, 60); for (let i = 0; i < n; i++) { const v0 = pen.n, p = a + w * i + 0.03, r = p + w - 0.06; pen.box(p, 1.0, e, p + 0.05, 1.08, e + 0.05, { r: 0.004 }).box(r - 0.05, 1.0, e, r, 1.08, e + 0.05, { r: 0.004 }).rod([p + 0.02, 1.04, e + 0.06], [r - 0.02, 1.04, e + 0.06], 0.014); hung?.push({ d: d.id, k: i, v0, v1: pen.n }); } pen.mat(M.METAL, '#8b8d8e', 20, 60); const v0 = pen.n; pen.box(a + 0.1, y1 - 0.09, e, a + 0.42, y1 - 0.03, e + 0.05, { r: 0.006 }); hung?.push({ d: d.id, k: 0, v0, v1: pen.n }); } glass.mark = pen.n; if (hung) { glass.door = d.id; glass.leaves = n; } return glass;
}
// ---- a door opening as one of its two rooms sees it: casing on its own wall, half of the jamb, and the leaf if it swings into this room
function doorIn(pen, P, z, s, h, o, close, base = 0) {
  if (h[2]) { let r = null; const e = h[2]; pen.at({ p: [0, e, 0] }, () => { r = doorIn(pen, P, z, s, [h[0], h[1], 0, h[3] - e, h[4], h[5], h[6]], o, close, e); }); if (e > 0.06 && h[5].door?.b >= 0) { const n = Math.max(1, Math.ceil(e / 0.2 - 0.02)); pen.mat(o.floor.id, o.floor.col, ...o.floor.s); for (let i = 1; i < n; i++) pen.box(h[0] - 0.08, 0, 0.25 * (i - 1), h[1] + 0.08, e - e * i / n, 0.25 * i, { r: 0.006, skip: 'BD' }); } if (r) r.c[1] += e; return r; } // on the lower side steps lead up to it
  const pin = h[6];
  if (pin) h = [h[0] + pin.gap, h[1] - pin.gap, h[2], h[3] - pin.head, h[4], h[5]];
  const [a, c, , y1, , t] = h, lod = pen.lod, W = c - a, m = (a + c) / 2; if (t.garage) { garageDoor(pen, a, c, y1, o); return null; } const d = t.door, st = doorState(P, d), out = d.b < 0, deep = out && d.swing ? depthOf(s, d.swing.line) : 0, wall = out ? 0.05 : t.jamb ? t.jamb.half / 1000 : (s.parts.find(p => p.s0 / 1000 <= m && p.s1 / 1000 >= m)?.w ?? s.w ?? 60) / 1000, shut = !out && st.leaf && !st.angle, mine = st.into === z.id, half = deep ? deep - 0.037 : st.fold ? (mine ? wall * 2 - 0.031 : 0.031) : shut ? (mine ? st.slim ? 0.015 : 0.04 : wall * 2 - (st.slim ? 0.014 : 0.039)) : wall + 0.002, j = st.slim ? 0.006 : 0.02; trimOf(pen, o, 0.7);
  // half: the depth of the opening that belongs to this room, up to the middle of the wall or up to a closed door
  const left = a - (pin?.gap ?? 0), right = c + (pin?.gap ?? 0), high = y1 + (pin?.head ?? 0), joiner = !lod && !pin && !out && !st.slim && !st.fold && o.made?.frame;
  if (pin) {
    pen.box(left - j, 0, -deep, left, high, 0, { skip: 'BDLFU', g: 1 })
      .box(right, 0, -deep, right + j, high, 0, { skip: 'BDRFU', g: 1 })
      .box(left, high, -deep, right, high + j, 0, { skip: 'BUFLR' });
  } else if (!joiner) pen.box(a, 0, -half, a + j, y1, 0, { skip: 'BDL', g: 1 }).box(c - j, 0, -half, c, y1, 0, { skip: 'BDR', g: 1 }).box(a + j, y1 - j, -half, c - j, y1, 0, { skip: 'BULR' });
  { const e = -0.0008; pen.mat(o.floor.id, o.floor.col, ...o.floor.s); pen.quad([left, e, -(deep || half)], [right, e, -(deep || half)], [right, e, 0.004], [left, e, 0.004], [0, 1, 0]); }
  if (lod < 2) { trimOf(pen, o, 0.7); const a = left, c = right, y1 = high, lap = pin ? 0 : 0.005, cw = o.casing, r = 0.003, L = Math.max(0.002, a - cw), R = Math.min(s.L / 1000 - 0.002, c + cw), lid = Math.min(9, ...s.wins.filter(w => w.sill / 1000 - base > y1 - 0.02 && w.s0 / 1000 < c && w.s1 / 1000 > a).map(w => w.sill / 1000 - base)) - y1; if (joiner) joiner(pen, { a, c, L, R, y1, half, j, stop: !mine, cw: lid < cw * 1.3 ? 0.05 : cw, cap: lid < cw * 1.3 ? Math.max(0.01, lid - 0.004) : cw * 1.05, seed: chanceOf(d.id & 255, 11) }); else if (lid < cw * 1.3) pen.box(L, 0, 0, a + lap, y1, 0.02, { r, skip: 'BD', g: 1 }).box(c - lap, 0, 0, R, y1, 0.02, { r, skip: 'BD', g: 1 }).box(a, y1 - lap, 0, c, y1 + Math.max(0.01, lid - 0.004), 0.02, { r, skip: 'B' }); else pen.box(L, 0, 0, a + lap, y1, 0.02, { r, skip: 'BD', g: 1 }).box(c - lap, 0, 0, R, y1, 0.02, { r, skip: 'BD', g: 1 }).box(L, y1 - lap, 0, R, y1 + cw * 1.05, 0.022, { r, skip: 'B' }); if (!joiner && cw > 0.1 && lid >= cw * 1.3) pen.box(L - 0.02, y1 + cw * 1.05, 0, R + 0.02, y1 + cw * 1.05 + 0.026, 0.045, { r, skip: 'B' }); }
  const hung = pen.hung ??= [], light = out ? (deep ? rect(s, h, 0, { share: 0, deep, street: true }) : null) : rect(s, h, 1, { to: d.a === z.id ? d.b : d.a, share: st.open }); if (light) { light.door = d.id; light.shut = !st.open; if (out) for (const i of [0, 2]) light.c[i] -= s.n[i >> 1] * deep; } if (light && st.open && !out) close(light.to, () => pen.quad([a + j, 0, -half], [c - j, 0, -half], [c - j, y1 - j, -half], [a + j, y1 - j, -half], [0, 0, 1]));
  if (out) { const B = -(deep || half), n = deep && d.swing.n > 1 ? 2 : 1; for (let i = 0; i < n; i++) { const x0 = a + W * i / n, x1 = a + W * (i + 1) / n, v0 = pen.n; pen.quad([x0, 0, B], [x1, 0, B], [x1, y1, B], [x0, y1, B], [0, 0, 1]); if (deep) hung.push({ d: d.id, k: i, v0, v1: pen.n }); } } // what closes the wall behind the street door turns with its leaf
  if (!st.leaf || (!mine && !shut)) return light;
  const two = st.two || deep && d.swing.n > 1, w = st.fold ? W - 0.088 : deep ? W - 0.006 : W - 2 * j - 0.006;
  const y = deep ? y1 - 0.004 : y1 - j - 0.008, v = chanceOf(d.id & 255, 5), F = pen.M;
  const e = st.fold ? (mine ? 0.03 - 2 * wall : -0.03) : out ? (deep ? 0.019 - deep : -0.024) : mine ? 0 : -2 * wall;
  const turned = (d.q[0] - d.p[0]) * s.t[0] + (d.q[1] - d.p[1]) * s.t[1] < 0;
  const hinge = turned ? 1 - st.hinge : st.hinge, edge = st.fold ? 0.044 : deep ? 0.003 : j + 0.003;
  const l0 = a + edge, l1 = c - edge;
  if (st.fold) {
    // The track and its stops are behind the sweep of the panels.
    if (!mine) for (const x of [a + j, c - j - 0.024]) pen.box(x, 0, -0.027, x + 0.024, y, 0);
    if (mine) {
      pen.mat(M.METAL, o.metal, byte(v), 65);
      pen.box(l0, y + 0.004, e - 0.018, l1, y + 0.012, e + 0.018);
    }
  }
  // Hang an ordinary leaf by its forward corner. A centre pivot would
  // drive half the thickness into the frame as the door opens.
  const n0 = pen.n, ajar = light && st.angle > 0.1 && st.angle < 1;
  const one = (x, dir, ww, k) => pen.at({ p: [x, 0.004, e], yaw: dir > 0 ? -st.angle : Math.PI + st.angle }, () => {
    const i0 = pen.n, A = pen.M, side = mine ? 1 : -1;
    const shift = out || st.fold ? 0 : -dir * side * (st.slim ? 0.0075 : 0.021);
    let shaft;
    if (pin) {
      // The fitted opening may have rounded to the next millimetre. The
      // knuckle belongs on the same shaft as the street-side geometry.
      const [u, v] = d.swing.hinge, axis = n => ((u - s.a[0]) * n[0] + (v - s.a[1]) * n[1]) / 1000;
      shaft = [(axis(s.t) - x) * dir + pin.along, (axis(s.n) - e + pin.back) * dir];
    }
    const draw = () => leaf(pen, ww, y, o, v, { outside: out, glass: st.two && d.kind === 'double', face: shut ? dir : 0, flush: st.flush, slim: st.slim, shaft, pin: -shift, no: k });
    if (st.fold) bifold(pen, ww, y, o, v, dir, mine);
    else if (shift) pen.at({ p: [0, 0, shift] }, draw);
    else draw();
    // The shadow line between a closed pair moves away with each panel.
    if (shut && !st.fold) pen.at({ p: [0, 0, shift] }, () => gap(pen, ww, y, o, v, dir));
    hung.push({ d: d.id, k, v0: i0, v1: pen.n, h: [A[9], A[11]], w: [A[0] * ww, A[2] * ww], y0: A[10], y1: A[10] + y, o: [F[6] * side, F[8] * side], c: [F[0] * dir, F[2] * dir], rest: st.angle, fold: st.fold, profile: out || st.fold ? 0 : st.slim ? 1 : st.flush ? 2 : 3 });
    if (ajar) for (let i = i0; i < pen.n; i++) if (((pen.pos[i * 3] - A[9]) * A[6] + (pen.pos[i * 3 + 2] - A[11]) * A[8] - shift) * dir < 0) pen.sd[i * 4 + 3] = 255;
  });
  if (two) {
    // The two rooms see the pair in opposite order. Their marks must agree.
    const reverse = !out && turned, ww = w / 2 - (out || st.fold ? 0.002 : 0.005);
    one(l0, 1, ww, reverse ? 1 : 0);
    one(l1, -1, ww, reverse ? 0 : 1);
  } else one(hinge ? l1 : l0, hinge ? -1 : 1, w, 0);
  if (ajar) light.leaf = [n0, pen.n];
  return light;
}
// How far behind the wall's face (towards the street) the drawn leaf of a street door lies, metres.
function depthOf(s, [p, q]) { const v = -(((p[0] + q[0]) / 2 - s.a[0]) * s.n[0] + ((p[1] + q[1]) / 2 - s.a[1]) * s.n[1]) / 1000; return Math.max(0.045, Math.min(0.5, v)); }
// Inside of the door to the street for cars: panels of boards on rails.
function garageDoor(pen, a, c, y1, o) {
  // The outside walls are culled during a visit. Keep the small
  // horizontal joints between panels dark from inside as well.
  const l = a - 0.015, r = c + 0.015, f = -0.104, y = y1 + 0.015;
  pen.mat(M.PAINT, '#565954', 77, 30);
  pen.quad([l, -0.015, f], [r, -0.015, f], [r, y, f], [l, y, f], [0, 0, 1]);
  const n = 4, h = y1 / n; pen.mat(M.PAINT, blend(o.white, '#b9b2a4', 0.4), 77, 30); pen.quad([a, 0, -0.1], [a, y1, -0.1], [a, y1, 0], [a, 0, 0], [1, 0, 0]); pen.quad([c, 0, -0.1], [c, y1, -0.1], [c, y1, 0], [c, 0, 0], [-1, 0, 0]); pen.quad([a, y1, -0.1], [c, y1, -0.1], [c, y1, 0], [a, y1, 0], [0, -1, 0]); for (let i = 0; i < n; i++) { pen.box(a, h * i + 0.004, -0.13, c, h * (i + 1) - 0.004, -0.1, { skip: 'BLR' }); if (pen.lod < 2) for (let k = 0; k < 5; k++) { const x = a + (c - a) * (k + 0.5) / 5; pen.box(x - 0.025, h * i + 0.01, -0.1, x + 0.025, h * (i + 1) - 0.01, -0.07, { skip: 'B' }); } } if (pen.lod) return; pen.mat(M.METAL, '#8d8f90', 30, 110); for (const x of [a - 0.03, c + 0.03]) { pen.box(x - 0.02, 0, 0.0, x + 0.02, y1 + 0.1, 0.05); pen.rod([x, y1 + 0.12, 0.05], [x, y1 + 0.16, 2.1], 0.02); } pen.rod([a - 0.1, y1 + 0.2, 0.12], [c + 0.1, y1 + 0.2, 0.12], 0.022); pen.rod([a + 0.1, y1 + 0.2, 0.12], [(a + c) / 2 - 0.1, y1 + 0.2, 0.12], 0.045); }
// The lift serves the landing facing its doors, never the adjacent
// rooms or the side beside a flight. Keep the door centred on the
// shaft at every stop. Distances along the wall, in millimetres.
export function liftOpening(P, z, s, p) {
  if (!P.lift || z.home >= 0 || !z.public ||
      P.zones[p.to]?.use !== 'lift' || !/^(lobby|corridor|hall)$/.test(z.use)) return;
  const { axis, side, rect } = P.lift, a = axis === 'x' ? 0 : 1;
  if (s.n[1 - a] * (side ? -1 : 1) < .94) return;
  const m = ((rect[a] + rect[a + 2]) / 2 - s.a[a]) / s.t[a];
  // Each pair of sliding leaves parks in a pocket half as wide as
  // the pair. Allow for shaft walls, 70 mm jambs and the call plate.
  const width = rect[a + 2] - rect[a], half = width >= 1610 ? 460 : 400;
  if (width < 1430 || m - p.s0 < half + 80 || p.s1 - m < half + 80) return;
  // Basement lobbies can have a low ceiling. Shorten the header
  // before the leaves and keep the full headroom a person needs.
  const over = s.top ? under(s.top, m - half - 70, m + half + 70) : Infinity;
  const top = Math.min(2150, Math.floor(Math.min(z.h * 1000, over)) - 5);
  if (top < 2030) return;
  const right = p.s1 - m >= half + 170;
  const button = right ? Math.min(m + half + 230, p.s1 - 50) : Math.max(m - half - 230, p.s0 + 50);
  if (Math.abs(button - m) < half + 120) return;
  // A visitor at the button needs space for both shoulders.
  const call = Math.max(390, Math.min(button, s.L - 390));
  return { m, half, button, call, top };
}

function liftDoor(pen, m, w, b, top, o) {
  const h = Math.min(2.08, Math.max(2, top - 0.05));
  pen.mat(M.METAL, '#8f8f8c', 12, 85);
  pen.box(m - w - 0.07, 0, 0, m - w, top, 0.03, { skip: 'BD' })
    .box(m + w, 0, 0, m + w + 0.07, top, 0.03, { skip: 'BD' })
    .box(m - w, h, 0, m + w, top, 0.03, { skip: 'BLR' });
  pen.mat(M.METAL, '#a5a4a0', 44, 70);
  for (let i = -2; i < 2; i++) {
    const x0 = m + i * w / 2 + 0.002, x1 = m + (i + 1) * w / 2 - 0.002;
    const d = i === -2 || i === 1 ? 0.004 : 0.009;
    pen.quad([x0, 0, d], [x1, 0, d], [x1, h, d], [x0, h, d], [0, 0, 1]);
  }
  pen.mat(M.METAL, o.metal, 3, 70);
  pen.box(b - 0.04, 1.02, 0, b + 0.04, 1.24, 0.008, { skip: 'B' });
  if (pen.lod < 2) {
    pen.mat(M.PLASTIC, '#e8e0c8', 3, 200);
    pen.rod([b, 1.13, 0.007], [b, 1.13, 0.014], 0.019, { caps: true });
  }
}

// ---- railings and stairs
// The landing behind the street door and its steps, sunk into the floor or standing on it, with a rail where the hall is wider than they are. The walls beside it are drawn with the walls.
// The landing tapers to the flight. Above floor level the plaster follows
// the original room, sometimes with a return before the first tread.
// Join the two outlines where they meet. Split at every change of side so
// each face is visible from the open side of the stairwell.
function landingJoint(pen, room, q, st, o) {
  const start = q.at - 60, end = q.at + q.land;
  trimOf(pen, o, 0.4);
  for (const s of room.segs) {
    const side = s.n[0] < 0 ? 1 : 0;
    if (st.shut[side] || Math.abs(s.n[0]) < .5) continue;
    const mouth = side ? st.x1 : st.x0, tread = side ? st.hi : st.lo;
    const low = z => mouth + (tread - mouth) * (z - start) / (end - start);
    const high = z => s.a[0] + (z - s.a[1]) * s.t[0] / s.t[1];
    const a = Math.max(q.at, Math.min(s.a[1], s.b[1])), b = Math.min(end, Math.max(s.a[1], s.b[1]));
    if (b <= a) continue;
    const x = high(a) - low(a), y = high(b) - low(b);
    if (Math.max(Math.abs(x), Math.abs(y)) > 180) continue;
    const edge = (f, z) => [f(z) / 1000, 0, z / 1000];
    const join = (u, v, offset) => {
      const up = (side ? 1 : -1) * Math.sign(offset);
      if (up) pen.quad(edge(low, u), edge(low, v), edge(high, v), edge(high, u), [0, up, 0]);
    };
    if (x * y < 0) {
      const cross = a + (b - a) * x / (x - y);
      join(a, cross, x); join(cross, b, y);
    } else join(a, b, x + y);
  }
}

function stoopIn(pen, P, z, st, o) {
  const q = z.step, U = q.up, D = -U, W = (st.hi - st.lo) / 1000, w = W / 2, m = st.put((st.lo + st.hi) / 2, 0), v = q.side ? [-q.side, 0] : [0, 1], x = [v[1], -v[0]], O = [m[0] / 1000, 0, m[1] / 1000], a = q.land / 1000, L = q.len / 1000, shutAt = e => st.shut[(q.side ? x[1] > 0 : x[0] > 0) === e > 0 ? 1 : 0], T = o.floor, flip = (x[0] || x[1]) < 0 ? -1 : 1, ends = st.end ? st.open.map(q => q.map(u => flip * (u - (st.lo + st.hi) / 2) / 1000).sort((p, k) => p - k)) : [[-w, w]], m0 = o.low?.wood ? [M.WOOD, o.low.col, 40, 150] : o.low && !o.low.tile ? [M.PAINT, o.low.col, 40, 110] : [o.wall.id, o.wall.col, ...o.wall.s];
  pen.frame(x, v, O, () => {
    const left = -w + (st.x0 - st.lo) / 1000, right = w + (st.x1 - st.hi) / 1000;
    pen.mat(T.id, T.col, ...T.s); pen.quad([left, D, -0.06], [right, D, -0.06], [w, D, a], [-w, D, a], [0, 1, 0]); for (const e of [-1, 1]) { const shut = shutAt(e), X = e * w, uv = l => l.map(p => (shut && !o.low?.wood ? [p[2] + 3, p[1]] : [p[1], p[2]]));
      if (U > 0) { const t = shut ? 0.021 : 0, B = [[X, D - 0.02, a], [X, -0.02, L], [X, t, L], [X, t, a]], end = e < 0 ? left : right, A = [[end, D, -0.06], [X, D, a], [X, t, a], [end, t, -0.06]]; if (shut) pen.mat(...m0); else {
        trimOf(pen, o, 0.4);
        const slope = (X - end) / (a + 0.06), nx = slope ? -e / Math.hypot(1, slope) : -e;
        pen.quad(...A, [nx, 0, -nx * slope], uv(A));
      } pen.quad(...B, [-e, 0, 0], uv(B)); }
      else if (!shut) { const A = [[X, 0, -0.06], [X, 0, a], [X, D, a], [X, D, -0.06]], B = [[X, 0, a], [X, 0, L], [X, 0.02, L], [X, D, a]]; trimOf(pen, o, 0.4); pen.quad(...A, [e, 0, 0], uv(A)); pen.quad(...B, [e, 0, 0], uv(B)); } }
    for (const [a, b] of ends) { trimOf(pen, o, 0.4); const A = [[a, Math.min(0, D), 0], [b, Math.min(0, D), 0], [b, Math.max(0, D), 0], [a, Math.max(0, D), 0]]; pen.quad(...A, [0, 0, U > 0 ? 1 : -1], A.map(p => [p[1], p[0]])); if (st.end && U > 0) pen.quad([a, 0, -0.06], [b, 0, -0.06], [b, 0, 0], [a, 0, 0], [0, 1, 0]); }
  });
  if (z.garageSide && U > .22 || Math.abs(U) > 0.45) { const y = U > 0 ? 0 : D, g = U > 0 ? 0.05 : -0.05, place = (e, along) => [O[0] + x[0] * e + v[0] * along, y, O[2] + x[1] * e + v[1] * along]; for (const e of [-1, 1]) if (!shutAt(e) && !q.threshold) pen.frame(v, [-v[1], v[0]], place(e * (w + g), 0), () => railing(pen, st.end ? 0.04 : -g, U > 0 ? L : a, o)); for (const [a, b] of ends) if (b - a > 0.3) pen.frame(x, v, place(0, -g), () => railing(pen, a - g, b + g, o)); }
  const at = (s, y) => { const p = st.put((st.lo + st.hi) / 2, s); return [p[0], y, p[1]]; }; flight(pen, P, { n: q.n, w: W * 1000 - 46, path: U > 0 ? [at(q.land, q.sill), at(q.len, z.y)] : [at(q.len, z.y), at(q.land, q.sill)], stoop: true }, o, z.y);
}
function railing(pen, a, c, o) { const h = 0.94, white = o.trim.wood ? o.trim.col : o.white; if (c - a < 0.05) return; pen.mat(M.WOOD, tone(WOODS.mahogany, 0.9), 33, 170); const post = x => pen.box(x - 0.045, 0, -0.045, x + 0.045, h + 0.1, 0.045, { r: 0.006, g: 1 }); post(a + 0.045); post(c - 0.045); pen.box(a + 0.09, h - 0.05, -0.032, c - 0.09, h, 0.032, { r: 0.012 }); if (o.trim.wood) pen.mat(M.WOOD, white, 10, 150); else pen.mat(M.PAINT, white, 10, 120); pen.box(a + 0.09, 0.06, -0.02, c - 0.09, 0.1, 0.02); const n = Math.max(1, Math.round((c - a - 0.18) / (pen.lod ? 0.34 : 0.115))); if (pen.lod < 2) for (let i = 1; i < n; i++) { const x = a + 0.09 + (c - a - 0.18) * i / n; if (pen.lod) pen.box(x - 0.014, 0.1, -0.014, x + 0.014, h - 0.05, 0.014, { skip: 'UD' }); else pen.lathe(x, 0, [[0.012, 0.1], [0.012, 0.25], [0.019, 0.3], [0.013, 0.36], [0.017, 0.55], [0.01, 0.8], [0.01, h - 0.05]], { n: 6 }); } }
// What a room has to do with the stairs of the house: which flights stand in it, where its ceiling opens, whether it has a floor and a ceiling at all.
export function stairs(P, z) {
  const mid = f => [(f.rect[0] + f.rect[2]) / 2, (f.rect[1] + f.rect[3]) / 2], here = f => holds(z.loops, ...mid(f)), flights = P.stairs.filter(f => f.from === z.k && here(f)), holes = []; if (z.use !== 'stair') { for (const q of P.zones) if (q.use === 'stair' && (q.k === z.k + 1 || flights.some(f => f.to === q.k))) { const b = box(q.loops), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; if (holds(z.loops, ...c) && P.stairs.some(f => f.to === q.k && holds(q.loops, ...mid(f)))) holes.push(Object.assign(b.map(v => v / 1000), { to: q.id })); } return { floor: true, ceil: true, flights, holes, mouths: () => [] }; }
  const b = box(z.loops), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], stack = k => P.zones.find(q => q.k === k && q.use === 'stair' && holds(q.loops, ...c)), comes = P.stairs.find(f => f.to === z.k && here(f)), arrives = !!comes, under = stack(z.k - 1) ?? (arrives ? stack(comes.from) : undefined), over = stack(z.k + 1) ?? (flights[0] ? stack(flights[0].to) : undefined); // a flight may climb past a storey that does not reach this far
  const beneath = under ?? (arrives ? P.zones.find(q => q.k === z.k - 1 && holds(q.loops, ...c)) ?? P.zones.find(q => q.k === comes.from && holds(q.loops, ...c)) : null); return { up: over?.id, down: beneath?.id, floor: !under && !arrives, ceil: !over, top: over ? over.y - z.y : undefined, low: under || !arrives ? 0 : beneath ? beneath.y + beneath.h - z.y : 0, flights, holes, // the hole reaches down to the ceiling of the floor below
    mouths: s => { const out = []; for (const p of s.parts) { const o = P.zones[p.to]; if (!o || /stair|well|lift|void/.test(o.use)) continue; const w = P.at.get(o.k); if (!w) continue; for (const q of splitStair(P, o, { a: s.b, t: [-s.t[0], -s.t[1]] }, { s0: s.L - p.s1, s1: s.L - p.s0, to: z.id })) if (q[2] !== 'wall') out.push([s.L - q[1], s.L - q[0], 0, w.h, o.id]); } return out; } };
}
// The stretch of wall between a hall and a stair, cut where a flight begins or ends.
export function splitStair(P, z, s, p) { const cuts = [p.s0, p.s1]; for (const f of P.stairs) for (const [k, q, r] of [[f.from, f.path[0], f.path[1]], [f.to, f.path.at(-1), f.path.at(-2)]]) { if (k !== z.k) continue; const dx = q[0] - r[0], dz = q[2] - r[2], l = Math.hypot(dx, dz) || 1; if (Math.abs(dx / l * s.t[0] + dz / l * s.t[1]) > 0.4) continue; const u = (q[0] - s.a[0]) * s.t[0] + (q[2] - s.a[1]) * s.t[1]; for (const e of [u - f.w / 2 - 45, u + f.w / 2 + 45]) if (e > p.s0 + 90 && e < p.s1 - 90) cuts.push(e); } cuts.sort((a, b) => a - b); const out = []; for (let i = 0; i + 1 < cuts.length; i++) { const k = besideStair(P, z, s, p, (cuts[i] + cuts[i + 1]) / 2), l = out.at(-1); if (l && l[2] === k) l[1] = cuts[i + 1]; else out.push([cuts[i], cuts[i + 1], k]); } return out; }
// A beam that climbs with a flight: from x0 to x1 across, y0 to y1 above its slope, l long and dy higher at the far end. wood: the grain runs along it.
function slant(pen, x0, x1, y0, y1, l, dy, skip = '') {
  if (x1 < x0) [x0, x1] = [x1, x0]; const g = dy / l, p = (x, y, z) => [x, y + g * z, z], put = (k, q, n) => { if (!skip.includes(k)) pen.quad(...q, n, q.map(v => (k === 'U' || k === 'D' ? [v[2], v[0]] : k === 'E' ? [v[1], v[0]] : [v[2], v[1] - g * v[2]]))); };
  put('L', [p(x0, y0, 0), p(x0, y0, l), p(x0, y1, l), p(x0, y1, 0)], [-1, 0, 0]); put('R', [p(x1, y0, 0), p(x1, y0, l), p(x1, y1, l), p(x1, y1, 0)], [1, 0, 0]); put('U', [p(x0, y1, 0), p(x1, y1, 0), p(x1, y1, l), p(x0, y1, l)], [0, 1, -g]); put('D', [p(x0, y0, 0), p(x1, y0, 0), p(x1, y0, l), p(x0, y0, l)], [0, -1, g]); for (const z of [0, l]) put('E', [p(x0, y0, z), p(x1, y0, z), p(x1, y1, z), p(x0, y1, z)], [0, 0, z ? 1 : -1]);
}
// Between two flights that turn back, along the inner side of each of them: in old homes turned balusters, elsewhere a wall of plaster; a rail of wood on top, posts at the ends. e: which side (1 or -1), w: half the width of the flight, mid: from its middle to the middle of the well, top: height of the rail above the slope, last: this is the upper flight.
function banister(pen, o, { e, w, mid, top, l, dy, n, old, last }) {
  const lod = pen.lod, rail = () => pen.mat(M.WOOD, tone(WOODS.mahogany, 0.9), 33, 170), white = () => (o.trim.wood ? pen.mat(M.WOOD, o.trim.col, 10, 150) : pen.mat(M.PAINT, o.white, 10, 120));
  if (old) { const x = e * (w + 0.004); rail(); slant(pen, x - 0.03, x + 0.03, top - 0.05, top, l, dy); white(); if (lod < 2) for (let i = 0; i < n * (lod ? 1 : 2); i++) { const z = l * (i + 0.5) / (n * (lod ? 1 : 2)), y = 0.27 + dy * z / l, h = top - 0.045 - 0.27; if (lod) pen.box(x - 0.016, y, z - 0.016, x + 0.016, y + h, z + 0.016, { skip: 'UD' }); else pen.lathe(x, z, [[0.014, 0], [0.014, 0.17], [0.021, 0.24], [0.014, 0.31], [0.019, 0.56], [0.011, 0.86], [0.011, 1]].map(q => [q[0], y + q[1] * h]), { n: 6 }); } }
  else { const x0 = e * (w - 0.035), x1 = e * (mid - 0.003); pen.mat(o.wall.id, o.wall.col, ...o.wall.s); slant(pen, x0, x1, -0.2, top - 0.045, l, dy, 'U'); rail(); slant(pen, x0 - e * 0.02, x1, top - 0.045, top, l, dy); }
  if (lod > 1) return; white(); const k = last ? 0.056 : 0.06, x = e * mid; for (const z of last ? [l] : [0, l]) { const y = dy * z / l; pen.box(x - k, y - 0.27, z - k, x + k, y + top + 0.08, z + k, { r: 0.006, g: 1 }); pen.box(x - k - 0.015, y + top + 0.08, z - k - 0.015, x + k + 0.015, y + top + 0.11, z + k + 0.015, { r: 0.008 }); }
}
// How far steps from a to b reach to either side, half a flight or up to a wall that is near: against s and along it, in metres.
function hug(loops, a, b, s, half) {
  const to = [1e9, 1e9]; for (let k = 1; k < 8; k++) { const x = (a[0] + (b[0] - a[0]) * k / 8) * 1000, z = (a[2] + (b[2] - a[2]) * k / 8) * 1000; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const u = (p[j][0] - x) * s[1] - (p[j][1] - z) * s[0], v = (p[i][0] - x) * s[1] - (p[i][1] - z) * s[0]; if (u > 0 === v > 0) continue; const q = u / (u - v), d = ((p[j][0] + (p[i][0] - p[j][0]) * q - x) * s[0] + (p[j][1] + (p[i][1] - p[j][1]) * q - z) * s[1]) / 1000, e = d > 0 ? 1 : 0; to[e] = Math.min(to[e], Math.abs(d)); } }
  return to.map(d => (d > half - 0.13 && d < half + 0.26 ? d - 0.004 : half));
}
// One flight from storey to storey: treads and risers between two strings, landings, a sloping soffit below and a handrail.
function flight(pen, P, f, o, y0, loops = null) {
  const p = f.path.map(q => [q[0] / 1000, q[1] - y0, q[2] / 1000]), w = f.w / 1000, lod = pen.lod, total = p.at(-1)[1] - p[0][1], rise = total / f.n, carpet = !(o.floor.id === M.STONE), wood = tone(WOODS.fir, 0.9), T = carpet ? (o.floor.id === M.CARPET ? o.floor : { id: M.CARPET, col: '#6b4a3c', s: [30, 1, 200, 0] }) : o.floor;
  if (f.round) { for (let i = 0; i < f.n; i++) { const t = (i + 0.5) / f.n * (p.length - 1), k = Math.min(p.length - 2, Math.floor(t)), g = t - k, x = p[k][0] + (p[k + 1][0] - p[k][0]) * g, z = p[k][2] + (p[k + 1][2] - p[k][2]) * g, dx = p[k + 1][0] - p[k][0], dz = p[k + 1][2] - p[k][2], y = p[0][1] + rise * (i + 1); pen.mat(M.WOOD, wood, 60, 150); pen.at({ p: [x, y, z], yaw: Math.atan2(dx, dz) }, () => pen.box(-w / 2, -0.04, -0.15, w / 2, 0, 0.15, { r: 0.004 })); } return; }
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), dy = b[1] - a[1]; if (l < 0.01) continue; const t = [dx / l, dz / l], s = [t[1], -t[0]], [wl, wr] = loops && !f.dog ? hug(loops, a, b, s, w / 2) : [w / 2, w / 2]; pen.frame(s, t, a, () => {
    if (dy < 0.02) { if (i && i + 2 < p.length) { const turn = Math.abs((p[i + 2]?.[0] ?? 0) - b[0]) + Math.abs((p[i + 2]?.[2] ?? 0) - b[2]) > 0.01; void turn; } return; } const n = Math.max(1, Math.round(dy / rise)), run = l / n; // steps
    pen.mat(T.id, T.col, ...T.s); for (let k = 0; k < n; k++) { const y = rise * (k + 1), z = run * k; pen.quad([-wl, y - rise, z], [wr, y - rise, z], [wr, y, z], [-wl, y, z], [0, 0, -1]); if (lod > 1) pen.quad([-wl, y, z], [wr, y, z], [wr, y, z + run], [-wl, y, z + run], [0, 1, 0]); /* no step may be missing: behind a street door nothing lies below them but the sky */ else pen.box(-wl, y - 0.03, z - (lod ? 0 : 0.022), wr, y, z + run + 0.012, { r: 0.008, skip: 'FD' }); }
    const side = carpet ? { ...o.trim } : o.trim; void side; trimOf(pen, o, 0.2); const h = 0.28; for (const x of [-wl, wr]) { const e = x < 0 ? -0.022 : 0.022, q = (y, z) => [y, z]; void q; pen.quad([x, -0.02, 0], [x, -0.02 + dy, l], [x, h + dy, l], [x, h, 0], [x < 0 ? 1 : -1, 0, 0]); pen.quad([x, h, 0], [x + e, h, 0], [x + e, h + dy, l], [x, h + dy, l], [0, 1, -0.4]); }
    if (f.stoop && n < 4) return; pen.mat(M.PAINT, o.white, 12, 20); const u = 0.2; if (!f.stoop) pen.quad([-wl, -u, 0.1], [wr, -u, 0.1], [wr, dy - u, l + 0.1], [-wl, dy - u, l + 0.1], [0, -1, 0.7]); if (!f.stoop) for (const x of [-wl - 0.022, wr + 0.022]) pen.quad([x, -u, 0.1], [x, dy - u, l + 0.1], [x, dy + h, l], [x, h, 0], [x < 0 ? -1 : 1, 0, 0]);
    let e = 1; if (f.dog) { const c = ((f.rect[0] + f.rect[2]) / 2000 - a[0]) * s[0] + ((f.rect[1] + f.rect[3]) / 2000 - a[2]) * s[1]; e = Math.sign(c) || 1; banister(pen, o, { e, w: w / 2, mid: Math.abs(c), top: 0.86 + rise, l, dy, n, old: P.F.era === 'edwardian' && f.owner >= 0, last: i > 0 }); }
    if (lod < 2) { pen.mat(M.WOOD, tone(WOODS.mahogany, 0.9), 33, 170); const x = e > 0 ? 0.06 - wl : wr - 0.06, y0 = 0.86 + rise; pen.rod([x, y0, 0], [x, y0 + dy, l], 0.022, { n: 8 }); for (const k of [0, 1]) { pen.ball(x, y0 + dy * k, l * k, 0.022, { n: 8 }); pen.rod([x, y0 + dy * k, l * k], [x - e * 0.13, y0 + dy * k, l * k], 0.022, { n: 8 }); } pen.mat(M.METAL, o.metal, 9, 80); for (const k of [0.12, 0.5, 0.88]) pen.rod([x, 0.86 + rise + dy * k - 0.02, l * k], [x + (x < 0 ? -0.05 : 0.05), 0.8 + rise + dy * k, l * k], 0.007, { n: 5 }); } }); }
  if (f.dog) { const m = p[2], n = p[3], y = p[1][1], q = f.rect.map(v => v / 1000), d = [p[1][0] - p[0][0], p[1][2] - p[0][2]], along = Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 2, x = [q[0], q[2]], zz = [q[1], q[3]]; void n; const lo = along ? (d[1] > 0 ? p[1][2] : q[1]) : d[0] > 0 ? p[1][0] : q[0], hi = along ? (d[1] > 0 ? q[3] : p[1][2]) : d[0] > 0 ? q[2] : p[1][0]; void m; const B = along ? [x[0], lo, x[1], hi] : [lo, zz[0], hi, zz[1]]; pen.mat(T.id, T.col, ...T.s); pen.box(B[0], y - 0.03, B[1], B[2], y, B[3], { skip: 'D' }); pen.mat(M.PAINT, o.white, 12, 20); pen.box(B[0], y - 0.2, B[1], B[2], y - 0.03, B[3], { skip: 'U' }); }
}
