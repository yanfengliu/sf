// Saints Peter and Paul: where it stands, from the laser scan of 2023. In its own axes x runs to the right as one looks at the front from Washington Square, z towards the square, z = 0 is the face of the front; heights are metres above the sea.
export const X = 826.006, Z = 7.813, TURN = 0.1668;
const c = Math.cos(TURN), s = Math.sin(TURN);
export const world = (x, z) => [X + x * c + z * s, Z - x * s + z * c];
// Axes of the two towers, and the walls of the long house behind them: half its width before and behind the bend, and how far back it goes.
export const TOWER = [10.36, -4.26], HOUSE = { x0: 14.55, x1: 15.7, bend: 24.6, back: 47.84 }, SACRISTY = { x: 26.2, v0: 37.55 };
const { x0, x1, bend, back } = HOUSE, rear = [[14.87, 0.32], [14.87, -8.8], [x0, -8.8], [x0, -bend], [x1, -bend], [x1, -back], [11.3, -back], [11.3, -49.3], [-11.3, -49.3], [-11.3, -back], [-SACRISTY.x, -back], [-SACRISTY.x, -SACRISTY.v0], [-x1, -SACRISTY.v0], [-x1, -bend], [-x0, -bend], [-x0, -8.8], [-14.87, -8.8], [-14.87, 0.32]];
export const RING = rear.map(p => world(...p));
// What nobody walks or flies through, and how high each part of it stands: the whole house with the deep porch of the great door cut out of it, the gable of the front, and each tower with its little turrets and then its slender upper part. Between the towers the way is free.
const box = (x, z, r) => [[x - r, z - r], [x - r, z + r], [x + r, z + r], [x + r, z - r]], parts = [[[...rear, [-3.3, 0.32], [-3.3, -1.5], [3.3, -1.5], [3.3, 0.32]], 47.5], [[[-3.2, -1.4], [-3.2, 0.3], [3.2, 0.3], [3.2, -1.4]], 52.2], ...[-1, 1].flatMap(s => [[box(s * TOWER[0], TOWER[1], 4.3), 56.2], [box(s * TOWER[0], TOWER[1], 2.1), 78.5]])];
export const WALLS = parts.map(([P]) => P.map(p => world(...p))), TOPS = parts.map(([, top]) => top);
// People step out of the great door and stand at the foot of its steps.
export const DOOR = [...((p => [p[0], 24.62, p[1]])(world(0, 1.75))), 170.4];
