// Open lots beyond the city survey. County GIS Enterprise Data, active
// parcels. Keep just the shape of each lot in the southern strip. Leave
// every attribute including the parcel numbers in the original archive.
// node tools/heavy.mjs bake --gb 3 --as data -- node tools/data/south-lots.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RAW, WORK, toLocal } from './lib.mjs';
import { fetchFile, received } from './downloads.mjs';
import { zipList, zipStream } from './kit.mjs';

const source = {
  url: 'https://gis-data-downloads.s3-us-west-1.amazonaws.com/SAN_MATEO_COUNTY_ACTIVE_PARCELS_GEOJSON.zip',
  file: 'san-mateo/active-parcels.geojson.zip',
  licence: 'County of San Mateo GIS Enterprise Data. Public download. No reuse licence stated at https://www.smcgov.org/tsd/gis-data-download. Local study only, check permission before public use.'
};

// NAD83 California zone 3, US survey feet (EPSG 2227). Inverse Lambert
// conformal conic with the two standard parallels of State Plane 0403.
// https://geodesy.noaa.gov/PUBS_LIB/ManualNOSNGS5.pdf
const rad = Math.PI / 180, foot = 1200 / 3937, f = 1 / 298.257222101, e = Math.sqrt(f * (2 - f));
const p1 = (37 + 4 / 60) * rad, p2 = (38 + 26 / 60) * rad;
const m = p => Math.cos(p) / Math.sqrt(1 - (e * Math.sin(p)) ** 2);
const ratio = p => ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2);
const t = p => Math.tan(Math.PI / 4 - p / 2) / ratio(p);
const n = Math.log(m(p1) / m(p2)) / Math.log(t(p1) / t(p2)), r = 6378137 * m(p1) / (n * t(p1) ** n);
const r0 = r * t(36.5 * rad) ** n;

export function parcelPoint([east, north]) {
  const x = (east - 6561666.667) * foot, y = r0 - (north - 1640416.667) * foot;
  const lon = Math.atan2(x, y) / n, a = (Math.hypot(x, y) / r) ** (1 / n);
  let lat = Math.PI / 2 - 2 * Math.atan(a);
  for (let i = 0; i < 6; i++) lat = Math.PI / 2 - 2 * Math.atan(a * ratio(lat));
  return toLocal(lon / rad - 120.5, lat / rad);
}

// Stream only GeoJSON Polygon and MultiPolygon geometry. The file is
// several hundred MB. The member, feature count and projection are checked
// before writing, so a change in the county export cannot empty the yards.
async function* polygons(file) {
  const members = zipList(file).filter(q => /\.(geo)?json$/i.test(q.name));
  if (members.length !== 1 || members[0].full > 800e6) throw new Error('Check the county parcel archive');
  const input = zipStream(file, members[0].name).setEncoding('utf8');
  let tail = '', checked = false, count = 0, read = 0, declared = 0;
  for await (const chunk of input) {
    read += chunk.length;
    if (read > 800e6) throw new Error('Oversized parcel export');
    tail += chunk;
    if (!checked && tail.length > 2048) {
      if (!tail.slice(0, 2048).includes('"EPSG:2227"')) throw new Error('Check county projection');
      checked = true;
    }
    let end = 0;
    for (const match of tail.matchAll(/"geometry"\s*:\s*(null|\{[^{}]*\})/g)) {
      end = match.index + match[0].length;
      const geo = JSON.parse(match[1]);
      if (!geo) continue;
      if (geo.type !== 'Polygon' && geo.type !== 'MultiPolygon') throw new Error('Unexpected parcel type');
      yield* geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates;
      count++;
    }
    declared += (tail.slice(0, end).match(/"type"\s*:\s*"Feature"/g) ?? []).length;
    tail = tail.slice(end);
    if (tail.length > 32e6) throw new Error('Check parcel file layout');
  }
  if (!checked || count < 50000 || declared !== count || tail.includes('"geometry"')) throw new Error('Incomplete parcel export');
}

async function main() {
  const archive = path.join(RAW, source.file);
  const status = await fetchFile(source);
  if (status.startsWith('failed') || !received(source.file)) throw new Error('Check county download and receipt');
  const out = [], seen = new Set();
  let count = 0;
  for await (const polygon of polygons(archive)) {
    count++;
    if (!polygon[0]?.length) continue;
    const [u, v] = parcelPoint(polygon[0][0]);
    if (u < -8800 || v < 9600 || u > 3700 || v > 13100) continue;
    const rings = polygon.map(ring => {
      const points = [];
      for (const p of ring) {
        const [x, z] = parcelPoint(p).map(a => Math.round(a * 100) / 100);
        if (!Number.isFinite(x + z)) throw new Error('Invalid parcel coordinate');
        const last = points.at(-1);
        if (!last || last[0] !== x || last[1] !== z) points.push([x, z]);
      }
      if (points.length && points[0][0] === points.at(-1)[0] && points[0][1] === points.at(-1)[1]) points.pop();
      return points;
    });
    const p = rings[0];
    if (p.length < 3 || !p.some(([x, z]) => x > -7800 && x < 2600 && z > 10340 && z < 11850)) continue;
    const key = p.map(q => q.join(',')).sort().join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(rings.filter(a => a.length >= 3));
  }
  if (out.length < 1000) throw new Error('Check coverage in the city frame');
  out.sort((a, b) => a[0][0][0] - b[0][0][0] || a[0][0][1] - b[0][0][1]);
  const file = path.join(WORK, 'south-lots.json'), data = JSON.stringify(out);
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(file, 'utf8') !== data) throw new Error('Parcel geometry changed');
  } else {
    fs.mkdirSync(WORK, { recursive: true });
    fs.writeFileSync(file, data);
  }
  console.log(count, 'polygons read,', out.length, 'distinct southern outlines');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
