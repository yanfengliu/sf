// How the sun and the sky look in flying water.
// A single clear drop sends nearly all the light that meets it on ahead, bent by up to eighty degrees: against the sun it is brighter than white paper, from the side it is dark, and only 139 degrees from the sun it flashes once more (the rainbow). Worked out with ray optics, outer reflection to second inner one, then put into a short formula.
// Where drops hang close together the light goes through many of them and comes out on all sides: that part is white.
export const WET = /* glsl */`
uniform vec3 uSun, uSunCol;
float drop0(float c) { float e = 1.0 - c, b = (c + 0.752) / 0.026; return 0.50 * exp(-16.0 * e) + 0.80 * exp(-6.6 * e) + 0.0025 + 0.006 * max(0.0, -c) + 0.045 * exp(-b * b); }
float drop1(float c) { float p = drop0(c); return p / (1.0 + 1.5 * p); } // film rolls off towards white
// What a drop shows of everything that is not the sun: mostly what lies behind it, wide and upside down, and the sky above it
vec3 around(vec3 d) { return 0.46 * skyIrr(vec3(0.0, 1.0, 0.0)) + 0.34 * skyIrr(normalize(vec3(d.x, 0.25, d.z))) + 0.10 * skyIrr(vec3(0.0, -1.0, 0.0)); }
// d: from the eye to the drop; sun: share of it that gets straight to it; open: share that reaches the water there at all, and goes on from drop to drop; crowd: 0 alone, 1 in the thick of it
vec3 wet(vec3 d, float sun, float open, float crowd) { float c = dot(d, uSun); return uSunCol * (sun * drop1(c) * mix(0.92, 0.62, crowd) + open * crowd * (0.036 + 0.050 * max(0.0, -c))) + around(d) * (1.0 + 0.15 * crowd); }
`;
