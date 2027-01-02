// node regions/marina/harbour/extract.mjs: reads the open map (data/work/osm/city.json, © OpenStreetMap contributors, ODbL) and writes plan.js: for every harbour its dock lines, its piers that stand on the ground, its shore.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), D = JSON.parse(fs.readFileSync(path.join(here, '../../../data/work/osm/city.json')));
const BOX = { west: [-2450, -780, -1800, -420], east: [-1450, -740, -1070, -420], south: [2780, 2190, 3010, 2590], creek: [1900, 3050, 2300, 3450], clipper: [4150, -1800, 4600, -1400] }; // a way belongs to a harbour if part of it lies in its box
const r1 = v => Math.round(v * 10) / 10, len = p => p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
const out = {};
for (const [name, [x0, z0, x1, z1]] of Object.entries(BOX)) {
  const inb = (q, m = 0) => q[0] >= x0 - m && q[0] <= x1 + m && q[1] >= z0 - m && q[1] <= z1 + m, lines = [], solid = [], shore = [], ring = [];
  for (const w of D.ways) {
    const t = w.t ?? {}, p = w.p; if (!p?.length) continue;
    const closed = p.length > 3 && p[0][0] === p.at(-1)[0] && p[0][1] === p.at(-1)[1];
    if (t.man_made === 'pier' && p.some(q => inb(q)) && p.every(q => inb(q, 120))) { if (closed) solid.push(p.slice(0, -1).flatMap(q => q.map(r1))); else if (len(p) > 1.5) lines.push(p.flatMap(q => q.map(r1))); }
    else if (t.natural === 'coastline' && p.some(q => inb(q, 40))) { // only the part near the harbour
      let run = []; for (const q of p) { if (inb(q, 60)) run.push(q.map(r1)); else if (run.length) { run.push(q.map(r1)); if (run.length > 1) shore.push(run.flat()); run = []; } } if (run.length > 1) shore.push(run.flat());
    } else if (t.leisure === 'marina' && closed && p.some(q => inb(q))) ring.push(p.slice(0, -1).flatMap(q => q.map(r1)));
  }
  out[name] = { lines, solid, shore, ring: ring.sort((a, b) => b.length - a.length)[0] ?? (shore.length === 1 ? shore[0] : null) }; // the creek has no outline: its two banks are it
  console.log(name, 'dock lines', lines.length, 'on the ground', solid.length, 'shore runs', shore.length, shore.map(s => s.length / 2).join(','), 'outline', out[name].ring?.length / 2 || 0);
}
const body = Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n');
fs.writeFileSync(path.join(here, 'plan.js'), `// Written by extract.mjs from the open map (© OpenStreetMap contributors, ODbL). Metres, x east, z south; every list is x, z, x, z …\n// lines: docks and fingers (their middle lines), solid: piers that stand on the ground, shore: the coast, ring: the outline of the harbour.\nexport default {\n${body}\n};\n`);
console.log((fs.statSync(path.join(here, 'plan.js')).size / 1024).toFixed(1), 'kB');
