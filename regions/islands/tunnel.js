// Bay Bridge, station zero at the west portal. The old W7 viaduct is
// straight through the bore. Both roads fan out at the eastern face.
// Keep heights and centres common to the traffic fit and the structure.
const x = 4674.712862, z = -852.596803;
export const c = .6424810137, s = .7663016032, span = 180.25;
export const locate = (u, t = 0) => [x + c * u + s * t, z - s * u + c * t];
export const along = (a, b) => (a - x) * c - (b - z) * s;
export const across = (a, b) => (a - x) * s + (b - z) * c;

const ease = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
export const spread = u => ease((u - 95) / (span - 95));
export const offset = (u, upper) => (upper ? -1.06 : 2.34) * spread(u);
export function height(u, upper) {
  // The west end follows the nearly level last bay. By the east
  // portal the uphill grades meet those of the two new spans.
  const t = u / span, a = upper ? 52.929755 : 42.629755;
  const b = upper ? 56.02 : 47.95, grade = upper ? .031 : .039;
  return a + (b - a) * ease(t) + span * t * (1 - t) * (-.002 * (1 - t) - grade * t);
}

export function station(u, upper) {
  return [...locate(u, offset(u, upper)), height(u, upper)];
}

// The rock through the middle of the hill stays above the crown. The
// survey near the end walls can cut through the vault on coarse meshes.
// Use the same roof mask as the other road tunnels.
export function roof() {
  const r = {
    at(u, p) { [p.x, p.z] = locate(u); p.ux = c; p.uz = -s; },
    of(x, z) { return [along(x, z), across(x, z)]; },
  };
  return {
    r, from: -2, to: span + 2, half: 17,
    at(u, t) {
      const side = Math.abs(t - .54 * spread(u));
      return [Math.min(u + .55, span + .55 - u, 12.7 + 1.12 * spread(u) - side), height(u, true) + 10.55];
    },
  };
}

// The ground can meet the lining at either portal. Keep the grass shader
// from growing blades out of the concealed face, preserving the hill above.
export function inBore(x, y, z) {
  if (x < 4656 || x > 4810 || z < -1008 || z > -834) return false;
  const u = along(x, z);
  return u > -1 && u < span + 1 && Math.abs(across(x, z) - .54 * spread(u)) < 14.2 && y < height(u, true) + 10.55;
}
