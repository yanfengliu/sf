// node tools/bake/atlas.mjs
// A north-up street index in the same metre grid as the game. DataSF active
// street centrelines and analysis neighborhoods, OSM coast, parks and lakes.
// Keep only public street names and districts. No address ranges or occupants.
import fs from 'node:fs';
import path from 'node:path';
import { RAW, WORK, toLocal } from '../data/lib.mjs';
import { pack } from './pack.mjs';

const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const rows = [], labels = [''], names = new Map([['', 0]]);
function label(s = '') {
  if (!names.has(s)) names.set(s, labels.push(s) - 1);
  return names.get(s);
}
const equal = (a, b) => a[0] === b[0] && a[1] === b[1];
function add(layer, points, title, district) {
  const p = [];
  for (const [x, z] of points) {
    const v = [Math.round(x), Math.round(z)];
    if (!v.every(n => Math.abs(n) < 32768)) throw Error('Point outside map');
    if (!p.length || !equal(v, p.at(-1))) p.push(v);
  }
  if (p.length < (layer < 3 ? 3 : 2)) return;
  rows.push({ layer, p, name: label(title), area: label(district) });
}

const { ways, rels } = read(path.join(WORK, 'osm/city.json'));
const coast = ways.filter(w => w.t.natural === 'coastline').map(w => w.p);
while (coast.length) {
  const p = coast.pop().slice();
  while (!equal(p[0], p.at(-1))) {
    const i = coast.findIndex(q => equal(q[0], p.at(-1)) || equal(q.at(-1), p[0]));
    if (i < 0) break;
    const [q] = coast.splice(i, 1);
    if (equal(q[0], p.at(-1))) p.push(...q.slice(1));
    else p.unshift(...q.slice(0, -1));
  }
  // Close the peninsula beyond the southern edge and Marin to the northwest.
  if (!equal(p[0], p.at(-1))) {
    if (p[0][1] < -1600 && p.at(-1)[1] < -1600) p.push([-13000, -9000]);
    else if (Math.min(p[0][1], p.at(-1)[1]) < 12000) throw Error('Broken coastline');
  }
  add(0, p);
}
function patch(t, p) {
  if (p.length < 4 || !equal(p[0], p.at(-1))) return;
  if (t.natural === 'water' && !/pool|pond/.test(t.water)) add(2, p);
  else if (/^(park|garden|nature_reserve|golf_course|pitch)$/.test(t.leisure) || t.natural === 'wood') add(1, p);
}
for (const w of ways) patch(w.t, w.p);
for (const r of rels) for (const q of r.rings ?? []) if (q.role === 'outer') patch(r.t, q.p);

function street(s) {
  if (!s || /^(UNNAMED|UNKNOWN|PRIVATE|ACCESS ROAD|RAMP|SERVICE ROAD|HWY )/.test(s)) return '';
  return s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/^0([1-9])/, '$1')
    .replace(/\b(Mc)([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/'S\b/g, "'s");
}
const dir = path.join(RAW, 'datasf/streets');
for (const file of fs.readdirSync(dir).sort()) for (const s of read(path.join(dir, file))) {
  if (!s.active || !s.line || /PAPER|PSEUDO|UPROW|PRIVATE/.test(s.layer)) continue;
  const c = +s.classcode;
  const layer = s.layer.includes('PEDESTRI') ? 3 : c === 1 ? 7 : c === 2 || c === 3 ? 6 : c === 4 ? 5 : 4;
  add(layer, s.line.coordinates.map(([u, v]) => toLocal(u, v)), street(s.streetname), s.analysis_neighborhood);
}
// The two island crossings and the county line continue past the city survey.
for (const w of ways) {
  if (!/^(motorway|trunk|primary|secondary|tertiary|residential)$/.test(w.t.highway)) continue;
  if (w.p.some(([x, z]) => z > 10200 || w.t.bridge && (x > 3000 || z < -1450))) add(w.t.bridge ? 7 : 4, w.p);
}
rows.sort((a, b) => a.layer - b.layer || a.name - b.name || a.p[0][1] - b.p[0][1]);
const p = [], first = [], kind = [], road = [], area = [];
for (const a of rows) {
  first.push(p.length / 2);
  for (const v of a.p) p.push(v[0], v[1]);
  kind.push(a.layer); road.push(a.name); area.push(a.area);
}
first.push(p.length / 2);
if (labels.length > 65535) throw Error('Too many labels');
const data = { p: { array: Int16Array.from(p), size: 2 }, first: Uint32Array.from(first), kind: Uint8Array.from(kind), road: Uint16Array.from(road), area: Uint16Array.from(area) };
const bytes = pack([{ labels, data }]);
fs.writeFileSync(path.join('public/world', 'atlas.bin'), bytes);
console.log(rows.length, 'paths,', labels.length, 'labels,', bytes.length, 'bytes');
