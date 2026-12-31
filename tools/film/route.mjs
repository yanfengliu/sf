// The way of the showcase film (docs/work/showcase.md): one camera, its cast and its chapters. Whoever wants another way changes it here, not in the file it writes.
// node tools/film/route.mjs [out.json]     writes films/showcase.json, or out.json. Its light has to be measured again then: node tools/film.mjs showcase --meter
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { filmOf, pacer, curve, view } from '../../src/app/film/plan.js'; import { frameOf } from '../../src/app/film/cast.js'; import { trueBird } from './truebird.mjs'; import { sunAt } from '../../src/app/runtime.js'; import { LOOKS, MOMENTS, THROUGH, bow } from '../../src/world/assets/cars/through.js'; import { crowd, climbs } from './crowd.mjs'; import { gulls, pigeons } from './gulls.mjs';
const { sin, cos, exp, log, PI, hypot } = Math, D = PI / 180, add = (a, ...b) => a.map((v, i) => +(v + b.reduce((s, q) => s + q[i], 0)).toFixed(4)), mul = (a, k) => a.map(v => v * k), mix = (a, b, k) => a + (b - a) * k, soft = k => k * k * (3 - 2 * k);
const dir = (h, p = 0) => [sin(h * D) * cos(p * D), sin(p * D), -cos(h * D) * cos(p * D)]; // h: degrees from north to the east, p: upwards
const E0 = [1228.2361, 101.1647, -87.7071];               // the parrot's left eye while it sits on its branch by Coit Tower; it looks to 194 degrees, 3 up (measured in the page)
const F = [93.680, 62.587, -78.626], S = [93.692, 62.683, -78.687]; // middle of the lilac flower head and the petal the bee sits on
const W0 = [-281.41, 47.20, -70.45], W1 = [-293.13, 47.29, -62.91], U = [-0.8433, 0.0065, 0.5425]; // kitchen and living room window of house 77, and along that line
const T = [-5144.5, 214, -1358.2];                        // top of the south tower
const ROD = [-280.971, 47.06, -69.792], WALL = [.163, 0, .987]; // top of the perch, 22 cm before the wall beside the open kitchen window, and along that wall (to the south); the perch is parallel to it
const K = [-281.93, 47.08, -69.92];                       // the stream of coffee
const ROOST = [2021.424, 24.465, 621.912], TURNED = 292, SEEN = 263, E1 = [2021.378, 24.59, 621.892]; // the bark under its feet on the dead top of a poplar in Sue Bierman Park, which way the bird faces there, which way its left eye looks once it has turned its head to us, and where that eye is (good to a few centimetres until the tree stands)
const race = u => bow(THROUGH.race, u).map(v => +v.toFixed(4)); // the way through the car, past the driver's face, and how the lens turns on it, are measured with whoever sits there
const P = [], key = (t, o) => { const q = P.find(p => Math.abs(p.t - t) < 1e-6); if (q) Object.assign(q, o); else P.push({ t: +t.toFixed(3), ...o }); };
const at = (t, at, look, o = {}) => key(t, { at, look, ...o });                                  // a place and what is in the middle of the picture
const aims = new Map(), aim = (t, at, h, p, far, o = {}) => { key(t, { at, look: [0, 0, 0], ...o }); aims.set(+t.toFixed(3), [h, p, far]); }; // a place and a direction. What it looks at lies further away than the camera travels meanwhile, or it would fly past it and turn round
const mix3 = (a, b, k) => a.map((v, i) => +(v + (b[i] - v) * k).toFixed(4)), round = (t, c, d, h, e, o = {}, look = c) => key(t, { at: add(c, mul(dir(h, e), d)), look, ...o }); // d metres from c, seen from there towards h and e degrees up

const down = (el, day) => { let a = 17, b = 23; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (Math.asin(sunAt(m, day).y) * 180 / Math.PI > el) a = m; else b = m; } return +a.toFixed(4); }; // the hour of the evening when the sun stands that many degrees high

// 1 the eye: straight before it, then round to the front of the bird, the sunrise behind it. The first second and a half the lens is tied to the eye itself, for the twig sways and the bird breathes
// f: a lens of about 5 mm across. A wider one is sharp for less than a millimetre from so near, a narrower one shows the city behind as sharp as the bird
[[0, .055, .011, 36], [1.0, .061, .014, 31], [1.4, .10, .03, 22]].forEach(([t, d, fill, f], i) => key(t, { at: [0, 0, -d], look: [0, 0, 0], on: 'hero.eye-left', fill, f, ...(i ? {} : { speed: .4, hour: 5.9 }) }));
round(1.75, E0, .19, 196, 4, { fill: .085, f: 13 }, add(E0, [0, -.006, 0]));
round(2.1, E0, .36, 199, 5, { fill: .24, f: 8 }, add(E0, [.006, -.025, 0]));
round(2.5, E0, .66, 209, 5, { fill: .55, f: 5.6, hour: 5.94 }, add(E0, [.02, -.06, 0]));
round(2.95, E0, .99, 221, -1, { fill: 1.0, f: 4 }, add(E0, [.03, -.09, 0]));
// it lets go at LEAP. Time nearly stands still: the lens goes round the bird, which hangs in the air on open wings, from the sunrise over the bay by way of the islands to the city in its first light; then time runs again and it is off. hero(t): the way it is asked to fly, bird(t): where the middle of its body really is, after its own pilot
const LEAP = 3.3, PACE = .6, SPEED = [[0, .4], [2.5, .4], [3.0, .3], [3.4, .17], [4.9, .17], [5.3, .3], [5.7, .6], [6.1, 1.2], [6.5, 2], [6.9, 3]];
for (const [t, speed] of SPEED) key(t, { speed });
const slow = filmOf({ camera: SPEED.map(([t, speed]) => ({ t, at: [t, 2, 0], look: [t, 2, -9], speed })), shots: [{ length: 7.4 }] }), own = pacer(slow, PACE), dip = curve([0, 1.4, 3, 4.6, 7, 10, 14, 20], [0, -.16, -.32, -.26, .2, 1.1, 2.6, 5.2], true), hero = t => { const u = Math.max(0, own(t) - own(LEAP)), d = u < 1.05 ? 2.6 * u + 4.5 * u * u : 7.69 + 12.05 * (u - 1.05); return add([1228.249, 101.147, -87.733], mul(dir(262), d), [0, dip(d), 0]); };
const OFF = Array.from({ length: 24 }, (_, i) => LEAP + i * .15).map(t => ({ t: +t.toFixed(3), at: hero(t) })), LEAVE = { t: LEAP, branch: 'perch', s: 1.5, ahead: dir(257) }, bird = (f => t => f(t).at)(trueBird(slow, { kind: 'parrot', seed: 3, pace: PACE, leave: LEAVE, path: OFF }, null));
// how the lens stands to the bird: metres from it, seen from there to which side and how high, focal length, and where the bird is in the picture (metres to the right of the middle and above it)
const ORBIT = [[3.3, 1.02, 230, -1, 31, 0, 0], [3.7, .96, 227, -2, 28, 0, .03], [4.1, .88, 210, 0, 26, 0, .05], [4.5, .82, 183, 4, 25, 0, .06], [4.9, .80, 156, 7, 24, 0, .07], [5.3, .84, 131, 9, 23, 0, .08], [5.7, 1.0, 111, 9, 21.5, 0, .09], [6.1, 1.35, 97, 8, 20.5, 0, .07], [6.5, 1.85, 87, 6, 20, 0, 0]], orbit = [1, 2, 3, 4, 5, 6].map(k => curve(ORBIT.map(q => q[0]), ORBIT.map(q => q[k]), true)), calmly = t => mul([-.12, -.08, -.04, 0, .04, .08, .12].map(e => bird(t + e)).reduce((a, b) => a.map((v, i) => v + b[i])), 1 / 7);
for (let i = 0; i <= 31; i++) { const t = 3.3 + i * .1, [d, h, e, lens, x, y] = orbit.map(f => f(t)), B = calmly(t), n = Math.round(i); at(t, add(B, mul(dir(h, e), d)), add(B, [0, -y, 0]), { lens: +lens.toFixed(2), ...(n === 0 ? { f: 4, hour: 6.0 } : n === 6 ? { hour: 6.05 } : n === 18 ? { f: 5.6, hour: 6.1 } : n === 28 ? { f: 8, hour: 6.14 } : {}) }); }
{ const C = add(calmly(6.5), mul(dir(87, 6), 1.85)), d = calmly(6.5).map((v, i) => v - C[i]); aim(6.5, C, Math.atan2(d[0], -d[2]) / D, Math.asin(d[1] / hypot(...d)) / D, 12, { shutter: 150 }); }
// 2 the race
aim(6.9, [1212.5, 107, -91], -86, 1, 40, { lens: 20, speed: 3, f: 0, shutter: 120 });
aim(7.3, [1194, 114.5, -92], -94, -6, 90, { speed: 5, shutter: 100 });
aim(7.7, [1158, 113, -85], -106, -13, 160, { lens: 20 });
aim(8.1, [1102, 93, -54], -117, -16, 190);
aim(8.5, [1034, 66, -6], -116, -11, 170);
aim(8.9, [962, 48.5, 42], -99, -2, 150);
aim(9.3, [899, 46.5, 66], -70, 4, 130, { hour: 6.45, speed: 3 });
aim(9.7, [855, 54.5, 44], -44, 6, 120, { speed: 2 });
aim(10.1, [829, 61.5, 10], -32, 3, 130, { speed: 2 });
aim(10.35, [816.5, 65, -12], -35, -1, 150);
aim(10.75, [789, 67.5, -56], -52, -6, 190, { speed: 5 });
aim(11.25, [716, 60, -122], -78, -7, 230);
aim(11.75, [612, 48, -150], -94, -5, 260, { hour: 7.1 });
aim(12.25, [490, 41, -141], -100, 0, 260);
aim(12.75, [362, 41, -116.5], -100, 3, 200, { speed: 4 });
at(13.2, [258, 45.5, -100], add(F, [-6, 1, 0]), { lens: 20, speed: 2, lean: 1 });
// 3 the crooked block: low over the beds, past the bonnet of a car, round the flower until the sun shines through it and the car rolls by behind the bee
at(13.5, [190, 52.3, -88.6], add(F, [-3, 1, 1]), { shutter: 80, speed: 2 });
at(13.76, [150, 55.7, -80.5], add(F, [-1, .6, .5]), { hour: 7.35 });
at(13.98, [125, 55.4, -76.4], add(F, [0, .2, 0]), { speed: 1, lean: .6, shutter: 60, f: 0 });
at(14.2, [110.5, 59.4, -76.7], F, { lens: 21 });
at(14.41, [102, 61.8, -77.7], F, { speed: .6, lens: 22, shutter: 90 });
[[14.6, 3.9, 88, 6, 24, null, 4], [14.83, 2.2, 71, 12, null, 2.6, 4], [15.06, 1.35, 49, 17, null, 1.4, 4], [15.29, .9, 25, 19, null, .80, 4], [15.52, .6, 1, 19, null, .45, 4.5], [15.75, .4, -23, 18, null, .24, 5.6], [15.97, .28, -42, 17, null, .135, 7], [16.2, .215, -55, 16, null, .078, 9]].forEach(([t, d, h, e, lens, fill, f], i) => round(t, mix3(F, S, i / 8), d, h, e, { ...(lens ? { lens } : { fill }), f, ...[{ speed: .4, hour: 7.4, lean: 0 }, {}, { speed: .4 }, {}, { speed: .35 }, {}, { speed: .22 }, {}][i] }));
round(16.5, S, .185, -61, 15.5, { fill: .055, f: 11, speed: .1 });
round(16.85, S, .175, -61.5, 15, { fill: .048, f: 12, speed: .09 });
// after the bee: over the flower, down to the driver's window, before the driver's face, past the child behind, out at the other side
aim(17.12, [93.62, 62.86, -78.73], 121, -13, .8, { lens: 62, f: 6, speed: .26 });
aim(17.37, [93.95, 62.82, -78.52], 121, -14, 2, { lens: 38, f: 4, speed: .36 });
aim(17.62, [94.45, 62.16, -78.12], 121, -7, 2, { lens: 29, speed: .36 });
const inside = curve([-.15, 0, .2, .45, .7, 1], [17.86, 18.05, 18.36, 19.0, 19.62, 20.02], false, true); // slower while it is among people
LOOKS.race.forEach(([u, h, p, mm, sharp], i) => { const a = race(u); at(+inside(u).toFixed(3), a, add(a, mul(dir(h, p), sharp)), { on: 'car', lens: mm, f: u < .1 ? 5.6 : u < .8 ? 11 : 8, speed: i ? .25 : .3, ...(i ? {} : { shutter: 150 }) }); });
at(20.3, [2.8, 1.5, .1], add([2.8, 1.5, .1], mul(dir(93, -5), 6)), { on: 'car', lens: 22, speed: .28, f: 8, shutter: 120 });
// up like a loop and backwards over the roof of the car: the whole crooked block comes into the picture, then the hill with the tower, the bay
aim(20.6, [99.9, 62.9, -76.4], 108, -12, 12, { speed: .35, f: 0 });
aim(20.9, [98.4, 65.0, -75.9], 100, -20, 20, { speed: .6 });
aim(21.2, [92.8, 67.4, -74.6], 93, -24, 30, { speed: 1 });
aim(21.5, [81, 71.3, -72.3], 87, -21, 60);
aim(21.8, [60, 78.1, -66.9], 84, -16, 160);
aim(22.1, [35, 84.9, -61.7], 83, -11, 360);
aim(22.4, [12, 88.1, -57.7], 83, -8, 520, { lens: 23, hour: 7.53 });
aim(22.65, [.5, 88.5, -55.2], 85, -7, 560, { speed: .6 });
// 4 the cable car, backwards, with the bird behind
at(22.92, [3.1, 2.1, -1.83], [60, -5, 6], { on: 'cab', lens: 23, speed: .3, shutter: 180 });
[[23.06, .10], [23.2, .22], [23.45, .36], [23.9, .50], [24.42, .64], [24.92, .78], [25.35, .92]].forEach(([t, u], i) => { const L = [[40, -2, 4], [14, .7, 1.4], [6, 1.45, -.2], [2.6, 1.75, -1.4], [1.1, 2.0, -1.72], [.3, 2.12, -1.7], [.05, 2.1, -1.75]][i]; at(t, bow(THROUGH.west, u), L, { on: 'cab', lens: 22, speed: [.27, .25, .25, .25, .25, .25, .28][i], ...(i ? {} : { f: 5.6 }) }); });
at(25.75, [-3.4, 2.2, -3.5], [.1, 1.75, -1.6], { on: 'cab', lens: 21, speed: .4, f: 8, shutter: 150 });
// round to the north: the car goes down towards Alcatraz, then up over the roofs, the Golden Gate comes by
aim(26.0, [-11.2, 89.2, -57.6], 85, -9, 9, { lens: 20, speed: .6, f: 0 });
aim(26.3, [-12, 90.3, -55.2], 63, -8, 16, { speed: .8 });
aim(26.65, [-13.2, 92.6, -51], 38, -7, 40, { speed: 1, shutter: 120 });
aim(27.05, [-15, 95.6, -47.5], 9, -5, 120, { speed: 1.5 });
aim(27.36, [-21.5, 99.2, -46], -18, -4, 200, { lens: 21, speed: 3, hour: 7.6 });
aim(27.67, [-40, 101.6, -47], -46, -4, 240, { speed: 5, lens: 20 });
aim(27.94, [-72, 101.6, -50.5], -70, -6, 240, { speed: 6 });
// 5 the flat
at(28.2, [-116, 98, -56.5], W0, { lens: 22, speed: 6 });
at(28.46, [-165, 92, -65], W0, { speed: 3.8 });
at(28.72, [-208, 81, -75], [-277, 49, -77], { lens: 24, speed: 2, shutter: 150 });
at(29.02, [-240, 66, -83], [-274.5, 50.2, -78.4], { speed: 1.3, hour: 9.05 });
// down into the back yard and through the washing, between a striped cloth and a white sheet: measured in the city for a lens of 24 mm by whoever hung it, 43 cm to the nearest cloth. The bird is through two metres ahead of us
at(29.343, [-258.5, 58.4, -83], [-273.5, 50.4, -78.2], { speed: .9, hour: 9.3 });
at(29.466, [-264.84, 56.86, -81.55], [-273.9, 50.5, -78.15], { f: 0 });
at(29.557, [-268.21, 55.43, -80.39], [-274.6, 50.4, -78.05], { speed: .75 }); // over the edge of the roof: the whole line in the sun
at(29.69, [-271.11, 52.61, -79.26], [-275.6, 49.9, -77.4]);
at(29.79, [-273.44, 50.84, -78.79], [-277.6, 49, -75.6], { speed: .55, shutter: 180, hour: 9.3 });
at(29.95, [-274.65, 50.09, -78.09], [-281, 47.5, -70.6], { speed: .45, f: 5.6 }); // in the gap
at(30.146, [-276.14, 49.29, -75.94], [-281.25, 47.2, -70.15], { speed: .4, hour: 8.42 }); // the sun goes back a little here, unseen: in the kitchen it reaches the stream of coffee only before twenty to nine
at(30.33, [-277.46, 48.71, -73.31], [-281.3, 47.2, -70.0], { speed: .3 });
at(30.51, [-279.56, 47.9, -71.64], [-281.4, 47.22, -69.95], { lens: 24, speed: .15, f: 4 });
at(30.8, W0, add(K, [0, .08, .06]), { lens: 24, speed: .06 });
// round the stream on its north side until the sun comes towards us
[[31.2, [-281.80, 47.22, -70.30], .36], [31.6, [-282.05, 47.21, -70.30], .27], [32.0, [-282.25, 47.18, -70.17], .22], [32.4, [-282.33, 47.16, -70.05], .22], [32.75, [-282.38, 47.16, -69.97], .27]].forEach(([t, p, fill], i) => at(t, p, K, { fill, speed: .05, ...(i ? {} : { f: 5.6 }) }));
// past whoever pours, with a whip over the wall to whoever eats and looks up at us, and on to the hall
const EATER = [-283.35, 47.17, -67.8];
aim(32.96, add(add(W0, mul(U, 1.3)), [0, .08, 0]), 115, 9, .95, { lens: 26, speed: .06, f: 8 }); // up to her face, which turns after the parrot
aim(33.2, add(W0, mul(U, 1.66)), 172, -2, 1.8, { shutter: 180 });
at(33.42, add(W0, mul(U, 2.15)), add(EATER, [-.12, -.03, 0]), { lens: 28, speed: .06, f: 5.6 });
aim(33.6, add(W0, mul(U, 2.65)), 183, -3, 1.4, { lens: 27 });
aim(33.8, add(W0, mul(U, 3.55)), 203, -3, 3, { lens: 24, f: 8 });
aim(34.0, add(W0, mul(U, 4.9)), 228, -2, 4.5);
at(34.2, add(W0, mul(U, 6.3)), add(add(W0, mul(U, 12.5)), [0, -.95, 0]), { speed: .08, shutter: 180, f: 8 });
// down to the cat on the back of the blue chair, chin on its paw (CAT: between its eyes), until 40 cm before its face, over it and out by the window
const CAT = [-290.611, 46.775, -64.704], low = (u, y) => { const p = add(W0, mul(U, u)); return [p[0], y, p[2]]; };
at(34.55, low(8.1, 47.2), add(CAT, [-.6, -.37, .42]), { speed: .08, lens: 25 });
at(34.9, low(9.5, 47.0), add(CAT, [-.01, .015, -.045]), { speed: .1, lens: 29, f: 4 });
at(35.22, [-290.02, 46.90, -64.865], CAT, { speed: .28, lens: 37 });
at(35.5, [-290.215, 46.87, -64.80], add(CAT, [-.01, -.003, 0]), { speed: .32, lens: 37, f: 5.6 }); // it slides out of the picture below while we go over it
at(35.72, low(10.78, 47.06), add(low(10.78, 47.06), mul(dir(-106, -20), .7)), { speed: .32, lens: 33 });
aim(35.88, low(11.12, 47.2), -108.5, -10, 2, { speed: .3, lens: 29 });
aim(36.12, low(11.95, 47.27), -110, 0, 6, { speed: .2, lens: 25, f: 8 });
aim(36.45, low(13.2, 47.29), -103, 1, 12, { lens: 24, speed: .2 });   // out by the window, turning towards the bridge: to the left stands the neighbours' blank wall
aim(36.75, [-294.2, 47.36, -62.62], -88, 5, 30, { speed: .5, f: 8 });
// 6 a day on one tower
aim(36.93, [-295.25, 48.25, -62.5], -83, 7, 45); // 80 cm beside the corner of the neighbours' house, which stands in the straight line
aim(37.1, [-296.5, 50.3, -62.2], -80, 9, 60, { lens: 22, speed: 1, hour: 8.55 });
aim(37.5, [-299, 71, -61.4], -77, 6, 200, { focus: 'look' });
// a gull hangs on the wind over the hill. Coming up from below the lens slows down beside it, time with it, and it looks round at us; then the lens lets go of it and reaches out for the bridge
aim(38.05, [-300.2, 103.4, -60], -75.6, 2.5, 900, { lens: 25, speed: .45, focus: 1.8, f: 4 });
aim(38.8, [-300.5, 107.6, -59.8], -75.3, 1, 900, { lens: 27, speed: .25, hour: 8.7, focus: 1.7, f: 4 });
// While the lens reaches out for the tower the day begins to run: shadows sweep over the Marina, the fog flows, the light goes from the face of the tower round to its side and behind it. By the time it fills the picture it stands against a low sun
at(39.45, [-302, 153, -60], [-5144.5, 135, -1358.2], { lens: 58, f: 0, focus: 'look', speed: 11, hour: 10.5 });
at(40.2, [-302, 180, -60], T, { speed: 14, hour: 14.1 });
at(41.0, [-302, 191, -60], T, { fill: 120, hour: 16.9, sun: 179 });
at(41.7, [-302, 194, -60], T, { fill: 112, hour: down(11, 146), sun: 146 });
// The sun runs through the day and goes down exactly behind the tower, as it does on 22 April and 20 August: half a degree wide, it fills most of this picture. It runs slower the lower it stands, and is itself again before the lens sees the city
at(42.2, [-302, 194.4, -60], T, { fill: 112, speed: 14, hour: down(6.4, 126), sun: 126 });  // the fog runs with the day
at(42.9, [-302, 194.9, -60], T, { fill: 112, speed: 10, hour: down(3.3, 115), sun: 115 });
at(43.3, [-302, 195.2, -60], T, { fill: 112, speed: 2, sun: 112, hour: down(2.1, 112) });
at(43.75, [-302, 195.6, -60], T, { fill: 112, speed: .5, hour: down(.66, 112) });
at(44.35, [-302, 196, -60], T, { fill: 112, hour: down(.3, 112) });
at(44.8, [-302, 196, -60], T, { fill: 114, speed: 1, hour: down(.06, 112) });
at(45.3, [-258, 195, -33], T, { fill: 170, sun: 112, hour: down(-.7, 112) });
at(45.8, [-80, 188, 77], [-5144.5, 205, -1358.2], { lens: 220, sun: 135, hour: down(-2.6, 135) });
at(46.3, [215, 173, 262], [-5144.5, 185, -1358.2], { lens: 90, sun: 172, hour: down(-4.8, 172) });
at(46.8, [560, 146, 480], [-4600, 130, -1180], { lens: 42, sun: 190, hour: down(-6, 190), speed: 1 } /* the sky is then a thirtieth as bright as at three degrees: lamps and windows of the whole city stand against the last glow */);
aim(47.3, [880, 111, 681], -72, -2, 2600, { lens: 27 });
// 7 lanterns: backwards over a roof, down along the windows, out into the street
aim(47.8, [1072, 76, 795], -76, -5, 700, { lens: 24, speed: .8, hour: 21.13, shutter: 150 });
aim(48.2, [1139, 57.5, 836.5], -83, -7, 150, { speed: .5, f: 5.6 });
aim(48.55, [1163.5, 48.2, 844.8], -90, -11, 60, { speed: .35, shutter: 180 });
aim(48.85, [1173.2, 43.7, 847.4], -96, -17, 24, { lens: 24, speed: .3 });   // over the low part of the parapet (42.2), the stepped gable stands to the left
// Three windows, three evenings. The lens stops a metre before each pane, so that the room fills the picture, and drops past the bricks in between
const pane = (z, y, off, along = 0) => { const x = 1173.6 + (z - 850.9) * .165; return [x + .987 * off + .163 * along, y, z - .163 * off + .987 * along]; }; // off: metres before the wall; along: metres to the south
aim(49.12, [1175.5, 41.9, 849.6], -100, -34, 5);
at(49.42, pane(850.9, 38.62, 1.15, .12), [1171.35, 37.95, 850.85], { speed: .3, lens: 23 });
at(49.78, pane(850.9, 38.34, 1.0, .02), [1171.3, 38.0, 850.8], { speed: .22, lens: 25 });       // above: homework
at(50.02, pane(851.9, 36.55, 1.2), [1171.6, 36.0, 852.2], { speed: .3 });
at(50.26, pane(852.6, 34.82, 1.1, -.3), [1171.95, 34.35, 853.0], { speed: .22, lens: 25 });
at(50.62, pane(852.6, 34.6, .92, -.16), [1171.95, 34.42, 853.05], { speed: .22, lens: 26 });     // in the middle: cards and tea
at(50.86, pane(852.6, 32.7, 1.2, -.1), [1172.3, 32.1, 852.7], { speed: .3 });
at(51.1, pane(852.6, 30.94, 1.05, -.12), [1172.85, 30.72, 852.55], { speed: .24, lens: 25 });    // below: laundry, and asleep behind it
aim(51.32, pane(852.3, 30.86, 1.15, -.1), -90, -3, 3, { speed: .28, lens: 24 });
aim(51.56, [1176.5, 30.6, 848.9], -72, -5, 20, { lens: 23, speed: .35 });
aim(51.8, [1177.5, 29.6, 841.5], -45, -3, 30, { lens: 23, speed: .4 });
aim(52.05, [1175.6, 28.9, 830], -20, 1, 40, { lens: 22, speed: .5, shutter: 90 });
aim(52.34, [1173.1, 28.9, 817], 5, 2, 50, { f: 0 });
aim(52.6, [1172.4, 29.3, 805], 29, 3, 70, { lens: 21, speed: 1, hour: 21.16 });
aim(52.85, [1174, 30.2, 797], 50, 4, 90, { speed: 1.5 });
aim(53.1, [1181, 32, 792.3], 66, 7, 120, { speed: 2, shutter: 120 });
// 8 home: up like a thrown ball, slowest at the top beside the lit offices of the Pyramid with the whole bay behind them, and down between the towers of Clay Street to the poplars where the parrots sleep
aim(53.4, [1207, 37.5, 787.5], 73, 13, 160, { lens: 20, speed: 3 });
aim(53.7, [1265, 61, 775], 76, 12, 220, { shutter: 100 });
aim(54.0, [1335, 93, 757], 77, 8, 260);
aim(54.3, [1400, 119, 738], 78, 3, 280);
aim(54.6, [1446, 132, 725], 79, -2, 300, { speed: 2 });
aim(54.9, [1484, 135, 717.5], 80, -6, 320);
aim(55.15, [1522, 131, 713.5], 81, -10, 320, { speed: 3 });
aim(55.4, [1590, 113, 709], 82, -13, 320);
aim(55.65, [1680, 84, 703], 81, -11, 320);
aim(55.9, [1772, 52, 692], 80, -6, 300);
aim(56.15, [1858, 28, 678.5], 80, -1, 280);
aim(56.4, [1921, 18, 662], 82, 3, 280, { lens: 22, speed: 2, hour: 21.21, shutter: 120 });
aim(56.65, [1956, 17.6, 642.5], 82, 4, 260, { speed: 1.2 });
aim(56.95, [1986, 22.6, 624.5], 84, 3, 40, { lens: 26, speed: 1.1, f: 4, shutter: 180 });
round(57.3, E1, 7.4, SEEN + 2, 5, { lens: 30, speed: 1 }, add(E1, [2, .2, .1]));
round(57.6, E1, 4.4, SEEN + 2, 5, { fill: 3.5, speed: .6, hour: 21.26 }, add(E1, [.3, .1, .1]));
round(57.9, E1, 2.9, SEEN + 1, 5, { fill: 2.1, speed: .25 }, add(E1, [.05, .02, .02]));
round(58.3, E1, 1.6, SEEN + 1, 5, { fill: 1.1, speed: .22 }, add(E1, [.02, -.05, 0]));
round(58.7, E1, .74, SEEN, 4, { fill: .45, speed: .25 }, add(E1, [0, -.03, 0]));
// the last second the lens is tied to the eye itself
[[59.1, .31, .16, 9], [59.5, .125, .042, 18], [60, .058, .0115, 36]].forEach(([t, d, fill, f]) => key(t, { at: [0, 0, -d], look: [0, 0, 0], on: 'home.eye-left', fill, f, ...(t === 59.5 ? { speed: .25 } : {}), ...(t === 60 ? { hour: 21.26 } : {}) }));
for (const [t, hold, lift] of [[0, 0, 0], [16.9, 0, 0], [17.8, .5, .25], [20.0, .5, .25], [20.6, .1, .1], [22.9, .1, .1], [23.3, .45, .3], [25.4, .45, .3], [26.0, .1, .1], [29.95, .1, .1], [30.7, .5, .15], [33.7, .5, .15], [34.1, .45, .12], [34.9, .45, .12], [35.35, .4, .05], [36.1, .4, .05], [37.0, .15, .1], [47.8, .1, .1], [48.9, .45, .15], [51.6, .45, .15], [53.4, .2, .2], [56.9, .2, .2], [57.5, .25, .35], [59.5, .25, .35], [59.9, 0, 0]]) key(t, { hold, lift }); // the street behind the windows of a room, lit rooms behind windows at dusk
for (const [t, ev] of [[0, 0], [6.9, 0], [7.7, -.2], [10.6, -.2], [11.5, -.3], [13.7, -.3], [14.8, -.5], [17, -.5], [17.8, 0], [19.9, 0], [20.7, -.15], [23.5, -.15], [24.3, 0], [27.4, 0], [28.2, -.6], [29.5, -.7], [29.95, 0], [33.6, 0], [34, .35], [34.7, .4], [35.2, .2], [35.4, .2], [35.95, .5], [36.1, .45], [36.45, -.6], [36.7, -.95], [37.3, -.9], [37.8, -.35], [38.8, -.2], [39.4, 0], [43.1, 0], [43.7, -.8], [45.4, -.8], [46.3, 0]]) key(t, { ev }); // sunlit fronts, a pale flower and white roofs at noon fill the picture: darker, or they turn to milk and show nothing. Later the sun stands in the picture: darker, or its sky burns out to plain yellow
for (const [t, crisp] of [[18.9, 0], [19.07, 1], [19.71, 1], [19.85, 0], /* on the way out of the car, where it is no longer near enough for the finest shade by itself */ [29.25, 0], [29.476, 1], [30.51, 1], [30.7, 0]]) key(t, { crisp }); // between the sheets on the line: the shade of single leaves and pegs
for (const [t, air] of [[42.2, -16.5], [42.9, -15.2], [43.3, -12.2], [43.75, -6.7], [44.35, .93], [44.8, 6.6], [45.3, 15], [45.8, 31], [46.3, 55], [46.8, 72], [47.3, 75]]) key(t, { air }); // while hours pass in seconds the clouds and the fog drift: 14 seconds of wind in a second round the sunset, at most 45 at nightfall
key(0, { focus: 'look' }); /* sharp is what the lens looks at, but for the gull beside it */ key(6.5, { lean: 0 }); key(7.3, { lean: 1 }); key(20.3, { lean: 0 });  key(26.65, { lean: 0 }); key(27.75, { lean: .8 }); key(29.25, { lean: .8 }); key(29.95, { lean: .35 }); key(30.4, { lean: 0 }); key(51.25, { lean: 0 }); key(52.3, { lean: .8 }); key(56.8, { lean: 0 });
P.sort((a, b) => a.t - b.t);
// Where the minute goes: seconds as written above -> seconds of the film
const TIME = [[0, 0], [6.5, 6.5], [13.2, 12.8], [20.4, 20.1], [28.9, 28.43], [29.8, 29.63] /* the washing */, [30.6, 30.85], [33.7, 33.72], [34.9, 34.72], [35.6, 35.66] /* the cat's face */, [36.6, 36.38], [39.4, 38.62], [41, 40.0], [44.7, 43.5], [48.2, 46.85], [49.3, 47.95], [50.95, 50.6], [53.4, 53.1], [60, 60]], clock = t => { let i = 0; while (i < TIME.length - 2 && t > TIME[i + 1][0]) i++; const [a, A] = TIME[i], [b, B] = TIME[i + 1]; return +(A + (t - a) / (b - a) * (B - A)).toFixed(3); };
for (const [i, q] of P.entries()) { const A = aims.get(q.t); if (!A) continue; const near = [P[i - 1], P[i + 1]].filter(n => n?.at && !n.on).map(n => hypot(...n.at.map((c, k) => c - q.at[k]))); q.look = add(q.at, mul(dir(A[0], A[1]), Math.max(A[2], ...near.map(d => 3 * d)))); }
// Nearer than a metre the lens goes along with the flower, which nods in the wind
const CLOSE = P.filter(q => q.t > 15.2 && q.t < 17.2), CLEAR = P.filter(q => q.t > 14.5 && q.t < 17.7).map(q => q.at); for (const q of CLOSE) if (q.at) Object.assign(q, { on: 'flower', at: add(q.at, mul(F, -1)), look: add(q.look, mul(F, -1)) });
for (const q of P) q.t = clock(q.t);
// the parrot: it leads the race and vanishes in the crown of a tree beside the crooked block, comes out of it after us, up the hill and through the cable car, leads over the roofs to the kitchen window and lands beside it. Points before the lens: metres to its right, above it, ahead of it
const lead = L => L.map(([t, x, y, z]) => ({ t: clock(t), on: 'camera', at: [x, y, -z] })), spots = L => L.map(([t, ...p]) => ({ t: clock(t), at: p })), aboard = L => L.map(([t, ...p]) => ({ t: clock(t), on: 'cab', at: p }));
const whole = filmOf({ camera: P, shots: [{ length: 60 }] }), alone = pacer(whole, 1), TOUCH = clock(30.476), before = (t, x, y, z) => { const q = whole.at(t), v = view(whole, q, t - q.start, () => null); return { t, at: frameOf({ at: v.at, ahead: v.look.map((c, i) => c - v.at[i]) })([x, y, -z]) }; }, // the place z metres ahead of the lens of second t, x to its right and y above it, for whoever flies on from there without us
  homing = [[29.476, -268.3, 55.3, -80.32], [29.598, -271.15, 52.45, -79.22], [29.701, -273.45, 50.7, -78.76], [29.759, -274.68, 49.98, -78.07], [29.849, -276.25, 49.05, -75.85], [29.946, -277.55, 48, -73.85], [30.045, -278.55, 47.2, -72.15], [30.147, -279.45, 46.75, -70.85], [30.248, -280.2, 46.68, -70.02], [30.329, -280.7, 46.86, -69.83]].map(([t, ...at]) => ({ t: clock(t), at })).concat({ t: TOUCH, at: ROD }); // over the edge, through the gap at 29.76, braking evenly, in a swoop up to the perch from below
const birds = {
  hero: { kind: 'parrot', seed: 3, pace: PACE, to: clock(14.42), mirror: .9, calm: [[0, 1], [1.8, 1], [2.6, 0]], pose: { lid: [[0, 1], [.15, 1], [.6, 0]], pupil: [[0, .95], [.45, .95], [1.1, .4], [2, .5]], turn: [[7.8, 0], [8.1, 1.15], [8.5, 1.15], [8.8, 0], [10.8, 0], [11.1, 1.2], [11.5, 1.2], [11.8, 0]].map(([t, k]) => [clock(t), k]), nod: [[7.8, 0], [8.1, -.1], [8.5, -.1], [8.8, 0], [10.8, 0], [11.1, -.14], [11.5, -.14], [11.8, 0]].map(([t, k]) => [clock(t), k]) /* twice in the race it looks round at us */ }, leave: LEAVE, // a lid opens, the pupil tightens
   
    path: [...OFF.filter(p => p.t < 6.4).map(p => ({ ...p, at: add(p.at, [0, p.t > 3.6 && p.t < 5.2 ? .02 * Math.sin(Math.PI * (p.t - 3.6) / 1.6) : 0, 0]) })) /* a hand's breadth over the one that sleeps on */, ...lead([[6.5, 0, 0, 1.85], [6.7, .02, .07, 1.9]]), ...lead([[6.9, .03, .16, 1.98], [7.3, .3, .2, 1.5], [7.8, .58, .17, 1.15], [8.3, .64, .15, 1.04], [8.8, .62, .14, 1.02], [9.2, .6, .1, 1.04], [9.7, .62, .1, 1.02], [10.2, .6, .13, 1.05], [10.7, .64, .18, 1.02], [11.3, .66, .2, 1.0], [11.9, .6, .22, 1.12], [12.5, .3, .33, 1.75], [12.9, .16, .60, 2.9], [13.2, .3, .9, 4.4], [13.4, .5, 1.1, 6.2], [13.6, .8, 1.2, 9]]), ...spots([[13.8, 132, 59.6, -80.8], [13.99, 110, 64.2, -83.2], [14.17, 103.2, 67.6, -86.4], [14.35, 101, 68.9, -88.2], [14.42, 100.6, 69.2, -88.7]])] },
  chase: { kind: 'parrot', seed: 3, pace: 1, free: [[29.221, 0], [29.476, 1], [30.527, 1], [30.87, 0]].map(([t, k]) => [clock(t), k]), pose: { tuck: [[29.527, 0], [29.68, 1], [29.832, 1], [29.978, 0]].map(([t, k]) => [clock(t), k]) }, from: clock(20.2), to: clock(32.4), land: { t: TOUCH, at: ROD, ahead: [-.987, 0, .163], along: WALL, perch: .011 },
    path: [...spots([[20.2, 101.2, 69.0, -88.2], [20.5, 103.9, 68.1, -84.2], [20.8, 103.6, 66.4, -80.2]]), ...lead([[21.1, -2.3, .7, 4.9], [21.35, -1.4, .38, 4.5], [21.65, -.6, .16, 4.2], [22.0, .05, .1, 3.9], [22.35, .35, .14, 3.7], [22.6, .42, .17, 3.6]]), ...aboard([[23.06, 5.75, 2.3, -1.72], [23.45, 4.3, 2.2, -1.78], [23.9, 2.85, 2.08, -1.88], [24.42, 1.2, 2.04, -2.2], [24.8, -.05, 2.08, -2.5], [25.05, -.86, 2.22, -2.66], [25.3, -1.85, 2.46, -2.72], [25.6, -3.5, 2.8, -2.6]]), ...spots([[26.2, -16.5, 91.4, -59.5]]), ...[[26.28, -22.5, 95, -57.5], [26.6, -25.5, 97.2, -55.8], [26.8, -27.2, 98.7, -54.1], [26.95, -29.6, 100, -52.1], [27.08, -33.7, 101.2, -50.2]].map(([t, ...at]) => ({ t, at })), ...[[27.2, -.7, .25, 4.2], [27.35, -.25, .14, 4], [27.5, -.1, .1, 4.1], [27.65, 0, .1, 4.2], [27.8, .05, .08, 4.2], [27.95, .1, .05, 4.2], [28.1, .1, .02, 4.2], [28.25, .1, 0, 4.2], [28.42, .05, -.05, 4.1], [28.57, 0, -.1, 4], [28.71, 0, -.12, 3.9], [28.85, .05, -.1, 3.8]].map(p => before(...p)), ...homing] },
};
// B it comes in after us by the kitchen window, close behind the lens, which turns round after it: past whoever eats, ahead of us through the hall, over the sleeping cat and out by the other window, where we meet it again. In the time of the film and not in ours, or it would hang in the air
birds.guest = { kind: 'parrot', seed: 3, pace: 1, free: [[0, 1], [60, 1]], from: clock(32.42), to: clock(38.2), pose: { narrow: [[32.55, 0], [32.7, 1], [33.05, 1], [33.2, 0], [33.62, 0], [33.75, 1], [34.05, 1], [34.2, 0], [34.7, 0], [34.88, 1], [35.16, 1], [35.35, 0]].map(([t, k]) => [clock(t), k]) } /* half shut wings at the windows and the door */, path: [...spots([[32.42, -278.9, 47.45, -71.3], [32.6, -280.1, 47.25, -70.85], [32.73, -281.01, 47.16, -70.52], [32.785, -281.4, 47.12, -70.41], [32.84, -281.8, 47.11, -70.38], [32.895, -282.19, 47.11, -70.3], [32.955, -282.55, 47.06, -70.04], [33.025, -282.77, 47.12, -69.62], [33.11, -282.84, 47.32, -69.1], [33.21, -282.91, 47.39, -68.64], [33.6, -284.05, 47.28, -68.03], [33.8, -285.65, 47.22, -67.52], [33.9, -286.46, 47.13, -67.24], [34.02, -287.12, 47.01, -66.61], [34.17, -288, 46.91, -66.08], [34.336, -288.92, 46.95, -65.66], [34.5, -289.67, 47.15, -65.17], [34.636, -290.24, 47.22, -64.7], [34.78, -291, 47.18, -64.35], [34.9, -291.65, 47.1, -64], [34.98, -292.24, 47.12, -63.54], [35.055, -292.77, 47.18, -63.21], [35.1, -293.11, 47.19, -63.11], [35.14, -293.39, 47.21, -62.97], [35.35, -294.4, 47.35, -62.85], [35.6, -296, 47.72, -62.95], [35.85, -297, 47.9, -62.7], [36.1, -297.9, 47.95, -62.4], [36.35, -298.9, 48.1, -62.6], [36.6, -300.2, 48.7, -63.2], [36.93, -302.2, 50.2, -63.8], [37.16, -303.6, 52.2, -64.2]]) /* at least 24 cm to nets, sashes, door frames, table and chair, measured in the finished rooms */,] };
birds.guest.path.push(...[.3, .7, 1.2].map(s => { const [a, b] = birds.guest.path.slice(-2), v = b.at.map((q, i) => (q - a.at[i]) / (b.t - a.t)); return { t: +(b.t + s).toFixed(3), at: b.at.map((q, i) => +(q + v[i] * s).toFixed(3)), last: true }; })); for (const q of birds.guest.path) delete q.last; // and on as it flew, while we shoot up past it
// C at nightfall we fly backwards over the city, and it follows us with five of its own, each of them facing the lens. D With us over the edge of the roof and down along the brick wall it goes alone, fluttering from window to window in the light of the rooms
birds.homeward = { kind: 'parrot', seed: 3, pace: .6, free: [[clock(47.2), 0], [clock(48.6), .3], [clock(51.6), .3], [clock(52), 0]], from: clock(46), to: clock(52.1), pose: { narrow: [[48.8, 0], [49.2, 1], [51.4, 1], [51.7, 0]].map(([t, k]) => [clock(t), k]), faces: [[49.3, 155], [49.85, 155], [50.15, 28], [50.55, 28], [50.85, 155], [51.4, 155]].map(([t, k]) => [clock(t), k]) /* into the picture and half towards us while it hangs before a window */ }, path: lead([[46, 2.6, 1.2, 3.4], [46.3, .95, .8, 3.5], [46.6, .4, .58, 3.4], [47, .3, .55, 3.1], [47.4, .34, .52, 2.6], [47.8, .3, .48, 2.1], [48.2, .26, .42, 1.8], [48.55, .22, .34, 1.6], [48.85, .2, .32, 1.45], [49.12, .5, .5, 1.2], [49.42, .62, .3, .92], [49.58, .46, .2, .76], [49.83, .4, .13, .68], [49.985, .12, .05, .62], [50.17, -.38, .1, .68], [50.51, -.46, .15, .7], [50.7, -.1, .1, .62], [50.89, .4, .15, .7], [51.34, .5, .3, .8], [51.6, .8, .9, .7], [51.8, 1.1, 1.7, .2], [52.1, 1.6, 2.6, -1.5]]) };
birds.followers = { kind: 'parrot', n: 5, seed: 17, pace: .6, room: [2.3, 1, 2.6], groups: 2, from: clock(46), to: clock(48.9), path: lead([[46, -4.5, 2.6, 7], [46.4, -1.9, .9, 7], [46.8, -1.1, .55, 6.7], [47.3, -1, .6, 6.2], [47.8, -1.1, .9, 5.6], [48.2, -1.3, 1.6, 4.8], [48.55, -1.6, 3, 3.4], [48.9, -2, 5, 1]]) };
// Seven brown pelicans in a line, a kilometre away, from right to left past the sun as it goes down behind the tower: the middle one stands in it at 43.35. Seconds of the film
birds.pelicans = { kind: 'pelican', n: 7, seed: 5, pace: 5, from: 41.6, to: 47.4, line: { gap: 1.95, side: .22, lag: .11, beats: 2, where: [-1267.68, 198.373, -318.37] }, path: [[41.6, -1272.7, 196.621, -360.812], [41.9, -1272.06, 197.87, -339.827], [42.05, -1270.83, 198.362, -330.014], [42.2, -1269.69, 198.597, -324.754], [42.4, -1268.74, 198.645, -321.437], [42.7, -1267.98, 198.478, -319.195], [43, -1267.14, 198.31, -316.985], [43.35, -1265.63, 198.355, -313.544], [43.7, -1263.44, 198.567, -309.3], [44.05, -1260.93, 198.776, -305.096], [44.5, -1257.39, 199.028, -299.882], [45, -1253.2, 199.28, -294.279], [45.6, -1247.95, 199.535, -287.722], [46.2, -1242.82, 199.737, -281.558], [46.8, -1238.75, 199.874, -276.75], [47.4, -1236.61, 199.941, -274.229]].map(([t, ...at]) => ({ t, at })) };
// Twelve gulls beside the lens on its way straight up; the first of them looks in at the window
gulls.forEach((g, i) => { birds[`gull${i + 1}`] = g; });
pigeons.forEach((g, i) => { birds[`pigeon${i + 1}`] = g; }); // six pigeons sit on the pale roof and go up before the parrot and us
// a dozen of the flock come by when it leaps: they hang in the first sun behind it while time stands still, fly with us down the hill and turn off over the roofs before the church. WAKE metres to the north of our bird they pass, that is on the other side of it than the lens
const WAKE = 3.6, past = t => { const u = own(t) - own(LEAP); return add([1228.249, 101.147, -87.733], mul(dir(257), 11 * u - 5), mul(dir(347), WAKE), [0, .55 + dip(Math.max(0, u)) * .6, 0]); };
birds.wake = { kind: 'parrot', n: 13, seed: 21, pace: PACE, room: [2.5, .95, 6.5], groups: 3, from: 0, to: clock(9.6),
  path: [...Array.from({ length: 30 }, (_, i) => i * .2).map(t => ({ t: clock(t), at: past(t) })), ...lead([[6.7, 3.0, .7, 5.5], [7.1, 3.2, .9, 6.5], [7.6, 3.6, .9, 7.5], [8.1, 4.6, 1.2, 8.5], [8.6, 7.5, 2.2, 11], [9.1, 14, 4.5, 16], [9.6, 26, 9, 22]])] };
// the flock comes home: a stream of 90 birds, 400 m long, at 14 metres a second of the city along our own way, a little above it and to its left. We overtake it from the tail to the head; the first ones reach the trees when we do. STREAM: places of that way; far: metres along it
const STREAM = [[1440, 143, 716], [1475, 143, 710], [1537, 136, 704], [1593, 121, 701], [1662, 100, 697], [1732, 76, 691], [1795, 55, 683], [1815, 49, 679], [1850, 41, 676], [1880, 34, 667], [1914, 29, 656], [1945, 27, 641], [1965, 27.5, 632], [1984, 29, 625], [2003, 30, 617], [2024, 29.5, 610], [2050, 29, 606]], legs = STREAM.slice(1).map((p, i) => hypot(...p.map((v, k) => v - STREAM[i][k]))), far = m => { let i = 0; while (i < legs.length - 1 && m > legs[i]) m -= legs[i++]; return mix3(STREAM[i], STREAM[i + 1], m / legs[i]); };
const THERE = clock(57.3), city = t => whole.world(t), dusk = Array.from({ length: 27 }, (_, i) => 53.4 + i * .25).map(t => ({ t: +t.toFixed(3), at: far(430 + 14 * (city(t) - city(THERE))) }));
birds.stream = { kind: 'parrot', n: 90, seed: 7, pace: .6, room: [4.5, 4, 195], groups: 9, path: dusk };
// and sixteen of them fly with us: over a roof of Grant Avenue into the picture, past the Pyramid, then ahead of us to the trees
birds.convoy = { kind: 'parrot', n: 16, seed: 11, pace: .6, room: [2.8, 1.1, 3.4], groups: 3, from: clock(52), to: 60,
  path: [...lead([[52, 9, 6, -4], [52.5, 6.4, 4.2, 1.5], [53, 4, 2.5, 6], [53.6, 2, 1.3, 8.5], [54.4, .6, .7, 9.5], [55.2, -.9, .6, 10], [55.9, -2, .9, 11], [56.4, -2.6, 1.6, 14]]), ...spots([[56.9, 2017, 27.5, 610], [57.4, 2036, 30, 601], [58.1, 2058, 32, 604], [58.9, 2068, 32, 618], [60, 2062, 30, 640]])] };
// the bee: works on its petal, then in at the window, past the driver's nose, a turn in front of the child, out on the other side
// The bee in the car as the lens sees it on its way (u of THROUGH.race): degrees to the right of the middle of the picture, degrees above it, metres from the lens. A hand's breadth and a half before the driver's eyes, a turn in the air between the seats, where the child behind sees it, then towards the far window, where the lens overtakes it. In the picture it stands before the sky in the windscreen, face to face with her and never on her chin, and then before the child's chest, never before its eyes
const turn = [1, 2].map(k => curve(LOOKS.race.map(r => r[0]), LOOKS.race.map(r => r[k]), false, true));
const BEE = [[-.15, -21, 4, .8], [0, -21, 4, .40], [.06, -23, 4, .25], [.12, -25, 3.5, .165], [.18, -27.5, 2, .125], [.24, -27.5, -.5, .108], [.30, -24, -3, .10], [.36, -17, -3.8, .098], [.42, -10, -6.4, .098], [.48, -5, -10, .10], [.55, 0, -10.5, .105], [.63, 6, -9, .11], [.72, 11, -2, .12], [.80, 13, 15, .14], [.90, 22, 44, .20], [1, 40, 62, .34]].map(([u, right, up, far]) => [u, ...add(race(u), mul(dir(turn[0](u) + right, turn[1](u) + up), far)).map(v => +v.toFixed(4))]);
const flower = { kind: 'flower', at: F, clear: CLEAR.filter(Boolean) }, bee = { kind: 'bee', seed: 7, load: 1, to: clock(21.6), sit: { at: S, normal: [.05, .57, -.82], ahead: [.126, .812, .569], t: clock(16.9) },
  path: [...spots([[16.9, ...add(S, [0, .0017, -.0025])], [17.05, ...add(S, [.02, .11, .03])], [17.25, 94.02, 62.88, -78.46], [17.5, 94.72, 62.32, -78.0]]), ...BEE.map(([u, ...p]) => ({ t: clock(inside(u)), on: 'car', at: p })), ...spots([[20.5, 100.6, 62.3, -75.9], [21.0, 103.4, 61.8, -74.4], [21.6, 107.5, 60.9, -72.6]])] };
// it comes home: round the tree by the south and east, towards the lens and on to the twig; then it turns its head and looks at us with the same eye as in the morning
const LANDS = clock(57.9), left = s => +alone.back(alone(LANDS) - s).toFixed(4);
birds.home = { kind: 'parrot', seed: 3, pace: 1, from: clock(56.2), mirror: clock(59.4), calm: [[clock(58.5), .3], [clock(58.95), 1]], pose: { lid: [[clock(59.35), 0], [clock(59.8), 1]], pupil: [[clock(58.4), .5], [clock(59.2), .75]], gaze: [[clock(58.05), 0], [clock(58.6), 1]] }, land: { t: LANDS, branch: 'roost', s: 11.477, ahead: dir(TURNED), lead: .17 /* the right wing shuts first, or it stands above the head */ }, as: { look: add(E1, dir(SEEN, 4)), eye: 'left' },
  path: [[0, 0, 0, 0], [.1, -.03, .08, .05], [.22, -.08, .26, .18], [.36, -.1, .5, .42], [.52, .02, .8, .92], [.72, .6, 1.15, 1.85], [.95, 1.7, 1.6, 3], [1.3, ...mul(dir(157, 20), 6.9)], [1.7, ...mul(dir(178, 17), 10.6)], [2.2, ...mul(dir(197, 14), 15.8)]].map(([s, x, y, z]) => ({ t: left(s), at: add(ROOST, [x, y + .1, z]) })).filter((p, i, L) => !i || p.t < L[i - 1].t).reverse() }; // seconds before it sits, metres east, up and south of its seat: the lane that trees/roost.js keeps free of twigs
// one of its own is asleep behind it in the morning, another looks up in the evening
birds.sleeper = { kind: 'parrot', seed: 12, pace: .6, to: clock(9), sit: { branch: 'perch', s: 1.8, ahead: dir(266) }, as: { move: 'sleep' }, pose: { crane: [[3.55, 0], [3.95, -1], [4.9, -1], [5.6, 0]] } }; /* draws its head in as the other leaps over it */
// Straight from behind a bird is a ball on two sticks. Twice, while the lens is close behind it, it leans and turns a little, so that back, both wings and tail lie open to us. Seconds of the film
for (const [who, from, on, off, to, pitch, yaw] of [['hero', 11.9, 12.3, 12.9, 13.4, .3, .3], ['homeward', 45.9, 46.4, 47, 47.35, .28, .3], ['guest', 33.95, 34.17, 34.38, 34.62, .3, .3]]) for (const [word, k] of Object.entries({ pitch, yaw, roll: -.35 })) birds[who].pose[word] = [[from, 0], [on, k], [off, k], [to, 0]];
Object.assign(birds.guest.pose, { turn: [[33.98, 0], [34.14, 1.1], [34.42, 1.1], [34.58, 0]], nod: [[33.98, 0], [34.14, -.15], [34.42, -.15], [34.58, 0]] }); // it eyes the cat over which it flies
birds.mate = { kind: 'parrot', seed: 15, pace: .8, from: clock(54), sit: { branch: 'roost', s: 11.745, ahead: dir(TURNED - 10) } };
// the rest of the flock is home already: seat on the roost, where they look, what they do; one more comes down on to the top branch while the first has just folded its wings
[[21.234, 270, 'sleep'], [21.45, 281, 'preen'], [31.261, 262], [31.453, 275, 'sleep'], [41.192, 280, 'sleep'], [50.863, 258], [61.389, 262, 'preen'], [71.293, 285]].forEach(([s, h, move], i) => { birds['roost' + (i + 1)] = { kind: 'parrot', seed: 41 + 7 * i, pace: .8, from: clock(54), sit: { branch: 'roost', s, ahead: dir(h) }, ...(move ? { as: { move } } : {}) }; });
const LATE = clock(58.35), TOP = [2022.32, 25.56, 620.77]; birds.late = { kind: 'parrot', seed: 23, pace: 1, from: clock(56), land: { t: LATE, branch: 'roost', s: 51.045, ahead: dir(266) }, path: [[0, 0, 0, 0], [.12, .1, .1, -.02], [.3, .38, .3, -.1], [.6, 1.3, .7, -.4], [1, 3.2, 1.3, -1.2], [1.5, 7, 2.1, -3], [2.2, 13.5, 3, -7]].map(([s, x, y, z]) => ({ t: +alone.back(alone(LATE) - s).toFixed(4), at: add(TOP, [x, y + .08, z]) })).filter((p, i, L) => !i || p.t < L[i - 1].t).reverse() };
// who calls opens its beak: the calls are worked out by the sound, which writes their seconds down here (node tools/film/sound/beaks.mjs films/showcase.json --write)
for (const [who, keys] of Object.entries(JSON.parse(fs.readFileSync(fileURLToPath(new URL('beaks.json', import.meta.url)), 'utf8')))) (birds[who].pose ??= {}).beak = keys;
const cast = {
  car: { kind: 'ev', mirror: 17.2, tint: 'pale teal', windows: 'front', path: 'crooked', t: clock(18.3), from: 59.05, seed: 4, crew: { riders: 1, empty: ['front', 'backL', 'backM'], tall: { backR: .82 } /* a child of about seven, on a seat for children */, blink: { driver: [17.5] /* it takes a second in slow motion: her eyes are open again when we come in */ }, pose: { backR: 'marvel' }, rise: { backR: clock(inside(MOMENTS.race.rise)) } }, gaze: { driver: 'bee', backR: 'bee' } },
  cab: { kind: 'powell', mirror: 24.6, path: 'hyde', t: clock(25), from: 27.44, through: 'west', number: 23, seed: 3, crew: { who: { boardL2: 'Female_Adult_04', boardL7: 'Male_Adult_05', benchL1: 'Business_Female_04', benchL2: 'Female_Child_02', benchR2: 'Business_Male_06' }, moved: { benchL1: -.04, benchL2: -.14, benchL3: -.22, benchR2: -.29 }, bag: 'benchL3', tall: { benchL2: .82 }, pose: { benchL2: 'marvel' }, mood: { benchL1: 'pose' }, rise: { benchL2: [24.45, 25.0] } }, gaze: { benchL1: 'chase', benchL2: 'chase', boardL2: 'chase', boardL7: 'chase', boardR5: 'chase' } }, // the two on the running board where the lens goes in; on the bench behind them a child that points at the parrot, beside it a woman and a bag from the market
  flower, bee, ...birds,
  ironworkers: { kind: 'ironworkers', from: 38, to: 45.8, t: 42.6, down: 22.5 }, // two of them walk down the near cable, free against the evening sky between two hangers; the painters below and whoever sees to the lamp come with them
  terrace: { kind: 'person', who: 'Business_Male_07', does: 'coffee', at: [-265.842, 55.22, -84.92], faces: 178.9, drop: .51, on: { table: .74, reach: .5, back: .17 }, from: 27, to: 30, turns: [[28.42, 29.3, 'chase']], seed: 92 }, // has coffee under the umbrella on the roof and looks after the bird (terraceOf(records()[796]).places[0] in src/world/assets/roofs/places.js)
  stairs: { kind: 'person', who: 'Sports_Male_04', at: [-278.67, 49.74, -79.83], faces: 80.6, does: 'drink', gaze: 'chase', from: clock(28.2), to: clock(30.8), seed: 91 }, // on the back stairs beside the washing (world/assets/yards), with his coffee: looks after the parrot
  flat: { kind: 'home', house: 77, from: clock(30.4), to: clock(36.9), open: [{ no: 18, t: clock(30.5) }, { no: 0, t: clock(36.5) }], pour: clock(31.95), bricks: +clock(34.37).toFixed(3), homes: [{ people: [ // at least 39 cm lie between the lens and the nearest hand
    { age: 67, sex: 2, look: 'Female_Adult_14', does: 'brew', near: [-281.88, 47, -69.5], turns: [[clock(32.72), clock(33.3), 'guest']], laughs: [32.8, 33.4] },          // a parrot comes in by the window right before her
    { age: 29, sex: 2, look: 'Female_Party_02', does: 'eat', at: 'chair', near: [-283.12, 47, -67.79], clip: 'eat', turns: [[clock(32.9), clock(33.5), 'guest']], sees: [clock(33.3), clock(35)] }, // looks after it, then at us: who else is coming?
    { age: 71, sex: 1, look: 'Male_Adult_03', does: 'read', at: 'tvsofa', near: [-292.56, 47, -65.28], clip: 'paper', turns: [[clock(34.32), clock(35.05), 'guest']] },
    { age: 7, sex: 1, look: 'Male_Child_02', tall: 150, does: 'toys', at: [-289.783, 45.95, -64.352], faces: [-289.41, 45.95, -64.685], clip: 'bricks', on: { reach: .5, aside: -.06, falls: 1042.5 /* the film puts in the exact second */ }, turns: [[33.5, 34.35, 'guest']], sees: [34.35, 34.9] }] }] }, // its tower has just been knocked over: for the three quarters of a second we need to cross the room, the bricks hang in the air
  // asleep along the back of the blue chair, chin on its paw. First the ear on our side turns, then the eye opens while the lens comes from 1.3 to 0.6 m: the third lid slides back, the look jumps up into the lens and follows it, the pupil narrows; once we are over it, it goes on sleeping
  cat: { kind: 'cat', hair: 'short', coat: 'orange', seed: 3, pose: 'drape', at: [-290.728, 46.713, -64.882], dir: .164, from: clock(33.3), to: clock(36.3), behind: { at: [-281.57, 47.42, -70.74], along: [.163, .987], wide: 1.65, high: 1.45 }, /* the two windows of the kitchen, through two open doors: they stand as a point of light in its open eye */ keys: [ // the parrot comes over it: both ears prick towards the wings, the left eye opens a slit and looks up, the right ear turns after the bird; then it dozes off again until the lens is there
    { t: clock(34.04), open: [.06, .04], ear: [[-4, 0, 0], [24, 6, 4]], tail: [0, 0], head: [0, 0, 0], third: [.8, .5], pupil: 3.2, gaze: [0, 3] },
    { t: clock(34.46), ear: [[-4, 0, 0], [24, 6, 4]], open: [.06, .04], third: [.8, .5], gaze: [0, 3] },
    { t: clock(34.58), ear: [[-14, 0, 0], [-4, 0, 0]] },
    { t: clock(34.61), open: [.36, .05], third: [.5, .5], gaze: [14, 30] },
    { t: clock(34.66), ear: [[-14, 0, 0], [6, 0, 0]] },
    { t: clock(34.73), gaze: [-8, 32] },
    { t: clock(34.83), ear: [[-6, 0, 0], [52, 8, 0]], gaze: [-24, 12], open: [.3, .05], third: [.6, .5] },
    { t: clock(34.94), tail: [8, 18] },
    { t: clock(34.96), ear: [[-6, 0, 0], [52, 8, 0]] },
    { t: clock(35), open: [.08, .04], third: [.8, .5], gaze: [0, 3] },
    { t: clock(35.08), ear: [[-13, 0, 0], [1, 0, 0]] },
    { t: clock(35.14), open: [.3, .05], third: [.6, .5], gaze: [0, 7] },
    { t: clock(35.28), pupil: 3.2 },
    { t: clock(35.31), gaze: [-3, 25], head: [0, 0, 0] },
    { t: clock(35.35), open: [.88, .08], third: [.14, .45] },
    { t: clock(35.49), gaze: [-6, 28], pupil: 1.8 },
    { t: clock(35.54), head: [0, -5, 0], open: [.86, .08], third: [.1, .45] },
    { t: clock(35.58), gaze: [-16, 31] },
    { t: clock(35.91), open: [.3, .05], third: [.4, .5] }].map(k => ({ ...k, t: +k.t.toFixed(3) })) },
  evening: { kind: 'home', house: 11669, from: clock(48.4), to: 52.9, way: [[1171.8, 38.6, 851.7], [1171.8, 34.8, 851.7], [1171.8, 31.1, 851.7], // the three rooms, then the show windows we pass: one way for all of them (SHOPS below)
    [1171.5, 26.9, 826.4], [1170.6, 26.8, 834.5], [1170.6, 26.7, 841.8], [1166.5, 27, 807], [1168, 26.9, 820], [1179, 26.9, 816.3], [1178, 27, 806], [1178.4, 27, 802.6], [1190, 25.7, 784.5]], homes: [ // the lens only looks in: these are places in the three rooms
    { home: 6, people: [ // above: homework, somebody leans over it, somebody cooks behind them
      { age: 10, sex: 1, look: 'Male_Child_01', tall: 142, does: 'homework', at: 'chair', near: [1170.91, 38, 850.5], sees: [clock(49.58), clock(50.1)] },                  // looks up as we come to the pane, whoever helps a moment later
      { age: 41, sex: 2, look: 'Female_Adult_05', does: 'tutor', at: 'beside', near: [1170.99, 38, 850.97], cue: 48.45, sees: [clock(49.77), clock(50.2)] },
      { age: 40, sex: 1, look: 'Male_Adult_09', does: 'cook', at: 'stove', near: [1172.08, 38, 851.43], turns: [[47, null, [1172.15, 37.85, 851.9]]] }] },
    { home: 3, people: [ // in the middle: four at cards, tea on the table
      { age: 25, sex: 1, look: 'Male_Adult_10', does: 'cards', at: 'chair', near: [1171.57, 34.2, 852.95], cue: 53, leans: [[46, 53, 0, 6]], turns: [[clock(50.27), clock(50.9), [1171.95, 34.0, 852.8]]] },
      { age: 58, sex: 2, look: 'Female_Adult_09', does: 'cards', at: 'chair', near: [1171.66, 34.2, 853.5], cue: 55, turns: [[clock(50.46), clock(51), 'Female_Adult_03']], laughs: [clock(50.45), clock(51)] },
      { age: 22, sex: 2, look: 'Female_Adult_03', does: 'cards', at: 'chair', near: [1172.41, 34.2, 853.92], cue: 47.9, on: { reach: .38, table: .72 }, leans: [[46, 53, -5]] },
      { age: 64, sex: 1, look: 'Male_Adult_05', does: 'cards', at: 'chair', near: [1172.14, 34.2, 852.31], cue: clock(50.42), on: { reach: .4 }, leans: [[46, 49.8, -5], [49.85, 53, -13]] }] },                        // lays the card down while we stand before the pane
    { home: 0, people: [ // below: one asleep in front of the television, one folds laundry at the window
      { age: 73, sex: 2, look: 'Business_Female_02', does: 'watch', at: 'tvarm', clip: 'nod', near: [1171.1, 30.5, 852.12], dips: [clock(51.0), clock(51.5)] },
      { age: 31, sex: 1, look: 'Male_Adult_20', does: 'fold', at: [1173.08, 30, 852.78], faces: [1173.87, 30, 852.65], clip: 'fold', on: { table: .75, reach: .38, show: 2.4, turned: .6 } /* holds up the towel by its corners, half turned to the parrot */, cue: 50.3, turns: [[47, 50.2, [1173.5, 30.5, 852.7]], [50.05, 50.9, 'homeward']], sees: [50.6, 51.6] }] }, // looks after the parrot, while behind him somebody nods off
    { home: 8, people: [] }] }, // above on the right only a strip of a room lies behind the pane: it stays dark
};
// SHOPS: guests at tables, somebody who serves them, customers before the shelves behind the show windows of Grant Avenue. The number says how many of the places are taken. Their windows stand in the way of `evening`, because the rooms ahead are asked for along one way at a time
for (const [house, full] of Object.entries({ 11662: .9, 11663: 1, 11665: .85, 11666: .9, 11651: 1 })) cast['shop' + house] = { kind: 'home', house: +house, from: 50.4, to: 53.2, way: [], homes: [{ shop: 'all', full }] };
// Whoever strolls on Grant Avenue while we fly over their heads: [who, metres to the south, metres before the western house fronts, what they do, further words]. The pavements lie at 0 to 1.9 and at 9.5 to 11.4 m, Clay Street crosses at 790 to 800. Nobody of them has the body of somebody behind the three windows, who were seen from a metre a second earlier
const grant = (z, u) => { const x = 1173.6 + (z - 850.9) * .165; return [+(x + .987 * u).toFixed(2), +(z - .163 * u).toFixed(2)]; }, NORTH = 350.6, STROLL = { from: clock(51.3), to: clock(53.6), t: clock(51.95) };
const walks = (who, z, u, north, o = {}) => { const a = grant(north ? 858 : 772, u), b = grant(north ? 772 : 858, u); return { kind: 'person', who, walk: [a, b], started: +Math.hypot(a[0] - grant(z, u)[0], a[1] - grant(z, u)[1]).toFixed(2), ...STROLL, ...o }; };
const waits = (who, z, u, does, faces, o = {}) => { const [x, y] = grant(z, u); return { kind: 'person', who, at: [x, '~0', y], does, faces: +(NORTH + faces).toFixed(1) % 360, from: STROLL.from, to: STROLL.to, ...o }; };
const across = (who, z, u, east, o = {}) => ({ kind: 'person', who, walk: [grant(z, east ? .8 : 10.6), grant(z, east ? 10.6 : .8)], started: east ? u - .8 : 10.6 - u, ...STROLL, ...o });
[walks('Male_Adult_04', 843.5, 1.1, true, { carry: 'text', seed: 11 }), walks('Female_Adult_12', 835, .75, true, { seed: 12 }), walks('Male_Adult_16', 834.6, 1.4, true, { seed: 13 }), walks('Business_Male_02', 824, 1.05, false, { carry: 'bag', pace: .8, seed: 14 }), walks('Female_Adult_13', 813.5, .7, false, { seed: 15 }), walks('Female_Child_02', 813.1, 1.3, false, { seed: 16 }),
  waits('Female_Adult_01', 829.4, .75, 'look', -90, { seed: 21 }), waits('Male_Adult_08', 828.5, .7, 'point', -75, { seed: 22 }), waits('Female_Adult_17', 819, 1.45, 'photo', 12, { seed: 23 }), waits('Male_Adult_06', 818.1, .9, 'idle', 30, { seed: 24 }), waits('Male_Adult_13', 805.6, 1.0, 'talk', 80, { seed: 25 }), waits('Business_Female_01', 805.2, 1.95, 'listen', 265, { seed: 26 }), waits('Male_Adult_14', 804.4, 1.4, 'talk', 175, { seed: 27 }),
  walks('Female_Adult_15', 840, 10.4, true, { carry: 'bag', seed: 31 }), walks('Male_Adult_11', 831, 10.2, false, { seed: 32 }), walks('Female_Adult_08', 830.7, 10.8, false, { seed: 33 }), waits('Male_Adult_17', 824, 10.9, 'call', 260, { seed: 34 }), walks('Male_Adult_07', 817, 10.4, true, { pace: .75, seed: 35 }), waits('Female_Adult_06', 811, 10.8, 'chat', 200, { seed: 36 }), waits('Male_Adult_02', 811.9, 10.5, 'chat', 20, { seed: 37 }),
  across('Male_Adult_12', 801.6, 3.6, true, { seed: 41 }), across('Female_Adult_11', 802.3, 5.2, true, { carry: 'cup', seed: 42 }), across('Female_Adult_07', 801.2, 4.4, true, { seed: 43 }), across('Female_Adult_02', 802.8, 7.4, false, { carry: 'bag', seed: 44 }), across('Business_Male_04', 801.9, 8.6, false, { seed: 45 })].forEach((o, i) => { cast[`stroll${i + 1}`] = o; });
// Early birds on Telegraph Hill, as the lens goes round our bird and then follows it down: where they stand was measured on the terrace, the plaza and the lawn by whoever laid them (docs/work/hill.md)
const EARLY = { from: 0, to: clock(7.6) };
[{ who: 'Female_Adult_11', at: [1219.67, '~0', -106.49], does: 'gaze', faces: 75, seed: 61 }, { who: 'Male_Adult_09', at: [1219.30, '~0', -107.52], does: 'drink', faces: 65, seed: 62 }, { who: 'Female_Adult_04', at: [1208.30, '~0', -89.72], does: 'taichi', faces: 62, seed: 63 }, { who: 'Male_Adult_05', at: [1207.4, '~0', -91.45], does: 'taichi', faces: 62, seed: 64 }, { who: 'Sports_Female_02', at: [1214, '~0', -84.19], does: 'stretch', faces: 75, seed: 65 },
  { who: 'Male_Adult_20', walk: [[1200.09, -81.64], [1196.52, -88.87], [1192.67, -98.71]], t: 6, started: 7, carry: 'cup', seed: 66 }, { who: 'Sports_Male_04', walk: [[1178.42, -144.59], [1170.65, -173.57]], t: 4.3, started: 3, gait: 'jog', seed: 67 },
  { who: 'Female_Adult_07', at: [1206.02, 91.57, -88.24], does: 'sittalk', drop: .455, on: { back: .17, wide: 1.8 }, faces: 75, seed: 68 }, { who: 'Male_Adult_18', at: [1205.80, 91.58, -89.05], does: 'sitlisten', drop: .455, on: { back: .17, wide: 1.8 }, faces: 75, seed: 69 }].forEach((o, i) => { cast[`early${i + 1}`] = { kind: 'person', ...o, ...EARLY }; });
// The crooked block has its visitors: on both stairs they take pictures of each other and of the bends, and four more cars creep down before and behind ours. They stay out of the way of the lens, which goes past the flower and the car close to the ground
const CROOKED = { from: clock(11.2), to: clock(23.6) }; Object.assign(cast, crowd({ ...CROOKED, free: [[93.7, -78.6, 3.2], [97, -79.5, 2.6]], gap: [2.3, 4.2] }));
[['Business_Female_04', 'south', 41, true, { carry: 'bag', seed: 81 }], ['Wood_Male_01', 'south', 88, false, { seed: 82 }], ['Delivery_Male_01', 'north', 28, true, { seed: 83 }], ['Business_Female_01', 'north', 66, false, { pace: .8, seed: 84 }], ['Business_Male_06', 'north', 112, true, { carry: 'cup', seed: 85 }]].forEach(([who, side, s, below, o], i) => { cast[`climber${i + 1}`] = climbs(who, side, s, below, { t: clock(21), ...CROOKED, ...o }); });
[['suv', 'silver', 6.6, 2], ['sedan', undefined, 13.4, 2], ['sedan', undefined, -7.2, 3], ['suv', undefined, -14.6, 1]].forEach(([kind, tint, s, riders], i) => { cast[`queue${i + 1}`] = { kind, ...(tint ? { tint } : {}), path: 'crooked', t: clock(18.3), from: +(cast.car.from + s).toFixed(2), seed: 31 + i, crew: { riders } }; });
const shots = [
  { name: 'The eye', length: clock(7.05), day: 179, hour: 5.87, through: true, fade: { in: .25 } }, // changes while the lens turns through the trees: the light is still that of the first hour, but below it is a morning with people on their way to work and tai chi in Washington Square
  { name: 'Lombard Street', length: +(clock(41.7) - clock(7.05)).toFixed(3), day: 179, hour: 8.2, through: true },
  { name: 'A day', length: +(clock(47.1) - clock(41.7)).toFixed(3), day: 179, hour: 20.8, through: true },
  { name: 'Lanterns', length: +(60 - clock(47.1)).toFixed(3), day: 190, hour: 21.08, through: true, /* a Saturday: half as many people again on Grant Avenue as on the Tuesday */ fade: { out: .3 }, events: [{ t: +(clock(54.6) - clock(47.1)).toFixed(3), say: '© OpenStreetMap contributors, City and County of San Francisco, USGS', place: 'corner', for: 3.5, size: .5, ink: .8 }] },
];
// Where those stand who carry the lens, at second w of the city since the film began (F: the film as filmOf makes it): good enough to judge the way without the city (look.mjs)
const drives = (p, h, down, v, t) => (w, F) => { const s = v * (w - F.world(t)), a = [sin(h * D) * cos(down * D), -sin(down * D), -cos(h * D) * cos(down * D)]; return frameOf({ at: p.map((c, i) => c + a[i] * s), ahead: a }); };
export const stands = { flower: () => frameOf({ at: F, ahead: [0, 0, -1] }), hero: () => frameOf({ at: E0, ahead: dir(194, 3) }), home: () => frameOf({ at: E1, ahead: dir(SEEN, 4) }), car: drives([96.94, 60.25, -77.1], 22, 9.8, 2.35, cast.car.t), cab: drives([-5.72, 85.9, -55.4], -9.8, 0, 4.25, cast.cab.t) };
export const film = { name: 'As the Parrot Flies', size: [3840, 2160], fps: 60, samples: 32, shutter: 180, camera: P, cast, shots };
const text = '{\n' + Object.entries(film).map(([k, v]) => `  ${JSON.stringify(k)}: ` + (k === 'camera' || k === 'shots' ? '[\n' + v.map(p => '    ' + JSON.stringify(p)).join(',\n') + '\n  ]' : k === 'cast' ? '{\n' + Object.entries(v).map(([n, o]) => `    ${JSON.stringify(n)}: ${JSON.stringify(o)}`).join(',\n') + '\n  }' : JSON.stringify(v))).join(',\n') + '\n}\n', me = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === me) { fs.writeFileSync(process.argv[2] ?? path.resolve(me, '../../../films/showcase.json'), text); console.log(P.length, 'points,', shots.reduce((s, q) => s + q.length, 0).toFixed(2), 's'); }
