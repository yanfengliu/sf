import { ARCHERY, DIAMOND as D, DITCH, DOGS, FIELDS, GREENS, HANDBALL, KEZAR as K, SHOES, SKATE, WALK, arc, axes, oblong } from './sport.plan.js';

// Ground of the places for sport and games (numbers: sport.plan.js). Straight painted lines are joints: a paving whose slabs are as large as a court has its joints where the lines run, and they stay sharp from every distance.
// Round lines are a white disc with a slightly smaller one in the colour of the ground on it.
const FAR = 600, WHITE = '#b9b7ae', CHALK = '#b9b5aa', plain = (stone, colour, o = {}) => ({ stone, colour, size: 0, ...o }), lawn = plain('lawn', '#46522c'), paint = plain('rubber', WHITE), chalk = plain('gravel', CHALK), kerb = plain('concrete', '#6e6a62'), tar = plain('asphalt', '#434446');
// Lines along u at every `across` metres of v and along v at every `along` metres of u, both counted from the place (u, v) of the axes f.
const lines = (p, f, u, v, across, along, colour = WHITE, joint = 0.1) => ({ ...p, size: [across, along], joint, grout: colour, bond: 'stack', turn: f.north, from: f(u, v), vary: 0 });
const ring = (f, u, v, r, n = 48) => arc(f, u, v, r, 0, 360 - 360 / n, n - 1), stadium = (f, h, r, n = 24) => [...arc(f, h, 0, r, -90, 90, n), ...arc(f, -h, 0, r, 90, 270, n)], grown = (g, d) => oblong(g.f, -g.l / 2 - d, g.l / 2 + d, -g.w / 2 - d, g.w / 2 + d), deg = r => r * 180 / Math.PI;

// ---- the bowling greens: turf mown to a few millimetres in stripes that cross, a strip of sand round it, gravel behind the boards
const turf = plain('rubber', '#3a4722', { bands: { every: 4.65, wide: 2.3, colour: '#3d4b25' } }), grit = plain('gravel', '#4a4740'), sand = plain('sand', '#71644f'), south = GREENS[1];
const bowls = [
  ...GREENS.map(g => ({ name: `Bowling, walk round the ${g.id}`, pave: grit, ring: grown(g, 2.6) })),
  { name: 'Bowling, below the path', pave: grit, edge: kerb, ring: oblong(south.f, -13, 26, -23.6, WALK.v0), y: 77.14 },
  { name: 'Bowling, path between the greens', pave: plain('asphalt', '#54514c'), edge: kerb, ring: oblong(south.f, WALK.u0, WALK.u1, WALK.v0, WALK.v1), y: WALK.y },
  ...GREENS.flatMap(g => [{ name: `Bowling, ditch of the ${g.id}`, clip: true, pave: sand, edge: kerb, ring: grown(g, DITCH.wide), y: +(g.y - DITCH.deep).toFixed(2) }, { name: `Bowling, ${g.id}`, clip: true, pave: { ...turf, turn: g.f.north, from: g.f(0, 0) }, edge: plain('soil', '#4a4a2a'), ring: grown(g, 0), y: g.y }]),
];

// ---- ball fields: earth with chalk lines, grass within the bases, a raised mound, bare earth round home plate, foul lines on the grass
const earth = plain('gravel', '#60493c'), loose = plain('gravel', '#685042');
const field = q => {
  const f = q.f, p = D.path, R = D.rub, M = R - 0.32, B = D.base, c = D.cut, [g0, g1] = D.grass, w = D.chalk / 2, reach = Math.sqrt(D.arc ** 2 - (R + p) ** 2), a = deg(Math.atan2(-p - R, reach)), k = deg(Math.asin(g0 / c)), e = deg(Math.asin((B - g1) / c)), start = R + reach - 0.4;
  const out = [f(-p, -p), ...arc(f, R, R, D.arc, a, 90 - a, 28)], put = (x, y) => f((y - x) / Math.SQRT2, (y + x) / Math.SQRT2), box = (x0, x1, y0, y1) => [put(x0, y0), put(x1, y0), put(x1, y1), put(x0, y1)], frame = (x0, x1, y0, y1, t = 0.06) => [{ name: `${q.id}, box at the plate`, pave: chalk, ring: box(x0, x1, y0, y1) }, { name: `${q.id}, box at the plate`, pave: loose, ring: box(x0 + t, x1 - t, y0 + t, y1 - t) }]; // x to the right of a batter who looks at second base, y towards it
  return [
    { name: `${q.id}, earth`, pave: lines(earth, f, 0, 0, FAR, FAR, CHALK, D.chalk), ring: out, y: q.y, melt: { line: [...out, out[0]], wide: 2.5 } },
    { name: `${q.id}, grass within the bases`, pave: lawn, ring: [...arc(f, 0, 0, c, 90 - k, k, 6), ...arc(f, B, 0, c, 180 - k, 90 + e, 6), ...arc(f, B, B, c, 270 - e, 180 + e, 6), ...arc(f, 0, B, c, -e, k - 90, 6)] },
    { name: `${q.id}, at home plate`, pave: loose, ring: ring(f, 0, 0, D.plate, 36) },
    { name: `${q.id}, first metres of the foul lines`, pave: lines(loose, f, 0, 0, FAR, FAR, CHALK, D.chalk), ring: [f(1.6, -0.3), f(D.plate + 0.2, -0.3), f(D.plate, 1.2), f(2.9, 2.9), f(1.2, D.plate), f(-0.3, D.plate + 0.2), f(-0.3, 1.6), f(1.2, 1.2)] },
    ...frame(-1.588, -0.368, -0.7, 1.13), ...frame(0.368, 1.588, -0.7, 1.13), ...frame(-0.546, 0.546, -2.5, -0.72),
    { name: `${q.id}, before the mound`, pave: loose, ring: [f(M - 3.3, M - 3.3), f(M + 0.9, M - 2.4), f(M, M), f(M - 2.4, M + 0.9)] }, { name: `${q.id}, mound`, pave: loose, edge: loose, ring: ring(f, M, M, D.mound, 36), y: [...ring(f, M, M, D.mound, 14).map(p => [...p, q.y + 0.005]), ...ring(f, M, M, D.mound * 0.62, 10).map(p => [...p, q.y + (q.top - q.y) * 0.56]), ...ring(f, M, M, 0.75, 7).map(p => [...p, q.top]), [...f(M, M), q.top]] },
    { name: `${q.id}, foul line`, pave: chalk, ring: oblong(f, start, q.foul[0], -w, w) }, { name: `${q.id}, foul line`, pave: chalk, ring: oblong(f, -w, w, start, q.foul[1]) },
  ];
};

// ---- Kezar Stadium: nine lanes on red rubber; in the bends the lines are chords of six degrees
const red = plain('rubber', '#693934'), worn = plain('rubber', '#61322e'), k = K.f, lanes = (f, u, v) => lines(red, f, u, v, K.lane, FAR, '#a89f97', 0.05), { u: pu, v: pv } = K.pitch, mid = [(pu[0] + pu[1]) / 2, (pv[0] + pv[1]) / 2], half = (pu[1] - pu[0]) / 2;
const bend = s => Array.from({ length: 30 }, (_, i) => {
  const a = (s > 0 ? -90 : 90) + i * 6, m = a + 3, at = (r, d) => k(s * K.half + r * Math.cos(d * Math.PI / 180), r * Math.sin(d * Math.PI / 180));
  return { name: 'Kezar, bend', pave: lanes(axes(...at(K.r0 / Math.cos(3 * Math.PI / 180) * Math.cos(3 * Math.PI / 180), m), K.turn + m + 90), FAR / 2, 0), ring: [at(K.r0, a), at(K.r1 + 0.03, a), at(K.r1 + 0.03, a + 6), at(K.r0, a + 6)] };
});
const goal = s => {
  const g = s < 0 ? pu[0] : pu[1], p = g - s * 11, box = (deep, wide) => { const [a, b] = s < 0 ? [g, g + deep] : [g - deep, g]; return { name: 'Kezar, penalty area', pave: lines(lawn, k, a, mid[1] - wide / 2, wide, deep, WHITE, 0.12), ring: oblong(k, a - 0.06, b + 0.06, mid[1] - wide / 2 - 0.06, mid[1] + wide / 2 + 0.06) }; };
  return [{ name: 'Kezar, arc', pave: paint, ring: ring(k, p, mid[1], 9.21) }, { name: 'Kezar, arc', pave: lawn, ring: ring(k, p, mid[1], 9.09) }, box(16.5, 40.3), box(5.5, 18.3)];
};
const kezar = [
  { name: 'Kezar, rim', pave: kerb, ring: stadium(k, K.half, K.r1 + 1.25, 30) }, { name: 'Kezar, track', pave: red, ring: stadium(k, K.half, K.r1 + 0.1, 30) }, { name: 'Kezar, start of the sprint', pave: red, ring: oblong(k, K.tail[0], K.tail[1], K.r0, K.r1 + 0.1) },
  ...bend(-1), ...bend(1), { name: 'Kezar, far straight', pave: lanes(k, FAR / 2, -K.r1), ring: oblong(k, -K.half, K.half, -K.r1 - 0.03, -K.r0 + 0.03) }, { name: 'Kezar, home straight', pave: lanes(k, FAR / 2, K.r0), ring: oblong(k, K.tail[0], K.tail[1], K.r0 - 0.03, K.r1 + 0.03) },
  { name: 'Kezar, finish', pave: paint, ring: oblong(k, K.finish, K.finish + 0.08, K.r0, K.r1) }, { name: 'Kezar, start', pave: paint, ring: oblong(k, K.finish - 100, K.finish - 99.92, K.r0, K.r1) },
  { name: 'Kezar, west end', pave: worn, ring: arc(k, -K.half, 0, 26.5, 104, 256, 20) }, { name: 'Kezar, east end, rim', pave: kerb, ring: arc(k, K.half, 0, 34.6, -62, 62, 24) }, { name: 'Kezar, east end', pave: sand, ring: arc(k, K.half, 0, 33.4, -60, 60, 24) },
  { name: 'Kezar, turf', pave: lawn, ring: oblong(k, ...K.turf) }, { name: 'Kezar, pitch', pave: lines(lawn, k, pu[0], pv[0], pv[1] - pv[0], half, WHITE, 0.12), ring: oblong(k, pu[0] - 0.06, pu[1] + 0.06, pv[0] - 0.06, pv[1] + 0.06) },
  { name: 'Kezar, middle', pave: paint, ring: ring(k, mid[0], mid[1], 9.21) }, { name: 'Kezar, middle', pave: lines(lawn, k, mid[0], mid[1] + FAR / 2, FAR, FAR, WHITE, 0.12), ring: ring(k, mid[0], mid[1], 9.09) }, ...goal(-1), ...goal(1),
];

// ---- the skating place: dark asphalt with two ovals
const s = SKATE.f, skate = [{ name: "Skatin' Place", pave: tar, ring: [[-3869, 3167], [-3879, 3172], [-3891, 3186], [-3898, 3194.6], [-3904, 3202], [-3905.6, 3215], [-3906.8, 3224], [-3910.8, 3232], [-3900.6, 3236], [-3899, 3245.5], [-3895.6, 3246], [-3895, 3234], [-3889, 3218.5], [-3880.8, 3200.8], [-3871.6, 3180.6], [-3866, 3171]] },
  ...SKATE.r.flatMap(r => [{ name: "Skatin' Place, oval", pave: paint, ring: stadium(s, SKATE.half, r + SKATE.line / 2, 14) }, { name: "Skatin' Place", pave: tar, ring: stadium(s, SKATE.half, r - SKATE.line / 2, 14) }])];

// ---- horseshoe pits: asphalt between two rows of clay boxes, sand behind the boards
const h = SHOES.f, U = SHOES.courts * SHOES.gap / 2 + 0.6, clay = plain('sand', '#605341');
const shoes = [{ name: 'Horseshoe pits', pave: plain('asphalt', '#494742'), ring: oblong(h, -U - 1.6, U + 1.6, -7.5, 7.5), y: SHOES.y }, { name: 'Horseshoe pits, behind the boards', pave: sand, ring: oblong(h, -U, U, -9.6, -7.25) }, { name: 'Horseshoe pits, behind the boards', pave: sand, ring: oblong(h, -U, U, 7.25, 9.4) },
  ...SHOES.u.flatMap(u => [-1, 1].map(e => ({ name: 'Horseshoe pit', pave: clay, edge: plain('wood', '#5f5142'), ring: oblong(h, u - SHOES.pit[0] / 2, u + SHOES.pit[0] / 2, e * SHOES.stake - SHOES.pit[1] / 2, e * SHOES.stake + SHOES.pit[1] / 2), y: SHOES.y - 0.05 })))];

// ---- handball: four courts side by side on the slab before the long wall
const b = HANDBALL.f, W = HANDBALL.wide * HANDBALL.courts / 2, slab = plain('concrete', '#56534c');
const handball = [{ name: 'Handball, slab', pave: slab, ring: [b(12.8, -0.3), b(15.8, 7.2), b(10.5, 13), b(-15.7, 13), b(-13.1, -0.3)] }, { name: 'Handball, courts', pave: lines(slab, b, -W, 0.05, HANDBALL.deep, HANDBALL.wide, WHITE, 0.05), ring: oblong(b, -W - 0.03, W + 0.03, 0.06, HANDBALL.deep + 0.08) }];

// ---- archery, dogs, petanque
const [from, to] = ARCHERY.line, yard = plain('gravel', '#584e40'), rest = [
  { name: 'Archery, field', pave: lawn, ring: ARCHERY.ring }, { name: 'Archery, line of shooting', pave: paint, ring: [from, [from[0] + 0.1, from[1]], [to[0] + 0.1, to[1]], to] },
  { name: 'Archery, path', pave: plain('soil', '#5a4d36'), ring: [[-7731, 3536.4], [-7700, 3532.6], [-7656, 3528.8], [-7656, 3530.3], [-7700, 3534.2], [-7682, 3539], [-7634, 3545.2], [-7634.2, 3546.8], [-7682, 3540.6], [-7704, 3535.6], [-7731, 3538]] },
  { name: 'Dogs, meadow between the yards', pave: lawn, ring: [[-6977, 3426], [-6974, 3458], [-7016, 3463], [-7041, 3465.4], [-7072, 3447.6], [-7076.6, 3426], [-7070, 3422], [-7000, 3424]] }, { name: 'Dogs, large yard', pave: yard, ring: DOGS.big }, { name: 'Dogs, small yard', pave: yard, ring: DOGS.small },
  { name: 'Petanque', pave: plain('gravel', '#665c4b'), ring: [[-6941.3, 3415.3], [-6933.8, 3402.7], [-6928.9, 3402.5], [-6918.2, 3403.8], [-6910.2, 3407.1], [-6902, 3412.8], [-6911.1, 3426.2], [-6926.8, 3417.3], [-6937.1, 3415.5]] },
];

// The bank east of Kezar's track: lawn, two paths of asphalt between low curbs of reddish concrete, a ramp down to the track. Lines read from the aerial picture of 2022.
const ribbon = (L, w) => { const side = s => L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + s * (b[1] - a[1]) / l * w / 2, p[1] - s * (b[0] - a[0]) / l * w / 2]; }); return [...side(1), ...side(-1).reverse()]; };
const INNER = [[-3104.5, 3815.2], [-3099.3, 3818.2], [-3092.4, 3822.8], [-3086, 3829.7], [-3080.7, 3836.6], [-3076.6, 3844.1], [-3073.9, 3851.7], [-3072.6, 3858.6], [-3073.9, 3866.1], [-3076.6, 3873], [-3080.7, 3880.6], [-3085.5, 3887.5], [-3090.4, 3893.4], [-3096.6, 3897.8], [-3104.1, 3901.2], [-3111.7, 3904]];
const OUTER = [[-3084.5, 3813.5], [-3080, 3818.7], [-3075.2, 3824.2], [-3071.4, 3831.1], [-3068.6, 3838.6], [-3067, 3846.9], [-3066.6, 3855.1], [-3067, 3863.4], [-3067.9, 3871], [-3069.7, 3879.2], [-3072.2, 3887.5], [-3075.9, 3895], [-3080.7, 3901.9], [-3085, 3908]];
const red2 = plain('concrete', '#6e5448'), path = plain('asphalt', '#3f4042'), slope = plain('lawn', '#4a5a30'), BANK = [...arc(k, K.half, 0, K.r1 + 1.2, -66, 66, 24), ...OUTER.slice().reverse().map(([x, z]) => [x + 3.4, z])];
const bank = [{ name: 'Kezar, east bank', pave: slope, ring: BANK }, { name: 'Kezar, ramp of the east bank', pave: red2, ring: [[-3101.2, 3878], [-3084.9, 3878.4], [-3084.9, 3881.4], [-3101.2, 3880.9]] }, ...[[INNER, 3.7], [OUTER, 5.1]].map(([L, w]) => ({ name: 'Kezar, curbs of a path', pave: red2, edge: red2, ring: ribbon(L, w), up: 0.1 })), ...[[INNER, 3.0], [OUTER, 4.4]].map(([L, w]) => ({ name: 'Kezar, path on the east bank', pave: path, edge: red2, ring: ribbon(L, w), up: -0.1 })), { name: 'Kezar, where the paths meet', pave: path, ring: [[-3073, 3853.6], [-3068, 3850.6], [-3068, 3864.6], [-3073.6, 3861.6]] }];

// The meadow between Kezar Drive and Lincoln Way: one lawn, and the pale walk of concrete through it with its branch to the crossing. Aerial picture of 2022.
const WALKS = [[[-3417.6, 3837.6], [-3410.2, 3848.1], [-3400.3, 3857.9], [-3391.7, 3867.7], [-3389.3, 3877.5], [-3387.4, 3887.3], [-3385.4, 3894], [-3381.5, 3901.1], [-3378.7, 3909], [-3377.9, 3918.8], [-3378.3, 3929.4]], [[-3386, 3894.2], [-3396.4, 3898], [-3408.2, 3901.1], [-3418, 3904.2], [-3427.8, 3909.7], [-3437.7, 3914.1], [-3440, 3917.4]]];
const MEADOW = [[-3421, 3841.6], [-3411.4, 3849.4], [-3401.5, 3859.2], [-3393, 3868.6], [-3390.7, 3878], [-3388.8, 3888], [-3387, 3892.8], [-3397, 3896.4], [-3409, 3899.5], [-3419, 3902.6], [-3429, 3908], [-3440, 3912.4], [-3462, 3915], [-3488, 3911], [-3493, 3905], [-3478, 3888], [-3462, 3872], [-3446, 3859], [-3432, 3849]];
const meadow = [{ name: 'Meadow at Kezar Drive', pave: slope, ring: MEADOW }, ...WALKS.map(L => ({ name: 'Walk through the meadow at Kezar Drive', pave: { stone: 'concrete', colour: '#77736a', size: [3, 3], joint: 0.012 }, ring: ribbon(L, 2.9) }))];

// Under the terraces of concrete the ground lies lower than their steps.
const under = [...FIELDS.map(q => ({ name: `${q.id}, under the terraces`, pave: kerb, edge: kerb, clip: true, ring: [...q.stand.inner, ...q.stand.outer.slice().reverse()], y: q.y - 0.25 })), ...K.stands.map(q => ({ name: 'Kezar, under the terraces', pave: kerb, edge: kerb, clip: true, ring: q.side === 'north' ? oblong(k, K.blocks.u0, K.blocks.u1, -q.v1, -q.v0) : oblong(k, K.blocks.u0, K.blocks.u1, q.v0, q.v1), y: 78 }))];

export const sport = {
  areas: [...bowls, ...FIELDS.flatMap(field), ...kezar, ...skate, ...shoes, ...handball, ...rest, ...bank, ...meadow, ...under],
  drop: [oblong(h, -U - 2, U + 2, -9.8, 9.6), oblong(south.f, -20, 27, -62, 20), stadium(k, K.half, K.r1 + 1, 12), BANK, [[-3425, 3838.5], [-3408, 3836.5], [-3380, 3862], [-3370, 3890], [-3371, 3930], [-3384, 3930], [-3390, 3904], [-3440, 3921], [-3448, 3912], [-3398, 3890]]].map(r => ({ ring: r, what: ['steps', 'paths'] })),
};
