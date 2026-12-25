// Box truck: a low cab over the front axle, 4.47 m between the axles, and a box of 18 feet, 2.59 m wide. Measured in a photograph of a 2024 truck of this class (camera solved together with the box, the wheels' rims as rulers) and checked against two others.
import { curve } from '../bus/mesh.js';
import { bow } from '../bus/mask.js';

export const AXLE = 2.235, FA = -AXLE; // z of the axles; everything of the cab was measured from the front one
export const TYRE = { R: 0.402, front: 0.833, rear: 0.9505, twin: 0.250 }; // radius; x of the middle of the tyres; distance between twins
export const BOX = { x: 1.295, z0: -1.423, z1: 4.103, low: 0.922, rail: 1.050, side: 3.351, top: 3.462, r: 0.226, cap: 3.176, roll: 3.202, floor: 1.045 };
export const FRAME = { x: 0.425, y0: 0.600, y1: 0.800 };
// The cab's skin: for every height a curve seen from above, front, corner and side in one. Chart: s = way along it from the middle, right positive; y = height.
export const cabX = curve([[0.40, 1.006], [0.90, 1.021], [1.30, 1.026], [1.55, 1.020], [1.85, 1.004], [2.10, 0.984], [2.26, 0.968]]);
export const CAB = bow({ g: -1, X: cabX, Z: curve([[0.40, FA - 1.108], [0.70, FA - 1.118], [1.00, FA - 1.118], [1.30, FA - 1.102], [1.40, FA - 1.086], [1.50, FA - 1.058], [1.80, FA - 0.964], [2.16, FA - 0.850], [2.26, FA - 0.812]]), K: curve([[0.4, 0.09], [1.30, 0.09], [1.50, 0.13], [2.26, 0.13]]), R: curve([[0.4, 0.30], [1.30, 0.32], [2.26, 0.28]]) });
// Rear edge of the cab seen from the side: upright, then rolling over into the roof.
export const cabBack = y => FA + (y < 1.80 ? 0.335 : 0.055 + 0.28 * Math.sqrt(Math.max(0, 1 - ((y - 1.80) / 0.42) ** 2)));
export const BUMPER = bow({ g: -1, X: () => 1.012, Z: () => FA - 1.220, K: () => 0.075, R: () => 0.20 });
