// What shines on and from the landmarks after dark: floodlights, lanterns, beacons (declared in assets/landmarks with ctx.flood, glow, beacon), and the red lamps on the roofs of high houses that warn aircraft.
import { CONE, ANY, ROUND } from '../../engine/beams.js';
import { KELVIN } from '../../engine/lamps.table.js';
import { aim, sees } from '../../engine/batch.js';

const RED = [4.35, 0.10, 0.015], smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, colour = t => Array.isArray(t) ? t : KELVIN[t];

// Steady red lamps on two opposite corners from 105 m on, a slow flash above them from 150 m on, as the rules for obstacles ask.
export function roofLamps(T) {
  const out = []; for (let i = 0; i < T.n; i++) { const top = T.y[i * 3 + 1] / 50, h = top - T.y[i * 3 + 2] / 50; if (h < 105) continue; const s = T.start[i], n = T.start[i + 1] - s, X = T.x0 + T.o[i * 2] / 4, Z = T.z0 + T.o[i * 2 + 1] / 4, P = Array.from({ length: n }, (_, j) => [T.p[(s + j) * 2] / 50, T.p[(s + j) * 2 + 1] / 50]);
    let best = [0, 0, -1]; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const d = Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]); if (d > best[2]) best = [a, b, d]; } for (const k of best.slice(0, 2)) out.push({ at: [X + P[k][0] * 0.96, top + 1.6, Z + P[k][1] * 0.96], cd: 32, tone: RED, every: 0, size: 0.1 }); if (h > 150) out.push({ at: [X, top + 5, Z], cd: 2000, tone: RED, every: 2 + (i % 5) * 0.15, size: 0.2 }); }
  return out;
}

// A source for the engine's beams (engine/beams.js). L: the lights of the landmarks' context, more: further lamps that are only seen.
export function floodLights(engine, L, more = []) {
  const beam = b => ({ ...b, tone: colour(b.tone), mid: b.at.map((v, i) => v + (b.cone ? b.dir[i] * b.reach / 2 : 0)), r: b.cone ? b.reach * 0.5 * Math.sqrt(1 + 4 * b.wide * b.wide) : b.reach }), disc = d => ({ ...d, tone: colour(d.tone) }), beams = [], discs = more.map(disc); let nb = 0, nd = 0;
  return (B, dusk) => {
    while (nb < L.beams.length) beams.push(beam(L.beams[nb++])); while (nd < L.discs.length) discs.push(disc(L.discs[nd++])); // landmarks arrive one by one (assets/landmarks/stream.js)
    const { position: eye } = engine.camera, late = smooth(1.2, 1.9, -dusk), early = smooth(-0.6, 0.2, -dusk), px = 2 * Math.tan(engine.camera.fov * Math.PI / 360) / engine.h; if (early <= 0) return; aim(engine.camera);
    if (late > 0) for (const b of beams) { const d = Math.max(Math.hypot(b.mid[0] - eye.x, b.mid[1] - eye.y, b.mid[2] - eye.z) - b.r, 1), k = smooth(1.5, 3, b.r / (d * px)); if (k > 0 && sees(...b.mid, b.r) >= 0) B.beam(...b.at, ...b.dir, b.cone ? CONE : ROUND, b.reach, b.cd * late * k, b.tone, b.wide); }
    for (const d of discs) { const on = d.late ? late : early; if (on > 0 && sees(...d.at, 30) >= 0) B.disc(...d.at, 0, 1, 0, ANY, d.size, d.cd * on, d.tone, d.every); }
  };
}
