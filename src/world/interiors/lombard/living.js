// Living room, dining room and hall of the flat: what stands, lies and hangs in them. Each of the files named here furnishes one corner of it.
import { M } from '../looks.js';
import * as books from './books.js';
import * as entry from './entry.js';
import { DINING, HALL, LIVING } from './plan.js';
import * as seats from './seats.js';
import * as sofa from './sofa.js';
import * as supper from './supper.js';
import * as teatime from './teatime.js';

export function living(h) {
  const { L, P, all, add, in_, near, rm } = h;
  // Hall and living room: old plaster under many coats of warm white paint (cell.js gives it the waves of the trowel), panels of painted wood up to the height of a chair's back, a rail for pictures under the ceiling, and one floor of old oak that runs through both
  const low = { h: 0.98, col: '#e8dfcb', wood: false, panel: true }, floor = { id: M.STRIP, col: '#9d7c55', s: [77, 57, 150, 3], turn: P.S.spanX ? 1 : 0 };
  Object.assign(L.paint, { [HALL]: { wall: { id: M.PAINT, col: '#dfd2b6', s: [140, 30] }, low, floor }, [LIVING]: { wall: { id: M.PAINT, col: '#e0d4ba', s: [90, 30] }, low, floor, rail: 2.92 }, [DINING]: { floor } });
  // The pictures a house gets by the rules go: this family has its own
  for (const p of all.filter(p => p.kind === 'picture' && [HALL, LIVING, DINING].includes(p.room))) rm(p);
  // Beside the chimney an ink landscape on silk, over the double door a line of the brush: harmony at home makes everything thrive. On the wall beside the bookcase two small photographs
  const d = P.doors.find(d => d.id === 9), X = (d.p[0] + d.q[0]) / 2, wood = { face: 0.022, deep: 0.020, form: 'flat', col: '#3a2418', gloss: 110 };
  add(LIVING, 'flatscroll', [715, 1973], [0, -1], 560, 24, 1620, { y: 1030, flat: true, near: 3e-4, spread: [0.10, 0.10, 0.10] });
  add(LIVING, 'hallphotos', [X, 6508], [0, -1], 1080, 24, 400, { y: 2395, flat: true, spread: [0.06, 0.08, 0.42], set: [['calligraphy', 0, 200, { ...wood, size: [0.95, 0.30], mat: 0.034, card: '#d8c9a8', a: 0.005, lean: 0.04 }]] });
  add(LIVING, 'hallphotos', [1282, 4560], [1, 0], 700, 24, 700, { y: 1230, flat: true, spread: [0.06, 0.08, 0.62], set: [['photo16', -130, 340, { mat: 0.055, face: 0.020, form: 'round', col: '#5a3522', gloss: 110, a: -0.008 }], ['photo11', 175, 215, { mat: 0.020, face: 0.014, form: 'thin', what: 'metal', col: '#a98b4a', gloss: 80, a: 0.012 }]] });
  rm(near(in_(LIVING), 'wallheater', 1365, 4104)); rm(near(in_(LIVING), 'boxes', 934, 1740)); add(LIVING, 'bricktower', [3736, 4063], [0, 1], 300, 300, 560); // the place of the boy's bridge (../../life/athome): nobody walks through it
  seats.furnish(h); sofa.furnish(h); books.furnish(h); teatime.furnish(h); entry.furnish(h); supper.furnish(h);
}
