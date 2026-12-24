// What burns after dark, for the shaders of near and far houses alike: which windows have a light on, and how bright every kind of lamp is.
// The hour is read from where the sun stands below the horizon: in the north at midnight, before that in the west, after it in the east.
// homesLit: share of the rooms of flats and offices, shopsLit: share of the show windows.

// Brightness in the engine's own unit. A white wall in the noon sun is 5.7 there and about 33,000 candela per square metre in life, so one candela per square metre is 0.00017.
// With real numbers the camera needs no tricks: it opens by nine stops at night, and windows, signs and neon then stand to each other as they do in a photograph.
const CD = 5.72 / 33400, f = cd => (cd * CD).toFixed(5);
// Rooms are drawn as daylight shows them, dark towards the back, so the first two say how bright a white wall would be if all of the daylight share were lamp light.
export const LAMP_HOME = f(330), LAMP_SHOP = f(480), LAMP_SIGN = f(520), LAMP_NEON = f(900), LAMP_BULB = f(4000);
// The same in plain numbers for the rooms behind the glass (../interiors/): is the window or the shop with this seed (0..255, as openings() gives it) lit now, and in which colour? sun: direction towards the sun.
const clamp = v => Math.max(0, Math.min(1, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, chance = (seed, salt) => ((((seed & 255) * 167 + salt * 59 + 13) % 256) * 181 + 77) % 256 / 255;
export const nightHour = sun => Math.atan2(sun.x, -sun.z);
export const homesLit = hour => hour < 0 ? mix(0.36, 0.08, smooth(-1, -0.2, hour)) : mix(0.08, 0.26, smooth(0.7, 1.4, hour)), shopsLit = hour => hour < 0 ? mix(0.92, 0.36, smooth(-0.9, -0.3, hour)) : mix(0.36, 0.55, smooth(0.8, 1.4, hour));
export const windowLit = (seed, hour) => chance(seed, 7) <= homesLit(hour), shopLit = (seed, hour) => chance(seed, 6) <= shopsLit(hour);
export const lampOf = seed => { const h = chance(seed, 5); return h < 0.62 ? [1.75, 1.24, 0.70] : h < 0.80 ? [1.58, 1.30, 0.92] : h < 0.94 ? [1.36, 1.30, 1.16] : [0.55, 0.72, 1.10]; };
export const LIGHTS = /* glsl */`
float nightHour() { return atan(uSunDir.x, -uSunDir.z); } // -1.5 at dusk, 0 at midnight, 1.5 at dawn
float homesLit() { float a = nightHour(); return a < 0.0 ? mix(0.36, 0.08, smoothstep(-1.0, -0.2, a)) : mix(0.08, 0.26, smoothstep(0.7, 1.4, a)); }
float shopsLit() { float a = nightHour(); return a < 0.0 ? mix(0.92, 0.36, smoothstep(-0.9, -0.3, a)) : mix(0.36, 0.55, smoothstep(0.8, 1.4, a)); }
// Colour of the lamps in a room, h: 0..1. Mostly warm bulbs, some neutral ones, now and then only a screen.
vec3 lampOf(float h) { return h < 0.62 ? vec3(1.75, 1.24, 0.70) : h < 0.80 ? vec3(1.58, 1.30, 0.92) : h < 0.94 ? vec3(1.36, 1.30, 1.16) : vec3(0.55, 0.72, 1.10); }
`;
