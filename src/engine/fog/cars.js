// The lights of the cars on the Golden Gate Bridge in the fog of a film (film.js): before each car its headlamps make a pale cloud, behind it the tail lamps a small red one, and both drive along with it.
// The cars are those whose lamps one sees from afar as points (world/things/night/streams.js), at the same place in the same second. For every picture their light is counted along the roadway, a number every 2.5 metres for either side of it.
import * as THREE from 'three';
import { frame } from '../materials.js';
import { LUX } from '../sky.js';
import { GG, LG } from '../../world/assets/landmarks/bridge/plan.js';

const FROM = -470, CELL = 2.5, N = 1024, SIDE = 4.7, f = (v, n = 3) => v.toFixed(n);
export const CARLIGHT = /* glsl */`
uniform sampler2D tCars;
vec3 carsNear(vec3 p) {
  vec2 d = p.xz - vec2(${f(GG.x)}, ${f(GG.z)}); float t = dot(d, vec2(${f(-GG.uz, 6)}, ${f(GG.ux, 6)})); if (p.y > 112.0 || p.y < 62.0 || abs(t) > 28.0) return vec3(0.0); float s = dot(d, vec2(${f(GG.ux, 6)}, ${f(GG.uz, 6)}));
  float road = s < 0.0 ? 74.5 + 0.01 * s : s > ${f(LG)} ? 74.5 - 0.004 * (s - ${f(LG)}) : 77.7 - 3.2 * pow((s - ${f(LG / 2)}) / ${f(LG / 2)}, 2.0), h = p.y - road - 1.2; vec4 c = textureLod(tCars, vec2((s - ${f(FROM)}) / ${f(CELL * N)}, 0.5), 0.0); vec2 a = exp(-(vec2(t + ${f(SIDE)}, t - ${f(SIDE)}) * vec2(t + ${f(SIDE)}, t - ${f(SIDE)}) + h * h) / 52.0);
  return vec3(1.25, 0.95, 0.68) * dot(c.rb, a) + vec3(4.35, 0.10, 0.015) * dot(c.ga, a); }
`;
export class Cars {
  constructor(engine) { this.e = engine; this.table = Object.assign(new THREE.DataTexture(new Float32Array(N * 4), N, 1, THREE.RGBAFormat, THREE.FloatType), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true }); }
  // The cars whose lane runs over the bridge: [first point of the lane, how many, its length, laps a day, swing of its waves, place on it, number of its own].
  find(S) { const { way, lanes, cars } = S.data, on = new Map(), at = i => [way[i * 4] * 0.25 - 9600, way[i * 4 + 2] * 0.02 - 20, way[i * 4 + 1] * 0.25 - 3600]; for (let l = 0; l * 5 < lanes.length; l++) { const o = lanes[l * 5]; let hit = 0; for (let k = 0; k <= lanes[l * 5 + 1]; k++) { const [x, y, z] = at(o + k); if (y > 60 && Math.abs((z - GG.z) * GG.ux - (x - GG.x) * GG.uz) < 16 && z < -1300 && z > -2700) hit++; } if (hit > 8) on.set(l, [...lanes.subarray(l * 5, l * 5 + 5)]); } const out = []; for (let i = 0; i * 4 < cars.length; i++) { const l = on.get(cars[i * 4]); if (l) out.push([...l, cars[i * 4 + 1] / 65536, cars[i * 4 + 2] / 65536, cars[i * 4 + 3] / 65536]); } return { list: out, at }; }
  // glow: how much more than in truth.
  drive(glow) {
    const a = this.table.image.data; a.fill(0); this.table.needsUpdate = true; const S = this.from ??= this.e.glows?.find(g => g.data?.lanes && g.u?.uDayA); if (!S || frame.uDusk.value > 1.8) return 0; const { list, at } = this.cars ??= this.find(S), day = ((S.moment() / 86400) % 1 + 1) % 1, A = Math.floor(day * 4096), B = day - A / 4096, share = S.u.uShare.value, turn = n => { const v = (n * A % 4096) / 4096 + n * B; return v - Math.floor(v); }, k = glow * frame.uGain.value * LUX; let n = 0;
    for (const [first, steps, L, laps, swing, place, rank, own] of list) {
      const dark = THREE.MathUtils.smoothstep(1.8 - 3.6 * own - frame.uDusk.value, 0, 0.35); if (!dark || rank > share) continue; const w = turn(1152) - (place * L / 700) % 1, s = (((place + turn(laps) + swing * Math.sin(w * 2 * Math.PI) / L) % 1) + 1) % 1, t = s * steps, i = Math.min(Math.floor(t), steps - 1), p = at(first + i), q = at(first + i + 1), u = t - i, x = p[0] + (q[0] - p[0]) * u - GG.x, z = p[2] + (q[2] - p[2]) * u - GG.z, along = x * GG.ux + z * GG.uz, side = z * GG.ux - x * GG.uz; if (along < FROM || along > FROM + CELL * N || Math.abs(side) > 16) continue;
      const go = Math.sign((q[0] - p[0]) * GG.ux + (q[2] - p[2]) * GG.uz) || 1, c = side < 0 ? 0 : 2; n++; for (const [off, wide, cd, ch] of [[7, 5, 4, 0], [-3.5, 3, 1.6, 1]]) { const m = along + go * off, g = Math.floor((m - FROM) / CELL); for (let b = Math.max(0, g - 7); b <= Math.min(N - 1, g + 7); b++) { const d = (FROM + (b + 0.5) * CELL - m) / wide; a[b * 4 + c + ch] += cd * k * dark * Math.exp(-d * d / 2); } } }
    return n;
  }
  dispose() { this.table.dispose(); }
}
