// What burns after dark, for the shaders of near and far houses alike: which windows have a light on, and how bright every kind of lamp is.
// The hour is read from where the sun stands below the horizon: in the north at midnight, before that in the west, after it in the east.
// homesLit: share of the rooms of flats and offices, shopsLit: share of the show windows.

// Brightness in the engine's own unit. A white wall in the noon sun is 5.7 there and about 33,000 candela per square metre in life, so one candela per square metre is 0.00017.
// With real numbers the camera needs no tricks: it opens by nine stops at night, and windows, signs and neon then stand to each other as they do in a photograph.
const CD = 5.72 / 33400, f = cd => (cd * CD).toFixed(5);
// Rooms are drawn as daylight shows them, dark towards the back, so the first two say how bright a white wall would be if all of the daylight share were lamp light. Seen from the street a room then has 10 to 60 cd/m2, a show window about 100: each shop burns its own lamps (shopLampOf).
export const LAMP_HOME = f(140), LAMP_OFFICE = f(110), LAMP_SHOP = f(80), LAMP_SIGN = f(150), LAMP_NEON = f(800), LAMP_BULB = f(4000), LAMP_SILK = f(48);
// The same in plain numbers for the rooms behind the glass (../interiors/): is the window or the shop with this seed (0..255, as openings() gives it) lit now, and in which colour? sun: direction towards the sun.
const clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const chance = (seed, salt) => ((((seed & 255) * 167 + salt * 59 + 13) % 256) * 181 + 77) % 256 / 255;
export const nightHour = sun => Math.atan2(sun.x, -sun.z);
export const homesLit = hour => hour < 0 ? mix(0.36, 0.08, smooth(-1, -0.2, hour)) : mix(0.08, 0.26, smooth(0.7, 1.4, hour)), shopsLit = hour => hour < 0 ? mix(0.92, 0.34, smooth(-1.2, -0.3, hour)) : mix(mix(0.34, 0.55, smooth(0.8, 1.4, hour)), 0.92, smooth(1.6, 2.2, hour));
// Lamps of a shop burn from morning on, 300 to 500 lux in life. In the last hour of the day that is as light as the street outside, and so it has to look. At night the camera is set for the street, where this would be burnt white: then shops show a quarter of it. -> times what they show at night; y: height of the sun (the y of its direction)
export const shopStrength = y => mix(1, 3.8, smooth(-0.12, -0.04, y));
// Offices light up by whole floors: one in five is lit nearly throughout, the others only here and there. house: seed of the house, k: the floor, counted from the first full one; late: is it one of the lit floors (as openings() says for the windows of an office)?
export const lateFloor = (house, k) => { const x = ((house & 255) * 29 + (k & 255) * 97 + 41) % 251; return (x * x * 7 + x * 31 + (house & 255) * (k & 7) * 3 + 19) % 251 < 50; };
export const officeLit = (late, hour) => late ? 0.92 : hour < 0 ? mix(0.17, 0.04, smooth(-1.0, -0.4, hour)) : mix(0.04, 0.13, smooth(0.9, 1.4, hour));
export const windowLit = (seed, hour, late) => chance(seed, 7) <= (late === undefined ? homesLit(hour) : officeLit(late, hour)), shopLit = (seed, hour) => chance(seed, 6) <= shopsLit(hour);
// The same for a room with several windows, votes: [[seed, size in square metres], …]: from which share of burning windows on (homesLit) most of its panes are lit. undefined: it has no windows.
export const glowOf = votes => { if (!votes?.length) return undefined; const l = votes.map(([seed, size]) => [chance(seed, 7), size]).sort((a, b) => a[0] - b[0]), half = l.reduce((s, q) => s + q[1], 0) / 2; let sum = 0; for (const [c, size] of l) if ((sum += size) > half) return c; return l.at(-1)[0]; };
// How much of its light a shop burns: all of it while it is open; when it has closed, one in two leaves a small light on for the night.
export const shopLight = (seed, hour) => shopLit(seed, hour) ? 1 : chance(seed, 9) < 0.5 ? 0.07 : 0;
// The lamps of a shop, a colour times a brightness: panels and tubes of 4000 kelvin, warm spots, cool old tubes.
export const shopLampOf = seed => { const h = chance(seed, 5), b = 0.35 + 0.95 * (h * 17.3 % 1); return (h < 0.42 ? [1.36, 0.94, 0.56] : h < 0.74 ? [1.77, 0.845, 0.272] : [1.12, 0.975, 0.78]).map(v => v * b); };
// Colours of lamps at 2700, 3000 and 4000 kelvin and of a screen, all of the same brightness, times a brightness of its own for every room.
export const lampOf = seed => { const h = chance(seed, 5), q = h * 17.3 % 1, b = 0.4 + 1.2 * q * q; return (h < 0.50 ? [1.94, 0.80, 0.19] : h < 0.78 ? [1.77, 0.845, 0.272] : h < 0.93 ? [1.36, 0.94, 0.56] : [0.30, 0.42, 0.75]).map(v => v * b); };
export const LIGHTS = /* glsl */`
float nightHour() { return atan(uSunDir.x, -uSunDir.z); } // -1.5 at dusk, 0 at midnight, 1.5 at dawn
float homesLit() { float a = nightHour(); return a < 0.0 ? mix(0.36, 0.08, smoothstep(-1.0, -0.2, a)) : mix(0.08, 0.26, smoothstep(0.7, 1.4, a)); }
float shopsLit() { float a = nightHour(); return a < 0.0 ? mix(0.92, 0.34, smoothstep(-1.2, -0.3, a)) : mix(mix(0.34, 0.55, smoothstep(0.8, 1.4, a)), 0.92, smoothstep(1.6, 2.2, a)); }
float shopLamps() { return ${LAMP_SHOP} * mix(1.0, 3.8, smoothstep(-0.12, -0.04, uSunDir.y)); } // see shopStrength
float skyWall() { float y = min(uSunDir.y, 0.12); return exp(min(-1.0, -2.87 + y * (31.0 - 100.0 * y))); } // how bright the sky alone makes a white wall, in the unit of the lamps: measured in the page for twelve heights of the sun
bool lateFloor(float house, float k) { int h = int(house * 255.0 + 0.5), x = (h * 29 + (int(k) & 255) * 97 + 41) % 251; return (x * x * 7 + x * 31 + h * (int(k) & 7) * 3 + 19) % 251 < 50; }
float officeLit(bool late) { float a = nightHour(); return late ? 0.92 : a < 0.0 ? mix(0.17, 0.04, smoothstep(-1.0, -0.4, a)) : mix(0.04, 0.13, smoothstep(0.9, 1.4, a)); }
// Colour and brightness of the lamps in a room, h: 0..1. Mostly warm bulbs, some neutral ones, now and then only a screen.
vec3 lampOf(float h) { float q = fract(h * 17.3); return (0.4 + 1.2 * q * q) * (h < 0.50 ? vec3(1.94, 0.80, 0.19) : h < 0.78 ? vec3(1.77, 0.845, 0.272) : h < 0.93 ? vec3(1.36, 0.94, 0.56) : vec3(0.30, 0.42, 0.75)); }
vec3 shopLampOf(float h) { return (0.35 + 0.95 * fract(h * 17.3)) * (h < 0.42 ? vec3(1.36, 0.94, 0.56) : h < 0.74 ? vec3(1.77, 0.845, 0.272) : vec3(1.12, 0.975, 0.78)); }
const vec3 SHOPLAMP = vec3(1.18, 0.76, 0.43), OFFICELAMP = vec3(1.46, 0.92, 0.48);
vec3 coated(vec3 c) { c /= vec3(0.82, 1.01, 1.28); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return mix(vec3(l), c, 0.5) * min(1.6, 0.42 / max(l, 0.01)); } // how coated glass mirrors. c: its colour as seen in the street, where it already shows a blue sky; that blue is taken out here, or it would count twice
const vec3 EDGE = vec3(0.46, 0.475, 0.47); // the edge of a storey on a glass front
float sheen(vec3 w, vec3 n) { return (0.74 + 0.52 * vnoise(vec2(dot(w.xz, vec2(-n.z, n.x)) * 0.055 + n.x * 31.0, w.y * 0.036))) * mix(0.72, 1.0, smoothstep(14.0, 80.0, w.y)); } // what a glass front mirrors is not one even sky: clouds in large patches, and lower down the houses across the street
vec3 stained(vec3 c) { return c * c / max(max(c.r, max(c.g, c.b)), 0.004); } // light that has gone through coloured plastic or silk is purer than what the same stuff throws back by day: a red lantern is red at night, not pink
float most(vec3 c) { return max(c.r, max(c.g, c.b)); } // a colour is stored below 1: what goes beyond that goes into the light given off, else red is cut off and warm light bleaches
`;
