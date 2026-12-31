// Every kind of thing that stands on a roof: the ground it needs (w across, d along, metres), its height, and what is drawn of it from afar. No three.js here: the worker, Node and the page all read this table.
// name: its model in ../furniture/roof.js. gap: free ground it wants on all sides. reach: up to this distance the model is drawn (metres at a field of view of 50 degrees), beyond it the few boxes and bars below. seen: here it ends.
// size: how much is drawn of it from afar, which is also the order in which a block is stored, see SIZES. dyes: colours one of which it takes (the parts marked 'dye'); 'wall': that of the house.
// box(x, y, z, w, h, d, colour, rough, glow): x and z of its middle, y of its foot; glow 1: a milky pane, 2: a clear one, both light up at night; below zero: only that share of it is there, as with pickets. bar(from, to, radius, colour, metal, rough, radius at its end): thin ones cover only their share of a pixel.
export const linear = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); };
const paint = c => c === 'dye' ? { c: [1, 1, 1], dye: 1 } : { c: linear(c), dye: 0 };
const box = (x, y, z, w, h, d, c, rough = 0.8, glow = 0) => ({ at: [x, y + h / 2, z], half: [w / 2, h / 2, d / 2], ...paint(c), rough, glow });
const bar = (a, b, r, c, metal = 0, rough = 0.6, r1 = r) => ({ bar: 1, a, b, r, r1, ...paint(c), metal, rough });
const ZINC = '#8b8f8d', LEAD = '#6f7274', IRON = '#5a5754', CLAY = '#b7ab98', WHITE = '#d6d4cd', POT = '#8a5236', SILVER = '#a3a6a4';
const post = (x, z, h, r, c = ZINC, m = 0.3) => bar([x, 0, z], [x, h, z], r, c, m, 0.55), cap = (x, z, y, r, h, c = ZINC, r1 = r) => bar([x, y, z], [x, y + h, z], r, c, 0.3, 0.55, r1);

// Boxes and bars at most, by size: 0 pipes and small things, 1 flues and dishes, 2 whatever is as broad as a chimney or a skylight, 3 thin things of many parts.
export const SIZES = [{ boxes: 1, bars: 2, seen: 330 }, { boxes: 1, bars: 6, seen: 760 }, { boxes: 2, bars: 2, seen: 1500 }, { boxes: 2, bars: 8, seen: 420 }];

// group: what the plan counts it as.
export const KINDS = [
  // ---- pipes and flues
  { name: 'vent_pipe', size: 0, w: 0.16, d: 0.16, h: 0.46, gap: 0.08, reach: 46, seen: 260, far: [post(0, 0, 0.46, 0.04, '#6a6763')] },
  { name: 'vent_pipe_white', size: 0, w: 0.16, d: 0.16, h: 0.42, gap: 0.08, reach: 46, seen: 260, far: [post(0, 0, 0.42, 0.045, WHITE, 0)] },
  { name: 'vent_pipe_tall', size: 0, w: 0.18, d: 0.18, h: 0.95, gap: 0.08, reach: 52, seen: 300, far: [post(0, 0, 0.95, 0.052, '#6a6763')] },
  { name: 'vent_gooseneck', size: 0, w: 0.3, d: 0.34, h: 0.5, gap: 0.08, reach: 46, seen: 300, far: [post(0, 0, 0.5, 0.075), bar([0, 0.5, 0], [0, 0.42, -0.28], 0.075, ZINC, 0.3)] },
  { name: 'vent_mushroom', size: 0, w: 0.42, d: 0.42, h: 0.39, gap: 0.06, reach: 46, seen: 330, far: [post(0, 0, 0.27, 0.1), cap(0, 0, 0.26, 0.19, 0.1)] },
  { name: 'vent_turbine', size: 0, w: 0.44, d: 0.44, h: 0.6, gap: 0.08, reach: 52, seen: 330, far: [post(0, 0, 0.3, 0.155), cap(0, 0, 0.3, 0.2, 0.27)] },
  { name: 'vent_box', size: 0, w: 0.5, d: 0.5, h: 0.4, gap: 0.08, reach: 46, seen: 330, far: [box(0, 0, 0, 0.42, 0.26, 0.42, ZINC, 0.6)] },
  { name: 'flue_heater', size: 0, w: 0.34, d: 0.34, h: 1.05, gap: 0.08, reach: 60, seen: 330, far: [post(0, 0, 0.94, 0.065), cap(0, 0, 0.92, 0.11, 0.12)] },
  { name: 'flue_furnace', size: 0, w: 1.3, d: 0.6, h: 1.5, gap: 0.05, reach: 64, seen: 330, far: [post(0, 0, 1.36, 0.102), cap(0, 0, 1.35, 0.17, 0.19)] },
  { name: 'flue_group', size: 1, w: 0.8, d: 0.6, h: 1.1, gap: 0.08, reach: 60, far: [post(-0.24, 0, 0.98, 0.064), cap(-0.24, 0, 0.97, 0.105, 0.12), post(0.22, 0.1, 0.62, 0.052), cap(0.22, 0.1, 0.61, 0.09, 0.1), post(0.02, -0.26, 0.4, 0.038, IRON)] },
  { name: 'flue_twin', size: 1, w: 0.85, d: 0.4, h: 1.62, gap: 0.08, reach: 70, far: [post(-0.22, 0, 1.36, 0.1), post(0.22, 0, 1.3, 0.1), cap(-0.22, 0, 1.35, 0.17, 0.2), cap(0.22, 0, 1.29, 0.17, 0.2)] },
  { name: 'flue_trio', size: 1, w: 1.3, d: 0.42, h: 1.7, gap: 0.08, reach: 70, far: [post(-0.44, 0, 1.4, 0.1), post(0, 0, 1.46, 0.1), post(0.44, 0, 1.32, 0.1), cap(-0.44, 0, 1.39, 0.17, 0.2), cap(0, 0, 1.45, 0.17, 0.2), cap(0.44, 0, 1.31, 0.17, 0.2)] },
  { name: 'flue_tees', size: 1, w: 0.95, d: 0.5, h: 1.35, gap: 0.08, reach: 64, far: [post(-0.24, 0, 1.15, 0.085), post(0.24, 0, 1.02, 0.085), bar([-0.24, 1.2, -0.2], [-0.24, 1.2, 0.2], 0.1, ZINC, 0.3), bar([0.24, 1.07, -0.2], [0.24, 1.07, 0.2], 0.1, ZINC, 0.3)] },
  { name: 'flue_clay', size: 0, w: 0.42, d: 0.42, h: 1.12, gap: 0.08, reach: 60, seen: 330, far: [post(0, 0, 0.98, 0.1, CLAY, 0), cap(0, 0, 0.96, 0.15, 0.14, '#7a5a44')] },
  // ---- chimneys
  { name: 'chimney_brick', size: 2, w: 0.96, d: 0.76, h: 1.8, gap: 0.1, reach: 95, group: 'chimney', far: [box(0, -0.7, 0, 0.83, 2.1, 0.62, '#784a3f', 0.95), box(0, 1.38, 0, 0.93, 0.2, 0.72, '#6d4539', 0.95), cap(-0.17, 0, 1.58, 0.11, 0.22, '#8c6350'), cap(0.17, 0, 1.58, 0.11, 0.22, '#8c6350')] },
  { name: 'chimney_stucco', size: 2, w: 1.38, d: 0.86, h: 2.25, gap: 0.1, reach: 95, group: 'chimney', dyes: 'wall', far: [box(0, -0.7, 0, 1.1, 2.1, 0.58, 'dye', 0.92), box(0, 1.42, 0, 1.3, 0.2, 0.78, 'dye', 0.92), cap(-0.17, 0, 1.62, 0.13, 0.6, POT), cap(0.36, 0, 1.62, 0.11, 0.35, POT)] },
  { name: 'chimney_metal', size: 2, w: 0.88, d: 0.88, h: 1.8, gap: 0.1, reach: 95, group: 'chimney', dyes: 'wall', far: [box(0, -0.7, 0, 0.74, 2.0, 0.74, 'dye', 0.8), box(0, 1.29, 0, 0.84, 0.06, 0.84, LEAD, 0.6), post(0, 0, 1.68, 0.16), cap(0, 0, 1.68, 0.25, 0.09)] },
  // ---- light from above
  { name: 'skylight_dome', size: 2, w: 1.12, d: 1.12, h: 0.46, gap: 0.12, reach: 75, group: 'light', glass: 1, far: [box(0, 0, 0, 1.06, 0.24, 1.06, '#9b9992', 0.6), box(0, 0.24, 0, 0.92, 0.14, 0.92, '#cfd2ce', 0.2, 1)] },
  { name: 'skylight_flat', size: 2, w: 0.78, d: 1.38, h: 0.2, gap: 0.12, reach: 75, group: 'light', glass: 1, far: [box(0, 0, 0, 0.71, 0.16, 1.31, '#6d6a64', 0.6), box(0, 0.16, 0, 0.59, 0.012, 1.19, '#1c2426', 0.06, 2)] },
  { name: 'skylight_pitched', size: 2, w: 1.62, d: 2.12, h: 0.92, gap: 0.15, reach: 90, group: 'light', glass: 1, far: [box(0, 0, 0, 1.54, 0.36, 2.04, '#97958c', 0.75), box(0, 0.36, 0, 0.9, 0.36, 1.96, '#7f8f89', 0.2, 1)] },
  { name: 'skylight_lantern', size: 2, w: 2.1, d: 2.7, h: 1.36, gap: 0.2, reach: 110, group: 'light', glass: 1, dyes: 'wall', far: [box(0, 0, 0, 2.02, 0.7, 2.62, 'dye', 0.85), box(0, 0.7, 0, 1.2, 0.46, 2.5, '#7f8f89', 0.2, 1)] },
  { name: 'stair_head', size: 2, w: 1.4, d: 2.6, h: 1.55, gap: 0.2, reach: 110, group: 'hatch', dyes: 'wall', far: [box(0, 0, -0.65, 1.28, 1.3, 1.24, 'dye', 0.85), box(0, 0, 0.62, 1.28, 0.82, 1.24, 'dye', 0.85)] },
  { name: 'skylight_tube', size: 0, w: 0.5, d: 0.5, h: 0.32, gap: 0.1, reach: 46, seen: 330, group: 'light', far: [post(0, 0, 0.18, 0.2, '#a4a39d', 0.1), cap(0, 0, 0.18, 0.17, 0.12, '#d5d8d5')] },
  // ---- ways up
  { name: 'roof_hatch', size: 2, w: 1.08, d: 0.94, h: 0.36, gap: 0.3, reach: 75, group: 'hatch', far: [box(0, 0, 0, 1.02, 0.34, 0.87, '#8f928e', 0.6)] },
  { name: 'hatch_rail', size: 3, w: 1.7, d: 1.6, h: 1.1, gap: 0.2, reach: 75, group: 'hatch', far: [box(0, 0, 0, 1.02, 0.34, 0.87, '#8f928e', 0.6), bar([-0.78, 1.06, -0.66], [-0.78, 1.06, 0.66], 0.021, SILVER, 0.4), bar([0.78, 1.06, -0.66], [0.78, 1.06, 0.66], 0.021, SILVER, 0.4), bar([-0.78, 1.06, 0.66], [0.78, 1.06, 0.66], 0.021, SILVER, 0.4), bar([-0.78, 0.55, 0.66], [0.78, 0.55, 0.66], 0.021, SILVER, 0.4), ...[[-0.78, 0.66], [0.78, 0.66], [-0.78, -0.66], [0.78, -0.66]].map(([x, z]) => bar([x, 0, z], [x, 1.06, z], 0.021, SILVER, 0.4))] },
  // ---- on the air
  { name: 'satellite_dish', size: 1, w: 0.9, d: 0.9, h: 1.02, gap: 0.08, reach: 55, group: 'dish', loose: 1, far: [bar([0, 0, 0.16], [0, 0.62, 0.03], 0.021, '#74787a', 0.3), box(0, 0.42, -0.04, 0.6, 0.55, 0.12, '#b3b4b0', 0.5), bar([0, 0.42, -0.05], [0, 0.3, -0.4], 0.02, '#8a8d8c', 0.3)] },
  { name: 'dish_blocks', size: 1, w: 1.0, d: 1.0, h: 1.1, gap: 0.08, reach: 55, group: 'dish', loose: 1, far: [bar([0, 0, 0.16], [0, 0.7, 0.03], 0.021, '#74787a', 0.3), box(0, 0.5, -0.04, 0.6, 0.55, 0.12, '#b3b4b0', 0.5), bar([0, 0.5, -0.05], [0, 0.38, -0.4], 0.02, '#8a8d8c', 0.3), bar([-0.4, 0.05, 0.36], [0.4, 0.05, 0.36], 0.07, '#8c8880', 0, 0.95), bar([-0.4, 0.05, -0.2], [0.4, 0.05, -0.2], 0.07, '#8c8880', 0, 0.95)] },
  { name: 'aerial', size: 3, w: 0.4, d: 0.4, h: 2.4, gap: 0.35, reach: 60, group: 'aerial', loose: 1, far: [bar([0, 0, 0], [0.03, 2.35, 0], 0.017, '#7d807d', 0.3), bar([-0.66, 2.18, 0.29], [0.72, 2.18, -0.29], 0.012, SILVER, 0.5), ...[-0.62, -0.32, -0.02, 0.28, 0.58].map((x, i) => { const L = 0.58 - i * 0.08, c = 0.921, s = 0.389; return bar([x * c + 0.03 - L * s, 2.19, -x * s - L * c], [x * c + 0.03 + L * s, 2.19, -x * s + L * c], 0.0055, SILVER, 0.5); })] },
  // ---- cold and warm air
  { name: 'ac_split', size: 2, w: 0.95, d: 0.5, h: 0.76, gap: 0.18, reach: 60, group: 'machine', dyes: ['#d3d1c8', '#c5c2b6', '#dad9d3', '#b9b6aa'], far: [box(0, 0.11, 0, 0.86, 0.62, 0.32, 'dye', 0.6), box(-0.1, 0.17, -0.155, 0.5, 0.5, 0.02, '#4c4d4b', 0.7)] },
  { name: 'hvac_unit', size: 2, w: 1.0, d: 1.0, h: 0.92, gap: 0.3, reach: 70, group: 'machine', far: [box(0, 0.06, 0, 0.86, 0.82, 0.86, '#8f8d84', 0.65), box(0, 0.88, 0, 0.6, 0.01, 0.6, '#3a3a39', 0.8)] },
  { name: 'rtu', size: 2, w: 2.6, d: 1.4, h: 1.5, gap: 0.45, reach: 110, group: 'machine', dyes: ['#b7b3a6', '#c9c6bb', '#a3a199', '#9aa09a'], far: [box(0, 0, 0, 2.02, 1.4, 1.2, 'dye', 0.6), box(-1.2, 0.8, 0, 0.36, 0.42, 0.86, 'dye', 0.6), cap(0.68, -0.29, 1.4, 0.26, 0.08, '#6d6d68'), cap(0.68, 0.29, 1.4, 0.26, 0.08, '#6d6d68')] },
  { name: 'fan_upblast', size: 0, w: 0.95, d: 0.9, h: 0.98, gap: 0.15, reach: 80, seen: 700, group: 'machine', far: [box(0, 0, 0, 0.64, 0.34, 0.64, '#8b887f', 0.7), bar([0, 0.34, 0], [0, 0.78, 0], 0.24, '#8f9391', 0.3, 0.5, 0.41), bar([0, 0.78, 0], [0, 0.95, 0], 0.21, '#8f9391', 0.3, 0.5, 0.12)] },
  { name: 'cooler_unit', size: 2, w: 1.35, d: 0.85, h: 0.75, gap: 0.2, reach: 70, group: 'machine', dyes: ['#a9a79c', '#8f9290', '#b8b3a2'], far: [box(-0.05, 0.1, 0, 1.0, 0.44, 0.52, '#4c4e4c', 0.8), box(0, 0.65, 0, 1.24, 0.03, 0.76, 'dye', 0.55)] },
  { name: 'duct_elbow', size: 2, w: 0.75, d: 1.5, h: 1.5, gap: 0.15, reach: 80, group: 'machine', far: [box(0, 0, 0, 0.46, 1.0, 0.46, ZINC, 0.55), box(0, 1.0, -0.345, 0.46, 0.46, 1.15, ZINC, 0.55)] },
  { name: 'solar_tilt', size: 0, w: 1.72, d: 1.04, h: 0.36, gap: 0, reach: 80, seen: 1200, group: 'sun', far: [box(0, 0.2, 0, 1.7, 0.04, 1.02, '#121723', 0.12)] },
  { name: 'solar_flush', size: 0, w: 1.04, d: 1.72, h: 0.13, gap: 0, reach: 80, seen: 1200, group: 'sun', far: [box(0, 0.08, 0, 1.02, 0.036, 1.7, '#121723', 0.12)] },
  // ---- terraces, in pieces that are stretched to the length they need. A box whose glow lies below zero is see-through: that share of it is there
  { name: 'low_wall', size: 2, w: 1, d: 0.3, h: 0.8, gap: 0.02, reach: 90, group: 'wall', dyes: 'wall', long: 1, far: [box(0, 0, 0, 1, 0.75, 0.2, 'dye', 0.9), box(0, 0.75, 0, 1, 0.05, 0.28, '#b9b5aa', 0.5)] },
  { name: 'duct_run', size: 2, w: 1.2, d: 0.5, h: 0.56, gap: 0, reach: 70, group: 'machine', far: [box(0, 0.14, 0, 1.2, 0.4, 0.42, '#a3a6a6', 0.5)] },
  // ---- the plant of large houses: towers that cool the water, long machines that make the air, their duct, the screen around them, aerials of the telephone companies
  { name: 'cooling_tower', size: 2, w: 3.3, d: 2.44, h: 2.95, gap: 0.3, reach: 130, group: 'plant', dyes: ['#98a09a', '#b3b4ab', '#8b9591', '#a9a596'], far: [box(0, 0.3, 0, 2.5, 2.22, 2.1, 'dye', 0.65), box(0, 2.52, 0, 1.5, 0.4, 1.5, '#5b5f5c', 0.7)] },
  { name: 'air_handler', size: 2, w: 2.3, d: 6.7, h: 2.5, gap: 0.45, reach: 130, group: 'plant', dyes: ['#b3b2a8', '#c6c4b9', '#9da39e', '#a8a294'], far: [box(0, 0.3, 0.1, 1.98, 1.78, 6.0, 'dye', 0.6), box(0, 2.08, 1.8, 1.24, 0.36, 1.54, 'dye', 0.6)] },
  { name: 'duct_trunk', size: 2, w: 1.0, d: 2.4, h: 1.14, gap: 0, reach: 110, group: 'plant', far: [box(0, 0.42, 0, 0.92, 0.68, 2.4, '#a3a6a6', 0.45)] },
  { name: 'duct_drop', size: 2, w: 1.1, d: 1.3, h: 1.14, gap: 0.2, reach: 110, group: 'plant', far: [box(0, 0.42, -0.1, 0.92, 0.68, 1.1, '#a3a6a6', 0.45), box(0, 0, 0.17, 0.92, 0.42, 0.76, '#98999a', 0.5)] },
  { name: 'screen_panel', size: 2, w: 2.4, d: 0.16, h: 2.3, gap: 0, reach: 100, group: 'plant', dyes: ['#a8a79d', '#8d948f', '#bdb9ab', '#7d8483', '#97928a'], far: [box(0, 0.16, 0, 2.4, 2.12, 0.07, 'dye', 0.7)] },
  { name: 'cell_panels', size: 3, w: 2.6, d: 1.24, h: 2.8, gap: 0.1, reach: 110, seen: 700, group: 'mast', far: [box(-0.95, 1.05, 0.42, 0.3, 1.6, 0.14, WHITE, 0.5), box(0.95, 1.05, 0.42, 0.3, 1.6, 0.14, WHITE, 0.5), bar([0, 1.05, 0.42], [0, 2.65, 0.42], 0.15, WHITE, 0, 0.5), bar([-0.95, 0, 0.3], [-0.95, 2.5, 0.3], 0.03, ZINC, 0.3), bar([0.95, 0, 0.3], [0.95, 2.5, 0.3], 0.03, ZINC, 0.3), bar([-1.1, 1.3, 0.3], [1.1, 1.3, 0.3], 0.028, ZINC, 0.3), bar([-1.1, 2.3, 0.3], [1.1, 2.3, 0.3], 0.028, ZINC, 0.3), bar([-0.95, 0.1, -0.5], [-0.95, 1.3, 0.3], 0.025, ZINC, 0.3), bar([0.95, 0.1, -0.5], [0.95, 1.3, 0.3], 0.025, ZINC, 0.3)] },
  { name: 'deck_floor', size: 2, w: 1, d: 1, h: 0.16, gap: 0, reach: 90, group: 'deck', dyes: 'own', far: [box(0, 0, 0, 1, 0.16, 1, 'dye', 0.85)] },
  { name: 'rail_wood', size: 3, w: 1.2, d: 0.14, h: 1.07, gap: 0, reach: 62, seen: 700, group: 'rail', dyes: 'own', far: [box(0, 0.1, 0.02, 1.2, 0.88, 0.03, 'dye', 0.85, -0.42), bar([-0.6, 1.05, 0], [0.6, 1.05, 0], 0.05, 'dye', 0, 0.8), bar([-0.6, 0, 0], [-0.6, 1.05, 0], 0.045, 'dye', 0, 0.8)] },
  { name: 'rail_steel', size: 3, w: 1.2, d: 0.08, h: 1.07, gap: 0, reach: 62, seen: 500, group: 'rail', dyes: 'own', far: [box(0, 0.1, 0, 1.2, 0.95, 0.012, 'dye', 0.6, -0.15), bar([-0.6, 1.06, 0], [0.6, 1.06, 0], 0.021, 'dye', 0.1, 0.5), bar([-0.6, 0.1, 0], [0.6, 0.1, 0], 0.013, 'dye', 0.1, 0.5), bar([-0.6, 0, 0], [-0.6, 1.06, 0], 0.024, 'dye', 0.1, 0.5)] },
  { name: 'rail_cable', size: 3, w: 1.2, d: 0.12, h: 1.08, gap: 0, reach: 62, seen: 500, group: 'rail', dyes: 'own', far: [bar([-0.6, 1.06, 0], [0.6, 1.06, 0], 0.045, '#8a6a4b', 0, 0.7), bar([-0.6, 0, 0], [-0.6, 1.05, 0], 0.026, 'dye', 0.2, 0.5), ...[0.2, 0.41, 0.62, 0.83].map(y => bar([-0.6, y, 0], [0.6, y, 0], 0.0045, SILVER, 0.6))] },
  { name: 'rail_post', size: 0, w: 0.1, d: 0.1, h: 1.06, gap: 0, reach: 62, seen: 330, group: 'rail', dyes: 'own', far: [post(0, 0, 1.06, 0.047, 'dye', 0)] },
  { name: 'string_post', size: 0, w: 0.1, d: 0.1, h: 2.4, gap: 0, reach: 62, seen: 480, group: 'rail', dyes: 'own', far: [post(0, 0, 2.4, 0.03, 'dye', 0)] },
  { name: 'deck_chair', size: 3, w: 0.62, d: 0.66, h: 0.95, gap: 0.04, reach: 70, group: 'seat', loose: 1, far: [box(0, 0.38, 0, 0.5, 0.11, 0.46, '#a89c86', 0.85), box(0, 0.5, 0.27, 0.5, 0.44, 0.04, '#7d6650', 0.8), ...[[-0.25, -0.21], [0.25, -0.21], [-0.25, 0.24], [0.25, 0.24]].map(([x, z]) => bar([x, 0, z], [x, 0.63, z], 0.022, '#7d6650', 0, 0.8))] },
  { name: 'deck_table', size: 3, w: 1.5, d: 0.86, h: 0.75, gap: 0.04, reach: 70, group: 'table', far: [box(0, 0.69, 0, 1.5, 0.05, 0.86, '#8a6e54', 0.75), ...[[-0.65, -0.34], [0.65, -0.34], [-0.65, 0.34], [0.65, 0.34]].map(([x, z]) => bar([x, 0, z], [x, 0.69, z], 0.035, '#7b6149', 0, 0.8))] },
  { name: 'deck_umbrella', size: 2, w: 0.5, d: 0.5, h: 2.66, gap: 0, reach: 260, group: 'shade', far: [box(0, 2.08, 0, 2.2, 0.16, 2.2, '#cdc4ae', 0.95), box(0, 2.24, 0, 1.3, 0.2, 1.3, '#cdc4ae', 0.95), bar([0, 0, 0], [0, 2.1, 0], 0.022, '#7f6248', 0, 0.6)] },
  { name: 'deck_umbrella_green', size: 2, w: 0.5, d: 0.5, h: 2.66, gap: 0, reach: 260, group: 'shade', far: [box(0, 2.08, 0, 2.2, 0.16, 2.2, '#2f5747', 0.95), box(0, 2.24, 0, 1.3, 0.2, 1.3, '#2f5747', 0.95), bar([0, 0, 0], [0, 2.1, 0], 0.022, '#7f6248', 0, 0.6)] },
  { name: 'deck_umbrella_closed', size: 2, w: 0.5, d: 0.5, h: 2.55, gap: 0, reach: 80, seen: 600, group: 'shade', far: [box(0, 0, 0, 0.42, 0.08, 0.42, '#6c6a63', 0.9), bar([0, 1.12, 0], [0, 2.5, 0], 0.115, '#5b2c2c', 0, 0.95, 0.03), bar([0, 0, 0], [0, 1.2, 0], 0.022, '#7f6248', 0, 0.6)] },
  ...[['red', '#a8332a'], ['teal', '#2b7f86'], ['yellow', '#d2a02c'], ['white', '#d3d1c8']].map(([n, c]) => ({ name: 'deck_adirondack_' + n, size: 3, w: 0.8, d: 0.95, h: 1.0, gap: 0.04, reach: 70, group: 'seat', loose: 1, far: [box(0, 0.27, -0.06, 0.6, 0.1, 0.6, c, 0.6), box(0, 0.36, 0.34, 0.56, 0.56, 0.12, c, 0.6), bar([-0.33, 0.55, -0.35], [-0.33, 0.55, 0.35], 0.045, c, 0, 0.6), bar([0.33, 0.55, -0.35], [0.33, 0.55, 0.35], 0.045, c, 0, 0.6), bar([-0.29, 0, -0.27], [-0.29, 0.54, -0.27], 0.035, c, 0, 0.6), bar([0.29, 0, -0.27], [0.29, 0.54, -0.27], 0.035, c, 0, 0.6)] })),
  { name: 'deck_lounger', size: 2, w: 0.7, d: 2.0, h: 0.75, gap: 0.05, reach: 70, group: 'seat', far: [box(0, 0.24, -0.3, 0.62, 0.14, 1.3, '#3a5670', 0.95), box(0, 0.36, 0.6, 0.6, 0.3, 0.6, '#3a5670', 0.95)] },
  { name: 'deck_grill', size: 2, w: 1.36, d: 0.66, h: 1.22, gap: 0.06, reach: 70, group: 'grill', far: [box(0, 0.09, 0, 1.3, 0.8, 0.58, '#26282a', 0.85), box(0, 0.89, 0, 0.82, 0.28, 0.5, '#26282a', 0.85)] },
  { name: 'stool', size: 2, w: 0.34, d: 0.34, h: 0.45, gap: 0.03, reach: 46, seen: 300, group: 'seat', loose: 1, dyes: ['#b23a2e', '#2f6aa0', '#d8d4c8', '#3f7d55', '#c98a2c'], far: [box(0, 0.38, 0, 0.29, 0.07, 0.29, 'dye', 0.5), box(0, 0, 0, 0.25, 0.38, 0.25, 'dye', 0.5, -0.4)] },
  // ---- what people put there
  { name: 'pots_herbs', size: 2, w: 1.24, d: 0.5, h: 0.6, gap: 0.05, reach: 48, seen: 420, group: 'green', far: [box(0, 0, 0, 1.06, 0.22, 0.28, '#6b4a3a', 0.95), box(0, 0.2, 0, 1.08, 0.2, 0.34, '#475e2e', 0.95)] },
  { name: 'planter_long', size: 2, w: 1.3, d: 0.48, h: 0.9, gap: 0.04, reach: 60, seen: 600, group: 'green', far: [box(0, 0, 0, 1.2, 0.42, 0.4, '#6b5138', 0.95), box(0, 0.42, 0, 1.12, 0.3, 0.42, '#46602f', 0.95)] },
  { name: 'pot_shrub', size: 2, w: 0.7, d: 0.7, h: 1.3, gap: 0.05, reach: 60, seen: 600, group: 'green', dyes: ['#2f5272', '#8a5236', '#3d3e3d', '#c9c3b2', '#6f7f6a'], far: [bar([0, 0, 0], [0, 0.4, 0], 0.16, 'dye', 0, 0.6, 0.21), box(0, 0.5, 0, 0.56, 0.7, 0.56, '#3f5a2c', 0.95)] },
  { name: 'buckets', size: 0, w: 0.75, d: 0.45, h: 0.38, gap: 0.05, reach: 40, seen: 200, group: 'odds', dyes: ['#5f7f96', '#a03c2c', '#d9d6ca', '#4d6b4a', '#c08a2e'], far: [bar([-0.17, 0, 0], [-0.17, 0.36, 0], 0.125, '#d0cec5', 0, 0.7, 0.145), bar([0.17, 0, 0.03], [0.17, 0.27, 0.03], 0.11, 'dye', 0, 0.7, 0.14)] },
  { name: 'ladder_flat', size: 3, w: 0.5, d: 3.7, h: 0.1, gap: 0.05, reach: 48, seen: 260, group: 'odds', far: [bar([-0.19, 0.05, -1.8], [-0.19, 0.05, 1.8], 0.032, '#a8aaa6', 0.5), bar([0.19, 0.05, -1.8], [0.19, 0.05, 1.8], 0.032, '#a8aaa6', 0.5), ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map(z => bar([-0.19, 0.05, z], [0.19, 0.05, z], 0.015, '#a8aaa6', 0.5))] },
  { name: 'boards', size: 0, w: 0.7, d: 2.6, h: 0.16, gap: 0.05, reach: 44, seen: 260, group: 'odds', far: [box(0, 0, 0, 0.5, 0.1, 2.4, '#8f7a5e', 0.95)] },
  { name: 'roof_rolls', size: 0, w: 1.2, d: 0.75, h: 0.5, gap: 0.05, reach: 44, seen: 260, group: 'odds', far: [bar([-0.5, 0.13, -0.14], [0.5, 0.13, -0.14], 0.13, '#3a3b3a', 0, 0.95), bar([-0.48, 0.13, 0.14], [0.5, 0.13, 0.14], 0.13, '#5b5e5a', 0, 0.95)] },
  { name: 'ball', size: 0, w: 0.24, d: 0.24, h: 0.22, gap: 0.02, reach: 34, seen: 120, group: 'odds', dyes: ['#b4502c', '#c9c4b4', '#3f6d9a', '#b8a03a'], far: [bar([0, 0.02, 0], [0, 0.2, 0], 0.1, 'dye', 0, 0.7)] },
  { name: 'stool_stack', size: 0, w: 0.4, d: 0.4, h: 0.95, gap: 0.05, reach: 46, seen: 300, group: 'odds', dyes: ['#b23a2e', '#2f6aa0', '#d8d4c8', '#3f7d55', '#c98a2c'], far: [box(0, 0, 0, 0.27, 0.93, 0.27, 'dye', 0.5)] },
  // ---- Chinatown: washing on lines between two posts, the pole for the flag of a family association
  { name: 'wash_pole', size: 1, w: 0.16, d: 1.1, h: 1.86, gap: 0, reach: 60, seen: 420, group: 'wash', far: [post(0, 0, 1.84, 0.024, '#8b8f8d', 0.3), bar([0, 1.8, -0.52], [0, 1.8, 0.52], 0.018, '#8b8f8d', 0.3)] },
  { name: 'wash_shirt', size: 0, w: 0.72, d: 0.1, h: 0.7, gap: 0, reach: 52, seen: 420, group: 'wash', hung: 1, dyes: ['#d8d8d4', '#c9d3dc', '#39465e', '#8e2f33', '#5f6f62', '#d9d3c0', '#2d2f33'], far: [box(0, -0.7, 0, 0.56, 0.7, 0.02, 'dye', 0.95)] },
  { name: 'wash_towel', size: 0, w: 0.54, d: 0.1, h: 0.8, gap: 0, reach: 52, seen: 420, group: 'wash', hung: 1, dyes: ['#d6cfc0', '#b8c9cf', '#c79a8f', '#8fa58d', '#d9dad7', '#6f86a3'], far: [box(0, -0.78, 0, 0.52, 0.78, 0.02, 'dye', 0.95)] },
  { name: 'wash_trousers', size: 0, w: 0.46, d: 0.1, h: 1.0, gap: 0, reach: 52, seen: 420, group: 'wash', hung: 1, dyes: ['#34435c', '#2c2e33', '#6a6455', '#8b8778', '#47566e'], far: [box(0, -0.98, 0, 0.36, 0.98, 0.02, 'dye', 0.95)] },
  { name: 'wash_sheet', size: 0, w: 1.46, d: 0.12, h: 1.2, gap: 0, reach: 60, seen: 420, group: 'wash', hung: 1, dyes: ['#dadad5', '#cdd8dd', '#ddd2bd', '#d5c3c0'], far: [box(0, -1.18, 0, 1.42, 1.18, 0.02, 'dye', 0.95)] },
  { name: 'flag_pole', size: 1, w: 0.5, d: 0.5, h: 6.4, gap: 0.1, reach: 130, seen: 760, group: 'pole', far: [bar([0, 0, 0], [0, 6.2, 0], 0.046, '#d3d2cb', 0, 0.45, 0.028), cap(0, 0, 6.2, 0.07, 0.14, '#b98d35', 0.05)] },
  { name: 'folding_chair', size: 3, w: 0.6, d: 0.62, h: 0.82, gap: 0.05, reach: 44, seen: 200, group: 'seat', loose: 1, dyes: ['#8b8f8c', '#6a5a48', '#3c4a55', '#c9c6bc'], far: [box(0, 0.42, -0.02, 0.42, 0.03, 0.4, 'dye', 0.7), box(0, 0.6, 0.2, 0.42, 0.2, 0.03, 'dye', 0.7), bar([-0.21, 0, -0.24], [-0.21, 0.8, 0.2], 0.012, '#8b8f8c', 0.4), bar([0.21, 0, -0.24], [0.21, 0.8, 0.2], 0.012, '#8b8f8c', 0.4), bar([-0.19, 0, 0.24], [-0.19, 0.43, -0.16], 0.012, '#8b8f8c', 0.4), bar([0.19, 0, 0.24], [0.19, 0.43, -0.16], 0.012, '#8b8f8c', 0.4)] },
  { name: 'roof_drain', size: 0, w: 0.4, d: 0.4, h: 0.13, gap: 0.25, reach: 30, seen: 110, group: 'drain', far: [bar([0, 0, 0], [0, 0.12, 0], 0.13, '#2b2826', 0, 0.8, 0.07)] },
  { name: 'walk_pad', size: 0, w: 0.62, d: 0.92, h: 0.04, gap: 0, reach: 46, seen: 330, group: 'pad', far: [box(0, 0, 0, 0.6, 0.035, 0.9, '#7d7a72', 0.95)] },
  { name: 'post_block', size: 0, w: 0.14, d: 0.32, h: 0.1, gap: 0, reach: 40, seen: 130, group: 'block', far: [box(0, 0, 0, 0.1, 0.09, 0.28, '#6b5a45', 0.95)] },
];
// Things that end sooner than this are only on the card for the blocks nearby (tier 1).
export const NEARBY = 430; KINDS.forEach(k => { k.seen ??= SIZES[k.size].seen; k.tier = +(k.seen <= NEARBY); });
export const NUMBER = Object.fromEntries(KINDS.map((k, i) => [k.name, i]));
// The same as rows of a texture. boxes: four texels each (middle and glow; half sizes and roughness; colour and whether the thing's own colour goes in), bars: three (from and radius; to and radius there; colour, metal in tenths + roughness, negative with the thing's own colour).
export function tables() {
  const K = KINDS.length, nB = Math.max(...SIZES.map(s => s.boxes)), nS = Math.max(...SIZES.map(s => s.bars)), boxes = new Float32Array(K * nB * 12), bars = new Float32Array(K * nS * 12), kinds = new Float32Array(K * 4);
  KINDS.forEach((k, i) => {
    let b = 0, s = 0; const m = SIZES[k.size]; kinds.set([k.reach, k.seen, k.hung ? -k.h : k.h, 0], i * 4); /* what hangs has its middle below its place */
    for (const f of k.far) if (f.bar) bars.set([...f.a, f.r, ...f.b, f.r1, ...f.c, (Math.round(f.metal * 10) + Math.min(0.99, f.rough)) * (f.dye ? -1 : 1)], (i * nS + s++) * 12); else boxes.set([...f.at, f.glow, ...f.half, f.rough, ...f.c, f.dye], (i * nB + b++) * 12);
    if (b > m.boxes || s > m.bars) throw new Error(`${k.name} has more parts than its size allows`);
  }); return { K, nB, nS, boxes, bars, kinds };
}
// Three whole numbers of a colour as one, and back in the shader.
export const packed = c => { const n = parseInt(c.slice(1), 16); return n; };
