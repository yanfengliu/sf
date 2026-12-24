// Test stage for the insides: /stage.html?asset=interiors&id=811&floor=0. One floor of one house without its ceiling, walls and furniture as plain solids; a first look until the real rooms are built.
import * as THREE from 'three';
import { unpack } from '../pack.js';
import { Mesher } from '../kit.js';
import { assetMaterial } from '../assets.js';
import { openings } from './openings.js';
import { layout } from './inside.js';

const TONE = { bed: '#c9c3b6', sofa: '#6f7f88', counter: '#d8d4c8', table: '#8a6242', wardrobe: '#d6d0c2', bookcase: '#7a5a3c', rug: '#8d4a3a' };
export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), id = +(Q.get('id') ?? 811), recs = (await unpack(await (await fetch('/world/buildings.bin')).arrayBuffer()))[0].list, known = await (await fetch('/data/work/interiors.json')).json().catch(() => []);
  const r = recs[id], { P, W, F } = layout(r, openings(r), known[id]), k = +(Q.get('floor') ?? P.ent.k), m = new Mesher(), b = P.at.get(k), x0 = b.edges.reduce((s, e) => s + e.a[0], 0) / b.edges.length, z0 = b.edges.reduce((s, e) => s + e.a[1], 0) / b.edges.length, X = q => [(q[0] - x0) / 1000, (q[1] - z0) / 1000];
  for (const z of P.zones) { const room = W.get(z.id); if (z.k !== k || !room) continue; m.use({ color: '#e4ded0', rough: 0.9 }); for (const s of room.segs) { const cut = [...s.doors.map(d => [d.s0, d.s1, 0, d.head]), ...s.wins.map(w => [w.s0, w.s1, w.sill, w.head])].sort((p, q) => p[0] - q[0]), wall = (a, c, y0, y1) => { if (c - a < 1 || y1 - y0 < 1) return; const A = X([s.a[0] + s.t[0] * a, s.a[1] + s.t[1] * a]), B = X([s.a[0] + s.t[0] * c, s.a[1] + s.t[1] * c]); m.quad([A[0], y0 / 1000, A[1]], [B[0], y0 / 1000, B[1]], [B[0], y1 / 1000, B[1]], [A[0], y1 / 1000, A[1]], [s.n[0], 0, s.n[1]]); }; let at = 0; for (const [a, c, y0, y1] of cut) { wall(at, a, 0, 2400); wall(Math.max(at, a), c, 0, y0); wall(Math.max(at, a), c, y1, 2400); at = Math.max(at, c); } wall(at, s.L, 0, 2400); } }
  for (const p of F.pieces) if (p.k === k && p.kind !== 'lamp') { m.use({ color: TONE[p.kind] ?? '#9a948a', rough: 0.8 }); const [x, z] = X(p.at); m.at({ p: [x, (p.y + p.h / 2) / 1000, z], r: [0, Math.atan2(p.n[0], p.n[1]), 0] }, () => m.box(p.w / 1000, p.h / 1000, p.d / 1000, { bevel: 0.01 })); }
  const g = m.build(), M = assetMaterial(); for (const [scene, mat] of [[engine.opaque, M.main], [engine.casters, M.shadow]]) scene.add(new THREE.Mesh(g, mat)); sf.views = { above: { at: [0, 9], h: 12, look: [0, 0, 0], fov: 45 } };
}
