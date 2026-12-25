// The cross section of a street that runs in a cut, read from raw laser points: where its kerbs are, how wide the walks behind them, where the walls of the cut stand, how high they and the ground behind them are.
//   const X = new Cut(P, L)        X.at(s) gives for both sides { kerb, up, rim, how, top, bank } in metres beside the line and over the road, y the road's height
//   how: 'wall' the ground behind lies higher · 'drop' a raised strip, the other roadway behind it · 'post' a barrier between two roadways of one height · '' nothing found
const D = 0.15, WIDE = 15, N = Math.round(2 * WIDE / D);
const med = (v, q = 0.5) => { if (!v.length) return NaN; v.sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.floor(v.length * q))]; };
export class Cut {
  constructor(P, L) { this.n = Math.ceil(L.length); this.bins = Array.from({ length: this.n }, () => null); P.along(L, 0, L.length, -WIDE, WIDE, (s, l, y, light, what) => { if ((what & 7) === 3 || !(what & 16)) return; const i = Math.min(this.n - 1, s | 0), j = Math.floor((l + WIDE) / D); if (j >= 0 && j < N) ((this.bins[i] ??= Array.from({ length: N }, () => []))[j]).push(y); }); }
  // Heights across, every 15 cm, from the points of a few metres before and behind.
  row(s, half = 2.5) { const H = Array.from({ length: N }, () => []); for (let i = Math.max(0, Math.floor(s - half)); i < Math.min(this.n, Math.ceil(s + half)); i++) { const b = this.bins[i]; if (b) for (let j = 0; j < N; j++) for (const y of b[j]) H[j].push(y); } return { low: H.map(v => v.length > 2 ? med(v, 0.4) : NaN), high: H.map(v => v.length > 2 ? med(v, 0.9) : NaN) }; }
  at(s, half = 2.5) {
    const { low, high } = this.row(s, half), bin = l => Math.max(0, Math.min(N - 1, Math.floor((l + WIDE) / D))), y = med(low.slice(bin(-1.5), bin(1.5)).filter(v => !Number.isNaN(v))), o = { y, kerb: [NaN, NaN], up: [0, 0], rim: [NaN, NaN], how: ['', ''], top: [0, 0], bank: [NaN, NaN], low };
    for (const f of [0, 1]) { const d = f ? 1 : -1, h = u => low[bin(u * d)], mean = (a, b) => med(Array.from({ length: Math.round((b - a) / D) + 1 }, (_, k) => h(a + k * D)).filter(v => !Number.isNaN(v))); let kerb = null;
      for (let u = 1.2; u < WIDE - 2; u += D) { const here = mean(u - 0.6, u - D), next = mean(u + D, u + 0.6), far = mean(u + 0.6, u + 1.35), jump = next - here; if (Number.isNaN(here)) continue;
        const wall = Math.max(Number.isNaN(next) ? -9 : jump, Number.isNaN(far) ? -9 : far - here); if (wall > 0.75 && (Number.isNaN(h(u)) || h(u) - here > 0.4)) { let t = 0; for (let q = 0; q < 1.1; q += D) { const v = high[bin((u + q) * d)]; if (!Number.isNaN(v)) t = Math.max(t, v - y); } const back = mean(u + 1.2, u + 2.6); if (!Number.isNaN(back) && Math.abs(back - here) < 0.4) { o.how[f] = 'post'; o.rim[f] = u * d; o.top[f] = t; break; } o.how[f] = 'wall'; o.rim[f] = u * d; o.top[f] = t; o.bank[f] = back - y; break; }
        if (!kerb && jump > 0.075 && jump < 0.75 && far - here > 0.06) { let w = u; while (w < u + 0.6 && !(h(w) - here > jump * 0.45)) w += D; kerb = [w, far - here]; o.kerb[f] = w * d; o.up[f] = far - here; u = w + 0.3; continue; }
        if (kerb && u > kerb[0] + 0.7 && jump < -0.075) { o.how[f] = 'drop'; o.rim[f] = u * d; break; } } }
    return o; }
}
