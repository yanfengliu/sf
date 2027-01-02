// Who is at home in the flat that the first shot of the film of one minute goes through, and what they are doing while the lens passes. minute/home.mjs takes this over; the lens leaves by the kitchen window at second 11.25.
// Nobody starts anything because the lens comes: whatever is seen has begun long before and goes on after it has left. Nobody looks at the lens, and nobody looks up, turns round or nods while one sees them, whoever it is meant for: the lens always stands behind somebody, and then the look goes to whoever watches (on.keeps: the seconds between which head and eyes stay with what the hands do; ../life/athome.mjs --drawn --only family).
// KITCHEN: the second at which the lens leaves by the kitchen window
// at(s): that second of the film by the clock of the city (its clock stands at 1000 when the film begins and goes at its own pace), for poses that know a moment (on.at, on.when; ../../src/world/assets/folk/act)
import { cat } from './housecat.mjs';
const at = s => 1000 + s, keeps = [at(-3), at(14)];

export const family = ({ KITCHEN }) => {
  // Their looks are made for this flat and come only when it is cast (tools/bake/folk/family.mjs).
  const people = [
    // The grandmother pours hot water into the large teapot, one stream from before she is seen until after the lens has gone, her head bent over it. Nobody in the flat speaks: the film has no voices.
    { age: 68, sex: 2, look: 'Family_Grandmother', does: 'brew', at: 'brew', clip: 'tea', near: [-281.88, 47, -69.5], on: { when: [at(-3), at(14)], keeps } },
    // Her daughter cuts the first mooncake into wedges and has eyes for nothing else: at 7.2 the blade goes into it once more, when the lens comes round the table.
    { age: 36, sex: 2, look: 'Family_Daughter', does: 'eat', at: 'chair', near: [-283.12, 47, -67.79], clip: 'mooncake', on: { table: .76, over: [-281.9, 47.36, -69.45], at: at(7.2), keeps } },
    // The grandfather sits at the round table of the dining room, his chair turned away from it, one leg over the other, and reads his Chinese paper, which lies low before him: one sees his face through the wide opening from 1.4 to 3.1.
    { age: 72, sex: 1, look: 'Family_Grandfather', does: 'read', at: 'chair', near: [-289.78, 47, -68.18], clip: 'gazette', on: { chair: true, leg: 0, slippers: true, keeps } },
    // Her grandson builds a bridge out of small bricks: at 3.7 one more is pressed onto its right tower.
    { age: 7, sex: 1, look: 'Family_Boy', does: 'toys', at: [-289.407, 45.95, -66.746], faces: [-289.780, 45.95, -66.413], clip: 'bridge', on: { at: at(3.7), out: 1, keeps } }];
  return {
    flat: { kind: 'home', house: 77, from: 0, to: KITCHEN + 1.5, open: [{ no: 0 }, { no: 18 }], pour: [-3, 14], homes: [{ live: true, people }] },
    cat,
  };
};
