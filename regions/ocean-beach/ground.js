// Ocean Beach along the Esplanade: the sea wall of 1929 with its broad top, 26 numbered stairs down to the sand, and the ramp for the machines that clean the beach (format: regions/README.md).
// Outlines from the open map (stretches between the stairs), heights from the survey (1 m), looks from photographs on Wikimedia Commons. How far the sand reaches up the wall changes with every storm.
const WALK = 7.15, TOP = 7.65, WIDE = 1.8, OUT = 7, U = [-0.9947, 0.1028]; // promenade, top of the wall, how wide it is, how far the sand before it is laid by hand, the direction to the sea
const go = ([x, z], d) => [+(x - U[0] * d).toFixed(2), +(z - U[1] * d).toFixed(2)], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], at = (p, d, h) => [...go(p, d), h]; // go: d metres towards the land
const FLOOR = { stone: 'concrete', colour: '#918c83', size: [3.05, 3.05], joint: 0.012, vary: 0.14, turn: -5.9 }, CAP = { stone: 'concrete', colour: '#928976', size: [1.8, 6.1], joint: 0.014, vary: 0.24, turn: -5.9 }, FACE = { stone: 'concrete', colour: '#aca496', size: [6.1, 3.2], joint: 0.012, vary: 0.2 }, SAND = { stone: 'sand', colour: '#9b9081' }, DRY = { stone: 'wild', colour: '#6c6a4e' }, TUFTS = { stone: 'dune', colour: '#8f836c' }; // the strip between promenade and road: dry grass in the south, earth with a few tufts beside the parking lot
// Each stretch: its inner edge from the northern to the southern stair, then the sand before the wall and the beach 7 m before it, each at the northern end, in the middle and at the southern end.
const RUNS = [
  [-8113.67,2892.78,-8109.28,2935.06,6.5,6.43,6.37,6.15,6.19,6.16],
  [-8108.95,2938.24,-8104.59,2980.38,6.57,5.82,5.76,6.25,6.08,5.95],
  [-8104.25,2983.57,-8099.83,3026.03,6.05,5.24,5.5,5.96,5.59,5.63],
  [-8099.5,3029.23,-8095.24,3071.07,5.86,5.45,5.91,5.67,5.82,5.94],
  [-8094.9,3074.25,-8090.55,3116.5,6.27,5.6,5.89,6.01,5.76,5.97],
  [-8090.22,3119.68,-8086.51,3155.92,6.29,6.02,6.12,6.01,6.02,5.99],
  [-8086.17,3159.1,-8082.36,3195.28,6.39,6.09,6.31,6.06,5.93,6.19],
  [-8082.03,3198.46,-8077.15,3246.69,6.61,6.72,6.7,6.25,6.23,6.27],
  [-8076.81,3249.88,-8072.5,3292.16,6.75,5.91,6.05,6.48,6.1,5.83],
  [-8072.16,3295.36,-8067.81,3337.61,6.36,6.27,6.07,5.9,5.91,5.97],
  [-8067.49,3340.8,-8062.52,3389.02,6.5,6.56,6.41,6.04,6.11,6.17],
  [-8062.19,3392.21,-8057.85,3434.52,6.67,6.75,6.23,6.22,6.39,6.19],
  [-8063.28,3530.26,-8058.97,3572.3,6.58,5.09,5.3,5.27,6.07,5.64],
  [-8058.63,3575.47,-8054.26,3617.81,5.42,5.05,5.22,5.56,5.43,5.36],
  [-8053.93,3620.98,-8049.51,3663.29,5.43,5.22,5.19,5.44,5.34,5.53],
  [-8049.17,3666.46,-8044.84,3708.68,5.41,5.26,5.32,5.68,5.93,6.01],
  [-8044.52,3711.85,-8040.16,3754.16,5.4,5.07,5.27,5.75,5.93,6.12],
  [-8039.83,3757.34,-8035.46,3799.66,5.47,5.33,5.56,6.09,6.37,6.4],
  [-8035.14,3802.83,-8030.76,3845.04,5.79,5.48,5.33,6.47,6.81,5.36],
  [-8030.43,3848.2,-8026.09,3890.49,5.54,5.22,5.21,5.48,6.33,5.81],
  [-8025.77,3893.65,-8021.39,3936.03,5.24,5.03,5.25,5.86,5.86,6.2],
  [-8021.05,3939.2,-8016.71,3981.53,5.6,4.91,5.2,6.33,5.89,6.41],
  [-8016.38,3984.69,-8012.04,4026.87,5.28,4.82,5.9,6.4,5.8,6.29],
  [-8011.71,4030.04,-8007.32,4072.35,6.5,6.75,6.75,6.47,7.03,6.85],
  [-8006.99,4075.52,-8003.27,4111.83,6.75,6.75,6.35,6.92,6.82,6.44],
  [-8002.94,4115.01,-8000.34,4139.35,6.35,6.17,6.75,6.53,6.99,8.48],
].map(q => ({ A: [q[0], q[1]], D: [q[2], q[3]], sand: q.slice(4, 7), beach: q.slice(7, 10) }));
// The bend beside the ramp: its face towards the sea, the sand before it, the beach 5 m before it.
const BEND = [
  [-8059.12,3439.74,6.55,6.15],
  [-8056.53,3464.86,5.86,5.77],
  [-8056.26,3468.04,5.76,5.54],
  [-8056.17,3470.89,5.35,5.02],
  [-8056.28,3474.06,5.02,4.75],
  [-8056.56,3476.93,4.8,4.45],
  [-8056.95,3480.2,4.66,4.42],
  [-8057.55,3483.62,4.83,4.6],
  [-8058.23,3486.3,4.99,4.68],
  [-8058.88,3488.67,4.93,4.6],
  [-8059.75,3491.37,4.57,4.5],
  [-8060.81,3494.21,4.69,4.51],
  [-8062.43,3498.27,5.04,4.86],
  [-8063.8,3502.55,5.35,5.19],
  [-8064.84,3507.21,5.89,5.04],
  [-8065.45,3511.18,6.29,5.3],
  [-8065.82,3515.94,6.75,6.02],
  [-8065.91,3519.95,6.75,6.1],
  [-8065.66,3523.88,6.75,6.05],
];
const OUTER = [[-8069.74,3495.71],[-8070.02,3506.11],[-8072.08,3516.16],[-8070.76,3528.17],[-8070.63,3528.99],[-8070.42,3529.7],[-8070.06,3530.23],[-8069.55,3530.55],[-8068.97,3530.7],[-8068.46,3530.72],[-8065.07,3530.45]]; // the wall on the other side of the ramp
const FIRST = [-8057.33,3439.55], SPLIT = 12, TOE = 10, FOOT = 4.5, DIP = 4.9; // inner corner of the bend, which comes before stretch SPLIT; where the ramp ends in the sand and how high; the sand in the corner behind the ramp

const areas = [], walls = [], steps = [], drop = [], mean = (a, b) => +((a + b) / 2).toFixed(2);
const doorway = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 5.6 ? { m: mid(a, b), wide: +(l - 0.06).toFixed(2) } : null; };
// Two neighbours share the sand's height along the line where they meet.
const seam = (p, near, far) => [at(p, -0.2, near), at(p, -2, near), at(p, -4.5, mean(near, far)), at(p, -OUT, far)];
RUNS.forEach((r, i) => {
  const before = !i || i === SPLIT ? null : doorway(RUNS[i - 1].D, r.A), after = i === SPLIT - 1 ? doorway(r.D, FIRST) : i < RUNS.length - 1 ? doorway(r.D, RUNS[i + 1].A) : null, up = RUNS[i - 1], down = RUNS[i + 1], bend = i === SPLIT - 1;
  const a = before?.m ?? r.A, d = after?.m ?? r.D, m = mid(r.A, r.D), B = go(r.A, -WIDE), C = go(r.D, -WIDE), no = i + 3 + (i >= SPLIT ? 1 : 0);
  const north = before ? [mean(up.sand[2], r.sand[0]), mean(up.beach[2], r.beach[0])] : [i === SPLIT ? DIP : r.sand[0], r.beach[0]], south = after ? bend ? [mean(r.sand[2], BEND[0][2]), mean(r.beach[2], BEND[0][3])] : [mean(r.sand[2], down.sand[0]), mean(r.beach[2], down.beach[0])] : [r.sand[2], r.beach[2]];
  areas.push({ name: `Promenade ${no}`, y: WALK, pave: FLOOR, edge: FACE, ring: [a, r.A, r.D, d, go(d, 6), go(a, 6)], ...(i && i < RUNS.length - 1 ? {} : { melt: { line: i ? [r.D, go(d, 6)] : [r.A, go(a, 6)], wide: 7 } }) });
  areas.push({ name: `Bank behind promenade ${no}`, edge: SAND, ring: [go(a, 6), go(d, 6), go(d, 8), go(a, 8)], y: WALK, melt: { line: [...(i ? [] : [go(a, 6)]), go(a, 8), go(d, 8), ...(i < RUNS.length - 1 ? [] : [go(d, 6)])], wide: 2 } });
  // Behind the promenade a planted strip with round corners, open towards every stair; the map's flights of steps from here to the road do not exist any more.
  const p = go(r.A, 5.6), q = go(r.D, 5.6), long = Math.hypot(q[0] - p[0], q[1] - p[1]), along = (k, d) => go([p[0] + (q[0] - p[0]) * k / long, p[1] + (q[1] - p[1]) * k / long], d), l0 = i ? 1.6 : 6, l1 = long - 1.6, broad = i < SPLIT - 1 ? 3.6 : 4.3;
  if (long > 12) areas.push({ name: `Planted strip ${no}`, pave: i < SPLIT + 1 ? TUFTS : DRY, edge: SAND, ring: [along(l0 + 1.1, 0), along(l1 - 1.1, 0), along(l1 - 0.3, 0.3), along(l1, 1.1), along(l1, broad - 1.1), along(l1 - 0.3, broad - 0.3), along(l1 - 1.1, broad), along(l0 + 1.1, broad), along(l0 + 0.3, broad - 0.3), along(l0, broad - 1.1), along(l0, 1.1), along(l0 + 0.3, 0.3)] });
  if (after) areas.push({ name: `Way to stair ${no}`, pave: FLOOR, edge: FACE, ring: [along(l1, 0), go(after.m, 5.6), go(after.m, 5.6 + broad), along(l1, broad)] }); if (before) areas.push({ name: `Way from stair ${no}`, pave: FLOOR, edge: FACE, ring: [go(before.m, 5.6), along(l0, 0), along(l0, broad), go(before.m, 5.6 + broad)] });
  { const w = i ? a : [a[0] + (a[0] - d[0]) / long * 16, a[1] + (a[1] - d[1]) / long * 16]; if (!i) drop.push({ ring: [go(w, -9), go(a, -9), go(a, 3), go(w, 3)], what: ['steps', 'paths'] }); drop.push({ ring: [go(w, 2.5), go(d, 2.5), go(d, 15), go(w, 15)], what: ['steps'] }, { ring: [go(w, 2.5), go(d, 2.5), go(d, 5.6 + broad), go(w, 5.6 + broad)], what: ['paths'] }); }
  areas.push({ name: `Sand before the wall ${no}`, pave: SAND, edge: SAND, ring: [a, r.A, B, C, r.D, d, go(d, -OUT), go(a, -OUT)], y: [...seam(a, ...north), ...(before ? [at(r.A, -2, north[0])] : []), at(m, -2, r.sand[1]), at(m, -OUT, r.beach[1]), ...(after ? [at(r.D, -2, south[0])] : []), ...seam(d, ...south)], melt: { line: [...(i ? [] : [r.A]), go(a, -OUT), go(d, -OUT), ...(i < RUNS.length - 1 ? [] : [r.D])], wide: 4 } });
  areas.push({ name: `Sea wall ${no}`, y: TOP, pave: CAP, edge: FACE, ring: [r.A, B, C, r.D] });
  if (after) steps.push({ line: [go(after.m, -3.9), after.m], foot: +(south[0] - 0.06).toFixed(2), head: WALK, wide: after.wide, stone: 'concrete' });
});
{ const n = BEND.length, P = BEND.map(q => [q[0], q[1]]), back = l => l.slice().reverse();
  const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const off = (i, d) => [+(P[i][0] + N[i][0] * d).toFixed(2), +(P[i][1] + N[i][1] * d).toFixed(2)], line = (d, from = 0, to = n - 1) => Array.from({ length: to - from + 1 }, (_, k) => off(from + k, d));
  const last = RUNS[SPLIT - 1], start = doorway(last.D, FIRST).m, next = RUNS[SPLIT], inner = [FIRST, ...line(WIDE, 1)], share = [mean(last.sand[2], BEND[0][2]), mean(last.beach[2], BEND[0][3])], bare = { ...CAP, size: 0 };
  areas.push({ name: 'Promenade at the ramp', y: WALK, pave: FLOOR, edge: FACE, ring: [start, ...inner, next.A, go(next.A, 6), ...back(line(WIDE + 6, 1)), go(start, 6)] });
  areas.push({ name: 'Bank behind the promenade at the ramp', edge: SAND, ring: [go(start, 6), ...line(WIDE + 6, 1), go(next.A, 6), go(next.A, 8), ...back(line(WIDE + 8, 1)), go(start, 8)], y: WALK, melt: { line: [go(start, 8), ...line(WIDE + 8, 1), go(next.A, 8)], wide: 2 } });
  drop.push({ ring: [go(start, 2.5), ...line(WIDE + 2.5, 1), go(next.A, 2.5), go(next.A, 15), ...back(line(WIDE + 15, 1)), go(start, 15)], what: ['steps'] });
  areas.push({ name: 'Planted strip at the ramp', pave: TUFTS, edge: SAND, ring: [...line(WIDE + 5.6, 1, n - 2), ...back(line(WIDE + 9.2, 1, n - 2))] });
  areas.push({ name: 'Sea wall at the ramp', y: TOP, pave: bare, edge: FACE, ring: [...inner, ...back(P)] });
  const O = OUTER.slice(0, 11), foot = mid(P[TOE], O[0]), wide = off(TOE, -5.2), hinge = [[...P[TOE], FOOT], [...foot, FOOT], [...O[0], FOOT]];
  areas.push({ name: 'Sand before the wall at the ramp', pave: SAND, edge: SAND, ring: [start, FIRST, ...P.slice(0, TOE + 1), wide, ...back(line(-5.2, 0, TOE - 1)), go(start, -OUT)], y: [...seam(start, ...share), ...[2, 4, 6, 8].flatMap(i => [[...off(i, -0.4), BEND[i][2]], [...off(i, -5.2), BEND[i][3]]]), hinge[0], [...mid(P[TOE], wide), 4.5], [...wide, 4.3]], melt: { line: [go(start, -OUT), ...line(-5.2, 0, TOE - 2)], wide: 3.5 } });
  areas.push({ name: 'Sand around the ramp', pave: SAND, edge: SAND, ring: [P[TOE], ...O, go(next.A, -OUT), [-8076.8, 3531.6], [-8079.5, 3522], [-8079.5, 3511], [-8078, 3501], [-8075.5, 3492], [-8070.5, 3486], off(TOE - 1, -5.2), wide],
    y: [...hinge, [...mid(P[TOE], wide), 4.5], [...wide, 4.3], [-8068, 3490.5, 4.35], [-8072.2, 3500, 4.55], [-8073.4, 3508, 4.6], [-8074.4, 3516, 4.7], [-8073.2, 3525, 4.8], ...seam(next.A, DIP, next.beach[0]).slice(1), [-8076.8, 3531.6, 5.9], [-8079.5, 3522, 6], [-8079.5, 3511, 6.1], [-8078, 3501, 6], [-8075.5, 3492, 5.5], [-8070.5, 3486, 4.9]], melt: { line: [go(next.A, -OUT), [-8076.8, 3531.6], [-8079.5, 3522], [-8079.5, 3511], [-8078, 3501], [-8075.5, 3492], [-8070.5, 3486], off(TOE - 1, -5.2)], wide: 5 } });
  areas.push({ name: 'Ramp to the beach', pave: { ...FLOOR, colour: '#857f76' }, edge: FACE, ring: [...P.slice(TOE), off(n - 1, WIDE), next.A, go(next.A, -WIDE), ...back(O).slice(1)], y: [[-8064.5, 3527, WALK], [-8069.5, 3527, 7.12], [-8066.5, 3520, 7.08], [-8071, 3520, 7.08], [-8066, 3514, 6.6], [-8071, 3514, 6.6], [-8065, 3506, 5.85], [-8069.5, 3506, 5.85], [-8063.4, 3499, 5.08], [-8069.6, 3500, 5.05], ...hinge] });
  walls.push({ line: O, top: O.map(([, z]) => z < 3500 ? 5.75 : z < 3510 ? 6.75 : TOP), thick: 0.5, pave: { ...FACE, colour: '#a0978a' } }); }
export default { areas, walls, steps, drop };
