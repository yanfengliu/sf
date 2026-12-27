// Places for sport and games in Golden Gate Park as numbers: where each one lies, how it is turned, how big it is, where its plates, stakes and targets stand. The ground (sport.ground.js), what stands on it (bowling.js, ball-fields.js, kezar.js, games.js)
// and whoever plays there read the same list. Sources: laser scan of 2023, aerial picture of 2022, the open map, photographs (notes.md). Metres: x to the east, z to the south, heights above the sea.
const { cos, sin, PI, hypot } = Math, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
// Axes of a place: u along `turn` (degrees from east towards south), v to the right of it.
export const axes = (x, z, turn) => { const c = cos(turn * PI / 180), s = sin(turn * PI / 180), f = (u, v, ...h) => [r2(x + u * c - v * s), r2(z + u * s + v * c), ...h]; f.turn = turn; f.north = (90 + turn + 360) % 360; f.dir = (u, v) => [r3(u * c - v * s), r3(u * s + v * c)]; return f; };
export const oblong = (f, u0, u1, v0, v1) => [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)];
export const arc = (f, u, v, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * PI / 180; return f(u + r * cos(a), v + r * sin(a)); });

// ---- lawn bowls: three greens. y: height of the turf. l along turn, w across. Eight rinks lie side by side on each; they are played in one direction for some weeks, then across it.
export const GREENS = [
  { id: 'north green', at: [-3525.9, 3645.2], turn: 10.9, l: 37.2, w: 34.8, y: 77.05 }, { id: 'south green', at: [-3540.1, 3684.4], turn: 10.8, l: 36, w: 36.6, y: 78.11 }, { id: 'east green', at: [-3461.8, 3639.5], turn: -16.6, l: 37.7, w: 37.5, y: 75.9 },
].map(g => ({ ...g, f: axes(...g.at, g.turn), rinks: 8, rink: r2(g.l / 8) }));
export const DITCH = { wide: 0.42, deep: 0.13, board: 0.05, over: 0.2 }; // around each green: a strip of sand, then a plinth of red-brown boards, so much higher than the turf
export const WALK = { y: 78.2, v0: -21.35, v1: -18.77, u0: -19.6, u1: 19.4 }; // the path between the two western greens, in the axes of the south green; a bench stands along its north side

// ---- baseball. home: rear corner of home plate; u runs along the third-base line, v along the first-base line. Bases 27.43 m apart, the pitcher's plate 18.44 m from home.
const BASE = 27.43, RUB = 18.44 / Math.SQRT2;
export const FIELDS = [
  { id: 'Big Rec, west field', home: [-4019.1, 3758.4], turn: 6, y: 72.23, foul: [74, 92], fence: 79.0, stand: { inner: [[-4039.1, 3787.9], [-4040.3, 3785.2], [-4042.5, 3769.6], [-4035.7, 3753], [-4021.5, 3741.8], [-4003.6, 3739.6], [-3989.6, 3745.6], [-3986.9, 3747.5]], outer: [[-4046.7, 3791.3], [-4049.4, 3786.4], [-4049.8, 3769.7], [-4041.3, 3748.6], [-4024.6, 3735.4], [-4002.8, 3732.6], [-3985.6, 3739.7], [-3981.7, 3741.1]] } },
  { id: 'Big Rec, east field', home: [-3912.4, 3728.4], turn: 45, y: 72.14, foul: [92, 86], fence: 79.0, stand: { inner: [[-3937.6, 3727], [-3924.4, 3712.6], [-3905.7, 3711.6], [-3891.1, 3724.7]], outer: [[-3943, 3722.2], [-3928, 3705.4], [-3903.1, 3704], [-3886.2, 3719.2]] } },
].map(q => { const f = axes(...q.home, q.turn); return { ...q, f, third: f(BASE, 0), second: f(BASE, BASE), first: f(0, BASE), rubber: f(RUB, RUB), mound: f(RUB - 0.32, RUB - 0.32), top: r2(q.y + 0.25), high: 75.6 }; });
export const DIAMOND = { base: BASE, rub: RUB, path: 1.7, arc: 28, grass: [1.65, 25.7], cut: 3.96, plate: 4.1, mound: 2.74, chalk: 0.1 };

// ---- Kezar Stadium: a track of 400 m with nine lanes round a pitch. u to the east; the runners go against the clock: along the south side (v > 0) they run east. The sprint starts on a tail of that straight.
export const KEZAR = { at: [-3186.5, 3862.2], turn: -0.8, half: 41.5, r0: 36.6, lanes: 9, lane: 1.067, tail: [-71.5, 64.5], finish: 41.5, y: 78.3, turf: [-58, 58, -32.2, 33.2], pitch: { u: [-51.2, 49.8], v: [-31, 32.5] } }; KEZAR.f = axes(...KEZAR.at, KEZAR.turn); KEZAR.r1 = r3(KEZAR.r0 + KEZAR.lanes * KEZAR.lane);
KEZAR.stands = [{ side: 'north', v0: 46.9, v1: 60.8, foot: 78.75, head: 83.75 }, { side: 'south', v0: 47.2, v1: 61.6, foot: 78.75, head: 84.6 }]; KEZAR.blocks = { u0: -70.4, u1: 68.6, n: 9, red: [0, 0, 1, 1, 2, 1, 1, 0, 0] };

// ---- the skating place at Sixth Avenue: two painted ovals; u runs down the slight slope
export const SKATE = { at: [-3898.6, 3216.5], turn: 110.6, half: 10.25, r: [3.9, 2.1], line: 0.18 }; SKATE.f = axes(...SKATE.at, SKATE.turn);

// ---- horseshoes: sixteen courts side by side; the two stakes of a court stand 12.19 m apart, at v = -6.1 and 6.1, each in the middle of its pit
export const SHOES = { at: [-3158.4, 3112.3], turn: -11.5, courts: 16, gap: 3.05, stake: 6.095, pit: [0.92, 1.83], y: 93.02 }; SHOES.f = axes(...SHOES.at, SHOES.turn); SHOES.u = Array.from({ length: SHOES.courts }, (_, i) => r2((i - (SHOES.courts - 1) / 2) * SHOES.gap));

// ---- handball: courts on the slab before the long wall of the old building; u runs along the wall, v away from it
export const HANDBALL = { at: [-3968, 3657.7], turn: 235.9, courts: 4, wide: 6.1, deep: 10.4, y: 76.34 }; HANDBALL.f = axes(...HANDBALL.at, HANDBALL.turn);

// ---- archery: the line of shooting in the west, bales of straw at 20 to 90 m in the east
export const ARCHERY = { ring: [[-7746.6, 3477.9], [-7684.3, 3476.3], [-7651.5, 3530.3], [-7627.7, 3543.4], [-7629.2, 3560.9], [-7730.5, 3551.4], [-7735.3, 3523.6], [-7749.6, 3496.4]], line: [[-7737.5, 3491], [-7731.5, 3541]], y: (x, z) => r2(11.86 + (x + 7695) * 0.0065 + (z - 3520) * 0.0053),
  targets: [[-7686, 3479], [-7681, 3488], [-7677, 3496], [-7670, 3505], [-7668, 3513.5], [-7662, 3521], [-7655, 3530], [-7634, 3546], [-7635, 3556], [-7683, 3533.5]] };

// ---- dogs: a large and a small yard of grit behind low fences of wire
export const DOGS = { big: [[-6984, 3382.6], [-6978.6, 3400], [-6976.8, 3421], [-6985, 3430], [-7019, 3439], [-7071, 3436.4], [-7073.5, 3426.6], [-7031, 3398], [-7011, 3387.4], [-6998, 3383.8]], small: [[-7068, 3444.4], [-7042, 3441], [-7012.5, 3447], [-7016, 3460.4], [-7040, 3462.4]], gates: [[-6977.7, 3410.5], [-7013.6, 3451.2]], high: 1.22,
  y: [(x, z) => r2(34.94 - (x + 7022) * 0.0256 - (z - 3412) * 0.0099), (x, z) => r2(35.08 - (x + 7037) * 0.0285 - (z - 3451) * 0.0303)] };

// ---- petanque: six pistes of 4 by 15 m on pale grit
export const PETANQUE = { at: [-6922.4, 3414], turn: 20, l: 27, w: 13, pistes: 4, y: 34.51 }; PETANQUE.f = axes(...PETANQUE.at, PETANQUE.turn);

// ---- fences of wire, in the form of tools/bake/yards/known.mjs: the front of both stands at Big Rec, the two yards for dogs. Posts and rails stand already (ball-fields.js, games.js).
const front = q => { const L = q.stand.inner; return L.slice(1).map((b, i) => { const a = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[1] - a[1]) / l * 0.12, v = -(b[0] - a[0]) / l * 0.12; return { line: [[r2(a[0] + u), r2(a[1] + v)], [r2(b[0] + u), r2(b[1] + v)]], high: r2(q.fence - q.y), foot: r2(q.y + 0.75), gate: [0, 0] }; }); }; // foot: top of the wall; a fence that begins on the ground is as good, its lowest part is hidden in the concrete
export const FENCES = { bigRec: FIELDS.flatMap(front), dogs: [{ ring: DOGS.big, high: DOGS.high, gate: DOGS.gates[0] }, { ring: DOGS.small, high: DOGS.high, gate: DOGS.gates[1] }] };
// Trees of the city's list that stand on turf, track or court by mistake: [x, z, radius].
export const BARE = [[-3461.8, 3639.5, 17.5], [-3525.9, 3645.2, 17], [-3540.1, 3684.4, 17], ...[-62, -31, 0, 31, 62].map(u => [...KEZAR.f(u, 0), 34]), ...[-21, -7, 7, 21].map(u => [...SHOES.f(u, 0), 7.2]), [-7714, 3512, 20], [-7684, 3504, 17], [-7662, 3532, 9], [-7000, 3405, 17], [-7035, 3418, 14],
  ...FIELDS.flatMap(q => q.stand.inner.slice(1).flatMap((b, i) => { const a = q.stand.inner[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); return Array.from({ length: n + 1 }, (_, j) => [r2(a[0] + (b[0] - a[0]) * j / n), r2(a[1] + (b[1] - a[1]) * j / n), 6.2]); }))]; // the last ones: the survey took the tall fences of the ball fields for trees
