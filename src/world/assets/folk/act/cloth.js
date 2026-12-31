// A cloth that is being folded: a flat sheet, one end of which lies on the table while the other one is held, and which rolls over between the two. Four numbers say how it is, [flat, roll, rise, narrow]:
//   flat    metres from the end that lies up to where it leaves the table. Below zero: so much of it is still in the heap it is drawn from, and nothing of that is seen
//   roll    radius of the bend there, metres
//   rise    how steeply the free part goes up on average, radians: 0 lying, a quarter turn hanging from the hands, half a turn folded over
//   narrow  how much nearer the two hands are than where they hold the cloth when it lies flat, 1 or less: then it hangs in pipes
// The first three travel in the lengths of the axes of its frame and the fourth beside its colour (kit.js), so that every corner is bent on the graphics card, and in the picture before as well; whoever holds the cloth asks fall() for the same place.
// A sheet has x across (its middle is 0), y from the end that lies to the one that is held, z up out of the table.
export const SHEETS = [null, { id: 'cloth', wide: .44, long: .372, thick: .0036, held: .170 }, { id: 'half', wide: .186, long: .44, thick: .0072, held: .055 }]; // held: how far from the middle the fingers have it
export const LAYER = .0145; // a cloth folded twice is so thick
const { sin, cos, max, abs } = Math, BOW = .9, SAG = .020, PIPE = .011, f = x => x.toFixed(5);
// Where the cloth is at the length y of it, along and above the table, and which way it goes there. BOW: how much rounder than straight it hangs, never so much that it would go into the table.
export function fall(long, [flat, roll, rise], y, o = [0, 0, 0]) {
  const s = max(flat, 0), Y = flat < 0 ? max(0, y + flat) : y; o[0] = Y; o[1] = o[2] = 0; if (Y <= s) return o; const q = BOW * sin(2 * rise), a = rise - q / 2, R = roll * a, M = max(long + Math.min(flat, 0) - s - R, 1e-4); let d = Y - s; if (d < R) { const b = d / roll; o[0] = s + roll * sin(b); o[1] = roll * (1 - cos(b)); o[2] = b; return o; }
  d -= R; const t = q / 2 * d / M, c = abs(t) < 1e-3 ? d : d * sin(t) / t; o[0] = s + roll * sin(a) + c * cos(a + t); o[1] = roll * (1 - cos(a)) + c * sin(a + t); o[2] = a + 2 * t; return o;
}
// The same for a corner p of the sheet and its direction v. n: which one of SHEETS. Between the hands the free part hangs through a little and stands in soft pipes; where the fingers are it does neither.
export const FALL = /* glsl */`
void fold(inout vec3 p, inout vec3 v, float n, vec4 g) { // g: flat, roll, rise, narrow
  float L = n < 1.5 ? ${f(SHEETS[1].long)} : ${f(SHEETS[2].long)}, e = n < 1.5 ? ${f(SHEETS[1].held)} : ${f(SHEETS[2].held)}, y = g.x < 0.0 ? max(0.0, p.y + g.x) : p.y, s = max(g.x, 0.0), a = 0.0, h = 0.0, l = y, free = 0.0;
  if (y > s) {
    float q = ${f(BOW)} * sin(2.0 * g.z), a0 = g.z - 0.5 * q, R = g.y * a0, M = max(L + min(g.x, 0.0) - s - R, 1e-4), d = y - s; free = clamp(d / (L + min(g.x, 0.0) - s), 0.0, 1.0);
    if (d < R) { a = d / g.y; l = s + g.y * sin(a); h = g.y * (1.0 - cos(a)); } else { d -= R; float t = 0.5 * q * d / M, c = abs(t) < 1e-3 ? d : d * sin(t) / t; l = s + g.y * sin(a0) + c * cos(a0 + t); h = g.y * (1.0 - cos(a0)) + c * sin(a0 + t); a = a0 + 2.0 * t; }
  }
  float u = p.x / e, w = sin(g.z), hang = w * w * free, b = 1.0 - u * u, k = 12.566 / e * 0.5, tight = sqrt(max(0.0, 1.0 - g.w * g.w)), amp = (${f(PIPE)} * hang + 0.10 * e * tight * smoothstep(0.0, 0.25, free)) * (1.0 + 0.5 * (1.0 - free)), pipe = amp * b * sin(k * p.x + 1.1), slope = amp * (b * k * cos(k * p.x + 1.1) - 2.0 * u / e * sin(k * p.x + 1.1)); // two and a half pipes between the hands
  vec2 t2 = vec2(cos(a), sin(a)), n2 = vec2(-sin(a), cos(a)), at = vec2(l, h) + n2 * (p.z + pipe) - t2 * (${f(SAG)} * hang * (u * u < 1.0 ? b : 0.6 * b));
  p = vec3(p.x * mix(1.0, g.w, smoothstep(0.0, 0.2, free)) * mix(1.0, mix(0.14, 1.0, smoothstep(0.0, 0.6, free)), smoothstep(0.0, 0.08, -g.x)), at); /* what is still in the heap is crumpled together there */ v = normalize(vec3(v.x - v.z * slope, v.y * t2 + v.z * n2));
}`;
