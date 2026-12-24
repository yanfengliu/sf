// Light inside the tunnels. No probe and no shadow knows about it: how much of the day gets in and what the lamps give is told by the distance to the nearer mouth, for walls, kerbs and pavement alike.
// d: metres behind the crown of the mouth, below 0 in front of it. kind: 0 vaults of 2012 and 2015 with amber lamps, 1 the bore of 1940 with warm white ones, 2 boxes.
//   inside   x: the share of daylight that is left (written as occlusion), y: what the lamps give (written as aux, 5.45e-5 a lux)
//            By day the lamps count ten times what they give: the eye gets used to the dark, the page's exposure does so only for a third of the way
//   lampHue  what the lamps' colour makes of a surface, given how much of its light is theirs
export const INSIDE = /* glsl */`
vec2 inside(float d, int kind) {
  float day = d < 0.0 ? mix(1.0, 0.55, smoothstep(-11.0, 0.0, d)) : 0.55 / (1.0 + d * d * 0.04), lux = mix((kind == 1 ? 1500.0 : 2300.0) + (kind == 1 ? 1800.0 : 5000.0) * exp(-max(d, 0.0) / 42.0), 110.0, uNight);
  return vec2(day, lux * smoothstep(-7.0, 5.0, d) * 5.45e-5 * (1.0 + 0.05 * (ign(gl_FragCoord.xy, uFrameNo) - 0.5))); }
vec3 lampHue(vec2 q, int kind) { float mine = q.y / (q.y + q.x * mix(0.50, 0.0006, uNight) + 1e-6); return mix(vec3(1.0), kind == 0 ? vec3(1.44, 0.92, 0.46) : kind == 1 ? vec3(1.14, 0.98, 0.80) : vec3(1.30, 0.95, 0.60), mine); }
`;
