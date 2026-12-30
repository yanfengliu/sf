// Where one can walk in a house: its walls, doors, stairs and heavy furniture as plain numbers, and the two questions of somebody on foot: may I stand here, how high is the floor. Pure, without three.js.
// ways(layout) is made by the helper that planned the house; the numbers are typed arrays that a message can hand over. Everything is in metres of the plan, heights above the foot of the house (record.y).
import { driveAt } from './drive.js';
import { box } from './shape.js';
import { splitStair, stairs } from './solids.js';
import { between, floorAt } from './stoop.js';

// Height of a map of steps (porch.js, squares of 0.1 m) at a place of the plan (metres), NaN where it has none.
export const heightOf = (m, x, z) => { const i = Math.floor((x - m.x0) / 0.1), j = Math.floor((z - m.z0) / 0.1); return i < 0 || j < 0 || i >= m.w || j >= m.h ? NaN : m.y[j * m.w + i]; };

export const BODY = 0.18, STEP = 0.45, DROP = 0.65, TALL = 1.72, LOW = 1.2; // radius of the person, who turns the shoulders in a doorway; highest rise and deepest drop of one step, height of the head, least room to stoop through
const CELL = 1, THIN = 190, LIGHT = /curtain|lamp|picture|uppers|rug|chair|stool|pouf|toy|plant|mirror/, SHUT = /lift|well|void/;

// Upper door of the walled court in buildings/block.js. The street
// lies under this terrace and is not a way into it.
export function terraceOf(r, y) {
  if (r?.o2?.traced === 'court' && Math.abs(y - 78.7) < 0.05) return { y: 78.63, land: 1.6 };
}

// A strip one can walk on: a stretch of stairs, a landing, the sill of a door. [x0, z0, y0, x1, z1, y1, half width, 1 if it is a flight with an underside]
export function ways({ P, W, F }, names = null) { // names: gets one word for every wall, for the test
  let what = ''; const wall = [], strip = [], edge = [], room = [], lid = [], doors = [], gates = [], steps = {}, r = P.r, S = P.S, m = v => v / 1000, side = (a, b, y0, y1) => { if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) wall.push(m(a[0]), m(a[1]), m(b[0]), m(b[1]), y0, y1), names?.push(what); }, seat = loops => { const e = edge.length / 4; for (const p of loops) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; edge.push(m(a[0]), m(a[1]), m(b[0]), m(b[1])); }); return [e, edge.length / 4, ...box(loops).map(m)]; }, along = (s, u, d = 0) => [s.a[0] + s.t[0] * u + s.n[0] * d, s.a[1] + s.t[1] * u + s.n[1] * d];
  const wallOf = (z, s, u0, u1, low, top) => { if (!s.top) return side(along(s, u0), along(s, u1), low, top); for (const [a, b, h0, h1] of s.top) if (Math.min(b, u1) - Math.max(a, u0) > 1) side(along(s, Math.max(a, u0)), along(s, Math.min(b, u1)), low, Math.min(top, z.y + Math.max(h0, h1) / 1000)); }; // as high as the ceiling over it
  for (const z of P.zones) { const w = W.get(z.id); if (!w?.segs.length) continue; const kin = stairs(P, z), y = z.y, top = y + (kin.top ?? z.h), low = y + (z.ramp?.rows[0][1] ?? kin.low ?? 0), stair = z.use === 'stair'; what = `${z.name}${z.id}`;
    room.push(...seat(w.loops), y, z.h, z.id, kin.floor && !SHUT.test(z.use) ? 1 : 0); if (z.step) {
      steps[z.id] = { y: z.y, step: z.step };
      if (z.step.threshold) {
        // The walls along the lower landing can run at an angle to
        // the flight. Stop feet against the same taper as the mesh.
        const t = between(z, w.loops), q = z.step;
        for (const [start, u] of [[t.x0, t.lo], [t.x1, t.hi]]) {
          side(t.put(start, 0), t.put(u, q.land), q.sill - 0.05, y + 0.85);
          side(t.put(u, q.land), t.put(u, q.len), q.sill - 0.05, y + 0.85);
        }
      }
      // The handrails along the open sides of the inset stair must
      // constrain the guide as well as the visitor on foot.
      if (z.garageSide && z.step.up > .22 || r.o2?.approach?.wingStair && z.step.up > 0.45 || r.o2?.approach?.stairSides && z.step.up < -0.45) {
        const t = between(z, w.loops), q = z.step;
        const base = Math.min(q.sill, z.y) - 0.05, top = Math.max(q.sill, z.y) + 0.85;
        for (const [i, u] of [t.lo, t.hi].entries()) {
          if (!t.shut[i]) {
            const v = u + (z.garageSide ? (i ? 50 : -50) : 0);
            side(t.put(v, 0), t.put(v, q.len), base, top);
          }
        }
      }
    }
    if (z.ramp) {
      steps[z.id] = { y, ramp: z.ramp };
      const [x, a, b] = z.ramp.rail;
      side([x * 1000, a * 1000], [x * 1000, b * 1000], low, y + 0.96);
    }
    if (w.lid) for (const { loops, p } of w.lid.parts) lid.push(...seat(loops), p[0], p[1], y + p[2] / 1000);
    for (const s of w.segs) { const gap = s.doors.filter(d => !d.garage).map(d => [d.s0, d.s1]); for (const p of s.parts) if (p.to >= 0 && P.zones[p.to].use === 'stair') for (const [a, b, k] of splitStair(P, z, s, p)) if (k === 'open') gap.push([a, b]); if (stair) for (const [a, b] of kin.mouths(s)) gap.push([a, b]); // a rail is a wall to somebody on foot
      let u = 0; for (const [a, b] of gap.sort((p, q) => p[0] - q[0])) { if (a > u) wallOf(z, s, u, a, low, top); u = Math.max(u, b); } if (u < s.L) wallOf(z, s, u, s.L, low, top); }
    for (const q of w.seats ?? []) q.loop.forEach((a, i) => side(a, q.loop[(i + 1) % q.loop.length], y, y + 0.5)); }
  for (const f of P.stairs) { const h = f.w / 2000, rise = (f.path.at(-1)[1] - f.path[0][1]) / f.n; for (let i = 0; i + 1 < f.path.length; i++) { const a = f.path[i], b = f.path[i + 1]; strip.push(m(a[0]), m(a[2]), a[1], m(b[0]), m(b[2]), b[1], h + (f.round ? 0.02 : 0.05), Math.abs(b[1] - a[1]) > 0.02 ? rise : 0, f.round ? 2 : 1); }
    for (const [a, b] of [[f.path[0], f.path[1]], [f.path.at(-1), f.path.at(-2)]]) { const l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, e = 260 / l; strip.push(m(a[0]), m(a[2]), a[1], m(a[0] + (a[0] - b[0]) * e), m(a[2] + (a[2] - b[2]) * e), a[1], h + 0.02, 0, 0); } // through the wall between the hall and the first step
    if (f.dog && !f.round) { const [p, q, , , n] = f.path, g = f.path.at(-1), mid = (a, b) => [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2]; what = `banister${f.id}`; side(mid(p, g), mid(q, n), Math.min(p[1], g[1]), Math.max(p[1], g[1]) + 0.9); const up = Math.abs(q[2] - p[2]) > Math.abs(q[0] - p[0]), R = f.rect.map(m), far = up ? (q[2] > p[2] ? R[3] : R[1]) : q[0] > p[0] ? R[2] : R[0], y = q[1]; void n; if (up) strip.push((R[0] + R[2]) / 2, m(q[2]), y, (R[0] + R[2]) / 2, far, y, (R[2] - R[0]) / 2, 0, 1); else strip.push(m(q[0]), (R[1] + R[3]) / 2, y, far, (R[1] + R[3]) / 2, y, (R[3] - R[1]) / 2, 0, 1); } }
  // Doors: the sill between the faces of its two walls, the sides of the opening, and steps in front of it where one floor lies lower.
  for (const d of P.doors) { const hold = id => { const w = id >= 0 && W.get(id); if (w) for (const s of w.segs) for (const o of s.doors) if (o.door === d) return { s, o, z: P.zones[id] }; return null; }, A = hold(d.a), B = d.b >= 0 ? hold(d.b) : null; if (!A || (d.b >= 0 && !B)) continue;
    const { s, o } = A, mid = (o.s0 + o.s1) / 2, c = along(s, mid), n = s.n, wide = o.s1 - o.s0, ya = A.z.y, out = d.b < 0, y = out ? d.y ?? ya : Math.max(ya, B.z.y), deep = out ? 60 : (c[0] - B.s.a[0]) * n[0] + (c[1] - B.s.a[1]) * n[1], id = doors.length; what = `door${d.id}`; if (deep < -5 || deep > 1500) continue;
    const e = [c[0] - n[0] * deep, c[1] - n[1] * deep], put = (p, q, y0, y1, h) => strip.push(m(p[0]), m(p[1]), y0, m(q[0]), m(q[1]), y1, h, 0, 0); put([c[0] + n[0] * 30, c[1] + n[1] * 30], [e[0] - n[0] * 30, e[1] - n[1] * 30], y, y, m(wide) / 2);
    // Even fully open, a folding leaf has a stack at each post.
    // Keep the approach to the door outside the returns on a bend.
    if (B && d.fit?.fold) {
      const into = d.fit.into === d.a ? A : B, { s, o } = into;
      const panel = (o.s1 - o.s0 - 88) / 4;
      const depth = Math.max(0, panel + 23 - (2 * o.jamb.half - 30));
      for (const k of [-1, 1]) {
        const a = k > 0 ? o.s0 : o.s1, b = a + k * (66 + panel * .012);
        const inner = along(s, b, depth);
        side(along(s, a, depth), inner, y - .3, y + 2);
        side(inner, along(s, b, -deep), y - .3, y + 2);
      }
    }
    const jamb = d.fit?.slim ? 6 : 20; for (const u of [o.s0 + jamb, o.s1 - jamb]) side(along(s, u), along(s, u, -deep), y - 0.3, y + 2); for (const [q, p, k, h] of [[ya, c, 1, A.z], ...(out ? [] : [[B.z.y, e, -1, B.z]])]) { const up = y - q; if (up < 0.06 || h.step) continue; const L = 250 * Math.max(0, Math.ceil(up / 0.2 - 0.02) - 1) + 60; put([p[0] + n[0] * k * L, p[1] + n[1] * k * L], p, q, y, m(wide) / 2 + 0.08);
      if (!out && up > 0.45 && r.o2?.approach?.stairSides) for (const i of [1, -1]) {
        // The sides of a short flight below a high internal doorway are
        // solid. A diagonal shortcut here skips two or more treads.
        const x = p[0] + n[1] * i * (wide / 2 + 80), z = p[1] - n[0] * i * (wide / 2 + 80);
        side([x, z], [x + n[0] * k * (L - 60), z + n[1] * k * (L - 60)], q, y);
      }
    }
    doors.push({ id: d.id, a: d.a, b: d.b, kind: d.kind, at: [m(c[0]), m(c[1])], n, w: m(wide), deep: m(deep), y, ...(d.fit?.turnFrom ? { turnFrom: d.fit.turnFrom } : {}), ...(d.fit?.leaf && !d.fit.fold ? { swings: d.fit.into } : {}), ...(d.kind === 'double' || d.fit?.two || d.swing?.n > 1 ? { two: 1 } : {}), ...(d.glass?.open || d.fit?.leaf === false ? { free: 1 } : {}) }); if (out && !d.garden && !o.garage) gates.push({ id, door: d.id, room: d.a, at: [m(c[0]), m(c[1])], n, w: m(wide), y, shop: !!d.shop, reach: reachOf(r, S, c, n) }); }
  for (const p of F.pieces) { if (p.flat || p.y > 1500 || p.d < THIN || LIGHT.test(p.kind) && p.kind !== 'floorlamp' && p.kind !== 'armchair') continue; const z = P.zones[p.room], y = z.y + p.y / 1000, h = p.kind === 'floorlamp' ? 1.7 : p.h / 1000; if (y + h < z.y + 0.3) continue; what = `${p.kind} in ${z.name}${z.id}`; const s = [p.n[1], -p.n[0]], a = Math.max(20, p.w / 2 - 40), b = Math.max(20, p.d / 2 - 40), q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [p.at[0] + s[0] * u + p.n[0] * v, p.at[1] + s[1] * u + p.n[1] * v]); q.forEach((c, i) => side(c, q[(i + 1) % 4], y, y + h)); }
  for (const g of gates) {
    const terrace = terraceOf(r, g.y + r.y);
    if (terrace) {
      // The court is inside the building outline and above the street.
      // Walk from the one real door across it to the west passage.
      const y = terrace.y - r.y, path = points => points.map(S.plan);
      const rim = path([[.3, 1.85], [3.13, 1.85], [3.13, 6.38], [2.43, 7.08],
        [-6.1, 7.08], [-6.1, 7.10], [-7.92, 7.10], [-7.92, 5.94], [-9.12, 5.94],
        [-9.12, 7.10], [-9.3, 7.10], [-9.3, 1.8], [-7.2, 1.8], [-7.2, 4.75],
        [-2.65, 4.75], [-2.65, 1.85], [-.7, 1.85]]);
      what = 'court';
      room.push(...seat([rim]), y, 40, -1, 1);
      for (let i = 1; i < rim.length; i++) if (i !== 8)
        side(rim[i - 1], rim[i], y - .2, y + (i === 1 || i >= 11 ? 5.8 : i >= 6 ? 2.09 : 1.2));
      for (const [u, v, top] of [[2.95, 5.6, 82.9], [1.6, 6.3, 81.8], [2.75, 4.3, 81.15]]) {
        const q = path([[u - .3, v - .3], [u + .3, v - .3], [u + .3, v + .3], [u - .3, v + .3]]);
        q.forEach((p, i) => side(p, q[(i + 1) % 4], y, top - r.y));
      }
      for (const [u, edge] of [[-9.03, -9.45], [-8.01, -6.1]]) {
        side(S.plan([u, 5.94]), S.plan([u, 7.32]), y - 1.4, y + .96);
        side(S.plan([u, 7.32]), S.plan([edge, 7.32]), y - 1.4, y + 2.09);
      }
      lid.push(...seat([path([[-9.03, 7.09], [-9.03, 7.27], [-8.01, 7.27], [-8.01, 7.09]])]), 0, 0, 80.4 - r.y);
      lid.push(...seat([path([[-2.65, 1.85], [-2.65, 4.2], [1, 4.2], [1, 1.85]])]), 0, 0, 81.44 - r.y);
      const tread = (a, b, h, u = -8.52, half = .51) => {
        // Ways.on admits 30 mm past a strip end. Meet the real nosing.
        const [p, q] = path([[u, a - .03], [u, b]]), t = h - r.y;
        strip.push(...p.map(m), t, ...q.map(m), t, half, 0, 0);
      };
      tread(7.95, 7.19, 77.593);
      tread(7.42, 7.19, 77.606, -8.17, .16);
      const heights = [77.79, 77.987, 78.15, 78.31, 78.47];
      heights.forEach((h, i) => tread(7.19 - i * .25, 6.94 - i * .25, h));
      g.court = y;
      g.mouth = { at: S.plan([-8.52, 7.32]).map(m), n: g.n, y: 77.593 - r.y, w: 1.02, over: 80.4 - r.y, reach: 0 };
      g.range = 10.5;
      g.reach = terrace.land;
      strip.push(g.at[0], g.at[1], g.y, g.at[0] - g.n[0] * .29, g.at[1] - g.n[1] * .29, g.y, g.w / 2, 0, 0);
      continue;
    }
    strip.push(g.at[0], g.at[1], g.y, g.at[0] - g.n[0] * (g.reach + 0.45), g.at[1] - g.n[1] * (g.reach + 0.45), g.y, Math.max(0.2, g.w / 2 + 0.05), 0, 3); // the recess in front of the street door, out to the pavement
  }
  const out = { wall: new Float32Array(wall), strip: new Float32Array(strip), edge: new Float32Array(edge), room: new Float32Array(room), lid: new Float32Array(lid), doors, gates, steps }; return { ...out, ...squares(out), frame: frameOf(P), foot: r.y };
}
// How far it is from a street door straight out to the outline of the house (metres).
function reachOf(r, S, c, n) { const a = S.house(c[0], c[1]), b = S.house(c[0] - n[0] * 1000, c[1] - n[1] * 1000), d = [b[0] - a[0], b[1] - a[1]]; let far = 9, in0 = false; for (let i = 0; i < r.ring.length; i++) { const p = r.ring[i], q = r.ring[(i + 1) % r.ring.length], e = [q[0] - p[0], q[1] - p[1]], D = d[0] * e[1] - d[1] * e[0]; if (Math.abs(D) < 1e-9) continue; const t = ((p[0] - a[0]) * e[1] - (p[1] - a[1]) * e[0]) / D, u = ((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / D; if (u >= 0 && u < 1 && t > 0.1) { in0 = !in0; far = Math.min(far, t); } } return in0 && far < 3 ? far : 0.1; /* a door that stands free, such as one in a nook, has no recess: what lies across from it is another wall of the house */ }
// Plan to world and back: [x0, z0, along x, along z], both ways a turn, or a turn and a mirror.
function frameOf(P) { const r = P.r, c = Math.cos(r.a), s = Math.sin(r.a), at = (x, z) => { const [u, v] = P.S.house(x, z); return [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]; }, o = at(0, 0), x = at(1000, 0), z = at(0, 1000); return [o[0], o[1], x[0] - o[0], x[1] - o[1], z[0] - o[0], z[1] - o[1]]; }
// What lies in each square metre: walls, rooms, strips, ceilings, as lists one behind the other.
function squares(d) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const grow = (a, b) => { x0 = Math.min(x0, a); z0 = Math.min(z0, b); x1 = Math.max(x1, a); z1 = Math.max(z1, b); }; for (let i = 0; i < d.wall.length; i += 6) { grow(d.wall[i], d.wall[i + 1]); grow(d.wall[i + 2], d.wall[i + 3]); } for (let i = 0; i < d.strip.length; i += 9) { const h = d.strip[i + 6]; grow(Math.min(d.strip[i], d.strip[i + 3]) - h, Math.min(d.strip[i + 1], d.strip[i + 4]) - h); grow(Math.max(d.strip[i], d.strip[i + 3]) + h, Math.max(d.strip[i + 1], d.strip[i + 4]) + h); }
  if (x1 < x0) { x0 = z0 = 0; x1 = z1 = 1; } x0 -= 1; z0 -= 1; const w = Math.ceil((x1 + 1 - x0) / CELL), h = Math.ceil((z1 + 1 - z0) / CELL), list = Array.from({ length: w * h }, () => []), put = (a, b, c, e, k) => { for (let j = Math.max(0, Math.floor((b - z0) / CELL)); j <= Math.min(h - 1, Math.floor((e - z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((a - x0) / CELL)); i <= Math.min(w - 1, Math.floor((c - x0) / CELL)); i++) list[j * w + i].push(k); }, R = 0.4;
  for (let i = 0; i < d.wall.length; i += 6) { const [a, b, c, e] = d.wall.subarray(i, i + 4); put(Math.min(a, c) - R, Math.min(b, e) - R, Math.max(a, c) + R, Math.max(b, e) + R, i / 6 * 4); } for (let i = 0; i < d.room.length; i += 10) put(d.room[i + 2], d.room[i + 3], d.room[i + 4], d.room[i + 5], i / 10 * 4 + 1); for (let i = 0; i < d.strip.length; i += 9) { const [a, b, , c, e, , q] = d.strip.subarray(i, i + 7); put(Math.min(a, c) - q, Math.min(b, e) - q, Math.max(a, c) + q, Math.max(b, e) + q, i / 9 * 4 + 2); } for (let i = 0; i < d.lid.length; i += 9) put(d.lid[i + 2], d.lid[i + 3], d.lid[i + 4], d.lid[i + 5], i / 9 * 4 + 3);
  const start = new Int32Array(w * h + 1), item = new Int32Array(list.reduce((n, l) => n + l.length, 0)); let n = 0; list.forEach((l, i) => { start[i] = n; for (const k of l) item[n++] = k; }); start[w * h] = n; return { grid: [x0, z0, w, h], start, item };
}

// Somebody on foot in one house. Places in metres of the plan; feet: height of the floor they stand on.
export class Ways {
  constructor(d) { Object.assign(this, d); this.hit = [0, 0]; const f = d.frame; this.turn = (f[2] * f[2] + f[3] * f[3]) || 1; }
  toPlan(x, z) { const f = this.frame, a = x - f[0], b = z - f[1]; return [a * f[2] + b * f[3], a * f[4] + b * f[5]]; }
  toWorld(x, z) { const f = this.frame; return [f[0] + x * f[2] + z * f[4], f[1] + x * f[3] + z * f[5]]; }
  cell(x, z) { const [x0, z0, w, h] = this.grid, i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i; }
  within(e0, e1, x, z) { const E = this.edge; let c = false; for (let i = e0 * 4; i < e1 * 4; i += 4) { const z0 = E[i + 1], z1 = E[i + 3]; if ((z0 > z) !== (z1 > z) && x < (E[i + 2] - E[i]) * (z - z0) / (z1 - z0) + E[i]) c = !c; } return c; }
  // The way up to a street door: its own steps where the house has some (porch.js), else the ground (street: its height at a place of the plan, set by enter.js); right at the door the height of its sill.
  up(s, x, z) { const n = this.gates.length, k = s / 9 - (this.strip.length / 9 - n), g = this.gates[k]; return (g.at[0] - x) * g.n[0] + (g.at[1] - z) * g.n[1] < 0.35 ? g.y : Math.min(g.y + 0.3, this.before(k, x, z) ?? g.y); }
  // Height of what one can stand on in front of street door k. Some doors stand half a metre and more above the pavement without steps of their own: there one goes up as if there were some.
  before(k, x, z, rise = true) {
    const g = this.gates[k], m = this.porch?.[k], h = m ? heightOf(m, x, z) : NaN, q = this.street?.(x, z) ?? NaN; let y = h === h ? (q > h ? q : h) : q; if (rise) { const r = this.rise(k), d = (g.at[0] - x) * g.n[0] + (g.at[1] - z) * g.n[1]; if (r && d > r.d - 0.12 && Math.abs((x - g.at[0]) * g.n[1] - (z - g.at[1]) * g.n[0]) < g.w / 2 + 0.4) { const v = r.y - (d - r.d + 0.1) * 0.62; if (!(y > v)) y = v; } } return y === y ? y : undefined;
  }
  rise(k) { const g = this.gates[k]; if (g.rise !== undefined || !this.street) return g.rise ?? null; let was = g.y; g.rise = null; for (let d = 0.35; d < g.reach + 3; d += 0.1) { const v = this.before(k, g.at[0] - g.n[0] * d, g.at[1] - g.n[1] * d, false) ?? was; if (was - v > STEP - 0.05) { g.rise = { d, y: was }; break; } was = v; } return g.rise; }
  // Height of a strip under a place, or NaN beside it.
  on(s, x, z) { const T = this.strip, x0 = T[s], z0 = T[s + 1], dx = T[s + 3] - x0, dz = T[s + 4] - z0, l2 = dx * dx + dz * dz || 1e-9, t = ((x - x0) * dx + (z - z0) * dz) / l2, l = Math.sqrt(l2), off = Math.abs((x - x0) * dz - (z - z0) * dx) / l, h = T[s + 6], round = T[s + 8] === 2; if (round) { const q = Math.max(0, Math.min(1, t)); if (Math.hypot(x - x0 - dx * q, z - z0 - dz * q) > h) return NaN; } else if (t * l < -0.03 || (t - 1) * l > 0.03 || off > h) return NaN; if (T[s + 8] === 3) return this.up(s, x, z); const y0 = T[s + 2], dy = T[s + 5] - y0; return y0 + (dy >= 0 ? Math.max(0, Math.min(dy, dy * t + T[s + 7] / 2)) : Math.min(0, Math.max(dy, dy * t))); }
  // The floor somebody whose feet are at this height finds here: { y, room (or -1 on stairs and sills), gate } or null.
  floor(x, z, feet) {
    const c = this.cell(x, z); if (c < 0) return null; let y = -1e9, room = -1, kind = -1, over = 1e9; const { start, item, room: R, strip: T, lid: C } = this;
    for (let i = start[c]; i < start[c + 1]; i++) { const k = item[i] >> 2, q = item[i] & 3; if (q === 1) { const o = k * 10; if (!R[o + 9] || R[o + 6] - feet > 4 || feet - R[o + 6] > 6 || x < R[o + 2] || x > R[o + 4] || z < R[o + 3] || z > R[o + 5] || !this.within(R[o], R[o + 1], x, z)) continue; const s = this.steps[R[o + 8]], h = !s ? R[o + 6] : s.ramp ? s.y + driveAt(s.ramp, x, z) : floorAt(s, x * 1000, z * 1000); if (h <= feet + STEP) { if (h > y) { y = h; room = R[o + 8]; kind = 0; over = R[o + 6] + R[o + 7]; } } }
      else if (q === 2) { const o = k * 9, h = this.on(o, x, z); if (h <= feet + STEP) { if (h > y + 0.001) { y = h; room = -1; kind = 1 + T[o + 8]; over = 1e9; } } } }
    if (y < -1e8) return null; for (let i = start[c]; i < start[c + 1]; i++) { const k = item[i] >> 2, q = item[i] & 3; if (q === 2) { const o = k * 9; if (T[o + 8] !== 1 && T[o + 8] !== 2) continue; const h = this.on(o, x, z); if (h > y + STEP) over = Math.min(over, h - 0.2); } else if (q === 3) { const o = k * 9; if (Math.abs(C[o + 8] - y) > 9 || !this.within(C[o], C[o + 1], x, z)) continue; const h = C[o + 6] * x + C[o + 7] * z + C[o + 8]; if (h > y + 0.3) over = Math.min(over, h); } }
    return { y, room, gate: kind === 4, over };
  }
  // Moves a circle out of the walls that stand at the height of this person. -> the place; this.hit holds the last wall's direction.
  push(x, z, feet, r = BODY) {
    this.hit[0] = this.hit[1] = 0; const A = this.wall; for (let n = 0; n < 4; n++) { const c = this.cell(x, z); if (c < 0) return [x, z]; let deep = 1e-4, nx = 0, nz = 0; for (let i = this.start[c]; i < this.start[c + 1]; i++) { if (this.item[i] & 3) continue; const o = (this.item[i] >> 2) * 6; if (A[o + 4] > feet + TALL || A[o + 5] < feet + (A[o + 4] < feet - 1 ? 0.95 : 0.3)) continue; const ax = A[o], az = A[o + 1], dx = A[o + 2] - ax, dz = A[o + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez); if (r - d > deep) { deep = r - d; nx = d > 1e-6 ? ex / d : -dz; nz = d > 1e-6 ? ez / d : dx; } } if (deep <= 1e-4) break; x += nx * deep; z += nz * deep; this.hit[0] = nx; this.hit[1] = nz; } return [x, z];
  }
  // May somebody who stands at feet be here? -> the floor, or null.
  free(x, z, feet, r = BODY) { const f = this.floor(x, z, feet); if (!f || f.y < feet - DROP || f.over - f.y < LOW) return null; const [a, b] = this.push(x, z, f.y, r); return Math.hypot(a - x, b - z) < 0.004 ? f : null; }
  // A walk from one place towards another in steps of a few centimetres, along the walls it meets. -> { x, z, y: height of the floor, room, over, gate, out: left through the street door }
  walk(x, z, feet, tx, tz, r = BODY, trail = null) { // trail: takes every place on the way
    const L = Math.hypot(tx - x, tz - z), n = Math.max(1, Math.ceil(L / 0.06)), sx = (tx - x) / n, sz = (tz - z) / n; let f = this.floor(x, z, feet), hx = 0, hz = 0; for (let i = 0; i < n; i++) { let done = false; for (const [ex, ez] of [[sx, sz], [sx, 0], [0, sz]]) { if (!ex && !ez) continue; const p = this.push(x + ex, z + ez, feet, r); if (this.hit[0] || this.hit[1]) { hx = this.hit[0]; hz = this.hit[1]; } const q = this.floor(p[0], p[1], feet) ?? this.across(p[0], p[1], feet, ex, ez); if (!q || q.y < feet - DROP || q.over - q.y < LOW) continue; x = p[0]; z = p[1]; feet = q.y; f = q; done = true; trail?.push([x, z, feet, q.room, q.over]); break; } if (!done) break; } return { x, z, y: feet, room: f?.room ?? -1, over: f?.over ?? 1e9, gate: !!f?.gate, hit: hx || hz ? [hx, hz] : null };
  }
  // A slit without a floor, narrower than a foot is long, as between two winders of a stair: whoever goes on in that direction steps across it. -> a floor as high as the last one, or null
  across(x, z, feet, ex, ez) { const l = Math.hypot(ex, ez); for (let d = 0.04; d < 0.17; d += 0.04) { const f = this.floor(x + ex / l * d, z + ez / l * d, feet); if (f) return f.y < feet - DROP ? null : { y: feet, room: -1, gate: false, over: Math.max(f.over, feet + LOW) }; } return null; }
  // The way on foot from one place to another: [[x, z, height of the floor], ...], corners only, or null. All doors count as open. For a helper or a test: a house takes up to a few tenths of a second.
  route(...a) { return this.trace(0.25, ...a) ?? this.trace(0.1, ...a); } // a coarse look first, it finds nearly all
  // The way from the street to a place (metres of the plan, height of its floor): in through the door of the home itself if it has one, else through the nearest one that leads there, with room to spare beside the walls where that is possible. home: number of the home, homeOf(room): the one a room belongs to. -> { gate, way, body: half the width of whoever fits through } or null
  wayIn(x, z, y, home, homeOf) {
    const worth = g => (homeOf(g.room) === home ? 0 : g.shop ? 60 : 12) + Math.hypot(g.at[0] - x, g.at[1] - z) + Math.abs(g.y - y) * 2, list = this.gates.slice().sort((a, b) => worth(a) - worth(b)), long = w => w.slice(1).reduce((l, p, k) => l + Math.hypot(p[0] - w[k][0], p[1] - w[k][1]), 0);
    for (const D of [0.25, 0.1]) { const purse = { n: 5e5 }; for (const gate of list) { const at = d => [gate.at[0] + gate.n[0] * d, gate.at[1] + gate.n[1] * d], go = r => { const w = this.walk(...at(-0.3), gate.y, ...at(0.35), r), e = at(0.35); return Math.hypot(w.x - e[0], w.z - e[1]) < 0.12 ? this.trace(D, w.x, w.z, w.y, x, z, y, r, r === BODY ? purse : undefined) : null; }, way = go(BODY); if (!way) continue; const l = long(way) * 1.25 + 1; for (const body of [0.3, 0.24]) { const w = go(body); if (w && long(w) < l) return { gate, way: w, body }; } return { gate, way, body: BODY }; } } return null;
  }
  // The search can cut across the corner of an open frame. Pass the
  // hinge on the centre line instead, including when a second door
  // stands immediately around the corner. Keep the original route if
  // a wall, a step or a piece of furniture prevents the adjustment.
  thresholds(path, r) {
    const touch = (p, q, room) => {
      const trail = room === undefined ? null : [];
      const w = this.walk(...p, q[0], q[1], r, trail);
      return Math.hypot(w.x - q[0], w.z - q[1]) < .01 && Math.abs(w.y - q[2]) < .1 &&
        (!trail || trail.every(t => t[3] === room));
    };
    let next = 1;
    const result = [path[0]];
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1], b = path[j];
      const ex = b[0] - a[0], ez = b[1] - a[1];
      let hits;
      for (const d of this.doors) {
        if (d.b < 0 || d.free || Math.abs(d.y - a[2]) > .16 || Math.abs(d.y - b[2]) > .16) continue;
        const [nx, nz] = d.n, u = ex * nx + ez * nz;
        if (Math.abs(u) < .001) continue;
        const x = a[0] - d.at[0], z = a[1] - d.at[1];
        const t = -(x * nx + z * nz + d.deep / 2) / u;
        if (t <= 0 || t > 1 || Math.abs((x + ex * t) * nz - (z + ez * t) * nx) > d.w / 2) continue;
        (hits ??= []).push({ d, t, direction: u > 0 ? 1 : -1 });
      }
      if (!hits) continue;
      if (hits.length > 1) hits.sort((a, b) => a.t - b.t);
      for (const { d, direction } of hits) {
        const side = step => {
          const dir = step * direction, room = dir > 0 ? d.a : d.b;
          const turn = d.w / (d.two ? 2 : 1) + r + .02;
          // Go past a handle before turning towards the other side
          // of the room. A wall or furniture may leave less room.
          const depths = d.swings === room ? [turn, .345, .295, .255] : [.345, .295, .255];
          for (const depth of depths) {
            const k = dir > 0 ? depth : -depth - d.deep;
            const p = [d.at[0] + k * d.n[0], d.at[1] + k * d.n[1], d.y];
            if (this.free(...p, r)?.room !== room) continue;
            const end = step < 0 ? next - 1 : path.length - 1;
            const at = i => i < next ? result.at(-1) : path[i];
            const reaches = i => step < 0 ? touch(at(i), p) : touch(p, at(i));
            let i = step < 0 ? Math.max(j - 1, end) : Math.max(j, next);
            // Keep corners further along the route unless we can
            // reach past them without sliding along anything.
            while (i !== end && Math.hypot(at(i)[0] - p[0], at(i)[1] - p[1]) < Math.max(.81, Math.abs(k) + .29)
                && reaches(i + step)) i += step;
            const q = at(i);
            const ahead = dir * ((q[0] - p[0]) * d.n[0] + (q[1] - p[1]) * d.n[1]);
            const across = (q[0] - p[0]) * d.n[1] - (q[1] - p[1]) * d.n[0];
            // Do not turn back into the opening to reach an old
            // waypoint. A goal beyond the jamb can need that detour.
            const back = ahead < -.115 && Math.abs(across) < d.w / 2;
            if (!back && reaches(i)) return { p, i };
            // A double leaf can stand right across the shorter turn.
            // If the next diagonal brushes furniture, keep the full
            // landing and continue parallel to the frame. Skip one
            // old corner only if both legs stay inside the same room.
            if (depth !== turn || !d.two) continue;
            for (const choice of i === end ? [i] : [i, i + step]) {
              const dest = at(choice);
              if (this.free(...dest, r)?.room !== room) continue;
              const run = (dest[0] - p[0]) * d.n[1] - (dest[1] - p[1]) * d.n[0];
              if (Math.abs(run) <= d.w / 2 + r + .04 || Math.sign(run) !== Math.sign(across)) continue;
              const bend = [p[0] + d.n[1] * run, p[1] - d.n[0] * run, d.y];
              if (this.free(...bend, r)?.room !== room) continue;
              const ok = step < 0 ? touch(dest, bend, room) && touch(bend, p, room)
                : touch(p, bend, room) && touch(bend, dest, room);
              if (ok) return { p, i: choice, bend };
            }
          }
        };
        const from = side(-1), to = side(1);
        if (!from || !to || !touch(from.p, to.p)) continue;
        while (next <= from.i) result.push(path[next++]);
        if (from.bend) result.push(from.bend);
        result.push(from.p, to.p);
        if (to.bend) result.push(to.bend);
        next = to.i;
      }
    }
    if (result.length === 1) return path;
    while (next < path.length) result.push(path[next++]);
    return result;
  }
  // purse: how many places the search may look at; a block of offices has 30,000 on every floor.
  trace(D, x, z, feet, tx, tz, tfeet, r = BODY, purse = { n: 25e4 }) {
    const key = (i, j, y) => ((i + 4096) * 8192 + j + 4096) * 256 + Math.round((y + 30) / 0.4), seen = new Map(), heap = [], push = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= heap[i].f) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const o = heap[0], n = heap.pop(); if (heap.length) { heap[0] = n; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[i].f <= heap[c].f) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return o; };
    const left = (a, b, y) => Math.hypot(a - tx, b - tz) + Math.abs(y - tfeet) * 1.4; push({ i: 0, j: 0, y: feet, g: 0, f: left(x, z, feet), from: null }); seen.set(key(0, 0, feet), 0); let end = null;
    while (heap.length && purse.n-- > 0) { const c = pop(), a = x + c.i * D, b = z + c.j * D; if (c.g > (seen.get(key(c.i, c.j, c.y)) ?? 1e9) + 1e-6) continue; if (Math.abs(c.y - tfeet) < 0.3 && Math.hypot(a - tx, b - tz) < D * 1.5) { const w = this.walk(a, b, c.y, tx, tz, r); if (Math.hypot(w.x - tx, w.z - tz) < 0.02) { end = c; break; } } /* the last step goes to the place itself */ for (let q = 0; q < 8; q++) { const di = [1, 1, 0, -1, -1, -1, 0, 1][q], dj = [0, 1, 1, 1, 0, -1, -1, -1][q], i = c.i + di, j = c.j + dj, w = this.free(x + i * D, z + j * D, c.y, r); if (!w) continue; const g = c.g + D * (di && dj ? 1.4142 : 1) + Math.abs(w.y - c.y), k = key(i, j, w.y); if (g >= (seen.get(k) ?? 1e9) - 1e-6) continue; seen.set(k, g); push({ i, j, y: w.y, g, f: g + left(x + i * D, z + j * D, w.y), from: c }); } }
    if (!end) return null; const all = []; for (let c = end; c; c = c.from) all.push([x + c.i * D, z + c.j * D, c.y]); all.reverse(); all.push([tx, tz, tfeet]); const out = [all[0]]; for (let k = 0; k < all.length - 1;) { let m = k + 1; for (let q = Math.min(all.length - 1, k + Math.round(12 / D)); q > k + 1; q--) { const [a, b, y] = all[k], w = this.walk(a, b, y, all[q][0], all[q][1], r); if (Math.hypot(w.x - all[q][0], w.z - all[q][1]) < 0.03 && Math.abs(w.y - all[q][2]) < 0.12) { m = q; break; } } out.push(all[m]); k = m; } return this.thresholds(out, r);
  }
}
