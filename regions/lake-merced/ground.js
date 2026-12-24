// Where the paths meet the footbridge and the piers: the ground comes up to their decks (src/world/ponds/decks.js) and runs out into the paths. Heights: the laser ground.
const land = (name, [x0, z0], [x1, z1], wide, y0, y1, pave, back = 0.7) => { // from the deck's end [x0, z0] to [x1, z1] on the path; y0: just under the deck, y1: the ground out there
  const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, P = (s, t) => [x0 + ux * s - uz * t, z0 + uz * s + ux * t];
  return { name, pave, edge: { stone: 'soil', colour: '#5d4c38' }, ring: [P(-back, -wide), P(-back, wide), P(0.4, wide * 1.15), P(l, wide * 1.5), P(l, -wide * 1.5), P(0.4, -wide * 1.15)], y: [[...P(-back, -wide), y0], [...P(-back, wide), y0], [...P(0.6, 0), y0], [...P(l, wide * 1.5), y1], [...P(l, -wide * 1.5), y1]] };
};
const dirt = { stone: 'soil', colour: '#7a6a52' }, asphalt = { stone: 'asphalt', colour: '#7f7a72' };

export default {
  areas: [
    land('Footbridge, north', [-6458.77, 8252.9], [-6459.0, 8249.0], 1.25, 9.98, 10.24, asphalt), land('Footbridge, south', [-6455.66, 8304.4], [-6455.4, 8308.6], 1.25, 10.01, 10.12, asphalt),
    land('Northern pier', [-6625.19, 8152.95], [-6622.0, 8150.5], 1.1, 6.0, 5.98, dirt), land('Western pier', [-6905.97, 8382.65], [-6908.6, 8384.15], 1.1, 6.16, 6.62, dirt), land('Gangway', [-6894.63, 8452.94], [-6897.7, 8454.6], 0.95, 7.2, 7.18, dirt),
    land('Rowers, west', [-6987.1, 8324.8], [-6991.0, 8324.7], 1.2, 7.42, 8.2, asphalt, 3.4), land('South pier', [-6120.2, 9885.1], [-6122.2, 9887.9], 0.95, 7.18, 7.2, dirt),
  ],
};
