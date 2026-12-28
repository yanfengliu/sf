// Seat the games and line up the morning exercises after both days and
// their diaries have been packed. Return K3 and K4 hours and the K4 standing mask.
//   node tools/bake/life/squares.mjs --dir <days> --out <overlay> [--days 179,190] [--disk]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { again, unpack, pack } from '../pack.mjs';
import { args, LIFE, ROOT } from '../../life/open.mjs';
import { ACT, WHY } from '../../../src/life/acts.js';
import { Cards } from '../../../src/world/life/cards.js';
import { END } from '../../../src/world/life/net.js';
import { Stream } from '../../../src/world/life/stream.js';
import { squares, reserve } from './square-tables.mjs';
import { approaches, gameFloor } from './square-paths.mjs';

const source = path.resolve(args.dir), out = path.resolve(args.out);
assert.notEqual(source, out);
const days = String(args.days ?? '179,190').split(',').map(Number);
const read = file => unpack(fs.readFileSync(path.join(source, file)));
const customs = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/work/life/places.json'), 'utf8')).customs;
const [cards, chess, park] = ['cards-portsmouth-square', 'xiangqi-portsmouth-square', 'taichi-washington-square']
  .map(id => customs.find(q => q.id === id));
assert.equal(cards.loc, chess.loc);
const points = squares(), approach = await approaches({ disk: !!args.disk });

// Both games share the same area and event code. The diary tells us which
// game the visitor chose. Keep only the number here. Its time is rounded
// to a minute or five minutes, so match both ends and reject ambiguities.
function game(e) {
  for (const [i, g] of [cards, chess].entries()) if (e.now.includes(g.say) || e.bare.includes(g.did)) return 1 + i;
  return 0;
}
async function distinguish(visits, day) {
  const book = new Cards(read), person = { home: {}, work: {}, ids: [], called: [], firm: '' };
  for (const r of visits.filter(v => !v.kind).sort((a, b) => a.p - b.p)) {
    const list = await book.day(r.p, day, person);
    const matches = list.filter(e => e.to?.place === cards.loc && !e.way && !e.note
      && Math.abs(e.t - r.t) <= 300 && Math.abs(e.end - r.t - r.d) <= 300 && game(e));
    assert.equal(matches.length, 1, 'Each game visit needs one diary match');
    r.kind = game(matches[0]);
  }
}

function places(hour) {
  const packed = [], cm = x => Math.round(x * 100);
  for (const [i, visit] of hour.given) for (const key of visit.slot) {
    const a = points[key];
    packed.push(i, key, a.table | a.surface, cm(a.x), cm(a.z), Number.isFinite(a.y) ? cm(a.y) : 0, Math.round(a.dir * 1e4),
      a.up, a.up ? cm(a.sx - a.x) : 0, a.up ? cm(a.sz - a.z) : 0, a.first ?? 0, a.count ?? 0);
  }
  if (packed.length) hour.items[0].data.squares = Int32Array.from(packed);
}

function exits(s, name, hours, area) {
  const sheet = s.nets.get(name), by = new Map(), seen = new Map();
  const load = h => {
    const hour = hours.get(h);
    if (hour && !s.files.has(name + '/' + h)) s.addHour(name, h, hour.items);
  };
  for (const h of hours.keys()) {
    load(h);
    const f = s.files.get(name + '/' + h);
    for (const [i, at] of f.S.squares ?? []) {
      const id = f.P.id[f.S.sw[i]], t = f.S.st[i];
      if (!by.has(id)) by.set(id, []);
      if (!by.get(id).some(r => r.t === t)) by.get(id).push({ t, end: t + f.S.sd[i], at });
    }
    s.files.clear();
  }
  for (const [h, hour] of hours) {
    s.files.delete(name + '/' + (h - 2));
    load(h);
    load(h + 1);
    const f = s.files.get(name + '/' + h), { W } = f;
    for (let i = 0; i < W.wk.length; i++) {
      const id = f.P.id[W.ww[i]], visits = by.get(id);
      if (!visits) continue;
      const k = W.wk[i], from = (k >> 1 & 3) === END.area && W.wa[i] === area;
      const to = (k >> 3 & 3) === END.area && W.wb[i] === area;
      if (!from && !to) continue;
      const it = { walk: true, i, f }, key = s.key(it);
      if (!seen.has(key)) {
        const t0 = s.t0(it), t1 = s.t1(it);
        const A = from && visits.find(r => Math.abs(r.end - t0) < 6);
        const B = to && visits.find(r => Math.abs(r.t - t1) < 6);
        if (!A && !B) continue;
        const who = s.ids(it).map((row, k) => ({
          id: f.P.id[row], slot: k, sent: t0, q: 0, k, x: A ? A.at[k].x : NaN, z: A ? A.at[k].z : NaN
        }));
        const g = { it, sheet, who, segs: [], end: t1 };
        s.T = t0;
        assert.ok(s.walk(g, t0, A ? { at: { at: A.at } } : null));
        const target = A ? A.at : g.then?.at;
        assert.equal(who.length, target?.length, 'The full party must reach the square');
        const path = approach(s, g.segs[0], target, !A);
        assert.ok(path, 'No clear approach in hour ' + h + ' for walk ' + i);
        seen.set(key, path);
      }
      hour.walks.push(i, ...seen.get(key));
    }
  }
  return seen.size;
}

for (const [name, id, exercise] of [['K3', park.loc, 4], ['K4', cards.loc, 3]]) {
  const stage = (await unpack(fs.readFileSync(path.join(LIFE, 'stage', name + '.bin'))))[0].data;
  const area = stage.akey.array.indexOf(id);
  assert.ok(area >= 0, 'Missing square in ' + name);
  for (const day of days) {
    assert.ok(day === 179 || day === 190);
    const s = new Stream({ most: 1e5, reach: 250 }), seen = new Map(), hours = new Map();
    s.addNet(name, await read(name + '/net.bin'));
    s.addFolk(await read('folk/' + day + '.bin'));
    for (let h = 0; h < 24; h++) {
      const rel = path.join(name, String(day), h + '.bin'), file = path.join(source, rel);
      if (!fs.existsSync(file)) continue;
      const bytes = fs.readFileSync(file), items = await again(bytes), data = items[0].data;
      const prior = data.squares || data.approach;
      delete data.squares;
      delete data.approach;
      s.addHour(name, h, items);
      const { P, S } = s.files.get(name + '/' + h), given = [];
      for (let i = 0; i < S.sp.length; i++) if (S.sk[i] === END.area && S.sp[i] === area) {
        const a = ACT[S.sx[i]];
        const kind = a === 'taichi' ? exercise : a === 'event' && name === 'K4' && WHY[S.sy[i]] === 'custom' ? 0 : null;
        if (kind === null) continue;
        const p = P.id[S.sw[i]], t = S.st[i], d = S.sd[i], count = S.sm[i] + 1, key = p + '/' + t;
        if (!seen.has(key)) {
          const rows = s.ids({ i, walk: false, f: s.files.get(name + '/' + h) });
          seen.set(key, { p, t, d, count, kind, bodies: rows.map(row => P.body[row]) });
        }
        const visit = seen.get(key);
        assert.ok(visit.count === count && visit.d === d && visit.kind === kind);
        given.push([i, visit]);
      }
      hours.set(h, { rel, items, given, walks: [], prior: !!prior, before: bytes.length });
      s.files.clear();
    }
    const visits = [...seen.values()];
    assert.ok(visits.length, 'No matching visits on ' + name);
    await distinguish(visits, day);
    reserve(visits, points);
    for (const hour of hours.values()) places(hour);
    const routes = name === 'K4' ? exits(s, name, hours, area) : 0;
    let added = 0;
    for (const { rel, items, walks, prior, before } of hours.values()) {
      const data = items[0].data;
      if (!prior && !data.squares && !walks.length) continue;
      if (walks.length) data.approach = Int32Array.from(walks);
      const file = path.join(out, rel), packed = pack(items);
      const after = (await unpack(packed))[0].data;
      assert.deepEqual(after.b.array, data.b.array);
      for (const k of ['squares', 'approach']) if (data[k]) assert.deepEqual(after[k].array, data[k]);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, packed, { flag: 'wx' });
      added += packed.length - before;
    }
    console.log(day, name, visits.length, 'visits,', visits.reduce((n, v) => n + v.count, 0),
      'people,', routes, 'walks fitted,', added, 'bytes added');
  }
}

// The hours can be refitted on their own, or after a fresh stair fit.
const parts = await again(fs.readFileSync(path.join(source, 'K4', 'net.bin')));
const deck = parts.find(q => q.name === 'decks').data;
gameFloor(deck, parts.find(q => q.name === 'net').mid);
fs.mkdirSync(path.join(out, 'K4'), { recursive: true });
fs.writeFileSync(path.join(out, 'K4', 'net.bin'), pack(parts), { flag: 'wx' });
