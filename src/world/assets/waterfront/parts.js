// Shared pieces: piles, rails, decks on piles, floating docks, walls with whole windows, roofs.
import { K, SEA, WINS, WIN_ID, inset, fitRect, rect } from './geo.js';
export const C = { conc: '#b3ab9b', concD: '#8d8576', timber: '#6f6355', timberD: '#4d443a', pile: '#6b5f50', pileC: '#b4ad9d', dark: '#1a1815', deck: '#8b8172', asphalt: '#5c5a56', white: '#dedcd4', steel: '#8f9496', roofGrey: '#8d8b85', red: '#8e2f24' };
export const edges = (r, fn) => { for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; fn(r[i], r[i + 1], r[j], r[j + 1], i / 2); } };
export function along(ax, az, bx, bz, step, fn, pad = 0) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, m = l - 2 * pad, n = Math.max(1, Math.round(m / step)); if (m <= 0) return; for (let i = 0; i <= n; i++) { const t = pad + m * i / n; fn(ax + ux * t, az + uz * t, ux, uz, i, n); } }
// gloss 0 marks a line that stands in the tide.
export const pile = (g, x, z, top, r = 0.17, color = C.pile, lx = 0, lz = 0) => g.line(x + lx, -1.4, z + lz, x, top, z, r, r * 0.94, color, 0);
export function rail(g, p, y, { h = 1.07, post = 2.4, rails = 3, r = 0.024, color = '#55534e', closed = false } = {}) {
  const n = p.length / 2; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = i * 2, b = (i + 1) % n * 2, x0 = p[a], z0 = p[a + 1], x1 = p[b], z1 = p[b + 1]; for (let k = 1; k <= rails; k++) g.line(x0, y + h * k / rails, z0, x1, y + h * k / rails, z1, k === rails ? r * 1.25 : r * 0.7, k === rails ? r * 1.25 : r * 0.7, color, 0.3); along(x0, z0, x1, z1, post, (x, z, ux, uz, j) => { if (j || i === 0) g.line(x, y, z, x, y + h, z, r, r, color, 0.3); }); }
}
export function lamp(g, x, y, z, h = 5.5, color = '#3d403f', arm = 0, yaw = 0) { g.line(x, y, z, x, y + h, z, 0.075, 0.045, color, 0.35); const c = Math.sin(yaw) * arm, s = Math.cos(yaw) * arm; if (arm) g.line(x, y + h, z, x + c, y + h + 0.25, z + s, 0.035, 0.03, color, 0.35); g.use('#d9d4c4', K.LIGHT, 0.4, { aux: 0.5 }).cbox(x + c, y + h + (arm ? 0.12 : 0), z + s, 0.34, 0.16, 0.34, 63); g.use(color, K.METAL, 0.5).cbox(x + c, y + h + (arm ? 0.28 : 0.16), z + s, 0.42, 0.05, 0.42, 63); }
export function bollard(g, x, y, z) { g.use('#26282a', K.METAL, 0.6).cyl(x, y, z, x, y + 0.45, z, 0.16, 0.13, 6, 0); g.cyl(x, y + 0.45, z, x, y + 0.6, z, 0.24, 0.2, 6, 2); }
// Deck on piles. `back` is how far in the dark under the deck begins.
export function deckOnPiles(g, ring, { top, thick = 0.65, kind = K.DECK, color = C.deck, side = C.timberD, sideKind = K.PILE, step = 3, r = 0.17, pileColor = C.pile, back = 3, rows = 2, aux = 0.85, skip = null, fenders = 0 } = {}) {
  g.use(color, kind, 0.9, { aux }).flat(ring, top); g.use(side, sideKind, 0.9).walls(ring, top - thick, top); g.use(C.dark, K.PLAIN, 0.95).flat(inset(ring, 0.05), top - thick, false); g.use('#12110f', K.PLAIN, 0.95).walls(inset(ring, back), -1.5, top - thick);
  for (let k = 0; k < rows; k++) edges(inset(ring, 0.45 + k * back * 0.42), (ax, az, bx, bz, i) => { if (skip?.(ax, az, bx, bz)) return; along(ax, az, bx, bz, step * (1 + k * 0.5), (x, z, ux, uz, j) => { if (j) pile(g, x, z, top - thick + 0.05, r, pileColor); }); });
  if (fenders) edges(inset(ring, -0.2), (ax, az, bx, bz) => { if (skip?.(ax, az, bx, bz) || Math.hypot(ax - bx, az - bz) < 5) return; along(ax, az, bx, bz, fenders, (x, z, ux, uz, j) => { if (j) pile(g, x, z, top + 0.25 + 0.15 * ((j * 7) % 3), 0.16, C.timber); }); });
}
// Quay wall with a coping.
export function quay(g, p, top, { h = 5.2, color = C.concD, cope = 0.6, copeColor = C.conc } = {}) { for (let i = 0; i + 3 < p.length; i += 2) { g.use(color, K.CONC).wall(p[i], p[i + 1], p[i + 2], p[i + 3], top - h, top - 0.35); const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3], l = Math.hypot(bx - ax, bz - az); g.use(copeColor, K.CONC); g.push((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bx - ax, bz - az)); g.box(-cope, top - 0.35, -l / 2, 0.12, top + 0.16, l / 2, 63, 0.04); g.pop(); } }
// Floating dock with a timber waler, from a to b.
export function floatDock(g, ax, az, bx, bz, w, { color = '#b0a896', y = SEA } = {}) { const l = Math.hypot(bx - ax, bz - az); g.push(ax, y, az, Math.atan2(bx - ax, bz - az)); g.push(0, 0, 0, Math.PI / 2); g.use('#4b463e', K.PLAIN).box(-l, -0.3, -w / 2 + 0.07, 0, 0.42, w / 2 - 0.07, 51); g.use(color, K.DECK, 0.9, { aux: 0.3 }).box(-l, 0.42, -w / 2 + 0.07, 0, 0.5, w / 2 - 0.07, 55); g.pop(); g.use('#6d5f4e', K.PLAIN).box(-w / 2, 0.18, -0.06, -w / 2 + 0.09, 0.46, l + 0.06, 51 | 4 | 8); g.box(w / 2 - 0.09, 0.18, -0.06, w / 2, 0.46, l + 0.06, 51 | 4 | 8); g.pop(); }
export function guide(g, x, z, top = 4.6, r = 0.2, color = '#b7b0a1') { g.line(x, -1.6, z, x, top, z, r, r, color, 0); g.line(x, top - 0.02, z, x, top + 0.5, z, r * 1.18, 0.02, '#e2e1da', 0.5); }

// Wall on the edge a to b of a positive ring with whole windows centred on it, so no opening is cut at a corner.
export function facade(g, ax, az, bx, bz, y0, y1, { color, win = null, base = 0, floors = 9, margin = 0.5, kind = null, rough = 0.85 } = {}) {
  const L = Math.hypot(bx - ax, bz - az), fin = win ? WINS[win][8] : 0, wk = kind ?? [K.PLAIN, K.SIDING, K.BRICK, K.CORR][fin], id = win ? WIN_ID[win] / 255 : 0; const plain = () => g.use(color, wk, rough);
  const strip = (s0, s1, a, b, u, v) => { if (s1 - s0 < 0.01 || b - a < 0.01) return; const q = s => [bx + (ax - bx) * s / L, bz + (az - bz) * s / L], [px, pz] = q(s0), [qx, qz] = q(s1); g.q(px, a, pz, qx, a, qz, qx, b, qz, px, b, pz, u, v); };
  if (!win) { plain(); strip(0, L, y0, y1, 0, 0); return 0; } const [cw, ch] = WINS[win], n = Math.floor((L - 2 * margin) / cw), yb = y0 + base, nf = Math.min(floors, Math.floor((y1 - yb + 0.05) / ch)); if (n < 1 || nf < 1) { plain(); strip(0, L, y0, y1, 0, 0); return 0; }
  const s = (L - n * cw) / 2, yt = yb + nf * ch; plain(); strip(0, L, y0, yb, -s, y0 - yb); strip(0, L, yt, y1, -s, yt - yb); strip(0, s, yb, yt, -s, 0); strip(L - s, L, yb, yt, L - 2 * s, 0); g.use(color, K.WIN, rough, { aux: id }); strip(s, L - s, yb, yt, 0, 0); return n;
}
export const facades = (g, ring, y0, y1, o) => edges(ring, (ax, az, bx, bz, i) => facade(g, ax, az, bx, bz, y0, y1, typeof o === 'function' ? o(i, Math.hypot(bx - ax, bz - az), (bz - az), -(bx - ax)) : o));
// Flat roof behind a parapet with a coping.
export function flatRoof(g, ring, y, { h = 0.7, cope = '#a9a294', color = C.roofGrey, inner = '#8a8478', t = 0.28, aux = 0.6 } = {}) {
  const r = inset(ring, t), o = inset(ring, -0.05); g.use(cope, K.PLAIN, 0.8); for (let i = 0; i < ring.length; i += 2) { const j = (i + 2) % ring.length; g.q(o[j], y + 0.1, o[j + 1], o[i], y + 0.1, o[i + 1], r[i], y + 0.1, r[i + 1], r[j], y + 0.1, r[j + 1]); } g.walls(o, y - 0.08, y + 0.1); g.use(inner, K.PLAIN, 0.9); for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length; g.wall(r[j], r[j + 1], r[i], r[i + 1], y - h, y + 0.1); } g.use(color, K.ROOF, 0.93, { aux }).flat(r, y - h);
}
// Gable over a w x l plan in the current frame, ridge along z.
export function gable(g, w, l, eave, ridge, { color, kind = K.CORR, over = 0.45, end = 0.35, t = 0.16, wall = null, wallKind = K.PLAIN, fascia = '#cfcabd', aux = 0.2 } = {}) {
  const X = w / 2, Z = l / 2, s = (ridge - eave) / X, ex = X + over, ey = eave - over * s, z0 = -Z - end, z1 = Z + end;
  if (wall) { g.use(wall, wallKind, 0.85); g.t(-X, eave, Z, X, eave, Z, 0, ridge, Z); g.t(X, eave, -Z, -X, eave, -Z, 0, ridge, -Z); }
  g.use(color, kind, 0.75, { aux }); g.q(ex, ey + t, z1, ex, ey + t, z0, 0, ridge + t, z0, 0, ridge + t, z1); g.q(-ex, ey + t, z0, -ex, ey + t, z1, 0, ridge + t, z1, 0, ridge + t, z0);
  g.use(fascia, K.PLAIN, 0.8); for (const k of [1, -1]) { g.push(0, 0, 0, k > 0 ? 0 : Math.PI); g.q(-ex, ey, z1, 0, ridge, z1, 0, ridge + t, z1, -ex, ey + t, z1); g.q(0, ridge, z1, ex, ey, z1, ex, ey + t, z1, 0, ridge + t, z1); g.q(ex, ey, z1, ex, ey, z0, ex, ey + t, z0, ex, ey + t, z1); g.use('#6f6a60', K.PLAIN, 0.9).q(0, ridge, z1, 0, ridge, z0, ex, ey, z0, ex, ey, z1).use(fascia, K.PLAIN, 0.8); g.pop(); }
}
export function hip(g, w, l, eave, ridge, { color, kind = K.TILE, over = 0.5, t = 0.14, fascia = '#cfcabd', flat = 0, aux = 0 } = {}) {
  const X = w / 2 + over, Z = l / 2 + over, d = (1 - flat) * X, x = X - d, z = Z - d, y0 = eave, y1 = ridge; g.use(color, kind, 0.8, { aux }); g.q(X, y0 + t, Z, X, y0 + t, -Z, x, y1, -z, x, y1, z); g.q(-X, y0 + t, -Z, -X, y0 + t, Z, -x, y1, z, -x, y1, -z); g.q(-X, y0 + t, Z, X, y0 + t, Z, x, y1, z, -x, y1, z); g.q(X, y0 + t, -Z, -X, y0 + t, -Z, -x, y1, -z, x, y1, -z);
  g.use(fascia, K.PLAIN, 0.8).box(-X, y0, -Z, X, y0 + t, Z, 51); g.use('#6f6a60', K.PLAIN).q(-X, y0, -Z, X, y0, -Z, X, y0, Z, -X, y0, Z); if (flat > 0) g.use('#a9a69d', K.ROOF, 0.9, { aux: 0.4 }).q(-x, y1, z, x, y1, z, x, y1, -z, -x, y1, -z); }
// Things that sit on flat roofs: units, ducts, vents, a stair head.
export function roofStuff(g, ring, y, rnd, n = 5) { const f = fitRect(ring); g.push(f.x, y, f.z, f.yaw); for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * (f.w - 4), z = (rnd() - 0.5) * (f.l - 4), k = rnd(); if (k < 0.4) { g.use(['#b9b7b0', '#9ea3a2', '#c7c3b6'][i % 3], K.METAL, 0.6, { aux: 0.25 }).box(x - 0.9, 0.25, z - 0.7, x + 0.9, 1.45, z + 0.7, 63); g.use('#3a3d3e', K.METAL, 0.6).cyl(x, 1.45, z, x, 1.55, z, 0.45, 0.45, 8, 2); } else if (k < 0.75) { g.use('#a3a6a4', K.METAL, 0.5, { aux: 0.2 }).cyl(x, 0, z, x, 0.9, z, 0.16, 0.16, 6, 0); g.cyl(x, 0.9, z, x, 1.15, z, 0.28, 0.1, 6, 3); } else if (k < 0.9) { const l = 3 + rnd() * 6; g.use('#a9aba8', K.METAL, 0.5, { aux: 0.2 }).box(x - 0.3, 0.3, z - l / 2, x + 0.3, 0.85, z + l / 2, 63); } else g.use('#a49d8f', K.PLAIN, 0.85).box(x - 1.4, 0, z - 1.8, x + 1.4, 2.5, z + 1.8); } g.pop(); }
export { K, SEA, inset, fitRect, rect };
