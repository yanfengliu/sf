// The cruise terminal on Pier 27. v runs across the pier towards the bay (east), u along it away from the city (north), y above the sea, metres.
// Measured in the laser survey of 2023: every roof, eave, edge and the heights of walls, gangway, canopies and boarding bridge. After a photograph of 2019: the south side with its glass, mullions, doors, sign and letters.
// Guessed: the west side north of the glass, the east side's doors, the yard's machines, everything about the boarding bridge except its frame.
export const O = [1593, -369], TURN = -Math.atan2(0.11043153, 0.99388373), G0 = 4.55;
export const at = (v, u) => [O[0] + v * Math.cos(TURN) - u * Math.sin(TURN), O[1] - v * Math.sin(TURN) - u * Math.cos(TURN)].map(n => +n.toFixed(2));

export const CRUISE = {
  year: 2014, g: G0,
  // roofs in shallow folds: [u, height of the top, eastern edge from here on]
  west: { x: -0.4, line: [[0, 14.62, 15.4], [33, 15.6, 9.2], [41, 15.78, 9.2], [56, 15.28, 6.4], [77, 14.68, 6.4], [91, 14.95, 9.2], [118.5, 15.42, 9.2]] },
  east: { x: 18.7, line: [[3.5, 16.58, 39.1], [55.5, 15.2, 39.1], [92.5, 16.34, 39.1], [132.75, 15.17, 39.1]] },
  strip: { x: [15.4, 18.7], u: [14, 33], y: 14.72 }, // glass between the two
  // the spine between the halls: its flat roofs [from, to, height]
  spine: { x: [9.2, 20], u: [33, 158.75], rim: 16.92, roofs: [[33, 42.4, 15.72], [42.4, 47.2, 16.9], [47.2, 55, 15.52], [55, 93, 16.33], [93, 107.4, 14.32], [107.4, 131, 15.6], [131, 158.75, 15.55]], screen: [118, 158.4, 19] },
  glassW: { x: [3.3, 14.2], z: 1.5, back: 40, cell: [2.4, 1.23] }, // the hall of glass in the west
  recess: { u: [56, 91], canopy: [4.6, 8.5, 8.9] },
  columns: { x: 0.1, from: 1, step: 7.3, n: 17 },
  box: { x: [18.2, 37.3], z: 4.6, back: 10, y: [9.25, 10.2, 15.5], bar: 13.15 }, // the upper hall's end, all glass
  low: { z: 5.6, x: [18.2, 37.3], doors: [[22.4, 25.7, 2], [26, 32.8, 4]], top: 8 },
  side: { x: 39, u: [10, 131.4], sill: 11.2, doors: [20, 34, 48, 62, 98, 112] },
  block: { x: [13.7, 18.5], u: [1.6, 14], y: 8.42 }, sign: { x: [9, 18.5], z: 1.3, y: 8.55 },
  gang: { x: [38.95, 41.9], u: [84, 180.2], y: [10.35, 13.6], stairs: [[84, 73.6], [180.2, 190.4]] },
  shelter: { x: [-27.7, -22.6], u: [50, 98], y: 8.09 },
  bed: { x: [1.6, 12.4], u: [-16, -11.4] }, grass: { x: [12.8, 31.5], u: [-16.6, -13] }, fence: { x: 38.7, u: [-103, 9], y: 7.2 },
  // the yard in the north
  yard: { walls: [[9.4, 158.75, 9.4, 186.5, 7.1], [9.4, 186.5, 20.2, 186.5, 7.1], [9.4, 170, 20.2, 170, 7.1], [20.1, 158.75, 20.1, 200.8, 7.1]], strips: [[20.2, 21.6, 149, 201, 8.95], [29.6, 35, 172, 195, 7.42], [22, 24.4, 186, 195, 7.25]], pergola: { x: [35, 37.4], u: [132.8, 187], y: 10.4, low: 9, step: 2.45 }, wall: [38.2, 132.8, 180, 13.3], hall: { x: [19.2, 34.2], u: [200.8, 223.9], y: 9.98, rim: 10.5 }, boxes: [[10.8, 18.7, 166.4, 169.2, 7.75], [13.4, 16.6, 172.2, 177.4, 7.1], [12.4, 14.6, 174.6, 176.8, 7.5], [13.6, 17.4, 178, 185, 7.4], [14, 16, 161.6, 163.4, 6.9]] },
  bridge: { x: [42.7, 50.6], u: [167.8, 212.2], top: 19.4, low: 8.1, posts: [167.8, 174.2, 180.8, 187.5, 190.2, 197.7, 205.4, 212.2], body: [45, 50, 10.1], line: [[168, 12.9], [190, 12], [212, 12.1]], cab: [[43, 50.5, 164.4, 168.2, 10.2, 13.3], [48, 53.8, 163.6, 167, 10.6, 13.7]] },
};
