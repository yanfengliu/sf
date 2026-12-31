// Ways for a camera straight through a vehicle, measured against everything in it and whoever sits there (tools/cabintest.mjs). Plain numbers, in metres of the vehicle: x to the right of whoever drives, y up from the road (the rail tops), z backwards from the middle.
//   THROUGH.race     points, to be read as one curve: bow(THROUGH.race, u) -> [x, y, z], u from 0 to 1; below 0 and above 1 it goes straight on
//   LOOKS.race       where the lens looks on it: rows of [u, heading, pitch, lens, sharp]: degrees from ahead to the right, degrees upwards, millimetres of a lens for a picture 36 mm wide, metres to what should be sharp
//   MOMENTS.race     what people do while the lens is at u: blink: the driver's lids are shut (crew.blink), rise: the hand of the child begins to come up (crew.rise)
//   HEADS.ev         where heads are in the ev, for whatever flies between them: middle of a head and the point between the eyes, with a small woman at the wheel and a child on the right behind; lining: the lowest the roof comes between them, above the driver's eyes the visor hangs a little lower; restraint: the top of the one in front on the right, 26 cm wide
import { through } from './fine.js';

// race: in at the open window of whoever drives, before their face, over hands and wheel, out through the open window on the right. Measured in the ev with a small woman at the wheel (Female_Adult_11), who sits with 8 cm of air above her head: 22 cm to her face, 8 to the sleeve of her right arm while she steers to the right, 12 to the frames of the windows, 21 to visor, mirror and head restraints.
// ev: the older one from right to left.
// A cable car is crossed slantwise: posts and grab poles stand at z -2.54 on both sides, right where the lever is. east: in on the right ahead of the middle post, over the lever, out on the left behind it, with the face of the gripman before the lens. west: the other way about, with the street ahead at the end.
export const THROUGH = {
  race: [[-1.6, 1.195, 0.115], [-0.80, 1.192, -0.205], [-0.60, 1.192, -0.340], [-0.42, 1.214, -0.470], [-0.20, 1.234, -0.480], [0.05, 1.212, -0.462], [0.40, 1.190, -0.400], [0.78, 1.173, -0.290], [1.6, 1.12, 0]],
  ev: [[1.6, 1.215, -0.011], [-0.136, 1.190, -0.352], [-1.6, 1.139, -0.048]],
  east: [[2.2, 1.97, -3.09], [0, 1.93, -2.54], [-2.2, 2.02, -1.99]],
  west: [[2.2, 2.02, -1.99], [0, 1.93, -2.54], [-2.2, 1.97, -3.09]],
};
// race: the driver's eyes stay a third below the upper edge while their face passes from the left of the picture to the right; from u 0.40 on the child behind on the right shows beside the head, and is what the lens turns to.
export const LOOKS = {
  race: [
    [-0.15, 100, -2, 24, 1.1], [0.05, 101, 0, 23, 0.90], [0.12, 103, 3, 22.5, 0.60], [0.18, 107, 6, 22, 0.43], [0.24, 116, 7, 21.5, 0.35], [0.30, 130, 6.5, 21, 0.32], [0.36, 145, 4.5, 21, 0.34], [0.42, 156, 2.5, 21, 0.36],
    [0.48, 160, 2, 21, 0.80], [0.56, 154, 1.5, 21, 1.28], [0.64, 141, 0, 21.5, 1.2], [0.72, 126, -1, 22, 1.8], [0.80, 114, -2, 22, 4], [0.90, 104, -2.5, 22, 6], [0.98, 99, -2.6, 22, 6],
  ],
};
// While the lens passes her face at 34 cm the lids come down once: she is out of the picture from 0.46 on. The hand of the child starts while the driver's head hides it and is half way up when it shows.
export const MOMENTS = { race: { blink: 0.41, rise: 0.28 } };
export const HEADS = { ev: { driver: { head: [-0.375, 1.306, -0.040], eyes: [-0.383, 1.310, -0.156] }, child: { head: [0.400, 1.310, 0.810], eyes: [0.400, 1.316, 0.760] }, lining: 1.510, visor: [-0.36, 1.468, -0.200], restraint: [0.360, 1.445, 0.208] } };
// The curve through these points: through three of them a bow, through more a line that bends evenly from one to the next.
const lines = new WeakMap();
export const bow = (L, u) => { if (L.length > 3) { let c = lines.get(L); if (!c) lines.set(L, c = through(L)); if (u >= 0 && u <= 1) return c(u); const e = u < 0 ? 0 : 1, p = c(e), q = c(Math.abs(e - 0.01)); return p.map((v, k) => v + (v - q[k]) * Math.abs(u - e) * 100); } const [a, b, c] = L; return a.map((v, k) => { const m = 2 * b[k] - (v + c[k]) / 2; return (1 - u) ** 2 * v + 2 * u * (1 - u) * m + u * u * c[k]; }); };
