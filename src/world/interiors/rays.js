// How much of each window, door and lamp a point of a room can see past the furniture, and how closed in it is. Worked out once for every corner of the geometry, against plain boxes that stand for the furniture and against the walls of the room.
// The room is cut into cubes. Each cube knows which boxes can matter for the points inside it: those near by, and those between it and each light. A shop with two hundred pieces is then not much slower than a kitchen.
const HEMI = Array.from({ length: 14 }, (_, i) => { const u = (i + 0.5) / 14, r = Math.sqrt(u), a = i * 2.399963; return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - u)]; }); // spread like the light a surface gathers
const BALL = Array.from({ length: 12 }, (_, i) => { const y = 1 - (i + 0.5) / 6, r = Math.sqrt(1 - y * y) * 0.92, a = i * 2.399963; return [Math.cos(a) * r, y * 0.92, Math.sin(a) * r]; }); // spots spread over a round lamp
const REACH = 1.5, CUBE = 0.6, SPOTS = [[-0.8, -0.7], [-0.27, -0.7], [0.27, -0.7], [0.8, -0.7], [-0.62, 0], [0, 0], [0.62, 0], [-0.8, 0.7], [-0.27, 0.7], [0.27, 0.7], [0.8, 0.7]];
// Square of the distance from (px, pz) to the line from a to b.
const off = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; let t = l > 1e-12 ? ((px - ax) * dx + (pz - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const x = ax + dx * t - px, z = az + dz * t - pz; return x * x + z * z; };

// The room at work. Kept outside of rays() so that the browser compiles the inner loops only once.
let box = new Float32Array(0), inside = new Uint8Array(0), wall = null;
// Where the line from (x, y, z) along (dx, dy, dz) enters box j, between 0 and far; -1 if it misses.
function enters(j, x, y, z, dx, dy, dz, far) {
  let t0 = 0.0001, t1 = far, a = 0, b = 0;
  if (dx > 1e-6 || dx < -1e-6) { a = (box[j] - x) / dx; b = (box[j + 3] - x) / dx; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return -1; } else if (x < box[j] || x > box[j + 3]) return -1;
  if (dy > 1e-6 || dy < -1e-6) { a = (box[j + 1] - y) / dy; b = (box[j + 4] - y) / dy; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return -1; } else if (y < box[j + 1] || y > box[j + 4]) return -1;
  if (dz > 1e-6 || dz < -1e-6) { a = (box[j + 2] - z) / dz; b = (box[j + 5] - z) / dz; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return -1; } else if (z < box[j + 2] || z > box[j + 5]) return -1;
  return t0;
}
// Share of light that gets from a point to q: walls stop it all, furniture as much as its box says.
function pass(list, x, y, z, q, far) {
  const dx = q[0] - x, dy = q[1] - y, dz = q[2] - z; let k = 1; for (let i = 0; i < list.length; i++) { const b = list[i]; if (inside[b] === 0 && enters(b * 7, x, y, z, dx, dy, dz, far) >= 0) { k *= 1 - box[b * 7 + 6]; if (k < 0.02) return 0; } }
  if (wall !== null) for (let j = 0; j < wall.length; j += 4) { const ex = wall[j + 2] - wall[j], ez = wall[j + 3] - wall[j + 1], d = dx * ez - dz * ex; if (d < 1e-9 && d > -1e-9) continue; const wx = wall[j] - x, wz = wall[j + 1] - z, t = (wx * ez - wz * ex) / d, u = (wx * dz - wz * dx) / d; if (t > 0.002 && t < 0.985 && u > 0 && u < 1) return 0; }
  return k;
}
// What is left of the light from one direction when furniture stands near.
function close(list, x, y, z, dx, dy, dz) { let best = REACH, w = 0; for (let i = 0; i < list.length; i++) { const b = list[i]; if (inside[b] !== 0) continue; const t = enters(b * 7, x, y, z, dx, dy, dz, best); if (t >= 0) { best = t; w = box[b * 7 + 6]; } } const f = best / REACH; return 1 - w * 0.74 * (1 - f) * (1 - f * 0.4); }
// Which boxes can stand between a cube and each light, and which lie within reach of it.
function listsOf(cx, cy, cz, B, aims) {
  const near = [], h = CUBE / 2 + 0.04, rad = h * 1.42; for (let b = 0; b < B; b++) { const q = b * 7, ex = Math.max(box[q] - cx, cx - box[q + 3], 0), ey = Math.max(box[q + 1] - cy, cy - box[q + 4], 0), ez = Math.max(box[q + 2] - cz, cz - box[q + 5], 0); if (ex * ex + ey * ey + ez * ez < (REACH + h * 1.74) ** 2) near.push(b); }
  return { near: Uint16Array.from(near), between: aims.map(l => {
    const out = [], w = (l.ax - cx) * (l.bz - cz) - (l.az - cz) * (l.bx - cx), y0 = Math.min(cy - h, l.y0), y1 = Math.max(cy + h, l.y1); for (let b = 0; b < B; b++) { const q = b * 7; if (box[q + 4] < y0 || box[q + 1] > y1) continue; const px = (box[q] + box[q + 3]) / 2, pz = (box[q + 2] + box[q + 5]) / 2, r = Math.hypot(box[q + 3] - box[q], box[q + 5] - box[q + 2]) / 2 + rad + l.slack;
      const s1 = (l.ax - cx) * (pz - cz) - (l.az - cz) * (px - cx), s2 = (l.bx - l.ax) * (pz - l.az) - (l.bz - l.az) * (px - l.ax), s3 = (cx - l.bx) * (pz - l.bz) - (cz - l.bz) * (px - l.bx); if (w > 0 ? s1 >= 0 && s2 >= 0 && s3 >= 0 : w < 0 && s1 <= 0 && s2 <= 0 && s3 <= 0) { out.push(b); continue; }
      const r2 = r * r; if (off(px, pz, cx, cz, l.ax, l.az) < r2 || off(px, pz, cx, cz, l.bx, l.bz) < r2 || off(px, pz, l.ax, l.az, l.bx, l.bz) < r2) out.push(b); } return Uint16Array.from(out); }) };
}
// The part of a light that matters for the lists: a line as wide as it is, and how high it reaches.
function aimOf(q) { let a = q[0], b = q[0], d = -1, y0 = 1e9, y1 = -1e9; for (const p of q) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); for (const r of q) { const e = (p[0] - r[0]) ** 2 + (p[2] - r[2]) ** 2; if (e > d) { d = e; a = p; b = r; } } } return { ax: a[0], az: a[2], bx: b[0], bz: b[2], y0, y1, slack: q.length < 4 ? Math.sqrt(d) : 0 }; }

// pen: geometry in the plan of the house (metres). lights: rectangles { c, a, b } (at most four count), lamps: { p, r } (at most two), segs: walls of the room if it is not a plain rectangle.
// -> { vis: Uint8Array n*4, lamp: Uint16Array n, ao: Uint8Array n }
// fine: more spots on each lamp and answers closer together, for a room that lives from the shadows of one lamp
export function rays(pen, lights, lamps, segs = null, fine = false) {
  const { n, pos, nor, blocks, lod } = pen, vis = new Uint8Array(n * 4).fill(255), lamp = new Uint16Array(n).fill(65535), ao = new Uint8Array(n).fill(255), B = blocks.length; if (lod > 1 || (!B && !segs)) return { vis, lamp, ao, spots: 0 };
  box = new Float32Array(B * 7); blocks.forEach((b, i) => box.set(b, i * 7)); inside = new Uint8Array(B); wall = segs ? Float32Array.from(segs.flat()) : null; const seen = new Map(), cubes = new Map(), cells = lod ? 0.13 : fine ? 0.034 : 0.065, G = pen.keen ?? []; let g = 0; // keen: [from, to, from, to ...] corners whose answers are shared only within two centimetres: panels close beside furniture, or the dark behind it would reach out into the open
  const L = lights.slice(0, 4).map(l => { const e = (l.type === 1 ? 0 : l.deep ?? 0.1) + 0.03, c = l.c.map((v, i) => v + l.n[i] * e); return SPOTS.map(([s, t]) => c.map((v, i) => v + l.a[i] * s + l.b[i] * t)); }), K = lamps.slice(0, 2).map(l => (fine ? BALL : [[0, 1, 0], [0.8, -0.4, 0.3], [-0.6, -0.4, -0.7]]).map(d => l.p.map((v, i) => v + d[i] * l.r))), aims = [...L, ...K].map(aimOf);
  for (let i = 0; i < n; i++) {
    while (i >= G[g + 1]) g += 2; const keen = i >= G[g], step = keen ? 0.02 : cells;
    const p = i * 3, nx = nor[p], ny = nor[p + 1], nz = nor[p + 2], X = pos[p], Y = pos[p + 1], Z = pos[p + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), side = ax > az ? (nx > 0 ? 0 : 1) : nz > 0 ? 2 : 3, face = ay > 0.75 ? (ny > 0 ? 0 : 1) : ay > 0.4 ? (ny > 0 ? 6 : 10) + side : 2 + side;
    const key = ((Math.round(X / step) + 4096) * 8192 + Math.round(Z / step) + 4096) * 16384 + (Math.round(Y / step) + 200) * 16 + face + (keen ? 2 ** 42 : 0), old = seen.get(key); if (old !== undefined) { for (let c = 0; c < 4; c++) vis[i * 4 + c] = vis[old * 4 + c]; lamp[i] = lamp[old]; ao[i] = ao[old]; continue; } seen.set(key, i);
    const x = X + nx * 0.03, y = Y + ny * 0.03, z = Z + nz * 0.03, ci = Math.floor(x / CUBE), cj = Math.floor(y / CUBE), ck = Math.floor(z / CUBE), cube = ((ci + 512) * 1024 + ck + 512) * 64 + cj + 8; let lists = cubes.get(cube); if (!lists) cubes.set(cube, lists = listsOf((ci + 0.5) * CUBE, (cj + 0.5) * CUBE, (ck + 0.5) * CUBE, B, aims)); const { near, between } = lists;
    let deep = 1; for (let k = 0; k < near.length; k++) { const b = near[k], j = b * 7, e = Math.min(x - box[j], box[j + 3] - x, y - box[j + 1], box[j + 4] - y, z - box[j + 2], box[j + 5] - z); if (e > -0.002) inside[b] = 1; if (e > 0.02) deep *= 1 - box[j + 6] * Math.min(0.86, (e - 0.02) * 5.5); } // the inside of a shelf is darker the further back
    for (let c = 0; c < L.length; c++) { let s = 0; const list = between[c], spots = L[c]; for (let k = 0; k < spots.length; k++) { const q = spots[k]; s += (q[0] - x) * nx + (q[1] - y) * ny + (q[2] - z) * nz < -0.05 ? 1 : pass(list, x, y, z, q, 1); } vis[i * 4 + c] = Math.round(s / SPOTS.length * deep * 255); }
    if (K.length) { let bits = 0; for (let c = 0; c < 2; c++) { let v = 255; if (c < K.length) { let a = 0; for (const q of K[c]) a += pass(between[L.length + c], x, y, z, q, 0.97); v = Math.round(a / K[c].length * deep * 255); } bits |= v << c * 8; } lamp[i] = bits; }
    const ux = ay < 0.9 ? 0 : 1, uy = ay < 0.9 ? 1 : 0; let tx = uy * nz, ty = -ux * nz, tz = ux * ny - uy * nx; const l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l; const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx; let a = 0; for (let k = 0; k < HEMI.length; k++) { const h = HEMI[k]; a += close(near, x, y, z, tx * h[0] + bx * h[1] + nx * h[2], ty * h[0] + by * h[1] + ny * h[2], tz * h[0] + bz * h[1] + nz * h[2]); } ao[i] = Math.round(a / HEMI.length * deep * 255);
    for (let k = 0; k < near.length; k++) inside[near[k]] = 0;
  }
  return { vis, lamp, ao, spots: seen.size };
}
