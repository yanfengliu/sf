// How people stand about in the open: what each activity looks like, how a group places itself, and which movement of the crowd shows it. No three.js, used by the bake and by the helper of the page.
import { roll } from '../../life/rand.js';
export const ROLE = { look: 0, shoot: 1, pose: 2, chat: 3, phone: 4, wait: 5, eat: 6, play: 7, taichi: 8, idle: 9, mind: 10, call: 11, sport: 12, listen: 13 };
// How the group stands; how long at one spot (seconds, from and to; 0: all the time at one); how far on to the next, metres; how fast they amble. null: not to be seen on the street.
export const STYLE = {
  sight: ['view', 150, 480, 24, 0.85], photo: ['photo', 50, 150, 6, 0.9], wander: ['view', 60, 210, 70, 0.95], stroll: ['view', 20, 80, 90, 1.05], outing: ['ring', 420, 1100, 30, 0.9], grass: ['ring', 420, 1100, 30, 0.9], onlook: ['view', 150, 480, 24, 0.9], dog: ['view', 25, 90, 40, 0.95], playground: ['mind', 120, 400, 8, 0.9], bench: ['ring', 0], beach: ['view', 240, 800, 40, 0.8], sit: ['ring', 0],
  stop: ['row', 0], hail: ['row', 0], waitfor: ['row', 0], wait: ['row', 0], bite: ['ring', 0], coffee: ['ring', 0], drinks: ['ring', 0], ice: ['ring', 0], buffet: ['ring', 0], air: ['air', 0], cone: ['ring', 0], eat: ['ring', 0], calls: ['alone', 0], call: ['alone', 0], perform: ['play', 0], taichi: ['taichi', 0], sport: ['sport', 9, 30, 7, 1.5], active: ['sport', 20, 60, 8, 1.2], event: ['view', 240, 700, 25, 0.8], work: ['work', 180, 600, 6, 0.9], swim: null, carline: null, sleep: null, inside: null,
};
export const styleOf = name => { const s = STYLE[name]; return s === undefined ? STYLE.work : s; };
// The movements the far bodies know (distant.js), and what each role shows: movement for the first of a group and for the others.
export const PIECE = 12; // numbers in a piece of motion: slot, movement, from x, z, y, time, to x, z, y, time, direction, and in what: 0 on the ground, otherwise slot of the bus * 4 + its body + 1, and places and direction are those inside it (riders.js). cycle and halt: on a bicycle, riding and with one foot on the ground (cabs.js, cycles.js). From swing on: at play and in ball games (../play); on a swing or behind it the last number says which one (../play/swing.js)
export const TREAD = -400; // on a moving stair and its landings, between bench heights and lawn slopes
export const MOVES = ['walk', 'look', 'chat', 'listen', 'phone', 'photo', 'call', 'drink', 'idle', 'sit', 'sitphone', 'rest', 'watch', 'sittalk', 'sitlisten', 'read', 'nod', 'hold', 'grass', 'legs', 'picnic', 'squat', 'kneel', 'drive', 'aboard', 'eat', 'coffee', 'cycle', 'halt', 'swing', 'slide', 'run', 'crawl', 'climb', 'hop', 'pushswing', 'racket', 'shuffle', 'forehand', 'backhand', 'service', 'dribble', 'shoot', 'pass', 'kick',
  'board', 'boardpush', 'ollie', 'pullup', 'pushup', 'squats', 'lunge', 'situp', 'stretchleg', 'taichi', 'guitar', 'rollskate', 'ready', 'batwait', 'bat', 'pitch', 'throw', 'catch', 'field', 'crouch', 'bump', 'set', 'spike', 'serveup', 'bowl', 'toss', 'frisbee', 'cheer', 'clap', 'fielding' /* ready, with a glove on */, 'stone', 'deal', 'crate'], M = Object.fromEntries(MOVES.map((n, i) => [n, i]));

// A game turn runs between two resting poses. Travelling down to the
// chair, standing up, or waiting for somebody else's move uses only
// the slight motion of the waiting pose. Cut turns ease in and out too.
export const playing = m => m >= M.stone && m <= M.crate;
export function boardReach(t, seat, from, until, turn) {
  const idle = .19 + .09 * Math.sin(t * .93 + seat * 1.7);
  if (!turn || t <= from || t >= until) return idle;
  const u = Math.min(1, t - from, until - t);
  const w = .5 - .5 * Math.cos((until - t) * (8 * Math.PI / TURN));
  return idle + ((turn === 2 ? .64 : 1) - idle) * w * w * u * u * (3 - 2 * u);
}
export const SEAT = 0.45, seated = m => m >= M.sit && m <= M.nod || m >= M.drive && m <= M.coffee || playing(m), down = m => m > M.hold && m < M.drive, AHEAD = 0.45, LAWN = 200; // whoever sits is drawn round the point below their hips, SEAT under the top of the seat; those of down() are on the ground. AHEAD: where they stand before they sit down. The last number of a piece of motion is minus the height of the seat in centimetres for people on a bench, -LAWN for those on the ground
// Who sits down in the open: which share of the stays, or of the stops on a stroll, and on what: the first that is there and free.
export const SITS = {
  bench: [1, 'bench', 'lawn'], outing: [0.95, 'lawn', 'bench'], grass: [1, 'lawn', 'bench'], beach: [0.5, 'lawn'], event: [0.5, 'lawn'], playground: [0.65, 'bench'], bite: [0.8, 'bench', 'lawn'], cone: [0.5, 'bench'], stop: [0.6, 'bench'],
  waitfor: [0.4, 'bench'], wait: [0.45, 'bench'], calls: [0.4, 'bench'], sight: [0.26, 'bench', 'lawn'], photo: [0.16, 'lawn'], stroll: [0.2, 'bench'], wander: [0.12, 'bench'], dog: [0.1, 'bench'],
};
export const LINGER = [0.34, 5]; // the same for people at a view who have time and a lawn (stream.js, restful), and how many times as long as standing they stay there
// How member k of n sits there.
export function sitOf(name, lawn, id, k, n, h = 0) {
  const u = roll(5, 'sits', id, k + h * 16); if (lawn) return u < (name === 'outing' || name === 'bite' ? 0.4 : name === 'photo' ? 0.15 : 0) ? M.picnic : u < 0.72 ? M.grass : M.legs;
  if (n > 1) return u < 0.12 ? M.sitphone : (k + h) % 2 ? M.sitlisten : M.sittalk; if (name === 'stop' || name === 'wait' || name === 'waitfor') return u < 0.5 ? M.sitphone : u < 0.82 ? M.watch : M.rest; return u < 0.32 ? M.sitphone : u < 0.62 ? M.rest : u < 0.95 ? M.watch : M.nod;
}
// At a table outside a café: most eat or drink as long as they sit there (the pose talks as well), some have finished: those talk in turns, or look at the phone when nobody is with them. id: of the seat, k: which of the n at the table, slot: number of the half minute.
export const TURN = 31; export function atTable(name, id, k, n, slot) { const u = roll(5, 'table', id); return u < 0.68 ? name === 'eat' || name === 'buffet' ? M.eat : M.coffee : n > 1 ? (slot + k) % 2 ? M.sitlisten : M.sittalk : u < 0.9 ? M.sitphone : M.watch; }
const hash = (a, b) => roll(5, 'pose', a, b);
export function moveOf(role, id, k) {
  const u = hash(id, k); switch (role) {
    case ROLE.shoot: return M.photo; case ROLE.chat: return u < 0.5 ? M.chat : M.listen; case ROLE.listen: return M.listen; case ROLE.phone: return M.phone; case ROLE.call: return M.call; case ROLE.eat: return M.drink; case ROLE.pose: return M.idle;
    case ROLE.wait: return u < 0.42 ? M.phone : u < 0.72 ? M.look : M.idle; case ROLE.look: return u < 0.62 ? M.look : u < 0.74 ? M.photo : u < 0.86 ? M.phone : M.idle; case ROLE.mind: return u < 0.7 ? M.look : M.phone; case ROLE.taichi: return M.taichi; case ROLE.play: return M.guitar; case ROLE.sport: return u < 0.3 ? M.squats : u < 0.55 ? M.lunge : u < 0.7 ? M.pushup : u < 0.82 ? M.situp : M.idle; /* on a lawn, away from any court */ default: return u < 0.6 ? M.idle : M.look;
  }
}
const BY = { air: ROLE.wait, view: ROLE.look, mind: ROLE.mind, row: ROLE.wait, alone: ROLE.call, play: ROLE.play, taichi: ROLE.taichi, sport: ROLE.sport, work: ROLE.idle };
// What a group at a sight is at just now: they take pictures of each other, one of all together, look at it side by side, talk, one stands a few steps off. How many of a hundred, where people come for a picture and elsewhere.
const BUSY = { photo: [34, 14, 25, 17, 10], view: [8, 5, 46, 28, 13] };
// Where each of n people stands round a point: f(k, x, z, direction, role). face: the direction they look in, atan2(east, south); room: metres free on all sides; u: a dice for this group.
export function form(how, n, x, z, face, room, seed, f) {
  const fx = Math.sin(face), fz = Math.cos(face), rx = -fz, rz = fx, turn = k => roll(3, 'turn', seed, k) - 0.5, u = roll(3, 'form', seed), at = (k, r, q, d, role) => f(k, x + rx * r + fx * q, z + rz * r + fz * q, d, role), fit = w => Math.min(1, Math.max(0.78, room / Math.max(0.01, w))); // never closer than half a metre
  if (how === 'photo' && n === 1) { const v = roll(3, 'alone', seed), own = v > 0.86; /* a picture of oneself */ return at(0, 0, 0, face + (own ? Math.PI : 0) + turn(0) * 0.8, v < 0.4 || own ? ROLE.shoot : v < 0.68 ? ROLE.look : ROLE.phone); }
  if ((how === 'photo' || how === 'view') && n > 5) { // many together stand in threes and fours
    const m = Math.round(n / 3.3); for (let j = 0, k0 = 0; j < m; j++) { const k1 = Math.round((j + 1) * n / m), r = (j - (m - 1) / 2) * 2.2, q = turn(j + 30) * 1.8, a = k0; form(j ? 'view' : how, k1 - k0, x + rx * r + fx * q, z + rz * r + fz * q, face + turn(j + 40) * 0.7, room, seed * 5 + j, (k, X, Z, d, role) => f(a + k, X, Z, d, role)); k0 = k1; } return; }
  if ((how === 'photo' || how === 'view') && n > 1) {
    const to = (d, goal, w) => d + w * (((goal - d) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI), talk = (from, m, X, Z) => { if (m === 1) return f(from, X, Z, face + turn(from) * 0.8, ROLE.look); const R = m === 2 ? 0.43 + 0.1 * (turn(11) + 0.5) : Math.max(0.52, 0.42 / Math.sin(Math.PI / m)), a = face + turn(12) * 3; for (let k = 0; k < m; k++) { const b = a + k / m * 2 * Math.PI + (m > 2 ? turn(k + 13) * 0.3 : 0); f(from + k, X + Math.sin(b) * R, Z + Math.cos(b) * R, to(b + Math.PI, face, m === 2 ? 0.3 : 0.12) + turn(k + 16) * 0.3, ROLE.chat); } }, W = BUSY[how]; let v = roll(3, 'busy with', seed) * 100, c = 0; while (c < 4 && (v -= W[c]) > 0) c++;
    if (c === 0) { const back = Math.min(1.9 + 0.5 * (turn(9) + 0.5) + 0.15 * n, Math.max(1.5, room * 2)); at(0, turn(8) * 0.5, -back / 2, face + turn(7) * 0.15, ROLE.shoot); for (let k = 1; k < n; k++) at(k, (k - n / 2) * 0.58, back / 2 + turn(k) * 0.2, face + Math.PI + turn(k) * 0.3, ROLE.pose); return; }
    if (c === 1) { for (let k = 0; k < n; k++) at(k, (k - (n - 1) / 2) * 0.52, k ? -0.12 * (k % 2) : 0.18, face + Math.PI + ((n - 1) / 2 - k) * -0.12 + turn(k) * 0.15, k ? ROLE.pose : ROLE.shoot); return; }
    if (c === 3) return talk(0, n, x, z);
    if (c === 4) { const side = u < 0.5 ? -1 : 1, r = side * (1.5 + 0.35 * (n - 2) + turn(5)); at(0, r * 0.62, turn(6) * 1.4, face + turn(4) * 3.6, turn(10) < 0.05 ? ROLE.phone : ROLE.look); return talk(1, n - 1, x - rx * r * 0.38, z - rz * r * 0.38); }
    const s = 0.84 * fit(n * 0.42); for (let k = 0; k < n; k++) { const q = k - (n - 1) / 2; at(k, q * s + turn(k + 20) * 0.16, turn(k) * 0.7, face - q * 0.24 + turn(k + 3) * 0.7, ROLE.look); } return;
  }
  if ((how === 'ring' || how === 'air' || how === 'mind' && n > 2 && u < 0.4) && n > 1) { const R = Math.max(0.46, 0.36 / Math.sin(Math.PI / n)) * Math.max(0.8, fit(1)); for (let k = 0; k < n; k++) { const b = face + (k + 0.5) / n * 2 * Math.PI + turn(k) * 0.25; f(k, x + Math.sin(b) * R, z + Math.cos(b) * R, b + Math.PI + turn(k + 9) * 0.3, how === 'mind' ? ROLE.mind : ROLE.chat); } return; }
  if (n === 1) return at(0, 0, 0, face + turn(0) * 0.6, how === 'ring' ? (u < 0.5 ? ROLE.eat : ROLE.idle) : BY[how] ?? ROLE.look);
  if (how === 'taichi') { for (let k = 0; k < n; k++) at(k, (k % 3 - 1) * 1.5, -Math.floor(k / 3) * 1.6, face, ROLE.taichi); return; }
  if (how === 'sport' || how === 'play') { for (let k = 0; k < n; k++) at(k, (k - (n - 1) / 2) * 1.6, turn(k) * 1.2, face + turn(k + 5) * 1.5, BY[how]); return; }
  if (how === 'row') { const s = 0.72 * fit(n * 0.36); for (let k = 0; k < n; k++) at(k, (k - (n - 1) / 2) * s, turn(k) * 0.3, face + (u < 0.5 ? Math.sign((n - 1) / 2 - k) * 1.1 : 0) + turn(k + 5) * 0.8, u < 0.5 ? ROLE.chat : ROLE.wait); return; }
  if (how === 'lawn' || how === 'slope') { // on the ground: side by side a little turned to each other, or in a ring; on a slope most look down it, a third sits there as on the flat
    const near = how === 'slope' && u > 0.35 ? 0.2 : how === 'slope' ? 1.2 : 0.5; if (n === 2 || how === 'slope' && u > 0.35) { const m = Math.min(4, n); for (let k = 0; k < n; k++) { const c = k % m - (Math.min(m, n - k + k % m) - 1) / 2; at(k, c * 0.9, -Math.floor(k / m) * 1.6 + turn(k) * 0.2, face + c * near + turn(k + 3) * 0.2, ROLE.idle); } return; }
    const R = Math.max(0.85, 0.5 / Math.sin(Math.PI / n)); for (let k = 0; k < n; k++) { const b = face + (k + 0.5) / n * 2 * Math.PI + turn(k) * 0.3; f(k, x + Math.sin(b) * R, z + Math.cos(b) * R, b + Math.PI + turn(k + 9) * 0.3, ROLE.idle); } return; }
  const rows = n > 4 ? 2 : 1, m = Math.ceil(n / rows), s = 0.64 * fit(m * 0.32); for (let k = 0; k < n; k++) { const row = rows > 1 ? k % 2 : 0, c = rows > 1 ? k >> 1 : k; at(k, (c - (m - 1) / 2) * s + row * 0.3, -row * 0.72 + turn(k) * 0.12, face + ((m - 1) / 2 - c) * 0.16 + turn(k + 3) * 0.35, BY[how] ?? ROLE.look); }
}
