// Squares, terraces, garden walls and stairs that somebody laid out by hand: regions/<region>/ground.js, described in regions/README.md. They replace what the rules know about a place.
// Plain numbers in, plain numbers out: the page, its helpers and the bakes all read the same files.
import { GROUND as M } from '../heights.js';
import { boxOf } from '../sheets.js';
import { LINE, MARGIN, PATH, PLACE, lines } from './facts.js'; import { STREETS } from './ways.js'; import { Inside } from '../ponds/list.js';

export const STONES = ['concrete', 'granite', 'brick', 'cobble', 'slate', 'tile', 'asphalt', 'gravel', 'sand', 'soil', 'mulch', 'lawn', 'wood', 'rubber', 'dune', 'wild'], BONDS = ['stack', 'running', 'herringbone', 'random'];
const SOFT = new Set(['soil', 'mulch', 'lawn', 'dune', 'wild']), STEP = { concrete: 0, brick: 1, wood: 3, granite: 4 }, DROPS = ['steps', 'paths', 'lots', 'pits', 'drives', 'paint', 'rails'];
// What of a ring lies inside a box.
export function clipped(ring, [x0, z0, x1, z1]) { for (const [k, v, s] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const o = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = (p[k] - v) * s, b = (q[k] - v) * s; if (a >= 0) o.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); ring = o; if (ring.length < 3) return []; } return ring; }
// How a stone looks when nobody says anything else. size: metres across and along, 0 = no joints; joint: its width; vary: how much one stone differs from the next.
const LOOK = {
  concrete: { colour: '#979389', size: [1.52, 1.52], joint: 0.007, vary: 0.2 }, granite: { colour: '#918f8b', size: [0.6, 0.6], joint: 0.005, vary: 0.3 }, brick: { colour: '#7b5c52', size: [0.203, 0.102], joint: 0.007, vary: 0.45, bond: 'running' },
  cobble: { colour: '#74716d', size: [0.2, 0.12], joint: 0.014, vary: 0.5, bond: 'running' }, slate: { colour: '#61656a', size: [0.6, 0.45], joint: 0.007, vary: 0.4 }, tile: { colour: '#a8957e', size: [0.3, 0.3], joint: 0.004, vary: 0.2 }, asphalt: { colour: '#6b6a68' },
  gravel: { colour: '#948b7a' }, sand: { colour: '#b5a37f' }, soil: { colour: '#4f3e2c' }, mulch: { colour: '#3b2c1e' }, lawn: { colour: '#4a5630' }, wood: { colour: '#75685a', size: [0.14, 2.44], joint: 0.006, vary: 0.4, bond: 'running' }, rubber: { colour: '#6f463b' }, dune: { colour: '#9b9081' }, wild: { colour: '#6b6547' }, // sand with tufts of beach grass; knee-high grass that nobody mows
};
const num = Number.isFinite, place = p => Array.isArray(p) && num(p[0]) && num(p[1]), HEX = /^#[0-9a-f]{6}$/i, MANY = 65000;
export const linear = c => [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
export const within = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const frame = (l, m = 0) => { const b = [1e9, 1e9, -1e9, -1e9]; for (const p of l) { b[0] = Math.min(b[0], p[0] - m); b[1] = Math.min(b[1], p[1] - m); b[2] = Math.max(b[2], p[0] + m); b[3] = Math.max(b[3], p[1] + m); } return b; }, meet = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// ---- heights: one number, a plane through three places, or a smooth skin over more of them (a thin plate that is bent as little as possible)
function solve(A) { const n = A.length; for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-9) return null; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } } return A.map((r, i) => r[n] / r[i]); }
const bend = d2 => d2 > 1e-12 ? d2 * Math.log(d2) : 0;
function skin(y) {
  if (num(y)) return { x: 0, z: 0, c: [y, 0, 0], p: null }; if (!Array.isArray(y) || y.length < 3 || !y.every(q => place(q) && num(q[2]))) return null;
  const x = y.reduce((a, q) => a + q[0], 0) / y.length, z = y.reduce((a, q) => a + q[1], 0) / y.length, P = y.map(q => [q[0] - x, q[1] - z, q[2]]), n = P.length;
  if (n === 3) { const c = solve(P.map(q => [1, q[0], q[1], q[2]])); return c && { x, z, c, p: null }; }
  const A = P.map((q, i) => [...P.map((r, j) => i === j ? 0 : bend((q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2)), 1, q[0], q[1], q[2]]); for (let k = 0; k < 3; k++) A.push([...P.map(q => k ? q[k - 1] : 1), 0, 0, 0, 0]); const w = solve(A); return w && { x, z, c: w.slice(n), p: P.map((q, i) => [q[0], q[1], w[i]]) };
}
export const heightOf = (s, x, z) => { const u = x - s.x, v = z - s.z; let y = s.c[0] + s.c[1] * u + s.c[2] * v; if (s.p) for (const q of s.p) y += q[2] * bend((q[0] - u) ** 2 + (q[1] - v) ** 2); return y; };

const away = (L, x, z) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], bx = L[i][0] - ax, bz = L[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))); d = Math.min(d, Math.hypot(x - ax - bx * t, z - az - bz * t)); } return d; };

// files: [{ region, value }], value being what a region's ground.js exports. warn(where, what is wrong). water: the same for lakes and ponds (ponds/list.js), over which a region may lay something of its own.
// -> { paves: every look once, of(sheet): what lies on it, or null }. A part with a mistake is reported and left out, the rest stays.
export function made(files, warn = () => {}, water = null) {
  const paves = [], ids = new Map(), all = { areas: [], yards: [], walls: [], steps: [], drop: [] };
  const colour = (c, or, at) => { if (c === undefined) return linear(or); if (HEX.test(c)) return linear(c); warn(at, `"${c}" is not a colour like #a0a0a0`); return linear(or); };
  const pave = (p, at) => {
    if (!p) return null; if (typeof p === 'string') p = { stone: p }; const look = LOOK[p.stone]; if (!look) { warn(at, `there is no stone "${p.stone}": ${STONES.join(', ')}`); return null; }
    const size = p.size === 0 ? [0, 0] : num(p.size) ? [p.size, p.size] : p.size ?? look.size ?? [0, 0], bond = p.bond ?? look.bond ?? 'stack', b = p.bands, base = colour(p.colour, look.colour, at); if (!BONDS.includes(bond)) warn(at, `there is no bond "${bond}": ${BONDS.join(', ')}`);
    const look2 = { stone: STONES.indexOf(p.stone), colour: base, other: p.other ? colour(p.other, look.colour, at) : base, share: p.other ? p.share ?? 0.5 : 0, vary: p.vary ?? look.vary ?? 0, size, joint: p.joint ?? look.joint ?? 0, grout: p.grout ? colour(p.grout, look.colour, at) : base.map((v, i) => v * [0.42, 0.40, 0.37][i]), bond: Math.max(0, BONDS.indexOf(bond)), gloss: p.gloss ?? 0, bands: b ? { every: b.every ?? 6, wide: b.wide ?? 0.6, colour: colour(b.colour, look.colour, at), both: !!b.both } : null };
    const key = JSON.stringify(look2); let id = ids.get(key); if (id === undefined) { if (paves.length >= MANY) return null; ids.set(key, id = paves.length); paves.push(look2); } return { id, turn: num(p.turn) ? p.turn : null, from: place(p.from) ? p.from : null, soft: SOFT.has(p.stone) };
  };
  for (const { region, value } of [STREETS, ...(water ? [water] : []), ...files]) {
    const say = (what, i, name) => `${region}/ground.js, ${what} ${i}${name ? ` (${name})` : ''}`, each = (k, f) => { const l = value?.[k]; if (l === undefined) return; if (!Array.isArray(l)) return warn(`${region}/ground.js`, `${k} must be a list`); l.forEach((o, i) => { const at = say(k, i, o?.name), r = o && f(o, at); if (r) all[k].push(r); }); };
    each('areas', (o, at) => { let r = o.ring; if (!Array.isArray(r) || r.length < 3 || !r.every(place)) return warn(at, 'needs a ring of three or more places [x, z]'); if (Math.hypot(r[0][0] - r.at(-1)[0], r[0][1] - r.at(-1)[1]) < 0.02) r = r.slice(0, -1); const y = o.y === undefined ? null : skin(o.y); if (o.y !== undefined && !y) return warn(at, 'y must be a height, or three or more [x, z, height] that do not lie in one line'); if (y === null && !num(o.up) && !o.pave) return warn(at, 'says nothing: give y, up or pave'); let melt = null; if (o.melt) { const L = o.melt.line; if (!y || !Array.isArray(L) || L.length < 2 || !L.every(place) || !(o.melt.wide > 0)) warn(at, 'melt needs a y, a line of two or more places and wide'); else melt = { line: L, wide: o.melt.wide }; } return { name: o.name ?? '', melt, only: { walk: 1, lot: 2, raised: 3 }[o.only] ?? 0, ...(o.clip ? { clip: true, holes: o.holes } : {}), ring: r.map(p => [p[0], p[1]]), y, up: num(o.up) ? o.up : 0, pave: pave(o.pave, at), edge: o.hang > 0 ? { ...(pave(o.edge ?? 'wood', at) ?? {}), hang: o.hang } : pave(o.edge, at), box: frame(r) }; });
    each('yards', (o, at) => { // only a look for ground that keeps its shape: repaint.js
      if (!Array.isArray(o.ring) || o.ring.length < 3 || !o.ring.every(place)) return warn(at, 'needs a ring of three or more places [x, z]');
      const p = typeof o.pave === 'string' ? { stone: o.pave } : o.pave, look = p && LOOK[p.stone]; if (p && !look) return warn(at, `there is no stone "${p.stone}": ${STONES.join(', ')}`); if (!p && !o.bare && !(o.water > 0) && !(o.paths > 0)) return warn(at, 'says nothing: give pave, bare, water or paths'); if (o.paths > 1.98) return warn(at, 'paths is how light their asphalt is beside that of an average street, up to 1.98'); if (o.water > 1) return warn(at, 'water is a share from 0 to 1');
      const c = p && (HEX.test(p.colour ?? '') ? p.colour : look.colour); if (p?.colour && c !== p.colour) warn(at, `"${p.colour}" is not a colour like #a0a0a0`);
      return { name: o.name ?? '', ring: o.ring.map(q => [q[0], q[1]]), holes: o.holes, bare: !!o.bare, water: num(o.water) ? o.water : 0, paths: num(o.paths) ? o.paths : 0, grown: !!o.grown, look: p ? [STONES.indexOf(p.stone), ...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), p.shape ?? 0, Math.round((((p.turn ?? 0) % 180) + 180) % 180 / 180 * 255) % 255] : null, box: frame(o.ring) }; });
    each('walls', (o, at) => { if (!Array.isArray(o.line) || o.line.length < 2 || !o.line.every(place)) return warn(at, 'needs a line of two or more places [x, z]'); if (!num(o.top) && !num(o.top?.over) && !(Array.isArray(o.top) && o.top.length === o.line.length && o.top.every(num))) return warn(at, 'top must be a height, one height for every place, or { over: metres }');
      const cap = o.cap ? { high: o.cap.high ?? 0.08, out: o.cap.out ?? 0.03, pave: pave(o.cap.pave ?? o.pave ?? 'concrete', at) } : null;
      if (o.rail && (!num(o.rail.high) || o.rail.high < .25 || o.rail.high > 2.5))
        return warn(at, 'rail.high must be between 0.25 and 2.5 metres');
      const rail = o.rail ? { high: o.rail.high, paint: pave({ stone: 'slate', colour: o.rail.colour ?? '#343f41', size: 0, vary: 0, gloss: .18 }, at) } : null;
      return { line: o.line.map(p => [p[0], p[1]]), top: o.top, thick: o.thick ?? 0.25, pave: pave(o.pave ?? 'concrete', at), cap, rail, box: frame(o.line, 1) }; });
    each('steps', (o, at) => { if (!Array.isArray(o.line) || o.line.length !== 2 || !o.line.every(place)) return warn(at, 'needs line: [foot, head], each a place [x, z]'); if (Math.hypot(o.line[1][0] - o.line[0][0], o.line[1][1] - o.line[0][1]) < 0.2) return warn(at, 'foot and head are the same place'); const stone = STEP[o.stone ?? 'concrete']; if (stone === undefined) warn(at, `steps are made of ${Object.keys(STEP).join(', ')}`); const c = o.colour ? pave({ stone: 'concrete', colour: o.colour, size: 0 }, at) : null; return { line: o.line.map(p => [p[0], p[1]]), wide: o.wide ?? 2, foot: num(o.foot) ? o.foot : null, head: num(o.head) ? o.head : null, n: num(o.n) ? Math.max(1, Math.round(o.n)) : 0, stone: stone ?? 0, tint: c ? c.id + 1 : 0, cheeks: !!o.cheeks, box: frame(o.line, (o.wide ?? 2) / 2 + 1) }; });
    each('drop', (o, at) => { if (!Array.isArray(o.ring) || o.ring.length < 3 || !o.ring.every(place)) return warn(at, 'needs a ring of three or more places [x, z]'); const what = [o.what ?? DROPS].flat(); for (const w of what) if (!DROPS.includes(w)) warn(at, `cannot drop "${w}": ${DROPS.join(', ')}`); return { ring: o.ring, what, box: frame(o.ring) }; });
  }
  // What has a height of its own needs neither the open map's steps nor its paths.
  for (const a of all.areas) if (a.y) all.drop.push({ ring: a.ring, holes: a.holes, what: ['steps', 'paths'], box: a.box });
  const some = Object.values(all).some(l => l.length), kept = new Map();
  return { paves, all, of(name) { if (!some) return null; if (kept.has(name)) return kept.get(name); const b = boxOf(name), big = [b[0] - MARGIN, b[1] - MARGIN, b[2] + MARGIN, b[3] + MARGIN], o = {}; let n = 0; for (const k in all) n += (o[k] = all[k].filter(q => meet(q.box, big))).length; kept.set(name, n ? o : null); return n ? o : null; } };
}

// The facts of a sheet without what somebody took out by hand, and with the asphalt of its paths as light as somebody says (yards: paths; the fourth number of a path, 128: like an average street).
export function without(D, { drop, yards = [] }) {
  const light = D.pn ? yards.filter(y => y.paths) : []; if (light.length) { const pa = D.pa.slice(); lines(D.pp, D.pn, (p, i) => { const m = p[p.length >> 1]; for (const y of light) if (within(y.ring, m[0], m[1])) pa[i * 4 + 3] = Math.round(y.paths * 128); }); D = { ...D, pa }; }
  if (!drop.length) return D; const far = new Map(), E = { ...D }, gone = (what, x, z) => drop.some(d => d.what.includes(what) && x > d.box[0] && x < d.box[2] && z > d.box[1] && z < d.box[3] && (d.ring.length > 24 ? inn(d).has(x, z) : within(d.ring, x, z))), inn = d => { let q = far.get(d); if (!q) far.set(d, q = new Inside([d.ring, ...(d.holes ?? [])])); return q; }, few = (keys, n, ok) => { const l = []; for (let i = 0; i < n; i++) if (ok(i)) l.push(i); if (l.length === n) return; for (const [k, s] of keys) { const a = E[k]; if (!a) continue; const b = new a.constructor(l.length * s); l.forEach((i, j) => { for (let e = 0; e < s; e++) b[j * s + e] = a[i * s + e]; }); E[k] = b; } };
  const runs = (P, N, rest, what) => { if (!E[P]?.length) return; const ok = [], pts = []; lines(E[P], E[N], (p, i) => { const w = what(i); let c = 0; if (w) for (const q of p) if (gone(w, q[0], q[1])) c++; const mid = p[p.length >> 1]; ok[i] = !(w && (c * 2 > p.length || gone(w, (p[0][0] + p.at(-1)[0]) / 2, (p[0][1] + p.at(-1)[1]) / 2) && gone(w, mid[0], mid[1]))); if (ok[i]) for (const q of p) pts.push(q[0], q[1]); }); if (ok.every(v => v)) return; E[P] = new E[P].constructor(pts); few([[N, 1], ...rest], ok.length, i => ok[i]); };
  runs('pp', 'pn', [['pa', 4]], i => D.pa[i * 4] === PATH.STEPS ? 'steps' : 'paths'); runs('mp', 'mn', [['mk', 1]], () => 'paint'); runs('rp', 'rn', [['rk', 1]], () => 'rails');
  few([['tp', 2]], E.tp.length / 2, i => !gone('pits', E.tp[i * 2], E.tp[i * 2 + 1])); few([['dp', 2], ['dw', 1], ['dq', 2]], E.dw.length, i => !gone('drives', E.dp[i * 2], E.dp[i * 2 + 1])); few([['sp', 2], ['sa', 1], ['sr', 2], ['sk', 1]], E.sk.length, i => !gone('paint', E.sp[i * 2], E.sp[i * 2 + 1])); few([['gp', 2], ['gl', 1], ['gn', 1]], E.gn.length, i => !gone('paint', E.gp[i * 2], E.gp[i * 2 + 1]));
  if (drop.some(d => d.what.includes('paint'))) { E.ck = E.ck.slice(); for (let i = 0; i < E.ck.length; i++) if (gone('paint', E.cq[i * 2], E.cq[i * 2 + 1])) E.ck[i] &= ~15; }
  if (drop.some(d => d.what.includes('lots'))) { E.lh = E.lh.slice(); let o = 0; lines(E.lp, E.ln, (p, i) => { if (E.lk[i] === LINE.LOT) p.forEach((q, k) => { if (gone('lots', q[0], q[1])) E.lh[o + k] = 0; }); o += p.length; }); }
  return E;
}

// What lies on what in one sheet. A stack is a set of areas on top of each other: the last one that has a height gives the height, the last one that has a paving the look.
export class Made {
  constructor(areas) { this.areas = areas; this.in = areas.map(a => new Inside([a.ring, ...(a.holes ?? [])])); this.stacks = []; this.ids = new Map(); this.box = areas.reduce((b, { box: a }) => [Math.min(b[0], a[0]), Math.min(b[1], a[1]), Math.max(b[2], a[2]), Math.max(b[3], a[3])], [1e9, 1e9, -1e9, -1e9]); }
  // The stack at a place, -1 where nobody laid anything.
  at(x, z) {
    const b = this.box; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return -1; let key = ''; const on = []; for (let i = 0; i < this.areas.length; i++) { const a = this.areas[i]; if (x > a.box[0] && x < a.box[2] && z > a.box[1] && z < a.box[3] && this.in[i].has(x, z)) { on.push(a); key += i + ','; } } if (!on.length) return -1; let id = this.ids.get(key);
    if (id === undefined) { let y = null, up = 0, pave = null, edge = null, bent = false, mid = null, only = 3, melt = null; if (on.some(a => !a.only)) only = 0; else only = on.reduce((s, a) => s | a.only, 0); for (const a of on) { if (a.y) { y = a.y; up = 0; bent = !!a.y.p; melt = a.melt; } up += a.up; if (a.pave) { pave = a.pave; mid = [(a.box[0] + a.box[2]) / 2, (a.box[1] + a.box[3]) / 2]; } if (a.edge) edge = a.edge; } this.ids.set(key, id = this.stacks.length); this.stacks.push({ y, up, melt, pave, edge, mid, bent: bent || !y && !!up, own: !!y || !!up, only }); } return id;
  }
  // under: how high the ground would be without all this
  height(s, x, z, under) { const q = this.stacks[s], m = q.melt; let y = q.y ? heightOf(q.y, x, z) : under; if (m) { const t = Math.min(1, away(m.line, x, z) / m.wide); y = under + (y - under) * t * t * (3 - 2 * t); } return y + q.up; }
}

// Where each corner lies in the pattern of a paving: across and along. ax: the direction of the streets there as the ground stores it, for pavings without one of their own.
export const GRID = 9.403, turnOfAxis = ax => (GRID + ax / 127 * 45) * Math.PI / 180;
export const pattern = (p, x, z, ax) => { const t = p.turn === null ? -turnOfAxis(ax) : p.turn * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), X = x - (p.from?.[0] ?? 0), Z = z - (p.from?.[1] ?? 0); return [X * c + Z * s, -X * s + Z * c]; };
export const axisOf = (p, ax) => { if (p.turn === null) return ax; let a = (-p.turn - GRID) % 90; if (a > 45) a -= 90; if (a <= -45) a += 90; return Math.round(a / 45 * 127); };

// ---- walls that stand by themselves, and flights of steps. lay: the ground so far; the treads join it.
export function build(hand, { O, lay, inside, axis, say }) {
  const P = [], I = [], up = (y, or) => y === null ? or : y; let walls = 0, flights = 0; const dirt = 9, byte = p => [p.id & 255, p.id >> 8];
  for (const w of hand.walls) {
    const L = w.line, n = L.length, loop = n > 3 && Math.hypot(L[0][0] - L[n - 1][0], L[0][1] - L[n - 1][1]) < 0.02, half = w.thick / 2, dir = i => { const a = L[i], b = L[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, l]; };
    // the corners of both faces, mitred where the wall turns
    const S = []; let run = 0; for (let i = 0; i < n; i++) { const a = i ? dir(i - 1) : loop ? dir(n - 2) : dir(0), b = i < n - 1 ? dir(i) : loop ? dir(0) : a, mx = -(a[1] + b[1]), mz = a[0] + b[0], ml = Math.hypot(mx, mz) || 1, f = 1 / Math.max(0.4, (-a[1] * mx + a[0] * mz) / ml); if (i) { const c = Math.ceil(a[2] / 3), p = L[i - 1], h = Array.isArray(w.top) ? w.top : null; for (let k = 1; k < c; k++) { const t = k / c; S.push({ x: p[0] + a[0] * a[2] * t, z: p[1] + a[1] * a[2] * t, nx: -a[1], nz: a[0], s: run + a[2] * t, top: h ? h[i - 1] + (h[i] - h[i - 1]) * t : w.top }); } run += a[2]; } S.push({ x: L[i][0], z: L[i][1], nx: mx / ml * f, nz: mz / ml * f, s: run, top: Array.isArray(w.top) ? w.top[i] : w.top, turn: i > 0 && i < n - 1 || loop }); }
    for (const q of S) { q.g = [-1, 1].map(e => { const d = half + 0.12; return lay.at(q.x + q.nx * e * d, q.z + q.nz * e * d); }); const g = q.g.filter(v => v !== null); q.ok = g.length > 0 && inside(q.x, q.z, -0.01); if (!q.ok) continue; const hi = Math.max(...g), lo = Math.min(...g); q.g = q.g.map(v => v ?? lo); if (!num(q.top)) q.top = hi + q.top.over; }
    const face = (a, b, e, out, y0, y1, p, foot) => { const [i, j] = byte(p), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * e, nz = dx / l * e, V = (q, y, f) => O.v(q.x + q.nx * e * out, y, q.z + q.nz * e * out, nx, 0, nz, 0, q.s, y, Math.max(0, y - f), 9, M.PAVE, 0, i, j), A = V(a, y0(a), foot(a)), B = V(b, y0(b), foot(b)), C = V(b, y1(b), foot(b)), D = V(a, y1(a), foot(a)); O.face(A, B, C, nx, 0, nz); O.face(A, C, D, nx, 0, nz); };
    const flat = (a, b, out, y, p, ny = 1) => { const [i, j] = byte(p), ax = axisOf({ turn: Math.atan2(b.x - a.x, -(b.z - a.z)) * 180 / Math.PI }, 0), V = (q, e) => O.v(q.x + q.nx * e * out, y(q), q.z + q.nz * e * out, 0, ny, 0, ax, e * out, q.s, dirt, 0, M.PAVE, 0, i, j), A = V(a, -1), B = V(b, -1), C = V(b, 1), D = V(a, 1); O.face(A, B, C, 0, ny, 0); O.face(A, C, D, 0, ny, 0); };
    const end = (q, sg, out, y0, y1, p, foot, shift = out - half) => { const [i, j] = byte(p), dx = q.nz * sg, dz = -q.nx * sg, V = (e, y) => O.v(q.x + q.nx * e * out + dx * shift, y, q.z + q.nz * e * out + dz * shift, dx, 0, dz, 0, e * out, y, Math.max(0, y - foot(q)), 9, M.PAVE, 0, i, j), A = V(-1, y0(q)), B = V(1, y0(q)), C = V(1, y1(q)), D = V(-1, y1(q)); O.face(A, B, C, dx, 0, dz); O.face(A, C, D, dx, 0, dz); };
    const cap = w.cap, body = q => q.top - (cap ? cap.high : 0), top = q => q.top, foot = e => q => q.g[e > 0 ? 1 : 0]; let any = false;

    // Sloping rails follow the mitres of the wall. Keep the uprights
    // vertical. Their foot follows the slope across the width of a post.
    function railing(a, b, first, last) {
      const { high, paint } = w.rail, length = b.s - a.s;
      if (length < .095 || !paint) return;
      const foot = () => -1e3;
      function beam(A, B, halfWidth, from, to, caps) {
        const low = q => q.top + from, high = q => q.top + to;
        for (const e of [-1, 1]) face(A, B, e, halfWidth, low, high, paint, foot);
        if (!caps) {
          flat(A, B, halfWidth, high, paint);
          flat(A, B, halfWidth, low, paint, -1);
        }
        if (caps || first) end(A, -1, halfWidth, low, high, paint, foot, 0);
        if (caps || last) end(B, 1, halfWidth, low, high, paint, foot, 0);
      }
      beam(a, b, .028, high - .05, high, false);
      beam(a, b, .019, .06, .09, false);
      const tx = (b.x - a.x) / length, tz = (b.z - a.z) / length;
      const post = t => ({ x: a.x + tx * t, z: a.z + tz * t, nx: -tz, nz: tx,
        s: a.s + t, top: a.top + (b.top - a.top) * t / length });
      const count = Math.max(1, Math.ceil((length - .062) / .12));
      for (let i = 0; i <= count; i++) {
        if (i === count && !last) continue;
        const support = i === 0 || i === count || i % 10 === 0;
        const r = support ? .022 : .012;
        const t = .031 + (length - .062) * i / count;
        beam(post(t - r), post(t + r), r, support ? -.016 : .087, high - .046, true);
      }
    }
    for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i]; if (!a.ok || !b.ok || !inside((a.x + b.x) / 2, (a.z + b.z) / 2)) continue; any = true; for (const e of [-1, 1]) { face(a, b, e, half, q => Math.min(foot(e)(q), q.top) - 0.25, body, w.pave, foot(e)); if (cap) { face(a, b, e, half + cap.out, body, top, cap.pave, () => -1e3); } } flat(a, b, half + (cap?.out ?? 0), top, cap?.pave ?? w.pave); if (cap && cap.out > 0.01) flat(a, b, half + cap.out, body, cap.pave, -1);
      if (w.rail) railing(a, b, !loop && i === 1, !loop && i === S.length - 1);
    }
    if (!loop) for (const [q, sg] of [[S[0], 1], [S.at(-1), -1]]) if (q.ok) { end(q, sg, half, r => Math.min(...r.g) - 0.25, body, w.pave, r => Math.min(...r.g)); if (cap) end(q, sg, half + cap.out, body, top, cap.pave, () => -1e3); } if (any) walls++;
  }
  for (const f of hand.steps) {
    const [a, b] = f.line, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, hw = f.wide / 2, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!inside(mx, mz)) continue; const y0 = up(f.foot, lay.at(a[0] - dx * 0.2, a[1] - dz * 0.2)), y1 = up(f.head, lay.at(b[0] + dx * 0.2, b[1] + dz * 0.2)); if (y0 === null || y1 === null || y1 - y0 < 0.04) continue;
    const n = f.n || Math.max(1, Math.round((y1 - y0) / 0.155)), h = (y1 - y0) / n, tread = l / n, seed = Math.floor(Math.abs(a[0] * 7.3 + a[1] * 3.1)) & 255, V = (s, r, y, nx, ny, nz, u, v, c, part) => O.v(a[0] + dx * s - dz * r, y, a[1] + dz * s + dx * r, nx, ny, nz, axis(mx, mz), u, v, c, f.tint, M.STAIR, f.stone, part, seed), quad = (A, B, C, D, nx, ny, nz) => { O.face(A, B, C, nx, ny, nz); O.face(A, C, D, nx, ny, nz); }, low = (s, r) => Math.min(y0, lay.at(a[0] + dx * s - dz * r, a[1] + dz * s + dx * r) ?? y0) - 0.3;
    for (let i = 0; i < n; i++) { const s0 = i * tread, s1 = s0 + tread, y = y0 + h * (i + 1), id = P.length / 3, long = tread; // riser, then the tread behind it; the last tread is level with the head
      quad(V(s0, -hw, y - h - 0.01, -dx, 0, -dz, -hw, 0, h, 1), V(s0, hw, y - h - 0.01, -dx, 0, -dz, hw, 0, h, 1), V(s0, hw, y, -dx, 0, -dz, hw, h, h, 1), V(s0, -hw, y, -dx, 0, -dz, -hw, h, h, 1), -dx, 0, -dz);
      quad(V(s0, -hw, y, 0, 1, 0, -hw, long, long, 0), V(s0, hw, y, 0, 1, 0, hw, long, long, 0), V(s1, hw, y, 0, 1, 0, hw, 0, long, 0), V(s1, -hw, y, 0, 1, 0, -hw, 0, long, 0), 0, 1, 0);
      for (const [s, r] of [[s0, -hw], [s0, hw], [s1, hw], [s1, -hw]]) P.push(a[0] + dx * s - dz * r, y, a[1] + dz * s + dx * r); I.push(id, id + 1, id + 2, id, id + 2, id + 3);
      for (const e of [-1, 1]) { const nx = -dz * e, nz = dx * e, r = hw * e, f0 = low(s0, r + e * 0.1), f1 = low(s1, r + e * 0.1); quad(V(s0, r, f0, nx, 0, nz, s0, f0, 9, 2), V(s1, r, f1, nx, 0, nz, s1, f1, 9, 2), V(s1, r, y, nx, 0, nz, s1, y, 9, 2), V(s0, r, y, nx, 0, nz, s0, y, 9, 2), nx, 0, nz); } }
    if (f.cheeks) for (const e of [-1, 1]) { // a low wall on either side that rises with the steps
      const wide = 0.22, r0 = (hw - 0.01) * e, r1 = (hw + wide) * e, at = [[-0.15, y0 + h + 0.12], [Math.max(0.05, tread * 0.5), y0 + h * 1.5 + 0.12], [l - tread * 0.5, y1 + 0.12], [l + 0.12, y1 + 0.12]], N = [-dz * e, dx * e];
      for (let k = 1; k < at.length; k++) { const [s0, t0] = at[k - 1], [s1, t1] = at[k]; for (const [r, g] of [[r0, -1], [r1, 1]]) { const f0 = low(s0, r) , f1 = low(s1, r), nx = N[0] * g, nz = N[1] * g; quad(V(s0, r, f0, nx, 0, nz, s0, f0, 9, 2), V(s1, r, f1, nx, 0, nz, s1, f1, 9, 2), V(s1, r, t1, nx, 0, nz, s1, t1, 9, 2), V(s0, r, t0, nx, 0, nz, s0, t0, 9, 2), nx, 0, nz); } quad(V(s0, r0, t0, 0, 1, 0, s0, 0, 9, 2), V(s1, r0, t1, 0, 1, 0, s1, 0, 9, 2), V(s1, r1, t1, 0, 1, 0, s1, wide, 9, 2), V(s0, r1, t0, 0, 1, 0, s0, wide, 9, 2), 0, 1, 0); }
      for (const [[s, t], g] of [[at[0], -1], [at.at(-1), 1]]) { const y = low(s, r1), nx = dx * g, nz = dz * g; quad(V(s, r0, y, nx, 0, nz, 0, y, 9, 2), V(s, r1, y, nx, 0, nz, wide, y, 9, 2), V(s, r1, t, nx, 0, nz, wide, t, 9, 2), V(s, r0, t, nx, 0, nz, 0, t, 9, 2), nx, 0, nz); } }
    flights++;
  }
  if (P.length) { const n = lay.P.length / 3, m = lay.I.length, a = new Float32Array(lay.P.length + P.length), b = new Uint32Array(m + I.length), k = new Uint8Array((m + I.length) / 3).fill(PLACE.WALK); a.set(lay.P); a.set(P, n * 3); b.set(lay.I); I.forEach((v, q) => { b[m + q] = v + n; }); k.set(lay.K); lay.P = a; lay.I = b; lay.K = k; }
  if (walls) say.freeWalls = walls; if (flights) say.freeSteps = flights;
}
