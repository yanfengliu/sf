// Who is at home in the flat the flight comes through, and what they are doing while it passes. flight.mjs takes this over; the lens is in the flat from second 0 to 11.5.
// Nobody starts anything because the lens comes: whatever is seen has begun long before and goes on after it has left.
// KITCHEN: the second at which the lens leaves by the kitchen window
import { cat } from './housecat.mjs';

export const family = ({ KITCHEN }) => {
  const people = [
    { age: 67, sex: 2, look: 'Female_Adult_14', does: 'brew', near: [-281.88, 47, -69.5] },
    { age: 29, sex: 2, look: 'Female_Party_02', does: 'eat', at: 'chair', near: [-283.12, 47, -67.79], clip: 'eat' },
    { age: 71, sex: 1, look: 'Male_Adult_03', does: 'read', at: 'tvsofa', near: [-292.56, 47, -65.28], clip: 'paper' },
    { age: 7, sex: 1, look: 'Male_Child_02', tall: 150, does: 'toys', at: [-289.037, 45.95, -65.018], faces: [-289.41, 45.95, -64.685], clip: 'bricks', on: { reach: .5, aside: -.06, falls: 1000 /* the film puts in the exact second */ } }];
  return {
    flat: { kind: 'home', house: 77, from: 0, to: KITCHEN + 1.5, open: [{ no: 0, t: .2 }, { no: 18, t: KITCHEN - .4 }], pour: KITCHEN - 1.2, bricks: 3.1, homes: [{ people }] },
    cat,
  };
};
