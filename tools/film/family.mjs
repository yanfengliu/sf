// Who is at home in the flat the flight comes through, and what they are doing while it passes. flight.mjs takes this over; the lens is in the flat from second 0 to 11.5.
// Nobody starts anything because the lens comes: whatever is seen has begun long before and goes on after it has left. Nobody looks at the lens.
// KITCHEN: the second at which the lens leaves by the kitchen window
// at(s): that second of the film by the clock of the city (its clock stands at 1000 when the film begins and goes at its own pace), for poses that know a moment (on.at, on.when; ../../src/world/assets/folk/act)
import { cat } from './housecat.mjs';
const at = s => 1000 + s;

export const family = ({ KITCHEN }) => {
  const people = [
    // The grandmother pours hot water into the large teapot, one stream from before she is seen until after the lens has gone.
    { age: 68, sex: 2, look: 'Female_Adult_14', does: 'brew', at: 'brew', clip: 'tea', near: [-281.88, 47, -69.5], on: { when: [at(-3), at(14)] } },
    { age: 36, sex: 2, look: 'Female_Party_02', does: 'eat', at: 'chair', near: [-283.12, 47, -67.79], clip: 'eat' },
    { age: 72, sex: 1, look: 'Male_Adult_03', does: 'read', at: 'tvsofa', near: [-292.56, 47, -65.28], clip: 'paper' },
    // Her grandson builds a bridge out of small bricks: at 3.7 one more is pressed onto its right tower.
    { age: 7, sex: 1, look: 'Male_Child_02', tall: 150, does: 'toys', at: [-289.037, 45.95, -65.018], faces: [-289.41, 45.95, -64.685], clip: 'bridge', on: { at: at(3.7) } }];
  return {
    flat: { kind: 'home', house: 77, from: 0, to: KITCHEN + 1.5, open: [{ no: 0, t: .2 }, { no: 18, t: KITCHEN - .4 }], homes: [{ live: true, people }] },
    cat,
  };
};
