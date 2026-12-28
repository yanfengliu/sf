// A half-metre building mask misses the tips of some corners. After the
// lines are sealed, leave room there for the face of the curb. Move any
// shared endpoint once, including the ends of paths that meet it.
import { LINE, PLACE } from '../../../src/world/ground/facts.js';
import { Segments, clamp, dist, inPoly } from '../lib.mjs';
import { COUNTY } from './south.mjs';

export function clearance(homes) {
  const walls = new Segments(6);
  for (const { ring } of homes) walls.line(ring, true, ring);

  function push(x, z, gap) {
    const q = walls.near(x, z, 1.3);
    if (!q.tag) return;
    const inside = inPoly(q.tag, x, z);
    if (!inside && q.d >= gap) return;
    const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1];
    const t = clamp(((x - q.a[0]) * dx + (z - q.a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const u = x - q.a[0] - t * dx, v = z - q.a[1] - t * dz;
    if (q.d < 1e-6) {
      const l = Math.hypot(dx, dz) || 1;
      const sign = inPoly(q.tag, x + dz / l * 0.01, z - dx / l * 0.01) ? -1 : 1;
      return [sign * gap * dz / l, -sign * gap * dx / l];
    }
    const scale = (inside ? -gap : gap) / q.d - 1;
    return [u * scale, v * scale];
  }

  function curbs(lines, doors = [], street) {
    const shared = new Map(), ids = new Map();
    for (const l of lines) for (const p of l.p) if (p[1] >= COUNTY) {
      const id = Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100);
      ids.set(p, id);
      if (!shared.has(id)) shared.set(id, new Set());
      shared.get(id).add(p);
    }
    // Some service lanes run along the side of a recessed entrance.
    // The verge must pass outside the landing, even when the entry
    // faces along the lane. Leave the carriageway centreline alone.
    const verges = new Segments(6), sides = new Map();
    for (const l of lines) if (l.k === LINE.VERGE) verges.line(l.p, false, l);
    for (const d of doors) {
      if (d.kind !== 'door' || d.z < COUNTY || d.recess < 0.7) continue;
      const { a, b, tag } = verges.near(d.x, d.z, 0.65);
      if (!tag) continue;
      const l = dist(a, b);
      if (l < 0.01) continue;
      const nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l;
      const [u, v] = d.out, along = nx * u + nz * v;
      if (Math.abs(along) > 0.7) continue;
      const gap = (d.x - a[0]) * nx + (d.z - a[1]) * nz;
      const reach = gap + Math.max(0, along) * (d.recess + 0.35) + Math.abs(nx * v - nz * u) * (d.width / 2 + 0.23);
      if (reach <= 0 || reach > 1.65) continue;
      for (const p of tag.p) {
        const t = (p[0] - d.x) * nz - (p[1] - d.z) * nx;
        if (p !== a && p !== b && Math.abs(t) > d.recess + 1.1) continue;
        const id = ids.get(p);
        if (id !== undefined && (!sides.has(id) || sides.get(id).reach < reach)) sides.set(id, { nx, nz, reach });
      }
    }
    for (const [id, { nx, nz, reach }] of sides) for (const p of shared.get(id)) {
      p[0] += nx * reach; p[1] += nz * reach;
    }
    // One rounded corner on G11 cuts straight across a recessed doorway.
    // The aerial shows a continuous strip of concrete along the return.
    // Carry the gutter around the outside of a single shallow doorstep.
    const corner = doors.find(d => d.kind === 'door' && Math.hypot(d.x + 3398.71, d.z - 10849.76) < 0.15);
    if (corner) {
      const { x, z, recess, out: [u, v] } = corner;
      for (const points of shared.values()) {
        const [px, pz] = points.values().next().value;
        const run = (px - x) * u + (pz - z) * v, along = Math.abs((px - x) * v - (pz - z) * u);
        if (run < 0.15 || run > recess + 1.25 || along > 2.8) continue;
        const shift = Math.min(1, (2.8 - along) / 1.8) * Math.max(0, recess + 1.22 - run);
        for (const p of points) { p[0] += shift * u; p[1] += shift * v; }
      }
      // The last triangles behind a rounded curb can have no labelled
      // edge. Their centre must now fall on the walk as well.
      const { v: cells, W, x0, z0 } = street;
      const left = Math.floor(x - x0), top = Math.floor(z - z0);
      for (let j = top - 3; j <= top + 3; j++) for (let i = left - 3; i <= left + 3; i++) {
        if (i < 0 || j < 0 || i >= W || j * W + i >= cells.length) continue;
        const dx = x0 + i + 0.5 - x, dz = z0 + j + 0.5 - z;
        const t = dx * u + dz * v;
        if (t >= 0.2 && t <= 2.05 && Math.abs(dx * v - dz * u) < 2 && cells[j * W + i] === PLACE.ROAD) {
          cells[j * W + i] = PLACE.WALK;
        }
      }
      corner.pad = true;
    }
    let moved = 0, peak = 0;
    for (let pass = 0; pass < 5; pass++) {
      const change = new Map();
      const nudge = (p, u, v) => {
        const id = ids.get(p), move = change.get(id);
        if (!move || Math.hypot(u, v) > Math.hypot(...move)) change.set(id, [u, v]);
      };
      for (const { k, p } of lines) if (k === LINE.CURB) for (let j = 1; j < p.length; j++) {
        const a = p[j - 1], b = p[j];
        if (Math.min(a[1], b[1]) < COUNTY) continue;
        const n = Math.max(1, Math.ceil(dist(a, b) / 0.22));
        for (let i = 0; i <= n; i++) {
          const t = i / n, f = push(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), 0.16);
          if (!f || Math.hypot(...f) < 0.015) continue;
          // Shift the two ends in proportion to their weight here.
          const w = 1 / (t * t + (1 - t) ** 2);
          if (t < 1) nudge(a, f[0] * w * (1 - t), f[1] * w * (1 - t));
          if (t > 0) nudge(b, f[0] * w * t, f[1] * w * t);
        }
      }
      if (!change.size) break;
      for (const [id, [u, v]] of change) {
        const points = shared.get(id);
        if (!points) continue;
        moved++; peak = Math.max(peak, Math.hypot(u, v));
        for (const q of points) { q[0] += u; q[1] += v; }
      }
    }
    return { moved, verge: sides.size, peak: +peak.toFixed(2) };
  }
  return { push, curbs };
}
