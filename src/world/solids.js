// Building outlines as obstacles for the camera and for anyone on foot. push() moves a point out of the way along the nearest wall.
export class Solids {
  constructor(records, cell = 16) {
    this.cell = cell; this.map = new Map(); this.list = []; this.town = null; this.asked = new Set();
    for (const r of records) {
      const c = Math.cos(r.a), s = Math.sin(r.a), p = r.ring.map(([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]), b = [1e9, 1e9, -1e9, -1e9]; for (const q of p) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }
      const o = { p, b, top: r.y + r.h, id: r.id }; this.list.push(o); for (let i = Math.floor((b[0] - 1) / cell); i <= Math.floor((b[2] + 1) / cell); i++) for (let k = Math.floor((b[1] - 1) / cell); k <= Math.floor((b[3] + 1) / cell); k++) { const q = i * 65536 + k; if (!this.map.has(q)) this.map.set(q, []); this.map.get(q).push(o); }
    } this.base = new Map(this.map); this.out = []; this.walls = [];
  }
  // Houses that are gone because something made by hand stands in their place, by a point inside each ([x, z]), and the walls of that: { p: [[x, z], …], top }.
  change(out, walls) {
    this.out = this.out.concat(out);
    for (const { p, top, town, base } of walls) {
      const b = [1e9, 1e9, -1e9, -1e9];
      for (const q of p) { b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); }
      const wall = { p, b, top };
      if (base != null) wall.base = base;
      if (town !== undefined) wall.town = town; // the retained wing of a building can still be selected
      this.walls.push(wall);
    }
    this.map = new Map(this.base); this.asked.clear();
  }
  // town: hands out the outlines of the rest of the city, a square at a time, the first time anyone comes near.
  near(x, z) { const i = Math.floor(x / this.cell), k = Math.floor(z / this.cell), q = i * 65536 + k; if (this.town && !this.asked.has(q)) { this.asked.add(q); const c = this.cell, x0 = i * c, z0 = k * c, o = this.town.outlines(x0, z0, c).filter(o => !this.out.some(([a, b]) => a > o.b[0] && a < o.b[2] && b > o.b[1] && b < o.b[3] && inPoly(o.p, a, b))).concat(this.walls.filter(o => o.b[0] < x0 + c + 1 && o.b[2] > x0 - 1 && o.b[1] < z0 + c + 1 && o.b[3] > z0 - 1)); if (o.length) this.map.set(q, (this.map.get(q) || []).concat(o)); } return this.map.get(q) || []; }
  inside(x, z) { return this.near(x, z).find(o => inPoly(o.p, x, z)); }
  // p: { x, y, z } moved in place, r: clearance. Deep inside a building the way out is gradual. Returns the wall normal when touching.
  push(p, r, dt = 1 / 60) {
    let hit = null; for (let n = 0; n < 3; n++) { let moved = false; for (const o of this.near(p.x, p.z)) {
      if (p.y > o.top + 0.7 || (o.base != null && p.y < o.base) || p.x < o.b[0] - r || p.x > o.b[2] + r || p.z < o.b[1] - r || p.z > o.b[3] + r) continue; const inn = inPoly(o.p, p.x, p.z); let bd = 1e9, bx = 0, bz = 0;
      for (let i = 0; i < o.p.length; i++) { const a = o.p[i], b = o.p[(i + 1) % o.p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / l)), x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; bx = x; bz = z; } }
      if (!inn && bd >= r) continue; if (inn && o.top + 0.7 - p.y < bd) { p.y = Math.min(o.top + 0.7, p.y + 14 * dt); moved = false; continue; }
      let nx = p.x - bx, nz = p.z - bz; const l = Math.hypot(nx, nz) || 1e-6, k = inn ? -1 : 1; nx = nx / l * k; nz = nz / l * k; const need = inn ? bd + r : r - bd, go = inn && bd > 0.8 ? Math.min(need, 14 * dt) : need; p.x += nx * go; p.z += nz * go; hit = [nx, nz]; moved = go > 1e-4;
    } if (!moved) break; } return hit;
  }
}
const inPoly = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
