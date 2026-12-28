// Diagnose trips on links matched to Market Street in ways.mjs.
// This is a geometric match and a route-choice check. A matched link
// alone says nothing about local permissions or whether a turn is legal.
//   node tools/life/market.mjs [--dir public/world/life]
import assert from 'node:assert/strict';
import { args } from './open.mjs';
import { PART, PARTS, Seeker, part, streets, turns } from '../bake/life/ways.mjs';
import { ACT } from '../../src/life/acts.js';
import { stranger } from '../../src/life/strangers.js';

function group(act, model, who) {
  if (model === 'taxi') return 'taxi';
  if (['cab', 'fare', 'tofare'].includes(act)) return 'hired';
  if (act === 'van') return 'service';
  if (act === 'bringmeal') return 'food';
  const outside = stranger(who);
  return outside ? 'regional ' + outside.kind : act;
}
const dir = args.dir ?? 'public/world/life', days = [179, 190];
const N = await streets(dir), { M, ban, closed, own } = N;
console.log('Market matches from ways.mjs use the street trace, direction and 14 m midpoint tolerance.');
console.log('These are model assumptions. A trip endpoint suggests possible local access but cannot prove permission.');
console.log('end means a first or last link only, adjacent includes a single connected run at an endpoint,');
console.log('repeat has an endpoint and more than one run, through has no matched endpoint.');
console.log('Taxi models are counted separately and exempt from the route test. Hired rides are not taxis.');
console.log('The files do not identify other permits. Hour bands use local departure time. This check grants no time exemption.');
console.log('Observed means used by a simulated motor trip. Unobserved turns may still be allowed.');
console.log('All-exit alternatives test the network only. They do not establish legal or physical access.');
console.log('Each alternative keeps both ends, avoids internal matches and excludes new trips through the crooked block.');
console.log('Budget gives at most 25% plus 45 s extra. Time also fits the scheduled duration at free flow with turn costs.');
// Store enough bits for every turn index, including exits beyond the eighth.
// Check before counting to avoid dropping an exit from either search.
let maxExits = 0;
for (let l = 0; l < M; l++) if (N.R.lanes(l)) maxExits = Math.max(maxExits, N.R.exits(l).length);
assert.ok(maxExits <= 32);
console.log('Matched street directions', ban.reduce((n, b) => n + b, 0), 'max exits per link', maxExits);
const used = new Uint32Array(M), trips = [];
for (const day of days) {
  const times = [0, 0, 0, 0, 0, 0];
  const groups = new Map(), rows = [], seen = new Uint32Array(M);
  let total = 0;
  for (let k = 0; k < PARTS; k++) {
    const { ways, d, items } = await part(N, dir, day, k, seen);
    total += ways.length;
    for (const [i, way] of ways.entries()) {
      let interior = false, runs = 0;
      for (let j = 0; j < way.length; j++) if (ban[way[j]]) {
        if (j && j < way.length - 1) interior = true;
        if (!j || !ban[way[j - 1]]) runs++;
      }
      if (!runs) continue;
      const type = group(ACT[d.dx[i]], items[0].models[d.dv[i]], d.dw[i]);
      if (!groups.has(type)) groups.set(type, { end: 0, adjacent: 0, repeat: 0, through: 0 });
      const g = groups.get(type), end = ban[way[0]] || ban[way.at(-1)];
      if (!interior) g.end++;
      else if (end && runs === 1) g.adjacent++;
      else if (end) g.repeat++;
      else g.through++;
      if (interior && type !== 'taxi') {
        rows.push({ type, way, duration: d.dd[i], end });
        const h = (4 + (k * PART + d.dt[i] / 10) / 3600) % 24;
        if (!end) times[[4, 7, 10, 16, 19, 24].findIndex(t => h < t)]++;
      }
    }
  }
  for (let i = 0; i < M; i++) used[i] |= seen[i];
  trips.push({ day, rows, seen, total, groups, times });
}
const route = bits => new Seeker(N, turns(N, bits));
const pair = route(used), all = route(new Uint32Array(M).fill(0xffffffff));
for (const { day, rows, seen, total, groups, times } of trips) {
  const here = route(seen);
  console.log(day, total, 'trips,', rows.length, 'non-taxi trips with interior matches');
  for (const [k, g] of groups) console.log(' ', k, JSON.stringify(g));
  console.log('  Through by departure hour 00-04, 04-07, 07-10, 10-16, 16-19, 19-24', times);
  assert.equal(times.reduce((a, b) => a + b, 0), rows.filter(r => !r.end).length);
  for (const [name, search] of [['same day', here], ['both days', pair], ['all exits', all]]) {
    const tests = Array.from({ length: 3 }, () => ({ any: 0, budget: 0, time: 0 }));
    const cache = new Map(), missing = new Set();
    let newTurns = 0;
    for (const { type, way, duration, end } of rows) {
      const a = way[0], b = way.at(-1), extra = l => ban[l] && l !== a && l !== b ? Infinity : 0;
      const key = a * M + b;
      if (!cache.has(key)) cache.set(key, search.way(a, b, own, Infinity, extra));
      const candidate = cache.get(key);
      if (!candidate || candidate.length < 2 || candidate.some((v, i) => i && i < candidate.length - 1 && ban[v])) continue;
      assert.equal(candidate[0], a);
      assert.equal(candidate.at(-1), b);
      const cost = search.sum(candidate, own), old = search.sum(way, own);
      // The spread pass has a 25 percent plus 45 s route budget.
      // Also show the smaller subset that fits the original trip time.
      const ok = cost <= old * 1.25 + 45 && !way.some(l => closed[l]);
      if (!end && ok && cost <= duration) {
        let unknown = false;
        for (let j = 1; j < candidate.length; j++) {
          const from = candidate[j - 1], to = candidate[j];
          const turn = N.R.exits(from).indexOf(to);
          assert.ok(turn >= 0);
          if (used[from] >> turn & 1) continue;
          missing.add(from * M + to);
          unknown = true;
        }
        if (unknown) newTurns++;
      }
      for (const g of [tests[0], !end && tests[1], !end && type === 'car' && tests[2]]) if (g) {
        g.any = (g.any ?? 0) + 1;
        g.budget = (g.budget ?? 0) + +ok;
        g.time = (g.time ?? 0) + +(ok && cost <= duration);
      }
    }
    if (search !== all) assert.equal(missing.size, 0);
    console.log(' ', name, search.to.length, 'turns, alternatives for all, through, private car through', JSON.stringify(tests));
    console.log('   Time-fitting through routes using unobserved turns', newTurns, 'distinct turn pairs', missing.size);
  }
}
