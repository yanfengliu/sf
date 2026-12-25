// The buses' share of the lettering sheet: one cell of 1024 x 352 dots, the same for all of them, in which every piece has its place (packed as tightly as it goes, 4 dots apart). Drawn by ../bus.decals.js; the helpers only know these rectangles.
export const KEY = 'veh-bus', W = 1024, H = 352, KEYS = [[KEY, W, H]];
export const SILVER = '#8d9092', RED = '#cb1e27', WHITE = '#e2e2de'; // the paints: cut-in lettering stands on patches of the same colour
export const NUMBER = { bus40: '8842', trolley40: '5742', bus60: '6548', trolley60: '7235' }; // what stands on a bus whose tint brings no number
// Fleet numbers are set figure by figure: 0 to 9 stand in a row, FIG dots apart, and the material moves each figure along to the one that tint.g asks for. The third part of its place on the sheet is -(10 k + d + 1) / 100: k figures follow it, d stands there by default. The sign with the run number shows the last three.
export const FIG = 27, FIGURES = { number: 4, dark: 4, lid: 4, runs: 3 };
export const AT = { // left, top, width, height
  cav: [128, 4, 680, 82], muni: [786, 230, 148, 72], number: [312, 158, 270, 48], dark: [312, 210, 270, 48], lid: [8, 170, 270, 48], runs: [8, 134, 270, 32],
  ca: [568, 278, 176, 42], plate: [184, 222, 120, 60], fare: [812, 88, 150, 70], notice: [590, 200, 108, 74], sheet: [812, 4, 76, 80], zero: [4, 4, 40, 88], icons: [966, 180, 44, 84], strip: [892, 60, 112, 20], jack: [966, 268, 44, 28], warn: [4, 96, 86, 30], maker: [48, 4, 76, 28],
  back: [308, 296, 256, 24], web: [308, 262, 230, 30], card0: [786, 186, 176, 40], card1: [128, 90, 176, 40], card2: [4, 222, 176, 40], steps: [786, 162, 170, 20], exit: [184, 286, 110, 16], fee: [702, 200, 60, 32], keys: [638, 152, 96, 40], vent: [766, 306, 240, 14], led: [590, 152, 44, 44], ledA: [966, 84, 44, 44], ribs: [966, 132, 44, 44], coil: [738, 152, 44, 44], mesh: [308, 90, 256, 64], perf: [568, 90, 240, 58], note: [4, 266, 160, 52], fine: [892, 4, 56, 52],
  sam: [4, 326, 200, 22],
};
// Rectangle of one piece on the finished sheet; R: where the whole cell lies.
export function cell(R, k, name = 'bus40', cut = 0) {
  const [x, y, w, h0] = AT[k], h = h0 - cut, e = 0.5, U = a => R.u0 + (R.u1 - R.u0) * a / W, V = a => R.v1 - (R.v1 - R.v0) * a / H, n = FIGURES[k]; if (n) return { u0: U(x), u1: U(x + FIG), du: U(x + FIG) - U(x), v0: V(y + h - e), v1: V(y + e), layer: R.layer ?? 0, figs: [...(k === 'runs' ? '042' : NUMBER[name] ?? NUMBER.bus40)].map(Number) };
  return { u0: U(x + e), u1: U(x + w - e), v0: V(y + h - e), v1: V(y + e), layer: R.layer ?? 0 };
}
// Inside a cell: where its text begins, its base line above the lower edge, its width and the height of the capitals, in dots.
const TEXT = { cav: [9, 9, 660], sam: [6, 5, 188], muni: [5, 15, 138], number: [0, 6.3, 108], dark: [0, 6.3, 108], ca: [7, 5.5, 162], back: [4, 3.5, 248], web: [4, 4, 222] };
// Lettering that is cut into the paint: `on` which wall, from where to where the text runs (as read), its base line. Measured on 8806, 8942, 8935 and 8004.
const PLACES = [['right', 'cav', 5.533, 3.560, 2.517], ['right', 'number', 3.160, 2.840, 2.475], ['right', 'ca', -3.390, -3.850, 2.483], ['right', 'number', -4.557, -4.867, 2.473], ['right', 'muni', -1.830, -2.360, 0.922], ['right', 'muni', 4.990, 4.470, 0.922],
  ['left', 'cav', 3.560, 5.553, 2.517], ['left', 'number', 2.873, 3.180, 2.483], ['left', 'ca', -3.833, -3.373, 2.487], ['left', 'number', -4.770, -4.447, 2.480], ['left', 'muni', -2.370, -1.860, 0.916], ['left', 'muni', 4.410, 4.924, 0.922],
  ['mask', 'dark', 0.997, 0.690, 1.175], ['mask', 'muni', 0.105, -0.125, 0.874], ['rear', 'dark', -0.160, 0.170, 2.430], ['rear', 'web', -0.310, 0.350, 1.596], ['rear', 'back', -0.966, -0.255, 1.041]];
// On the trolley bus the number stands beside the raised sign, the web address over the catchers.
const REAR_T = [['rear', 'dark', -0.166, 0.148, 2.675], ['rear', 'web', -0.347, 0.304, 1.587], ['rear', 'back', -0.881, -0.272, 0.929]], OF = { trolley40: [...PLACES.filter(p => p[0] !== 'rear'), ...REAR_T] };
// On the jointed buses the front half carries what stands before the middle door, the rear half the rest; over the wider arch of the third axle the lettering sits a little further back.
const ahead = p => p[0] === 'mask' || p[0] !== 'rear' && p[2] < 0, HALVES = [PLACES.filter(ahead), PLACES.filter(p => !ahead(p)).map(([on, k, a, c, y]) => { const d = k === 'muni' ? on === 'right' ? 0.030 : 0.060 : k === 'number' && on === 'left' ? -0.060 : 0; return [on, k, a + d, c + d, y]; })], HALVES_T = [HALVES[0], [...HALVES[1].filter(p => p[0] !== 'rear'), ...REAR_T]];
export function labels(R, name, { red, silver }, part = -1) { const places = part < 0 ? OF[name] ?? PLACES : (name === 'trolley60' ? HALVES_T : HALVES)[part];
  return places.map(([on, k, a, c, y]) => { const [x, b, w] = TEXT[k], H1 = AT[k][3], W1 = FIGURES[k] ? w : AT[k][2], s = (c - a) / w, d = Math.abs(s), t = on === 'mask' && k === 'dark' ? 4.5 : 0; return { on, sg: on === 'right' ? 1 : on === 'left' ? -1 : 0, m: on === 'rear' && y < 1.2 ? silver : y > 2 && (on === 'right' || on === 'left') ? red : silver, a0: a - x * s, a1: a + (W1 - x) * s, b0: y - (b - t) * d, b1: y + (H1 - b) * d, R: cell(R, k, name, t) }; });
}
