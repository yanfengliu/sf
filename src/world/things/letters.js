// Words of the street name plates and bus stops. The drawn letters (assets/furniture/type.js) once, as distances from their edge; for every word which letters stand where. No three.js here: a helper makes both.
import { glyph, layout } from '../assets/furniture/type.js';

export const CAP = 40, CW = 48, CH = 64, SIDE = 5, FOOT = 18, COLS = 16, REACH = 5; // texels: height of a capital, one cell, room left of a letter and below its foot, how far the distances go
const SET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-.\'&/<>', CELL = new Map([...SET].map((c, i) => [c, i])), S = 0.16, rows = Math.ceil(SET.length / COLS), ARROW = 0.92;
const drawn = c => c === '<' || c === '>' ? { s: S, w: ARROW, top: 1, bottom: 0, lines: c === '>' ? [[[0.04, 0.5], [0.80, 0.5]], [[0.50, 0.80], [0.84, 0.5], [0.50, 0.20]]] : [[[0.88, 0.5], [0.12, 0.5]], [[0.42, 0.80], [0.08, 0.5], [0.42, 0.20]]] } : glyph(c, 'D');

// How far (x, y) lies outside the strokes of a letter; inside negative.
function outside(g, x, y) {
  let d = 9; const h = g.s / 2; for (const q of g.lines) { const n = q.length, m = q.closed ? n : n - 1; if (n === 1) d = Math.min(d, Math.hypot(x - q[0][0], y - q[0][1]) - h); for (let i = 0; i < m; i++) { const a = q[i], b = q[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], L = Math.hypot(ux, uy); if (L < 1e-6) continue; const px = x - a[0], py = y - a[1], t = (px * ux + py * uy) / L, dx = Math.max(-t, t - L), dy = Math.abs(px * uy - py * ux) / L - h, r = dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy); if (r < d) d = r; if (i > 0 || q.closed) { const c = Math.hypot(px, py) - h; if (c < d) d = c; } } }
  return Math.max(d, y - g.top, g.bottom - y);
}
// Red: distance from the edge, green: share of the texel covered.
export function sheet() {
  const W = COLS * CW, H = rows * CH, a = new Uint8Array(W * H * 2), to = v => Math.max(0, Math.min(255, Math.round(v * 255))); [...SET].forEach((c, k) => { const g = drawn(c), x0 = (k % COLS) * CW, y0 = Math.floor(k / COLS) * CH; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const d = outside(g, (i + 0.5 - SIDE) / CAP, (j + 0.5 - FOOT) / CAP) * CAP, o = ((y0 + j) * W + x0 + i) * 2; a[o] = to(0.5 - d / (2 * REACH)); a[o + 1] = to(0.5 - d); } }); return { W, H, a };
}
// The letters of a word: [cell, where its left edge stands], the word's width and how much of its height times width is ink. wide: the letters of a number each in a field of this width.
export function set(str, { track = 1.08, wide = 0 } = {}) {
  const out = []; let W = 0, ink = 0; if (wide) { [...str].forEach((c, i) => { const g = drawn(c); out.push([CELL.get(c), (i + 0.5) * wide - g.w / 2]); ink += g.s * 1.9; }); W = str.length * wide; } else { const L = layout(str, 'D', track); let i = 0; for (const c of str) { if (c === ' ' || !glyph(c, 'D')) continue; out.push([CELL.get(c) ?? 0, L.glyphs[i++][1]]); } W = L.width; for (const [g] of L.glyphs) for (const q of g.lines) for (let j = 1; j < q.length; j++) ink += Math.hypot(q[j][0] - q[j - 1][0], q[j][1] - q[j - 1][1]) * g.s; }
  return { out, W, ink: Math.min(0.5, ink / Math.max(W, 0.1)) };
}
// The lines that stop here, as they stand on the plate: up to four rows. -> [text, ...]
export function rowsOf(text) { const l = text.split(' ').filter(Boolean); if (/[a-z]{3}/.test(text)) return l.slice(0, 4); const n = Math.min(4, l.length < 3 ? l.length : Math.ceil(l.length / 2)), out = Array.from({ length: n }, () => []); l.forEach((w, i) => out[Math.min(n - 1, Math.floor(i * n / l.length))].push(w)); return out.map(r => r.join(' ')); }
// Every word of the city: names once as they are and once in capitals, the hundreds with an arrow either way, the lines of the stops. -> texture data and for each word { first letter, letters, width, ink }.
export function lettering({ names, stops }) {
  const L = [], T = [], put = r => { T.push(L.length / 4, r.out.length, r.W, r.ink); for (const [c, x] of r.out) L.push(c, x, 0, 0); return T.length / 4 - 1; }, name = names.map(n => [put(set(n)), put(set(n.toUpperCase()))]), number = []; for (let i = 0; i <= 99; i++) for (const s of [`${i || 1}${i ? '00' : ''}>`, `<${i || 1}${i ? '00' : ''}`]) number.push(put(set(s, { wide: 1.35 }))); const stop = stops.map(s => { const r = rowsOf(s).map(t => put(set(t))); return [r[0] ?? 0, r.length]; });
  const pad = (v, w) => { const o = new Float32Array(w * 4 * Math.max(1, Math.ceil(v.length / 4 / w))); o.set(v); return o; }; return { ...sheet(), letters: pad(L, 1024), words: pad(T, 1024), name, number: number[0], stop };
}

// For shaders. letters(): how much of the pixel a word covers. w: its entry in tWords; p: place, capitals 1 high, from the left end and the foot of the word; gx, gy: how p changes from pixel to pixel.
export const LETTERS = /* glsl */`uniform sampler2D tLetters; uniform highp sampler2D tPlaces, tWords;
vec4 wordAt(int i) { return texelFetch(tWords, ivec2(i & 1023, i >> 10), 0); }
float letter(int k, vec2 p, vec2 gx, vec2 gy, float t) {
  vec2 q = texelFetch(tPlaces, ivec2(k & 1023, k >> 10), 0).xy; vec2 at = vec2((p.x - q.y) * ${CAP}.0 + ${SIDE}.0, p.y * ${CAP}.0 + ${FOOT}.0); if (at.x < 0.5 || at.x > ${CW}.0 - 0.5 || at.y < 0.5 || at.y > ${CH}.0 - 0.5) return 0.0; int c = int(q.x); vec2 s = vec2(${COLS * CW}.0, ${rows * CH}.0), uv = (vec2(c % ${COLS}, c / ${COLS}) * vec2(${CW}.0, ${CH}.0) + at) / s;
  float near = t < 2.4 ? clamp(0.5 + (textureLod(tLetters, uv, 0.0).r - 0.5) * ${2 * REACH}.0 / max(t, 0.05), 0.0, 1.0) : 0.0, far = t > 1.3 ? textureGrad(tLetters, uv, gx * ${CAP}.0 / s, gy * ${CAP}.0 / s).g : 0.0; return mix(near, far, smoothstep(1.3, 2.4, t));
}
float letters(vec4 w, vec2 p, vec2 gx, vec2 gy) {
  float t = max(length(gx), length(gy)) * ${CAP}.0, one = 0.0, m = max(0.02, max(length(gx), length(gy))); vec2 b = clamp((min(p + 0.5 * m, vec2(w.z, 1.0)) - max(p - 0.5 * m, vec2(0.0))) / m, 0.0, 1.0); float all = b.x * b.y * w.w, far = smoothstep(6.0, 12.0, t); if (far >= 1.0 || p.y < -0.4 || p.y > 1.12 || p.x < -0.12 || p.x > w.z + 0.12) return all * far;
  int lo = int(w.x), n = int(w.y), a = 0, z = n - 1; for (int i = 0; i < 6 && a < z; i++) { int h = (a + z + 1) >> 1; if (texelFetch(tPlaces, ivec2((lo + h) & 1023, (lo + h) >> 10), 0).y - 0.1 <= p.x) a = h; else z = h - 1; } one = letter(lo + a, p, gx, gy, t); if (a > 0) one = max(one, letter(lo + a - 1, p, gx, gy, t)); return mix(one, all, far);
}
`;
