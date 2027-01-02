// The handles. One line for each thing one hears: how much louder (+) or quieter (-) it should be than it was built, in decibels. 6 is clearly louder, 10 about twice as loud. null: it is left out.
// These are for a film without a song. Under the song of the minute every place has handles of its own (minute.mjs)
export const LEVELS = {
  air: 0,         // the air round the lens: a wide calm breath, a little stronger the faster we fly, never a storm
  traffic: 0,     // the streets below us, as many cars and as near as the city has them there
  cars: 0,        // single cars that come so close that one hears each of them
  leaves: 0,      // wind in the trees: behind the kitchen, along the crooked block, in the squares
  tea: 0,         // in the flat: hot water that runs into the large teapot
  pot: 0,         // soup that simmers on the range
  home: 0,        // clock, newspaper, a knife and a small plate, bricks that a child puts together
  washing: 0,     // cloth on the line in the yard
  cable: 0,       // the cable car: the rope under the street, wheels, brake, old oak
  carbell: 0,     // its bell, once, far ahead
  car: 0,         // the electric car on the crooked block, and those before and behind it
  street: 0,      // steps on the stairs of the crooked block; Grant Avenue: plates, tiles of a game, a crate, steps
  church: 0,      // the bell of Saints Peter and Paul, two soft strokes
  powell: 0,      // a cable car that rings in Powell Street beside Union Square, far down
  slot: 0,        // the rope of other cable car lines, where we cross them low
  tram: 0,        // a streetcar on Market Street, far below
  fountain: 0,    // the jet in the lagoon of the Palace of Fine Arts, and other fountains near the way
  dome: 0,        // under the dome of its rotunda: steps that ring on for a long time
  harbour: 0,     // ropes that knock against masts in the yacht harbour
  shore: 0,       // small waves, and the hush of the open bay
  bridge: 0,      // tyres on the joints of the Golden Gate Bridge
  horns: 0,       // its fog horn, once, far away
  // only where a film has a cue for them (minute.mjs)
  steps: 0,       // steps on gravel or on stone, our own and those of others
  passing: 0,     // one car in the next street
  rally: 0,       // tennis, far away in the park
  browse: 0,      // a giraffe at its twigs, zebras at the hay
  hooves: 0,      // hooves on dry earth
  surf: 0,        // the swell on rocks, and the wave that a film lets break; or the ocean from far away
  lap: 0,         // small waves at the edge of a lagoon
};
// Which file of layers/ a thing is made in, where it is not the one of its own name
export const FILES = { cars: 'traffic', tea: 'home', pot: 'home', carbell: 'cable', slot: 'cable', tram: 'cable', powell: 'cable', fountain: 'park', dome: 'park', church: 'bells', horns: 'bells', harbour: 'water', shore: 'water', bridge: 'water', lap: 'water', passing: 'traffic', browse: 'zoo', hooves: 'zoo' };
export const LOUD = -20, TOP = -1.5; // how loud the whole film is (LUFS), and what its peaks stay below (decibels, true peak). A film that is mostly air and streets is a little quieter than one with music and speech, or its quiet places would hiss
