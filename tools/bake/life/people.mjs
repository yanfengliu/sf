// Who lives where today: every home of the city that is lived in gets a household, copied in its traits from an anonymous record of the census microdata → data/work/life/households.json
//   { homes: [[record in pums.json H, building in houses.json], ...], halls: [[record in pums.json P, building, kind], ...] }     halls: people in dormitories, nursing homes, shelters, jail
// 1. For each of the 242 tracts the records of its area are weighted until they add up to the survey's tables for that tract (tenure by size, income, cars, building, age, rent, language, origin, age by sex, trade, way to work, schooling).
// 2. Whole households are drawn from those weights.   3. They go to the blocks as the census counted them there (tenure, size, origin), into a building of the right size with a free home.
// No real household is copied to its place: the records are a sample of the whole area, and places are drawn.
// node tools/bake/life/people.mjs
import fs from 'node:fs'; import path from 'node:path'; import { RAW } from '../../data/lib.mjs'; import { load, about } from '../../data/index.mjs'; import { DIR, read } from './weave.mjs'; import { stream } from '../../../src/life/rand.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a);
const pums = read('pums.json'), H = pums.H.rows, P = pums.P.rows, h = Object.fromEntries(pums.H.cols.map((c, i) => [c, i])), p = Object.fromEntries(pums.P.cols.map((c, i) => [c, i])), blocks = read('blocks.json').list, houses = read('houses.json'), hc = Object.fromEntries(houses.cols.map((c, i) => [c, i])), R = stream(1, 'people');
const members = new Map(); P.forEach((r, i) => { const l = members.get(r[p.SERIALNO]); if (l) l.push(i); else members.set(r[p.SERIALNO], [i]); });
const puma = new Map(fs.readFileSync(path.join(RAW, 'census/docs/tract-to-puma.txt'), 'utf8').split(/\r?\n/).filter(l => l.startsWith('06,075')).map(l => l.split(',')).map(f => ['06075' + f[2], +f[3]]));

// Groups of a record that a table counts. Each table: [table, targets(estimates) → list, groups(record) → { group: how many }]
const cls = (v, ends) => { let i = 0; while (i < ends.length && v >= ends[i]) i++; return i; }, sum = (a, i) => i.reduce((s, k) => s + (a[k] ?? 0), 0), own = r => r[h.TEN] === 1 || r[h.TEN] === 2 ? 0 : 1, money = r => (r[h.HINCP] ?? 0) * (r[h.ADJINC] ?? 1e6) / 1e6;
const originOf = r => r[p.HISP] > 1 ? 3 : r[p.RAC1P] === 1 ? 0 : r[p.RAC1P] === 2 ? 1 : r[p.RAC1P] === 6 ? 2 : 4, AGE = [5, 10, 18, 25, 35, 45, 55, 65, 75], BLD = [0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 0];
const trade = o => o < 3600 ? 0 : o < 4700 ? 1 : o < 6000 ? 2 : o < 7700 ? 3 : o < 9800 ? 4 : -1, WAYS = [-1, 0, 2, 2, 3, 3, 3, 6, 6, 4, 5, 7, 6]; // PUMS codes: 1 car, 2 bus, 3 subway, 4 train, 5 streetcar, 6 ferry, 7 taxi, 8 motorcycle, 9 bicycle, 10 walked, 11 at home, 12 other
const ASIA = [[1, 7], [11], [3], [4], [18], [20]], asia = r => { const d = r[p.RAC1P] === 6 ? r[p.POBP] : 0, a = r[p.ANC1P]; return r[p.RAC1P] !== 6 ? -1 : a === 706 || a === 707 || a === 782 || a === 783 || a === 784 || a === 785 || d === 207 || d === 209 || d === 240 ? 0 : a === 720 || d === 233 ? 1 : a === 740 || d === 215 ? 2 : a === 750 || d === 217 || d === 220 ? 3 : a === 785 || d === 247 ? 4 : a >= 615 && a <= 675 || d === 210 ? 5 : -1; };
const HOUSE = [
  ['B25009', e => [2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16].map(i => e[i]), r => own(r) * 7 + Math.min(7, r[h.NP]) - 1],
  ['B19001', e => [[1, 2], [3, 4], [5, 6], [7, 8, 9], [10, 11], [12], [13, 14], [15], [16]].map(i => sum(e, i)), r => cls(money(r), [15e3, 25e3, 35e3, 50e3, 75e3, 1e5, 15e4, 2e5])],
  ['B25044', e => [[2], [3], [4], [5, 6, 7], [9], [10], [11], [12, 13, 14]].map(i => sum(e, i)), r => own(r) * 4 + Math.min(3, r[h.VEH] ?? 0)],
  ['B25032', e => [[2, 10, 11], [3], [4], [5], [6], [7], [8], [9], [13, 21, 22], [14], [15], [16], [17], [18], [19], [20]].map(i => sum(e, i)), r => own(r) * 8 + BLD[r[h.BLD] ?? 0]],
  ['B25007', e => [[2, 3], [4], [5], [6, 7], [8], [9, 10], [12, 13], [14], [15], [16, 17], [18], [19, 20]].map(i => sum(e, i)), r => own(r) * 6 + cls(r[h.HHLDRAGEP], [35, 45, 55, 65, 75])],
  ['B11005', e => [e[1], e[10]], (r, m) => m.some(i => P[i][p.AGEP] < 18) ? 0 : 1],
  ['B25063', e => [[2, 3, 4, 5, 6, 7, 8, 9, 10], [11, 12, 13, 14, 15, 16, 17, 18], [19, 20], [21], [22], [23], [24], [25], [26]].map(i => sum(e, i)), r => r[h.TEN] === 4 ? 8 : r[h.TEN] === 3 ? cls(r[h.GRNTP] ?? 0, [500, 1000, 1500, 2000, 2500, 3000, 3500]) : -1],
  ['C16002', e => [e[1], e[2], e[5], e[8], e[11]], r => (r[h.HHL] ?? 1) - 1],
], EACH = [
  ['B03002', e => [e[2], e[3], e[5], e[11], sum(e, [4, 6, 7, 8])], originOf],
  ['B02015', e => ASIA.map(i => sum(e, i)), asia],
  ['B01001', e => [0, 24].flatMap(o => [[2], [3], [4, 5], [6, 7, 8, 9], [10, 11], [12, 13], [14, 15], [16, 17, 18], [19, 20, 21], [22, 23, 24]].map(i => sum(e, i.map(k => k + o)))), r => (r[p.SEX] - 1) * 10 + cls(r[p.AGEP], AGE)],
  ['C24010', e => [2, 18, 26, 29, 33, 38, 54, 62, 65, 69].map(i => e[i]), r => { const t = r[p.ESR] === 1 || r[p.ESR] === 2 ? trade(r[p.OCCP] ?? 9999) : -1; return t < 0 ? -1 : (r[p.SEX] - 1) * 5 + t; }],
  ['B08301', e => [e[2], e[3], e[10], sum(e, [11, 12, 13, 14]), e[17], e[18], sum(e, [15, 16, 19]), e[20]], r => r[p.ESR] === 1 || r[p.ESR] === 4 ? r[p.JWTRNS] === 1 ? (r[p.JWRIP] > 1 ? 1 : 0) : WAYS[r[p.JWTRNS] ?? 0] : -1],
  ['B15003', e => [sum(e, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]), sum(e, [16, 17]), sum(e, [18, 19, 20]), e[21], sum(e, [22, 23, 24])], r => r[p.AGEP] < 25 ? -1 : cls(r[p.SCHL] ?? 1, [16, 18, 21, 22])],
];
{ // The survey numbers its tables' columns differently for women (they follow the men): check a few names, so a new release cannot shift them unseen.
  const T = about('acs').tables, name = (t, i) => (T[t].columns ?? T[t].cols ?? Object.values(T[t]).find(Array.isArray))[i], must = [['C24010', 54, /Service occupations$/], ['C24010', 62, /Sales and office/], ['C24010', 65, /Natural resources/], ['C24010', 69, /Production, transportation/], ['B01001', 22, /Male.*75 to 79/], ['B01001', 46, /Female.*75 to 79/], ['B02015', 11, /Filipino/], ['B08301', 20, /home/], ['B25063', 26, /No cash rent/]];
  for (const [t, i, re] of must) if (!re.test(name(t, i))) throw new Error(`${t} column ${i} is now "${name(t, i)}"`);
}
// Groups of every record once and for all: numbers of the counted cells, with how often.
let cells = 0; const base = [...HOUSE, ...EACH].map(([t, f, g], k) => { const n = f(new Array(80).fill(0)).length, o = { t, f, g, at: cells, n, each: k >= HOUSE.length }; cells += n; return o; });
const real = H.map((r, i) => i).filter(i => H[i][h.TYPEHUGQ] === 1 && H[i][h.NP] > 0 && H[i][h.WGTP] > 0), has = new Array(H.length);
for (const i of real) { const m = members.get(H[i][h.SERIALNO]) ?? [], c = new Map(), add = (k, n) => c.set(k, (c.get(k) ?? 0) + n); for (const b of base) if (b.each) for (const q of m) { const g = b.g(P[q]); if (g >= 0) add(b.at + g, 1); } else; for (const b of base) if (!b.each) { const g = b.g(H[i], m); if (g >= 0) add(b.at + g, 1); } has[i] = [...c].sort((a, b) => a[0] - b[0]); }
log(`${real.length} records in ${cells} groups`);

// 1. Weights for a tract.
const byArea = new Map(); for (const i of real) { const k = H[i][h.PUMA], l = byArea.get(k); if (l) l.push(i); else byArea.set(k, [i]); }
const acs = new Map(load('acs').filter(a => a.kind === 'tract').map(a => [a.area, a.est])), tracts = new Map(); blocks.forEach((b, i) => { const t = b.id.slice(0, 11), l = tracts.get(t); if (l) l.push(i); else tracts.set(t, [i]); });
function weigh(list, est, homes) {
  const n = list.length, w = Float64Array.from(list, i => H[i][h.WGTP]), of = Array.from({ length: cells }, () => []); list.forEach((i, k) => { for (const [c, q] of has[i]) of[c].push(k, q); }); const goal = new Float64Array(cells).fill(-1);
  const people = est.B25009 ? list.reduce((s, i) => s + H[i][h.NP] * H[i][h.WGTP], 0) / list.reduce((s, i) => s + H[i][h.WGTP], 0) : 0;
  for (const b of base) { const e = est[b.t]; if (!e) continue; const v = b.f(e), t = v.reduce((s, x) => s + x, 0); if (t < 20) continue; const k = b.each ? 1 : homes / t; v.forEach((x, i) => { goal[b.at + i] = b.t === 'B25063' ? x : x * k; }); }
  for (let round = 0; round < 40; round++) for (let c = 0; c < cells; c++) { if (goal[c] < 0) continue; const l = of[c]; if (!l.length) continue; let s = 0; for (let k = 0; k < l.length; k += 2) s += w[l[k]] * l[k + 1]; const f = Math.max(0.05, Math.min(20, Math.max(goal[c], 0.3) / Math.max(s, 1e-9))); const g = round < 30 ? f : Math.sqrt(f); for (let k = 0; k < l.length; k += 2) w[l[k]] *= g; }
  let off = 0, all = 0; for (let c = 0; c < cells; c++) if (goal[c] >= 0) { const l = of[c]; let s = 0; for (let k = 0; k < l.length; k += 2) s += w[l[k]] * l[k + 1]; off += Math.abs(s - goal[c]); all += goal[c]; } return { w, off: all ? off / all : 0, n, people };
}

// Homes of each block by the size of their building.
const free = new Int32Array(houses.rows.length), inBlock = blocks.map(() => []); houses.rows.forEach((r, i) => { free[i] = r[hc.homes]; if (r[hc.homes] > 0) inBlock[r[hc.block]].push(i); });
const sizeClass = n => n <= 1 ? 0 : n === 2 ? 2 : n <= 4 ? 3 : n <= 9 ? 4 : n <= 19 ? 5 : n <= 49 ? 6 : 7, YEAR = y => y < 1940 ? 1 : y < 1960 ? 2 : y < 1980 ? 3 : y < 2000 ? 4 : 5, built = y => y === 1939 ? 1 : y < 1960 ? 2 : y < 1980 ? 3 : y < 2000 ? 4 : 5;
const spare = blocks.map((b, i) => { const s = new Int32Array(8); for (const q of inBlock[i]) s[sizeClass(free[q])] += free[q]; return s; });
const homes = []; let misfit = 0, tractOff = 0, nT = 0, crowded = 0, moved = 0;
for (const [t, list] of tracts) {
  const est = acs.get(t) ?? {}, area = byArea.get(puma.get(t)), then = list.reduce((s, i) => s + blocks[i].size[0], 0), now = est.B25003?.[0] ?? then, n = Math.round(then > 50 ? Math.max(then * 0.82, Math.min(then * 1.4, now)) : now); if (!area || n < 1) continue;
  const W = weigh(area, est, n); if (n > 100) { tractOff += W.off; nT++; }
  // 2. Whole households: walk along the summed weights in even steps, records sorted so that like stands beside like.
  const order = area.map((i, k) => k).sort((a, b) => (has[area[a]][0]?.[0] ?? 0) - (has[area[b]][0]?.[0] ?? 0) || originHead(area[a]) - originHead(area[b]) || money(H[area[a]]) - money(H[area[b]])), total = W.w.reduce((s, x) => s + x, 0), step = total / n; let acc = 0, next = step * R(); const drawn = []; for (const k of order) { acc += W.w[k]; while (next < acc) { drawn.push(area[k]); next += step; } }
  // 3. To the blocks. What the census counted there in 2020 gives the room for each kind.
  const share = n / Math.max(1, then), room = list.map(i => blocks[i].tenureSize.map(v => v * share)), race = list.map(i => { const r = blocks[i].race; return [r[2], r[3], r[5], r[9], r[4] + r[6] + r[7] + r[8]].map(v => v * share); }); for (let i = drawn.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [drawn[i], drawn[j]] = [drawn[j], drawn[i]]; }
  drawn.sort((a, b) => H[b][h.NP] - H[a][h.NP]);
  for (const d of drawn) {
    const r = H[d], cell = own(r) * 8 + 1 + Math.min(7, r[h.NP]) + (own(r) ? 0 : 0), org = originHead(d), bc = BLD[r[h.BLD] ?? 0]; let best = -1, top = -1;
    for (let k = 0; k < list.length; k++) { const b = list[k], s = spare[b], left = s[0] + s[1] + s[2] + s[3] + s[4] + s[5] + s[6] + s[7]; let v = Math.max(0.03, room[k][cell]) * (0.15 + Math.max(0, race[k][org]) / (1 + Math.max(1, blocks[b].race[0] * share))) * (left > 0 ? 1 : 1e-3) * (bc <= 1 ? s[0] > 0 ? 1 : 0.1 : s[bc] > 0 ? 1 : (s[bc - 1] || s[Math.min(7, bc + 1)]) > 0 ? 0.4 : 0.1); v *= -1 / Math.log(R() * 0.999999 + 1e-9); if (v > top) { top = v; best = k; } }
    const b = list[best]; room[best][cell]--; race[best][org]--; let q = -1, qs = 1e9; for (const i of inBlock[b]) { if (free[i] <= 0) continue; const u = houses.rows[i], c = sizeClass(u[hc.homes]), s = Math.abs(c - Math.max(bc, bc === 1 ? 0 : bc)) * 1.2 + (u[hc.beds] ? Math.abs(u[hc.beds] - (r[h.BDSP] ?? 1)) * 0.8 : 0) + (u[hc.year] ? Math.abs(YEAR(u[hc.year]) - built(r[h.YRBLT] ?? 1939)) * 0.5 : 0) + (u[hc.kind] === 'SRES' ? own(r) * 1.5 : 1 - own(r)) + R() * 1.5; if (s < qs) { qs = s; q = i; } }
    if (q < 0) { // no free home left in the block: the nearest house of the tract that has one, else squeeze in
      let bd = 1e9; for (const k of list) for (const i of inBlock[k]) if (free[i] > 0) { const e = Math.hypot(houses.rows[i][1] - blocks[b].x, houses.rows[i][2] - blocks[b].z); if (e < bd) { bd = e; q = i; } } if (q >= 0) moved++; else { let big = -1; for (const k of list) for (const i of inBlock[k]) if (big < 0 || houses.rows[i][hc.homes] > houses.rows[big][hc.homes]) big = i; if (big < 0) continue; q = big; crowded++; }
    }
    if (free[q] > 0) { free[q]--; const c = sizeClass(houses.rows[q][hc.homes]); spare[houses.rows[q][hc.block]][c]--; } if (Math.abs(sizeClass(houses.rows[q][hc.homes]) - bc) > 1) misfit++; homes.push([d, q]);
  }
}
function originHead(i) { const r = H[i]; return r[h.HHLDRHISP] > 1 ? 3 : r[h.HHLDRRAC1P] === 1 ? 0 : r[h.HHLDRRAC1P] === 2 ? 1 : r[h.HHLDRRAC1P] === 6 ? 2 : 4; }
homes.sort((a, b) => a[1] - b[1]); const size = i => H[i][h.NP]; log(`${homes.length} households with ${homes.reduce((s, q) => s + size(q[0]), 0)} people; tables missed by ${(tractOff / nT * 100).toFixed(1)} % on average; ${misfit} in a building of another size than their record says, ${moved} moved to another block, ${crowded} without a free home`);

// People in halls: the census counted them by block and kind.
const KIND = ['jail', 'youth', 'nursing', 'ward', 'dorm', 'barracks', 'shelter'], P18 = new Map(load('blocks').map(b => [b.block, b.P18])), title = about('blocks').tables.P18; const cols = title.columns ?? title.cols ?? Object.values(title).find(Array.isArray); const at = [/Correctional/, /Juvenile/, /Nursing/, /Other institutional/, /College|student/i, /Military/, /Other noninstitutional/].map(re => cols.map((c, i) => i).filter(i => re.test(cols[i])));
if (at.some(l => !l.length)) throw new Error('P18 columns: ' + cols.join(' | '));
const alone = P.map((r, i) => i).filter(i => { const k = String(P[i][p.RELSHIPP]); return k === '37' || k === '38'; }), fit = [r => r[p.RELSHIPP] === 37 && r[p.AGEP] >= 18 && r[p.AGEP] < 65, r => r[p.AGEP] < 21, r => r[p.RELSHIPP] === 37 && r[p.AGEP] >= 60, r => r[p.RELSHIPP] === 37, r => r[p.RELSHIPP] === 38 && r[p.AGEP] < 27 && r[p.SCHG] >= 15, r => r[p.RELSHIPP] === 38 && r[p.AGEP] < 40, r => r[p.RELSHIPP] === 38 && !(r[p.SCHG] >= 15)].map(f => alone.filter(i => f(P[i])));
const halls = [], count = {}; blocks.forEach((b, i) => { const t = P18.get(b.id); if (!t) return; at.forEach((c, k) => { const n = sum(t, c); if (!n) return; const pool = fit[k].length ? fit[k] : alone; let q = -1; for (let j = 0; j < houses.rows.length && q < 0; j++) if (houses.rows[j][hc.block] === i) q = j; for (let j = 0; j < n; j++) halls.push([pool[Math.floor(R() * pool.length)], q, k]); count[KIND[k]] = (count[KIND[k]] ?? 0) + n; }); });
fs.writeFileSync(path.join(DIR, 'households.json'), JSON.stringify({ homes, halls: halls.filter(q => q[1] >= 0), kinds: KIND })); log(`${halls.length} people in halls:`, count);

// What came out on J3, next to the census of 2020.
const J = homes.filter(q => houses.rows[q[1]][hc.rec] >= 0), ppl = J.flatMap(q => members.get(H[q[0]][h.SERIALNO]).map(i => P[i])), pc = f => (ppl.filter(f).length / ppl.length * 100).toFixed(1) + ' %'; log(`J3: ${J.length} households, ${ppl.length} people; under 18 ${pc(r => r[p.AGEP] < 18)}, over 65 ${pc(r => r[p.AGEP] >= 65)}, Asian ${pc(r => originOf(r) === 2)}, white ${pc(r => originOf(r) === 0)}, at work ${pc(r => r[p.ESR] === 1)}, from home ${pc(r => r[p.JWTRNS] === 11)}; records used more than twice: ${[...J.reduce((m, q) => m.set(q[0], (m.get(q[0]) ?? 0) + 1), new Map()).values()].filter(v => v > 2).length}`);
const JB = blocks.filter(b => b.x > -420 && b.x < 620 && b.z > -900 && b.z < 420), a = i => JB.reduce((s, b) => s + sum(b.age, i), 0), tot = a([0]); log(`census 2020: ${JB.reduce((s, b) => s + b.size[0], 0)} households, ${tot} people; under 18 ${((a([2, 3, 4, 5, 26, 27, 28, 29])) / tot * 100).toFixed(1)} %, over 65 ${(a([19, 20, 21, 22, 23, 24, 43, 44, 45, 46, 47, 48]) / tot * 100).toFixed(1)} %; householders Asian ${(JB.reduce((s, b) => s + b.race[5], 0) / JB.reduce((s, b) => s + b.race[0], 0) * 100).toFixed(1)} %`);
