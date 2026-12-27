// How swings move and how anything thrown flies: the same sums for the helper that plans the play (playing.js), for the people (../life/distant.js) and for seats, ropes and balls (index.js). No three.js.
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
export const G = 9.81, TURN_UP = 13, TURN_DOWN = 7; // seconds until a swing is at its height, and to come to rest
// The last number of a piece of motion (../life/styles.js, PIECE) of people at play: PLAYS + 4 * number of the swing + what they do there.
export const PLAYS = 100000, ALONE = 0, PUSHED = 1, PUSHER = 2;
// How wide somebody swings, radians either way: children who are pushed less than those who pump, none like the other.
export const wide = (n, t0, pushed) => { const u = Math.abs(Math.sin(n * 12.9898 + Math.round(t0) * 4.1414) * 43758.5453) % 1; return pushed ? 0.30 + 0.12 * u : 0.40 + 0.28 * u; };
// Seconds of one swing there and back on ropes of length L, and where in it a turn of `long` seconds is after t: o.a the angle (ahead is positive), o.p the share of the round (0: at the lowest point, on the way ahead).
export const round = L => 2 * Math.PI * Math.sqrt(L / G) * 1.035;
export function swung(t, long, L, big, o) { const w = 2 * Math.PI / round(L), up = Math.min(TURN_UP, long * 0.4), down = Math.min(TURN_DOWN, long * 0.3), p = w * t; o.a = big * Math.min(smooth(t / up), smooth((long - t) / down)) * Math.sin(p); o.p = p / (2 * Math.PI) % 1; return o; }
