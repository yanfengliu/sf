// Where hair ends on a head: how bright the hair is there without the skin beside it, and which dots beyond its edge are roots and not skin. For the bodies (draw.js) and for heads near the lens (look.js); both have the pictures under the same names.
export const AMONG = /* glsl */`
// x: how bright a dot of brightness l is against the hair around it, 1 as bright as that. y: how close to skin it lies, 0 to 1. The mean of the picture is no measure within a finger's breadth of the skin: with bright skin in it black hair has no sheen there, a dark band along the forehead, and dots half hair and half skin shine most of all, a pale line. So there the hair alone is asked. tuft: how much this is hair although the mask says skin (mask.js)
// hairs: the same mean in x, how close in y
vec2 hairs(vec3 L, float tuft) {
  float m = max(dot(textureLod(tSC, L, 4.5).rgb, vec3(0.2126, 0.7152, 0.0722)), 1e-4), k = textureLod(tSN, L + vec3(0.0, 0.0, uFew), 4.5).g * (1.0 - tuft); if (k < 0.02) return vec2(m, 0.0); float s = 0.05 * m, n = 0.05;
  for (int i = 0; i < 8; i++) { float a = float(i) * 2.399963, d = sqrt((float(i) + 0.5) / 8.0) * 14.0 / 512.0; vec3 q = L + vec3(cos(a) * d, sin(a) * d, 0.0); float w = 1.0 - textureLod(tSN, q + vec3(0.0, 0.0, uFew), 2.5).g * (1.0 - tuft); w *= w; s += w * dot(textureLod(tSC, q, 2.5).rgb, vec3(0.2126, 0.7152, 0.0722)); n += w; }
  float by = smoothstep(0.02, 0.10, k); return vec2(mix(m, s / n, by), by); }
vec2 among(vec3 L, float l, float tuft) { vec2 h = hairs(L, tuft); return vec2(l / h.x, h.y); }
// How far it stands out: what is much brighter than hair, close to skin, is skin that shows through and has no sheen
float stands(vec2 a) { return a.x * mix(1.0, smoothstep(2.0, 1.1, a.x), a.y); }
`;
// Hair does not end on the line of the mask: up to three centimetres beyond it the pictures still show roots, thin hair on the temple and short hair on the nape, and in some bodies a whole strand is on the wrong side of it; and just inside of it skin shows between the roots. Lit as skin, hair lay in the shade of the hair above, with an orange rim from light that creeps under the skin; lit as hair, skin was a golden hem in low sun, and a white dotted line round the ear where the sun came along the side of the head: a strand takes light from any side, skin does not. So near the line the colour decides, by the hair and the skin of this very head (mask.js, parts).
// skin: what the mask says, 0 hair, 1 skin; much: how much of this counts; thick: the same for hair on the side of the skin only, less at an ear, for its hollows are only dark. -> how much it is skin now, and how much its colour is that of hair
export const PARTED = /* glsl */`
vec2 parted(vec3 L, vec3 c, float skin, vec4 part, float much, float thick) {
  float k = textureLod(tSN, L + vec3(0.0, 0.0, uFew), 5.4).g; if (k > 0.98 || k < 0.12 || part == vec4(0.0)) return vec2(skin, 0.0); c = max(c, 1e-4);
  float hair = smoothstep(0.0, 1.0, dot(vec3(0.45 * log(max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 1e-3)), 3.0 * log(c.g / c.r), log(c.b / c.r)), part.xyz) - part.w); thick = mix(1.0, thick, smoothstep(0.55, 0.95, skin));
  return vec2(mix(skin, 1.0 - hair, smoothstep(0.98, 0.84, k) * smoothstep(0.12, 0.36, k) * much * thick), hair * much * thick); } // near the line the colour alone: where both had a say the old line stayed, as a thin seam through the hair
`;
