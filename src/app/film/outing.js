// What a film brings to a lawn besides its guests (cast.js): blankets with what people have on them, and dogs. They are there from the first second asked for, and go when the film does.
//   { kind: 'picnic', from, to, list: [{ at: [x, z], faces, size, cloth, things }, …] }        all blankets of a lawn in one: src/world/assets/park/picnic.js
//   { kind: 'dogs', from, to, list: [{ dog: 'corgi', coat, size, collar, at: [x, z], faces, does: 'lie' } or { …, walk: [[x, z], …], pace: metres a second, t, started, does: 'run' }, …] }
//     Where a running dog is follows from the second of the film alone: it is `started` metres along its way at second t. Along a closed way (first and last place the same) it runs round and round.
import { Dogs, DOGS, stride } from '../../world/assets/dogs.js';
import { picnic } from '../../world/assets/park/picnic.js';
import { along } from './ways.js';

const { sin, cos, atan2, floor, max, min, PI } = Math, packs = new WeakMap(), frac = v => v - floor(v), calm = { sit: 4.5, lie: 4.5, stand: 4.5, sniff: 2.4, bow: 1.8 }; // seconds of one round of what a dog does on the spot
export function blankets(sf, o, when, ground) {
  const { from = -1e9, to = 1e9, list } = o; let P = null; const S = sf.engine.shadows, quit = () => { if (!P) return; P.remove(); P = null; S.force = true; };
  return { get it() { return P; }, frame: () => null, leave: quit, set: w => { const t = when(w); if (t < from || t > to) return quit(); if (!P) { P = picnic(sf.engine, list, ground); S.force = true; } } };
}
export async function dogs(sf, o, when, ground) {
  const { from = -1e9, to = 1e9 } = o, pack = packs.get(sf) ?? new Dogs(sf.engine, sf.engine.opaque, 32); packs.set(sf, pack); await pack.ready; let on = false; const id = o.id ?? 7000;
  const list = o.list.map((d, i) => { const K = DOGS.find(k => k.id === d.dog), way = d.walk && along(d.walk, ground), L = way?.long, step = stride(d.dog, d.size ?? 1, d.does ?? 'run'), n = (i * .618 + .13) % 1; if (!K) throw new Error(`the cast of the film: there is no dog "${d.dog}"`);
    return t => { const base = { id: id + i, kind: d.dog, coat: d.coat ?? 0, size: d.size ?? 1, collar: d.collar ?? i % 8, move: d.does ?? (way ? 'run' : 'lie'), tail: d.tail ?? (way ? .6 : .25 + .35 * (.5 + .5 * sin(t * .7 + i * 2))), pant: d.pant ?? (way ? .9 : .3), look: way ? 0 : .7 * sin(t * .41 + i * 1.9) * sin(t * .17 + i) };
      const put = (x, z, dir, phase) => { const e = .22, pitch = atan2(ground(x + sin(dir) * e, z + cos(dir) * e) - ground(x - sin(dir) * e, z - cos(dir) * e), 2 * e); return { ...base, x, z, y: ground(x, z) + (d.up ?? 0), dir, pitch, phase }; };
      if (!way) return put(d.at[0], d.at[1], PI - (d.faces ?? 0) * PI / 180, frac(t / (calm[base.move] ?? 4.5) + n));
      const s = (d.started ?? 0) + (d.pace ?? 4) * (t - (d.t ?? 0)), at = way.at(way.closed ? ((s % L) + L) % L : max(0, min(L, s))); return put(at.at[0], at.at[1], PI - at.ahead * PI / 180, frac(s / step + n)); }; });
  const show = t => { pack.begin(); if (t !== null) for (const q of list) pack.put(q(t)); pack.end(); on = t !== null; };
  return { it: pack, frame: () => null, leave: () => { if (on) { show(null); show(null); } }, set: w => { const t = when(w); if (t < from || t > to) { if (on) show(null); return; } show(t); } };
}
