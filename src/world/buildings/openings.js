// Where the windows, doors, garage doors and shop fronts of a house are, for the rooms inside (../interiors/): exactly what the generator draws, also for the houses modelled by hand, since the parts themselves write it down while they are being built.
// Every sheet of glass that parted.js can take away has its line here, so whoever puts real glass into each of them leaves no hole.
// -> [{ kind, a, b, n, y0, y1, w, cover, seed, … }], in the record's own axes (u, v) and metres above its foot. From a to b the inside of the house lies on the left, n points out of the house; a and b lie where the glass or the leaf stands, not on the wall's face.
//   window: frame, col (sash and its panes, colour of the sash, as in parts.js), room; cover: 0 nothing, 1 sheer, 2 drapes, 3 roller blind, 4 slats. over: 1: the light above a door or in the top of an arch
//           loft: 1: in a dormer, a stair house or a shed on the roof: it reaches above the roof behind it, no room of a storey lies there
//   garage
//   door:   door: 'home' or 'shop'; floor: height of its sill; glass: 1: a leaf of glass in a frame (the frame stays when the glass goes); leaves: how many
//           swing: 1: it can open (swing.js turns its leaves with glass and handle) and nothing stands behind it; hinge: at a (0) or at b (1), two leaves hang at both ends; out: 1: it opens outwards; the handle is 5 to 9 cm from the other edge, 0.95 to 1.13 m above floor (shops: a bar from 0.86 to 1.20 m)
//           col, look: colour and drawing of the leaf (MAT.DOOR with its second byte: 0 panels, 1 half of glass, 2 a slit, 3 boards), of a glass door col, grid [across, up] and stile of its frame, of a shop door fam and bar; gate: the iron gate before it, { a, b, y0, y1, leaves }, which opens outwards with it
//   shop:   one stretch of show window; cover: 0 open to the eye, 4 slats, 5 shutter down, 6 papered over; open: 1: no glass at all, the front stands open; over: 1: the lights above the show windows or above the door, ribbed: 1: of ribbed glass
// Everything that belongs to a shop carries unit (its number in the house; the window round the corner has the same), trade (a name of trades.js), name, lobby (1: the entrance of an office block or a hotel), floor (height of its floor), from and to (its party walls on the wall line) and line (the front in plan, with the recess of the door: the room begins behind it).
import { build } from './house.js';
// The retaining wall survey needs the original garage positions, even
// after the visible doors have moved down the bank to the sidewalk.
export function openings(r, options) {
  const list = [];
  build(options?.survey ? { ...r, bank: 0, survey: true } : r, 1, list);
  return list;
}
