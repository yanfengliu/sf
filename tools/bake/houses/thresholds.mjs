// node --max-old-space-size=4000 tools/bake/houses/thresholds.mjs [--list 20]
// Every street door and garage of the first area with the height its sill has, for whoever makes the ground: data/work/houses/thresholds.json.
// One line: { house, kind: 'home' | 'shop' | 'garage', a: [x, z], b: [x, z] (both ends of the opening), n: [x, z] (way out), recess (metres from the leaf to the face of the wall),
//   sill (metres above the sea; for a garage its floor), before (ground 0.3 m outside the wall minus sill), inside (highest ground within the recess minus sill) }
// before and inside are measured on the ground that public/world/streets.bin draws today. Good: both at or below 0.05 everywhere. The house brings its own floor for the recess and steps where the ground lies lower.
import fs from 'node:fs';
import { unpack } from '../pack.mjs';
import { records } from '../interiors/pool.mjs';
import { raster, gridOf, heightIn } from '../../../src/world/heights.js';
import { HERO, EXT } from '../../../src/world/places.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { inPoly } from '../../../src/world/buildings/geo.js';

const OUT = 'data/work/houses/thresholds.json', arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : +process.argv[i + 1]; };
const items = await unpack(fs.readFileSync('public/world/streets.bin')), box = items.map(it => { const p = it.data.position.array, b = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) { b[0] = Math.min(b[0], p[i]); b[1] = Math.min(b[1], p[i + 2]); b[2] = Math.max(b[2], p[i]); b[3] = Math.max(b[3], p[i + 2]); } return b; });
const fine = gridOf(raster(items, HERO, 0.2, box)), wide = gridOf(raster(items, EXT, 0.5, box)), [l, n] = await unpack(fs.readFileSync('public/world/land.bin')), grid = (o, a) => ({ x0: o.x0, z0: o.z0, res: o.res, W: o.W, H: o.H, k: o.k, b: o.b, a }), land = grid(l, l.data.city.array), near = grid(n, n.data.near.array);
const groundAt = (x, z) => fine.at(x, z) ?? wide.at(x, z) ?? heightIn(x > -229 && x < 359 && z > -359 && z < 199 ? near : land, x, z); // as the page does it

const out = [], r2 = v => +v.toFixed(2);
for (const r of records()) {
  if (!r || r.gone) continue;
  const c = Math.cos(r.a), s = Math.sin(r.a), W = ([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c];
  for (const o of openings(r)) {
    if (!(o.kind === 'garage' || o.kind === 'door' && o.swing)) continue;
    const m = [(o.a[0] + o.b[0]) / 2, (o.a[1] + o.b[1]) / 2], w = W(m), d = [o.n[0] * c + o.n[1] * s, -o.n[0] * s + o.n[1] * c], sill = (o.kind === 'garage' ? o.floor ?? o.y0 + 0.25 : o.y0) + r.y, at = q => groundAt(w[0] + d[0] * q, w[1] + d[1] * q) - sill;
    let deep = 0, inside = -9; while (deep < 6 && inPoly(r.ring, m[0] + o.n[0] * deep, m[1] + o.n[1] * deep)) deep += 0.05; for (let q = 0.05; q < deep; q += 0.1) inside = Math.max(inside, at(q));
    out.push({ house: r.id, kind: o.kind === 'door' ? o.door : 'garage', a: W(o.a).map(r2), b: W(o.b).map(r2), n: d.map(v => +v.toFixed(3)), recess: r2(deep), sill: r2(sill), before: r2(at(deep + 0.3)), inside: r2(inside) });
  }
}
fs.writeFileSync(OUT, '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n');
const say = (name, l) => console.log(name, l.length, '| ground above the sill by more than 0.05, 0.12, 0.5 m before the wall:', ...[0.05, 0.12, 0.5].map(v => l.filter(o => o.before > v).length), '| only in the recess:', ...[0.05, 0.12, 0.5].map(v => l.filter(o => o.before <= v && o.inside > v).length));
say('street doors', out.filter(o => o.kind !== 'garage')); say('garages', out.filter(o => o.kind === 'garage'));
const worst = q => out.filter(o => o[q] > 0.12).sort((a, b) => b[q] - a[q]).slice(0, arg('list', 12)).map(o => `${o.house} ${o.kind} (${o.a.map(Math.round)}) ${o[q]}`).join(' · '); console.log('worst before the wall:', worst('before')); console.log('worst in the recess:', worst('inside'));
