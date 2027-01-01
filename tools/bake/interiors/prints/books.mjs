// Backs and covers of the books in the flat of the film, for prints.mjs. Every title, every name and every house is invented. Measures in millimetres.
import { blend, clamp, column, dot, fbm, frame, hex, line, mask, mix, rect, ring, rng, shape, soft, tone, vn, way } from './raster.mjs';
const { min, max, abs, exp, sin, cos, PI, hypot } = Math, SERIF = 'Noto Serif SC', SANS = 'Noto Sans SC', KAI = 'KaiTi';
const B = (w, h, k, c, ink, t, a, p, more = {}) => ({ w, h, k, c, ink, t, a, p, ...more });
// k: how it is laid out. han: Chinese, from above to below; text: a textbook; mass: a cheap paperback; trade: a better one; cloth: stamped in gold on linen; kid: a thin book for children; album: photographs
export const SPINES = [
  B(24, 210, 'han', '#ab5138', '#f1e4c4', '家常粵菜三百味', '梁桂珍 編著', '海傍書局', { b: 800, panel: '#e6d5ab', pink: '#74281a' }),
  B(17, 210, 'han', '#6c8570', '#efe8d0', '老火湯水四季譜', '何婉儀', '海傍書局', { f: KAI, b: 700 }),
  B(13, 190, 'han', '#d6c59c', '#78301f', '點心手藝入門', '麥錦全', '海傍書局', { soft: 1 }),
  B(19, 190, 'han', '#34444f', '#e4d6b2', '殘局新解', '曾廣霖', '長堤出版社', { top: '象棋' }),
  B(15, 190, 'han', '#e0d6bd', '#2b241d', '馬炮殘局二百題', '譚少棠', '長堤出版社', { band: '#9c3b2b', soft: 1 }),
  B(22, 200, 'han', '#87694a', '#f1e4c2', '家庭本草手冊', '葉春和', '濟生書屋', { panel: '#ebe0c2', pink: '#4b371f' }),
  B(28, 210, 'han', '#4b6555', '#ece2c4', '經絡與食療', '葉春和 主編', '濟生書屋', { f: KAI, b: 700 }),
  B(12, 180, 'han', '#c9ccb8', '#2f4b3b', '盆栽蘭花三十年', '杜若農', '南圃出版社', { soft: 1 }),
  B(26, 250, 'han', '#557050', '#f0e9ca', '南方庭園草木誌', '杜若農', '南圃出版社', { panel: '#e3dabb', pink: '#36512f' }),
  B(19, 185, 'han', '#e0d7c0', '#2c2723', '舊城西門', '周若溪', '晚晴文庫', { band: '#466078', soft: 1 }),
  B(23, 185, 'han', '#77322c', '#ecddb8', '渡海的人', '賀蘭舟', '晚晴文庫', { soft: 1 }),
  B(16, 185, 'han', '#dbd1b6', '#222d38', '霧港', '周若溪', '晚晴文庫', { band: '#8996a0', soft: 1 }),
  B(27, 185, 'han', '#313c49', '#e2d09f', '長街燈火', '賀蘭舟', '晚晴文庫', { vol: '上', soft: 1 }),
  B(29, 185, 'han', '#343e4a', '#e2d09f', '長街燈火', '賀蘭舟', '晚晴文庫', { vol: '下', soft: 1 }),
  B(31, 210, 'han', '#9d8760', '#2d2219', '金山遠客', '華工百年史話', '僑聲出版社', { b: 900 }),
  B(24, 210, 'han', '#873f33', '#eddfbc', '嶺南百年風物', '馮靜齋', '僑聲出版社', { f: KAI, b: 700 }),
  B(38, 225, 'cloth', '#6f2224', '#cfab58', '漢英實用大字典', '', '文海書局', { han: 1 }),
  B(14, 260, 'han', '#c18b81', '#faf0dc', '女裝裁剪法', '蘇慧貞', '巧手叢書', { soft: 1 }),
  B(11, 260, 'han', '#d3b49f', '#673a33', '毛衣編織花樣', '蘇慧貞', '巧手叢書', { soft: 1 }),
  B(12, 205, 'han', '#dfbd62', '#98332a', '幼學詩百首', '繪圖本', '小星星童書', { b: 800 }),
  B(18, 205, 'han', '#b39e79', '#35281c', '宋人畫山水', '柳石庵', '松風畫苑', { f: KAI, b: 700 }),
  B(16, 190, 'han', '#d8c9a7', '#833026', '粵曲選段', '附工尺譜', '梨園小集', { f: KAI, b: 700, soft: 1 }),
  B(13, 185, 'han', '#879ca3', '#f2ecd9', '三代同堂', '沈素秋', '晚晴文庫', { soft: 1 }),
  B(25, 225, 'han', '#a92c22', '#e9cb80', '通勝', '丙午年', '', { b: 900, soft: 1 }),
  B(46, 280, 'text', '#266a6e', '#f2ede0', 'FUNDAMENTALS OF|BEDSIDE NURSING', 'Harlan · Voss', 'Fourth Edition', { c2: '#cf9d45' }),
  B(42, 280, 'text', '#763242', '#f0e9dc', 'ADULT CARE|NURSING', 'D. Okafor-Lind', 'Volume 2', { c2: '#c9bfae' }),
  B(24, 230, 'text', '#34507c', '#f0ecdf', 'PEDIATRIC ASSESSMENT', 'R. Castellane', 'Second Edition', { c2: '#e0c25e' }),
  B(30, 190, 'text', '#cb7a31', '#241b13', 'THE WARD|DRUG COMPANION', 'Pocket edition', '2019', { c2: '#efe6cf', soft: 1 }),
  B(21, 235, 'text', '#e2ddcf', '#77222e', 'ANATOMY FOR THE NIGHT SHIFT', 'P. Ferrante', '', { c2: '#77222e', soft: 1 }),
  B(28, 175, 'mass', '#22282d', '#dcbb52', 'WHAT THE FOG TOOK', 'LENA MARCHBANKS', '', { soft: 1 }),
  B(24, 175, 'mass', '#a63c30', '#f3ead4', 'THE NINTH TENANT', 'D. K. ALDOUS', '', { soft: 1 }),
  B(19, 203, 'trade', '#d1d4c9', '#2c434f', 'The Salt Road Home', 'Ines Calloway', '', { soft: 1 }),
  B(22, 203, 'trade', '#e2d4af', '#84402b', 'Six Rooms and a Stair', 'Tobias Wrenfield', '', { soft: 1 }),
  B(18, 203, 'trade', '#3b5b50', '#ebe1c1', 'Second Cup', 'Joanna Pellow', '', { soft: 1 }),
  B(26, 240, 'cloth', '#4b3e58', '#c9aa66', 'THE LIGHTHOUSE WINTER', 'E. M. HARROWGATE', ''),
  B(24, 235, 'cloth', '#5d6840', '#d8c58a', 'PLANTS OF THE FOGGY COAST', 'WINIFRED OAKES', ''),
  B(9, 270, 'kid', '#e6ae42', '#2b4560', 'Goodnight, Cable Car', 'Nell Abbotson', ''),
  B(10, 255, 'kid', '#5f9bb0', '#fdf3dc', 'Otter Builds a Boat', 'Nell Abbotson', ''),
  B(14, 290, 'kid', '#c54c34', '#fdeed0', 'THE BIG BOOK OF BRIDGES', 'S. Tillery', ''),
  B(12, 250, 'kid', '#7ca363', '#24361f', 'How Things Stand Up', 'S. Tillery', ''),
  B(17, 300, 'text', '#2b5177', '#ece2c2', 'WORLD ATLAS', 'for Home and School', '', { c2: '#d9c67e' }),
  B(22, 250, 'trade', '#bd4832', '#fbebcc', 'THE WEEKNIGHT WOK', 'Grace Tamsin', ''),
  B(18, 230, 'trade', '#eadec0', '#5b3d24', 'Bread in Small Kitchens', 'Hugh Larkspur', ''),
  B(13, 275, 'text', '#3a7c96', '#fbf6e8', 'ENGLISH FOR NEW NEIGHBORS', 'Book 2', '', { c2: '#f0c64c', soft: 1 }),
  B(50, 300, 'album', '#59302a', '#bf9f5d', '1987 – 1991'), B(44, 290, 'album', '#2f3e4d', '#c4ad74', '1992 – 1998'), B(40, 260, 'album', '#b3a382', '#5c452b', '婚禮'), B(36, 245, 'album', '#434e40', '#ccba86', '小朗'),
  B(20, 190, 'han', '#46566b', '#e6dcc0', '茶樓舊事', '馮靜齋', '晚晴文庫', { panel: '#ded3b4', pink: '#33415a', soft: 1 }),
  B(26, 210, 'han', '#87793f', '#f0e8cc', '家庭電器修理', '葛志堅', '巧手叢書', { b: 800 }),
  B(15, 185, 'han', '#ded4bd', '#782e26', '南灣來信', '沈素秋', '晚晴文庫', { soft: 1 }),
  B(22, 190, 'han', '#653c50', '#ecdcbe', '孤帆夜雨', '賀蘭舟', '晚晴文庫', { f: KAI, b: 700, soft: 1 }),
  B(18, 205, 'han', '#c39c40', '#4a2219', '百家姓的故事', '林秋池', '小星星童書', { b: 800 }),
  B(34, 215, 'cloth', '#31493f', '#d2b76c', '中國地名典故', '', '文海書局', { han: 2 }),
  B(13, 200, 'han', '#b2beb7', '#30423c', '太極拳圖解', '鄭守一', '濟生書屋', { soft: 1 }),
  B(16, 190, 'han', '#94483a', '#f0e1c0', '饅頭與餃子', '麥錦全', '海傍書局', { f: KAI, b: 700, soft: 1 }),
  B(21, 190, 'han', '#d8ccac', '#2c3f58', '三藩市華埠小史', '僑聲編輯部', '僑聲出版社', { band: '#7c3a30', soft: 1 }),
  B(12, 180, 'han', '#7d90a2', '#efe9d5', '夜航船票', '周若溪', '晚晴文庫', { soft: 1 }),
  ...[...'一二三四'].map((v, i) => B([20, 19, 21, 18][i], 185, 'han', ['#2c444d', '#2e474f', '#2b424a', '#314950'][i], '#e5d4a2', '寒山劍影', '上官雁', '長堤出版社', { vol: v, f: KAI, b: 700, soft: 1 })),
  B(23, 230, 'trade', '#788b67', '#232b1e', 'A Year of Soups', 'Marion Feldgate', ''),
  B(26, 175, 'mass', '#3b2f4b', '#e2d3b8', 'MIDNIGHT ON PIER NINE', 'D. K. ALDOUS', '', { soft: 1 }),
  B(20, 175, 'mass', '#be8531', '#2b1c14', 'THE LAST FERRY OUT', 'LENA MARCHBANKS', '', { soft: 1 }),
  B(17, 203, 'trade', '#b4bec2', '#782f2e', 'Learning the Tides', 'Ines Calloway', '', { soft: 1 }),
  B(31, 235, 'text', '#586b40', '#f0ebda', 'BODY ATLAS|FOR STUDENTS', 'P. Ferrante', 'Third Edition', { c2: '#d9c27a' }),
  B(15, 280, 'kid', '#e2d6ba', '#9c3e2e', 'Trains, Trams and Tunnels', 'S. Tillery', ''),
  B(11, 265, 'kid', '#695b8e', '#faedcd', 'The Moon Has a Rabbit', 'Nell Abbotson', ''),
  B(19, 215, 'trade', '#d2b386', '#402f4c', 'Letters to a Night Nurse', 'Grace Pellam', '', { soft: 1 }),
  B(24, 240, 'cloth', '#735630', '#dcc892', 'BIRDS OF BAY AND SHORE', 'WINIFRED OAKES', ''),
  B(22, 205, 'text', '#ac4a3c', '#fbf0d8', 'ENGLISH–CHINESE|PHRASE BOOK', '', 'Pocket edition', { c2: '#e6d29a', soft: 1 }),
];
const kit = (p, q, seed) => { const k = q.w / (q.W * 1000); return async (body, col, o = {}) => p.ink(await mask(q.w, q.h, `<g transform="scale(${k})">${body}</g>`, { seed, ...o }), col, o.k ?? 1, o.mul ?? false); };
// Signs of the houses: a wave, a leaf, a tower, a lamp
const signs = [(x, y, r) => ring(x, y, r, r * 0.22) + way(`M ${x - r * 0.6} ${y + r * 0.1} q ${r * 0.3} ${-r * 0.5} ${r * 0.6} 0 t ${r * 0.6} 0`, r * 0.22), (x, y, r) => shape(`M ${x} ${y - r} C ${x + r} ${y - r * 0.4} ${x + r * 0.8} ${y + r * 0.6} ${x} ${y + r} C ${x - r * 0.8} ${y + r * 0.6} ${x - r} ${y - r * 0.4} ${x} ${y - r}`), (x, y, r) => shape(`M ${x - r * 0.7} ${y + r} L ${x - r * 0.35} ${y - r * 0.5} L ${x} ${y - r} L ${x + r * 0.35} ${y - r * 0.5} L ${x + r * 0.7} ${y + r} Z`), (x, y, r) => frame(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, r * 0.25) + dot(x, y, r * 0.35)];
const wide = (s, f) => [...s].reduce((a, c) => a + (c > '\u2e80' ? 1 : f === 'n' ? 0.44 : c === ' ' ? 0.27 : /[A-Z0-9]/.test(c) ? 0.69 : /[ilj.,']/.test(c) ? 0.29 : 0.53), 0); // how wide a line gets, in sizes

// What the years do: faded, handled, rubbed at the edges, creased where a paperback was opened
function wear(p, seed, { old = 0.5, creased = false, board = '#c9bb9b', cover = false } = {}) {
  const { w, h } = p, R = rng(seed * 97 + 13), b = hex(board), lines = creased ? Array.from({ length: 1 + Math.floor(R() * 4) }, () => [w * (0.15 + 0.7 * R()), R() * 9, 0.35 + 0.5 * R(), R()]) : [];
  p.each((x, y, c) => { const ex = min(x, w - 1 - x), ey = min(y, h - 1 - y), m = fbm(x / 70 + seed, y / 110, 3, seed + 40), n = fbm(x / 4.5 + seed * 3, y / 4.5, 3, seed), l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2], f = old * (0.06 + 0.16 * m), g = [l * 0.96 + 0.05, l * 0.93 + 0.045, l * 0.84 + 0.035];
    let r = old * soft(0.60, 0.95, n * 0.72 + 0.26 * exp(-ex / (cover ? 1.6 : 0.8)) + 0.50 * exp(-ey / (cover ? 1.6 : 1.8)) + 0.30 * exp(-hypot(ex, ey) / 3) - 0.04); for (const [a, o, k, t] of lines) { const d = abs(x - a - 1.2 * (vn(y / 13, o, seed) - 0.5)); r = max(r, k * (1 - soft(0.2, 1.1, d)) * soft(0.25, 0.55, vn(y / 21 + o * 5, t * 9, seed + 2))); }
    const s = 1 - 0.05 * old * soft(0.45, 0.85, fbm(x / 15, y / 24 + seed, 3, seed + 60)) + 0.03 * (vn(x * 0.8, y * 0.8, seed + 8) - 0.5); for (let j = 0; j < 3; j++) c[j] = mix(mix(c[j], g[j], f), b[j], r * 0.8) * s; });
  return p;
}
const fill = (p, c, x0 = 0, y0 = 0, x1 = p.w, y1 = p.h) => { c = hex(c); return p.each((x, y, d) => { d[0] = c[0]; d[1] = c[1]; d[2] = c[2]; }, x0, y0, x1, y1); };
const linen = (p, seed, k = 0.10) => p.each((x, y, c) => { const t = k * (0.5 * sin(x * 2.1) * sin(y * 2.1) + vn(x * 0.9, y * 0.35, seed) + vn(x * 0.35, y * 0.9, seed + 4) - 1); c[0] *= 1 + t; c[1] *= 1 + t; c[2] *= 1 + t; });

export async function spine(p, q, s, i) {
  const { w: W, h: H } = s, K = q.w / W, put = kit(p, q, i + 1), x = W / 2, R = rng(i * 31 + 7), house = s.p || s.a || s.t, sign = signs[house.length + house.charCodeAt(0) & 3]; fill(p, s.c);
  if (s.k === 'han') {
    const n = [...s.t].length, f = s.f ?? SERIF, b = s.b ?? 600, size = min(W * 0.66, H * 0.50 / (n * 1.1), 17), y0 = s.band ? H * 0.05 : H * (0.055 + 0.03 * R()), step = n < 4 ? 1.35 : 1.1, end = y0 + size * step * n;
    if (s.band) await put(rect(-1, -1, W + 2, H * 0.30), s.band, { worn: 0.05 }), await put(rect(-1, H * 0.93, W + 2, H * 0.08), s.band, { worn: 0.05 });
    if (s.panel) { await put(rect(W * 0.10, y0 - 4, W * 0.80, end - y0 + 7, 1), s.panel, { worn: 0.05 }); await put(frame(W * 0.10 + 1, y0 - 3, W * 0.80 - 2, end - y0 + 5, 0.45), s.pink); }
    let yt = y0; if (s.top) { await put(column(s.top, x, y0, { size: size * 0.62, font: f, weight: b }), s.ink); yt += size * 1.7; await put(way(`M ${W * 0.28} ${yt - size * 0.22} h ${W * 0.44}`, 0.5), s.ink); }
    if (s.band) { const m = Math.ceil((H * 0.28 - y0) / (size * step)); await put(column(s.t, x, H * 0.33, { size, step, font: f, weight: b }), s.ink); yt = H * 0.33 - size * step * 0.02; await put(column(s.a, x, H * 0.07, { size: min(W * 0.4, 6.2), font: SERIF, weight: 500 }), blend(s.band, '#fff6e0', 0.85)); if (m < 0) return; }
    else await put(column(s.t, x, yt, { size, step, font: f, weight: b }), s.panel ? s.pink : s.ink);
    let e = yt + size * step * n + H * 0.03; if (s.vol) { await put(ring(x, e + 3.5, 5, 0.6) + line(s.vol, x, e + 5.9, { size: 6.6, font: SERIF, weight: 700 }), s.ink); e += 14; }
    if (!s.band) await put(column(s.a, x, e, { size: min(W * 0.36, 5.8), font: SERIF, weight: 500 }), s.ink);
    if (s.p) { const z = min(W * 0.24, 3.9), a = [...s.p]; await put(sign(x, H * 0.915 - (W > 15 ? 3.4 : a.length * z * 1.1 + 2), min(W * 0.17, 3.4)), s.ink); await put(W > 15 ? a.slice(0, 2).map((c, j) => line(c, x + (j - 0.5) * z * 1.15, H * 0.955, { size: z, font: SANS, weight: 500 })).join('') + line(a.slice(2).join(''), x, H * 0.955 + z * 1.2, { size: z, font: SANS, weight: 500 }) : column(s.p, x, (s.band ? H * 0.925 : H * 0.97) - a.length * z * 1.1, { size: z, font: SANS, weight: 500, step: 1.1 }), s.band && W > 15 ? blend(s.band, '#fff6e0', 0.8) : s.ink); }
    else await put(ring(x, H * 0.86, W * 0.28, 0.7) + line('午', x, H * 0.86 + W * 0.13, { size: W * 0.36, font: KAI, weight: 700 }), s.ink);
  } else if (s.k === 'cloth') {
    linen(p, i, 0.10); const g = s.ink, rules = y => way(`M 2 ${y} h ${W - 4}`, 0.7) + way(`M 2 ${y + 1.8} h ${W - 4}`, 0.35), gold = { worn: 0.35, rough: 0.35 }; await put(rules(H * 0.05) + rules(H * 0.945), g, gold);
    if (s.han === 2) { const n = [...s.t].length, z = min(W * 0.44, H * 0.5 / n / 1.12); await put(column(s.t, x, H * 0.10, { size: z, weight: 800 }) + frame(W * 0.2, H * 0.73, W * 0.6, 1.2, 0.5), g, gold); await put(line(s.p, x, H * 0.90, { size: 5, weight: 600 }), g, gold); } else if (s.han) { const n = [...s.t].length, z = min(W * 0.42, H * 0.56 / n / 1.12); await put(frame(W * 0.17, H * 0.085, W * 0.66, z * 1.12 * n + 9, 0.8) + column(s.t, x, H * 0.085 + 4.5, { size: z, weight: 800 }), g, gold); await put(line('CHINESE', x, H * 0.775, { size: 3.9, font: 'Georgia', weight: 700, gap: 0.3 }) + line('ENGLISH', x, H * 0.80, { size: 3.9, font: 'Georgia', weight: 700, gap: 0.3 }) + line('DICTIONARY', x, H * 0.825, { size: 3.9, font: 'Georgia', weight: 700, gap: 0.3 }) + line(s.p, x, H * 0.92, { size: 5, weight: 600 }), g, gold); }
    else { const z = min(W * 0.36, H * 0.58 / wide(s.t)); await put(line(s.t, x - z * 0.34, H * 0.085, { size: z, font: 'Georgia', weight: 700, anchor: 'start', turn: 90 }) + line(s.a, x - 1.6, H * 0.90, { size: min(4.6, H * 0.155 / wide(s.a)), font: 'Georgia', anchor: 'end', turn: 90, gap: 0.1 }), g, gold); await put(rules(H * 0.72 - 3), g, gold); }
  } else if (s.k === 'text') {
    const T = s.t.split('|'), cut = H * (0.10 + 0.05 * R()); await put(rect(-1, H - cut, W + 2, cut + 2) + rect(-1, H * 0.035, W + 2, 3.2), s.c2, { worn: 0.03 });
    const z = min(W * 0.72 / T.length, H * 0.62 / max(...T.map(t => wide(t) * 1.02)), 15), base = x + (T.length - 1) * z * 0.56 - z * 0.34; await put(T.map((t, j) => line(t, base - j * z * 1.12, H * 0.075, { size: z, font: 'Arial', weight: 700, anchor: 'start', turn: 90 })).join(''), s.ink); if (s.a) await put(line(s.a, x - 1.5, H - cut - 5, { size: min(5.6, W * 0.34), font: 'Arial', anchor: 'end', turn: 90 }), s.ink);
    if (s.p) await put(W > 27 ? line(s.p.split(' ')[0], x, H - cut * 0.55, { size: min(6, W * 0.16), font: 'Arial', weight: 700 }) + line(s.p.split(' ').slice(1).join(' '), x, H - cut * 0.55 + 6, { size: min(5, W * 0.14), font: 'Arial' }) : line(s.p, x - 1.2, H - cut * 0.5, { size: min(3.8, cut * 0.8 / wide(s.p)), font: 'Arial', weight: 700, turn: 90 }), blend(s.c2, '#1c1a18', 0.85));
  } else if (s.k === 'mass') {
    const z = min(W * 0.52, H * 0.60 / (wide(s.t) * 0.80)); await put(line(s.t, x - z * 0.37, H * 0.93, { size: z, font: i & 1 ? 'Impact' : 'Georgia', weight: i & 1 ? 400 : 700, anchor: 'end', turn: 90, sx: i & 1 ? 0.92 : 0.8 }), s.ink); await put(line(s.a, x - 2.0, H * 0.07, { size: min(5.6, H * 0.24 / wide(s.a)), font: 'Arial', weight: 700, anchor: 'start', turn: 90 }), '#eee7d6'); await put(sign(x, H * 0.032, 2.6), '#eee7d6');
  } else if (s.k === 'trade') {
    const up = s.t === s.t.toUpperCase(), z = min(W * 0.48, H * 0.58 / (wide(s.t) * (up ? 1.0 : 0.95))); await put(line(s.t, x - z * 0.33, H * 0.06, { size: z, font: up ? 'Bahnschrift' : ['Georgia', 'Book Antiqua', 'Century'][i % 3], weight: 700, anchor: 'start', turn: 90, style: i % 3 === 1 && !up ? 'italic' : 'normal' }), s.ink); await put(line(s.a, x - 1.5, H * 0.90, { size: min(5, W * 0.3), font: 'Georgia', anchor: 'end', turn: 90 }), s.ink); await put(sign(x, H * 0.945, min(3, W * 0.17)), s.ink);
  } else if (s.k === 'kid') {
    const z = min(W * 0.62, H * 0.56 / wide(s.t)); await put(line(s.t, x - z * 0.32, H * 0.05, { size: z, font: 'Comic Sans MS', weight: 700, anchor: 'start', turn: 90 }) + line(s.a, x - 1.3, H * 0.90, { size: min(4, W * 0.42), font: 'Comic Sans MS', anchor: 'end', turn: 90 }), s.ink); await put(dot(x, H * 0.945, W * 0.26), blend(s.ink, s.c, 0.15));
  } else if (s.k === 'album') { // leathercloth with pressed lines in gold, and a label that somebody wrote on
    p.each((X, Y, c) => { const t = 0.16 * (fbm(X / 2.6, Y / 2.6, 2, i) - 0.5); for (let j = 0; j < 3; j++) c[j] *= 1 + t; }); const gold = { worn: 0.4, rough: 0.4 }; await put([0.06, 0.075, 0.30, 0.315, 0.685, 0.70, 0.925, 0.94].map(t => way(`M 0 ${H * t} h ${W}`, 0.8)).join(''), s.ink, gold); await put(line('PHOTOS', x, H * 0.20, { size: W * 0.17, font: 'Georgia', weight: 700, gap: W * 0.02 }), s.ink, gold);
    const han = s.t > '\u2e80', lw = W * 0.74, lh = han ? 20 : 15, ly = H * 0.50 - lh / 2; await put(rect(x - lw / 2, ly, lw, lh, 0.8), '#e9dfc6', { worn: 0.05 }); await put(han ? line(s.t, x, ly + lh * 0.70, { size: 12, font: KAI, weight: 700, turn: -3 }) : s.t.split(' – ').map((t, j) => line((j ? '– ' : '') + t, x, ly + 6.2 + j * 6.4, { size: 6.4, font: 'Segoe Print', turn: -2 })).join(''), '#28304a', { worn: 0.25, wob: 0.6, wide: 12 });
  }
  wear(p, i + 1, { old: 0.35 + 0.55 * R(), creased: !!s.soft && W > 11, board: s.k === 'cloth' || s.k === 'album' ? blend(s.c, '#b7a88a', 0.55) : '#d2c6aa' }); void K; void clamp; void tone; void PI; void hypot; void cos;
}

// Front covers, for books that lie. Each belongs to a back: cover.of[i] is its number
export async function cover(p, q, i) { const s = SPINES[cover.of[i] - 1], W = q.W * 1000, H = q.H * 1000, put = kit(p, q, 200 + i), K = q.w / W; fill(p, s.c); await FRONTS[i](p, put, s, W, H, K); wear(p, 300 + i, { old: 0.55, board: '#d2c6aa', cover: true }); const fold = s.soft ? 7 : 9; p.each((x, y, c) => { const t = 0.10 * (1 - soft(0.5, 2.2, abs(x / K - fold))); c[0] *= 1 - t; c[1] *= 1 - t; c[2] *= 1 - t; }, 0, 0, (fold + 4) * K, p.h); }
cover.of = [1, 4, 39, 25, 42, 30, 9, 37]; cover.sizes = [[0.148, 0.210, 1200], [0.130, 0.190, 1200], [0.235, 0.290, 1050], [0.215, 0.280, 1050], [0.195, 0.250, 1100], [0.107, 0.175, 1300], [0.180, 0.250, 1100], [0.220, 0.270, 1050]];
const paint = (p, K, f) => p.each((x, y, c) => f(x / K, y / K, c)), to = (c, d, t) => { d = hex(d); for (let j = 0; j < 3; j++) c[j] = mix(c[j], d[j], t); };
const FRONTS = [
  async (p, put, s, W, H, K) => { // a cookery book: a dish seen from above, washed in, under a large title
    fill(p, '#e6d5ab'); await put(rect(-1, -1, W + 2, H * 0.30), s.c, { worn: 0.04 }); paint(p, K, (x, y, c) => { const d = hypot(x - W / 2, (y - H * 0.63)), n = fbm(x / 9, y / 9, 4, 5), e = d + 3 * (n - 0.5); to(c, '#c9b48b', 0.5 * (1 - soft(50, 56, d)) * soft(44, 50, d)); to(c, '#f2ead6', 1 - soft(50, 51, d)); to(c, '#7f8f9a', 0.6 * (1 - soft(0.5, 1.1, abs(d - 46)))); to(c, '#5d7c3f', (1 - soft(30, 34, e)) * 0.95); to(c, '#93ad52', (1 - soft(27, 33, e)) * soft(0.45, 0.62, fbm(x / 5, y / 14, 3, 7))); to(c, '#d79a4b', (1 - soft(22, 27, e)) * soft(0.52, 0.60, fbm(x / 7 + 4, y / 6, 3, 11))); to(c, '#8a3a22', (1 - soft(22, 27, e)) * soft(0.62, 0.68, fbm(x / 6 + 9, y / 7, 3, 14))); });
    await put(line('家常粵菜', W / 2, H * 0.145, { size: 27, weight: 900 }) + line('三百味', W / 2, H * 0.255, { size: 21, weight: 900, gap: 4 }), '#f3e6c4'); await put(line('梁桂珍 編著', W / 2, H * 0.945, { size: 7, weight: 600 }) + line('湯羹 · 小炒 · 蒸魚 · 點心', W / 2, H * 0.345, { size: 6, weight: 500 }), '#74281a'); },
  async (p, put, s, W, H, K) => { // chess: a corner of the board and two pieces
    await put([0, 1, 2, 3, 4].map(j => way(`M ${18 + j * 23.5} ${H * 0.42} V ${H * 0.92}`, 0.6) + (j < 4 ? way(`M 18 ${H * 0.42 + 8 + j * 25} H ${W - 18}`, 0.6) : '')).join('') + way(`M ${18 + 23.5} ${H * 0.42 + 8} l 47 50 M ${18 + 70.5} ${H * 0.42 + 8} l -47 50`, 0.5), '#8f9a97'); for (const [x, y, t, c] of [[65, H * 0.42 + 33, '將', '#1f2a2b'], [88.5, H * 0.42 + 58, '兵', '#a5332a']]) { await put(dot(x, y, 12.5), '#dbb981', { worn: 0.05 }); await put(ring(x, y, 10.2, 0.7) + line(t, x, y + 5.2, { size: 14.5, font: KAI, weight: 700 }), c); }
    await put(line('象棋', W / 2, H * 0.115, { size: 11, weight: 600, gap: 5 }) + line('殘局新解', W / 2, H * 0.25, { size: 24, weight: 900 }), '#eadcb6'); await put(line('曾廣霖 著', W / 2, H * 0.325, { size: 6.4, weight: 500 }) + line('長堤出版社', W / 2, H * 0.965, { size: 5, weight: 500 }), '#cfc4a5'); void K; },
  async (p, put, s, W, H, K) => { // bridges, for children
    fill(p, '#8fbccb'); paint(p, K, (x, y, c) => { to(c, '#e9dfc0', 0.8 * soft(H * 0.35, H * 0.72, y)); to(c, '#3f7f93', soft(H * 0.74, H * 0.75, y + 1.4 * sin(x / 7))); to(c, '#6aa2ad', 0.6 * soft(0.3, 0.7, sin(y * 1.1 + 2 * sin(x / 9))) * soft(H * 0.76, H * 0.77, y)); });
    const r = '#c4452c', T = [W * 0.26, W * 0.74]; await put(T.map(x => rect(x - 7, H * 0.33, 5, H * 0.50) + rect(x + 2, H * 0.33, 5, H * 0.50) + [0.36, 0.44, 0.52, 0.60].map(t => rect(x - 7, H * t, 14, 4)).join('')).join('') + rect(-2, H * 0.665, W + 4, 5.5), r); await put(way(`M -4 ${H * 0.50} Q ${W * 0.12} ${H * 0.55} ${T[0]} ${H * 0.335} Q ${W / 2} ${H * 0.90} ${T[1]} ${H * 0.335} Q ${W * 0.88} ${H * 0.55} ${W + 4} ${H * 0.50}`, 2), r); await put(Array.from({ length: 27 }, (_, j) => { const x = T[0] + (T[1] - T[0]) * (j + 0.5) / 27, t = (j + 0.5) / 27, y = H * (0.335 * (1 - t) ** 2 + 2 * 0.90 * t * (1 - t) + 0.335 * t * t); return way(`M ${x} ${y} V ${H * 0.67}`, 0.6); }).join(''), r);
    await put(line('THE BIG BOOK OF', W / 2, H * 0.11, { size: 17, font: 'Comic Sans MS', weight: 700 }) + line('BRIDGES', W / 2, H * 0.245, { size: 41, font: 'Comic Sans MS', weight: 700 }), '#28455a'); await put(line('S. Tillery', W / 2, H * 0.95, { size: 11, font: 'Comic Sans MS', weight: 700 }), '#f6ecd0'); },
  async (p, put, s, W, H) => { // the textbook
    await put(rect(-1, H * 0.60, W + 2, H * 0.30), '#d9d3c2', { worn: 0.02 }); await put(rect(-1, H * 0.60 - 5, W + 2, 5), s.c2, { worn: 0.03 }); await put(way(`M -2 ${H * 0.75} H ${W * 0.24} l 7 -9 l 7 9 h 12 l 6 9 l 11 -52 l 12 62 l 7 -19 h 16 q 9 -16 18 0 H ${W + 3}`, 2.2), '#266a6e'); await put(line('Fundamentals of', 20, H * 0.16, { size: 17, font: 'Georgia', anchor: 'start' }) + line('Bedside', 19, H * 0.29, { size: 37, font: 'Georgia', weight: 700, anchor: 'start' }) + line('Nursing', 19, H * 0.42, { size: 37, font: 'Georgia', weight: 700, anchor: 'start' }), '#f3eee0'); await put(line('FOURTH EDITION', 20, H * 0.49, { size: 7.5, font: 'Arial', weight: 700, anchor: 'start', gap: 0.8 }), s.c2); await put(line('Harlan  ·  Voss', 20, H * 0.965, { size: 9.5, font: 'Arial', anchor: 'start' }), '#f3eee0'); },
  async (p, put, s, W, H, K) => { // a wok over a flame
    paint(p, K, (x, y, c) => { const u = (x - W / 2) / 62, v = (y - H * 0.60) / 38, d = hypot(u, v), n = fbm(x / 8, y / 8, 4, 31); if (v > -0.02) to(c, '#2a2625', 1 - soft(0.98, 1.0, d)); const e = hypot(u / 1.0, (v + 0.02) * 3.4); to(c, '#37312f', 1 - soft(0.98, 1.0, e)); to(c, '#55504b', (1 - soft(0.02, 0.05, abs(e - 0.97)))); to(c, '#6f8b3d', (1 - soft(0.70, 0.78, e + 0.3 * (n - 0.5)))); to(c, '#a7bb5b', (1 - soft(0.66, 0.76, e + 0.3 * (n - 0.5))) * soft(0.5, 0.6, fbm(x / 4, y / 3, 3, 33))); to(c, '#d5683a', (1 - soft(0.6, 0.72, e)) * soft(0.58, 0.64, fbm(x / 5 + 3, y / 3.4, 3, 35))); to(c, '#f0dfb2', (1 - soft(0.6, 0.72, e)) * soft(0.62, 0.66, fbm(x / 5 + 13, y / 3.4, 3, 37))); });
    await put(way(`M ${W * 0.80} ${H * 0.585} L ${W * 0.985} ${H * 0.535}`, 6), '#6b4128'); await put([-38, -19, 0, 19, 38].map(a => shape(`M ${W / 2 + a - 6} ${H * 0.845} q 1 -13 6 -21 q 5 9 6 21 Z`)).join(''), '#f0b948', { wob: 1.5, wide: 9 }); await put(line('THE', 18, H * 0.11, { size: 13, font: 'Bahnschrift', weight: 700, anchor: 'start' }) + line('WEEKNIGHT', 17, H * 0.22, { size: 29, font: 'Bahnschrift', weight: 700, anchor: 'start' }) + line('WOK', 17, H * 0.355, { size: 38, font: 'Bahnschrift', weight: 700, anchor: 'start' }), '#fbebcc'); await put(line('Grace Tamsin', 18, H * 0.95, { size: 9.5, font: 'Georgia', anchor: 'start', style: 'italic' }) + line('90 dinners, one pan', W - 14, H * 0.95, { size: 6.5, font: 'Georgia', anchor: 'end' }), '#fbebcc'); },
  async (p, put, s, W, H, K) => { // a thriller: lamps in fog on a steep street
    paint(p, K, (x, y, c) => { to(c, '#7d8a8c', 0.75 * soft(H * 0.20, H * 0.60, y + 16 * (fbm(x / 30, y / 18, 4, 41) - 0.5))); to(c, '#15191c', soft(H * 0.60, H * 0.96, y + 0.25 * abs(x - W / 2))); for (const [a, b, r] of [[28, 92, 15], [46, 104, 10], [58, 111, 7], [66, 115, 5]]) { const d = hypot(x - a, y - b); to(c, '#f0d79a', 0.75 * exp(-d * d / (r * r * 0.5))); } }); await put([[28, 92, 1.5], [46, 104, 1.1], [58, 111, 0.8], [66, 115, 0.6]].map(([a, b, r]) => dot(a, b, r * 1.4) + way(`M ${a} ${b} V ${b + r * 26}`, r * 0.6)).join(''), '#191c1e', { k: 0.85 });
    await put(line('WHAT', W / 2, 30, { size: 25, font: 'Georgia', weight: 700, sx: 0.9 }) + line('THE FOG', W / 2, 52, { size: 23, font: 'Georgia', weight: 700, sx: 0.85 }) + line('TOOK', W / 2, 74, { size: 25, font: 'Georgia', weight: 700, sx: 0.9 }), '#dcbb52'); await put(line('LENA MARCHBANKS', W / 2, H - 10, { size: 9, font: 'Arial', weight: 700, sx: 0.95 }), '#eee7d6'); },
  async (p, put, s, W, H) => { // plants: a branch with leaves, in lines
    fill(p, '#e3dabb'); const R = rng(77); let b = '', l = ''; const P = t => [W * 0.30 + 62 * t + 12 * sin(t * 3), H * 0.90 - 125 * t]; b += way('M ' + Array.from({ length: 20 }, (_, j) => P(j / 19).map(v => v.toFixed(1)).join(' ')).join(' L '), 1.6); for (let j = 1; j < 17; j++) { const [x, y] = P(j / 17), a = (j & 1 ? -2.5 : -0.5) + 0.5 * (R() - 0.5), n = 26 + 12 * R() - j * 0.5, X = x + n * cos(a), Y = y + n * sin(a), nx = -sin(a) * n * 0.22, ny = cos(a) * n * 0.22, mx = (x + X) / 2, my = (y + Y) / 2; l += shape(`M ${x} ${y} Q ${mx + nx * 2} ${my + ny * 2} ${X} ${Y} Q ${mx - nx * 2} ${my - ny * 2} ${x} ${y}`); b += way(`M ${x} ${y} L ${X} ${Y}`, 0.5); }
    await put(l, '#6f8a5c', { worn: 0.45, wob: 1.2, wide: 20 }); await put(b, '#36512f'); await put(frame(8, 8, W - 16, H - 16, 0.8), '#557050'); await put(rect(W - 47, 16, 30, 128), '#557050', { worn: 0.05 }); await put(column('南方庭園', W - 32, 22, { size: 22, weight: 800, step: 1.14 }), '#f0e9ca'); await put(column('草木誌', W - 60, 48, { size: 20, weight: 800, step: 1.14 }) + column('杜若農 著', W - 60, 122, { size: 7, weight: 500 }) + line('南圃出版社', W / 2, H - 14, { size: 6, weight: 500 }), '#36512f'); },
  async (p, put, s, W, H, K) => { // goodnight, for children
    paint(p, K, (x, y, c) => { to(c, '#2b4560', 1); to(c, '#55708a', 0.7 * soft(H * 0.25, H * 0.75, y)); const d = hypot(x - W * 0.74, y - H * 0.40); to(c, '#f3dc8c', 1 - soft(20, 21.5, d)); to(c, '#f3dc8c', 0.35 * exp(-max(0, d - 20) / 12)); to(c, '#1d3044', soft(-1, 0.5, y - (H * 0.83 - (x - 20) * 0.16))); });
    const car = (x, y) => `<g transform="translate(${x} ${y}) rotate(-9)">`; await put(car(W * 0.20, H * 0.63) + rect(0, 0, 96, 9, 4) + rect(6, 9, 4, 34) + rect(86, 9, 4, 34) + rect(4, 30, 88, 20, 2) + '</g>', '#b9402c', { wob: 1, wide: 30 }); await put(car(W * 0.20, H * 0.63) + [12, 30, 48, 66].map(a => rect(a, 11, 15, 17, 1.5)).join('') + '</g>', '#f6dd94', { wob: 1, wide: 30 }); await put(car(W * 0.20, H * 0.63) + dot(20, 53, 6) + dot(76, 53, 6) + '</g>' + [[30, 90], [60, 74], [110, 98], [190, 76], [150, 84], [95, 78]].map(([a, b]) => dot(a, b, 1.2)).join(''), '#f1e4bd');
    await put(line('Goodnight,', W / 2, 34, { size: 30, font: 'Comic Sans MS', weight: 700 }) + line('Cable Car', W / 2, 66, { size: 33, font: 'Comic Sans MS', weight: 700 }), '#fbf0cf'); await put(line('Nell Abbotson', W / 2, H - 11, { size: 11, font: 'Comic Sans MS' }), '#f1e4bd'); },
];
