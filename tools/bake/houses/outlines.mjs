// Where the city's outline survey draws more than a house: the points to leave out, by the id of the outline, in local metres (within 1.5 m).
// The house keeps the place of its whole outline as its key (city.mjs), so that its number and everything filed under its place stay as they are.
const LESS = {
  '201006.0109792_0': [[-1157.10, 2800.67], [-1157.31, 2798.84]], // 718 Steiner: its front stairs
  '201006.0110065_0': [[-1157.31, 2798.41], [-1157.63, 2796.68]], // 720 Steiner: its front stairs
  '201006.0001323_0': [[-4931.3, -614.6], [-4925.6, -608.6]], // the roof over the eight toll lanes of the Golden Gate Bridge. The gate itself: src/world/freeways/toll.js
  '201006.0007990_0': [[1178.72, 880.96], [1173.6, 888.11]], '201006.0004867_0': [[1191.88, 1008.59], [1202.3, 1016.06]], '201006.0007771_0': [[1228.63, 1109.07], [1236.51, 1107.65]], // Grant Avenue at Sacramento, California and Pine Street: roofs of pagodas that reach out over the sidewalk (src/world/buildings/pagodas.js)
};
// Points that stand wrong for the same reason, and where they belong: the true corner of the walls below such a roof.
const MOVE = { '201006.0007990_0': [[[1179.72, 887.11], [1178.62, 886.07]]], '201006.0004867_0': [[[1200.68, 1007.02], [1199.72, 1009.6]]], '201006.0007771_0': [[[1228.18, 1110.1], [1228.39, 1111.57]]] };
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;
// Outlines the survey has of the building site only: the whole house, as the scan shows it on its lot.
const WHOLE = { '201006.0166109_0': [[2653.9, 4123.6], [2683.2, 4121.2], [2684.1, 4131.6], [2654.6, 4134.1]] }; // 595 Mariposa Street
export const outlineOf = (id, ring) => { if (WHOLE[id]) return WHOLE[id]; const l = LESS[id], m = MOVE[id]; return l || m ? ring.flatMap(p => { const to = m?.find(q => near(p, q[0], 0.3)); return to ? [to[1]] : l?.some(q => near(p, q, 1.5)) ? [] : [p]; }) : ring; };
