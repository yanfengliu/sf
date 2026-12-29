// Conservative rejection by a solid rectangular part of a room wall.
// In horizontal coordinates (along the wall, distance behind the eye),
// the four sides of its shadow are planes through the eye. A sphere must
// fit past the wall itself and strictly inside all four side planes.
export class WallMask {
  constructor() {
    this.rows = new Float64Array(8 * 12);
    this.n = 0;
    this.cover = Infinity;
  }

  set(cam, walls) {
    this.n = 0;
    this.cover = Infinity;
    if (!walls || !cam.isPerspectiveCamera || cam.view?.enabled) return null;
    const P = cam.projectionMatrix.elements, M = cam.matrixWorld.elements;
    // Enlarge the bundle of view rays to include subpixel jitter.
    const w = (1.02 + Math.abs(P[8])) / P[0], h = (1.02 + Math.abs(P[9])) / P[5];
    const margin = cam.near * Math.hypot(1, w, h) + .02;
    const x = this.x = M[12], y = this.y = M[13], z = this.z = M[14];
    const row = this.rows;
    for (let i = 0; i + 7 < walls.length && this.n < row.length; i += 8) {
      const vx = walls[i + 2] - walls[i], vz = walls[i + 3] - walls[i + 1];
      const length = Math.hypot(vx, vz);
      if (length < .5) continue;
      const tx = vx / length, tz = vz / length;
      const dx = x - walls[i], dz = z - walls[i + 1];
      const D = -tz * dx + tx * dz;
      // The wall could be clipped by the near plane or seen from behind.
      if (!(D > margin) || tx * walls[i + 7] - tz * walls[i + 6] < .999) continue;
      const a = tx * dx + tz * dz, b = length - a;
      const c = y - walls[i + 4], d = walls[i + 5] - y;
      if (!(c + d > 0)) continue;
      let full = true, away = false;
      for (let j = 0; j < 4; j++) {
        const side = j === 0 ? a : j === 1 ? b : j === 2 ? c : d;
        const along = j === 0 ? D : j === 1 ? -D : 0;
        const X = tz * side + tx * along, Y = j === 2 ? D : j === 3 ? -D : 0;
        const Z = -tx * side + tz * along;
        const centre = -(M[8] * X + M[9] * Y + M[10] * Z);
        const reach = w * Math.abs(M[0] * X + M[1] * Y + M[2] * Z) +
          h * Math.abs(M[4] * X + M[5] * Y + M[6] * Z);
        if (centre < -reach - .001) { away = true; break; }
        if (centre <= reach + .001) full = false;
      }
      if (away) continue;
      if (full) this.cover = Math.min(this.cover,
        Math.sqrt(D * D + Math.max(a * a, b * b) + Math.max(c * c, d * d)));
      const k = this.n;
      row[k] = tx; row[k + 1] = tz; row[k + 2] = D;
      row[k + 3] = a; row[k + 4] = b; row[k + 5] = c; row[k + 6] = d;
      row[k + 7] = Math.hypot(D, a); row[k + 8] = Math.hypot(D, b);
      row[k + 9] = Math.hypot(D, c); row[k + 10] = Math.hypot(D, d);
      this.n += 12;
    }
    return this.n ? this : null;
  }

  hides(x, y, z, radius) {
    const dx = x - this.x, dy = y - this.y, dz = z - this.z;
    const r = radius + .08, far = this.cover + r;
    if (dx * dx + dy * dy + dz * dz > far * far) return true;
    const o = this.rows;
    for (let i = 0; i < this.n; i += 12) {
      const tx = o[i], tz = o[i + 1], D = o[i + 2];
      const depth = tz * dx - tx * dz;
      if (depth <= D + r) continue;
      const u = D * (tx * dx + tz * dz);
      if (depth * o[i + 3] + u > r * o[i + 7] &&
          depth * o[i + 4] - u > r * o[i + 8] &&
          depth * o[i + 5] + D * dy > r * o[i + 9] &&
          depth * o[i + 6] - D * dy > r * o[i + 10]) return true;
    }
    return false;
  }
}
