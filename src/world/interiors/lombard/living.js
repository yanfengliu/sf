// Living room, dining room and hall of the flat: what stands, lies and hangs in them. Each of the files named here furnishes one corner of it.
import { M } from '../looks.js';
import * as books from './books.js';
import * as entry from './entry.js';
import { handled } from './marks.js';
import { DINING, HALL, LIVING } from './plan.js';
import * as seats from './seats.js';
import * as sofa from './sofa.js';
import * as supper from './supper.js';
import * as teatime from './teatime.js';

export function living(h) {
  const { L, P, all, add, in_, near, rm } = h;
  // Hall and living room: old plaster under many coats of warm white paint (cell.js gives it the waves of the trowel), panels of painted wood up to the height of a chair's back, a rail for pictures under the ceiling, and one floor of old oak that runs through both
  const low = { h: 0.98, col: '#e8dfcb', wood: false, panel: true }, floor = { id: M.STRIP, col: '#9d7c55', s: [77, 57, 150, 3], turn: P.S.spanX ? 1 : 0 };
  Object.assign(L.paint, { [HALL]: { wall: { id: M.PAINT, col: '#e1dbce', s: [140, 30] }, low, floor }, [LIVING]: { wall: { id: M.PAINT, col: '#e3ddd1', s: [90, 30] }, low, floor, rail: 2.92 }, [DINING]: { wall: { id: M.PAINT, col: '#e3ddd1', s: [61, 30] }, floor } });
  // The pictures a house gets by the rules go: this family has its own
  for (const p of all.filter(p => p.kind === 'picture' && [HALL, LIVING, DINING].includes(p.room))) rm(p);
  // Beside the chimney an ink landscape on silk, over the double door a line of the brush: harmony at home makes everything thrive. The long wall has the quilt
  const d = P.doors.find(d => d.id === 9), X = (d.p[0] + d.q[0]) / 2, wood = { face: 0.022, deep: 0.020, form: 'flat', col: '#3a2418', gloss: 110 };
  add(LIVING, 'flatscroll', [715, 1973], [0, -1], 560, 24, 1620, { y: 1030, flat: true, near: 3e-4, spread: [0.10, 0.10, 0.10] });
  add(LIVING, 'hallphotos', [X, 6508], [0, -1], 1080, 24, 400, { y: 2395, flat: true, spread: [0.06, 0.08, 0.42], set: [['calligraphy', 0, 200, { ...wood, size: [0.95, 0.30], mat: 0.034, card: '#d8c9a8', a: 0.005, lean: 0.04 }]] });
  // At the corner of the chimney the lens passes the bare wall at less than a metre: the switch of the sockets, and where a picture hung once
  add(LIVING, 'flatswitch', [1140, 1974], [0, -1], 70, 22, 114, { y: 1163, flat: true, near: 3e-4, spread: [0.11, 0.17, 0.42] }); add(LIVING, 'nailhole', [1188, 1984], [0, -1], 90, 2, 8, { y: 1478, flat: true }); (L.grime ??= {})[LIVING] = handled;
  // On the long wall, between the case beside the heater and the front windows, the quilt that his grandmother sewed when the boy was born; beside it two small photographs, one above the other, in dark wood
  add(LIVING, 'flatquilt', [1300, 4420], [1, 0], 1270, 60, 760, { y: 1090, flat: true, near: 3e-4, spread: [0.05, 0.12, 0.80] });
  add(LIVING, 'hallphotos', [1282, 3500], [1, 0], 320, 24, 620, { y: 1135, flat: true, spread: [0.06, 0.08, 0.62], set: [['photo16', 0, 450, { mat: 0.055, face: 0.020, form: 'round', col: '#4a2b1b', gloss: 60, a: -0.008 }], ['photo11', 14, 148, { mat: 0.022, face: 0.016, form: 'round', col: '#6d4630', gloss: 50, a: 0.012 }]] });
  rm(near(in_(LIVING), 'wallheater', 1365, 4104)); rm(near(in_(LIVING), 'boxes', 934, 1740)); add(LIVING, 'bricktower', [3736, 4063], [0, 1], 300, 300, 560); // the place of the boy's bridge (../../life/athome): nobody walks through it
  seats.furnish(h); sofa.furnish(h); books.furnish(h); teatime.furnish(h); entry.furnish(h); supper.furnish(h);
}
