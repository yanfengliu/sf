// Test stage for the insides: /stage.html?asset=interiors&id=811&t=13. One house with its real rooms, seen from the street, from the two best places in each room (views r12, r12b), from the street door inwards and back towards it (in, out).
//   rooms=3,4,5  only these rooms   floor=1  only this floor   lod=1  level of detail   bare  no house around the rooms   real  levels by distance and painted panes far away, as in the city; else every room is there at once
import * as THREE from 'three';
import { unpack } from '../pack.js';
import { build } from '../buildings/house.js';
import { houseMaterial } from '../buildings/material.js';
import { Pages, turns } from '../../engine/batch.js';
import { openings } from '../buildings/openings.js';
import { shopTable } from '../buildings/shops.js';
import { layout } from './inside.js';
import { rooms } from './cell.js';
import { floorAt, free } from './stoop.js';
import { paneOf } from './sides.js';
import { Interiors } from './index.js';

const HOUSE = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };

export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), id = +(Q.get('id') ?? 811), recs = (await unpack(await (await fetch('/world/buildings.bin')).arrayBuffer()))[0].list, known = await (await fetch('/data/work/interiors.json')).json().catch(() => []), { hero } = await shopTable(unpack), shops = hero.get(recs.slice(0, id).filter(h => !h.gone).length), r = { ...recs[id], ...(shops ? { shops } : {}), o: [0, 0], y: 0.15 };
  const only = Q.get('rooms')?.split(',').map(Number), lod = +(Q.get('lod') ?? 0), real = Q.has('real'); let panes = () => true;
  if (!Q.has('bare')) { // the house: its body, and the painted panes of its four sides
    const g = build(r, 0), nv = g.pos.length / 3, c = Math.cos(r.a), s = Math.sin(r.a), group = [[], [], [], [], []]; for (let i = 0; i < g.idx.length; i += 3) group[1 + paneOf(g, g.idx[i], c, s)].push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
    const start = [], index = []; for (const l of group) { start.push(index.length); for (const v of l) index.push(v); } const far = Math.hypot(...r.ring.map(p => Math.hypot(...p)).sort((a, b) => b - a).slice(0, 1), r.h + 6), pages = new Pages(engine, houseMaterial(engine), HOUSE, { verts: nv, slots: 8, name: 'house' }), h = pages.put({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: new Uint32Array(index) }, nv, group.flatMap(() => [0, 0, 0, far]), { start, count: group.map(l => l.length) }); panes = (i, k, away) => { pages.show(h, 1 + k, !away); return true; };
  }
  const it = sf.inside = new Interiors(engine, [r], { known: [known[id]], panes, force: real ? null : q => (only ? (only.includes(q.id) ? lod : -1) : Q.has('floor') ? (q.k === k0 ? lod : -1) : lod) }), L = layout(r, openings(r), known[id]), list = rooms(L), want = Q.get('floor'), k0 = /^r/.test(want ?? '') ? L.P.zones[+want.slice(1)]?.k ?? L.P.ent.k : +(want ?? L.P.ent.k);
  sf.rooms = list.map(q => ({ id: q.id, k: q.k, name: q.name, home: q.home, wins: q.wins.length, area: +L.W.get(q.id).area.toFixed(1) }));
  const c = Math.cos(r.a), s = Math.sin(r.a), W = (x, z) => { const [u, v] = L.P.S.house(x, z); return [u * c + v * s, -u * s + v * c]; }; sf.views = {};
  for (const q of list) sights(L, q.id).forEach(([x, z, dx, dz], i) => { const y = r.y + L.P.zones[q.id].y, l = W(x + dx * 3000, z + dz * 3000); sf.views['r' + q.id + ['', 'b'][i]] = { at: W(x, z), y: y + 1.5, look: [l[0], y + 1.12, l[1]], fov: 64, inside: true }; });
  const way = L.P.doors.find(d => d.kind === 'street' && !d.garden && d.b < 0); if (way) { // behind the street door: along the steps if there are any
    const z = L.P.zones[way.a], q = z.step, m = [(way.p[0] + way.q[0]) / 2, (way.p[1] + way.q[1]) / 2], n = q ? (q.side ? [-q.side, 0] : [0, 1]) : Math.abs(way.q[0] - way.p[0]) > Math.abs(way.q[1] - way.p[1]) ? [0, 1] : [Math.sign(z.b[0] + z.b[2] - 2 * m[0]) || 1, 0], o = q ? (q.side ? [q.at, q.c] : [q.c, q.at]) : m, at = v => [o[0] + n[0] * v, o[1] + n[1] * v], w = n[0] ? 0 : 1, f = free(L.W.get(z.id).loops, at(300)[1 - w], w, at(300)[w]), far = f ? Math.min(6500, Math.abs((n[w] > 0 ? f[1] : f[0]) - o[w])) : 2500, eye = (v, u, h) => { const [x, y] = at(v), l = W(...at(u)); return { at: W(x, y), y: r.y + floorAt(z, x, y) + 1.52, look: [l[0], r.y + floorAt(z, ...at(u)) + h, l[1]], fov: 68, inside: true }; };
    sf.views.in = eye(250, Math.min(far, 3800), 0.9); sf.views.out = eye(Math.max(900, far - 350), 100, 1.05); }
  const D = L.P.doors.find(d => d.kind === 'front' || d.kind === 'street') ?? L.P.doors[0], dp = D && W(...D.p), far = dp ? Math.hypot(...dp) || 1 : 1, dir = dp ? [dp[0] / far, dp[1] / far] : [0, 1]; for (const [n, m, h, look] of [['street', 13, 1.7, 4.2], ['close', 6, 1.7, 2.4], ['high', 16, 9, 5]]) sf.views[n] = { at: [dir[0] * (far + m), dir[1] * (far + m)], y: h, look: [dir[0] * far * 0.6, look, dir[1] * far * 0.6], fov: 50 };
  const last = engine.pFinal, G = last.uniforms.uGrade.value, col = G.y, K = engine.exposure.uKey.value, glare = K.z, WB = last.uniforms.uWB.value, draw = last.render.bind(last); last.render = (...a) => { const q = it.open && it.at(engine.camera.position), c = q && it.camera(q); G.y = c ? c.colour : col; K.z = glare; if (c) { [K.y, K.z, K.w] = c.key; engine.picture(c.contrast); if (WB.y > 0.05) WB.set(WB.x * c.wb[0], WB.y * c.wb[1], WB.z * c.wb[2]); } draw(...a); }; // the engine sets its exposure anew in every frame, so a room's own values take their place right before the last pass
  await it.settle(real ? { x: 0, y: 3, z: 40 } : { x: 0, y: 3, z: 0 }, 4); if (real) await turns(engine).open(); sf.tick = () => it.update(engine.camera.position); sf.settle = async () => { engine.sky.update(); await it.settle(engine.camera.position, 24); };
}

// Two good places for a camera in a room: free of furniture and of the swing of doors, with the longest view, and the best view the other way. -> [[x, z, dx, dz], ...] in millimetres
function sights(L, id) {
  const { segs, loops } = L.W.get(id), tall = L.F.pieces.filter(p => p.room === id && (p.y ?? 0) + p.h > 1150 && (p.y ?? 0) < 1700 && p.kind !== 'curtain').map(p => { const e = Math.abs(p.n[1]), f = Math.abs(p.n[0]); return [p.at[0] - (p.w * e + p.d * f) / 2, p.at[1] - (p.w * f + p.d * e) / 2, p.at[0] + (p.w * e + p.d * f) / 2, p.at[1] + (p.w * f + p.d * e) / 2]; }), N = 32, dir = Array.from({ length: N }, (_, i) => [Math.cos(i * 6.2832 / N), Math.sin(i * 6.2832 / N)]), xs = loops.flat().map(p => p[0]), zs = loops.flat().map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), step = Math.max(120, Math.sqrt((x1 - x0) * (z1 - z0)) / 22), all = [];
  const holdsAt = (x, z) => { let o = false; for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) o = !o; return o; };
  for (let gap = 280; gap >= 60 && !all.length; gap -= 110) for (let x = x0 + gap; x <= x1 - gap; x += step) for (let z = z0 + gap; z <= z1 - gap; z += step) {
    if (!holdsAt(x, z) || segs.some(s => { const u = (x - s.a[0]) * s.t[0] + (z - s.a[1]) * s.t[1], v = (x - s.a[0]) * s.n[0] + (z - s.a[1]) * s.n[1]; return u > -gap && u < s.L + gap && Math.abs(v) < gap - 1 || s.doors.some(d => v < 950 && v > -10 && u > d.s0 - 200 && u < d.s1 + 200); }) || tall.some(b => x > b[0] - gap && x < b[2] + gap && z > b[1] - gap && z < b[3] + gap)) continue;
    const far = dir.map(([dx, dz]) => { let t = 9000; for (const s of segs) { const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], k = dx * ez - dz * ex; if (Math.abs(k) < 1e-6) continue; const wx = s.a[0] - x, wz = s.a[1] - z, h = (wx * ez - wz * ex) / k, u = (wx * dz - wz * dx) / k; if (h > 0 && h < t && u >= 0 && u <= 1) t = h; } for (const b of tall) { const ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9), a = Math.max(Math.min((b[0] - x) * ix, (b[2] - x) * ix), Math.min((b[1] - z) * iz, (b[3] - z) * iz)), e = Math.min(Math.max((b[0] - x) * ix, (b[2] - x) * ix), Math.max((b[1] - z) * iz, (b[3] - z) * iz)); if (a < e && a > 0 && a < t) t = a; } return t; });
    for (let i = 0; i < N; i++) { let v = 0, least = 1e9; for (let j = -3; j <= 3; j++) { const t = far[(i + j + N) % N]; v += t; least = Math.min(least, t); } all.push([v / 7 + least * 1.5, x, z, ...dir[i]]); } }
  if (!all.length) return [[(x0 + x1) / 2, (z0 + z1) / 2, 1, 0]]; all.sort((a, b) => b[0] - a[0]); const one = all[0], two = all.find(v => v[3] * one[3] + v[4] * one[4] < -0.3) ?? one; return [one.slice(1), two.slice(1)];
}
