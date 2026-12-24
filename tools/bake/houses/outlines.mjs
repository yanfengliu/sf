// Where the city's outline survey draws more than a house: the points to leave out, by the id of the outline, in local metres (within 1.5 m).
// The house keeps the place of its whole outline as its key (city.mjs), so that its number and everything filed under its place stay as they are.
const LESS = {
  '201006.0001323_0': [[-4931.3, -614.6], [-4925.6, -608.6]], // the roof over the eight toll lanes of the Golden Gate Bridge. The gate itself: src/world/freeways/toll.js
};
export const outlineOf = (id, ring) => { const l = LESS[id]; return l ? ring.filter(p => !l.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5)) : ring; };
