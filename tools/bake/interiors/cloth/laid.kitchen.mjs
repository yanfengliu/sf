// Cloths of the kitchen in the flat over Lombard Street; drape.mjs says what the words mean.
import { Box } from '../../../../src/world/assets/yards/weave.js';
export const LAID = {
  // The old cloth on the eating table: it lay folded in a drawer, two lines across it and one along. In the frame of the table: x along its long side, top 0.750 above the floor
  supper: { size: [1.45, 1.10], stuff: ['linen', { mass: 0.24, bend: 3.0e-5 }], on: h => [h.piece(12, 'table', [4480, 11110])].map(p => ({ ...p, lay: 'bare' })), way: { drop: [0, 0], turn: 0.012 }, crease: { u: [1 / 3, 2 / 3], v: [0.5], by: 0.75 }, hem: 0.012, seconds: 3.6 },
  // The towel on the steel bar under the edge of the sink: thin white linen, hung there by somebody with wet hands. In the frame of the sink; the doors behind it stand at 0.270, the edge of the worktop above it at 0.320
  sinktowel: { size: [0.45, 0.66], stuff: ['linen', { mass: 0.24, bend: 1.6e-5, rub: 0.6 }], on: h => [h.piece(12, 'cupboard', [6870, 12465])], frame: true, more: [new Box([0, 0.40, 0.250], [0.6, 0.40, 0.020], { r: 0.002 }), new Box([0, 0.895, 0.200], [0.6, 0.020, 0.120], { r: 0.004 })], way: { rail: [[-0.20, 0.790, 0.318], [0.22, 0.790, 0.318]], r: 0.0055, front: 0.57, at: -0.035, gather: 0.82, wave: 0.074 }, hem: 0.014, cell: 0.0085, lift: 0.0016, apart: 0.0055, seconds: 4 },
};
