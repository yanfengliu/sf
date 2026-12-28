// Fronts above Harvest Street. A continuous modelled bank, 1.7 to
// 2.1 m high here, leaves five doors on the high side. The steps
// and paired landings are fits to the model. Local metres along
// the retaining wall, then out towards the middle of the road.
const x0 = 555.4375, z0 = 11195.53125, ux = .9701425, uz = .2425356;
export function along([x, z]) {
  return (x - x0) * ux + (z - z0) * uz;
}
export function at(u, d) {
  const v = 1.115 - .01455 * u + d;
  return [x0 + ux * u + uz * v, z0 + uz * u - ux * v];
}
const height = u => 25.69 - .03 * u;
const areas = [], walls = [], steps = [];
const stone = { stone: 'concrete', colour: '#aca697', size: [1.35, 1.35], turn: 14.85 };
const guard = { thick: .14, pave: { stone: 'concrete', colour: '#afa99b', size: 0 },
  rail: { high: .79, colour: '#303c41' },
  cap: { high: .07, out: .018, pave: { stone: 'concrete', colour: '#cbc4b4' } } };
export const fronts = [
  // Left and right edge of the landing, risers, height of pavement.
  [-26.87, -21.8, 10, 24.793],
  [-.82, .9, 11, 23.938],
  [15.34, 20.95, 12, 23.39],
];
for (const [a, b, n, foot] of fronts) {
  const start = a - .29 * n, head = height(a);
  const ring = [at(a, -.22), at(a, 1.55), at(b, 1.55), at(b, -.22)];
  areas.push({ name: 'Harvest landing', ring, clip: true, pave: stone,
    y: [[...ring[0], head], [...ring[1], head], [...ring[2], height(b)]] });
  // Tuck the last tread under the landing. A shared edge alone
  // can leave a hairline fall after packing at this distance.
  steps.push({ line: [at(start, .85), at(a + .035, .85)], wide: 1.23, n, foot, head: head - .007, colour: '#bfb8aa' });
  // A low wall and rail on the exposed side, with a return at
  // the end of the landing. Leave the whole wall-side approach open.
  walls.push({ ...guard, line: [at(start, 1.54), at(a, 1.54), at(b, 1.54), at(b, -.09)],
    top: [foot + .25, head + .25, height(b) + .25, height(b) + .25] });
  walls.push({ ...guard, line: [at(start, .16), at(a, .16)], top: [foot + .25, head + .25] });
}
export default { areas, walls, steps };
