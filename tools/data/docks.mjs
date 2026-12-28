// The physical stations of the shared bicycles, in metres in the city's frame.
//   node tools/data/docks.mjs --fetch       refresh the two local source files
//   node tools/data/docks.mjs               measure them against the city's curbs
//   docks() -> [{ x, z, capacity, curb: null | { x, z, line, length, distance, confidence } }]
// Set SF_DOCKS to a private trial folder under .cache. Only the builder uses the
// source files. Keep them out of the site and out of Git. No live availability,
// names, links or identifiers go into the model. Use unbranded equipment.
// https://gbfs.lyft.com/gbfs/2.3/bay/gbfs.json
// https://baywheels-assets.s3.amazonaws.com/data-license-agreement.html
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RAW, ROOT, get } from './lib.mjs';
import { SHEETS, load, sheetAt } from './index.mjs';
import { place, r2, SHIFT } from './kit.mjs';

const source = path.join(RAW, 'docks'), files = ['station_information.json', 'station_status.json'];
const local = () => process.env.SF_DOCKS || source;

// The region code is missing in Daly City. Conversely, a station in Oakland
// has the San Francisco code. Test the position itself. The 2.3 feed sometimes
// describes a virtual return area only in its name, even with nonzero capacity.
export function stations(info, status) {
  const installed = new Map(status.data.stations.map(s => [s.station_id, s.is_installed === true || s.is_installed === 1]));
  if (installed.size !== status.data.stations.length) throw new Error('Duplicate station status');
  const seen = new Set(), out = [];
  for (const s of info.data.stations) {
    if (!s.station_id || seen.has(s.station_id)) throw new Error('Missing or duplicate station key');
    seen.add(s.station_id);
    if (!installed.get(s.station_id) || s.is_virtual_station || /^virtual\b/i.test(s.name ?? '')) continue;
    if (!Number.isFinite(s.lon) || !Number.isFinite(s.lat) || !Number.isInteger(s.capacity) || s.capacity < 1) continue;
    const [x, z] = place(s.lon, s.lat, SHIFT.none);
    if (sheetAt(x, z)) out.push({ x, z, capacity: s.capacity });
  }
  if (!out.length) throw new Error('No installed stations in the city grid');
  return out.sort((a, b) => a.z - b.z || a.x - b.x);
}

function distance(q, line) {
  let d = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1], u = line[i][0] - x, v = line[i][1] - z;
    const t = Math.max(0, Math.min(1, ((q.x - x) * u + (q.z - z) * v) / (u * u + v * v || 1)));
    d = Math.min(d, Math.hypot(x + u * t - q.x, z + v * t - q.z));
  }
  return d;
}

// The reserved stretch gives a direction and usable frontage. The operator's
// pin can be near either end. Accept a stretch only if it also chooses this
// station. A tie within three metres in either direction, a short fragment
// or a distant match is a hint only.
export function matched(points, curbs) {
  const owner = new Map(), by = new Map();
  for (const p of points) {
    const choices = [];
    for (const c of curbs) {
      const d = distance(p, c.line);
      if (d > 10) continue;
      choices.push({ c, d });
      const best = owner.get(c);
      if (!best || d < best.d) owner.set(c, { p, d, second: best?.d ?? Infinity });
      else best.second = Math.min(best.second, d);
    }
    choices.sort((a, b) => a.d - b.d);
    if (choices.length) by.set(p, choices);
  }
  return points.map(p => {
    const [first, next] = by.get(p) ?? [];
    if (!first || owner.get(first.c).p !== p) return { ...p, curb: null };
    const { c: { x, z, line, length }, d } = first;
    const strong = d <= 3 && length >= 5 && (!next || next.d - d >= 3) && owner.get(first.c).second - d >= 3;
    return { ...p, curb: { x, z, line, length, distance: r2(d), confidence: strong ? 'high' : 'low' } };
  });
}

export function docks(dir = local()) {
  const points = stations(...files.map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))));
  const curbs = SHEETS.flatMap(sheet => load('curbs', { sheet, reach: false }).filter(c => c.kind === 'shared bicycles'));
  return matched(points, curbs);
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--fetch')) {
    const dir = path.resolve(local()), cache = path.join(ROOT, '.cache') + path.sep;
    if (dir !== source && !dir.startsWith(cache)) throw new Error('Choose a private folder in .cache for SF_DOCKS');
    const pair = await Promise.all(files.map(f => get('https://gbfs.lyft.com/gbfs/2.3/bay/en/' + f, { type: 'json' })));
    stations(...pair);
    fs.mkdirSync(dir, { recursive: true });
    for (const [i, f] of files.entries()) {
      const target = path.join(dir, f);
      fs.writeFileSync(target + '.part', JSON.stringify(pair[i]));
      fs.renameSync(target + '.part', target);
    }
  }
  const list = docks(), count = kind => list.filter(p => p.curb?.confidence === kind).length;
  const times = files.map(f => JSON.parse(fs.readFileSync(path.join(local(), f), 'utf8')).last_updated);
  console.log('station and installation snapshots, UTC', ...times.map(t => new Date(t * 1000).toISOString()));
  console.log(list.length, 'physical stations in the grid,', list.reduce((n, p) => n + p.capacity, 0), 'docking places');
  console.log('reserved curb matches', count('high'), 'high,', count('low'), 'low,', list.filter(p => !p.curb).length, 'operator position only');
}
