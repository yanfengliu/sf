// Light inside the tunnels. No probe and no shadow knows about it: how much of the day gets in and what the lamps give is told by the distance to the nearer mouth, for walls, kerbs and pavement alike.
// d: metres behind the crown of the mouth, below 0 in front of it. kind: 0 vaults of 2012 and 2015 with amber lamps, 1 the bore of 1940 with warm white ones, 2 boxes, 3 the bright white tubes of Broadway, 4 the floods and small lamps of Stockton Street, 5 bare tunnels of railways, 6 the front below the house where little but daylight gets in.
//   inside   x: the share of daylight that is left (written as occlusion), y: what the lamps give (written as aux, 5.45e-5 a lux)
//            By day the lamps count ten times what they give: the eye gets used to the dark, the page's exposure does so only for a third of the way. uInside, how far the camera itself has come in (index.js), does the rest: a tunnel looks dark from the street and bright from within
//   lampHue  what the lamps' colour makes of a surface, given how much of its light is theirs
export const eyes = { uInside: { value: 0 } };
export const INSIDE = /* glsl */`uniform float uInside;
vec2 inside(float d, int kind) {
  float day = d < 0.0 ? mix(1.0, 0.55, smoothstep(-11.0, 0.0, d)) : 0.55 / (1.0 + d * d * (kind == 6 ? 0.014 : 0.04)), lux = mix((kind == 1 ? 1500.0 + 1800.0 * exp(-max(d, 0.0) / 42.0) : kind == 3 ? 1900.0 : kind == 4 ? 1500.0 : kind == 5 ? 500.0 : kind == 6 ? 900.0 : 2300.0 + 5000.0 * exp(-max(d, 0.0) / 42.0)) * mix(1.0, kind == 3 ? 4.0 : kind == 4 ? 3.4 : kind == 5 ? 3.5 : kind == 6 ? 2.4 : 1.5, uInside), kind == 3 ? 34.0 : kind == 5 || kind == 6 ? 5.0 : 15.0, uNight);
  return vec2(day, lux * smoothstep(-7.0, 5.0, d) * 5.45e-5 * (1.0 + 0.05 * (ign(gl_FragCoord.xy, uFrameNo) - 0.5))); }
vec3 lampHue(vec2 q, int kind) { float mine = q.y / (q.y + q.x * mix(0.50, 0.0006, uNight) + 1e-6); return mix(vec3(1.0), kind == 0 ? vec3(1.44, 0.92, 0.46) : kind == 1 ? vec3(1.14, 0.98, 0.80) : kind == 2 ? vec3(1.30, 0.95, 0.60) : kind == 4 ? vec3(1.12, 0.98, 0.80) : vec3(1.02, 1.0, 0.93), mine); }
`;
