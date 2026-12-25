// The city's public stairways. Where the open map draws steps, flights and landings climb the hill: as many risers as the map counted, or as many as the ground asks for,
// a low sloping cheek on both sides of longer flights, and solid sides down into the earth. The treads join the ground that people walk on.
import { GROUND as M } from '../heights.js';
import { PATH, lines } from './facts.js';

const STEP = 0.1, RISER = 0.165, TREAD = 0.3, LIFT = 0.018, CHEEK = 0.16, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function stairs({ D, O, lay, inside, PLACE, say }) {
  const P = [], I = [], count = { flights: 0, risers: 0 }; // treads as triangles of their own, for whoever walks there
  lines(D.pp, D.pn, (p, i) => { if (D.pa[i * 4] === PATH.STEPS) { const q = D.pa[i * 4 + 1], w = Math.max(0.8, D.pa[i * 4 + 2] / 10); for (const run of runs(p, w / 2)) climb(run, wide(run) ?? w / 2, D.pa[i * 4 + 3] / run.share, q & 15); } });
  if (P.length) { const n = lay.P.length / 3, m = lay.I.length, a = new Float32Array(lay.P.length + P.length), b = new Uint32Array(m + I.length), k = new Uint8Array((m + I.length) / 3).fill(PLACE.WALK); a.set(lay.P); a.set(P, n * 3); b.set(lay.I); I.forEach((v, q) => { b[m + q] = v + n; }); k.set(lay.K); lay.P = a; lay.I = b; lay.K = k; }
  if (count.risers) Object.assign(say, count);

  // The parts of a stairway inside this sheet, as points every 10 cm with their direction and the highest ground across them; cut where it stops climbing and begins to fall.
  function runs(p, hw) {
    const L = [0]; for (let j = 1; j < p.length; j++) L.push(L[j - 1] + Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1])); const len = L.at(-1); if (len < 0.45) return []; const n = Math.max(3, Math.round(len / STEP)), S = []; let j = 1;
    for (let k = 0; k <= n; k++) { const s = len * k / n; while (j < p.length - 1 && L[j] < s) j++; const t = (s - L[j - 1]) / (L[j] - L[j - 1] || 1); S.push([p[j - 1][0] + (p[j][0] - p[j - 1][0]) * t, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * t]); }
    const out = []; let run = null; S.forEach(([x, z], k) => { const a = S[Math.max(0, k - 4)], b = S[Math.min(n, k + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; let y = null; if (inside(x, z) && lay.kind(x, z) !== PLACE.ROAD /* no flight goes on into a roadway */) for (const r of [0, -1, 1, -0.5, 0.5]) { const v = lay.at(x - dz * r * hw, z + dx * r * hw); if (v === null) { if (!r) break; continue; } y = y === null ? v : Math.max(y, v); } if (y === null) { run = null; return; } if (!run) out.push(run = []); run.push({ x, z, dx, dz, y }); });
    const cut = r => { if (r.length < 5) return []; const lo = Math.min(r[0].y, r.at(-1).y), hi = Math.max(r[0].y, r.at(-1).y); let at = 0, worst = 0.35; for (let k = 3; k < r.length - 3; k++) { const d = Math.max(r[k].y - hi, lo - r[k].y); if (d > worst) { worst = d; at = k; } } return at ? [...cut(r.slice(0, at + 1)), ...cut(r.slice(at))] : [r]; };
    const all = out.flatMap(cut), rise = r => Math.abs(r.at(-1).y - r[0].y), sum = all.reduce((a, r) => a + rise(r), 0); return all.filter(r => rise(r) > 0.12).map(r => { if (r[0].y > r.at(-1).y) { r.reverse(); for (const q of r) { q.dx = -q.dx; q.dz = -q.dz; } } r.share = Math.max(1, sum / rise(r)); return r; });
  }

  // Steps that lie on a sidewalk take up its whole width, a hand behind the curb. -> half of it, or null for steps of their own
  function wide(r) {
    const L = [], R = []; for (let k = 0; k < r.length; k += 5) { const q = r[k], far = sd => { let d = 0; while (d < 4 && lay.kind(q.x - q.dz * sd * (d + 0.1), q.z + q.dx * sd * (d + 0.1)) === PLACE.WALK) d += 0.1; return d; }; if (lay.kind(q.x, q.z) === PLACE.WALK) { L.push(far(-1)); R.push(far(1)); } } if (L.length < r.length / 5 * 0.7) return null;
    const mid = a => a.sort((x, y) => x - y)[Math.floor(a.length * 0.35)], a = mid(L), b = mid(R), hw = (a + b) / 2 - 0.12; if (hw < 0.5 || hw > 2.6) return null; for (const q of r) { q.x -= q.dz * (b - a) / 2; q.z += q.dx * (b - a) / 2; let y = -1e9; for (const s of [-1, 0, 1]) y = Math.max(y, lay.at(q.x - q.dz * s * hw, q.z + q.dx * s * hw) ?? -1e9); if (y > -1e8) q.y = y; } return hw;
  }

  // From the foot to the head. A flight goes on until it is well ahead of the ground, a landing until the ground has caught up.
  function climb(r, hw, known, kind) {
    const n = r.length - 1, y0 = r[0].y + LIFT, y1 = r[n].y + LIFT, rise = y1 - y0; const win = n < 45 ? Math.max(6, Math.min(10, n)) : 20; let steep = 0; for (let k = win; k <= n; k += win > 10 ? 5 : 2) steep = Math.max(steep, (r[k].y - r[k - win].y) / (win * STEP)); steep = Math.max(steep, rise / (n * STEP));
    let h = known > 1 ? clamp(rise / known, 0.1, 0.21) : steep > 0.76 ? 0.205 : steep > 0.62 ? 0.185 : RISER; const m = Math.max(1, Math.round(rise / h)); h = rise / m; const tread = Math.round(clamp(h / Math.max(steep, 0.2), steep > 0.76 ? 0.2 : 0.25 /* up a bank to somebody's door */, TREAD) / STEP * 2) / 2 * STEP, ahead = n * STEP > 12 ? 0.42 : 0.16, at = s => { const q = clamp(s / STEP, 0, n), k = Math.min(n - 1, q | 0), t = q - k, a = r[k], b = r[k + 1]; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: a.dx + (b.dx - a.dx) * t, dz: a.dz + (b.dz - a.dz) * t, y: a.y + (b.y - a.y) * t }; }, end = n * STEP;
    const T = []; let s = 0, Y = y0, left = m, from = 0; while (left > 0) { // where each riser stands
      const room = end - s; if (room <= left * tread + 0.02 || at(s + STEP).y + LIFT > Y + 0.02) { let k = 0; while (left > 0 && (k < 1 || Y - at(s).y - LIFT < ahead || end - s <= left * tread + 0.02)) { T.push({ s0: from, s1: s, y: Y }); Y += h; from = s; s = Math.min(end, s + Math.min(tread, Math.max(0.2, (end - s) / Math.max(1, left)))); left--; k++; } } else s += STEP; }
    T.push({ s0: from, s1: end, y: Y }); count.flights++; count.risers += m;
    { // Where the bank is steeper than the steps they begin to climb sooner, so that it never swallows a tread.
      const reach = []; let k = 0; for (let j = 0; j < T.length - 1; j++) { while (k < n && r[k].y + LIFT <= T[j].y + 0.03) k++; reach.push(k * STEP); } let next = end + tread; for (let j = T.length - 2; j >= 0; j--) next = reach[j] = Math.min(T[j].s1, reach[j], next - tread); for (let j = 0, least = 0; j < reach.length; j++, least += 0.17) { const s = Math.max(reach[j], Math.min(least, T[j].s1)); T[j].s1 = s; T[j + 1].s0 = s; } }
    const sub = kind === 1 ? 1 : kind === 2 ? 3 : 0, V = (q, side, y, nx, ny, nz, a, b, c, part) => O.v(q.x - q.dz * side * hw, y, q.z + q.dx * side * hw, nx, ny, nz, 0, a, b, c, 0, M.STAIR, sub, part, seed), seed = Math.floor(Math.abs(r[0].x * 7.3 + r[0].z * 3.1)) & 255;
    T.forEach((t, k) => {
      const long = t.s1 - t.s0, cuts = Math.max(1, Math.ceil(long / 0.6)); let A = null; for (let c = 0; c <= cuts; c++) { const s = t.s0 + long * c / cuts, q = at(s), back = t.s1 - s, B = [V(q, -1, t.y, 0, 1, 0, -hw, back, long, 0), V(q, 1, t.y, 0, 1, 0, hw, back, long, 0)], id = P.length / 3; for (const sd of [-1, 1]) P.push(q.x - q.dz * sd * hw, t.y, q.z + q.dx * sd * hw); if (A) { O.face(A[0], A[1], B[1], 0, 1, 0); O.face(A[0], B[1], B[0], 0, 1, 0); I.push(id - 2, id - 1, id + 1, id - 2, id + 1, id); for (const sd of [-1, 1]) side(at(s - long / cuts), q, sd, t.y); } A = B; }
      if (k) { const q = at(t.s0), lo = T[k - 1].y - 0.01, a = V(q, -1, lo, -q.dx, 0, -q.dz, -hw, 0, h, 1), b = V(q, 1, lo, -q.dx, 0, -q.dz, hw, 0, h, 1), c = V(q, 1, t.y, -q.dx, 0, -q.dz, hw, h, h, 1), d = V(q, -1, t.y, -q.dx, 0, -q.dz, -hw, h, h, 1); O.face(a, b, c, -q.dx, 0, -q.dz); O.face(a, c, d, -q.dx, 0, -q.dz); }
    });
    // down into the ground beside the treads
    function side(a, b, sd, y) { const nx = -a.dz * sd, nz = a.dx * sd, foot = q => Math.min(y, lay.at(q.x - q.dz * sd * (hw + 0.1), q.z + q.dx * sd * (hw + 0.1)) ?? q.y) - 0.25, u = (a.x * a.dx + a.z * a.dz), l = Math.hypot(b.x - a.x, b.z - a.z), v = (q, yy, al) => V(q, sd, yy, nx, 0, nz, al, yy, 9, 2), A = v(a, foot(a), u), B = v(b, foot(b), u + l), C = v(b, y, u + l), E = v(a, y, u); O.face(A, B, C, nx, 0, nz); O.face(A, C, E, nx, 0, nz); }
    if (kind === 2 || m < 5) return;
    // cheeks beside flights of four risers or more: a sloping curb over the noses of the steps
    let a = 1; while (a < T.length) { let b = a; while (b + 1 < T.length && T[b].s1 - T[b].s0 < tread * 1.6) b++; if (b - a >= 3) { const s0 = T[a].s0 - 0.12, s1 = Math.min(end, T[b].s0 + 0.2), cuts = Math.max(1, Math.ceil((s1 - s0) / 1.2)), top = s => clamp(T[a - 1].y + (s - T[a].s0 + tread * 0.5) / tread * h, T[a - 1].y, T[b].y) + 0.12; for (const sd of [-1, 1]) { let A = null; for (let c = 0; c <= cuts; c++) { const s = s0 + (s1 - s0) * c / cuts, q = at(s), y = top(s), low = Math.min(q.y, y) - 0.35, e = [hw - 0.01, hw + CHEEK].map(o => [q.x - q.dz * sd * o, q.z + q.dx * sd * o]), nx = -q.dz * sd, nz = q.dx * sd, W = (o, yy, x, n, u, v) => O.v(e[o][0], yy, e[o][1], x[0], n, x[1], 0, u, v, 9, 0, M.STAIR, sub, 2, seed), B = [W(0, low, [-nx, -nz], 0, s, low), W(0, y, [-nx, -nz], 0, s, y), W(0, y, [0, 0], 1, s, 0), W(1, y, [0, 0], 1, s, CHEEK), W(1, y, [nx, nz], 0, s, y), W(1, low, [nx, nz], 0, s, low)]; if (A) { O.face(A[0], B[0], B[1], -nx, 0, -nz); O.face(A[0], B[1], A[1], -nx, 0, -nz); O.face(A[2], B[2], B[3], 0, 1, 0); O.face(A[2], B[3], A[3], 0, 1, 0); O.face(A[4], B[4], B[5], nx, 0, nz); O.face(A[4], B[5], A[5], nx, 0, nz); } if (!A || c === cuts) { const f = A ? 1 : -1, g = [W(0, low, [q.dx * f, q.dz * f], 0, 0, low), W(1, low, [q.dx * f, q.dz * f], 0, CHEEK, low), W(1, y, [q.dx * f, q.dz * f], 0, CHEEK, y), W(0, y, [q.dx * f, q.dz * f], 0, 0, y)]; O.face(g[0], g[1], g[2], q.dx * f, 0, q.dz * f); O.face(g[0], g[2], g[3], q.dx * f, 0, q.dz * f); } A = B; } } } a = b + 1; }
  }
}
