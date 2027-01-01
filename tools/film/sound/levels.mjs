// The handles. One line for each thing one hears: how much louder (+) or quieter (-) it should be than it was built, in decibels. 6 is clearly louder, 10 about twice as loud. null: it is left out.
// After a change: node tools/film/sound.mjs films/showcase-flight.json .cache/film/sound/showcase-flight.wav
export const LEVELS = {
  wind: 0,        // the air at the lens, faster and slower with it
  rush: 0,        // roofs, towers, trees and window frames that go by close
  air: 0,         // outdoors when nothing happens: a breath of wind, leaves, the city far away
  city: 0,        // the streets below us, as long as time runs as in life: tyres that come nearer and fall behind
  close: 0,       // feathers and breath of the parrot, its claws, its lids
  wings: 0,       // the wings of the parrot that leads us
  flock: 0,       // the wings of all others
  pigeons: 0,     // pigeons that go up from a roof before us: their wings clap
  calls: 0,       // the voices of the parrots
  bee: 0,         // the bee, and others in the bed before it takes off
  car: 0,         // the electric car: motor, tyres on brick, indicator, leather
  cable: 0,       // the cable under the street, wheels, the grip
  carbell: 0,     // the bell of the cable car
  riders: 0,      // people on the cable car
  church: 0,      // the bell of Saints Peter and Paul; in the plain flight one stroke far away, because it is half past three
  crowd: 0,       // visitors on the stairs of the crooked block: talk, laughter, shutters
  street: 0,      // Grant Avenue: steps, voices, a door, tiles of a game, a tyre; in the plain flight the crossing at the top of the crooked street, and a cup on a roof terrace
  leaves: 0,      // twigs and leaves that go by within reach: the tree behind the kitchen, hedges and crowns along the street
  washing: 0,     // cloth that flaps on the line
  coffee: 0,      // water into the filter, drops into the jug
  home: 0,        // clock, spoon, page, net curtains, and the bricks where time stands still
  bricks: 0,      // a tower of toy bricks that falls over on a wooden floor, where time does not stand still
  laugh: 0,       // whoever pours the coffee, surprised by the parrot: a breathed laugh close by
  cat: 0,         // the purr of the cat on the chair
  bridge: 0,      // wind in the cables of the Golden Gate Bridge
  hooks: 0,       // the safety hooks of two ironworkers on its cable, pulled along the hand rope step by step
  horns: 0,       // fog horns and a ferry
  gulls: 0,       // gulls: as we shoot up past them, the one beside us, and at noon
  crickets: 0,    // crickets after dark
  evenings: 0,    // what sounds through three window panes on Grant Avenue
  baybridge: 0,   // the hum of the Bay Bridge at the roost
};
// Which file of layers/ a thing is made in, where it is not the one of its own name
export const FILES = { rush: 'wind', carbell: 'cable', riders: 'voices', street: 'voices', crowd: 'voices', evenings: 'voices', laugh: 'voices', flock: 'wings', pigeons: 'wings', church: 'bells', horns: 'bells', gulls: 'calls', crickets: 'air', cat: 'home', baybridge: 'bridge', hooks: 'bridge' };
export const VOICES = 1; // how far slow motion pulls down the people on the stairs, on the cable car and in the street. 1: as built (at a quarter of the speed five semitones lower and about half as fast), 0.5: half of that, 0: they talk as in life, however slow everything round them is
export const LOUD = -16, TOP = -1.5; // how loud the whole film is (LUFS), and what its peaks stay below (decibels, true peak)
