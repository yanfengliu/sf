// The Transit Center with the park on its roof, the plan: measured in the laser points of 2023 and on the public aerial photograph (../notes.md). The building (skin.js), the park (park.js), the ground below it (ground.js) and the trees (../trees.js) all use it, so that they agree.
// Own axes: u runs along the building to the north-east, v across it to the south-east, metres from C. Heights are metres above the sea.
export const C = [2006.25, 1361.25], TURN = 46 * Math.PI / 180, DECK = 26.4;
const cos = Math.cos(TURN), sin = Math.sin(TURN), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const at = (u, v) => [+(C[0] + u * cos + v * sin).toFixed(2), +(C[1] - u * sin + v * cos).toFixed(2)];
// The building is drawn in four parts; two of the borders are its real joints.
export const CUTS = [-225, -97, 0, 93, 225];

// ---- the skin: how far its upper edge (25.05 m) stands from the axis every 6 m from u -204 to 204, waves of 26 m, to the north and to the south. Where the bridge from the tower touches the north side (30 to 66) and beside the building site of 2023 (168 to 192, south) the wave goes on as before.
const NORTH = [28.2, 27.6, 27.5, 27.4, 27.4, 27.4, 28.6, 29.6, 28.6, 27.1, 27.6, 29.1, 28.9, 26.9, 26.9, 28.6, 28.9, 27.1, 26.4, 27.6, 28.6, 27.4, 25.9, 26.6, 28.1, 27.6, 25.9, 25.9, 27.6, 27.6, 25.9, 25.1, 26.6, 27.6, 26.1, 24.9, 25.6, 27.1, 26.6, 24.7, 24.5, 25.7, 26.3, 25.0, 23.8, 24.6, 25.9, 26.4, 24.6, 23.6, 24.9, 26.1, 25.1, 23.4, 23.4, 24.4, 24.1, 23.1, 22.9, 23.9, 24.1, 22.9, 22.6, 23.1, 23.9, 23.1, 22.4, 22.4, 23.1];
const SOUTH = [22.4, 21.9, 21.9, 22.1, 22.1, 22.4, 23.9, 24.9, 23.6, 22.6, 23.6, 25.1, 24.6, 22.9, 23.4, 25.1, 25.4, 23.6, 23.4, 25.1, 25.9, 24.6, 23.6, 24.6, 26.1, 25.6, 24.1, 24.4, 26.4, 26.4, 24.6, 24.4, 26.1, 26.9, 25.4, 24.6, 25.9, 27.1, 26.4, 24.9, 25.1, 26.6, 27.6, 26.4, 25.4, 25.9, 27.6, 27.9, 26.4, 25.9, 27.4, 28.4, 27.4, 26.1, 26.4, 27.6, 27.4, 26.0, 26.2, 27.9, 27.9, 26.4, 26.0, 27.0, 27.6, 26.5, 25.6, 26.0, 27.0];
const WEST = [[-208, -28.2], [-212.3, -27], [-215.8, -24.2], [-217.3, -20], [-216.8, -14], [-215.2, -8], [-215, -1], [-216, 6], [-217.4, 12], [-217.2, 17], [-215, 20.6], [-211, 22.5], [-207.5, 22.8]], EAST = [[208.5, 27.3], [212, 26.9], [215, 25.2], [217.3, 21.7], [217.3, 18], [215, 11.3], [213.8, 2.1], [214.6, -5.9], [217.2, -13.5], [217.3, -17.3], [216.1, -20.6], [213.6, -23], [209, -23.8]];
const curve = (P, n, closed = false) => { const m = P.length, g = i => closed ? P[(i % m + m) % m] : P[clamp(i, 0, m - 1)], out = []; for (let i = 0; i < (closed ? m : m - 1); i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; out.push(b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } if (!closed) out.push(P[m - 1]); return out; };
// a line cut into pieces of nearly the same length; places in `keep` stay corners
export const paced = (P, step, closed = false) => { const Q = closed ? [...P, P[0]] : P, L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const n = Math.max(1, Math.round(L.at(-1) / step)), out = []; for (let k = 0, i = 1; k < n + (closed ? 0 : 1); k++) { const l = L.at(-1) * k / n; while (i < Q.length - 1 && L[i] < l) i++; const t = (l - L[i - 1]) / (L[i] - L[i - 1] || 1); out.push([Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * t, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * t]); } return out; };
export const smooth = (P, step, closed = false) => paced(curve(P, 8, closed), step, closed);
const edge = curve([...NORTH.map((v, i) => [-204 + 6 * i, -v]).reverse(), ...WEST, ...SOUTH.map((v, i) => [-204 + 6 * i, v]), ...EAST], 8, true); // from the north-east corner along the north side and round
// The upper edge of the skin in pieces of about `step` metres: [u, v, outwards u, outwards v, metres along it]; it begins at the joint at u 93 on the north side, and the other joints are corners of it too.
export function skinLine(step) {
  const n = edge.length, cuts = []; for (let i = 0; i < n; i++) { const a = edge[i], b = edge[(i + 1) % n]; for (const c of CUTS.slice(1, 4)) if ((a[0] - c) * (b[0] - c) < 0) { const t = (c - a[0]) / (b[0] - a[0]); cuts.push([i + t, [c, a[1] + (b[1] - a[1]) * t]]); } }
  cuts.sort((p, q) => p[0] - q[0]); const out = []; let s = 0;
  cuts.forEach(([i0, p0], k) => { const [i1, p1] = cuts[(k + 1) % cuts.length], end = i1 > i0 ? i1 : i1 + n, P = [p0]; for (let i = Math.ceil(i0 + 1e-6); i < end; i++) P.push(edge[i % n]); P.push(p1); out.push(...paced(P, step).slice(0, -1)); });
  return out.map((p, i) => { const a = out[(i + out.length - 1) % out.length], b = out[(i + 1) % out.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = [p[0], p[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l, s]; s += Math.hypot(b[0] - p[0], b[1] - p[1]); return q; });
}
export const PROFILE = [[12.55, -2.05], [14.35, -1.42], [16.15, -0.83], [17.95, -0.33], [19.75, 0.14], [21.55, 0.28], [23.35, 0.2], [25.05, -0.03]]; // height, and how far the skin stands out there compared with its upper edge
// The edge of the park behind it: close to the skin where a planter fills the wave, further back at every second wave, where one looks down through the bracing.
const GAPS = [-187, -136, -84.5, -32.5, 19, 76.7, 128, 180]; export const back = u => 1.25 + 2.3 * Math.max(0, ...GAPS.map(g => Math.exp(-(((u - g) / 6.5) ** 4)))) * (Math.abs(u) < 206 ? 1 : 0);
export const deckLine = step => skinLine(step).map(([u, v, a, b, s]) => { const d = back(u); return [u - a * d, v - b * d, a, b, s]; });
export const partOf = u => u < CUTS[1] ? 0 : u < CUTS[2] ? 1 : u < CUTS[3] ? 2 : 3;
// where the walls of glass on the ground floor stand; First Street and Fremont Street pass under the building
export const front = (u, side) => side < 0 ? -(25.6 - 0.013 * u) + 8.6 : 25.7 + 0.0133 * u - 8.6, ENDS = [-207, 206], BLOCKS = [[ENDS[0], -5.4], [19.8, 102.8], [128.8, ENDS[1]]];
export const CRESTS = [-205, -186, -162, -135.5, -110.5, -84.5, -58.5, -33, -6.4, 20.6, 47.5, 76.5, 101.8, 129.6, 153.5, 180, 201];
export const streetAt = u => 5.5 - 0.0072 * u; // height of the street along the building

// ---- the park. Middle lines of the walks, read off the aerial photograph.
export const NORTHWALK = [[-207.7, -21.3], [-199.3, -22.4], [-192.7, -20.5], [-184.3, -20], [-176, -21], [-168.5, -21.6], [-159.3, -21.4], [-152.7, -20], [-146.5, -17.4], [-139, -15.9], [-132.7, -15.8], [-126, -17.7], [-119.3, -20], [-112.7, -21], [-106, -20.9], [-99.3, -19.9], [-92.7, -17.7], [-84.3, -16.5], [-76, -17.7], [-69.3, -19.7], [-62.7, -20.6], [-54.3, -19.9], [-46, -17.7], [-37.7, -15.9], [-29.3, -15.6], [-21, -17.1], [-12.7, -19.4], [-5, -20.3], [2, -19.2], [12, -16.7], [22, -14.6], [32, -14.2], [42, -15.6], [52, -15.6], [62, -14.4], [72, -14.7], [82, -16.7], [92, -17.9], [102, -17.9], [108.7, -16.7], [118.7, -14.2], [128.7, -13.3], [138.7, -14.5], [147, -16.6], [154, -17], [162, -15.2], [173, -13.4], [185, -15], [193, -15], [198, -11.8], [200.6, -5], [201.4, 2.5], [200.8, 10], [198, 16.5], [192, 19.2]];
export const SOUTHWALK = [[192, 19.2], [185, 18.2], [168, 16.2], [152, 16.7], [135, 17.5], [118.7, 18.7], [108.7, 20], [100, 20], [92, 18.7], [82, 16.3], [73.7, 15.8], [65.3, 17.3], [57, 19.2], [48.7, 20.4], [40.3, 19.7], [32, 17.5], [23.7, 15.5], [13.7, 15.3], [5.3, 16.7], [-2.7, 17.8], [-11, 17.8], [-19.3, 16.7], [-27.7, 15.8], [-36, 16.5], [-44.3, 18.1], [-52.7, 19.2], [-59.3, 19], [-67.7, 17.5], [-76, 15.7], [-84.3, 15.3], [-92.7, 16.5], [-99.3, 17.6], [-109.3, 17.6], [-117.7, 16.3], [-126, 14.5], [-134.3, 13.7], [-142.7, 14.5], [-151, 16.2], [-159.3, 16.2], [-167.7, 15], [-176, 14.5], [-184.3, 14.5], [-192.7, 15.5], [-201, 16.2], [-207.7, 14.6], [-210.3, 9], [-210, -4], [-210.3, -16], [-207.7, -21.3]];
export const FOUNTAIN = [-147, 152]; // the long fountain lies in the outer half of the north walk
export const HILLS = [ // middle, half axes, height, where it is cut off by a wall [towards, u]
  { at: [-131, -0.3], r: [15.5, 12.3], h: 3.65, cut: [1, -126.9] }, { at: [-117, -0.3], r: [13.5, 12.3], h: 3.65, cut: [-1, -122.3] }, { at: [173, 1.5], r: [15.5, 10.5], h: 3 }, { at: [-61.5, 8], r: [10, 7.5], h: 1.2 },
];
const rise = (h, u, v) => { const du = h.cut ? (h.cut[0] > 0 ? Math.min(0, u - h.at[0]) : Math.max(0, u - h.at[0])) : u - h.at[0], q = Math.hypot(du / h.r[0], (v - h.at[1]) / h.r[1]); return q >= 1 ? 0 : h.h * Math.cos(Math.PI / 2 * q) ** (h.cut ? 1.4 : 1.2); };
export const over = (h, u, v) => rise(h, u, v);
export const DOMES = [ // the round glass roofs that light the halls below: middle, half axes, heights of rim and top, drum
  { at: [-84.6, -1.3], r: [9.9, 5.7], rim: 27.75, top: 29.5, palms: true }, { at: [141.4, 1.4], r: [9.9, 5.7], rim: 27.75, top: 29.5, palms: true }, { at: [76.3, 0.9], r: [12.4, 9.3], rim: 30.45, top: 33.8 },
];
// height of the park's surface anywhere
export function surface(u, v) { let y = DECK; for (const h of HILLS) if (!h.cut || (h.cut[0] > 0 ? u < h.cut[1] : u > h.cut[1])) y += rise(h, u, v); for (const d of DOMES) if (d.palms && Math.hypot((u - d.at[0]) / 13.4, (v - d.at[1]) / 9.3) < 1) y = Math.max(y, 26.7); return y; }
export const OUTLINE = skinLine(9).map(([u, v]) => at(u, v)); // its ground plan on the map
