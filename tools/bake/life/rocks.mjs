// Rocks that a region has set into its ground: nobody stands inside one. The region's own builders run here with a collector in place of a mesh, so that the rocks lie exactly where the page draws them.
//   const rock = await rocks('B5')   → rock(x, z, y): would somebody whose feet are at height y stand in a rock, or closer than 0.3 m to it? null for a sheet without any
const FROM = { B5: [['lands-end/baths.js', 'default'], ['lands-end/cliff.js', 'cliff']] }, AIR = 0.3;

export async function rocks(sheet) {
  if (!FROM[sheet]) return null; const all = []; let now = null;
  const G = { use() { now = null; }, tri(...p) { if (!now) all.push(now = []); for (let i = 0; i < 9; i += 3) now.push([p[i], p[i + 1], p[i + 2]]); } };
  for (const [file, name] of FROM[sheet]) (await import(`../../../regions/${file}`))[name]({ geo: () => G, put() {} }, true);
  const list = all.map(p => { const of = k => p.map(q => q[k]), [x, y, z] = [0, 1, 2].map(of); return { p, x0: Math.min(...x) - AIR, x1: Math.max(...x) + AIR, z0: Math.min(...z) - AIR, z1: Math.max(...z) + AIR, y0: Math.min(...y), y1: Math.max(...y), cut: new Map() }; });
  // The outline of a rock between knee and head of somebody who stands at height y (in quarters of a metre), against the clock.
  const outline = (r, k) => { if (r.cut.has(k)) return r.cut.get(k); const P = r.p.filter(q => q[1] > k / 4 - 0.4 && q[1] < k / 4 + 2.2).map(q => [q[0], q[2]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = l => { const h = []; for (const q of l) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }, hull = P.length < 3 ? [] : [...half(P), ...half([...P].reverse())]; r.cut.set(k, hull); return hull; };
  return (x, z, y) => list.some(r => { if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1 || r.y1 < y + 0.25 || r.y0 > y + 1.9) return false; const h = outline(r, Math.round(y * 4)); if (h.length < 3) return false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) { const dx = h[i][0] - h[j][0], dz = h[i][1] - h[j][1]; if (dx * (z - h[j][1]) - dz * (x - h[j][0]) < -AIR * Math.hypot(dx, dz)) return false; } return true; });
}
