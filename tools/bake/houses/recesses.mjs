// Final pass over the ground at the doors of the first area, before packing
// (../streets.mjs). An edge can span the whole recess, with both its ends
// outside, even after the survey points inside it were put below the sill.
// Test the actual triangles. Keep their footprint, lower the ground inside a
// doorway, and let it meet the untouched surface just beyond the jambs.
const CELL = 6, cell = a => Math.floor(a / CELL), key = (i, j) => i * 65536 + j;
function index(doors) {
  const grid = new Map();
  for (const d of doors) {
    const r = d.w + d.depth + 1.6;
    for (let i = cell(d.x - r); i <= cell(d.x + r); i++) for (let j = cell(d.z - r); j <= cell(d.z + r); j++) {
      const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(d);
    }
  }
  return grid;
}
function nearby(grid, p, a, b, c, visit) {
  const x = p[3 * a], y = p[3 * b], z = p[3 * c], u = p[3 * a + 2], v = p[3 * b + 2], w = p[3 * c + 2];
  const i0 = cell(Math.min(x, y, z)), i1 = cell(Math.max(x, y, z)), j0 = cell(Math.min(u, v, w)), j1 = cell(Math.max(u, v, w));
  let seen;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const list = grid.get(key(i, j)); if (!list) continue;
    for (const d of list) {
      if (i0 !== i1 || j0 !== j1) { seen ??= new Set(); if (seen.has(d)) continue; seen.add(d); }
      visit(d);
    }
  }
}
const local = (d, p, i) => {
  const x = p[3 * i] - d.x, z = p[3 * i + 2] - d.z;
  return [z * d.nx - x * d.nz, x * d.nx + z * d.nz, p[3 * i + 1] - d.y];
};
// Clip the projected triangle to the width and depth of the opening. The
// maximum height of a plane on that polygon is attained at one of its corners.
function reaches(d, p, a, b, c, pad, high) {
  let poly = [local(d, p, a), local(d, p, b), local(d, p, c)];
  if (poly.every(q => q[2] < high) || poly.every(q => q[2] > 2.5)) return false;
  for (const [k, s, end] of [[0, -1, d.w + pad], [0, 1, d.w + pad], [1, -1, pad], [1, 1, d.depth + pad]]) {
    const keep = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i], B = poly[(i + 1) % poly.length], u = s * A[k] - end, v = s * B[k] - end;
      if (u <= 0) keep.push(A);
      if (u * v < 0) keep.push(A.map((x, j) => x + (B[j] - x) * u / (u - v)));
    }
    if (!keep.length) return false; poly = keep;
  }
  return poly.some(q => q[2] >= high);
}

// A split belongs to both triangles on an edge, even when their materials
// differ or they are on separate tiles. Key it at the precision of streets.bin.
const point = (p, i) => [Math.round(p[i * 3] * 256), Math.round(p[i * 3 + 1] * 1024), Math.round(p[i * 3 + 2] * 256)].join(',');
const edge = (a, b) => a < b ? a + '/' + b : b + '/' + a;
function refine(data, grid, cuts) {
  const P = Array.from(data.position.array), N = Array.from(data.normal.array), G = Array.from(data.aG.array), T = Array.from(data.aT.array), I = data.index.array;
  const keys = [], where = i => keys[i] ??= point(P, i), mid = new Map(), pieces = new Map();
  function middle(a, b) {
    const k = Math.min(a, b) * 65536 + Math.max(a, b);
    if (mid.has(k)) return mid.get(k);
    const i = P.length / 3; if (i >= 65535) throw new Error('Ground tile too large after fitting doorways');
    for (let j = 0; j < 3; j++) P.push((P[3 * a + j] + P[3 * b + j]) / 2);
    for (let j = 0; j < 4; j++) {
      N.push(Math.round((N[4 * a + j] + N[4 * b + j]) / 2)); G.push((G[4 * a + j] + G[4 * b + j]) / 2); T.push(T[4 * a + j]);
    }
    mid.set(k, i); return i;
  }
  const length = (a, b) => (P[3 * a] - P[3 * b]) ** 2 + (P[3 * a + 2] - P[3 * b + 2]) ** 2;
  function halve(a, b, c, list, out) {
    const ab = length(a, b), bc = length(b, c), ca = length(c, a);
    if (Math.max(ab, bc, ca) <= 0.34 ** 2 || !list.some(d => reaches(d, P, a, b, c, 0.42, -0.01))) { out.push(a, b, c); return; }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]; else if (ca > ab) [a, b, c] = [c, a, b];
    const i = middle(a, b); cuts.add(edge(where(a), where(b))); halve(a, i, c, list, out); halve(i, b, c, list, out);
  }
  for (let j = 0; j < I.length; j += 3) {
    const a = I[j], b = I[j + 1], c = I[j + 2], list = [];
    nearby(grid, P, a, b, c, d => list.push(d));
    if (list.length) { const q = []; halve(a, b, c, list, q); if (q.length > 3) pieces.set(j, q); }
  }
  return () => {
    const indices = [];
    function complete(a, b, c) {
      if (cuts.has(edge(where(a), where(b)))) { const i = middle(a, b); complete(a, i, c); complete(i, b, c); }
      else if (cuts.has(edge(where(b), where(c)))) complete(b, c, a);
      else if (cuts.has(edge(where(c), where(a)))) complete(c, a, b);
      else indices.push(a, b, c);
    }
    for (let j = 0; j < I.length; j += 3) {
      const q = pieces.get(j);
      if (q) for (let i = 0; i < q.length; i += 3) complete(q[i], q[i + 1], q[i + 2]);
      else complete(I[j], I[j + 1], I[j + 2]);
    }
    let moved = 0;
    const changed = new Uint8Array(P.length / 3);
    for (let i = 0; i < P.length / 3; i++) {
      const list = grid.get(key(cell(P[i * 3]), cell(P[i * 3 + 2]))); if (!list) continue;
      let drop = 0;
      for (const d of list) {
        const [u, v, h] = local(d, P, i);
        // The measured width is the leaf. The step behind the jambs can be
        // considerably wider, especially where the household has two doors.
        const t = Math.max(0, (Math.abs(u) - Math.max(d.w + 0.25, 0.95)) / 0.39, (-v - 0.17) / 0.3, (v - d.depth - 0.17) / 0.76);
        if (t < 1) drop = Math.max(drop, Math.min((h + 0.028) * 0.976, 1.25, 2.5 - h) * (1 - t * t * (3 - 2 * t)));
      }
      if (drop > 0) { P[3 * i + 1] -= drop; changed[i] = 1; moved++; }
    }
    // Two vertices on a steep bank can coincide after the cut and packing.
    // Keep the windings of the original triangles and shade the new slopes.
    if (moved || mid.size) {
      const Q = Int32Array.from(P, (x, j) => Math.round(Math.fround(x) * (j % 3 === 1 ? 1024 : 256))), sums = new Float64Array(P.length);
      let count = 0;
      for (let j = 0; j < indices.length; j += 3) {
        const a = 3 * indices[j], b = 3 * indices[j + 1], c = 3 * indices[j + 2];
        const x = Q[b] - Q[a], y = Q[b + 1] - Q[a + 1], z = Q[b + 2] - Q[a + 2], u = Q[c] - Q[a], v = Q[c + 1] - Q[a + 1], w = Q[c + 2] - Q[a + 2];
        const nx = y * w - z * v, ny = 4 * (z * u - x * w), nz = x * v - y * u;
        if (!nx && !ny && !nz && (Math.max(a, b, c) >= data.position.array.length || changed[a / 3] || changed[b / 3] || changed[c / 3])) continue;
        for (const i of [a, b, c]) { indices[count++] = i / 3; sums[i] += nx; sums[i + 1] += ny; sums[i + 2] += nz; }
      }
      indices.length = count;
      for (let i = 0; i < changed.length; i++) if (changed[i]) {
        const m = 3 * i, l = Math.hypot(sums[m], sums[m + 1], sums[m + 2]);
        if (l) for (let k = 0; k < 3; k++) N[i * 4 + k] = Math.round(sums[m + k] * 127 / l);
      }
    }
    if (moved || mid.size) for (const [k, array] of Object.entries({ position: P, normal: N, aG: G, aT: T, index: indices })) data[k].array = data[k].array.constructor.from(array);
    return { moved, added: (indices.length - I.length) / 3 };
  };
}

export function lowerRecesses(items, thresholds) {
  const doors = thresholds.filter(t => t.recess > 0.05).map(t => ({
    x: (t.a[0] + t.b[0]) / 2, z: (t.a[1] + t.b[1]) / 2, y: t.sill, nx: t.n[0], nz: t.n[1],
    w: Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]) / 2, depth: t.recess,
  })), grid = index(doors);
  for (const { data } of items) {
    const p = data.position.array, I = data.index.array, T = data.aT.array;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2], m = T[a * 4];
      // Upright retaining faces (8) have no area on the ground map but can
      // cross a recess. Include those and the kerbs (14). Skip the paint.
      if (m >= 9 && m !== 14) continue;
      nearby(grid, p, a, b, c, d => {
        if (!d.hit && reaches(d, p, a, b, c, -0.03, 0.043)) d.hit = true;
        // A bank immediately outside can block an otherwise clear door.
        if (!d.mouth && reaches({ ...d, w: 0.12, depth: d.depth + 0.42 }, p, a, b, c, -0.02, 0.049)) d.mouth = true;
      });
    }
  }
  const fixes = doors.filter(d => d.hit || d.mouth);
  for (const d of fixes) if (d.mouth) d.depth += 0.4;
  const boxes = index(fixes), cuts = new Set(), finish = [];
  for (const { data } of items) {
    const p = data.position.array;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < p.length; i += 3) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
    if (fixes.some(d => { const r = d.depth + d.w + 12; return x0 < d.x + r && x1 > d.x - r && z0 < d.z + r && z1 > d.z - r; })) finish.push(refine(data, boxes, cuts));
  }
  let moved = 0, added = 0;
  for (const run of finish) { const q = run(); moved += q.moved; added += q.added; }
  return { doors: fixes.length, moved, added };
}
