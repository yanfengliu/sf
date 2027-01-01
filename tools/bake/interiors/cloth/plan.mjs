// What stands in a house as solids for the cloth solver (../../../../src/world/assets/yards/weave.js): pieces of furniture with exactly the skin the page draws, in the frame of one of them. Used by drape.mjs and windows.mjs.
import { facts, records } from '../pool.mjs';
import { openings } from '../../../../src/world/buildings/openings.js';
import { rng } from '../../../../src/world/buildings/geo.js';
import { layout } from '../../../../src/world/interiors/inside.js';
import { finish } from '../../../../src/world/interiors/looks.js';
import { Pen } from '../../../../src/world/interiors/pen.js';
import { ALL } from '../../../../src/world/interiors/wares.js';
import { Solid } from '../../../../src/world/assets/yards/weave.js';

const plans = new Map(); let all = null, known = null;
export const plan = (i = 77) => { if (!plans.has(i)) { all ??= records(); known ??= facts(); plans.set(i, layout(all[i], openings(all[i]), known[i])); } return plans.get(i); };
// The piece of this kind in this room that stands nearest to [x, z] (millimetres of the plan)
export function piece(L, room, kind, at = [0, 0]) { const l = L.F.pieces.filter(p => p.room === room && p.kind === kind); l.sort((a, b) => Math.hypot(a.at[0] - at[0], a.at[1] - at[1]) - Math.hypot(b.at[0] - at[0], b.at[1] - at[1])); if (!l[0]) throw new Error(`no ${kind} in room ${room}`); return l[0]; }
// Draws pieces as the page does, near to. -> { P: corners, I: triangles } in the frame of `base`: x to its right, y up, z to its front, metres, from its place on the floor
export function drawn(L, pieces, base = pieces[0]) {
  const pen = new Pen(0), P = L.P, X = [base.n[1], -base.n[0]], o = base.at; for (const p of pieces) {
    const z = P.zones[p.room], t = z.home >= 0 ? P.tastes?.[z.home] ?? null : null, dx = (p.at[0] - o[0]) / 1000, dz = (p.at[1] - o[1]) / 1000, at = [dx * X[0] + dz * X[1], (p.y ?? 0) / 1000, dx * base.n[0] + dz * base.n[1]], way = [p.n[0] * X[0] + p.n[1] * X[1], p.n[0] * base.n[0] + p.n[1] * base.n[1]], f = ALL[p.kind]; if (!f) throw new Error('nobody draws ' + p.kind);
    pen.fine = 8e-5; pen.frame([way[1], -way[0]], way, at, () => f({ pen, M: pen.M, p: { ...p, room3: z.h }, w: p.w / 1000, d: p.d / 1000, h: p.h / 1000, t, o: finish(P, z, t), z, flip: false, R: rng(Math.round(p.v * 1e6) + P.r.seed * 3 + p.at[0]), lod: 0, lamp: () => 1, light: 255, bare: true })); }
  return { P: pen.pos.slice(0, pen.n * 3), I: pen.idx.slice(0, pen.m) };
}
// The same as a solid
export const solid = (L, pieces, more = {}, base) => { const q = drawn(L, pieces, base); return new Solid(q.P, q.I, more); };
