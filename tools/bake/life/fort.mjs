// The waterfront at Fort Point, below the walk of the Golden Gate Bridge. E2 has no
// sheet of ground here. Use the same kerbs, chain and 5 m heights as fort-shore.js.
import { BACK, EDGE, FOOT, KERB, ground } from '../../../regions/presidio/fort-shore-lines.js';
import { Inside } from '../../../src/world/ponds/list.js';

const X = -5000, Z = -940, apron = [[-30.4, -61], [-31, -57.4], [-39.6, -51.6], [-39.6, -48.9]];
function east(line, v) {
  for (let i = 1; i < line.length; i++) {
    const [u0, v0] = line[i - 1], [u1, v1] = line[i];
    if ((v - v0) * (v - v1) <= 0) return u0 + (v - v0) / (v1 - v0) * (u1 - u0);
  }
  throw new Error('off the waterfront');
}
// At least 60 cm from the kerb and another metre inland of the chain, which
// runs 2.55 m back from the edge. Near the bend the two chains meet.
const limits = v => [east(v < -48.9 ? apron : KERB, v) + 0.65, east(EDGE, v) - (v < -52 ? 4.15 : 3.75)];
export const shore = [];
for (let i = 0; i < 67; i++) {
  const v = -60.5 + i * 0.86, [a, b] = limits(v);
  if (a > b) continue;
  const n = 1 + Math.floor((b - a) / 0.9);
  for (let j = 0; j < n; j++) shore.push(X + (a + b) / 2 + (j - (n - 1) / 2) * 0.9, Z + v, 0.36);
}
export const up = (x, z) => ground(x - X, z - Z) + 0.12;
// The whole shore has lowered terrain under it. Carry the heights of its
// other walk and the crossing of the parking lot through to the gate, too.
const west = new Inside([[...FOOT, ...BACK]]);
export const gate = (x, z) => Math.hypot(x + 5059.2, z + 955.6) < 1.7;
export const floor = 5.05; // slate in the sally port (fort-quarters.js)
function across(p) {
  const line = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i - 1] ?? p[0], b = p[i], parts = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (let k = 1; k <= parts; k++) {
      const x = a[0] + (b[0] - a[0]) * k / parts, z = a[1] + (b[1] - a[1]) * k / parts;
      const u = x - X, v = z - Z, pavement = west.has(u, v) || v > 15 && u > east(KERB, Math.min(v, 40.6));
      const y = v > 40.6 ? NaN : ground(u, v) + (pavement ? 0.12 : 0);
      line.push([x, z, Math.min(0.7, a[2], b[2]), y]);
    }
  }
  return line;
}

// Both the footway and its connection to Marine Drive enter from the south.
// The latter runs down the middle of the parking stalls on the street map.
// Carry it on the walk, keeping the junctions at the end of the lot together.
export function lead(p) {
  if (!p.length) return null;
  const south = p[0][1] > p.at(-1)[1], first = south ? p[0] : p.at(-1), last = south ? p.at(-1) : p[0];
  if (last[1] >= Z - 16 && first[1] < Z + 46 && last[1] < Z + 32 && p.every(([x]) => x >= X - 61 && x < X - 1)) return across(p);
  if (last[0] < X - 31 || last[0] > X - 20 || last[1] < Z - 55 || last[1] > Z - 46) return null;
  const at = ([x, z, h]) => {
    if (Math.hypot(x - X + 29, z - Z + 49) < 0.6) z = Z - 51;
    if (Math.hypot(x - X + 29.6, z - Z + 46.8) < 0.6) { x = X - 31; z = Z - 50.6; }
    return [x, z, Math.min(0.48, h), up(x, z)];
  };
  if (first[1] < Z - 45) return p.map(at);
  const line = (south ? p : [...p].reverse()).filter(q => q[1] > Z + 42);
  const start = Math.min(39.5, first[1] - Z);
  for (let v = start; v > -48.9; v -= 2.5) {
    const [a, b] = limits(v), x = v === first[1] - Z ? first[0] : X + (a + b) / 2;
    line.push([x, Z + v, Math.min(0.72, 0.22 + Math.max(0, b - a) / 2), up(x, Z + v)]);
  }
  line.push(at([X - 20.2, Z - 50.3, 0.45]), at(last));
  return south ? line : line.reverse();
}
