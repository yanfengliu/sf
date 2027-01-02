// No swing, tower, bench or fence of the furnished playgrounds (plan.js) in a road or walk, a house, a trunk or shrub, on one another or outside its ground.
//   node regions/grounds/play/test.mjs
import { grounds } from './plan.js';
import { KIND, unpack, panels, corners, inPoly } from './expand.js';
const { world } = await import('./lay.mjs'), W = await world();
const wrong = { outside: [], blocked: [], overlap: [], fence: [] }; let pieces = 0, swings = 0, fences = 0;
grounds.forEach((packed, g) => {
  const { ring, items, skip } = unpack(packed, g), held = [];
  for (const [kind, x, z, yaw] of items) {
    pieces++; if (/swings/.test(KIND[kind])) swings++;
    const P = corners(KIND[kind], x, z, yaw, -0.06); // the plan is rounded to a decimetre
    const N = 12; let out = false, hit = false; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = i / N, v = j / N, px = P[0][0] + (P[1][0] - P[0][0]) * u + (P[3][0] - P[0][0]) * v, pz = P[0][1] + (P[1][1] - P[0][1]) * u + (P[3][1] - P[0][1]) * v; if (!inPoly(px, pz, ring)) out = true; if (!W.clear(px, pz)) hit = true; }
    if (out) wrong.outside.push([g, KIND[kind], x, z]); if (hit) wrong.blocked.push([g, KIND[kind], x, z]);
    const Q = corners(KIND[kind], x, z, yaw, -0.08); if (held.some(h => Q.some(p => inPoly(p[0], p[1], h)) || h.some(p => inPoly(p[0], p[1], Q)))) wrong.overlap.push([g, KIND[kind], x, z]); held.push(Q);
  }
  panels(ring).forEach(([x, z, yaw, half], i) => { if (skip.includes(i)) return; fences++; const c = Math.cos(yaw) * half * 0.8, s = -Math.sin(yaw) * half * 0.8; if ([[x - c, z - s], [x, z], [x + c, z + s]].some(q => !W.clear(q[0], q[1]))) wrong.fence.push([g, x, z]); });
});
const bad = Object.values(wrong).reduce((s, l) => s + l.length, 0);
console.log(`playgrounds: ${grounds.length} grounds, ${pieces} pieces (${swings} swing frames), ${fences} fence panels; wrong: ${JSON.stringify(Object.fromEntries(Object.entries(wrong).map(([k, l]) => [k, l.length])))}`);
if (bad) { console.log(JSON.stringify(Object.fromEntries(Object.entries(wrong).map(([k, l]) => [k, l.slice(0, 6)])))); process.exitCode = 1; }
