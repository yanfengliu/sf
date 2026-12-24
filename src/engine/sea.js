// Light on open water, used by the lighting pass for pixels marked as water.
// A pixel of the bay covers anything from a single ripple to several waves. What the pixel resolves arrives as its normal; the rest as a spread of slopes.
// From a low viewpoint mostly the faces that lean towards the eye are seen, which is why the sea looks darker than the sky it reflects.
export const SEALIGHT = /* glsl */`
uniform sampler2D tPrev; uniform float uPrevOn, uShift;
float bell(float u) { float p = min(u, 1.0 - u), t = sqrt(-2.0 * log(max(p, 1e-4))), x = t - (2.30753 + 0.27061 * t) / (1.0 + t * (0.99229 + 0.04481 * t)); return u < 0.5 ? -x : x; } // uniform to normal distribution
float shown(float mu, float dev) { float a = mu / dev, x = a * 0.70711, e = sqrt(1.0 - exp(-x * x * (1.27324 + 0.147 * x * x) / (1.0 + 0.147 * x * x))); return max(dev * exp(-0.5 * a * a) * 0.398942 + mu * (0.5 + 0.5 * sign(x) * e), 1e-3 * dev); } // mean of max(value, 0)
// Mirror image of whatever stands above the water, found by searching the last frame along the reflected ray.
vec4 mirrored(vec3 wp, vec3 R, float Z, float ns) {
  mat3 T = transpose(uCamRot); vec3 a = T * (wp - uCam), b = T * R; float t = 0.12 + Z * 0.0012, k = pow((40.0 + Z * 0.5) / t, 1.0 / 20.0), t0 = 0.0; t *= mix(1.0, k, ns);
  for (int i = 0; i < 20; i++) { vec3 p = a + b * t; if (p.z > -0.2) break; vec2 uv = vec2((-p.x / p.z) * uProj.x - uProj.z, (-p.y / p.z) * uProj.y - uProj.w) * 0.5 + 0.5; if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
    float d = textureLod(tDepth, uv, 0.0).r, z = d <= 0.0 ? 1e7 : linZ(d), dz = -p.z - z; if (dz > 0.0 && dz < (t - t0) * 1.3 + 0.4 + z * 0.002) {
      float lo = t0, hi = t; for (int j = 0; j < 4; j++) { float m = 0.5 * (lo + hi); vec3 q = a + b * m; vec2 v = vec2((-q.x / q.z) * uProj.x - uProj.z, (-q.y / q.z) * uProj.y - uProj.w) * 0.5 + 0.5; float e = textureLod(tDepth, v, 0.0).r; if (e > 0.0 && -q.z > linZ(e)) { hi = m; uv = v; } else lo = m; }
      uvec4 g = gAt(uv); if ((g.x >> 24) == 5u) return vec4(0.0); vec2 h = uv - unpackHalf2x16(g.z), e = min(h, 1.0 - h); return vec4(min(textureLod(tPrev, h, 0.0).rgb * uShift, vec3(30.0)), uPrevOn * sat(min(e.x, e.y) * 24.0)); }
    t0 = t; t *= k; }
  return vec4(0.0); }
vec3 seaLight(vec3 wp, vec3 V, vec3 N, float s, float foam, vec3 body, float sh, float Z, float ns) {
  vec3 L = uSun; vec2 m = -N.xz / max(N.y, 0.2), vh = V.xz / max(length(V.xz), 1e-4), vc = vec2(-vh.y, vh.x); s = max(s, 0.004);
  vec3 sky = vec3(0.0); float W = 1e-5, FW = 1e-6;
  for (int i = 0; i < 6; i++) { float j = float(i), z1 = bell((j + fract(ns + j * 0.7549)) / 6.0), z2 = bell(fract(ns * 1.7 + j * 0.5698 + 0.31)); vec2 q = m + (vh * z1 + vc * z2) * s; float w = V.y - dot(V.xz, q); if (w <= 0.0) continue; vec3 n = normalize(vec3(-q.x, 1.0, -q.y)), R = reflect(-V, n);
    float F = 0.02 + 0.98 * pow(1.0 - sat(dot(V, n)), 5.0), again = R.y < 0.0 ? 0.55 : 1.0; R.y = abs(R.y) + 0.012; R = normalize(R); vec3 l = textureLod(tEnv, vec2(atan(R.z, R.x) / (2.0 * PI), asin(R.y) / PI + 0.5), 1.6).rgb; sky += l * F * w * again; FW += F * w; W += w; }
  float Fm = FW / W; sky /= W;
  // Two of the faces are followed to see whether a hull, a pier or a hill stands in the way of the sky.
  vec3 hc = vec3(0.0); float hw = 0.0, tw = 1e-6; if (Z < 5000.0) for (int i = 0; i < 2; i++) { float j = float(i), z1 = bell((j + fract(ns * 1.31 + j * 0.37)) / 2.0), z2 = bell(fract(ns * 2.3 + j * 0.61 + 0.17)); vec2 q = m + (vh * z1 + vc * z2) * s; float w = V.y - dot(V.xz, q); if (w <= 0.0) continue; vec3 n = normalize(vec3(-q.x, 1.0, -q.y)), R = reflect(-V, n); if (R.y < 0.004) continue;
    float f = (0.02 + 0.98 * pow(1.0 - sat(dot(V, n)), 5.0)) * w; vec4 h = mirrored(wp, R, Z, fract(ns * 5.7 + j * 0.5)); hc += h.rgb * h.a * f; hw += h.a * f; tw += f; }
  vec3 c = sky * (1.0 - hw / tw) + hc / tw * Fm;
  // Light that comes back up out of the water.
  vec3 up = skyIrr(vec3(0.0, 1.0, 0.0)), sun = uSunCol * sh; c += body * (sun * max(L.y, 0.0) * 0.95 / PI + up) * (1.0 - Fm);
  // The sun on the faces that happen to mirror it.
  if (L.y > 0.0 && sh > 0.0) { vec3 H = normalize(V + L); vec2 d = -H.xz / H.y - m; float s2 = s * s + 3.0e-5, p = exp(-dot(d, d) / (2.0 * s2)) / (2.0 * PI * s2), F = 0.02 + 0.98 * pow(1.0 - sat(dot(V, H)), 5.0), dv = length(V.xz) * s, dl = length(L.xz) * s, nv = shown(V.y - dot(V.xz, m), max(dv, 1e-3)), nl = max(L.y - dot(L.xz, m), 0.0) / shown(L.y - dot(L.xz, m), max(dl, 1e-3)); c += min(sun * F * p * min(nl, 1.0) / (4.0 * pow(H.y, 4.0) * nv), vec3(260.0)); }
  vec3 white = vec3(0.70, 0.72, 0.72) * (sun * sat(dot(N, L) * 0.8 + 0.2 * L.y) / PI + skyIrr(N)); return mix(c, white, sat(foam)); }
`;
