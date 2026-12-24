// The buses' share of the lettering sheet: one cell of 1024 x 512 dots in which every piece has its place. Drawn by ../bus.decals.js; the helpers only know these rectangles.
export const KEY = 'veh-bus', W = 1024, H = 512, KEYS = [[KEY, W, H]];
export const SILVER = '#8d9092', RED = '#cb1e27'; // the paints: cut-in lettering stands on patches of the same colour
export const NUMBER = { bus40: '8842', trolley40: '5742', bus60: '6548', trolley60: '7235' }; // of the right series, but not a bus with a history
export const AT = { // left, top, width, height
  cav: [4, 4, 860, 102], muni: [872, 4, 148, 72], number: [4, 112, 122, 48], dark: [512, 112, 122, 48], // the numbers of the four types follow each other, 127 dots apart
  ca: [4, 166, 176, 42], plate: [186, 166, 120, 60], fare: [312, 166, 150, 70], notice: [468, 166, 108, 74], sheet: [582, 166, 76, 80], zero: [664, 166, 40, 88], icons: [710, 166, 44, 84], discs: [760, 166, 100, 28], strip: [760, 200, 112, 20], jack: [880, 166, 44, 28], warn: [930, 166, 86, 30], maker: [880, 202, 76, 28],
  back: [760, 234, 256, 24], web: [4, 234, 230, 22], card0: [4, 262, 220, 50], card1: [228, 262, 220, 50], card2: [452, 262, 220, 50], steps: [676, 262, 170, 20], stop: [676, 288, 170, 24], exit: [850, 262, 110, 16], seat: [850, 284, 60, 60], run: [4, 318, 96, 32], fee: [104, 318, 60, 32], keys: [168, 318, 96, 40], map: [270, 318, 180, 60],
};
const order = Object.keys(NUMBER);
// Rectangle of one piece on the finished sheet; R: where the whole cell lies.
export function cell(R, k, name = 'bus40', cut = 0) { const [x0, y, w, h0] = AT[k], h = h0 - cut, x = x0 + (k === 'number' || k === 'dark' ? Math.max(0, order.indexOf(name)) * 127 : 0), e = 0.5, U = a => R.u0 + (R.u1 - R.u0) * a / W, V = a => R.v1 - (R.v1 - R.v0) * a / H; return { u0: U(x + e), u1: U(x + w - e), v0: V(y + h - e), v1: V(y + e), layer: R.layer ?? 0 }; }
// Inside a cell: where its text begins, its base line above the lower edge, its width and the height of the capitals, in dots.
const TEXT = { cav: [11.4, 11.4, 836], muni: [5, 15, 138], number: [6.5, 6.3, 108.5], dark: [6.5, 6.3, 108.5], ca: [7, 5.5, 162], back: [4, 3.5, 248], web: [4, 5, 222] };
// Lettering that is cut into the paint: `on` which wall, from where to where the text runs (as read), its base line. Measured on 8806, 8942, 8935 and 8004.
const PLACES = [['right', 'cav', 5.533, 3.560, 2.517], ['right', 'number', 3.160, 2.840, 2.475], ['right', 'ca', -3.390, -3.850, 2.483], ['right', 'number', -4.557, -4.867, 2.473], ['right', 'muni', -1.830, -2.360, 0.922], ['right', 'muni', 4.990, 4.470, 0.922],
  ['left', 'cav', 3.560, 5.553, 2.517], ['left', 'number', 2.873, 3.180, 2.483], ['left', 'ca', -3.833, -3.373, 2.487], ['left', 'number', -4.790, -4.467, 2.480], ['left', 'muni', -2.370, -1.860, 0.916], ['left', 'muni', 4.410, 4.924, 0.922],
  ['mask', 'dark', 0.997, 0.690, 1.175], ['mask', 'muni', 0.105, -0.125, 0.874], ['rear', 'dark', -0.160, 0.170, 2.443], ['rear', 'web', -0.310, 0.350, 1.596], ['rear', 'back', -0.966, -0.255, 1.041]];
export function labels(R, name, { red, silver, trim }, places = PLACES) {
  return places.map(([on, k, a, c, y]) => { const [x, b, w] = TEXT[k], [, , W1, H1] = AT[k], s = (c - a) / w, d = Math.abs(s), t = on === 'mask' && k === 'dark' ? 4.5 : 0; return { on, sg: on === 'right' ? 1 : on === 'left' ? -1 : 0, m: on === 'rear' && y < 1.2 ? silver : y > 2 && (on === 'right' || on === 'left') ? red : silver, a0: a - x * s, a1: a + (W1 - x) * s, b0: y - (b - t) * d, b1: y + (H1 - b) * d, R: cell(R, k, name, t) }; });
}
