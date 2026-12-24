// Writes text on anything flat: one small quad per letter, so every word is possible without drawing a new picture. No three.js here, helpers and Node use it too.
//   write(F, 'City Lights', { face: 'serif', s: 3, y: 3.2, cap: 0.34, col: [240, 230, 200], on: [20, 40, 30] })
// F: a Face, or anything with g, p(s, y, d) and out. face: see faces.js. s, y: where the line stands (align: 'c' middle, 'l' left, 'r' right end as the reader sees it; along a wall s grows to the reader's left; y: the foot of the letters). cap: height of a capital in metres, max: greatest width, longer lines get smaller.
// col: the letters, on: what they stand on (needed for soft edges, or the colour of an outline). how: 'paint' (soft edges), 'cut' (single letters, no ground), 'neon' (gives light), 'gold', 'line' (outlined in the colour `on`), 'glow' (a lit box: ground and letters shine at night). bold: 0..1 makes the strokes thicker, track: extra space, in ems.
import T from './metrics.js'; import { place } from './place.js'; import { MAT } from '../geo.js';
const FONTS = {}, sizes = [], boxes = []; for (const [id, f] of Object.entries(T.fonts)) { const m = FONTS[id] = new Map(); [...f.chars].forEach((c, i) => { const [a, x, y, w, h] = f.m.slice(i * 5, i * 5 + 5), b = { a: a / 10, x, y, w, h, sx: 0, sy: 0 }; m.set(c, b); if (w) { sizes.push([w, h]); boxes.push(b); } }); m.kern = f.kern; const H = m.get('H'); m.cap = H ? H.y + H.h - T.pad : T.em * 0.86; m.caps = !m.has('a') && m.has('A'); }
place(sizes, T.W).at.forEach(([x, y], i) => { boxes[i].sx = x; boxes[i].sy = y; });
export const HOW = { paint: 0, cut: 1, neon: 2, gold: 3, line: 4, glow: 5 }, EM = T.em, SHEET = [T.W, T.H];
const REST = ['kai', 'ming', 'hangul', 'kana', 'cyr', 'sans'], find = (F, c) => { let b = F.get(c); if (b) return [F, b]; for (const k of REST) { const f = FONTS[k]; if ((b = f?.get(c))) return [f, b]; } const plain = c.normalize('NFD')[0]; return plain !== c && F.get(plain) ? [F, F.get(plain)] : null; };
const clean = (F, t) => (F.caps ? t.toUpperCase() : t).replace(/'/g, F.has('’') ? '’' : "'");
// The letters of a line in units of the capital's height: [{ b, x, k }], and the width of the whole.
export function line(face, text, track = 0) {
  const F = FONTS[face] ?? FONTS.sans, u = 1 / F.cap, out = []; let x = 0, last = ''; const t = clean(F, String(text)); for (const c of t) { const q = find(F, c); if (!q) continue; const [f, b] = q, k = f === F ? u : u * (FONTS.sans && f.cap !== F.cap ? F.cap / f.cap : 1) * 1.08; if (last) x += (F.kern?.[last + c] ?? 0) / 10 * u + track; if (b.w) out.push({ b, x, k }); x += b.a * k; last = c; } return { at: out, w: x };
}
export const width = (face, text, cap, track = 0) => line(face, text, track).w * cap;
export const has = (face, c) => !!FONTS[face]?.has(c);
export function write(F, text, { face = 'sans', s = 0, y = 0, cap = 0.3, align = 'c', d = 0.004, col = [240, 240, 236], on = [30, 30, 30], how = 'paint', bold = 0, track = 0, max = 1e9, light = 0, tall = 1 } = {}) {
  const { at, w } = line(face, text, track); if (!at.length) return 0; const k = Math.min(cap, max / w), W = w * k, s0 = align === 'l' ? s : align === 'r' ? s + W : s + W / 2, h = k * tall, g = F.g, U = q => (q - 1024) / 16, y0 = y + (cap * tall - h) / 2; g.pen(MAT.LETTER, col, on[0], on[1], on[2], (HOW[how] ?? 0) | Math.round(bold * 31) << 3);
  for (const { b, x, k: e } of at) { const a = s0 - x * k - b.x * e * k, c = a - b.w * e * k, lo = y0 + b.y * e * h, hi = lo + b.h * e * h; g.quad(F.p(a, lo, d), F.p(c, lo, d), F.p(c, hi, d), F.p(a, hi, d), F.out, [[U(b.sx), U(b.sy + b.h), light, 0], [U(b.sx + b.w), U(b.sy + b.h), light, 0], [U(b.sx + b.w), U(b.sy), light, 0], [U(b.sx), U(b.sy), light, 0]]); }
  return W;
}
// Characters under one another, the way old signs carry Chinese; size: height of one character.
export function column(F, text, { face = 'kai', s = 0, y1 = 0, size = 0.4, step = 1.04, ...o } = {}) { const f = FONTS[face] ?? FONTS.kai; if (!f) return 0; let y = y1; for (const c of text) { y -= size * step; write(F, c, { ...o, face, s, y: y + size * 0.08, cap: size * 0.86 }); } return y1 - y; }
// Cuts a name into two lines of about the same length, or leaves it whole.
export function halves(text) { const w = text.split(' '); if (w.length < 2) return [text]; let best = 1, low = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' ').length, b = w.slice(i).join(' ').length, c = Math.max(a, b) + (/^(of|and|the|&|for)$/i.test(w[i - 1]) ? 3 : 0); if (c < low) { low = c; best = i; } } return [w.slice(0, best).join(' '), w.slice(best).join(' ')]; }
