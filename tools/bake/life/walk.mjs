// The streets as one walks them, for the whole city: corners and what joins them (sidewalks, crossings, stairs, paths), with the time each way on that slope and hub lists (hubs.mjs) → data/work/life/walk.bin
// Sidewalks, crossings and stairs come from OpenStreetMap; where it has none, most of the south of the city, two sidewalks are laid along the ones we draw (sides.mjs); only streets that have none there either are walked along the centre line of the city survey.
// node tools/bake/life/walk.mjs        about a minute, most of it for the hub lists
import fs from 'node:fs'; import path from 'node:path'; import { RAW, toLocal } from '../../data/lib.mjs'; import { pack } from '../pack.mjs'; import { hubs, search } from './hubs.mjs';
import { DIR, read, height, length, weave, straighten, compact, parts, nearest, words, proper } from './weave.mjs'; import { WAY, SPEED, slowed, UNIT, CROSSING } from '../../../src/life/way.js'; import { LINE, LOOK, MARK, NAME, high } from './gate.mjs'; import { drawn, sidewalks } from './sides.mjs';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), hyp = Math.hypot, W = words();

// Centre lines of the city survey.
const WALKED = /^(STREETS|STREETS_HUNTERSP|STREETS_PEDESTRI|STREETS_YBI|STREETS_TI|PARKS|PARKS_NPS_PRESIDIO|PARKS_NPS_FTMASON|PRIVATE|UPROW)$/;
const centre = JSON.parse(fs.readFileSync(path.join(RAW, 'datasf/streets/0.json'), 'utf8')).filter(r => r.active && r.line && WALKED.test(r.layer) && r.classcode !== '1' && r.classcode !== '6').map(r => ({ id: r.cnn, a: r.f_node_cnn, b: r.t_node_cnn, name: proper(r), p: r.line.coordinates.map(c => toLocal(c[0], c[1])) }));
const CELL = 40, cells = new Map(), key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
for (const c of centre) for (let i = 1; i < c.p.length; i++) { const [ax, az] = c.p[i - 1], [bx, bz] = c.p[i], n = Math.max(1, Math.ceil(hyp(bx - ax, bz - az) / (CELL / 2))), s = { c, ax, az, bx, bz }; let last = null; for (let k = 0; k <= n; k++) { const q = key(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (q === last) continue; last = q; const l = cells.get(q); if (!l) cells.set(q, [s]); else if (l[l.length - 1] !== s) l.push(s); } }
// The street a piece of way belongs to: the nearest centre line that runs along it, or across it.
function street(x, z, dx, dz, along, reach = 26) {
  const l = hyp(dx, dz) || 1; let best = reach, r = null;
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const s of cells.get(key(x + i * CELL, z + k * CELL)) ?? []) { const ex = s.bx - s.ax, ez = s.bz - s.az, q = ex * ex + ez * ez; if (q < 0.01) continue; const c = Math.abs(ex * dx + ez * dz) / Math.sqrt(q) / l; if (along ? c < 0.8 : c > 0.7) continue; const t = Math.max(0, Math.min(1, ((x - s.ax) * ex + (z - s.az) * ez) / q)), d = hyp(s.ax + ex * t - x, s.az + ez * t - z); if (d < best && s.c.name) { best = d; r = s.c; } }
  return r;
}

const signal = new Set(read('corners.json').filter(c => c.t.highway === 'crossing' && c.t.crossing === 'traffic_signals' || c.t.highway === 'traffic_signals').map(c => c.id));
const kindOf = w => w.t.highway === 'steps' ? WAY.STEPS : w.t.highway === 'corridor' || w.t.indoor === 'yes' ? WAY.INDOOR : w.t.footway === 'crossing' ? (w.t.crossing === 'traffic_signals' || w.n.some(i => signal.has(i)) ? WAY.SIGNAL : w.t.crossing === 'unmarked' ? WAY.PLAIN : WAY.MARKED) : w.t.footway === 'sidewalk' ? WAY.WALK : w.t.highway === 'pedestrian' ? WAY.PLAZA : WAY.PATH;
const ways = read('paths.json').map(w => ({ ...w, kind: kindOf(w), name: 0 }));
// Stairs a region has measured: the map's line, up to three metres beside them, moves onto their middle, with all their corners.
const TRUE = [[[1427.2, -72.2], [1426.6, -73.5], [1426.2, -75.9], [1425.4, -76.3], [1424.7, -75.8], [1425.3, -72.2], [1425, -70.7], [1423, -70.4], [1422.1, -70.2], [1417.4, -69.4], [1416.5, -69.8], [1413.5, -73.7], [1412.8, -74.6], [1409.7, -78.5], [1408.9, -79], [1406.7, -78.6], [1405.9, -78.7], [1399.7, -77.7], [1395.5, -76.7], [1391.7, -76.2]]]; // Filbert Steps from Sansome Street up the cliff
for (const [no, l] of TRUE.entries()) {
  const cum = [0]; for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const place = s => { let i = 1; while (i < l.length - 1 && cum[i] < s) i++; const u = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * u, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * u]; };
  const on = (x, z, from = -1e9, to = 1e9) => { let best = null; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], ex = l[i][0] - ax, ez = l[i][1] - az, q = ex * ex + ez * ez || 1, u = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / q)), d = hyp(ax + ex * u - x, az + ez * u - z), s = cum[i - 1] + Math.sqrt(q) * u; if (s >= from - 0.01 && s <= to + 0.01 && (!best || d < best.d)) best = { d, s }; } return best; };
  const mine = ways.filter(w => /Filbert Steps/.test(w.t.name ?? '') && w.p.every(p => on(...p).d < 3)), moved = new Map(); let k = 0; // from the foot upwards, so that the two flights that lie side by side keep their order
  mine.sort((p, q) => { const f = w => (w.t.at ??= Math.min(...w.p.map(p => -p[0]))); return f(p) - f(q); }); for (const w of mine) delete w.t.at;
  const order = [], left = new Set(mine), foot = mine.flatMap(w => [w.n[0], w.n[w.n.length - 1]]).sort((a, b) => { const at = id => { const w = mine.find(w => w.n.includes(id)); return hyp(...w.p[w.n.indexOf(id)].map((v, i) => v - l[0][i])); }; return at(a) - at(b); })[0]; let end = foot, s0 = 0;
  while (left.size) { const w = [...left].find(w => w.n[0] === end || w.n[w.n.length - 1] === end); if (!w) break; left.delete(w); if (w.n[0] !== end) { w.p.reverse(); w.n.reverse(); } order.push(w); end = w.n[w.n.length - 1]; }
  for (const w of order) { const p = [], n = []; w.p.forEach((q, i) => { const s = i === 0 && moved.has(w.n[0]) ? moved.get(w.n[0]) : on(...q, s0, s0 + 26).s; for (let c = 0; i && c < l.length; c++) if (cum[c] > s0 + 0.15 && cum[c] < s - 0.15) { p.push(l[c]); n.push(`true${no}/${c}`); } p.push(place(s)); n.push(w.n[i]); moved.set(w.n[i], s); s0 = s; }); w.p = p; w.n = n; k++; }
  for (const w of ways) w.n.forEach((id, i) => { if (moved.has(id)) w.p[i] = place(moved.get(id)); }); log(`${k} pieces of measured stairs lie on their true line`);
}
// The sidewalk of the Golden Gate Bridge lies where the landmark draws it; above Fort Point, at the south tower and in the middle a step to the rail makes a corner where people stand and look.
{ const old = ways.filter(w => w.t.name === NAME), ends = old.flatMap(w => [[w.n[0], w.p[0]], [w.n.at(-1), w.p.at(-1)]]).sort((a, b) => b[1][1] - a[1][1]), at = i => LINE[i].slice(0, 2), put = (p, n) => ways.push({ t: { highway: 'footway', name: NAME }, p, n, kind: WAY.PATH, name: 0 });
  if (old.length) { for (const w of old) ways.splice(ways.indexOf(w), 1); put([ends[0][1], ...LINE.map((_, i) => at(i)), ends.at(-1)[1]], [ends[0][0], ...LINE.map((_, i) => 'gate/' + i), ends.at(-1)[0]]); for (const [k, i] of Object.entries(MARK)) put([at(i), LOOK[k]], ['gate/' + i, 'gate/' + k]); log(`the walk of the Golden Gate Bridge in place of ${old.length} pieces of the map`); } }
for (const w of ways) { // its own name, else the street it runs along; crossings carry the street they cross
  if (w.t.name) { w.name = W.of(w.t.name); continue; } const p = w.p, i = p.length >> 1, a = p[Math.max(0, i - 1)], b = p[i], over = CROSSING(w.kind), s = w.kind === WAY.INDOOR ? null : street((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[0] - a[0], b[1] - a[1], !over, w.kind === WAY.WALK || over ? 26 : 9); if (s) w.name = W.of(s.name);
}
log(`${ways.length} ways on foot, ${ways.filter(w => w.name).length} with the name of a street`);

// Streets without a sidewalk on the map: nothing on foot within 19 m at two of three points along them.
const near = new Map(); for (const w of ways) if (w.kind === WAY.WALK || w.kind === WAY.PLAZA || w.kind === WAY.PATH || w.kind === WAY.STEPS) for (let i = 1; i < w.p.length; i++) { const [ax, az] = w.p[i - 1], [bx, bz] = w.p[i], n = Math.max(1, Math.ceil(hyp(bx - ax, bz - az) / 8)); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, q = Math.floor(x / 10) * 65536 + Math.floor(z / 10), l = near.get(q); if (l) l.push(x, z); else near.set(q, [x, z]); } }
const beside = (x, z, r) => { for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const l = near.get(Math.floor(x / 10 + i) * 65536 + Math.floor(z / 10 + k)); if (l) for (let j = 0; j < l.length; j += 2) if (hyp(l[j] - x, l[j + 1] - z) < r) return true; } return false; };
const along = (p, d) => { for (let i = 1; ; i++) { const l = hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l || i === p.length - 1) { const t = Math.min(1, d / (l || 1)); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; } d -= l; } };
const bare = centre.filter(c => { const L = length(c.p); return L >= 3 && [0.3, 0.5, 0.7].filter(f => beside(...along(c.p, L * f), 19)).length < 2; }), lights = read('corners.json').filter(c => signal.has(c.id)).map(c => [c.x, c.z]), sides = sidewalks({ all: centre, lines: bare, ways, kind: await drawn(), name: W.of, lights });
ways.push(...sides.ways); { const q = sides.said; log(`${bare.length} streets without a sidewalk on the map: ${q.both} have one on both sides as they are drawn, ${q.one} on one, ${q.none} have none, ${q.never} of them not even a roadway (nobody walks there); ${q.km.toFixed(0)} km of new sidewalks, ${q.corners} corners, ${q.crossings} crossings, ${q.ties} corners and ${q.ends} paths tied to what the map has`); }
let added = 0, km = 0; for (const c of centre) { const L = length(c.p); if (L < 12 || !sides.left.has(c)) continue; added++; km += L / 1000; const p = sides.left.get(c); ways.push({ t: {}, p, n: ['c' + c.a, ...p.slice(1, -1).map((_, i) => 'm' + c.id + '/' + i), 'c' + c.b], kind: WAY.ROAD, name: W.of(c.name) }); }
log(`${added} streets (${km.toFixed(0)} km) without a drawn sidewalk go along their rim`);

const g = weave(ways), link = (a, b) => g.edges.push({ a, b, p: [[g.X[a], g.Z[a]], [g.X[b], g.Z[b]]], kind: WAY.LINK, name: 0, w: {} }); straighten(g); compact(g);
// Loose ends join what lies next to them.
// So do the paths of a hill or a lake whose way in from the street nobody has drawn (Bayview Park, Candlestick, the far side of Lake Merced).
for (const [reach, least] of [[30, 0], [150, 1500]]) for (let round = 0, links = 1; round < 6 && links; round++) {
  links = 0; const { find, main, size } = parts(g.X.length, g.edges), look = nearest(g.X, g.Z, reach), best = new Map();
  for (let v = 0; v < g.X.length; v++) { const c = find(v); if (c === main || size.get(c) < least) continue; const u = look(g.X[v], g.Z[v], q => find(q) !== c && size.get(find(q)) >= least, reach); if (u < 0) continue; const d = hyp(g.X[u] - g.X[v], g.Z[u] - g.Z[v]), b = best.get(c); if (!b || d < b.d) best.set(c, { d, u, v }); }
  for (const { u, v } of best.values()) { link(v, u); links++; } if (links) log(`${links} loose parts tied on`);
}
{ // Streets without sidewalks touch the corners around each of their ends.
  const look = nearest(g.X, g.Z, 25), ends = new Set(), foot = new Uint8Array(g.X.length); let k = 0; for (const e of g.edges) if (e.kind === WAY.ROAD) { ends.add(e.a); ends.add(e.b); } else if (e.kind !== WAY.LINK) foot[e.a] = foot[e.b] = 1;
  for (const v of ends) { if (foot[v]) continue; const got = new Set(); for (let i = 0; i < 4; i++) { const u = look(g.X[v], g.Z[v], q => q !== v && foot[q] && !got.has(q), 22); if (u < 0) break; got.add(u); link(v, u); k++; } } log(`${k} links from centre lines to corners`);
}
{ const { find, size } = parts(g.X.length, g.edges); g.edges = g.edges.filter(e => size.get(find(e.a)) > 1500); compact(g); log(`parts kept: ${[...size].filter(s => s[1] > 1500).map(s => (s[1] / 1000).toFixed(0) + ' km').join(', ')}`); }

// Time along each edge, every few metres on its slope; lights and street corners cost a wait.
for (const e of g.edges) {
  const wait = e.kind === WAY.SIGNAL ? 12 : e.kind === WAY.MARKED ? 2 : e.kind === WAY.PLAIN ? 3 : 0, L = length(e.p), n = Math.max(1, Math.round(L / 7)); const gate = W.list[e.name] === NAME, tall = (x, z) => { const y = gate ? high(x, z) : NaN; return y === y ? y : height(x, z); }; let out = wait, back = wait, up = 0, down = 0, h0 = tall(...e.p[0]);
  if (e.kind === WAY.INDOOR) { out += L / SPEED; back += L / SPEED; } else for (let i = 1; i <= n; i++) { const h = tall(...along(e.p, L * i / n)), dh = h - h0; h0 = h; if (dh > 0) up += dh; else down -= dh; out += slowed(L / n, dh, e.kind === WAY.STEPS); back += slowed(L / n, -dh, e.kind === WAY.STEPS); }
  e.out = Math.max(1, Math.round(out / UNIT)); e.back = Math.max(1, Math.round(back / UNIT)); e.up = up; e.down = down; e.len = L;
}
const E = g.edges, N = g.X.length, flat = { n: N, a: E.map(e => e.a), b: E.map(e => e.b), out: E.map(e => e.out), back: E.map(e => e.back) }, H = hubs(flat, { log });
const shape = new Float32Array(E.reduce((s, e) => s + e.p.length, 0) * 2), from = new Uint32Array(E.length + 1), u16 = f => Uint16Array.from(E, e => Math.min(65535, Math.round(f(e)))), xz = new Float32Array(N * 2); let q = 0;
E.forEach((e, i) => { for (const p of e.p) { shape[q * 2] = p[0]; shape[q * 2 + 1] = p[1]; q++; } from[i + 1] = q; }); g.X.forEach((x, i) => { xz[i * 2] = x; xz[i * 2 + 1] = g.Z[i]; });
const buf = pack([{ name: 'nodes', data: { xz: { array: xz, size: 2, step: 0.1 }, y: { array: Float32Array.from(g.X, (x, i) => height(x, g.Z[i])), step: 0.05 } } },
  { name: 'edges', names: W.list, unit: UNIT, data: { a: Uint32Array.from(E, e => e.a), b: Uint32Array.from(E, e => e.b), out: u16(e => e.out), back: u16(e => e.back), len: { array: Float32Array.from(E, e => e.len), step: 0.1 }, up: u16(e => e.up * 10), down: u16(e => e.down * 10), kind: Uint8Array.from(E, e => e.kind), name: u16(e => e.name), from, shape: { array: shape, size: 2, step: 0.1 } } },
  { name: 'hubs', data: { first: H.first, hub: H.hub, there: H.there, home: H.home } }]);
fs.writeFileSync(path.join(DIR, 'walk.bin'), buf); log(`walk.bin: ${N} corners, ${E.length} edges, ${(E.reduce((s, e) => s + e.len, 0) / 1000).toFixed(0)} km, ${(buf.length / 1e6).toFixed(1)} MB`);

// Against plain search, from a few corners to many others. Beyond four and a half hours the stored numbers end.
let bad = 0, seen = 0, far = 0; for (let k = 0; k < 12; k++) { const s = Math.floor((k + 0.5) / 12 * N), d = search(flat, s); for (let t = k; t < N; t += 97) { seen++; let i = H.first[s], j = H.first[t], best = Infinity; while (i < H.first[s + 1] && j < H.first[t + 1]) { const a = H.hub[i], b = H.hub[j]; if (a === b) { best = Math.min(best, (H.there[i] + H.home[i] + H.there[j] + H.home[j]) / 2); i++; j++; } else if (a < b) i++; else j++; } if (d[t] > 65000 && d[t] < Infinity) far++; else if (best !== d[t] && Math.abs(best - d[t]) > 0.51) bad++; } }
log(`checked ${seen} pairs against plain search, ${bad} differ, ${far} too far to store`); if (bad) process.exitCode = 1;
