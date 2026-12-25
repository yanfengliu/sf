// Numbers of the high coach, 13.84 m with a tag axle: what lies where. All metres, z = 0 midway between the front and the drive axle, front towards -z, right side towards +x.
// Measured in photographs taken from four corners and one flat side view, tied to the maker's length, width and wheelbase.
import { curve } from '../mesh.js';
import { bow } from '../mask.js';

export const HALF = 1.295, AXLE = 4.0385, TAG = 5.238, HUB = 0.500, TYRE = 0.514;
// Heights on the side: edge of the skirt, moulding between skirt and side panel, rail under the windows, glass, dripping rail, roof.
export const Y = { low: 0.300, skirt: 1.240, belt: 1.298, sill: 1.928, pane: 2.000, head: 2.926, rail: 2.940, drip: 3.040, brow: 3.245, crown: 3.372, floor: 1.310, aisle: 1.255 };
// Cross section of the roof from the top of the wall to the middle: [x, y].
export const SEC = [[1.295, 2.930], [1.2925, 2.990], [1.285, 3.050], [1.268, 3.112], [1.238, 3.172], [1.190, 3.225], [1.165, 3.243], [1.120, 3.268], [1.020, 3.302], [0.880, 3.328], [0.660, 3.350], [0.360, 3.366], [0, 3.372]];
export const TOP = 3.243; // up to here the ends are upright; above it they roll over into the roof
const secX = curve(SEC.slice(0, 7).map(([x, y]) => [y, x])), secY = curve(SEC.slice(6).map(([x, y]) => [x, y]).reverse());
export const roofY = x => secY(Math.min(1.165, Math.abs(x)));
export const wallC = y => y <= 2.93 ? HALF : secX(Math.min(y, TOP));
export const pillar = y => y < 1.58 ? -5.655 : -5.655 + (y - 1.58) * 0.218; // where the front ends on the side: upright beside the door, leaning back with the windscreen above
export const FRONT = bow({ g: -1, X: wallC, Z: curve([[0.30, -5.930], [0.80, -5.936], [1.00, -5.928], [1.20, -5.900], [1.60, -5.828], [2.00, -5.746], [2.86, -5.569], [3.10, -5.514], [3.26, -5.474]]), K: () => 0.088, R: curve([[0.3, 0.062], [1.6, 0.066], [2.6, 0.080], [3.26, 0.120]]) });
export const REAR = bow({ g: 1, X: wallC, Z: curve([[0.30, 7.790], [2.90, 7.790], [3.10, 7.788], [3.20, 7.780], [3.30, 7.762]]), K: () => 0.014, R: () => 0.300 });
// Upright joints of the glass on either side; on the right the lift door and a blank panel before it lie in the row.
export const PANES = { right: [-4.720, -3.207, -1.708, -1.362, -0.224, 1.283, 2.740, 4.197, 5.654, 7.110], left: [-4.720, -3.222, -1.746, -0.270, 1.206, 2.682, 4.158, 5.634, 7.110] };
export const LIFT = [-1.362, -0.224], DOOR = { a: -5.700, b: -4.785, m: -5.250, x: 1.270, y0: 0.295, y1: 2.566 };
// Upright joints of the skirt. Narrow pieces are the posts between two flaps. Behind the rear wheels the skirt ends higher.
export const JOINTS = { right: [-3.211, -1.753, -1.684, -0.252, -0.105, 0.484, 0.530, 1.239, 1.282, 2.717, 6.405, 7.363], left: [-3.193, -1.771, -0.308, -0.160, 1.150, 1.204, 2.650, 6.260, 7.363] };
export const END = { side: 7.130, skirt: 7.430 }, low = z => z < 4 ? Y.low : 0.372;
// The flanges round the wheels: outline with blunt corners, one round opening, or two that meet in a tip between the rear wheels.
export const ARCHES = [{ z0: -4.745, z1: -3.415, top: 1.176, foot: 0.296, r: 0.130, open: [[-4.055, 0.475, 0.585]] }, { z0: 3.360, z1: 5.905, top: 1.236, foot: 0.330, r: 0.160, open: [[4.052, 0.530, 0.585], [5.228, 0.530, 0.585]], tip: 0.885 }];
// Paint: [from, to, surface] in height. `lift`: the stripes climb by that much per metre towards the back.
export const PAINT = {
  coach: { side: [[0, 9, 'coat']], front: [[0, 9, 'coat']], skirt: 'coat', roof: 'coat', crown: 'roofW', black: 1.565, framed: false },
  goldengate: { side: [[0, 1.378, 'cream1'], [1.378, 1.573, 'green1'], [1.573, 1.625, 'red1'], [1.625, 1.818, 'lime1'], [1.818, 9, 'cream1']], lift: 0.0042, front: [[0, 0.960, 'cream1'], [0.960, 1.152, 'green1'], [1.152, 1.197, 'red1'], [1.197, 1.395, 'lime1'], [1.395, 9, 'cream1']], skirt: 'cream1', roof: 'cream1', crown: 'roofW', black: 1.490, plate: 'cream1', rear: [[0, 1.100, 'cream1'], [1.100, 1.268, 'green1'], [1.268, 1.320, 'red1'], [1.320, 1.508, 'lime1'], [1.508, 9, 'cream1']], framed: true, red: true },
};
