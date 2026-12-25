// The houses around Lombard and Hyde Street have records of their own (../buildings.mjs -> public/world/buildings.bin), older than those of the rest of the city. This gives them what the others know: the true roof where the fine scan of the
// first blocks did not look, the kind of the house, the depth of its front yard and the mood of its paint (types.mjs), and the colours of roof and street front as the aerials show them (tones.mjs).
//   node tools/bake/houses/first.mjs          after ../buildings.mjs, and again after types.mjs and tones.mjs, which read what it writes; then ../shops.mjs
// Houses modelled or described by hand (o2) keep their looks, and so do the roofs of the first blocks, which were measured ten centimetres fine.
import fs from 'node:fs'; import path from 'node:path';
import { WORK } from '../../data/lib.mjs'; import { OUT, lidar } from '../../build/geo.mjs'; import { pack, unpack } from '../pack.mjs'; import { footLines } from './foot.mjs'; import { openScan, roofOf as scanned } from './roofs.mjs'; import { wellsOf } from './wells.mjs';
import { crown, fallOf, sampler } from '../../../src/world/town/record.js'; import { reached, roofOf, sink } from '../../../src/world/buildings/levels.js'; import { TYPES } from '../../../src/world/buildings/types.js';
const FILE = path.join(OUT, 'buildings.bin'), list = (await unpack(fs.readFileSync(FILE)))[0].list, own = f => { const p = path.join(WORK, 'houses', f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p)) : {}; }, KINDS = own('types.json'), TONES = own('tones.json'), WALLS = own('walls.json');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, light = (a, b, c) => 0.2126 * (a / 255) ** 2.2 + 0.7152 * (b / 255) ** 2.2 + 0.0722 * (c / 255) ** 2.2, inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const l = (await unpack(fs.readFileSync(path.join(OUT, 'land.bin')))).find(q => q.data.city), ground = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array });
const say = { feet: 0, roofs: 0, wells: 0, kept: 0, kinds: 0, tones: 0, walls: 0, party: 0 };

// ---- The ground along the walls, where the straight line from corner to corner will not do. Houses built by hand know their own.
{ const J = lidar('J3', 'ground.f32'); for (const r of list) { if (r.gone || r.o2?.traced) continue; footLines(r, J).forEach((g, i) => { delete r.e[i].g; if (g) { r.e[i].g = g; say.feet++; } }); } }

// ---- Roofs
{ let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const { o } of list) { x0 = Math.min(x0, o[0]); z0 = Math.min(z0, o[1]); x1 = Math.max(x1, o[0]); z1 = Math.max(z1, o[1]); } const G = openScan([x0 - 60, z0 - 60, x1 + 60, z1 + 60]);
  for (const r of list) {
    if (r.gone || r.hero) continue; const S = scanned(r, G); if (!S || S.n < 10 || S.off > 1.4) { say.kept++; continue; }
    const up = S.up.filter(([, , w, d, t]) => t < 1.6 * Math.min(w, d) + 1.6 && (t < 9 || Math.min(w, d) > 6)), rec = { ring: r.ring, e: r.e.map(e => ({ ...e })) }, top = crown(rec, { us: S.us.map(r2), vs: S.vs.map(r2), cell: S.cell, roof: S.kinds.map(k => k.h !== undefined ? { h: r2(k.h) } : { p: k.p.map(p => [+p[0].toFixed(3), +p[1].toFixed(3), r2(p[2])]) }), par: S.par }, 0); if (rec.h < 2.2) { say.kept++; continue; }
    let all = rec.h; const [b0, b1, b2, b3] = top.box; for (let j = 0; j <= 24; j++) for (let i = 0; i <= 24; i++) { const u = b0 + (b2 - b0) * i / 24, v = b1 + (b3 - b1) * j / 24; if (inside(r.ring, u, v)) all = Math.max(all, top.at(u, v)); } for (const [u, v, , , t] of up) all = Math.max(all, top.at(u, v) + t);
    Object.assign(r, { us: rec.us, vs: rec.vs, cell: rec.cell, roof: rec.roof, h: r2(rec.h), top: r2(all) }); delete r.eave; if (rec.eave !== undefined) r.eave = r2(rec.eave); r.e.forEach((e, i) => { delete e.r; if (rec.e[i].r !== undefined) e.r = r2(rec.e[i].r); }); r.up = up.map(([u, v, w, d, t]) => [u, v, w, d, t, top.at(u, v)].map(r2)); delete r.rm; say.roofs++;
    const W = wellsOf({ ...r, type: r.o2 ? undefined : KINDS['b' + r.id]?.[0] }, G), pits = reached(r, top, W.filter(w => !w[5])); for (const [u, v, w, d, , glass] of W) if (glass) r.up.push([u, v, w, d, 0.6, r2(top.at(u, v))]); if (pits.length) { sink(r, pits); r.us = r.us.map(r2); r.vs = r.vs.map(r2); r.up = r.up.filter(([u, v]) => !pits.some(w => Math.abs(u - w[0]) < w[2] / 2 && Math.abs(v - w[1]) < w[3] / 2)); say.wells += pits.length; } if (!r.up.length) delete r.up;
  } }

// ---- Walls against a neighbour are hidden as high as his roof goes, which may be another now.
{ const H = list.filter(r => !r.gone).map(r => { const c = Math.cos(r.a), s = Math.sin(r.a), P = r.ring.map(([u, v]) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c]), x = P.map(p => p[0]), z = P.map(p => p[1]); return { r, c, s, P, top: roofOf(r), b: [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)] }; });
  for (const h of H) { const n = h.P.length, near = H.filter(o => o !== h && o.b[0] < h.b[2] + 1 && o.b[2] > h.b[0] - 1 && o.b[1] < h.b[3] + 1 && o.b[3] > h.b[1] - 1); h.r.e.forEach((e, i) => {
    if (e.k !== 'p') return; const a = h.P[i], b = h.P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, m = Math.max(1, Math.min(9, Math.round(L / 1.2))); let low = 1e9, other = false; for (let q = 0; q < m; q++) { const x = a[0] + (b[0] - a[0]) * (q + 0.5) / m + nx * 0.45, z = a[1] + (b[1] - a[1]) * (q + 0.5) / m + nz * 0.45, o = near.find(o => inside(o.P, x, z)); if (!o) continue; other ||= !o.r.hero; const dx = x - o.r.o[0], dz = z - o.r.o[1]; low = Math.min(low, o.r.y + o.top.at(dx * o.c - dz * o.s, dx * o.s + dz * o.c) - h.r.y); }
    if (other && low < 1e8) { if (Math.abs((e.nb ?? 0) - low) > 0.02) say.party++; e.nb = r2(low); }
  }); } }

// ---- Kinds and colours
for (const r of list) {
  if (r.gone || r.o2) continue; const c = Math.cos(r.a), s = Math.sin(r.a), P = r.ring.map(([u, v]) => [u * c + v * s, v * c - u * s]), k = KINDS['b' + r.id], t = TONES['b' + r.id], w = WALLS['b' + r.id];
  if (k) { if (!TYPES[k[0]]) throw new Error('no kind ' + k[0]); r.type = k[0]; r.style = TYPES[k[0]].style; r.yard = r2(k[1] * 0.4); r.mood = k[2]; delete r.fall; const f = fallOf(P, r.e, r.yard, r.o[0], r.o[1], ground); if (f !== undefined) r.fall = r2(f); say.kinds++; }
  if (t && !r.hero) { r.rc = t.slice(0, 3); delete r.rm; r.rd = t.length > 6 ? clamp(Math.round(t[6] * 0.3), 1, 15) << 4 | clamp(Math.round(Math.log2(light(t[3], t[4], t[5]) / light(t[0], t[1], t[2])) * 2) + 8, 0, 15) : 0; say.tones++; }
  if (w) { r.wall = w; say.walls++; }
}
fs.writeFileSync(path.join(WORK, 'buildings.json'), JSON.stringify(list)); fs.writeFileSync(FILE, pack([{ name: 'buildings', list, data: {} }])); console.log(list.length, 'records', JSON.stringify(say), (fs.statSync(FILE).size / 1e6).toFixed(2), 'MB');
