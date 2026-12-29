// Street doors that open.
// The leaf of a door stays part of its house. Its corners carry a mark (the sign of their shade byte, Geo.moves in geo.js), and the vertex shader turns marked corners that lie in a door standing open about its hinge: in every level of detail, in the shadow too, and with the right motion blur.
// So a shut door costs nothing, and an open one eight numbers for each leaf. Iron gates in front of a door open with it, outwards.
//
//   import { doors } from 'src/world/buildings/swing.js'        one for the whole page, also sf.homes.doors
//   doors.near(x, y, z, r = 2.5)      street doors of the houses close to the camera, nearest first. y: height of the feet
//   doors.hit(from, dir, far = 60)    the first of them a ray meets, with `t`, how far away; from, dir: { x, y, z }
//   doors.open(door, to = 1, now)     0 shut … 1 wide open; takes about a second, or no time with now. false: too many stand open
//   doors.pass(x, y, z, may)          every frame, for whoever walks: opens the door in front of them if may(door) agrees, and shuts it behind them
//   doors.guest(x,y,z,start,end,flight)   one resident crossing, 35 cm in front of the sill
//   doors.endGuests()                 finish the current set of crossings, true if the inner faces need updating
// A door: { home or town: number of its house, no: its number in openings(record), kind: 'home' | 'shop', unit, x, y, z: middle of its sill, a, b: the ends of the leaf in plan, n: the way out of the house, w, y0, y1, out: 1 if it opens outwards, open: how far it stands open now, 0 to 1 }
//
// Whoever draws something that turns with such a leaf (its inner face, a real pane: ../interiors/) takes AJAR into the vertex shader and `leaves` into the uniforms, and calls ajar(p, was, n, second) for the corners of that piece alone, never for the wall or the frame around it. second: true for the leaf that hangs at b when there are two.
import { UniformRows } from '../../engine/rows.js';
import { leavesOf } from './doors.js';

const MOST = 16, OPENS = 0.95, SHUTS = 1.25, WIDE = 1.5; // leaves that can stand open at a time; seconds; the angle of a door that is wide open
const rows = new UniformRows(MOST, 8);
export const leaves = { uLeaf: rows.uniform, uLeaves: { value: 0 } };
// uLeaf, two for each leaf: its hinge in plan, the angle now and the angle one frame ago; from the hinge to the free edge in plan, foot (10,000 more for the second of two leaves) and head (10,000 more for a leaf that opens outwards). p, was: a corner now and one frame ago, both in the shut door; n: its normal.
// ajarBy: how far the leaf has turned into the house, 0 to 1. What stands in the hall sees the sky only through the doorway, so the shader of the houses takes four fifths of the sky and of its mirror image away; a gate that opens towards the street keeps all of it.
export const AJAR = /* glsl */`uniform highp vec4 uLeaf[${MOST * 2}]; uniform int uLeaves;
float ajarBy = 0.0;
vec2 spun(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
void ajar(inout vec3 p, inout vec3 was, inout vec3 n, bool second) {
  for (int i = 0; i < uLeaves; i++) { vec4 A = uLeaf[2 * i], B = uLeaf[2 * i + 1]; if (B.z > 5000.0 != second) continue; float foot = second ? B.z - 10000.0 : B.z; bool outwards = B.w > 5000.0; float head = outwards ? B.w - 10000.0 : B.w; vec2 d = p.xz - A.xy; float w = length(B.xy), s = dot(d, B.xy) / w, e = (d.x * B.y - d.y * B.x) / w;
    if (s > -0.03 && s < w + 0.03 && abs(e) < 0.14 && p.y > foot - 0.06 && p.y < head + 0.06) { ajarBy = outwards ? 0.0 : min(abs(A.z) / 1.5, 1.0); p.xz = A.xy + spun(d, A.z); was.xz = A.xy + spun(d, A.w); n.xz = spun(n.xz, A.z); return; } }
}
`;

const smooth = v => v * v * (3 - 2 * v);

export class Doors {
  constructor() { this.houses = new Map(); this.list = []; this.open_ = new Set(); this.mine = new Set(); }
  // The houses tell which doors have come close and which are gone again. key: 'h' or 't' and the number of the house.
  come(key, at, list) { if (this.houses.has(key) || !list?.length) return; const l = list.map(d => ({ ...at, ...d, x: (d.a[0] + d.b[0]) / 2, y: d.y0, z: (d.a[1] + d.b[1]) / 2, open: 0, to: 0, v: 0, parts: leavesOf(d, WIDE) })); this.houses.set(key, l); this.grilles = this.list = null; }
  gone(key) { const l = this.houses.get(key); if (!l) return; for (const d of l) { this.open_.delete(d); this.mine.delete(d); d.open = d.v = d.to = d.visit = d.pending = 0; } this.houses.delete(key); this.grilles = this.list = null; }
  get all() { return this.list ??= [...this.houses.values()].flat(); }
  near(x, y, z, r = 2.5) { const out = []; for (const d of this.all) { const q = Math.hypot(d.x - x, d.z - z); if (q < r && Math.abs(d.y - y) < 1.6) out.push([q, d]); } return out.sort((a, b) => a[0] - b[0]).map(q => q[1]); }
  hit(o, v, far = 60) {
    let best = null, t = far; for (const d of this.all) { const k = v.x * d.n[0] + v.z * d.n[1]; if (k > -0.02) continue; const q = ((d.a[0] - o.x) * d.n[0] + (d.a[1] - o.z) * d.n[1]) / k; if (q < 0 || q >= t) continue; const y = o.y + v.y * q; if (y < d.y0 || y > d.y1) continue; const s = ((o.x + v.x * q - d.a[0]) * (d.b[0] - d.a[0]) + (o.z + v.z * q - d.a[1]) * (d.b[1] - d.a[1])) / d.w; if (s < 0 || s > d.w) continue; t = q; best = d; }
    return best && Object.assign(best, { t });
  }
  reserve(d, visitor) {
    if (this.open_.has(d)) return true;
    let n = d.parts.length, busy = n;
    for (const q of this.open_) {
      n += q.parts.length;
      if (q.v || q.to || !(q.visit || q.pending)) busy += q.parts.length;
    }
    if (busy > MOST) return false;
    // Scheduled traffic never takes the last slot from the visitor.
    if (visitor && n > MOST) for (const q of this.open_) {
      if (q.v || q.to || !(q.visit || q.pending)) continue;
      this.open_.delete(q);
      q.open = q.visit = q.pending = 0;
      n -= q.parts.length;
      if (n <= MOST) break;
    }
    if (n > MOST) return false;
    d.was = 0;
    this.open_.add(d);
    return true;
  }
  open(d, to = 1, now = false) {
    to = Math.max(0, Math.min(1, to));
    if (to && !this.reserve(d, true)) return false;
    d.to = to;
    if (now) d.v = to;
    else if (d.visit > d.v) d.v = Math.max(d.v, Math.min(d.visit, to));
    return true;
  }
  // Crossing times are seconds from now, not a timer. Seeking or
  // pausing a day leaves the same doors at the same angles.
  guest(x, y, z, start, end, flight = false) {
    const v = Math.min(1, 1 - start / OPENS, 1 + (end + 0.35) / SHUTS);
    if (!(v > 0 && end >= start && Number.isFinite(x + y + z + start + end))) return false;
    // A marked straight flight ends at one inward-opening front door.
    // It has no grille. Require the actual sill within packing tolerance.
    const targets = flight ? this.all : (this.grilles ??= this.all.filter(d => d.kind === 'home' && d.out && d.gate));
    let leaf;
    for (const d of targets) {
      if (Math.abs(y - d.y) > (flight ? 0.03 : 0.1)) continue;
      if (flight && (d.kind !== 'home' || d.out || d.gate || d.leaves !== 1)) continue;
      const dx = x - d.x - d.n[0] * 0.35, dz = z - d.z - d.n[1] * 0.35;
      if (dx * dx + dz * dz > (flight ? 0.03 : 0.08) ** 2) continue;
      if (leaf) return false; // indistinguishable sills
      leaf = d;
    }
    if (!leaf || !this.reserve(leaf, false)) return false;
    leaf.pending = Math.max(v, leaf.pending || 0);
    return true;
  }
  // Called after the residents move, including the first empty frame.
  // Rebuild the shader rows without advancing the visitor's clock.
  endGuests() {
    let changed = false;
    for (const d of this.open_) if (d.pending || d.visit) {
      const next = d.pending || 0;
      d.pending = 0;
      if (next === d.visit) continue;
      // The visitor may already have advanced this same leaf this frame.
      if (!this.streamed) d.was = d.open;
      if (d.to) d.v = Math.max(d.v, Math.min(d.to, d.visit || 0));
      d.visit = next;
      // A scrub can replace the whole set without another stream tick.
      if (!next && !d.v && !d.to) d.was = 0;
      changed = true;
    }
    this.streamed = false;
    if (changed) this.write(false);
    return changed;
  }
  gateDepth(d) {
    const { a } = d.gate ?? d;
    return (a[0] - d.x) * d.n[0] + (a[1] - d.z) * d.n[1];
  }
  // The visitor has approached along the axis of a doorway opening out. Keep
  // it open beyond the edge of its swing, including deep recesses.
  waitForGate(d, radius, may) {
    const { a, b, leaves } = d.gate ?? d;
    const stop = this.gateDepth(d) + Math.hypot(a[0] - b[0], a[1] - b[1]) / leaves + radius + 0.03;
    d.away = Math.max(2.6, stop + 0.65);
    if (may && !d.to && this.open(d)) this.mine.add(d);
    return stop;
  }
  pass(x, y, z, may = () => true) { for (const d of this.near(x, y, z, 1.7)) if (!this.mine.has(d) && !d.to && may(d) && this.open(d)) this.mine.add(d); for (const d of this.mine) if (Math.hypot(d.x - x, d.z - z) > (d.away ?? 2.6) || Math.abs(d.y - y) > 2.2) { this.open(d, 0); this.mine.delete(d); } }
  // Once a frame. dt: seconds; something huge brings every leaf to where it is going at once, for still pictures.
  update(dt) {
    this.streamed = true;
    if (!this.open_.size) { leaves.uLeaves.value = rows.use(0); return; }
    for (const d of this.open_) {
      d.was = smooth(Math.max(d.v, d.visit || 0));
      d.v = d.to > d.v ? Math.min(d.to, d.v + dt / OPENS) : Math.max(d.to, d.v - dt / SHUTS);
    }
    this.write(dt > 1);
  }
  write(still) {
    let k = 0;
    const U = rows.data;
    for (const d of this.open_) {
      d.open = smooth(Math.max(d.v, d.visit || 0));
      if (!d.open && !d.to && !d.was) { this.open_.delete(d); continue; }
      if (still) d.was = d.open;
      for (const p of d.parts) {
        U.set(p, k);
        U[k + 2] = p[2] * d.open;
        U[k + 3] = p[2] * d.was;
        k += 8;
      }
    }
    leaves.uLeaves.value = rows.use(k / 8);
  }
}
export const doors = new Doors();
