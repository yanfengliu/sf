// What stays still of a curtain that real cloth hangs from (close/hung.js draws the cloth itself and moves it): rod, end knobs, brackets, rings. From farther away the cloth is drawn here as well, as it hangs on average.
// Piece: kind 'curtain', style 'hung', at: middle of the window on the face of its wall, n into the room, y 0. rods: [{ y, z, from, to, r, metal, ends, brackets: [x] }], cloth: [{ name, look, rings, bare }] as named in tools/bake/interiors/cloth/hung.77.mjs. Frame: x = [n.z, -n.x] of the plan, y from the floor, z into the room, metres.
import { draped } from './draped.js';
import { M } from './looks.js';

const WHITE = '#e7e5e0';
export function hungUp(b) {
  const { pen, p } = b, lod = pen.lod;
  for (const q of p.rods ?? []) { if (lod > 1) break; const r = q.r ?? 0.008, { y, z, from, to } = q; pen.mat(M.METAL, q.metal ?? '#a98f58', 30, 62); pen.rod([from, y, z], [to, y, z], r, { n: 12 }); for (const e of q.ends === false ? [] : [from, to]) { pen.ball(e + (e === from ? -1 : 1) * r * 1.1, y, z, r * 2.1, { n: 12 }); }
    if (lod) continue; for (const x of q.brackets ?? [from + 0.06, to - 0.06]) { pen.rod([x, y - r * 1.2, 0.002], [x, y - r * 1.2, z], 0.0045, { n: 6 }); pen.box(x - 0.011, y - 0.045, 0, x + 0.011, y + 0.03, 0.004, { r: 0.002, skip: 'B' }); pen.box(x - 0.005, y - r * 1.9, z - r * 1.3, x + 0.005, y - r * 0.9, z + r * 1.3, { r: 0.001 }); } }
  for (const q of p.cloth ?? []) { const T = draped('hung.' + q.name), rod = p.rods?.[q.rod ?? 0];
    if (T && rod && !lod) { pen.mat(M.METAL, rod.metal ?? '#a98f58', 30, 62); const n = q.rings ?? Math.max(4, Math.round(T.w / 0.11)), R = (rod.r ?? 0.008) * 1.9, top = []; for (let i = 0; i < n; i++) { const [x, y, z] = T.at((i + 0.3) / (n - 0.4), 0.002), c = [x, rod.y - R + (rod.r ?? 0.008), rod.z]; top.push(x); const k = 14, at = a => [c[0] + 0.0022 * Math.sin(i * 7.1 + 1) * Math.cos(a), c[1] + Math.cos(a) * R, c[2] + Math.sin(a) * R]; for (let j = 0; j < k; j++) pen.rod(at(j / k * Math.PI * 2), at((j + 1) / k * Math.PI * 2), 0.0013, { n: 5 }); pen.rod([c[0], c[1] - R, c[2]], [x, y - 0.004, z], 0.0009, { n: 4 }); } }
    if (b.net && !lod) b.net({ hung: q.name, house: p.house ?? 77, light: b.light, seed: q.seed, bare: q.bare }); else if (T) { pen.mat(M.VEIL, WHITE, 90, 1, 0, b.light); T.draw(pen, { deep: false }); } }
}
