// Who is at home in the flat the flight comes through, and what they are doing while it passes. flight.mjs takes this over; the lens is in the flat from second 0 to 11.5.
// Nobody starts anything because the lens comes: whatever is seen has begun long before and goes on after it has left.
// KITCHEN: the second at which the lens leaves by the kitchen window
export const family = ({ KITCHEN }) => {
  const people = [
    { age: 67, sex: 2, look: 'Female_Adult_14', does: 'brew', near: [-281.88, 47, -69.5] },
    { age: 29, sex: 2, look: 'Female_Party_02', does: 'eat', at: 'chair', near: [-283.12, 47, -67.79], clip: 'eat' },
    { age: 71, sex: 1, look: 'Male_Adult_03', does: 'read', at: 'tvsofa', near: [-292.56, 47, -65.28], clip: 'paper' },
    { age: 7, sex: 1, look: 'Male_Child_02', tall: 150, does: 'toys', at: [-289.037, 45.95, -65.018], faces: [-289.41, 45.95, -64.685], clip: 'bricks', on: { reach: .5, aside: -.06, falls: 1000 /* the film puts in the exact second */ } }];
  return {
    flat: { kind: 'home', house: 77, from: 0, to: KITCHEN + 1.5, open: [{ no: 0, t: .2 }, { no: 18, t: KITCHEN - .4 }], pour: KITCHEN - 1.2, bricks: 3.1, homes: [{ people }] },
    cat: { kind: 'cat', hair: 'short', coat: 'orange', seed: 3, pose: 'drapeR', at: [-290.694, 46.713, -64.888], dir: .164, from: 0, to: 4.3, keys: [ // its chin on its paw, its face to the window: it hears us, opens its eyes, lifts its head a little and follows us as we pass. The highest lift has to be a small turn: with that one its coat and its shade on the chair are made
      { t: 0, open: [.1, .12], ear: [[10, 2, 0], [-4, 0, 0]], tail: [0, 0], head: [0, 0, 0], look: [0, 0], third: [.5, .5], pupil: 2.2, gaze: [0, 0] }, { t: 1, ear: [[-4, 0, 0], [-4, 0, 0]], open: [.2, .2], head: [0, 0, 0] },
      { t: 1.5, open: [.75, .75], third: [.15, .15], gaze: [6, 4], head: [0, 0, 0] }, { t: 2.2, open: [.92, .92], third: [.06, .06], head: [4, -7, 0], look: [4, -5], gaze: [7, 5], pupil: 1.9 }, { t: 3, head: [10, -10, -2], look: [10, -8], gaze: [12, 12], tail: [6, 14] }, { t: 3.6, head: [16, -8, -3], look: [18, -6], gaze: [16, 16] }, { t: 4.2, head: [18, -6, -3], look: [22, -4], gaze: [16, 10], tail: [-4, 4] }] },
  };
};
