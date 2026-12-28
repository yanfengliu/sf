// Boxes on the map, [west, north, east, south] in metres from Hyde and Lombard (see README.md for the frame).
export const HERO = [-230, -360, 360, 200], EXT = [-420, -900, 620, 420]; // surveyed to 25 cm; streets modelled piece by piece
// The surveyed curb and ground cover maps end at z = 10480. In the far
// picture the street map continues with the blocks from sheets/all.bin.
export const STREETS = { x0: -8240, z0: -3360, w: 14000, h: 13840, farH: 15120 };
export const PHOTOS = { hero: [3120, 3960], near: [4096, 4096], city: [6144, 6144], angel: [4800, 4200], bay: [4000, 3752], ybi: [2100, 2400] }; // pictures from above, in pixels; whole blocks of four, and a quarter of each is whole too
