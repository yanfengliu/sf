// Who is about in the shots of the film of one minute besides the people of the city: an ordinary Friday, all of it under way when the cut comes. Seconds are those of the shot file; the used part begins at 0.5.
//   people: { '04': { name: entry, … }, … }      `node tools/film/minute.mjs people` puts them into the shot files as p-name
// Places are checked against houses, trees, cars and the people of the city by `node tools/life/guests.mjs 04 --list`. Nobody knows of the lens.
import { spot } from '../../../regions/golden-gate-park/concourse.plan.js';
import { STAIRS } from '../../../regions/golden-gate-park/concourse.ground.js';
const D = Math.PI / 180, r2 = v => Math.round(v * 100) / 100, LONG = { from: -8, to: 30 }; // they were there before the first picture and stay after the last
// Front steps as src/app/film/stairs.js wants them, and places on them: on(metres from the lowest edge inwards, metres to the left of whoever goes up)
const steps = q => { const s = Math.sin(q.up * D), c = -Math.cos(q.up * D); return { stairs: [q], on: (u, v = 0) => [r2(q.at[0] + s * u + c * v), r2(q.at[1] + c * u - s * v)] }; };
// Something with wheels that stands at the curb: it creeps six centimetres in the whole time, which nobody sees and which says where its front is
const stands = (x, z, heading) => [[-12, 0], [10, .06]].map(([t, m]) => ({ t, at: [r2(x) + m * Math.sin(heading * D), '~0', r2(z) - m * Math.cos(heading * D)] }));
// A blanket on a lawn and who is on it: [to the right, ahead, body, what they do, degrees turned to the right, more]
const blanket = (cast, name, [x, z, faces], { size, cloth, seed, things, who }) => { const a = faces * D, at = (u, v) => [r2(x + Math.cos(a) * u + Math.sin(a) * v), r2(z + Math.sin(a) * u - Math.cos(a) * v)]; who.forEach(([u, v, body, does, turn, { up, ...more } = {}], k) => { const [X, Z] = at(u, v); cast[`${name}${k + 1}`] = { kind: 'person', who: body, does, at: [X, up ? '~' + up : '~0', Z], faces: (faces + turn + 720) % 360, seed: seed * 10 + k, slope: .75, ...LONG, ...more }; }); return { at: [x, z], faces, size, cloth, seed, things }; };

// ---- Steiner Street at six past four
const s04 = {}; {
  const door = { at: [-1157.631, 2797.472], up: 79.85, y: 62.86, rise: .1886, tread: .28, n: 7, wide: 1.59, deep: 5 }, red = { at: [-1156.749, 2806.796], up: 81.3, y: 64.11, rise: .1722, tread: .28, n: 9, wide: 1.5, deep: 2.1 }, A = steps(door), B = steps(red);
  // No. 720: a father and his boy go out. The boy is on the porch already, the door falls shut behind them (on the first beat of the second bar), then they come down the steps.
  const way = [A.on(7), A.on(4.3), A.on(2), A.on(-.1), [-1159.2, 2797.72], [-1159.75, 2795.9], [-1160.4, 2790.9], [-1161.9, 2784.2]];
  s04.boy = { kind: 'person', who: 'Male_Child_02', walk: way, stairs: A.stairs, lane: .33, half: .36, started: 2.98, t: 0, pace: .92, seed: 5, ...LONG, from: -1.4 };
  s04.father = { kind: 'person', who: 'Male_Adult_12', walk: way, stairs: A.stairs, lane: -.24, half: .3, started: 2.05, t: 0, pace: .9, seed: 41, ...LONG, from: -1.4 };
  s04.door = { kind: 'door', at: [-1153.4, 64.18, 2796.65], t: -.1, stays: .88 };
  // No. 716, the red stoop: a neighbour comes home with her shopping.
  s04.shopping = { kind: 'person', who: 'Business_Female_02', walk: [[-1157.3, 2815.5], [-1157.9, 2810.2], B.on(-.75), B.on(0), B.on(4.2)], stairs: B.stairs, lane: 0, half: .2, carry: 'bag', started: 7.1, t: 0, pace: .95, seed: 23, ...LONG };
  // At the foot of the corner house two who live here have met.
  s04.neighbour1 = { kind: 'person', who: 'Male_Adult_03', does: 'talk', at: [-1159.35, '~0', 2789.1], faces: 158, seed: 11, gaze: 'p-neighbour2', ...LONG };
  s04.neighbour2 = { kind: 'person', who: 'Female_Adult_09', does: 'listen', at: [-1158.95, '~0', 2790.1], faces: 334, seed: 12, gaze: 'p-neighbour1', ...LONG };
  // Somebody takes her dog up the hill, a courier brings his cartons down it; his van stands farther up at the curb with both blinkers on.
  s04.walker = { kind: 'person', who: 'Female_Adult_14', walk: [[-1161.3, 2784.5], [-1160.1, 2790.6], [-1159.55, 2796.6], [-1158.55, 2802], [-1157.9, 2806], [-1156.6, 2814]], lane: 0, half: .25, started: 7.4, t: 0, pace: 1.25, seed: 31, ...LONG };
  s04.dog = { kind: 'dogs', ...LONG, list: [{ dog: 'doodle', coat: 1, size: .95, collar: 9, walk: [[-1160.55, 2784.6], [-1159.3, 2791.8], [-1158.85, 2796.6], [-1157.85, 2802], [-1157.2, 2806], [-1155.9, 2814]], pace: 1.07, started: 7.9, t: 0, does: 'walk' }] };
  s04.courier = { kind: 'person', who: 'Delivery_Male_01', carry: 'handtruck', walk: [[-1154.1, 2828.5], [-1155.35, 2820.6], [-1156.35, 2813.8], [-1157.3, 2808]], lane: 0, half: .2, started: 7.2, t: 0, pace: .95, seed: 51, ...LONG };
  s04.van = { kind: 'stepvan', paint: 1, blink: true, path: stands(-1157.75, 2829.2, 350.7) };
  // Up the hill on a bicycle, slowly, a good metre from the parked cars.
  s04.cyclist = { kind: 'bicycle', who: 'Female_Adult_08', paint: 2, path: [[-2, 2778.6], [0, 2784.5], [2.2, 2791.1], [4.4, 2797.7], [6.7, 2804.7], [10, 2815]].map(([t, z]) => ({ t, at: [r2(-1172.5 + (z - 2782) * .1655), '~0', z] })) };
  // Grove Street: one runs along the corner house, one crosses.
  s04.runner = { kind: 'person', who: 'Sports_Male_04', walk: [[-1136, 2776.2], [-1150, 2778.45], [-1158.4, 2779.8], [-1161.4, 2781.9], [-1161.2, 2787]], gait: 'jog', lane: 0, half: .2, started: 6, t: 0, pace: .86, seed: 61, ...LONG };
  s04.crossing = { kind: 'person', who: 'Female_Adult_05', walk: [[-1167.9, 2757.5], [-1166.6, 2764], [-1164.8, 2777.6], [-1163.4, 2784]], carry: 'bag', lane: 0, half: .2, started: 6.4, t: 0, seed: 71, ...LONG };
  // Nearest to the lens, ten to thirty metres before it: two go up along the park, somebody comes down with her coffee, an elderly couple behind her, one waits at the corner with his telephone
  const along = (x, z) => [r2(x + (z - 2782) * .1655), z]; // a line along the street that is at x where the near side of Grove Street meets it
  s04.up1 = { kind: 'person', who: 'Female_Adult_04', walk: [along(-1177.9, 2745), along(-1177.9, 2800)], lane: 0, half: .2, started: 20.6, t: 0, pace: 1, seed: 81, ...LONG };
  s04.up2 = { kind: 'person', who: 'Male_Adult_06', walk: [along(-1177.05, 2745), along(-1177.05, 2800)], lane: 0, half: .2, started: 20.2, t: 0, pace: .81, seed: 82, ...LONG };
  s04.down = { kind: 'person', who: 'Female_Adult_07', carry: 'cup', walk: [along(-1178, 2806), along(-1178, 2786), along(-1178.5, 2774), along(-1178.6, 2750)], lane: 0, half: .25, started: 17.2, t: 0, pace: 1, seed: 83, ...LONG };
  s04.elders1 = { kind: 'person', who: 'Male_Adult_14', walk: [along(-1178.5, 2818), along(-1178.5, 2776)], gait: 'aged', lane: 0, half: .2, started: 13.2, t: 0, pace: 1.1, seed: 84, ...LONG };
  s04.elders2 = { kind: 'person', who: 'Business_Female_04', walk: [along(-1177.75, 2818), along(-1177.75, 2776)], gait: 'aged', lane: 0, half: .2, started: 13.4, t: 0, pace: 1.1, seed: 85, ...LONG };
  s04.waits = { kind: 'person', who: 'Male_Adult_08', does: 'phone', at: [-1177.15, '~0', 2780.5], faces: 78, seed: 86, ...LONG };
  // On the crosswalks: shopping over the near one; over the far one a woman with a girl, and somebody the other way
  s04.over1 = { kind: 'person', who: 'Male_Adult_13', carry: 'bag', walk: [[-1180.2, 2767.9], [-1177.5, 2767.4], [-1167.6, 2765.3], [-1164.5, 2764.9]], lane: 0, half: .2, started: 4.6, t: 0, pace: 1.1, seed: 87, ...LONG };
  s04.mother = { kind: 'person', who: 'Female_Adult_02', walk: [[-1160.6, 2780.1], [-1164.6, 2780.2], [-1175.4, 2781.6], [-1179, 2782.6], [-1179.6, 2790]], lane: 0, half: .2, started: 6.2, t: 0, pace: 1.15, seed: 88, ...LONG };
  s04.girl = { kind: 'person', who: 'Female_Child_01', walk: [[-1160.7, 2780.8], [-1164.7, 2780.95], [-1175.4, 2782.35], [-1178.3, 2783.2], [-1178.9, 2790]], lane: 0, half: .2, started: 6.1, t: 0, pace: .87, seed: 89, ...LONG };
  s04.over2 = { kind: 'person', who: 'Business_Male_06', walk: [[-1179.5, 2784.2], [-1175.1, 2783.6], [-1164.4, 2782.1], [-1160.5, 2781.7]], lane: 0, half: .2, started: 2.4, t: 0, pace: 1.12, seed: 90, ...LONG };
  s04.home = { kind: 'person', who: 'Male_Adult_05', walk: [[-1163.6, 2767], [-1164.4, 2761.5], [-1165.5, 2755], [-1167.6, 2743]], lane: 0, half: .2, started: 7.2, t: 0, pace: 1, seed: 91, ...LONG };
  // On the lawn: blankets with two to four people who look at each other, at the houses or at nothing at all.
  const list = []; const on = (...a) => list.push(blanket(s04, ...a));
  on('friends', [-1182.9, 2796.6, 84], { size: [1.9, 1.9], cloth: 'serape', seed: 31, things: [['basket', -.66, .52, 25], ['wine', .10, .06], ['cup', -.12, .02], ['cup', .24, .18], ['plate', -.05, -.24], ['bag', 1.2, .3, -70, '#3e5c50'], ['shoes', -1.15, .1, 60, '#a8442f']], who: [[-.56, -.42, 'Female_Adult_17', 'legs', 42], [.56, -.36, 'Female_Adult_12', 'picnic', -44], [.02, .66, 'Male_Adult_04', 'legs', 182]] });
  on('couple', [-1180.1, 2804.4, 92], { size: [1.5, 1.9], cloth: 'towel', seed: 34, things: [['bag', -.98, -.5, 20], ['wine', .06, .44], ['cup', -.15, .36], ['cup', .22, .30], ['shoes', .98, .42, 160, '#3b3f46']], who: [[-.40, -.30, 'Female_Adult_13', 'grass', 14], [.37, -.26, 'Male_Adult_16', 'legs', -26]] });
  on('family', [-1184.6, 2805.9, 78], { size: [2.1, 2.2], cloth: 'tartan', seed: 42, things: [['cooler', -.72, .48, 15], ['buggy', -1.62, -.55, 28], ['ball', 1.1, .25], ['plate', -.30, .10], ['water', .34, .02], ['bag', 1.35, -.75, -25, '#b76a4c'], ['hat', .34, .58]], who: [[-.66, -.60, 'Business_Female_01', 'legs', 30], [.66, -.64, 'Male_Adult_02', 'grass', -12], [.02, .26, 'Male_Child_01', 'toys', 176, { tall: .8 }]] });
  on('sleeper', [-1179.2, 2812.1, 70], { size: [1.2, 2], cloth: 'army', seed: 58, things: [['book', -.42, -.2, 15], ['pack', .82, -.7, 20, '#3c5a46'], ['shoes', .80, .5, 12], ['hat', -.80, -.72, 0]], who: [[0, 0, 'Male_Adult_09', 'sleep', 0, { up: .05, on: { posture: 'back' } }]] });
  on('pair', [-1188.6, 2799.6, 96], { size: [1.4, 1.8], cloth: 'glen', seed: 12, things: [['pack', .98, -.42, -30, '#6b3a33'], ['water', -.02, .30], ['jacket', -.95, -.1, 40, '#4b4f3c'], ['plate', .05, .52]], who: [[-.36, -.24, 'Male_Adult_10', 'picnic', 40], [.40, -.30, 'Female_Adult_01', 'grass', -42]] });
  on('four', [-1184.2, 2815.2, 88], { size: [2.1, 2.1], cloth: 'mandala', seed: 14, things: [['pizza', .02, .02, 30], ['can', .36, .10], ['can', -.30, -.18, 0, '#8f2f2a'], ['cup', -.34, .20], ['pack', 1.35, -.4, -50, '#27313d'], ['bag', -1.34, .2, 80], ['shoes', .9, 1.3, 10, '#d8d5cc'], ['disc', -.95, 1.25]], who: [[-.66, -.60, 'Male_Adult_17', 'legs', 46], [.66, -.56, 'Female_Adult_03', 'picnic', -48], [.64, .66, 'Male_Adult_20', 'legs', -136], [-.62, .64, 'Female_Adult_15', 'grass', 138]] });
  s04.blankets = { kind: 'picnic', ...LONG, list };
  // No car comes under the lens, where the edge of the picture would cut it in two.
  s04.road = { kind: 'free', way: 'camera', r: 16, of: 'cars' };
}

// ---- Lands End at a quarter to six: the city's own visitors stand along the old sea wall
const s07 = {}; {
  // The tops of the broken walls as regions/lands-end/ruins.js has them; the ground of the city does not know them
  const top = (x, z, up, y, deep, wide = 1.7) => [{ at: [x, z], up, y, rise: 0, tread: .28, n: 1, wide, deep }], sea = [...top(-8305.55, 2474.3, 358.93, 5.73, 64), ...top(-8306.75, 2410, 358.28, 5.78, 23.5)], jetty = top(-8285.35, 2391.7, 180, 6.13, 7, 3.6);
  const stands = (name, who, does, x, z, faces, more) => { s07[name] = { kind: 'person', who, does, at: [x, '~0', z], faces, ...LONG, ...more }; }, walks = (name, who, walk, started, more) => { s07[name] = { kind: 'person', who, walk, lane: 0, half: .2, started, t: 0, ...LONG, ...more }; };
  // Two friends sit on the end of the outer wall with the sun in their faces and the sea below them
  stands('friend1', 'Female_Adult_03', 'legs', -8316.55, 2475.05, 256, { at: [-8316.55, 5.57, 2475.0], seed: 701 }); stands('friend2', 'Male_Adult_02', 'grass', -8316.8, 2475.7, 262, { at: [-8316.8, 5.56, 2475.68], seed: 702 });
  // On the sea wall a couple come back from the far end, on the jetty two look down into the water of the old pool
  walks('back1', 'Female_Adult_06', [[-8307.3, 2390], [-8306.35, 2410], [-8305.8, 2440]], 16, { stairs: sea, seed: 711 }); walks('back2', 'Male_Adult_09', [[-8307.9, 2390], [-8307.05, 2410], [-8306.5, 2440]], 16.3, { stairs: sea, seed: 712 });
  stands('water1', 'Business_Male_07', 'look', -8286.2, 2397.4, 206, { stairs: jetty, seed: 721 }); stands('water2', 'Female_Adult_09', 'point', -8285.1, 2397.6, 212, { stairs: jetty, seed: 722 });
  // The path above the ruins: some go out to the lookout, some come home from it
  const high = [[-8231, 2359], [-8238, 2352], [-8245, 2346], [-8253, 2342], [-8266, 2341], [-8275, 2342], [-8284, 2341], [-8291, 2340], [-8300, 2339], [-8310, 2338]], low = [[-8223, 2384], [-8229, 2380], [-8236, 2371], [-8242, 2367], [-8247, 2365], [-8259, 2364], [-8262, 2364], [-8277, 2359], [-8287, 2356], [-8294, 2356]], home = W => [...W].reverse();
  walks('out1', 'Female_Adult_14', high, 33, { seed: 731, lane: .4, half: .5, pace: 1.22 }); walks('out2', 'Male_Adult_07', high, 33.2, { seed: 732, lane: -.4, half: .5, pace: .81 }); walks('home1', 'Male_Adult_14', home(high), 24, { seed: 733, lane: .45, half: .5 }); walks('home2', 'Female_Adult_11', home(high), 24.5, { seed: 734, lane: -.4, half: .5 });
  walks('run', 'Sports_Female_02', home(high), 2, { gait: 'jog', seed: 735, lane: .2 }); walks('low1', 'Female_Adult_13', low, 52, { seed: 741, lane: .4, half: .5 }); walks('low2', 'Male_Adult_18', low, 52.3, { seed: 742, lane: -.4, half: .5 }); walks('low3', 'Male_Adult_01', home(low), 12, { carry: 'photo', seed: 743 });
}

// ---- Hyde and Lombard Street: the shot has its visitors already (cable.mjs); here is who waits for the cable car and who crosses behind it
const s02 = {
  stop1: { kind: 'person', who: 'Male_Adult_18', does: 'look', at: [-2.85, '~0', -65.75], faces: 205, gaze: 'cab', seed: 201, ...LONG },
  stop2: { kind: 'person', who: 'Female_Adult_04', does: 'phone', at: [-2.6, '~0', -65.05], faces: 238, seed: 202, ...LONG },
  stop3: { kind: 'person', who: 'Male_Adult_05', does: 'look', at: [-2.95, '~0', -67.6], faces: 196, gaze: 'cab', seed: 203, ...LONG },
  behind1: { kind: 'person', who: 'Female_Adult_15', walk: [[-4.9, -45], [-4.75, -54], [-4.7, -66], [-5.0, -84]], lane: 0, half: .2, started: 16.9, t: 0, pace: 1.2, seed: 211, ...LONG },
  behind2: { kind: 'person', who: 'Male_Adult_03', carry: 'bag', walk: [[-4.2, -45], [-4.05, -54], [-4.0, -66], [-4.4, -84]], lane: 0, half: .2, started: 17.3, t: 0, pace: 1.3, seed: 212, ...LONG },
};

// ---- The Music Concourse before the de Young on a morning at half past ten. Places by the axes of the concourse: u to the north-east, v to the south-east
const s06 = {}; {
  const walks = (name, who, uv, started, more) => { s06[name] = { kind: 'person', who, walk: uv.map(q => spot(...q)), lane: 0, half: .2, started, t: 0, ...LONG, ...more }; }, stands = (name, who, does, u, v, faces, more) => { const [x, z] = spot(u, v); s06[name] = { kind: 'person', who, does, at: [x, '~0', z], faces, ...LONG, ...more }; }, DOWN = 138.2, broad = STAIRS[0].flights.map(([v0, v1, y0, y1, n]) => ({ at: spot((STAIRS[0].u[0] + STAIRS[0].u[1]) / 2, v0), up: DOWN + 180, y: r2(y0 + (y1 - y0) / n), rise: (y1 - y0) / n, tread: Math.abs(v1 - v0) / n, n, wide: STAIRS[0].u[1] - STAIRS[0].u[0] })); // DOWN: the way down the broad steps
  // Two friends come along the walk from the right, 25 to 14 m from the lens
  walks('friend1', 'Female_Adult_06', [[-10, -44.9], [-100, -44.9]], 23.4, { seed: 601, gaze: 'p-friend2' }); walks('friend2', 'Female_Adult_13', [[-10, -45.75], [-100, -45.75]], 23.2, { seed: 602 });
  // A class comes down the broad steps: two and two, a father last; the teacher is down already and waits until all are there
  walks('child1', 'Female_Child_01', [[-50.9, -66], [-50.9, -57.8], [-50.9, -46.2], [-58, -45]], 10.4, { stairs: broad, pace: 1.1, seed: 611 }); walks('child2', 'Male_Child_01', [[-50.1, -66], [-50.1, -57.8], [-50.1, -46.2], [-58, -44.6]], 10.1, { stairs: broad, pace: .95, seed: 612 });
  walks('child3', 'Female_Child_02', [[-50.7, -69], [-50.7, -57.8], [-50.7, -46.2], [-58, -45]], 11.2, { stairs: broad, pace: .98, seed: 613 }); walks('child4', 'Male_Child_02', [[-49.9, -69], [-49.9, -57.8], [-49.9, -46.2], [-58, -44.6]], 11.0, { stairs: broad, pace: .9, seed: 614 });
  walks('father', 'Male_Adult_05', [[-50.3, -72], [-50.3, -57.8], [-50.3, -46.2], [-58, -45]], 12, { stairs: broad, pace: .87, seed: 615, carry: 'bag' }); stands('teacher', 'Female_Adult_11', 'talk', -51.9, -47.3, 325, { seed: 616, gaze: 'p-child1' });
  // A student of music has sat down in the grass beside the walk, the violin at hand, and watches the class. The strip of lawn lies 0.4 m above the walk and ends at v = -42.9: farther out her feet would hang in the air
  s06.grass = { kind: 'picnic', ...LONG, list: [blanket(s06, 'student', [...spot(-46, -41.6), 285], { seed: 64, things: [['violin', -.66, .06, 9], ['cup', .42, .36, 0, '#e4ddcf']], who: [[0, 0, 'Female_Adult_12', 'grass', 0, { gaze: 'p-child2' }]] })] };
  // On the benches of the promenade: two in talk, one with a telephone; before them two come from the museum
  const bench = (name, who, does, u, more) => { const [x, z] = spot(u, -62.66); s06[name] = { kind: 'person', who, does, at: [x, '~.43', z], faces: DOWN, drop: .43, on: { back: .17, wide: 1.8 }, ...LONG, ...more }; };
  bench('bench1', 'Male_Adult_14', 'sittalk', -37.65, { seed: 621 }); bench('bench2', 'Female_Adult_09', 'sitlisten', -36.8, { seed: 622 }); bench('bench3', 'Male_Adult_18', 'sitphone', -30.3, { seed: 623 }); bench('bench4', 'Female_Adult_17', 'sitphone', -64.3, { seed: 624 });
  walks('museum1', 'Male_Adult_03', [[-40, -59.7], [-90, -59.7]], 2, { pace: 1.22, seed: 631 }); walks('museum2', 'Female_Adult_14', [[-40, -60.5], [-90, -60.5]], 2.2, { pace: .88, seed: 632 }); walks('reader', 'Male_Adult_16', [[-78, -60.9], [-20, -60.9]], 12, { carry: 'text', seed: 633 });
}

export const people = { '02': s02, '04': s04, '06': s06, '07': s07 };
export default people;
