// Cloths of the kitchen in the flat over Lombard Street; drape.mjs says what the words mean.
export const LAID = {
  // The old cloth on the eating table: it lay folded in a drawer, two lines across it and one along. In the frame of the table: x along its long side, top 0.750 above the floor
  supper: { size: [1.45, 1.10], stuff: ['linen', { mass: 0.24, bend: 3.0e-5 }], on: h => [h.piece(12, 'table', [4480, 11110])].map(p => ({ ...p, lay: 'bare' })), way: { drop: [0, 0], turn: 0.012 }, crease: { u: [1 / 3, 2 / 3], v: [0.5], by: 0.75 }, hem: 0.012, seconds: 3.6 },
};
