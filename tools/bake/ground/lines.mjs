// The lines of the open map that amend.mjs asks what is really there: streets that are driven, everything else one can drive, ride or walk on, sidewalks, and the ramps of tunnels, which the freeways' builder makes.
import fs from 'node:fs'; import path from 'node:path';
import { WORK } from '../../data/lib.mjs'; import { Segments, dist } from '../lib.mjs';

export const HAND = [1.1, 0.2]; // what people drew in the open map lies this far west and north of the laser survey, in the whole city
const DRIVEN = /^(trunk|primary|secondary|tertiary|residential|unclassified|living_street|busway)(_link)?$/, BESIDE = /^(sidewalk|crossing|access_aisle|traffic_island|link)$/;
// Roadway closed to cars is still roadway (Sunset Dunes, John F. Kennedy Promenade, Mansell Street). A mall of paving stones, a gravel path or a footway across a building site is none.
const alike = t => /^(motorway(_link)?|service|road)$/.test(t.highway) || /^(pedestrian|cycleway|track|path|footway)$/.test(t.highway) && !BESIDE.test(t.footway ?? '') && (t.surface === 'asphalt' || /^(cycleway|pedestrian)$/.test(t.highway) && (!t.surface && !/Lane|Way$|Plaza|Walk$|Alley/.test(t.name ?? '') || t.highway === 'cycleway' && t.surface === 'concrete'));
// Half the width of a street from its lanes, for places where no curb tells it.
export const halfOf = t => { const n = parseInt(t.lanes, 10) || (/^(trunk|primary|secondary)$/.test(t.highway) ? 4 : t.oneway === 'yes' ? 1 : 2), park = /residential|living_street|unclassified/.test(t.highway) ? 1.6 : 0.6; return Math.max(3, Math.min(12, n * 1.62 + park)); };
let all = null;
export function mapLines(osm = null) {
  if (all) return all; const ways = (osm ?? JSON.parse(fs.readFileSync(path.join(WORK, 'osm/city.json')))).ways.filter(w => w.p.length > 1), L = w => ({ id: w.id, t: w.t, hw: halfOf(w.t), p: w.p.map(q => [q[0] + HAND[0], q[1] + HAND[1]]) }), under = w => w.t.tunnel === 'yes' || w.t.tunnel === 'building_passage', over = w => /^(yes|viaduct)$/.test(w.t.bridge ?? '');
  const streets = [], others = [], walks = [], mouths = []; for (const w of ways) { const h = w.t.highway ?? ''; if (w.t.indoor === 'yes' || under(w) || +w.t.level > 0 || +w.t.level < 0) continue; if (/^(sidewalk)$/.test(w.t.footway ?? '')) { if (!over(w)) walks.push(L(w)); } else if (over(w)) continue; else if (DRIVEN.test(h)) streets.push(L(w)); else if (h && alike(w.t)) others.push(L(w)); }
  // Where a road or a line of the Muni goes underground: from the mouth 130 metres out along whatever leads there.
  const key = q => q[0].toFixed(1) + ',' + q[1].toFixed(1), ends = new Map(), at = (q, w) => { const k = key(q); (ends.get(k) ?? ends.set(k, []).get(k)).push(w); }, big = w => DRIVEN.test(w.t.highway ?? '') || /^motorway/.test(w.t.highway ?? '') || /^(light_rail|tram|subway)$/.test(w.t.railway ?? ''); for (const w of ways) if (big(w) && !under(w)) { at(w.p[0], w); at(w.p.at(-1), w); }
  for (const w of ways) if (big(w) && under(w)) for (const e of [w.p[0], w.p.at(-1)]) { const st = [[key(e), 0]], seen = new Set(); while (st.length) { const [k, gone] = st.pop(); for (const q of ends.get(k) ?? []) { if (seen.has(q) || !!q.t.railway !== !!w.t.railway) continue; seen.add(q); const p = key(q.p[0]) === k ? q.p : q.p.slice().reverse(), keep = [p[0]]; let l = gone; for (let i = 1; i < p.length && l < 130; i++) { const s = dist(p[i - 1], p[i]), f = Math.min(1, (130 - l) / s); keep.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]); l += s; } mouths.push(keep.map(a => [a[0] + HAND[0], a[1] + HAND[1]])); if (l < 130) st.push([key(p.at(-1)), l]); } } }
  const M = new Segments(16); for (const p of mouths) M.line(p, false, 1); return all = { streets, others, walks, mouths, skip: (x, z) => !!M.near(x, z, 15).tag };
}
