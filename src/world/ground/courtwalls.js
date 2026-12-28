// The same panels the graphics card draws. Keep only sports enclosures
// and nets. The ordinary parcel fences are at most 2.4 m high.
import { DEEP } from './fences.js';
import { FENCE, FINE, TURN } from './yards.js';
const R = .39, SIZE = 8;

export function barriers({ list, cells }, [x, z], limit) {
  let data;
  for (const c of cells) {
    if (c.at + c.n > limit) continue;
    for (let i = c.at + c.n - c.airy; i < c.at + c.n; i++) {
      const a = list[i * 4], b = list[i * 4 + 1], h = list[i * 4 + 2], k = list[i * 4 + 3] & 15;
      const high = (b >>> 24) / 50;
      if (k !== FENCE.NET && !(k === FENCE.MESH && high >= 2.7)) continue;
      const t = (b & 65535) / TURN;
      (data ??= []).push(x + (a & 65535) / FINE, z + (a >>> 16) / FINE,
        Math.cos(t), Math.sin(t), (b >>> 16 & 255) / 50,
        (h & 65535) / 100 - DEEP, ((h >>> 16) - (h & 65535)) / 100, high);
    }
  }
  return data && new Float32Array(data);
}

// Sweep a disc along the whole displacement, including a fast pan or a
// missed frame. Slide along the wire and around each end of a gate.
export function guard(data, from, p, feet) {
  let x = from.x, z = from.z, hit;
  for (let turn = 0; turn < 3; turn++) {
    const dx = p.x - x, dz = p.z - z, d2 = dx * dx + dz * dz;
    if (d2 < 1e-14) break;
    const pad = R + Math.sqrt(d2) + 4;
    let time = 1, nx, nz;
    for (let j = 0; j < data.length; j += SIZE) {
      const a = x - data[j], b = z - data[j + 1];
      if (Math.abs(a) > pad || Math.abs(b) > pad) continue;
      const tx = data[j + 2], tz = data[j + 3], L = data[j + 4];
      const u = a * tx + b * tz, v = b * tx - a * tz;
      const du = dx * tx + dz * tz, dv = dz * tx - dx * tz;
      // First crossing of either face, or a round cap outside that face.
      const side = v >= 0 ? 1 : -1;
      let t = dv * side < -1e-9 ? Math.max(0, (side * R - v) / dv) : Infinity;
      let s = u + du * t, X = -tz * side, Z = tx * side;
      if (!(s >= 0 && s <= L)) {
        // Even when starting beside the face, a diagonal move may
        // reach a rounded end first. Check where it enters the strip.
        const entry = t === Infinity ? u : s;
        const end = entry < 0 ? 0 : entry > L ? L : -1;
        if (end < 0) continue;
        const U = u - end, f = U * du + v * dv;
        if (f >= -1e-10) continue;
        const disc = f * f - d2 * (U * U + v * v - R * R);
        if (disc < 0) continue;
        t = Math.max(0, (-f - Math.sqrt(disc)) / d2);
        const A = U + t * du, B = v + t * dv;
        if (end === 0 ? A > 0 : A < 0) continue;
        const length = Math.hypot(A, B);
        if (length < 1e-8) continue;
        s = end;
        X = (A * tx - B * tz) / length; Z = (A * tz + B * tx) / length;
      }
      if (t >= time) continue;
      const low = data[j + 5] + data[j + 6] * s / L;
      if (feet + 1.65 < low || feet + .18 > low + data[j + 7]) continue;
      time = t; nx = X; nz = Z;
    }
    if (time >= 1) break;
    x += dx * time; z += dz * time;
    const into = (dx * nx + dz * nz) * (1 - time);
    p.x -= nx * into; p.z -= nz * into;
    hit = [nx, nz];
    if (turn === 2) { p.x = x; p.z = z; }
  }
  return hit;
}
