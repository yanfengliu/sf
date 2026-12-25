import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { mix } from '../marina/plants.js';
import { CH } from './cliff-plan.js';
import { FACES } from './cliff-heights-scan.js';
import { clamp, noise, scan, skin } from './relief.js';

// The bare rock of Sutro Heights above the road: opposite the Cliff House (0), over the viaduct (1), at the bottom of the hill (2). Shape: laser scan; colour: photograph from Ocean Beach, tan and ochre, brown earth and dry plants where it is less steep.
plain('hrRock', 'rock', { weather: [0.12, 0.12, 0.24, 0] });
plain('hrEarth', 'concrete', { weather: [0.2, 0.04, 0.4, 0] });
const { min, floor } = Math;
const block = (u, y, v, m, q) => { const w = 0.9 * noise(u * 0.2 + q, y * 0.2, v * 0.2), a = (0.7 * u + 0.66 * v + 0.3 * y) / m + w, b = (y * 1.05 - 0.22 * u + 0.14 * v) / m + w * 0.7, c = (0.72 * v - 0.7 * u + 0.1 * y) / (m * 1.2) - w; return noise(floor(a) + 17 + q, floor(b) + 3, floor(c) + 41); };
// How much grows at a place: s is how steep it is (0 level, 1 upright).
const grows = (u, y, v, s) => clamp((noise(u * 0.17 + 9, y * 0.2, v * 0.17) * 0.6 + noise(u * 0.7, y * 0.7, v * 0.7) * 0.4 - 0.3 - s * 1.1) * 8);
const ROCK = [0x8e7351, 0x775e43, 0x604d38], DRY = [0x6d6640, 0x58582f, 0x7c6b45, 0x4a4f2b];

export function face(G, k, near) {
  const F = FACES[k], H = scan(F.h, F.n + 1), long = F.h.length / 2 / (F.n + 1) * 2, wide = F.n * 1.8, ragged = (u, v) => 9 * clamp(noise(u * 0.16, 3, v * 0.16) * 1.5 - 0.35) + 2.4 * noise(u * 0.7, 5, v * 0.7); CH(G); // where the rock ends plants creep into it: its border wanders up to ten metres
  return skin(G, near ? H : H.filter((_, i) => i % 2 === 0 || i === H.length - 1), F.a, F.b, {
    fine: near ? 3 : 1, crisp: near ? 0.7 : 0, sty: STY.hrRock, sink: (a, b, u, v) => 0.4 * clamp(1 - b * wide / 2) - 0.3 + 1.7 * clamp(1 - (min(a * long, (1 - a) * long, (1 - b) * wide) - ragged(u, v)) / 2),
    bump: (u, y, v, s) => { const g = grows(u, y, v, s), d = 0.9 * (noise(u * 0.3, y * 0.33, v * 0.3) - 0.45); return near ? d + (1 - g) * clamp(s * 3) * (1.1 * (block(u, y, v, 2.4, 0) - 0.42) + 0.42 * (block(u, y, v, 0.95, 6) - 0.5)) + g * 0.35 * (noise(u * 1.7, y * 1.5, v * 1.7) - 0.3) : d * 0.8; },
    paint: (u, y, v, s) => { const g = grows(u, y, v, s), a = noise(u * 0.21, y * 0.3, v * 0.21) * 1.5 - 0.25, b = noise(u * 0.8, y, v * 0.8), rock = mix(mix(ROCK[0], ROCK[1], clamp(a * 2)), ROCK[2], clamp(b * 1.8 - 0.7)), dry = mix(mix(DRY[0], DRY[1], clamp(a * 1.6)), b > 0.55 ? DRY[2] : DRY[3], clamp(b * 1.4 - 0.2)); return [mix(rock, dry, g), 0.82 + 0.3 * noise(u * 2.3, y * 2.4, v * 2.3), g > 0.5 || s < 0.35 ? STY.hrEarth : STY.hrRock]; },
  });
}
