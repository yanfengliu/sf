// Portico, C3.4. Local metres. The clipped parcel, axis and heights
// come from the registered public survey. Wall and opening locations
// are approximate from the public exterior diagram on page 129 of
// https://media.api.sf.gov/documents/011024_9_SBE_Update.pdf
export const origin = [3983.84, -2226.55], c = 0.883285628, s = 0.468835259;
export const world = (u, v) => [origin[0] + u * c + v * s, origin[1] - u * s + v * c];
export const local = (x, z) => [(x - origin[0]) * c - (z - origin[1]) * s, (x - origin[0]) * s + (z - origin[1]) * c];
export const lot = [[0,0],[58.511,-23.637],[58.513,85.31],[0,85.318]];
export const front = 4.28, rear = 4.65, floors = 6, homes = 148;
// Keep the new centre within the same 160 m run as the older record.
export const centre = [4026.5, -2209], top = 25.48;
export const levels = [front, 8.38, 11.68, 14.98, 18.28, 21.58, 24.88];
export const grade = u => front + (rear - front) * Math.max(0, Math.min(1, (u - 4.2) / 50.8));
export const johnson = u => 5.1 - 0.404 * u;
// Clockwise in east and south. Keep the street-side edges continuous
// for the footprint. The building itself draws window bays, canopies
// and inset doors. These are site assumptions, not surveyed doorways.
export const outline = [
  [4.2, 6.8], [8.6, johnson(8.6)], [32, johnson(32)], [53, johnson(53)], [55, -13.4],
  [55, 74.3], [48.6, 74.3], [48.6, 81.0], [9.6, 81.0],
  [9.6, 77.4], [4.2, 77.4],
];
export const court = [[18.6, 14.4], [39.8, 14.4], [39.8, 61.6], [18.6, 61.6]];
// e7 runs along -u and is the preferred ROOF_AXIS. The split in
// Johnson between e1 and e2 keeps the garage within the byte range.
// Johnson is the simulation entrance. The perpendicular from its edge
// endpoint (u24.712,v-10.511) meets the wall here. No real unit plans.
const outward = [-.404 / Math.hypot(1, .404), -1 / Math.hypot(1, .404)];
export const lobby = { e: 1, at: [26.668, johnson(26.668)], aim: outward, width: 2, y: front };
export const main = { e: 10, at: [4.2, 41.4], aim: [-1, 0], width: 2.2, y: front };
export const garden = { e: 4, at: [55, 34.2], aim: [1, 0], width: 1.9, y: rear };
export const garage = { e: 2, at: [43.6, johnson(43.6)], aim: outward, width: 6.1, y: 4.24 };

// Measured along Johnson Street from the middle of the garage.
export function johnsonPoint(along, out) {
  const [u, v] = garage.at, [a, b] = garage.aim;
  return world(u + out * a - along * b, v + out * b + along * a);
}
export function johnsonSlot(x, z) {
  const [u, v] = garage.at, [a, b] = garage.aim, [r, t] = local(x, z);
  return [-(r - u) * b + (t - v) * a, (r - u) * a + (t - v) * b];
}
