// Bodies that stand up steeply from a building: towers on their base, the steps of a skyscraper, wings turned against the rest. The roof of a house (fit.mjs) is cut along the two axes of its outline; what stands at an angle to them, is round or has its corners cut off comes out as a flight of steps there.
// Found in the laser scan as regions that keep their shape over many metres of height: for rising heights t the connected parts of the plan that lie above t. Where such a part loses much of its area from one height to the next, a body ends, and others may begin on its roof.
// The outline of a body: straight lines fitted to the edge of its region, laid on the wall below where they nearly run along it, else turned into the main directions where they nearly have them. Bows become chords of a circle.
const HALF = Math.PI / 2;
export const inPoly = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const areaOf = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
export const turned = (a, b) => { let d = (a - b) % Math.PI; if (d > HALF) d -= Math.PI; if (d < -HALF) d += Math.PI; return d; }; // between two lines, -90 to 90 degrees
const median = L => L.sort((a, b) => a - b)[L.length >> 1];

// Facades of glass throw the beam back: cells of a tower's roof then hold the height of the street or of a neighbour's mirror image. A height that stands alone, or with few like it, among cells far above it is taken out. box: the part of the grid that is wanted, in metres. -> a grid like the one of openScan (roofs.mjs), without its other readings
export function cleaned(G, [x0, z0, x1, z1], rounds = 4) {
  const i0 = Math.floor((x0 - G.x0) / G.res), j0 = Math.floor((z0 - G.z0) / G.res), W = Math.ceil((x1 - G.x0) / G.res) - i0 + 1, H = Math.ceil((z1 - G.z0) / G.res) - j0 + 1, A = new Float32Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) A[j * W + i] = G.cell(i + i0, j + j0);
  for (let r = 0; r < rounds; r++) { const out = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = A[j * W + i]; if (v !== v) continue; let n = 0, hi = 0, same = 0; for (let b = Math.max(0, j - 2); b <= Math.min(H - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(W - 1, i + 2); a++) { if (a === i && b === j) continue; const w = A[b * W + a]; if (w !== w) continue; n++; if (w > v + 3) hi++; else if (w > v - 2) same++; } if (n > 4 && hi >= n * 0.3 && same <= n * 0.2) out.push(j * W + i); } if (!out.length) break; for (const k of out) A[k] = NaN; }
  const get = (i, j) => { const a = i - i0, b = j - j0; return a < 0 || b < 0 || a >= W || b >= H ? NaN : A[b * W + a]; }, L = [], ring = (i, j, r) => { L.length = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const v = get(i + a, j + b); if (v === v) L.push(v); } return L.length ? median(L) : NaN; };
  const filled = (i, j) => { let v = get(i, j); for (let r = 1; r < 4 && v !== v; r++) v = ring(i, j, r); return v; }; return { ...G, cell: get, filled, at: (x, z) => filled(Math.floor((x - G.x0) / G.res), Math.floor((z - G.z0) / G.res)) };
}

// Heights over the foot of a house in cells of the scan: { W, H, x0, z0, res, Z, own, ins } with NaN outside its outline P (world), gaps closed.
export function field(P, foot, G) {
  const x0 = Math.min(...P.map(p => p[0])) - 1.5, x1 = Math.max(...P.map(p => p[0])) + 1.5, z0 = Math.min(...P.map(p => p[1])) - 1.5, z1 = Math.max(...P.map(p => p[1])) + 1.5, res = G.res;
  const i0 = Math.floor((x0 - G.x0) / res), j0 = Math.floor((z0 - G.z0) / res), W = Math.floor((x1 - G.x0) / res) - i0 + 1, H = Math.floor((z1 - G.z0) / res) - j0 + 1, X0 = G.x0 + i0 * res, Z0 = G.z0 + j0 * res;
  const Z = new Float32Array(W * H).fill(NaN), ins = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (!inPoly(P, X0 + (i + 0.5) * res, Z0 + (j + 0.5) * res)) continue; ins[k] = 1; const v = G.cell(i + i0, j + j0); if (v === v) Z[k] = v - foot; }
  const own = Float32Array.from(Z), L = [], near = (A, k) => { L.length = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = A[k + b * W + a]; if (v === v) L.push(v); } return L; };
  for (let round = 0; round < 8; round++) { const put = []; for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (!ins[k] || Z[k] === Z[k]) continue; if (near(Z, k).length > (round > 4 ? 0 : 2)) put.push(k, median(L)); } if (!put.length) break; for (let q = 0; q < put.length; q += 2) Z[put[q]] = put[q + 1]; }
  const M = Float32Array.from(Z); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const k = j * W + i; if (ins[k] && near(Z, k).length > 4) M[k] = median(L); }
  return { W, H, x0: X0, z0: Z0, res, Z: M, own, ins };
}

// Connected parts of the cells `list` that lie at or above t, without what is thinner than about a metre. -> arrays of cells, the largest first
function above(F, list, t) {
  const { W, Z } = F, on = new Set(); for (const k of list) if (Z[k] >= t) on.add(k);
  const keep = new Set(); for (const k of on) if (on.has(k + 1) && on.has(k - 1) && on.has(k + W) && on.has(k - W)) { keep.add(k); keep.add(k + 1); keep.add(k - 1); keep.add(k + W); keep.add(k - W); }
  const out = [], seen = new Set(); for (const s of keep) { if (seen.has(s)) continue; const C = [s]; seen.add(s); for (let q = 0; q < C.length; q++) for (const d of [1, -1, W, -W]) { const k = C[q] + d; if (keep.has(k) && !seen.has(k)) { seen.add(k); C.push(k); } } out.push(C); }
  return out.sort((a, b) => b.length - a.length);
}

// The bodies of a house as a tree: { cells, foot, end, kids }, the first the whole of it. least: smallest plan of a body in m2; rise: least height of its walls; hold: share of its plan that a body keeps from one height to the next.
export function bodies(F, { least = 70, rise = 9, step = 1.5, hold = 0.9 } = {}) {
  const A = F.res * F.res, all = []; for (let k = 0; k < F.Z.length; k++) if (F.ins[k] && F.Z[k] === F.Z[k]) all.push(k); if (!all.length) return null;
  // Does the part c, which begins at height t, stand up steeply for `rise` metres? -> its cells in the middle of that height, else null
  const steep = (c, t) => { let top = c, mid = c; for (let u = t + step; u <= t + rise + 0.01; u += step) { const up = above(F, top, u)[0]; if (!up || up.length * A < least || up.length < c.length * 0.72) return null; top = up; if (u <= t + rise * 0.5) mid = up; } return mid; };
  const grow = (cells, foot, root) => { const body = { cells, foot, end: root ?? foot, kids: [] }, size = cells.length; let cur = cells, t = body.end; for (;;) { const next = above(F, cur, t + step).filter(c => c.length * A >= least); if (next.length === 1 && next[0].length >= size * hold) { cur = next[0]; t += step; body.end = t; continue; } if (next.length) body.kids = rising(next, t); break; } return body; };
  // What stands up steeply out of these parts, at once or after some steps back.
  const rising = (parts, t) => { const out = []; let cur = parts.map(c => [c, t]); for (let n = 0; n < 200 && cur.length; n++) { const more = []; for (const [c, y] of cur) { const s = steep(c, y + step); if (s) { out.push(grow(s, y)); continue; } for (const p of above(F, c, y + step * 2)) if (p.length * A >= least) more.push([p, y + step]); } cur = more; } return out; };
  const zs = all.map(k => F.Z[k]).sort((a, b) => a - b), lo = zs[Math.floor(zs.length * 0.02)]; return grow(all, 0, Math.max(1, Math.min(lo, 3)));
}

// ---- outlines
// The border of a region of cells as a closed line, in metres.
function border(F, cells) {
  const { W, x0, z0, res } = F, on = new Set(cells), next = new Map(), key = (i, j) => j * (W + 1) + i, put = (a, b) => { const l = next.get(a); if (l) l.push(b); else next.set(a, [b]); };
  for (const k of cells) { const i = k % W, j = k / W | 0; if (!on.has(k - W)) put(key(i, j), key(i + 1, j)); if (!on.has(k + 1)) put(key(i + 1, j), key(i + 1, j + 1)); if (!on.has(k + W)) put(key(i + 1, j + 1), key(i, j + 1)); if (!on.has(k - 1)) put(key(i, j + 1), key(i, j)); }
  let best = null; while (next.size) { const s = next.keys().next().value, loop = [s]; let at = s, from = null; for (let n = 0; n < 1e6; n++) { const l = next.get(at); let q = 0; if (l.length > 1 && from !== null) { const d = at - from; q = l.findIndex(v => v - at === (d === 1 ? W + 1 : d === W + 1 ? -1 : d === -1 ? -(W + 1) : 1)); if (q < 0) q = 0; } const b = l.splice(q, 1)[0]; if (!l.length) next.delete(at); from = at; at = b; if (at === s) break; loop.push(at); } if (!best || loop.length > best.length) best = loop; }
  return best.map(v => [x0 + v % (W + 1) * res, z0 + (v / (W + 1) | 0) * res]);
}
// The region without spurs and slots narrower than about 2 r cells: opened, then closed with a disc. -> its largest part
function smooth(F, cells, r) {
  const { W, H } = F, D = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 0.5) D.push([a, b]); const G = new Uint8Array(W * H); for (const k of cells) G[k] = 1;
  const pass = (A, grow) => { const o = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { let v = grow ? 0 : 1; for (const [a, b] of D) { const x = i + a, y = j + b, q = x < 0 || y < 0 || x >= W || y >= H ? 0 : A[y * W + x]; if (grow ? q : !q) { v = grow ? 1 : 0; break; } } o[j * W + i] = v; } return o; };
  const O = pass(pass(pass(pass(G, false), true), true), false), seen = new Uint8Array(W * H); let best = []; for (let s = 0; s < W * H; s++) { if (!O[s] || seen[s]) continue; const C = [s]; seen[s] = 1; for (let q = 0; q < C.length; q++) for (const d of [1, -1, W, -W]) { const k = C[q] + d; if (O[k] && !seen[k]) { seen[k] = 1; C.push(k); } } if (C.length > best.length) best = C; } return best.length > cells.length * 0.6 ? best : cells;
}
const far = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / L; };
// Douglas and Peucker on an open line -> kept numbers
function corners(P, tol) { const keep = [0, P.length - 1], todo = [[0, P.length - 1]]; while (todo.length) { const [a, b] = todo.pop(), shut = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) < 0.01; let m = 0, at = -1; for (let i = a + 1; i < b; i++) { const d = shut ? Math.hypot(P[i][0] - P[a][0], P[i][1] - P[a][1]) : far(P[i], P[a], P[b]); if (d > m) { m = d; at = i; } } if (m > tol) { keep.push(at); todo.push([a, at], [at, b]); } } return keep.sort((a, b) => a - b); }
const fitLine = P => { let mx = 0, mz = 0; for (const p of P) { mx += p[0] / P.length; mz += p[1] / P.length; } let a = 0, b = 0, c = 0; for (const p of P) { const x = p[0] - mx, z = p[1] - mz; a += x * x; b += x * z; c += z * z; } return { m: [mx, mz], w: 0.5 * Math.atan2(2 * b, a - c) }; };
// Circle through many points: middle, radius, mean miss.
function circle(P) { const n = P.length; let mx = 0, mz = 0; for (const p of P) { mx += p[0] / n; mz += p[1] / n; } let uu = 0, uv = 0, vv = 0, ur = 0, vr = 0, rr = 0; for (const p of P) { const u = p[0] - mx, v = p[1] - mz, q = u * u + v * v; uu += u * u; uv += u * v; vv += v * v; ur += u * q; vr += v * q; rr += q; } const d = 2 * (uu * vv - uv * uv); if (Math.abs(d) < 1e-6) return null; const cx = (ur * vv - vr * uv) / d, cz = (vr * uu - ur * uv) / d, r = Math.sqrt(cx * cx + cz * cz + rr / n); let e = 0; for (const p of P) e += Math.abs(Math.hypot(p[0] - mx - cx, p[1] - mz - cz) - r) / n; return { c: [mx + cx, mz + cz], r, e }; }
const cross = (l, k) => { const a = [Math.cos(l.w), Math.sin(l.w)], b = [Math.cos(k.w), Math.sin(k.w)], d = a[0] * b[1] - a[1] * b[0]; if (Math.abs(d) < 0.12) return null; const t = ((k.m[0] - l.m[0]) * b[1] - (k.m[1] - l.m[1]) * b[0]) / d; return [l.m[0] + a[0] * t, l.m[1] + a[1] * t]; };
const chords = r => Math.max(0.2, Math.min(0.42, 2 * Math.acos(1 - 0.16 / r))); // of a bow: 0.16 m between chord and circle

// dirs: main directions of the house in radians; under: the outline of what it stands on. -> { ring: [[x, z], …] the way round of a house's ring, w: its own main direction, fit: share of the cells inside it }
export function outline(F, cells, dirs, under = []) {
  let best = null; for (const [r, tol] of [[3, 1.1], [3, 0.8], [2, 0.7], [1, 0.6]]) { const o = trace(F, cells, dirs, under, r, tol); if (o && (!best || o.fit > best.fit + 0.012)) best = o; if (best?.fit > 0.965) break; } return best;
}
function trace(F, cells, dirs, under, r, tol) {
  const B = border(F, smooth(F, cells, r)), n0 = B.length; if (n0 < 12) return null;
  const S = B.map((p, i) => { let x = 0, z = 0; for (let d = -2; d <= 2; d++) { const q = B[(i + d + n0) % n0]; x += q[0] / 5; z += q[1] / 5; } return [x, z]; }); let mx = 0, mz = 0; for (const p of S) { mx += p[0] / n0; mz += p[1] / n0; }
  const whole = circle(S); if (whole && whole.r > 5 && whole.e < Math.max(0.32, whole.r * 0.018)) { const R = Math.sqrt(cells.length * F.res * F.res / Math.PI) * 1.003, m = Math.max(16, Math.round(2 * Math.PI / chords(R) / 4) * 4), w = dirs[0]; return judged(F, cells, { ring: Array.from({ length: m }, (_, i) => [whole.c[0] + R * Math.cos(w + (i + 0.5) / m * 2 * Math.PI), whole.c[1] + R * Math.sin(w + (i + 0.5) / m * 2 * Math.PI)]), w, round: 1 }); }
  // begin at the point farthest from the middle: surely a corner
  let s = 0, most = 0; S.forEach((p, i) => { const d = Math.hypot(p[0] - mx, p[1] - mz); if (d > most) { most = d; s = i; } }); const L = [...S.slice(s), ...S.slice(0, s), S[s]], K = corners(L, tol), len = (a, b) => Math.hypot(L[b][0] - L[a][0], L[b][1] - L[a][1]); let segs = [];
  // bows: runs of corners that turn the same way by similar angles and lie on one circle
  const bow = new Map(), turn = i => { const a = L[K[i - 1]], b = L[K[i]], c = L[K[i + 1]]; let d = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  for (let i = 1; i + 1 < K.length;) { let j = i, t = turn(i); if (Math.abs(t) > 0.75 || Math.abs(t) < 0.12) { i++; continue; } const way = Math.sign(t); let sum = t; while (j + 2 < K.length) { const q = turn(j + 1); if (Math.sign(q) !== way || Math.abs(q) > 0.75 || Math.abs(q) < 0.12) break; j++; sum += q; } let a = i - 1, b = j + 1; for (; b - a >= 4; ) { const c = circle(L.slice(K[a], K[b] + 1)); if (c && c.r > 5 && c.r < 160 && c.e < 0.34) { bow.set(a, { b, c, way }); break; } if (len(K[a], K[a + 1]) > len(K[b - 1], K[b])) a++; else b--; } i = j + 2; }
  for (let i = 0; i + 1 < K.length; i++) {
    const arc = bow.get(i); if (arc) { const { c: { c, r }, b, way } = arc, at = p => Math.atan2(p[1] - c[1], p[0] - c[0]), a0 = at(L[K[i]]); let d = at(L[K[b]]) - a0; while (d * way < 0) d += way * 2 * Math.PI; const m = Math.max(2, Math.round(Math.abs(d) / chords(r))), P = Array.from({ length: m + 1 }, (_, q) => [c[0] + r * Math.cos(a0 + d * q / m), c[1] + r * Math.sin(a0 + d * q / m)]); for (let q = 0; q < m; q++) segs.push({ m: [(P[q][0] + P[q + 1][0]) / 2, (P[q][1] + P[q + 1][1]) / 2], w: Math.atan2(P[q + 1][1] - P[q][1], P[q + 1][0] - P[q][0]), len: Math.hypot(P[q + 1][0] - P[q][0], P[q + 1][1] - P[q][1]), arc, p: P[q] }); i = b - 1; continue; }
    const a = K[i], b = K[i + 1], cut = Math.min(3, Math.floor((b - a) * 0.18)), P = L.slice(a + cut, b - cut + 1); if (P.length < 2) continue; segs.push({ ...(P.length > 3 ? fitLine(P) : { m: [(L[a][0] + L[b][0]) / 2, (L[a][1] + L[b][1]) / 2], w: Math.atan2(L[b][1] - L[a][1], L[b][0] - L[a][0]) }), len: len(a, b) });
  }
  // the body's own direction, if most of it runs at an angle to the house
  const deg = w => ((w * 180 / Math.PI) % 90 + 90) % 90, vote = new Float64Array(90), lines = segs.filter(q => !q.arc); for (const q of lines) if (q.len > 3) for (let k = -4; k <= 4; k++) vote[(Math.round(deg(q.w)) + k + 90) % 90] += q.len * (5 - Math.abs(k)); let top = 0; for (let i = 1; i < 90; i++) if (vote[i] > vote[top]) top = i;
  let sum = 0, wt = 0; for (const q of lines) { let d = deg(q.w) - top; if (d > 45) d -= 90; if (d < -45) d += 90; if (Math.abs(d) < 5) { sum += d * q.len; wt += q.len; } } const own = (top + (wt ? sum / wt : 0)) * Math.PI / 180, all = segs.reduce((a, q) => a + q.len, 0), like = dirs.find(d => Math.abs(turned(own, d)) < 0.045 || Math.abs(Math.abs(turned(own, d)) - HALF) < 0.045), w = wt > all * 0.3 ? like ?? own : dirs[0], D = [w, w + HALF, w + HALF / 2, w - HALF / 2, ...dirs];
  const E = under.map((a, i) => { const b = under[(i + 1) % under.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-3; return { a, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l, w: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }).filter(e => e.l > 0.8), side = areaOf(under.length ? under : [[0, 0], [1, 0], [0, 1]]) > 0 ? 1 : -1;
  for (const q of segs) { if (q.arc) continue; let best = null; for (const e of E) { const u = (q.m[0] - e.a[0]) * e.t[0] + (q.m[1] - e.a[1]) * e.t[1], d = (q.m[0] - e.a[0]) * -e.t[1] + (q.m[1] - e.a[1]) * e.t[0]; if (u < -1 || u > e.l + 1 || Math.abs(d) > 1.15 || Math.abs(turned(q.w, e.w)) > (q.len > 6 ? 0.07 : 0.2)) continue; if (!best || Math.abs(d) < best.d) best = { d: Math.abs(d), e, u }; } if (best) { const { e, u } = best; q.w = e.w; q.m = [e.a[0] + e.t[0] * u - e.t[1] * side * 0.05, e.a[1] + e.t[1] * u + e.t[0] * side * 0.05]; q.laid = e; continue; } // on the wall below, five centimetres behind its face
    best = null; for (const d of D) { const e = Math.abs(turned(q.w, d)), room = q.len > 6 ? 0.11 : q.len > 3 ? 0.19 : 0.28; if (e < room && (!best || e < best[0])) best = [e, d]; } if (best) q.w = best[1]; }
  // neighbours in one line, and short jogs between two parallel ones
  const gap = (p, q) => Math.abs((q.m[0] - p.m[0]) * -Math.sin(p.w) + (q.m[1] - p.m[1]) * Math.cos(p.w)), join = (p, q) => { const w = p.len + q.len, k = p.laid ? p : q.laid ? q : null; return { m: k ? k.m : [(p.m[0] * p.len + q.m[0] * q.len) / w, (p.m[1] * p.len + q.m[1] * q.len) / w], w: k ? k.w : p.len > q.len ? p.w : q.w, len: w, laid: k?.laid }; };
  for (let again = true; again && segs.length > 3;) { again = false; const m = segs.length; for (let i = 0; i < m; i++) { const a = segs[i], b = segs[(i + 1) % m], c = segs[(i + 2) % m]; if (a.arc || b.arc) continue;
    if (Math.abs(turned(a.w, b.w)) < 0.1 && gap(a, b) < 0.9) { segs[i] = join(a, b); segs = segs.filter(q => q !== b); again = true; break; }
    if (m > 4 && !c.arc && b.len < 1.9 && Math.abs(turned(a.w, c.w)) < 0.1 && gap(a, c) < 1.3) { segs[i] = join(a, c); segs = segs.filter(q => q !== b && q !== c); again = true; break; }
    if (m > 4 && b.len < 1.1) { segs = segs.filter(q => q !== b); again = true; break; } } }
  const out = []; for (let i = 0; i < segs.length; i++) { const a = segs[(i + segs.length - 1) % segs.length], b = segs[i]; if (b.arc && a.arc === b.arc) { out.push(b.p); continue; } const p = cross(a, b), end = [(a.m[0] + b.m[0]) / 2, (a.m[1] + b.m[1]) / 2]; if (p && Math.hypot(p[0] - end[0], p[1] - end[1]) < (a.len + b.len) * 0.75 + 2) { out.push(p); continue; } const u = [Math.cos(a.w), Math.sin(a.w)], t = (end[0] - a.m[0]) * u[0] + (end[1] - a.m[1]) * u[1], v = [Math.cos(b.w), Math.sin(b.w)], q = (end[0] - b.m[0]) * v[0] + (end[1] - b.m[1]) * v[1]; out.push([a.m[0] + u[0] * t, a.m[1] + u[1] * t], [b.m[0] + v[0] * q, b.m[1] + v[1] * q]); }
  // no needles, no crumbs
  const bowed = new Set(segs.filter(q => q.arc).map(q => q.p)); let O = out; for (let again = true; again && O.length > 3;) { again = false; for (let i = 0; i < O.length; i++) { const a = O[(i + O.length - 1) % O.length], b = O[i], c = O[(i + 1) % O.length], u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); if (lv < 0.35 || lu < 1e-3 || (u[0] * v[0] + u[1] * v[1]) / (lu * lv) > 0.93 || far(b, a, c) < 0.06) { O = O.filter(p => p !== b); again = true; break; } } }
  if (O.length < 3) return null; O = tidy(F, cells, O, bowed, E); return judged(F, cells, { ring: areaOf(O) < 0 ? O.reverse() : O, w });
}
// Fewer corners: one after the other the corner or the short wall goes whose loss changes the plan least, as long as that is less than a corner is worth. Corners of bows stay, and so do walls that lie on a wall below.
function tidy(F, cells, O, bowed, E) {
  const A = F.res * F.res, worth = Math.max(0.7, cells.length * A * 0.0022), on = new Uint8Array(F.W * F.H); for (const k of cells) on[k] = 1; const miss = P => (cells.length + covered(F, P) - 2 * covered(F, P, on)) * A, lies = (p, q) => E.some(e => { const t = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...t) || 1; return Math.abs((t[0] * e.t[1] - t[1] * e.t[0]) / l) < 0.004 && Math.abs((p[0] - e.a[0]) * e.t[1] - (p[1] - e.a[1]) * e.t[0]) < 0.08; }), line = (a, b) => ({ m: a, w: Math.atan2(b[1] - a[1], b[0] - a[0]) }); let now = miss(O);
  for (;;) { const n = O.length; if (n < 5) return O; let best = null; const offer = (P, saved) => { if (P.length < 4) return; const m = miss(P), loss = (m - now) / saved; if (loss < worth && (!best || loss < best.loss)) best = { loss, P, m }; }, at = i => O[(i + n) % n];
    for (let i = 0; i < n; i++) { const a = at(i - 1), b = O[i], c = at(i + 1), d = at(i + 2), l = Math.hypot(c[0] - b[0], c[1] - b[1]); if (bowed.has(b)) continue; if (!lies(a, b) && !lies(b, c)) offer(O.filter(p => p !== b), 1); if (l < 7 && !bowed.has(c)) { const p = cross(line(a, b), line(c, d)); if (p && Math.hypot(p[0] - b[0], p[1] - b[1]) < 9 && Math.hypot(p[0] - c[0], p[1] - c[1]) < 9) offer(O.map(q => q === b ? p : q).filter(q => q !== c), 1); } }
    if (!best) return O; O = best.P; now = best.m; }
}
// The laser goes through glass and comes back from the ribs between, so along a front with ribs the edge of the region is a comb of pointed teeth, 2 to 4 m deep and as wide as a bay (the Hilton at Portsmouth Square). A row of at least six corners that turn to and fro, with both ends of the teeth on two lines that run together, is one straight wall in the middle of them. Other towers have real notches that look the same from above, so this is only done where the look of a building says flat (src/world/buildings/skyline.js).
export function combed(R) {
  for (let again = 0; again < 6; again++) {
    const n = R.length, at = i => R[(i + 2 * n) % n], way = i => { const a = at(i - 1), b = at(i), c = at(i + 1); return Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])); }; let best = null;
    for (let s = 0; s < n; s++) {
      let e = 1; while (e < n - 2 && way(s + e) === -way(s + e - 1) && Math.hypot(at(s + e)[0] - at(s + e - 1)[0], at(s + e)[1] - at(s + e - 1)[1]) < 9.5) e++; if (e < 6 || best && e <= best.e) continue; // the corners s … s + e - 1
      const P = Array.from({ length: e }, (_, i) => at(s + i)), [p, q] = [1, 0].map(k => P.filter((_, i) => i % 2 === k)), A = fitLine(p), B = fitLine(q), off = (l, v) => Math.abs((v[0] - l.m[0]) * -Math.sin(l.w) + (v[1] - l.m[1]) * Math.cos(l.w)), deep = off(A, B.m), rough = Math.max(...p.map(v => off(A, v)), ...q.map(v => off(B, v)));
      if (Math.abs(turned(A.w, B.w)) < 0.2 && deep > 0.7 && deep < 5 && rough < Math.min(2.2, deep * 0.6 + 0.35)) best = { s, e, l: fitLine(P) };
    }
    if (!best) return R; const { s, e, l } = best, d = [Math.cos(l.w), Math.sin(l.w)], on = p => { const t = (p[0] - l.m[0]) * d[0] + (p[1] - l.m[1]) * d[1]; return [l.m[0] + d[0] * t, l.m[1] + d[1] * t]; }; R = [...Array.from({ length: n - e }, (_, i) => at(s + e + i)), on(at(s)), on(at(s + e - 1))];
  }
  return R;
}
// How many cells have their middle inside a polygon, or how many of those that are set in `on`.
function covered(F, P, on = null) { const { W, H, x0, z0, res } = F, xs = []; let n = 0; let lo = 1e9, hi = -1e9; for (const p of P) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); } for (let j = Math.max(0, Math.floor((lo - z0) / res)); j <= Math.min(H - 1, Math.ceil((hi - z0) / res)); j++) { const z = z0 + (j + 0.5) * res; xs.length = 0; for (let i = 0, k = P.length - 1; i < P.length; k = i++) if ((P[i][1] > z) !== (P[k][1] > z)) xs.push((P[k][0] - P[i][0]) * (z - P[i][1]) / (P[k][1] - P[i][1]) + P[i][0]); xs.sort((a, b) => a - b); for (let q = 0; q + 1 < xs.length; q += 2) { const a = Math.max(0, Math.ceil((xs[q] - x0) / res - 0.5)), b = Math.min(W - 1, Math.ceil((xs[q + 1] - x0) / res - 0.5) - 1); if (!on) n += Math.max(0, b - a + 1); else for (let i = a; i <= b; i++) n += on[j * W + i]; } } return n; }
// How well an outline covers its cells: what both share by what either has.
function judged(F, cells, o) { const on = new Uint8Array(F.W * F.H); for (const k of cells) on[k] = 1; const both = covered(F, o.ring, on); return { ...o, fit: both / Math.max(1, cells.length + covered(F, o.ring) - both) }; }
