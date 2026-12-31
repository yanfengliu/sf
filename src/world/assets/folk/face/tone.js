// The colour of skin near the lens. The pictures of the bodies are redder and yellower than skin is: measured light skin has 1.8 times as much red as green and 2.4 times as much as blue, dark skin 2.0 and 2.9; in the pictures it is 2.0 and 3.3. Face, throat, arms and hands all go through this, or one would see where one ends and the next begins.
//   natural(c, tone, much)   tone: how the skin of this body is in its pictures (tWho, it.tone), much: 0 as in the pictures, 1 all of it (p.fair). Half of what is odd about somebody's colour stays theirs; what differs in one place, a red neck or a yellow cheek, is kept, but less of it. Everything stays as bright as it was.
export const LIGHT = [1.547, .874, .639], DARK = [1.699, .835, .576]; // skin as measured, over its brightness
const f = a => `vec3(${a.map(v => v.toFixed(3)).join(', ')})`;
export const NATURAL = /* glsl */`
vec3 natural(vec3 c, vec3 tone, float much) {
  if (much <= 0.0) return c; const vec3 Y = vec3(0.2126, 0.7152, 0.0722); float l = max(dot(c, Y), 1e-4), t = max(dot(tone, Y), 1e-4); vec3 was = max(tone / t, 1e-3), want = sqrt(pow(was, vec3(0.76)) * mix(${f(LIGHT)}, ${f(DARK)}, 1.0 - smoothstep(0.07, 0.27, t)));
  vec3 q = pow(max(c / l, 1e-3) / was, vec3(mix(1.0, 0.66, much))) * mix(was, want, much); return q * (l / dot(q, Y)); }
`;
