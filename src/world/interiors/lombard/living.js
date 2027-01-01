// Living room, dining room and hall of the flat: what stands, lies and hangs in them.
import { M, pack } from '../looks.js';
import { DINING, HALL, LIVING } from './plan.js';

export function living({ L, all, add, in_, near, rm }) {
  // Hall and living room: panels of painted wood up to the height of a chair's back, above them a paper in warm white with leaves of a pale green, so that the light of the windows gets as far as the hall
  Object.assign(L.paint, { [HALL]: { wall: { id: M.PAPER, col: '#efe5cd', s: [140, 1, pack('#c4c49c'), 10] }, low: { h: 0.98, col: '#f3efe4', wood: false, panel: true } }, [LIVING]: { wall: { id: M.PAPER, col: '#efe5cd', s: [90, 1, pack('#c4c49c'), 10] }, low: { h: 0.98, col: '#f3efe4', wood: false, panel: true } } });
  L.close.push({ kind: 'bricks', room: LIVING, at: [1868, 4094], n: [0.535, 0.845] });
  // The pictures of hall, dining room and living room are drawn, one by one, and hang a little askew as pictures do; on the bare wall between bookcase and heater the photographs of the family.
  { const what = ['boats', 'plant', 'street', 'hills', 'still', 'bird', 'shapes', 'hills', 'plant', 'boats', 'street', 'bird'], wood = ['#5a3a26', '#2e2620', '#a98a55', '#6d4a2c', '#d9d2c0']; let i = 0; for (const p of all) if (p.kind === 'picture' && [HALL, LIVING, DINING].includes(p.room)) { Object.assign(p, { kind: 'snapshot', art: p.room === LIVING && p.at[0] === 1284 ? 'boats' : what[i % 12], col: wood[(i * 3) % 5], a: ((i * 7) % 5 - 2) * 0.004, spread: [0.08, 0.12, 0.05] }); i++; } }
  add(LIVING, 'photowall', [1280, 4760], [1, 0], 960, 20, 620, { y: 1180, flat: true, spread: [0.08, 0.12, 0.05], set: [[-300, 420, 300, 380, 'family', '#2e2620', 0.008], [30, 470, 240, 300, 'grandfather', '#5a3a26', -0.010], [320, 430, 270, 340, 'wedding', '#a98a55', 0.006], [-330, 90, 230, 180, 'hills', '#d9d2c0', -0.012], [-60, 150, 210, 260, 'girl', '#8a5a3a', 0.012], [170, 90, 200, 160, 'graduate', '#d9d2c0', 0], [395, 110, 170, 210, 'boy', '#2e2620', -0.008]] });
  rm(near(in_(LIVING), 'boxes', 934, 1740)); near(in_(LIVING), 'coffeetable', 2063, 1049).lay = 'parlour'; add(LIVING, 'logs', [800, 1735], [0, -1], 390, 390, 270); add(LIVING, 'bricktower', [1868, 4094], [0, 1], 300, 300, 560); // the place of the toy bricks that L.close draws: nobody walks through them
  near(in_(LIVING), 'armchair', 2327, 2493).cat = true; // the blue armchair belongs to the cat (../assets/cats): nobody sits down there, nothing lies on it
}
