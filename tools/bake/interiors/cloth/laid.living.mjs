// Cloths of the living and dining room in the flat over Lombard Street; drape.mjs says what the words mean.
export const LAID = {
  // A knitted throw over the back of the sofa, pulled a little askew. In the frame of the sofa
  throw: { size: [1.05, 1.55], stuff: 'knit', on: h => [h.piece(9, 'sofa', [3193, 1049])], way: { drop: [-0.52, 0.06], turn: 0.14 }, cell: 0.0125, hem: 0.02, seconds: 4 },
  // A blanket of wool, folded in four and laid on the seat of the armchair that is not the cat's. In the frame of the armchair
  blanket: { size: [0.34, 1.04], stuff: 'wool', on: h => [h.piece(9, 'armchair', [4060, 1049])], way: { fold: 4, at: [0.0, 0.235], turn: 0.05, high: 0.0125, shift: [0.007, 0.012], skew: 0.02 }, cell: 0.0115, apart: 0.0085, lift: 0.005, thick: 0.0062, seconds: 2.5 },
};
