// Where fences and walls stand between the yards of a sheet: on the lot lines with open ground on both sides, across the gaps between houses, along yards that border a street, around empty lots and tennis courts.
// y: what yard() in ../yards.mjs has found. Returns runs { a, b, kind, high, tone }: from a to b, metres.
import { dist } from '../lib.mjs'; import { rng } from '../../build/geo.mjs';
import { COURT, FENCE, SOFT } from '../../../src/world/ground/yards.js'; import { caged, local } from './cages.mjs';
const seed = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }, STEP = 0.3, RES = /^(MRES|SRES)$/;

// A rail can start on the neighbouring sheet. Rounding the two coordinates
// independently to unsigned distances would swing the end off the wall.
export function splitAtEdges(runs, box) {
  const out = [];
  for (const r of runs) {
    const { a, b } = r;
    let from = 0, to = 1;
    for (let i = 0; i < 2; i++) {
      const d = b[i] - a[i];
      if (Math.abs(d) < 1e-9) {
        if (a[i] < box[i] || a[i] > box[i + 2]) to = -1;
        continue;
      }
      const u = (box[i] - a[i]) / d, v = (box[i + 2] - a[i]) / d;
      from = Math.max(from, Math.min(u, v));
      to = Math.min(to, Math.max(u, v));
    }
    if (to <= from) continue;
    if (from === 0 && to === 1) { out.push(r); continue; }
    const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if ((to - from) * dist(a, b) >= 0.06) out.push({ ...r, a: at(from), b: at(to) });
  }
  return out;
}

export function fences(y) {
  const { lots, lotOf, house, open, place, parked, builtOn, at, cell, drives, courts, common } = y, N = open.length, done = new Uint16Array(N), W = y.W, out = [], tally = { side: 0, gate: 0, street: 0, vacant: 0, court: 0 }, SIDE = 1, STREET = 2;
  const use = l => { const u = (l.parcels ?? []).map(p => p.use); return u.some(v => RES.test(v)) ? 'home' : u.some(v => /^(COM|IND)/.test(v)) ? 'trade' : 'other'; }, pick = (rand, list) => { let t = rand() * list.reduce((a, q) => a + q[1], 0); for (const [k, w] of list) if ((t -= w) < 0) return k; return list[0][0]; };
  // Open country: a slope with grass or brush on both sides of a lot line belongs to nobody who would fence it; where no home is near, one side is enough (a road or a path through a park).
  const wild = (x, z) => { const o = at(x, z), v = o < 0 ? 0 : y.id[o]; return v >= SOFT && y.soft[(v - SOFT) * 6 + 4] === 1; }, country = (x, z, nx, nz, homes) => { const a = wild(x + nx * 1.6, z + nz * 1.6), b = wild(x - nx * 1.6, z - nz * 1.6); return homes ? a && b : a || b || wild(x + nx * 5, z + nz * 5) || wild(x - nx * 5, z - nz * 5); };
  // Nobody builds a fence down a cliff: a lot line ends where the ground falls by more than six in ten.
  const cliff = (x, z) => { const o = at(x, z), i = o % W; if (o < 2 * W || o >= N - 2 * W || i < 2 || i > W - 3) return false; return Math.hypot((y.high(o + 2) - y.high(o - 2)) / (4 * y.rx), (y.high(o + 2 * W) - y.high(o - 2 * W)) / (4 * y.rz)) > 0.6; };
  lots.forEach((l, n) => { l.use1 = l.south && l.small ? 'home' : use(l); l.vacant = builtOn[n] * cell < 12; });
  const taken = (x, z, me) => { const o = at(x, z); if (o < 0) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = done[o + b * W + a]; if (v && v !== me) return true; } return false; }, street = o => place[o] === 1 || place[o] === 0 || place[o] === 5, gapAt = (x, z, more = 0) => drives.some(d => Math.abs(d[0] - x) < 12 && Math.abs(d[1] - z) < 12 && Math.hypot(d[0] - x, d[1] - z) < d[2] + 2.2 + more);
  // How far each house stands back from its street: the strip in front of it is open ground.
  const back = new Float32Array(lots.length).fill(99); for (let o = 0; o < N; o++) if (house[o] && lotOf[o]) back[lotOf[o] - 1] = Math.min(back[lotOf[o] - 1], y.dWalk[o] * y.rx); const before = (o, a, b) => { const s = Math.max(back[a - 1] < 20 ? back[a - 1] : 0, back[b - 1] < 20 ? back[b - 1] : 0); return y.dWalk[o] * y.rx < s + 0.4; };
  lots.forEach((l, n) => { const me = n + 1, marks = []; for (const poly of l.shape) for (const ring of poly) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = dist(a, b); if (len < 0.6) continue; const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len; let nx = -dz, nz = dx, probe = at((a[0] + b[0]) / 2 + nx * 0.9, (a[1] + b[1]) / 2 + nz * 0.9), other = at((a[0] + b[0]) / 2 - nx * 0.9, (a[1] + b[1]) / 2 - nz * 0.9); if (probe < 0 || other < 0) continue; if (lotOf[probe] !== me && lotOf[other] === me) { nx = -nx; nz = -nz; } else if (lotOf[probe] !== me) continue;
    // every 30 cm: what lies on this side, what on the other
    const m = Math.max(2, Math.round(len / STEP)), S = []; for (let k = 0; k <= m; k++) { const s = len * k / m, x = a[0] + dx * s, z = a[1] + dz * s, o = at(x, z), p = at(x + nx * 0.85, z + nz * 0.85), q = at(x - nx * 0.85, z - nz * 0.85); let c = 0, to = 0; if (o >= 0 && p >= 0 && q >= 0 && !house[o] && open[p] && place[p] !== 4 && lotOf[p] === me && !(common[p] && (common[q] || street(q)))) { if (street(q)) c = STREET; else if (open[q] && lotOf[q] && lotOf[q] !== me && place[q] !== 4) { const e = lots[lotOf[q] - 1]; to = lotOf[q]; c = l.together?.includes(e.lot) || common[p] && e.use1 !== 'home' || common[q] && l.use1 !== 'home' || taken(x, z, me) || (l.use1 === 'home' || e.use1 === 'home') && before(o, me, to) ? 0 : SIDE; } } S.push({ s, x, z, c, to }); }
    for (let k = 1; k < m; k++) if (!S[k].c && S[k - 1].c && S[k + 1].c === S[k - 1].c && !house[at(S[k].x, S[k].z)]) { S[k].c = S[k - 1].c; S[k].to = S[k - 1].to; }
    for (let k = 0; k <= m;) { if (!S[k].c) { k++; continue; } let e = k; while (e < m && S[e + 1].c === S[k].c && (S[k].c !== SIDE || S[e + 1].to === S[k].to)) e++; const run = [k, e], c = S[k].c; k = e + 1; let s0 = S[run[0]].s, s1 = S[run[1]].s;
      // up to the wall it ends at
      const wall = (s, d) => { for (let t = 0; t < 1.3; t += 0.15) { const o = at(a[0] + dx * (s + d * t), a[1] + dz * (s + d * t)); if (o >= 0 && house[o]) return t; } return -1; }, w0 = wall(s0, -1), w1 = wall(s1, 1); if (w0 >= 0) s0 -= w0 + 0.25; else s0 = Math.max(0, s0 - 0.15); if (w1 >= 0) s1 += w1 + 0.25; else s1 = Math.min(len, s1 + 0.15); const L = s1 - s0, mid = (s0 + s1) / 2, mx = a[0] + dx * mid, mz = a[1] + dz * mid; if (L < (w0 >= 0 && w1 >= 0 || S[run[0] - 1]?.c || S[run[1] + 1]?.c ? 0.5 : 1.2) || y.apart && y.apart(mx, mz) < 9) continue; // no odd ends, and none in the front gardens made by hand
     
      const nb = c === SIDE ? lots[S[run[0]].to - 1] : null, key = nb ? [String(l.lot), String(nb.lot)].sort().join('|') : `${l.lot}|street`, R = rng(seed(key)); let kind = -1, high = 1.85, what = '', lone = 0, asked = 0; for (let s = s0 + 0.3; s < s1; s += 0.9) { asked++; if (country(a[0] + dx * s, a[1] + dz * s, nx, nz, l.use1 === 'home' || nb?.use1 === 'home')) lone++; } if (lone * 2 > asked) continue;
      if (c === SIDE) { const homes = l.use1 === 'home' && nb.use1 === 'home', bare = l.vacant || nb.vacant, big = l.area > 2500 && nb.area > 2500; if (parked[at(mx + nx * 2, mz + nz * 2)] && parked[at(mx - nx * 2, mz - nz * 2)]) continue; kind = homes && !bare ? pick(R, [[FENCE.BOARDS, 60], [FENCE.LATTICE, 24], [FENCE.WALL, 8], [FENCE.MESH, 5], [FENCE.BARS, 2]]) : bare ? pick(R, [[FENCE.MESH, 5], [FENCE.BOARDS, 4], [FENCE.WALL, 2]]) : l.use1 === 'home' || nb.use1 === 'home' ? pick(R, [[FENCE.BOARDS, 5], [FENCE.WALL, 5], [FENCE.MESH, 2]]) : pick(R, big ? [[FENCE.MESH, 3], [-1, 6]] : [[FENCE.WALL, 4], [FENCE.MESH, 5], [-1, 2]]); high = kind === FENCE.WALL ? 1.5 + R() * 0.9 : kind === FENCE.MESH ? 1.8 + (R() < 0.3 ? 0.6 : 0) : 1.65 + R() * 0.45; what = 'side'; }
      else if (L < 3.4 && w0 >= 0 && w1 >= 0) { if (L < 0.7) continue; kind = R() < 0.86 ? FENCE.GATE : FENCE.BARS; high = 1.95 + R() * 0.4; what = 'gate'; } // the way past the house, shut
      else { // does the ground behind it end at a house of the same lot? Then it is a front garden, and those are open.
        let hit = 0, tries = 0; for (let t = s0 + 0.5; t < s1; t += 1.5) { tries++; for (let d = 1; d < 14; d += 0.6) { const o = at(a[0] + dx * t + nx * d, a[1] + dz * t + nz * d); if (o < 0 || lotOf[o] !== me) break; if (house[o]) { hit++; break; } } } const front = hit / tries > 0.4, lot = parked[at(mx + nx * 2.5, mz + nz * 2.5)]; if (l.small && !front) { kind = R() < 0.78 ? FENCE.BOARDS : FENCE.WALL; high = 1.75 + R() * 0.4; what = 'street'; } else if (lot) { kind = pick(R, [[-1, 45], [FENCE.MESH, 30], [FENCE.CURB, 18], [FENCE.BARS, 7]]); high = kind === FENCE.CURB ? 0.45 + R() * 0.3 : kind === FENCE.BARS ? 1.5 : 1.8 + R() * 0.6; what = 'street'; } else if (l.vacant && l.area > 60 && l.area < 9000 && l.use1 !== 'other') { kind = pick(R, [[FENCE.MESH, 7], [FENCE.BOARDS, 2], [-1, 1]]); high = 1.8 + R() * 0.6; what = 'vacant'; } }
      if (kind < 0) continue; const tone = Math.floor(R() * 256), put = (p, q) => { if (q - p < 0.5) return; out.push({ a: [a[0] + dx * p, a[1] + dz * p], b: [a[0] + dx * q, a[1] + dz * q], kind, high, tone }); tally[what] += q - p; };
      if (what === 'street' || what === 'vacant') { let from = null; for (let s = s0; s <= s1 + 0.01; s += 0.3) { const x = a[0] + dx * s, z = a[1] + dz * s, shut = what === 'street' && gapAt(x, z); if (shut || s + 0.3 > s1 + 0.01) { if (from !== null) put(from, shut ? s : s1); from = null; } else from ??= s; } } else { const S = []; for (let s = s0; s <= s1 + 0.01; s += 0.5) S.push(cliff(a[0] + dx * s, a[1] + dz * s) ? 1 : 0); if (S.reduce((t, v) => t + v, 0) < 5) put(s0, s1); else { let from = null; S.forEach((v, k) => { const bad = S.slice(Math.max(0, k - 2), k + 3).reduce((t, q) => t + q, 0) > 2, s = Math.min(s1, s0 + k * 0.5); if (bad || k === S.length - 1) { if (from !== null && s - from > 2) put(from, k === S.length - 1 && !bad ? s1 : s); from = null; } else from ??= s; }); } }
      for (let s = s0; s <= s1; s += 0.3) { const o = at(a[0] + dx * s, a[1] + dz * s); if (o >= 0) marks.push(o); } } } for (const o of marks) done[o] = me; });
  // tennis courts stand in cages; so do most hard courts for ball games
  for (const c of courts) { if (!c.cage) continue; const R = rng(Math.round(c.x * 7 + c.z * 13)), hx = c.cage[0] / 2, hz = c.cage[1] / 2, P = (u, v) => { u += c.cage[2] ?? 0; v += c.cage[3] ?? 0; return [c.x + c.dx * u - c.dz * v, c.z + c.dz * u + c.dx * v]; }, OUT = [[c.dz, -c.dx], [c.dx, c.dz], [-c.dz, c.dx], [-c.dx, -c.dz]], C = [P(-hx, -hz), P(hx, -hz), P(hx, hz), P(-hx, hz)], gate = Math.floor(R() * 4), tone = Math.floor(R() * 256); for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], len = dist(a, b), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len; let from = null; for (let s = 0; s <= len + 0.01; s += 0.5) { const x = a[0] + dx * s, z = a[1] + dz * s, o = at(x, z), beside = courts.some(q => q !== c && q.cage && caged(q, x + OUT[i][0] * 0.5, z + OUT[i][1] * 0.5, 0.05)) /* another court goes on just behind it */, shut = o < 0 || !open[o] || beside || i === gate && Math.abs(local(c, x, z)[i % 2]) < 0.7; if (shut || s + 0.5 > len + 0.01) { if (from !== null && s - from > 0.9) { out.push({ a: [a[0] + dx * from, a[1] + dz * from], b: shut ? [x, z] : b, kind: FENCE.MESH, high: c.high, tone }); tally.court += s - from; } from = null; } else from ??= s; } } }
  // and a net hangs across the middle of those that need one
  for (const c of courts) { const more = c.code === COURT.TENNIS || c.code === COURT.SINGLES ? 0.914 : c.code === COURT.PICKLEBALL ? 0.305 : 0; if (!more) continue; const h = c.B / 2 + more; out.push({ a: [c.x + c.dz * h, c.z - c.dx * h], b: [c.x - c.dz * h, c.z + c.dx * h], kind: FENCE.NET, high: more > 0.5 ? 0.99 : 0.88, tone: 0 }); }
  // cages measured by hand, each with a gate left open
  for (const k of y.known ?? []) { const P = k.ring ? [...k.ring, k.ring[0]] : k.line; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], len = dist(a, b), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, s = (k.gate[0] - a[0]) * dx + (k.gate[1] - a[1]) * dz, off = Math.abs((k.gate[0] - a[0]) * dz - (k.gate[1] - a[1]) * dx), put = (p, q) => { if (q - p > 0.4) { out.push({ a: [a[0] + dx * p, a[1] + dz * p], b: [a[0] + dx * q, a[1] + dz * q], kind: FENCE.MESH, high: k.high, tone: 200 }); tally.court += q - p; } }; if (off < 1.5 && s > 0 && s < len) { put(0, s - 0.6); put(s + 0.6, len); } else put(0, len); } }
  return { runs: out, tally };
}
