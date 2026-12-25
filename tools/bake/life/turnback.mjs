// How a train gets from the last stop of one way to the first stop of another when the rails do not simply lead on: it draws ahead past a switch until all of it is clear, changes direction and comes back over the switch; or it is turned on a turntable.
//   const K = turner(T)            T: weave(rails) of tracks.mjs
//   K.back(A, B, L, { far })       A { x, z, d: [dx, dz] } where the first way ends and how it faces there, B likewise where the second begins; L: metres of the whole train
//     → { out: numbers of points or [x, z] from A to the place where it turns, back: from there to B, d: metres in all } or null. stub: it stops at the very end of the rails and leaves the other way
//   K.table(A, B, list, { far })   list: the turntables [x, z]; → { out: … to its middle, back: from its middle …, at: [x, z], d } or null
const hyp = Math.hypot, FLAT = 0.64; // cosine of the sharpest corner a train takes

export function turner(T) {
  const { X, Z, S } = T, first = new Map(), last = new Map(); S.forEach(([a, b], s) => { (first.get(a) ?? first.set(a, []).get(a)).push(s); (last.get(b) ?? last.set(b, []).get(b)).push(s); });
  const dir = s => { const [a, b, l] = S[s]; return [(X[b] - X[a]) / l, (Z[b] - Z[a]) / l]; }, on = (s, t) => { const p = dir(s), q = dir(t); return p[0] * q[0] + p[1] * q[1] > FLAT; }, NEXT = new Map(), PREV = new Map();
  const next = s => { let l = NEXT.get(s); if (!l) NEXT.set(s, l = (first.get(S[s][1]) ?? []).filter(t => t !== (s ^ 1) && on(s, t))); return l; }, prev = s => { let l = PREV.get(s); if (!l) PREV.set(s, l = (last.get(S[s][0]) ?? []).filter(t => t !== (s ^ 1) && on(t, s))); return l; };
  const price = s => S[s][2] + (S[s][3] ? S[s][2] * 0.5 + 4 : 0); // against the way the track is used: only when there is no other
  // Dijkstra over pieces with their direction. seeds: [[piece, metres to its end]]; → Map piece → { d, from }
  const spread = (seeds, step, far) => { const best = new Map(), heap = []; const put = (s, d, from) => { const o = best.get(s); if (o && o.d <= d) return; best.set(s, { d, from }); heap.push([d, s]); let i = heap.length - 1; while (i > 0) { const j = i - 1 >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } }; for (const [s, d] of seeds) put(s, d, -1); while (heap.length) { const [d, s] = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; let i = 0; for (;;) { let m = i; for (const j of [i * 2 + 1, i * 2 + 2]) if (j < heap.length && heap[j][0] < heap[m][0]) m = j; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } if (d > best.get(s).d || d > far) continue; for (const t of step(s)) put(t, d + price(t), s); } return best; };
  const chain = (map, s) => { const l = []; for (let k = s; k !== -1; k = map.get(k).from) l.push(k); return l; }, cut = (s, u) => { const [a, , l] = S[s]; return [X[a] + (X[S[s][1]] - X[a]) * u / l, Z[a] + (Z[S[s][1]] - Z[a]) * u / l, S[s][4]]; };
  // The longest way on from the end of piece s, up to L metres: [pieces …] or null when the rails end before
  const room = (s, L, seen = new Set()) => { if (L <= 0) return []; let best = null; for (const t of next(s).sort((p, q) => S[p][3] - S[q][3])) { if (seen.has(t)) continue; seen.add(t); const r = room(t, L - S[t][2], seen); if (r) { best = [t, ...r]; break; } } return best; };
  const spots = (P, reach = 3) => T.near(P.x, P.z, P.d[0], P.d[1]).filter(q => q[2] - S[q[0]][3] * 14 < reach); // also on rails that are mostly used the other way
  return {
    back(A, B, L, { far = 1000 } = {}) {
      const from = spots(A), to = spots(B); if (!from.length || !to.length) return null; const fwd = spread(from.map(([s, u, c]) => [s, S[s][2] - u + c]), next, far), bwd = spread(to.map(([s, u, c]) => [s, u + c]), prev, far); // bwd: metres from the beginning of a piece to B
      let best = null; const seeds = new Map(from.map(q => [q[0], q[1]])), goals = new Map(to.map(q => [q[0], q[1]]));
      for (const [s, { d }] of fwd) {
        // Turned round, the train rolls back over piece s (now s ^ 1) and leaves it at the point where s began, for a piece t.
        if (d > far) continue; const r = s ^ 1;
        // the way back ends on this very piece: B lies on the stub itself
        for (const [g, u] of goals) if (g === r) { const at = S[s][2] - u /* metres of s where B is */, lead = seeds.get(s) !== undefined && fwd.get(s).from === -1 ? Math.max(0, at - seeds.get(s)) : at, more = L - (S[s][2] - at), way = room(s, more); if (!way) continue; const cost = d - S[s][2] + at + 2 * L; if (!best || cost < best.cost) best = { cost, s, way, L, rest: more, goal: g, t: -1, lead }; }
        for (const t of first.get(S[s][0]) ?? []) { if (t === s || !on(r, t) || !bwd.has(t)) continue; const q = bwd.get(t), way = room(s, L - S[s][2]); if (!way) continue; const cost = d - S[s][2] + 2 * L + q.d; if (!best || cost < best.cost) best = { cost, s, way, L, rest: L - S[s][2], goal: -1, t }; }
      }
      if (!best) return hyp(A.x - B.x, A.z - B.z) < 3 && A.d[0] * B.d[0] + A.d[1] * B.d[1] < -FLAT ? { out: [[A.x, A.z, 0]], back: [[B.x, B.z, 0]], d: 0, stub: true } : null; const o = best, out = [], pre = chain(fwd, o.s).reverse(); out.push([A.x, A.z, 0]); for (const s of pre) out.push(S[s][1]); let left = o.rest; if (left < 0) { out.pop(); out.push(cut(o.s, S[o.s][2] + left)); } else for (const s of o.way) { if (S[s][2] >= left) { out.push(cut(s, left)); left = 0; break; } out.push(S[s][1]); left -= S[s][2]; }
      const back = [out[out.length - 1]], tail = []; { let l = o.rest; if (l > 0) { const run = []; for (const s of o.way) { if (S[s][2] >= l) { run.push(S[s][0]); l = 0; break; } run.push(S[s][0]); l -= S[s][2]; } tail.push(...run.reverse()); } }
      for (const p of tail) if (p !== back[back.length - 1]) back.push(p); if (o.t >= 0) { back.push(S[o.s][0]); for (let s = o.t; s !== -1; s = bwd.get(s).from) { if (bwd.get(s).from === -1) break; back.push(S[s][1]); } } back.push([B.x, B.z, 0]); return { out, back, d: o.cost, at: out[out.length - 1] };
    },
    table(A, B, list, { far = 300 } = {}) {
      const from = spots(A, 6), to = spots(B, 6); let best = null; for (const [x, z] of list) { if (hyp(x - A.x, z - A.z) > far || hyp(x - B.x, z - B.z) > far) continue; const R = 4.2, fwd = spread(from.map(([s, u, c]) => [s, S[s][2] - u + c]), next, far), bwd = spread(to.map(([s, u, c]) => [s, u + c]), prev, far); let i = null, j = null; for (const [s, { d }] of fwd) { const b = S[s][1], e = hyp(X[b] - x, Z[b] - z); if (e < R && (!i || d + e < i.d)) i = { d: d + e, s }; } for (const [s, { d }] of bwd) { const a = S[s][0], e = hyp(X[a] - x, Z[a] - z); if (e < R && (!j || d + e < j.d)) j = { d: d + e, s }; } if (!i || !j) continue; if (!best || i.d + j.d < best.d) best = { d: i.d + j.d, i: i.s, j: j.s, at: [x, z], fwd, bwd }; }
      if (!best) return null; const [cx, cz] = best.at, clear = p => typeof p !== 'number' || hyp(X[p] - cx, Z[p] - cz) > 0.4, out = [[A.x, A.z, 0], ...chain(best.fwd, best.i).reverse().map(s => S[s][1])].filter(clear), back = [S[best.j][0]]; for (let s = best.j; bwdNext(best.bwd, s) !== -1; s = bwdNext(best.bwd, s)) back.push(S[s][1]); return { out: [...out, [cx, cz, 0]], back: [[cx, cz, 0], ...back.filter(clear), [B.x, B.z, 0]], at: best.at, d: best.d };
    } };
}
const bwdNext = (map, s) => map.get(s).from;
