// No two trees of a kind are alike, though each kind has only one to five models: a slow wave of its own draws every crown out of the shape of its model, here it bulges, there it is drawn in, its top sags to one side, and the trunk leans a little.
// The wave moves wood, twigs and leaves alike, so nothing comes apart, and it is the same at every distance: the picture of a far tree is looked up through it (shaders.js, begin). The foot stays where it is, and nothing reaches beyond the radius the laser has measured.
// How far things may lie from where they grew, in radii of the crown. Trees that are cut back to their fists, palms, and the one whose boughs carry the parrots (roost.js) keep the shape of their model.
const MUCH = 0.20, OF = { pollard: 0, oldpollard: 0, poplar: 0, cordyline: 0, fanpalm: 0, phoenix: 0, yew: 0.05, juniper: 0.10, redwood: 0.12 };
export const unlike = id => OF[id] ?? MUCH;
// Near the open sea the west wind has bent them: trunks lean inland, the side of the wind is short and low, the other one long, and the whole crown rises away from the shore. 1 at the edge of the cliff, 0 two kilometres from it; kinds give way more or less, and behind houses there is little wind.
// COAST: from Fort Funston along the beach and round Lands End to the Golden Gate, metres (x east, z south). Every line of it is a place where the surf of surf.bin breaks or the last trees stand.
const COAST = [[-7249, 10752], [-7478, 9878], [-7714, 8623], [-7808, 7413], [-7924, 6160], [-8079, 5222], [-8192, 4275], [-8278, 3326], [-8394, 2700], [-8350, 2250], [-7954, 1950], [-7600, 1560], [-7019, 1490], [-6400, 1640], [-5921, 1335], [-5519, 400], [-4900, -800]], FAR = 420;
const GIVES = { cypress: 1, pine: 1, stonepine: 0.8, eucalyptus: 0.7, redwood: 0.35, yew: 0.4, brush: 0.6 };
export const windy = (x, z) => {
  if (x > -4200 || z > 3200 && x > -5800) return 0; let d = 1e9;
  for (let i = 1; i < COAST.length; i++) { const [a, b] = COAST[i - 1], [c, e] = COAST[i], u = c - a, v = e - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); }
  return d > 5 * FAR ? 0 : Math.exp(-d / FAR);
};
// Which of its individuals (species.js) the wind has made: flat on top, in layers, on a bare stem. Out there most of them look like that, whatever their height.
const SHAPED = { cypress: 2, pine: 2, stonepine: 1 };
export const shaped = (id, wind, chance) => wind > 0.3 && chance < 1.5 * wind ? SHAPED[id] ?? -1 : -1;
// How far this tree gives way, 0 to 1. wind: windy(), H: its height; the low ones are pressed down, the tall ones of a wood hold one another and only their tops are cut slantwise. near: houses stand round it or a street runs past
export const swept = (id, wind, H, seed, near) => !unlike(id) || wind < 0.04 ? 0 : Math.min(1, wind * (GIVES[id] ?? 0.85) * (0.8 + 0.5 * seed) * Math.min(1, Math.max(0.35, 1.3 - H / 22)) * (near ? 0.35 : 1));
// The same in numbers as blown() below, for the parts that are worked out without the card. lee(): which way, in the axes of the model; yaw: its turn
export const TOP = 0.42, LONG = 0.25, LOW = 0.17;
// How far from its foot a crown bent by w reaches sideways, and how far it is bent if the sphere round it has the radius r (layout.js). wide: radius of the crown, H: height of the tree
export const broad = (wide, H, w) => wide * (1 + LONG * w) + TOP * w * H;
export const bent = (r, H, wide) => { const w = (Math.sqrt(Math.max(0, r * r - H * H / 4)) - wide) / (LONG * wide + TOP * H); return w < 0.02 ? 0 : Math.min(1, w); };
export const lee = (s, seed, yaw) => { const a = 0.35 + 0.5 * (seed * 31 % 1 - 0.5) + yaw; return [Math.cos(a) * s, Math.sin(a) * s]; };
// p: a place beside the foot of the model, in its own axes; R: radius of its crown; A: unlike(); seed: the chance number of the tree
export const LEE = /* glsl */`vec2 lee(float s, float seed, vec2 cs) { float a = 0.35 + 0.5 * (fract(seed * 31.0) - 0.5); vec2 d = vec2(cos(a), sin(a)); return s * vec2(d.x * cs.x - d.y * cs.y, d.y * cs.x + d.x * cs.y); }
`;
export const ODD = /* glsl */`
vec3 odd(vec3 p, float R, float A, float seed) {
  float a = seed * 6.2831853, k = smoothstep(0.25, 1.3, p.y / R); vec3 q = p * (2.7 / R), h = a * vec3(1.0, 7.0, 13.0), w = 0.7 * sin(q.yzx * vec3(1.0, 1.2, 0.9) + h) + 0.3 * sin(q.zxy * vec3(1.9, 1.6, 2.1) + h.zxy + 2.0);
  p.xz += w.xz * (A * R * k) + vec2(cos(a * 5.0), sin(a * 5.0)) * (0.35 * A * fract(seed * 17.0) * max(p.y, 0.0)); p.y -= (0.3 - 0.3 * w.y) * A * R * k;
  float r = length(p.xz) / R; if (r > 0.8) p.xz *= (1.0 - 0.2 * exp(4.0 - 5.0 * r)) / r; return p;
}
// What the wind has made of it, after odd(). l: which way it leans in the axes of the model, as long as it is strong (0 to 1); k: how much more the tree is stretched upwards than sideways. TOP: how far the top lies from the foot, in heights; LONG: how much longer the side away from the wind is, LOW: how much lower the other one
${LEE}vec3 blown(vec3 p, float R, vec2 l, float k) {
  float s = length(l); if (s < 0.01) return p; float y = max(p.y, 0.0), t = smoothstep(0.0, 1.4, y / R), al = clamp(dot(p.xz, l) / (s * R), -1.0, 1.0);
  p.xz += l * (t * (${TOP.toFixed(2)} * k * y + ${LONG.toFixed(2)} * R * abs(al))); p.y -= ${LOW.toFixed(2)} * s * t * y * (1.0 - al); return p;
}
// Where a bough has died or none ever grew: pockets without leaves through which the sky is seen, many in one tree and hardly any in the next. p: where the shoot grew on the model
bool bare(vec3 p, float R, float A, float seed) {
  vec3 q = p * (4.4 / R) + seed * vec3(37.0, 71.0, 53.0); float n = sin(q.x) * sin(q.y * 1.1 + 1.0) + sin(q.z * 1.2) * sin(q.x * 0.7 + 2.0) + sin(q.y * 0.9 + 4.0) * sin(q.z);
  return n > mix(2.4, 1.05, fract(seed * 57.0)) + 1.5 * max(0.0, 1.0 - A * 5.0);
}
`;
