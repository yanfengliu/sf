// The faders of the song, in decibels. 0 is as the instrument was built.
export const LEVEL = {
  kick: -3.4, snare: -0.5, claps: 1.7, hats: -3.3, cymbals: -12, hands: -9,
  bass: 2, piano: -3, vibes: -13, glints: -12, clavinet: -8, clav: -8,
  guzheng: -7.8, left: -5.2, right: -0.6, fiddles: -11.5, machine: -10.7,
  bell: -10, wave: -12, air: -14,
};
// How loud the finished song is (LUFS, over the whole minute) and what its peaks stay below (decibels, between the samples as well)
export const LOUD = -14, TOP = -1.2;
