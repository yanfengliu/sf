// Shaders of what lies round the foot of a tree (litter.js). Fallen leaves: one instance is one leaf in eight corners, as in near.glsl.js, lying on the ground. Roots: further down.
import { BARK_F, DITHER, QR } from './shaders.js';

// aP: where it lies, its length | aQ: how the ground rises in x and z (a byte each) and where the tip points (two bytes); row of its kind, a chance number (two bytes)
export const FALL_V = /* glsl */`
in vec4 aP; in uvec2 aQ; uniform sampler2D tKind; uniform vec2 uReach, uNew[SLOTS]; // uNew: how far the leaves of a tree have come up, and how high the middle of its crown is
out vec2 vL; flat out vec4 vR; flat out float vFade; // vL: across the blade in its own widths, and along it | vR: row of the kind, chance, upper side up (1) or down, how old it is
${QR}// One leaf in fifty comes down now and then. It lets go in the crown, drifts with the wind, rocks and spins, and then lies there for a minute or two until it is blown away. move: how far it still is from its place, turn: how it is turned, return: its size.
float aloft(float time, float own, float high, out vec3 move, out vec4 turn) {
  float round_ = 70.0 + 90.0 * fract(own * 431.7), t = mod(time + round_ * fract(own * 97.3), round_), last = high / (0.9 + 0.5 * fract(own * 57.1)), k = sat(1.0 - t / last), some = min(1.0, k * 6.0), a = t * (3.4 + 1.6 * fract(own * 23.9)) + own * 40.0; vec3 dir = vec3(uWind.x, 0.0, uWind.y);
  move = vec3(0.0, high * k, 0.0) - dir * high * 0.30 * k * (0.6 + 0.4 * k) + some * 0.16 * vec3(sin(a), 0.0, cos(a * 0.83)); vec4 rock = vec4(normalize(vec3(cos(a * 0.21), 0.0, sin(a * 0.21))) * sin(0.45 * some * sin(a)), 0.0); rock.w = sqrt(max(0.0, 1.0 - dot(rock.xyz, rock.xyz))); float s = 1.1 * max(0.0, last - t); turn = vec4(rock.xyz * cos(s) + cross(rock.xyz, vec3(0.0, sin(s), 0.0)) + vec3(0.0, rock.w * sin(s), 0.0), rock.w * cos(s));
  return smoothstep(0.0, 0.4, t) * smoothstep(round_, round_ - 1.5, t); }
void main() {
  float rnd = float(aQ.y >> 8 & 0xFFFFu) / 65535.0, r1 = fract(rnd * 91.7), r2 = fract(rnd * 37.3 + 0.2), r3 = fract(rnd * 57.9 + 0.6), r4 = fract(rnd * 173.1 + 0.4), far = length(uCam - aP.xyz);
  float end = mix(uReach.x, uReach.y, r1 * r1) * uNew[gl_InstanceID / MOST].x, t = aP.w > 0.0 ? sat((end - far) / (0.15 * end + 1e-3)) : 0.0; // every leaf ends at a distance of its own, it dwindles before
  if (t <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  int kind = int(aQ.y & 255u), c = gl_VertexID; vec4 K6 = texelFetch(tKind, ivec2(6, kind), 0), K7 = texelFetch(tKind, ivec2(7, kind), 0); float W = texelFetch(tKind, ivec2(0, kind), 0).w * K7.y, type = K7.z;
  vec2 g = (vec2(float(aQ.x & 255u), float(aQ.x >> 8 & 255u)) - 127.0) / 127.0 * 0.5; vec3 G = normalize(vec3(-g.x, 1.0, -g.y)); float a = float(aQ.x >> 16) / 65536.0 * 6.2831853; vec3 Y = vec3(cos(a), 0.0, sin(a)); Y = normalize(Y - G * dot(Y, G)); vec3 X = cross(Y, G);
  float x = c == 1 || c == 4 ? -1.0 : c == 3 || c == 6 ? 1.0 : 0.0, v = c == 0 ? K6.w : c < 4 ? K6.x : c < 7 ? K6.y : 1.02, l = aP.w * t;
  // Dry leaves curl: most lie like a boat, some like an upturned one, ribbons of bark roll in.
  float lengthwise = (0.02 + 0.16 * r2 * r2) * (type > 1.5 ? 0.35 : 1.0), across = W * (type > 1.5 ? 0.55 : type > 0.5 ? 0.16 : 0.10 + 0.62 * r3 * r3), s = r4 < 0.7 ? 1.0 : -1.0, q = v - 0.45, z = s * (lengthwise * 4.0 * q * q + across * x * x); if (s < 0.0) z += lengthwise * 1.3 + across; vec2 d = s * vec2(across * 2.0 * x / W, lengthwise * 8.0 * q);
  vec3 p = aP.xyz + (X * x * W + Y * q + G * (z + 0.03 * r2)) * l + G * 0.003, N = normalize(G - X * d.x - Y * d.y); vL = vec2(x * K7.y, v); vR = vec4(float(kind), rnd, step(0.45, fract(rnd * 11.9)), r2); vFade = 1.0; vec3 p0 = p; float high = uNew[gl_InstanceID / MOST].y - aP.y;
  if (fract(rnd * 211.3) < 0.02 && high > 1.5) { vec3 m1, m0, o = p - aP.xyz; vec4 q1, q0; float s1 = aloft(uTime, r1, high, m1, q1), s0 = aloft(uPrevTime, r1, high, m0, q0); if (distance(m1, m0) > 1.0) { m0 = m1; q0 = q1; } p = aP.xyz + m1 + qr(q1, o) * s1; p0 = aP.xyz + m0 + qr(q0, o) * s1; N = qr(q1, N); } // it starts again up in the crown: that is no movement
  emit(p, p0, N);
}`;
export const FALL_F = DITHER + /* glsl */`
uniform sampler2D tKind; in vec2 vL; flat in vec4 vR; vec4 kindOf(int j) { return texelFetch(tKind, ivec2(j, int(vR.x)), 0); }
void main() {
  vec4 K0 = kindOf(0), K1 = kindOf(1), K2 = kindOf(2), K3 = kindOf(3), K5 = kindOf(5), K7 = kindOf(7); float rnd = vR.y, W = K0.w, type = K7.z; vec2 q = vec2(vL.x * W, vL.y); float px = max(length(dFdx(q)), length(dFdy(q))), v = q.y, ax = abs(q.x), n = dn(uFrameNo), fine = smoothstep(0.06, 0.015, px), u, vein; bool stalk = false;
  if (type > 1.5) { // a ribbon of bark, torn at both ends
    float torn = 0.10 * vnoise(vec2(q.x * 60.0 / W * 0.1 + rnd * 50.0, rnd * 9.0)) + 0.05 * vnoise(vec2(q.x / W * 7.0 + rnd * 31.0, 3.0)); if (v < torn || v > 1.0 - torn || ax > W * (0.50 + 0.36 * vnoise(vec2(v * 5.0 + rnd * 77.0, step(0.0, q.x) * 5.0)) + 0.14 * vnoise(vec2(v * 31.0 + rnd * 41.0, step(0.0, q.x) * 9.0)))) discard; u = ax / W; vein = 0.0;
  } else if (type > 0.5) { // five lobes, as in leaves.js
    float best = -1.0; vein = 0.0; for (int i = 0; i < 5; i++) { vec3 l = i == 0 ? vec3(0.0, 1.0, 0.33) : i < 3 ? vec3(0.82, 0.90, 0.31) : vec3(1.72, 0.60, 0.36); if ((i & 1) == 0 && i > 0) l.x = -l.x; vec2 d = vec2(sin(l.x), cos(l.x)); float s = dot(q, d), t0 = q.x * d.y - q.y * d.x, e = s / l.y; if (e < -0.12 || e > 1.0) continue; float w = l.z * l.y * (e < 0.42 ? mix(0.62, 1.0, sat(e / 0.42)) : pow((1.0 - e) / 0.58, 0.9)) + 0.13 * (fract(e * 3.2 + 0.15 + (t0 > 0.0 ? 0.35 : 0.0)) - 0.55) * smoothstep(0.12, 0.4, e) * (1.25 - e) * l.y; best = max(best, w - abs(t0)); vein = max(vein, smoothstep(0.022 * (1.3 - e) + px, 0.004, abs(t0)) * step(0.0, e)); }
    stalk = best < 0.0 && v < 0.02 && ax < max(0.012, px * 0.5); if (best < 0.0 && !stalk) discard; u = 1.0 - sat(best * 6.0);
  } else {
    float h = W * K7.w * pow(max(v, 1e-4), K1.w) * pow(max(1.0 - v, 1e-4), K2.w); u = ax / max(h, 1e-4); stalk = v < 0.012; if (stalk ? ax > max(0.011, px * 0.5) : u > 1.0 || v >= 1.0) discard;
    float s2 = fract(v * K5.x - ax * K5.y * K5.x + (q.x > 0.0 ? 0.0 : 0.45)); vein = smoothstep(K5.w * (1.35 - v) + px, K5.w * 0.25, ax); if (K5.x > 0.0) vein = max(vein, smoothstep(0.13, 0.0, abs(s2 - 0.5)) * 0.42 * fine);
  }
  // Holes and bites: most leaves on the ground have been eaten at.
  float m = fbm(vec2(vL.x, v) * 4.0 + rnd * 77.0), hole = smoothstep(0.70, 0.74, vnoise(vec2(vL.x * 2.2, v * 5.0) + rnd * 133.0) + 0.05 * (m - 0.5)); if (type < 1.5 && !stalk && hole > 0.5 && fract(rnd * 23.7) < 0.45) discard;
  vec3 N = normalize(vN); if (dot(N, uCam - vWorld) < 0.0) N = -N;
  // How long it has lain there: fresh and still yellow-green, dry and tan, in the end dark and rotten.
  float age = fract(rnd * 7.77), tone = fract(rnd * 3.33 + 0.1); vec3 leaf = vR.z > 0.5 ? K0.rgb : K1.rgb, yellow = vec3(dot(leaf, vec3(0.4, 0.7, 0.1))) * vec3(1.9, 1.55, 0.42), dry = K3.rgb * mix(0.62, 1.25, tone) * (vR.z > 0.5 ? 1.0 : 1.15), c = type > 1.5 ? mix(dry, vec3(dot(dry, vec3(0.3, 0.6, 0.1))) * vec3(1.05, 1.0, 0.94), vR.z > 0.5 ? 0.75 : 0.35) * (0.45 + 0.7 * vnoise(vec2(q.x / W * 6.0, v * 2.5) + rnd * 20.0) + 0.4 * vnoise(vec2(q.x / W * 2.5, v * 13.0) + rnd * 31.0)) : age < 0.10 ? mix(leaf, yellow, 0.5 + 0.5 * m) : age < 0.24 ? mix(yellow, dry, smoothstep(0.35, 0.65, m + 0.25 * u)) : age < 0.76 ? dry : dry * vec3(0.46, 0.42, 0.40);
  c *= 0.74 + 0.52 * m; c = mix(c, c * (age < 0.24 ? 1.25 : 0.62), vein * 0.6); c *= mix(1.0, 0.72, smoothstep(0.75, 1.0, u) * fine); if (stalk) c = K3.rgb * 0.5;
  writeG(c, N, age < 0.24 ? 0.6 : 0.82, 0.0, 0.0, 0.0, 0.92);
}`;
// Roots (creep() in fall.js): one instance is a gutter turned over, bent along its places. tRoot, a row for each: STOPS times the middle and the radius, then layer of the bark (below 0: nobody), number of the tree, metres of a tile, then the foot of the tree.
export const ROOT_V = /* glsl */`
in vec3 position; uniform sampler2D tRoot; uniform vec2 uNew[SLOTS]; uniform float uGone; out vec4 vD; out vec2 vB; flat out float vLayer; flat out float vFade; out vec3 vAt; flat out float vSeed; out float vCov;
vec4 stop(int k) { return texelFetch(tRoot, ivec2(clamp(k, 0, STOPS - 1), gl_InstanceID), 0); }
void main() {
  vec4 I = texelFetch(tRoot, ivec2(STOPS, gl_InstanceID), 0), F = texelFetch(tRoot, ivec2(STOPS + 1, gl_InstanceID), 0); float far = length(uCam - F.xyz), down = max(smoothstep(0.62, 1.0, far / uGone), 1.0 - uNew[gl_InstanceID / ROOTS].x); if (I.x < 0.0 || down >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float t = position.x * float(STOPS - 1), a = position.y * 1.95; int k = min(int(t), STOPS - 2); float f = t - float(k); vec4 p0 = stop(k - 1), p1 = stop(k), p2 = stop(k + 1), p3 = stop(k + 2), q1 = p2 - p0, q2 = 2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3, q3 = 3.0 * p1 - p0 - 3.0 * p2 + p3, P = p1 + 0.5 * f * (q1 + f * (q2 + f * q3));
  vec3 D = normalize((q1 + f * (2.0 * q2 + 3.0 * f * q3)).xyz), S = normalize(cross(D, vec3(0.0, 1.0, 0.0))), U = cross(S, D); float r = P.w * (1.0 + 0.22 * (vnoise(vec2(position.x * 13.0 + I.y * 90.0, a * 0.8)) - 0.5)); vec3 n = S * sin(a) + U * cos(a), w = P.xyz + n * r; w.y -= down * 0.22; /* far off they sink into the ground */
  vB = vec2(a * stop(1).w, position.x * length(stop(STOPS - 1).xyz - stop(0).xyz)) / I.z + vec2(8.0 + I.y * 3.0, 0.0); vD = vec4(0.55 + 0.45 * sat(cos(a) + 0.35), 0.0, 0.0, 0.85); /* thinner bark than on the trunk, too thin to look into its furrows */ vLayer = I.x; vFade = 1.0; vAt = w - F.xyz; vSeed = I.y; vCov = 1.0; emit(w, w, normalize(n + vec3(0.0, 0.45, 0.0)));
}`;
// The bark of the trunk, with the dust of the ground on it.
export const ROOT_F = BARK_F.replace('foot * 0.45', 'foot * 0.45 + 0.25');
