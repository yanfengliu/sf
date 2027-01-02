// Light on open water, used by the lighting pass for pixels marked as water.
// A pixel of the bay covers anything from a single ripple to several waves. What the pixel resolves arrives as its normal; the rest as a spread of slopes.
// From a low viewpoint mostly the faces that lean towards the eye are seen, which is why the sea looks darker than the sky it reflects.
export const SEALIGHT = /* glsl */`
uniform sampler2D tPrev; uniform float uPrevOn, uShift; uniform highp sampler2D tStand, tReach; uniform float uStand; uniform vec2 uFit; // uStand: 0 by day, 1 at night
float bell(float u) { float p = min(u, 1.0 - u), t = sqrt(-2.0 * log(max(p, 1e-4))), x = t - (2.30753 + 0.27061 * t) / (1.0 + t * (0.99229 + 0.04481 * t)); return u < 0.5 ? -x : x; } // uniform to normal distribution
float shown(float mu, float dev) { float a = mu / dev, x = a * 0.70711, e = sqrt(1.0 - exp(-x * x * (1.27324 + 0.147 * x * x) / (1.0 + 0.147 * x * x))); return max(dev * exp(-0.5 * a * a) * 0.398942 + mu * (0.5 + 0.5 * sign(x) * e), 1e-3 * dev); } // mean of max(value, 0)
// Mirror image of whatever stands above the water, found by searching the last frame along the reflected ray. On a lake (1) the search goes as far as the other shore.
// It starts where the ray has risen two pixels above the water: nearer than that it would only find the water itself, whose depth changes by metres from pixel to pixel at a flat angle.
vec4 mirrored(vec3 wp, vec3 R, float Z, float ns, float lake) {
  int n = 20 + int(lake * 14.0); mat3 T = transpose(uCamRot); vec3 a = T * (wp - uCam), b = T * R; float t = max(0.12 + Z * 0.0012, 4.0 * Z / (uProj.y * float(textureSize(tDepth, 0).y)) / max(R.y + (uCam.y - wp.y) / max(Z, 0.1), 0.01)), k = pow((40.0 + Z * 0.5 + lake * 340.0) / t, 1.0 / float(n)), t0 = 0.0; t *= mix(1.0, k, ns);
  for (int i = 0; i < n; i++) { vec3 p = a + b * t; if (p.z > -0.2) break; vec2 uv = vec2((-p.x / p.z) * uProj.x - uProj.z, (-p.y / p.z) * uProj.y - uProj.w) * 0.5 + 0.5; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
    float d = textureLod(tDepth, uv, 0.0).r, z = d <= 0.0 ? 1e7 : linZ(d), dz = -p.z - z; if (dz > 0.0 && dz < (t - t0) * 1.3 + 0.4 + z * 0.002) {
      float lo = t0, hi = t; for (int j = 0; j < 4; j++) { float m = 0.5 * (lo + hi); vec3 q = a + b * m; vec2 v = vec2((-q.x / q.z) * uProj.x - uProj.z, (-q.y / q.z) * uProj.y - uProj.w) * 0.5 + 0.5; float e = textureLod(tDepth, v, 0.0).r; if (e > 0.0 && -q.z > linZ(e)) { hi = m; uv = v; } else lo = m; }
      uvec4 g = gAt(uv); if ((g.x >> 24) != 5u) { vec2 h = uv - unpackHalf2x16(g.z), e = min(h, 1.0 - h); return vec4(min(textureLod(tPrev, h, 0.0).rgb * uShift, vec3(30.0)), uPrevOn * sat(min(e.x, e.y) * 24.0)); } }
    t0 = t; t *= k; }
  return vec4(0.0); }
// What the picture does not show: trees and houses round a lake, from the heights of everything as seen from above (afar.js). How much of the sky they hide in this direction.
float bank(vec3 wp, vec3 R, float ns) { float b = 0.0, d = 11.0 * (1.0 + 0.6 * ns); for (int i = 0; i < 6; i++) { vec2 s; float tx; vec3 p = afloat(wp) + R * d; if (farAt(p, vec2(0.0), s, tx)) b = max(b, smoothstep(-0.8, 2.2 + 0.02 * d, s.y - p.y)); d *= 1.85; } return b; }
// By night, instead: all the light that stands above this spot in the last picture (columns.js), added up along the line on which it would be mirrored, step by step from the water's edge upwards, each step weighted by how many faces have the tilt that would show it.
// m: mean slope, vh: level direction towards the eye, vc: across it, s: spread of the slopes. rgb: light, a: the part of all mirrored light that has something solid in its way.
float part(float x) { float y = abs(x) * 0.70711; return 0.5 + 0.5 * sign(x) * sqrt(1.0 - exp(-y * y * (1.27324 + 0.147 * y * y) / (1.0 + 0.147 * y * y))); }
// Share of the water's faces, by what they mirror, that show something at depth Z between the rays mid - up and mid + up.
float faces(vec3 mid, float up, float Z, vec3 wp, vec2 vh, float al, float a0, float s, float sh, float ch, float seen) {
  vec3 p = uCam + mid * Z - wp; float D = -dot(p.xz, vh); if (D < 0.02) return 0.0; up *= Z; float a1 = tan(0.5 * (atan(max(p.y - up, 0.0), D) - al)), a2 = tan(0.5 * (atan(max(p.y + up, 0.0), D) - al)), a = 0.5 * (a1 + a2), nv = sh + a * ch; if (nv <= 0.0) return 0.0;
  return (part((a2 - a0) / s) - part((a1 - a0) / s)) * nv / seen * (0.02 + 0.98 * pow(1.0 - sat(nv / sqrt(1.0 + a * a)), 5.0)); }
vec2 spotOf(vec3 d) { return vec2((-d.x / d.z) * uProj.x - uProj.z, (-d.y / d.z) * uProj.y - uProj.w) * 0.5 + 0.5; }
// How far waves spread a thing sideways shrinks with its distance from the water: a lamp on a quay stands on a thin bright thread that widens towards the viewer. So where the distance is known the light is looked up in that narrower strip.
vec4 standing(vec3 wp, vec3 V, vec2 m, vec2 vh, vec2 vc, float s) {
  const int N = 24; float ch = max(length(V.xz), 1e-3), sh = max(V.y, 1e-4), al = atan(sh, ch), a0 = -dot(m, vh), b0 = -dot(m, vc), seen = shown(sh + a0 * ch, max(s * ch, 1e-3)), e1 = min(al + 2.0 * atan(a0 + 3.0 * s), 1.35), off = distance(wp.xz, uCam.xz); mat3 T = transpose(uCamRot); vec4 sum = vec4(0.0);
  { float f = b0 * (sh + sin(max(e1, 0.0) * 0.3)); vec3 d = T * vec3(vc.x * f - vh.x, 0.0, vc.y * f - vh.y); if (d.z < -0.05) { vec3 r = rayAt(vec2(clamp(((-d.x / d.z) * uProj.x - uProj.z) * 0.5 + 0.5, 0.0, 1.0), 1.0)); e1 = min(e1, atan(r.y, length(r.xz))); } } // the picture ends here
  if (e1 <= -al) return sum; vec2 fine = 1.0 / (vec2(textureSize(tStand, 0)) * uFit), u0 = vec2(-1.0), l0 = vec2(0.0); vec3 r0 = vec3(0.0), side = T * vec3(vc.x, 0.0, vc.y);
  for (int i = 0; i <= N; i++) { float q = float(i) / float(N), e = -al + (e1 + al) * q * q /* short steps at the water's edge */, se = sin(e), ce = cos(e), up1 = max(se, 0.0), low = e < 0.0 ? 1.0 + se / ce * ch / sh : 1.0; vec3 d = T * vec3(-vh.x * ce, se, -vh.y * ce); if (d.z > -0.05) continue;
    vec2 u1 = spotOf(d), l1 = (spotOf(d + side * 0.02) - u1) * 50.0; vec3 r1 = rayAt(u1); if (u0.x > -0.5) { vec2 mid2 = 0.5 * (u0 + u1), across = 0.5 * (l0 + l1), at = mid2 + across * (b0 * (sh + up1) * low), gx = across * max(2.5 * s * (sh + up1) * low, fine.x / max(length(across), 1e-4)); float edge = sat(min(at.x, 1.0 - at.x) / (0.6 * length(gx) + 0.015)) * sat((1.0 - at.y) * 30.0);
      if (edge > 0.0) { vec2 gy = (u1 - u0) * uFit; vec4 k = textureGrad(tReach, at * uFit, gx * uFit, gy); vec3 mid = 0.5 * (r0 + r1); float up = 0.5 * abs(r1.y - r0.y), near = k.z > 1e-4 ? min(k.y * k.y / (k.z * max(k.w, 1e-9)), 1.0) : 0.0, w = 0.0; vec3 c = vec3(0.0); // near: the part of this light that comes from the nearer of two distances; the rest is taken to be far away
        if (near > 0.0) { float z = 64.0 * k.y / max(k.w, 1e-9); vec3 p = uCam + mid * z - wp; float D = max(-dot(p.xz, vh), 0.0), r = D / (D + off) * (sh + max(p.y, 0.0) / max(length(p), 0.1)), a = near * faces(mid, up, z, wp, vh, al, a0, s, sh, ch, seen); if (a > 0.0) { c += textureGrad(tStand, (mid2 + across * (b0 * r)) * uFit, across * max(2.5 * s * r, fine.x / max(length(across), 1e-4)) * uFit, gy).rgb * a; w += a; } }
        if (near < 0.98) { float a = (1.0 - near) * faces(mid, up, 3.0e4, wp, vh, al, a0, s, sh, ch, seen); c += textureGrad(tStand, at * uFit, gx * uFit, gy).rgb * a; w += a; } sum += vec4(c, k.x * w) * edge; } }
    u0 = u1; l0 = l1; r0 = r1; }
  return sum; }
vec3 seaLight(vec3 wp, vec3 V, vec3 N, float s, float foam, vec3 body, float sh, float Z, float ns, float lake) {
  vec3 L = uSun; vec2 m = -N.xz / max(N.y, 0.2), vh = V.xz / max(length(V.xz), 1e-4), vc = vec2(-vh.y, vh.x); s = max(s, 0.004);
  vec3 sky = vec3(0.0); float W = 1e-5, FW = 1e-6;
  for (int i = 0; i < 6; i++) { float j = float(i), z1 = bell((j + fract(ns + j * 0.7549)) / 6.0), z2 = bell(fract(ns * 1.7 + j * 0.5698 + 0.31)); vec2 q = m + (vh * z1 + vc * z2) * s; float w = V.y - dot(V.xz, q); if (w <= 0.0) continue; vec3 n = normalize(vec3(-q.x, 1.0, -q.y)), R = reflect(-V, n);
    float F = 0.02 + 0.98 * pow(1.0 - sat(dot(V, n)), 5.0), again = R.y < 0.0 ? 0.55 : 1.0; R.y = abs(R.y) + 0.012; R = normalize(R); vec3 l = textureLod(tEnv, vec2(atan(R.z, R.x) / (2.0 * PI), asin(R.y) / PI + 0.5), 1.6).rgb; sky += l * F * w * again; FW += F * w; W += w; }
  float Fm = FW / W; sky /= W;
  // Two of the faces are followed to see whether a hull, a pier or a hill stands in the way of the sky. On a lake, where trees and houses are mirrored all over, a film (uEven) follows six: with two, leaves in the water were single dots.
  vec3 hc = vec3(0.0); float hw = 0.0, tw = 1e-6; int many = lake > 0.5 && uEven > 0.5 ? 6 : 2; if (Z < 5000.0 && uStand < 1.0) for (int i = 0; i < many; i++) { float j = float(i), z1 = bell((j + fract(ns * 1.31 + j * 0.37)) / float(many)), z2 = bell(fract(ns * 2.3 + j * 0.61 + 0.17)); vec2 q = m + (vh * z1 + vc * z2) * s; float w = V.y - dot(V.xz, q); if (w <= 0.0) continue; vec3 n = normalize(vec3(-q.x, 1.0, -q.y)), R = reflect(-V, n); if (R.y < 0.004) continue;
    float f = (0.02 + 0.98 * pow(1.0 - sat(dot(V, n)), 5.0)) * w; vec4 h = mirrored(wp, R, Z, fract(ns * 5.7 + j * 0.5), lake); if (lake > 0.5) { float b = (1.0 - h.a) * bank(wp, R, fract(ns * 3.3 + j * 0.5)); h = vec4(h.rgb * h.a + vec3(0.030, 0.040, 0.014) * (uSunCol * max(L.y, 0.0) * 0.6 + uSH[0] * 0.886) / PI * b, h.a + b); } else h.rgb *= h.a; hc += h.rgb * f; hw += h.a * f; tw += f; }
  vec3 c = sky * (1.0 - hw / tw) + hc / tw * Fm; if (uStand > 0.0) { vec4 l = standing(wp, V, m, vh, vc, s) * uPrevOn; c = mix(c, sky * (1.0 - min(l.a / Fm, 1.0)) + l.rgb, uStand); }
  // Light that comes back up out of the water.
  vec3 up = skyIrr(vec3(0.0, 1.0, 0.0)), sun = uSunCol * sh; c += body * (sun * max(L.y, 0.0) * 0.95 / PI + up) * (1.0 - Fm);
  // The sun on the faces that happen to mirror it.
  if (L.y > 0.0 && sh > 0.0) { vec3 H = normalize(V + L); vec2 d = -H.xz / H.y - m; float s2 = s * s + 3.0e-5, p = exp(-dot(d, d) / (2.0 * s2)) / (2.0 * PI * s2), F = 0.02 + 0.98 * pow(1.0 - sat(dot(V, H)), 5.0), dv = length(V.xz) * s, dl = length(L.xz) * s, nv = shown(V.y - dot(V.xz, m), max(dv, 1e-3)), nl = max(L.y - dot(L.xz, m), 0.0) / shown(L.y - dot(L.xz, m), max(dl, 1e-3)); c += min(sun * F * p * min(nl, 1.0) / (4.0 * pow(H.y, 4.0) * nv), vec3(260.0)); }
  vec3 white = vec3(0.70, 0.72, 0.72) * (sun * sat(dot(N, L) * 0.8 + 0.2 * L.y) / PI + skyIrr(N)); return mix(c, white, sat(foam)); }
`;
