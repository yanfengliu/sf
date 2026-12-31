// Small shadows: under a cup, beside a calendar, behind a towel. The rays of rays.js know furniture as large boxes and start three centimetres off a surface; here every small thing counts with boxes of its own (small() in pen.js) and the rays start three millimetres off. Only near such things, and only in rooms a lens passes at arm's length.
const { sqrt, cos, sin, max, min, round, floor, hypot } = Math;
const CUBE = 0.14, FAR = 0.60, SOFT = 0.35, NEAR = 0.22, OFF = 0.003, GRID = 0.009; // metres: cubes that share their lists of boxes; how far a small thing throws a shadow, and from where on it fades; how far it takes light from all around; where a ray starts; corners closer together than this share their answer
const SKY = Array.from({ length: 13 }, (_, i) => { const u = (i + 0.5) / 13, r = sqrt(u), a = i * 2.399963; return [cos(a) * r, sin(a) * r, sqrt(1 - u)]; }), PANE = [[-0.75, -0.67], [0.75, 0.67], [-0.75, 0.67], [0.75, -0.67], [-0.25, 0], [0.25, 0], [-0.75, 0], [0.75, 0], [-0.25, -0.67], [0.25, 0.67], [-0.25, 0.67], [0.25, -0.67]], FIRST = 6, BULB = [[0, 1, 0], [0.8, -0.4, 0.3], [-0.6, -0.4, -0.7], [0.1, 0.2, 0.9], [-0.5, 0.3, 0.5]];
let B = new Float32Array(0), out = new Int32Array(0); // six numbers a box; in which boxes the present point lies
// How far along a ray box j is entered, or `far` if it is missed until there.
function hit(j, x, y, z, u, v, w, far) {
  let a = 1e-4, b = far, s = 0, e = 0;
  if (u > 1e-7 || u < -1e-7) { s = (B[j] - x) / u; e = (B[j + 3] - x) / u; if (s > e) { const c = s; s = e; e = c; } if (s > a) a = s; if (e < b) b = e; if (a >= b) return far; } else if (x < B[j] || x > B[j + 3]) return far;
  if (v > 1e-7 || v < -1e-7) { s = (B[j + 1] - y) / v; e = (B[j + 4] - y) / v; if (s > e) { const c = s; s = e; e = c; } if (s > a) a = s; if (e < b) b = e; if (a >= b) return far; } else if (y < B[j + 1] || y > B[j + 4]) return far;
  if (w > 1e-7 || w < -1e-7) { s = (B[j + 2] - z) / w; e = (B[j + 5] - z) / w; if (s > e) { const c = s; s = e; e = c; } if (s > a) a = s; if (e < b) b = e; if (a >= b) return far; } else if (z < B[j + 2] || z > B[j + 5]) return far;
  return a;
}
// Share of a light's spots a point can see. Q: three numbers a spot. When the first few of a pane, which lie far apart, say the same, the rest is not asked.
function open(list, Q, stamp, x, y, z, nx, ny, nz) {
  let sum = 0; const n = Q.length / 3; for (let k = 0; k < n; k++) { if (k === FIRST && n > FIRST && (sum === FIRST || sum === 0)) return sum ? 1 : 0;
    let u = Q[k * 3] - x, v = Q[k * 3 + 1] - y, w = Q[k * 3 + 2] - z; if (u * nx + v * ny + w * nz < 0) { sum++; continue; } const l = sqrt(u * u + v * v + w * w), far = min(FAR, l); u /= l; v /= l; w /= l; let free = 1;
    for (let i = 0; i < list.length; i++) { const j = list[i]; if (out[j / 6] === stamp) continue; const t = hit(j, x, y, z, u, v, w, far); if (t < far) { const s = t <= SOFT ? 0 : (t - SOFT) / (FAR - SOFT); if (s < free) free = s; if (free === 0) break; } } sum += free;
  } return sum / n;
}
// How much comes from all around. (tx..), (bx..), (nx..): axes of the surface
function around(list, stamp, x, y, z, tx, ty, tz, bx, by, bz, nx, ny, nz) {
  let sum = 0; for (let k = 0; k < SKY.length; k++) { const h = SKY[k], u = tx * h[0] + bx * h[1] + nx * h[2], v = ty * h[0] + by * h[1] + ny * h[2], w = tz * h[0] + bz * h[1] + nz * h[2]; let e = NEAR; for (let i = 0; i < list.length; i++) { const j = list[i]; if (out[j / 6] === stamp) continue; const q = hit(j, x, y, z, u, v, w, e); if (q < e) e = q; } const f = 1 - e / NEAR; sum += 1 - f * sqrt(f); } return sum / SKY.length;
}
// Which boxes matter in a cube: those close by, and for each light those between the cube and it.
function listsOf(cx, cy, cz, n, aims) {
  const h = CUBE * 0.87, near = [], beams = aims.map(() => []); let any = false; for (let i = 0; i < n; i++) {
    const j = i * 6, ex = max(B[j] - cx, cx - B[j + 3], 0), ey = max(B[j + 1] - cy, cy - B[j + 4], 0), ez = max(B[j + 2] - cz, cz - B[j + 5], 0), e = sqrt(ex * ex + ey * ey + ez * ez); if (e > FAR + h) continue; if (e < NEAR + h) { near.push(j); any = true; }
    const mx = (B[j] + B[j + 3]) / 2 - cx, my = (B[j + 1] + B[j + 4]) / 2 - cy, mz = (B[j + 2] + B[j + 5]) / 2 - cz, r = hypot(B[j + 3] - B[j], B[j + 4] - B[j + 1], B[j + 5] - B[j + 2]) / 2; // the beam from the cube to the light: a cone round the line to its middle
    aims.forEach((a, k) => { const dx = a.x - cx, dy = a.y - cy, dz = a.z - cz, l = hypot(dx, dy, dz) || 1, t = (mx * dx + my * dy + mz * dz) / l; if (t < -r - h) return; const d = sqrt(max(0, mx * mx + my * my + mz * mz - t * t)); if (d < r + h + a.r * max(0, t) / l) { beams[k].push(j); any = true; } });
  } return any ? { near: Int32Array.from(near), beams: beams.map(b => Int32Array.from(b)) } : null;
}
// pen: geometry in the plan of the house, with pen.solids; lights, lamps: as in rays(). seen: what rays() found, is changed and given back
export function shade(pen, lights, lamps, seen) {
  const S = pen.solids, n = S.length; if (!n) return seen; const { pos, nor } = pen, cubes = new Map(), known = new Map(), { vis, lamp, ao } = seen; B = new Float32Array(n * 6); S.forEach((b, i) => B.set(b, i * 6)); out = new Int32Array(n).fill(-1);
  const P = [...lights.slice(0, 4).map(l => { const e = (l.type === 1 ? 0 : l.deep ?? 0.1) + 0.03, c = l.c.map((v, i) => v + l.n[i] * e); return PANE.flatMap(([s, t]) => c.map((v, i) => v + l.a[i] * s + l.b[i] * t)); }), ...lamps.slice(0, 2).map(l => BULB.flatMap(d => l.p.map((v, i) => v + d[i] * l.r)))].map(q => Float64Array.from(q)), nl = min(4, lights.length);
  const aims = P.map(q => { const m = q.length / 3, c = [0, 0, 0]; for (let i = 0; i < q.length; i++) c[i % 3] += q[i] / m; let r = 0; for (let i = 0; i < m; i++) r = max(r, hypot(q[i * 3] - c[0], q[i * 3 + 1] - c[1], q[i * 3 + 2] - c[2])); return { x: c[0], y: c[1], z: c[2], r }; });
  const all = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const b of S) for (let i = 0; i < 3; i++) { all[i] = min(all[i], b[i] - FAR); all[3 + i] = max(all[3 + i], b[3 + i] + FAR); }
  const H = pen.hollows; let h = 0; for (let i = 0; i < pen.n; i++) {
    if (i === H[h]) { i = H[h + 1] - 1; h += 2; continue; } const p = i * 3, X = pos[p], Y = pos[p + 1], Z = pos[p + 2]; if (X < all[0] || Y < all[1] || Z < all[2] || X > all[3] || Y > all[4] || Z > all[5]) continue; const ci = floor(X / CUBE), cj = floor(Y / CUBE), ck = floor(Z / CUBE), cube = ((ci + 512) * 1024 + ck + 512) * 256 + cj + 32; let L = cubes.get(cube); if (L === undefined) cubes.set(cube, L = listsOf((ci + 0.5) * CUBE, (cj + 0.5) * CUBE, (ck + 0.5) * CUBE, n, aims)); if (!L) continue;
    const nx = nor[p], ny = nor[p + 1], nz = nor[p + 2], key = (((round(X / GRID) + 512) * 8192 + round(Z / GRID) + 512) * 1024 + round(Y / GRID) + 64) * 125 + (round(nx * 2) + 2) * 25 + (round(ny * 2) + 2) * 5 + round(nz * 2) + 2; let r = known.get(key);
    if (r === undefined) {
      const x = X + nx * OFF, y = Y + ny * OFF, z = Z + nz * OFF; for (const l of [L.near, ...L.beams]) for (let k = 0; k < l.length; k++) { const j = l[k]; if (x > B[j] && x < B[j + 3] && y > B[j + 1] && y < B[j + 4] && z > B[j + 2] && z < B[j + 5]) out[j / 6] = i; }
      r = new Float32Array(7).fill(1); for (let c = 0; c < P.length; c++) { const l = L.beams[c]; if (l.length && (c >= nl || vis[i * 4 + c])) r[c < nl ? c : 4 + c - nl] = open(l, P[c], i, x, y, z, nx, ny, nz); }
      if (L.near.length) { const flat = ny < 0.9 && ny > -0.9; let tx = flat ? nz : 0, ty = flat ? 0 : -nz, tz = flat ? -nx : ny; const l = sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l; r[6] = 0.12 + 0.88 * around(L.near, i, x, y, z, tx, ty, tz, ny * tz - nz * ty, nz * tx - nx * tz, nx * ty - ny * tx, nx, ny, nz); } known.set(key, r);
    }
    for (let c = 0; c < nl; c++) if (r[c] < 1) vis[i * 4 + c] = round(vis[i * 4 + c] * r[c]); if (r[4] < 1 || r[5] < 1) { const v = lamp[i]; lamp[i] = round((v & 255) * r[4]) | round((v >> 8) * r[5]) << 8; } ao[i] = round(ao[i] * r[6]);
  }
  seen.small = known.size; return seen;
}
