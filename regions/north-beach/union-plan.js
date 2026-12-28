// Union Square in its own axes: u runs east along Geary Street, v south, both in metres from the Dewey Monument; heights above the sea. Read by ground.js, trees.js, famous.js and square.js.
// Measured in the laser scan of 2023: levels, walls and lamps good to about 0.1 m, the bands of the paving from the brightness of its points. North and south, east and west mirror each other almost everywhere.
export const AT = [1068.88, 1498.21], TURN = 9.42 * Math.PI / 180;
const c = Math.cos(TURN), s = Math.sin(TURN), cm = v => Math.round(v * 100) / 100;
export const world = (u, v) => [cm(AT[0] + u * c + v * s), cm(AT[1] - u * s + v * c)];
export const PLAZA = 23.75; // the level field around the monument

const GREY = { stone: 'granite', colour: '#5f6062', size: [0.9, 0.9], turn: -9.42, vary: 0.3 }, DARK = { ...GREY, colour: '#444b50' }, BEIGE = { ...GREY, colour: '#87786a', vary: 0.35 }, STEP = { stone: 'granite', colour: '#937c68', size: [1.5, 0.45], turn: -9.42, vary: 0.3 };
const BLACK = { stone: 'granite', colour: '#30353a', size: [1.4, 0.8], turn: -9.42, gloss: 0.6, vary: 0.25 }, SOIL = { stone: 'mulch' }, RISER = { stone: 'granite', colour: '#87705c', size: 0 }, RAMP = { stone: 'concrete', colour: '#77756f', size: 0 };
const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], fan = ([u, v], r, a0, a1, n = 14) => [[u, v], ...Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [u + r * Math.cos(a), v + r * Math.sin(a)]; })];
const area = (name, ring, y, pave, edge) => ({ name: `Union Square, ${name}`, ring: ring.map(p => world(...p)), clip: true, ...(y == null ? {} : { y: typeof y === 'number' ? y : y.map(([u, v, h]) => [...world(u, v), h]) }), pave, ...(edge ? { edge } : {}) });
// Stairs as treads that lie on each other, the lowest first. ring(k): everything from the upper edge down to the front of tread k; n risers from the height h0 to h1
const flight = (name, ring, n, h0, h1, pave = STEP) => Array.from({ length: n - 1 }, (_, i) => n - 1 - i).map(k => area(name, ring(k), cm(h0 + (h1 - h0) * k / n), pave, RISER));
const bed = (name, ring, inner, top, soil = SOIL, low = 0.12) => [area(name + ', wall', ring, top, BLACK, BLACK), area(name, inner, typeof top === 'number' ? top - low : top.map(([u, v, h]) => [u, v, h - low]), soil, BLACK)], pen = (name, u0, v0, u1, v1, top, soil, low, t = 0.35) => bed(name, box(u0, v0, u1, v1), box(u0 + t, v0 + t, u1 - t, v1 - t), top, soil, low);

const arch = ([u, v], r, a0, a1, n = 6) => fan([u, v], r, a0, a1, n).slice(1), round = (name, ring, top, soil, low = 0.12, t = 0.35) => { const m = [0, 1].map(k => ring.reduce((q, p) => q + p[k], 0) / ring.length); return bed(name, ring, ring.map(p => { const l = Math.hypot(p[0] - m[0], p[1] - m[1]); return [p[0] + (m[0] - p[0]) * t * 1.35 / l, p[1] + (m[1] - p[1]) * t * 1.35 / l]; }), top, soil, low); };

// the four corners: middle of each fan
export const FAN = { nw: [-45.3, -24.5], ne: [45.3, -24.5], se: [45.35, 24.4], sw: [-45.3, 24.5] };
export const SE = { r: [4.5, 6.3, 7.3, 9.8, 10.7, 13.1], h: [22.12, 21.37, 20.32, 19.27], n: [5, 7, 7] }; // three flights in a quarter circle: radii where each begins and ends, heights between them
const outline = [[60.6, 34.5], [56, 39.3], [-56, 39.3], [-60.6, 34.5], [-60.6, -34.5], [-56, -39.3], [56, -39.3], [60.6, -34.5]];
const arcs = (name, at, r0, r1, n, h0, h1, a0, a1, from = null) => flight(name, k => { const h = h0 + (h1 - h0) * k / n, [b0, b1] = from ? from(h) : [a0, a1]; return fan(at, r0 + (r1 - r0) * k / (n - 1), b0, b1); }, n, h0, h1);
// The Geary walk falls to the south as well as to the east. Sample both
// long edges so the profile meets the garden paths and stair landings.
const walk = [
  [-48, 23.06, 22.96], [-42, 23.09, 23], [-32, 23.04, 22.96], [-19, 22.88, 22.77],
  [-11, 22.76, 22.68], [0, 22.64, 22.57], [11.4, 22.51, 22.43], [16.4, 22.46, 22.37],
  [22.7, 22.38, 22.33], [38.6, 22.21, 22.17], [45.4, 22.14, 22.1],
].flatMap(([u, a, b]) => [[u, 21.1, a], [u, 25.2, b]]);

// Inside the lawn gaps the two sets of steps start together. The
// pavement slopes east, so one has six risers at its foot, one eight.
const garden = (u, n, foot) => {
  const span = (a, b) => box(u - 0.8, a, u + 0.8, b);
  const level = (a, b, top, low) => area('garden path', span(a, b),
    [[u - 0.8, a, top], [u + 0.8, a, top], [u - 0.8, b, low], [u + 0.8, b, low]], BEIGE, RISER);
  return [
    level(25.2, 28.57, u < -25 ? 22.93 : 22.75, 22.67),
    ...flight('garden steps', k => span(28.57, 28.57 + k * 0.32), 2, 22.67, 22.34),
    level(28.89, 31.72, 22.34, 22.28),
    ...flight('garden steps', k => span(31.72, 31.72 + k * 0.31), 4, 22.28, 21.65),
    level(32.65, 36.04, 21.65, 21.58),
    ...flight('garden steps', k => span(36.04, 36.04 + k * 0.31), n, 21.58, foot),
  ];
};

export const areas = [
  area('sidewalks', outline, null, GREY),
  // north: two groves with a mound of lawn, ramps of the garage, stair down to it, places under a tree each
  area('north-west lawn', box(-40, -38.6, -18.5, -25.1), [[-36, -38, 25.35], [-30, -38, 25.15], [-24, -38, 25.0], [-36, -32, 25.89], [-30, -32, 26.0], [-24, -32, 25.95], [-36, -26, 24.96], [-30, -26, 25.16], [-24, -26, 25.36]], 'lawn', { stone: 'granite' }),
  area('north-east lawn', box(18.9, -38.6, 40.3, -25.1), [[24, -38, 23.62], [30, -38, 23.45], [36, -38, 23.3], [24, -32, 24.53], [30, -32, 24.33], [36, -32, 23.89], [24, -26, 24.77], [30, -26, 24.38], [36, -26, 23.88]], 'lawn', { stone: 'granite' }),
  area('place under the trees', box(-10.2, -38.6, 10.6, -25.1), [[-10, -38, 24.4], [-6, -36, 24.68], [-6, -30, 25.08], [6, -36, 24.5], [6, -30, 25.02], [10, -38, 23.95]], GREY, { stone: 'granite' }),
  area('promenade', box(-45.6, -25.1, 46, -21.2), [[-46, -24, 24.84], [-42, -22, 24.76], [-36, -24, 24.85], [-30, -23, 25.08], [-24, -23, 25.3], [-15, -23, 25.42], [0, -23, 25.16], [15, -23, 25.18], [24, -23, 24.8], [30, -23, 24.4], [36, -23, 23.96], [42, -23, 23.62], [46, -23, 23.55]], GREY),
  area('garage, west ramp to Post Street', box(-18.4, -38.7, -10.4, -25.3), [[-18, -38, 24.55], [-10.4, -38, 24.3], [-14, -26, 22.95]], RAMP, { stone: 'granite', colour: '#6f7376' }), area('garage, east ramp to Post Street', box(10.8, -38.7, 18.7, -25.3), [[11, -38, 23.72], [18.7, -38, 23.5], [14, -26, 22.25]], RAMP, { stone: 'granite', colour: '#6f7376' }),
  area('stair to the garage, floor', box(-2.1, -38.6, 3.6, -30.1), 21.9, RAMP, { stone: 'granite', colour: '#6f7376' }), ...flight('stair to the garage', k => box(-1.8, -37.6, 3.3, -37.6 + k * 0.33), 15, 24.2, 21.9, RAMP),
  // north-west corner: three steps down from the street beside the bed of flowers; north-east: up from Stockton Street
  area('north-west corner', fan(FAN.nw, 14.4, 180, 270), [[-59, -38, 25.75], [-48, -38, 25.56], [-59, -32, 25.45], [-47, -31, 25.4], [-59, -25, 25.08], [-52, -25, 24.96]], GREY),
  area('north-west corner, first step', fan(FAN.nw, 6.2, 213, 270), 25.23, STEP, RISER), area('north-west corner, second step', fan(FAN.nw, 5.7, 213, 270), 25.07, STEP, RISER), area('north-west corner, floor', fan(FAN.nw, 5.2, 180, 270), [[-45.5, -29.5, 24.9], [-50.4, -25, 24.93], [-45.5, -24.6, 24.84]], GREY),
  area('north-east corner', fan(FAN.ne, 14.4, 270, 303), [[45.5, -38.9, 22.75], [45.5, -33, 23.2], [52.5, -35.5, 22.75], [50, -31, 23.4], [45.5, -27, 23.5]], GREY),
  ...arcs('north-east corner, steps', FAN.ne, 10.3, 13, 11, 23.42, 21.75, 303, 360, h => [Math.max(303, 360 - (h - 21.65) * 52), 360]), area('north-east corner, floor', fan(FAN.ne, 10, 270, 360), [[45.5, -34, 23.12], [50.5, -32.5, 23.3], [48, -28, 23.48], [55, -25, 23.42], [46, -25, 23.52]], GREY),
  // west: floor of the pergola, five steps down from it, the ramp around it, the level way in from Powell Street
  area('west entrance', box(-59.9, -5.3, -37.4, 5.6), [[-59.9, -5, 23.95], [-59.9, 5, 23.33], [-54, -4, 23.84], [-54, 4, 23.6], [-48, 0, 23.78], [-42, 0, 23.85], [-37.4, 0, 23.79]], GREY),
  area('upper terrace, west end', box(-45.6, -21.2, -37.2, -15.8), 24.76, GREY), area('ramp around the pergola', box(-43.5, -15.8, -37.2, -3.5), [[-43.5, -15.8, 24.76], [-37.2, -15.8, 24.74], [-40, -3.5, 23.86]], GREY), ...flight('steps below the pergola', k => box(-49.2, -7, -43.5, -7 + k * 0.4), 5, 24.66, 23.92), area('north-west pergola, floor', box(-53.3, -17.6, -43.5, -7), 24.66, GREY, { stone: 'granite', colour: '#6f7376' }),
  area('south-west pergola, floor', box(-53.3, 5.6, -37.4, 15.3), 23.71, GREY), area('south-west pergola, garden', box(-59.6, 7.6, -43, 24.2), [[-59, 9, 23.45], [-43, 9, 23.7], [-59, 23, 23.35], [-43, 23, 23.55]], 'lawn', BLACK), area('south-west pergola, paving', box(-53.3, 5.6, -43, 18), 23.72, GREY),
  // the plaza with its bands of light granite; terrace, stage and the two ramps north of it
  area('plaza', box(-37.4, -13.8, 37.5, 15.2), [[-37.4, -13.8, 23.77], [37.5, -13.8, 23.77], [0, 0, 23.79], [-37.4, 15.2, 23.66], [37.5, 15.2, 23.66]], GREY), area('plaza, west field', box(-36.6, -9.9, -13.6, 15.2), null, DARK), area('plaza, east field', box(13.8, -9.9, 36.7, 15.2), null, DARK), area('plaza, middle', box(-13.6, -9.9, 13.8, 15.2), null, BEIGE),
  ...[-11.4, -6.1, -0.8, 4.6, 9.9].flatMap(v => [area('band', box(-36.6, v, -13.6, v + 1.55), null, BEIGE), area('band', box(13.8, v, 36.7, v + 1.55), null, BEIGE)]), ...[-5.9, 4.6, 10].map(v => area('band', box(-13.6, v, 13.8, v + 1.4), null, DARK)),
  ...flight('steps of the upper terrace', k => { const t = 0.34 * k, h = 24.72 - 0.158 * k; return [[-37.2, -15.5], [-28.4, -15.5], [-28.4, -15.5 + t], [-37.2 + t, -15.5 + t], [-37.2 + t, cm(-14 + (24.72 - h) / 0.084)], [-37.2, cm(-14 + (24.72 - h) / 0.084)]]; }, 6, 24.72, 23.77), // they turn the corner and run out where the ramp beside them has come down
  area('upper terrace', box(-37.2, -21.2, -12.4, -15.5), [[-37.2, -21, 24.76], [-37.2, -15.5, 24.72], [-12.4, -17, 24.87]], GREY), area('west ramp to the stage', box(-28.4, -15.5, -12.4, -12.4), [[-28.4, -15.5, 23.79], [-28.4, -12.4, 23.79], [-12.4, -14, 24.87]], DARK, DARK),
  area('east ramp to the stage', box(12.6, -17.3, 30.5, -12.4), [[12.6, -15, 24.87], [30.5, -17.3, 23.79], [30.5, -12.4, 23.79]], DARK, DARK), ...[[-12.4, -7], [7, 12.6]].flatMap(([a, b]) => flight('steps of the stage', k => box(a, -11.5, b, -11.5 + k * 0.33), 7, 24.87, 23.78)), ...[2, 1].map(k => area('seat steps of the stage', box(-7, -11.5, 7, -11.5 + k * 0.95), cm(24.87 - 0.363 * k), DARK, DARK)), area('stage', box(-12.4, -21.2, 12.6, -11.5), 24.87, GREY, RISER),
  // hedges and shrubs between promenade and terraces
  ...pen('west hedge', -37.2, -21.2, -8, -17.4, [[-37, -21, 25.2], [-37, -18, 25.2], [-8, -20, 25.5]]), ...pen('east hedge', 8.2, -21.2, 37.4, -17.4, [[8.2, -20, 25.5], [18, -20, 25.3], [37.4, -21, 24.35], [37.4, -18, 24.35]]),
  // east: floor of the two pavilions, the stairs to Stockton Street between them, planted terraces in walls of black granite
  area('east side', box(37.5, -18.6, 53.8, 18.4), 23.75, GREY), ...pen('terrace on Stockton Street, north', 53.6, -18, 59.8, -3, 22.7), ...pen('upper terrace on Stockton Street, north', 53.6, -18, 57.4, -3, 23.95), ...pen('terrace on Stockton Street, south', 53.6, 3, 59.8, 18.4, 22.3), ...pen('upper terrace on Stockton Street, south', 53.6, 3, 57.4, 18.4, 23.95),
  area('east stairs, foot', box(49.6, -2.8, 59.8, 2.8), [[53, 0, 22.12], [56, -2.8, 22.02], [56, 2.8, 22.02]], GREY), ...flight('east stairs, lower flight', k => box(55.9, -2.8, 55.9 + k * 0.36, 2.8), 9, 22.02, 20.68), ...flight('east stairs, upper flight', k => box(49.7, -2.8, 49.7 + k * 0.33, 2.8), 11, 23.75, 22.12),
  // south: the walk, planters with the steps between them, stair in the east, ramp in the west
  area('south walk', box(-48, 21.1, 45.4, 25.2), walk, GREY),
  // The lower landing reaches the walk. Both it and the first step
  // share the same edge with their neighbour, including the last riser.
  area('centre, head', box(-4.6, 15.2, 4.7, 15.91), 23.66, DARK),
  ...flight('upper steps to the walk', k => box(-4.6, 15.91, 4.7, 15.91 + k * 0.46), 3, 23.66, 23.16),
  area('landing', box(-4.6, 16.83, 4.7, 19.71), [[-4.6, 16.83, 23.16], [4.7, 16.83, 23.16], [0, 19.71, 23.11]], DARK),
  ...flight('lower steps to the walk', k => box(-4.6, 19.71, 4.7, 19.71 + k * 0.46), 3, 23.11, 22.64),
  area('centre, foot', box(-4.6, 20.63, 4.7, 21.1), 22.64, GREY),
  ...pen('west planter', -36.6, 15.2, -4.6, 21.1, [[-36, 15.5, 24.08], [-5, 15.5, 24.02], [-20, 21, 23.42]]), ...pen('east planter', 4.7, 15.2, 36.8, 21.1, [[5, 15.5, 24.02], [36, 15.5, 24.02], [20, 21, 22.98]]),
  area('ramp to the walk', box(-43, 15.2, -36.95, 21.2), [[-43, 15.2, 23.7], [-37, 15.2, 23.68], [-40, 21.2, 23.05]], GREY, BLACK), area('foot of the stair', box(37.15, 19.78, 41.9, 21.1), 22.21, GREY), ...flight('stair to the walk', k => box(37.15, 16, 41.9, 16 + k * 0.42), 10, 23.7, 22.2), area('head of the stair', box(37.15, 15.1, 45.4, 16), 23.72, GREY), ...pen('bed beside the stair', 41.9, 16, 46, 21.2, 23.9),
  // gardens on three levels down to Geary Street
  area('south-west garden, foot', box(-40.1, 25.2, -11.2, 37.3), [[-40, 33, 21.55], [-11.2, 33, 21.5], [-25, 37.3, 21.5]], BEIGE, BLACK), area('south-west garden, middle', box(-40.1, 25.2, -11.2, 32.4), 22.14, BEIGE, BLACK), area('south-west garden, top', box(-40.1, 25.2, -11.2, 29.4), [[-40, 25.2, 22.96], [-11.2, 25.2, 22.68], [-25, 29.4, 22.74]], BEIGE, BLACK),
  ...[[-39.8, -33], [-31.2, -20.2], [-18.3, -11.5]].flatMap(([a, b]) => [area('lawn', box(a, 25.7, b, 29.1), [[a, 25.7, 23.02 - (a + 40) * 0.0095], [b, 25.7, 23.02 - (b + 40) * 0.0095], [a, 29.1, 22.86]], 'lawn', { stone: 'granite' }), area('lower lawn', box(a, 32.9, b, 36.9), 21.68, 'lawn', { stone: 'granite' })]),
  ...garden(-32.1, 6, 20.66), ...garden(-19.25, 8, 20.38),
  area('south-east garden, foot', box(11.4, 25.2, 22.7, 37.3), 21.05, BEIGE, BLACK), area('south-east garden, middle', box(11.4, 25.2, 22.7, 32.8), 21.7, BEIGE, BLACK), area('south-east garden, top', box(11.4, 25.2, 22.7, 28.8), 22.34, BEIGE, BLACK), ...[[11.7, 15.2], [17.6, 22.4]].flatMap(([a, b]) => [area('lawn', box(a, 25.7, b, 28.5), 22.46, 'lawn', { stone: 'granite' }), area('lawn', box(a, 29.3, b, 32.5), 21.82, 'lawn', { stone: 'granite' }), area('lawn', box(a, 33.3, b, 36.9), 21.17, 'lawn', { stone: 'granite' })]),
  ...flight('garden steps', k => box(15.6, 28.8, 17.2, 28.8 + k * 0.33), 4, 22.34, 21.7), ...flight('garden steps', k => box(15.6, 32.8, 17.2, 32.8 + k * 0.33), 4, 21.7, 21.05), ...flight('garden steps', k => box(15.6, 35.9, 17.2, 35.9 + k * 0.31), 10, 21.05, 19.65),
  area('garage, mouth on Geary Street', box(-10.95, 25.4, 11.15, 39), [[-10.9, 26, 19.46], [11.1, 26, 19.38], [-10.9, 38.8, 20.0], [11.1, 38.8, 19.66]], RAMP, { stone: 'granite', colour: '#7a6a60', size: [1.5, 0.8] }),
  // Carry the pedestrian walk over the head of the ramp. Its thin
  // edge hangs above the portals. The soffit and descending floor
  // in square.js close the space beneath it.
  { ...area('garage, lid over the Geary ramps', box(-10.95, 24.82, 11.15, 25.46), walk, GREY, GREY), hang: .32 },
  // corners in the south: the great stairs at Geary and Stockton Street, steps to Powell Street
  ...arcs('great stairs, lower flight', FAN.se, SE.r[4] + 0.05, SE.r[5], 7, SE.h[2], SE.h[3], 0, 90), area('great stairs, lower landing', fan(FAN.se, SE.r[4], 0, 90), SE.h[2], GREY, RISER), ...arcs('great stairs, middle flight', FAN.se, SE.r[2] + 0.05, SE.r[3], 7, SE.h[1], SE.h[2], 0, 90), area('great stairs, upper landing', fan(FAN.se, SE.r[2], 0, 90), SE.h[1], GREY, RISER), ...arcs('great stairs, upper flight', FAN.se, SE.r[0] + 0.05, SE.r[1], 5, SE.h[0], SE.h[1], 0, 90), area('great stairs, head', fan(FAN.se, SE.r[0], 0, 90), SE.h[0], GREY, RISER),
  area('south-west corner', fan(FAN.sw, 14.4, 140, 180), [[-59.5, 25, 22.2], [-57, 33.5, 21.75], [-52, 30, 22.5], [-48, 25, 22.95]], GREY), ...arcs('south-west corner, steps', FAN.sw, 10.4, 12.9, 10, 22.6, 21.05, 90, 140, h => [90, Math.min(140, 90 + (h - 20.95) * 55)].sort((a, b) => a - b)), area('south-west corner, floor', fan(FAN.sw, 10.2, 90, 180), [[-46, 25, 22.98], [-46, 34, 22.6], [-55, 25, 22.55], [-53, 31, 22.5]], GREY),
  // beds of the palms in walls of black granite, and the pointed beds of flowers
  ...round('palm bed, north-west', [[-40, -25.2], ...arch([-42.2, -28.2], 3, 90, 180), [-45.3, -38.7], [-40, -38.7]], [[-45, -38, 26.35], [-40, -38, 26.35], [-43, -26, 25.75]], 'lawn'), ...round('palm bed, west', [[-59.9, -24.4], ...arch([-48.4, -21.5], 2.9, -90, 90), [-59.9, -18.6]], [[-59.9, -24, 25.85], [-59.9, -19, 25.7], [-46, -22, 25.6]]), ...pen('palm bed, north-east', 40.3, -38.7, 45.3, -25.2, 24.2, 'lawn'), ...pen('palm bed, east', 46, -24.3, 59.8, -18, 23.95),
  ...pen('palm bed, south-west', -45.1, 25.2, -40.1, 38.8, 22.98), ...pen('palm bed, south-east', 40.25, 25.2, 45.3, 38.4, [[41, 26, 22.5], [45, 26, 22.5], [43, 38, 20.6]]), ...pen('palm bed on the great stairs', 45.4, 18.4, 59.8, 24.3, [[46, 19, 23.4], [46, 24, 23.2], [52, 19, 22.9], [59.8, 21, 21.2]]),
  ...[[[-58.4, -30.2], [-57, -32.9], [-48.7, -26.7]], [[51.5, -37.1], [53.7, -36.3], [48.3, -29.6]], [[-58.6, 30], [-56.8, 33.2], [-49.3, 26.7]]].flatMap((t, i) => { const m = [0, 1].map(k => (t[0][k] + t[1][k] + t[2][k]) / 3); return bed('bed of flowers', t, t.map(p => [m[0] + (p[0] - m[0]) * 0.72, m[1] + (p[1] - m[1]) * 0.72]), [26.05, 23.85, 22.95][i], { stone: 'soil' }, 0.06); }),
];
export const drop = [{ ring: outline.map(p => world(...p)), what: ['steps', 'paths', 'lots', 'pits'] }];

// ---- what grows: [u, v, height, radius]. Palms, planes and the dark trees measured in the scan, shrubs by photographs
const hedge = (u0, u1, v, h, r, step) => Array.from({ length: Math.floor((u1 - u0) / step) + 1 }, (_, i) => [u0 + i * step, v + 0.12 * Math.sin(i * 2.4), h * (1 + 0.16 * Math.sin(i * 1.9 + v)), r * (1 + 0.12 * Math.cos(i * 2.9 + v))]), bank = (u, v0, v1, h, r, step) => hedge(v0, v1, u, h, r, step).map(([a, b, ...q]) => [b, a, ...q]);
export const TREES = {
  phoenix: [[-44, -28.5, 8.8, 4.2], [-48.7, -21.4, 8.2, 4.4], [43.3, -36.7, 10.6, 3.9], [42.7, -27.9, 11.7, 4.5], [49.3, -22, 10.4, 4], [57.4, -21.7, 10.3, 4.4], [49.1, 21.7, 10.8, 4.2], [57.1, 22.6, 11.2, 4.2], [42.7, 28.2, 10.5, 4.4], [42.9, 36.7, 10.4, 3.8], [-57.7, 21.8, 12.1, 4.6], [-48.6, 21.8, 12.1, 4.5], [-42.7, 27.6, 12.4, 4.3], [-42.4, 36.9, 8.1, 4.5], [-42.5, -36.4, 3.3, 2], [-57.2, -21.7, 3.2, 2]],
  plane: [[-35, -34.7, 12.3, 3.7], [-35.4, -29.2, 11.8, 3.6], [-29, -35, 11, 3.6], [-28.6, -29.6, 13.2, 3.7], [-23, -34.2, 12.2, 3.5], [-23, -29.5, 13.8, 3.8], [23.7, -34.6, 12.3, 3.6], [23.5, -30, 13.6, 3.7], [29.5, -35, 11.2, 3.6], [29.5, -30, 13.3, 3.7], [36.3, -34.2, 15.2, 4], [36, -29.2, 13.2, 3.7]],
  ficus: [[-7.1, -30.1, 6.8, 4.2], [7.9, -29.8, 5.7, 3.9], [-58, -13.2, 6.3, 4.2], [-58.2, 11.3, 6.1, 4]],
  pittosporum: [[-35.8, 27.2, 3, 2.3], [-25.6, 27.2, 3.1, 2.9], [-15.6, 27, 3.1, 2.6], [-35.7, 34.4, 3.1, 2.3], [-25.6, 34.4, 3.4, 3], [-15.3, 34.6, 2.8, 2.5], ...[-21.9, -16.3, -10.7, 10.7, 16.5, 21.9].map((u, i) => [u, -19.7, [4, 3.4, 3.8, 3.5, 3.3, 3.7][i], 2.3])],
  olive: [[13.4, 27.1, 2.5, 1.2], [20, 27.1, 2.6, 1.3], [13.4, 30.9, 2.3, 1.1], [20, 30.9, 2.4, 1.2], [13.4, 35, 2.2, 1.1]],
  shrub: [...hedge(-36.4, -25, -20.1, 1.35, 0.95, 0.95), ...hedge(25, 36.8, -20.1, 1.35, 0.95, 0.95), ...hedge(-35, -9, -18.2, 0.6, 0.6, 1.7), ...hedge(9.5, 36, -18.2, 0.6, 0.6, 1.7), ...hedge(-35, -6, 17, 1.2, 1, 2.3), ...hedge(-34.6, -6, 19.4, 1.9, 1.25, 3.1), ...hedge(6, 36, 17, 1.1, 0.95, 2.3), ...hedge(6.2, 36, 19.5, 1.5, 1.1, 3),
    ...bank(58.6, -16.6, -4, 1, 0.8, 1.6), ...bank(55.6, -16.6, -4, 1.4, 0.95, 1.9), ...bank(58.6, 4.4, 17, 1, 0.8, 1.6), ...bank(55.6, 4.4, 17, 1.4, 0.95, 1.9), ...hedge(46.4, 58.8, 23.5, 0.8, 0.7, 1.55), ...hedge(46.6, 58, 19.4, 1, 0.8, 2.1), ...hedge(41.2, 44.6, 32.4, 0.9, 0.75, 1.5), ...bank(-44, 12.4, 19.5, 0.9, 0.6, 1.5), ...hedge(-58.4, -47, -19.9, 0.9, 0.8, 1.7), ...hedge(-44.4, -41, 32, 0.9, 0.75, 1.5), ...hedge(42.4, 45, 18.6, 1.3, 1, 1.3)],
};

// ---- what stands on it: [u, v, floor]
const walkway = u => cm(23.07 - (u + 42) * 0.0108);
export const DISCS = [[-36.2, -18.4, 24.77], [36.6, -16.6, 23.75], [-36.15, 14.6, 23.66], [36.15, 14.6, 23.66], ...[-30, -20.9, 11.5, 20.7, 29.8, 37.5].map(u => [u, 24.8, walkway(u)]), [-47.2, -18.1, 24.4], [47.4, -17.4, 23.75], [-46.8, 25.7, 22.95], [44.9, 15.6, 23.72], [39.4, 26.1, 22.29]];
export const MASTS = [[-20.5, 12.25], [-8.3, 12.25], [8.3, 12.25], [20.5, 12.25]];
export const TABLES = [-24.9, -19.6, -14, 14.6, 20.5, 26].flatMap((u, i) => [-2.3, 2.7, 8].map((v, k) => [u, v, 23.77, (i * 3 + k * 5) % 7])); // last: what kind of parasol and how many chairs
export const HEARTS = [[50.6, 35.6, 0.75, 'bay'], [-48.9, -36.2, -2.36, 'poppies'], [-49.7, 34.3, -0.75, 'fog'], [56.3, -31, 2.36, 'stripes']], PLINTHS = [[50.6, 35.6, 20.75], [52.2, 30.6, 21.55], [-48.9, -36.2, 26.75], [-50.6, -31.9, 26.45], [-49.7, 34.3, 23.55], [56.3, -31, 23.85]]; // tops of the plinths
export const PAVILIONS = {
  ne: { street: [[46.9, -18.5], [53.6, -16.8], [53.6, -3.1], [42, -5.1]], curve: [[42, -5.1], [43, -9.1], [44.5, -13.8], [46.9, -18.5]], low: [53.75, -12, 56.1, -5.2], cafe: true },
  se: { street: [[42.2, 5.2], [53.4, 3.2], [53.3, 16.1], [47.3, 18.4]], curve: [[47.3, 18.4], [46.2, 17], [44.5, 13.2], [42.7, 7.9], [42.2, 5.2]], low: [53.55, 5.2, 56.3, 18.2], cafe: true },
  nw: { street: [[-42.1, -5.1], [-53.1, -2.7], [-53.2, -17], [-46, -17]], curve: [[-46, -17], [-44, -12.6], [-42.1, -5.1]], low: [-57, -17.4, -53.35, -4.4] },
  sw: { street: [[-45.6, 17.6], [-49.2, 17.9], [-53.3, 15.9], [-53.3, 2.9], [-42.1, 5.3]], curve: [[-42.1, 5.3], [-43.3, 11.2], [-45.6, 17.6]], low: [-57.4, 5.6, -53.45, 12] },
};
export const CAFES = [[[47.7, -16.6], [52.6, -15.4], [52.6, -4.6], [44.2, -6.1], [45, -9.4], [46.3, -13.2]], [[44, 6.2], [52.4, 4.7], [52.3, 15.3], [47.9, 16.9], [46.3, 13], [44.6, 8.1]]];
