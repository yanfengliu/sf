// Unfolds public/world/bay.bin: the hills around the bay and the houses on them (written by tools/bake/bay.mjs). Runs in a loading worker.
// Ground: one square of 65 km, halved again and again into right triangles. The file says for every triangle whether it is halved once more, and how far the new middle point lies off the line between its neighbours.
import earcut from 'earcut';
export const GROUND = { N: 8192, S: 8, O: -32768, TILE: 512, LIFT: 0.1 }, HOUSE = { CELL: 640, STEP: 0.1 };
const hash = i => { let h = Math.imul(i + 1, 0x9E3779B1) >>> 0; h = Math.imul(h ^ h >>> 15, 0x85EBCA6B) >>> 0; return (h ^ h >>> 13) >>> 0; };

// The walk through all triangles, the same for writing and reading. visit(ax, ay, bx, by, cx, cy) returns 2 to halve, 1 to keep, 0 to leave out (city, open water).
export function walk(visit) {
  const { N } = GROUND, split = (ax, ay, bx, by, cx, cy) => { if (visit(ax, ay, bx, by, cx, cy) !== 2) return; const mx = (ax + bx) >> 1, my = (ay + by) >> 1; split(cx, cy, ax, ay, mx, my); split(bx, by, cx, cy, mx, my); }; split(0, 0, N, N, N, 0); split(N, N, 0, 0, 0, N);
}
export function ground(item) {
  const { N, S, O, TILE, LIFT } = GROUND, W = N + 1, says = item.data.says.array, off = item.data.off.array, slope = item.data.slope.array, [ci0, cj0, ci1, cj1] = item.city.map(v => (v - O) / S);
  const pos = new Int16Array((item.points + 60000) * 4), nrm = new Int8Array(pos.length);
  let q = 0, o = 0, nv = 0, ns = 0;
  // Each height in the file belongs to one point of the sparse grid. Keep its
  // height and its vertex together. Zero means empty in both keys and vertices.
  const bits = Math.ceil(Math.log2(1.5 * Math.max(4, off.length))), size = 2 ** bits;
  const keys = new Uint32Array(size), ht = new Int32Array(size), at = new Uint32Array(size), below = new Map();
  const slot = k => {
    let j = Math.imul(k, 0x9E3779B1) >>> (32 - bits);
    while (keys[j] && keys[j] !== k + 1) j = (j + 1) & (size - 1);
    return j;
  };
  const enter = (k, j, base) => {
    if (o >= off.length) throw new Error('bay: missing a ground height');
    keys[j] = k + 1;
    ht[j] = base + off[o++];
  };
  for (const k of [0, N * W + N, N, N * W]) enter(k, slot(k), 0);
  const vertex = (i, j, dy = 0) => {
    const u = slot(j * W + i), old = dy ? below.get(u) : at[u];
    if (old) return old - 1;
    const v = nv++, p = v * 4;
    if (dy) below.set(u, v + 1); else at[u] = v + 1;
    pos[p] = i; pos[p + 1] = Math.round((ht[u] * LIFT + dy) * 20); pos[p + 2] = j;
    if (dy) {
      const a = (at[u] - 1) * 4;
      nrm[p] = nrm[a]; nrm[p + 1] = nrm[a + 1]; nrm[p + 2] = nrm[a + 2];
    } else {
      const x = slope[ns * 2] / 63, z = slope[ns * 2 + 1] / 63; ns++;
      nrm[p] = x * 127; nrm[p + 1] = Math.sqrt(Math.max(0, 1 - x * x - z * z)) * 127; nrm[p + 2] = z * 127;
    }
    return v;
  };
  // The two binary trees have at most says.length / 2 + 1 leaves. Each
  // two-cell stretch of the city boundary adds four triangles on either side.
  const room = 1 + says.length / 2 + 8 * (Math.ceil((ci1 - ci0) / 2) + Math.ceil((cj1 - cj0) / 2));
  const raw = new Uint32Array(room * 3), tile = new Uint8Array(room), lengths = new Uint32Array(256);
  let n = 0;
  const add = (a, b, c, i, j) => {
    const k = Math.min(15, i / TILE | 0) + 16 * Math.min(15, j / TILE | 0);
    lengths[k] += 3; tile[n] = k;
    raw[3 * n] = a; raw[3 * n + 1] = b; raw[3 * n + 2] = c; n++;
  };
  walk((ax, ay, bx, by, cx, cy) => {
    const s = says[q++];
    if (s === 2) {
      const m = ((ay + by) >> 1) * W + ((ax + bx) >> 1), j = slot(m);
      if (!keys[j]) enter(m, j, (ht[slot(ay * W + ax)] + ht[slot(by * W + bx)]) >> 1);
    } else if (s === 1) {
      const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), A = vertex(ax, ay), B = vertex(bx, by), C = vertex(cx, cy), gx = (ax + bx + cx) / 3, gy = (ay + by + cy) / 3;
      if (cross > 0) add(A, C, B, gx, gy); else add(A, B, C, gx, gy);
    }
    return s;
  });
  // A lip that dives under the city's edge closes any crack between the two terrains.
  const lip = (p, q, dx, dz) => {
    if (!at[slot(p[1] * W + p[0])] || !at[slot(q[1] * W + q[0])]) return;
    const deep = s => {
      const e = vertex(s[0], s[1], -9), v = nv++;
      pos.copyWithin(v * 4, e * 4, e * 4 + 4); nrm.copyWithin(v * 4, e * 4, e * 4 + 4);
      pos[v * 4] = s[0] + dx; pos[v * 4 + 2] = s[1] + dz;
      return v;
    };
    const a = vertex(...p), b = vertex(...q), c = deep(p), d = deep(q);
    add(a, b, c, ...p); add(b, d, c, ...p); add(a, c, b, ...p); add(b, c, d, ...p);
  };
  for (let k = ci0; k < ci1; k += 2) { lip([k, cj0], [k + 2, cj0], 0, 4); lip([k, cj1], [k + 2, cj1], 0, -4); }
  for (let k = cj0; k < cj1; k += 2) { lip([ci0, k], [ci0, k + 2], 4, 0); lip([ci1, k], [ci1, k + 2], -4, 0); }
  // Write the tiles in map order, with triangles in their original order in each.
  const count = lengths.filter(v => v), start = new Uint32Array(count.length), ball = new Float32Array(count.length * 4), index = new Uint32Array(3 * n), next = new Uint32Array(lengths.length);
  for (let i = 0, k = 0, f = 0; i < lengths.length; i++) if (lengths[i]) { start[k++] = next[i] = f; f += lengths[i]; }
  for (let i = 0; i < n; i++) {
    const k = tile[i], f = next[k]; next[k] += 3;
    index[f] = raw[i * 3]; index[f + 1] = raw[i * 3 + 1]; index[f + 2] = raw[i * 3 + 2];
  }
  start.forEach((a, k) => {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let j = a; j < a + count[k]; j++) {
      const v = index[j] * 4, x = pos[v], y = pos[v + 1], z = pos[v + 2];
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    x0 = O + x0 * S; x1 = O + x1 * S; y0 /= 20; y1 /= 20; z0 = O + z0 * S; z1 = O + z1 * S;
    ball.set([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2], k * 4);
  });
  return { pos: pos.slice(0, nv * 4), nrm: nrm.slice(0, nv * 4), index, start, count, ball };
}

// Houses: an outline, two heights and the kind of roof (0 flat, 1 gable, 2 hipped). Walls and roofs are put up here.
export const guess = (P, i, k) => i === 0 ? 0 : i < 3 ? P[(i - 1) * 2 + k] : P[(i - 3) * 2 + k] + P[(i - 1) * 2 + k] - P[(i - 2) * 2 + k]; // the fourth corner of a rectangle is known from the other three
export function tightest(ring) { let box = null; const n = ring.length; for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 2) continue; const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const s of ring) { const u = s[0] * ux + s[1] * uz, v = -s[0] * uz + s[1] * ux; a = Math.min(a, u); b = Math.max(b, u); d = Math.min(d, v); e = Math.max(e, v); } const m = (b - a) * (e - d); if (!box || m < box.m) box = { m, ux, uz, a, b, d, e }; } return box; }
export function houses(item) {
  const { CELL: C, STEP } = HOUSE, { at, high, form, p } = Object.fromEntries(Object.entries(item.data).map(([k, d]) => [k, d.array])), n = item.n, cells = new Map(); let o = 0, nv = 0, ni = 0; const list = [];
  for (let h = 0; h < n; h++) { const m = form[h * 2], R = new Int32Array(m * 2); for (let i = 0; i < m; i++) for (let k = 0; k < 2; k++) R[i * 2 + k] = guess(R, i, k) + p[(o + i) * 2 + k]; o += m; const cx = at[h * 2] * STEP, cz = at[h * 2 + 1] * STEP, ring = []; for (let i = 0; i < m; i++) ring.push([cx + R[i * 2] * STEP, cz + R[i * 2 + 1] * STEP]); const pitched = form[h * 2 + 1], tri = pitched ? null : earcut(ring.flat()); nv += m * 2 + 2 + (pitched ? 6 : m); ni += m * 6 + (pitched ? 18 : tri.length); const key = Math.floor(cz / C) * 256 + Math.floor(cx / C); (cells.get(key) ?? cells.set(key, []).get(key)).push(list.length); list.push({ h, ring, pitched, tri }); }
  const P = new Float32Array(nv * 4), T = new Uint8Array(nv * 4), I = new Uint32Array(ni), start = new Uint32Array(cells.size), count = new Uint32Array(cells.size), ball = new Float32Array(cells.size * 4); let v = 0, f = 0, c = 0;
  for (const ids of cells.values()) { start[c] = f; const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const k of ids) {
    const { h, ring, pitched, tri } = list[k], m = ring.length, s = hash(h), lo = high[h * 2] * STEP, eave = high[h * 2] * STEP + high[h * 2 + 1] * STEP, tag = [s & 255, s >>> 8 & 255, Math.min(255, Math.max(1, Math.round((eave - lo) / 3.1))), 0], pt = (x, y, z, u) => { const q = v * 4; P[q] = x; P[q + 1] = y; P[q + 2] = z; P[q + 3] = Math.min(32767, Math.round(u * 20)); T.set(tag, q); if (x < B[0]) B[0] = x; if (y < B[1]) B[1] = y; if (z < B[2]) B[2] = z; if (x > B[3]) B[3] = x; if (y > B[4]) B[4] = y; if (z > B[5]) B[5] = z; return v++; }, tr = (...a) => { for (const i of a) I[f++] = i; };
    const v0 = v; let per = 0; for (let i = 0; i <= m; i++) { const p = ring[i % m]; if (i) per += Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]); pt(p[0], lo - 1, p[1], per); pt(p[0], eave, p[1], per); if (i < m) { const k = v0 + i * 2; tr(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    if (pitched) { tag[3] = 2; let { ux, uz, a, b, d, e } = tightest(ring); if (e - d > b - a) [ux, uz, a, b, d, e] = [-uz, ux, d, e, -b, -a]; const o = 0.35, at = (u, v, y) => pt(ux * u - uz * v, y, uz * u + ux * v, 0); a -= o; b += o; d -= o; e += o; const mid = (d + e) / 2, rise = (e - d) / 2 * (0.32 + 0.3 * ((s >>> 24) / 255)), hip = pitched === 2 ? (e - d) / 2 * 0.95 : 0, y = eave - 0.1, k = v; at(a, d, y); at(b, d, y); at(b, e, y); at(a, e, y); at(a + Math.min(hip, (b - a) * 0.45), mid, y + rise); at(b - Math.min(hip, (b - a) * 0.45), mid, y + rise); tr(k, k + 4, k + 1, k + 1, k + 4, k + 5, k + 2, k + 5, k + 3, k + 3, k + 5, k + 4, k + 3, k + 4, k, k + 1, k + 5, k + 2); }
    else { tag[3] = 1; const r0 = v; for (const p of ring) pt(p[0], eave, p[1], 0); for (let i = 0; i < tri.length; i += 3) tr(r0 + tri[i], r0 + tri[i + 2], r0 + tri[i + 1]); } }
    count[c] = f - start[c]; ball.set([(B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2, Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2], c * 4); c++; }
  return { P: P.subarray(0, v * 4), T: T.subarray(0, v * 4), I: I.subarray(0, f), start, count, ball };
}
