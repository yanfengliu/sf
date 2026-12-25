// How high the streets lie as the page draws them: grown from its own files (src/world/ground/grow.js) and read off every half metre around the places where a road of ours meets one. The bare ground of the scan is finer; beside a cut or a bridge the two differ by up to a metre and a half.
//   node tools/heavy.mjs bake --as freeways --gb 4 -- node tools/bake/freeways/laid.mjs        writes data/work/freeways/laid.v8; again whenever the sheets' ground.bin have changed
//   const D = new Laid(); D.at(x, z, kind) height, of the wanted kind if there is any within half a metre, NaN where nothing was read · D.kind(x, z) as in grown.mjs, 255 unknown
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { unpack } from '../pack.mjs'; import { chains } from './chains.mjs'; import { crew, keep, kept, started } from './crew.mjs'; import { passes } from './crossings.mjs'; import { Line } from './points.mjs'; import { HOME, boxOf, sheetAt } from '../../../src/world/sheets.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), SIDE = 16, FINE = 0.5, N = SIDE / FINE, NONE = -32768, key = (i, k) => i * 65536 + k + 2147483648;
export class Laid {
  constructor() { this.of = new Map(kept('laid') ?? []); }
  #cell(x, z) { const i = Math.floor(x / SIDE), k = Math.floor(z / SIDE), t = this.of.get(key(i, k)); return t ? [t, Math.floor((z - k * SIDE) / FINE) * N + Math.floor((x - i * SIDE) / FINE)] : null; }
  kind(x, z) { const c = this.#cell(x, z); return c ? c[0].k[c[1]] : 255; }
  at(x, z, kind = -1) { // between the four nearest readings, those of another kind left out
    const u = x / FINE - 0.5, v = z / FINE - 0.5, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k; let s = 0, w = 0, any = 0, all = 0; for (const [p, q, m] of [[0, 0, (1 - a) * (1 - b)], [1, 0, a * (1 - b)], [0, 1, (1 - a) * b], [1, 1, a * b]]) { const c = this.#cell((i + p + 0.5) * FINE, (k + q + 0.5) * FINE); if (!c) continue; const h = c[0].h[c[1]]; if (h === NONE) continue; any += h * (m + 1e-6); all += m + 1e-6; if (kind < 0 || c[0].k[c[1]] === kind) { s += h * (m + 1e-6); w += m + 1e-6; } } return w > 1e-4 ? s / w / 100 : all > 0 ? any / all / 100 : NaN; }
}
let hand; export const ready = async () => { const { hands } = await import('../../lib/hand.mjs'); hand = await hands(); return null; };
export async function job({ sheet, tiles }) {
  const { grow } = await import('../../../src/world/ground/grow.js'), { Lay } = await import('../../../src/world/ground/lay.js'), box = boxOf(sheet), D = Object.fromEntries(Object.entries((await unpack(fs.readFileSync(path.join(ROOT, 'public/world/sheets', sheet, 'ground.bin'))))[0].data).map(([k, v]) => [k, v.array])), g = grow(D, box, hand.of(sheet)), lay = new Lay(g.lay.P, g.lay.I, g.lay.K, box), out = [];
  for (const [i, k] of tiles) { const h = new Int16Array(N * N).fill(NONE), s = new Uint8Array(N * N).fill(255); let m = 0; for (let q = 0; q < N * N; q++) { const x = i * SIDE + (q % N + 0.5) * FINE, z = k * SIDE + (Math.floor(q / N) + 0.5) * FINE, y = lay.at(x, z); if (y === null || y === undefined) continue; h[q] = Math.round(y * 100); s[q] = lay.kind(x, z); m++; } if (m) out.push([key(i, k), { h, k: s }]); }
  return out;
}
if (started(import.meta.url)) {
  (await import('../../lib/hand.mjs')).committed(); // unpacks the last commit once, before the helpers all want it
  const t0 = Date.now(), want = new Map(), near = (x, z, r) => { for (let i = Math.floor((x - r) / SIDE); i <= Math.floor((x + r) / SIDE); i++) for (let k = Math.floor((z - r) / SIDE); k <= Math.floor((z + r) / SIDE); k++) want.set(key(i, k), [i, k]); };
  for (const c of passes()) { const L = new Line(c.line, 0.01); for (let s = 0; s <= L.length; s += 6) { const p = L.at(s); near(p.x, p.z, 20); } }
  for (const c of chains()) for (const e of [0, 1]) { if ((e ? c.b : c.a)?.how !== 'street') continue; const L = new Line(c.line, 0.01), p = L.at(e ? L.length : 0), d = e ? 1 : -1; for (let u = -84; u <= 24; u += 6) { const q = u <= 0 ? L.at(Math.max(0, Math.min(L.length, (e ? L.length : 0) + u * d))) : { x: p.x + p.ux * u * d, z: p.z + p.uz * u * d }; near(q.x, q.z, 18); } }
  const by = new Map(); for (const [, [i, k]] of want) { const n = sheetAt((i + 0.5) * SIDE, (k + 0.5) * SIDE); for (const s of new Set([n, sheetAt(i * SIDE + 0.1, k * SIDE + 0.1), sheetAt(i * SIDE + SIDE - 0.1, k * SIDE + SIDE - 0.1)])) if (s && s !== HOME && fs.existsSync(path.join(ROOT, 'public/world/sheets', s, 'ground.bin'))) (by.get(s) ?? by.set(s, []).get(s)).push([i, k]); }
  const jobs = [...by].map(([sheet, tiles]) => ({ sheet, tiles })), res = await crew('./laid.mjs', 'job', jobs, { helpers: 6, big: j => j.tiles.length }), all = new Map(); for (const l of res) for (const [k, t] of l) { const o = all.get(k); if (!o) { all.set(k, t); continue; } for (let q = 0; q < N * N; q++) if (o.h[q] === NONE && t.h[q] !== NONE) { o.h[q] = t.h[q]; o.k[q] = t.k[q]; } } // tiles on the border of two sheets
  keep('laid', [...all]); console.log('sheets', jobs.length, 'tiles', all.size, 'of', want.size, ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
