// Coit Tower in numbers, measured in the laser scan of the city and, for what lies in the walls, in photographs whose camera was worked out from the scan. Heights above the sea, metres.
// Axes of the building: x to the west side, z to the entrance (heading 345.14 degrees), the middle of the shaft is 0, 0. Plain numbers only: the page reads this file at the start.
import { TOWER, TURN } from '../../hill/plan.js';
export const AT = TOWER, ROT = Math.PI - TURN * Math.PI / 180; // TURN: heading of the entrance, degrees from north to the east
const { sin, cos, PI } = Math;
// Place on the plan -> place in the world [x, z]
export const world = (x, z) => [AT[0] + x * cos(ROT) + z * sin(ROT), AT[1] - x * sin(ROT) + z * cos(ROT)];

export const Y = {
  under: 89.9, terrace: 91.15, sill: 91.72, soffit: 95.15, line: 95.9, roof: 95.55, parapet: 96.72,   // the gallery: foot of its walls, floor outside, floor inside, underside of the lintel, a second joint above it, tiles, top of the parapet
  flank: 96.79, front: 97.95, attic: 98.4, base: 99.95, plinth: 101,                                     // the entrance block in its steps, the square base, the round plinth of the shaft
  flutes: 128.1, collar: 128.85, walk: 129.2, foot: 129.56, rail: 130.35, arch: 135.53, deck: 136.1,   // end of the flutes, top of the shaft, floor behind the arches, foot and top of the balustrade, crown of the arches, floor of the visitors
  slit: 137.21, slitTop: 138.39, ledge: 138.85, rim: 139.15, rib: 141.85, top: 143.22,                 // the small openings, the ring under the lantern, top of the outer wall, of the ribs, of everything
};
// The gallery: half width of its corners, where a bow steps out, the slanting pier beside it, radius of lintel and plinth, the columns.
export const G = { half: 8.88, north: 8.77, step: 5.84, out: 9.81, flat: 5.44, lean: 4.48, R: 11.29, inner: [3.93, 9.33], columns: { R: 10.89, at: [7.1, 20.9], r: 0.365, flutes: 16 }, glass: [[1.33, 10.28], [4.06, 9.58]], wall: 0.47, slits: { at: 7, wide: 0.33, sill: 92.3, head: 94.64 } };
// The entrance: steps of its front (half width, how far out), the portal, the door, the round relief and the bundles of rods beside it.
// The two hollow posts of concrete at the outer corners of the terrace before the door, planted on top, and the walls with a square opening that join them to the front (half widths, how far out, heights).
export const E = { post: { x: [4.9, 6.45], z: [14.45, 16.45], top: 94.92, rim: 0.2, earth: 94.62 }, wall: { x: [5.25, 5.68], z: [10.9, 14.5], top: 94.2, hole: [12.9, 14.05, 92.3, 93.25] } };
export const F = { wing: [5.84, 10.94], flank: [3.42, 11.13], block: [3.02, 11.31], attic: [2.15, 10.6], portal: { half: 1.95, head: 94.82, back: 8.52, columns: [1.41, 10.87] }, door: { half: 0.95, head: 94.55 }, relief: { y: 96.4, r: 0.69 }, rods: { x: 1.24, half: 0.19, y: [95.72, 97.08] }, plaque: { x: [-2.86, -2.45], y: [91.86, 93.1] }, pole: { z: 10.35, top: 104.3 } };
// The base: a square of free walls (half widths across and along) round an eight-sided foot; behind its corners the wells are open to the sky. Then the round plinth and the shaft: radius of the ridges below and above, depth of the flutes; slits that light the stair, in two flutes of the east side by turns [degrees from the entrance to the west, height].
export const B = { x: 5.54, z: 5.68, thick: 0.36, eight: 5.6, well: 95.83, plinth: 5.45, shaft: [5.33, 5.1], deep: 0.14, flutes: 24, slits: [[-82.5, 126.2], [-97.5, 119.2], [-82.5, 112], [-97.5, 105.2]], door: { half: 0.5, high: 2.05 } };
// The crown: eight bays between eight piers. Bay wall, pier, their inner faces; half widths of bay, arch and small openings; the core with its round windows; the ring of the lantern.
export const C = { bay: 4.53, pier: 4.86, back: 4.06, half: 1.18, arch: 1.07, slits: { half: 0.26, step: 0.77 }, core: 2.92, eye: { y: 134.61, r: 0.52 }, balusters: 9, rail: 4.81, ring: { out: 4.12, in: 3.4, rib: 4.33, half: 0.88, inner: 0.7, crown: 141.83, spring: 140.95 } };
export const polar = (r, deg) => [r * sin(deg * PI / 180), r * cos(deg * PI / 180)]; // degrees from the entrance to the west
// What the list of famous places needs (regions/north-beach/famous.js): the ground plan with the porch as a notch, the doors in use [x, height, z, heading].
const { R, half, north, step, out } = G, bow = [-22, -11, 0, 11, 22].map(d => polar(R, d)), side = [[-half, half], [-step, half], [-step, out], ...bow, [step, out], [step, half]], turned = (l, r) => l.map(([x, z]) => [x * cos(r) + z * sin(r), z * cos(r) - x * sin(r)]);
const wing = [[F.wing[0], F.wing[1]], [F.wing[0], north], [half, north]], left = wing.map(([x, z]) => [-x, z]).reverse(), block = [[-F.flank[0], F.flank[1]], [-F.block[0], F.block[1]]], porch = [[-F.portal.half, F.block[1]], [-F.portal.half, F.portal.back], [F.portal.half, F.portal.back], [F.portal.half, F.block[1]]];
const outline = mid => [...left, ...block, ...mid, ...block.map(([x, z]) => [-x, z]).reverse(), ...wing, ...turned(side, PI / 2).slice(1), ...turned(side, PI), ...turned(side, -PI / 2)].map(p => world(...p).map(v => Math.round(v * 100) / 100));
const block4 = (x0, x1, z0, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(p => world(...p).map(v => Math.round(v * 100) / 100)), beside = [E.post, E.wall].flatMap(({ x: [a, b], z: [c, d] }) => [block4(a, b, c, d), block4(-b, -a, c, d)]);
// What nobody walks or flies through: each outline with the height at which it ends. The gallery with the porch as a notch, the higher block round the door, the square base, the shaft, then the posts and walls before the door.
const block3 = [[-F.flank[0], north], ...block, ...porch, ...block.map(([x, z]) => [-x, z]).reverse(), [F.flank[0], north]], round = r => Array.from({ length: 12 }, (_, i) => polar(r / cos(PI / 12), i * 30)), at2 = l => l.map(p => world(...p).map(v => Math.round(v * 100) / 100));
const walls = [[outline(porch), Y.flank], [at2(block3), Y.attic], [block4(-B.x, B.x, -B.z, B.z), Y.base], [at2(round(B.plinth)), Y.top], ...beside.map((p, i) => [p, i < 2 ? E.post.top : E.wall.top])];
export const ENTRY = { ring: outline([]), walls: walls.map(q => q[0]), tops: walls.map(q => q[1]), beside, doors: [[0, 9.6, 91.7, 345.1], [2.75, -10.9, 91.55, 165.1]].map(([x, z, y, h]) => { const [a, b] = world(x, z); return [Math.round(a * 100) / 100, y, Math.round(b * 100) / 100, h]; }) };
