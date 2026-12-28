import { letters, ribbon } from '../../../src/world/assets/landmarks/kit.js';
import { bulb, enamel, pearl, steel } from './kit.js';

// Original single-line strokes on a 16-unit square, top left first.
// Public place and direction names only. No operator marks.
const forms = {
  華: [[1, 3, 15, 3], [5, 1, 5, 5], [11, 1, 11, 5],
    [2, 6, 14, 6], [4, 6, 4, 11], [12, 6, 12, 11],
    [0.5, 8.5, 15.5, 8.5], [2, 11, 14, 11], [1, 13.5, 15, 13.5], [8, 6, 8, 16]],
  埠: [[0.3, 6.5, 5.5, 6.5], [3, 2, 3, 12.5], [0.3, 13.5, 5.8, 11.5],
    [10, 0.5, 8, 3], [6.8, 3, 6.8, 10], [6.8, 3, 14, 3, 14, 5.3, 6.8, 5.3],
    [7, 7.4, 14.6, 7.4, 14.6, 9.8, 6.8, 9.8], [5.4, 12.5, 15.7, 12.5], [10.6, 9.8, 10.6, 16]],
  站: [[3.3, 1, 4.7, 3.3], [0.4, 4.7, 7.5, 4.7], [1.5, 6.5, 2.5, 11.3],
    [6.4, 6.5, 5.2, 12.5], [0.4, 13.6, 7.7, 12], [10.5, 0.6, 10.5, 8.5],
    [10.5, 4.2, 15.7, 4.2], [8.3, 15.8, 8.3, 8.6, 14.5, 8.6, 14.5, 15.8], [8.3, 14.6, 14.5, 14.6]],
  出: [[2.5, 2.5, 2.5, 6.4, 13.5, 6.4, 13.5, 2.5], [8, 0.5, 8, 14], [1.7, 9.3, 1.7, 14.1, 14.3, 14.1, 14.3, 9.3]],
  口: [[2, 15, 2, 2.4, 14, 2.4, 14, 15], [2, 13.5, 14, 13.5]],
  列: [[0.3, 2, 9.4, 2], [4, 2.1, 2.9, 6.4, 0.4, 10], [3, 5.8, 8.3, 5.8, 7, 10.6, 4.7, 13.5, 1.3, 15.5],
    [2.3, 8.4, 5.7, 11.1], [10.7, 3.3, 10.7, 11.7], [14.4, 0.5, 14.4, 14.8, 11.7, 14.8]],
  車: [[1.4, 2.5, 14.6, 2.5], [2.8, 4.9, 13.2, 4.9, 13.2, 10.4, 2.8, 10.4, 2.8, 4.2],
    [2.8, 7.7, 13.2, 7.7], [0.3, 12.9, 15.7, 12.9], [8, 0.3, 8, 16]],
};
export function characters(F, text, x, y, z, h) {
  const k = h / 16;
  let u = x - (text.length - 1) * h * 0.62;
  for (const ch of text) {
    for (const s of forms[ch]) {
      const p = [];
      for (let j = 0; j < s.length; j += 2) p.push([u + (s[j] - 8) * k, y + (16 - s[j + 1]) * k]);
      ribbon(F, p, k * 1.27, z, 0.011);
    }
    u += 1.24 * h;
  }
}

function face(F, y, exit, dx, dy) {
  F.use(exit ? 0xbce6c2 : 0xf4e4c0, bulb);
  letters(F, exit ? 'EXIT' : 'TRAINS', -0.37, y - 0.1, 0.063, 0.202, { d: 0.009 });
  characters(F, exit ? '出口' : '列車', exit ? 0.32 : 0.56, y - 0.11, 0.065, 0.22);
  const tip = (s, t) => [(exit ? 0.84 : 1) + dx * s - dy * t, y + dy * s + dx * t];
  F.use(0xfff4d2, pearl);
  ribbon(F, [tip(-0.094, 0), tip(0.094, 0)], 0.029, 0.063, 0.009);
  ribbon(F, [tip(0, -0.084), tip(0.094, 0), tip(0, 0.084)], 0.027, 0.063, 0.009);
}

// A blade on two suspension rods. From the gate turn left for the
// trains. From the moving stairs turn right toward Stockton Street.
export function sign({ F, place }, u, v, y, rotation, ceiling, exit) {
  if (!F) return;
  place(F, u, v, rotation);
  const w = 2.41;
  F.use(0x5e6061, steel);
  for (const x of [-w * 0.38, w * 0.38]) {
    F.box(x - 0.014, y + 0.19, -0.014, x + 0.014, ceiling, 0.014);
    F.cbox(x, ceiling - 0.025, 0, 0.11, 0.05, 0.11);
  }
  F.use(0x141f25, enamel);
  F.cbox(0, y, 0, w, 0.43, 0.104);
  face(F, y, exit, 0, exit ? 1 : -1);
  place(F, u, v, rotation + Math.PI);
  face(F, y, !exit, exit ? -1 : 1, 0);
  place(F);
}
