// Every shop with a front on the street -> public/world/shops.bin: which house, which of its walls, how far along it, the trade, the name and the house number. Nothing else is stored; what the front looks like is worked out by
// src/world/buildings/shops.js from these facts, the house and its seed.       node tools/bake/shops.mjs        after tools/bake/city.mjs, whose house numbers it uses
// The shops south of the county line are a table of their own in it (`south`), and are not in list.json.
// Names and places: the open map first (ODbL), then what the health department visited since 2025, then the city's register of businesses with a sign on the street (both public domain). Names of persons are already held back by the data session.
import fs from 'node:fs'; import path from 'node:path';
import { load } from '../data/index.mjs'; import { ROOT, WORK } from '../data/lib.mjs'; import { readPbf } from '../data/pbf.mjs'; import { pack, unpack } from './pack.mjs';
import { SECTIONS, SOUTH, centre, join, recordOf, sampler, styleAt, unfold, KIND } from '../../src/world/town/record.js'; import { roofOf, sidesOf } from '../../src/world/buildings/levels.js'; import { STREETS } from '../../src/world/buildings/china.js'; import { TRADES, FROM_MAP, FROM_CITY, BY_WORD, tradeNo } from '../../src/world/buildings/trades.js'; import { HAN } from '../../src/world/buildings/type/han.js';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), OUT = path.join(ROOT, 'public/world'), folder = process.env.HOMES ?? path.join(OUT, 'homes'), open = async f => unpack(fs.readFileSync(path.join(OUT, f)));

// ---- Houses: the ring of each in metres, and which walls look on a street
if (process.env.SF_LAND && !process.env.HOMES) throw new Error('Set HOMES to a trial folder when using SF_LAND');
if (process.env.SF_LAND && !fs.existsSync(process.env.SF_LAND)) throw new Error('Missing trial land at ' + process.env.SF_LAND);
const from = async files => join((await Promise.all(files.map(k => unpack(fs.readFileSync(path.join(folder, `${k}.bin`)))))).map(([it]) => unfold(it))), T = await from(Array.from({ length: SECTIONS }, (_, k) => k)), beyond = fs.existsSync(path.join(folder, `${SOUTH[0]}.bin`)) ? await from(SOUTH) : null, hero = (await open('buildings.bin'))[0].list, land = process.env.SF_LAND ? await unpack(fs.readFileSync(process.env.SF_LAND)) : await open('land.bin');
const homes = [], C = 24, cells = new Map(), key = (i, j) => (i + 1000) * 65536 + j + 1000;
function put(h) {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of h.p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } h.b = [a, b, c, d]; const k = homes.push(h) - 1;
  for (let i = Math.floor(a / C); i <= Math.floor(c / C); i++) for (let j = Math.floor(b / C); j <= Math.floor(d / C); j++) { const q = key(i, j), l = cells.get(q); if (l) l.push(k); else cells.set(q, [k]); }
}
for (const [H, first] of [[T, 0], [beyond, T.n]]) for (let i = 0; i < (H?.n ?? 0); i++) { const [X, Z] = centre(H, i), p = [], f = []; for (let s = H.start[i]; s < H.start[i + 1]; s++) { p.push([X + H.p[s * 2] / 50, Z + H.p[s * 2 + 1] / 50]); f.push((H.k[s * 2] & 7) === KIND.FRONT); } put({ i: first + i, south: first > 0, p, f, un: H.use[i * 2 + 1], style: styleAt(H, i), shops: [] }); }
hero.filter(r => !r.gone).forEach((r, i) => { const c = Math.cos(r.a), s = Math.sin(r.a); put({ i, hero: true, p: r.ring.map(([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]), e: r.e, un: r.un, style: 0, shops: [] }); });
log(homes.length, 'houses');
const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const seg = (a, b, x, z) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1e-6, t = Math.max(0, Math.min(l, ((x - a[0]) * dx + (z - a[1]) * dz) / l)); return { t, l, d: Math.hypot(a[0] + dx * t / l - x, a[1] + dz * t / l - z) }; };
function houseAt(x, z) {
  let best = null, far = 5; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const k of cells.get(key(Math.floor(x / C) + i, Math.floor(z / C) + j)) ?? []) {
    const h = homes[k]; if (x < h.b[0] - far || x > h.b[2] + far || z < h.b[1] - far || z > h.b[3] + far) continue; if (inside(h.p, x, z)) return h;
    h.p.forEach((a, e) => { const q = seg(a, h.p[(e + 1) % h.p.length], x, z); if (q.d < far) { far = q.d; best = h; } }); } return best;
}

// ---- Streets by name, to find the wall that looks on the street of the address
const TYPES = { avenue: 'ave', street: 'st', boulevard: 'blvd', drive: 'dr', place: 'pl', road: 'rd', lane: 'ln', court: 'ct', alley: 'aly', terrace: 'ter', plaza: 'plz', highway: 'hwy', circle: 'cir', square: 'sq', center: 'ctr' }, ways = new Map();
const plain = s => (s ?? '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/^the /, '').replace(/\b0+(?=\d)/g, '').split(' ').map(w => TYPES[w] ?? w).join(' ').trim();
for (const s of load('streets')) { const n = plain(s.name), lines = typeof s.line?.[0]?.[0] === 'number' ? [s.line] : s.line ?? []; for (const l of lines) for (let i = 1; i < l.length; i++) (ways.get(n) ?? ways.set(n, []).get(n)).push([l[i - 1], l[i]]); }
for (const r of load('roads')) if (r.name && r.line?.some(p => p[1] > 10390)) { const n = plain(r.name); for (let i = 1; i < r.line.length; i++) (ways.get(n) ?? ways.set(n, []).get(n)).push([r.line[i - 1], r.line[i]]); } // the city's streets end at the county line
const toWay = (n, x, z) => { let d = 1e9; for (const [a, b] of ways.get(n) ?? []) if (Math.abs(a[0] - x) < 400 && Math.abs(a[1] - z) < 400) d = Math.min(d, seg(a, b, x, z).d); return d; };
// The street sides of a house as runs of walls: old houses have many short ones, and what counts for a shop is the whole side. w: its walls, each with its start o along the side.
const sides = h => h.sides ??= sidesOf(h.p, h.e ?? h.f.map(f => ({ k: f ? 'f' : 'p', st: 'A' }))).map(s => { let o = 0; s.w = Array.from({ length: s.m }, (_, q) => { const e = (s.i + q) % h.p.length, a = h.p[e], b = h.p[(e + 1) % h.p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; o += l; return { e, a, b, l, o: o - l }; }); return s; });
// The side for a shop at x, z on this street, and how far along it lies.
function sideFor(h, x, z, street) {
  let best = null, low = 1e9; const n = plain(street), named = n && toWay(n, x, z) < 70;
  sides(h).forEach((s, k) => {
    if (s.L < 1.8) return; let q = null; for (const w of s.w) { const t = seg(w.a, w.b, x, z); if (!q || t.d < q.d) q = { d: t.d, c: w.o + t.t }; } const { a, b, l } = s.w.reduce((p, w) => w.l > p.l ? w : p), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; let c = q.d + (s.L < 3 ? 4 : 0);
    if (named) { const d0 = toWay(n, mx, mz), d1 = toWay(n, mx + nx * 3, mz + nz * 3); c = q.d * 0.4 + d0 + (d1 < d0 - 1.5 ? 0 : 30); } if (c < low) { low = c; best = { k, c: q.c, L: s.L, d: q.d }; }
  }); return best;
}

// ---- Names
const LITTLE = /^(of|the|and|a|an|in|on|at|for|de|la|di|del|by|to)$/i;
function tidy(s) {
  let t = (s ?? '').replace(/[\u3040-\u9fff\uac00-\ud7a3]+/g, ' ').replace(/\s*[|;/(].*$/, '').replace(/\s+[-\u2013]\s+.*$/, '').replace(/,?\s+(inc|llc|l\.l\.c|corp|corporation|ltd|incorporated|dba.*|lp)\.?$/i, '').replace(/\s+(inc|llc)\.?$/i, '').replace(/\s*#\s*\d+$/, '').replace(/\s+/g, ' ').trim();
  if (t.length > 3 && (t === t.toUpperCase() || t === t.toLowerCase())) t = t.toLowerCase().split(' ').map((w, i) => i && LITTLE.test(w) ? w : w.replace(/^(\W*)(\w)/, (_, p, c) => p + c.toUpperCase())).join(' ');
  return t.length > 48 ? shortened(t) : t;
}
// Up to 48 letters go on a sign in two lines. Longer names end where their meaning allows it, before 'for', 'of', 'and' or a comma; if that leaves too little or still too much, the sign only says what the shop sells.
function shortened(t) { let best = ''; for (const m of t.matchAll(/,?\s+(?:for|of|at|in|on|and|&|by|with|from)\s+|,\s+(?!jr|sr|inc|md|dds)/gi)) { const s = t.slice(0, m.index).trim(); if (s.length >= 10 && s.length <= 48 && s.split(' ').length > 1 && !LITTLE.test(s.split(' ').at(-1))) best = s; } return best; }
const bare = s => tidy(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, ''), COMMON = /^(the|and|cafe|restaurant|bar|market|san|francisco|company|shop|store|salon)$/, words = s => new Set(tidy(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').split(' ').filter(w => w.length > 2 && !COMMON.test(w)));
const alike = (a, b) => { const p = bare(a), q = bare(b); if (!p || !q) return false; if (p.includes(q) || q.includes(p)) return true; const A = words(a), B = words(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n > 0 && n >= Math.min(A.size, B.size) * 0.5; };
const trade = (kind, name, what) => { const t = `${name ?? ''} ${what ?? ''}`; for (const [re, from, to] of BY_WORD) if (from.includes(kind) && re.test(t)) return to; return kind; }, number = v => { const m = /\d+/.exec(v ?? ''); return m ? Math.min(65535, +m[0]) : 0; };
const zh = new Map(), PBF = path.join(ROOT, 'data/raw/osm/SanFrancisco.osm.pbf'), KEPT = path.join(WORK, 'shops/scripts.json'); fs.mkdirSync(path.dirname(KEPT), { recursive: true }); // reading the whole map takes 18 s, so what it says is kept until the map changes
if (fs.existsSync(KEPT) && fs.statSync(KEPT).mtimeMs > fs.statSync(PBF).mtimeMs) for (const [k, v] of JSON.parse(fs.readFileSync(KEPT, 'utf8'))) zh.set(k, v); else { const O = readPbf(PBF); for (const [k, v] of Object.entries(O)) if (v && typeof v === 'object') for (const q of v.values ? v.values() : v) { const t = q.tags; if (!t) continue; const s = t['name:zh-Hant'] ?? t['name:zh'] ?? (/[\u4e00-\u9fff]/.test(t.name ?? '') ? t.name.match(/[\u4e00-\u9fff]+/g).join('') : null) ?? t['name:ja'] ?? t['name:ko'] ?? t['name:ru']; if (s && s.length < 14 && /[\u3040-\u9fff\uac00-\ud7a3\u0400-\u04ff]/.test(s)) zh.set(k[0] + q.id, s); } fs.writeFileSync(KEPT, JSON.stringify([...zh])); }
log(zh.size, 'names in other scripts');

// ---- Who goes where
const lost = { kind: 0, floor: 0, house: 0, street: 0, inside: 0 }; let found = 0;
function add(h, x, z, o, exact) { const w = sideFor(h, x, z, o.street); if (!w) { lost.street++; return false; } if (exact && w.d > 26) { lost.inside++; return false; } h.shops.push({ ...o, k: w.k, s: exact ? w.c : null, l: w.L }); found++; return true; }
for (const s of load('shops')) {
  if (/historic|attraction|military|emergency/.test(s.group) || s.kind === 'artwork' || s.kind === 'company' && !s.name && !s.hidden) continue;
  const t = s.group === 'craft' ? FROM_MAP[s.kind] ?? 'hardware' : s.group === 'club' ? 'club' : FROM_MAP[s.kind]; if (!t) { lost.kind++; continue; }
  if (s.level !== null && !/^0|(^|;)[01](;|$)/.test(String(s.level)) || /^[2-9]|^1\d/.test(s.more?.['addr:floor'] ?? '')) { lost.floor++; continue; }
  const h = houseAt(s.x, s.z); if (!h) { lost.house++; continue; } add(h, s.x, s.z, { name: s.hidden ? '' : tidy(s.name), zh: s.hidden ? '' : zh.get(s.id) ?? '', trade: trade(t, s.name, s.what), street: s.street, no: number(s.number), from: 0 }, true);
}
log('open map', found, JSON.stringify(lost));
const same = (h, o) => h.shops.some(q => alike(q.name, o.name) || q.no && q.no === o.no && plain(q.street) === plain(o.street)), upstairs = u => /^[2-9]\d\d|^\d{4}|fl(oor)?\s*[2-9]|^[2-9](st|nd|rd|th)/i.test(u ?? '');
{ let n = 0; for (const k of load('kitchens')) {
  if (!k.name && !k.hidden || k.closed || k.seen < '2025' || !/restaurant|take-away|^bar|bakery|food shop/.test(k.kind) || upstairs(k.unit)) continue; const h = houseAt(k.x, k.z); if (!h) continue;
  const o = { name: k.hidden ? '' : tidy(k.name), zh: '', trade: trade(FROM_CITY.find(([re]) => re.test(k.kind))?.[1] ?? 'restaurant', k.hidden ? '' : k.name, ''), street: k.street, no: number(k.number), from: 1 }; if ((o.name || k.hidden) && !same(h, o) && add(h, k.x, k.z, o, false)) n++; } log('kitchens', n); }
{ let n = 0; const NOT = /Contractors|Caterers|Mobile|Mail-Order|Special Food|Accommodation|Child Care|Motion Picture|Vending|Amusement|Electronic Shopping/i; for (const b of load('businesses')) {
  if (!b.front || !b.name && !b.hidden || b.home || !b.kind || NOT.test(b.kind) || upstairs(b.unit)) continue; const t = FROM_CITY.find(([re]) => re.test(b.kind))?.[1]; if (!t) continue; const h = houseAt(b.x, b.z); if (!h || !h.shops.length && ![5, 7, 8].includes(h.style)) continue;
  const o = { name: b.hidden ? '' : tidy(b.name), zh: '', trade: trade(t, b.hidden ? '' : b.name, ''), street: b.street, no: number(b.number), from: 2 }; if ((o.name || b.hidden) && h.shops.length < 15 && !same(h, o) && add(h, b.x, b.z, o, false)) n++; } log('register', n); }

// ---- Places along the side: those from registers go by their house number between shops whose place is known, else evenly
const bySide = h => { const m = new Map(); for (const q of h.shops) (m.get(q.k) ?? m.set(q.k, []).get(q.k)).push(q); return [...m.values()]; };
for (const h of homes) for (const l of h.shops.length ? bySide(h) : []) {
  const L = l[0].l, sure = l.filter(q => q.s !== null).sort((a, b) => a.s - b.s), nums = sure.filter(q => q.no); let up = 0; for (let i = 1; i < nums.length; i++) up += Math.sign(nums[i].no - nums[i - 1].no); const free = l.filter(q => q.s === null).sort((a, b) => (a.no - b.no) * (up < 0 ? -1 : 1));
  free.forEach((q, i) => { const lo = up ? nums.filter(p => (p.no - q.no) * up < 0).at(-1) : null, hi = up ? nums.find(p => (p.no - q.no) * up > 0) : null; q.s = lo && hi ? (lo.s + hi.s) / 2 : lo ? (lo.s + L) / 2 : hi ? hi.s / 2 : sure.length ? null : L * (i + 0.5) / free.length; });
  for (const q of free) if (q.s === null) { const p = [0, ...l.filter(w => w.s !== null).map(w => w.s).sort((a, b) => a - b), L]; let b = 0; for (let i = 1; i + 1 < p.length; i++) if (p[i + 1] - p[i] > p[b + 1] - p[b]) b = i; q.s = (p[b] + p[b + 1]) / 2; } // into the widest gap
}
// No more than fit: whoever sells to people in the street stays, and what the open map knows goes before the registers.
let dropped = 0; const worth = q => TRADES[q.trade].rank - 0.6 * q.from; for (const h of homes) { if (!h.shops.length) continue; const walls = bySide(h); h.shops = []; for (const l of walls) { const most = Math.max(1, Math.floor((l[0].l - (h.un > 0 && l[0].l > 5 ? 1.2 : 0)) / 3.1)); l.sort((a, b) => worth(b) - worth(a)); dropped += Math.max(0, l.length - most); h.shops.push(...l.slice(0, most).sort((a, b) => a.s - b.s)); } }
for (const h of homes) for (const q of h.shops) { const w = sides(h)[q.k].w.findLast(w => w.o <= q.s) ?? sides(h)[q.k].w[0]; q.e = w.e; q.s = Math.min(w.l, q.s - w.o); } // back to walls
log('without room', dropped);

// Streets outside Chinatown where many signs are in Chinese too, and how many of the shops that would have one.
const SCRIPT = { 'clement st': 0.5, 'irving st': 0.5, 'noriega st': 0.6, 'taraval st': 0.4, 'san bruno ave': 0.55, 'ocean ave': 0.2, 'balboa st': 0.2, 'geary blvd': 0.12 }, SPEAKS = /^(market|produce|butcher|bakery|asian|jewelry|tea|gifts|salon|pharmacy|health|dentist|office|travel|realty|optician|spa|hardware)$/, share = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };
const inChinese = q => SPEAKS.test(q.trade) && share(q.name + q.no) < (SCRIPT[plain(q.street)] ?? 0) * (q.trade === 'asian' ? 1.5 : 1) ? 1 : 0;
const list = homes.filter(h => h.shops.length);
function table(name, l) {
  const S = l.flatMap(h => h.shops.map(q => ({ h: h.i, ...q }))), names = [''], ix = new Map([['', 0]]), streets = [''], sx = new Map([['', 0]]), way = s => { const t = (s ?? '').replace(/\b0+(?=\d)/, '').replace(/\bStreet$/, 'St').replace(/\bAvenue$/, 'Ave').replace(/\bBoulevard$/, 'Blvd'); let k = sx.get(t); if (k === undefined) { sx.set(t, k = streets.length); streets.push(t); } return k; }, of = s => { let k = ix.get(s); if (k === undefined) { ix.set(s, k = names.length); names.push(s); } return k; }, han = {}; S.forEach((q, i) => { const c = q.zh || HAN[bare(q.name)] || ''; if (c) han[i] = c; });
  return { name, n: S.length, names, streets, han, data: { house: Uint32Array.from(S, q => q.h), wall: Uint8Array.from(S, q => q.e), at: Uint16Array.from(S, q => Math.round(q.s * 10)), trade: Uint8Array.from(S, q => tradeNo(q.trade)), word: Uint16Array.from(S, q => of(q.name)), no: Uint16Array.from(S, q => q.no), street: Uint16Array.from(S, q => way(q.street)), zh: Uint8Array.from(S, inChinese) } };
}

// ---- Strings of red lanterns over Grant Avenue, from Bush Street to Broadway: one every nine or ten metres, none over a crossing. Each belongs to the house on the west side and goes to the front opposite.
// Stored: the house, both ends in centimetres from its middle and above its foot, the beat in which it swings.
const strings = (() => {
  const l = land.find(q => q.data.city), at = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }), [x0, m, z0, from, to] = STREETS.grant, k = Math.hypot(1, m), over = [1204.8, 1101.4, 995.8, 892.9, 842.8, 794.9, 697.3, 599.7, 502.5, 400.5], out = [], dice = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const near = homes.filter(h => !h.hero && h.b[2] > 1090 && h.b[0] < 1260 && h.b[3] > from - 20 && h.b[1] < to + 20), recs = new Map(), rec = i => { if (!recs.has(i)) { const r = recordOf(T, i, at); recs.set(i, { r, roof: roofOf(r) }); } return recs.get(i); };
  // the first front that a line from the middle of the street meets, how high its roof and the ground before it are
  const wall = (x, z, s) => { let best = null; for (const h of near) h.p.forEach((a, e) => { if (!h.f[e]) return; const b = h.p[(e + 1) % h.p.length], dx = s / k, dz = -s * m / k, ex = b[0] - a[0], ez = b[1] - a[1], c = dx * ez - dz * ex; if (Math.abs(c) < 1e-6) return; const t = ((a[0] - x) * ez - (a[1] - z) * ex) / c, q = ((a[0] - x) * dz - (a[1] - z) * dx) / c; if (t > 3 && t < 11 && q > 0.03 && q < 0.97 && (!best || t < best.t)) best = { h, t, x: x + dx * t, z: z + dz * t, dx, dz }; });
    if (!best) return null; const { r, roof } = rec(best.h.i), wx = best.x + best.dx * 0.6 - r.o[0], wz = best.z + best.dz * 0.6 - r.o[1], c = Math.cos(r.a), sn = Math.sin(r.a); best.top = r.y + roof.at(wx * c - wz * sn, wx * sn + wz * c); best.low = at(best.x, best.z); best.r = r; return best; };
  for (let z = to - 14, i = 0; z > from + 8; z -= 8.6 + 1.8 * dice(i), i++) {
    if (over.some(c => Math.abs(c - z) < (c === 842.8 ? 5 : 10.5))) continue; const x = x0 + m * (z - z0), A = wall(x, z, -1), B = wall(x, z, 1); if (!A || !B) continue; const want = 7.2 + 0.9 * dice(i + 500); let a = Math.min(A.low + want, A.top - 0.3), b = Math.min(B.low + want + dice(i + 900) - 0.5, B.top - 0.3); if (a > b + 1.2) a = b + 1.2; if (b > a + 1.2) b = a + 1.2; if (Math.min(a - A.low, b - B.low) < 5.9) continue;
    const { r } = A, cm = v => Math.round(v * 100), off = 0.06; out.push([A.h.i, cm(A.x - A.dx * off - r.o[0]), cm(A.z - A.dz * off - r.o[1]), cm(a - r.y), cm(B.x - B.dx * off - r.o[0]), cm(B.z - B.dz * off - r.o[1]), cm(b - r.y), Math.floor(dice(i + 77) * 256)]);
  } return { name: 'strings', n: out.length, data: { house: Uint32Array.from(out, q => q[0]), ends: Int16Array.from(out.flatMap(q => q.slice(1, 7))), beat: Uint8Array.from(out, q => q[7]) } };
})();
log(strings.n, 'strings of lanterns over Grant Avenue');
const A = table('shops', list.filter(h => !h.hero && !h.south)), S = { ...table('south', list.filter(h => h.south)), first: T.n }, B = table('hero', list.filter(h => h.hero)), bin = pack([A, B, strings, S], { report: true }); fs.writeFileSync(path.join(process.env.HOMES ?? OUT, 'shops.bin'), bin);
log(A.n + B.n, 'shops in the city and', S.n, 'south of it, in', list.length, 'houses,', A.names.length, 'names,', Object.keys(A.han).length, 'in other scripts,', (bin.length / 1e3).toFixed(0), 'KB'); const tally = {}; for (const h of list) for (const q of h.shops) tally[q.trade] = (tally[q.trade] || 0) + 1; log(JSON.stringify(tally));
if (!process.env.HOMES) fs.writeFileSync( // the same as a list to look things up in
path.join(WORK, 'shops/list.json'), JSON.stringify(list.filter(h => !h.south).flatMap(h => h.shops.map(q => { const a = h.p[q.e], b = h.p[(q.e + 1) % h.p.length], t = q.s / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), r = v => +v.toFixed(1); return { house: (h.hero ? 'h' : 'c') + h.i, x: r(a[0] + (b[0] - a[0]) * t), z: r(a[1] + (b[1] - a[1]) * t), wall: q.e, s: r(q.s), l: r(q.l), name: q.name, zh: q.zh, trade: q.trade, no: q.no, street: q.street, from: ['map', 'kitchen', 'register'][q.from] }; }))));
