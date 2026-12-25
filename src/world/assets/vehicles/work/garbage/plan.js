// Rear loader for refuse on three axles: a wide low cab ahead of the front axle, a barrel-sided body, a tailgate with its hopper.
// Cab and front of the body were measured in a photograph from the front left (camera solved together with the lengths; the rims were the ruler, widths of bumper and cab came out as built), wheelbase, body and side of the tailgate in a second one, its back in a third taken straight from behind.
import { curve } from '../../bus/mesh.js';
import { bow } from '../../bus/mask.js';

export const AXLE = 2.595, FA = -AXLE, RA = [1.935, 3.255], HUB = 0.521, TYRE = { front: 1.075, rear: 1.085, twin: 0.335 };
export const FRAME = { x: 0.430, y0: 0.760, y1: 1.040 };
// Skin of the cab: chart s (way round from the middle of the front, right positive), y. A seam at SEAM: below it the panels with the lamps stand 3 cm back.
export const SEAM = 1.095, YR = 2.535, BACK = -2.895, FLOOR = 1.035;
export const cabX = curve([[0.5, 1.190], [1.72, 1.190], [2.10, 1.182], [2.50, 1.166], [2.66, 1.158]]);
export const CAB = bow({ g: -1, X: cabX, Z: curve([[0.50, -4.300], [0.80, -4.303], [1.086, -4.322], [1.104, -4.342], [1.330, -4.340], [1.550, -4.314], [1.720, -4.275], [1.780, -4.262], [2.500, -4.082], [2.535, -4.070], [2.660, -4.030]]), K: curve([[0.5, 0.020], [1.75, 0.030], [2.55, 0.055], [2.66, 0.055]]), R: curve([[0.5, 0.170], [1.10, 0.172], [1.40, 0.190], [1.75, 0.200], [2.66, 0.190]]) });
export const sz = (z, y) => CAB.ofZ(z, y), side = P => P.map(([z, y, ...r]) => [sz(z, y), y, ...r]);
export const WIND = [[1.262, 1.746, 0.155], [1.222, 2.512, 0.115]]; // outer edge of the rubber, lower and upper corner on the right: the panes run round the corner almost to the door
export const MOUTH = [[0.668, 1.000, 0.001], [0.668, 1.540, 0.112]]; // opening of the grille in the upper panel; the lower ones end at LOWER beside the hinges on which the cab tips
export const LOWER = 0.716, GUARD_AT = y => -4.330 + (y - 0.83) * 0.042; // front of the cast guard
export const FENCE = [[0.545, 0.792, 0.055], [0.562, 0.962, 0.020], [0.650, 0.970, 0.060], [0.660, 1.532, 0.105]];
export const PANES = [[[-0.352, 1.260, 0.030], [0.352, 1.260, 0.030], [0.388, 1.450, 0.040], [-0.388, 1.450, 0.040]], [[-0.290, 1.020, 0.035], [0.290, 1.020, 0.035], [0.343, 1.218, 0.030], [-0.343, 1.218, 0.030]], [[-0.262, 0.858, 0.030], [0.262, 0.858, 0.030], [0.274, 0.950, 0.030], [-0.274, 0.950, 0.030]], ...[[[0.352, 1.020, 0.035], [0.590, 1.020, 0.045], [0.600, 1.462, 0.075], [0.462, 1.462, 0.045]], [[0.334, 0.858, 0.030], [0.488, 0.858, 0.035], [0.502, 0.950, 0.030], [0.340, 0.950, 0.030]]].flatMap(P => [P, [P[1], P[0], P[3], P[2]].map(([x, y, r]) => [-x, y, r])])];
export const BUMPER = bow({ g: -1, X: () => 1.218, Z: () => -4.398, K: () => 0.004, R: () => 0.110 }), SB = BUMPER.surface();
// Door: hinged in front, its lower rear corner cut by the wheel.
export const DOOR = side([[-3.928, 1.002], [-3.150, 1.002], [-3.118, 1.014], [-3.092, 1.044], [-3.090, 1.5], [-3.090, 1.9], [-3.090, 2.385], [-3.100, 2.418], [-3.130, 2.430], [-3.890, 2.430], [-3.920, 2.418], [-3.930, 2.385], [-3.930, 1.9], [-3.930, 1.5]]);
export const PANE = side([[-3.868, 1.850, 0.045], [-3.165, 1.850, 0.045], [-3.165, 2.392, 0.050], [-3.845, 2.392, 0.050]]);
export const HINGE = [1.150, 0, -3.905];
// Mudguard over the front wheel: middle line (z, y).
export const GUARD = [[-3.236, 0.700], [-3.246, 0.850], [-3.172, 1.030], [-3.030, 1.165], [-2.860, 1.245], [-2.660, 1.275], [-2.450, 1.258], [-2.250, 1.190], [-2.080, 1.080], [-1.950, 0.940], [-1.868, 0.770], [-1.836, 0.560]];
// Body: half width at a height, its front, the frame at its end, the arch of the roof.
export const BODY = { z0: -2.010, z1: 2.760, z2: 3.040, low: 1.235, ledge: 1.415, top: 3.160 };
export const wide = curve([[1.10, 1.150], [1.235, 1.165], [1.42, 1.190], [1.80, 1.225], [2.20, 1.240], [2.70, 1.225], [3.00, 1.180], [3.16, 1.120]]);
export const arch = x => 3.292 + 0.140 * (1 - (x / 1.02) ** 2);
// Tailgate: plates at both sides (z, y), counter-clockwise; then what lies between them.
export const TAIL = { x: 1.180, in: 1.108, step: 5.640 };
export const PLATE = [[3.040, 1.235], [3.655, 1.235], [3.930, 0.862], [4.260, 0.640], [4.700, 0.600], [5.420, 0.600], [5.420, 1.020], [5.385, 1.330], [5.300, 1.640], [5.160, 1.950], [4.960, 2.260], [4.700, 2.570], [4.380, 2.860], [4.020, 3.095], [3.620, 3.250], [3.040, 3.290]];
export const HEAD = [[4.340, 2.415], [4.340, 2.478], [4.572, 2.606], [4.586, 2.622], [4.560, 2.800], [4.545, 2.812], [4.118, 3.010], [4.106, 3.026], [4.064, 3.388], [4.052, 3.400], [3.900, 3.400]];
export const TROUGH = [[5.370, 1.030], [5.330, 0.900], [5.190, 0.775], [4.930, 0.715], [4.620, 0.745], [4.330, 0.920]];
export const BLADE = [[5.170, 1.010], [5.150, 1.045], [5.085, 1.200], [4.980, 1.370], [4.850, 1.500], [4.700, 1.570]], SLIDE = [[4.700, 1.575], [4.660, 1.590], [4.560, 1.800], [4.520, 1.830], [4.300, 2.420]];
