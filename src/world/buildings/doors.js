// The street doors of a house, in world coordinates, out of the list its builder writes down (openings.js). No three.js: runs in the workers and in Node. How they open: swing.js.
// -> [{ no, kind, unit, a, b, n, w, y0, y1, hinge, leaves, out, gate }]    no: number in openings(record); a, b, n: the leaf in plan and the way out of the house; y0, y1: heights above the sea; hinge: 0 at a, 1 at b, with more than one leaf the outer ones hang at both ends; gate: the iron gate before it, { a, b, y0, y1, leaves }
export function doorsOf(r, list) {
  const c = Math.cos(r.a), s = Math.sin(r.a), P = ([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c], out = [];
  list.forEach((o, no) => { if (o.kind !== 'door' || !o.swing) return; const g = o.gate; out.push({ no, kind: o.door, ...(o.unit === undefined ? {} : { unit: o.unit }), a: P(o.a), b: P(o.b), n: [o.n[0] * c + o.n[1] * s, -o.n[0] * s + o.n[1] * c], w: o.w, y0: o.y0 + r.y, y1: o.y1 + r.y, hinge: o.hinge ?? 0, leaves: o.leaves ?? 1, out: o.out ?? 0, ...(o.pin ? { pin: o.pin } : {}), ...(g ? { gate: { a: P(g.a), b: P(g.b), y0: g.y0 + r.y, y1: g.y1 + r.y, leaves: g.leaves } } : {}) }); }); return out;
}
// What the shader needs of each leaf, eight numbers: the hinge in plan, the angle at which it stands wide open, 0, from the hinge to the free edge in plan, foot (10,000 more for every second leaf) and head (10,000 more if it opens outwards).
export function leavesOf(d, wide) {
  const part = (a, b, n, hinge, y0, y1, out) => Array.from({ length: n }, (_, i) => { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], left = n < 2 ? !hinge : i < n / 2, H = at((left ? i : i + 1) / n), E = at((left ? i + 1 : i) / n), t = [E[0] - H[0], E[1] - H[1]], k = (-t[1] * d.n[0] + t[0] * d.n[1] > 0) === !!out ? 1 : -1; return [H[0], H[1], wide * k, 0, t[0], t[1], y0 + (i & 1) * 1e4, y1 + (out ? 1e4 : 0)]; });
  const main = part(d.a, d.b, d.leaves, d.hinge, d.y0, d.y1, d.out);
  if (d.pin && main.length === 1 && !d.out) {
    // Rotate about the shaft, keeping the shader span of the closed leaf.
    const row = main[0], k = d.pin.along / Math.hypot(row[4], row[5]);
    row[0] += k * row[4] - d.pin.back * d.n[0];
    row[1] += k * row[5] - d.pin.back * d.n[1];
  }
  return [...main, ...(d.gate ? part(d.gate.a, d.gate.b, d.gate.leaves, d.hinge, d.gate.y0, d.gate.y1, 1) : [])];
}
