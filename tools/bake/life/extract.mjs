// San Francisco's part of the large census files, cut out once and kept as small tables in data/work/life/. Everything later reads those.
//   node tools/bake/life/extract.mjs [blocks] [pums] [outside] [flows]      no name: all, side by side
// blocks.json   2020 census, one row per block: place, people by sex and age, households by size and tenure, by type and age of the householder
// pums.json     American Community Survey microdata 2020-2024, households and persons of the city's eight areas (anonymous records; the pattern for invented households)
// outside.json  the same records of people who live elsewhere around the bay and work in the city, with their household
// flows.json    LODES 8, 2024: who works where, block by block, from inside and outside the city; jobs per block by trade
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { RAW, WORK, toLocal } from '../../data/lib.mjs';
import { lines, gzLines } from './zip.mjs';

const OUT = path.join(WORK, 'life'), raw = f => path.join(RAW, f);
const save = (n, o) => { fs.mkdirSync(OUT, { recursive: true }); const s = JSON.stringify(o); fs.writeFileSync(path.join(OUT, n), s); console.log(n, (s.length / 1e6).toFixed(1), 'MB'); };
const digits = (b, p, n) => { let v = 0; for (let i = 0; i < n; i++) { const c = b[p + i] - 48; if (c < 0 || c > 9) return -1; v = v * 10 + c; } return v; };

// The cells of the census block file, found by adding up the printed totals of the state: tenure (H4), race of the householder (H7), people in households (H8),
// size (H9), tenure by race (H10), tenure by size (H12), sex by age (P12), households by type, by age of the householder and by size.
async function blocks() {
  const zip = raw('census/ca2020.dhc.zip'), geo = new Map(), list = [];
  for await (const l of lines(zip, 'cageo2020.dhc', (b, p) => b[p + 9] === 49 && b[p + 10] === 48 && b[p + 11] === 48 && b[p + 12] === 124)) {
    const f = l.split('|'); if (f[14] !== '075') continue; const [x, z] = toLocal(+f[93], +f[92]), o = { id: f[9], x: Math.round(x), z: Math.round(z), land: +f[84], pop: +f[90], units: +f[91] };
    geo.set(+f[7], o); if (o.land || o.pop) list.push(o);
  }
  let lo = Infinity, hi = 0; for (const k of geo.keys()) { lo = Math.min(lo, k); hi = Math.max(hi, k); }
  const want = (b, p) => { const n = digits(b, p + 16, 7); return n >= lo && n <= hi && geo.has(n); };
  const take = async (seg, parts) => { for await (const l of lines(zip, `ca000${seg}2020.dhc`, want)) { const f = l.split('|'), o = geo.get(+f[4]); for (const [k, from, n] of parts) o[k] = f.slice(5 + from, 5 + from + n).map(Number); } };
  await Promise.all([
    take('01', [['tenure', 8, 4], ['race', 116, 17], ['inHouseholds', 133, 1], ['size', 134, 8], ['tenureRace', 142, 17], ['tenureSize', 166, 17]]),
    take('06', [['age', 144, 49]]),
  ]);
  for (const o of list) o.inHouseholds = o.inHouseholds[0];
  // Type of household, age of the householder and family size are not published for blocks, only for tracts.
  const tracts = new Map(), wide = new Map(); for await (const l of lines(zip, 'cageo2020.dhc', (b, p) => b[p + 9] === 49 && b[p + 10] === 52 && b[p + 11] === 48 && b[p + 12] === 124)) { const f = l.split('|'); if (f[14] === '075') { const o = { id: f[9] }; tracts.set(+f[7], o); wide.set(f[9], o); } }
  for await (const l of lines(zip, 'ca000182020.dhc', (b, p) => tracts.has(digits(b, p + 16, 7)))) { const f = l.split('|'), o = tracts.get(+f[4]); for (const [k, from, n] of [['kind', 17, 19], ['headAge', 36, 21], ['kindSize', 94, 16]]) o[k] = f.slice(5 + from, 5 + from + n).map(Number); }
  const sum = f => list.reduce((s, o) => s + f(o), 0);
  console.log(`blocks ${list.length}: ${sum(o => o.pop)} people (published 873,965), ${sum(o => o.units)} dwellings (406,628), ${sum(o => o.size[0])} households, ${sum(o => o.pop - o.inHouseholds)} in group quarters`);
  console.log(`  ages add up: ${sum(o => o.age[0]) === sum(o => o.pop)}; one-person households by block ${sum(o => o.size[1])}, by tract ${[...tracts.values()].reduce((s, o) => s + (o.kind?.[1] ?? 0), 0)} and ${[...tracts.values()].reduce((s, o) => s + (o.kindSize?.[9] ?? 0), 0)}; households by age of the householder ${[...tracts.values()].reduce((s, o) => s + (o.headAge?.[0] ?? 0), 0)}`);
  save('blocks.json', { ages: ['0-4', '5-9', '10-14', '15-17', '18-19', '20', '21', '22-24', '25-29', '30-34', '35-39', '40-44', '45-49', '50-54', '55-59', '60-61', '62-64', '65-66', '67-69', '70-74', '75-79', '80-84', '85+'], list: list.sort((a, b) => a.id < b.id ? -1 : 1), tracts: [...tracts.values()].filter(o => o.kind) });
}

const HC = 'SERIALNO PUMA WGTP NP TYPEHUGQ TEN BLD BDSP RMSP YRBLT RNTP GRNTP VALP SMOCP HINCP ADJINC VEH HHT2 HHL HHLDRAGEP HHLDRHISP HHLDRRAC1P MULTG MV CPLT NOC HUPAC'.split(' ');
const PC = 'SERIALNO SPORDER PUMA PWGTP AGEP SEX RELSHIPP RAC1P RAC2P19 RAC2P24 RAC3P HISP ANC1P POBP LANP LANX ENG CIT YOEP ESR COW OCCP INDP WKHP WKWN WAGP SEMP SSP RETP PINCP JWTRNS JWRIP JWDP JWAP JWMNP POWPUMA POWSP SCH SCHG SCHL MAR DIS DPHY DOUT HICOV DREM DDRS GCL ESP FER SFN SFR'.split(' ');
async function pums() {
  const pick = async (file, name, cols) => {
    let at = null; const rows = [], want = (b, p) => { if (at === null) return true; for (let i = p + 2; i < p + 36; i++) if (b[i] === 44 && b[i + 1] === 48 && b[i + 2] === 55 && b[i + 3] === 53 && b[i + 6] === 44) return true; return false; }; // ,075xx, near the start of the line
    for await (const l of lines(raw(file), name, want)) {
      const f = l.split(','); if (!at) { at = cols.map(c => { const i = f.indexOf(c); if (i < 0) console.log('  no column', c, 'in', name); return i; }); continue; }
      const r = at.map(i => i < 0 || f[i] === '' ? null : f[i]); if (/^075(0[7-9]|1[0-4])$/.test(r[cols.indexOf('PUMA')])) rows.push(r.map((v, i) => v === null || cols[i] === 'SERIALNO' ? v : +v));
    }
    return rows;
  };
  const [H, P] = await Promise.all([pick('pums/csv_hca.zip', 'psam_h06.csv', HC), pick('pums/csv_pca.zip', 'psam_p06.csv', PC)]), w = PC.indexOf('PWGTP');
  console.log(`microdata: ${H.length} households, ${P.length} persons standing for ${P.reduce((s, r) => s + r[w], 0)}`); save('pums.json', { H: { cols: HC, rows: H }, P: { cols: PC, rows: P } });
}

// People from around the bay who work in the city. Areas are numbered by county: 001 Alameda, 013 Contra Costa, 041 Marin, 055 Napa, 067 Sacramento, 077 San Joaquin, 081 San Mateo, 085 Santa Clara, 087 Santa Cruz, 095 Solano, 097 Sonoma, 099 Stanislaus.
async function outside() {
  const near = new Set(['001', '013', '041', '055', '067', '077', '081', '085', '087', '095', '097', '099']);
  const read = async (file, name, cols, puma, keep) => { let at = null; const rows = [], want = (b, p) => { if (!at) return true; let k = 0, i = p; for (; k < puma; i++) if (b[i] === 44) k++; return near.has(String.fromCharCode(b[i], b[i + 1], b[i + 2])); };
    for await (const l of lines(raw(file), name, want)) { const f = l.split(','); if (!at) { at = cols.map(c => f.indexOf(c)); at.puma = f.indexOf('PUMA'); if (at.puma !== puma) throw new Error('PUMA is column ' + at.puma + ' of ' + name); continue; } const r = at.map(i => i < 0 || f[i] === '' ? null : f[i]); if (keep(r)) rows.push(r.map((v, i) => v === null || cols[i] === 'SERIALNO' ? v : +v)); } return rows; };
  const wp = PC.indexOf('POWPUMA'), ws = PC.indexOf('POWSP'), P = await read('pums/csv_pca.zip', 'psam_p06.csv', PC, PUMA.p, r => +r[wp] === 7500 && +r[ws] === 6), of = new Set(P.map(r => r[0]));
  const H = await read('pums/csv_hca.zip', 'psam_h06.csv', HC, PUMA.h, r => of.has(r[0])), w = PC.indexOf('PWGTP'); console.log(`from outside: ${P.length} persons in ${H.length} households, standing for ${P.reduce((s, r) => s + r[w], 0)}`); save('outside.json', { H: { cols: HC, rows: H }, P: { cols: PC, rows: P } });
}
const PUMA = { h: 3, p: 4 }; // column of the area in the two files, checked when they are read

async function flows() {
  const sf = (b, p) => b[p] === 48 && b[p + 1] === 54 && b[p + 2] === 48 && b[p + 3] === 55 && b[p + 4] === 53, letter = (b, p) => b[p] > 57; // rows of county 06075, and the heading
  const table = async (f, want) => { let head = null; const rows = []; for await (const l of gzLines(raw('lodes/' + f), want)) { const c = l.split(','); if (!head) head = c; else rows.push(c); } return { head, rows }; };
  const one = (b, p) => letter(b, p) || sf(b, p), two = (b, p) => one(b, p) || sf(b, p + 16);
  const [main, aux, wac, rac, walk] = await Promise.all([table('ca_od_main_JT00_2024.csv.gz', two), table('ca_od_aux_JT00_2024.csv.gz', one), table('ca_wac_S000_JT00_2024.csv.gz', one), table('ca_rac_S000_JT00_2024.csv.gz', one), table('ca_xwalk.csv.gz', one)]);
  // Inside the city block to block; outside only the county, which is enough to know from which side people come.
  const N = ['S000', 'SE01', 'SE02', 'SE03', 'SI01', 'SI02', 'SI03'].map(c => main.head.indexOf(c)), inner = [], into = new Map(), out = new Map();
  for (const r of [...main.rows, ...aux.rows]) {
    const w = r[0], h = r[1], n = N.map(i => +r[i]), here = w.startsWith('06075'); if (here && h.startsWith('06075')) { inner.push([w.slice(5), h.slice(5), ...n]); continue; }
    const m = here ? into : out, k = here ? w.slice(5) + ' ' + h.slice(0, 5) : h.slice(5) + ' ' + w.slice(0, 5); let o = m.get(k); if (!o) m.set(k, o = [0, 0, 0, 0, 0, 0, 0]); n.forEach((v, i) => { o[i] += v; });
  }
  const total = m => [...m.values()].reduce((s, v) => s + v[0], 0);
  console.log(`jobs: ${inner.reduce((s, r) => s + r[2], 0)} held by residents inside the city, ${total(into)} by people from outside, ${total(out)} residents work elsewhere; jobs by place ${wac.rows.reduce((s, r) => s + +r[1], 0)}, workers by home ${rac.rows.reduce((s, r) => s + +r[1], 0)}`);
  const small = t => ({ cols: t.head.slice(0, -1), rows: t.rows.map(r => [r[0].slice(5), ...r.slice(1, -1).map(Number)]) }), at = ['tabblk2020', 'blklatdd', 'blklondd'].map(c => walk.head.indexOf(c));
  // the crosswalk has commas inside quotes, so the two coordinates are counted from the end
  const places = walk.rows.map(r => { const lo = +r.at(-2), la = +r.at(-3), [x, z] = toLocal(lo, la); return [r[at[0]].slice(5), Math.round(x), Math.round(z)]; });
  save('flows.json', { cols: ['work', 'home', 'jobs', 'low', 'middle', 'high', 'goods', 'trade', 'services'], inner, into: [...into].map(([k, v]) => [...k.split(' '), ...v]), out: [...out].map(([k, v]) => [...k.split(' '), ...v]), wac: small(wac), rac: small(rac), places });
}

const JOBS = { blocks, pums, outside, flows }, names = process.argv.slice(2);
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) await Promise.all((names.length ? names : Object.keys(JOBS)).map(async n => { const t = Date.now(); await JOBS[n](); console.log(n, ((Date.now() - t) / 1000).toFixed(1) + ' s'); }));
