// The work vehicles' share of the lettering sheet: one cell of 512 x 208 dots for all of them. Drawn by ../work.decals.js; the helpers only know these rectangles.
export const KEY = 'veh-work', W = 512, H = 208, KEYS = [[KEY, W, H]];
export const AT = { // left, top, width, height
  plateA: [4, 4, 128, 64], plateB: [136, 4, 128, 64], plateC: [268, 4, 128, 64], plateD: [400, 4, 108, 54], dot: [4, 72, 150, 34], dotB: [160, 72, 150, 34], dotC: [316, 72, 150, 34],
  keep: [4, 112, 220, 24], clear: [4, 140, 220, 16], unit: [230, 112, 84, 34], taxi: [320, 112, 110, 42], cab: [436, 112, 72, 32], holes: [470, 72, 37, 33],
  name: [4, 164, 300, 40], call: [312, 160, 168, 26], city: [312, 190, 168, 14],
};
export function cell(R, k) { const [x, y, w, h] = AT[k], e = 0.5, U = a => R.u0 + (R.u1 - R.u0) * a / W, V = a => R.v1 - (R.v1 - R.v0) * a / H; return { u0: U(x + e), u1: U(x + w - e), v0: V(y + h - e), v1: V(y + e), layer: R.layer ?? 0 }; }
