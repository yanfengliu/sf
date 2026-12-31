// The lamps a vessel under way has to show after dark, by the rules at sea: white at the mast over the bow, green to starboard, red to port, white astern. A yacht under sail has them in one lamp at the top of its mast, without the white ahead. So whoever looks over the bay sees by the colours which way a ship is going. And the two lights at the mouth of the harbour.
import { ANY } from '../../../engine/beams.js';
import { MARKS } from './wharf.js';

const WHITE = [1.36, 0.94, 0.56], GREEN = [0.15, 1.30, 0.55], RED = [4.35, 0.10, 0.015], EDGE = 112.5, smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Places in the frame of the ship (bow towards -z, starboard +x, as in assets/waterfront/boats.js) and candelas, about twice what the rules ask for: a lamp at the mast has to be seen for three to six sea miles, the others for two or three.
export const SHIPS = {
  ferry: { mast: [[0, 13.4, -4.4]], side: [3.08, 10.1, -5.2], stern: [0, 5.6, 19.5], cd: [90, 9, 9] }, excursion: { mast: [[0, 12.4, -5.3]], side: [2.3, 9.6, -6.5], stern: [0, 4.2, 16.1], cd: [90, 9, 9] }, tug: { mast: [[0, 15.2, -2]], side: [2.3, 9.3, -4.5], stern: [0, 3.4, 14.2], cd: [90, 9, 9] },
  runabout: { mast: [], side: [0.05, 1.32, -3.55], round: [0, 2.72, 1.4], cd: [9, 4, 4] }, container: { mast: [[0, 36, -138], [0, 56, 44]], side: [21.5, 45.4, 40], stern: [0, 19, 149.5], cd: [190, 24, 24] },
  sloopA: { mast: [], side: [0, 14.9, -0.75], stern: [0, 14.9, -0.75], cd: [0, 9, 9] }, sloopB: { mast: [], side: [0, 19.7, -0.95], stern: [0, 19.7, -0.95], cd: [0, 9, 9] }, sloopC: { mast: [], side: [0, 12.4, -0.55], stern: [0, 12.4, -0.55], cd: [0, 9, 9] },
};
// How much of each lamp somebody sees who stands at bearing a: degrees from the bow, to starboard positive. -> [white at the mast, green, red, white astern]
export const shown = a => { const b = Math.abs(a), ahead = smooth(EDGE + 1.5, EDGE - 1.5, b); return [ahead, ahead * smooth(-1, 1, a), ahead * smooth(1, -1, a), 1 - ahead]; };

// A source for the engine's beams. fleet: who tells the ships, each { type, matrix, x, z, ux, uz } (assets/waterfront/boats.js).
export function shipLights(engine, fleet) {
  return (B, dusk) => {
    const on = smooth(0.1, 0.9, -dusk); if (on <= 0) return; const eye = engine.camera.position;
    for (const b of fleet()) { const S = SHIPS[b.type]; if (!S) continue; const dx = eye.x - b.x, dz = eye.z - b.z, [ahead, green, red, astern] = shown(Math.atan2(dz * b.ux - dx * b.uz, dx * b.ux + dz * b.uz) * 180 / Math.PI), m = b.matrix.elements, lamp = (x, y, z, cd, tone, size = 0.08) => { if (cd > 0.05) B.disc(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14], 0, 1, 0, ANY, size, cd * on, tone, 0); }, [x, y, z] = S.side;
      for (const p of S.mast) lamp(...p, S.cd[0] * ahead, WHITE); lamp(x, y, z, S.cd[1] * green, GREEN); lamp(-x, y, z, S.cd[1] * red, RED); if (S.stern) lamp(...S.stern, S.cd[2] * astern, WHITE); if (S.round) lamp(...S.round, S.cd[0], WHITE); }
    for (const [x, y, z, colour] of MARKS) B.disc(x, y, z, 0, 1, 0, ANY, 0.15, 160 * on, colour === 'red' ? RED : GREEN, 4);
  };
}
