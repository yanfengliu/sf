// Windows that stand open, and the way of the film through house 77. node tools/bake/interiors/check-open.mjs
//   An open window has a real hole of the promised size: rays from the street reach the room through it, past panes, bars and the net in the draught. A shut one lets none through.
//   A net in strong air hangs above the hole from the first moment it is up to the last.
//   In house 77 a camera gets from the kitchen window to the living room window with 25 cm to spare on all sides, 15 at the windows. What is on the way on purpose (the coffee being poured) is measured apart.
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { build } from '../../../src/world/buildings/house.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { cell } from '../../../src/world/interiors/cell.js';
import { M } from '../../../src/world/interiors/looks.js'; import { drapeOf } from '../../../src/world/buildings/within.js';
import { UV } from '../../../src/world/interiors/pen.js';
import { TABLE as T } from '../../../src/world/interiors/cell.js';
import { DOWN, SPELL, UP, blown, lowest, packed, unpacked } from '../../../src/world/interiors/draught.js';
import { toWorld } from '../../../src/world/interiors/inside.js';

const all = records(), known = facts(), t0 = performance.now();
// Corners of a room with its cloth where the shader has it at second t (CLOTH in material.js).
function moved(c, t) {
  const P = Float64Array.from(c.position), D = c.table, ax = D.subarray(4, 8); for (let v = 0; v < c.n; v++) {
    if (c.aCol[v * 4 + 3] !== M.VEIL || !c.aSd[v * 4 + 2] || c.aSd[v * 4 + 1] > 2) continue; const k = (T.LIGHT + 2 + c.aSd[v * 4 + 3] * 5) * 4, o = [ax[0] * D[k] + ax[2] * D[k + 1], ax[1] * D[k] + ax[3] * D[k + 1]], uv = i => c.aUv[v * 4 + i] / UV, L = uv(3), f = uv(2), s = Math.max(0, L / 2 - 0.01 - uv(1)), [pull, u] = unpacked(c.aSd[v * 4 + 2]), [z, y, a] = blown(s, L, uv(0), pull, c.aSd[v * 4] / 255, t, u), m = z + (Math.cos(a) - 1) * f;
    P[v * 3] += o[0] * m; P[v * 3 + 1] += s - y + Math.sin(a) * f; P[v * 3 + 2] += o[1] * m;
  } return P;
}
// The panes of a room as triangles beside its own.
const paned = c => c.glass.map(g => { const q = (s, t) => [g.c[0] + g.a[0] * s, g.c[1] + g.h * t, g.c[2] + g.a[2] * s]; return [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]; });
// Does anything cross the way from a to b? tri: list of [a, b, c]
function crossed(a, b, tris) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; for (const [p, q, r] of tris) { const e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], f = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], k = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(k) < 1e-12) continue; const s = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / k; if (u < 0 || u > 1) continue; const g = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * g[0] + d[1] * g[1] + d[2] * g[2]) / k; if (v < 0 || u + v > 1) continue; const w = (f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / k; if (w > 0 && w < 1) return true; } return false; }
function trisNear(P, idx, m, at, r) { const out = [], p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; for (let i = 0; i < m; i += 3) { const a = p(idx[i]), b = p(idx[i + 1]), c = p(idx[i + 2]); if ([0, 1, 2].every(k => Math.min(a[k], b[k], c[k]) < at[k] + r && Math.max(a[k], b[k], c[k]) > at[k] - r)) out.push([a, b, c]); } return out; }

// ---- holes. kind of the frame -> least share of the window that must be free when it stands open
// Drapes keep what their share of the window is; stairs, and furniture that stands before a window, are left out.
const LEAST = { 1: 0.30 /* a blind that is drawn up still hides the top of a sash that has been let down */, 2: 0.6, 3: 0.33, 5: 0.14 }, NAMES = { 1: 'sash', 2: 'casement', 3: 'slider', 5: 'three-part' }, seen = {}, STEP = 11, before = (L, id, w, s) => L.F.pieces.some(p => { if (p.room !== id || p.kind === 'curtain' || p.kind === 'lamp' || (p.y ?? 0) + (p.kind === 'bed' ? 1300 : p.h) < w.sill - 150 /* something may stand on it */) return false; const u = (p.at[0] - s.a[0]) * s.t[0] + (p.at[1] - s.a[1]) * s.t[1], e = (p.at[0] - s.a[0]) * s.n[0] + (p.at[1] - s.a[1]) * s.n[1], flat = Math.abs(p.n[0] * s.n[0] + p.n[1] * s.n[1]) > 0.7, a = (flat ? p.w : p.d) / 2, c = (flat ? p.d : p.w) / 2; return e - c < 500 && u > w.s0 - a && u < w.s1 + a; });
for (let i = 3; i < all.length && performance.now() - t0 < 16000; i += 97) {
  const r = all[i]; if (!r || r.gone || r.area * r.h > 9000) continue; const ops = openings(r), L = layout(r, ops, known[i]); if (!L.P.zones?.length) continue; let done = 0;
  for (const [id, room] of L.W) { if (done > 5) break; if (/stair/.test(L.P.zones[id].use)) continue; const wins = room.segs.flatMap(s => s.wins.map(w => ({ w, s }))).filter(({ w, s }) => w.win?.i !== undefined && w.win.shaft === undefined && LEAST[(w.win.frame ?? 1) & 7] && !w.win.ribbed && w.win.cover !== 5 && w.win.cover !== 6 && w.head - w.sill > 700 && w.s1 - w.s0 > 400 && !before(L, id, w, s)); if (!wins.length) continue; done++;
    for (const lod of [0, 2]) for (const open of [false, true]) {
      L.P.air = open ? new Map(wins.map(({ w }) => [w.win.i, { k: 1, lift: 1, u: 0 }])) : undefined; const c = cell(L, id, lod); if (!c) continue; const P = moved(c, 5), glass = paned(c).flatMap(([a, b, d, e]) => [[a, b, d], [a, d, e]]), y0 = r.y + L.P.zones[id].y;
      for (const { w, s } of wins) {
        const kind = (w.win.frame ?? 1) & 7, at = (u, y, e) => { const q = L.P.S.house(s.a[0] + s.t[0] * u + s.n[0] * e, s.a[1] + s.t[1] * u + s.n[1] * e), p = toWorld(r, [q[0], y, q[1]]); return [p[0], y0 + y, p[2]]; }, mid = at((w.s0 + w.s1) / 2, (w.sill + w.head) / 2000, 0), tris = trisNear(P, c.index, c.m, mid, 2).concat(glass); let free = 0, n = 0;
        for (let a = 0; a < STEP; a++) for (let b = 0; b < STEP; b++) { const u = w.s0 + (w.s1 - w.s0) * (a + 0.5) / STEP, y = (w.sill + (w.head - w.sill) * (b + 0.5) / STEP) / 1000; n++; if (!crossed(at(u, y, -(w.win.deep ?? 100) - 120), at(u, y, 200), tris)) free++; }
        const q = seen[NAMES[kind]] ??= { windows: 0, open: 1, shut: 0 }, share = w.win.cover === 2 ? 1 - drapeOf(w.win.seed).share : 1, got = free / n / share; if (open) { q.windows++; if (got < q.open) { q.open = +got.toFixed(3); q.worst = `${i}/${id}/${w.win.i} level ${lod} cover ${w.win.cover}`; } } else q.shut = Math.max(q.shut, free / n);
      }
    } L.P.air = undefined; }
}
console.log('free share of a window: least when open, most when shut', JSON.stringify(seen)); for (const [k, name] of Object.entries(NAMES)) if (seen[name]) { assert.equal(seen[name].shut, 0, name + ': one can reach through a shut window'); assert.ok(seen[name].open >= LEAST[k], name + ': too little of an open window is free, ' + seen[name].worst); }

// ---- nets in strong air, for every chance number: above the hole while they are up
{ const K = unpacked(packed(1))[0]; let low = 0; for (let q = 0; q < 256; q += 5) for (const L of [1.2, 1.55, 1.75, 2.1]) for (const t of [0, 5000]) low = Math.max(low, lowest(L, K, q / 255, t + UP, t + DOWN, t % SPELL) / L); console.log('a flying net hangs down by at most', low.toFixed(3), 'of its length'); assert.ok(low < 0.6, 'a net in strong air must clear the open lower half of its window'); }

// ---- house 77
const r = all[77], ops = openings(r), L = layout(r, ops, known[77]), A = [-281.41, 47.20, -70.45], B = [-293.13, 47.29, -62.91], KITCHEN = 12, HALL = 8, LIVING = 9; L.P.air = new Map([[18, { k: 1, lift: 1, u: 0 }], [0, { k: 1, lift: 1, u: 0 }]]);
const len = Math.hypot(...A.map((v, i) => B[i] - v)), f = A.map((v, i) => (B[i] - v) / len), side = [-f[2] / Math.hypot(f[0], f[2]), 0, f[0] / Math.hypot(f[0], f[2])], up = [side[1] * f[2] - side[2] * f[1], side[2] * f[0] - side[0] * f[2], side[0] * f[1] - side[1] * f[0]].map(v => -v);
// The least distance of the way to a triangle, both seen along the way: [distance, metres along]
function gap(p) { const q = p.map(v => { const d = v.map((x, i) => x - A[i]), dot = e => d[0] * e[0] + d[1] * e[1] + d[2] * e[2]; return [dot(side), dot(up), dot(f)]; }); let best = [1e9, 0]; let within = true, sign = 0; for (let i = 0; i < 3; i++) { const a = q[i], b = q[(i + 1) % 3], ex = b[0] - a[0], ey = b[1] - a[1], k = Math.max(0, Math.min(1, -(a[0] * ex + a[1] * ey) / (ex * ex + ey * ey || 1))), d = Math.hypot(a[0] + ex * k, a[1] + ey * k), s = a[2] + (b[2] - a[2]) * k; if (d < best[0] && s > -0.6 && s < len + 0.6) best = [d, s]; const c = Math.sign(ex * -a[1] - ey * -a[0]); if (c) { if (sign && c !== sign) within = false; sign = c; } } if (within && sign) { const [a, b, c] = q, D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]), u = (-a[0] * (c[1] - a[1]) + a[1] * (c[0] - a[0])) / D, v = (-a[1] * (b[0] - a[0]) + a[0] * (b[1] - a[1])) / D, s = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v; if (s > -0.6 && s < len + 0.6) return [0, s]; } return best; }
const NAME = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k])), rooms = [KITCHEN, HALL, LIVING], PANES = 7 /* material of the painted panes: gone once the rooms stand */, tight = [], pieces = L.F.pieces, set = pieces.filter(p => p.kind === 'brew'), measure = list => { for (const id of rooms) for (let part = 0, c; part < 8 && (c = cell(L, id, 0, part)); part++) { if (part && c.n === 0) break; const cloth = c.aCol.some((v, i) => i % 4 === 3 && v === M.VEIL && c.aSd[i - 1]); for (const t of cloth ? [UP, 3, 5, 7, 9, DOWN] : [5]) { const P = moved(c, t); for (let i = 0; i < c.m; i += 3) { const v = [0, 1, 2].map(k => c.index[i + k]); if (t !== UP && !(c.aCol[v[0] * 4 + 3] === M.VEIL && c.aSd[v[0] * 4 + 2]) && cloth) continue; const p = v.map(k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]); if (c.aCol[v[0] * 4 + 3] === M.SHUT || p.every(q => Math.abs(q[1] - 47.24) > 1.6)) continue; const [d, s] = gap(p); if (d < 0.4) list.push([d, s, id, NAME[c.aCol[v[0] * 4 + 3]], t]); } } } };
L.F.pieces = pieces.filter(p => !set.includes(p)); measure(tight);
{ const g = build(r, 0), W = v => [g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]]; for (let i = 0; i < g.idx.length; i += 3) { const v = [g.idx[i], g.idx[i + 1], g.idx[i + 2]], id = g.col[v[0] * 4 + 3]; if (id === PANES) continue; const [d, q] = gap(v.map(W)); if (d < 0.4) tight.push([d, q, 'house', id, 0]); } }
const told = list => { list.sort((a, b) => a[0] - b[0]); const by = new Map(); for (const [d, s, id, what] of list) { const k = id + ' ' + what + ' at ' + s.toFixed(1); if (!by.has(k)) by.set(k, d); } return [...by].slice(0, 9).map(([k, d]) => `${k} m: ${d.toFixed(3)}`).join(', ') || 'nothing within 40 cm'; };
console.log('closest to the way:', told(tight)); for (const [d, s, id, what] of tight) assert.ok(d >= (what === 'VEIL' ? 0.1 : s < 0.7 || s > len - 0.7 ? 0.15 : 0.25), `${id} ${what} is ${d.toFixed(3)} m from the way, ${s.toFixed(1)} m along it`);
if (set.length) { const list = []; L.F.pieces = set; for (const id of rooms) L.W.get(id).segs = []; measure(list); console.log('the coffee:', told(list)); }
console.log(((performance.now() - t0) / 1000).toFixed(1) + ' s');
