// The same fixed runs serve the camera and the shadows. Cache a superset in
// file order, so the draws sharing a distance still keep their original order.
export class NearRuns {
  constructor(runs, far = 0) { this.runs = runs; this.far = far; this.near = []; }
  around({ x, y, z }, scale = 1, shadow = false) {
    // Narrow the search again after a long zoom. Shadow passes can share the wider list.
    if (scale <= this.scale && (shadow || scale * 2 >= this.scale) && Math.abs(x - this.x) <= 32 && Math.abs(y - this.y) <= 32 && Math.abs(z - this.z) <= 32) return this.near;
    this.x = x; this.y = y; this.z = z;
    const reach = this.scale = scale * 1.125; // a little farther, for the next few steps of a zoom
    const out = this.near; out.length = 0;
    for (const r of this.runs) {
      // A move of 32 m on each axis is less than 56 m in all. Keep 64 m of margin.
      const limit = (this.far || r.far) * reach + r.r + 64;
      const dx = x - r.x, dy = y - r.y, dz = z - r.z;
      if (dx * dx + dy * dy + dz * dz <= limit * limit) out.push(r);
    }
    return out;
  }
}
