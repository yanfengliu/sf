// The two roofs of the Sunset Reservoir, a square of 300 metres between Ortega and Quintara Street. Outlines and joints traced on the aerial picture of 2022. That the solar field (5 megawatts, about 24,000 panels, 2010) lies on the northern basin is what the city's announcement says.
// By eye: rows one panel deep and 1.3 m apart, blocks of 36 by 30 m with walkways between them, panels a hand's breadth above the roof and level instead of slightly tilted.
const A = 3.53 * Math.PI / 180, U = [Math.cos(A), -Math.sin(A)], V = [Math.sin(A), Math.cos(A)], at = (px, py) => [-5790 + px * 0.42, 5510 + py * 0.42]; // the streets here run 3.5 degrees north of east; at: from a place in the picture
const north = [[65, 500], [120, 235], [155, 200], [530, 100], [715, 95], [775, 190], [790, 520], [120, 560]].map(p => at(...p)), south = [[55, 640], [130, 572], [750, 540], [795, 590], [800, 860], [740, 915], [340, 940], [140, 945], [65, 900]].map(p => at(...p));
const mid = R => R.reduce((s, p) => [s[0] + p[0] / R.length, s[1] + p[1] / R.length], [0, 0]), shrink = (R, d) => { const m = mid(R); return R.map(([x, z]) => { const l = Math.hypot(x - m[0], z - m[1]); return [x - (x - m[0]) * d / l, z - (z - m[1]) * d / l]; }); };
// What of a convex ring lies inside another one.
function within(R, C) {
  const turn = C.reduce((s, p, i) => { const q = C[(i + 1) % C.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1; let o = R;
  C.forEach((a, i) => { const b = C[(i + 1) % C.length], s = p => turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), n = []; o.forEach((p, j) => { const q = o[(j + 1) % o.length], u = s(p), v = s(q); if (u >= 0) n.push(p); if (u >= 0 !== v >= 0) { const t = u / (u - v); n.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); o = n; }); return o;
}
const area = R => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2, O = at(65, 100), W = 36, D = 30, WAY = 1.3, field = shrink(north, 4), blocks = [];
for (let j = -1; j < 8; j++) for (let i = -1; i < 10; i++) { const u = i * W, v = j * D, R = within([[u, v], [u + W - WAY, v], [u + W - WAY, v + D - WAY], [u, v + D - WAY]].map(([a, b]) => [O[0] + a * U[0] + b * V[0], O[1] + a * U[1] + b * V[1]]), field); if (R.length > 2 && area(R) > 40) blocks.push(R.map(p => p.map(c => +c.toFixed(2)))); }

export default {
  areas: [
    { name: 'Roof of the northern basin', ring: north, pave: { stone: 'concrete', colour: '#9b9a96', size: [6, 6], turn: 86.5 } },
    ...blocks.map((ring, i) => ({ name: `Solar panels ${i + 1}`, ring, up: 0.32, pave: { stone: 'tile', colour: '#141b28', other: '#19222f', share: 0.4, vary: 0.1, size: [1.3, 1.48], joint: 0.02, grout: '#8f9498', gloss: 1, turn: 86.47, from: O, bands: { every: 1.3, wide: 0.3, colour: '#5d6063' } }, edge: { stone: 'concrete', colour: '#6d7073', size: 0 } })),
    { name: 'Roof of the southern basin', ring: south, pave: { stone: 'concrete', colour: '#726c66', size: [7.3, 7.3], turn: 86.5, from: at(280, 628), bands: { every: 55, wide: 1.3, colour: '#a39e95', both: true } } },
  ],
};
