// What stays still of a curtain that real cloth hangs from (close/hung.js draws the cloth itself and moves it): rod, end knobs, brackets, rings. From farther away the cloth is drawn here as well, as it hangs on average.
// Piece: kind 'curtain', style 'hung', at: middle of the window on the face of its wall, n into the room, y 0. rods: [{ y, z, from, to, r, metal, ends, brackets: [x], drawn: false when another window draws it }], cloth: [{ name, rod: which one, rings, tone, late, bare, tie: { x, y, z, r, hook: [x, y] }: the ribbon that holds it, as it was worked out with }] as named in tools/bake/interiors/cloth/hung.77.mjs. Frame: x = [n.z, -n.x] of the plan, y from the floor, z into the room, metres.
import { draped } from './draped.js';
import { M } from './looks.js';

const WHITE = '#e7e5e0';
// A ribbon round a bundle of cloth, both ends on a small hook in the wall
function ribbon(pen, { x, y, z = 0.068, r = 0.046, hook: [hx, hy] }) {
  const R = r + 0.007, a0 = Math.atan2(0.016 - z, hx - x), ease = v => v * v * (3 - 2 * v), line = s => { const e = s < 0.14 ? ease(s / 0.14) : s > 0.86 ? ease((1 - s) / 0.14) : 1, a = a0 + 0.55 + (2 * Math.PI - 1.1) * Math.min(1, Math.max(0, (s - 0.10) / 0.80)), q = [x + R * Math.cos(a), y + 0.012 * Math.cos(a - a0), z + R * Math.sin(a)]; return [hx + (q[0] - hx) * e, hy + (q[1] - hy) * e, 0.016 + (q[2] - 0.016) * e, 0.006 + 0.008 * e]; };
  pen.mat(M.CLOTH, '#e6e0d0', 235, 0); pen.sheet((s, t) => { const [a, c, d, w] = line(s); return [a, c + (t - 0.5) * 2 * w, d]; }, 40, 2, { two: true, uv: (s, t) => [s * 0.42, t * 0.028] });
  pen.mat(M.METAL, '#a98f58', 30, 62); pen.rod([hx, hy, 0], [hx, hy + 0.003, 0.024], 0.0022, { n: 6 }); pen.rod([hx, hy + 0.003, 0.024], [hx, hy + 0.014, 0.027], 0.0022, { n: 6 }); pen.ball(hx, hy, 0.001, 0.008, { n: 8, rz: 0.003 });
}
export function hungUp(b) {
  const { pen, p } = b, lod = pen.lod;
  for (const q of p.rods ?? []) { if (lod > 1) break; if (q.drawn === false) continue; const r = q.r ?? 0.008, { y, z, from, to } = q; pen.mat(M.METAL, q.metal ?? '#a98f58', 30, 62); pen.rod([from, y, z], [to, y, z], r, { n: 12 }); for (const e of q.ends === false ? [] : [from, to]) { pen.ball(e + (e === from ? -1 : 1) * r * 1.1, y, z, r * 2.1, { n: 12 }); }
    if (lod) continue; for (const x of q.brackets ?? [from + 0.06, to - 0.06]) { pen.rod([x, y - r * 1.2, 0.002], [x, y - r * 1.2, z], 0.0045, { n: 6 }); pen.box(x - 0.011, y - 0.045, 0, x + 0.011, y + 0.03, 0.004, { r: 0.002, skip: 'B' }); pen.box(x - 0.005, y - r * 1.9, z - r * 1.3, x + 0.005, y - r * 0.9, z + r * 1.3, { r: 0.001 }); } }
  for (const q of p.cloth ?? []) { const T = draped('hung.' + q.name), rod = p.rods?.[q.rod ?? 0];
    if (T && rod && !lod) { pen.mat(M.METAL, rod.metal ?? '#a98f58', 30, 62); const n = q.rings ?? Math.max(4, Math.round(T.w / 0.11)), R = (rod.r ?? 0.008) * 1.9, top = []; for (let i = 0; i < n; i++) { const [x, y, z] = T.at((i + 0.3) / (n - 0.4), 0.002), c = [x, rod.y - R + (rod.r ?? 0.008), rod.z]; top.push(x); const k = 14, at = a => [c[0] + 0.0022 * Math.sin(i * 7.1 + 1) * Math.cos(a), c[1] + Math.cos(a) * R, c[2] + Math.sin(a) * R]; for (let j = 0; j < k; j++) pen.rod(at(j / k * Math.PI * 2), at((j + 1) / k * Math.PI * 2), 0.0013, { n: 5 }); pen.rod([c[0], c[1] - R, c[2]], [x, y - 0.004, z], 0.0009, { n: 4 }); } }
    if (q.tie && !lod) ribbon(pen, q.tie);
    if (b.net && !lod) b.net({ hung: q.name, house: p.house ?? 77, light: b.light, seed: q.seed, bare: q.bare, tone: q.tone, late: q.late }); else if (T && q.tone) { pen.mat(M.CLOTH, q.tone, 235, 0); T.draw(pen, { deep: true }); } else if (T) { pen.mat(M.VEIL, WHITE, 90, 1, 0, b.light); T.draw(pen, { deep: false }); } }
}
