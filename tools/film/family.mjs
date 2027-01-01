// Who is at home in the flat the flight comes through, and what they are doing while it passes. flight.mjs takes this over; the lens is in the flat from second 0 to 11.5.
// Nobody starts anything because the lens comes: whatever is seen has begun long before and goes on after it has left. Nobody looks at the lens.
// KITCHEN: the second at which the lens leaves by the kitchen window
// at(s): that second of the film by the clock of the city (its clock stands at 1000 when the film begins and goes at its own pace), for poses that know a moment (on.at, on.when; ../../src/world/assets/folk/act)
import { cat } from './housecat.mjs';
const at = s => 1000 + s;

export const family = ({ KITCHEN }) => {
  // Their looks are made for this flat and come only when it is cast (tools/bake/folk/family.mjs).
  const people = [
    // The grandmother pours hot water into the large teapot, one stream from before she is seen until after the lens has gone. While her daughter talks she turns half to her, and from 7.9 on she looks at the water again.
    { age: 68, sex: 2, look: 'Family_Grandmother', does: 'brew', at: 'brew', clip: 'tea', near: [-281.88, 47, -69.5], on: { when: [at(-3), at(14)], at: at(7.9), says: [[at(7.5), at(9.1)]] } },
    // Her daughter cuts the first mooncake into wedges; one cut is made before the lens comes in from the hall, and while it passes she looks over at her mother, the knife still in her hand. The two talk quietly.
    { age: 36, sex: 2, look: 'Family_Daughter', does: 'eat', at: 'chair', near: [-283.12, 47, -67.79], clip: 'mooncake', on: { table: .76, over: [-281.9, 47.36, -69.45], at: at(2.9), says: [[at(3.9), at(7.2)], [at(9.7), at(13)]] } },
    // The grandfather reads his Chinese paper, one leg over the other; he has just looked over at the cat in its chair and is back at his lines when the lens comes in by the window.
    { age: 72, sex: 1, look: 'Family_Grandfather', does: 'read', at: 'tvsofa', near: [-292.56, 47, -65.28], clip: 'gazette', on: { leg: 1, over: [-290.72, 46.45, -64.35], at: at(1), slippers: true } },
    // Her grandson builds a bridge out of small bricks: at 3.7 one more is pressed onto its right tower.
    { age: 7, sex: 1, look: 'Family_Boy', does: 'toys', at: [-289.407, 45.95, -66.746], faces: [-289.780, 45.95, -66.413], clip: 'bridge', on: { at: at(3.7), out: 1 } }];
  return {
    flat: { kind: 'home', house: 77, from: 0, to: KITCHEN + 1.5, open: [{ no: 0 }, { no: 18 }], pour: [-3, 14], homes: [{ live: true, people }] },
    cat,
  };
};
