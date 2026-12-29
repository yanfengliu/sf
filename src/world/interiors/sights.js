// Good places for a camera in a room, out of the finished layout of a house. Pure, without three.js.
import { doorState } from './solids.js';

// Two of them: free of tall furniture and of the swing of doors, with the longest view, and the best view the other way. free(x, z): more that has to be true of a place. -> [[x, z, dx, dz], ...] in millimetres of the plan
export function sights(L, id, free = () => true, near = null) {
  const { segs, loops } = L.W.get(id), leaves = segs.flatMap(s => s.doors.flatMap(o => { const d = o.door; if (!d || o.garage || d.glass || d.b < 0) return []; const q = doorState(L.P, d); if (!q.leaf || q.into !== id || q.angle < 0.1) return []; const back = (d.q[0] - d.p[0]) * s.t[0] + (d.q[1] - d.p[1]) * s.t[1] < 0, far = back ? 1 - q.hinge : q.hinge, one = (u, k, w) => ({ a: [s.a[0] + s.t[0] * u, s.a[1] + s.t[1] * u], b: [s.a[0] + s.t[0] * (u + k * Math.cos(q.angle) * w) + s.n[0] * Math.sin(q.angle) * w, s.a[1] + s.t[1] * (u + k * Math.cos(q.angle) * w) + s.n[1] * Math.sin(q.angle) * w] }), w = o.s1 - o.s0; return q.two ? [one(o.s0, 1, w / 2), one(o.s1, -1, w / 2)] : [one(far ? o.s1 : o.s0, far ? -1 : 1, w)]; })), solid = [...segs, ...leaves], tall = L.F.pieces.filter(p => p.room === id && (p.kind === 'floorlamp' || (p.y ?? 0) + p.h > 1150 && (p.y ?? 0) < 1700 && p.kind !== 'curtain')).map(p => { const e = Math.abs(p.n[1]), f = Math.abs(p.n[0]); const m = /lamp/.test(p.kind) ? 420 : 0; return [p.at[0] - (p.w * e + p.d * f) / 2 - m, p.at[1] - (p.w * f + p.d * e) / 2 - m, p.at[0] + (p.w * e + p.d * f) / 2 + m, p.at[1] + (p.w * f + p.d * e) / 2 + m]; }), N = 32, dir = Array.from({ length: N }, (_, i) => [Math.cos(i * 6.2832 / N), Math.sin(i * 6.2832 / N)]), xs = loops.flat().map(p => p[0]), zs = loops.flat().map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), step = Math.max(120, Math.sqrt((x1 - x0) * (z1 - z0)) / 22), all = [];
  const holdsAt = (x, z) => { let o = false; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; };
  let nearest = Infinity;
  for (let gap = 280; gap >= 60 && !all.length; gap -= 110) for (let x = x0 + gap; x <= x1 - gap; x += step) for (let z = z0 + gap; z <= z1 - gap; z += step) {
    if (!holdsAt(x, z) || segs.some(s => { const u = (x - s.a[0]) * s.t[0] + (z - s.a[1]) * s.t[1], v = (x - s.a[0]) * s.n[0] + (z - s.a[1]) * s.n[1]; return u > -gap && u < s.L + gap && Math.abs(v) < gap - 1 || s.doors.some(d => v < 950 && v > -10 && u > d.s0 - 200 && u < d.s1 + 200); }) || tall.some(b => x > b[0] - gap && x < b[2] + gap && z > b[1] - gap && z < b[3] + gap) || !free(x, z)) continue;
    if (near) {
      const distance = (x - near[0]) ** 2 + (z - near[1]) ** 2;
      if (distance > nearest) continue;
      if (distance < nearest) all.length = 0;
      nearest = distance;
    }
    const far = dir.map(([dx, dz]) => { let t = 9000; for (const s of solid) { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], k = dx * ez - dz * ex; if (Math.abs(k) < 1e-6) continue; const wx = s.a[0] - x, wz = s.a[1] - z, h = (wx * ez - wz * ex) / k, u = (wx * dz - wz * dx) / k; if (h > 0 && h < t && u >= 0 && u <= 1) t = h; } for (const b of tall) { const ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9), a = Math.max(Math.min((b[0] - x) * ix, (b[2] - x) * ix), Math.min((b[1] - z) * iz, (b[3] - z) * iz)), e = Math.min(Math.max((b[0] - x) * ix, (b[2] - x) * ix), Math.max((b[1] - z) * iz, (b[3] - z) * iz)); if (a < e && a > 0 && a < t) t = a; } return t; });
    for (let i = 0; i < N; i++) { let v = 0, least = 1e9; for (let j = -3; j <= 3; j++) { const t = far[(i + j + N) % N]; v += t; least = Math.min(least, t); } all.push([v / 7 + least * 1.5, x, z, ...dir[i]]); } }
  if (near && !all.length) return [];
  if (!all.length) return [[(x0 + x1) / 2, (z0 + z1) / 2, 1, 0]]; all.sort((a, b) => b[0] - a[0]); const one = all[0], two = all.find(v => v[3] * one[3] + v[4] * one[4] < -0.3) ?? one; return [one.slice(1), two.slice(1)];
}

const G = 0.1, cell = (x, z) => (Math.round(x / G) + 20000) * 40000 + Math.round(z / G) + 20000;
// Where one comes to stand in a room from its doors, without climbing over the sofa. -> Set of cells
function ground(walk, z, radius) {
  const on = new Set(), S = []; for (const d of walk.doors) if (d.a === z.id || d.b === z.id) for (const u of [0.3, 0.45]) { const v = d.a === z.id ? u : -d.deep - u; S.push([Math.round((d.at[0] + d.n[0] * v) / G), Math.round((d.at[1] + d.n[1] * v) / G)]); }
  while (S.length) { const [i, j] = S.pop(), k = cell(i * G, j * G); if (on.has(k)) continue; const f = walk.free(i * G, j * G, z.y + 0.02, radius); if (f?.room !== z.id) continue; on.add(k); S.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return on;
}

const RANK = ['living', 'studio', 'family', 'dining', 'shop', 'office', 'class', 'club', 'guestroom', 'kitchen', 'bed', 'hall'];
// Which home of a house is meant: a number as in inside().units; { home: n }: the n-th of those people live in, from the lowest floor up, and round again where there are fewer; { work: [x, z] }: the shop, office or workshop nearest to a place of the world.
function unitOf(L, unit, walk) {
  const all = L.P.homes;
  if (typeof unit === 'number') return all[unit];
  const residential = h => h.kind === 'home' || h.kind === 'guest';
  if (unit.home !== undefined) {
    // A newly separated wing has its own door and room number, but
    // nobody in the existing resident list has been assigned to it.
    const live = all.filter(h => residential(h) && !h.unassigned);
    return live.length ? live[unit.home % live.length] : all[0];
  }
  const rest = all.filter(h => !residential(h));
  const [x, z] = walk ? walk.toPlan(...unit.work) : [0, 0], far = h => Math.min(...L.P.zones.filter(q => q.home === h.id).flatMap(q => (L.W.get(q.id)?.loops ?? []).flat()).map(q => Math.hypot(q[0] / 1000 - x, q[1] / 1000 - z)), 1e9); return rest.sort((a, b) => far(a) - far(b))[0];
}
// Where to stand in home `unit` of a house, counted as unitOf() says, and where to look: { at: [x, z], y, look: [x, y, z], fov, room } in the world, or null. place: plan to world (cell.js); walk: where one can stand in this house (Ways).
export function spotOf(L, unit, place, walk = null) {
  const { P, W } = L, home = unitOf(L, unit, walk); if (!home) return null; const rooms = P.zones.filter(z => z.home === home.id && W.get(z.id)?.segs.length && !/stair|lift|well|void|loft/.test(z.use)); if (!rooms.length) return null;
  const worth = z => { const k = RANK.indexOf(z.name); return (k < 0 ? 20 : k) - Math.min(0.9, z.area / 100); }, z = rooms.sort((a, b) => worth(a) - worth(b))[0], on = walk && ground(walk, z), snap = c => (on?.size ? Math.round(c / 1000 / G) * G * 1000 : c);
  let [x0, v0, dx, dz] = sights(L, z.id, walk ? (a, b) => (on.size ? on.has(cell(a / 1000, b / 1000)) : !!walk.free(a / 1000, b / 1000, z.y + 0.02, 0.2)) : undefined)[0];
  // The walk tolerates turned shoulders. Stand squarely at the end.
  // Furniture collision edges are inset by 40 mm on each axis, so
  // reserve another 60 mm at the new stop, including diagonal corners.
  if (on?.size && walk.free(snap(x0) / 1000, snap(v0) / 1000, z.y + .02, .24)?.room !== z.id) {
    const wide = ground(walk, z, .24);
    const free = (a, b) => {
      const x = snap(a) / 1000, v = snap(b) / 1000;
      return wide.has(cell(x, v)) && walk.free(x, v, z.y + .02, .30)?.room === z.id;
    };
    const better = wide.size && sights(L, z.id, free, [x0, v0])[0];
    if (better) [x0, v0, dx, dz] = better;
  }
  const x = snap(x0), v = snap(v0), at = place(P, x, v), l = place(P, x + dx * 3000, v + dz * 3000), y = P.r.y + z.y; return { at, y: y + 1.6, look: [l[0], y + 1.25, l[1]], fov: 62, room: z.id };
}
