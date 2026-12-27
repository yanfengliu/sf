// The streets beyond the county line, in Daly City and Bayshore. The city's lists of lamps and wires end there, so they stand by rule along the streets that OpenStreetMap knows:
// steel poles in Westlake and wherever the hills were built over later, wooden poles with a lamp on every second one and their lines in the old quarters around Mission Street.
import { toLocal } from '../../data/lib.mjs'; import { dist } from '../lib.mjs';
export const COUNTY = toLocal(-122.45, 37.7083)[1]; const OLD = toLocal(-122.4695, 37.7)[0], STREET = /^(residential|tertiary|secondary|primary|unclassified)$/, WIDE = /^(secondary|primary)$/;
const UNLIT = /Guadalupe Canyon|Radio Road|^Tunnel Avenue$/, LATER = /South Hill|Rolling|Pointe|Carter|Saddleback|Steve Courter|Mission Blue|Ridge|Summit/, ENDS = 10, STEEL = 50, WOOD = 76; // metres between lamps
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 2 ** 32; }, key = q => Math.round(q[0] * 4) + ',' + Math.round(q[1] * 4);

export function southern({ roads, lights }) {
  const ways = roads.filter(r => STREET.test(r.kind) && r.line?.length > 1 && !r.tunnel && !r.bridge && r.line.some(q => q[1] > COUNTY)), meets = new Map(); for (const w of ways) for (const k of new Set(w.line.map(key))) meets.set(k, (meets.get(k) ?? 0) + 1);
  const cells = new Map(), cell = (x, z) => Math.floor(x / 32) * 100003 + Math.floor(z / 32); for (const l of lights) if (l.z > COUNTY - 80) { const k = cell(l.x, l.z); (cells.get(k) ?? cells.set(k, []).get(k)).push([l.x, l.z]); }
  const lit = (x, z) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const q of cells.get(Math.floor(x / 32 + i) * 100003 + Math.floor(z / 32 + k)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < 28) return true; return false; };
  const streets = [], lamps = []; for (const w of ways) {
    const cuts = [0]; for (let i = 1; i < w.line.length - 1; i++) if (meets.get(key(w.line[i])) > 1) cuts.push(i); cuts.push(w.line.length - 1);
    for (let c = 1; c < cuts.length; c++) {
      const line = w.line.slice(cuts[c - 1], cuts[c] + 1), cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + dist(line[i - 1], line[i])); const len = cum.at(-1); if (len < 24) continue; const mid = line[line.length >> 1]; if (mid[1] < COUNTY + 6) continue;
      const name = w.name ?? '', wide = WIDE.test(w.kind), wood = !wide && mid[0] > OLD && !LATER.test(name) && w.kind !== 'unclassified', cls = wide ? 'arterial' : w.kind === 'tertiary' ? 'collector' : 'residential', cnn = `${w.id}/${c}`;
      streets.push({ cnn, name, class: cls, kind: 'street', way: w.way ?? 'both', a: key(line[0]), b: key(line.at(-1)), line, hood: 'Daly City', wood }); if (UNLIT.test(name)) continue;
      const on = u => { let i = 1; while (i < line.length - 1 && cum[i] < u) i++; const l = cum[i] - cum[i - 1] || 1, t = (u - cum[i - 1]) / l, d = [(line[i][0] - line[i - 1][0]) / l, (line[i][1] - line[i - 1][1]) / l]; return [line[i - 1][0] + d[0] * l * t, line[i - 1][1] + d[1] * l * t, d]; };
      const single = w.way && w.way !== 'both', half = Math.min(11, (w.lanes || (wide ? 4 : 2)) * 1.65 + (wide ? 1 : 2.4)), gap = wood ? WOOD : STEEL, n = Math.max(1, Math.round((len - ENDS) / gap)), step = (len - ENDS) / n, own = hash(name || w.id) < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) for (const side of wide && !single ? [1, -1] : [single ? w.way === 'against' ? -1 : 1 : wood ? own : i % 2 ? -own : own]) {
        const u = Math.min(len - 6, ENDS + i * step + (wide && side < 0 ? step / 2 : 0)), [x, z, d] = on(u), p = [x - d[1] * side * half, z + d[0] * side * half]; if (p[1] < COUNTY || lit(...p)) continue;
        lamps.push({ id: `${cnn}/${i}${side > 0 ? 'r' : 'l'}`, x: p[0], z: p[1], sure: 'rule', use: 'lamp', line: 0, pole: wood ? 'wood' : 'steel', form: '', looks: [], watts: wide ? 150 : 70, cnn, name, cls, hood: 'Daly City', to: [x, z], over: wood });
      }
    }
  }
  return { streets, lamps };
}
