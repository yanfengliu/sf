// Every file that comes whole from a public server: address, licence, and where it lands under data/raw/. Nothing here needs an account, a key or a click on terms.
//   node tools/data/downloads.mjs list                 what there is and what is on disk
//   node tools/data/downloads.mjs get [group ...]      fetch what is missing (groups: jobs, census, microdata, time, travel, kinds, names, transit, schools, care, counts)
//   node tools/data/downloads.mjs get transit --fresh  fetch again
// Each download leaves a line in data/raw/downloads.json: address, size, day, and the server's own date of the file.
import fs from 'node:fs'; import path from 'node:path'; import { Readable } from 'node:stream'; import { pipeline } from 'node:stream/promises'; import { fileURLToPath } from 'node:url';
import { RAW, pool } from './lib.mjs';
const US = 'public domain (work of the United States government)', LODES = 'https://lehd.ces.census.gov/data/lodes/LODES8/ca/', PUMS = 'https://www2.census.gov/programs-surveys/acs/data/pums/2024/5-Year/', ATUS = 'https://www.bls.gov/tus/datafiles/';
const TAXI = 'https://data.sf.gov/resource/m8hk-2ipk.json?', APRIL = "$where=start_time_local>='2024-04-01' and start_time_local<'2024-06-01'"; // sums only, never single trips or drivers
const NONE = 'no licence stated; figures published by a public agency', F = (group, file, url, licence = US) => ({ group, file, url, licence });
export const FILES = [
  F('jobs', 'lodes/ca_od_main_JT00_2024.csv.gz', LODES + 'od/ca_od_main_JT00_2024.csv.gz'), F('jobs', 'lodes/ca_od_aux_JT00_2024.csv.gz', LODES + 'od/ca_od_aux_JT00_2024.csv.gz'),
  F('jobs', 'lodes/ca_wac_S000_JT00_2024.csv.gz', LODES + 'wac/ca_wac_S000_JT00_2024.csv.gz'), F('jobs', 'lodes/ca_rac_S000_JT00_2024.csv.gz', LODES + 'rac/ca_rac_S000_JT00_2024.csv.gz'), F('jobs', 'lodes/ca_xwalk.csv.gz', LODES + 'ca_xwalk.csv.gz'),
  F('census', 'census/ca2020.dhc.zip', 'https://www2.census.gov/programs-surveys/decennial/2020/data/demographic-and-housing-characteristics-file/California/ca2020.dhc.zip'),
  F('microdata', 'pums/csv_pca.zip', PUMS + 'csv_pca.zip'), F('microdata', 'pums/csv_hca.zip', PUMS + 'csv_hca.zip'), F('microdata', 'pums/dictionary.csv', 'https://www2.census.gov/programs-surveys/acs/tech_docs/pums/data_dict/PUMS_Data_Dictionary_2020-2024.csv'),
  ...['resp', 'rost', 'act', 'sum', 'who', 'cps'].map(k => F('time', `atus/atus${k}-2025.zip`, `${ATUS}atus${k}-2025.zip`)), ...['resp', 'rost', 'act', 'sum', 'who', 'cps'].map(k => F('time', `atus/atus${k}-2024.zip`, `${ATUS}atus${k}-2024.zip`)), ...['resp', 'rost', 'act', 'sum', 'who', 'cps'].map(k => F('time', `atus/atus${k}-2023.zip`, `${ATUS}atus${k}-2023.zip`)),
  F('travel', 'nhts/2017.zip', 'https://nhts.ornl.gov/assets/2016/download/csv.zip'), F('travel', 'nhts/2022.zip', 'https://nhts.ornl.gov/assets/2022/download/csv.zip'), F('travel', 'nhts/codebook-2017.xlsx', 'https://nhts.ornl.gov/assets/codebook_v1.2.xlsx'), F('travel', 'nhts/codebook-2022.xlsx', 'https://nhts.ornl.gov/assets/2022/doc/codebook.xlsx'),
  F('survey', 'survey/tds-2019.xlsx', 'https://data.sf.gov/api/views/qmdj-wtj2/files/9d7e4e22-f19d-41ca-af93-b38c25498026?filename=TDS_2019_Data.xlsx', 'Open Data Commons Public Domain Dedication and License'), F('survey', 'survey/tds-2021.xlsx', 'https://data.sf.gov/api/views/b7eg-vqw2/files/58cbdef4-865c-4cb3-86ad-335e2c808591?filename=TDS_2021_data.xlsx', 'Open Data Commons Public Domain Dedication and License'),
  F('kinds', 'naics/2022.xlsx', 'https://www.census.gov/naics/2022NAICS/2-6%20digit_2022_Codes.xlsx'), F('kinds', 'naics/2017.xlsx', 'https://www.census.gov/naics/2017NAICS/2-6%20digit_2017_Codes.xlsx'),
  // how common a word is as a surname or first name: used only to hold back names of persons
  F('names', 'names/family.txt', 'https://www2.census.gov/topics/genealogy/1990surnames/dist.all.last'), F('names', 'names/men.txt', 'https://www2.census.gov/topics/genealogy/1990surnames/dist.male.first'), F('names', 'names/women.txt', 'https://www2.census.gov/topics/genealogy/1990surnames/dist.female.first'),
  F('schools', 'schools/public-2023.json', 'https://educationdata.urban.org/api/v1/schools/ccd/directory/2023/?fips=6', 'Open Data Commons Attribution License; the figures themselves are public domain (National Center for Education Statistics)'), F('schools', 'schools/public-2023b.json', 'https://educationdata.urban.org/api/v1/schools/ccd/directory/2023/?fips=6&page=2', 'Open Data Commons Attribution License; the figures themselves are public domain (National Center for Education Statistics)'), F('schools', 'schools/private-2024.zip', 'https://nces.ed.gov/surveys/pss/zip/pss2324_pu_csv.zip'), F('schools', 'schools/private-2022.zip', 'https://nces.ed.gov/surveys/pss/zip/pss2122_pu_csv.zip'), F('schools', 'schools/private-2020.zip', 'https://nces.ed.gov/surveys/pss/zip/pss1920_pu_csv.zip'),
  F('schools', 'schools/state-2526.txt', 'https://www3.cde.ca.gov/demo-downloads/census/cdenroll2526.txt', 'public record of the California Department of Education, free to use'),
  F('schools', 'schools/hd2024.zip', 'https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip'), F('schools', 'schools/ef2023a.zip', 'https://nces.ed.gov/ipeds/datacenter/data/EF2023A.zip'),
  // published totals: riders, traffic, cars
  F('published', 'sfmta/boardings.csv', 'https://transtat.sfmta.com/t/public/views/RidershipbyRoute/RidershipbyRouteTableDownload.csv', NONE), F('published', 'sfmta/traffic-counts.pdf', 'https://www.sfmta.com/sites/default/files/reports/2016/SFMTA%20Traffic%20Count%20Data%201993-2015%20with%20cover%20sheet.pdf', NONE),
  F('published', 'caltrans/aadt.json', 'https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0/query?where=1%3D1&geometry=-122.53,37.69,-122.345,37.845&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&outFields=*&f=json', 'Creative Commons Attribution, Caltrans'),
  ...['202609_FlatODbyHour_provisional', '202610_FlatODbyHour_provisional'].map(f => F('published', `bart/${f}.zip`, `https://ridership.bart.gov/data/hourly-od/${f}.zip`, NONE)), F('published', 'bart/station-names.xls', 'https://www.bart.gov/sites/default/files/docs/station-names.xls', NONE),
  F('published', 'ntd/monthly.json', `https://data.transportation.gov/resource/8bui-9xvu.json?$limit=20000&$select=ntd_id,agency,mode,tos,date,upt,voms,vrh,vrm&$where=${encodeURIComponent("ntd_id in('90015','90003','90134','90016','90009','90014','90225') and date>='2019-01-01'")}`),
  F('published', 'dmv/vehicles-2026.csv', 'https://data.ca.gov/dataset/15179472-adeb-4df6-920a-20640d02b08c/resource/b459d957-5d94-4b10-999d-770419870364/download/vehicle-fuel-type-counts-2025-v3.csv', 'no licence stated; California Department of Motor Vehicles on the state\'s open data portal'),
  ...[['starts', 'pickup'], ['ends', 'dropoff']].map(([f, k]) => F('published', `sfmta/taxi-${f}.json`, `${TAXI}$select=round(${k}_location_latitude,3) as la,round(${k}_location_longitude,3) as lo,count(*) as n&${APRIL}&$group=la,lo&$limit=50000`.replace(/ /g, '%20'), 'Open Data Commons Public Domain Dedication and License')), F('published', 'sfmta/taxi-hours.json', `${TAXI}$select=date_extract_dow(start_time_local) as d,date_extract_hh(start_time_local) as h,count(*) as n&${APRIL}&$group=d,h&$limit=500`.replace(/ /g, '%20'), 'Open Data Commons Public Domain Dedication and License'),
  F('published', 'sfcta/tncs.zip', 'https://raw.githubusercontent.com/sfcta/tncstoday/master/docs/db-files.zip', 'no licence stated; San Francisco County Transportation Authority'),
];
const LOG = path.join(RAW, 'downloads.json'), log = () => fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : {};
export const received = file => log()[file] ?? null;
// Straight to disk, so that a gigabyte never sits in memory; a broken transfer leaves only a .part file behind.
export async function fetchFile({ file, url, licence }, fresh = false) {
  const to = path.join(RAW, file); if (!fresh && fs.existsSync(to) && fs.statSync(to).size > 0) return 'on disk';
  fs.mkdirSync(path.dirname(to), { recursive: true });
  for (let t = 1; ; t++) try {
    const r = await fetch(url, { headers: { 'user-agent': 'data-fetch/1.0', accept: '*/*' }, signal: AbortSignal.timeout(1800000) }); if (!r.ok) throw new Error('HTTP ' + r.status); if (/text\/html/.test(r.headers.get('content-type') || '') && !/\.html?$/.test(file)) throw new Error('a web page came instead of the file');
    await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(to + '.part')); const size = fs.statSync(to + '.part').size, want = +r.headers.get('content-length'); if (want && !r.headers.get('content-encoding') && want !== size) throw new Error(`${size} of ${want} bytes`);
    fs.renameSync(to + '.part', to); const l = log(); l[file] = { url: r.url === url ? url : url + ' -> ' + r.url, licence, size, day: new Date().toISOString().slice(0, 10), changed: r.headers.get('last-modified') ? new Date(r.headers.get('last-modified')).toISOString().slice(0, 10) : null }; fs.writeFileSync(LOG, JSON.stringify(l, null, 1)); return (size / 1e6).toFixed(1) + ' MB';
  } catch (e) { if (t >= 4) return `failed: ${e.message}`; await new Promise(q => setTimeout(q, 2000 * t * t)); }
}
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [what, ...rest] = process.argv.slice(2), fresh = rest.includes('--fresh'), groups = rest.filter(a => !a.startsWith('--')), some = FILES.filter(f => !groups.length || groups.includes(f.group));
  if (what === 'get') { let bad = 0; await pool(some, 4, async f => { const s = await fetchFile(f, fresh); if (/^failed/.test(s)) bad++; console.log(f.file.padEnd(40), s); }); process.exitCode = bad ? 1 : 0; }
  else for (const f of some) { const r = received(f.file), p = path.join(RAW, f.file); console.log(f.group.padEnd(10), f.file.padEnd(38), fs.existsSync(p) ? (fs.statSync(p).size / 1e6).toFixed(1).padStart(8) + ' MB  ' + (r?.changed ?? '') : '       missing'); }
}
