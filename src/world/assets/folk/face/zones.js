// Where on a head what kind of skin lies. All bodies share one net of the face and one layout of its picture (docs/work/people.md), so this is drawn once for everybody: x = |u - 0.5|, y = v of that picture, soft spots added up.
// Four numbers in each place of three small pictures:
//   0: how large and deep the pores are, how oily it is, how much it is lined, lips
//   1: how much blood shines through, how bluish it is (under the eyes), where a beard grows, down
//   2: where shade was painted into the pictures that has to go (under the jaw, on the neck), brows, the rims of the lids where painted lashes lie, ears
const { exp, min, max, abs, pow } = Math, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ACROSS = 256, DEEP = 3;
// Landmarks in the picture.
export const MARKS = { eye: [.070, .2835], lid: [.027, .0135], nose: [0, .343], wing: [.030, .349], hole: [.0155, .3555], mouth: [0, .4045], corner: .054, chin: [0, .462], ear: [.262, .352], brow: [.068, .247] };
// A soft spot: middle, half its size, how much, how square it is (2 round and soft, 6 almost even with a soft edge).
const spot = (x, y, [cx, cy, rx, ry, much, p = 2]) => { const a = abs(x - cx) / rx, b = abs(y - cy) / ry, r = p === 2 ? a * a + b * b : pow(pow(a, 2.4) + pow(b, 2.4), p / 2.4); return r > 9 ? 0 : much * exp(-r); }, sum = (x, y, L) => { let s = 0; for (const q of L) s += spot(x, y, q); return s; };
const PORES = [[0, .335, .040, .036, .95, 3], [.034, .347, .020, .020, .55], [.066, .335, .040, .034, .52], [.118, .352, .052, .050, .34], [0, .455, .050, .026, .40], [0, .205, .080, .042, .34, 3], [.140, .425, .075, .050, .26], [.045, .378, .030, .018, .22]];
const OIL = [[0, .325, .028, .046, .80, 3], [.030, .348, .018, .016, .45], [0, .205, .095, .046, .58, 3], [0, .457, .036, .022, .42], [.068, .322, .036, .020, .26], [.112, .322, .038, .026, .20], [.070, .272, .032, .012, .30]];
const LINED = [[0, .195, .150, .050, .85, 4], [.070, .305, .042, .020, .62, 3], [.118, .285, .030, .030, .62], [.070, .262, .034, .014, .45, 3], [0, .60, .60, .085, .95, 6], [.25, .52, .20, .06, .7, 4]];
const BLOOD = [[0, .346, .022, .018, .62], [.031, .350, .014, .016, .70], [.105, .345, .050, .040, .50], [.262, .350, .046, .066, .42, 4], [0, .460, .034, .020, .26], [0, .262, .020, .024, .12], [.024, .366, .020, .009, .30], [.099, .285, .010, .012, .22], [.044, .287, .010, .010, .40]];
const BLUE = [[.064, .3085, .030, .0085, .80, 3], [.050, .299, .016, .010, .55], [.046, .272, .016, .012, .30], [.070, .264, .030, .010, .22]];
const BEARD = [[0, .3835, .044, .0125, 1, 5], [0, .470, .095, .034, 1, 5], [.115, .462, .085, .034, .95, 5], [.178, .415, .034, .055, .85, 4], [.205, .345, .016, .045, .55, 4], [0, .4335, .020, .009, .75, 3], [.060, .425, .020, .030, .55, 3], [.09, .525, .16, .036, .62, 4], [.21, .47, .05, .03, .6, 3]];
const DOWN = [[.155, .375, .062, .065, .95, 4], [.105, .435, .080, .040, .75, 4], [0, .381, .040, .012, .70, 3], [0, .47, .06, .03, .55], [.19, .30, .035, .06, .85, 3], [.15, .20, .05, .06, .45, 3], [.12, .55, .30, .06, .60, 4], [.262, .350, .055, .075, .55, 4]];
const EVEN = [[0, .60, .70, .10, 1, 6], [0, .525, .30, .045, .95, 4], [.23, .50, .14, .06, .9, 4], [.30, .45, .06, .08, .6]];
const BROW = [[.052, .2525, .022, .0085, 1, 3], [.078, .2465, .024, .0085, 1, 3], [.101, .2535, .016, .0085, .8, 3]];
const RIM = [[.070, .2835, .041, .0245, 1, 6]], EAR = [[.262, .352, .042, .062, 1, 6]];
// The bare rims of the lids and the holes of the nose have none of all that.
const bald = (x, y) => max(spot(x, y, [.070, .2835, .029, .0125, 1.6, 6]), spot(x, y, [.0155, .3555, .0085, .0055, 1.5, 4]));
// Lips as they lie in the net; how they are painted differs from face to face, that is looked up in its own picture (skin.js here, lips()).
export const lips = (x, y, w = .054) => { const t = clamp(x / w), up = .4045 - .0155 * pow(1 - t, .75) * (1 - .30 * exp(-((x / .007) ** 2))), low = .4045 + .0195 * pow(1 - t * t, .85); return x > w ? 0 : ease(up - .0022, up + .0022, y) * ease(low + .0026, low - .0026, y); };
// How much down grows at a place, 0 to 1 (hair.js); on the ears it stays as it is painted
export const downy = (u, v) => { const x = abs(u - .5); return clamp(sum(x, v, DOWN) * (1 - clamp(bald(x, v))) * (1 - lips(x, v))); };
export function zones(n = ACROSS) {
  const a = new Uint8Array(n * n * 12), B = n * n * 4, C = B * 2; for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o += 4) {
    const x = abs((i + .5) / n - .5), y = (j + .5) / n, no = 1 - clamp(bald(x, y)), m = lips(x, y), s = no * (1 - m), put = (q, v) => { a[q] = clamp(v) * 255 + .5; };
    put(o, sum(x, y, PORES) * s); put(o + 1, sum(x, y, OIL) * s + .55 * m); put(o + 2, sum(x, y, LINED) * s); put(o + 3, m); put(B + o, sum(x, y, BLOOD) * no); put(B + o + 1, sum(x, y, BLUE) * no); put(B + o + 2, sum(x, y, BEARD) * s); put(B + o + 3, sum(x, y, DOWN) * s); put(C + o, sum(x, y, EVEN)); put(C + o + 1, sum(x, y, BROW)); put(C + o + 2, sum(x, y, RIM)); put(C + o + 3, sum(x, y, EAR)); } return a; }
