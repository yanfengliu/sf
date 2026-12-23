// Loaded into the page by tools/peopletest.mjs. Runs the crowd for a while with the camera at several places and reports everyone whose pose or clothes ever hold a broken number.
import { B, COUNT } from '/src/world/assets/folk/rig.js';
const ROW = COUNT * 12, names = Object.fromEntries(Object.entries(B).map(([k, v]) => [v, k])), W = 256, TALL = 20;
const joints = p => { const D = sf.dress.people.draw, o = p.row * ROW, bad = new Set(); for (let i = 0; i < ROW; i++) if (!Number.isFinite(D.out[o + i])) bad.add(names[i / 12 | 0]); return [...bad]; };
// Clothes are checked before the safety net that would put them back on: work[0] holds the result of the last round of corrections.
const cloth = () => { const D = sf.dress.people.draw, F = D.deformer, r = sf.engine.r, H = D.slots.length * TALL, a = new Float32Array(W * H * 4), out = []; r.readRenderTargetPixels(F.work[0], 0, 0, W, H, a); for (const p of D.slots) if (p) { let n = 0; for (let q = 0; q < p.v.n; q++) { const o = ((p.slot * TALL + (q >> 8)) * W + (q & 255)) * 4; if (!Number.isFinite(a[o] + a[o + 1] + a[o + 2])) n++; } if (n) out.push([p, n]); } return out; };
export async function broken({ secs = 60, dt = 1 / 30, t0 = 200, every = 10, rough = false, y = 1.7, spots = [[-2, -64], [12, -68], [131, -70], [10, -42], [60, -78], [140, -48]] } = {}) {
  const P = sf.dress.people, cam = sf.engine.camera, seen = new Map(), acts = {}; let t = t0, n = 0; P.awake = true; P.broken = 0;
  for (const [x, z] of spots) { cam.position.set(x, sf.groundAt(x, z) + y, z); cam.updateMatrixWorld(true); for (let k = 0; k < secs / spots.length / dt; k++, n++) {
    const h = rough && k % 97 === 50 ? 0 : rough && k % 211 === 100 ? .7 : rough && k % 389 === 200 ? 5 : dt; P.update(h, t += h); P.draw.deform(cam); // rough: paused frames, a hidden tab coming back
    for (const p of P.walkers) if (p.act) acts[p.act.clip] = (acts[p.act.clip] || 0) + 1; if (P.broken && !seen.size) seen.set('pose', `after ${(t - t0).toFixed(1)} s near ${x}, ${z}`);
    if (k % every === 0) { for (const [p, m] of cloth()) if (!seen.has(p.row)) seen.set(p.row, `${p.v.id}: ${m} points of the clothes after ${(t - t0).toFixed(1)} s`); for (const p of P.draw.list) { const b = joints(p); if (b.length && !seen.has('j' + p.row)) seen.set('j' + p.row, `${p.v.id}: ${b.slice(0, 6).join(' ')}`); } } } }
  P.awake = false; return { frames: n, poses: P.broken, pausedFrames: acts, seen: [...seen.values()] };
}
