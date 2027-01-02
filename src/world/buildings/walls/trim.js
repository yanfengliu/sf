// Painted wood and iron one could touch: the frames, sills, ledges and pipes of a house within some metres of the lens. Paint that was brushed on along the board, coat over coat; it has come off first along the edges and where rain stands, and then an older colour shows, and at last grey wood or rust. Dust lies on what is level, drips hang on what is upright.
// Every flat side of a piece is a rectangle of its own that knows its size, so that wear can follow its edges.
import { gMaterial } from '../../../engine/materials.js';
import { FLASH, flashOf } from '../flash.js';
import { TOUCH_FRAG, TOUCH_VERT, own } from './touch.js';

// vUv: place on the piece, the first number along its longer side; what sets its pattern apart from that of others. vR.xy: its size. vS: seed of the house, 1 for iron. vW.x: how old the paint is, 0..1
const FRAG = /* glsl */`${TOUCH_FRAG} ${FLASH}
void main() {
  vec3 rel = fromCam(); float dist = length(rel); if (ign(gl_FragCoord.xy, uFrameNo) < max(smoothstep(uReach * 0.45, uReach * 0.65, dist), 1.0 - uBorn)) discard;
  vec3 N = normalize(vN); vec2 p = vUv.xy, q = p + vUv.zw, size = vR.xy, gx = dFdx(p) * uKeen, gy = dFdy(p) * uKeen, m = min(p, size - p); float px = max(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))), near = 1.0 - smoothstep(0.0015, 0.0050, px), fine = 1.0 - smoothstep(0.0004, 0.0013, px), seed = vS.x / 255.0, up = sat(N.y), under = sat(-N.y), e = min(m.x, m.y); bool iron = vS.y > 0.5;
  vec3 c = (iron ? lin(vCol) : weathered(lin(vCol))) * (0.96 + 0.07 * vnoise(q * vec2(1.1, 2.3))), was = c; float old = vW.x;

  // the film: strokes of the brush along the board, a wave where it ran before it dried
  vec3 s1 = slope(q * vec2(7.0, 380.0)), s2 = slope(q * vec2(23.0, 1150.0)), s3 = slope(q * vec2(19.0, 43.0)); float brush = iron ? 0.35 : 1.0; vec2 tl = -(vec2(s1.y * 0.02, s1.z) * 0.07 * near * brush + vec2(s2.y * 0.02, s2.z) * 0.10 * fine * brush + s3.yz * vec2(0.020, 0.045)); c *= 1.0 + 0.045 * near * brush * (s1.x - 0.5) + 0.05 * (s3.x - 0.5);

  // where it has come off: k grows with age, on edges, on sills; first an older coat shows, then what lies under all of them
  vec3 a = slope(q * vec2(9.0, 21.0)), b = slope(q * vec2(47.0, 88.0)), d = slope(q * 230.0); float arris = exp(-e / 0.0045), k = 0.09 * (h1(vUv.z * 0.137 + vUv.w * 0.71) - 0.62) + 0.51 * a.x + 0.31 * b.x + 0.14 * mix(0.5, d.x, near) + 0.16 * arris * (0.35 + 0.65 * vnoise(q * vec2(16.0, 16.0) + 40.0)) * (0.35 + 0.65 * old) + (iron ? 0.0 : 0.055 * up) - 0.05 * under + 0.34 * (old - 0.84) - 0.4 * (1.0 - smoothstep(0.010, 0.024, size.y)) - 0.10 * smoothstep(0.10, 0.28, min(size.x, size.y)) /* broad faces are mostly plaster or sheet: there it holds better */, w = 0.006 + 5.0 * px; // cables and thin rods have no paint to lose
  float off = smoothstep(0.665 - w, 0.665 + w, k), bare = smoothstep(0.725 - w, 0.725 + w, k), rim = near * off * (1.0 - smoothstep(0.665 + w, 0.700 + w, k)); vec2 g = vec2(9.0, 21.0) * 0.51 * a.yz + vec2(47.0, 88.0) * 0.31 * b.yz + 230.0 * 0.14 * d.yz * near;
  float which = h1(seed * 31.0 + 0.2); vec3 coat = iron ? mix(vec3(0.165, 0.062, 0.040), vec3(0.150, 0.155, 0.150), step(0.5, which)) : mix(mix(vec3(0.345, 0.335, 0.295), vec3(0.150, 0.175, 0.155), step(0.45, which)), vec3(0.27, 0.205, 0.145), step(0.78, which)), grain = slope(q * vec2(5.0, 610.0)), wood = mix(vec3(0.255, 0.225, 0.190), vec3(0.120, 0.092, 0.070), smoothstep(0.35, 0.8, grain.x) * near) * (0.8 + 0.4 * b.x), rust = mix(vec3(0.075, 0.034, 0.021), vec3(0.205, 0.088, 0.038), b.x) * (0.7 + 0.6 * d.x);
  if (!iron) coat = mix(coat, was, 0.42); /* most often the coat below is of a kindred colour: no black specks on white frames */ c = mix(c, coat * (0.9 + 0.2 * s3.x), off); c = mix(c, iron ? rust : wood, bare); tl += -normalize(g + 1e-5) * rim * 0.55 - vec2(0.0, grain.z) * 0.10 * bare * near * (iron ? 0.0 : 1.0); float cav = 1.0 - 0.18 * rim, rough = mix(0.46, 0.86, max(off * 0.7, bare));
  // cracks where the paint is old: they follow the grain, so a line ends where it would turn off to the side
  vec3 cr = slope(q * vec2(3.1, 74.0) + 9.0); vec2 cg = cr.yz * vec2(3.1, 74.0); float line = near * (1.0 - smoothstep(0.0002, 0.0005 + px, abs(cr.x - 0.5) / (length(cg) + 4.0))) * smoothstep(0.93, 0.995, abs(cg.y) / (length(cg) + 0.5)) * smoothstep(0.48, 0.66, a.x + 0.45 * (old - 0.72)) * smoothstep(0.45, 0.85, old) * (1.0 - bare) * (iron ? 0.0 : 1.0); c *= 1.0 - 0.42 * line; cav *= 1.0 - 0.3 * line;
  // the ends of a board, and the seam where it meets the next one
  float seam = size.x > 0.25 && !iron ? near * (1.0 - smoothstep(0.0004, 0.0016 + px, min(p.x, size.x - p.x))) : 0.0; c *= 1.0 - 0.6 * seam; cav *= 1.0 - 0.4 * seam;

  // years: dust and soot on what is level, most of it in the corners; runs of rain on what is upright, from its upper edge down; soot under ledges
  bool lies = abs(vTan.y) < 0.5; float far_ = lies ? (vBin.y > 0.0 ? size.y - p.y : p.y) : (vTan.y > 0.0 ? size.x - p.x : p.x), x = lies ? q.x : q.y, stand = 1.0 - max(up, under); vec2 z = vec2(x, far_);
  float dust = up * (0.22 + 0.55 * smoothstep(0.30, 0.75, a.x * 0.6 + b.x * 0.4) + 0.5 * exp(-m.y / 0.014)) * (0.5 + 0.5 * old), run = stand * smoothstep(0.50, 0.80, vnoise(vec2(z.x * 62.0, z.y * 2.2 + 3.0)) * 0.7 + vnoise(vec2(z.x * 190.0, z.y * 5.0)) * 0.3) * exp(-z.y / 0.16) * (0.35 + 0.65 * old);
  c = mix(c, vec3(0.175, 0.160, 0.138) * (0.8 + 0.4 * d.x), sat(dust) * 0.72); c *= mix(vec3(1.0), vec3(0.56, 0.52, 0.46), sat(run) * 0.50); c *= mix(vec3(1.0), vec3(0.66, 0.64, 0.61), under * (0.5 + 0.5 * a.x)); rough = mix(rough, 0.92, sat(dust + 0.5 * run));

  c = mix(was, c, 1.0 - smoothstep(0.004, 0.012, px)); vec3 n = normalize(N + vTan * tl.x + vBin * tl.y); float flag = 0.0, aux = 0.0; if (uNight > 0.0 && uWinN > 0) { vec3 from, tone; windows(rel, N, from, tone); glow(c, flag, aux, tone * max(dot(n, from), 0.0)); }
  writeG(min(c, vec3(0.86)), n, rough, 0.0, flag, aux, vAo * cav);
}`;
let mat = null;
export const trimMaterial = engine => mat ??= gMaterial({ name: 'wall-trim', vert: TOUCH_VERT, frag: FRAG, uniforms: { ...own, ...flashOf(engine) } });
