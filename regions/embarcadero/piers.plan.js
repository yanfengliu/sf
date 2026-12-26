// The piers between Fisherman's Wharf and the ballpark: where each front stands and what its bays hold. Numbers only; piers.js draws them, famous.js tells the page about them.
// Places and heights from the laser scan of 2023 (corner blocks, peaks, masts, wings within a few centimetres), bays and doors from the Port's nomination of the Embarcadero Historic District (2006, section 7) and the photographs of the Historic American Buildings Survey of 1977.

// x runs along the front from left to right as one sees it from the street, z towards the street, 0 in the plane of the wings. `a`, `b`: the ends of that line on the map.
//   g      height of the street            mid    middle of the portal            kind   how the portal is made (KINDS)
//   top    parapet of the wings            wings  [[from, to, bays], …]; bays: a letter each, wide or narrow (BAYS)
//   ends   which ends stand free (the front goes on round the corner)            deep   how far the building reaches back
//   fill   what stands in the great arch   col    colour of the walls             sash   colour of the frames
const WHITE = 0xd4d1c7, CREAM = 0xc6bea9, PALE = 0xc9c2b2;
export const KINDS = {
  // half width of the portal, inner edge of the corner blocks, their top, the peak, half width of the block on the peak, radius of the arch, height of its springing above the street, breadth of the ring of stones
  bay: { w: 12.4, in: 7.9, c: 17.05, peak: 19.62, cap: 1.7, r: 5.1, spring: 5.3, ring: 1.5, mast: 28.2, rise: 2.65, dentils: true },
  north: { w: 12.4, in: 7.9, c: 17.6, peak: 20.08, cap: 1.65, r: 5.6, spring: 4.9, ring: 1.6, mast: 28.6, rise: 2.85, dentils: false },
  late: { w: 10.25, in: 6.1, c: 15.2, peak: 17.52, cap: 1.1, r: 4.45, spring: 4.65, ring: 0.72, mast: 24.7, rise: 2.4, late: true },
  small: { w: 9.35, in: 5.6, c: 14.46, peak: 16.64, cap: 1.1, r: 4.25, spring: 4.2, ring: 0.7, mast: 23.8, rise: 2.15, late: true, doors: true },
};
// Letters for bays. Two storeys: w four windows over two, d four over a door and a window, n two over one, e two over a door, s gate for a railway track, g the same with a shop front, a four windows over a flat arch with a door, v the same with a window. One storey: W two tall windows, U the same with small ones above, N a door, R a roll-up door, B bare wall.
export const FRONTS = {
  35: { a: [1124, -665.2], b: [1205.9, -614.3], shift: 0.7, mid: 48.2, g: 3.44, kind: 'north', top: 14.65, wings: [[0, 35.8, 'wswn'], [60.6, 96.4, 'ewsw']], ends: [true, false], deep: 11, fill: 'double', col: CREAM, sash: 0x3a423a, year: '1915–1916', text: 'Terminal of the Matson and American President liners; cruise ships still tie up here' },
  33: { a: [1205.9, -614.3], b: [1298.6, -555.8], shift: 0.7, mid: 62.9, g: 3.58, kind: 'north', top: 14.6, wings: [[0, 50.5, 'dwswwn'], [75.3, 109.6, 'ewgw']], ends: [false, true], deep: 11.5, fill: 'open', col: CREAM, sash: 0x3a423a, year: '1918–1919', text: 'Boats to Alcatraz leave from here' },
  31: { a: [1325, -534.5], b: [1395.2, -471.3], shift: 0.5, mid: 28.8, g: 3.58, kind: 'north', top: 14.68, wings: [[0, 16.4, 'wn'], [41.2, 94.4, 'ewswww']], ends: [true, false], deep: 11.5, fill: 'roll', col: CREAM, sash: 0x3a423a, year: '1917–1918', text: 'One long front joins it with Pier 29' },
  29: { a: [1395.2, -471.3], b: [1463.4, -409.9], shift: 0.5, mid: 55.3, g: 3.65, kind: 'north', top: 14.68, wings: [[0, 42.9, 'wwswn'], [67.7, 91.8, 'nww']], ends: [false, true], deep: 11.5, fill: 'roll', col: CREAM, sash: 0x3a423a, year: '1915–1918', text: 'Burned in June 2012 and was rebuilt in the old form' },
  23: { a: [1644.7, -203.1], b: [1703, -122.4], shift: 0.72, mid: 24.7, g: 3.5, kind: 'late', top: 12.13, wings: [[0, 14.45, 'WN'], [34.95, 49.4, 'NW'], [49.4, 99.5, 'BRBRBRB']], ends: [true, false], deep: 10, fill: 'roll', col: PALE, sash: 0x4c5049, year: '1931–1932', text: 'The low building between Piers 23 and 19 is of 1961' },
  19: { a: [1703, -122.4], b: [1732.3, -82.9], shift: 0.72, mid: 24, g: 3.5, kind: 'late', top: 12.16, wings: [[0, 13.75, 'WN'], [34.25, 49.2, 'NW']], ends: [false, true], deep: 10, fill: 'roll', col: PALE, sash: 0x4c5049, year: '1936–1938', text: 'Built to the same drawings as Pier 9' },
  15: { a: [1821.7, 43.1], b: [1854, 88.5], shift: 0.65, mid: 27.9, g: 3.43, kind: 'small', top: 11.85, wings: [[0, 18.55, 'UU'], [37.25, 55.7, 'UU']], ends: [true, true], deep: 10, fill: 'glass', col: WHITE, sash: 0x47504e, name: 'Pier 15 (Exploratorium)', year: '1931', text: 'Since 2013 the Exploratorium, a museum of science and perception' },
  9: { a: [1887.1, 134.2], b: [1915.4, 174.3], shift: 0.75, mid: 24.5, g: 3.45, kind: 'late', top: 12.06, wings: [[0, 14.25, 'WN'], [34.75, 49.1, 'NW']], ends: [true, true], deep: 10, fill: 'glass', col: WHITE, sash: 0x47504e, year: '1936–1938', text: 'Offices and workshops; the bar pilots of the Golden Gate have their station here' },
  5: { a: [2018.9, 317.4], b: [2058.3, 371.1], shift: 0.42, mid: 33.3, g: 2.95, kind: 'bay', top: 14.2, wings: [[0, 20.9, 'ww'], [45.7, 66.6, 'wa']], ends: [true, true], deep: 12, fill: 'glass', col: WHITE, sash: 0x3b403d, year: '1920–1922', text: 'The shed on the pier behind it is gone; the front was restored in 2006' },
  3: { a: [2064.4, 379.4], b: [2125.3, 462.3], shift: 0.2, mid: 49.8, g: 2.92, kind: 'bay', top: 14.18, wings: [[0, 37.4, 'daawn'], [62.2, 102.9, 'dvvv']], ends: [true, false], deep: 11.5, fill: 'mullions', col: WHITE, sash: 0x3b403d, year: '1918–1919', text: 'River steamers to Sacramento and Stockton left from the terminal beside it, Pier 1½' },
  1: { a: [2125.3, 462.3], b: [2174.5, 529.2], shift: 0.2, mid: 50, g: 3.14, kind: 'bay', top: 14.03, wings: [[0, 37.6, 'wwaw'], [62.4, 83, 'dd']], ends: [false, true], deep: 11.5, fill: 'glass', col: WHITE, sash: 0x3b403d, year: '1930–1931', text: 'Seat of the Port of San Francisco since 2001' },
};
export const NARROW = 'neN', DEEP = 0.95; // letters of narrow bays; how far a portal stands in front of the wings

// The frame of a front: middle of its line, direction, length, and a place of it on the map.
export function layOf(p) { const l = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]), d = [(p.b[0] - p.a[0]) / l, (p.b[1] - p.a[1]) / l], o = [p.a[0] + d[0] * (p.shift ?? 0), p.a[1] + d[1] * (p.shift ?? 0)]; return { d, l, o, turn: Math.atan2(-d[1], d[0]), at: (x, z = 0) => [o[0] + d[0] * x - d[1] * z, o[1] + d[1] * x + d[0] * z], out: [-d[1], d[0]] }; }
