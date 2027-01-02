// The shapes of index.js as own.js draws them: two heaps of plain numbers, what is solid and what is thin (leaves, sprays, hay). Made in the field's helper.
import { Geo } from '../../../../src/world/assets/landmarks/mesh.js';
import { STY } from '../../../../src/world/assets/landmarks/styles.js';
import { things } from './index.js';
import { rocks } from './island.js';
// Ropes and twigs as thin tubes, with the calls of the landmarks' thin members.
const strings = G => ({ use(col, rough) { this.col = col; this.rough = rough ?? 0.9; }, seg(x0, y0, z0, x1, y1, z1, r) { G.use(this.col, { sty: STY['zoo-wood'], rough: this.rough }); G.tube(x0, y0, z0, x1, y1, z1, r, r, 5); } });
export function make() {
  const KIND = new Map([['zoo-wood', 0], ['zoo-leaf', 1], ['zoo-stone', 2], ['zoo-hay', 3], ['zoo-spray', 4], ['zoo-crag', 5]].map(([n, k]) => [STY[n], k])), parts = [], lines = new Geo();
  things({ geo: () => new Geo(), thin: () => strings(lines), put: (name, g) => { if (g.m) parts.push(g); } }, true); if (lines.m) parts.push(lines); rocks(() => { const g = new Geo(); parts.push(g); return g; }, true);
  const kinds = parts.map(g => { const k = new Uint8Array(g.n); for (let i = 0; i < g.n; i++) { const s = g.S[i], id = s & 255 | (s >>> 13 & 7) << 8; k[i] = KIND.get(id) ?? 2; } return k; });
  return [k => k === 0 || k === 2 || k === 5, k => k === 1 || k === 3 || k === 4].map(mine => {
    const sizes = parts.map((g, j) => { let v = 0, t = 0; for (let i = 0; i < g.n; i++) if (mine(kinds[j][i])) v++; for (let i = 0; i < g.m; i += 3) if (mine(kinds[j][g.I[i]])) t += 3; return [v, t]; }), nv = sizes.reduce((a, s) => a + s[0], 0), nt = sizes.reduce((a, s) => a + s[1], 0);
    const o = { position: new Float32Array(nv * 3), normal: new Int8Array(nv * 4), uv: new Float32Array(nv * 2), aCol: new Uint8Array(nv * 4), aKind: new Uint8Array(nv * 4), index: new Uint32Array(nt), start: [], count: [], ball: [] }, N = new Uint32Array(o.normal.buffer), C = new Uint32Array(o.aCol.buffer); let v = 0, t = 0;
    parts.forEach((g, j) => { if (!sizes[j][1]) return; const to = new Int32Array(g.n), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], K = kinds[j], first = t;
      for (let i = 0; i < g.n; i++) if (mine(K[i])) { to[i] = v; for (let a = 0; a < 3; a++) { const q = o.position[v * 3 + a] = g.P[i * 3 + a]; if (q < lo[a]) lo[a] = q; if (q > hi[a]) hi[a] = q; } N[v] = g.N[i]; o.uv[v * 2] = g.U[i * 2]; o.uv[v * 2 + 1] = g.U[i * 2 + 1]; C[v] = g.K[i]; o.aKind[v * 4] = K[i]; o.aKind[v * 4 + 1] = g.S[i] >>> 16 & 255; v++; }
      for (let i = 0; i < g.m; i += 3) if (mine(K[g.I[i]])) for (let a = 0; a < 3; a++) o.index[t++] = to[g.I[i + a]]; o.start.push(first); o.count.push(t - first); o.ball.push(...lo.map((q, a) => (q + hi[a]) / 2), Math.hypot(...lo.map((q, a) => hi[a] - q)) / 2 + 0.05); });
    o.start = Uint32Array.from(o.start); o.count = Uint32Array.from(o.count); o.ball = Float32Array.from(o.ball); return o; });
}
