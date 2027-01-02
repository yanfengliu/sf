// No two trees of a kind are alike, though each kind has only one to five models: a slow wave of its own draws every crown out of the shape of its model, here it bulges, there it is drawn in, its top sags to one side, and the trunk leans a little.
// The wave moves wood, twigs and leaves alike, so nothing comes apart, and it is the same at every distance: the picture of a far tree is looked up through it (shaders.js, begin). The foot stays where it is, and nothing reaches beyond the radius the laser has measured.
// How far things may lie from where they grew, in radii of the crown. Trees that are cut back to their fists, palms, and the one whose boughs carry the parrots (roost.js) keep the shape of their model.
const MUCH = 0.20, OF = { pollard: 0, oldpollard: 0, poplar: 0, cordyline: 0, fanpalm: 0, phoenix: 0, yew: 0.05, juniper: 0.10, redwood: 0.12 };
export const unlike = id => OF[id] ?? MUCH;
// p: a place beside the foot of the model, in its own axes; R: radius of its crown; A: unlike(); seed: the chance number of the tree
export const ODD = /* glsl */`
vec3 odd(vec3 p, float R, float A, float seed) {
  float a = seed * 6.2831853, k = smoothstep(0.25, 1.3, p.y / R); vec3 q = p * (2.7 / R), h = a * vec3(1.0, 7.0, 13.0), w = 0.7 * sin(q.yzx * vec3(1.0, 1.2, 0.9) + h) + 0.3 * sin(q.zxy * vec3(1.9, 1.6, 2.1) + h.zxy + 2.0);
  p.xz += w.xz * (A * R * k) + vec2(cos(a * 5.0), sin(a * 5.0)) * (0.35 * A * fract(seed * 17.0) * max(p.y, 0.0)); p.y -= (0.3 - 0.3 * w.y) * A * R * k;
  float r = length(p.xz) / R; if (r > 0.8) p.xz *= (1.0 - 0.2 * exp(4.0 - 5.0 * r)) / r; return p;
}
// Where a bough has died or none ever grew: pockets without leaves through which the sky is seen, many in one tree and hardly any in the next. p: where the shoot grew on the model
bool bare(vec3 p, float R, float A, float seed) {
  vec3 q = p * (4.4 / R) + seed * vec3(37.0, 71.0, 53.0); float n = sin(q.x) * sin(q.y * 1.1 + 1.0) + sin(q.z * 1.2) * sin(q.x * 0.7 + 2.0) + sin(q.y * 0.9 + 4.0) * sin(q.z);
  return n > mix(2.4, 1.05, fract(seed * 57.0)) + 1.5 * max(0.0, 1.0 - A * 5.0);
}
`;
