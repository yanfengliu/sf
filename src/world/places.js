// Boxes on the map, [west, north, east, south] in metres from Hyde and Lombard (see README.md for the frame).
export const HERO = [-230, -360, 360, 200], EXT = [-420, -900, 620, 420]; // surveyed to 25 cm; streets modelled piece by piece
export const STREETS = { x0: -8240, z0: -3360, w: 14000, h: 13840 }; // the street map (roads.bin, soft.avif, sheets/all.bin): every street in the city, Treasure Island included
export const PHOTOS = { hero: [3120, 3960], near: [4096, 4096], city: [6144, 6144], angel: [4800, 4200], bay: [4000, 3752], ybi: [2100, 2400] }; // pictures from above, in pixels; whole blocks of four, and a quarter of each is whole too
