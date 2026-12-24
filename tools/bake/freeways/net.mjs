// What of the open map belongs to the freeways: carriageways and ramps, bridges of other streets, footbridges, elevated tracks. Places in metres, x east, z south.
import { load } from '../../data/index.mjs';
export const DIR = new URL('../../../data/work/freeways/', import.meta.url);
const uniq = l => [...new Map(l.map(r => [r.id, r])).values()], FOOT = /^(footway|path|steps|cycleway|pedestrian|corridor)$/, WET = /Golden Gate Bridge|Oakland Bay Bridge/;
let kept; export function net() {
  if (kept) return kept; const roads = uniq(load('roads')), rails = uniq(load('rails')), free = [], cross = [], foot = [], rail = [];
  for (const r of roads) if (r.line) {
    if (/^motorway/.test(r.kind) || /^trunk/.test(r.kind) && (r.bridge || r.tunnel)) free.push(r);
    else if (r.bridge && r.bridge !== 'boardwalk' && !/platform|construction/.test(r.kind) && !WET.test(r.name ?? '') && !WET.test(r.more?.['bridge:name'] ?? '')) (FOOT.test(r.kind) ? foot : cross).push(r);
  }
  for (const r of rails) if ((r.bridge || r.layer > 0) && r.line && !/miniature|tram/.test(r.kind)) rail.push(r); return kept = { roads, free, cross, foot, rail };
}
// The two great bridges are models of their own; over the water nothing is measured. The Bay Bridge's own deck begins at (2565, 1664), the Golden Gate Bridge's at z = -699.
export const wet = (x, z) => x < -4900 && x > -5700 && z < -720 && z > -3300 || x > 2600 && z < 1640 && !(x > 4050 && x < 5150 && z > -1900 && z < -300);
// What is not drawn here: besides the water the far shores, whose roads no scan of ours covers.
export const beyond = (x, z) => wet(x, z) || x < -4900 && z < -720 || x > 2600 && z < 1640 || z > 11750;
export function corridors() { const { free, cross, foot, rail } = net(), out = [], add = (l, r, more) => { const line = l.map(p => [p[0], p[1]]); if (more) for (const [a, b] of [[0, 1], [line.length - 1, line.length - 2]]) { const p = line[a], q = line[b], d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, e = [p[0] + (p[0] - q[0]) / d * more, p[1] + (p[1] - q[1]) / d * more]; a ? line.push(e) : line.unshift(e); } out.push({ line, r }); };
  for (const r of free) add(r.line, 27, 0); for (const r of cross) add(r.line, 16, 30); for (const r of foot) add(r.line, 8, 12); for (const r of rail) add(r.line, 10, 40); return out; }
