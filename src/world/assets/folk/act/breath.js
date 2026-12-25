// Breath of people who keep quite still, asleep for instance: belly and lower ribs swell, everything the body lies on or holds the head with stays where it is. (Standing and sitting people breathe with their captured clips.)
// How far: a quiet breath at rest is half a litre; lying down it lifts the belly by 5 to 10 mm and the breast bone by 1 to 3 (Kaneko and Horie 2012); in the rows of the bones that is a stretch from back to front, blended over the skin like
// any other movement of them. S.air: how far the belly comes forward, metres. S.lain: 1 if the front is lain on, so that the back rises instead.
import { B } from '../rig.js';
const SHARE = [[B.pelvis, .25, .05], [B.spine, 1, .2], [B.spine1, .75, .35], [B.spine2, .25, .6]], AT = [-.1, .05, .2, .35, .5, .65, .8];
export const air = { x: 0 }; // for hands on the belly: hand.js moves places with `heave` by that much
export const heave = bone => SHARE.find(s => s[0] === bone)?.[1] ?? 0;
export function swell(me, S, out, o) {
  const b = me.b, n = b.b, k = b.k, f = me.fit, y0 = n[B.pelvis * 3 + 1], h = n[B.neck * 3 + 1] - y0; for (const [i, w, u] of SHARE) {
    let j = 0; while (j < 5 && u > AT[j + 1]) j++; const t = (u - AT[j]) / (AT[j + 1] - AT[j]), F = (f.F[j] + (f.F[j + 1] - f.F[j]) * t) / k, K = (f.K[j] + (f.K[j + 1] - f.K[j]) * t) / k, y = y0 + u * h, c = i === B.spine2 ? B.neck : i === B.pelvis ? B.spine : i + 1, a = n[i * 3 + 1], v = Math.min(1, Math.max(0, (y - a) / ((n[c * 3 + 1] - a) || 1))), z = n[i * 3 + 2] + (n[c * 3 + 2] - n[i * 3 + 2]) * v, s = S.air * w / k / (F + K), z0 = S.lain ? z + F : z - K;
    for (let r = o + i * 12, e = r + 12; r < e; r += 4) { const g = out[r + 2] * s; out[r + 2] += g; out[r + 3] -= g * z0; } }
}
