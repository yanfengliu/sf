// The outline of paving in an aerial picture is frayed: leaves hang over it, their shade falls on it. What somebody has laid has smooth edges. What sticks out of a broad piece goes, what is bitten out of it closes; narrow strips and small beds, which would vanish that way, stay as they are.
//   edges({ kind, big, walk, W, mean, away, also }) → how many spots changed sides
//   kind: 1 and 2 paving, above that what grows or lies bare; big: the spots this is about; walk: streets and sidewalks, paved as well; also: pictures whose values a spot takes over with its new kind
const PASSES = 4, CORE = 0.74, NEAR = 6;
export function edges({ kind, big, walk, W, mean, away, also }) {
  const N = kind.length, paved = o => kind[o] === 1 || kind[o] === 2; let turned = 0;
  for (let pass = 0; pass < PASSES; pass++) {
    const a = new Float32Array(N), n = new Float32Array(N); for (let o = 0; o < N; o++) { if (big[o] ? !kind[o] : !walk[o]) continue; n[o] = 1; if (!big[o] || paved(o)) a[o] = 1; }
    const A = mean(mean(a, 2), 2), B = mean(mean(n, 2), 2), p = A.map((v, o) => v / Math.max(1e-3, B[o])), hard = away(p.map((v, o) => n[o] && a[o] && v > CORE ? 1 : 0), NEAR + 2), soft = away(p.map((v, o) => n[o] && !a[o] && v < 1 - CORE ? 1 : 0), NEAR + 2);
    const to = new Uint8Array(N); let some = 0; for (let o = 0; o < N; o++) { if (!big[o] || !kind[o]) continue; if (paved(o) ? p[o] < 0.47 && hard[o] <= NEAR && soft[o] <= NEAR : p[o] > 0.53 && soft[o] <= NEAR && hard[o] <= NEAR) { to[o] = paved(o) ? 2 : 1; some++; } } if (!some) break;
    // each takes the look of the nearest spot on the side it goes to
    const from = new Int32Array(N).fill(-1); let edge = []; const step = (src, o, next) => { for (const q of [o - 1, o + 1, o - W, o + W]) if (q >= 0 && q < N && to[q] && from[q] < 0 && to[q] === (paved(src) ? 1 : 2)) { from[q] = src; next.push(q); } };
    for (let o = 0; o < N; o++) if (!to[o] && big[o] && kind[o]) step(o, o, edge); while (edge.length) { const next = []; for (const o of edge) step(from[o], o, next); edge = next; }
    const list = []; for (let o = 0; o < N; o++) if (from[o] >= 0) list.push(o); const was = list.map(o => kind[from[o]]); for (const m of also) { const v = list.map(o => m[from[o]]); list.forEach((o, i) => { m[o] = v[i]; }); } list.forEach((o, i) => { kind[o] = was[i]; }); turned += list.length;
  }
  return turned;
}
