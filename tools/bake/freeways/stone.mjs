// Asphalt or concrete. An aerial photo cannot tell grey old asphalt from grey old concrete, the laser can: worn asphalt sends back 207 to 215 on the scale of the kept points, concrete 216 to 225, new asphalt 190 to 197.
//   node tools/heavy.mjs bake --as freeways --gb 2 -- node tools/bake/freeways/stone.mjs        after recipe.mjs; keeps 'stone': for every road a list of stations, 1 concrete, 0 asphalt
import { crew, keep, kept, started } from './crew.mjs'; import { Points } from './points.mjs'; import { EVERY, lineOf } from './recipe.mjs';
const SLABS = { 162: [[164, 690]], 163: [[191, 718]] }; // where photographs show what no laser saw: the bores of Broadway are laid with slabs of concrete
const middle = v => { v.sort((a, b) => a - b); return v[v.length >> 1]; };
export const ready = () => ({ R: kept('recipe'), P: new Points(20) });
export function job(id, { R, P }) {
  const r = R[id], L = lineOf(r), n = r.n, seen = Array.from({ length: n }, () => []); let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { if (r.ends[0][i] < lo) lo = r.ends[0][i]; if (r.ends[1][i] > hi) hi = r.ends[1][i]; }
  P.along(L, 0, L.length, lo, hi, (s, l, y, light, what) => { const i = Math.min(n - 1, Math.round(s / EVERY)), w = what & 7; if (w !== 1 && w !== 2 || l < r.ends[0][i] + 0.4 || l > r.ends[1][i] - 0.4 || Math.abs(y - r.y[i]) > 1.1) return; seen[i].push(light); });
  return { id, light: Float32Array.from(seen, v => v.length < 12 ? NaN : middle(v)), many: seen.reduce((s, v) => s + v.length, 0) };
}
if (started(import.meta.url)) {
  const R = kept('recipe'), ids = R.filter(Boolean).map(r => r.id), res = await crew('./stone.mjs', 'job', ids, { big: i => R[i].n, helpers: 5 }), out = new Array(R.length).fill(null); let rock = 0, all = 0, changed = 0;
  for (const o of res) if (o) { const r = R[o.id], n = r.n, near = Array.from({ length: n }, (_, i) => { const v = []; for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) if (!Number.isNaN(o.light[k])) v.push(o.light[k]); return v.length > 1 ? middle(v) : NaN; }), tone = i => (r.tone[0][i] + r.tone[1][i] + r.tone[2][i]) / 3;
    // Decks on columns are concrete unless the light says something else quite clearly.
    const say = near.map((m, i) => Number.isNaN(m) ? NaN : (m - 215.6) / 3 + (tone(i) - 0.34) / 0.12 + (r.stand[i] === 1 ? 0.6 : 0)), v = Int8Array.from(say, q => Number.isNaN(q) ? -1 : q > 0 ? 1 : 0); for (let i = 0; i < n; i++) if (v[i] < 0) { let a = i - 1, b = i + 1; while (a >= 0 && v[a] < 0) a--; while (b < n && v[b] < 0) b++; v[i] = a < 0 && b >= n ? (tone(i) > 0.30 ? 1 : 0) : a < 0 ? v[b] : b >= n || i - a < b - i ? v[a] : v[b]; }
    for (let q = 0; q < 3; q++) for (let a = 0; a < n;) { let b = a; while (b < n && v[b] === v[a]) b++; if (b - a < 7 && !(a === 0 && b === n)) v.fill(a > 0 ? v[a - 1] : v[b], a, b); a = b; } // nothing shorter than 28 m
    for (const [a, b] of SLABS[o.id] ?? []) v.fill(1, Math.ceil(a / EVERY), Math.floor(b / EVERY) + 1); out[o.id] = Uint8Array.from(v); for (let i = 0; i < n; i++) { all++; rock += v[i]; if ((tone(i) > 0.27) !== !!v[i]) changed++; } }
  keep('stone', out); console.log(`concrete ${(rock * EVERY / 1000).toFixed(1)} of ${(all * EVERY / 1000).toFixed(1)} km; told otherwise by the photo alone: ${(changed * EVERY / 1000).toFixed(1)} km`);
}
