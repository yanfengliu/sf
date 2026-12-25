// Plan geometry in whole millimetres, so that walls that should meet do meet. A shape is a list of loops ([x, z] points); outer loops run with the inside on the left, holes the other way round.
// Everything is built from two steps: cut along a line that is parallel to an axis, and `sew`, which takes loose edges, cancels those that run both ways and ties the rest into loops again.
export const mm = v => Math.round(v * 1000), m = v => v / 1000;
export const area = loops => { let a = 0; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2e6; }; // square metres
export const box = loops => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of loops) for (const [x, z] of p) { if (x < a) a = x; if (z < b) b = z; if (x > c) c = x; if (z > d) d = z; } return [a, b, c, d]; };
export const holds = (loops, x, z) => { let c = false; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const key = p => (p[0] + 4e6) * 8e6 + p[1] + 4e6;

// Loose directed edges [ax, az, bx, bz] -> loops.
export function sew(edges) {
  const lines = [new Map(), new Map()], out = new Map(), slant = new Map(), put = (a, b) => { const k = key(a), l = out.get(k); if (l) l.push([a, b]); else out.set(k, [[a, b]]); };
  for (const [ax, az, bx, bz] of edges) { // on each line: how often every stretch is run along, with its sign
    if (ax === bx && az === bz) continue; const w = ax === bx ? 0 : az === bz ? 1 : -1;
    if (w < 0) { const k = ax + ',' + az + ',' + bx + ',' + bz, o = bx + ',' + bz + ',' + ax + ',' + az, n = slant.get(o); if (n) n[0]--; else { const s = slant.get(k); if (s) s[0]++; else slant.set(k, [1, [ax, az], [bx, bz]]); } continue; }
    const c = w ? az : ax, a = w ? ax : az, b = w ? bx : bz; let l = lines[w].get(c); if (!l) lines[w].set(c, l = []); l.push([Math.min(a, b), b > a ? 1 : -1], [Math.max(a, b), b > a ? -1 : 1]);
  }
  for (const w of [0, 1]) for (const [c, l] of lines[w]) { l.sort((p, q) => p[0] - q[0]); let n = 0; for (let i = 0; i + 1 < l.length; i++) { n += l[i][1]; const a = l[i][0], b = l[i + 1][0]; if (a === b || !n) continue; const p = w ? [a, c] : [c, a], q = w ? [b, c] : [c, b]; for (let k = Math.abs(n); k > 0; k--) if (n > 0) put(p, q); else put(q, p); } }
  for (const [n, a, b] of slant.values()) for (let k = 0; k < n; k++) put(a, b);
  const loops = []; for (const first of out.values()) while (first.length) {
    const loop = []; let e = first.pop(), guard = 0; const start = e[0]; for (;;) {
      loop.push(e[0]); if (e[1][0] === start[0] && e[1][1] === start[1]) break; const l = out.get(key(e[1])); if (!l?.length || guard++ > 4000) { loop.length = 0; break; } let best = 0;
      if (l.length > 1) { const dx = e[1][0] - e[0][0], dz = e[1][1] - e[0][1]; let t = -9; l.forEach((q, i) => { const x = q[1][0] - q[0][0], z = q[1][1] - q[0][1], a = Math.atan2(dx * z - dz * x, dx * x + dz * z); if (a > t) { t = a; best = i; } }); } e = l.splice(best, 1)[0]; // where loops touch, turn left as far as possible: they stay apart
    }
    const p = tidy(loop); if (p.length > 2) loops.push(p);
  } return loops;
}
// Without points that lie on a straight line between their neighbours.
export function tidy(p) { let q = p; for (let go = true; go && q.length > 2;) { go = false; const o = []; for (let i = 0; i < q.length; i++) { const a = o.length ? o.at(-1) : q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1]; if ((!ux && !uz) || ux * vz - uz * vx === 0 && ux * vx + uz * vz > 0) { go = true; continue; } o.push(b); } q = o; } return q; }
const edgesOf = loops => { const e = []; for (const p of loops) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; e.push([a[0], a[1], b[0], b[1]]); } return e; };
export const join = shapes => sew(shapes.flatMap(edgesOf)); // of shapes that touch but do not overlap
// What is left of a shape when others that lie in it are taken out; slivers from rounding on slanted walls are dropped.
export const rest = (loops, others) => { const all = sew([...edgesOf(loops), ...others.flatMap(o => edgesOf(o).map(([a, b, c, d]) => [c, d, a, b]))]); return parts(all.filter(p => Math.abs(area([p])) > 0.004)).filter(p => area(p) > 0.02); };

// The same for one shape that lies in the other, with every sliver kept.
export const peel = (loops, p) => sew([...edgesOf(loops), ...edgesOf(p).map(([a, b, c, d]) => [c, d, a, b])]);

// The part of a shape on one side of the line x = c (axis 0) or z = c (axis 1): side -1 below c, 1 above.
export function cut(loops, axis, c, side) { let hit = false; const out = []; for (const p of loops) { const r = half(p, axis, c, side); if (r !== p) hit = true; if (r.length > 2) out.push(r); } return hit ? sew(edgesOf(out)) : loops; }
// One loop cut along such a line; what runs to and fro on the line drops out when the edges are sewn.
function half(p, axis, c, side) {
  const o = 1 - axis; let hit = false; for (let i = 0; i < p.length; i++) if ((p[i][axis] - c) * side < 0) { hit = true; break; } if (!hit) return p;
  const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[axis] - c) * side, db = (b[axis] - c) * side; if (da >= 0) r.push(a); if (da > 0 && db < 0 || da < 0 && db > 0) { const q = [0, 0]; q[axis] = c; q[o] = Math.round(a[o] + (b[o] - a[o]) * (c - a[axis]) / (b[axis] - a[axis])); r.push(q); } } return r;
}
// How many square metres of a rectangle lie in a shape, measured along the edges without building the overlap.
export function overlap(loops, q) {
  const x0 = q[0], z0 = q[1], x1 = q[2], H = q[3] - z0; let s = 0; if (!(x1 > x0) || !(H > 0)) return 0; for (let l = 0; l < loops.length; l++) { const p = loops[l]; let a = p[p.length - 1]; for (let i = 0; i < p.length; i++) { const b = p[i], ax = a[0], bx = b[0], az = a[1] - z0, bz = b[1] - z0; a = b; if (ax === bx || ax <= x0 && bx <= x0 || ax >= x1 && bx >= x1) continue; const k = (bz - az) / (bx - ax), u = ax < x0 ? x0 : ax > x1 ? x1 : ax, v = bx < x0 ? x0 : bx > x1 ? x1 : bx; s -= mean(az + (u - ax) * k, az + (v - ax) * k, H) * (v - u); } } return s / 1e6;
}
// The middle height between 0 and H of a straight line that runs from height a to height b.
function mean(a, b, H) { if (a <= 0 && b <= 0) return 0; if (a >= H && b >= H) return H; if (a >= 0 && a <= H && b >= 0 && b <= H) return (a + b) / 2; if (Math.abs(a - b) < 1e-9) return a < 0 ? 0 : a > H ? H : a; const g = t => (t <= 0 ? 0 : t < H ? t * t / 2 : H * H / 2 + H * (t - H)); return (g(b) - g(a)) / (b - a); }
export function within(loops, [x0, z0, x1, z1]) { let hit = false; const out = []; for (const p of loops) { let r = p; if (x0 > -1e8) r = half(r, 0, x0, 1); if (x1 < 1e8) r = half(r, 0, x1, -1); if (z0 > -1e8) r = half(r, 1, z0, 1); if (z1 < 1e8) r = half(r, 1, z1, -1); if (r !== p) hit = true; if (r.length > 2) out.push(r); } return hit ? sew(edgesOf(out)) : loops; }
export function minus(loops, [x0, z0, x1, z1]) { const b = box(loops); if (b[2] <= x0 || b[0] >= x1 || b[3] <= z0 || b[1] >= z1) return loops; const out = []; for (const p of loops) { const m = half(half(p, 0, x0, 1), 0, x1, -1); for (const r of [half(p, 0, x0, -1), half(p, 0, x1, 1), half(m, 1, z0, -1), half(m, 1, z1, 1)]) if (r.length > 2) out.push(r); } return sew(edgesOf(out)); }
// What of a polygon lies in a convex one (both with the inside on the left).
export function clip(p, Q) { let r = p; for (let i = 0; i < Q.length && r.length > 2; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], s = ([x, z]) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]), o = []; r.forEach((u, j) => { const v = r[(j + 1) % r.length], su = s(u), sv = s(v); if (su >= 0) o.push(u); if (su * sv < 0) o.push([u[0] + (v[0] - u[0]) * su / (su - sv), u[1] + (v[1] - u[1]) * su / (su - sv)]); }); r = o; } r = r.map(q => q.map(Math.round)); for (let i = 0; i < r.length && r.length > 2;) { const u = r[(i + r.length - 1) % r.length], v = r[i], w = r[(i + 1) % r.length]; if (Math.abs((v[0] - u[0]) * (w[1] - v[1]) - (v[1] - u[1]) * (w[0] - v[0])) < 3 * (1 + Math.hypot(w[0] - u[0], w[1] - u[1]))) { r.splice(i, 1); i = Math.max(0, i - 2); } else i++; } return r.length > 2 ? r : []; } // points on a straight line and spikes fall away
// Loose parts of a shape, largest first, each with the holes that lie in it.
export function parts(loops) { const out = [], hol = []; for (const p of loops) (area([p]) > 0 ? out : hol).push(p); const r = out.map(p => [p]); for (const h of hol) { const c = [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2]; (r.find(q => holds([q[0]], c[0], c[1])) ?? r[0])?.push(h); } return r.sort((a, b) => area(b) - area(a)); }

// Moves every wall line inwards by its own thickness. thick(a, b): mm for the wall from a to b. Walls too short to survive disappear. -> loops, or null if the shape falls apart.
export function inset(loops, thick) {
  const res = []; for (const p0 of loops) {
    let E = p0.map((a, i) => { const b = p0[(i + 1) % p0.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w = thick(a, b); return { t, l, w, p: [a[0] - t[1] * w, a[1] + t[0] * w] }; }), ok = false;
    for (let round = 0; round < 60 + p0.length * 4 && E.length > 2; round++) {
      const n = E.length, V = E.map((e, i) => { const f = E[(i + n - 1) % n], c = f.t[0] * e.t[1] - f.t[1] * e.t[0]; if (Math.abs(c) < 0.03) return f.t[0] * e.t[0] + f.t[1] * e.t[1] > 0 ? 'on' : null; const dx = e.p[0] - f.p[0], dz = e.p[1] - f.p[1], k = (dx * e.t[1] - dz * e.t[0]) / c; return [f.p[0] + f.t[0] * k, f.p[1] + f.t[1] * k]; });
      const turn = V.indexOf(null); if (turn >= 0) { const f = E[(turn + n - 1) % n]; E.splice(f.l < E[turn].l ? (turn + n - 1) % n : turn, 1); continue; } // two walls back to back with nothing left between them
      // walls in one line: with the same offset they are one, otherwise a step stays between them
      const on = V.indexOf('on'); if (on >= 0) { const f = E[(on + n - 1) % n], e = E[on], d = (e.p[0] - f.p[0]) * -f.t[1] + (e.p[1] - f.p[1]) * f.t[0]; if (Math.abs(d) < 60 || Math.min(e.l, f.l) < 300) { const k = f.l >= e.l ? f : e; k.l = e.l + f.l; E.splice(E.indexOf(k === f ? e : f), 1); } else E.splice(on, 0, { t: d > 0 ? [-f.t[1], f.t[0]] : [f.t[1], -f.t[0]], l: Math.abs(d), w: 0, p: e.p.slice() }); continue; }
      let worst = -1, w = 0; for (let i = 0; i < n; i++) { const a = V[i], b = V[(i + 1) % n], s = (b[0] - a[0]) * E[i].t[0] + (b[1] - a[1]) * E[i].t[1]; if (s < 0.5 && (worst < 0 || s < w)) { w = s; worst = i; } } if (worst >= 0) { E.splice(worst, 1); continue; }
      res.push(V.map(q => [Math.round(q[0]), Math.round(q[1])])); ok = true; break;
    } if (!ok && area([p0]) > 0.3) return null; // a chip that small just goes
  } return mend(res.map(tidy).filter(p => p.length > 2));
}
// Loops that cross themselves or each other, as they do after moving the walls of a narrow neck: cut at the crossings and tied anew; what is turned inside out drops away.
export function mend(loops) { return loops.length && crossed(loops) ? clean(loops) : loops; }
// Calls f(i, j) for every two edges whose boxes come within a millimetre of each other. Sorted by their left end, so that each edge only looks at those that begin before it ends.
function pairs(E, f) {
  const n = E.length, x0 = new Float64Array(n), x1 = new Float64Array(n), z0 = new Float64Array(n), z1 = new Float64Array(n), o = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.min(E[a][0], E[a][2]) - Math.min(E[b][0], E[b][2]) || a - b); for (let u = 0; u < n; u++) { const e = E[o[u]]; x0[u] = Math.min(e[0], e[2]); x1[u] = Math.max(e[0], e[2]) + 1; z0[u] = Math.min(e[1], e[3]); z1[u] = Math.max(e[1], e[3]) + 1; }
  for (let u = 0; u < n; u++) { const end = x1[u], lo = z0[u], hi = z1[u]; for (let v = u + 1; v < n && x0[v] <= end; v++) if (z0[v] <= hi && z1[v] >= lo) f(o[u], o[v]); }
}
// What loops that lie across each other enclose together: every edge is cut where it meets another one, and only those stay that have the shape on one side alone. A place belongs to the shape when more loops run round it to the left than to the right, so holes and what is turned inside out drop out by themselves.
export function clean(loops, least = 0.3) {
  const E = edgesOf(loops).filter(e => e[0] !== e[2] || e[1] !== e[3]), at = E.map(() => []), [, lo, , hi] = box(loops), on = (i, x, z) => { const [ax, az, bx, bz] = E[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, k = ((x - ax) * dx + (z - az) * dz) / L; if (k > 0 && k < 1 && Math.abs((x - ax) * dz - (z - az) * dx) < 0.6 * Math.sqrt(L) && (x !== ax || z !== az) && (x !== bx || z !== bz)) at[i].push([k, [x, z]]); };
  const rows = (list, za, zb) => { const N = Math.max(1, Math.min(400, list.length >> 2)), H = (hi - lo + 2) / N, R = Array.from({ length: N }, () => []), row = z => Math.max(0, Math.min(N - 1, Math.floor((z - lo + 1) / H))); list.forEach((e, i) => { const a = za(e), b = zb(e); for (let k = row(Math.min(a, b) - 1), l = row(Math.max(a, b) + 1); k <= l; k++) R[k].push(i); }); return { R, row }; };
  pairs(E, (i, j) => { const [ax, az, bx, bz] = E[i], [cx, cz, dx, dz] = E[j]; on(i, cx, cz); on(i, dx, dz); on(j, ax, az); on(j, bx, bz); const ux = bx - ax, uz = bz - az, vx = dx - cx, vz = dz - cz, d = ux * vz - uz * vx; if (Math.abs(d) < 1e-6) return; const s = ((cx - ax) * vz - (cz - az) * vx) / d, t = ((cx - ax) * uz - (cz - az) * ux) / d; if (s <= 0 || s >= 1 || t <= 0 || t >= 1) return; const p = [Math.round(ax + ux * s), Math.round(az + uz * s)]; at[i].push([s, p]); at[j].push([t, p]); });
  const seg = new Map(); E.forEach(([ax, az, bx, bz], i) => { let p = [ax, az]; for (const q of [...at[i].sort((u, v) => u[0] - v[0]).map(u => u[1]), [bx, bz]]) { if (q[0] === p[0] && q[1] === p[1]) continue; const f = p[0] < q[0] || p[0] === q[0] && p[1] < q[1], u = f ? p : q, v = f ? q : p, k = key(u) + ':' + key(v), o = seg.get(k); if (o) o[2] += f ? 1 : -1; else seg.set(k, [u, v, f ? 1 : -1]); p = q; } });
  const S = [...seg.values()].filter(q => q[2]), by = rows(S, q => q[0][1], q => q[1][1]), round = (x, z) => { let w = 0; for (const i of by.R[by.row(z)]) { const u = S[i][0], v = S[i][1]; if ((u[1] > z) !== (v[1] > z) && u[0] + (z - u[1]) * (v[0] - u[0]) / (v[1] - u[1]) > x) w += v[1] > u[1] ? S[i][2] : -S[i][2]; } return w; };
  const keep = []; for (const [u, v, m] of S) { const l = Math.hypot(v[0] - u[0], v[1] - u[1]), nx = -(v[1] - u[1]) / l * 0.23, nz = (v[0] - u[0]) / l * 0.23, x = (u[0] + v[0]) / 2, z = (u[1] + v[1]) / 2, right = round(x - nx, z - nz), left = right + m; if (left > 0 && right <= 0) keep.push([...u, ...v]); else if (right > 0 && left <= 0) keep.push([...v, ...u]); }
  return sew(keep).filter(p => Math.abs(area([p])) > least);
}
// What is left of a shape without a loop that may lie across its border at any angle, and a shape together with one.
export const less = (loops, p) => clean([...loops, area([p]) > 0 ? p.slice().reverse() : p]), fuse = (loops, p) => clean([...loops, area([p]) > 0 ? p : p.slice().reverse()]);
// What lies deeper than d behind every wall. Slower than inset(), but it holds where whole wings and necks of the shape vanish.
function shrink(loops, d) {
  let slant = false; const bands = []; for (const p of loops) for (let i = 0, n = p.length; i < n; i++) {
    const z = p[(i + n - 1) % n], a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n], u = way(z, a), t = way(a, b), v = way(b, c), more = (e, f) => { const x = e[0] * f[1] - e[1] * f[0]; return 7 + (x < -0.02 ? Math.min(d, d * Math.tan(Math.atan2(-x, e[0] * f[0] + e[1] * f[1]) / 2)) : 0); }, m = [-t[1], t[0]], at = (q, k, o) => [q[0] + t[0] * k + m[0] * o, q[1] + t[1] * k + m[1] * o], k0 = -more(u, t), k1 = more(t, v), q = tidy([at(a, k0, -10), at(b, k1, -10), at(b, k1, d), at(a, k0, d)].map(w => w.map(Math.round)));
    if (q.length > 2) bands.push(area([q]) > 0 ? q.reverse() : q); if (Math.abs(t[0]) >= 1e-6 && Math.abs(t[1]) >= 1e-6) slant = true; } const s = clean([...loops, ...bands]); return slant ? smooth(s, 40) : s;
}
// The shape d behind every wall by the quick way if it is right, else by the sure one. Judged on points all over the floor.
export function deeper(loops, d) {
  const b = box(loops), step = Math.max(600, Math.sqrt((b[2] - b[0]) * (b[3] - b[1])) / 70), E = []; for (const p of loops) for (let i = 0, n = p.length; i < n; i++) { const z = p[(i + n - 1) % n], a = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n], u = way(z, a), t = way(a, c), v = way(c, e), more = (g, f) => { const x = g[0] * f[1] - g[1] * f[0]; return x < -0.02 ? Math.min(1, Math.tan(Math.atan2(-x, g[0] * f[0] + g[1] * f[1]) / 2)) : 0; }; E.push([a[0], a[1], t[0], t[1], Math.hypot(c[0] - a[0], c[1] - a[1]), more(u, t), more(t, v)]); }
  const near = (x, z, w) => { for (const [ax, az, tx, tz, L, k0, k1] of E) { const o = (z - az) * tx - (x - ax) * tz; if (o < 0 || o > w) continue; const s = (x - ax) * tx + (z - az) * tz; if (s >= -k0 * w && s <= L + k1 * w) return true; } return false; }, pts = []; for (let x = b[0] + step / 2; x < b[2]; x += step) for (let z = b[1] + step / 2; z < b[3]; z += step) if (holds(loops, x, z)) { const n = near(x, z, d - 90); if (n || !near(x, z, d + 90)) pts.push([x, z, !n]); }
  const wrong = s => { let n = 0; for (const [x, z, on] of pts) if (holds(s, x, z) !== on) n++; return n; }, q = inset(loops, () => d) ?? [], e = wrong(q); if (e < 2) return q; const s = shrink(loops, d); return wrong(s) < e ? s : q;
}
const way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
// Takes steps of less than tol out of straight walls: the shorter stretch moves into the line of the longer one.
export function smooth(loops, tol = 60) {
  return loops.map(p0 => { let p = p0.map(q => q.slice()); for (let round = 0; round < 60 && p.length > 4; round++) { let hit = false; for (let i = 0; i < p.length && !hit; i++) { const n = p.length, z = p[(i + n - 1) % n], a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l >= tol) continue; const L0 = Math.hypot(a[0] - z[0], a[1] - z[1]) || 1, L1 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, t = L0 > L1 ? [(a[0] - z[0]) / L0, (a[1] - z[1]) / L0] : [(c[0] - b[0]) / L1, (c[1] - b[1]) / L1]; if (((a[0] - z[0]) * (c[0] - b[0]) + (a[1] - z[1]) * (c[1] - b[1])) / L0 / L1 < 0.999) continue;
    const d = -(b[0] - a[0]) * t[1] + (b[1] - a[1]) * t[0], sh = [-t[1] * d, t[0] * d]; if (L0 > L1) { c[0] = Math.round(c[0] - sh[0]); c[1] = Math.round(c[1] - sh[1]); p.splice((i + 1) % n, 1); } else { z[0] = Math.round(z[0] + sh[0]); z[1] = Math.round(z[1] + sh[1]); p.splice(i, 1); } hit = true; } if (!hit) break; } const q = tidy(p); return q.length > 2 && Math.abs(area([q]) - area([p0])) < Math.abs(area([p0])) * 0.03 ? q : p0; });
}
// Does any pair of edges cross?
export function crossed(loops) { const E = edgesOf(loops), o = (px, pz, qx, qz, rx, rz) => Math.sign((qx - px) * (rz - pz) - (qz - pz) * (rx - px)); let hit = false; pairs(E, (i, j) => { if (hit) return; const [ax, az, bx, bz] = E[i], [cx, cz, dx, dz] = E[j]; hit = o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0; }); return hit; }

// A shape on a grid of small squares, for measuring widths and areas quickly. at(i, j) is 1 inside.
export class Grid {
  constructor(loops, step = 50, b = box(loops)) {
    this.step = step; this.x0 = Math.floor(b[0] / step) * step; this.z0 = Math.floor(b[1] / step) * step; this.w = Math.ceil((b[2] - this.x0) / step) + 1; this.h = Math.ceil((b[3] - this.z0) / step) + 1; const a = this.a = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) { const z = this.z0 + (j + 0.5) * step, xs = []; for (const p of loops) for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][1] > z) !== (p[k][1] > z)) xs.push((p[k][0] - p[i][0]) * (z - p[i][1]) / (p[k][1] - p[i][1]) + p[i][0]); xs.sort((q, r) => q - r); for (let i = 0; i + 1 < xs.length; i += 2) { const s = Math.max(0, Math.ceil((xs[i] - this.x0) / step - 0.5)), e = Math.min(this.w, Math.ceil((xs[i + 1] - this.x0) / step - 0.5)); for (let q = s; q < e; q++) a[j * this.w + q] = 1; } }
  }
  col(x) { return Math.floor((x - this.x0) / this.step); } row(z) { return Math.floor((z - this.z0) / this.step); }
  // The part of this raster where other loops lie, as a raster of its own: its square i, j is square i + i0, j + j0 here. null: they lie beside it.
  window(loops) { const b = box(loops), i0 = Math.max(0, this.col(b[0])), j0 = Math.max(0, this.row(b[1])), i1 = Math.min(this.w - 1, this.col(b[2])), j1 = Math.min(this.h - 1, this.row(b[3])), s = this.step; if (i1 < i0 || j1 < j0) return null; const g = new Grid(loops, s, [this.x0 + i0 * s, this.z0 + j0 * s, this.x0 + i1 * s, this.z0 + j1 * s]); g.i0 = i0; g.j0 = j0; return g; }
  at(x, z) { const i = this.col(x), j = this.row(z); return i >= 0 && j >= 0 && i < this.w && j < this.h ? this.a[j * this.w + i] : 0; }
}
// Squares of 0.1 m where somebody who needs this much room (mm) can stand.
function stands(loops, wide) { const g = new Grid(loops, 100), { w, h } = g, R = Math.floor(wide / 200), V = w + 1, sum = new Int32Array(V * (h + 1)), ok = new Uint8Array(w * h); for (let j = 0; j < h; j++) { let r = 0; for (let i = 0; i < w; i++) { r += g.a[j * w + i]; sum[(j + 1) * V + i + 1] = sum[j * V + i + 1] + r; } } for (let j = R; j < h - R; j++) for (let i = R; i < w - R; i++) if (sum[(j + R + 1) * V + i + R + 1] - sum[(j - R) * V + i + R + 1] - sum[(j + R + 1) * V + i - R] + sum[(j - R) * V + i - R] === (2 * R + 1) ** 2) ok[j * w + i] = 1; return { g, w, h, ok }; }
// Which of some places one gets to from another one through gaps of at least this width. near: how far off (mm) one may stand and still be there. null: there is no room at the start
export function gets(loops, from, to, wide = 700, near = 400) {
  const { g, w, h, ok } = stands(loops, wide), D = Math.ceil(near / 100), spot = ([x, z]) => { const i = g.col(x), j = g.row(z); let best = -1, bd = 1e9; for (let b = Math.max(0, j - D); b <= Math.min(h - 1, j + D); b++) for (let a = Math.max(0, i - D); a <= Math.min(w - 1, i + D); a++) { const d = (a - i) ** 2 + (b - j) ** 2; if (ok[b * w + a] && d < bd && d <= D * D) { bd = d; best = b * w + a; } } return best; };
  const s = spot(from), list = [s], goal = to.map(spot); if (s < 0) return null; ok[s] = 2; while (list.length) { const q = list.pop(); for (const o of [q - 1, q + 1, q - w, q + w]) if (ok[o] === 1) { ok[o] = 2; list.push(o); } } return goal.map(q => q >= 0 && ok[q] === 2);
}
// How much of a floor (m²) one only reaches through a gap narrower than wide (mm).
export function cutoff(loops, wide = 700) {
  const { w, ok } = stands(loops, wide); let all = 0, most = 0; for (let k = 0; k < ok.length; k++) all += ok[k];
  for (let k = 0; k < ok.length; k++) if (ok[k] === 1) { let n = 0; const list = [k]; ok[k] = 2; while (list.length) { const q = list.pop(); n++; for (const o of [q - 1, q + 1, q - w, q + w]) if (ok[o] === 1) { ok[o] = 2; list.push(o); } } most = Math.max(most, n); } return (all - most) / 100;
}
