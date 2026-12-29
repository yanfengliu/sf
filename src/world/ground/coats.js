// The yard outlines are in paint order. Remove hidden paint before it
// reaches the ground mesh. Testing only a corner misses crossings,
// and stacking whole polygons can put two colours at one depth.
import earcut from 'earcut';

const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const apart = (a, b) => a.x1 <= b.x0 || a.z1 <= b.z0 || b.x1 <= a.x0 || b.z1 <= a.z0;

// A convex outline can go straight to Lay.over. Otherwise use the
// same triangulation for the area being drawn and for its cutouts.
function pieces({ rings }) {
  const r = rings[0].filter((p, i, a) => {
    const q = a[(i + 1) % a.length];
    return p[0] !== q[0] || p[1] !== q[1];
  });
  if (rings.length === 1 && r.length <= 8) {
    let left = false, right = false;
    for (let i = 0; i < r.length; i++) {
      const s = side(r[i], r[(i + 1) % r.length], r[(i + 2) % r.length]);
      if (s > 0) left = true;
      if (s < 0) right = true;
    }
    if (!right || !left) return right ? [r.slice().reverse()] : left ? [r] : [];
  }
  const pts = [], holes = [];
  for (const ring of rings) {
    if (pts.length) holes.push(pts.length);
    pts.push(...ring);
  }
  const indices = earcut(pts.flat(), holes), out = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = pts[indices[i]], b = pts[indices[i + 1]], c = pts[indices[i + 2]];
    out.push(side(a, b, c) > 0 ? [a, b, c] : [a, c, b]);
  }
  return out;
}

// Clip two convex pieces. Keep the outside of each edge, and pass
// only the remaining inside to the next edge. Share intersections.
export function subtract(p, cut, keep) {
  for (let i = 0; i < cut.length; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length];
    if (p.every(q => side(a, b, q) <= 0)) { keep.push(p); return; }
  }
  const start = keep.length;
  let part = p;
  for (let i = 0; i < cut.length; i++) {
    const a = cut[i], b = cut[(i + 1) % cut.length];
    if (part.every(q => side(a, b, q) >= 0)) continue;
    const outside = [], inside = [];
    let q = part.at(-1), d = side(a, b, q);
    for (const r of part) {
      const e = side(a, b, r);
      if (d * e < 0) {
        const t = d / (d - e), u = [q[0] + t * (r[0] - q[0]), q[1] + t * (r[1] - q[1])];
        outside.push(u);
        inside.push(u);
      }
      if (e <= 0) outside.push(r);
      if (e >= 0) inside.push(r);
      q = r;
      d = e;
    }
    if (inside.length < 3) { keep.length = start; keep.push(p); return; }
    if (outside.length >= 3) keep.push(outside);
    part = inside;
  }
  return part;
}

export function visibleCoats(coats, draw) {
  // Order the candidate boxes once. Some sheets have over a thousand
  // short paths to front doors. Most have no neighbour in reach.
  const byX = coats.map((_, i) => i).sort((a, b) => coats[a].x0 - coats[b].x0);
  const cuts = new Array(coats.length);
  for (let i = 0; i < byX.length; i++) {
    const a = byX[i];
    for (let j = i + 1; j < byX.length; j++) {
      const b = byX[j];
      if (coats[b].x0 >= coats[a].x1) break;
      if (apart(coats[a], coats[b])) continue;
      // Painted infields take precedence over garden paths.
      const over = !!coats[a].field === !!coats[b].field ? a > b : !!coats[a].field;
      (cuts[over ? b : a] ??= []).push(over ? a : b);
    }
  }
  const mesh = coats.map(pieces);
  for (let i = 0; i < mesh.length; i++) {
    let parts = mesh[i];
    if (cuts[i]) for (const j of cuts[i]) {
      if (!parts.length) break;
      for (const cut of mesh[j]) {
        const keep = [];
        for (const p of parts) subtract(p, cut, keep);
        parts = keep;
      }
    }
    for (const p of parts) draw(p, coats[i]);
  }
}
