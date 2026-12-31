// Where people ride in a Powell car, in plain numbers: for the model (build.js), for films (../cars/staged.js) and, without three.js, for the traffic of the city (../../life/models.js).
//   riders() → { seats, standing }     p: the surface under them (the seat, or the floor they stand on); heading 0 faces the front and turns left when positive; floor: the height for the feet of seated people; hold: points on poles, straps and levers for their hands, right hand first; holds: one hand is on it, and stance.js finds the turn, the hand and the distance that suit whoever stands there; lane: between which lines along the car the feet have to stay
//   room(a, b, knees)                  can both of these places be taken at once? If not, one of the two people stays at home. knees: how far apart along the car somebody on the bench and somebody before it have to be
//   STANDS                             for the city: [section, x, y, z, heading, [numbers of the seats whose knees are in the way, as in riders().seats]]. All of them can be taken at once
import { D } from './size.js';
const { sin, cos, PI } = Math, H = PI / 2, BENCH = [-3.62, -3.11, -2.60, -2.09], KNEES = 0.50;

// The running board has four gaps on each side: ahead of the foremost pole, two between the poles, and one between the last pole and the cabin. A gap is 0.85 m long, and somebody with their arms as the pose has them takes up to 0.65: so one person stands in the middle of each, and no two hold the same pole. tools/cabintest.mjs measures it with the ten widest bodies.
// They hold the pole ahead of them or the one behind. Which hand, how far from it and how much they turn is a matter of their own body: stance.js moves them.
const AWAY = 0.43, X = 1.12, LANE = [D.boardIn + 0.025, D.boardX + 0.010] /* where ankles and balls of the feet may be: a toe looks over the edge */, POLES = [...D.posts.map(z => [D.poleX, z]), [D.poleX + 0.012, D.cabF - 0.012]];
// Two for each gap but the first, of whom one can be there: [pole, 1 looks ahead or -1 back, how far they turn in to the car, in radians]. On the right, on the left.
const BOARD = [
  [[0, 1, -0.10], [0, -1, 0.35], [1, 1, -0.40], [2, 1, -0.30], [1, -1, 0.25], [2, -1, 0.05], [3, -1, 0.30]],
  [[3, -1, -0.30], [1, 1, 0.20], [0, -1, -0.40], [1, -1, -0.05], [2, 1, 0.05], [2, -1, -0.20], [0, 1, 0.30]],
];
const onBoard = (s, [i, k, turn], { x: far = X, away = AWAY } = {}) => { const [x, z] = POLES[i]; return { p: [s * far, D.boardY, z + k * away], heading: s * (k > 0 ? turn : turn > 0 ? PI - turn : -PI - turn), pose: 'pole', hold: [[s * x, 1.72, z]], holds: true, low: 1.46, high: 2.08, lane: LANE, place: 'board', gap: (k > 0 ? ['cabin', 'rear', 'middle'] : ['rear', 'middle', 'front', 'cabin'])[i], pole: i }; };
// In the cabin leather straps hang from a rail over the knees of those who sit there (body.js makes them here).
export const STRAPS = { x: 0.70, low: 2.039, z: Array.from({ length: 9 }, (_, i) => D.cabF + 0.30 + (D.cabR - D.cabF - 0.60) * i / 8) };

export function riders() {
  const seats = [], standing = []; for (const s of [1, -1]) {
    for (const z of BENCH) seats.push({ p: [s * 0.60, 1.152, z], heading: -s * H, pose: 'sit', floor: D.floor, place: 'bench' });
    for (let i = 0; i < 6; i++) seats.push({ p: [s * 0.86, 1.14, -0.40 + i * 0.56], heading: s * H, pose: 'sit', floor: D.floor, place: 'cabin' });
    for (const b of BOARD[s > 0 ? 0 : 1]) standing.push(onBoard(s, b));
  }
  // In the aisle: between the knees of two of those who sit there, a hand in the strap ahead of them or on the white pole that stands beside the bench.
  const AISLE = { pose: 'hold', holds: true, most: [0.04, 0.04], lane: [-0.13, 0.13], place: 'cabin' }, strap = (s, k) => ({ strap: true, hold: [[s * STRAPS.x, STRAPS.low + 0.025, STRAPS.z[k]]] });
  standing.push({ ...AISLE, p: [0, D.floor, 0.44], heading: -0.10, ...strap(1, 2) }, { ...AISLE, p: [0, D.floor, 1.0], heading: 3.04, ...strap(-1, 4) }, { ...AISLE, p: [0, D.floor, 2.12], heading: 0.10, hold: [[0.70, 1.95, 2.0]], low: 1.60, high: 2.25 });
  standing.push({ p: [0.0, D.floor, D.truckF + 0.86], heading: 0, pose: 'grip', hold: [[0, 1.69, D.truckF + 0.35], [0, 1.52, D.truckF + 0.29]], place: 'gripman' }, { p: [0.42, D.plat, 3.42], heading: 2.6, pose: 'stand', hold: [], place: 'conductor' }, { p: [-0.62, D.plat, 3.55], heading: 2.9, pose: 'hold', hold: [[-D.rearPoleX, 1.90, D.poleZ]], holds: true, low: 1.62, high: 2.3, most: [0.10, 0.12], place: 'platform' });
  return { seats, standing };
}

// One person to a gap and to a pole, and nobody in front of the knees of whoever sits on the bench.
// The frame of something that stands on a bench and leans on its back: rows of a 3 x 4, x along the bench, y up its back, z out of it. s: -1 the left bench, 1 the right one
export const onBench = (s, z) => { const c = Math.cos(0.164), n = Math.sin(0.164); return [0, -s * n, s * c, s * 0.416, 0, c, n, 1.1545, -s, 0, 0, z]; };
export function room(a, b, knees = KNEES) {
  if (a.p[0] * b.p[0] < 0) return true; const boards = (a.place === 'board') + (b.place === 'board');
  return boards === 2 ? a.gap !== b.gap && a.pole !== b.pole : !(boards === 1 && (a.place === 'bench' || b.place === 'bench') && Math.abs(a.p[2] - b.p[2]) < knees);
}

// The traffic takes any of its places at any time and in poses of its own: a hand on a pole, a phone, just standing. There are not enough pictures for every arm, so all hold on with the right hand at one place, HELD: seen from whoever stands there, facing z: x to their left, z ahead, y half a metre below the height of the hand, because the pose lets it slide that far (../../life/poses.js).
// On the running board they stand so that the pole is just there: on the right turned a little in to the car, on the left a little out to the street, all looking ahead.
export const HELD = [-0.20, 0.65, 0.42];
const { seats, standing } = riders(), alike = (s, i, turn) => { const q = onBoard(s, [i, 1, turn * s]), [x, , z] = q.hold[0]; return { ...q, p: [x + sin(turn) * HELD[2] + cos(turn) * HELD[0], q.p[1], z + cos(turn) * HELD[2] - sin(turn) * HELD[0]] }; };
export const STANDS = [...[2, 1, 0].map(i => alike(1, i, 0.40)), ...[2, 1, 0].map(i => alike(-1, i, 0.50)), ...standing.filter(q => q.place === 'cabin' || q.place === 'platform')].map(q => [0, ...q.p, q.heading, seats.flatMap((o, i) => room(q, o) ? [] : [i])]);
