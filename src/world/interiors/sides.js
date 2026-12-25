// The panes of a house are shown and hidden in four groups, by the way they face. Shared by whoever draws the house and by the rooms behind the panes.
export const GROUPS = 4;
const GLASS = 7; // MAT.GLASS in buildings/geo.js
// n: the way out of the house, in the record's own axes (u, v). The borders between the groups lie at angles where no wall stands, so rounding never moves the slanted pane of a bay from one group to another.
export const sideOf = ([u, v]) => Math.floor((Math.atan2(v, u) + 0.655) / (Math.PI / 2)) & 3;
// The group of a corner q of the finished geometry g of a house (buildings/house.js), or -1 if it belongs to no pane that a room lies behind. c, s: cosine and sine of the record's angle.
export function paneOf(g, q, c, s) { const k = q * 4; if (g.col[k + 3] !== GLASS || Math.abs(g.nor[k + 1]) > 38 || g.uv[k + 2] < 20.5 || g.uv[k + 3] < 20.5) return -1; const x = g.nor[k], z = g.nor[k + 2]; return sideOf([x * c - z * s, x * s + z * c]); }
