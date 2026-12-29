// Doors that turn. Every corner of a leaf carries the mark of its leaf (markOf in cell.js), and the vertex shader turns marked corners about the hinge as long as the leaf does not stand the way it was drawn.
// Street doors belong to the houses (../buildings/swing.js): their inner side and the glass in them follow. Doors inside are turned here, for whoever walks through the house (enter.js) or lives in it.
// An open door lets light through: its line in the table of lights (light.js) grows with the gap.
import { UniformRows } from '../../engine/rows.js';

const MOST = 32, OPENS = 0.62, SHUTS = 1.0, WIDE = 1.567; // leaves that can stand turned at a time; seconds; the angle of a door that is wide open
const rows = new UniformRows(MOST, 12);
export const hinges = { uHung: rows.uniform, uHungs: { value: 0 } };
// uHung, three for each leaf: its hinge in plan, how far it is turned now and one frame ago | from the hinge to its free edge in plan, as drawn, foot and head | its mark and a flag for a folding panel. p, was: a corner now and one frame ago, as drawn; n: its normal. hungBy: how far the free edge has moved, in widths of the leaf.
export const HUNG = /* glsl */`uniform highp vec4 uHung[${MOST * 3}]; uniform int uHungs; vec2 hungBy = vec2(0.0);
vec2 about(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
void hung(int mark, inout vec3 p, inout vec3 was, inout vec3 n) {
  for (int i = 0; i < uHungs; i++) { if (int(uHung[3 * i + 2].x + 0.5) != mark) continue; vec4 A = uHung[3 * i], B = uHung[3 * i + 1]; vec2 d = p.xz - A.xy; float w = length(B.xy), s = dot(d, B.xy) / w, e = (d.x * B.y - d.y * B.x) / w;
    if (s > -0.2 && s < w + 0.2 && abs(e) < 0.4 && p.y > B.z - 0.3 && p.y < B.w + 0.3) {
      if (uHung[3 * i + 2].y > 0.5 && s > 0.5 * w) {
        // The outer half turns about the jamb. The return half turns
        // back about its centre hinge. Its free end stays in the track.
        vec2 v = vec2(-B.y, B.x);
        p.xz = A.xy + about(d, -A.z) + v * sin(A.z);
        was.xz = A.xy + about(d, -A.w) + v * sin(A.w);
        n.xz = about(n.xz, -A.z);
        hungBy = B.xy * ((cos(A.z) - 1.0) / w);
        return;
      }
      p.xz = A.xy + about(d, A.z); was.xz = A.xy + about(d, A.w); n.xz = about(n.xz, A.z); hungBy = (about(B.xy, A.z) - B.xy) / w; return; } }
}
`;
const smooth = v => v * v * (3 - 2 * v);

export class Hinges {
  // it: the Interiors. street: the street doors of the houses, or null as long as they cannot turn.
  constructor(it, street = null) { this.it = it; this.street = street; this.moved = new Map(); }
  // The leaves of door `id` of house h as the rooms that are there have drawn them, each once.
  leaves(h, id) { const out = []; for (const r of h.rooms?.values() ?? []) if (r.slot >= 0) for (const q of r.hung ?? []) if (q.door === id && !out.some(o => o.mark === q.mark)) out.push(q); return out; }
  // Lets the leaf of an inner door go to 0 (as it was drawn) … 1 (wide open). false: no such leaf, or too many are turned.
  turn(i, id, to = 1, now = false) {
    const key = i + ':' + id; let d = this.moved.get(key); if (!d) { if (!to) return true; const h = this.it.houses.get(i), list = h ? this.leaves(h, id) : []; if (!list.length) return false;
      let leaves = list.length;
      for (const q of this.moved.values()) leaves += q.list.length;
      if (leaves > MOST - 8) return false;
      this.moved.set(key, d = { i, id, v: 0, to: 0, list, turned: list.map(() => 0) }); } d.to = to; if (now) d.v = to; return true;
  }
  // 0 shut … 1 wide open. A door that was drawn open counts as open.
  open(i, id) { const d = this.moved.get(i + ':' + id), h = this.it.houses.get(i); const q = d?.list[0] ?? (h && this.leaves(h, id)[0]); if (!q) return 1; return Math.min(1, (q.rest + (Math.max(WIDE, q.rest) - q.rest) * (d ? smooth(d.v) : 0)) / WIDE); }
  // Street door `id` of house i, as the houses know it. undefined: it cannot open.
  front(i, id) { const no = this.it.houses.get(i)?.street?.get(id); return no === undefined ? undefined : this.street?.houses.get(this.it.stock.key(i))?.find(d => d.no === no); }
  // How much light an opening lets through now: the door's own share as drawn, up to all of it.
  light(h, id, k, street) { for (const r of h.rooms.values()) if (r.slot >= 0) for (const w of r.ways ?? []) if (w.door === id && w.street === street) this.it.light.share(r.slot, w.light, w.rest + (Math.max(0.93, w.rest) - w.rest) * k); }
  // The day can move after the player. Refresh the inner faces of street
  // doors without running indoor turns twice or losing their old angles.
  syncStreet() { if (this.street) this.update(0, true); }
  // Once a frame. dt: seconds; something huge brings every leaf to where it is going at once.
  update(dt, streetOnly = false) {
    const U = rows.data;
    // Park the existing indoor rows at the end while the street row count changes.
    const tail = streetOnly ? this.indoor ?? 0 : 0;
    const limit = U.length - tail;
    if (tail) U.copyWithin(limit, hinges.uHungs.value * 12 - tail);
    let k = 0; const put = (x, z, a, b, vx, vz, y0, y1, mark, fold = false) => { if (k < limit) { U[k] = x; U[k + 1] = z; U[k + 2] = a; U[k + 3] = b; U[k + 4] = vx; U[k + 5] = vz; U[k + 6] = y0; U[k + 7] = y1; U[k + 8] = mark; U[k + 9] = fold ? 1 : 0; k += 12; } };
    // the inner side of street doors: about the same hinge and by the same angle as the leaf outside
    if (this.street) for (const d of this.street.open_) {
      const h = this.it.houses.get(this.it.stock.of(d));
      if (!h?.rooms) continue;
      const id = h.doors?.get(d.no);
      if (id === undefined) continue;
      for (const q of this.leaves(h, id)) {
        // Street shader data stores an outward-turn flag in the head
        // height. Use the real height and skip the separate grille.
        let p = null, near = 9;
        for (let j = 0; j < d.leaves; j++) {
          const o = d.parts[j];
          const e = Math.hypot(o[0] - q.x, o[1] - q.z) + Math.abs(d.y1 - q.y1) * 0.05;
          if (e < near) { near = e; p = o; }
        }
        if (!p) continue;
        const a = p[2] * d.open, was = streetOnly ? p[2] * (d.was ?? d.open) : d.inner?.[q.mark] ?? a;
        put(p[0], p[1], a, dt > 1 ? a : was, p[4], p[5], q.y0, q.y1, q.mark);
        (d.inner ??= {})[q.mark] = a;
      }
      this.light(h, id, d.open, true);
    }
    if (this.street) for (const d of this.lit ?? []) if (!this.street.open_.has(d)) { const h = this.it.houses.get(this.it.stock.of(d)), id = h?.doors?.get(d.no); if (h?.rooms && id !== undefined) this.light(h, id, 0, true); d.inner = undefined; } this.lit = this.street ? [...this.street.open_] : null;
    if (streetOnly) {
      if (tail) U.copyWithin(k, limit);
      hinges.uHungs.value = rows.use((k + tail) / 12);
      return;
    }
    const firstIndoor = k;
    for (const [key, d] of this.moved) {
      const h = this.it.houses.get(d.i); if (!h?.rooms) { this.moved.delete(key); continue; } d.v = d.to > d.v ? Math.min(d.to, d.v + dt / OPENS) : Math.max(d.to, d.v - dt / SHUTS); const s = smooth(d.v); this.light(h, d.id, s, false);
      d.list.forEach((q, j) => { const a = (Math.max(WIDE, q.rest) - q.rest) * s * q.sense; put(q.x, q.z, a, dt > 1 ? a : d.turned[j], q.vx, q.vz, q.y0, q.y1, q.mark, q.fold); d.turned[j] = a; }); if (!d.v && !d.to && !d.turned.some(Boolean)) this.moved.delete(key);
    }
    this.indoor = k - firstIndoor;
    hinges.uHungs.value = rows.use(k / 12);
  }
}
