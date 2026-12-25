// Garage doors in the retaining walls of hillside lots: the car stands inside the bank, the house above it. The wall is the plane z = 0 and the door stands out from it towards -z.
// Zero is the sidewalk in front of its middle; sidewalks slope, so frame and door go on below it.
import { def } from './lib.js';

const FAR = [16, 36, 72], W = 2.46, H = 2.12, LOW = -0.42, MID = (H + LOW) / 2, TALL = H - LOW, both = fn => { for (const s of [-1, 1]) fn(s); };
const TRIM = { color: '#c9c4b6', rough: 0.62, kind: 'PAINT' }, IRON = { color: '#1a1b1b', rough: 0.5, metal: 0.3 }, GAP = { color: '#15140f', rough: 0.95 };
// Jambs, lintel and a drip edge over it, a hand deep, so that the leaf lies back in the wall.
const frame = (k, q, deep = 0.12) => { k.use(TRIM); both(s => k.bx(0.14, TALL, deep, s * (W / 2 + 0.07), MID, deep / 2, q ? 0 : 0.007)); k.bx(W + 0.40, 0.19, deep + 0.015, 0, H + 0.095, (deep + 0.015) / 2, q ? 0 : 0.007); if (q < 2) k.bx(W + 0.46, 0.035, deep + 0.065, 0, H + 0.2075, (deep + 0.065) / 2, q ? 0 : 0.005); };

// Four sections that roll up under the ceiling, raised fields, two vents below, a handle in the middle.
def('wall_garage', FAR, k => k.front(() => {
  const q = k.q, leaf = { color: '#cfcabf', rough: 0.52, kind: 'PAINT', tint: 0.94 }, groove = { ...leaf, color: '#7d796f' }, S = 0.53; frame(k, q); if (q > 1) { k.use(leaf).bx(W, TALL, 0.03, 0, MID, 0.015); return; }
  k.use(GAP).bx(W, TALL, 0.012, 0, MID, 0.006); k.use(leaf);
  for (let i = 0; i < 4; i++) { const y = S * (i + 0.5), low = i ? 0 : LOW; k.bx(W - 0.008, S - 0.014 - low, 0.026, 0, y + low / 2, 0.018, q ? 0 : 0.003); for (let j = 0; j < 4; j++) { const x = (j - 1.5) * 0.605; k.use(groove).bx(0.522, 0.382, 0.004, x, y, 0.0325); k.use(leaf).bx(0.486, 0.346, 0.016, x, y, 0.037, q ? 0 : 0.0065); if (!q) k.bx(0.39, 0.25, 0.007, x, y, 0.0475, 0.003); } }
  k.use(GAP); both(s => k.bx(0.30, 0.10, 0.010, s * 0.9075, 0.255, 0.052)); if (!q) { k.use({ color: '#9b988e', rough: 0.55 }); both(s => { for (let i = 0; i < 5; i++) k.at({ p: [s * 0.9075, 0.215 + i * 0.020, 0.058], r: [0.6, 0, 0] }, () => k.bx(0.29, 0.016, 0.003, 0, 0, 0)); }); }
  k.use({ color: '#8d908f', rough: 0.35, metal: 0.6, kind: 'METAL' }).bx(0.055, 0.075, 0.008, 0, 0.93, 0.036, q ? 0 : 0.002); if (!q) { k.pipe([[0, 0.93, 0.036], [0, 0.93, 0.075]], 0.007, 8); k.pipe([[-0.055, 0.93, 0.075], [0.055, 0.93, 0.075]], 0.0075, 8); }
}));

// Two leaves of upright boards on strap hinges, held by three rails.
def('wall_garage_boards', FAR, k => k.front(() => {
  const q = k.q, leaf = { color: '#8a6a4c', rough: 0.72, kind: 'WOOD', tint: 0.9 }, w = W / 2 - 0.006; frame(k, q); if (q > 1) { k.use(leaf).bx(W, TALL, 0.03, 0, MID, 0.015); return; }
  k.use(GAP).bx(W, TALL, 0.012, 0, MID, 0.006);
  both(s => k.at({ p: [s * W / 4, 0, 0] }, () => {
    k.use(leaf); const n = q ? 3 : 9, b = w / n; for (let i = 0; i < n; i++) k.bx(b - 0.010, TALL - 0.02, 0.024, (i - (n - 1) / 2) * b, MID, 0.018, q ? 0 : 0.0025);
    for (const y of [0.20, 1.02, H - 0.13]) k.bx(w - 0.03, 0.135, 0.022, 0, y, 0.041, q ? 0 : 0.004);
    k.use(IRON); for (const y of [0.20, H - 0.13]) { k.bx(0.46, 0.042, 0.007, s * (w / 2 - 0.25), y, 0.0555, q ? 0 : 0.0015); if (!q) for (let i = 0; i < 4; i++) k.at({ p: [s * (w / 2 - 0.07 - i * 0.115), y, 0.059], r: [Math.PI / 2, 0, 0] }, () => k.lathe([[0.008, 0], [0.006, 0.004], [0, 0.005]], 8)); }
    k.bx(0.04, 0.15, 0.007, -s * (w / 2 - 0.055), 1.02, 0.0555, q ? 0 : 0.0015); if (!q) k.pipe([[0, 0.955, 0.058], [0, 0.955, 0.088], [0, 1.085, 0.088], [0, 1.085, 0.058]].map(([, y, z]) => [-s * (w / 2 - 0.055), y, z]), 0.006, 7);
  }));
}));
