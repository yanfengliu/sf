// Where the animals of the zoo stand, walk, eat, drink and lie: plain numbers for whoever draws them (src/world/assets/zoo). Metres of the city, heights above the ground unless it says otherwise, headings in degrees clockwise from north.
// For every enclosure: ring (they never leave it), solid (what they walk round: [x, z, radius, height]), browse (bundles of leaves: [x, z, height of the middle, heading of whoever eats, radius]), hay ([x, z, radius, height]), water ([x, z, radius, level above the sea]: where they drink, standing outside), dust (bare earth they roll in: [x, z, radius]), shade (where they lie: [x, z, radius]), ways (worn tracks: lists of [x, z]), at (who stands where when one first looks: { kind, who, x, z, heading, does }).
import { LOGS, SOUTH, NORTH, TREES } from './plan.js';
const logs = (x0, z0, x1, z1) => LOGS.filter(l => l[0] > x0 && l[0] < x1 && l[1] > z0 && l[1] < z1).flatMap(([a, b, c, d, r0, r1]) => { const n = Math.ceil(Math.hypot(c - a, d - b) / 1.2); return Array.from({ length: n + 1 }, (_, i) => [+(a + (c - a) * i / n).toFixed(2), +(b + (d - b) * i / n).toFixed(2), +((r0 + (r1 - r0) * i / n) / 2 + 0.25).toFixed(2), r0]); });
const trunks = (z0, z1) => TREES.filter(t => t[1] > z0 && t[1] < z1).map(([x, z, h]) => [x, z, +(0.28 + 0.03 * h).toFixed(2), h]);

// Poles of eucalyptus with a crossbeam; the bundle hangs free in front of it. pole: where it stands.
export const BROWSE = [
  { name: 'A', at: [-7464.05, 7745.75], high: 4, from: 92, pole: [-7462.9, 7744.9], r: 0.34 },
  { name: 'C', at: [-7476.9, 7726.4], high: 4.5, from: 250, pole: [-7475.7, 7726.2], r: 0.36 },
  { name: 'B', at: [-7488.5, 7738.2], high: 2.9, from: 200, pole: [-7488.9, 7739.5], r: 0.3 },
];
export const ROCKS = [[-7474.4, 7733.4, 0.55, 0.5], [-7475.3, 7734.4, 0.36, 0.3], [-7490.6, 7740.2, 0.7, 0.6], [-7461.8, 7747.9, 0.5, 0.45], [-7463, 7748.6, 0.3, 0.24], [-7484.9, 7722.4, 0.6, 0.5], [-7476.8, 7720.3, 0.45, 0.36], [-7498.4, 7746.2, 0.62, 0.55], [-7493.2, 7733.6, 0.4, 0.3]];
// Narrow trails beside the broad ways: the round of the young giraffe and the way one zebra takes to the water (src/world/assets/zoo/herd.js), trodden on the ground and nothing more. [who: 0 giraffe, 2 zebra, points]
export const TRACKS = [[0, [[-7459.6, 7732.2], [-7467.2, 7730.4], [-7474.5, 7729.4], [-7481, 7730], [-7488, 7730.4], [-7496.5, 7728], [-7500, 7730.2], [-7498, 7735.4], [-7491, 7736.6], [-7483.5, 7737.4], [-7476, 7738], [-7469, 7736.2], [-7465.6, 7731.4]]], [2, [[-7464.5, 7727.4], [-7469.5, 7724.2], [-7473.9, 7719.7], [-7476.2, 7717.2], [-7478.1, 7715.2], [-7479.4, 7713.8]]], [2, [[-7461.8, 7742.6], [-7465.4, 7739.2], [-7467.6, 7734.6], [-7466.2, 7729.6], [-7464.5, 7727.4]]]];
const poles = BROWSE.map(b => [...b.pole, 0.3, 5.2]);

export const SAVANNA = {
  ring: SOUTH, solid: [...trunks(7716, 7790), ...logs(-7500, 7718, -7440, 7770), ...ROCKS.map(r => [r[0], r[1], r[2] + 0.1, r[3]]), ...poles],
  browse: BROWSE.map(b => [...b.at, b.high, b.from, b.r]), hay: [[-7461.6, 7726.4, 1.1, 0.5], [-7488.6, 7727.8, 0.9, 0.4]],
  water: [[-7481, 7712, 3.2, 5.47], [-7486.4, 7712.4, 2, 5.47]], dust: [[-7476, 7739.4, 2.6], [-7490.5, 7745.6, 3]], shade: [[-7450.2, 7727.6, 1.1], [-7452.4, 7739.4, 1.1], [-7484.6, 7750, 1.6], [-7488.2, 7751.6, 1.6], [-7476.6, 7751.8, 1.1], [-7478.8, 7753.4, 1.1], [-7470.4, 7758.6, 1.6]],
  ways: [[[-7444.8, 7716], [-7452, 7724.5], [-7463, 7725], [-7474, 7729], [-7484, 7734], [-7494, 7736], [-7502, 7729.5], [-7505.5, 7722.5], [-7508, 7712], [-7519, 7700]], [[-7446.4, 7738.5], [-7456.5, 7735.5], [-7468, 7737.5], [-7478, 7734.5]], [[-7470, 7744.6], [-7473.5, 7739], [-7477, 7735]], [[-7481.5, 7718], [-7482, 7724], [-7482.6, 7733]], [[-7488.5, 7736], [-7489.5, 7744], [-7491, 7754], [-7496, 7762]]],
  at: [
    { kind: 'giraffe', who: 'A', x: -7466.8, z: 7745.6, heading: 92, does: 'eats from the bundle A' },
    { kind: 'giraffe', who: 'B', x: -7467.2, z: 7730.4, heading: 285, does: 'walks the way from the lodge towards the western bank' },
    { kind: 'giraffe', who: 'C', x: -7474.6, z: 7725.0, heading: 236, does: 'eats from the bundle C' },
    { kind: 'zebra', x: -7463.3, z: 7725.6, heading: 105, does: 'eats hay' }, { kind: 'zebra', x: -7461.0, z: 7728.2, heading: 340, does: 'eats hay' }, { kind: 'zebra', x: -7459.6, z: 7725.2, heading: 235, does: 'eats hay' }, { kind: 'zebra', x: -7476.2, z: 7717.2, heading: 320, does: 'goes to the water' },
    { kind: 'kudu', who: 'bull', x: -7452.2, z: 7725.6, heading: 265, does: 'stands at the edge of the shade' }, { kind: 'kudu', who: 'cow', x: -7450.2, z: 7727.6, heading: 300, does: 'lies' },
  ],
};
export const SAVANNA_NORTH = {
  ring: NORTH, solid: [], browse: [], hay: [[-7512.5, 7682.5, 1, 0.45]], water: [[-7476, 7693.4, 3, 5.4]], dust: [[-7488, 7677, 2.6]], shade: [[-7462, 7669.5, 1.6], [-7466.5, 7672.5, 1.1]], ways: [[[-7528, 7686], [-7514, 7686], [-7497, 7679], [-7478, 7681], [-7462, 7684], [-7452, 7692], [-7449, 7704]], [[-7519, 7700], [-7514, 7706], [-7508, 7712]], [[-7514, 7686], [-7511, 7695], [-7508.5, 7705], [-7507, 7713]]],
  at: [{ kind: 'zebra', x: -7511.4, z: 7683.6, heading: 310, does: 'eats hay' }, { kind: 'zebra', x: -7492, z: 7680, heading: 80, does: 'grazes' }, { kind: 'ostrich', x: -7470, z: 7683, heading: 250, does: 'walks the fence' }],
};
export default { savanna: SAVANNA, savannaNorth: SAVANNA_NORTH };
